import {randomBytes} from 'node:crypto';
import {writeFile,rename,unlink} from 'node:fs/promises';
import {join} from 'node:path';
import {performance} from 'node:perf_hooks';
import {isCommand,encodeCommand,type Result,type TravelQuote} from '../../../packages/protocol/src/commands.ts';
import {readModule} from './modules.ts';
import {hasTaskboard} from '../../../packages/protocol/src/index.ts';
import {travelCandidate} from '../../../packages/map-engine/src/travel.ts';
import type {Reader} from './reader.ts';
export class CommandLink {
 private pending=false;private last= -Infinity;private lastRefresh= -Infinity;
 constructor(private dir:string,private reader:Pick<Reader,'status'|'session'>,readonly enabled:boolean){}
 async submit(input:unknown):Promise<{status:number;result:string;id?:string;quote?:TravelQuote;reason?:string}>{
  if(!this.enabled)return {status:403,result:'disabled'};
  if(!isCommand(input))return {status:400,result:'invalid'};
  const travel=input.action.startsWith('travel.');
  const diagnose=(reason:string)=>{if(travel)console.info(`[ZoneLink-Travel] BRIDGE_REJECT ${reason}`);return travel?{reason}:{};};
  if(this.pending){return {status:409,result:'busy',...diagnose('BUSY')};}
  const now=performance.now();if(now-this.last<350||(input.action==='board.refresh'&&now-this.lastRefresh<3000)){return {status:429,result:'busy',...diagnose('RATE_LIMIT')};}
  const s=this.reader.status(),t=s.telemetry,session=this.reader.session;
  if(s.link!=='online'||s.ageMs===null||s.ageMs>600||t?.state!=='active'||!t.command||t.command.token!==input.token){return {status:409,result:'stale',...diagnose('TELEMETRY_OR_TOKEN_STALE')};}
  if(input.action.startsWith('board.')&&!hasTaskboard(t))return {status:409,result:'rejected'};
  if(input.action==='board.accept'&&t.modules?.taskboard!==input.revision)return {status:409,result:'stale'};
  if((input.action==='task.select'||input.action.startsWith('waypoint.')||input.action.startsWith('travel.'))&&t.modules?.tactical!==input.revision){return {status:409,result:'stale',...diagnose('TACTICAL_REVISION_STALE')};}
  const id=randomBytes(16).toString('hex'),temp=join(this.dir,`zonelink-command-${id}.tmp`),target=join(this.dir,'zonelink-command.frame');
  this.pending=true;this.last=now;if(input.action==='board.refresh')this.lastRefresh=now;
  try{
   if(travel&&input.category&&input.category!=='fast_travel'){
    const snapshot=await readModule(this.dir,'tactical',input.revision!);
    if(snapshot?.kind!=='tactical'||!snapshot.data.markers.some(m=>m.id===input.npc&&m.level===input.level&&m.spot===input.category&&travelCandidate(m,snapshot.data.travelMode)))return {status:409,result:'rejected',...diagnose('DESTINATION_NOT_PUBLISHED')};
   }
   await writeFile(temp,encodeCommand(input,id,t.seq,Math.floor(Date.now()/1000)+2),{flag:'wx',mode:0o600});
   const fresh=this.reader.status();if(this.reader.session!==session||fresh.link!=='online'||fresh.telemetry?.state!=='active'||fresh.telemetry.command?.token!==input.token){return {status:409,result:'stale',...diagnose('CONTEXT_CHANGED')};}
   await rename(temp,target);
   const deadline=performance.now()+3500;
   while(performance.now()<deadline){
    const current=this.reader.status();const ack=current.telemetry?.command?.ack;
    if(this.reader.session!==session)return {status:409,result:'uncertain',id};
    if(ack?.id===id){const result:Result=ack.result;return {status:['dispatched','accepted','refreshed','quoted'].includes(result)?200:409,result,id,...(ack.quote?{quote:ack.quote}:{}),...(ack.reason?{reason:ack.reason}:{})};}
    await new Promise<void>(resolve=>setTimeout(resolve,80));
   }
   return {status:504,result:'uncertain',id};
  }catch{return {status:503,result:'uncertain',id};}
  finally{await unlink(temp).catch(()=>{});this.pending=false;}
 }
}
