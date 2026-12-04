export const actions=['task.select','board.refresh','board.accept','radio.start','radio.stop','radio.channel','radio.volume_up','radio.volume_down','player.start','player.stop','player.next','player.previous','player.playlist','player.loop','player.shuffle','player.volume_up','player.volume_down'] as const;
export type Action=typeof actions[number];
export const results=['dispatched','accepted','refreshed','rejected','expired','engine_error','unconfirmed'] as const;
export type Result=typeof results[number];
export interface CommandState{token:string;ack:{id:string;result:Result}|null}
export interface Command{token:string;action:Action;revision?:string;category?:string;task?:string;npc?:number;channel?:number}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const token=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(v);
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.-]{1,128}$/.test(v)&&v!=='.'&&v!=='..';
export function isCommandState(v:unknown):v is CommandState{return obj(v)&&token(v.token)&&(v.ack===null||obj(v.ack)&&typeof v.ack.id==='string'&&/^[a-f0-9]{32}$/.test(v.ack.id)&&results.includes(v.ack.result as Result));}
export function isCommand(v:unknown):v is Command{
 if(!obj(v)||!token(v.token)||!actions.includes(v.action as Action))return false;
 const allowed=['token','action'];
 if(v.action==='board.accept'){allowed.push('revision','category','task','npc');if(typeof v.revision!=='string'||! /^[ab]-[A-Za-z0-9]{1,100}-[0-9]{1,16}$/.test(v.revision)||!id(v.category)||!id(v.task)||typeof v.npc!=='number'||!Number.isInteger(v.npc)||v.npc<0||v.npc>65535)return false;}
 if(v.action==='task.select'){allowed.push('revision','task');if(typeof v.revision!=='string'||! /^[ab]-[A-Za-z0-9]{1,100}-[0-9]{1,16}$/.test(v.revision)||!id(v.task))return false;}
 if(v.action==='radio.channel'){allowed.push('channel');if(v.channel!==1&&v.channel!==2)return false;}
 return Object.keys(v).every(k=>allowed.includes(k));
}
export function encodeCommand(c:Command,requestId:string,seq:number,expiry:number):string{
 if(!isCommand(c)||! /^[a-f0-9]{32}$/.test(requestId)||!Number.isSafeInteger(seq)||seq<1||!Number.isSafeInteger(expiry)||expiry<1)throw Error('invalid command');
 return ['ZLC1',requestId,c.token,seq,expiry,c.action,c.revision??'-',c.category??'-',c.task??'-',c.npc??'-',c.channel??'-'].join('|')+'\nEND:'+requestId+'\n';
}
