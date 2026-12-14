import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isTelemetry,hasTaskboard,parseFrame,type Telemetry} from '../packages/protocol/src/index.ts';
import {CommandLink} from '../apps/bridge/src/commands.ts';
const base:Telemetry={schema:1,kind:'data_link',seq:1,state:'active',level:'l01_escape',pda:'device_pda_1',charge:.76,charged:true,hour:9,minute:15,position:[1,2,3],direction:[0,0,1],command:{token:'epoch-1',ack:null}};
test('ORIGIN02: legacy and both optional Taskboard states',()=>{
  assert(isTelemetry(base));assert(hasTaskboard(base));assert(!hasTaskboard(null));
  for(const taskboard of [true,false]){
    const t={...base,capabilities:{taskboard}};
    assert(isTelemetry(t));assert.equal(hasTaskboard(t),taskboard);
    assert.deepEqual(parseFrame(JSON.stringify(t)+'\nEND:1\n')?.capabilities,{taskboard});
  }
});
test('ORIGIN02: malformed capability and contradictory references fail closed',()=>{
  for(const capabilities of [null,{},[],{taskboard:1},{taskboard:'false'},{taskboard:false,unknown:true}])assert(!isTelemetry({...base,capabilities}));
  const modules={guide:null,radio:null,taskboard:'a-table-1'};
  assert(isTelemetry({...base,capabilities:{taskboard:true},modules}));
  assert(!isTelemetry({...base,capabilities:{taskboard:false},modules}));
  assert(isTelemetry({...base,capabilities:{taskboard:false},modules:{...modules,taskboard:null}}));
});
test('ORIGIN02: capability metadata does not authorize restricted telemetry',()=>{
  const t={...base,capabilities:{taskboard:false},state:'no_pda',charged:false,pda:null,charge:null,level:null,hour:null,minute:null,position:null,direction:null,command:null};
  assert(isTelemetry(t));assert(!isTelemetry({...t,position:[1,2,3]}));
});
test('ORIGIN02: bridge rejects both board commands when unavailable',async()=>{
  const t:Telemetry={...base,capabilities:{taskboard:false}};
  const link=new CommandLink('.', {session:1,status:()=>({link:'online',ageMs:10,telemetry:t})},true);
  assert.equal((await link.submit({token:'epoch-1',action:'board.refresh'})).result,'rejected');
  assert.equal((await link.submit({token:'epoch-1',action:'board.accept',revision:'a-table-1',category:'test',task:'test',npc:1})).result,'rejected');
});
