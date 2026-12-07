# RELEASE02 — Native Launcher (source preview)

> **Historical engineering note:** This document records the development milestone named above, not the current public installation procedure. Its original limitations, test results and pending items describe that milestone and are preserved for traceability. For the public RC2 installer and current requirements, see [README.md](README.md) and the [v1.0.0-rc.2 release](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2).
AntimatterMX / Orangutans Engineering Division

This add-on to RELEASE01 is a Windows Forms .NET 10 source project. No compiled executable is included. It does not change the bridge, frontend, MO2 addon, game resources, or saves. It expects an existing, validated RELEASE01 portable directory. `Start-ZoneLink.cmd` continues to work as a fallback; do not use it simultaneously with the launcher.

## Developer build (Windows x64)
Install the official .NET 10 SDK on the build PC only. From the repository root:

```powershell
dotnet run --project .\tests\launcher\Launcher.Tests.csproj -c Release

dotnet publish .\apps\launcher\ZoneLink.Launcher.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o E:\ZoneLink-LauncherBuild
```

Check that the 18 launcher assertions pass and publishing exits successfully. The WinForms project must not be trimmed. Copy the publish output (including any license/ancillary files emitted by the SDK) into the root of the existing portable distribution, beside `start.mjs`, not into the Node runtime. For the lab:

```powershell
Copy-Item -Path 'E:\ZoneLink-LauncherBuild\*' -Destination 'E:\ZoneLink-PortableLab' -Recurse -Force
& 'E:\ZoneLink-PortableLab\ZoneLink.exe'
```

Stop the earlier bridge first; never overwrite a running launcher. Existing config is preserved. Confirm the selected network is private/trusted. A default-route interface is preferred, but VPNs/virtual adapters may also have gateways, so inspect the selector when needed. A changed address can be selected with Detectar red while stopped. A private address does not itself prove a trusted network. LAN remains opt-in, no UPnP or automatic firewall modification. The existing port 7410 is fixed by the bridge. Use the Windows private-network firewall rule from RELEASE01 if needed. Firewall integration, QR and auto-discovery of GAMMA are later milestones.

## Behavior
- Reads schema 1 settings.json; saves using a same-directory temporary file and preserves extra JSON properties. Invalid config is reported and left untouched; repair it using a valid RELEASE01 configuration.
- Starts the exact portable `runtime/node/node.exe` with `start.mjs`, stripping inherited Node and ZoneLink overrides. No shell, npm or global runtime is used at execution time.
- Local readiness starts from the bridge's stdout banner; `/api/live` confirms bridge, telemetry, PDA and command mode. No external URL or proxy is used. Waiting/stale is not a crash.
- Displays the LAN URL and current code emitted by the owned child, never writes the session code to diagnostic logs or config. Copy is explicit. Restart rotates credentials and stops old sessions.
- Stops only the child process it launched. The current stop is forced process termination (not a graceful IPC handshake); do not stop mid-travel or pending commands. A crash or forced termination of the launcher may leave Node running; close that process using the normal lab procedure before restarting.
- Resource check only reports the presence of three registry files; it does not verify all textures or hashes.
- Spanish UI prototype. Other launcher translations, a proper signed installer, redistribution licenses for .NET/Node, clean VM testing, and integration into build-release.mjs remain pending.

## Field tests
1. Build and run core tests; publish WinForms; open the native executable with no console.
2. Existing appdata, LAN and command preferences are loaded; no need to re-enter settings.
3. Detect interfaces automatically; prefer a gateway and allow alternative interface selection.
4. Start in local/read-only mode and verify no LAN address or code.
5. Enable LAN and commands while stopped; start and check the correct URL and actual code.
6. Start before GAMMA, load a game, pause and resume, and verify state transitions.
7. Open PDA in desktop browser; connect Android/ThinkPad using displayed address and code.
8. Create waypoint, use FFT, and check removal of PDA blocks commands.
9. Stop/restart; code changes and old session becomes invalid.
10. Close launcher; owned Node exits. Start another unrelated Node separately; it must survive.
11. Start the old .cmd first; launcher should report occupied port rather than kill it.
12. Change settings and restart launcher; changes persist. Missing/malformed config is reported without overwrite.

## Verification limits
This source package was inspected against the exact RELEASE01 server and configuration files. Existing 95 Node regression tests were rerun on a previously transpiled reconstruction; no gameplay code was modified. No .NET SDK or Windows execution environment is available in the authoring container, so the C# compile, 18 new assertions, visual layout and real process lifecycle have not been executed here. This is not a public installer.
