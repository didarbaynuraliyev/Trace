using System.ComponentModel;
using System.Reflection;
using System.Text.RegularExpressions;
using Microsoft.CodeAnalysis;
using Xunit;
using Xunit.Abstractions;
using Xunit.Sdk;

namespace Trace.Harness;

sealed partial class TestRun
{
    private const int ErrorLimit = 2_000;
    private const long StartLimitMs = 10_000;

    private readonly Compiled build;
    private readonly ProjectFolders folders;
    private readonly Events events;
    private readonly long limitMs;
    private readonly int stack;
    private readonly Router output = new();
    private readonly Options options = Options.Defaults();

    private sealed record Planned(IXunitTestCase TestCase, string Group, string BaseLabel, string XunitName, bool Hidden, int Position, int Order);

    public TestRun(Compiled build, ProjectFolders folders, Events events, long limitMs, int stack)
    {
        this.build = build;
        this.folders = folders;
        this.events = events;
        this.limitMs = limitMs;
        this.stack = stack;
    }

    public void RunAll()
    {
        Console.SetOut(output);
        var framework = new XunitTestFramework(new Ignore());
        List<Planned> plan = Discover(framework).Select((testCase, order) => Plan(testCase, order)).Where(p => p != null).OrderBy(p => p.Group, StringComparer.Ordinal)
            .ThenBy(p => p.Position).ThenBy(p => p.Order).ToList();
        if (plan.Count == 0)
        {
            events.Internal("This exercise has no tests");
            return;
        }
        events.Total(plan.Count);
        using ITestFrameworkExecutor executor = framework.GetExecutor(build.Assembly.GetName());
        foreach (Planned planned in plan) RunOne(executor, planned);
        events.Done();
    }

    private List<IXunitTestCase> Discover(XunitTestFramework framework)
    {
        using ITestFrameworkDiscoverer discoverer = framework.GetDiscoverer(Reflector.Wrap(build.Assembly));
        using var sink = new DiscoverySink();
        discoverer.Find(false, sink, options);
        sink.Finished.Wait();
        return sink.Found;
    }

    private Planned Plan(IXunitTestCase testCase, int order)
    {
        Type type = ((IReflectionTypeInfo)testCase.TestMethod.TestClass.Class).Type;
        MethodInfo method = ((IReflectionMethodInfo)testCase.TestMethod.Method).MethodInfo;
        INamedTypeSymbol symbol = build.Compilation.GetTypeByMetadataName(type.FullName ?? type.Name);
        Location declared = symbol?.Locations.FirstOrDefault(l => l.IsInSource);
        string kind = folders.Kind(declared?.SourceTree?.FilePath);
        if (kind is not (ProjectFolders.Tests or ProjectFolders.Hidden)) return null;
        string group = type.GetCustomAttribute<DisplayNameAttribute>()?.DisplayName ?? type.Name;
        string explicitName = method.GetCustomAttribute<FactAttribute>()?.DisplayName;
        int position = Position(symbol, method.Name);
        return new Planned(testCase, group, explicitName ?? Humanize(method.Name), explicitName ?? method.Name,
            kind == ProjectFolders.Hidden, position, order);
    }

    private static int Position(INamedTypeSymbol type, string method)
    {
        for (INamedTypeSymbol current = type; current != null; current = current.BaseType)
        {
            Location location = current.GetMembers(method).OfType<IMethodSymbol>()
                .SelectMany(m => m.Locations).FirstOrDefault(l => l.IsInSource);
            if (location != null) return location.SourceSpan.Start;
        }
        return int.MaxValue;
    }

    private void RunOne(ITestFrameworkExecutor executor, Planned planned)
    {
        var sink = new CaseSink(this, planned);
        var worker = new Thread(() => sink.Guard(() => executor.RunTests([planned.TestCase], sink, options)), stack)
        {
            IsBackground = true,
            Name = "tests",
        };
        long waiting = ProjectHarness.Clock.ElapsedMilliseconds;
        worker.Start();
        while (!sink.Finished.Wait(5))
        {
            if (sink.Overdue(limitMs, waiting + StartLimitMs + limitMs)) return;
        }
        sink.ReportMissing();
    }

