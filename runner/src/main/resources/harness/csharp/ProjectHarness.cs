// Runs a C# project exercise with xUnit for the Java judge.
//
// The judge passes a JSON config as the only argument. Results go to the events file, one
// JSON object per line, so the judge can still read them after it had to stop the run:
//
//   {"event": "compile", "errors": [...]}   the user's files do not compile
//   {"event": "total", "count": n}          tests found
//   {"event": "start", "label", "group", "hidden", "atMs"}
//   {"event": "report", ...}                one finished test, in the judge's report shape
//   {"event": "internal", "message"}        the exercise itself is broken
//   {"event": "done"}
//
// The same events as harness/python/projects.py, so HarnessProjectJudge reads both.

using System.Buffers;
using System.Diagnostics;
using System.Text.Json;
using Microsoft.CodeAnalysis;

namespace Trace.Harness;

static class ProjectHarness
{
    private const long DefaultStackBytes = 256L << 20;
    public static readonly Stopwatch Clock = Stopwatch.StartNew();

    public static int Run(string configJson)
    {
        using JsonDocument config = JsonDocument.Parse(configJson, Json.Reading);
        JsonElement root = config.RootElement;
        var folders = new ProjectFolders(Json.Text(root, "root", "/job"));
        using var events = new Events(Json.Text(root, "events", Path.Combine(folders.Root, "work", "events.jsonl")));
        long limit = Json.Number(root, "limitMs", 2000);
        int stack = (int)Math.Min(int.MaxValue, Json.Number(root, "stackBytes", DefaultStackBytes));
        List<SyntaxTree> trees = folders.Sources().Select(Compiler.Parse).ToList();
        Compiled build = Compiler.Compile("Exercise", trees, true, folders.IsUser, true);
        if (!build.Ok)
        {
            events.Compile(build.Errors.Select(e => e with { File = e.File == null ? null : Path.GetFileName(e.File) }).ToList());
            Native.Exit(0);
        }
        new TestRun(build, folders, events, limit, stack).RunAll();
        Native.Exit(0);
        return 0;
    }
}

sealed class ProjectFolders
{
    public const string User = "user";
    public const string Tests = "tests";
    public const string Hidden = "hidden";

    public string Root { get; }

    public ProjectFolders(string root)
    {
        Root = Path.GetFullPath(root);
    }

    public IEnumerable<Source> Sources() =>
        new[] { User, Tests, Hidden }.SelectMany(Files).Select(path => Compiler.Read(path, path));

    public bool IsUser(string path) => Kind(path) == User;

    public string Kind(string path)
    {
        if (string.IsNullOrEmpty(path)) return null;
        string folder = Path.GetFileName(Path.GetDirectoryName(Path.GetFullPath(path)));
        return Path.GetDirectoryName(Path.GetDirectoryName(Path.GetFullPath(path))) == Root ? folder : null;
    }

    private IEnumerable<string> Files(string kind)
    {
        string folder = Path.Combine(Root, kind);
        if (!Directory.Exists(folder)) return [];
        return Directory.EnumerateFiles(folder, "*.cs").Order(StringComparer.Ordinal);
    }
}

sealed class Events : IDisposable
{
    private readonly FileStream file;
    private readonly object gate = new();

    public Events(string path)
    {
        Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
        file = new FileStream(path, FileMode.Append, FileAccess.Write, FileShare.ReadWrite);
    }

    public void Compile(IReadOnlyList<CompileError> errors) => Emit("compile", w =>
    {
        w.WriteStartArray("errors");
        foreach (CompileError e in errors)
        {
            w.WriteStartObject();
            if (e.File == null) w.WriteNull("file");
            else w.WriteString("file", e.File);
            w.WriteNumber("line", e.Line);
            w.WriteNumber("column", e.Column);
            w.WriteString("message", e.Message);
            w.WriteEndObject();
        }
        w.WriteEndArray();
    });

    public void Total(int count) => Emit("total", w => w.WriteNumber("count", count));

    public void Internal(string message) => Emit("internal", w => w.WriteString("message", message));

    public void Done() => Emit("done", _ => { });

    public void Start(TestReport test) => Emit("start", w =>
    {
        w.WriteString("label", test.Label);
        w.WriteString("group", test.Group);
        w.WriteBoolean("hidden", test.Hidden);
        w.WriteNumber("atMs", Math.Round(test.StartedAt, 2));
    });

    public void Report(TestReport test) => Emit("report", test.Write);

    private void Emit(string name, Action<Utf8JsonWriter> body)
    {
        var buffer = new ArrayBufferWriter<byte>();
        using (var writer = new Utf8JsonWriter(buffer, Answers.Writing))
        {
            writer.WriteStartObject();
            writer.WriteString("event", name);
            body(writer);
            writer.WriteEndObject();
        }
        lock (gate)
        {
            file.Write(buffer.WrittenSpan);
            file.WriteByte((byte)'\n');
            file.Flush();
        }
    }

    public void Dispose() => file.Dispose();
}

sealed class TestReport(string label, string group, bool hidden)
{
    private const int StdoutLimit = 16_384;

    public string Label { get; } = label;
    public string Group { get; } = group;
    public bool Hidden { get; } = hidden;
    public double StartedAt { get; } = ProjectHarness.Clock.Elapsed.TotalMilliseconds;
    public string Status { get; set; } = "passed";
    public string Error { get; set; }
    public string ErrorFile { get; set; }
    public int ErrorLine { get; set; }
    public string Stdout { get; set; } = "";

    public double Elapsed => ProjectHarness.Clock.Elapsed.TotalMilliseconds - StartedAt;

    public void Write(Utf8JsonWriter w)
    {
        w.WriteString("label", Label);
        w.WriteString("group", Group);
        w.WriteBoolean("hidden", Hidden);
        w.WriteString("status", Status);
        w.WriteNumber("timeMs", Math.Round(Elapsed, 2));
        if (Stdout.Length > 0) w.WriteString("stdout", Stdout.Length > StdoutLimit ? Stdout[..StdoutLimit] : Stdout);
        if (Error != null) w.WriteString("error", Error);
        if (ErrorFile != null)
        {
            w.WriteString("errorFile", ErrorFile);
            w.WriteNumber("errorLine", ErrorLine);
        }
    }
}
