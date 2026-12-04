import {atlasRect,type Atlas} from './atlas';
import type {Point} from './projection';

/** Screen-space tolerance. A second pointer invalidates the entire tap. */
export const ATLAS_TAP_SLOP=8;
export type AtlasTap={id:number;start:Point;cancelled:boolean};
export function beginAtlasTap(previous:AtlasTap|null,id:number,start:Point,activePointers:number):AtlasTap|null {
 if(previous)return {...previous,cancelled:true};
 return activePointers===0?{id,start,cancelled:false}:null;
}
export function moveAtlasTap(tap:AtlasTap|null,id:number,point:Point):AtlasTap|null {
 if(!tap||tap.id!==id||tap.cancelled)return tap;
 return Math.hypot(point.x-tap.start.x,point.y-tap.start.y)>ATLAS_TAP_SLOP?{...tap,cancelled:true}:tap;
}
export function isAtlasTap(tap:AtlasTap|null,id:number,point:Point,activePointers:number,normalRelease:boolean):boolean {
 return !!tap&&tap.id===id&&!tap.cancelled&&normalRelease&&activePointers===1&&Math.hypot(point.x-tap.start.x,point.y-tap.start.y)<=ATLAS_TAP_SLOP;
}
/** Do not guess when regions overlap. Coordinates are in the logical atlas canvas. */
export function atlasRegionHits(atlas:Atlas,point:Point):string[] {
 if(!Number.isFinite(point.x)||!Number.isFinite(point.y))return [];
 return Object.values(atlas.maps).filter(m=>{const r=atlasRect(atlas,m);return !!r&&point.x>=r.x&&point.x<=r.x+r.width&&point.y>=r.y&&point.y<=r.y+r.height;}).map(m=>m.id);
}
