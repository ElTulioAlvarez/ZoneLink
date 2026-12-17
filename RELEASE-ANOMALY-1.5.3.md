# ZoneLink 1.0.0 | Standalone Anomaly 1.5.3

Validation build: separate Windows x64 installer for stock Anomaly 1.5.3 DX11 AVX.
The original GAMMA installer remains available and unchanged as a separate target.

## Build

From a clean, committed source tree on Windows x64, with Node.js >=22.12, Python
with Pillow and LZOkay, .NET SDK for the launcher, and Inno Setup 6.3+:

```powershell
.\tools\Build-ZoneLinkFinal.ps1 `
  -Target Anomaly `
  -AppData 'D:\Games\Anomaly-1.5.3\appdata' `
  -BuildRoot 'D:\ZoneLinkBuilds'
```

The build directory must be outside the repository. The existing pipeline
runs TypeScript, Python and launcher tests, verifies the pinned runtime archives,
compiles the portable bridge and web UI, publishes the self-contained launcher,
and compiles the installer with Inno Setup. It emits
`ZoneLink-Anomaly-Setup-1.0.0-x64.exe`, `SHA256SUMS.txt` and
`build-receipt.json` in the timestamped installer directory.
The old target is still selected with `-Target Gamma`.

## Install and validate

1. Close Anomaly, ZoneLink and any development bridge listening on port 7410.
2. Back up any pre-existing `zonelink_*.script` files outside the game's
   `gamedata` folder. Do not remove other mods or original scripts.
3. Run the installer and choose a fresh application directory outside the game
   (default: `%LOCALAPPDATA%\ZoneLink-Anomaly`).
4. Select the Anomaly 1.5.3 root containing appdata, db, tools/converter.exe and
   bin/AnomalyDX11AVX.exe. MO2 and neXt-Ray are not required.
5. Enable bidirectional commands if desired. Setup extracts resources locally
   and deploys only the eight ZoneLink Lua scripts. It refuses existing
   ZoneLink scripts rather than overwriting them.
6. Start the game, load a save, equip a charged PDA, launch ZoneLink, and verify
   live telemetry, maps, messages, mission selection, fast travel, PDA 3 corpse
   markers and atmospheric interference/recovery. Check local and optional LAN
   access. For same-PC use set Borderless and `g_always_active on`, then
   `cfg_save`, in Anomaly's console.
7. Verify the install receipt in config/install-receipt.json, the generated
   assets in data/maps, and the installer SHA-256. Test uninstall; external
   ZoneLink scripts are intentionally left untouched and may be removed
   manually. Back up the personal journal in game appdata if needed.

The installer does not contain original game assets, saves, local config or
telemetry. The build receipt marks validation pending and bundled notices
must be reviewed before public distribution. The installer has a different
AppId, shortcuts and default directory from the GAMMA edition, but only one
bridge can listen on port 7410 at a time.
