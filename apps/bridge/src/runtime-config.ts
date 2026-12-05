import {readFileSync, statSync} from 'node:fs';
import {dirname, isAbsolute, resolve, sep} from 'node:path';

export type RuntimeConfig = {appData:string; webRoot:string; dataRoot:string|null; lanIP:string|undefined; commands:boolean};
const directory=(p:string,label:string)=>{
  if(!isAbsolute(p)) throw Error(`${label} must be an absolute path`);
  if(!statSync(p).isDirectory()) throw Error(`${label} must be a directory`);
  return resolve(p);
};
export function loadRuntimeConfig(env:NodeJS.ProcessEnv, devWeb:string):RuntimeConfig {
  if(env.ZONELINK_CONFIG!==undefined){
    const path=env.ZONELINK_CONFIG;
    if(!isAbsolute(path))throw Error('ZONELINK_CONFIG must be an absolute path');
    const raw:unknown=JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid settings');
    const c=raw as Record<string,unknown>;
    if(c.schema!==1||typeof c.appData!=='string'||typeof c.commands!=='boolean'||!(c.lanIP===null||typeof c.lanIP==='string'))throw Error('Invalid settings schema');
    const root=dirname(dirname(path));
    const webRoot=directory(resolve(root,'web'),'web');
    if(!statSync(resolve(webRoot,'index.html')).isFile())throw Error('Missing frontend index');
    return {appData:directory(c.appData,'appData'),webRoot,dataRoot:directory(resolve(root,'data'),'data'),lanIP:c.lanIP===null?undefined:c.lanIP,commands:c.commands};
  }
  if(!env.ZONELINK_APPDATA)throw Error('Set ZONELINK_APPDATA or start the portable runtime');
  return {appData:directory(env.ZONELINK_APPDATA,'appData'),webRoot:resolve(devWeb),dataRoot:null,lanIP:env.ZONELINK_LAN_IP,commands:env.ZONELINK_COMMANDS==='1'};
}
export function staticLocation(pathname:string, webRoot:string,dataRoot:string|null){
  if(pathname!=='/'&&!/^\/(assets|maps)\/[a-zA-Z0-9_./-]+$/.test(pathname))return null;
  const parts=pathname.split('/');
  if(parts.some(p=>p==='.'||p==='..'))return null;
  const root=resolve(dataRoot&&pathname.startsWith('/maps/')?resolve(dataRoot,'maps'):webRoot);
  const relative=pathname==='/'?'index.html':dataRoot&&pathname.startsWith('/maps/')?pathname.slice(6):pathname.slice(1);
  const file=resolve(root,relative);
  return file.startsWith(root+sep)?{file,root}:null;
}
