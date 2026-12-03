# ZONE//LINK MK.V — MODULES02 (0.0.5-modules02)

Incremental patch for PORTRAIT01. Read-only first implementation of Guide, Taskboard and Radio. No command endpoints or game-state mutations; use native PDA for all actions. Keep the previous mod, disable the Modules Probe. Copy only `zonelink_data_link.script` and `zonelink_modules.script` from addon/gamedata/scripts into the existing MO2 ZoneLink - Data Link Diagnostics script directory (backup before replacement). Keep existing zonelink_comms.script.

## Transport
- Main 5 Hz telemetry carries only three optional revision references. Old frames remain valid.
- Lua snapshots are independent double-buffer files in appdata (`zonelink-module-{guide,taskboard,radio}-{a,b}.frame`). They are serialized on the engine thread every 10s, 2s and 1s respectively, and written only on content changes. Complete footer, byte limits, strict field validation and revision matching are enforced. Bridge verifies active PDA, current revision and session both before and after disk read; GET routes share existing LAN authentication. Browser requests only the selected module when its revision changes and hides data without active telemetry. Existing WebSocket remains read-only.
- Limits: 4 MiB / 1024 guide entries, 512 KiB / 256 offers, 16 KiB radio. Oversized snapshots fail closed rather than publishing partial data. No history persisted by the bridge; appdata files persist locally until overwritten. No encryption on LAN.

## UI
- Guide: unlocked articles and notes only, categories, search, translated title, native UpdateDescr output, additional text, optional icon when present in local registry. Named colors approximate X-Ray palette; RGB tags parsed as validated color values, no HTML. No guaranteed full GAMMA manual extraction: only entries in active encyclopedia root. Images depend on local asset registry; optional updated portrait extractor includes encyclopedia and inGame3 definitions, missing DDS or ambiguous icons are omitted.
- Taskboard: native offers grouped by category, NPC portrait, details, description, blocked flag. Missing details are retried on periodic snapshot. No refresh/accept from browser yet. Active mission list is a different subsystem.
- Radio: channel, actual raw volume (not clamped to 1), state, playlist, track, duration, repeat/shuffle/busy. Native channel 0 = no station selected. No audio streaming or remote controls yet. Debug upvalues are optional read-only; null if unavailable.
- All new UI labels in existing 5 languages. Game text stays in game language; per-device legacy encoding switch.

## Test / run
`npm run typecheck`, `npm test`, `npm run build`, `npm run dev:bridge` with existing ZONELINK_LAN_IP. Expected test count 37. Optional standalone `lua tests/modules_sim.lua` from root. Optional `python -B tools/prepare_portraits.py --profile "ZoneLink DEV"` in cartography venv before build to expand icons. Original game assets remain ignored. Verify guide contents, offer changes, radio state from native PDA, disconnect, device removal, performance, mobile and prior tabs. Full React/Vite and actual neXt-Ray runtime not tested in author environment. Command Link is next separate step, requires authorization, bounded command IDs, acknowledgments, no replay and native validation.
