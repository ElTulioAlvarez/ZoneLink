import {atlasMarker,type Atlas,type AtlasRegion} from './atlas';
import {worldToPixel} from './projection';
import type {TacticalData,TacticalMarker} from '../../protocol/src/modules';
export function projectTactical(m:TacticalMarker,atlas:Atlas,local?:AtlasRegion){
 const [x,,z]=m.position;
 if(local)return local.id===m.level?worldToPixel(local,x,z):null;
 const region=atlas.maps[m.level];return region?atlasMarker(atlas,region,x,z,0,0):null;
}
/** Only a registered objective or a registered local guider is a valid bearing. */
export function selectedTarget(data:TacticalData,level:string):TacticalMarker|null{
 const id=data.tasks.find(t=>t.selected)?.id;if(!id)return null;
 const candidates=data.markers.filter(m=>m.task===id&&m.level===level);
 const direct=candidates.find(m=>m.kind==='task');return direct??candidates.find(m=>m.kind==='guider')??null;
}
