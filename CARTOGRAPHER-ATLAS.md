# ZONE//LINK — ATLAS03 (0.0.4 development)

Requires PREP01 + PILOT02 and the working LIVE LINK installation. No npm changes, no Lua changes. Stop Vite before regenerating assets. Use PowerShell from E:\ZoneLink:

```powershell
$Python = '.\research\cartography\.venv\Scripts\python.exe'
& $Python -B .\tools\prepare_atlas.py --profile 'ZoneLink DEV'
npm run typecheck
npm test
npm run build
```

The extractor uses the active profile's loose-file priority and falls back to base DB archives via Anomaly's converter. It enumerates `level_maps_single`, not filenames guessed from textures. It can unpack each level's entire DB into TEMP and deletes that individual extraction after reading; base config/common/texture archives remain in TEMP until exit. Keep several GiB free in TEMP and the project volume. Optional `--no-packed-textures` skips packed texture fallback; `--no-unpack` is only for loose-resource diagnostics. A missing map or placeholder is reported, not fabricated. Offline resolver does not implement DLTX/includes or mod-packed archive priorities; inspect warnings and verify visual calibration in game.

Assets go to `apps/pda-web/public/maps/atlas/` (ignored by Git), separate from the pilot. Each available region has full-resolution WebP and, if suitable for global placement, a small preview. Global projection uses LTX logical bounds (not DDS aspect ratio), with regional previews overlaid. Tiny/degenerate global rectangles are not used as precise positions; local map remains available if it exists. Overlap: use the selector instead of double-click. Only current-region position is shown; no NPC data, fast travel, or new game commands. UI hides when PDA telemetry is unavailable; static assets are still local files, not a security boundary.

Report ZIP: `research/cartography/ZoneLink-Atlas-*.zip`. Send this, not the DDS/WebP. Partial coverage is explicit in report and UI; converter and full React build still need verification on Windows. Do not commit generated maps or research. To return to pilot after saving any work, restore the three modified UI files from `v0.0.4-pilot02`.
