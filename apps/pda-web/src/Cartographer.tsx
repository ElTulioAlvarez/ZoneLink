import {objectSpotName,nearbySpotsLabel} from '../../../packages/i18n/src/map-spots';
import type {PortraitRegistry} from './Portrait';
import {MapSpotIcon} from './MapSpotIcon';
import {markerVisual,markerDrawPriority} from '../../../packages/map-engine/src/map-icons';
import {regionName} from '../../../packages/i18n/src/game-labels';
import {useEffect,useRef,useState,useMemo,type PointerEvent,type MouseEvent} from 'react';
import type {Telemetry} from '@zonelink/protocol';
import {worldToPixel,pixelToWorld,mapHeading,type Point,type MapGeometry} from '../../../packages/map-engine/src/projection';
import {viewport,clampZoom} from '../../../packages/map-engine/src/viewport';
import {parseAtlas,atlasGeometry,atlasRect,atlasMarker,type Atlas,type AtlasRegion} from '../../../packages/map-engine/src/atlas';
import {rulerTicks} from '../../../packages/map-engine/src/rulers';
import './cartographer.css';
import {parseTextureRegistry,intersectsView,type TextureRegistry,type TextureVariant} from '../../../packages/map-engine/src/textures';
import {useMapTexture} from './MapTexture';
import {useModule} from './Modules';
import {TacticalControls,tacticalLabels,markerName,type Filters} from './Tactical';
import {projectTactical,selectedTarget} from '../../../packages/map-engine/src/tactical';
import type {TacticalData,TacticalMarker} from '../../../packages/protocol/src/modules';
import type {LegacyEncoding} from '../../../packages/protocol/src/comms';
import {translator,formatNumber,type Locale} from '../../../packages/i18n/src/index';
const emptyVariants:TextureVariant[]=[];
const controlsLabels:Record<Locale,string>={en:'Map controls',es:'Controles',pt:'Controles',ru:'Карта: меню',uk:'Мапа: меню'};
type Marker=Point & {inside:boolean;angle:number|null};
export function Cartographer({telemetry,locale,session,commandToken,visible,icons}:{icons:PortraitRegistry;visible:boolean;telemetry:Telemetry|null;locale:Locale;session:number;commandToken:string|null}){
 const t=translator(locale),label=(id:string)=>regionName(id,locale);
 const [atlas,setAtlas]=useState<Atlas|null>(null),[error,setError]=useState(''),[selection,setSelection]=useState<string>('actor');
 const [textures,setTextures]=useState<TextureRegistry>({}),[controls,setControls]=useState(false);
 useEffect(()=>{const c=new AbortController();const atlasRequest=fetch('/maps/atlas/registry.json',{cache:'no-cache',signal:c.signal}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json();});const lodRequest=fetch('/maps/atlas/lod/registry.json',{cache:'no-cache',signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null);Promise.all([atlasRequest,lodRequest]).then(([a,l])=>{if(!c.signal.aborted){setTextures(parseTextureRegistry(l));setAtlas(parseAtlas(a));}}).catch(e=>{if(!c.signal.aborted)setError(String(e));});return()=>c.abort();},[]);
 const active=telemetry?.state==='active'&&telemetry.level&&telemetry.position&&telemetry.direction?{level:telemetry.level,position:telemetry.position,direction:telemetry.direction}:null;
 const refId=active&&visible?telemetry?.modules?.tactical??null:null;
 const tacticalContext=active&&telemetry?.command?.token?`${active.level}|${telemetry.pda}|${telemetry.command.token}`:null;
 const snap=useModule('tactical',refId,session,tacticalContext),tactical=snap?.kind==='tactical'?snap.data:null;
 const [filters,setFilters]=useState<Filters>({area:true,stash:true,task:true,object:true,patrol:true,corpse:true});
 const [encoding,setEncoding]=useState<LegacyEncoding>(()=>{try{return localStorage.getItem('zonelink.gameEncoding')==='windows-1251'?'windows-1251':'windows-1252';}catch{return 'windows-1252';}});
 // Reset explicit remote browsing on loss of authorization.
 useEffect(()=>{if(!active){setSelection('actor');setControls(false);}},[!!active]);
 useEffect(()=>{if(!visible)setControls(false);},[visible]);
 const current=active?atlas?.maps[active.level]:undefined;
 const chosen=selection==='actor'?current:atlas?.maps[selection];
 const global=selection==='atlas';
 const regionOptions=useMemo(()=>atlas?Object.keys(atlas.maps).sort((a,b)=>label(a).localeCompare(label(b),locale)):[],[atlas,locale]);
 let marker:Marker|null=null;
 if(active&&atlas&&current){const [x,,z]=active.position,[dx,,dz]=active.direction;if(global)marker=atlasMarker(atlas,current,x,z,dx,dz);else if(chosen?.id===active.level)marker={...worldToPixel(current,x,z),angle:mapHeading(current,dx,dz)};}
 return <section className="cartographer" aria-label={t('areaMap')}><div className="carto-title"><div><small>MK.VII / {t('fieldTerminal')}</small><h2>{global?t('zoneAtlas'):t('areaMap')}</h2></div><span className="carto-tag">{t('calibration')}</span></div>
 {error?<p className="carto-message">{t('atlasError',{error})}</p>:!atlas?<p className="carto-message">{t('loadingAtlas')}</p>:!active?<p className="carto-message">{t('noSignal')}</p>:<><div className="carto-compact"><select aria-label={t('region')} value={selection} onChange={e=>{setSelection(e.target.value);setControls(false);}}><option value="actor">{t('current',{name:label(active.level)})}</option><option value="atlas">{t('entireZone')}</option>{regionOptions.map(id=><option key={id} value={id}>{label(id)}</option>)}</select><button aria-expanded={controls} aria-controls="map-controls" onClick={()=>setControls(v=>!v)}>{controls?'×':'☰'} {controlsLabels[locale]}</button></div><div id="map-controls" className={`carto-control-panel${controls?' open':''}`}> <div className="carto-nav"><button onClick={()=>setSelection('atlas')} aria-pressed={global}>{t('atlas')}</button><button onClick={()=>setSelection('actor')} aria-pressed={selection==='actor'}>{t('actorFollow')}</button><label>{t('region')} <select value={selection} onChange={e=>setSelection(e.target.value)}><option value="actor">{t('current',{name:label(active.level)})}</option><option value="atlas">{t('entireZone')}</option>{regionOptions.map(id=><option key={id} value={id}>{label(id)}</option>)}</select></label><span>{t('mapCount',{count:Object.keys(atlas.maps).length,missing:Object.keys(atlas.unavailable).length})}</span></div>
 <TacticalControls data={tactical} refId={snap?.ref===refId?refId:null} locale={locale} token={commandToken} filters={filters} setFilters={setFilters} encoding={encoding} setEncoding={v=>{setEncoding(v);try{localStorage.setItem('zonelink.gameEncoding',v);}catch{}}} hasRegion={id=>!!atlas.maps[id]} onRegion={id=>{if(atlas.maps[id]){setSelection(id);setControls(false);}}}/></div>
 {global?<MapView icons={icons} visible={visible} textures={textures} key="atlas" geometry={atlasGeometry(atlas)} title={t('theZone')} locale={locale} marker={marker} tactical={tactical} fullAtlas={atlas} filters={filters} encoding={encoding} actorLevel={active.level} atlas={atlas} onRegion={setSelection} initialFollow={false}/>:chosen?<MapView icons={icons} visible={visible} textures={textures} key={chosen.id+':'+selection} geometry={chosen} title={label(chosen.id)} locale={locale} marker={marker} tactical={tactical} fullAtlas={atlas} filters={filters} encoding={encoding} actorLevel={active.level} local={chosen} initialFollow={selection==='actor'}/>:<p className="carto-message">{t('noTexture',{name:label(active.level)})}</p>}
 </> }</section>;
}
function MapView({geometry,title,marker,atlas,local,onRegion,initialFollow,locale,tactical,fullAtlas,filters,encoding,actorLevel,visible,textures,icons}:{icons:PortraitRegistry;visible:boolean;textures:TextureRegistry;tactical:TacticalData|null;fullAtlas:Atlas;filters:Filters;encoding:LegacyEncoding;actorLevel:string;geometry:MapGeometry;title:string;marker:Marker|null;atlas?:Atlas;local?:AtlasRegion;onRegion?:(id:string)=>void;initialFollow:boolean;locale:Locale}){
 const t=translator(locale),fmt=(v:number,d=2)=>formatNumber(locale,v,d);
 const [size,setSize]=useState({w:800,h:480}),[zoom,setZoom]=useState(1),[follow,setFollow]=useState(initialFollow),[center,setCenter]=useState<Point>({x:geometry.width/2,y:geometry.height/2});

 const svg=useRef<SVGSVGElement>(null),drag=useRef<{id:number;x:number;y:number;cx:number;cy:number;scale:number}|null>(null);
 const aspect=size.w/size.h,view=viewport(geometry,aspect,zoom,follow&&marker?.inside?marker:center),scale=view.width/size.w;
 const source=local?.image??atlas?.global.image??'';
 const texture=useMapTexture(source,textures[source]??emptyVariants,Math.max(geometry.width,geometry.height)/scale,visible);
 const imageReady=!!texture.url,imageError=texture.error;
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
 const [inspected,setInspected]=useState<string|null>(null);
 const keyOf=(m:TacticalMarker)=>`${m.kind}:${m.id}:${m.spot}:${m.task??''}`;
 const projected=useMemo(()=>(tactical?.markers??[]).filter(m=>filters[m.kind==='guider'?'task':m.kind]).flatMap(m=>{const p=projectTactical(m,fullAtlas,local);return p?.inside?[{m,p,key:keyOf(m)}]:[];}),[tactical,filters,fullAtlas,local]);
 const inspectedEntry=projected.find(v=>v.key===inspected),inspectedMarker=inspectedEntry?.m;
 const nearby=inspectedEntry?projected.filter(v=>v.m.level===inspectedEntry.m.level&&Math.hypot(v.p.x-inspectedEntry.p.x,v.p.y-inspectedEntry.p.y)<=scale*markerVisual(inspectedEntry.m,!!atlas,false,false).nearbyRadius):[];
 const target=tactical&&local?.id===actorLevel&&filters.task?selectedTarget(tactical,actorLevel):null;
 const targetPoint=target?projectTactical(target,fullAtlas,local):null;
 const actorWorld=marker?.inside&&local?pixelToWorld(local,marker):null;
 const range=target&&targetPoint?.inside&&actorWorld?Math.hypot(target.position[0]-actorWorld.x,target.position[2]-actorWorld.z):null;
 const selectedId=tactical?.tasks.find(t=>t.selected)?.id;
 const paintOrder=useMemo(()=>[...projected].sort((a,b)=>markerDrawPriority(a.m,!!selectedId&&a.m.task===selectedId,a.key===inspected)-markerDrawPriority(b.m,!!selectedId&&b.m.task===selectedId,b.key===inspected)),[projected,selectedId,inspected]);
 const fit=()=>{setCenter({x:geometry.width/2,y:geometry.height/2});setZoom(1);setFollow(false);};
 return <><div className="carto-toolbar"><strong>{title}</strong><span>{local?`${local.width} × ${local.height}`:`${geometry.width} × ${geometry.height} ${t('logical')}`}</span><div className="carto-actions"><button onClick={()=>setZoom(z=>clampZoom(z/1.4))} disabled={zoom<=1}>−</button><button onClick={()=>setZoom(z=>clampZoom(z*1.4))} disabled={zoom>=16}>+</button><button onClick={()=>{setFollow(true);setZoom(z=>Math.max(z,2));}} disabled={!marker?.inside} aria-pressed={follow}>{t('follow')}</button><button onClick={fit}>{t('fit')}</button></div></div>
 <div className="carto-stage"><svg ref={svg} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onDoubleClick={openRegion} aria-label={title}>
 <defs><clipPath id="atlas-bounds"><rect width={geometry.width} height={geometry.height}/></clipPath></defs><g clipPath="url(#atlas-bounds)">{texture.url&&<image href={texture.url} width={geometry.width} height={geometry.height} preserveAspectRatio="none"/>}
 {visible&&atlas&&Object.values(atlas.maps).map(m=>{const r=atlasRect(atlas,m);return r&&m.preview&&intersectsView(r,view,scale*64)?<g key={m.id}>{Math.max(r.width,r.height)/scale>=72&&<image href={m.preview} {...r} preserveAspectRatio="none"/>}<rect {...r} fill="none" stroke="#82965b" strokeOpacity=".5" strokeWidth={scale*.7}/></g>:null;})}
 {imageReady&&!imageError&&marker?.inside&&targetPoint?.inside&&<line x1={marker.x} y1={marker.y} x2={targetPoint.x} y2={targetPoint.y} stroke="#e4d780" strokeWidth={scale*1.6} strokeDasharray={`${scale*8} ${scale*5}`} opacity=".9" pointerEvents="none"/>}
 {imageReady&&!imageError&&paintOrder.filter(({p})=>p.x>=view.x-scale*24&&p.x<=view.x+view.width+scale*24&&p.y>=view.y-scale*24&&p.y<=view.y+view.height+scale*24).map(({m,p,key})=>{const selected=!!selectedId&&m.task===selectedId;const focused=key===inspected;const {hitRadius}=markerVisual(m,!!atlas,selected,focused);return <g key={key} transform={`translate(${p.x} ${p.y}) scale(${scale})`} className="tactical-marker" onPointerDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();setInspected(key);}}><title>{tactical?markerName(m,tactical,encoding,locale):regionName(m.level,locale)}</title><circle r={hitRadius} fill="transparent" stroke="none"/><MapSpotIcon marker={m} registry={icons} selected={selected} inspected={focused} atlas={!!atlas}/></g>;})}
 {imageReady&&!imageError&&marker?.inside&&<g transform={`translate(${marker.x} ${marker.y}) scale(${scale})`} className="carto-marker"><circle r="16"/><circle r="3" className="carto-center"/>{marker.angle!==null&&<path d="M0 -20 L8 8 L0 4 L-8 8 Z" transform={`rotate(${marker.angle})`}/>}</g>}</g></svg>
 <div className="map-ruler ruler-x" aria-hidden="true"><b>{atlas?'GX':'X'}</b>{horizontal.filter(t=>t.offset>76&&t.offset<size.w-18).map(t=><span key={t.value} style={{left:t.offset}}>{formatNumber(locale,t.value,6,0)}</span>)}</div>
 <div className="map-ruler ruler-y" aria-hidden="true"><b>{atlas?'GY':'Z'}</b>{vertical.filter(t=>t.offset>27&&t.offset<size.h-12).map(t=><span key={t.value} style={{top:t.offset}}>{formatNumber(locale,t.value,6,0)}</span>)}</div>
 {imageError?<div className="carto-overlay">{t('textureError')}</div>:!imageReady?<div className="carto-overlay">{t('loadingTexture')}</div>:null}</div>
 {inspectedMarker&&tactical&&<div className="tactical-inspect"><div className="tactical-inspect-label"><span>{markerName(inspectedMarker,tactical,encoding,locale)} · {regionName(inspectedMarker.level,locale)}</span>{inspectedMarker.kind==='object'&&<small>{objectSpotName(inspectedMarker.spot,locale)}</small>}</div>{nearby.length>1&&<select aria-label={nearbySpotsLabel[locale]} value={inspected??''} onChange={e=>setInspected(e.target.value)}>{nearby.map(v=><option key={v.key} value={v.key}>{v.m.kind==='object'?`${objectSpotName(v.m.spot,locale)} · `:''}{markerName(v.m,tactical,encoding,locale)}</option>)}</select>}<button onClick={()=>setInspected(null)}>×</button></div>}
 <div className="carto-readout"><span>{range!==null?`${tacticalLabels[locale][10]} · ${fmt(range,0)} m`:marker?.inside?`X ${fmt(marker.x)} / Y ${fmt(marker.y)}`:t('noMarker')}</span><span>{t('zoom')} {fmt(zoom,1)}× · {follow?t('follow'):t('free')}</span><span>{targetPoint?.inside?tacticalLabels[locale][15]:atlas?t('atlasHint'):t('pixelHint')}</span></div></>;
}
