# ZONE//LINK

## External PDA Companion for S.T.A.L.K.E.R. G.A.M.M.A.

**Public release: v1.0.0 — Field Intelligence Edition**

Developed by AntimatterMX.
PRIMATE ENGINEERING DIVISION.

### Download

- [Latest stable Windows x64 installer](https://github.com/ElTulioAlvarez/ZoneLink/releases/latest)
- [All releases](https://github.com/ElTulioAlvarez/ZoneLink/releases)
- [Bug reports and feature requests](https://github.com/ElTulioAlvarez/ZoneLink/issues)

Download `ZoneLink-Setup-1.0.0-x64.exe` from the release assets. The release also provides a SHA-256 checksum for integrity verification.

### Why ZoneLink exists

FSR made the in-game PDA blurry.
Instead of disabling upscaling, we built an external,
real-time, bidirectional PDA companion.

Evolution was insufficient. We compiled our own.

### Features

- All eight original PDA modules, plus a persistent personal expedition journal.
- High-frequency player position, orientation and PDA battery telemetry (up to 20 Hz nominal; actual rate depends on the game).
- Interactive regional maps, global atlas and supported underground maps.
- Native points of interest, discovered stashes and region transitions.
- Multi-resolution textures and touch navigation.
- Dynamic faction intelligence and authorized local patrol and death markers.
- Distinct primary and secondary mission markers, native Taskboard categories.
- Bidirectional mission selection, custom waypoints and native travel integration.
- Native communications history organized by in-game day, with search, filters and pagination.
- Live communications notifications and unread counters.
- Persistent notes with optional player coordinates, editable even while the game is closed.
- Expanded player statistics, exploration progress and unlocked achievement details.
- Original portraits, news and encyclopedia artwork where available.
- Remote radio and music player controls.
- Authenticated local network connections.
- Desktop, laptop and mobile browser support.
- English, Spanish, Russian, Ukrainian and Portuguese PDA UI.
- Native Windows launcher and automated local asset extraction.

### Requirements

- Windows x64.
- S.T.A.L.K.E.R. Anomaly with GAMMA 0.9.5 RC3.
- neXt-Ray engine (required; 0.2.2 used during development validation).
- Mod Organizer 2 (portable GAMMA installation).
- A modern web browser.

Fair Fast Travel is optional. ZoneLink respects the active game's travel restrictions.

The installer includes its required Node.js, Python, LZOkay, Pillow and .NET runtimes. No separate development tools are required by the player.

### Architecture

```text
Lua / X-Ray Engine
    -> Double-buffered IPC
    -> Node.js Bridge
    -> HTTP / WebSocket
    -> React PDA
```

Native launcher: C# / .NET / Windows Forms.
Installer: Inno Setup.
Local asset extraction: Python / Pillow.
Read-only save history decoding: Python / LZOkay.

### Installation

1. Close GAMMA, MO2 and all running ZoneLink processes.
2. If updating from RC2 or a development build, back up the existing ZoneLink addon outside MO2's `mods` folder. Use a fresh application directory; in-place upgrades are not supported.
3. Run the Windows x64 installer.
4. Select the Anomaly game root (containing `appdata`, `db`, `bin` and `tools`).
5. Select the GAMMA MO2 root (containing `ModOrganizer.exe`, `mods` and `profiles`).
6. Select an existing MO2 profile and confirm that GAMMA 0.9.5 and neXt-Ray are installed.
7. Complete installation and allow local resource extraction and addon deployment to finish.
8. Open MO2 with the selected profile and verify that `ZoneLink - AntimatterMX` is enabled. Launch GAMMA using neXt-Ray and load a save.
9. Start the service in the ZoneLink launcher. For another device, enable LAN access, select a trusted private network adapter and enter the displayed session code in the browser.

ZoneLink does not install GAMMA or neXt-Ray. Uninstalling the application deliberately leaves the external MO2 addon and profile backup intact; disable and remove the addon manually in MO2 if desired.

Installer log: `logs/install.log` under the installed application directory. Personal notes are stored in `appdata/zonelink-journal.json` and are independent of individual saves. Back up this file if you want to preserve your journal.

### Network security and accessibility

LAN access is intended for trusted private networks. Remote connections require session-code authentication. HTTP traffic is not encrypted. Do not expose the bridge directly to the internet.

Optional audiovisual effects can be disabled using the terminal controls. Reduced-motion preferences are supported.

### Compatibility and known limitations

Development and installation testing targeted GAMMA 0.9.5 RC3 with neXt-Ray on Windows x64. Standalone Anomaly, alternative engines and other modpacks are not validated for this release.

Some underground maps lack usable source textures. Map calibration and suggested routes remain advisory. Native ranking data may be unavailable. Live dialogues that do not trigger the engine's news callback are recovered when the save is updated. The history parser supports the validated version of the SCOP save format and does not modify saved games.

For bug reports, include ZoneLink, GAMMA, engine and Windows versions, reproduction steps and relevant logs or screenshots. Do not share session authentication codes, private saves or private journal contents.

### License and credits

The original ZoneLink code is licensed under the [MIT License](LICENSE.md). Third-party software and game assets remain subject to their respective licenses and ownership. Original game resources are extracted locally from the player's installation, not distributed with this repository or installer.

Thanks to GSC Game World, the Anomaly and GAMMA teams, neXt-Ray developers, Catspaw and the modding community. See [CREDITS.md](CREDITS.md) for acknowledgements.

ZoneLink is an independent community project. No endorsement is implied.

### Engineering documentation

The milestone Markdown files in the repository root preserve historical development notes and validation scope. They are not current end-user installation instructions. Use this README and the public release notes for current requirements and installation.

### Support development

ZoneLink is free to download. Voluntary contributions are entirely optional.

[Support ZoneLink via PayPal](https://www.paypal.com/donate/?hosted_button_id=6W4QGBMWBASKU)

### Primate Engineering Division

We can build a fusion reactor.
Please connect the ground wire first.

MONKE FLIP SUCCESSFUL.

## Anomaly 1.5.3 Standalone (Validation Build)

Standalone Anomaly 1.5.3 DX11 AVX has a dedicated installer target.
The standalone build does not require MO2 or neXt-Ray. See
[standalone build and installation instructions](RELEASE-ANOMALY-1.5.3.md).
The existing GAMMA release remains separate; validate the standalone
installer on Windows before publishing it.

For same-PC use, select Borderless display mode and run
`g_always_active on` in the in-game console, followed by `cfg_save`.
This allows the engine to continue publishing telemetry when
the game loses window focus.

Alternatively, use ZoneLink from another device on your trusted
local network while keeping the game active. No display-mode
changes are required for this usage scenario.

ZoneLink does not automatically modify the game's configuration.
The optional Taskboard module is available only when a compatible
Taskboard addon is detected at runtime.

