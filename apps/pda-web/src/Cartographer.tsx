import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Telemetry } from '@zonelink/protocol';
import { worldToPixel, mapHeading, type Point } from '../../../packages/map-engine/src/projection';
import { parseRegistry, viewport, clampZoom, type Registry, type RegionMap } from '../../../packages/map-engine/src/viewport';
import './cartographer.css';

const names: Record<string,string> = {l01_escape:'Cordon',l02_garbage:'Garbage',k00_marsh:'Great Swamps'};
export function Cartographer({telemetry}: {telemetry: Telemetry|null}) {
  const [registry,setRegistry]=useState<Registry|null>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    fetch('/maps/registry.json',{cache:'no-store',signal:controller.signal})
      .then(r=>{if(!r.ok)throw new Error(`HTTP ${r.status}`);return r.json();})
      .then(v=>setRegistry(parseRegistry(v)))
      .catch(e=>{if(!controller.signal.aborted)setError(String(e));});
    return()=>controller.abort();
  },[]);
  const active=telemetry?.state==='active' && telemetry.level && telemetry.position && telemetry.direction ? {level:telemetry.level,position:telemetry.position,direction:telemetry.direction} : null;
  const map=active?registry?.maps[active.level]:undefined;
  return <section className="cartographer" aria-label="Cartographer">
    <div className="carto-title"><div><small>MK.IV // CARTOGRAPHER · PILOT</small><h2>AREA MAP</h2></div><span className="carto-tag">CALIBRATION: CANDIDATE</span></div>
    {error?<p className="carto-message">Registro no disponible: {error}. Ejecuta el extractor y recarga.</p>:!registry?<p className="carto-message">Cargando registro cartográfico…</p>:!active?<p className="carto-message">Sin señal autorizada del PDA. Posición oculta.</p>:!map?<p className="carto-message">Región sin mapa piloto: {active.level}</p>:<MapView key={map.id} map={map} position={active.position} direction={active.direction}/>}
  </section>;
}
function MapView({map,position,direction}:{map:RegionMap;position:[number,number,number];direction:[number,number,number]}){
  const marker=worldToPixel(map,position[0],position[2]);
  const angle=mapHeading(map,direction[0],direction[2]);
  const [size,setSize]=useState({w:800,h:480});
  const [zoom,setZoom]=useState(1),[follow,setFollow]=useState(true),[center,setCenter]=useState<Point>({x:map.width/2,y:map.height/2});
  const [imageError,setImageError]=useState(false),[imageReady,setImageReady]=useState(false);
  const svg=useRef<SVGSVGElement>(null);
  const drag=useRef<{id:number; x:number;y:number;cx:number;cy:number;scale:number}|null>(null);
  const aspect=size.w/size.h;
  const view=viewport(map,aspect,zoom,follow&&marker.inside?marker:center);
  useEffect(()=>{
    const el=svg.current;if(!el)return;
    const observer=new ResizeObserver(([entry])=>{const {width,height}=entry.contentRect;if(width>0&&height>0)setSize({w:width,h:height});});
    observer.observe(el);return()=>observer.disconnect();
  },[]);
  // A native listener is needed for a non-passive wheel event.
  useEffect(()=>{
    const el=svg.current;if(!el)return;
    const wheel=(e:WheelEvent)=>{e.preventDefault();setZoom(z=>clampZoom(z*Math.exp(-Math.max(-250,Math.min(250,e.deltaY))*.002)));};
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
  },[]);
  function pointerDown(e:PointerEvent<SVGSVGElement>){
    if(!e.isPrimary||e.button!==0)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy,scale:view.width/size.w};
    setCenter({x:view.cx,y:view.cy});setFollow(false);
  }
  function pointerMove(e:PointerEvent<SVGSVGElement>){
    const d=drag.current;if(!d||d.id!==e.pointerId)return;
    const c=viewport(map,aspect,zoom,{x:d.cx-(e.clientX-d.x)*d.scale,y:d.cy-(e.clientY-d.y)*d.scale});
    setCenter({x:c.cx,y:c.cy});
  }
  const stop=(e:PointerEvent<SVGSVGElement>)=>{if(drag.current?.id===e.pointerId)drag.current=null;};
  const scale=view.width/size.w;
  const reset=()=>{setCenter({x:map.width/2,y:map.height/2});setZoom(1);setFollow(true);};
  const home=()=>{setFollow(true);setZoom(z=>Math.max(z,2));};
  return <><div className="carto-toolbar"><strong>{names[map.id]??map.id}</strong><span>{map.width} × {map.height}</span><div className="carto-actions">
    <button type="button" onClick={()=>setZoom(z=>clampZoom(z/1.4))} disabled={zoom<=1} aria-label="Alejar">−</button><button type="button" onClick={()=>setZoom(z=>clampZoom(z*1.4))} disabled={zoom>=16} aria-label="Acercar">+</button>
    <button type="button" onClick={home} aria-pressed={follow}>FOLLOW</button><button type="button" onClick={reset}>FIT</button>
  </div></div><div className="carto-stage"><svg ref={svg} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} aria-label={`Mapa de ${names[map.id]??map.id}`}>
    <image href={map.image} width={map.width} height={map.height} onLoad={()=>setImageReady(true)} onError={()=>setImageError(true)} preserveAspectRatio="none"/>
    {imageReady&&!imageError&&marker.inside&&<g transform={`translate(${marker.x} ${marker.y}) scale(${scale})`} className="carto-marker"><circle r="16"/><circle r="3" className="carto-center"/>{angle!==null&&<path d="M0 -20 L8 8 L0 4 L-8 8 Z" transform={`rotate(${angle})`}/>}</g>}
  </svg>{imageError?<div className="carto-overlay">No se pudo cargar la textura.</div>:!imageReady?<div className="carto-overlay">Cargando textura…</div>:!marker.inside?<div className="carto-overlay">Jugador fuera de los límites registrados. Marcador oculto.</div>:null}</div>
  <div className="carto-readout"><span>PX {marker.inside?marker.x.toFixed(2):'—'} / PY {marker.inside?marker.y.toFixed(2):'—'}</span><span>ZOOM {zoom.toFixed(1)}× · {follow?'FOLLOW':'FREE'}</span><span>+Z ↑ / +X → · CANDIDATE</span></div></>;
}
