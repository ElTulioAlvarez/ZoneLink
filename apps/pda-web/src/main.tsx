import {regionName,deviceName} from '../../../packages/i18n/src/game-labels';
import {ModulesPanel} from './Modules';
import {usePortraitRegistry} from './Portrait';
import { useCallback, useEffect, useReducer, useState } from 'react';
import {initialNotifications,notificationReducer,type NotificationBatch} from '../../../packages/protocol/src/comms-notifications';
import {NotificationToast,notificationCount,notificationLabels} from './Notifications';
import { createRoot } from 'react-dom/client';
import { hasTaskboard, isLiveMessage, type LiveMessage } from '@zonelink/protocol';
import './style.css';
import {detectLocale,supportedLocale,translator,locales,localeNames,formatNumber,type Locale} from '../../../packages/i18n/src/index';
import { Cartographer } from './Cartographer';
import { MirrorPanel } from './Mirror';
import { CommsPanel } from './Comms';
import {JournalPanel,journalTitle} from './Journal';
import './mobile.css';
import {useSignalEffects,SignalIndicator} from './Signal';
import {useSignalChaos,SignalChaosOverlay} from './SignalChaos';
import {scrambledTabs} from './signal-chaos';
type LanguagePreference = Locale | 'auto';
function initialLanguage():LanguagePreference {
  const query=supportedLocale(new URL(location.href).searchParams.get('lang'));
  if(query){try{localStorage.setItem('zonelink.language',query);}catch{}const url=new URL(location.href);url.searchParams.delete('lang');history.replaceState(null,'',url);return query;}
  try{return supportedLocale(localStorage.getItem('zonelink.language'))??'auto';}catch{return 'auto';}
}
function App(){
  const [language,setLanguage]=useState<LanguagePreference>(initialLanguage),[autoLocale,setAutoLocale]=useState(()=>detectLocale(navigator.languages??[navigator.language]));
  const locale=language==='auto'?autoLocale:language, tr=translator(locale);
  useEffect(()=>{document.documentElement.lang=locale;document.title=`ZONE//LINK — ${tr('fieldTerminal')}`;},[locale]);
  useEffect(()=>{const update=()=>setAutoLocale(detectLocale(navigator.languages??[navigator.language]));window.addEventListener('languagechange',update);return()=>window.removeEventListener('languagechange',update);},[]);
  function changeLanguage(value:LanguagePreference){setLanguage(value);try{localStorage.setItem('zonelink.language',value);}catch{}}

  const [data,setData]=useState<LiveMessage|null>(null),[connected,setConnected]=useState(false);
  const [notices,dispatchNotice]=useReducer(notificationReducer,initialNotifications);
  const dismissNotice=useCallback((batch:NotificationBatch)=>dispatchNotice({type:'dismiss',batch}),[]);
  useEffect(()=>{
    let stopped=false, ws:WebSocket|undefined, timer:number|undefined, watchdog:number|undefined, retry=500;
    const arm=()=>{clearTimeout(watchdog);watchdog=window.setTimeout(()=>{setData(null);dispatchNotice({type:'suspend'});ws?.close();},3500);};
    const connect=()=>{
      if(stopped)return;
      const u=new URL('/ws',location.href);u.protocol=location.protocol==='https:'?'wss:':'ws:';
      ws=new WebSocket(u);arm();
      ws.onopen=()=>{if(stopped)return;setConnected(true);retry=500;arm();};
      ws.onmessage=e=>{if(stopped)return;try{const v:unknown=JSON.parse(e.data);if(isLiveMessage(v)){const f=v.status.telemetry,c=f?.commsContext;if(v.status.link==='online'&&f?.state==='active'&&c&&f.messages)dispatchNotice({type:'observe',key:`${v.session}:${c.timeline}`,savedThrough:c.savedThrough,entries:f.messages.entries});else dispatchNotice({type:'suspend'});setData(v);arm();}}catch{/* invalid message ignored */}};
      ws.onerror=()=>ws?.close();
      ws.onclose=()=>{clearTimeout(watchdog);if(stopped)return;setConnected(false);setData(null);dispatchNotice({type:'suspend'});timer=window.setTimeout(connect,retry);retry=Math.min(retry*2,5000);};
    };connect();return()=>{stopped=true;clearTimeout(timer);clearTimeout(watchdog);ws?.close();};
  },[]);
  const s=connected?data?.status:undefined,t=s?.link==='online'?s.telemetry:null,active=t?.state==='active';
  const atmosphere=useSignalEffects(active?t.signal:null,active?`${data?.session??0}:${t.commsContext?.timeline??''}:${t.level}`:null);
  const fmt=(v:number|null|undefined)=>v==null?'—':formatNumber(locale,v);
  const clock=active&&t.hour!==null&&t.minute!==null?`${String(t.hour).padStart(2,'0')}:${String(t.minute).padStart(2,'0')}`:'—';
  const charge=t?.charge==null?null:t.charge*100;
  const link=tr(!connected?'wsOffline':s?.link??'waiting');
  const allTabs=['areaMap','taskboard','statistics','relations','contacts','guide','radio','messages','journal'] as const;
  const boardAvailable=hasTaskboard(t);
  const tabs=allTabs.filter(key=>key!=='taskboard'||boardAvailable);
  const [selectedTab,setTab]=useState<(typeof allTabs)[number]>('areaMap');
  const tab=selectedTab==='taskboard'&&!boardAvailable?'areaMap':selectedTab;
  useEffect(()=>{if(selectedTab==='taskboard'&&!boardAvailable)setTab('areaMap');},[selectedTab,boardAvailable]);
  const chaos=useSignalChaos(atmosphere.mode,atmosphere.enabled,tab==='journal',tabs.length,atmosphere.context);
  const selectTab=(next:typeof tab)=>{setTab(next);dispatchNotice({type:'view',viewing:next==='messages'});};
  const tabLabel=(key:typeof tab)=>key==='journal'?journalTitle(locale):tr(key);
  const unread=active?notices.unread:0;
  const unreadLabel=notificationLabels[locale].unread;
  const registry=usePortraitRegistry(active===true);
  const [full,setFull]=useState(false);
  useEffect(()=>{const update=()=>setFull(!!document.fullscreenElement);document.addEventListener('fullscreenchange',update);return()=>document.removeEventListener('fullscreenchange',update);},[]);
  const toggleFull=()=>{if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else void document.documentElement.requestFullscreen?.().catch(()=>{});};
  return <main ref={chaos.rootRef} className="terminal" data-signal-chaos={chaos.locked?'on':'off'} data-signal={atmosphere.mode} data-signal-effects={atmosphere.enabled?'on':'off'}><header className="terminal-head"><div className="brand"><h1>ZONE//LINK</h1><small>MK.IX / {tr('fieldTerminal')}</small></div><div className="head-status"><span className={s?.link==='online'?'ok':'warn'}>{link}</span><span className="battery-status" aria-label={tr('battery')}><span className="battery"><i style={{width:`${charge??0}%`}}/></span>{charge===null?'—':`${formatNumber(locale,charge,0)}%`}</span><strong>{clock}</strong><select className="language-picker" value={language} onChange={e=>changeLanguage(e.target.value as LanguagePreference)} aria-label={tr('language')} title={tr('language')}><option value="auto">{tr('auto')} ({autoLocale.toUpperCase()})</option>{locales.map(l=><option key={l} value={l}>{localeNames[l]}</option>)}</select>{document.fullscreenEnabled&&<button onClick={toggleFull} aria-label={full?tr('exitFullscreen'):tr('fullscreen')} title={tr('fullscreen')}>{full?'↙':'⛶'}</button>}</div></header>
  <nav className="pda-tabs" aria-label={tr('modules')}>{scrambledTabs(tabs,chaos.order).map(key=><button key={key} aria-current={key===tab?'page':undefined} onClick={()=>selectTab(key)} title={tabLabel(key)}>{tabLabel(key)}{key==='messages'&&unread>0&&<span className="zl-comms-unread" aria-label={`${unreadLabel}: ${unread}`} title={`${unreadLabel}: ${unread}`}>{notificationCount(unread)}</span>}</button>)}</nav>
  <nav className="compact-tabs" aria-label={tr('modules')}><select className="module-picker" aria-label={tr('modules')} value={tab} onChange={e=>{const next=tabs.find(k=>k===e.target.value);if(next)selectTab(next);}}>{tabs.map(k=><option key={k} value={k}>{tabLabel(k)}{k==='messages'&&unread>0?` (${notificationCount(unread)})`:''}</option>)}</select><select className="language-picker" value={language} onChange={e=>changeLanguage(e.target.value as LanguagePreference)} aria-label={tr('language')}><option value="auto">{tr('auto')} ({autoLocale.toUpperCase()})</option>{locales.map(l=><option key={l} value={l}>{localeNames[l]}</option>)}</select></nav>
  <div className="map-slot" hidden={tab!=='areaMap'}><Cartographer icons={registry} visible={tab==='areaMap'} telemetry={t??null} locale={locale} session={data?.session??0} commandToken={active&&!chaos.locked&&data?.commandsEnabled?t.command?.token??null:null}/></div>{(tab==='statistics'||tab==='relations')&&<MirrorPanel refId={active?t.modules?.statistics??null:null} session={data?.session??0} context={t?.commsContext?String(t.commsContext.timeline):null} tab={tab} mirror={active?t.mirror??null:null} portrait={active?t.portrait??null:null} registry={registry} active={active} locale={locale}/> }{(tab==='contacts'||tab==='messages')&&<CommsPanel key={`${data?.session??0}:${t?.commsContext?.timeline??''}`} tab={tab} contacts={active?t.contacts??null:null} messages={active?t.messages??null:null} registry={registry} active={active} locale={locale}/>}
  {(tab==='guide'||tab==='taskboard'||tab==='radio')&&<ModulesPanel key={tab} kind={tab} commandToken={active&&!chaos.locked&&data?.commandsEnabled?t.command?.token??null:null} refId={active?t.modules?.[tab]??null:null} session={data?.session??0} active={active} locale={locale} registry={registry}/>}
  <div className="map-slot" hidden={tab!=='journal'}><JournalPanel locale={locale} telemetry={active?t:null}/></div>
  <NotificationToast batch={active?notices.toast:null} locale={locale} registry={registry} onOpen={()=>selectTab('messages')} onDismiss={dismissNotice}/>
  <SignalChaosOverlay active={chaos.visible} locale={locale}/>
  <footer className="statusbar"><SignalIndicator {...atmosphere} locale={locale}/><span className="sector" title={active?t.level??'':''}>{active?regionName(t.level,locale):tr('noPosition')}</span><span className="coords">{['X','Y','Z'].map((a,i)=><span key={a}>{a} <b>{active?fmt(t.position?.[i]):'—'}</b></span>)}</span><span className="device" title={t?.pda??''}>{deviceName(t?.pda,locale)} · {t?tr(t.state):'—'}</span><span className="metrics-inline">{s?.link==='online'&&data?.sampleHz!=null?`${formatNumber(locale,data.sampleHz)} Hz`:'— Hz'} · {s?.ageMs==null?'—':`${s.ageMs} ms`} · #{t?.seq??'—'}</span></footer></main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
