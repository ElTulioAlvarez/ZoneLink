export type EventPhase = 'unknown' | 'idle' | 'warning' | 'active';
export interface AtmosphericSignal { emission: EventPhase; psiStorm: EventPhase }
export type SignalMode = 'unknown' | 'clear' | 'emission-warning' | 'psi-warning' | 'emission' | 'psi' | 'mixed';
const phase = (x:unknown): x is EventPhase => x === 'unknown' || x === 'idle' || x === 'warning' || x === 'active';
export function isAtmosphericSignal(x:unknown): x is AtmosphericSignal {
 if (!x || typeof x !== 'object' || Array.isArray(x)) return false;
 const v = x as Record<string,unknown>;
 return Object.keys(v).length === 2 && phase(v.emission) && phase(v.psiStorm);
}
export function signalMode(signal:AtmosphericSignal|null|undefined):SignalMode {
 if (!signal) return 'unknown';
 if (signal.emission === 'active' && signal.psiStorm === 'active') return 'mixed';
 if (signal.emission === 'active') return 'emission';
 if (signal.psiStorm === 'active') return 'psi';
 if (signal.emission === 'warning') return 'emission-warning';
 if (signal.psiStorm === 'warning') return 'psi-warning';
 return signal.emission === 'idle' && signal.psiStorm === 'idle' ? 'clear' : 'unknown';
}
export const isInterference = (mode:SignalMode):boolean => mode === 'emission' || mode === 'psi' || mode === 'mixed';
export function startsRecovery(previous:SignalMode, next:SignalMode, sameContext:boolean):boolean {
 return sameContext && isInterference(previous) && next === 'clear';
}
