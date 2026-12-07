using System.Buffers;
using System.Reflection;
using System.Text.Json;

namespace Trace.Harness;

sealed class Rejected(Reply reply) : Exception("rejected")
{
    public Reply Reply { get; } = reply;
}

sealed class WrongAnswer(string message) : Exception(message);

sealed class Session
{
    private const string SignatureHint = "Keep the method signature from the starter code.";
    private const string CopyMessage = "The answer reuses nodes from the input. It must be a deep copy made of new nodes.";
    private const BindingFlags Members = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance | BindingFlags.Static | BindingFlags.DeclaredOnly;
    private const BindingFlags Constructors = BindingFlags.Public | BindingFlags.NonPublic | BindingFlags.Instance;

    private readonly Spec spec;
    private readonly Type cls;
    private readonly Nodes nodes;
    private readonly Values values;
    private readonly Answers answers;

    public Session(Assembly assembly, Spec spec)
    {
        this.spec = spec;
        nodes = new Nodes(assembly, spec.Support);
        values = new Values(nodes);
        answers = new Answers(nodes);
        cls = FindClass(assembly, spec.IsDesign ? spec.Design.ClassName : spec.ClassName);
        Validate();
    }

    public Func<byte[]> Prepare(JsonElement input)
    {
        if (spec.IsDesign) return PrepareDesign(input);
        MethodInfo method = MethodFor(spec.Signature);
        object[] args = Arguments(spec.Signature.Params, method.GetParameters(), input);
        if (spec.IsRoundtrip) return PrepareRoundtrip(method, args);
        int inPlace = spec.InPlace == null ? -1 : IndexOf(spec.Signature.Params, spec.InPlace);
        return () =>
        {
            object result = Invoke(method, Instance(method), args);
            return Output(inPlace >= 0 ? args[inPlace] : result, args);
        };
    }

    private static Type FindClass(Assembly assembly, string name)
    {
        Type[] candidates = assembly.GetTypes().Where(t => !t.IsNested && t.Name == name && (t.IsClass || t.IsValueType)).ToArray();
        Type found = candidates.FirstOrDefault(t => string.IsNullOrEmpty(t.Namespace)) ?? candidates.FirstOrDefault();
        if (found == null) throw new Rejected(Reply.SignatureError($"Your code must define a class named {name}"));
        return found;
    }

    private void Validate()
    {
        if (spec.IsDesign)
        {
            CheckConstructor(spec.Design.Constructor.Count, true);
            foreach (Signature method in spec.Design.Methods) MethodFor(method);
            return;
        }
        MethodInfo main = MethodFor(spec.Signature);
        MethodInfo decoder = spec.IsRoundtrip ? MethodFor(spec.Decoder) : null;
        if (!main.IsStatic || decoder is { IsStatic: false }) CheckConstructor(0, false);
    }

    private MethodInfo MethodFor(Signature signature)
    {
        MethodInfo method = cls.GetMethods(Members)
            .Where(m => m.Name == signature.CSharpName && m.GetParameters().Length == signature.Params.Count && !m.IsGenericMethodDefinition)
            .OrderBy(m => m.IsPublic ? 0 : 1)
            .FirstOrDefault();
        if (method != null) return method;
        string message = $"Class {cls.Name} has no method {Naming.Describe(signature)}. {SignatureHint}";
        throw new Rejected(Reply.SignatureError(message));
    }

    private ConstructorInfo CheckConstructor(int count, bool design)
    {
        ConstructorInfo constructor = cls.GetConstructors(Constructors).FirstOrDefault(c => c.GetParameters().Length == count);
        if (constructor != null || cls.IsValueType && count == 0) return constructor;
        string message = design
            ? $"Class {cls.Name} needs a constructor with {count} parameter(s)"
            : $"Class {cls.Name} needs a constructor without arguments";
        throw new Rejected(Reply.SignatureError(message));
    }

    private object Instance(MethodInfo method) => method.IsStatic ? null : Activator.CreateInstance(cls, nonPublic: true);

    private static object Invoke(MethodInfo method, object target, object[] args) =>
        method.Invoke(target, BindingFlags.DoNotWrapExceptions, null, args, null);

    private object[] Arguments(IReadOnlyList<Param> declared, ParameterInfo[] actual, JsonElement input)
    {
        var args = new object[declared.Count];
        for (int k = 0; k < declared.Count; k++)
        {
            string name = declared[k].Name;
            if (!input.TryGetProperty(name, out JsonElement value)) throw new InvalidInput($"Missing input value for '{name}'");
            if (!spec.NodeRefs.ContainsKey(name)) args[k] = Argument(name, value, actual[k].ParameterType);
        }
        LinkCycle(declared, input, args);
        foreach ((string name, string tree) in spec.NodeRefs)
        {
            int k = IndexOf(declared, name);
            args[k] = nodes.FindInTree(args[IndexOf(declared, tree)], input.GetProperty(name).GetInt64());
        }
        return args;
    }

