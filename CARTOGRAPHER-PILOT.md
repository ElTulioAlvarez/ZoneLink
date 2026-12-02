# CARTOGRAPHER 0.0.4 pilot
Apply over LIVE LINK 0.0.3a and PREP01. Replace only apps/pda-web/src/main.tsx (keep a local backup if edited). No changes to Lua, bridge, npm manifests or lockfile. No additional packages.

Run npm run typecheck, npm test, npm run build, npm run dev:bridge and npm run dev:web. Use the existing map registry and WebP files under apps/pda-web/public/maps/. The map follows the current authorized sector, hides the entire viewport without active telemetry, supports wheel and button zoom (1–16x), drag and FOLLOW/FIT. No global navigation, markers other than the actor or waypoint commands yet. Calibration remains candidate. Compare landmarks in the original PDA and the web client at 3 points in each pilot sector.
