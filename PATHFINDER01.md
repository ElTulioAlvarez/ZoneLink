# ZONE//LINK MK.X — PATHFINDER01

> **Historical engineering note:** This document records the development milestone named above, not the current public installation procedure. Its original limitations, test results and pending items describe that milestone and are preserved for traceability. For the public RC2 installer and current requirements, see [README.md](README.md) and the [v1.0.0-rc.2 release](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2).

Experimental native travel integration. Base: validated WAYPOINT03 + ATLAS-MOBILE-HOTFIX01 (86 Node tests). No game files from Anomaly or other addons are redistributed or overwritten.

## Implementation

- Select an existing registered `fast_travel` smart terrain in the regional map; the inspector exposes **Fast travel**. The button requests a quote, not a displacement.
- The Lua adapter verifies an alive actor, equipped and charged PDA, valid object ID, native marker, actual destination level and smart-terrain class. Holster the PDA (slot 8 cannot be active) and close its in-game menu before requesting or executing a trip.
- The adapter calls the existing `map_spot_menu_add_property` callback chain with a bounded Lua AddItem collector, selecting exactly one ordinary travel option starting with the game's translation of `st_pda_fast_travel_to`. The normal native click chain receives the regenerated native label only after explicit confirmation. No direct calls to ChangeLevel, set_actor_position, money, or time changes from ZoneLink.
- The quote is bound to the destination, provider, actor, PDA, origin and a 20-second engine-side expiry (15-second UI window). Rebuilding the menu on confirmation checks authorization again. Native FFT duration estimates may be randomized; H:MM tokens are ignored in the comparison while other text, including integer fares, must match. The native provider still calculates the real trip and checks its conditions. Additional fees may not appear in the native context label, especially Limited Fast Travel.
- Recognized FFT versions: 2.3.2 and 2.20.0. For versions without a script version, the registered native callback chain is used; the Limited Fast Travel label is based on its loaded Lua namespace. Unknown versioned providers, ambiguous or missing ordinary travel options are rejected. No fallback teleport.
- The frontend uses a stable authorization scope to preserve snapshots through one-use token rotation. A change of actor, device ID, region or game load invalidates that scope. Acknowledgement `dispatched` means only the native callback was invoked, never that travel succeeded. A level change can interrupt the ack; inspect the new game state before retrying.
- This initial pilot supports registered settlements only. Campfires, backpack travel, paid guides, PAW pins and arbitrary coordinate travel are not part of this pilot. Normal Anomaly settings remain authoritative when FFT is disabled.

## Install / rollback

1. Commit the validated MK.IX baseline, create `feature/pathfinder`, close GAMMA and stop bridge.
2. Extract over repository root. Back up the existing MO2 `zonelink_commands.script` and any existing `zonelink_travel.script`; copy both from addon/gamedata/scripts to ZoneLink - Data Link Diagnostics/gamedata/scripts. Do not enable old probes.
3. `npm run typecheck`, `npm test`, `npm run build` (expected 90 tests); start the bridge with normal LAN and command settings. Use a separate test save. Do not keep the in-game PDA context menu open during remote travel.
4. With FFT off, compare same-region and cross-region registered settlements against the in-game PDA, including disabled travel. With FFT on, restart GAMMA and repeat with real MCM restrictions and an allowed fare. Confirm a permitted trip, check game time and money, then test blocking conditions and expiry. Do not repeat a trip after an uncertain acknowledgement without inspecting the game state.
5. For rollback close game/bridge, restore the MK.IX repository files and the original MO2 command script, remove the added travel script if it did not exist, rebuild and restart.

## Verification performed

90 Node tests via TypeScript transpilation; strict typecheck of command protocol, bridge command module and new tests; five Lua 5.4 simulation suites; separate execution of the recovered native Anomaly script with engine stubs (successful cross-region dispatch, blocked combat, disabled travel). This is not a real X-Ray/GAMMA integration test. React/Vite full build, actual native callback compatibility, FFT cost/cooldown behavior and Android confirmation await field testing. The native menu callback chain may include other addons; unknown implementations requiring an actual C++ UI object are not validated. No native XML parser is directly called by the adapter.
