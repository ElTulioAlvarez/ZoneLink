# ZONE//LINK MK.IX — ATLAS MOBILE HOTFIX01

Base: WAYPOINT03 (0.0.9). Frontend-only update. No changes to Lua, PAW, bridge, protocol, map assets or waypoint commands.

## Changes

- In the global atlas, touch/pen pointer-down events on tactical markers now reach the SVG gesture controller rather than being swallowed by the marker.
- A single touch on an unambiguous region opens its local map; overlapping regions offer a choice. The existing compact region selector remains available, including regions without a global preview.
- Moving more than 8 CSS pixels, adding a second pointer, pointer cancellation or capture loss cancels the region tap. A pinch cannot open a region on release.
- Ignore lost-pointer-capture events bubbled from child markers during implicit-to-explicit capture transfer; the SVG retains gesture ownership.
- Close the mobile control panel on atlas/actor selection and when opening a region. Five localized touch hints and choice labels.
- Mouse double-click on non-overlapping regions, marker inspection and wheel zoom remain unchanged. Regional waypoint placement remains unchanged.

## Install

Stop the bridge. Extract this archive over the existing E:\ZoneLink checkout containing WAYPOINT03. Run `npm run typecheck`, `npm test`, `npm run build`; then start the bridge as before. No MO2 changes, game restart or asset regeneration required. Banner stays 0.0.9-waypoint03.

## Validation

- 86/86 Node tests passed after TypeScript transpilation of the reconstructed source tree (80 previous, 6 new). The two modified frontend files were verified against the exact WAYPOINT03 archive before applying the changes.
- Strict TypeScript check of atlas-interaction.ts and its imported map-engine modules passed.
- Chromium native touch events (393×740 and 850×393): tap on marker, overlapping regions, pinch beginning on two markers, drag without selection, cancellation. Pinch increased zoom to 1.4× in both configurations.
- Chromium desktop (1366×768): double-click region, click marker, wheel zoom passed.
- Browser checks used actual extracted gesture-handler code and CSS in an isolated SVG fixture, not a full React/Vite application or a connected Android device.
- Full typecheck, React/Vite build, and live Android/GAMMA field test remain pending in the user's installation.

## Rollback

Restore Cartographer.tsx and cartographer.css from the WAYPOINT03 archive; delete packages/map-engine/src/atlas-interaction.ts, tests/atlas-interaction.test.ts and this note. Rebuild the frontend.
