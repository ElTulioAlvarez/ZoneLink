import {resolve} from 'node:path';
import {CommsArchive} from './comms-history.ts';
import {validHistoryDay,type CommsContext,type News} from '../../../packages/protocol/src/comms.ts';
import type {HistoryEntry} from '../../../packages/protocol/src/comms-history.ts';
const MAX_PENDING=10000;
const EPOCH_OFFSET=62135596800000n;
export function trackedSave(dir:string,hex:string|null):string|undefined {
 if(!hex||hex.length>510||!/^(?:[a-f0-9]{2})+$/.test(hex))return undefined;
 const bytes=Buffer.from(hex,'hex');let name:string;
 try{name=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{name=new TextDecoder('windows-1252').decode(bytes);}
 if(!name||/[\x00-\x1f<>:"/\\|?*]/.test(name)||!name.toLowerCase().endsWith('.scop')||name.length<6)return undefined;
 return resolve(dir,'savedgames',name);
}
export const contextKey=(session:number,c:CommsContext)=>`${session}:${c.timeline}`;
export const sourceKey=(session:number,c:CommsContext)=>`${contextKey(session,c)}:${c.revision}:${c.saveNameHex??''}:${c.savedThrough}`;
export class CommsSession {
 private timeline='';private source='';private reader:CommsArchive|null=null;private pending=new Map<number,HistoryEntry>();
 constructor(private dir:string,private python:string|undefined,private worker:string){}
 observe(session:number,c:CommsContext,entries:readonly News[]){
  const timeline=contextKey(session,c);
  if(timeline!==this.timeline){this.timeline=timeline;this.pending.clear();this.source='';this.reader=null;}
  const source=sourceKey(session,c);
  if(source!==this.source){this.source=source;const path=trackedSave(this.dir,c.saveNameHex);this.reader=path?new CommsArchive(path,this.python,this.worker):null;for(const id of this.pending.keys())if(id<=c.savedThrough)this.pending.delete(id);}
  for(const n of entries){
   if(n.id<=c.savedThrough||this.pending.has(n.id)||!validHistoryDay(n.receivedDay)||!n.receivedTime)continue;
   const millis=Date.parse(`${n.receivedDay}T${n.receivedTime}Z`);if(!Number.isFinite(millis))continue;
   this.pending.set(n.id,{id:`live:${n.id}`,ordinal:n.id,type:'live',receiveTimeRaw:String(BigInt(millis)+EPOCH_OFFSET),day:n.receivedDay,time:n.receivedTime,captionHex:n.captionHex,bodyHex:n.bodyHex,textureHex:'',icon:n.icon??null});
   if(this.pending.size>MAX_PENDING){this.pending.delete(this.pending.keys().next().value!);}
  }
 }
 get archive(){return this.reader;}
 live(c:CommsContext){return [...this.pending.values()].filter(e=>e.ordinal>c.savedThrough);}
}
