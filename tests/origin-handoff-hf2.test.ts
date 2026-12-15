import {test} from 'node:test';
import assert from 'node:assert/strict';
import {displaySnapshot,type DisplaySnapshot} from '../packages/map-engine/src/snapshot-handoff';
const context='cordon|pda2|timeline';
const snapshot:DisplaySnapshot={session:1,context,receivedAt:1000,value:{schema:1,kind:'tactical',ref:'a-engineg1-10',data:{tasks:[],markers:[],areasReady:true}}};
test('ORIGIN HF2: long-lived current snapshot stays visible during a new revision',()=>{
 assert.equal(displaySnapshot(snapshot,'a-engineg1-10',1,context,true,9000),snapshot.value);
 assert.equal(displaySnapshot(snapshot,'b-engineg1-11',1,context,true,9050,9000),snapshot.value);
});
test('ORIGIN HF2: repeated revisions cannot extend the handoff deadline',()=>{
 assert.equal(displaySnapshot(snapshot,'a-engineg1-12',1,context,true,10500,9000),snapshot.value);
 assert.equal(displaySnapshot(snapshot,'b-engineg1-13',1,context,true,11001,9000),null);
});
test('ORIGIN HF2: handoff never crosses generation, session, context or revocation',()=>{
 assert.equal(displaySnapshot(snapshot,'b-engineg2-11',1,context,true,9050,9000),null);
 assert.equal(displaySnapshot(snapshot,'b-engineg1-11',2,context,true,9050,9000),null);
 assert.equal(displaySnapshot(snapshot,'b-engineg1-11',1,'other',true,9050,9000),null);
 assert.equal(displaySnapshot(snapshot,null,1,context,true,9050,9000),null);
});
