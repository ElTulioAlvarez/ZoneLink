import type {TacticalMarker} from '../../protocol/src/modules';
const textures:Readonly<Record<string,string>>=Object.freeze({"fast_travel": "ui_hud_icon_sleep", "treasure": "ui_inGame2_PDA_icon_secret", "treasure_searched": "ui_inGame2_PDA_icon_secret_searched", "treasure_unique": "ui_inGame2_PDA_icon_secret_unique", "treasure_player": "ui_inGame2_PDA_icon_secret_player", "storyline_task_location": "ui_inGame2_PDA_icon_Primary_mission", "secondary_task_location": "ui_inGame2_PDA_icon_Secondary_mission",
"storyline_task_location_complex_timer": "ui_inGame2_PDA_icon_Primary_mission",
"secondary_task_location_complex_timer": "ui_inGame2_PDA_icon_Secondary_mission",
"storyline_task_on_guider": "ui_inGame2_PDA_icon_Primary_mission",
"secondary_task_on_guider": "ui_inGame2_PDA_icon_Secondary_mission", "ui_pda2_trader_location": "ui_inGame2_PDA_icon_Stalker_Trader", "ui_pda2_mechanic_location": "ui_inGame2_PDA_icon_Stalker_machanik", "ui_pda2_barman_location": "ui_inGame2_PDA_icon_Stalker_Barman", "ui_pda2_scout_location": "ui_inGame2_PDA_icon_Stalker_guide", "ui_pda2_quest_npc_location": "ui_inGame2_PDA_icon_Stalker_VIP", "ui_pda2_medic_location": "ui_inGame2_PDA_icon_Stalker_Medic", "ui_pda2_actor_box_location": "ui_inGame2_PDA_icon_Actor_Box", "ui_pda2_actor_sleep_location": "ui_inGame2_PDA_icon_Place_to_rest", "ui_pda2_special_location": "ui_inGame2_PDA_icon_Stalker_Special", "primary_object": "ui_inGame2_PDA_icon_location", "campfire_lit": "ui_campfire_icon_lit", "campfire_unlit": "ui_campfire_icon_unlit", "level_changer_up": "ui_pda2_exit_point", "level_changer_up_right": "ui_pda2_exit_point", "level_changer_right": "ui_pda2_exit_point", "level_changer_right_down": "ui_pda2_exit_point", "level_changer_down": "ui_pda2_exit_point", "level_changer_down_left": "ui_pda2_exit_point", "level_changer_left": "ui_pda2_exit_point", "level_changer_left_up": "ui_pda2_exit_point"});
const patrolColors:Readonly<Record<string,string>>=Object.freeze({"warfare_stalker_spot": "#ffff80", "warfare_duty_spot": "#c02020", "warfare_freedom_spot": "#20c080", "warfare_killer_spot": "#4080c0", "warfare_csky_spot": "#90f4ff", "warfare_monolith_spot": "#a05ca0", "warfare_army_spot": "#90c090", "warfare_ecolog_spot": "#ff8000", "warfare_bandit_spot": "#704214", "warfare_greh_spot": "#c85c8c", "warfare_isg_spot": "#c06e64", "warfare_renegade_spot": "#aaff64", "warfare_zombied_spot": "#202020"});
const memberFaction:Readonly<Record<string,string>>=Object.freeze({"squadmate_stalker_spot": "warfare_stalker_spot", "squadmate_dolg_spot": "warfare_duty_spot", "squadmate_freedom_spot": "warfare_freedom_spot", "squadmate_killer_spot": "warfare_killer_spot", "squadmate_csky_spot": "warfare_csky_spot", "squadmate_monolith_spot": "warfare_monolith_spot", "squadmate_army_spot": "warfare_army_spot", "squadmate_ecolog_spot": "warfare_ecolog_spot", "squadmate_bandit_spot": "warfare_bandit_spot", "squadmate_greh_spot": "warfare_greh_spot", "squadmate_isg_spot": "warfare_isg_spot", "squadmate_renegade_spot": "warfare_renegade_spot", "squadmate_zombied_spot": "warfare_zombied_spot"});
export function patrolTint(spot:string):string|null{const key=Object.hasOwn(memberFaction,spot)?memberFaction[spot]:spot;return Object.hasOwn(patrolColors,key)?patrolColors[key]:null;}
const corpseTextures:Readonly<Record<string,string>>=Object.freeze({deadbody_location:'ui_mmap_common_actor',deadbody_location_whtx:'ui_AlphaLion_XCorpseMarker-large',deadbody_location_skul:'ui_mapspot_skull_large',deadbody_location_sdot:'ui_mmap_common_actor',deadbody_location_mdot:'ui_mmap_common_actor',deadbody_location_ldot:'ui_mmap_common_actor'});
export function markerTint(m:TacticalMarker):string|null{return m.kind==='patrol'?patrolTint(m.spot):m.kind==='corpse'?(m.spot==='deadbody_location'?'#a8a8a8':m.spot.endsWith('dot')?'#32c3ff':null):null;}

