# LABELS01 — Presentation normalization

Based on MOBILE01. Region names are canonical English names from the base game `st_levels.xml` recovered during reconnaissance; UI labels and fallbacks use the selected ZoneLink language. No change to protocol, coordinates, command payloads, Lua, MO2, LOD or cache behavior.

- 34 known regions, including underground levels and corrected Rostok/Wild Territory mapping.
- Normalize marker inspector, objective button, region selector, map titles and status bar.
- Keep raw IDs in status-bar tooltip and API. Do not expose missing titles or internal categories as visible fallback. Known region tokens in engine text are replaced without altering color runs. Ordinary prose, NPC names, unknown tokens embedded in prose and native `nil` errors are not automatically rewritten. Unknown standalone IDs receive neutral UI labels; custom maps require a catalog entry for a specific name.
- No full translation of game text; no original XML, texture or portrait distributed.

Install over MOBILE01, run `npm run typecheck`, `npm test`, `npm run build`, then restart the bridge. No game restart or asset generation needed.
