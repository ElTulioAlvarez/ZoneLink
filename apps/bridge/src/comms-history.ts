import {execFile} from 'node:child_process';
import {stat} from 'node:fs/promises';
import {isAbsolute,extname,resolve} from 'node:path';
import {promisify} from 'node:util';
import {decodeEngineText,validIcon,validHistoryDay,type CommsContext,type News} from '../../../packages/protocol/src/comms.ts';
import type {HistoryArchive,HistoryPage,HistoryEntry,HistoryDay} from '../../../packages/protocol/src/comms-history.ts';
const run=promisify(execFile);
const dateRE=/^\d{4}-\d{2}-\d{2}$/;
const hexRE=/^(?:[a-f0-9]{2})*$/;
const shaRE=/^[a-f0-9]{64}$/;
const LIMIT=40;
const natural=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
export function validateArchive(value:unknown):HistoryArchive {
 const a=value as HistoryArchive;
 if(!a||a.schema!==1||!a.source||a.source.version!==6||typeof a.source.saveName!=='string'||!shaRE.test(a.source.saveSha256)||!shaRE.test(a.source.registrySha256)||!dateRE.test(a.source.savedDay)||!Array.isArray(a.days)||a.days.length<1||a.days.length>100001||!a.entriesByDay||typeof a.entriesByDay!=='object'||!natural(a.summary?.total)||a.summary.total>200000)throw Error('invalid archive envelope');
 let total=0;const days=new Set<string>(),ids=new Set<string>();let prior='';
 for(const d of a.days){
  if(!dateRE.test(d.day)||d.day<=prior||!natural(d.count)||!natural(d.news)||!natural(d.talk)||d.count!==d.news+d.talk)throw Error('invalid archive day');
  prior=d.day;days.add(d.day);const entries=Object.hasOwn(a.entriesByDay,d.day)?a.entriesByDay[d.day]:[];
  if(!Array.isArray(entries)||entries.length!==d.count)throw Error('invalid archive count');
  let news=0,talk=0;
  for(const e of entries){
   if(!e||typeof e.id!=='string'||ids.has(e.id)||e.day!==d.day||!['news','talk'].includes(e.type)||!/^\d{2}:\d{2}:\d{2}$/.test(e.time)||!natural(e.ordinal)||typeof e.receiveTimeRaw!=='string'||!/^\d{1,15}$/.test(e.receiveTimeRaw)||typeof e.captionHex!=='string'||e.captionHex.length>131072||!hexRE.test(e.captionHex)||typeof e.bodyHex!=='string'||e.bodyHex.length>131072||!hexRE.test(e.bodyHex)||!(e.icon===null||validIcon(e.icon)))throw Error('invalid archive entry');
   ids.add(e.id);if(e.type==='news')news++;else talk++;
  }
  if(news!==d.news||talk!==d.talk)throw Error('invalid archive type count');
  total+=entries.length;if(total>200000)throw Error('archive entry cap');
 }
 if(prior!==a.source.savedDay||total!==a.summary.total||Object.keys(a.entriesByDay).some(d=>!days.has(d)))throw Error('invalid archive totals');
 return a;
}
export function historyPage(a:HistoryArchive,params:URLSearchParams,live:readonly HistoryEntry[]=[],currentDay:string|null=null):HistoryPage {
 const byDay=new Map<string,HistoryEntry[]>();
 for(const e of live){const list=byDay.get(e.day)??[];list.push(e);byDay.set(e.day,list);}
 const days:HistoryDay[]=a.days.map(d=>({...d,live:byDay.get(d.day)?.length??0,count:d.count+(byDay.get(d.day)?.length??0)}));
 // Preserve empty calendar days from the last save up to the current game day.
 const end=[a.source.savedDay,...byDay.keys(),...(validHistoryDay(currentDay)?[currentDay]:[])].sort().at(-1)!;
 const first=days[0].day;
 if(Date.parse(end)-Date.parse(first)>100000*86400000)throw Error('calendar range exceeds limit');
 for(let t=Date.parse(a.source.savedDay)+86400000;t<=Date.parse(end);t+=86400000){const day=new Date(t).toISOString().slice(0,10),n=byDay.get(day)?.length??0;days.push({day,count:n,news:0,talk:0,live:n});}

 const requested=params.get('day')??'';
 if(requested&&!dateRE.test(requested))throw Error('invalid day');
 const day=days.some(d=>d.day===requested)?requested:days.at(-1)!.day;
 const type=params.get('type')??'all';if(!['all','news','talk','live'].includes(type))throw Error('invalid type');
 const enc=params.get('encoding')??'windows-1252';if(enc!=='windows-1251'&&enc!=='windows-1252')throw Error('invalid encoding');
 const q=(params.get('q')??'').trim().toLowerCase();if(q.length>200)throw Error('query too long');
 const pageText=params.get('page')??'1';if(!/^\d{1,6}$/.test(pageText)||Number(pageText)<1)throw Error('invalid page');
 const entries=[...(a.entriesByDay[day]??[]),...(byDay.get(day)??[])].sort((x,y)=>y.time.localeCompare(x.time)||Number(BigInt(y.receiveTimeRaw)-BigInt(x.receiveTimeRaw))||y.ordinal-x.ordinal).filter(e=>(type==='all'||e.type===type)&&(!q||`${decodeEngineText(e.captionHex,enc)} ${decodeEngineText(e.bodyHex,enc)}`.toLowerCase().includes(q)));
 const total=entries.length,pageCount=Math.max(1,Math.ceil(total/LIMIT)),page=Math.min(Number(pageText),pageCount);
 return {source:a.source,days,day,total,page,pageCount,limit:LIMIT,entries:entries.slice((page-1)*LIMIT,page*LIMIT)};
}
export class CommsArchive {
 private cache:{key:string;value:HistoryArchive}|null=null;
 private pending:Promise<HistoryArchive>|null=null;
 private failureUntil=0;
 private save:string|undefined;private python:string|undefined;private worker:string;
 constructor(save:string|undefined,python:string|undefined,worker:string){this.save=save;this.python=python;this.worker=worker;}
 get configured(){return !!this.save&&!!this.python&&isAbsolute(this.save)&&isAbsolute(this.python)&&extname(this.save).toLowerCase()==='.scop';}
 private async key():Promise<string>{const s=await stat(this.save!);if(!s.isFile()||s.size<=12||s.size>256*1024*1024)throw Error('invalid save');return `${s.size}:${s.mtimeMs}:${s.ctimeMs}`;}
 async load():Promise<HistoryArchive>{
  if(!this.configured)throw Error('not configured');
  const key=await this.key();if(this.cache?.key===key)return this.cache.value;
  if(this.pending)return this.pending;
  if(Date.now()<this.failureUntil)throw Error('retry later');
  const work=(async()=>{
   try{
    const {stdout}=await run(this.python!,['-X','utf8','-B',this.worker,'--save',this.save!],{encoding:'utf8',windowsHide:true,timeout:30000,maxBuffer:32*1024*1024});
    const value=validateArchive(JSON.parse(stdout));if(await this.key()!==key)throw Error('save changed');
    this.cache={key,value};return value;
   }catch(e){this.failureUntil=Date.now()+5000;console.warn(
      '[COMMS04] archive read failed:',
      (e instanceof Error ? e.message : String(e)).slice(0, 1500)
    );throw e;}
  })();
  this.pending=work;try{return await work;}finally{if(this.pending===work)this.pending=null;}
 }
}
