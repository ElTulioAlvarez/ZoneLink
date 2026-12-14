import {isInterference,type SignalMode} from '../../../packages/protocol/src/signal.ts';
export function chaosActive(mode:SignalMode|'recovery',enabled:boolean,journal:boolean):boolean {
 return enabled&&!journal&&mode!=='recovery'&&isInterference(mode);
}
// Fisher-Yates. Rotate an unchanged result so each corruption starts visibly displaced.
export function scrambledIndices(size:number,random:()=>number=Math.random):number[]{
 const a=Array.from({length:size},(_,i)=>i);
 for(let i=size-1;i>0;i--){const j=Math.max(0,Math.min(i,Math.floor(random()*(i+1))));[a[i],a[j]]=[a[j],a[i]];}
 if(size>1&&a.every((n,i)=>n===i))a.push(a.shift()!);
 return a;
}
export function scrambledTabs<T>(tabs:readonly T[],order:readonly number[]):readonly T[]{
 if(order.length!==tabs.length||new Set(order).size!==tabs.length||order.some(i=>!Number.isInteger(i)||i<0||i>=tabs.length))return tabs;
 return order.map(i=>tabs[i]);
}
