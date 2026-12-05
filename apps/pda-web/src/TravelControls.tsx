import {useEffect,useRef,useState} from 'react';
import {useCommands} from './CommandControls';
import type {TravelQuote} from '../../../packages/protocol/src/commands';
import {decodeEngineText,type LegacyEncoding} from '../../../packages/protocol/src/comms';
import {travelCandidate} from '../../../packages/map-engine/src/travel';
import type {TacticalData,TacticalMarker} from '../../../packages/protocol/src/modules';
import type {Locale} from '../../../packages/i18n/src/index';
const strings:Record<Locale,readonly string[]>={
 en:['Fast travel','Native travel confirmation','Confirm travel','Cancel','Native rules apply. Additional costs or restrictions may apply. Close the in-game PDA before confirming.','Quote expired or changed; request a new one.','Anomaly','Limited Fast Travel','Fair Fast Travel'],
 es:['Viaje rápido','Confirmar viaje nativo','Confirmar viaje','Cancelar','Se aplican las reglas del juego. Puede haber costos o restricciones adicionales. Cierra el PDA del juego antes de confirmar.','La cotización caducó o cambió; solicita otra.','Anomaly','Limited Fast Travel','Fair Fast Travel'],
 pt:['Viagem rápida','Confirmar viagem nativa','Confirmar viagem','Cancelar','As regras do jogo se aplicam. Podem existir custos ou restrições adicionais. Feche o PDA do jogo antes de confirmar.','A cotação expirou ou mudou; solicite outra.','Anomaly','Limited Fast Travel','Fair Fast Travel'],
 ru:['Быстрое перемещение','Подтверждение перемещения','Подтвердить','Отмена','Действуют правила игры. Возможны дополнительные расходы и ограничения. Закройте игровой КПК перед подтверждением.','Предложение истекло или изменилось; запросите новое.','Anomaly','Limited Fast Travel','Fair Fast Travel'],
 uk:['Швидке переміщення','Підтвердження переміщення','Підтвердити','Скасувати','Діють правила гри. Можливі додаткові витрати й обмеження. Закрийте ігровий КПК перед підтвердженням.','Пропозиція прострочена або змінилася; запитайте нову.','Anomaly','Limited Fast Travel','Fair Fast Travel']};
type TravelChoice={marker:TacticalMarker;label:string};
const pickerLabels:Record<Locale,readonly [string,string,string,string]>={
 en:['Choose destination','Request quote','No registered travel candidates in this region.','Close the in-game PDA and try again.'],
 es:['Elegir destino','Consultar viaje','No hay destinos registrados en esta región.','Guarda el PDA del juego y vuelve a consultar.'],
 pt:['Escolher destino','Consultar viagem','Nenhum destino registrado nesta região.','Guarde o PDA do jogo e tente novamente.'],
 ru:['Выбрать пункт назначения','Запросить поездку','Нет зарегистрированных пунктов назначения в регионе.','Уберите игровой КПК и повторите запрос.'],
 uk:['Вибрати пункт призначення','Запитати подорож','У регіоні немає зареєстрованих пунктів призначення.','Приберіть ігровий КПК та повторіть запит.']};
