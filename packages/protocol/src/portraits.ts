import {validIcon} from './comms.ts';
export type PortraitRegistry=ReadonlyMap<string,string>;
export function parsePortraitRegistry(raw:unknown):PortraitRegistry{
 const result=new Map<string,string>();
 if(!raw||typeof raw!=='object'||!('schema' in raw)||raw.schema!==1||!('icons' in raw)||!raw.icons||typeof raw.icons!=='object'||Array.isArray(raw.icons))return result;
 for(const [key,value] of Object.entries(raw.icons)){if(validIcon(key)&&value&&typeof value==='object'&&'image' in value&&typeof value.image==='string'&&/^[a-f0-9]{32}\.webp$/.test(value.image))result.set(key,`/maps/portraits/${value.image}`);}
 return result;
}
