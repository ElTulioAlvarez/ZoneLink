# WAYPOINT02 — mobile editor hotfix

Base: ZoneLink 0.0.9-waypoint02 (original distribution ZIP).

- Move the editor from the clipped tactical controls layout to a native modal dialog.
- Responsive height, internal scrolling, 16px input text and accessible labels.
- Keep the draft across tactical revision changes. Disable Save without the current revision or while a command is pending. Close on target change or loss of command authorization.
- Preserve native command validation, the existing protocol and five language catalogs.

Install: stop bridge, overlay the archive onto E:\ZoneLink, run npm run typecheck, npm test, npm run build; restart bridge. No Lua or asset changes.

Validation in this environment: TypeScript TSX transpilation, and Chromium HTML fixture with actual CSS and native dialog behavior in 360x640, 393x740, 740x360, 850x393, 1366x768 and 393x250 viewports. Not a full React integration test or physical phone/keyboard test. Full build and 78 existing tests are to be rerun in the installed repository.

Field test: open, edit, save, cancel, reopen, rotate, fullscreen, and remove PDA while editing. Confirm actual native game state. Free-coordinate placement and persistent pins are not part of this change.
