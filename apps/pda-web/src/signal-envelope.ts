import {isInterference,type SignalMode} from '../../../packages/protocol/src/signal.ts';
export type DisplayMode=SignalMode|'recovery';
export type Envelope={mode:DisplayMode;context:string|null;started:number;from:number;target:number;duration:number};
export const RECOVERY_MS=6000;
export const IMPACT_MS=18000;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
export function intensity(e:Envelope,now:number):number{
 const t=clamp((now-e.started)/Math.max(1,e.duration));return clamp(e.from+(e.target-e.from)*t*t*(3-2*t));
}
export function transition(previous:Envelope|null,mode:DisplayMode,context:string|null,now:number):Envelope{
 if(previous&&previous.mode===mode&&previous.context===context)return previous;
 const from=previous&&context!==null&&previous.context===context?intensity(previous,now):0;
 const warning=mode==='emission-warning'||mode==='psi-warning';
 if(context!==null&&isInterference(mode as SignalMode))return {mode,context,started:now,from:Math.max(.08,from),target:1,duration:IMPACT_MS};
 if(context!==null&&warning)return {mode,context,started:now,from:Math.min(.28,Math.max(.03,from)),target:.28,duration:8000};
 if(context!==null&&mode==='recovery')return {mode,context,started:now,from,target:0,duration:RECOVERY_MS};
 return {mode,context,started:now,from:0,target:0,duration:1};
}
export function burst(level:number,random:()=>number=Math.random){
 const n=clamp(level),signed=()=>random()*2-1;
 const strength=n*(random()<.34?.95:.25+random()*.45);
 return {delay:170+Math.floor(random()*390),x:Math.round(signed()*26*strength)||0,y:Math.round(signed()*10*strength)||0,skew:signed()*2.8*strength,tear:Math.round(72*strength),ghost:Math.round(signed()*22*strength),blur:.2*n+3.8*strength,hue:signed()*65*strength,band:Math.round(signed()*24*strength),noiseX:Math.round(signed()*90),noiseY:Math.round(signed()*90),strength};
}
