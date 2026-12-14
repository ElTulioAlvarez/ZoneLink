export const JOURNAL_MAX_NOTES=500;
export const JOURNAL_MAX_TITLE=120;
export const JOURNAL_MAX_BODY=8000;
export interface JournalLocation {level:string;position:[number,number,number]}
export interface NoteDraft {title:string;body:string;pinned:boolean;location:JournalLocation|null}
export interface JournalNote extends NoteDraft {id:string;createdAt:string;updatedAt:string}
export interface JournalState {schema:1;revision:number;notes:JournalNote[]}
export type JournalAction={revision:number;action:'create';draft:NoteDraft}|{revision:number;action:'update';id:string;draft:NoteDraft}|{revision:number;action:'delete';id:string};
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const exact=(v:Record<string,unknown>,keys:string[])=>Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const id=(v:unknown):v is string=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
const rev=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const stamp=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v)&&Number.isFinite(Date.parse(v));
function location(v:unknown):v is JournalLocation{return object(v)&&exact(v,['level','position'])&&typeof v.level==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v.level)&&Array.isArray(v.position)&&v.position.length===3&&v.position.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e7);}
function fields(v:Record<string,unknown>){return typeof v.title==='string'&&v.title.trim().length>0&&v.title.length<=JOURNAL_MAX_TITLE&&typeof v.body==='string'&&v.body.length<=JOURNAL_MAX_BODY&&typeof v.pinned==='boolean'&&(v.location===null||location(v.location));}
const draftKeys=['title','body','pinned','location'];
export function isNoteDraft(v:unknown):v is NoteDraft{return object(v)&&exact(v,draftKeys)&&fields(v);}
function note(v:unknown):v is JournalNote{return object(v)&&exact(v,[...draftKeys,'id','createdAt','updatedAt'])&&fields(v)&&id(v.id)&&stamp(v.createdAt)&&stamp(v.updatedAt);}
export function isJournalState(v:unknown):v is JournalState{return object(v)&&exact(v,['schema','revision','notes'])&&v.schema===1&&rev(v.revision)&&Array.isArray(v.notes)&&v.notes.length<=JOURNAL_MAX_NOTES&&v.notes.every(note)&&new Set(v.notes.map(n=>n.id)).size===v.notes.length;}
export function isJournalAction(v:unknown):v is JournalAction{
 if(!object(v)||!rev(v.revision))return false;
 if(v.action==='create')return exact(v,['revision','action','draft'])&&isNoteDraft(v.draft);
 if(v.action==='update')return exact(v,['revision','action','id','draft'])&&id(v.id)&&isNoteDraft(v.draft);
 return v.action==='delete'&&exact(v,['revision','action','id'])&&id(v.id);
}
export function filterJournal(notes:readonly JournalNote[],search:string,pinnedOnly=false):JournalNote[]{const q=search.trim().toLowerCase();return notes.filter(n=>(!pinnedOnly||n.pinned)&&[n.title,n.body,n.location?.level??''].some(s=>s.toLowerCase().includes(q))).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updatedAt.localeCompare(a.updatedAt)||a.id.localeCompare(b.id));}
