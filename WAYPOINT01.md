# MK.IX — WAYPOINT01 / Mission navigation

> **Historical engineering note:** This document records the development milestone named above, not the current public installation procedure. Its original limitations, test results and pending items describe that milestone and are preserved for traceability. For the public RC2 installer and current requirements, see [README.md](README.md) and the [v1.0.0-rc.2 release](https://github.com/ElTulioAlvarez/ZoneLink/releases/tag/v1.0.0-rc.2).

Source-only overlay for DEVICE02 (`feature/device-intelligence`). The map and stylesheet were compared with the repository's current branch before editing. No Lua, bridge, protocol, dependency or asset changes.

- A compact heading-relative arrow, horizontal distance and objective label are driven by existing live telemetry and selected native mission. Direct local objective has priority, then a local native guider.
- If no local objective/guider exists, a directed graph is built from registered transition markers with exactly recognized English `to ...` hints and known region IDs/names. It selects a minimum-hop chain (nearest first exit for equal hop counts). No reverse edge is fabricated. Incomplete or ambiguous graphs produce an unavailable message. Transition availability, physical passage and obstacle avoidance are NOT verified; distance is only to the next local point. This is not the engine's pathfinding and does not enable travel.
- Turning updates the arrow from actor direction; the dashed line is projected on the current local map. When browsing another map the readout still describes the player's current leg, not a distance across local coordinate systems.
- All five UI locales have navigation labels. Recognition of transition hints is currently limited to English or known raw IDs preceded by `to`. Native labels are unchanged. No new data is revealed.
- Personal Adjustable Waypoint (PAW) integration remains pending; no arbitrary native marker creation, editing or deletion is implemented. The supplied source collector copies only matching active-mod scripts and a manifest into research/logs to establish the installed API. Do not commit or distribute those third-party files. Multiple overriding copies are retained for precedence review.

## Installation

Stop bridge, overlay these files at repository root, run `npm run typecheck`, `npm test`, `npm run build`, restart bridge. No MO2 changes or texture extraction. Expected test count on DEVICE02: 73. No need to exit GAMMA.

## Validation

73 Node tests passed in reconstructed source tree after offline CommonJS transpilation; strict no-emit check of new navigation and i18n modules and dependencies passed. TSX syntax was transpiled, not full React typecheck/build. Runtime and real transition hints need field validation. Native custom waypoint sync, full regional graph, fast travel and public release remain pending.
