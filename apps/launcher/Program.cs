namespace ZoneLink.Launcher;
internal static class Program
{
    [STAThread]
    static void Main()
    {
        ApplicationConfiguration.Initialize();
        using var mutex = new System.Threading.Mutex(true, @"Local\ZoneLink.Launcher.Release02", out bool first);
        if (!first) { MessageBox.Show("ZoneLink Launcher ya está abierto.", "ZONE//LINK"); return; }
        Application.Run(new LauncherForm(AppContext.BaseDirectory));
    }
}
