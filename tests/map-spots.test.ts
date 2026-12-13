import {test} from 'node:test';import assert from 'node:assert/strict';
import {isModuleSnapshot,type TacticalMarker,type TacticalData} from '../packages/protocol/src/modules';
import {mapIcon,markerVisual,markerDrawPriority,missionMarkerKind} from '../packages/map-engine/src/map-icons';
import {objectSpotName} from '../packages/i18n/src/map-spots';
import {markerDisplayName} from '../packages/i18n/src/game-labels';
const m:TacticalMarker={id:1,kind:'object',spot:'ui_pda2_trader_location',level:'l02_garbage',position:[1,2,3],hintHex:null,task:null};
const data:TacticalData={tasks:[],markers:[m],areasReady:true};
const frame=(marker:TacticalMarker)=>({schema:1,kind:'tactical',ref:'a-epoch-1',data:{...data,markers:[marker]}});
test('static native services, campfires and transitions are allowlisted, not patrols or bodies',()=>{for(const spot of ['ui_pda2_trader_location','campfire_lit','campfire_unlit','level_changer_up','level_changer_right_down'])assert(isModuleSnapshot(frame({...m,spot})));for(const spot of ['deadbody_location_skul','alife_presentation_squad_friend_1','treasure_all','arbitrary'])assert(!isModuleSnapshot(frame({...m,spot})));});
test('map icon IDs are native texture IDs, transitions have distinct directions',()=>{assert.equal(mapIcon({...m,icon:'native_override'}).texture,'native_override');assert(!isModuleSnapshot(frame({...m,icon:'../evil'})));assert.equal(mapIcon(m).texture,'ui_inGame2_PDA_icon_Stalker_Trader');assert.equal(mapIcon({...m,spot:'level_changer_right'}).rotation,90);assert.equal(mapIcon({...m,spot:'not_known'}).texture,null);});
test('object labels are localized and missing hints do not expose technical IDs',()=>{assert.equal(markerDisplayName(m,data,'windows-1252','es'),'Comerciante');assert.equal(objectSpotName('campfire_lit','es'),'Hoguera encendida');assert.equal(objectSpotName('level_changer_up','en'),'Region transition');});

test('map icon presentation uses larger local symbols, touch targets and category contrast',()=>{const local=markerVisual(m,false,false,false),atlas=markerVisual(m,true,false,false);assert.equal(local.iconSize,16);assert(local.iconSize>atlas.iconSize);assert(local.hitRadius>local.radius);assert.equal(local.nearbyRadius,local.hitRadius*2);assert.notEqual(markerVisual({...m,spot:'campfire_lit'},false,false,false).color,markerVisual({...m,spot:'campfire_unlit'},false,false,false).color);assert(markerVisual(m,false,true,false).highlight);assert(markerVisual(m,false,false,true).highlight);});
test('focused markers paint above settlements without moving their projected coordinates',()=>{const area:TacticalMarker={...m,kind:'area',spot:'fast_travel'};const task:TacticalMarker={...m,kind:'task',spot:'storyline_task_location',task:'test'};assert(markerDrawPriority(m,false,false)>markerDrawPriority(area,false,false));assert(markerDrawPriority(task,false,false)>markerDrawPriority(m,false,false));assert(markerDrawPriority(area,false,true)>markerDrawPriority(task,false,false));assert(markerDrawPriority(task,true,false)>markerDrawPriority(area,false,true));assert.deepEqual(m.position,[1,2,3]);});


test('TACTICAL03 distinguishes all native mission spot types',()=>{
 const main:TacticalMarker={
  ...m,kind:'task',
  spot:'storyline_task_location',task:'main'
 };

 const side:TacticalMarker={
  ...m,kind:'task',
  spot:'secondary_task_location',task:'side'
 };

 assert.equal(missionMarkerKind(main),'primary');
 assert.equal(missionMarkerKind(side),'secondary');

 assert.equal(
  missionMarkerKind({...main,
   spot:'storyline_task_location_complex_timer'}),
  'primary'
 );

 assert.equal(
  missionMarkerKind({...side,
   spot:'secondary_task_location_complex_timer'}),
  'secondary'
 );

 assert.equal(
  missionMarkerKind({...main,kind:'guider',
   spot:'storyline_task_on_guider'}),
  'primary'
 );

 assert.equal(
  missionMarkerKind({...side,kind:'guider',
   spot:'secondary_task_on_guider'}),
  'secondary'
 );

 assert.equal(missionMarkerKind(m),null);
});

test('TACTICAL03 resolves timed missions and guiders',()=>{
 for(const [prefix,texture] of [
  ['storyline','ui_inGame2_PDA_icon_Primary_mission'],
  ['secondary','ui_inGame2_PDA_icon_Secondary_mission']
 ]){
  for(const suffix of [
   'task_location','task_location_complex_timer',
   'task_on_guider'
  ]){
   const marker:TacticalMarker={
    ...m,
    kind:suffix==='task_on_guider'?'guider':'task',
    spot:`${prefix}_${suffix}`,
    task:'test'
   };

   assert.equal(mapIcon(marker).texture,texture);
  }
 }
});

test('TACTICAL03 selection preserves mission identity',()=>{
 const main:TacticalMarker={
  ...m,kind:'task',
  spot:'storyline_task_location',task:'main'
 };

 const side:TacticalMarker={
  ...m,kind:'task',
  spot:'secondary_task_location',task:'side'
 };

 for(const atlas of [true,false]){
  const a=markerVisual(main,atlas,false,false);
  const b=markerVisual(side,atlas,false,false);

  assert.notEqual(a.color,b.color);

  for(const marker of [main,side]){
   const normal=markerVisual(
    marker,atlas,false,false
   );

   const selected=markerVisual(
    marker,atlas,true,false
   );

   assert.equal(normal.color,selected.color);
   assert.equal(normal.radius,selected.radius);
   assert.equal(normal.hitRadius,selected.hitRadius);
   assert.equal(normal.highlight,false);
   assert.equal(selected.highlight,true);
  }
 }
});

test('TACTICAL03 custom waypoint has independent presentation',()=>{
 const waypoint:TacticalMarker={
  ...m,
  kind:'task',
  spot:'secondary_task_location',
  task:'task_placeable_waypoint'
 };

 assert.equal(
  missionMarkerKind(waypoint),'waypoint'
 );

 assert.equal(mapIcon(waypoint).texture,null);

 assert.notEqual(
  markerVisual(waypoint,false,false,false).color,
  markerVisual({...waypoint,task:'ordinary'},
   false,false,false).color
 );
});
