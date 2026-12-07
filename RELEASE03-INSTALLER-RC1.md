# ZoneLink 1.0.0-rc.1 — installer engineering

> **Historical engineering note:** This document records the development milestone named above, not the current public installation procedure. Its original limitations, test results and pending items describe that milestone and are preserved for traceability. For the public RC2 installer and current requirements, see [README.md](README.md) and the [v1.0.0-rc.2 release](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2).

**Private test candidate, not yet approved for redistribution.** AntimatterMX / Orangutans Engineering Division.

## Build (Windows development PC only)

Requires the validated RELEASE01/02 portable, Field Edition launcher, ReleaseLab sources including the four existing asset extractors, Python with Pillow and pip, and Inno Setup 6.3+ (or 7). Do not copy the installed portable directory wholesale. The build script selects only the application, bridge, web build, addon and credits, then installs private official runtimes into a temporary payload. Build uses PyPI to fetch the exact Pillow version installed on the build host; if no cp314 wheel is available, supply `-PillowVersion` with a version supporting that runtime. Record hashes and review licenses before public distribution. The download helper pins official Node 24.23.0 LTS and Python 3.14.10 x64 embeddable archives and verifies published SHA-256 checksums. No installation or PATH changes for either runtime.

```powershell
cd E:\ZoneLink-ReleaseLab
python .\tests\test_installer_assets.py
.\tools\Get-ZoneLinkBuildRuntimes.ps1 -Destination E:\ZoneLink-BuildRuntimes
.\tools\Build-ZoneLinkInstaller.ps1 `
  -Portable E:\ZoneLink-PortableLab `
  -NodeZip E:\ZoneLink-BuildRuntimes\node-v24.23.0-win-x64.zip `
  -PythonZip E:\ZoneLink-BuildRuntimes\python-3.14.10-embed-amd64.zip `
  -Output E:\ZoneLink-InstallerRC1
```

Output `E:\ZoneLink-InstallerRC1\ZoneLink-Setup-1.0.0-rc.1-x64.exe`. The output folder must not already exist. Use `-ISCC` if the compiler cannot be located. The payload uses the exact existing compiled launcher, not a fresh C# build. The bridge has not been changed; test it with the new LTS runtime.

## Fresh installation test

Close the launcher, bridge, GAMMA and MO2. Back up `mods\ZoneLink - AntimatterMX` outside the mods directory; do not remove or overwrite legacy test addons. In the chosen profile all other ZoneLink addons must be disabled. The installer requires a new or empty program directory (default `%LOCALAPPDATA%\ZoneLink`), standard portable MO2 root, standard Anomaly root (`appdata`, `db`, `tools\converter.exe`, `bin\AnomalyDX12AVX.exe`), and an existing profile folder. The DX12-AVX filename does not prove the engine is neXt-Ray: the user must confirm GAMMA 0.9.5 and neXt-Ray separately. Other layouts/engines are not supported by this RC. No saves or game binaries are changed. No admin rights requested; MO2 and app folders must be writable.

The Python helper runs atlas, LOD and portraits/guide extractors in a temporary local workspace. It validates the three registries, three basic regional maps and referenced files; missing other regions are logged. After successful extraction it copies the seven scripts to MO2 and activates the addon in the selected profile only, at highest mod priority (below MO2 overwrite). A conflicting old ZoneLink addon, overwrite script, or existing destination is rejected. Backup `modlist.zonelink-*.bak` is retained next to the profile's modlist. The helper rolls back its changes on handled installation errors; power loss / externally killed processes are not transaction-safe. Logs: installed `logs\install.log`; receipt: `config\install-receipt.json`. Existing game assets are never included in the installer. LAN defaults off; enable it in launcher and select its detected private adapter. Commands default on, user can opt out. Windows firewall may require explicit private-network permission for the new executable path.

Uninstall removes application and generated data; it deliberately leaves the MO2 addon and modlist backup intact, so that other profiles are not accidentally broken. Disable and remove the addon using MO2 if desired. This RC does not upgrade existing installs; use a fresh folder and back up old addons before retrying. QR pairing, automatic firewall setup, broader discovery, repair/update, automatic safe MO2 removal, signatures and complete licensing/credits remain release gates. The included installer UI is English/Spanish; launcher remains Spanish. No automatic download of GAMMA or neXt-Ray. Never disable OS protections to run the installer.

## Validation performed in this package

12 Python tests passed in a Linux fixture, including invoking the actual existing extractors against synthetic DDS and LTX/XML inputs; profile encoding/order preservation, independent profiles, missing/invalid assets, conflicting addons and rollback. No Windows/Inno compilation or real GAMMA extraction run was performed. Verify Windows install and the game before public release.
