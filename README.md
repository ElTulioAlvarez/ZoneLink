# ZONE//LINK

**Real-time external PDA companion for S.T.A.L.K.E.R. Anomaly G.A.M.M.A.**  
Orangutans Engineering Division — MK.V / MIRROR

## Why ZoneLink exists

ZoneLink was born because FSR made the in-game PDA blurry. Instead of disabling upscaling, we built an external, real-time, network-connected PDA.

The goal is a legible, immersive second-screen companion that reads the actual game state and respects the equipped PDA and its battery. No engine binary patches or DLL injection are required by ZoneLink.

## Current development status

- Live position, orientation, battery and in-game time; local maps and global atlas.
- Responsive browser interface, touch navigation, authenticated LAN access and five UI languages (English, Spanish, Portuguese, Russian, Ukrainian).
- Eight PDA tabs implemented in read-only mode and field-tested on the current GAMMA/neXt-Ray setup: Area Map, Taskboard, Statistics, Relations, Contacts, Guide, Radio and Messages.
- Original character portraits and live news; Guide artwork validated.
- COMMAND01 adds opt-in remote Taskboard and radio actions, pending real-engine validation. Native message history, mission markers, stashes, custom waypoints, device progression and fast travel remain development targets. See `COMMAND-LINK.md`.

## Architecture

Lua addon → double-buffered local IPC → Node.js/TypeScript bridge → HTTP/WebSocket → React PDA. Large modules use independent, revisioned snapshots. The game remains the authority for permissions and state.

## Development

Current field-tested host: Windows / GAMMA with neXt-Ray. Browser clients tested on Windows, Linux and Android; Linux game-host support is not yet validated.

Install the addon in MO2 and prepare local game assets with the tools described in `LIVE-LINK.md`, `CARTOGRAPHER.md`, `FIELD-TERMINAL.md`, `I18N.md`, `MIRROR-PORTRAITS.md` and `MIRROR-MODULES.md`. In the workspace run:

```sh
npm install
npm run typecheck
npm test
npm run build
npm run dev:bridge
```

Default local address: `http://127.0.0.1:7410/`. Configure `ZONELINK_LAN_IP` for trusted private LAN clients and use the session code printed by the bridge. HTTP is not encrypted; do not expose the bridge to the internet.

Game maps, textures, portraits and other generated resources must be extracted locally from the player's installation. They are not distributed by this repository. This is an independent community project, not an official GAMMA or GSC Game World product.
