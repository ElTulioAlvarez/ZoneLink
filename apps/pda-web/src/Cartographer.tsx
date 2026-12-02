import {useEffect,useRef,useState,type PointerEvent,type MouseEvent} from 'react';
import type {Telemetry} from '@zonelink/protocol';
import {worldToPixel,pixelToWorld,mapHeading,type Point,type MapGeometry} from '../../../packages/map-engine/src/projection';
import {viewport,clampZoom} from '../../../packages/map-engine/src/viewport';
import {parseAtlas,atlasGeometry,atlasRect,atlasMarker,type Atlas,type AtlasRegion} from '../../../packages/map-engine/src/atlas';
import {rulerTicks} from '../../../packages/map-engine/src/rulers';
import './cartographer.css';
import {translator,formatNumber,type Locale} from '../../../packages/i18n/src/index';
const names:Record<string,string>={l01_escape:'Cordon',l02_garbage:'Garbage',k00_marsh:'Great Swamps',k01_darkscape:'Darkscape',k02_trucks_cemetery:'Truck Cemetery',l03_agroprom:'Agroprom',l04_darkvalley:'Dark Valley',l05_bar:'Bar',l06_rostok:'Rostok',l07_military:'Army Warehouses',l08_yantar:'Yantar',l09_deadcity:'Dead City',l10_limansk:'Limansk',l10_radar:'Radar',l10_red_forest:'Red Forest',l11_hospital:'Hospital',l11_pripyat:'Pripyat (Central)',l12_stancia:'CNPP South',l12_stancia_2:'CNPP North',l13_generators:'Generators',jupiter:'Jupiter',pripyat:'Outskirts',zaton:'Zaton',y04_pole:'Meadow'};
const label=(id:string)=>names[id]??id;
type Marker=Point & {inside:boolean;angle:number|null};
export function Cartographer({telemetry,locale}:{telemetry:Telemetry|null;locale:Locale}){
 const t=translator(locale);
 const [atlas,setAtlas]=useState<Atlas|null>(null),[error,setError]=useState(''),[selection,setSelection]=useState<string>('actor');
 useEffect(()=>{const c=new AbortController();fetch('/maps/atlas/registry.json',{cache:'no-store',signal:c.signal}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json();}).then(v=>setAtlas(parseAtlas(v))).catch(e=>{if(!c.signal.aborted)setError(String(e));});return()=>c.abort();},[]);
 const active=telemetry?.state==='active'&&telemetry.level&&telemetry.position&&telemetry.direction?{level:telemetry.level,position:telemetry.position,direction:telemetry.direction}:null;
 // Reset explicit remote browsing on loss of authorization.
 useEffect(()=>{if(!active)setSelection('actor');},[!!active]);
 const current=active?atlas?.maps[active.level]:undefined;
 const chosen=selection==='actor'?current:atlas?.maps[selection];
 const global=selection==='atlas';
 let marker:Marker|null=null;
 if(active&&atlas&&current){const [x,,z]=active.position,[dx,,dz]=active.direction;if(global)marker=atlasMarker(atlas,current,x,z,dx,dz);else if(chosen?.id===active.level)marker={...worldToPixel(current,x,z),angle:mapHeading(current,dx,dz)};}
 return <section className="cartographer" aria-label={t('areaMap')}><div className="carto-title"><div><small>MK.IV / {t('fieldTerminal')}</small><h2>{global?t('zoneAtlas'):t('areaMap')}</h2></div><span className="carto-tag">{t('calibration')}</span></div>
 {error?<p className="carto-message">{t('atlasError',{error})}</p>:!atlas?<p className="carto-message">{t('loadingAtlas')}</p>:!active?<p className="carto-message">{t('noSignal')}</p>:<><div className="carto-nav"><button onClick={()=>setSelection('atlas')} aria-pressed={global}>{t('atlas')}</button><button onClick={()=>setSelection('actor')} aria-pressed={selection==='actor'}>{t('actorFollow')}</button><label>{t('region')} <select value={selection} onChange={e=>setSelection(e.target.value)}><option value="actor">{t('current',{name:label(active.level)})}</option><option value="atlas">{t('entireZone')}</option>{Object.keys(atlas.maps).sort((a,b)=>label(a).localeCompare(label(b),locale)).map(id=><option key={id} value={id}>{label(id)}</option>)}</select></label><span>{t('mapCount',{count:Object.keys(atlas.maps).length,missing:Object.keys(atlas.unavailable).length})}</span></div>
 {global?<MapView key="atlas" geometry={atlasGeometry(atlas)} title={t('theZone')} locale={locale} marker={marker} atlas={atlas} onRegion={setSelection} initialFollow={false}/>:chosen?<MapView key={chosen.id+':'+selection} geometry={chosen} title={label(chosen.id)} locale={locale} marker={marker} local={chosen} initialFollow={selection==='actor'}/>:<p className="carto-message">{t('noTexture',{name:label(active.level)})}</p>}
 </> }</section>;
}
function MapView({geometry,title,marker,atlas,local,onRegion,initialFollow,locale}:{geometry:MapGeometry;title:string;marker:Marker|null;atlas?:Atlas;local?:AtlasRegion;onRegion?:(id:string)=>void;initialFollow:boolean;locale:Locale}){
 const t=translator(locale),fmt=(v:number,d=2)=>formatNumber(locale,v,d);
 const [size,setSize]=useState({w:800,h:480}),[zoom,setZoom]=useState(1),[follow,setFollow]=useState(initialFollow),[center,setCenter]=useState<Point>({x:geometry.width/2,y:geometry.height/2});
 const [imageError,setImageError]=useState(false),[imageReady,setImageReady]=useState(false);
 const svg=useRef<SVGSVGElement>(null),drag=useRef<{id:number;x:number;y:number;cx:number;cy:number;scale:number}|null>(null);
 const aspect=size.w/size.h,view=viewport(geometry,aspect,zoom,follow&&marker?.inside?marker:center),scale=view.width/size.w;
 const a=atlas?{x:view.x+geometry.bounds[0],z:view.y+geometry.bounds[1]}:pixelToWorld(geometry,{x:view.x,y:view.y});
 const b=atlas?{x:view.x+view.width+geometry.bounds[0],z:view.y+view.height+geometry.bounds[1]}:pixelToWorld(geometry,{x:view.x+view.width,y:view.y+view.height});
 const horizontal=rulerTicks(a.x,b.x,size.w,85),vertical=rulerTicks(a.z,b.z,size.h,55);
 const points=useRef(new Map<number,Point>()),pinch=useRef<{distance:number;zoom:number;anchor:Point}|null>(null);
 useEffect(()=>{const el=svg.current;if(!el)return;const o=new ResizeObserver(([e])=>{if(e.contentRect.width>0&&e.contentRect.height>0)setSize({w:e.contentRect.width,h:e.contentRect.height});});o.observe(el);return()=>o.disconnect();},[]);
 useEffect(()=>{const el=svg.current;if(!el)return;const wheel=(e:WheelEvent)=>{e.preventDefault();setZoom(z=>clampZoom(z*Math.exp(-Math.max(-250,Math.min(250,e.deltaY))*.002)));};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[]);
 function down(e:PointerEvent<SVGSVGElement>){
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const r=e.currentTarget.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};
  e.currentTarget.setPointerCapture(e.pointerId);points.current.set(e.pointerId,p);
  setCenter({x:view.cx,y:view.cy});setFollow(false);
  if(points.current.size===2){const [p1,p2]=[...points.current.values()];const distance=Math.hypot(p1.x-p2.x,p1.y-p2.y);pinch.current={distance:Math.max(distance,1),zoom,anchor:{x:view.x+(p1.x+p2.x)/2*scale,y:view.y+(p1.y+p2.y)/2*scale}};drag.current=null;}
  else if(points.current.size===1)drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy,scale};
 }
 function move(e:PointerEvent<SVGSVGElement>){
  if(!points.current.has(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();points.current.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});
  const gesture=pinch.current;
  if(gesture&&points.current.size===2){const [p1,p2]=[...points.current.values()];const z=clampZoom(gesture.zoom*Math.hypot(p1.x-p2.x,p1.y-p2.y)/gesture.distance);const v=viewport(geometry,aspect,z,center),s=v.width/size.w;setZoom(z);setCenter({x:gesture.anchor.x-((p1.x+p2.x)/2-size.w/2)*s,y:gesture.anchor.y-((p1.y+p2.y)/2-size.h/2)*s});return;}
  const d=drag.current;if(!d||d.id!==e.pointerId)return;const c=viewport(geometry,aspect,zoom,{x:d.cx-(e.clientX-d.x)*d.scale,y:d.cy-(e.clientY-d.y)*d.scale});setCenter({x:c.cx,y:c.cy});
 }
 function stop(e:PointerEvent<SVGSVGElement>){points.current.delete(e.pointerId);if(drag.current?.id===e.pointerId)drag.current=null;if(points.current.size<2)pinch.current=null;}
 function openRegion(e:MouseEvent<SVGSVGElement>){if(!atlas||!onRegion)return;const matrix=svg.current?.getScreenCTM();if(!matrix)return;const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());const hits=Object.values(atlas.maps).filter(m=>{const r=atlasRect(atlas,m);return r&&p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height;});if(hits.length===1)onRegion(hits[0].id);}
 const fit=()=>{setCenter({x:geometry.width/2,y:geometry.height/2});setZoom(1);setFollow(false);};
 return <><div className="carto-toolbar"><strong>{title}</strong><span>{local?`${local.width} × ${local.height}`:`${geometry.width} × ${geometry.height} ${t('logical')}`}</span><div className="carto-actions"><button onClick={()=>setZoom(z=>clampZoom(z/1.4))} disabled={zoom<=1}>−</button><button onClick={()=>setZoom(z=>clampZoom(z*1.4))} disabled={zoom>=16}>+</button><button onClick={()=>{setFollow(true);setZoom(z=>Math.max(z,2));}} disabled={!marker?.inside} aria-pressed={follow}>{t('follow')}</button><button onClick={fit}>{t('fit')}</button></div></div>
 <div className="carto-stage"><svg ref={svg} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onDoubleClick={openRegion} aria-label={title}>
 <defs><clipPath id="atlas-bounds"><rect width={geometry.width} height={geometry.height}/></clipPath></defs><g clipPath="url(#atlas-bounds)"><image href={local?.image??atlas?.global.image} width={geometry.width} height={geometry.height} preserveAspectRatio="none" onLoad={()=>setImageReady(true)} onError={()=>setImageError(true)}/>
 {atlas&&Object.values(atlas.maps).map(m=>{const r=atlasRect(atlas,m);return r&&m.preview?<g key={m.id}><image href={m.preview} {...r} preserveAspectRatio="none"/><rect {...r} fill="none" stroke="#82965b" strokeOpacity=".5" strokeWidth={scale*.7}/></g>:null;})}
 {imageReady&&!imageError&&marker?.inside&&<g transform={`translate(${marker.x} ${marker.y}) scale(${scale})`} className="carto-marker"><circle r="16"/><circle r="3" className="carto-center"/>{marker.angle!==null&&<path d="M0 -20 L8 8 L0 4 L-8 8 Z" transform={`rotate(${marker.angle})`}/>}</g>}</g></svg>
 <div className="map-ruler ruler-x" aria-hidden="true"><b>{atlas?'GX':'X'}</b>{horizontal.filter(t=>t.offset>76&&t.offset<size.w-18).map(t=><span key={t.value} style={{left:t.offset}}>{formatNumber(locale,t.value,6,0)}</span>)}</div>
 <div className="map-ruler ruler-y" aria-hidden="true"><b>{atlas?'GY':'Z'}</b>{vertical.filter(t=>t.offset>27&&t.offset<size.h-12).map(t=><span key={t.value} style={{top:t.offset}}>{formatNumber(locale,t.value,6,0)}</span>)}</div>
 {imageError?<div className="carto-overlay">{t('textureError')}</div>:!imageReady?<div className="carto-overlay">{t('loadingTexture')}</div>:null}</div>
 <div className="carto-readout"><span>{marker?.inside?`X ${fmt(marker.x)} / Y ${fmt(marker.y)}`:t('noMarker')}</span><span>{t('zoom')} {fmt(zoom,1)}× · {follow?t('follow'):t('free')}</span><span>{atlas?t('atlasHint'):t('pixelHint')}</span></div></>;
}
