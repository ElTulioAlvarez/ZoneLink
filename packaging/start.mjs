import {fileURLToPath} from 'node:url';
process.env.ZONELINK_CONFIG=fileURLToPath(new URL('./config/settings.json',import.meta.url));
try { await import('./bridge/apps/bridge/src/index.js'); }
catch(e){console.error('[STARTUP]',e instanceof Error?e.message:e);process.exitCode=1;}
