'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { performance } = require('node:perf_hooks');
const APPDATA = process.env.ZONELINK_APPDATA || 'E:\\GAMMA\\Anomaly\\appdata';
const PORT = 7410, POLL_MS = 100, STALE_MS = 2000, MAX_BYTES = 4096;
const files = ['a', 'b'].map(x => path.join(APPDATA, `zonelink-telemetry-${x}.frame`));
const id = v => typeof v === 'string' && /^[A-Za-z0-9_-]+$/.test(v);
const vec = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const nullable = (v, fn) => v === null || fn(v);
function parseFrame(raw) {
  const match = /^([^\r\n]+)\r?\nEND:(\d+)\r?\n$/.exec(raw);
  if (!match) return null;
  let v; try { v = JSON.parse(match[1]); } catch { return null; }
  if (!v || v.schema !== 1 || v.kind !== 'data_link' || !Number.isSafeInteger(v.seq) || v.seq < 1 || String(v.seq) !== match[2]) return null;
  if (!['active','no_actor','dead','no_pda','uncharged','device_error'].includes(v.state)) return null;
  if (!nullable(v.pda,id) || !nullable(v.charge, x => Number.isFinite(x) && x >= 0 && x <= 1) || typeof v.charged !== 'boolean') return null;
  if (v.state === 'active') {
    if (!id(v.pda) || !id(v.level) || v.charge === null || !v.charged || !vec(v.position) || !vec(v.direction) || !Number.isInteger(v.hour) || v.hour < 0 || v.hour > 23 || !Number.isInteger(v.minute) || v.minute < 0 || v.minute > 59) return null;
  } else if (v.charged || [v.level,v.position,v.direction,v.hour,v.minute].some(x => x !== null)) return null;
  return v;
}
async function readFrame(file) {
  try {
    const a = await fs.stat(file);
    if (!a.isFile() || a.size < 1 || a.size > MAX_BYTES) return null;
    const fh = await fs.open(file,'r');
    let data;
    try {
      const buffer = Buffer.alloc(MAX_BYTES + 1);
      const {bytesRead} = await fh.read(buffer,0,buffer.length,0);
      if (bytesRead !== a.size || bytesRead > MAX_BYTES) return null;
      data = buffer.subarray(0,bytesRead).toString('utf8');
    } finally { await fh.close(); }
    const b = await fs.stat(file);
    if (a.mtimeMs !== b.mtimeMs || a.size !== b.size) return null;
    const value = parseFrame(data);
    return value ? {value, mtime:b.mtimeMs, file} : null;
  } catch { return null; }
}
let current = null, observed = 0, lastPrint = -Infinity, lastStatus = '';
function status() {
  const age = current ? Math.max(0, Date.now()-current.mtime, performance.now()-observed) : null;
  const fresh = current && age <= STALE_MS;
  return {link: !current ? 'waiting' : fresh ? 'online' : 'stale', ageMs: age === null ? null : Math.round(age), telemetry: fresh ? current.value : null};
}
async function poll() {
  const frames = (await Promise.all(files.map(readFrame))).filter(Boolean);
  frames.sort((a,b) => b.mtime-a.mtime || b.value.seq-a.value.seq);
  const latest = frames[0];
  if (latest && (!current || latest.mtime > current.mtime || (latest.mtime === current.mtime && latest.value.seq > current.value.seq))) {
    current = latest; observed = performance.now();
  }
  const s = status();
  const label = s.link === 'online' ? `${s.link}/${s.telemetry.state}` : s.link;
  if (label !== lastStatus || (s.link === 'online' && performance.now()-lastPrint >= 1000)) {
    console.log(new Date().toISOString(), JSON.stringify(s));
    lastStatus = label; lastPrint = performance.now();
  }
}
const server = http.createServer((req,res) => {
  // Diagnostic is read-only, loopback-only; no permissive CORS.
  if (req.method !== 'GET' || !['/','/api/status'].includes(req.url)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(status(),null,2));
});
let running = true;
async function loop() { if (!running) return; try { await poll(); } catch (e) { console.error(e.message); } if (running) setTimeout(loop,POLL_MS); }
server.on('error', e => { console.error(e.message); process.exitCode=1; running=false; });
server.listen(PORT,'127.0.0.1', () => { console.log(`ZoneLink DATA LINK 0.0.2 | http://127.0.0.1:${PORT}/api/status\nReading ${APPDATA}`); loop(); });
process.on('SIGINT', () => { running=false; server.close(); });
