// Runs a C# submission for the Java judge, inside the same sandbox.
//
// The judge writes one JSON object per line to stdin: first the setup, then one test case
// at a time. Every request gets exactly one JSON line back on the original stdout. The
// judge computes expected answers with the Java reference and compares them itself; this
// program only compiles the user's file, converts inputs, calls the user's code, measures
// it and converts the result. The protocol is the one harness/python/harness.py speaks.

using System.Buffers;
using System.Diagnostics;
using System.Reflection;
using System.Text.Json;
using Microsoft.CodeAnalysis;

namespace Trace.Harness;

static class FunctionHarness
{
    public const string UserFile = "Solution.cs";
    private const long DefaultStackBytes = 256L << 20;
    private const long ReplyGraceMs = 1_500;

    public static int Run()
    {
        (TextReader requests, Stream replies) = Native.TakeOverStdio();
        using JsonDocument setup = JsonDocument.Parse(requests.ReadLine() ?? "{}", Json.Reading);
        Spec spec = Spec.Of(setup.RootElement.GetProperty("spec"));
        int stack = (int)Math.Min(int.MaxValue, Json.Number(setup.RootElement, "stackBytes", DefaultStackBytes));
        Submission submission;
        try
        {
            submission = new Submission(Json.Text(setup.RootElement, "file", UserFile), spec);
        }
        catch (Rejected rejected)
        {
            Send(replies, rejected.Reply);
            Native.Exit(0);
            return 0;
        }
        Send(replies, Reply.Ready());
        for (string line = requests.ReadLine(); line != null; line = requests.ReadLine())
        {
            Send(replies, Answer(submission, line, stack));
            GC.Collect();
        }
        Native.Exit(0);
        return 0;
    }

    private static Reply Answer(Submission submission, string line, int stack)
    {
        long started = Stopwatch.GetTimestamp();
        using JsonDocument request = JsonDocument.Parse(line, Json.Reading);
        JsonElement input = request.RootElement.GetProperty("input");
        Func<byte[]> call;
        try
        {
            call = submission.Fast.Prepare(input);
        }
        catch (InvalidInput e)
        {
            return Reply.Invalid(e.Message);
        }
        catch (Exception e)
        {
            return Reply.Failed(e, null, 0, "");
        }
        long limit = Json.Number(request.RootElement, "limitMs", 2000);
        Outcome outcome = Execution.Run(call, limit, stack);
        if (!outcome.NeedsExactLine) return outcome.ToReply(null);
        long budget = limit + ReplyGraceMs - (long)Stopwatch.GetElapsedTime(started).TotalMilliseconds;
        return outcome.ToReply(submission.ExactLine(input, outcome.Error, budget, stack));
    }

    private static void Send(Stream replies, Reply reply)
    {
        byte[] bytes;
        try
        {
            bytes = reply.ToJson();
        }
        catch (Exception e)
        {
            bytes = Reply.Unreadable(e, reply).ToJson();
        }
        replies.Write(bytes);
        replies.WriteByte((byte)'\n');
        replies.Flush();
    }
}

sealed class Submission
{
    private const long MinimumRerunMs = 50;

    private readonly Spec spec;
    private readonly List<SyntaxTree> trees;
    private Session precise;

    public Session Fast { get; }

    public Submission(string path, Spec spec)
    {
        this.spec = spec;
        SyntaxTree user = Compiler.Parse(Compiler.Read(path, FunctionHarness.UserFile));
        string support = SupportSource.For(spec.Support, name => Compiler.Declares(user, name));
        trees = [user];
        if (support.Length > 0) trees.Add(Compiler.Parse(new Source("<trace>/Support.cs", support)));
        Fast = new Session(Build("Submission", false), spec);
    }

    public int? ExactLine(JsonElement input, Exception original, long budgetMs, int stack)
    {
        long started = Stopwatch.GetTimestamp();
        try
        {
            precise ??= new Session(Build("SubmissionLines", true), spec);
            long left = budgetMs - (long)Stopwatch.GetElapsedTime(started).TotalMilliseconds;
            if (left < MinimumRerunMs) return null;
            Outcome again = Execution.Run(precise.Prepare(input), left, stack);
            Exception shown = Failures.Unwrap(original);
            return again.Error is { } error && Failures.Unwrap(error).GetType().FullName == shown.GetType().FullName
                ? Failures.Line(error)
                : null;
        }
        catch (Exception)
        {
            return null;
        }
    }

    private Assembly Build(string name, bool exactLines)
    {
        Compiled build = Compiler.Compile(name, trees, false, file => file == FunctionHarness.UserFile, exactLines);
        if (!build.Ok) throw new Rejected(Reply.CompileErrors(build.Errors.Select(e => e with { File = FunctionHarness.UserFile }).ToList()));
        return build.Assembly;
    }
}

sealed record Outcome(byte[] Value, Exception Error, bool TimedOut, double Millis, string Stdout)
{
    public bool NeedsExactLine => !TimedOut && Error != null && Error is not WrongAnswer
        && Failures.Unwrap(Error) is not (OutOfMemoryException or InsufficientExecutionStackException);

    public Reply ToReply(int? exactLine)
    {
        if (TimedOut) return Reply.TimedOut(Millis, Stdout);
        if (Error is WrongAnswer wrong) return Reply.Wrong(wrong.Message, Millis, Stdout);
        if (Error != null) return Reply.Failed(Error, exactLine, Millis, Stdout);
        return Reply.Value(Value, Millis, Stdout);
    }
}

static class Execution
{
    private const int StdoutLimit = 16_384;

    private sealed class Box
    {
        public byte[] Value;
        public Exception Error;
        public double Millis;
    }

