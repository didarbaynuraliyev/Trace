using System.Collections;
using System.Text.Json;

namespace Trace.Harness;

sealed class InvalidInput(string message) : Exception(message);

sealed class MismatchedType(string message) : Exception(message);

sealed class Values(Nodes nodes)
{
    private static readonly Type[] ListShapes =
    [
        typeof(IList<>), typeof(List<>), typeof(ICollection<>), typeof(IEnumerable<>), typeof(IReadOnlyList<>),
        typeof(IReadOnlyCollection<>),
    ];

    public object Convert(JsonElement value, Type target)
    {
        if (value.ValueKind == JsonValueKind.Null) return NullFor(target);
        if (Nullable.GetUnderlyingType(target) is { } inner) return Convert(value, inner);
        if (nodes.IsNode(target)) return nodes.Build(target, value);
        if (target == typeof(object)) return Natural(value);
        if (target == typeof(string)) return Expect(value, JsonValueKind.String, target).GetString();
        if (target == typeof(char)) return Character(value);
        if (target == typeof(bool)) return Boolean(value);
        if (IsNumber(target)) return Number(value, target);
        if (target.IsArray && target.GetArrayRank() == 1) return Array(value, target.GetElementType());
        if (ElementOf(target) is { } element) return List(value, element);
        throw new MismatchedType($"the harness cannot build a {Describe(target)}");
    }

    public static bool IsNumber(Type type) =>
        type == typeof(int) || type == typeof(long) || type == typeof(double) || type == typeof(float)
        || type == typeof(short) || type == typeof(byte) || type == typeof(decimal) || type == typeof(uint) || type == typeof(ulong);

    public static object Number(long value, Type target) => System.Convert.ChangeType(value, target);

    public static List<JsonElement> Items(JsonElement value, string what)
    {
        if (value.ValueKind != JsonValueKind.Array) throw new InvalidInput($"Expected a JSON array for {what} but got {value.GetRawText()}");
        return value.EnumerateArray().ToList();
    }

    public static object Collection(Type target, Type element, List<object> items)
    {
        if (target.IsArray)
        {
            System.Array array = System.Array.CreateInstance(element, items.Count);
            for (int i = 0; i < items.Count; i++) array.SetValue(items[i], i);
            return array;
        }
        var list = (IList)Activator.CreateInstance(typeof(List<>).MakeGenericType(element));
        foreach (object item in items) list.Add(item);
        return list;
    }

    public static string Describe(Type type)
    {
        if (type.IsArray) return Describe(type.GetElementType()) + "[]";
        if (!type.IsGenericType) return Aliases.GetValueOrDefault(type, type.Name);
        string name = type.Name[..type.Name.IndexOf('`')];
        return name + "<" + string.Join(", ", type.GetGenericArguments().Select(Describe)) + ">";
    }

    private static readonly Dictionary<Type, string> Aliases = new()
    {
        [typeof(int)] = "int", [typeof(long)] = "long", [typeof(double)] = "double", [typeof(bool)] = "bool",
        [typeof(char)] = "char", [typeof(string)] = "string", [typeof(object)] = "object", [typeof(float)] = "float",
    };

    private static Type ElementOf(Type target)
    {
        if (!target.IsGenericType || target.GetGenericArguments().Length != 1) return null;
        return ListShapes.Contains(target.GetGenericTypeDefinition()) ? target.GetGenericArguments()[0] : null;
    }

    private static object NullFor(Type target)
    {
        if (!target.IsValueType || Nullable.GetUnderlyingType(target) != null) return null;
        throw new MismatchedType($"null cannot be passed as {Describe(target)}");
    }

    private static JsonElement Expect(JsonElement value, JsonValueKind kind, Type target)
    {
        if (value.ValueKind != kind) throw new MismatchedType($"{Shorten(value)} cannot be passed as {Describe(target)}");
        return value;
    }

    private static string Shorten(JsonElement value)
    {
        string text = value.GetRawText();
        return text.Length <= 40 ? text : text[..40] + "…";
    }

    private static char Character(JsonElement value)
    {
        string text = Expect(value, JsonValueKind.String, typeof(char)).GetString();
        if (text.Length != 1) throw new InvalidInput($"Expected a single character but got \"{text}\"");
        return text[0];
    }

    private static bool Boolean(JsonElement value)
    {
        if (value.ValueKind is JsonValueKind.True or JsonValueKind.False) return value.GetBoolean();
        throw new MismatchedType($"{Shorten(value)} cannot be passed as bool");
    }

    private static object Number(JsonElement value, Type target)
    {
        Expect(value, JsonValueKind.Number, target);
        if (target == typeof(int) && value.TryGetInt32(out int i)) return i;
        if (target == typeof(long) && value.TryGetInt64(out long l)) return l;
        if (target == typeof(double)) return value.GetDouble();
        if (target == typeof(float)) return (float)value.GetDouble();
        try
        {
            return System.Convert.ChangeType(value.TryGetInt64(out long whole) ? whole : value.GetDouble(), target);
        }
        catch (OverflowException)
        {
            throw new MismatchedType($"{Shorten(value)} does not fit in {Describe(target)}");
        }
    }

    private object Array(JsonElement value, Type element)
    {
        List<JsonElement> items = Items(value, Describe(element) + "[]");
        if (element == typeof(int)) return items.Select(e => (int)Number(e, typeof(int))).ToArray();
        if (element == typeof(long)) return items.Select(e => (long)Number(e, typeof(long))).ToArray();
        if (element == typeof(char)) return items.Select(Character).ToArray();
        if (element == typeof(string)) return items.Select(e => e.ValueKind == JsonValueKind.Null ? null : e.GetString()).ToArray();
        System.Array array = System.Array.CreateInstance(element, items.Count);
        for (int i = 0; i < items.Count; i++) array.SetValue(Convert(items[i], element), i);
        return array;
    }

    private object List(JsonElement value, Type element)
    {
        List<JsonElement> items = Items(value, "IList<" + Describe(element) + ">");
        if (element == typeof(int)) return items.Select(e => (int)Number(e, typeof(int))).ToList();
        if (element == typeof(string)) return items.Select(e => e.ValueKind == JsonValueKind.Null ? null : e.GetString()).ToList();
        var list = (IList)Activator.CreateInstance(typeof(List<>).MakeGenericType(element), items.Count);
        foreach (JsonElement item in items) list.Add(Convert(item, element));
        return list;
    }

    private static object Natural(JsonElement value) => value.ValueKind switch
    {
        JsonValueKind.String => value.GetString(),
        JsonValueKind.Number => value.TryGetInt64(out long l) ? l : value.GetDouble(),
        JsonValueKind.True => true,
        JsonValueKind.False => false,
        JsonValueKind.Array => value.EnumerateArray().Select(Natural).ToList(),
        JsonValueKind.Object => value.EnumerateObject().ToDictionary(p => p.Name, p => Natural(p.Value)),
        _ => null,
    };
}
