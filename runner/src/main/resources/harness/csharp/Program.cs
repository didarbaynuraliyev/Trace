namespace Trace.Harness;

public static class Program
{
    public static int Main(string[] args)
    {
        if (args.Length == 1 && args[0] == "harness") return FunctionHarness.Run();
        if (args.Length == 2 && args[0] == "projects") return ProjectHarness.Run(args[1]);
        Console.Error.WriteLine("Usage: TraceHarness harness | TraceHarness projects <config json>");
        return 2;
    }
}
