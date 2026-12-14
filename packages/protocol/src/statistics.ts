import {validIcon} from './comms.ts';
export interface AchievementDetail {id:string;nameHex:string|null;descriptionHex:string|null;hintHex:string|null;icon:string|null}
export interface RankingRow {slot:number;nameHex:string|null;descriptionHex:string|null;icon:string|null;player:boolean}
export interface StatisticsDetail {elapsedSeconds:number|null;visitedTotal:number|null;rankPoints:number|null;rankPosition:number|null;reputationHex:string|null;achievements:AchievementDetail[]|null;ranking:RankingRow[]|null}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const count=(v:unknown,max=1e12)=>v===null||typeof v==='number'&&Number.isSafeInteger(v)&&v>=0&&v<max;
const hex=(v:unknown,max:number)=>v===null||typeof v==='string'&&v.length<=max*2&&/^(?:[a-f0-9]{2})*$/.test(v);
const icon=(v:unknown)=>v===null||validIcon(v);
export function isStatisticsDetail(v:unknown):v is StatisticsDetail{
 if(!obj(v)||!count(v.elapsedSeconds)||!count(v.visitedTotal,65536)||!count(v.rankPoints)||!count(v.rankPosition,65536)||v.rankPosition===0||!hex(v.reputationHex,512))return false;
 const a=v.achievements,r=v.ranking;
 if(a!==null&&(!Array.isArray(a)||a.length>256||!a.every(x=>obj(x)&&validIcon(x.id)&&hex(x.nameHex,512)&&hex(x.descriptionHex,4096)&&hex(x.hintHex,4096)&&icon(x.icon))||new Set(a.map(x=>x.id)).size!==a.length))return false;
 if(r!==null&&(!Array.isArray(r)||r.length>255||!r.every(x=>obj(x)&&typeof x.slot==='number'&&Number.isInteger(x.slot)&&x.slot>=1&&x.slot<=255&&hex(x.nameHex,512)&&hex(x.descriptionHex,2048)&&icon(x.icon)&&typeof x.player==='boolean')||new Set(r.map(x=>x.slot)).size!==r.length))return false;
 return true;
}
export function completionRatio(value:number|null,total:number|null):number|null{return value===null||total===null||total<=0?null:Math.max(0,Math.min(100,value/total*100));}