export type MissionMarkerKind =
 'primary' | 'secondary' | 'waypoint';

export function missionMarkerKind(
 m:TacticalMarker
):MissionMarkerKind|null {
 if(m.kind!=='task' && m.kind!=='guider')
  return null;

 if(m.task==='task_placeable_waypoint')
  return 'waypoint';

 if(m.spot.startsWith('storyline_task_'))
  return 'primary';

 if(m.spot.startsWith('secondary_task_'))
  return 'secondary';

 return null;
}

const dirs=["up", "up_right", "right", "right_down", "down", "down_left", "left", "left_up"];
export function mapIcon(m:TacticalMarker){
 if(missionMarkerKind(m)==='waypoint')
  return {texture:null,rotation:0};

 const d=dirs.indexOf(m.spot.replace(/^level_changer_/,''));return {texture:m.icon??(m.kind==='corpse'&&Object.hasOwn(corpseTextures,m.spot)?corpseTextures[m.spot]:m.kind==='patrol'&&patrolTint(m.spot)?(m.spot.startsWith('squadmate_')?'ui_pda2_common_actor':'ui_pda2_squad_leader'):Object.hasOwn(textures,m.spot)?textures[m.spot]:null),rotation:m.spot.startsWith('level_changer_')&&d>=0?d*45:0};}

/** Screen-space dimensions in CSS pixels; world projection stays unchanged. */
export function markerVisual(m:TacticalMarker,atlas:boolean,selected:boolean,inspected:boolean){
 const radius=atlas?8:10;
 const mission=missionMarkerKind(m);
 const color=mission==='primary'?'#f0c66b':
 mission==='secondary'?'#8dd5c4':
 mission==='waypoint'?'#9cbaff':
 selected?'#fff0a0':m.kind==='patrol'?(patrolTint(m.spot)==='#202020'?'#a5a5a5':patrolTint(m.spot)??'#b8c9a8'):m.kind==='corpse'?(markerTint(m)??'#f2f4e9'):m.kind==='stash'?'#d3b5f4':m.kind==='area'?'#8ed5e6':m.kind==='object'?(m.spot==='campfire_lit'?'#ffc078':m.spot==='campfire_unlit'?'#b9c6af':m.spot.startsWith('level_changer_')?'#c7ef92':'#8ed5e6'):'#ffbd82';
 return {radius,iconSize:atlas?13:16,hitRadius:19,nearbyRadius:38,color,highlight:selected||inspected};
}
/** Stable paint layers: settlements first, focused markers last. */
export function markerDrawPriority(m:TacticalMarker,selected:boolean,inspected:boolean){
 return selected?5:inspected?4:m.kind==='task'||m.kind==='guider'?3:m.kind==='stash'?2:m.kind==='object'||m.kind==='patrol'||m.kind==='corpse'?1:0;
}
