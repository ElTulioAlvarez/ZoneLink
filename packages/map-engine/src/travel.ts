import type {TacticalData,TacticalMarker} from '../../protocol/src/modules.ts';
// Candidates, not promises. Lua revalidates registered spots and asks native menu.
export function travelCandidate(marker:TacticalMarker,mode:TacticalData['travelMode']):boolean{
 if(marker.id===0)return false;
 if(marker.kind==='area'&&marker.spot==='fast_travel')return true;
 return (mode==='native'||mode==='limited')&&['object','stash','task','guider'].includes(marker.kind);
}
