using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace ZoneLink.Launcher;
internal sealed record LanCandidate(string Address, string Name, bool Gateway, bool Physical)
{
    public override string ToString() => $"{Address}  ·  {Name}" + (Gateway ? "  [gateway]" : "");
}
internal static class LauncherCore
{
    internal const int Port = 7410;
    internal const string LocalUrl = "http://127.0.0.1:7410/";
    internal static bool IsPrivate(string? value)
    {
        if (value is null || !IPAddress.TryParse(value, out var ip) || ip.AddressFamily != AddressFamily.InterNetwork || ip.ToString() != value) return false;
        var b = ip.GetAddressBytes();
        return b[0] == 10 || (b[0] == 172 && b[1] >= 16 && b[1] <= 31) || (b[0] == 192 && b[1] == 168);
    }
    internal static IReadOnlyList<LanCandidate> Rank(IEnumerable<LanCandidate> source) => source
        .Where(x => IsPrivate(x.Address)).OrderByDescending(x => x.Gateway).ThenByDescending(x => x.Physical)
        .ThenBy(x => x.Name, StringComparer.OrdinalIgnoreCase).ThenBy(x => x.Address, StringComparer.Ordinal)
        .DistinctBy(x => x.Address).ToArray();
    internal static IReadOnlyList<LanCandidate> Discover()
    {
        var list = new List<LanCandidate>();
        foreach (var nic in NetworkInterface.GetAllNetworkInterfaces())
        {
            if (nic.OperationalStatus != OperationalStatus.Up || nic.NetworkInterfaceType is NetworkInterfaceType.Loopback or NetworkInterfaceType.Tunnel) continue;
            try
            {
                var properties = nic.GetIPProperties();
                var gateway = properties.GatewayAddresses.Any(x => x.Address.AddressFamily == AddressFamily.InterNetwork && !x.Address.Equals(IPAddress.Any));
                var physical = nic.NetworkInterfaceType is NetworkInterfaceType.Ethernet or NetworkInterfaceType.Wireless80211 or NetworkInterfaceType.GigabitEthernet;
                foreach (var ip in properties.UnicastAddresses.Where(x => x.Address.AddressFamily == AddressFamily.InterNetwork))
                    list.Add(new(ip.Address.ToString(), nic.Name, gateway, physical));
            }
            catch (NetworkInformationException) { }
        }
        return Rank(list);
    }
    internal static JsonObject ReadSettings(string path)
    {
        var obj = JsonNode.Parse(File.ReadAllText(path).TrimStart('\uFEFF')) as JsonObject ?? throw new InvalidDataException("settings.json no es un objeto JSON.");
        if (obj["schema"]?.GetValue<int>() != 1 || obj["appData"] is null || obj["commands"] is null || !obj.ContainsKey("lanIP")) throw new InvalidDataException("Esquema de configuración incompatible.");
        _ = obj["appData"]!.GetValue<string>(); _ = obj["commands"]!.GetValue<bool>();
        if (obj["lanIP"] is not null && !IsPrivate(obj["lanIP"]!.GetValue<string>())) throw new InvalidDataException("La IP LAN guardada no es privada.");
        return obj;
    }
    internal static void SaveSettings(string path, string appData, bool commands, string? lanIP)
    {
        if (!Path.IsPathFullyQualified(appData) || !Directory.Exists(appData)) throw new InvalidDataException("Selecciona una carpeta appdata existente.");
        if (lanIP is not null && !IsPrivate(lanIP)) throw new InvalidDataException("Selecciona una IPv4 privada.");
        var obj = ReadSettings(path);
        obj["appData"] = Path.GetFullPath(appData); obj["commands"] = commands; obj["lanIP"] = lanIP;
        var temp = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            using (var stream = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
            {
                JsonSerializer.Serialize(stream, obj, new JsonSerializerOptions { WriteIndented = true });
                stream.Flush(true);
            }
            File.Move(temp, path, true);
        }
        finally { if (File.Exists(temp)) File.Delete(temp); }
    }
    internal static bool IsCodeLine(string line) => line.TrimStart().StartsWith("SESSION CODE:", StringComparison.OrdinalIgnoreCase);
    internal static string? Code(string line)
    {
        var m = Regex.Match(line, @"^SESSION CODE: ([ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10})\s*$", RegexOptions.CultureInvariant);
        return m.Success ? m.Groups[1].Value : null;
    }
    internal static string? LanUrl(string line, string? expected)
    {
        if (!IsPrivate(expected)) return null;
        var url = $"http://{expected}:{Port}/";
        return line.Trim() == "LAN " + url ? url : null;
    }
    internal static (string Link, string Pda, bool Commands) ParseLive(string json)
    {
        using var d = JsonDocument.Parse(json);
        var root = d.RootElement;
        if (root.GetProperty("protocol").GetInt32() != 1 || root.GetProperty("type").GetString() != "status") throw new InvalidDataException("Protocolo desconocido.");
        var status = root.GetProperty("status");
        var link = status.GetProperty("link").GetString() ?? "unknown";
        var pda = "—";
        if (link == "online" && status.TryGetProperty("telemetry", out var t) && t.ValueKind == JsonValueKind.Object)
            pda = t.TryGetProperty("state", out var state) && state.GetString() == "active" ? "Activo" : "No disponible";
        return (link, pda, root.GetProperty("commandsEnabled").GetBoolean());
    }
}
