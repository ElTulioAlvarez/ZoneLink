import {useEffect} from 'react';
import {decodeEngineText} from '../../../packages/protocol/src/comms';
import type {NotificationBatch} from '../../../packages/protocol/src/comms-notifications';
import type {Locale} from '../../../packages/i18n/src/index';
import {Portrait,type PortraitRegistry} from './Portrait';
import './notifications.css';

export const notificationLabels:Record<Locale,{one:string;many:string;unread:string;open:string;dismiss:string}>={
 en:{one:'New communication',many:'New communications',unread:'Unread communications',open:'Open messages',dismiss:'Dismiss'},
 es:{one:'Nueva comunicación',many:'Nuevas comunicaciones',unread:'Comunicaciones sin leer',open:'Abrir mensajes',dismiss:'Cerrar'},
 pt:{one:'Nova comunicação',many:'Novas comunicações',unread:'Comunicações não lidas',open:'Abrir mensagens',dismiss:'Fechar'},
 ru:{one:'Новое сообщение',many:'Новые сообщения',unread:'Непрочитанные сообщения',open:'Открыть сообщения',dismiss:'Закрыть'},
 uk:{one:'Нове повідомлення',many:'Нові повідомлення',unread:'Непрочитані повідомлення',open:'Відкрити повідомлення',dismiss:'Закрити'}
};
export function notificationCount(n:number){return n>99?'99+':String(n);}
export function NotificationToast({batch,locale,registry,onOpen,onDismiss}:{batch:NotificationBatch|null;locale:Locale;registry:PortraitRegistry;onOpen:()=>void;onDismiss:(batch:NotificationBatch)=>void}){
 useEffect(()=>{if(!batch)return;const timer=window.setTimeout(()=>onDismiss(batch),6500);return()=>window.clearTimeout(timer);},[batch,onDismiss]);
 if(!batch)return null;
 const l=notificationLabels[locale];let encoding:'windows-1252'|'windows-1251'='windows-1252';
 try{if(localStorage.getItem('zonelink.gameEncoding')==='windows-1251')encoding='windows-1251';}catch{}
 const n=batch.latest,text=(v:string)=>decodeEngineText(v,encoding);
 return <aside className="zl-comms-toast" aria-label={l.one}>
  <div className="zl-comms-toast-heading"><strong>{batch.count>1?`${batch.count} · ${l.many}`:l.one}</strong><button type="button" onClick={()=>onDismiss(batch)} aria-label={l.dismiss} title={l.dismiss}>×</button></div>
  <div className="zl-comms-toast-message" role="status" aria-live="polite" aria-atomic="true"><Portrait icon={n.icon} registry={registry} kind="news"/><div><strong>{text(n.captionHex)}</strong><p>{text(n.bodyHex)}{n.truncated?' …':''}</p><small>{n.receivedTime?.slice(0,5)??text(n.timeHex)}</small></div></div>
  <button className="zl-comms-toast-open" type="button" onClick={onOpen}>{l.open}</button>
 </aside>;
}
