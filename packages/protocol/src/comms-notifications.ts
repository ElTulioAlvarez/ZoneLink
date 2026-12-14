import type {News} from './comms.ts';

export interface NotificationBatch {key:string;latest:News;count:number}
export interface NotificationState {
 key:string|null; cursor:number; unread:number; viewing:boolean; toast:NotificationBatch|null;
}
export type NotificationAction =
 | {type:'observe';key:string;entries:readonly News[];savedThrough:number}
 | {type:'suspend'}
 | {type:'view';viewing:boolean}
 | {type:'dismiss';batch:NotificationBatch};
export const initialNotifications:NotificationState={key:null,cursor:0,unread:0,viewing:false,toast:null};

// Scope serials to the bridge session AND the engine timeline. A save revision
// does not change that identity. Only actual observed entries count as arrivals.
export function notificationReducer(s:NotificationState,a:NotificationAction):NotificationState {
 if(a.type==='suspend')return s.key===null?s:{...initialNotifications,viewing:s.viewing};
 if(a.type==='view'){
  if(a.viewing)return s.viewing&&s.unread===0&&!s.toast?s:{...s,viewing:true,unread:0,toast:null};
  return s.viewing?{...s,viewing:false}:s;
 }
 if(a.type==='dismiss')return s.toast===a.batch?{...s,toast:null}:s;
 let cursor=Math.max(0,a.savedThrough);
 for(const n of a.entries)cursor=Math.max(cursor,n.id);
 // Initial connection, reconnection and loading another timeline establish a
 // baseline: the existing buffer is not a batch of new notifications.
 if(s.key!==a.key)return {...initialNotifications,viewing:s.viewing,key:a.key,cursor};
 cursor=Math.max(cursor,s.cursor);
 if(cursor===s.cursor)return s;
 const seen=new Set<number>();let latest:News|undefined;
 const cutoff=Math.max(s.cursor,a.savedThrough);
 for(const n of a.entries){
  if(n.id<=cutoff||seen.has(n.id))continue;
  seen.add(n.id);if(!latest||n.id>latest.id)latest=n;
 }
 if(!latest||s.viewing)return {...s,cursor};
 return {...s,cursor,unread:Math.min(9999,s.unread+seen.size),toast:{key:a.key,latest,count:seen.size}};
}