    private static string Humanize(string name)
    {
        string spaced = Boundary().Replace(name.Replace('_', ' '), " ").Trim();
        return string.Join(' ', spaced.Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Select(word => word.All(char.IsUpper) && word.Length > 1 ? word : word.ToLowerInvariant()));
    }

    [GeneratedRegex(@"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])")]
    private static partial Regex Boundary();

    [GeneratedRegex(@"\bin (?<file>.+):line (?<line>\d+)\s*$")]
    private static partial Regex FrameLine();

    private TestReport Begin(Planned planned, string displayName)
    {
        string suffix = displayName.Length > planned.XunitName.Length && displayName.StartsWith(planned.XunitName, StringComparison.Ordinal)
            ? " " + displayName[planned.XunitName.Length..].Trim()
            : "";
        var report = new TestReport(planned.BaseLabel + suffix, planned.Group, planned.Hidden);
        output.Restart();
        events.Start(report);
        return report;
    }

    private void Finish(TestReport report, string helperOutput)
    {
        report.Stdout = output.Text() + (helperOutput ?? "");
        events.Report(report);
    }

    private void TimedOut(TestReport report)
    {
        report.Status = "time_limit";
        report.Error = $"Still running after {limitMs} ms, the limit for one test";
        report.Stdout = output.Text();
        events.Report(report);
    }

    private void Failed(TestReport report, IFailureInformation failure)
    {
        string type = failure.ExceptionTypes.FirstOrDefault() ?? "System.Exception";
        string message = failure.Messages.FirstOrDefault() ?? "";
        if (IsAssertion(type))
        {
            report.Status = "wrong_answer";
            string text = message.Trim().Length > 0 ? message.Trim() : "Assertion failed";
            report.Error = text.Length <= ErrorLimit ? text : text[..ErrorLimit] + "…";
        }
        else
        {
            report.Status = "runtime_error";
            report.Error = message.Length > 0 ? type + ": " + message : type;
        }
        Locate(report, failure.StackTraces ?? []);
    }

    private void Crashed(TestReport report, Exception error)
    {
        Exception shown = Failures.Unwrap(error);
        report.Status = "runtime_error";
        report.Error = Failures.Describe(shown);
        Locate(report, [shown.StackTrace ?? ""]);
    }

    private void Locate(TestReport report, string[] traces)
    {
        (string File, int Line)? at = Enumerable.Reverse(traces).Select(t => FirstFrame(t, ProjectFolders.User)).FirstOrDefault(f => f != null)
            ?? traces.Select(t => FirstFrame(t, ProjectFolders.Tests)).FirstOrDefault(f => f != null);
        if (at is not { } found) return;
        report.ErrorFile = found.File;
        report.ErrorLine = found.Line;
    }

    private (string File, int Line)? FirstFrame(string trace, string kind)
    {
        foreach (string line in (trace ?? "").Split('\n'))
        {
            Match match = FrameLine().Match(line.TrimEnd('\r'));
            if (match.Success && folders.Kind(match.Groups["file"].Value) == kind)
            {
                return (Path.GetFileName(match.Groups["file"].Value), int.Parse(match.Groups["line"].Value));
            }
        }
        return null;
    }

    private static bool IsAssertion(string typeName)
    {
        Type type = AppDomain.CurrentDomain.GetAssemblies().Select(a => a.GetType(typeName, false)).FirstOrDefault(t => t != null);
        return type != null ? typeof(IAssertionException).IsAssignableFrom(type) : typeName.StartsWith("Xunit.Sdk.", StringComparison.Ordinal);
    }

    private sealed class CaseSink(TestRun run, Planned planned) : IMessageSink
    {
        private readonly object gate = new();
        private TestReport current;
        private bool reported;
        private bool abandoned;

        public ManualResetEventSlim Finished { get; } = new();

