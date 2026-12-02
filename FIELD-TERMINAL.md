# ZoneLink MK.IV — FIELD04 (0.0.4 field terminal)

Install over ATLAS03, on feature/cartographer. Stop Vite and bridge, extract into the repository root. This patch replaces UI, bridge entry and title, adds rulers and LAN helpers/tests. No dependency, protocol, map registry, or Lua changes. Preserve package-lock.json and the generated maps. Keep ATLAS03 tag/commit as rollback.

## Validate

```powershell
npm run typecheck
npm test
npm run build
```

18 tests expected. For local development use `npm run dev:bridge` and `npm run dev:web` separately (Vite remains loopback-only on 5173). For the built client, only the bridge is needed: `npm run dev:bridge`, then `http://127.0.0.1:7410/`.

## LAN

On the Windows gaming PC, use `Get-NetIPConfiguration` and select the IPv4 of the Wi-Fi/Ethernet adapter connected to your trusted home network (not VPN or virtual adapter). In the bridge terminal, set `$env:ZONELINK_LAN_IP = '192.168.1.123'` (example only), then run `npm run dev:bridge`. Open the printed LAN URL from the ThinkPad or phone on the same network. Enter the random session code printed in the bridge console. Reload and re-enter it after restarting the bridge. Localhost still works. The WebSocket and static resources use the same origin. HTTP is unencrypted: use only on a trusted private network, never port-forward or expose to the Internet. The session cookie is HttpOnly and SameSite=Strict; codes and session secrets are regenerated per bridge start. API and WebSocket LAN access require a valid session. The bridge is read-only. A static asset URL may remain accessible to an authenticated user regardless of PDA state; gameplay visibility is enforced in the UI and telemetry. No remote command endpoint exists.

If Windows firewall blocks connections, use an administrator PowerShell to create a rule limited to the Node executable, selected local IP, TCP 7410, Private profile and LocalSubnet. Verify the network profile first. Do not change a public/untrusted network to Private just to make the app work. Delete the temporary rule when not needed. Remove the env var and restart the bridge for local-only mode.

## Layout

The map fills remaining viewport space; compact top/foot bars replace the diagnostic cards. Tabs other than Area Map are disabled placeholders. Local rulers use world X/Z (Z increases upward); global rulers use engine logical GX/GY (GY increases downward). Tick spacing adapts to zoom. Touch pan, +/- and two-finger pinch are supported; browser/device verification pending. Fullscreen button only appears if supported. The UI hides the map and player on unauthorized telemetry as before. Very small viewports and mobile browser chrome may reduce usable map height. A full build copies generated maps into dist; rebuild after changing textures or UI for LAN clients.

## Verification scope

All 18 unit tests executed using local TypeScript transpilation and Node.js 22. Independent LAN and ruler modules typechecked using installed Node types. Full React/Vite build, actual WebSocket LAN traffic, visual fit and gestures on Windows/mobile remain to be checked. No claims of measured performance or encryption.
