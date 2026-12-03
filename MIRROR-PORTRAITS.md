# ZoneLink MK.V — PORTRAIT01 (0.0.5)

Install over validated MIRROR03. Stop GAMMA and the bridge. No dependency updates.

1. Extract this ZIP into your workspace. Use the existing Pillow environment:
   `& .\research\cartography\.venv\Scripts\python.exe -B .\tools\prepare_portraits.py --profile 'ZoneLink DEV'`
2. Run `npm run typecheck`, `npm test`, `npm run build`.
3. Back up and deploy both Lua scripts in `addon/gamedata/scripts` to the existing ZoneLink - Data Link Diagnostics mod. Keep the probe disabled. Restart the bridge with your LAN IP and start GAMMA.
4. Compare Statistics, Contacts and new dynamic Messages against the original PDA. Unknown/ambiguous portraits intentionally show a neutral placeholder. Use `[ZoneLink-Comms]` log lines and the report in `research/portraits` to troubleshoot.

Assets are generated under `apps/pda-web/public/maps/portraits/`, already excluded by the project's `/apps/pda-web/public/maps/` ignore rule. Do not distribute the game assets. The existing bridge serves that route. No need to extract maps again. Base fallback uses `configs/configs.db0` and `textures/textures_ui.db0` via the existing converter helper; loose files from enabled MO2 layers override the same relative paths. Other packed archives, XML includes, dynamically registered descriptors and duplicate IDs across different XML files are not resolved. Ambiguous definitions are skipped, not guessed. Report includes source hashes, missing atlas names, parse failures and ambiguous IDs.

Actor and Contacts use `character_icon()` and actor name bytes. For Messages the adapter observes `dynamic_news_helper.send_tip` at runtime, delegates to its original function and correlates the translated message and caption with the existing native news callback. No replacement of a game file, no change to the original return values. This is a candidate association, not an engine-provided icon getter; sources that bypass that helper, ambiguous messages or unmatched icon IDs use neutral placeholders. Previous messages are not imported. Live runtime validation required. No command endpoints were added.

31 Node tests passed after TypeScript transpilation in the development environment; protocol typecheck and Lua 5.4 simulated tests passed. Python crop, MO2 precedence and ambiguity tests use synthetic DDS; real original portrait DDS from active installation not available for full validation. Full React/Vite compile and neXt-Ray field test pending.
