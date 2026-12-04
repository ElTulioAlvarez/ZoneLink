# MK.IX — WAYPOINT02 / Native PAW commands

Base: WAYPOINT01 (73 tests), DEVICE02. This patch adds `waypoint.set`, `waypoint.edit`, `waypoint.delete` to the authenticated existing command mailbox. It adds an optional `tactical.data.waypoint.target` field; old snapshots remain valid. The native PAW provider must be enabled and authorize the equipped PDA (`valid_pda("show_w")`).

- Set/move only targets a currently registered allowlisted area, stash or important object in the actor's current level. PAW must accept the native object as a waypoint target. No arbitrary coordinates or direct ALife spawning.
- Edit/delete require the current PAW target ID. Edit sets `custom_name` and `custom_desc`, as PAW's native settings dialog does. Names/descriptions use bounded UTF-8 hex in the existing mailbox, no raw delimiters or control bytes. Legacy engine text rendering still needs field validation.
- The map inspector includes a Set waypoint action. The tactical controls contain Edit and Remove waypoint. Confirm replacement/deletion. Native task updates, not optimistic local changes, determine map state.
- The bridge checks the current tactical revision, the engine checks it again, and existing one-use command tokens, expiry, PDA checks and acknowledgements are retained. Rejected commands may be retried only after inspecting current state.
- The free placement of a point requires the native map click position, level vertex and game vertex; these are deliberately not guessed. Separate PAW pins and arbitrary-position creation remain pending, as does a complete interregional graph. No modifications to original GAMMA/PAW scripts or assets.

Deployment: close GAMMA and bridge, extract patch over repo, copy `zonelink_tactical.script` and `zonelink_commands.script` to the active MO2 addon after backup, compare SHA-256, run `npm run typecheck`, `npm test`, `npm run build`, restart bridge with COMMAND LINK enabled and start GAMMA.

Validation in reconstruction: 78 Node tests via TypeScript transpilation, 3 Lua 5.4 simulations (command, tactical, modules). Strict typecheck of protocol and game labels passed. Full React/Vite build and native neXt-Ray behavior not tested here.
