export type TextureVariant={url:string;edge:number};
export type TextureRegistry=Record<string,TextureVariant[]>;
/** Only local, generated asset paths; never accept remote URLs. */
export function parseTextureRegistry(raw:unknown):TextureRegistry{
 const out:TextureRegistry=Object.create(null);
 if(!raw||typeof raw!=='object')return out;
 const r=raw as {schema?:unknown;maps?:unknown};
 if(r.schema!==1||!r.maps||typeof r.maps!=='object'||Array.isArray(r.maps))return out;
 for(const [source,list] of Object.entries(r.maps)){
  if(!/^\/maps\/atlas\/[a-z0-9_]+\.webp$/.test(source)||!Array.isArray(list))continue;
  const valid:TextureVariant[]=[];
  for(const entry of list){if(!entry||typeof entry!=='object')continue;
   const {url,edge}=entry as Partial<TextureVariant>;
   if(typeof url==='string'&&/^\/maps\/atlas\/lod\/[a-z0-9_]+-[a-f0-9]{16}-(1024|2048|4096)\.webp$/.test(url)&&typeof edge==='number'&&[1024,2048,4096].includes(edge))valid.push({url,edge});
  }
  out[source]=valid.sort((a,b)=>a.edge-b.edge);
 }
 return out;
}
export function texturePlan(source:string,variants:TextureVariant[],screenEdge:number,dpr:number):string[]{
 if(!variants.length)return [source];
 const need=Math.max(1,screenEdge)*Math.min(2,Math.max(1,dpr));
 const target=variants.find(v=>v.edge>=need)?.url??source;
 return [...new Set([variants[0].url,target])];
}
export function intersectsView(r:{x:number;y:number;width:number;height:number},v:{x:number;y:number;width:number;height:number},margin:number){
 return r.x+r.width>=v.x-margin&&r.y+r.height>=v.y-margin&&r.x<=v.x+v.width+margin&&r.y<=v.y+v.height+margin;
}
