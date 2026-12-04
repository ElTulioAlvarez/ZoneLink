# ZONE//LINK 0.0.8-device02 — compact live intelligence

Base: validated DEVICE01. Apply over the existing project, not a clean checkout of 0.0.7.

- Tactical snapshot handoff keeps the last validated revision visible while the next arrives (maximum 2 s since receipt; a 1.5 s replacement timeout also clears it). Requires the same reader session, module epoch, equipped device, level and command context token. No data is displayed after loss of authorization or actual stale link. Task selection requires the current revision, not the retained revision.
- Compact marker textures: 16 CSS px local / 13 atlas, 38 px transparent selection target. Original icon resolution and faction tint preserved. Memoized icon graphics are independent of marker position.
- Kill Tracker: `ish_kill_tracker.tracked_bodies`, `item_milpda.actor_can_see_killspots()`, exact registered native spot, dead server object, current region. Only five standard Milspec styles supported (white X, skull, three dots). Custom PAW body styles are not enabled; no hidden corpses, no victim or killer metadata beyond native marker hints. Independent Casualties filter.
- Individual squad members: native Milspec `show_squadmate_mapspots`, authorized registered parent squad, validated faction, non-commander online living member, exact native member spot in current region. No fabricated members, no mutant live radar. The in-game MCM setting must enable these markers.
- Slow-capture diagnostics `[ZoneLink-Perf]` report `os.clock()` deltas >= 100 ms (throttled, approximate timing), including tactical scan/capture and other modules. Actual bridge stale timeout remains unchanged.
- No calls to the native XML parser. The extractor runs outside the game. Original resources are not included in this archive.

## Deploy
Close GAMMA and bridge. Extract into E:\ZoneLink. Back up and copy `zonelink_tactical.script` and `zonelink_modules.script` into the active `ZoneLink - Data Link Diagnostics\gamedata\scripts` directory, compare SHA256. Leave Map Spots Probe disabled. Optional extractor regeneration for authentic icons; fallback symbols are included. Run `npm run typecheck`, `npm test`, `npm run build`, restart bridge with usual LAN and command flags. Reload browser and authenticate with the new code.

## Verification in reconstructed source tree
68 Node tests passed after transpiling TypeScript to CommonJS; three standalone Lua 5.4 simulations passed; two Python extractor tests passed. Strict typecheck of changed independent TS modules/tests passed and changed TSX files transpiled without syntax diagnostics. Full React/Vite build and neXt-Ray runtime not executed here.

## Runtime field test
Compare PDA 1, 2, 3.1 and Milspec. Compare native kill marks for a stalker and a mutant, then loot/remove a tracked mark, downgrade PDA, and verify removal. Enable native squadmate marks in MCM if desired and compare each member. Check mobile and overlapping icons. If bridge still reports stale, inspect `[ZoneLink-Perf]` and `[ZoneLink] DATA_LINK` timestamps, including pauses/loads. Never extend authorization to conceal a genuinely stale link.
