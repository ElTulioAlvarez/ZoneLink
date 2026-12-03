export const statKeys = ['emissions','psi_storms','killed_monsters','killed_stalkers','helicopters_downed','pdas_delivered','tasks_completed','stashes_found','boxes_smashed','artefacts_detected','wounded_helped','level_changes','enemies_surrendered','field_dressings','visited_levels','achievements','achievements_total','articles','articles_total'] as const;
export type StatKey = typeof statKeys[number];
export const factionIds = ['stalker','dolg','freedom','csky','ecolog','killer','army','bandit','monolith','renegade','greh','isg'] as const;
export type Faction = typeof factionIds[number];
type N = number|null;
export interface Mirror { schema:1; stats:Record<StatKey,N>; money:N; rank:string|null; reputation:N; faction:string|null; factions:Faction[]; goodwill:N[]; relations:N[][]; friends:N; enemies:N }
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x);
const num=(x:unknown):x is N=>x===null||(typeof x==='number'&&Number.isSafeInteger(x));
const count=(x:unknown):x is N=>num(x)&&(x===null||x>=0);
const ident=(x:unknown):boolean=>x===null||(typeof x==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(x));
const exact=(x:Record<string,unknown>,keys:readonly string[])=>Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const row=(x:unknown):x is N[]=>Array.isArray(x)&&x.length===9&&x.every(num);
export function isMirror(x:unknown):x is Mirror {
 if(!obj(x)||!exact(x,['schema','stats','money','rank','reputation','faction','factions','goodwill','relations','friends','enemies'])||x.schema!==1) return false;
 if(!obj(x.stats)||!exact(x.stats,statKeys)||!statKeys.every(k=>count((x.stats as Record<string,unknown>)[k])))return false;
 if(!count(x.money)||!num(x.reputation)||!ident(x.rank)||!ident(x.faction)||!num(x.friends)||!num(x.enemies))return false;
 if(x.friends!==null&&x.enemies!==null&&x.friends<=x.enemies)return false;
 return Array.isArray(x.factions)&&x.factions.length===9&&new Set(x.factions).size===9&&x.factions.every(f=>factionIds.includes(f))&&row(x.goodwill)&&Array.isArray(x.relations)&&x.relations.length===9&&x.relations.every(row);
}
export function relationKind(v:N,friends:N,enemies:N):'friendly'|'enemy'|'neutral'|'unknown'{return v===null||friends===null||enemies===null?'unknown':v>=friends?'friendly':v<=enemies?'enemy':'neutral';}
export function goodwillKind(v:N):'maximal'|'major'|'moderate'|'minor'|'minimal'|'unknown'{return v===null?'unknown':v>=2000?'maximal':v>=1500?'major':v>=1000?'moderate':v>=500?'minor':'minimal';}
