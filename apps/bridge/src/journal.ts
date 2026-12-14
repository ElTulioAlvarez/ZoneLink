import {randomUUID} from 'node:crypto';
import {open,mkdir,rename,unlink} from 'node:fs/promises';
import {dirname} from 'node:path';
import {isJournalAction,isJournalState,JOURNAL_MAX_NOTES,type JournalState} from '../../../packages/protocol/src/journal.ts';
const MAX_BYTES=16*1024*1024;
export class JournalError extends Error{constructor(readonly status:number,message:string){super(message);}}
export class JournalStore{
 private tail:Promise<unknown>=Promise.resolve();
 constructor(private file:string){}
 private queue<T>(fn:()=>Promise<T>):Promise<T>{const next=this.tail.then(fn,fn);this.tail=next.catch(()=>{});return next;}
 private async read():Promise<JournalState>{
  let handle;try{handle=await open(this.file,'r');}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')return {schema:1,revision:0,notes:[]};throw e;}
  try{
   const info=await handle.stat();if(!info.isFile()||info.size>MAX_BYTES)throw Error('Invalid journal file size');
   const bytes=await handle.readFile();if(bytes.length>MAX_BYTES)throw Error('Journal size limit');
   const v:unknown=JSON.parse(bytes.toString('utf8'));if(!isJournalState(v))throw Error('Invalid journal file');return v;
  }finally{await handle.close();}
 }
 get(){return this.queue(()=>this.read());}
 apply(input:unknown){return this.queue(async()=>{
  if(!isJournalAction(input))throw new JournalError(400,'Invalid journal action');
  const old=await this.read();if(input.revision!==old.revision)throw new JournalError(409,'Journal revision changed');
  const notes=old.notes.slice(),now=new Date().toISOString();
  if(input.action==='create'){
   if(notes.length>=JOURNAL_MAX_NOTES)throw new JournalError(422,'Journal full');
   notes.push({...input.draft,title:input.draft.title.trim(),id:randomUUID(),createdAt:now,updatedAt:now});
  }else{
   const i=notes.findIndex(n=>n.id===input.id);if(i<0)throw new JournalError(404,'Note not found');
   if(input.action==='delete')notes.splice(i,1);
   else notes[i]={...notes[i],...input.draft,title:input.draft.title.trim(),updatedAt:now};
  }
  const next:JournalState={schema:1,revision:old.revision+1,notes};
  if(!isJournalState(next))throw Error('Invalid journal result');
  const data=JSON.stringify(next);if(Buffer.byteLength(data)>MAX_BYTES)throw new JournalError(422,'Journal size limit');
  await mkdir(dirname(this.file),{recursive:true});const temp=`${this.file}.${randomUUID()}.tmp`;
  try{const fh=await open(temp,'wx');try{await fh.writeFile(data,'utf8');await fh.sync();}finally{await fh.close();}await rename(temp,this.file);}finally{await unlink(temp).catch(()=>{});}
  return next;
 });}
}
