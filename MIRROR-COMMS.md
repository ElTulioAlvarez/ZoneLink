# MK.V / MIRROR03 — Contacts and live news (field-test build)

Base: MIRROR02, I18N05, FIELD04a. No new npm dependencies or assets. Keep the existing LAN IP/session settings. Replace the existing data link script and add `zonelink_comms.script` to the same MO2 mod. Do not activate Mirror Probe 01.

## Implementation

- Contacts: original `ui_pda_contacts_tab.script` detection radius (`device_pda.radius`), online living non-hostile stalkers, known-contact data from `alife_storage_manager.get_state().actor_contacts`, and the native Sidorovich/Forester exceptions. Cap 50 contacts, refresh every five engine seconds. Known filter and name search are client-side. No NPC positions are exported. Portraits and native detailed contact hints are not included.
- Messages: `on_news_received` as declared in extracted `modded-exes/scripts/callbacks_gameobject.script` (UI time, caption and message text). Passive observer only: no changes to UI objects, no calls to emit news or alter saves. Retain up to 16 observed messages; immediate identical repeats within 500 engine ms are suppressed. This is a live-news preview, not an import of the native saved message history or a dialogue log. Callback behavior and text access still need testing on neXt-Ray. Contents clear on game-load callback or unauthorized state. No history stored on disk beyond the current IPC buffers.
- Protocol: optional `contacts` and `messages` fields; rejected for non-active device states. Names and news transmitted as ASCII hex, decoded as UTF-8 with selectable CP1252/CP1251 fallback. Interface uses the five existing languages; the game's message text remains in the game's language. Long news may be truncated (1024 bytes body, 192 caption). Unknown rank/faction keys are displayed as identifiers.
- IPC limit now 96 KiB, WebSocket backpressure threshold 256 KiB. Existing 5 Hz status frames include cached data; this is bounded but not yet a differential transport. LAN authentication and code generation unchanged.

## Test status

28 Node tests passed after TypeScript transpilation in development environment; strict standalone protocol typecheck passed. Lua 5.4 mock tested contact radius/exclusions, known and special contact serialization, news callback, duplicate suppression, UTF-8, cap, and PDA removal. Full React/Vite typecheck/build and actual engine callback remain field tests.

## Field diagnostics

Search xray log for `[ZoneLink-Comms]`: `NEWS_CALLBACK_REGISTERED`, `CONTACTS_CAPTURE_OK`, `FIRST_NEWS_CAPTURED`, or `*_FAILED`. No full news content is printed by this adapter. Compare Contacts with native PDA, then wait for a real dynamic news notification with PDA holstered. Confirm all existing tabs work, and removal of PDA clears both new tabs. Confirm no notable FPS change. If news remains empty, report whether a notification appeared in game and the diagnostic lines.