const markerKey=(m:TacticalMarker)=>`${m.level}:${m.id}:${m.spot}`;
export function TravelControls({marker:directMarker,choices,token,revision,locale,encoding,actorLevel,visible,mode}:{mode?:TacticalData['travelMode'];marker?:TacticalMarker;choices?:readonly TravelChoice[];token:string|null;revision:string|null;locale:Locale;encoding:LegacyEncoding;actorLevel:string;visible:boolean}){
 const l=strings[locale],p=pickerLabels[locale],cmd=useCommands(token,locale),dialog=useRef<HTMLDialogElement>(null);
 const picker=choices!==undefined;
 const [choice,setChoice]=useState('');
 const marker=picker?choices?.find(c=>markerKey(c.marker)===choice)?.marker:directMarker;
 const eligible=!!marker&&travelCandidate(marker,mode);
 const [offer,setOffer]=useState<(TravelQuote&{id:string;until:number})|null>(null),[expired,setExpired]=useState(false);
 const context=useRef(''),generation=useRef(0);
 const authorizationKey=`${mode??'unknown'}|${actorLevel}|${visible&&!!token}|${picker?'picker':directMarker?markerKey(directMarker):''}`;
 const contextKey=`${authorizationKey}|${marker?markerKey(marker):''}`;context.current=contextKey;
 useEffect(()=>{generation.current++;setOffer(null);setExpired(false);setChoice('');dialog.current?.close();},[authorizationKey]);
 useEffect(()=>{if(picker&&choice&&!eligible){generation.current++;setChoice('');setOffer(null);setExpired(false);}},[picker,choice,eligible]);
 useEffect(()=>{if(!offer)return;const timer=window.setTimeout(()=>setExpired(true),Math.max(0,offer.until-Date.now()));return()=>clearTimeout(timer);},[offer]);
 if(!visible||(!picker&&!eligible))return null;
 async function quote(){if(!revision||!token||!marker||!eligible)return;const g=++generation.current,key=context.current;setOffer(null);setExpired(false);const answer=await cmd.send('travel.quote',{revision,npc:marker.id,level:marker.level,category:marker.spot});if(g!==generation.current||key!==context.current)return;if(answer?.result==='quoted'&&answer.quote&&typeof answer.id==='string'&&/^[a-f0-9]{32}$/.test(answer.id)){setOffer({...answer.quote,id:answer.id,until:Date.now()+15000});if(!dialog.current?.open)dialog.current?.showModal();}}
 function execute(){if(!offer||expired||Date.now()>=offer.until||!revision||!token||cmd.pending||!marker||!eligible)return;const id=offer.id;setOffer(null);dialog.current?.close();void cmd.send('travel.execute',{revision,npc:marker.id,level:marker.level,category:marker.spot,task:id});}
 return <>
 {picker?<button type="button" className="travel-picker-launch" disabled={!token} onClick={()=>{if(!dialog.current?.open)dialog.current?.showModal();}}>{l[0]}</button>:<button disabled={!token||!revision||cmd.pending} onClick={()=>void quote()}>{marker?.kind==='area'?l[0]:p[1]}</button>}
 <span className="travel-inline-status" role="status">{cmd.message}</span>
 <dialog ref={dialog} className="waypoint-dialog travel-dialog" aria-label={picker?p[0]:l[1]} onClose={()=>{generation.current++;setOffer(null);}}><div className="waypoint-dialog-form">
 <header><strong>{offer?l[1]:picker?p[0]:l[1]}</strong><button type="button" onClick={()=>dialog.current?.close()} aria-label={l[3]}>×</button></header>
 {picker&&!offer&&<><label>{p[0]}<select value={choice} disabled={cmd.pending} onChange={e=>{generation.current++;setChoice(e.target.value);setOffer(null);setExpired(false);}}><option value="">—</option>{choices?.map(c=><option key={markerKey(c.marker)} value={markerKey(c.marker)}>{c.label}</option>)}</select></label>{!choices?.length&&<small>{p[2]}</small>}<small>{p[3]}</small><button type="button" disabled={!eligible||!token||!revision||cmd.pending} onClick={()=>void quote()}>{p[1]}</button><small role="status">{cmd.message}</small></>}
 {offer&&<><strong>{l[offer.provider==='fair'?8:offer.provider==='limited'?7:6]}</strong><p className="travel-quote-label">{decodeEngineText(offer.labelHex,encoding).replace(/%c\[[^\]]*\]/g,'')}</p><small>{l[4]}</small>{expired&&<small role="alert">{l[5]}</small>}<div className="waypoint-dialog-actions"><button type="button" disabled={expired||!token||!revision||cmd.pending||!eligible} onClick={execute}>{l[2]}</button><button type="button" onClick={()=>dialog.current?.close()}>{l[3]}</button></div></>}
 </div></dialog></>;
}
