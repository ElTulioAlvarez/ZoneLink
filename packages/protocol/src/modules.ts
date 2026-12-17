import {validIcon} from './comms.ts';
import {isStatisticsDetail,type StatisticsDetail} from './statistics.ts';
export const moduleKinds=['guide','taskboard','radio','tactical','statistics'] as const;
export type ModuleKind=typeof moduleKinds[number];
export type ModuleRefs=Record<Exclude<ModuleKind,'tactical'|'statistics'>,string|null>&{tactical?:string|null;statistics?:string|null};
export const validRef=(v:unknown):v is string=>typeof v==='string'&&/^[ab]-[A-Za-z0-9]{1,100}-[0-9]{1,16}$/.test(v);
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function isModuleRefs(v:unknown):v is ModuleRefs{return obj(v)&&Object.keys(v).every(k=>moduleKinds.includes(k as ModuleKind))&&moduleKinds.every(k=>((k==='tactical'||k==='statistics')&&v[k]===undefined)||v[k]===null||validRef(v[k]));}
const text=(v:unknown,cap:number)=>v===null||typeof v==='string'&&v.length<=cap*2&&/^(?:[a-f0-9]{2})*$/.test(v);
const icon=(v:unknown)=>v===null||validIcon(v);
const bool=(v:unknown)=>v===null||typeof v==='boolean';
const num=(v:unknown)=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<1e12;
export interface GuideEntry {id:string;category:string;titleHex:string|null;bodyHex:string|null;extraHex:string|null;icon:string|null}
export interface TaskboardCategory {id:string;labelHex:string|null}
export interface TaskboardData {entries:Offer[];categories?:TaskboardCategory[]}
export interface Offer {id:string;category:string;npc:number;nameHex:string|null;portrait:string|null;blocked:boolean|null;titleHex:string|null;detailsHex:string|null;descriptionHex:string|null;icon:string|null}
export interface RadioState {radio:boolean|null;channel:number|null;radioVolume:number|null;playerVolume:number|null;player:boolean|null;playing:boolean|null;loop:number|null;shuffle:boolean|null;playlistHex:string|null;trackHex:string|null;lengthMs:number|null;playlists:number|null;busy:boolean|null}
export interface TacticalTask {id:string;selected:boolean;storyline:boolean;titleHex:string|null;descriptionHex:string|null}
export interface TacticalMarker {id:number;spot:string;kind:'task'|'guider'|'area'|'stash'|'object'|'patrol'|'corpse';level:string;position:[number,number,number];hintHex:string|null;task:string|null;icon?:string|null}
export interface TacticalData {tasks:TacticalTask[];markers:TacticalMarker[];areasReady:boolean;travelMode?:'native'|'limited'|'fair';waypoint?:{target:number|null;freePlacement?:boolean}}
const allowedSpots:Record<TacticalMarker['kind'],string[]>={task:['storyline_task_location','storyline_task_location_complex_timer','secondary_task_location','secondary_task_location_complex_timer'],guider:['storyline_task_on_guider','secondary_task_on_guider'],area:['fast_travel'],patrol:["warfare_stalker_spot", "warfare_duty_spot", "warfare_freedom_spot", "warfare_killer_spot", "warfare_csky_spot", "warfare_monolith_spot", "warfare_army_spot", "warfare_ecolog_spot", "warfare_bandit_spot", "warfare_greh_spot", "warfare_isg_spot", "warfare_renegade_spot", "warfare_zombied_spot","squadmate_stalker_spot","squadmate_dolg_spot","squadmate_freedom_spot","squadmate_killer_spot","squadmate_csky_spot","squadmate_monolith_spot","squadmate_army_spot","squadmate_ecolog_spot","squadmate_bandit_spot","squadmate_greh_spot","squadmate_isg_spot","squadmate_renegade_spot","squadmate_zombied_spot"],corpse:["deadbody_location", "deadbody_location_whtx", "deadbody_location_skul", "deadbody_location_sdot", "deadbody_location_mdot", "deadbody_location_ldot"],object:["ui_pda2_trader_location", "ui_pda2_mechanic_location", "ui_pda2_barman_location", "ui_pda2_scout_location", "ui_pda2_quest_npc_location", "ui_pda2_medic_location", "ui_pda2_actor_box_location", "ui_pda2_actor_sleep_location", "ui_pda2_special_location", "primary_object", "campfire_lit", "campfire_unlit", "level_changer_up", "level_changer_up_right", "level_changer_right", "level_changer_right_down", "level_changer_down", "level_changer_down_left", "level_changer_left", "level_changer_left_up"],stash:['treasure','treasure_searched','treasure_unique','treasure_player']};
function isTactical(d:Record<string,unknown>):boolean{
 if(d.travelMode!==undefined&&d.travelMode!=='native'&&d.travelMode!=='limited'&&d.travelMode!=='fair')return false;
 if(d.waypoint!==undefined&&(!obj(d.waypoint)||Object.keys(d.waypoint).some(k=>k!=='target'&&k!=='freePlacement')||(d.waypoint.freePlacement!==undefined&&typeof d.waypoint.freePlacement!=='boolean')||!(d.waypoint.target===null||typeof d.waypoint.target==='number'&&Number.isInteger(d.waypoint.target)&&d.waypoint.target>=0&&d.waypoint.target<65535)))return false;
 if(typeof d.areasReady!=='boolean'||!Array.isArray(d.tasks)||d.tasks.length>512||!Array.isArray(d.markers)||d.markers.length>4096)return false;
 const tasks=d.tasks as unknown[],markers=d.markers as unknown[];
 if(!tasks.every(e=>obj(e)&&validIcon(e.id)&&typeof e.selected==='boolean'&&typeof e.storyline==='boolean'&&text(e.titleHex,2048)&&text(e.descriptionHex,16384)))return false;
 const ids=new Set((tasks as TacticalTask[]).map(t=>t.id));if(ids.size!==tasks.length||(tasks as TacticalTask[]).filter(t=>t.selected).length>1)return false;
 return markers.every(m=>obj(m)&&typeof m.id==='number'&&Number.isInteger(m.id)&&m.id>=0&&m.id<65535&&typeof m.kind==='string'&&Object.hasOwn(allowedSpots,m.kind)&&typeof m.spot==='string'&&allowedSpots[m.kind as TacticalMarker['kind']].includes(m.spot)&&validIcon(m.level)&&Array.isArray(m.position)&&m.position.length===3&&m.position.every(p=>typeof p==='number'&&Number.isFinite(p)&&Math.abs(p)<1e8)&&text(m.hintHex,1024)&&(m.icon===undefined||icon(m.icon))&&((m.kind==='task'||m.kind==='guider')?typeof m.task==='string'&&ids.has(m.task):m.task===null));
}
export type ModuleSnapshot={schema:1;ref:string}&({kind:'guide';data:{entries:GuideEntry[]}}|{kind:'taskboard';data:TaskboardData}|{kind:'radio';data:RadioState}|{kind:'tactical';data:TacticalData}|{kind:'statistics';data:StatisticsDetail});
export const moduleLimit:Record<ModuleKind,number>={guide:4194304,taskboard:524288,radio:16384,tactical:4194304,statistics:4194304};
function isTaskboardCategories(v:unknown):boolean{
 if(v===undefined)return true;
 if(!Array.isArray(v)||v.length>256)return false;
 if(!v.every(c=>obj(c)&&validIcon(c.id)&&text(c.labelHex,512)))return false;
 return new Set(v.map(c=>c.id)).size===v.length;
}
export function isModuleSnapshot(v:unknown):v is ModuleSnapshot{
 if(!obj(v)||v.schema!==1||!validRef(v.ref)||!obj(v.data))return false;const d=v.data;
 if(v.kind==='tactical')return isTactical(d);
 if(v.kind==='statistics')return isStatisticsDetail(d);
 if(v.kind==='guide')return Array.isArray(d.entries)&&d.entries.length<=1024&&d.entries.every(e=>obj(e)&&validIcon(e.id)&&validIcon(e.category)&&text(e.titleHex,1024)&&text(e.bodyHex,65536)&&text(e.extraHex,65536)&&icon(e.icon));
 if(v.kind==='taskboard')return isTaskboardCategories(d.categories)&&Array.isArray(d.entries)&&d.entries.length<=256&&d.entries.every(e=>obj(e)&&validIcon(e.id)&&validIcon(e.category)&&typeof e.npc==='number'&&Number.isInteger(e.npc)&&e.npc>=0&&e.npc<=65535&&text(e.nameHex,1024)&&icon(e.portrait)&&bool(e.blocked)&&text(e.titleHex,2048)&&text(e.detailsHex,16384)&&text(e.descriptionHex,16384)&&icon(e.icon));
 if(v.kind==='radio')return ['radio','player','playing','shuffle','busy'].every(k=>bool(d[k]))&&['channel','radioVolume','playerVolume','loop','lengthMs','playlists'].every(k=>num(d[k]))&&text(d.playlistHex,1024)&&text(d.trackHex,2048);
 return false;
}
export function parseModuleFrame(raw:string,kind:ModuleKind,ref:string):ModuleSnapshot|null{
 if(!validRef(ref)||raw.length>moduleLimit[kind])return null;
 const footer=`\nEND:${ref}\n`;if(!raw.endsWith(footer))return null;
 try{const v:unknown=JSON.parse(raw.slice(0,-footer.length));return isModuleSnapshot(v)&&v.kind===kind&&v.ref===ref?v:null;}catch{return null;}
}
export interface EngineRun {text:string;color?:string}
const colors:Record<string,string>={pda_white:'#eeeeee',pda_blue:'#8db5e8',pda_green:'#a9d187',pda_yellow:'#dfcb78',d_cyan:'#7bd4d5',ui_gray_1:'#aeb4a4',ui_gray_2:'#ced3c7',red:'#e28c78',orange:'#e4ad65',yellow:'#dfcb78',green:'#a9d187'};
export function engineRuns(hex:string|null,legacy:'windows-1251'|'windows-1252'='windows-1252'):EngineRun[]{
 if(hex===null)return [];const bytes=Uint8Array.from(hex.match(/../g)??[],s=>parseInt(s,16));let value:string;try{value=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{value=new TextDecoder(legacy).decode(bytes);}
 value=value.replace(/\\n/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'');
 const runs:EngineRun[]=[];let color:string|undefined,start=0;
 for(const m of value.matchAll(/%c\[([^\]\r\n]{1,64})\]/g)){const at=m.index??0;if(at>start)runs.push({text:value.slice(start,at),color});const key=m[1],channels=key.split(',').map(x=>x.trim());color=Object.hasOwn(colors,key)?colors[key]:undefined;
  if(channels.length===4&&channels.every(x=>/^\d{1,3}$/.test(x)&&Number(x)<=255))color=`rgb(${channels.slice(1).map(Number).join(',')})`;
  start=at+m[0].length;
 }
 if(start<value.length)runs.push({text:value.slice(start),color});return runs;
}
