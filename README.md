# ZONE//LINK

## External PDA Companion for S.T.A.L.K.E.R. G.A.M.M.A.

**Version 1.0.0 RC2**

Developed by AntimatterMX.
Orangutans Engineering Division.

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

Select your Anomaly directory, MO2 installation and
desired profile. Launch GAMMA and open ZoneLink.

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

RC2 has passed initial installation and gameplay validation.
Extended gameplay testing and public release preparation
are in progress.

### Orangutans Engineering Division

We can build a fusion reactor.
Please connect the ground wire first.

MONKE FLIP SUCCESSFUL.