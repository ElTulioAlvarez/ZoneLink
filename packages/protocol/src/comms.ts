export interface Contact {id:number;nameHex:string|null;faction:string|null;rank:string|null;reputation:number|null;reputationKey:string|null;known:boolean;special:boolean;icon?:string|null}
export interface Contacts {schema:1;entries:Contact[]}
export interface News {id:number;timeHex:string;captionHex:string;bodyHex:string;truncated:boolean;icon?:string|null}
export interface Messages {schema:1;entries:News[]}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const exact=(x:Record<string,unknown>,keys:string[])=>Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export const validIcon=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,128}$/.test(x)&&x!=='.'&&x!=='..';
const optIcon=(x:unknown)=>x===undefined||x===null||validIcon(x);
export interface ActorPortrait {icon:string|null;nameHex:string|null}
export function isActorPortrait(x:unknown):x is ActorPortrait{return obj(x)&&exact(x,['icon','nameHex'])&&(x.icon===null||validIcon(x.icon))&&(x.nameHex===null||hex(x.nameHex,128));}
const withIcon=(x:Record<string,unknown>,keys:string[])=>exact(x,Object.hasOwn(x,'icon')?[...keys,'icon']:keys)&&optIcon(x.icon);
const int=(x:unknown):x is number=>typeof x==='number'&&Number.isSafeInteger(x);
const ident=(x:unknown)=>x===null||typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const hex=(x:unknown,max:number)=>typeof x==='string'&&x.length<=max*2&&/^(?:[a-f0-9]{2})*$/.test(x);
function contact(x:unknown):x is Contact{return obj(x)&&withIcon(x,['id','nameHex','faction','rank','reputation','reputationKey','known','special'])&&int(x.id)&&x.id>=0&&x.id<=65535&&(x.nameHex===null||hex(x.nameHex,128))&&ident(x.faction)&&ident(x.rank)&&ident(x.reputationKey)&&(x.reputation===null||int(x.reputation))&&typeof x.known==='boolean'&&typeof x.special==='boolean';}
function news(x:unknown):x is News{return obj(x)&&withIcon(x,['id','timeHex','captionHex','bodyHex','truncated'])&&int(x.id)&&x.id>0&&hex(x.timeHex,80)&&hex(x.captionHex,192)&&hex(x.bodyHex,1024)&&typeof x.truncated==='boolean';}
export function isContacts(x:unknown):x is Contacts{return obj(x)&&exact(x,['schema','entries'])&&x.schema===1&&Array.isArray(x.entries)&&x.entries.length<=50&&x.entries.every(contact)&&new Set(x.entries.map(c=>c.id)).size===x.entries.length;}
export function isMessages(x:unknown):x is Messages{return obj(x)&&exact(x,['schema','entries'])&&x.schema===1&&Array.isArray(x.entries)&&x.entries.length<=16&&x.entries.every(news)&&x.entries.every((n,i,a)=>i===0||n.id>a[i-1].id);}
export type LegacyEncoding='windows-1252'|'windows-1251';
export function decodeEngineText(hexText:string|null,legacy:LegacyEncoding='windows-1252'):string{
 if(hexText===null)return '—';
 const bytes=Uint8Array.from(hexText.match(/../g)??[],s=>parseInt(s,16));
 let value:string;try{value=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{value=new TextDecoder(legacy).decode(bytes);}
 // X-Ray embeds inline color markup, not HTML. React renders the result as plain text.
 return value.replace(/%c\[[^\]\r\n]{1,64}\]/g,'').replace(/\\n/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'');
}
