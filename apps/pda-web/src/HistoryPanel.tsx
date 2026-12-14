import {useEffect,useState} from 'react';
import type {HistoryPage} from '../../../packages/protocol/src/comms-history';
import type {LegacyEncoding} from '../../../packages/protocol/src/comms';
import {engineRuns} from '../../../packages/protocol/src/modules';
import {normalizeRuns} from '../../../packages/i18n/src/game-labels';
import type {Locale} from '../../../packages/i18n/src/index';
import {Portrait,type PortraitRegistry} from './Portrait';
export const historyLabels:Record<Locale,string[]>={
 en:['Archive','Live','Saved history','Previous day','Next day','Latest day','All','News','Dialogues','Search this day','No communications','Loading archive…','Archive unavailable. Load or save a game with ZoneLink active.','Page','Previous page','Next page','Game text encoding','Saved archive + provisional live communications.'],
 es:['Archivo','En vivo','Historial guardado','Día anterior','Día siguiente','Último día','Todos','Noticias','Diálogos','Buscar en este día','Sin comunicaciones','Cargando archivo…','Archivo no disponible. Carga o guarda una partida con ZoneLink activo.','Página','Página anterior','Página siguiente','Codificación del juego','Historial guardado + comunicaciones en vivo provisionales.'],
 pt:['Arquivo','Ao vivo','Histórico salvo','Dia anterior','Próximo dia','Último dia','Todos','Notícias','Diálogos','Buscar neste dia','Sem comunicações','Carregando arquivo…','Arquivo indisponível. Carregue ou salve um jogo com ZoneLink ativo.','Página','Página anterior','Próxima página','Codificação do jogo','Arquivo salvo + comunicações ao vivo provisórias.'],
 ru:['Архив','В эфире','Сохранённая история','Предыдущий день','Следующий день','Последний день','Все','Новости','Диалоги','Поиск за день','Нет сообщений','Загрузка архива…','Архив недоступен. Загрузите или сохраните игру с ZoneLink.','Страница','Предыдущая страница','Следующая страница','Кодировка игры','Сохранённая история и предварительные сообщения.'],
 uk:['Архів','Наживо','Збережена історія','Попередній день','Наступний день','Останній день','Усі','Новини','Діалоги','Пошук за день','Немає повідомлень','Завантаження архіву…','Архів недоступний. Завантажте або збережіть гру з ZoneLink.','Сторінка','Попередня сторінка','Наступна сторінка','Кодування гри','Збережена історія та попередні повідомлення.']
};
const pendingLabels:Record<Locale,string>={en:'Live · pending save',es:'En vivo · pendiente de guardar',pt:'Ao vivo · pendente de salvar',ru:'В эфире · не сохранено',uk:'Наживо · не збережено'};
function Text({hex,encoding}:{hex:string;encoding:LegacyEncoding}){return <>{normalizeRuns(engineRuns(hex,encoding)).map((r,i)=><span key={i} style={r.color?{color:r.color}:undefined}>{r.text}</span>)}</>;}
export function HistoryPanel({locale,encoding,registry}:{locale:Locale;encoding:LegacyEncoding;registry:PortraitRegistry}){
 const l=historyLabels[locale];
 const [day,setDay]=useState(''),[type,setType]=useState('all'),[search,setSearch]=useState(''),[page,setPage]=useState(1);
 const [data,setData]=useState<HistoryPage|null>(null),[failed,setFailed]=useState(false);
 useEffect(()=>{
  let stopped=false,busy=false;const ctrl=new AbortController();setData(null);setFailed(false);
  const load=async()=>{if(stopped||busy)return;busy=true;try{
   const params=new URLSearchParams({day,type,q:search,page:String(page),encoding});
   const res=await fetch(`/api/comms/history?${params}`,{signal:ctrl.signal,cache:'no-store'});
   if(!res.ok)throw Error('history unavailable');const value:HistoryPage=await res.json();
   if(!stopped){setData(value);setFailed(false);}
  }catch{if(!stopped){setData(null);setFailed(true);}}finally{busy=false;}};
  const delay=window.setTimeout(()=>void load(),200),timer=window.setInterval(()=>void load(),3000);
  return()=>{stopped=true;ctrl.abort();clearTimeout(delay);clearInterval(timer);};
 },[day,type,search,page,encoding]);
 const selectDay=(v:string)=>{setDay(v);setPage(1);};
 const i=data?.days.findIndex(d=>d.day===data.day)??-1;
 const dayText=(v:string)=>new Intl.DateTimeFormat(locale,{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(`${v}T12:00:00Z`));
 return <><p className="comms-note">{l[17]}</p>
 <div className="comms-controls"><select aria-label={l[6]} value={type} onChange={e=>{setType(e.target.value);setPage(1);}}><option value="all">{l[6]}</option><option value="news">{l[7]}</option><option value="talk">{l[8]}</option><option value="live">{pendingLabels[locale]}</option></select><input aria-label={l[9]} placeholder={l[9]} maxLength={200} value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></div>
 {!data?<p className="mirror-empty">{failed?l[12]:l[11]}</p>:<>
 <p className="comms-note">{l[2]}: {data.source.saveName} · {dayText(data.source.savedDay)} {data.source.savedTime}</p>
 <div className="comms-day-nav"><button aria-label={l[3]} title={l[3]} disabled={i<=0} onClick={()=>selectDay(data.days[i-1].day)}>‹</button><input type="date" aria-label={l[2]} min={data.days[0].day} max={data.days.at(-1)!.day} value={data.day} onChange={e=>{if(e.target.value)selectDay(e.target.value);}}/><button aria-label={l[4]} title={l[4]} disabled={i<0||i>=data.days.length-1} onClick={()=>selectDay(data.days[i+1].day)}>›</button><button onClick={()=>selectDay('')}>{l[5]}</button><span>{data.total}</span></div>
 <div className="mirror-scroll">{!data.entries.length?<p className="mirror-empty">{l[10]}</p>:<div className="news-list">{data.entries.map(n=><article key={n.id} className="portrait-news"><Portrait icon={n.icon} registry={registry} kind="news"/><div className="portrait-news-content"><header><time>{n.time.slice(0,5)} · {n.type==='live'?pendingLabels[locale]:n.type==='talk'?l[8]:l[7]}</time><strong><Text hex={n.captionHex} encoding={encoding}/></strong></header><p><Text hex={n.bodyHex} encoding={encoding}/></p></div></article>)}</div>}</div>
 <div className="comms-day-nav"><button aria-label={l[14]} disabled={data.page<=1} onClick={()=>setPage(data.page-1)}>‹</button><span>{l[13]} {data.page}/{data.pageCount}</span><button aria-label={l[15]} disabled={data.page>=data.pageCount} onClick={()=>setPage(data.page+1)}>›</button></div></>}</>;
}
