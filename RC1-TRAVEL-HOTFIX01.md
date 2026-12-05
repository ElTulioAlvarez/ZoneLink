# RC1 — Travel hotfix 01

The original PATHFINDER code gated every destination on `fast_travel` and `clsid.smart_terrain` regardless of provider. This patch publishes provider mode, allows explicit quotes for published static/task markers when the native or Limited provider is active, and keeps FFT settlement-only. It does not force travel, enable debug, change settings, or invoke teleport APIs. Other providers and arbitrary map coordinates remain unsupported. Patrols/corpses are deliberately excluded. The actual native menu can reject a candidate. The initial RC1 rejection has not been reproduced; reason codes are now carried from bridge/engine into the UI. Test before making a native trip and report logs.

Apply to ReleaseLab source, typecheck/test, build into a NEW portable directory. Deploy bridge/web and the three changed Lua scripts together to installed product, its bundled addon and MO2. Preserve settings, data, saves, launcher and old installer. Rebuild the installer using the new portable after copying the validated launcher.

Validation: 101 transpiled Node tests passed; five Lua simulations passed using texlua. No Windows Vite production build or real GAMMA run in this environment.
