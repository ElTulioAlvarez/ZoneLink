import {memo,useState,useId} from 'react';
import {mapIcon,markerVisual,patrolTint,markerTint,missionMarkerKind} from '../../../packages/map-engine/src/map-icons';
import type {TacticalMarker} from '../../../packages/protocol/src/modules';
import type {PortraitRegistry} from './Portrait';

export const MapSpotIcon=memo(function MapSpotIcon({marker:m,registry,selected,inspected,atlas}:{marker:TacticalMarker;registry:PortraitRegistry;selected:boolean;inspected:boolean;atlas:boolean}){
 const {texture,rotation}=mapIcon(m),src=texture?registry.get(texture):undefined;
 const [failed,setFailed]=useState<string|undefined>();
 const {radius,iconSize,color,highlight}=markerVisual(m,atlas,selected,inspected);
 const native=!!src&&failed!==src;
 const maskId=useId().replace(/[^a-zA-Z0-9_-]/g,'_');
 const tint=markerTint(m);
 const fallbackScale=iconSize/18;
 const mission=missionMarkerKind(m);

 const timed=
  m.kind==='task' &&
  m.spot.endsWith('_complex_timer');

 const guider=m.kind==='guider';

 const diamond=(r:number)=>
  `M0 ${-r}L${r} 0L0 ${r}L${-r} 0Z`;

 const waypointSize=radius*1.45;
 return <g pointerEvents="none">
  {/* Screen-space backing; do not modify or recolor the original texture. */}
  {mission==='primary'?<>
   <path d={diamond(radius+1.5)}
    fill="#080c08" fillOpacity=".92"/>
   <path d={diamond(radius)}
    fill="#302a19" fillOpacity=".95"
    stroke={color} strokeWidth={1.6}/>
  </>:mission==='waypoint'?<>
   <rect x={-waypointSize/2-1.5}
    y={-waypointSize/2-1.5}
    width={waypointSize+3}
    height={waypointSize+3}
    rx={2.5} fill="#080c08"/>
   <rect x={-waypointSize/2}
    y={-waypointSize/2}
    width={waypointSize}
    height={waypointSize}
    rx={2} fill="#29334b"
    stroke={color} strokeWidth={1.6}/>
  </>:<>
   <circle r={radius+1.5}
    fill="#080c08" fillOpacity=".92"/>
   <circle r={radius}
    fill={mission==='secondary'?'#203630':'#182019'}
    fillOpacity=".92" stroke={color}
    strokeWidth={mission?1.6:highlight?2.1:1.35}/>
  </>}
  {highlight&&<circle r={radius+3.5} fill="none" stroke={selected?'#fff0a0':'#e3efd2'} strokeWidth="1.5"/>}
  {native&&tint?<><defs><mask id={maskId} maskUnits="userSpaceOnUse" x={-iconSize/2} y={-iconSize/2} width={iconSize} height={iconSize} style={{maskType:'alpha'}}><image href={src} x={-iconSize/2} y={-iconSize/2} width={iconSize} height={iconSize} onError={()=>setFailed(src)}/></mask></defs><rect x={-iconSize/2} y={-iconSize/2} width={iconSize} height={iconSize} fill={tint} mask={`url(#${maskId})`}/></>:native?<image href={src} x={-iconSize/2} y={-iconSize/2} width={iconSize} height={iconSize} transform={`rotate(${rotation})`} onError={()=>setFailed(src)}/>:<g transform={`scale(${fallbackScale})`}><Fallback marker={m} rotation={rotation} color={color} selected={selected}/></g>}
  {timed&&<g transform={`translate(${radius*.76} ${-radius*.76})`}>
   <circle r="4.3" fill="#10160e"
    stroke={color} strokeWidth="1"/>
   <path d="M0 -2.6V0L2 1"
    stroke={color} strokeWidth="1"
    fill="none" strokeLinecap="round"/>
  </g>}

  {guider&&<g transform={`translate(${radius*.76} ${-radius*.76})`}>
   <circle r="4.3" fill="#10160e"
    stroke={color} strokeWidth="1"/>
   <path d="M-2 2L2 -2M-1 -2H2V1"
    stroke={color} strokeWidth="1"
    fill="none" strokeLinecap="round"
    strokeLinejoin="round"/>
  </g>}
 </g>;
} ,(a,b)=>a.registry===b.registry&&a.selected===b.selected&&a.inspected===b.inspected&&a.atlas===b.atlas&&a.marker.kind===b.marker.kind&&a.marker.spot===b.marker.spot&&a.marker.icon===b.marker.icon
 &&a.marker.task===b.marker.task);
function Fallback({marker:m,rotation,color,selected}:{marker:TacticalMarker;rotation:number;color:string;selected:boolean}){
 const mission=missionMarkerKind(m);

 if(mission==='waypoint')
  return <g stroke={color} fill="none"
   strokeWidth="1.5" strokeLinecap="round">
   <circle r="4"/>
   <path d="M-7 0H-2M2 0H7M0 -7V-2M0 2V7"/>
  </g>;

 if(mission==='primary'||mission==='secondary')
  return <g stroke={color} fill={color}
   strokeLinecap="round">
   <path d="M0 -5V2" strokeWidth="2.4"/>
   <circle cy="5.5" r="1.15" stroke="none"/>
  </g>;

 if(m.kind==='corpse')return (m.spot==='deadbody_location'||m.spot.endsWith('dot'))?<circle r="4" fill={color}/>:m.spot.endsWith('skul')?<g fill={color}><circle cy="-2" r="5"/><rect x="-3" y="1" width="6" height="5"/><circle cx="-2" cy="-2" r="1.3" fill="#10160e"/><circle cx="2" cy="-2" r="1.3" fill="#10160e"/></g>:<path d="M-5 -5L5 5M5 -5L-5 5" stroke={color} strokeWidth="2.5" strokeLinecap="round"/>;
 if(m.kind==='patrol'&&m.spot.startsWith('squadmate_'))return <circle r="4.5" fill={patrolTint(m.spot)??color} stroke={color}/>;
 if(m.kind==='patrol')return <path d="M0 -8L2.4 -2.5L8 -2.5L3.6 1L5.2 7L0 3.5L-5.2 7L-3.6 1L-8 -2.5L-2.4 -2.5Z" fill={patrolTint(m.spot)??color} stroke={color} strokeWidth="1"/>;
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
