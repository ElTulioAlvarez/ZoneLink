import {validIcon} from './comms.ts';
export const moduleKinds=['guide','taskboard','radio'] as const;
export type ModuleKind=typeof moduleKinds[number];
export type ModuleRefs=Record<ModuleKind,string|null>;
export const validRef=(v:unknown):v is string=>typeof v==='string'&&/^[ab]-[A-Za-z0-9]{1,100}-[0-9]{1,16}$/.test(v);
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function isModuleRefs(v:unknown):v is ModuleRefs{return obj(v)&&Object.keys(v).length===3&&moduleKinds.every(k=>v[k]===null||validRef(v[k]));}
const text=(v:unknown,cap:number)=>v===null||typeof v==='string'&&v.length<=cap*2&&/^(?:[a-f0-9]{2})*$/.test(v);
const icon=(v:unknown)=>v===null||validIcon(v);
const bool=(v:unknown)=>v===null||typeof v==='boolean';
const num=(v:unknown)=>v===null||typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<1e12;
export interface GuideEntry {id:string;category:string;titleHex:string|null;bodyHex:string|null;extraHex:string|null;icon:string|null}
export interface Offer {id:string;category:string;npc:number;nameHex:string|null;portrait:string|null;blocked:boolean|null;titleHex:string|null;detailsHex:string|null;descriptionHex:string|null;icon:string|null}
export interface RadioState {radio:boolean|null;channel:number|null;radioVolume:number|null;playerVolume:number|null;player:boolean|null;playing:boolean|null;loop:number|null;shuffle:boolean|null;playlistHex:string|null;trackHex:string|null;lengthMs:number|null;playlists:number|null;busy:boolean|null}
export type ModuleSnapshot={schema:1;ref:string}&({kind:'guide';data:{entries:GuideEntry[]}}|{kind:'taskboard';data:{entries:Offer[]}}|{kind:'radio';data:RadioState});
export const moduleLimit:Record<ModuleKind,number>={guide:4194304,taskboard:524288,radio:16384};
export function isModuleSnapshot(v:unknown):v is ModuleSnapshot{
 if(!obj(v)||v.schema!==1||!validRef(v.ref)||!obj(v.data))return false;const d=v.data;
 if(v.kind==='guide')return Array.isArray(d.entries)&&d.entries.length<=1024&&d.entries.every(e=>obj(e)&&validIcon(e.id)&&validIcon(e.category)&&text(e.titleHex,1024)&&text(e.bodyHex,65536)&&text(e.extraHex,65536)&&icon(e.icon));
 if(v.kind==='taskboard')return Array.isArray(d.entries)&&d.entries.length<=256&&d.entries.every(e=>obj(e)&&validIcon(e.id)&&validIcon(e.category)&&typeof e.npc==='number'&&Number.isInteger(e.npc)&&e.npc>=0&&e.npc<=65535&&text(e.nameHex,1024)&&icon(e.portrait)&&bool(e.blocked)&&text(e.titleHex,2048)&&text(e.detailsHex,16384)&&text(e.descriptionHex,16384)&&icon(e.icon));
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
