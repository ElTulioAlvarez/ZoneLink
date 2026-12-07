# ZONE//LINK — RELEASE01 / Production Runtime

> **Historical engineering note:** This document records the development milestone named above, not the current public installation procedure. Its original limitations, test results and pending items describe that milestone and are preserved for traceability. For the public RC2 installer and current requirements, see [README.md](README.md) and the [v1.0.0-rc.2 release](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2).

Internal Windows x64 portable lab build, **not** a public installer. Requires GAMMA 0.9.5 with neXt-Ray. Fair Fast Travel is optional. The addon folder name is `ZoneLink - AntimatterMX` (Windows does not permit a literal backslash in a folder name).

## Build in ReleaseLab

Apply this patch to the clean worktree at `E:\ZoneLink-ReleaseLab`. Run `npm ci`, `npm run typecheck`, `npm test`, then:

```powershell
node .\tools\build-release.mjs 'E:\ZoneLink-PortableLab' 'E:\GAMMA\Anomaly\appdata'
```

The optional third positional argument is the full path to a Windows x64 node.exe (>=22.12). If omitted, the builder copies the Node executable used for building. No download occurs. An official Node LTS archive and its license notices will be required before public redistribution. The output directory must not exist. The builder compiles the bridge with TypeScript's relative import rewriting, builds Vite with publicDir disabled, copies only the runtime ws dependency and seven production Lua scripts, and creates config/settings.json. It does not activate any MO2 mods or copy any game assets. Staging is removed on build failure. Do not distribute this lab folder: settings contain a local installation path and license review is incomplete.

## Test the empty package

With GAMMA and previous bridge stopped, run `E:\ZoneLink-PortableLab\Start-ZoneLink.cmd`. `http://127.0.0.1:7410/api/status` should respond without game data. `http://127.0.0.1:7410/` should serve the compiled frontend. `/maps/atlas/registry.json` should return 404 until generated resources are supplied. Local-only and read-only are defaults. No npm, tsx or Vite is launched at runtime. Stop with Ctrl+C.

## Populate lab-only assets

For this phase only, copy the existing locally generated maps directory from the development tree into the portable package, keeping `data/maps/atlas` and `data/maps/portraits` intact. These assets never enter a public release. Automatic clean extraction is RELEASE03, not implemented here. Confirm the atlas, LOD and portrait registries exist before testing in GAMMA.

## Addon deployment (manual lab step)

With MO2 and GAMMA stopped, copy the packaged `addon/ZoneLink - AntimatterMX` folder to MO2's mods directory. Refuse to overwrite an existing folder. Open MO2, select `ZoneLink RELEASE TEST`, enable only this ZoneLink addon (old development addons and probes must remain disabled), retain other GAMMA mods and neXt-Ray. Keep a separate save. No original provider Lua file is overwritten.

## Runtime settings

Edit `config/settings.json`, with the bridge stopped. Set `commands: true` for bidirectional control and `lanIP` to a private IPv4 address actually assigned to the host, or null for loopback-only. Restart the portable launch script. LAN HTTP is unencrypted; use only a trusted private network. The session code is newly generated on each start. Port remains 7410, matching the tested access-control code. Never run two bridges at once. QR pairing, discovery, a graphical launcher and an installer remain pending.

## Development compatibility

The hardcoded developer appdata path has been removed. For old development commands explicitly set `ZONELINK_APPDATA` to the absolute directory. `ZONELINK_LAN_IP` and `ZONELINK_COMMANDS` are still supported in dev mode. In portable mode config settings take precedence. The regular Vite build retains its public directory; only the release builder disables it.

## Verification scope

95 Node unit tests (90 previous + 5 new) passed after transpilation of the reconstructed source from the previously delivered patches. The modified bridge entrypoint and Vite config matched the remote branch before editing. No full Windows package build or React/Vite compilation was run in the authoring environment; do that in ReleaseLab. No GitHub changes made. `CREDITS.md` is a draft, not a completed third-party license audit.
