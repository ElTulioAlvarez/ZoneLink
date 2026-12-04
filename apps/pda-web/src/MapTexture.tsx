import {useEffect,useState,useRef} from 'react';
import {texturePlan,type TextureVariant} from '../../../packages/map-engine/src/textures';
/** Load a small map first, then swap only after the desired texture is decoded. */
export function useMapTexture(source:string,variants:TextureVariant[],screenEdge:number,visible:boolean){
 const plan=texturePlan(source,variants,screenEdge,window.devicePixelRatio||1),first=plan[0],target=plan[plan.length-1];
 const [ready,setReady]=useState<string|null>(null),[error,setError]=useState(false);
 const current=useRef<string|null>(null);
 useEffect(()=>{
  if(!visible)return;
  let cancelled=false,timer:number|undefined;
  const load=async(url:string)=>{
   if(cancelled||current.current===url)return true;
   const img=new Image();img.decoding='async';img.src=url;
   try{await img.decode();if(cancelled)return false;current.current=url;setReady(url);setError(false);return true;}
   catch{return false;}
  };
  // Keep the highest successfully loaded tier for this mounted map.
  const rank=(url:string|null)=>url===source?Infinity:variants.find(v=>v.url===url)?.edge??0;
  const run=async()=>{
   if(!current.current){const ok=await load(first);if(!ok&&!cancelled&&first!==source)await load(source);}
   if(cancelled)return;
   if(rank(current.current)<rank(target)){
    timer=window.setTimeout(()=>{void load(target).then(async ok=>{if(!ok&&!cancelled&&target!==source)await load(source);if(!cancelled&&!current.current)setError(true);});},140);
   }else if(!current.current)setError(true);
   if(!current.current&&!cancelled)setError(true);
  };
  void run();return()=>{cancelled=true;clearTimeout(timer);};
 },[source,first,target,variants,visible]);
 return {url:ready,error};
}
