export const actions=['travel.quote','travel.execute','waypoint.place','waypoint.set','waypoint.edit','waypoint.delete','task.select','board.refresh','board.accept','radio.start','radio.stop','radio.channel','radio.volume_up','radio.volume_down','player.start','player.stop','player.next','player.previous','player.playlist','player.loop','player.shuffle','player.volume_up','player.volume_down'] as const;
export type Action=typeof actions[number];
export const results=['quoted','dispatched','accepted','refreshed','rejected','expired','engine_error','unconfirmed'] as const;
export type Result=typeof results[number];
export interface TravelQuote{labelHex:string;provider:'native'|'limited'|'fair'}
export interface CommandState{token:string;scope?:string;ack:{id:string;result:Result;quote?:TravelQuote;reason?:string}|null}
export interface Command{token:string;action:Action;revision?:string;category?:string;task?:string;npc?:number;channel?:number;name?:string;description?:string;level?:string;x?:number;z?:number}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const token=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(v);
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.-]{1,128}$/.test(v)&&v!=='.'&&v!=='..';
export function isTravelQuote(v:unknown):v is TravelQuote{return obj(v)&&Object.keys(v).length===2&&typeof v.labelHex==='string'&&v.labelHex.length>0&&v.labelHex.length<=2048&&/^(?:[a-f0-9]{2})+$/.test(v.labelHex)&&['native','limited','fair'].includes(v.provider as string);}
export const isTravelReason=(v:unknown):v is string=>typeof v==='string'&&/^[A-Z_]{1,64}$/.test(v);
export function isCommandState(v:unknown):v is CommandState{return obj(v)&&token(v.token)&&(v.scope===undefined||token(v.scope))&&(v.ack===null||obj(v.ack)&&typeof v.ack.id==='string'&&/^[a-f0-9]{32}$/.test(v.ack.id)&&results.includes(v.ack.result as Result)&&(v.ack.reason===undefined||(['rejected','expired','engine_error'].includes(v.ack.result as string)&&isTravelReason(v.ack.reason)))&&(v.ack.result==='quoted'?isTravelQuote(v.ack.quote):v.ack.quote===undefined));}
const revision=(v:unknown):v is string=>typeof v==='string'&&/^[ab]-[A-Za-z0-9]{1,100}-[0-9]{1,16}$/.test(v);
const objectId=(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<65535;
const coordinate=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=10000;
const bytes=(v:string)=>new TextEncoder().encode(v);
export const waypointText=(v:unknown,max:number,required=false):v is string=>typeof v==='string'&&(!required||v.trim().length>0)&&bytes(v).length<=max&&!/[\x00-\x1f\x7f]|%c\[/i.test(v)&&!/[\uD800-\uDFFF]/u.test(v);
const encodeText=(v:string)=>Array.from(bytes(v),b=>b.toString(16).padStart(2,'0')).join('')||'-';
export function isCommand(v:unknown):v is Command{
 if(!obj(v)||!token(v.token)||!actions.includes(v.action as Action))return false;
 const allowed=['token','action'];
 if(v.action==='board.accept'){allowed.push('revision','category','task','npc');if(typeof v.revision!=='string'||! /^[ab]-[A-Za-z0-9]{1,100}-[0-9]{1,16}$/.test(v.revision)||!id(v.category)||!id(v.task)||typeof v.npc!=='number'||!Number.isInteger(v.npc)||v.npc<0||v.npc>65535)return false;}
 if(v.action==='task.select'){allowed.push('revision','task');if(typeof v.revision!=='string'||! /^[ab]-[A-Za-z0-9]{1,100}-[0-9]{1,16}$/.test(v.revision)||!id(v.task))return false;}
 if(v.action==='travel.quote'||v.action==='travel.execute'){allowed.push('revision','level','npc','category');if(v.category!==undefined&&(!id(v.category)||! /^[A-Za-z0-9_-]+$/.test(v.category)))return false;if(!revision(v.revision)||!id(v.level)||! /^[A-Za-z0-9_-]+$/.test(v.level)||!objectId(v.npc)||v.npc===0)return false;if(v.action==='travel.execute'){allowed.push('task');if(typeof v.task!=='string'||! /^[a-f0-9]{32}$/.test(v.task))return false;}}
 if(v.action==='waypoint.place'){allowed.push('revision','level','x','z');if(!revision(v.revision)||!id(v.level)||!coordinate(v.x)||!coordinate(v.z))return false;}
 if(v.action==='waypoint.set'){allowed.push('revision','npc','category');if(!revision(v.revision)||!objectId(v.npc)||!id(v.category))return false;}
 if(v.action==='waypoint.edit'){allowed.push('revision','npc','name','description');if(!revision(v.revision)||!objectId(v.npc)||!waypointText(v.name,64,true)||!waypointText(v.description,240))return false;}
 if(v.action==='waypoint.delete'){allowed.push('revision','npc');if(!revision(v.revision)||!objectId(v.npc))return false;}
 if(v.action==='radio.channel'){allowed.push('channel');if(v.channel!==1&&v.channel!==2)return false;}
 return Object.keys(v).every(k=>allowed.includes(k));
}
export function encodeCommand(c:Command,requestId:string,seq:number,expiry:number):string{
 if(!isCommand(c)||! /^[a-f0-9]{32}$/.test(requestId)||!Number.isSafeInteger(seq)||seq<1||!Number.isSafeInteger(expiry)||expiry<1)throw Error('invalid command');
 return ['ZLC1',requestId,c.token,seq,expiry,c.action,c.revision??'-',(c.action==='waypoint.place'||c.action.startsWith('travel.'))?c.level!:c.action==='waypoint.edit'?encodeText(c.name!):c.category??'-',c.action==='waypoint.place'?Math.round(c.x!*1000):c.action==='waypoint.edit'?encodeText(c.description!):c.task??'-',c.action==='waypoint.place'?Math.round(c.z!*1000):c.npc??'-',(c.action.startsWith('travel.')?c.category:c.channel)??'-'].join('|')+'\nEND:'+requestId+'\n';
}
