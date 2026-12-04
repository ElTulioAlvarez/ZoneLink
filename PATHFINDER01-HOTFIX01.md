# PATHFINDER01 HOTFIX01 — Mobile picker and travel diagnostics

Base: PATHFINDER01 (90 tests). No protocol changes or new dependencies.

- Regional mobile maps now expose a dedicated **Fast travel** button directly over the map. Choose a registered settlement from the modal, request the native quote, and confirm. This avoids overlapping merchant/campfire hit targets. The desktop marker inspector remains available. Native destinations and PDA restrictions are unchanged.
- The bridge still checks the exact tactical revision, command token, online state and session. Lua consumes the one-use token and checks command age, then validates the live native destination (object, class, map spot, region, equipped charged PDA). A tactical revision advancing between the bridge check and the Lua tick is logged rather than blocking an otherwise valid travel command. Other command families retain their exact revision checks. A quote no longer invalidates the tactical snapshot needlessly.
- All early travel guard failures now have named diagnostics: `HOLSTER_PDA`, `MARKER_NOT_REGISTERED`, `REGION_MISMATCH`, `OBJECT_NOT_FOUND`, `UNKNOWN_PROVIDER`, `NO_NATIVE_OPTION`, `AMBIGUOUS_NATIVE_OPTION`, `QUOTE_CONTEXT_OR_EXPIRY`, `QUOTE_CHANGED`, etc. The ordinary native label recognizer accepts leading color markup without changing the exact native menu key. No fallback teleport, guide selection, price override, or direct engine position changes.
- Holster the in-game PDA before requesting and confirming a remote trip; keep it equipped in slot 8. A native context menu must not compete with a remote quote. The native provider still decides whether a trip is allowed.

## Install
Close GAMMA and stop bridge. Extract over E:\\ZoneLink. Back up and copy `zonelink_commands.script` and `zonelink_travel.script` from the repo to the existing Diagnostics addon scripts directory. No assets need regenerating. Run `npm run typecheck`, `npm test`, `npm run build`, and start the bridge normally. Banner remains pathfinder01.

## Validation
90/90 Node tests on the reconstructed package tree via transpilation; 65 TS/TSX files transpiled; five Lua simulation suites pass, including live-revision advancement, color-tagged native menu labels, disabled/unregistered targets and expiry. Chromium layout-only reproduction passed five mobile resolutions and hid the mobile dock on desktop. Full React/Vite build and real FFT travel are not verified here. The earlier reported `travel.quote rejected` alone is insufficient to establish the exact failure cause. The next real FFT test should include `[ZoneLink-Travel]` and `[ZoneLink-Command]` log lines. No changes to upstream FFT scripts.
