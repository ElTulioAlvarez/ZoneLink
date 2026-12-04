# ZoneLink 0.0.7-mobile01 — MOBILE OPTIMIZATION

Based on TACTICAL01 (same Lua/protocol/command implementation). No npm dependencies, no Lua updates, no map coordinate changes.

## Deploy

Stop the bridge. Extract this patch over the repository. Existing game resources remain unchanged. Optional but recommended: generate map tiers from the existing atlas with Pillow (no unpacking of game archives).

```powershell
cd E:\ZoneLink
$Python = '.\research\cartography\.venv\Scripts\python.exe'
& $Python -B .\tools\prepare_mobile_maps.py
npm run typecheck
npm test
npm run build
$env:ZONELINK_LAN_IP = '192.168.1.84'
$env:ZONELINK_COMMANDS = '1'
npm run dev:bridge
```

Stop if a command fails. The generator writes `apps/pda-web/public/maps/atlas/lod/` (ignored generated map resources). Vite must be rebuilt after generating tiers. Without the optional registry, the original WebP textures remain usable. The Lua addon can remain unchanged and GAMMA can remain open. Refresh all browser clients after restarting the bridge; the session code changes. No port forwarding.

## Changes

- Compact viewport uses a module dropdown and language selector; desktop keeps eight tabs. Map controls overlay rather than consume map height, with scrollable mission details. In short landscape header/navigation and region/zoom controls share rows. Guide uses a compact article selector. Fullscreen and safe-area insets supported when the browser exposes them.
- Cache only map/portrait WebP assets privately for 300 seconds, with weak ETags and conditional 304 responses. Registry files revalidate. Login, API snapshots, command responses and root HTML retain no-store. Authentication remains before static file serving; already cached static artwork is not sensitive live data. Regenerated files at the same URL may require a hard refresh during the five-minute freshness window.
- Optional 1024, 2048, 4096 pixel long-edge WebP variants (quality 85); full-size original unchanged. Generated names depend on source hash. Load smallest tier first, upgrade after a short debounce according to displayed size and device pixel ratio (capped at 2). Keep highest loaded tier while map stays mounted. Fall back to original when variants are absent or fail. Same SVG geometry for every texture. Old content-addressed tiers are not deleted automatically.
- Atlas region previews are requested only in/near the viewport and when their projected long edge is at least 72 CSS pixels. Memoized tactical projection. Skip tactical snapshot fetches when map tab hidden. Portrait registry loaded on first non-map tab. Images lazy-load where appropriate.
- Area markers use a simple settlement glyph instead of a cyan circle; stash and mission shapes remain distinct. Authentic map icons are not part of this build. Distance readout for known local selected objective; no invented cross-region route. Existing line logic unchanged.

## Validation in the preparation environment

- 51 Node tests passed after TypeScript transpilation; strict type check of new standalone cache/texture modules passed. No React/Vite dependencies in this environment: full npm typecheck/build pending on the actual Windows repository.
- Python Pillow test confirms tier aspect ratio, idempotence and original preservation on synthetic image.
- Chromium CSS fixture mirroring markup: no horizontal page overflow; map height 417/640 (360x640), 517/740 (393x740), 237/360 (740x360), 270/393 (850x393). Desktop 1366x768 preserves desktop navigation. These are fixture results, not a live game or full React browser test.
- Actual network timings, texture sizes and device memory/performance still need measurement. Existing mission tracking direction requires test with a valid objective in same region; cross-region guidance, native custom waypoints and fast travel not added here.
