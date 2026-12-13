import * as fs from 'node:fs/promises';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { parseFrame, type Telemetry, type Status } from '../../../packages/protocol/src/index.ts';
const MAX_BYTES = 96 * 1024;
interface Frame { value: Telemetry; mtime: number; file: string }
export async function readFrame(file: string): Promise<Frame|null> {
  try {
    const a = await fs.stat(file);
    if (!a.isFile() || a.size < 1 || a.size > MAX_BYTES) return null;
    const fh = await fs.open(file,'r'); let data: string;
    try {
      const buffer = Buffer.alloc(MAX_BYTES+1);
      const {bytesRead} = await fh.read(buffer,0,buffer.length,0);
      if (bytesRead !== a.size || bytesRead > MAX_BYTES) return null;
      data = buffer.subarray(0,bytesRead).toString('utf8');
    } finally { await fh.close(); }
    const b = await fs.stat(file);
    if (a.mtimeMs !== b.mtimeMs || a.size !== b.size) return null;
    const value = parseFrame(data);
    return value ? {value,mtime:b.mtimeMs,file} : null;
  } catch { return null; }
}
export function sampleRate(
  points: readonly {time:number}[]
): number|null {
  if (points.length < 2) return null;

  const elapsed =
    points[points.length-1].time - points[0].time;

  if (!Number.isFinite(elapsed) || elapsed < 500)
    return null;

  return Math.round(
    (points.length-1)*100000/elapsed
  )/100;
}

export class Reader {
  private files: string[]; private current: Frame|null = null; private observed = 0;
  private ratePoints: {time:number;seq:number}[] = [];
  session = 0;
  constructor(dir: string, private staleMs = 2000) { this.files = ['a','b'].map(x=>join(dir,`zonelink-telemetry-${x}.frame`)); }
  status(): Status {
    const age = this.current ? Math.max(0,Date.now()-this.current.mtime,performance.now()-this.observed) : null;
    const fresh = age !== null && age <= this.staleMs;
    return {link: !this.current?'waiting':fresh?'online':'stale',ageMs:age===null?null:Math.round(age),telemetry:fresh?this.current!.value:null};
  }
  get sampleHz(): number|null {
    if (this.status().link !== 'online' || this.ratePoints.length < 2) return null;
    return sampleRate(this.ratePoints);
  }
  async poll(): Promise<boolean> {
    const frames=(await Promise.all(this.files.map(readFrame))).filter((x): x is Frame=>x!==null);
    frames.sort((a,b)=>b.mtime-a.mtime||b.value.seq-a.value.seq);
    const next=frames[0];
    if (!next || (this.current && !(next.mtime>this.current.mtime || (next.mtime===this.current.mtime && next.value.seq>this.current.value.seq)))) return false;
    const now=performance.now(), prior=this.current;
    const newSession=!prior || next.value.seq<prior.value.seq;
    if (newSession) this.session++;
    if (newSession || this.status().link!=='online' || (prior && next.value.level!==prior.value.level)) this.ratePoints=[];
    this.current=next; this.observed=now;
    if (this.ratePoints.at(-1)?.seq!==next.value.seq) this.ratePoints.push({time:now,seq:next.value.seq});
    this.ratePoints=this.ratePoints.filter(x=>now-x.time<=5000);
    return true;
  }
}
