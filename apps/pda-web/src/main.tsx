import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { isLiveMessage, type LiveMessage } from '@zonelink/protocol';
import './style.css';
import { Cartographer } from './Cartographer';
function App(){
  const [data,setData]=useState<LiveMessage|null>(null),[connected,setConnected]=useState(false);
  useEffect(()=>{
    let stopped=false, ws:WebSocket|undefined, timer:number|undefined, watchdog:number|undefined, retry=500;
    const arm=()=>{clearTimeout(watchdog);watchdog=window.setTimeout(()=>{setData(null);ws?.close();},3500);};
    const connect=()=>{
      if(stopped)return;
      const u=new URL('/ws',location.href);u.protocol=location.protocol==='https:'?'wss:':'ws:';
      ws=new WebSocket(u);arm();
      ws.onopen=()=>{if(stopped)return;setConnected(true);retry=500;arm();};
      ws.onmessage=e=>{if(stopped)return;try{const v:unknown=JSON.parse(e.data);if(isLiveMessage(v)){setData(v);arm();}}catch{/* invalid message ignored */}};
      ws.onerror=()=>ws?.close();
      ws.onclose=()=>{clearTimeout(watchdog);if(stopped)return;setConnected(false);setData(null);timer=window.setTimeout(connect,retry);retry=Math.min(retry*2,5000);};
    };connect();return()=>{stopped=true;clearTimeout(timer);clearTimeout(watchdog);ws?.close();};
  },[]);
  const s=connected?data?.status:undefined,t=s?.link==='online'?s.telemetry:null,active=t?.state==='active';
  const angle=active&&t.direction?(Math.atan2(t.direction[0],t.direction[2])*180/Math.PI+360)%360:null;
  const fmt=(v:number|null|undefined)=>v==null?'—':v.toFixed(5);
  const clock=active&&t.hour!==null&&t.minute!==null?`${String(t.hour).padStart(2,'0')}:${String(t.minute).padStart(2,'0')}`:'—';
  const charge=t?.charge==null?null:t.charge*100;
  return <main><header><small>ORANGUTANS ENGINEERING DIVISION // MK.IV</small><h1>ZONE//LINK</h1><div className="sub">CARTOGRAPHER / ENGINE TELEMETRY <span className={s?.link==='online'?'ok':'warn'}>{!connected?'WS OFFLINE':(s?.link??'waiting').toUpperCase()}</span></div></header><Cartographer telemetry={t??null}/><section className="layout"><article className="radar"><h2>ORIENTACIÓN DEL MOTOR</h2><svg viewBox="0 0 200 200" aria-label="Orientación relativa a los ejes del motor"><circle cx="100" cy="100" r="78"/><circle cx="100" cy="100" r="60" strokeDasharray="2 5"/>{Array.from({length:36},(_,i)=><line key={i} x1="100" y1="22" x2="100" y2={i%3===0?31:26} transform={`rotate(${i*10} 100 100)`}/>)}<text x="100" y="16">+Z</text><text x="190" y="104">+X</text><text x="100" y="195">−Z</text><text x="10" y="104">−X</text>{angle!==null&&<g transform={`rotate(${angle} 100 100)`}><path className="needle" d="M100 35 L114 126 L100 112 L86 126 Z"/></g>}</svg><strong>{angle===null?'—':`${angle.toFixed(1)}°`}</strong><small>Referencia de ejes; norte cartográfico sin calibrar.</small></article><article><h2>SECTOR / ACTOR</h2><h3>{active?t.level:'SIN POSICIÓN'}</h3><dl>{['X','Y','Z'].map((axis,i)=><div key={axis}><dt>{axis}</dt><dd>{active?fmt(t.position?.[i]):'—'}</dd></div>)}</dl><h2>DISPOSITIVO</h2><p>{t?.pda??'—'} <span className="muted">{t?.state??'—'}</span></p><div className="battery"><div style={{width:`${charge??0}%`}}/></div><strong>{charge===null?'—':`${charge.toFixed(2)} %`}</strong></article></section><section className="metrics">{[['GAME CLOCK',clock],['SAMPLE RATE',s?.link==='online'&&data?.sampleHz!=null?`${data.sampleHz.toFixed(2)} Hz`:'—'],['SEQUENCE',t?.seq??'—'],['SAMPLE AGE',s?.ageMs==null?'—':`${s.ageMs} ms`],['SESSION (BRIDGE)',data?.session??'—']].map(([k,v])=><article key={k}><h2>{k}</h2><strong>{v}</strong></article>)}</section><footer>READ-ONLY // LOCALHOST // 0.0.4 PILOT · No se muestran coordenadas obsoletas.</footer></main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
