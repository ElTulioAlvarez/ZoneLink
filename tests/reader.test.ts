import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseFrame } from '../packages/protocol/src/index.ts';
import { Reader, sampleRate } from '../apps/bridge/src/reader.ts';
const t={schema:1,kind:'data_link',seq:1,state:'active',level:'l02_garbage',pda:'device_pda_1',charge:.8,charged:true,hour:15,minute:39,position:[1,2,3],direction:[0,0,1]};
const frame=(x:typeof t)=>`${JSON.stringify(x)}\nEND:${x.seq}\n`;
test('complete frame and invalid footer',()=>{assert.equal(parseFrame(frame(t))?.seq,1);assert.equal(parseFrame(frame(t).replace('END:1','END:2')),null);assert.equal(parseFrame(frame(t).slice(0,-1)),null);});
test('restricted state cannot leak position',()=>{assert.equal(parseFrame(frame({...t,state:'no_pda',charged:false})),null);const v={...t,state:'no_pda',charged:false,pda:null,charge:null,level:null,hour:null,minute:null,position:null,direction:null};assert.equal(parseFrame(`${JSON.stringify(v)}\nEND:1\n`)?.state,'no_pda');});
test('read double buffer, reject torn frame, expire and recover on reset',async()=>{const d=await mkdtemp(join(tmpdir(),'zonelink-'));try{const r=new Reader(d,1000);assert.equal(r.status().link,'waiting');const a=join(d,'zonelink-telemetry-a.frame'),b=join(d,'zonelink-telemetry-b.frame');await writeFile(a,frame({...t,seq:5}));await r.poll();assert.equal(r.status().telemetry?.seq,5);await writeFile(b,'broken');await r.poll();assert.equal(r.status().telemetry?.seq,5);await new Promise(res=>setTimeout(res,1050));assert.equal(r.status().telemetry,null);await writeFile(b,frame(t));await r.poll();assert.equal(r.status().telemetry?.seq,1);assert.equal(r.session,2);}finally{await rm(d,{recursive:true,force:true});}});

test('sample rate counts received frames, not sequence gaps', () => {
  const points = [
    {time: 0, seq: 1},
    {time: 250, seq: 6},
    {time: 500, seq: 11}
  ];

  assert.equal(sampleRate(points), 4);
});

test('sample rate requires a sufficient observation window', () => {
  assert.equal(sampleRate([]), null);
  assert.equal(sampleRate([{time: 0}]), null);
  assert.equal(
    sampleRate([{time: 0}, {time: 100}]),
    null
  );
});

test('sample rate reports 20 Hz for complete reception', () => {
  const points = Array.from(
    {length: 21},
    (_, i) => ({time: i * 50})
  );

  assert.equal(sampleRate(points), 20);
});
