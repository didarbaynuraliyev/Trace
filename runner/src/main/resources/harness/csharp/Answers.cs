using System.Buffers;
using System.Collections;
using System.Runtime.CompilerServices;
using System.Text.Encodings.Web;
using System.Text.Json;

namespace Trace.Harness;

sealed class Answers(Nodes nodes)
{
    public static readonly JsonWriterOptions Writing = new()
    {
        Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping,
        SkipValidation = true,
        MaxDepth = 4096,
    };

    private const int MaxDepth = 2000;
    private static readonly HashSet<string> Structures = ["ListNode", "TreeNode", "Node"];

    public byte[] Json(object value, string declaredJavaType)
    {
        var buffer = new ArrayBufferWriter<byte>();
        using (var writer = new Utf8JsonWriter(buffer, Writing))
        {
            if (value == null && declaredJavaType != null && Structures.Contains(declaredJavaType.Trim()))
            {
                writer.WriteStartArray();
                writer.WriteEndArray();
            }
            else
            {
                Write(writer, value, 0);
            }
        }
        return buffer.WrittenSpan.ToArray();
    }

    public void Write(Utf8JsonWriter writer, object value, int depth)
    {
        if (depth > MaxDepth) throw new InvalidOperationException("The answer is nested too deeply");
        switch (value)
        {
            case null: writer.WriteNullValue(); return;
            case string text: writer.WriteStringValue(text); return;
            case char c: writer.WriteStringValue(c.ToString()); return;
            case bool b: writer.WriteBooleanValue(b); return;
            case int i: writer.WriteNumberValue(i); return;
            case long l: writer.WriteNumberValue(l); return;
            case double d: WriteDouble(writer, d); return;
            case float f: WriteDouble(writer, f); return;
            case decimal m: writer.WriteNumberValue(m); return;
            case short or byte or sbyte or ushort or uint: writer.WriteNumberValue(System.Convert.ToInt64(value)); return;
            case ulong u: writer.WriteNumberValue(u); return;
        }
        if (nodes.IsNode(value)) nodes.Write(writer, value, this);
        else if (!WriteFast(writer, value)) WriteObject(writer, value, depth);
    }

    private void WriteObject(Utf8JsonWriter writer, object value, int depth)
    {
        switch (value)
        {
            case IDictionary map:
                writer.WriteStartObject();
                foreach (DictionaryEntry entry in map)
                {
                    writer.WritePropertyName(System.Convert.ToString(entry.Key, System.Globalization.CultureInfo.InvariantCulture) ?? "null");
                    Write(writer, entry.Value, depth + 1);
                }
                writer.WriteEndObject();
                return;
            case ITuple tuple:
                writer.WriteStartArray();
                for (int i = 0; i < tuple.Length; i++) Write(writer, tuple[i], depth + 1);
                writer.WriteEndArray();
                return;
            case IEnumerable items:
                writer.WriteStartArray();
                foreach (object item in items) Write(writer, item, depth + 1);
                writer.WriteEndArray();
                return;
            default:
                writer.WriteStringValue(value.ToString());
                return;
        }
    }

    private static bool WriteFast(Utf8JsonWriter writer, object value)
    {
        switch (value)
        {
            case int[] ints: Numbers(writer, ints); return true;
            case List<int> ints: Numbers(writer, ints); return true;
            case long[] longs:
                writer.WriteStartArray();
                foreach (long l in longs) writer.WriteNumberValue(l);
                writer.WriteEndArray();
                return true;
            case string[] texts: Texts(writer, texts); return true;
            case List<string> texts: Texts(writer, texts); return true;
            default: return false;
        }
    }

    private static void Numbers(Utf8JsonWriter writer, IEnumerable<int> values)
    {
        writer.WriteStartArray();
        foreach (int v in values) writer.WriteNumberValue(v);
        writer.WriteEndArray();
    }

    private static void Texts(Utf8JsonWriter writer, IEnumerable<string> values)
    {
        writer.WriteStartArray();
        foreach (string v in values)
        {
            if (v == null) writer.WriteNullValue();
            else writer.WriteStringValue(v);
        }
        writer.WriteEndArray();
    }

    private static void WriteDouble(Utf8JsonWriter writer, double value)
    {
        if (double.IsNaN(value)) writer.WriteStringValue("NaN");
        else if (double.IsPositiveInfinity(value)) writer.WriteStringValue("Infinity");
        else if (double.IsNegativeInfinity(value)) writer.WriteStringValue("-Infinity");
        else writer.WriteNumberValue(value);
    }
}
