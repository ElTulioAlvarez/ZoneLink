# MK.VI — COMMAND01 (0.0.6 development build)

Based on validated GUIDEFIX01. Read-only mode remains the default. Set `ZONELINK_COMMANDS=1` in the bridge environment to enable remote actions. On Windows PowerShell: `$env:ZONELINK_COMMANDS = '1'`. Use the TypeScript bridge (`npm run dev:bridge`), not the historical bridge.cjs. Deploy the three scripts zonelink_data_link.script, zonelink_modules.script and zonelink_commands.script alongside the existing zonelink_comms.script in the active MO2 addon. Back up the previous addon before deployment.

## Native actions

- `board.refresh`: invokes the original Taskboard backend; `board.accept`: checks the current snapshot reference, native offer identity, proximity, friendliness, native NPC task limit and duplicate task state, invokes the native backend, then removes the offer if task creation is confirmed. Attempts to redraw an existing native Taskboard UI.
- Radio: start/stop, channels 1/2, volume up/down. Music player: start/stop, previous/next, playlist cycle, loop, shuffle and volume. Audio remains in the game. `dispatched` means the original function returned, not that playback necessarily changed; use the authoritative radio snapshot. Native busy/battery/volume conditions may cause a no-op.

## Transport and failure semantics

Authenticated same-origin POST `/api/commands` → strict allowlist and bounded JSON → serialized atomic replacement of `zonelink-command.frame` in the existing appdata directory → Lua actor update → confirmation via the existing telemetry frame. No arbitrary Lua, paths, or console commands. Request ID, one-use context token, sequence window and short wall-clock expiry restrict replay. Tokens are freshness markers, not authentication secrets. The server accepts one pending action globally, rate-limits requests and does not retry. Task acceptance checks the selected revision and native state again. Loading a save, changing actor/device/level or losing authorization invalidates the context. A timeout or engine error may leave the outcome uncertain; inspect the game before submitting again. A command already published may run before its short deadline even if the browser disconnects. The local filesystem and game host are trusted. HTTP LAN traffic is unencrypted, so do not expose this service to the internet or an untrusted network. Disable commands by removing `ZONELINK_COMMANDS` and restarting the bridge. No changes to original engine scripts on disk.

## Validation

43 Node tests after TypeScript transpilation, strict typecheck of the new protocol/bridge command modules and tests, and standalone Lua 5.4 mock simulation passed in the development environment. Full React/Vite build, actual neXt-Ray APIs and Windows atomic rename behavior need field validation. Use a manual save before Taskboard acceptance. Test radio before opening the original radio UI, and check native Taskboard after external fetch and acceptance. Do not auto-retry uncertain commands. Keep the old save for rollback. No custom waypoints, fast travel, stash markers or active mission tracking in this build.
