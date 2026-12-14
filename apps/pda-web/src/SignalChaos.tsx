import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type {Locale} from '../../../packages/i18n/src/index';
import type {SignalMode} from '../../../packages/protocol/src/signal';
import {chaosActive,scrambledIndices} from './signal-chaos';
import './signal-chaos.css';
import {transition,intensity,burst,type Envelope} from './signal-envelope';

type Mode=SignalMode|'recovery';
const labels:Record<Locale,string[]>={
 en:['Receiver overloaded','Shelter until the disturbance passes','Radio static: ON','Radio static: OFF','Audio unavailable'],
 es:['RECEPTOR SATURADO','Permanece en refugio hasta que termine el fenómeno','Ruido de radio: SÍ','Ruido de radio: NO','Audio no disponible'],
 pt:['Receptor saturado','Permaneça no abrigo até o fenômeno passar','Ruído de rádio: SIM','Ruído de rádio: NÃO','Áudio indisponível'],
 ru:['ПЕРЕГРУЗКА ПРИЁМНИКА','Оставайтесь в укрытии до конца явления','Радиошум: ВКЛ','Радиошум: ВЫКЛ','Звук недоступен'],
 uk:['ПЕРЕВАНТАЖЕННЯ ПРИЙМАЧА','Залишайтеся в укритті до кінця явища','Радіошум: УВІМК','Радіошум: ВИМК','Звук недоступний']
};
export function useSignalChaos(mode:Mode,enabled:boolean,journal:boolean,size:number,context:string|null){
 const rootRef=useRef<HTMLElement>(null),env=useRef<Envelope|null>(null);
 const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [order,setOrder]=useState<number[]>([]);
 const active=chaosActive(mode,enabled,journal);
 const visible=enabled&&!journal&&context!==null&&(active||mode==='recovery'||mode.endsWith('-warning'));
 const locked=visible&&(active||mode==='recovery')&&!reduced;
 useEffect(()=>{const q=window.matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(q.matches);q.addEventListener('change',change);change();return()=>q.removeEventListener('change',change);},[]);
 // Local presentation clock; no extra React commits per telemetry frame.
 useLayoutEffect(()=>{
  const root=rootRef.current;if(!root)return;
  env.current=transition(env.current,mode,context,performance.now());
  if(!visible){delete root.dataset.deiPhase;delete root.dataset.deiKind;setOrder([]);return;}
  if(mode!=='recovery')root.dataset.deiKind=mode==='psi-warning'?'psi':mode==='emission-warning'?'emission':mode;
  setOrder([]);
  let timer:number,stopped=false,nextScramble=performance.now()+5000;
  const tick=()=>{
   if(stopped)return;
   const now=performance.now(),n=intensity(env.current!,now),b=burst(n);
   const motion=locked&&!reduced?b:burst(0);
   const phase=mode==='recovery'?'recovery':mode.endsWith('-warning')?'warning':n<.4?'ramp':n<.76?'unstable':'saturated';
   root.dataset.deiPhase=phase;
   const vars:Record<string,string>={
    '--dei-level':String(n),'--dei-x':`${motion.x}px`,'--dei-y':`${motion.y}px`,'--dei-skew':`${motion.skew}deg`,
    '--dei-blur':`${motion.blur}px`,'--dei-hue':`${motion.hue}deg`,'--dei-band':`${motion.band}%`,
    '--dei-noise-x':`${motion.noiseX}px`,'--dei-noise-y':`${motion.noiseY}px`,
    '--dei-noise':String(.05+.46*n),'--dei-ghost':String(.08+.19*n),
    '--dei-dim':String(1-.32*n),'--dei-contrast':String(1-.22*n)
   };
   for(const [k,v] of Object.entries(vars))root.style.setProperty(k,v);
   root.querySelector('[data-dei-tear]')?.setAttribute('scale',String(motion.tear));
   root.querySelector('[data-dei-ghost]')?.setAttribute('dx',String(motion.ghost));
   root.querySelector('[data-dei-ghost2]')?.setAttribute('dx',String(-motion.ghost*.7));
   root.querySelectorAll('[data-dei-alpha]').forEach(el=>el.setAttribute('slope',String(.19*motion.strength)));
   if(active&&locked&&n>.6&&now>=nextScramble){setOrder(scrambledIndices(size));nextScramble=now+1200+Math.random()*1800;}
   timer=window.setTimeout(tick,reduced?500:b.delay);
  };
  tick();return()=>{stopped=true;window.clearTimeout(timer);};
 },[mode,context,visible,active,locked,reduced,size]);
 // While the display is deliberately corrupted, withhold game-facing controls.
 useLayoutEffect(()=>{
  const root=rootRef.current;if(!locked||!root)return;
  const original=new Map<HTMLElement,boolean>();
  const lock=()=>{for(const child of Array.from(root.children)){
   if(!(child instanceof HTMLElement)||!child.matches('.pda-tabs,.compact-tabs,.map-slot,.mirror-panel,.zl-comms-toast'))continue;
   if(!original.has(child))original.set(child,child.inert);child.inert=true;
  }};
  lock();const observer=new MutationObserver(lock);observer.observe(root,{childList:true});
  return()=>{observer.disconnect();for(const [el,value] of original)el.inert=value;};
 },[locked]);
 return {rootRef,locked,visible,order:active&&locked?order:[]};
}
export function SignalChaosOverlay({active,locale}:{active:boolean;locale:Locale}){
 if(!active)return null;
 const l=labels[locale];return <div className="zl-chaos-overlay" aria-hidden="true">
  <svg className="zl-dei-filter" width="0" height="0" focusable="false"><defs><filter id="zl-dei-tear" x="-8%" y="-5%" width="116%" height="110%" colorInterpolationFilters="sRGB">
   <feTurbulence type="fractalNoise" baseFrequency="0.001 0.075" numOctaves="1" seed="19" result="noise"/>
   <feColorMatrix in="noise" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 .5" result="horizontal"/>
   <feDisplacementMap data-dei-tear="" in="SourceGraphic" in2="horizontal" scale="0" xChannelSelector="R" yChannelSelector="A" result="torn"/>
   <feOffset data-dei-ghost="" in="torn" dx="0" dy="1" result="g1"/><feComponentTransfer in="g1" result="ghost1"><feFuncR type="linear" slope="1.2"/><feFuncG type="linear" slope=".5"/><feFuncB type="linear" slope=".65"/><feFuncA data-dei-alpha="" type="linear" slope="0"/></feComponentTransfer>
   <feOffset data-dei-ghost2="" in="torn" dx="0" dy="-1" result="g2"/><feComponentTransfer in="g2" result="ghost2"><feFuncR type="linear" slope=".5"/><feFuncG type="linear" slope="1.1"/><feFuncB type="linear" slope="1.2"/><feFuncA data-dei-alpha="" type="linear" slope="0"/></feComponentTransfer>
   <feMerge><feMergeNode in="torn"/><feMergeNode in="ghost1"/><feMergeNode in="ghost2"/></feMerge>
  </filter></defs></svg>
  <div className="zl-chaos-noise"/><div className="zl-chaos-scan"/><div className="zl-chaos-band"/>
  <div className="zl-dei-strips"/><div className="zl-chaos-warning"><strong>/// {l[0]} ///</strong><span>CRC FAIL · RF SATURATION · DISPLAY SYNC LOST</span><small>{l[1]}</small></div>
  <div className="zl-chaos-artifacts">0xFF ░▒▓ 01001100 // RX ERR // ▒░ 0x00</div>
 </div>;
}

