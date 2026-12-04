import type {TacticalMarker} from '../../protocol/src/modules';
const textures:Readonly<Record<string,string>>=Object.freeze({"fast_travel": "ui_hud_icon_sleep", "treasure": "ui_inGame2_PDA_icon_secret", "treasure_searched": "ui_inGame2_PDA_icon_secret_searched", "treasure_unique": "ui_inGame2_PDA_icon_secret_unique", "treasure_player": "ui_inGame2_PDA_icon_secret_player", "storyline_task_location": "ui_inGame2_PDA_icon_Primary_mission", "secondary_task_location": "ui_inGame2_PDA_icon_Secondary_mission", "ui_pda2_trader_location": "ui_inGame2_PDA_icon_Stalker_Trader", "ui_pda2_mechanic_location": "ui_inGame2_PDA_icon_Stalker_machanik", "ui_pda2_barman_location": "ui_inGame2_PDA_icon_Stalker_Barman", "ui_pda2_scout_location": "ui_inGame2_PDA_icon_Stalker_guide", "ui_pda2_quest_npc_location": "ui_inGame2_PDA_icon_Stalker_VIP", "ui_pda2_medic_location": "ui_inGame2_PDA_icon_Stalker_Medic", "ui_pda2_actor_box_location": "ui_inGame2_PDA_icon_Actor_Box", "ui_pda2_actor_sleep_location": "ui_inGame2_PDA_icon_Place_to_rest", "ui_pda2_special_location": "ui_inGame2_PDA_icon_Stalker_Special", "primary_object": "ui_inGame2_PDA_icon_location", "campfire_lit": "ui_campfire_icon_lit", "campfire_unlit": "ui_campfire_icon_unlit", "level_changer_up": "ui_pda2_exit_point", "level_changer_up_right": "ui_pda2_exit_point", "level_changer_right": "ui_pda2_exit_point", "level_changer_right_down": "ui_pda2_exit_point", "level_changer_down": "ui_pda2_exit_point", "level_changer_down_left": "ui_pda2_exit_point", "level_changer_left": "ui_pda2_exit_point", "level_changer_left_up": "ui_pda2_exit_point"});
const dirs=["up", "up_right", "right", "right_down", "down", "down_left", "left", "left_up"];
export function mapIcon(m:TacticalMarker){const d=dirs.indexOf(m.spot.replace(/^level_changer_/,''));return {texture:m.icon??(Object.hasOwn(textures,m.spot)?textures[m.spot]:null),rotation:m.spot.startsWith('level_changer_')&&d>=0?d*45:0};}

/** Screen-space dimensions in CSS pixels; world projection stays unchanged. */
export function markerVisual(m:TacticalMarker,atlas:boolean,selected:boolean,inspected:boolean){
 const radius=atlas?11:15;
 const color=selected?'#fff0a0':m.kind==='stash'?'#d3b5f4':m.kind==='area'?'#8ed5e6':m.kind==='object'?(m.spot==='campfire_lit'?'#ffc078':m.spot==='campfire_unlit'?'#b9c6af':m.spot.startsWith('level_changer_')?'#c7ef92':'#8ed5e6'):'#ffbd82';
 return {radius,iconSize:atlas?19:25,hitRadius:radius+4,nearbyRadius:2*(radius+4),color,highlight:selected||inspected};
}
/** Stable paint layers: settlements first, focused markers last. */
export function markerDrawPriority(m:TacticalMarker,selected:boolean,inspected:boolean){
 return selected?5:inspected?4:m.kind==='task'||m.kind==='guider'?3:m.kind==='stash'?2:m.kind==='object'?1:0;
}
