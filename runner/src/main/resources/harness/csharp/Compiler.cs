using System.Reflection;
using System.Runtime.Loader;
using System.Text;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Emit;
using Microsoft.CodeAnalysis.Text;

namespace Trace.Harness;

sealed record Source(string Path, string Text);

sealed record CompileError(string File, int Line, int Column, string Message);

sealed record Compiled(Assembly Assembly, CSharpCompilation Compilation, IReadOnlyList<CompileError> Errors)
{
    public bool Ok => Errors.Count == 0;
}

static class Compiler
{
    public const string GlobalsPath = "<trace>/Globals.cs";
    private const int MaxErrors = 50;

    private const string Globals = """
        global using System;
        global using System.Collections.Generic;
        global using System.Linq;
        global using System.Text;
        global using System.Threading;
        global using System.Threading.Tasks;
        """;

    private static readonly CSharpParseOptions ParseOptions =
        new(LanguageVersion.CSharp14, DocumentationMode.None, SourceCodeKind.Regular);

    private static readonly CSharpCompilationOptions Options = new CSharpCompilationOptions(OutputKind.DynamicallyLinkedLibrary)
        .WithOptimizationLevel(OptimizationLevel.Release)
        .WithAllowUnsafe(false)
        .WithNullableContextOptions(NullableContextOptions.Disable)
        .WithOverflowChecks(false)
        .WithPlatform(Platform.AnyCpu);

    private static readonly string[] TestAssemblies = ["xunit.assert.dll", "xunit.core.dll", "xunit.abstractions.dll"];

    public static Source Read(string path, string shownAs) => new(shownAs, File.ReadAllText(path, Encoding.UTF8));

    public static SyntaxTree Parse(Source source) =>
        CSharpSyntaxTree.ParseText(SourceText.From(source.Text, Encoding.UTF8), ParseOptions, source.Path);

    public static bool Declares(SyntaxTree tree, string typeName) =>
        tree.GetRoot().DescendantNodes(n => n is CompilationUnitSyntax or BaseNamespaceDeclarationSyntax)
            .OfType<BaseTypeDeclarationSyntax>().Any(t => t.Identifier.ValueText == typeName);

    public static Compiled Compile(string name, IReadOnlyList<SyntaxTree> trees, bool tests, Func<string, bool> editable, bool exactLines)
    {
        List<SyntaxTree> all = [Parse(new Source(GlobalsPath, Globals)), .. trees];
        CSharpCompilationOptions options = Options.WithOptimizationLevel(exactLines ? OptimizationLevel.Debug : OptimizationLevel.Release);
        CSharpCompilation compilation = CSharpCompilation.Create(name, all, References(tests), options);
        using var pe = new MemoryStream();
        using var pdb = new MemoryStream();
        EmitResult result = compilation.Emit(pe, pdb, options: new EmitOptions(debugInformationFormat: DebugInformationFormat.PortablePdb));
        if (!result.Success) return new Compiled(null, compilation, Errors(result.Diagnostics, editable));
        pe.Position = 0;
        pdb.Position = 0;
        Assembly assembly = AssemblyLoadContext.Default.LoadFromStream(pe, pdb);
        AssemblyLoadContext.Default.Resolving += (_, wanted) => wanted.Name == name ? assembly : null;
        return new Compiled(assembly, compilation, []);
    }

    private static List<CompileError> Errors(IEnumerable<Diagnostic> diagnostics, Func<string, bool> editable)
    {
        List<CompileError> errors = diagnostics.Where(d => d.Severity == DiagnosticSeverity.Error).Select(Describe)
            .OrderBy(e => e.File == null ? 1 : 0).ToList();
        List<CompileError> own = errors.Where(e => e.File != null && editable(e.File)).ToList();
        List<CompileError> shown = own.Count > 0 ? own : errors;
        return shown.Take(MaxErrors).ToList();
    }

    private static CompileError Describe(Diagnostic diagnostic)
    {
        FileLinePositionSpan span = diagnostic.Location.GetLineSpan();
        string path = diagnostic.Location.IsInSource ? span.Path : null;
        if (path == GlobalsPath) path = null;
        int line = path == null ? 1 : span.StartLinePosition.Line + 1;
        int column = path == null ? 1 : span.StartLinePosition.Character + 1;
        return new CompileError(path, line, column, diagnostic.GetMessage(System.Globalization.CultureInfo.InvariantCulture));
    }

    private static List<MetadataReference> References(bool tests)
    {
        string home = AppContext.BaseDirectory;
        IEnumerable<string> files = Directory.EnumerateFiles(Path.Combine(home, "ref"), "*.dll");
        if (tests) files = files.Concat(TestAssemblies.Select(f => Path.Combine(home, f)));
        return files.Select(f => (MetadataReference)MetadataReference.CreateFromFile(f)).ToList();
    }
}
