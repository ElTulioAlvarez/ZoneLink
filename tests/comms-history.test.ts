import test from 'node:test';
import assert from 'node:assert/strict';
import {historyPage,validateArchive} from '../apps/bridge/src/comms-history.ts';
import type {HistoryArchive,HistoryEntry} from '../packages/protocol/src/comms-history.ts';
const sha='a'.repeat(64);
const fixture=():HistoryArchive=>{
 const day='2018-10-26';const entries:HistoryEntry[]=Array.from({length:45},(_,i)=>({id:`0:${i}`,ordinal:i,type:i%2?'talk':'news',receiveTimeRaw:'1',day,time:'12:00:00',captionHex:'576f6c66',bodyHex:'68656c6c6f',textureHex:'',icon:null}));
 return {schema:1,source:{saveName:'test.scop',saveSha256:sha,registrySha256:sha,owner:0,version:6,savedTimeRaw:'1',savedDay:'2018-10-27',savedTime:'12:00:00'},summary:{total:45},days:[{day,count:45,news:23,talk:22},{day:'2018-10-27',count:0,news:0,talk:0}],entriesByDay:{[day]:entries}};
};
test('archive defaults to saved day, including empty days',()=>{const a=validateArchive(fixture());assert.equal(historyPage(a,new URLSearchParams()).day,'2018-10-27');assert.equal(historyPage(a,new URLSearchParams()).total,0);});
test('archive paginates without losing duplicate content',()=>{const a=validateArchive(fixture());const p=historyPage(a,new URLSearchParams('day=2018-10-26&page=2'));assert.equal(p.total,45);assert.equal(p.entries.length,5);assert.equal(p.pageCount,2);});
test('archive filters type and decoded text',()=>{const p=historyPage(validateArchive(fixture()),new URLSearchParams('day=2018-10-26&type=talk&q=WOLF'));assert.equal(p.total,22);assert.equal(p.entries.length,22);});
test('archive rejects malformed query and counts',()=>{const a=fixture();assert.throws(()=>historyPage(a,new URLSearchParams('type=invalid')));a.days[0].count=2;assert.throws(()=>validateArchive(a));});
test('archive rejects duplicate identities',()=>{const a=fixture();a.entriesByDay['2018-10-26'][1].id=a.entriesByDay['2018-10-26'][0].id;assert.throws(()=>validateArchive(a));});
