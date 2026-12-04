# MAPSPOTS01-HF1 — Native XML crash isolation

Apply only over MAPSPOTS01. Stop GAMMA. Back up the installed tactical script, extract over the repository, and deploy `addon/gamedata/scripts/zonelink_tactical.script` to the active ZoneLink - Data Link Diagnostics addon. No frontend or bridge changes, no regeneration, no new dependencies.

The engine crash report identifies `native_icon -> utils_catspaw_mapspots.get_mapspot_texture_data -> CScriptXmlInit::ParseFile` during actor update. The exact internal allocation failure is not established. The hotfix removes this entire path; it emits `icon: null` while preserving spot IDs and all other marker data. Existing `mapIcon` resolves known IDs from its XML-derived table, and `MapSpotIcon` uses the existing registry or fallback glyph. Runtime-specific icon overrides are no longer collected. No change to authorization or allowlists.

Do not install MapSpots Probe 01: it invokes the same helper. Field test pending; if another fatal error occurs, restore the backed-up previous stable tactical script and collect the new crash report. The bridge build label remains mapspots01 because no JS files are changed.

Regression: `tests/tactical_sim.lua` uses a tripwire that fails if native XML resolution is attempted, including repeated capture and reset. The test checks that known markers and the existing authorization behavior are preserved.
