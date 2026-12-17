import {test} from 'node:test';import assert from 'node:assert/strict';
import {isModuleSnapshot,type TacticalMarker,type ModuleSnapshot} from '../packages/protocol/src/modules';
import {markerVisual,mapIcon,markerTint} from '../packages/map-engine/src/map-icons';
import {travelCandidate} from '../packages/map-engine/src/travel';
import {displaySnapshot} from '../packages/map-engine/src/snapshot-handoff';
import {markerDisplayName} from '../packages/i18n/src/game-labels';
const m:TacticalMarker={id:77,spot:'deadbody_location_whtx',kind:'corpse',level:'l02_garbage',position:[1,2,3],hintHex:null,task:null};
const frame=(marker:TacticalMarker):ModuleSnapshot=>({schema:1,kind:'tactical',ref:'a-epoch-1',data:{tasks:[],markers:[marker],areasReady:true}});
test('DEVICE02 corpse types are explicitly allowlisted with no cross-category or unknown spots',()=>{for(const spot of ['deadbody_location_whtx','deadbody_location_skul','deadbody_location_sdot','deadbody_location_mdot','deadbody_location_ldot'])assert(isModuleSnapshot(frame({...m,spot})));assert(!isModuleSnapshot(frame({...m,spot:'deadbody_location_secret'})));assert(!isModuleSnapshot(frame({...m,kind:'patrol'})));assert(!isModuleSnapshot(frame({...m,kind:'object'})));});
test('DEVICE02 individual members use native faction spot and colored texture',()=>{const v:TacticalMarker={...m,kind:'patrol',spot:'squadmate_dolg_spot'};assert(isModuleSnapshot(frame(v)));assert(!isModuleSnapshot(frame({...v,spot:'squadmate_mutant_spot'})));assert.equal(mapIcon(v).texture,'ui_pda2_common_actor');assert.equal(markerTint(v),'#c02020');assert.equal(mapIcon(m).texture,'ui_AlphaLion_XCorpseMarker-large');assert.equal(markerTint({...m,spot:'deadbody_location_sdot'}),'#32c3ff');assert.equal(markerVisual(m,false,false,false).iconSize,16);assert.equal(markerVisual(m,false,false,false).hitRadius,19);});
test('DEVICE02 handoff retains only a recent validated tactical snapshot in the same authorization context',()=>{const value=frame(m),snap={session:1,context:'garbage|pda2|token1',value,receivedAt:1000};assert.equal(displaySnapshot(snap,'b-epoch-2',1,snap.context,true,1100),value);assert.equal(displaySnapshot(snap,'b-epoch-2',1,snap.context,false,1100),null);assert.equal(displaySnapshot(snap,'b-epoch-2',1,snap.context,true,3001),null);assert.equal(displaySnapshot(snap,null,1,snap.context,true,1100),null);assert.equal(displaySnapshot(snap,'b-epoch-2',2,snap.context,true,1100),null);assert.equal(displaySnapshot(snap,'b-epoch-2',1,'garbage|pda1|token2',true,1100),null);assert.equal(displaySnapshot(snap,'b-other-2',1,snap.context,true,1100),null);assert.equal(displaySnapshot(snap,'a-epoch-1',1,'garbage|pda1|token2',true,1100),null);});
test('DEVICE02 labels never leak body identifiers and preserve the native tooltip',()=>{const data={tasks:[],markers:[m],areasReady:true};assert.equal(markerDisplayName(m,data,'windows-1252','es'),'Bajas');assert.equal(markerDisplayName({...m,hintHex:Buffer.from('Dead body: Boar').toString('hex')},data,'windows-1252','es'),'Dead body: Boar');});

test('ORIGIN07 stock corpse marker is gray, corpse-only, and not a technical label',()=>{
 const v:TacticalMarker={...m,spot:'deadbody_location'};
 assert(isModuleSnapshot(frame(v)));
 assert(!isModuleSnapshot(frame({...v,kind:'object'})));
 assert(!isModuleSnapshot(frame({...v,kind:'patrol'})));
 assert.equal(mapIcon(v).texture,'ui_mmap_common_actor');
 assert(!travelCandidate(v,'native'));
 assert.equal(markerTint(v),'#a8a8a8');
 assert.equal(markerVisual(v,false,false,false).color,'#a8a8a8');
 assert.equal(markerDisplayName(v,{tasks:[],markers:[v],areasReady:true},'windows-1252','es'),'Bajas');
});
