# RELEASE02 — Field Edition / UI hotfix01

AntimatterMX · Orangutans Engineering Division

## Scope
Visual-only refinement of the validated RELEASE02 launcher. No changes to Lua, Node, protocol, settings schema, ports, credentials, runtime or asset extraction. The original LauncherCore.cs and existing 18 core checks remain unchanged. The new controls use System.Windows.Forms and System.Drawing, with no external dependencies.

- Raised/bevelled olive section frames; dark fields and compact layout.
- Owner-drawn buttons and checkboxes, hover, pressed, disabled and keyboard focus states.
- Adapter picker built from an owner-drawn button and an olive ContextMenuStrip; no standard white ComboBox dropdown. Click or Down/F4 to open, Escape to dismiss; selection is still the original LanCandidate.
- Custom vertical rails for the main page and diagnostics. Main page uses a clipped panel; diagnostics retains a selectable native read-only edit with its native scrollbar disabled. Drag, wheel, page clicks and keyboard navigation on the rail. Log follows new lines only when already at the end.
- Best-effort dark caption on supported Windows; standard Windows frame, system dialog and accessibility behavior otherwise retained.

## Install in ReleaseLab
Close the current launcher (do not stop it during an in-flight fast travel). Extract the ZIP onto E:\ZoneLink-ReleaseLab. Only LauncherForm.cs is replaced, and LauncherTheme.cs / LauncherScroll.cs are new. Existing settings, GAMMA, addon and data stay in place.

```powershell
cd E:\ZoneLink-ReleaseLab
dotnet run --project .\tests\launcher\Launcher.Tests.csproj -c Release
if ($LASTEXITCODE -ne 0) { throw 'Launcher tests failed' }
dotnet publish .\apps\launcher\ZoneLink.Launcher.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -o E:\ZoneLink-LauncherFieldBuild
if ($LASTEXITCODE -ne 0) { throw 'Launcher publish failed' }
Copy-Item -LiteralPath 'E:\ZoneLink-PortableLab\ZoneLink.exe' -Destination 'E:\ZoneLink-PortableLab\ZoneLink.pre-field.exe' -Force
Copy-Item -LiteralPath 'E:\ZoneLink-LauncherFieldBuild\ZoneLink.exe' -Destination 'E:\ZoneLink-PortableLab\ZoneLink.exe' -Force
& 'E:\ZoneLink-PortableLab\ZoneLink.exe'
```

Rollback: close launcher; copy `ZoneLink.pre-field.exe` over `ZoneLink.exe`. To roll back source, restore LauncherForm.cs from original RELEASE02 ZIP and remove LauncherTheme.cs and LauncherScroll.cs.

## Field checks
- Build/publish and original 18 core checks pass.
- Main scrollbar is olive; wheel, thumb drag, page click and keyboard operate. At smaller window sizes, tabbing reveals the focused control.
- Diagnostic scrollbar is olive; selection and Ctrl+C remain available. Scroll upward and confirm new output does not force the view to the end.
- Network dropdown is dark and legible; select adapter by mouse and keyboard (Down/F4, arrows, Enter, Escape).
- Checkboxes, hover, press and disabled buttons remain legible. Test at 100%, 125%, 150% DPI and small window sizes.
- Start/stop, browser, LAN, session renewal, waypoint and FFT remain operational. Ensure session code does not enter diagnostics.

## Verification status
Static review and archive integrity checked. Windows/.NET SDK unavailable in authoring environment: no C# compilation, visual rendering or runtime field test was executed here. Native system dialogs and the OS frame may still reflect Windows settings. No new dependencies and no GitHub changes.
