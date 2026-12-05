using System.Text.Json.Nodes;
using ZoneLink.Launcher;

int count = 0;
void Check(bool b, string n) { if (!b) throw new Exception("FAIL: " + n); Console.WriteLine("[OK] " + n); count++; }
void Reject(Action a, string n) { try { a(); } catch { Check(true, n); return; } Check(false, n); }
Check(LauncherCore.IsPrivate("192.168.1.84") && LauncherCore.IsPrivate("10.0.0.1") && LauncherCore.IsPrivate("172.31.0.1"), "RFC1918 accepted");
Check(new[] {"127.0.0.1", "169.254.1.1", "8.8.8.8", "172.32.0.1", "::1", "0.0.0.0", "192.168.1", "192.168.001.1"}.All(x => !LauncherCore.IsPrivate(x)), "nonprivate and noncanonical rejected");
var r = LauncherCore.Rank(new[] {new LanCandidate("192.168.56.1", "Virtual", false, true), new LanCandidate("192.168.1.84", "Wi-Fi", true, true), new LanCandidate("10.8.0.2", "VPN", true, false), new LanCandidate("8.8.8.8", "Public", true, true), new LanCandidate("192.168.1.84", "Duplicate", false, false)});
Check(r.Count == 3 && r[0].Address == "192.168.1.84" && r[1].Address == "10.8.0.2", "gateway ranking and deduplication");
Check(LauncherCore.Code("SESSION CODE: NACZNEAUTP") == "NACZNEAUTP", "letters-only session code");
Check(LauncherCore.Code("SESSION CODE: AB23CD45EF") == "AB23CD45EF", "alphanumeric session code");
Check(LauncherCore.Code("SESSION CODE: AB23CD45E0") is null && LauncherCore.IsCodeLine(" SESSION CODE: malformed"), "invalid codes rejected and redacted");
Check(LauncherCore.LanUrl("LAN http://192.168.1.84:7410/", "192.168.1.84") == "http://192.168.1.84:7410/", "confirmed LAN URL");
Check(LauncherCore.LanUrl("LAN http://192.168.1.99:7410/", "192.168.1.84") is null && LauncherCore.LanUrl("LAN http://192.168.1.84:7410/", null) is null, "unexpected LAN URL rejected");
Check(LauncherCore.ParseLive("""{"protocol":1,"type":"status","status":{"link":"online","telemetry":{"state":"active"}},"commandsEnabled":true}""") == ("online", "Activo", true), "online PDA telemetry");
Check(LauncherCore.ParseLive("""{"protocol":1,"type":"status","status":{"link":"stale","telemetry":null},"commandsEnabled":false}""") == ("stale", "—", false), "stale telemetry hidden");
Reject(() => LauncherCore.ParseLive("""{"protocol":2,"type":"status"}"""), "invalid protocol rejected");
var dir = Directory.CreateTempSubdirectory("zl-launcher-test-").FullName;
try {
    var path = Path.Combine(dir, "settings.json");
    File.WriteAllText(path, """{"schema":1,"appData":"unused","commands":false,"lanIP":null,"future":{"value":123}}""");
    LauncherCore.SaveSettings(path, dir, true, "192.168.1.84");
    var cfg = LauncherCore.ReadSettings(path);
    Check(cfg["commands"]!.GetValue<bool>() && cfg["lanIP"]!.GetValue<string>() == "192.168.1.84" && cfg["future"]!["value"]!.GetValue<int>() == 123, "settings preserved");
    LauncherCore.SaveSettings(path, dir, false, null);
    Check(LauncherCore.ReadSettings(path)["lanIP"] is null && !LauncherCore.ReadSettings(path)["commands"]!.GetValue<bool>(), "local-only read-only settings");
    Reject(() => LauncherCore.SaveSettings(path, "relative", false, null), "relative appdata rejected");
    var previous = File.ReadAllText(path);
    Reject(() => LauncherCore.SaveSettings(path, dir, true, "8.8.8.8"), "public address rejected");
    Check(File.ReadAllText(path) == previous && Directory.GetFiles(dir).Length == 1, "no changes after invalid settings");
    File.WriteAllText(path, "malformed"); Reject(() => LauncherCore.SaveSettings(path, dir, true, null), "invalid configuration not overwritten");
    Check(File.ReadAllText(path) == "malformed", "invalid configuration preserved");
} finally { Directory.Delete(dir, true); }
Console.WriteLine($"{count}/{count} launcher checks passed");
