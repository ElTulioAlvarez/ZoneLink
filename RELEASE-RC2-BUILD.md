# ZoneLink 1.0.0 RC2 — Build patch

> **Historical engineering note:** This document records the development milestone named above, not the current public installation procedure. Its original limitations, test results and pending items describe that milestone and are preserved for traceability. For the public RC2 installer and current requirements, see [README.md](README.md) and the [v1.0.0-rc.2 release](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2).

Apply over the ReleaseLab that already contains RELEASE01, Field Edition, Installer RC1 and RC1 Travel Hotfix01. This is a source patch, not a compiled installer.

- Inno Setup AppVersion, output filename and BUILD-INFO version: 1.0.0-rc.2.
- AppId is unchanged. Fresh install only; in-place upgrades remain unsupported.
- Builder compares all seven staged Lua scripts to the current source with SHA-256 and records their hashes and the launcher hash in BUILD-INFO.json.
- Build a NEW portable directory from current source and copy the validated Field Edition ZoneLink.exe into that directory. Do not copy config, data or old bridge/web from the installed app.
- Existing private runtime archives can be reused. Original game assets remain excluded and extracted locally during setup.
- No changes to launcher, extractors, travel or authentication. Existing installer limitations remain: QR, automatic firewall, license audit, clean-machine and uninstall validation pending.
- Windows/ISCC compilation must be performed locally.
