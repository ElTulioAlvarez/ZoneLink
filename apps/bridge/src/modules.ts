import * as fs from 'node:fs/promises';
import {join} from 'node:path';
import {moduleLimit,parseModuleFrame,validRef,type ModuleKind,type ModuleSnapshot} from '../../../packages/protocol/src/modules.ts';
export async function readModule(dir:string,kind:ModuleKind,ref:string):Promise<ModuleSnapshot|null>{
 if(!validRef(ref))return null;
 const file=join(dir,`zonelink-module-${kind}-${ref[0]}.frame`);
 try{const a=await fs.stat(file);if(!a.isFile()||a.size>moduleLimit[kind]||a.size<1)return null;
 const f=await fs.open(file,'r');let data:Buffer;try{data=Buffer.alloc(a.size+1);let offset=0;while(offset<data.length){const {bytesRead}=await f.read(data,offset,data.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}if(offset!==a.size)return null;data=data.subarray(0,offset);}finally{await f.close();}
 const b=await fs.stat(file);if(a.mtimeMs!==b.mtimeMs||a.size!==b.size)return null;
 return parseModuleFrame(data.toString('utf8'),kind,ref);
 }catch{return null;}
}
