using System.Runtime.InteropServices;
using Microsoft.Win32.SafeHandles;

namespace Trace.Harness;

static class Native
{
    [DllImport("libc", EntryPoint = "dup", SetLastError = true)]
    private static extern int Dup(int fd);

    [DllImport("libc", EntryPoint = "dup2", SetLastError = true)]
    private static extern int Dup2(int from, int to);

    [DllImport("libc", EntryPoint = "open", SetLastError = true)]
    private static extern int Open([MarshalAs(UnmanagedType.LPUTF8Str)] string path, int flags);

    [DllImport("libc", EntryPoint = "close")]
    private static extern int Close(int fd);

    [DllImport("libc", EntryPoint = "_exit")]
    private static extern void ExitNow(int code);

    public static (TextReader Requests, Stream Replies) TakeOverStdio()
    {
        int requests = Checked(Dup(0));
        int replies = Checked(Dup(1));
        int empty = Checked(Open("/dev/null", 0));
        Checked(Dup2(empty, 0));
        Close(empty);
        Checked(Dup2(2, 1));
        var reader = new StreamReader(new FileStream(new SafeFileHandle(requests, true), FileAccess.Read, 1 << 16), new System.Text.UTF8Encoding(false));
        var writer = new FileStream(new SafeFileHandle(replies, true), FileAccess.Write, 1 << 16);
        return (reader, writer);
    }

    public static void Exit(int code)
    {
        Console.Error.Flush();
        ExitNow(code);
    }

    private static int Checked(int result)
    {
        if (result < 0) throw new IOException("Could not set up the harness pipes, errno " + Marshal.GetLastPInvokeError());
        return result;
    }
}
