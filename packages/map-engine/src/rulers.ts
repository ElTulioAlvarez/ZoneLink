export type Tick={offset:number;value:number};
/** Generate aligned, screen-space ticks, independent of the map's zoom. */
export function rulerTicks(start:number,end:number,pixels:number,target=90):Tick[]{
 if(![start,end,pixels,target].every(Number.isFinite)||pixels<=0||target<=0||start===end)return [];
 const raw=Math.abs(end-start)*target/pixels, mag=10**Math.floor(Math.log10(raw));
 if(!Number.isFinite(mag)||mag<=0)return [];
 const step=([1,2,5,10].find(v=>v*mag>=raw)??10)*mag;
 const lo=Math.min(start,end),hi=Math.max(start,end),out:Tick[]=[];
 for(let i=Math.ceil(lo/step);i<=Math.floor(hi/step)&&out.length<200;i++){
  const value=Number((i*step).toPrecision(12)),offset=(value-start)/(end-start)*pixels;
  if(offset>=0&&offset<=pixels)out.push({offset:offset||0,value:value||0});
 }
 return out;
}
