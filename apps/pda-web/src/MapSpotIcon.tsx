import {memo,useState} from 'react';
import {mapIcon,markerVisual} from '../../../packages/map-engine/src/map-icons';
import type {TacticalMarker} from '../../../packages/protocol/src/modules';
import type {PortraitRegistry} from './Portrait';

export const MapSpotIcon=memo(function MapSpotIcon({marker:m,registry,selected,inspected,atlas}:{marker:TacticalMarker;registry:PortraitRegistry;selected:boolean;inspected:boolean;atlas:boolean}){
 const {texture,rotation}=mapIcon(m),src=texture?registry.get(texture):undefined;
 const [failed,setFailed]=useState<string|undefined>();
 const {radius,iconSize,color,highlight}=markerVisual(m,atlas,selected,inspected);
 const native=!!src&&failed!==src;
 const fallbackScale=iconSize/18;
 return <g pointerEvents="none">
  {/* Screen-space backing; do not modify or recolor the original texture. */}
  <circle r={radius+1.5} fill="#080c08" fillOpacity=".92"/>
  <circle r={radius} fill="#182019" fillOpacity=".92" stroke={color} strokeWidth={highlight?2.1:1.35}/>
  {highlight&&<circle r={radius+3.5} fill="none" stroke={selected?'#fff0a0':'#e3efd2'} strokeWidth="1.5"/>}
  {native?<image href={src} x={-iconSize/2} y={-iconSize/2} width={iconSize} height={iconSize} transform={`rotate(${rotation})`} onError={()=>setFailed(src)}/>:<g transform={`scale(${fallbackScale})`}><Fallback marker={m} rotation={rotation} color={color} selected={selected}/></g>}
 </g>;
});
function Fallback({marker:m,rotation,color,selected}:{marker:TacticalMarker;rotation:number;color:string;selected:boolean}){
 if(m.kind==='object'){
  if(m.spot.startsWith('level_changer_'))return <g transform={`rotate(${rotation})`} stroke={color} fill="#171e16" strokeWidth="1.5"><path d="M-5 0L0 -6L5 0H2V6H-2V0Z" fill={color}/></g>;
  if(m.spot.startsWith('campfire_'))return <g stroke={color} strokeWidth="1.5" fill="none"><path d="M0 -8C5 -3 7 0 5 4Q0 9 -5 4Q-8 0 -3 -4L-2 0Z"/><path d="M-6 8L6 8"/></g>;
  if(m.spot.includes('trader'))return <g stroke={color} strokeWidth="1.6" fill="none" strokeLinejoin="round"><path d="M-8 -6H-5L-3 2H5L7 -4H-4"/><circle cx="-2" cy="5" r="1"/><circle cx="5" cy="5" r="1"/></g>;
  if(m.spot.includes('sleep'))return <g stroke={color} strokeWidth="1.6" fill="none"><path d="M-7 6V-5M7 6V-1H-7V3H7M-5 -4H-2V-1"/></g>;
  return <g stroke={color} strokeWidth="1.5" fill="#171e16"><rect x="-7" y="-7" width="14" height="14" rx="2"/><path d={m.spot.includes('mechanic')?'M-4 4L4 -4M1 -4H4V-1':'M-4 0H4M0 -4V4'} fill="none"/></g>;
 }
 if(m.kind==='area')return <path d="M-7 -1 L0 -7 L7 -1 M-5 -2 V6 H5 V-2 M-1 6 V2 H1 V6" fill="#171e16" stroke={color} strokeWidth="1.6" strokeLinejoin="round"/>;
 if(m.kind==='stash')return <rect x="-5" y="-5" width="10" height="10" fill="#171e16" stroke={color} strokeWidth="1.8"/>;
 return <path d="M0 -8 L7 0 L0 8 L-7 0 Z" fill={selected?color:'#171e16'} stroke={color} strokeWidth="1.6"/>;
}