    public static Outcome Run(Func<byte[]> call, long limitMs, int stack)
    {
        var box = new Box();
        var capture = new Capture(StdoutLimit);
        var worker = new Thread(() => Call(call, box), stack) { IsBackground = true, Name = "solution" };
        TextWriter previous = Console.Out;
        Console.SetOut(capture);
        long start = Stopwatch.GetTimestamp();
        bool finished;
        try
        {
            worker.Start();
            finished = worker.Join(TimeSpan.FromMilliseconds(Math.Max(1, limitMs)));
        }
        finally
        {
            Console.SetOut(previous);
        }
        if (!finished) return new Outcome(null, null, true, Stopwatch.GetElapsedTime(start).TotalMilliseconds, capture.Text());
        return new Outcome(box.Value, box.Error, false, box.Millis, capture.Text());
    }

    private static void Call(Func<byte[]> call, Box box)
    {
        long start = Stopwatch.GetTimestamp();
        try
        {
            box.Value = call();
        }
        catch (Exception e)
        {
            box.Error = e;
        }
        box.Millis = Stopwatch.GetElapsedTime(start).TotalMilliseconds;
    }
}

sealed class Capture(int limit) : TextWriter
{
    private readonly System.Text.StringBuilder text = new();
    private long size;

    public override System.Text.Encoding Encoding => System.Text.Encoding.UTF8;

    public override void Write(char value)
    {
        lock (text)
        {
            if (size < limit) text.Append(value);
            size++;
        }
    }

    public override void Write(string value)
    {
        if (value == null) return;
        lock (text)
        {
            long room = limit - size;
            if (room > 0) text.Append(value, 0, (int)Math.Min(room, value.Length));
            size += value.Length;
        }
    }

    public override void Write(char[] buffer, int index, int count) => Write(new string(buffer, index, count));

    public string Text()
    {
        lock (text)
        {
            return text.ToString();
        }
    }
}

sealed class Reply
{
    private readonly Action<Utf8JsonWriter> body;

    private Reply(Action<Utf8JsonWriter> body)
    {
        this.body = body;
    }

    public double Millis { get; private init; }
    public string Stdout { get; private init; } = "";

    public static Reply Ready() => new(w => w.WriteBoolean("ready", true));

    public static Reply SignatureError(string message) => new(w => w.WriteString("signatureError", message));

    public static Reply Invalid(string message) => new(w => w.WriteString("invalid", message));

    public static Reply CompileErrors(IReadOnlyList<CompileError> errors) => new(w =>
    {
        w.WriteStartArray("compileErrors");
        foreach (CompileError e in errors)
        {
            w.WriteStartObject();
            w.WriteString("file", e.File);
            w.WriteNumber("line", e.Line);
            w.WriteNumber("column", e.Column);
            w.WriteString("message", e.Message);
            w.WriteEndObject();
        }
        w.WriteEndArray();
    });

    public static Reply Value(byte[] json, double millis, string stdout) =>
        Timed(w => { w.WritePropertyName("value"); w.WriteRawValue(json, skipInputValidation: true); }, millis, stdout);

    public static Reply Wrong(string message, double millis, string stdout) => Timed(w => w.WriteString("wrong", message), millis, stdout);

    public static Reply TimedOut(double millis, string stdout) => Timed(w => w.WriteBoolean("timedOut", true), millis, stdout);

    public static Reply Failed(Exception error, int? exactLine, double millis, string stdout)
    {
        Exception shown = Failures.Unwrap(error);
        int? line = exactLine ?? Failures.Line(error);
        return Timed(w =>
        {
            w.WriteString("error", Failures.Describe(shown));
            if (line is { } l) w.WriteNumber("line", l);
            else w.WriteNull("line");
        }, millis, stdout);
    }

    public static Reply Unreadable(Exception error, Reply original) => Timed(w =>
    {
        w.WriteString("error", "The answer could not be read: " + Failures.Describe(error));
        w.WriteNull("line");
    }, original.Millis, original.Stdout);

    private static Reply Timed(Action<Utf8JsonWriter> body, double millis, string stdout) => new(w =>
    {
        body(w);
        w.WriteNumber("millis", millis);
        w.WriteString("stdout", stdout);
    })
    {
        Millis = millis,
        Stdout = stdout,
    };

    public byte[] ToJson()
    {
        var buffer = new ArrayBufferWriter<byte>();
        using (var writer = new Utf8JsonWriter(buffer, Answers.Writing))
        {
            writer.WriteStartObject();
            body(writer);
            writer.WriteEndObject();
        }
        return buffer.WrittenSpan.ToArray();
    }
}

static class Failures
{
    public static Exception Unwrap(Exception error)
    {
        Exception current = error;
        while (current is System.Reflection.TargetInvocationException or TypeInitializationException
               || current is AggregateException { InnerExceptions.Count: 1 })
        {
            if (current.InnerException == null) break;
            current = current.InnerException;
        }
        return current;
    }

    public static string Describe(Exception error)
    {
        string name = error.GetType().FullName ?? error.GetType().Name;
        return string.IsNullOrEmpty(error.Message) ? name : name + ": " + error.Message;
    }

    public static int? Line(Exception error) =>
        UserLine(Unwrap(error), FunctionHarness.UserFile) ?? UserLine(error, FunctionHarness.UserFile);

    public static int? UserLine(Exception error, string file)
    {
        StackFrame[] frames = new StackTrace(error, true).GetFrames();
        foreach (StackFrame frame in frames)
        {
            if (frame.GetFileName() == file && frame.GetFileLineNumber() > 0) return frame.GetFileLineNumber();
        }
        return null;
    }
}
