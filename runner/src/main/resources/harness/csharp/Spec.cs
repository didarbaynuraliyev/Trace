using System.Text.Json;

namespace Trace.Harness;

sealed record Param(string Name, string Type);

sealed record Signature(string Method, IReadOnlyList<Param> Params, string Returns)
{
    public static Signature Of(JsonElement element) => new(
        Json.Text(element, "method", ""),
        Spec.Params(element),
        Json.Text(element, "returns", "void"));

    public string CSharpName => Naming.Method(Method);
}

sealed record DesignSpec(string ClassName, IReadOnlyList<Param> Constructor, IReadOnlyList<Signature> Methods);

sealed class Spec
{
    public string Kind { get; private init; }
    public string ClassName { get; private init; }
    public Signature Signature { get; private init; }
    public Signature Decoder { get; private init; }
    public DesignSpec Design { get; private init; }
    public IReadOnlyList<string> Support { get; private init; }
    public string InPlace { get; private init; }
    public string CycleList { get; private init; }
    public string CyclePosition { get; private init; }
    public IReadOnlyDictionary<string, string> NodeRefs { get; private init; }
    public string Output { get; private init; }
    public string DistinctFrom { get; private init; }

    public bool IsDesign => Kind == "design";
    public bool IsRoundtrip => Kind == "roundtrip";
    public bool HasCycle => CycleList != null;

    public static Spec Of(JsonElement spec)
    {
        JsonElement? cycle = Json.Child(spec, "cycle");
        return new Spec
        {
            Kind = Json.Text(spec, "kind", "function"),
            ClassName = Json.Text(spec, "className", "Solution"),
            Signature = Json.Child(spec, "signature") is { } s ? Signature.Of(s) : null,
            Decoder = Json.Child(spec, "roundtrip") is { } r && Json.Child(r, "signature") is { } d ? Signature.Of(d) : null,
            Design = Json.Child(spec, "design") is { } design ? DesignOf(design) : null,
            Support = Json.Strings(spec, "supportClasses"),
            InPlace = Json.Text(spec, "inPlace", null),
            CycleList = cycle is { } c ? Json.Text(c, "list", "head") : null,
            CyclePosition = cycle is { } p ? Json.Text(p, "pos", "pos") : null,
            NodeRefs = Json.Child(spec, "nodeRefs") is { } refs ? Json.TextMap(refs) : new Dictionary<string, string>(),
            Output = Json.Text(spec, "output", null),
            DistinctFrom = Json.Text(spec, "distinctFrom", null),
        };
    }

    public static IReadOnlyList<Param> Params(JsonElement holder)
    {
        if (Json.Child(holder, "params") is not { ValueKind: JsonValueKind.Array } list) return [];
        return list.EnumerateArray().Select(p => new Param(Json.Text(p, "name", ""), Json.Text(p, "type", "Object"))).ToList();
    }

    private static DesignSpec DesignOf(JsonElement design)
    {
        IReadOnlyList<Param> constructor = Json.Child(design, "constructor") is { } c ? Params(c) : [];
        List<Signature> methods = Json.Child(design, "methods") is { ValueKind: JsonValueKind.Array } m
            ? m.EnumerateArray().Select(Signature.Of).ToList()
            : [];
        return new DesignSpec(Json.Text(design, "className", "Solution"), constructor, methods);
    }
}

static class Json
{
    public static readonly JsonDocumentOptions Reading = new() { MaxDepth = 512 };

    public static JsonElement? Child(JsonElement element, string name) =>
        element.ValueKind == JsonValueKind.Object && element.TryGetProperty(name, out JsonElement child)
                && child.ValueKind != JsonValueKind.Null
            ? child
            : null;

    public static string Text(JsonElement element, string name, string fallback) =>
        Child(element, name) is { ValueKind: JsonValueKind.String } text ? text.GetString() : fallback;

    public static long Number(JsonElement element, string name, long fallback) =>
        Child(element, name) is { ValueKind: JsonValueKind.Number } number && number.TryGetInt64(out long value) ? value : fallback;

    public static IReadOnlyList<string> Strings(JsonElement element, string name) =>
        Child(element, name) is { ValueKind: JsonValueKind.Array } list
            ? list.EnumerateArray().Where(e => e.ValueKind == JsonValueKind.String).Select(e => e.GetString()).ToList()
            : [];

    public static IReadOnlyDictionary<string, string> TextMap(JsonElement element) =>
        element.EnumerateObject().Where(p => p.Value.ValueKind == JsonValueKind.String)
            .ToDictionary(p => p.Name, p => p.Value.GetString());
}

static class Naming
{
    private static readonly HashSet<string> Reserved =
    [
        "as", "base", "checked", "decimal", "delegate", "event", "explicit", "extern", "fixed", "foreach", "implicit",
        "in", "internal", "is", "lock", "namespace", "object", "operator", "out", "override", "params", "readonly",
        "ref", "sbyte", "sealed", "sizeof", "stackalloc", "string", "struct", "typeof", "uint", "ulong", "unchecked",
        "unsafe", "ushort", "using", "virtual", "bool",
    ];

    private static readonly Dictionary<string, string> Scalars = new()
    {
        ["int"] = "int", ["Integer"] = "int", ["long"] = "long", ["Long"] = "long", ["double"] = "double",
        ["Double"] = "double", ["boolean"] = "bool", ["Boolean"] = "bool", ["char"] = "char", ["Character"] = "char",
        ["String"] = "string", ["void"] = "void", ["Object"] = "object",
    };

    public static string Method(string javaName) =>
        string.IsNullOrEmpty(javaName) ? javaName : char.ToUpperInvariant(javaName[0]) + javaName[1..];

    public static string Parameter(string javaName) => Reserved.Contains(javaName) ? "@" + javaName : javaName;

    public static string Type(string javaType)
    {
        string type = javaType.Trim();
        if (type.EndsWith("[]")) return Type(type[..^2]) + "[]";
        if (type.StartsWith("List<") && type.EndsWith('>')) return "IList<" + Type(type[5..^1]) + ">";
        return Scalars.GetValueOrDefault(type, type);
    }

    public static string Describe(Signature signature)
    {
        string parameters = string.Join(", ", signature.Params.Select(p => Type(p.Type) + " " + Parameter(p.Name)));
        return "public " + Type(signature.Returns) + " " + signature.CSharpName + "(" + parameters + ")";
    }
}
