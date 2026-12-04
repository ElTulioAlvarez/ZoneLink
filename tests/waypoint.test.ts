import {test} from 'node:test';import assert from 'node:assert/strict';
import {isCommand,encodeCommand,waypointText} from '../packages/protocol/src/commands.ts';
import {isModuleSnapshot} from '../packages/protocol/src/modules.ts';
import {taskName} from '../packages/i18n/src/game-labels.ts';
import {CommandLink} from '../apps/bridge/src/commands.ts';
import type {Status,Telemetry} from '../packages/protocol/src/index.ts';
const base={token:'epoch-1',revision:'a-rev-1',npc:0};
test('waypoint allowlist and strict arguments',()=>{
 assert(isCommand({...base,action:'waypoint.set',category:'fast_travel'}));assert(isCommand({...base,action:'waypoint.delete'}));assert(!isCommand({...base,action:'waypoint.delete',npc:65535}));assert(!isCommand({...base,action:'waypoint.set',category:'../bad'}));assert(!isCommand({...base,action:'waypoint.create',x:12,z:3}));assert(!isCommand({...base,action:'waypoint.delete',name:'bad'}));
});
test('waypoint text uses bounded UTF-8 hex and never adds mailbox fields',()=>{
 const c={...base,action:'waypoint.edit',name:'Refugio | α',description:'Café'} as const;assert(isCommand(c));const line=encodeCommand(c,'a'.repeat(32),123,1234).split('\n')[0].split('|');assert.equal(line.length,11);assert.equal(Buffer.from(line[7],'hex').toString(),c.name);assert.equal(Buffer.from(line[8],'hex').toString(),c.description);
 assert(!waypointText('é'.repeat(33),64,true));assert(!waypointText('   ',64,true));assert(!waypointText('bad\n',64));assert(!waypointText('%c[red]',64));assert(waypointText('',240));assert(!waypointText('\ud800',64));
});
test('optional PAW capability is backwards compatible and bounded',()=>{const base={schema:1,ref:'a-rev-1',kind:'tactical',data:{tasks:[],markers:[],areasReady:true}};assert(isModuleSnapshot(base));assert(isModuleSnapshot({...base,data:{...base.data,waypoint:{target:null}}}));assert(isModuleSnapshot({...base,data:{...base.data,waypoint:{target:0}}}));assert(!isModuleSnapshot({...base,data:{...base.data,waypoint:{target:65535}}}));});
test('default script zone label is human readable only for PAW task',()=>{const t={id:'task_placeable_waypoint',selected:true,storyline:false,titleHex:Buffer.from('Placed Waypoint: script_zone13694').toString('hex'),descriptionHex:null};assert.equal(taskName(t,'windows-1252','es'),'Marcador personalizado');assert.equal(taskName({...t,titleHex:Buffer.from('Flea Market').toString('hex')},'windows-1252','es'),'Flea Market');});
test('bridge rejects obsolete waypoint revision before publishing',async()=>{const telemetry:Telemetry={schema:1,kind:'data_link',seq:12,state:'active',level:'l02_garbage',pda:'device_pda_1',charge:.8,charged:true,hour:15,minute:30,position:[0,0,0],direction:[0,0,1],command:{token:base.token,ack:null},modules:{guide:null,radio:null,taskboard:null,tactical:'b-rev-2'}};const status:Status={link:'online',ageMs:20,telemetry};const link=new CommandLink('.',{session:1,status:()=>status},true);assert.equal((await link.submit({...base,action:'waypoint.delete'})).result,'stale');});

test('free waypoint coordinate mailbox is bounded, typed and keeps 11 fields',()=>{
 const c={token:base.token,revision:base.revision,action:'waypoint.place',level:'l02_garbage',x:12.34567,z:-3.25} as const;
 assert(isCommand(c));const fields=encodeCommand(c,'a'.repeat(32),12,1234).split('\n')[0].split('|');assert.equal(fields.length,11);assert.deepEqual(fields.slice(7),['l02_garbage','12346','-3250','-']);
 for(const x of [Infinity,NaN,10001,'1',null])assert(!isCommand({...c,x}));assert(!isCommand({...c,npc:0}));assert(!isCommand({...c,level:'../'}));assert(!isCommand({...c,y:2}));
});
test('free placement capability accepts boolean only',()=>{const b={schema:1,ref:'a-rev-1',kind:'tactical',data:{tasks:[],markers:[],areasReady:true,waypoint:{target:null,freePlacement:true}}};assert(isModuleSnapshot(b));assert(!isModuleSnapshot({...b,data:{...b.data,waypoint:{target:null,freePlacement:'true'}}}));});
