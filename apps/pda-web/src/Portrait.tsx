import {useEffect,useState,useRef} from 'react';
import './portrait.css';
import {parsePortraitRegistry,type PortraitRegistry} from '../../../packages/protocol/src/portraits';
export type {PortraitRegistry} from '../../../packages/protocol/src/portraits';
export function usePortraitRegistry(enabled=true):PortraitRegistry{
 const [registry,setRegistry]=useState<PortraitRegistry>(()=>new Map());
 const loaded=useRef(false);
 useEffect(()=>{if(!enabled||loaded.current)return;const ctrl=new AbortController();fetch('/maps/portraits/registry.json',{signal:ctrl.signal,cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('portrait registry unavailable');return r.json();}).then(raw=>{if(!ctrl.signal.aborted){setRegistry(parsePortraitRegistry(raw));loaded.current=true;}}).catch(()=>{});return()=>ctrl.abort();},[enabled]);
 return registry;
}
export function Portrait({icon,registry,kind='person'}:{icon?:string|null;registry:PortraitRegistry;kind?:'person'|'news'}){
 const src=icon?registry.get(icon):undefined;
 const [failed,setFailed]=useState<string|undefined>();
 return <span className="zl-portrait" title={icon??undefined}>{src&&failed!==src?<img src={src} alt="" loading="lazy" decoding="async" onError={()=>setFailed(src)}/>:<svg viewBox="0 0 48 38" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">{kind==='news'?<><rect x="8" y="9" width="32" height="20" rx="2"/><path d="m8 11 16 12 16-12"/></>:<><circle cx="24" cy="13" r="7"/><path d="M9 33c0-10 30-10 30 0"/></>}</svg>}</span>;
}
