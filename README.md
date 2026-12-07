# ZONE//LINK

## External PDA Companion for S.T.A.L.K.E.R. G.A.M.M.A.

**Public release: v1.0.0-rc.2**

Developed by AntimatterMX.
PRIMATE ENGINEERING DIVISION.

### Download

ZoneLink RC2 is publicly available on GitHub Releases and ModDB. Both platforms distribute the same Windows installer: `ZoneLink-Setup-1.0.0-rc.2-x64.exe`.

- [Official RC2 release, screenshots and installer](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2)
- [All releases](https://github.com/ElTulioAlvarez/ZoneLink/releases)
- [Bug reports and feature requests](https://github.com/ElTulioAlvarez/ZoneLink/issues)

### Why ZoneLink exists

FSR made the in-game PDA blurry.
Instead of disabling upscaling, we built an external,
real-time, bidirectional PDA companion.

Evolution was insufficient. We compiled our own.

### Features

- All eight original PDA tabs.
- Real-time player position, orientation and PDA battery.
- Interactive regional maps and global atlas.
- Multi-resolution textures and touch navigation.
- Dynamic faction intelligence and patrol markers.
- Authorized stalker and mutant death markers.
- Original portraits, news and encyclopedia artwork.
- Bidirectional mission selection and Taskboard.
- Remote radio and music player controls.
- Custom waypoints with native engine integration.
- Local and cross-region navigation.
- Native Fast Travel and Fair Fast Travel support.
- Authenticated local network connections.
- Desktop, laptop and mobile browser support.
- English, Spanish, Russian, Ukrainian and Portuguese PDA UI.
- Native Windows launcher.
- Automated installation and local asset extraction.

### Requirements

- Windows x64.
- S.T.A.L.K.E.R. Anomaly with GAMMA 0.9.5 RC3.
- neXt-Ray engine (required).
- Mod Organizer 2.
- A modern web browser.

Fair Fast Travel is optional.
ZoneLink respects the active game's travel restrictions.

No separate Node.js, Python, .NET or development tools
are required by the distributed application.

### Architecture

Lua / X-Ray Engine
    -> Double-buffered IPC
    -> Node.js Bridge
    -> HTTP / WebSocket
    -> React PDA

Native launcher: C# / .NET / Windows Forms.
Installer: Inno Setup.
Asset extraction: Python / Pillow.

### Installation

The standalone installer deploys ZoneLink, extracts
game assets locally and installs the MO2 addon:

ZoneLink - AntimatterMX

1. Close GAMMA, MO2 and any running ZoneLink processes.
2. Run the Windows x64 installer.
3. Select the Anomaly game root (for example, `E:\GAMMA\Anomaly`).
4. Select the GAMMA MO2 root containing `ModOrganizer.exe`, `mods` and `profiles` (for example, `E:\GAMMA`).
5. Select your existing MO2 profile inside the profiles directory.
6. Check the required confirmation that GAMMA 0.9.5 and neXt-Ray are already installed. ZoneLink does not install these dependencies.
7. Complete installation in a fresh application directory and wait for local asset extraction and addon deployment.
8. Open MO2 with the selected profile, verify the ZoneLink addon is enabled, launch GAMMA using neXt-Ray and load a save. Open the ZoneLink launcher and start its service.
9. For external devices, enable LAN access, select a trusted private network adapter, open the displayed URL in a browser and enter the session code when prompted.

RC2 does not support in-place upgrades. Back up previous ZoneLink addons and disable old development addons before installing. Uninstalling the application deliberately leaves the MO2 addon and profile backup in place; remove the addon manually in MO2 if desired.

Installer log: `logs/install.log` under the installed application directory. No separate native client application is required on the viewing device.

### Network security

Remote access is intended for trusted private networks.
LAN connections use session-code authentication.
HTTP traffic is not encrypted.
Do not expose the bridge directly to the internet.

### Credits

Thanks to GSC Game World, the Anomaly and GAMMA teams,
the neXt-Ray developers, Catspaw and the modding
community whose work made this project possible.

See CREDITS.md for acknowledgements.

ZoneLink is an independent community project.
Original game assets are extracted locally and are
not distributed with this repository.

### Release status

RC2 is the first public Release Candidate, published on December 5, 2026 (Mexico local time; December 6 UTC on GitHub). Initial installation and gameplay validation have been completed. Extended field testing and community feedback collection continue.

**Validated target:** GAMMA 0.9.5 RC3 with neXt-Ray on Windows x64. Standalone Anomaly support is planned, not available in RC2. Other GAMMA versions, GOG distributions, alternative engines and other modpacks have not been validated.

Current limitations include unavailable or candidate-calibrated maps, advisory bearings rather than verified routes, and up to 16 live messages from the current session (no imported dialogue or prior message history).

When reporting a problem, include ZoneLink, GAMMA and engine versions, Windows version, reproduction steps and relevant logs or screenshots. Do not share session authentication codes or private information.

### Engineering documentation

The milestone Markdown files in the repository root preserve historical development notes, build procedures, experiments and the validation scope at each milestone. They are not current end-user installation instructions. CARTOGRAPHER, PATHFINDER, WAYPOINT and RELEASE01–RC2 documents record the evolution of the implementation. Use this README and the public release notes for current requirements and installation.

### Support development

ZoneLink is free to download. Voluntary contributions are entirely optional.

[Support ZoneLink via PayPal](https://www.paypal.com/donate/?hosted_button_id=6W4QGBMWBASKU)

### Primate Engineering Division

We can build a fusion reactor.
Please connect the ground wire first.

MONKE FLIP SUCCESSFUL.