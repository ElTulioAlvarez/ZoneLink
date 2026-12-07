# CARTOGRAPHER / 0.0.4 — preparation 01

> **Historical engineering note:** This document records the development milestone named above, not the current public installation procedure. Its original limitations, test results and pending items describe that milestone and are preserved for traceability. For the public RC2 installer and current requirements, see [README.md](README.md) and the [v1.0.0-rc.2 release](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2).

Pilot levels: Cordon (`l01_escape`), Garbage (`l02_garbage`), Great Swamps (`k00_marsh`).

Extract this package into `E:\ZoneLink` on the `feature/cartographer` branch. Existing bridge, Lua addon, frontend, package.json and lockfile are unchanged.

```powershell
cd E:\ZoneLink
py -3.13 -m venv .\research\cartography\.venv
$Python = '.\research\cartography\.venv\Scripts\python.exe'
& $Python -m pip install Pillow
& $Python .\tools\prepare_cartographer.py
npm run typecheck
npm test
```

If the selected profile cannot be detected, pass `--profile 'Exact MO2 profile name'`. Default paths can be overridden with `--root`, `--game`, `--mo2`. `--no-unpack` disables archive extraction. Close the game before running. The extractor uses temporary storage (allow several GB if it needs the large level archives); no game source is modified. The existing converter.exe is executed only for archive extraction. If Windows blocks it, report the error rather than disabling protections.

Generated files:
- `apps/pda-web/public/maps/{level}.webp` (lossless, source dimensions), `global.webp` (texture only), `registry.json` (candidate local projections).
- `research/cartography/<stamp>/` contains selected LTX copies and report.json; the neighboring ZIP includes only these small evidence files. Do not commit or redistribute original game resources.

MO2 priority reconstruction covers enabled loose mods, overwrite and base loose files. Packed archive fallback is limited to the listed original level archives. It does not implement DLTX/include processing or archive-level conflict resolution. Candidate bounds and texture alignment must be confirmed against the live PDA; no arbitrary fallback values are generated. Global map positioning, underground levels, actual React map component and automatic map selection are later work. Existing frontend is not modified by this package.

The TypeScript projection module includes worldToPixel, pixelToWorld, mapHeading. The tests use synthetic geometry. The extractor was tested with a simulated profile, synthetic LTX and the real 4096x4096 Great Swamps DDS; converter execution on Windows and actual level bounds remain unverified.