        public bool OnMessage(IMessageSinkMessage message)
        {
            lock (gate)
            {
                if (abandoned) return false;
                Handle(message);
                return true;
            }
        }

        private void Handle(IMessageSinkMessage message)
        {
            switch (message)
            {
                case ITestStarting starting:
                    current = run.Begin(planned, starting.Test.DisplayName);
                    break;
                case ITestSkipped when current != null:
                    current.Status = "skipped";
                    break;
                case ITestFailed failed when current != null:
                    run.Failed(current, failed);
                    break;
                case ITestFinished finished when current != null:
                    run.Finish(current, finished.Output);
                    current = null;
                    reported = true;
                    break;
                case IErrorMessage error:
                    Fail(error);
                    break;
                case ITestAssemblyFinished:
                    Finished.Set();
                    break;
            }
        }

        private void Fail(IFailureInformation failure)
        {
            if (current == null) current = run.Begin(planned, planned.XunitName);
            run.Failed(current, failure);
        }

        public void Guard(Action action)
        {
            try
            {
                action();
            }
            catch (Exception e)
            {
                lock (gate)
                {
                    current ??= run.Begin(planned, planned.XunitName);
                    run.Crashed(current, e);
                    Finished.Set();
                }
            }
        }

        public bool Overdue(long limitMs, long startDeadline)
        {
            lock (gate)
            {
                bool late = current != null ? current.Elapsed > limitMs : ProjectHarness.Clock.ElapsedMilliseconds > startDeadline;
                if (!late) return false;
                abandoned = true;
                run.TimedOut(current ?? run.Begin(planned, planned.XunitName));
                return true;
            }
        }

        public void ReportMissing()
        {
            lock (gate)
            {
                if (current != null) run.Finish(current, null);
                else if (!reported) run.Finish(Missing(), null);
                abandoned = true;
            }
        }

        private TestReport Missing()
        {
            TestReport report = run.Begin(planned, planned.XunitName);
            report.Status = "runtime_error";
            report.Error = "The test did not run";
            return report;
        }
    }

    private sealed class DiscoverySink : IMessageSink, IDisposable
    {
        public List<IXunitTestCase> Found { get; } = [];
        public ManualResetEventSlim Finished { get; } = new();

        public bool OnMessage(IMessageSinkMessage message)
        {
            if (message is ITestCaseDiscoveryMessage discovered && discovered.TestCase is IXunitTestCase testCase)
            {
                lock (Found) Found.Add(testCase);
            }
            if (message is IDiscoveryCompleteMessage) Finished.Set();
            return true;
        }

        public void Dispose() => Finished.Dispose();
    }

    private sealed class Ignore : IMessageSink
    {
        public bool OnMessage(IMessageSinkMessage message) => true;
    }

    private sealed class Options : ITestFrameworkDiscoveryOptions, ITestFrameworkExecutionOptions
    {
        private readonly Dictionary<string, object> values = [];

        public static Options Defaults()
        {
            var options = new Options();
            options.SetValue("xunit.discovery.PreEnumerateTheories", true);
            options.SetValue("xunit.discovery.MethodDisplay", "Method");
            options.SetValue("xunit.discovery.MethodDisplayOptions", "None");
            options.SetValue("xunit.execution.DisableParallelization", true);
            options.SetValue("xunit.execution.SynchronousMessageReporting", true);
            options.SetValue("xunit.execution.MaxParallelThreads", 1);
            return options;
        }

        public TValue GetValue<TValue>(string name) => values.TryGetValue(name, out object value) && value is TValue typed ? typed : default;

        public void SetValue<TValue>(string name, TValue value) => values[name] = value;
    }

    private sealed class Router : TextWriter
    {
        private volatile Capture current = new(16_384);

        public override System.Text.Encoding Encoding => System.Text.Encoding.UTF8;

        public void Restart() => current = new Capture(16_384);

        public string Text() => current.Text();

        public override void Write(char value) => current.Write(value);

        public override void Write(string value) => current.Write(value);

        public override void Write(char[] buffer, int index, int count) => current.Write(buffer, index, count);
    }
}