type Noise={context:AudioContext;source:AudioBufferSourceNode;high:BiquadFilterNode;low:BiquadFilterNode;gain:GainNode};
function dispose(n:Noise){try{n.source.stop();}catch{}void n.context.close().catch(()=>{});}
function makeNoise():Noise{
 const context=new AudioContext();
 try{
  const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate), samples=buffer.getChannelData(0);
  // Synthetic broadband radio noise, NOT a recording of cosmic microwave background.
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const source=context.createBufferSource();source.buffer=buffer;source.loop=true;
  const high=context.createBiquadFilter();high.type='highpass';high.frequency.value=350;
  const low=context.createBiquadFilter();low.type='lowpass';low.frequency.value=2200;
  const gain=context.createGain();gain.gain.value=0;
  source.connect(high);high.connect(low);low.connect(gain);gain.connect(context.destination);source.start();
  return {context,source,high,low,gain};
 }catch(e){void context.close().catch(()=>{});throw e;}
}
export function SignalNoiseControl({mode,enabled,locale,context}:{mode:Mode;enabled:boolean;locale:Locale;context:string|null}){
 const ref=useRef<Noise|null>(null),[armed,setArmed]=useState(false),[error,setError]=useState(false);
 const [visible,setVisible]=useState(()=>!document.hidden);
 useEffect(()=>{const update=()=>setVisible(!document.hidden);document.addEventListener('visibilitychange',update);return()=>document.removeEventListener('visibilitychange',update);},[]);
 useEffect(()=>()=>{if(ref.current){dispose(ref.current);ref.current=null;}},[]);
 const audioEnvelope=useRef<Envelope|null>(null);
 useEffect(()=>{
  const n=ref.current;if(!n||!armed)return;
  audioEnvelope.current=transition(audioEnvelope.current,mode,context,performance.now());
  let timer:number,stopped=false;
  const tick=()=>{
   if(stopped)return;
   const level=enabled&&visible?intensity(audioEnvelope.current!,performance.now()):0;
   const time=n.context.currentTime,spike=.6+Math.random()*.4;
   n.gain.gain.cancelScheduledValues(time);n.gain.gain.setTargetAtTime(.035*level*spike,time,.12);
   n.high.frequency.setTargetAtTime(mode==='psi'?650+180*level:180+100*level,time,.25);
   n.low.frequency.setTargetAtTime(mode==='psi'?2400+1000*level:900+850*level,time,.25);
   timer=window.setTimeout(tick,250+Math.random()*350);
  };
  tick();return()=>{stopped=true;window.clearTimeout(timer);};
 },[mode,enabled,armed,visible,context]);
 const toggle=async()=>{
  if(ref.current){dispose(ref.current);ref.current=null;setArmed(false);return;}
  setError(false);let n:Noise|undefined;
  try{n=makeNoise();ref.current=n;await n.context.resume();if(ref.current===n)setArmed(true);}
  catch{if(n&&ref.current!==n)return;if(n){dispose(n);ref.current=null;}setArmed(false);setError(true);}
 };
 const l=labels[locale];return <button type="button" className="zl-signal-toggle" aria-pressed={armed} title={error?l[4]:undefined} onClick={()=>void toggle()}>{error?l[4]:l[armed?2:3]}</button>;
}
