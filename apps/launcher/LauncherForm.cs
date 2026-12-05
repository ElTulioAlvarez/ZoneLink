using System.Diagnostics;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Drawing;

namespace ZoneLink.Launcher;

internal sealed class LauncherForm : Form
{
    private static readonly Color Bg = LauncherTheme.Background, PanelBg = LauncherTheme.Panel, Ink = LauncherTheme.Ink, Muted = LauncherTheme.Muted, Gold = LauncherTheme.Gold, Green = LauncherTheme.Green;
    private readonly string root, config;
    private readonly TextBox appData = Field(), url = Field(true), code = Field(true);
    private readonly AdapterPicker adapters = new();
    private readonly CheckBox lan = Check("Permitir conexiones de red local (HTTP sin cifrar)"), commands = Check("Permitir control bidireccional de GAMMA");
    private readonly Button browse = Btn("Examinar"), refresh = Btn("Detectar red"), save = Btn("Guardar ajustes"), start = Btn("INICIAR ZONELINK", true), stop = Btn("Detener"), open = Btn("Abrir PDA", true), copyUrl = Btn("Copiar URL"), copyCode = Btn("Copiar código");
    private readonly Label bridgeState = LabelOf("DETENIDO", true), gameState = LabelOf("—", true), pdaState = LabelOf("—", true), commandState = LabelOf("—", true), assets = LabelOf("—"), notice = LabelOf("Configura y arranca tu terminal de campo.");
    private readonly OliveLog logs = new();
    private readonly System.Windows.Forms.Timer timer = new() { Interval = 1000 };
    private readonly HttpClient http = new(new SocketsHttpHandler { UseProxy = false, AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(2) };
    private Process? child;
    private string? expectedLan;
    private bool ready, polling, settingsValid, closing;
    private DateTime started;

    internal LauncherForm(string directory)
    {
        root = Path.GetFullPath(directory); config = Path.Combine(root, "config", "settings.json");
        Text = "ZONE//LINK — Field Terminal Launcher"; BackColor = Bg; ForeColor = Ink;
        Font = new Font("Segoe UI", 10f); AutoScaleMode = AutoScaleMode.Dpi;
        StartPosition = FormStartPosition.CenterScreen; ClientSize = new Size(850, 740); MinimumSize = new Size(650, 500);
        try { Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
        BuildLayout(); Wire();
        Shown += (_, _) => { LauncherTheme.TryDarkCaption(this); LoadSettings(); };
        SetControls();
    }
    private static TextBox Field(bool readOnly = false) => new() { ReadOnly = readOnly, Anchor = AnchorStyles.Left | AnchorStyles.Right, BackColor = LauncherTheme.Field, ForeColor = Ink, BorderStyle = BorderStyle.FixedSingle, Margin = new Padding(0, 3, 6, 3) };
    private static Label LabelOf(string text, bool accent = false) => new() { Text = text, AutoSize = true, ForeColor = accent ? Green : Muted, Anchor = AnchorStyles.Left, Margin = new Padding(0, 4, 4, 4) };
    private static CheckBox Check(string text) => new OliveCheck { Text = text, AutoSize = true, ForeColor = Ink, Margin = new Padding(0, 2, 0, 2) };
    private static Button Btn(string text, bool primary = false) => new OliveButton { Text = text, Primary = primary, AutoSize = true, MinimumSize = new Size(96, 32), Padding = new Padding(10, 2, 10, 2), Margin = new Padding(0, 2, 7, 2) };
    private static Label Heading(string text) { var l = LabelOf(text, true); l.Font = new Font("Consolas", 10f, FontStyle.Bold); l.Margin = new Padding(0, 1, 0, 5); return l; }
    private static FlowLayoutPanel Flow(params Control[] controls) { var f = new FlowLayoutPanel { AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink, Dock = DockStyle.Fill, WrapContents = true, Margin = Padding.Empty }; f.Controls.AddRange(controls); return f; }
    private static TableLayoutPanel Pair(Control main, Control action) { var p = new TableLayoutPanel { AutoSize = true, Dock = DockStyle.Fill, ColumnCount = 2, Margin = Padding.Empty }; p.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100)); p.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize)); p.Controls.Add(main, 0, 0); p.Controls.Add(action, 1, 0); return p; }
    private static TableLayoutPanel Section() { var t = new BevelTable { AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink, Dock = DockStyle.Top, ColumnCount = 1, Padding = new Padding(13, 9, 13, 9), BackColor = PanelBg, Margin = new Padding(0, 0, 0, 8) }; t.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100)); return t; }
    private static void AddRow(TableLayoutPanel table, Control c) { int i = table.RowCount++; table.RowStyles.Add(new RowStyle(SizeType.AutoSize)); table.Controls.Add(c, 0, i); }
    private void BuildLayout()
    {
        var outer = new TableLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(16), ColumnCount = 1, RowCount = 3, BackColor = Bg };
        outer.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100)); outer.RowStyles.Add(new RowStyle(SizeType.AutoSize)); outer.RowStyles.Add(new RowStyle(SizeType.Percent, 100)); outer.RowStyles.Add(new RowStyle(SizeType.AutoSize));
        Controls.Add(outer);
        var header = Section();
        var brand = LabelOf("ZONE//LINK", true); brand.Font = new Font("Consolas", 26f, FontStyle.Bold); AddRow(header, brand);
        AddRow(header, LabelOf("ANTIMATTERMX  /  ORANGUTANS ENGINEERING DIVISION  /  FIELD EDITION"));
        outer.Controls.Add(header, 0, 0);
        var stack = new TableLayoutPanel { AutoSize = true, AutoSizeMode = AutoSizeMode.GrowAndShrink, ColumnCount = 1, Margin = Padding.Empty, BackColor = Bg }; stack.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        var cfg = Section(); AddRow(cfg, Heading("01  /  CONFIGURACIÓN")); AddRow(cfg, LabelOf("Directorio appdata de Anomaly")); AddRow(cfg, Pair(appData, browse)); AddRow(cfg, lan); AddRow(cfg, Pair(adapters, refresh)); AddRow(cfg, commands); AddRow(cfg, Flow(save)); AddRow(cfg, assets); AddRow(stack, cfg);
        var status = Section(); AddRow(status, Heading("02  /  TELEMETRÍA Y CONTROL"));
        var table = new TableLayoutPanel { AutoSize = true, ColumnCount = 2, Dock = DockStyle.Fill }; table.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 160)); table.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        foreach (var pair in new[] { ("Bridge", bridgeState), ("Enlace con GAMMA", gameState), ("PDA", pdaState), ("Command Link", commandState) }) { int i = table.RowCount++; table.RowStyles.Add(new RowStyle(SizeType.AutoSize)); table.Controls.Add(LabelOf(pair.Item1), 0, i); table.Controls.Add(pair.Item2, 1, i); }
        AddRow(status, table); AddRow(status, Flow(start, stop, open)); AddRow(stack, status);
        var network = Section(); AddRow(network, Heading("03  /  CONECTAR OTRO DISPOSITIVO")); AddRow(network, LabelOf("Dirección LAN (confirmada por el bridge)")); AddRow(network, Pair(url, copyUrl)); AddRow(network, LabelOf("Código de sesión — cambia en cada arranque")); code.Font = new Font("Consolas", 14f, FontStyle.Bold); code.ForeColor = Gold; AddRow(network, Pair(code, copyCode)); AddRow(network, LabelOf("Usa únicamente una red de confianza. No se abre ningún puerto de Internet.")); AddRow(stack, network);
        var diag = Section(); AddRow(diag, Heading("04  /  DIAGNÓSTICO (sin códigos de sesión)")); AddRow(diag, logs); AddRow(stack, diag);
        outer.Controls.Add(new OliveScrollHost(stack), 0, 1);
        notice.MaximumSize = new Size(740, 0); notice.ForeColor = Gold; outer.Controls.Add(notice, 0, 2);
        outer.SizeChanged += (_, _) => notice.MaximumSize = new Size(Math.Max(160, outer.ClientSize.Width - outer.Padding.Horizontal - 8), 0);
    }
    private void Wire()
    {
        browse.Click += (_, _) => { using var d = new FolderBrowserDialog { Description = "Selecciona appdata de Anomaly", SelectedPath = Directory.Exists(appData.Text) ? appData.Text : root, ShowNewFolderButton = false }; if (d.ShowDialog(this) == DialogResult.OK) appData.Text = d.SelectedPath; };
        refresh.Click += (_, _) => RefreshNetwork((adapters.SelectedItem as LanCandidate)?.Address);
        lan.CheckedChanged += (_, _) => SetControls();
        save.Click += (_, _) => { try { Save(); notice.Text = "Configuración guardada."; } catch (Exception e) { Error(e.Message); } };
        start.Click += (_, _) => StartBridge(); stop.Click += (_, _) => StopBridge();
        open.Click += (_, _) => { try { Process.Start(new ProcessStartInfo(LauncherCore.LocalUrl) { UseShellExecute = true }); } catch (Exception e) { Error(e.Message); } };
        copyUrl.Click += (_, _) => Copy(url.Text); copyCode.Click += (_, _) => Copy(code.Text);
        timer.Tick += async (_, _) => await Poll();
        FormClosing += (_, e) => { closing = true; if (!StopBridge()) { e.Cancel = true; closing = false; } };
        FormClosed += (_, _) => { timer.Dispose(); http.Dispose(); };
    }
    private void LoadSettings()
    {
        try { var c = LauncherCore.ReadSettings(config); appData.Text = c["appData"]!.GetValue<string>(); commands.Checked = c["commands"]!.GetValue<bool>(); var ip = c["lanIP"]?.GetValue<string>(); lan.Checked = ip is not null; RefreshNetwork(ip); settingsValid = true; }
        catch (Exception e) { Error("No se pudo cargar settings.json: " + e.Message); }
        CheckAssets(); SetControls();
    }
    private void RefreshNetwork(string? preferred)
    {
        try
        {
            var list = LauncherCore.Discover(); adapters.Items.Clear(); adapters.SelectedItem = null; foreach (var n in list) adapters.Items.Add(n);
            if (list.Count > 0) { var chosen = list.FirstOrDefault(n => n.Address == preferred) ?? list[0]; adapters.SelectedItem = chosen; if (preferred is not null && chosen.Address != preferred) notice.Text = "La IP anterior cambió. Revisa la nueva interfaz antes de iniciar."; }
            else notice.Text = "No hay IPv4 privada disponible. Puedes iniciar en modo local.";
        }
        catch (Exception e) { Error("No se pudo detectar la red: " + e.Message); }
        SetControls();
    }
    private void CheckAssets() { var names = new[] { "atlas/registry.json", "atlas/lod/registry.json", "portraits/registry.json" }; int n = names.Count(x => File.Exists(Path.Combine(root, "data", "maps", x))); assets.Text = $"Registros gráficos: {n}/3 · " + (n == 3 ? "Disponibles (presencia)" : "Pendientes de extracción"); }
    private void Save()
    {
        if (child is not null) throw new InvalidOperationException("Detén el bridge antes de cambiar ajustes.");
        var ip = lan.Checked ? (adapters.SelectedItem as LanCandidate)?.Address ?? throw new InvalidOperationException("Selecciona una interfaz de red privada.") : null;
        if (ip is not null && !LauncherCore.Discover().Any(n => n.Address == ip)) throw new InvalidOperationException("La IP ya no está disponible; pulsa Detectar red.");
        LauncherCore.SaveSettings(config, appData.Text, commands.Checked, ip); expectedLan = ip; CheckAssets();
    }
    private void StartBridge()
    {
        if (child is not null) return;
        Process? p = null;
        try
        {
            Save();
            var node = Path.Combine(root, "runtime", "node", "node.exe"); var entry = Path.Combine(root, "start.mjs");
            if (!File.Exists(node) || !File.Exists(entry)) throw new FileNotFoundException("Falta el runtime privado o start.mjs. Coloca ZoneLink.exe en la raíz del portable.");
            // A preflight check is advisory; the actual bind is still authoritative.
            var probe = new TcpListener(IPAddress.Loopback, LauncherCore.Port);
            try { probe.ExclusiveAddressUse = true; probe.Start(); } catch (SocketException) { throw new InvalidOperationException("El puerto 7410 está ocupado. Cierra el bridge anterior o el programa que lo utiliza."); } finally { probe.Stop(); }
            var psi = new ProcessStartInfo(node) { WorkingDirectory = root, UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true, CreateNoWindow = true, StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8 };
            psi.ArgumentList.Add(entry);
            foreach (var key in new[] { "NODE_OPTIONS", "NODE_PATH", "ZONELINK_CONFIG", "ZONELINK_APPDATA", "ZONELINK_LAN_IP", "ZONELINK_COMMANDS" }) psi.Environment.Remove(key);
            p = new Process { StartInfo = psi, EnableRaisingEvents = true }; var owned = p;
            p.OutputDataReceived += (_, e) => { if (e.Data is { } line) Dispatch(() => Output(owned, line)); };
            p.ErrorDataReceived += (_, e) => { if (e.Data is { } line) Dispatch(() => Output(owned, line, true)); };
            p.Exited += (_, _) => Dispatch(() => OnExit(owned));
            ClearSession(); logs.Clear(); ready = false; started = DateTime.UtcNow;
            if (!p.Start()) throw new InvalidOperationException("No se pudo iniciar node.exe.");
            child = p;
            p.BeginOutputReadLine(); p.BeginErrorReadLine();
            bridgeState.Text = "INICIANDO"; notice.Text = "Esperando respuesta del bridge…"; timer.Start(); SetControls();
        }
        catch (Exception e) { if (p is not null) { if (ReferenceEquals(child, p)) StopBridge(); else p.Dispose(); } Error(e.Message); SetControls(); }
    }
    private void Dispatch(Action a) { try { if (!IsDisposed && IsHandleCreated && !closing) BeginInvoke(a); } catch (InvalidOperationException) { } }
    private void Output(Process p, string line, bool err = false)
    {
        if (!ReferenceEquals(child, p)) return;
        if (LauncherCore.IsCodeLine(line)) { if (!err && LauncherCore.Code(line) is { } secret) code.Text = secret; SetControls(); return; }
        if (!err && LauncherCore.LanUrl(line, expectedLan) is { } actual) url.Text = actual;
        if (!err && line.Trim() == "LOCAL " + LauncherCore.LocalUrl) ready = true;
        AppendLog((err ? "[ERR] " : "") + line); SetControls();
    }
    private async Task Poll()
    {
        var p = child; if (polling || p is null) return;
        if (!ready) { if (DateTime.UtcNow - started > TimeSpan.FromSeconds(12)) { notice.Text = "El bridge no confirmó el inicio. Revisa diagnóstico o detén e intenta de nuevo."; } return; }
        polling = true;
        try
        {
            var data = await http.GetStringAsync(LauncherCore.LocalUrl + "api/live"); var status = LauncherCore.ParseLive(data);
            if (!ReferenceEquals(child, p) || IsDisposed) return;
            bridgeState.Text = "EN LÍNEA"; gameState.Text = status.Link switch { "online" => "Telemetría en línea", "waiting" => "Esperando partida", "stale" => "Pausado o sin datos recientes", _ => "Estado desconocido" }; pdaState.Text = status.Pda; commandState.Text = status.Commands ? "ARMED" : "READ ONLY";
            notice.Text = expectedLan is not null && url.Text.Length == 0 ? "Esperando interfaz LAN…" : "Bridge operativo. Si el teléfono no conecta, comprueba que la red y el firewall permitan LAN privada.";
        }
        catch (Exception) { if (ReferenceEquals(child, p) && !IsDisposed) { bridgeState.Text = "SIN RESPUESTA HTTP"; gameState.Text = pdaState.Text = commandState.Text = "—"; } }
        finally { polling = false; if (!IsDisposed) SetControls(); }
    }
    private void OnExit(Process p)
    {
        if (!ReferenceEquals(child, p)) return;
        int exit = p.ExitCode; child = null; p.Dispose(); Reset(); notice.Text = $"El bridge terminó (código {exit}). Revisa el diagnóstico.";
    }
    private bool StopBridge()
    {
        var p = child; if (p is null) return true;
        try { if (!p.HasExited) { p.Kill(entireProcessTree: true); if (!p.WaitForExit(3000)) throw new InvalidOperationException("El proceso no se detuvo."); } }
        catch (Exception e) {
            bool exited; try { exited = p.HasExited; } catch { exited = false; }
            if (!exited) { Error("No se pudo detener el bridge: " + e.Message); return false; }
        }
        child = null; p.Dispose(); Reset(); notice.Text = "Bridge detenido. El próximo inicio generará un nuevo código."; return true;
    }
    private void ClearSession() { url.Clear(); code.Clear(); }
    private void Reset() { timer.Stop(); ready = false; ClearSession(); bridgeState.Text = "DETENIDO"; gameState.Text = pdaState.Text = commandState.Text = "—"; SetControls(); }
    private void SetControls()
    {
        bool idle = child is null; appData.Enabled = browse.Enabled = lan.Enabled = commands.Enabled = save.Enabled = start.Enabled = idle && settingsValid;
        adapters.Enabled = refresh.Enabled = idle && settingsValid && lan.Checked; stop.Enabled = !idle; open.Enabled = !idle && ready && bridgeState.Text == "EN LÍNEA";
        copyUrl.Enabled = !idle && url.Text.Length > 0; copyCode.Enabled = !idle && code.Text.Length > 0;
    }
    private void AppendLog(string s) { if (logs.TextLength > 24000) logs.Text = logs.Text[^16000..]; logs.AppendText(s + Environment.NewLine); }
    private void Error(string s) { notice.Text = s; AppendLog("[ERROR] " + s); }
    private void Copy(string s) { if (string.IsNullOrEmpty(s)) return; try { Clipboard.SetText(s); notice.Text = "Copiado al portapapeles."; } catch (Exception e) { Error(e.Message); } }
}
