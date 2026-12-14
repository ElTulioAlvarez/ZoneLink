import {useEffect,useRef,useState} from 'react';
import {signalMode,startsRecovery,type SignalMode,type AtmosphericSignal} from '../../../packages/protocol/src/signal';
import type {Locale} from '../../../packages/i18n/src/index';
import './signal.css';
import {RECOVERY_MS} from './signal-envelope';
import {SignalNoiseControl} from './SignalChaos';
const labels:Record<Locale,string[]>={
 en:['Atmosphere unavailable','Atmosphere clear','Emission warning','Psi-storm warning','EMISSION · interference','PSI-STORM · interference','COMBINED INTERFERENCE','Signal stabilizing','Visual effects: ON','Visual effects: OFF'],
 es:['Atmósfera sin datos','Atmósfera estable','Alerta de emisión','Alerta de tormenta psi','EMISIÓN · interferencia','TORMENTA PSI · interferencia','INTERFERENCIA COMBINADA','Estabilizando señal','Efectos visuales: SÍ','Efectos visuales: NO'],
 pt:['Atmosfera indisponível','Atmosfera estável','Alerta de emissão','Alerta de tempestade psi','EMISSÃO · interferência','TEMPESTADE PSI · interferência','INTERFERÊNCIA COMBINADA','Estabilizando sinal','Efeitos visuais: SIM','Efeitos visuais: NÃO'],
 ru:['Нет данных об атмосфере','Атмосфера стабильна','Предупреждение о выбросе','Предупреждение о пси-буре','ВЫБРОС · помехи','ПСИ-БУРЯ · помехи','КОМБИНИРОВАННЫЕ ПОМЕХИ','Стабилизация сигнала','Визуальные эффекты: ВКЛ','Визуальные эффекты: ВЫКЛ'],
 uk:['Немає даних про атмосферу','Атмосфера стабільна','Попередження про викид','Попередження про псі-бурю','ВИКИД · перешкоди','ПСІ-БУРЯ · перешкоди','КОМБІНОВАНІ ПЕРЕШКОДИ','Стабілізація сигналу','Візуальні ефекти: УВІМК','Візуальні ефекти: ВИМК']
};
type DisplayMode = SignalMode|'recovery';
const index:Record<DisplayMode,number>={unknown:0,clear:1,'emission-warning':2,'psi-warning':3,emission:4,psi:5,mixed:6,recovery:7};
export function useSignalEffects(signal:AtmosphericSignal|null|undefined,context:string|null) {
 const mode=context===null?'unknown':signalMode(signal);
 const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem('zonelink.signalEffects')!=='off';}catch{return true;}});
 const [recovering,setRecovering]=useState(false);
 const prior=useRef<{mode:SignalMode;context:string|null}>({mode:'unknown',context:null});
 useEffect(()=>{
  const recover=startsRecovery(prior.current.mode,mode,context!==null&&prior.current.context===context);
  prior.current={mode,context};setRecovering(recover);
  if(!recover)return;
  const timer=window.setTimeout(()=>setRecovering(false),RECOVERY_MS);
  return()=>window.clearTimeout(timer);
 },[mode,context]);
 const display:DisplayMode=mode==='clear'&&recovering?'recovery':mode;
 function toggle(){setEnabled(v=>{const next=!v;try{localStorage.setItem('zonelink.signalEffects',next?'on':'off');}catch{}return next;});}
 return {mode:display,enabled,toggle,context};
}
export function SignalIndicator({mode,enabled,toggle,locale,context}:{mode:DisplayMode;enabled:boolean;toggle:()=>void;locale:Locale;context:string|null}){
 const l=labels[locale];return <span className="zl-signal-controls"><span className="zl-signal-state" data-mode={mode} role="status">{l[index[mode]]}</span><button type="button" className="zl-signal-toggle" aria-pressed={enabled} onClick={toggle}>{l[enabled?8:9]}</button><SignalNoiseControl mode={mode} enabled={enabled} locale={locale} context={context}/></span>;
}