    private object Argument(string name, JsonElement value, Type type)
    {
        try
        {
            return values.Convert(value, type);
        }
        catch (MismatchedType e)
        {
            throw new MismatchedType($"The input '{name}' cannot be passed to your method: {e.Message}. {SignatureHint}");
        }
    }

    private void LinkCycle(IReadOnlyList<Param> declared, JsonElement input, object[] args)
    {
        if (!spec.HasCycle || !input.TryGetProperty(spec.CyclePosition, out JsonElement position)) return;
        for (int k = 0; k < declared.Count; k++)
        {
            if (declared[k].Name == spec.CycleList) nodes.LinkCycle(args[k], position.GetInt32());
        }
    }

    private Func<byte[]> PrepareRoundtrip(MethodInfo encode, object[] args)
    {
        MethodInfo decode = MethodFor(spec.Decoder);
        return () =>
        {
            object encoded = Invoke(encode, Instance(encode), args);
            object decoded = Invoke(decode, Instance(decode), [encoded]);
            return answers.Json(decoded, spec.Decoder.Returns);
        };
    }

    private Func<byte[]> PrepareDesign(JsonElement input)
    {
        List<JsonElement> ops = Values.Items(input.GetProperty("ops"), "ops");
        List<JsonElement> raw = Values.Items(input.GetProperty("args"), "args");
        ConstructorInfo constructor = CheckConstructor(spec.Design.Constructor.Count, true);
        object[] constructorArgs = Convert(raw.Count > 0 ? raw[0] : default, constructor?.GetParameters() ?? []);
        var steps = new List<(MethodInfo Method, object[] Args, bool Void)>();
        for (int k = 1; k < ops.Count && k < raw.Count; k++)
        {
            string op = ops[k].GetString();
            Signature signature = spec.Design.Methods.FirstOrDefault(m => m.Method == op) ?? throw new InvalidInput($"Unknown operation {op}");
            MethodInfo method = MethodFor(signature);
            steps.Add((method, Convert(raw[k], method.GetParameters()), signature.Returns == "void"));
        }
        return () => RunDesign(constructor, constructorArgs, steps);
    }

    private byte[] RunDesign(ConstructorInfo constructor, object[] constructorArgs, List<(MethodInfo Method, object[] Args, bool Void)> steps)
    {
        object target = constructor == null ? Activator.CreateInstance(cls) : constructor.Invoke(BindingFlags.DoNotWrapExceptions, null, constructorArgs, null);
        var buffer = new ArrayBufferWriter<byte>();
        using (var writer = new Utf8JsonWriter(buffer, Answers.Writing))
        {
            writer.WriteStartArray();
            writer.WriteNullValue();
            foreach ((MethodInfo method, object[] args, bool isVoid) in steps)
            {
                object result = Invoke(method, method.IsStatic ? null : target, args);
                if (isVoid) writer.WriteNullValue();
                else answers.Write(writer, result, 1);
            }
            writer.WriteEndArray();
        }
        return buffer.WrittenSpan.ToArray();
    }

    private object[] Convert(JsonElement raw, ParameterInfo[] parameters)
    {
        List<JsonElement> items = raw.ValueKind == JsonValueKind.Array ? raw.EnumerateArray().ToList() : [];
        var args = new object[parameters.Length];
        for (int k = 0; k < parameters.Length && k < items.Count; k++) args[k] = Argument(parameters[k].Name, items[k], parameters[k].ParameterType);
        return args;
    }

    private byte[] Output(object value, object[] args)
    {
        if (spec.DistinctFrom != null && nodes.SharesNodes(value, args[IndexOf(spec.Signature.Params, spec.DistinctFrom)]))
        {
            throw new WrongAnswer(CopyMessage);
        }
        if (spec.Output == "nodeValue") return answers.Json(value == null ? null : nodes.Value(value), null);
        string declared = spec.InPlace != null ? spec.Signature.Params[IndexOf(spec.Signature.Params, spec.InPlace)].Type : spec.Signature.Returns;
        return answers.Json(value, declared);
    }

    private static int IndexOf(IReadOnlyList<Param> parameters, string name)
    {
        for (int k = 0; k < parameters.Count; k++)
        {
            if (parameters[k].Name == name) return k;
        }
        throw new InvalidInput($"Unknown parameter {name}");
    }
}
