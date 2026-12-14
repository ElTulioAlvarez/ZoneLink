import {isCommandState,type CommandState} from './commands.ts';
import {isModuleRefs,type ModuleRefs} from './modules.ts';
import {isContacts,isMessages,isActorPortrait,isCommsContext,type CommsContext,type ActorPortrait,type Contacts,type Messages} from './comms.ts';
import { isMirror, type Mirror } from './mirror.ts';
import {isAtmosphericSignal,type AtmosphericSignal} from './signal.ts';
export type Vec3 = [number, number, number];
export type DeviceState = 'active' | 'no_actor' | 'dead' | 'no_pda' | 'uncharged' | 'device_error';
export interface Capabilities { taskboard: boolean }
export interface Telemetry { capabilities?: Capabilities; schema: 1; kind: 'data_link'; seq: number; state: DeviceState; level: string|null; pda: string|null; charge: number|null; charged: boolean; hour: number|null; minute: number|null; position: Vec3|null; direction: Vec3|null; mirror?: Mirror|null; contacts?: Contacts|null; messages?: Messages|null; commsContext?: CommsContext|null; portrait?: ActorPortrait|null; modules?: ModuleRefs|null; command?: CommandState|null; signal?: AtmosphericSignal|null }
export interface Status { link: 'waiting'|'online'|'stale'; ageMs: number|null; telemetry: Telemetry|null }
export interface LiveMessage { protocol: 1; type: 'status'; status: Status; session: number; sampleHz: number|null; commandsEnabled?: boolean }
const id = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9_-]+$/.test(v);
const vec = (v: unknown): v is Vec3 => Array.isArray(v) && v.length === 3 && v.every(x => typeof x === 'number' && Number.isFinite(x));
const numeric = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const int = (v: unknown, max: number) => numeric(v) && Number.isInteger(v) && v >= 0 && v <= max;
export function isCapabilities(v: unknown): v is Capabilities {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const c=v as Record<string,unknown>;
  return Object.keys(c).length===1 && typeof c.taskboard==='boolean';
}
// Legacy frames from v1.0.0 retain the original tab; no live frame is unknown.
export function hasTaskboard(t: Telemetry|null|undefined): boolean {
  return !!t && t.capabilities?.taskboard !== false;
}
export function isTelemetry(v: unknown): v is Telemetry {
  if (!v || typeof v !== 'object') return false;
  const t = v as Record<string, unknown>;
  if (t.schema !== 1 || t.kind !== 'data_link' || !numeric(t.seq) || !Number.isSafeInteger(t.seq) || t.seq < 1 || typeof t.state !== 'string' || !['active','no_actor','dead','no_pda','uncharged','device_error'].includes(t.state)) return false;
  if (!(t.pda === null || id(t.pda)) || !(t.charge === null || (numeric(t.charge) && t.charge >= 0 && t.charge <= 1)) || typeof t.charged !== 'boolean') return false;
  if (t.signal != null && (t.state !== 'active' || !isAtmosphericSignal(t.signal))) return false;
  if (t.command != null && (t.state !== 'active' || !isCommandState(t.command))) return false;
  if (t.modules != null && (t.state !== 'active' || !isModuleRefs(t.modules))) return false;
  if (t.capabilities !== undefined) {
    if (!isCapabilities(t.capabilities)) return false;
    if (!t.capabilities.taskboard && isModuleRefs(t.modules) && t.modules.taskboard !== null) return false;
  }
  if (t.portrait != null && (t.state !== 'active' || !isActorPortrait(t.portrait))) return false;
  if (t.contacts != null && (t.state !== 'active' || !isContacts(t.contacts))) return false;
  if (t.commsContext != null && (t.state !== 'active' || !isCommsContext(t.commsContext))) return false;
  if (t.messages != null && (t.state !== 'active' || !isMessages(t.messages))) return false;
  if (t.mirror != null && (t.state !== 'active' || !isMirror(t.mirror))) return false;
  if (t.state === 'active') return id(t.pda) && id(t.level) && t.charge !== null && t.charged && vec(t.position) && vec(t.direction) && int(t.hour,23) && int(t.minute,59);
  return !t.charged && [t.level,t.position,t.direction,t.hour,t.minute].every(x => x === null);
}
export function parseFrame(raw: string): Telemetry|null {
  const m = /^([^\r\n]+)\r?\nEND:(\d+)\r?\n$/.exec(raw);
  if (!m) return null;
  try { const t: unknown = JSON.parse(m[1]); return isTelemetry(t) && String(t.seq) === m[2] ? t : null; } catch { return null; }
}
export function isLiveMessage(v: unknown): v is LiveMessage {
  if (!v || typeof v !== 'object') return false;
  const m = v as Partial<LiveMessage>, s = m.status;
  return (m.commandsEnabled === undefined || typeof m.commandsEnabled === 'boolean') && m.protocol === 1 && m.type === 'status' && numeric(m.session) && Number.isSafeInteger(m.session) && m.session >= 0 && (m.sampleHz === null || (numeric(m.sampleHz) && m.sampleHz >= 0)) && !!s && ['waiting','online','stale'].includes(s.link) && (s.ageMs === null || (numeric(s.ageMs) && s.ageMs >= 0)) && (s.link === 'online' ? isTelemetry(s.telemetry) : s.telemetry === null);
}
