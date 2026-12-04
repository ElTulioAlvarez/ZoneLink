import type { TacticalData, TacticalMarker } from '../../protocol/src/modules';
import { decodeEngineText, type LegacyEncoding } from '../../protocol/src/comms';
import { selectedTarget } from './tactical';

type Vec = readonly [number,number,number];
export type NavigationLeg = { target:TacticalMarker; destination:string; mode:'objective'|'guider'|'transition'; regions:string[] };
export type Navigation = {destination:string|null;leg:NavigationLeg|null};
const normalize=(s:string)=>s.trim().replace(/\s+/g,' ').toLowerCase();
/** Accept only unambiguous registered transition hints, never infer from icon orientation. */
export function transitionDestination(m:TacticalMarker,names:Readonly<Record<string,string>>,encoding:LegacyEncoding):string|null{
 if(m.kind!=='object'||!/^level_changer_(up|down|left|right|up_right|right_down|down_left|left_up)$/.test(m.spot))return null;
 const hint=normalize(decodeEngineText(m.hintHex,encoding));
 const match=/^to\s+(.+)$/.exec(hint);if(!match)return null;
 const name=match[1];const variants=[name,name.replace(/^the\s+/,'')];
 const hits=Object.entries(names).filter(([id,label])=>variants.includes(normalize(label))||variants.includes(normalize(id)));
 return hits.length===1&&hits[0][0]!==m.level?hits[0][0]:null;
}
/** A route is an advisory chain of registered transitions, not verified passage or a path on terrain. */
export function navigationForTask(data:TacticalData,level:string,position:Vec,names:Readonly<Record<string,string>>,encoding:LegacyEncoding):Navigation{
 const id=data.tasks.find(t=>t.selected)?.id;if(!id)return {destination:null,leg:null};
 const objectives=data.markers.filter(m=>m.kind==='task'&&m.task===id);
 const local=selectedTarget(data,level);
 const destinations=[...new Set(objectives.map(m=>m.level))];
 const destination=local?.kind==='task'?level:destinations.length===1?destinations[0]:null;
 if(local)return {destination,leg:{target:local,destination:destination??level,mode:local.kind==='guider'?'guider':'objective',regions:[level]}};
 if(!destination||destination===level)return {destination,leg:null};
 const edges=new Map<string,{to:string;marker:TacticalMarker}[]>();
 for(const m of data.markers){const to=transitionDestination(m,names,encoding);if(to){const list=edges.get(m.level)??[];list.push({to,marker:m});edges.set(m.level,list);}}
 // Prefer the nearest first exit for ties in hop count. Never compare coordinates across regions.
 edges.get(level)?.sort((a,b)=>Math.hypot(a.marker.position[0]-position[0],a.marker.position[2]-position[2])-Math.hypot(b.marker.position[0]-position[0],b.marker.position[2]-position[2])||a.marker.id-b.marker.id);
 const queue:{region:string;path:string[];first:TacticalMarker|null}[]=[{region:level,path:[level],first:null}];const visited=new Set([level]);
 for(let i=0;i<queue.length;i++){const current=queue[i];for(const edge of edges.get(current.region)??[]){if(visited.has(edge.to))continue;visited.add(edge.to);const path=[...current.path,edge.to],first=current.first??edge.marker;if(edge.to===destination)return {destination,leg:{target:first,destination,mode:'transition',regions:path}};queue.push({region:edge.to,path,first});}}
 return {destination,leg:null};
}
export function bearingTo(position:Vec,direction:Vec,target:Vec):{distance:number;absolute:number|null;relative:number|null}|null{
 if(![...position,...direction,...target].every(Number.isFinite))return null;
 const dx=target[0]-position[0],dz=target[2]-position[2],distance=Math.hypot(dx,dz);
 if(distance<1e-6)return {distance,absolute:null,relative:null};
 const absolute=(Math.atan2(dx,dz)*180/Math.PI+360)%360;
 const magnitude=Math.hypot(direction[0],direction[2]);
 const relative=magnitude<1e-9?null:((absolute-Math.atan2(direction[0],direction[2])*180/Math.PI+540)%360)-180;
 return {distance,absolute,relative};
}
