import {objectSpotName,nearbySpotsLabel} from '../../../packages/i18n/src/map-spots';
import type {PortraitRegistry} from './Portrait';
import {MapSpotIcon} from './MapSpotIcon';
import {markerVisual,markerDrawPriority} from '../../../packages/map-engine/src/map-icons';
import {regionName,regionNames} from '../../../packages/i18n/src/game-labels';
import {useEffect,useRef,useState,useMemo,type PointerEvent,type MouseEvent} from 'react';
import type {Telemetry} from '@zonelink/protocol';
import {worldToPixel,pixelToWorld,mapHeading,type Point,type MapGeometry} from '../../../packages/map-engine/src/projection';
import {viewport,clampZoom} from '../../../packages/map-engine/src/viewport';
import {parseAtlas,atlasGeometry,atlasRect,atlasMarker,type Atlas,type AtlasRegion} from '../../../packages/map-engine/src/atlas';
import {beginAtlasTap,moveAtlasTap,isAtlasTap,atlasRegionHits,type AtlasTap} from '../../../packages/map-engine/src/atlas-interaction';
import {rulerTicks} from '../../../packages/map-engine/src/rulers';
import './cartographer.css';
import {parseTextureRegistry,intersectsView,type TextureRegistry,type TextureVariant} from '../../../packages/map-engine/src/textures';
import {useMapTexture} from './MapTexture';
import {useModule} from './Modules';
import {TacticalControls,tacticalLabels,markerName,type Filters} from './Tactical';
import {projectTactical} from '../../../packages/map-engine/src/tactical';
import type {TacticalData,TacticalMarker} from '../../../packages/protocol/src/modules';
import type {LegacyEncoding} from '../../../packages/protocol/src/comms';
import {translator,formatNumber,type Locale} from '../../../packages/i18n/src/index';
import {navigationForTask,bearingTo,type Navigation} from '../../../packages/map-engine/src/navigation';
import {WaypointTargetButton} from './WaypointControls';
import {TravelControls} from './TravelControls';
import {travelCandidate} from '../../../packages/map-engine/src/travel';
import {useCommands} from './CommandControls';
import {placementLabels} from './placement-labels';
import {navigationLabels} from '../../../packages/i18n/src/navigation';
const emptyVariants:TextureVariant[]=[];
const controlsLabels:Record<Locale,string>={en:'Map controls',es:'Controles',pt:'Controles',ru:'Карта: меню',uk:'Мапа: меню'};
const atlasTouchLabels:Record<Locale,readonly [string,string,string]>={
 en:['Tap a region · pinch to zoom','Choose region','Cancel'],
 es:['Toca una región · pellizca para ampliar','Elegir región','Cancelar'],
 pt:['Toque numa região · pince para ampliar','Escolher região','Cancelar'],
 ru:['Коснитесь региона · масштаб двумя пальцами','Выбрать регион','Отмена'],
 uk:['Торкніться регіону · масштаб двома пальцями','Вибрати регіон','Скасувати']
};
type Marker=Point & {inside:boolean;angle:number|null};
export function Cartographer({telemetry,locale,session,commandToken,visible,icons}:{icons:PortraitRegistry;visible:boolean;telemetry:Telemetry|null;locale:Locale;session:number;commandToken:string|null}){
 const t=translator(locale),label=(id:string)=>regionName(id,locale);
 const [atlas,setAtlas]=useState<Atlas|null>(null),[error,setError]=useState(''),[selection,setSelection]=useState<string>('actor');
 const [textures,setTextures]=useState<TextureRegistry>({}),[controls,setControls]=useState(false);
 useEffect(()=>{const c=new AbortController();const atlasRequest=fetch('/maps/atlas/registry.json',{cache:'no-cache',signal:c.signal}).then(r=>{if(!r.ok)throw Error(`HTTP ${r.status}`);return r.json();});const lodRequest=fetch('/maps/atlas/lod/registry.json',{cache:'no-cache',signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null);Promise.all([atlasRequest,lodRequest]).then(([a,l])=>{if(!c.signal.aborted){setTextures(parseTextureRegistry(l));setAtlas(parseAtlas(a));}}).catch(e=>{if(!c.signal.aborted)setError(String(e));});return()=>c.abort();},[]);
 const active=telemetry?.state==='active'&&telemetry.level&&telemetry.position&&telemetry.direction?{level:telemetry.level,position:telemetry.position,direction:telemetry.direction}:null;
 const refId=active&&visible?telemetry?.modules?.tactical??null:null;
 // ORIGIN05A-HF1: display continuity must not require command access.
 const tacticalContext=active&&telemetry
  ? JSON.stringify([
      active.level,
      telemetry.pda,
      telemetry.commsContext?.timeline??null,
      telemetry.command?.scope??telemetry.command?.token??null
    ])
  : null;
 const snap=useModule('tactical',refId,session,tacticalContext),tactical=snap?.kind==='tactical'?snap.data:null;
 const [filters,setFilters]=useState<Filters>({area:true,stash:true,task:true,object:true,patrol:true,corpse:true});
 const [encoding,setEncoding]=useState<LegacyEncoding>(()=>{try{return localStorage.getItem('zonelink.gameEncoding')==='windows-1251'?'windows-1251':'windows-1252';}catch{return 'windows-1252';}});
 // Reset explicit remote browsing on loss of authorization.
 useEffect(()=>{if(!active){setSelection('actor');setControls(false);}},[!!active]);
 useEffect(()=>{if(!visible)setControls(false);},[visible]);
 const navigation=useMemo(()=>tactical?.tasks.some(t=>t.selected)&&active&&filters.task?navigationForTask(tactical,active.level,active.position,regionNames,encoding):null,[tactical,active?.level,active?.position,filters.task,encoding]);
 const current=active?atlas?.maps[active.level]:undefined;
 const chosen=selection==='actor'?current:atlas?.maps[selection];
 const global=selection==='atlas';
 const regionOptions=useMemo(()=>atlas?Object.keys(atlas.maps).sort((a,b)=>label(a).localeCompare(label(b),locale)):[],[atlas,locale]);
 let marker:Marker|null=null;
 if(active&&atlas&&current){const [x,,z]=active.position,[dx,,dz]=active.direction;if(global)marker=atlasMarker(atlas,current,x,z,dx,dz);else if(chosen?.id===active.level)marker={...worldToPixel(current,x,z),angle:mapHeading(current,dx,dz)};}
 return <section className="cartographer" aria-label={t('areaMap')}><div className="carto-title"><div><small>MK.IX / {t('fieldTerminal')}</small><h2>{global?t('zoneAtlas'):t('areaMap')}</h2></div><span className="carto-tag">{t('calibration')}</span></div>
 {error?<p className="carto-message">{t('atlasError',{error})}</p>:!atlas?<p className="carto-message">{t('loadingAtlas')}</p>:!active?<p className="carto-message">{t('noSignal')}</p>:<><div className="carto-compact"><select aria-label={t('region')} value={selection} onChange={e=>{setSelection(e.target.value);setControls(false);}}><option value="actor">{t('current',{name:label(active.level)})}</option><option value="atlas">{t('entireZone')}</option>{regionOptions.map(id=><option key={id} value={id}>{label(id)}</option>)}</select><button aria-expanded={controls} aria-controls="map-controls" onClick={()=>setControls(v=>!v)}>{controls?'×':'☰'} {controlsLabels[locale]}</button></div><div id="map-controls" className={`carto-control-panel${controls?' open':''}`}> <div className="carto-nav"><button onClick={()=>{setSelection('atlas');setControls(false);}} aria-pressed={global}>{t('atlas')}</button><button onClick={()=>{setSelection('actor');setControls(false);}} aria-pressed={selection==='actor'}>{t('actorFollow')}</button><label>{t('region')} <select value={selection} onChange={e=>setSelection(e.target.value)}><option value="actor">{t('current',{name:label(active.level)})}</option><option value="atlas">{t('entireZone')}</option>{regionOptions.map(id=><option key={id} value={id}>{label(id)}</option>)}</select></label><span>{t('mapCount',{count:Object.keys(atlas.maps).length,missing:Object.keys(atlas.unavailable).length})}</span></div>
 <TacticalControls data={tactical} refId={snap?.ref===refId?refId:null} locale={locale} token={commandToken} filters={filters} setFilters={setFilters} encoding={encoding} setEncoding={v=>{setEncoding(v);try{localStorage.setItem('zonelink.gameEncoding',v);}catch{}}} hasRegion={id=>!!atlas.maps[id]} onRegion={id=>{if(atlas.maps[id]){setSelection(id);setControls(false);}}}/></div>
 {global?<MapView commandToken={commandToken} tacticalRef={snap?.ref===refId?refId:null} icons={icons} visible={visible} textures={textures} key="atlas" geometry={atlasGeometry(atlas)} title={t('theZone')} locale={locale} marker={marker} tactical={tactical} fullAtlas={atlas} filters={filters} encoding={encoding} navigation={navigation} actorPosition={active.position} actorDirection={active.direction} actorLevel={active.level} atlas={atlas} onRegion={id=>{setSelection(id);setControls(false);}} initialFollow={false}/>:chosen?<MapView commandToken={commandToken} tacticalRef={snap?.ref===refId?refId:null} icons={icons} visible={visible} textures={textures} key={chosen.id+':'+selection} geometry={chosen} title={label(chosen.id)} locale={locale} marker={marker} tactical={tactical} fullAtlas={atlas} filters={filters} encoding={encoding} navigation={navigation} actorPosition={active.position} actorDirection={active.direction} actorLevel={active.level} local={chosen} initialFollow={selection==='actor'}/>:<p className="carto-message">{t('noTexture',{name:label(active.level)})}</p>}
 </> }</section>;
}
function MapView({commandToken,tacticalRef,geometry,title,marker,atlas,local,onRegion,initialFollow,locale,tactical,fullAtlas,filters,encoding,actorLevel,visible,textures,icons,navigation,actorPosition,actorDirection}:{commandToken:string|null;tacticalRef:string|null;navigation:Navigation|null;actorPosition:readonly [number,number,number];actorDirection:readonly [number,number,number];icons:PortraitRegistry;visible:boolean;textures:TextureRegistry;tactical:TacticalData|null;fullAtlas:Atlas;filters:Filters;encoding:LegacyEncoding;actorLevel:string;geometry:MapGeometry;title:string;marker:Marker|null;atlas?:Atlas;local?:AtlasRegion;onRegion?:(id:string)=>void;initialFollow:boolean;locale:Locale}){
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
 const atlasTap=useRef<AtlasTap|null>(null),[atlasChoices,setAtlasChoices]=useState<string[]>([]);
 const points=useRef(new Map<number,Point>()),pinch=useRef<{distance:number;zoom:number;anchor:Point}|null>(null);
 useEffect(()=>{const el=svg.current;if(!el)return;const o=new ResizeObserver(([e])=>{if(e.contentRect.width>0&&e.contentRect.height>0)setSize({w:e.contentRect.width,h:e.contentRect.height});});o.observe(el);return()=>o.disconnect();},[]);
 useEffect(()=>{const el=svg.current;if(!el)return;const wheel=(e:WheelEvent)=>{e.preventDefault();setZoom(z=>clampZoom(z*Math.exp(-Math.max(-250,Math.min(250,e.deltaY))*.002)));};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);},[]);
 function down(e:PointerEvent<SVGSVGElement>){
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(atlas&&(e.pointerType!=='mouse'||atlasTap.current)){
   if(e.pointerType!=='mouse')e.preventDefault();
   atlasTap.current=beginAtlasTap(atlasTap.current,e.pointerId,{x:e.clientX,y:e.clientY},points.current.size);
  }
  if(placing){if(tap.current)tap.current.cancelled=true;else if(points.current.size===0)tap.current={id:e.pointerId,x:e.clientX,y:e.clientY,cancelled:false};}
  const r=e.currentTarget.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top};
  e.currentTarget.setPointerCapture(e.pointerId);points.current.set(e.pointerId,p);
  setCenter({x:view.cx,y:view.cy});setFollow(false);
  if(points.current.size===2){const [p1,p2]=[...points.current.values()];const distance=Math.hypot(p1.x-p2.x,p1.y-p2.y);pinch.current={distance:Math.max(distance,1),zoom,anchor:{x:view.x+(p1.x+p2.x)/2*scale,y:view.y+(p1.y+p2.y)/2*scale}};drag.current=null;}
  else if(points.current.size===1)drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy,scale};
 }
 function move(e:PointerEvent<SVGSVGElement>){
  if(atlas)atlasTap.current=moveAtlasTap(atlasTap.current,e.pointerId,{x:e.clientX,y:e.clientY});
  if(tap.current?.id===e.pointerId&&Math.hypot(e.clientX-tap.current.x,e.clientY-tap.current.y)>8)tap.current.cancelled=true;
  if(!points.current.has(e.pointerId))return;const r=e.currentTarget.getBoundingClientRect();points.current.set(e.pointerId,{x:e.clientX-r.left,y:e.clientY-r.top});
  const gesture=pinch.current;
  if(gesture&&points.current.size===2){const [p1,p2]=[...points.current.values()];const z=clampZoom(gesture.zoom*Math.hypot(p1.x-p2.x,p1.y-p2.y)/gesture.distance);const v=viewport(geometry,aspect,z,center),s=v.width/size.w;setZoom(z);setCenter({x:gesture.anchor.x-((p1.x+p2.x)/2-size.w/2)*s,y:gesture.anchor.y-((p1.y+p2.y)/2-size.h/2)*s});return;}
  const d=drag.current;if(!d||d.id!==e.pointerId)return;const c=viewport(geometry,aspect,zoom,{x:d.cx-(e.clientX-d.x)*d.scale,y:d.cy-(e.clientY-d.y)*d.scale});setCenter({x:c.cx,y:c.cy});
 }
 function stop(e:PointerEvent<SVGSVGElement>){
  // Transferring implicit capture from a child marker to the SVG bubbles a lost-capture event.
  if(e.type==='lostpointercapture'&&e.target!==e.currentTarget)return;
  if(atlas&&atlasTap.current?.id===e.pointerId){
   const a=atlasTap.current;atlasTap.current=null;
   if(isAtlasTap(a,e.pointerId,{x:e.clientX,y:e.clientY},points.current.size,e.type==='pointerup'))selectAtlasRegion(e.clientX,e.clientY,true);
  }
  if(tap.current?.id===e.pointerId){const a=tap.current;tap.current=null;if(e.type==='pointerup'&&!a.cancelled&&points.current.size===1&&Math.hypot(e.clientX-a.x,e.clientY-a.y)<=8)choosePoint(e.clientX,e.clientY);}points.current.delete(e.pointerId);if(drag.current?.id===e.pointerId)drag.current=null;if(points.current.size<2)pinch.current=null;}
 function selectAtlasRegion(clientX:number,clientY:number,allowChoice:boolean){
  if(!atlas||!onRegion)return;
  const matrix=svg.current?.getScreenCTM();if(!matrix)return;
  const p=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());
  const hits=atlasRegionHits(atlas,p);
  if(hits.length===1){setAtlasChoices([]);onRegion(hits[0]);}
  else if(allowChoice)setAtlasChoices(hits);
 }
 function openRegion(e:MouseEvent<SVGSVGElement>){selectAtlasRegion(e.clientX,e.clientY,false); }
 const placementCmd=useCommands(commandToken,locale),pl=placementLabels[locale];
 const [placing,setPlacing]=useState(false),[draft,setDraft]=useState<Point|null>(null);
 const tap=useRef<{id:number;x:number;y:number;cancelled:boolean}|null>(null);
 const canPlace=!!local&&!!tactical?.waypoint?.freePlacement&&!!commandToken&&visible;
 useEffect(()=>{setPlacing(false);setDraft(null);tap.current=null;},[commandToken,actorLevel,local?.id,visible,canPlace]);
 function choosePoint(clientX:number,clientY:number){
  if(!canPlace||!imageReady||imageError||placementCmd.pending)return;
  const matrix=svg.current?.getScreenCTM();if(!matrix)return;
  const p=new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse());
  if(p.x<0||p.y<0||p.x>geometry.width||p.y>geometry.height)return;
  setDraft({x:p.x,y:p.y});setPlacing(false);
 }
 const [inspected,setInspected]=useState<string|null>(null);
 const keyOf=(m:TacticalMarker)=>`${m.kind}:${m.id}:${m.spot}:${m.task??''}`;
 const projected=useMemo(()=>(tactical?.markers??[]).filter(m=>filters[m.kind==='guider'?'task':m.kind]).flatMap(m=>{const p=projectTactical(m,fullAtlas,local);return p?.inside?[{m,p,key:keyOf(m)}]:[];}),[tactical,filters,fullAtlas,local]);
 const inspectedEntry=projected.find(v=>v.key===inspected),inspectedMarker=inspectedEntry?.m;
 const travelChoices=useMemo(()=>local&&tactical?tactical.markers.filter(m=>m.level===local.id&&travelCandidate(m,tactical.travelMode)).map(m=>({marker:m,label:markerName(m,tactical,encoding,locale)})).sort((a,b)=>a.label.localeCompare(b.label,locale)):[],[local,tactical,encoding,locale]);
 const nearby=inspectedEntry?projected.filter(v=>v.m.level===inspectedEntry.m.level&&Math.hypot(v.p.x-inspectedEntry.p.x,v.p.y-inspectedEntry.p.y)<=scale*markerVisual(inspectedEntry.m,!!atlas,false,false).nearbyRadius):[];
 const leg=navigation?.leg;
 const target=local?.id===actorLevel?leg?.target??null:null;
 const targetPoint=target?projectTactical(target,fullAtlas,local):null;
 const bearing=leg?bearingTo(actorPosition,actorDirection,leg.target.position):null;
 const navLabels=navigationLabels[locale];
 const selectedId=tactical?.tasks.find(t=>t.selected)?.id;
 const paintOrder=useMemo(()=>[...projected].sort((a,b)=>markerDrawPriority(a.m,!!selectedId&&a.m.task===selectedId,a.key===inspected)-markerDrawPriority(b.m,!!selectedId&&b.m.task===selectedId,b.key===inspected)),[projected,selectedId,inspected]);
 const fit=()=>{setCenter({x:geometry.width/2,y:geometry.height/2});setZoom(1);setFollow(false);};
 return <><div className="carto-toolbar"><strong>{title}{atlas&&<small className="atlas-touch-hint">{atlasTouchLabels[locale][0]}</small>}</strong><span>{local?`${local.width} × ${local.height}`:`${geometry.width} × ${geometry.height} ${t('logical')}`}</span><div className="carto-actions">{canPlace&&<button aria-pressed={placing} disabled={placementCmd.pending} onClick={()=>{setDraft(null);setPlacing(v=>!v);}}>{placing?pl[1]:pl[0]}</button>}<button onClick={()=>setZoom(z=>clampZoom(z/1.4))} disabled={zoom<=1}>−</button><button onClick={()=>setZoom(z=>clampZoom(z*1.4))} disabled={zoom>=16}>+</button><button onClick={()=>{setFollow(true);setZoom(z=>Math.max(z,2));}} disabled={!marker?.inside} aria-pressed={follow}>{t('follow')}</button><button onClick={fit}>{t('fit')}</button></div></div>
 <div className={`carto-stage${atlas?' atlas-stage':''}`}><svg ref={svg} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onDoubleClick={openRegion} onContextMenu={e=>{if(canPlace){e.preventDefault();choosePoint(e.clientX,e.clientY);}}} aria-label={title}>
 <defs><clipPath id="atlas-bounds"><rect width={geometry.width} height={geometry.height}/></clipPath></defs><g clipPath="url(#atlas-bounds)">{texture.url&&<image href={texture.url} width={geometry.width} height={geometry.height} preserveAspectRatio="none"/>}
 {visible&&atlas&&Object.values(atlas.maps).map(m=>{const r=atlasRect(atlas,m);return r&&m.preview&&intersectsView(r,view,scale*64)?<g key={m.id}>{Math.max(r.width,r.height)/scale>=72&&<image href={m.preview} {...r} preserveAspectRatio="none"/>}<rect {...r} fill="none" stroke="#82965b" strokeOpacity=".5" strokeWidth={scale*.7}/></g>:null;})}
 {imageReady&&!imageError&&marker?.inside&&targetPoint?.inside&&<line x1={marker.x} y1={marker.y} x2={targetPoint.x} y2={targetPoint.y} stroke="#e4d780" strokeWidth={scale*1.6} strokeDasharray={`${scale*8} ${scale*5}`} opacity=".9" pointerEvents="none"/>}
 {imageReady&&!imageError&&paintOrder.filter(({p})=>p.x>=view.x-scale*24&&p.x<=view.x+view.width+scale*24&&p.y>=view.y-scale*24&&p.y<=view.y+view.height+scale*24).map(({m,p,key})=>{const selected=!!selectedId&&m.task===selectedId;const focused=key===inspected;const {hitRadius}=markerVisual(m,!!atlas,selected,focused);return <g key={key} transform={`translate(${p.x} ${p.y}) scale(${scale})`} className="tactical-marker" onPointerDown={e=>{if(!atlas||e.pointerType==='mouse')e.stopPropagation();}} onDoubleClick={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();if(atlas&&'pointerType' in e.nativeEvent&&e.nativeEvent.pointerType&&e.nativeEvent.pointerType!=='mouse')return;setInspected(key);}}><title>{tactical?markerName(m,tactical,encoding,locale):regionName(m.level,locale)}</title><circle r={hitRadius} fill="transparent" stroke="none"/><MapSpotIcon marker={m} registry={icons} selected={selected} inspected={focused} atlas={!!atlas}/></g>;})}
 {draft&&canPlace&&<g transform={`translate(${draft.x} ${draft.y}) scale(${scale})`} pointerEvents="none"><circle r="13" stroke="#e4d780" fill="#10160e" fillOpacity=".65" strokeDasharray="3 2"/><path d="M-19 0H-7M7 0H19M0 -19V-7M0 7V19" stroke="#e4d780" strokeWidth="1.5"/></g>}
 {imageReady&&!imageError&&marker?.inside&&<g transform={`translate(${marker.x} ${marker.y}) scale(${scale})`} className="carto-marker"><circle r="16"/><circle r="3" className="carto-center"/>{marker.angle!==null&&<path d="M0 -20 L8 8 L0 4 L-8 8 Z" transform={`rotate(${marker.angle})`}/>}</g>}</g></svg>
 <div className="map-ruler ruler-x" aria-hidden="true"><b>{atlas?'GX':'X'}</b>{horizontal.filter(t=>t.offset>76&&t.offset<size.w-18).map(t=><span key={t.value} style={{left:t.offset}}>{formatNumber(locale,t.value,6,0)}</span>)}</div>
 <div className="map-ruler ruler-y" aria-hidden="true"><b>{atlas?'GY':'Z'}</b>{vertical.filter(t=>t.offset>27&&t.offset<size.h-12).map(t=><span key={t.value} style={{top:t.offset}}>{formatNumber(locale,t.value,6,0)}</span>)}</div>
 {imageError?<div className="carto-overlay">{t('textureError')}</div>:!imageReady?<div className="carto-overlay">{t('loadingTexture')}</div>:null}{local&&tactical&&visible&&<div className="travel-mobile-dock"><TravelControls mode={tactical.travelMode} choices={travelChoices} token={commandToken} revision={tacticalRef} locale={locale} encoding={encoding} actorLevel={actorLevel} visible={visible}/></div>}</div>
 {atlas&&atlasChoices.length>1&&<div className="tactical-inspect atlas-region-choice"><label>{atlasTouchLabels[locale][1]} <select aria-label={atlasTouchLabels[locale][1]} value="" onChange={e=>{const id=e.target.value;if(atlasChoices.includes(id))onRegion?.(id);}}><option value="" disabled>—</option>{atlasChoices.map(id=><option key={id} value={id}>{regionName(id,locale)}</option>)}</select></label><button onClick={()=>setAtlasChoices([])}>{atlasTouchLabels[locale][2]}</button></div>}
 {canPlace&&(placing||draft||placementCmd.message)&&<div className="tactical-inspect waypoint-placement"><div className="tactical-inspect-label"><span>{draft?`${pl[2]} · ${title}`:placing?pl[3]:placementCmd.message}</span>{draft&&<small>X {fmt(pixelToWorld(geometry,draft).x)} · Z {fmt(pixelToWorld(geometry,draft).z)}{local?.id!==actorLevel?` · ${pl[4]}`:''}</small>}</div>{draft&&<><button disabled={!tacticalRef||placementCmd.pending} onClick={()=>{if(!tacticalRef||!local||!draft)return;if(tactical?.waypoint?.target!=null&&!window.confirm(pl[5]))return;const pos=pixelToWorld(geometry,draft);setDraft(null);void placementCmd.send('waypoint.place',{revision:tacticalRef,level:local.id,...pos});}}>{pl[6]}</button><button onClick={()=>setDraft(null)}>{pl[1]}</button></>}<span role="status">{draft||placing?placementCmd.message:''}</span></div>}
 {inspectedMarker&&tactical&&<div className="tactical-inspect"><div className="tactical-inspect-label"><span>{markerName(inspectedMarker,tactical,encoding,locale)} · {regionName(inspectedMarker.level,locale)}</span>{inspectedMarker.kind==='object'&&<small>{objectSpotName(inspectedMarker.spot,locale)}</small>}</div>{nearby.length>1&&<select aria-label={nearbySpotsLabel[locale]} value={inspected??''} onChange={e=>setInspected(e.target.value)}>{nearby.map(v=><option key={v.key} value={v.key}>{v.m.kind==='object'?`${objectSpotName(v.m.spot,locale)} · `:''}{markerName(v.m,tactical,encoding,locale)}</option>)}</select>}<WaypointTargetButton marker={inspectedMarker} data={tactical} token={commandToken} revision={tacticalRef} actorLevel={actorLevel} locale={locale}/><TravelControls key={`${inspectedMarker.id}:${inspectedMarker.level}:${inspectedMarker.spot}`} marker={inspectedMarker} mode={tactical.travelMode} token={commandToken} revision={tacticalRef} locale={locale} encoding={encoding} actorLevel={actorLevel} visible={visible}/><button onClick={()=>setInspected(null)}>×</button></div>}
 {navigation&&<div className="carto-navigation" aria-label={navLabels[0]}>
 {bearing&&leg?<><span className="nav-arrow" aria-hidden="true" style={{transform:`rotate(${bearing.relative??0}deg)`}}>{bearing.relative===null?'•':'↑'}</span><div className="nav-summary"><strong>{navLabels[leg.mode==='objective'?0:leg.mode==='guider'?1:2]} · {tactical?markerName(leg.target,tactical,encoding,locale):regionName(leg.target.level,locale)}</strong>{leg.mode==='transition'&&<small title={leg.regions.map(id=>regionName(id,locale)).join(' → ')}>{leg.regions.map(id=>regionName(id,locale)).join(' → ')} · {navLabels[7]}</small>}</div><span title={navLabels[5]}>{fmt(bearing.distance,0)} m</span><span title={navLabels[6]}>{bearing.relative===null?(bearing.distance<1e-6?navLabels[8]:'—'):`${fmt(Math.abs(bearing.relative),0)}° ${bearing.relative<0?'←':bearing.relative>0?'→':'↑'}`}</span></>:<span>{navigation.destination?`${navLabels[3]} · ${regionName(navigation.destination,locale)}`:navLabels[4]}</span>}
 </div>}
 <div className="carto-readout"><span>{marker?.inside?`X ${fmt(marker.x)} / Y ${fmt(marker.y)}`:t('noMarker')}</span><span>{t('zoom')} {fmt(zoom,1)}× · {follow?t('follow'):t('free')}</span><span>{targetPoint?.inside?tacticalLabels[locale][15]:atlas?t('atlasHint'):t('pixelHint')}</span></div></>;
}
