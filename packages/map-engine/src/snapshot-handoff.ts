import type {ModuleSnapshot} from '../../protocol/src/modules';
export interface DisplaySnapshot {session:number;context:string|null;value:ModuleSnapshot;receivedAt:number}
export function displaySnapshot(snapshot:DisplaySnapshot|null,ref:string|null,session:number,context:string|null,allowHandoff:boolean,now=Date.now(),handoffStartedAt=snapshot?.receivedAt??now):ModuleSnapshot|null {
 if(!ref||!snapshot||snapshot.session!==session||snapshot.context!==context)return null;
 if(snapshot.value.ref===ref)return snapshot.value;
 // Revisions may change slots but not the module epoch. Context includes stable authorization scope (or legacy device token).
 if(allowHandoff&&context&&now>=handoffStartedAt&&now-handoffStartedAt<=2000&&snapshot.value.kind==='tactical'&&snapshot.value.ref.split('-')[1]===ref.split('-')[1])return snapshot.value;
 return null;
}
