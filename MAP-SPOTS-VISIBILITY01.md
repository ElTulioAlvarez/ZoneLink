# ZONE//LINK MK.VII — VISIBILITY01

Visual-only incremental update for MAPSPOTS01 + HOTFIX01. Keep the installed Lua hotfix unchanged; do not install the original Map Spots Probe.

- Local map native textures: 25 CSS pixels (previously 18), with a 30 px dark backing and category outline.
- Global atlas textures: 19 CSS pixels, 22 px backing to reduce crowding.
- Enlarged hit targets: 38 px local / 30 px atlas diameter. The nearby selector uses a matching screen-space search radius.
- Focused and selected markers receive an extra outline and paint above ordinary markers. No world coordinates or visibility rules are changed.
- Original asset URLs and rotations are preserved. Missing textures use contrasting SVG fallbacks.
- No Lua, bridge, protocol or generated assets changed. The bridge banner remains `0.0.7-mapspots01`.

## Install
Stop the bridge, extract at repository root, run `npm run typecheck`, `npm test`, `npm run build`, restart the bridge with the previous environment variables, reload browser clients. GAMMA may remain running.

## Verification
Local environment: 61/61 Node tests after TypeScript transpilation, no transpilation diagnostics. The tests exercise presentation dimensions, colors, ordering, existing projection and protocol regressions. Full React/Vite build and real device visual tests remain pending. This patch does not implement new map intelligence or change map gesture handling.
