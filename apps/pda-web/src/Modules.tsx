import {normalizeGameText,normalizeRuns,displayText,categoryFallback} from '../../../packages/i18n/src/game-labels';
import {useCommands} from './CommandControls';
import {taskboardCategories,selectedBoardCategory,taskboardLabels} from '../../../packages/i18n/src/taskboard';
import {useEffect,useState} from 'react';
import {displaySnapshot,type DisplaySnapshot} from '../../../packages/map-engine/src/snapshot-handoff';
import {isModuleSnapshot,engineRuns,type ModuleSnapshot,type ModuleKind} from '../../../packages/protocol/src/modules';
import {decodeEngineText,type LegacyEncoding} from '../../../packages/protocol/src/comms';
import {translator,type Locale} from '../../../packages/i18n/src/index';
import {Portrait,type PortraitRegistry} from './Portrait';
import './modules.css';
const labels:Record<Locale,string[]>={
 en:['Waiting for module data','Search','All categories','No entries','Select an article','Read-only: use the in-game PDA to refresh or accept offers and control audio.','Details pending','Unavailable','On','Off','Radio receiver','Music player','Channel','Volume','Track','Playlist','Duration','Repeat','Shuffle','Busy','Playing','Blocked','Game text encoding','Available offers','Audio plays in GAMMA','Notes','Achievements','Addons','Anomalies','Artefacts','Characters','Factions','Features','Items','Locations','Mutants','Options'],
 es:['Esperando datos del módulo','Buscar','Todas las categorías','Sin entradas','Selecciona un artículo','Solo lectura: usa el PDA del juego para actualizar o aceptar ofertas y controlar el audio.','Detalles pendientes','No disponible','Encendido','Apagado','Receptor de radio','Reproductor musical','Canal','Volumen','Pista','Lista de reproducción','Duración','Repetición','Aleatorio','Ocupado','Reproduciendo','Bloqueado','Codificación del juego','Ofertas disponibles','El audio se reproduce en GAMMA','Notas','Logros','Addons','Anomalías','Artefactos','Personajes','Facciones','Características','Objetos','Ubicaciones','Mutantes','Opciones'],
 pt:['Aguardando dados do módulo','Buscar','Todas as categorias','Sem entradas','Selecione um artigo','Somente leitura: use o PDA do jogo para atualizar ou aceitar ofertas e controlar o áudio.','Detalhes pendentes','Indisponível','Ligado','Desligado','Receptor de rádio','Reprodutor musical','Canal','Volume','Faixa','Lista de reprodução','Duração','Repetição','Aleatório','Ocupado','Reproduzindo','Bloqueado','Codificação do jogo','Ofertas disponíveis','O áudio toca no GAMMA','Notas','Conquistas','Addons','Anomalias','Artefatos','Personagens','Facções','Recursos','Itens','Locais','Mutantes','Opções'],
 ru:['Ожидание данных модуля','Поиск','Все категории','Нет записей','Выберите статью','Только чтение: обновляйте и принимайте задания, управляйте звуком в игровом КПК.','Ожидание деталей','Недоступно','Вкл.','Выкл.','Радиоприёмник','Музыкальный плеер','Канал','Громкость','Трек','Плейлист','Длительность','Повтор','Случайно','Занято','Воспроизведение','Заблокировано','Кодировка игры','Доступные задания','Звук воспроизводится в GAMMA','Заметки','Достижения','Аддоны','Аномалии','Артефакты','Персонажи','Группировки','Особенности','Предметы','Локации','Мутанты','Настройки'],
 uk:['Очікування даних модуля','Пошук','Усі категорії','Немає записів','Оберіть статтю','Лише читання: оновлюйте й приймайте завдання та керуйте звуком в ігровому КПК.','Очікування деталей','Недоступно','Увімкнено','Вимкнено','Радіоприймач','Музичний плеєр','Канал','Гучність','Трек','Список відтворення','Тривалість','Повтор','Випадково','Зайнято','Відтворення','Заблоковано','Кодування гри','Доступні завдання','Звук відтворюється в GAMMA','Нотатки','Досягнення','Аддони','Аномалії','Артефакти','Персонажі','Угруповання','Особливості','Предмети','Локації','Мутанти','Налаштування']};
const categories=['_notes','achievements','addons','anomalies','artefacts','characters','factions','features','items','locations','mutants','options'];
function initialBoardCategory():string{try{return sessionStorage.getItem('zonelink.taskboardCategory')??'';}catch{return '';}}
export function useModule(kind:ModuleKind,ref:string|null,session:number,context:string|null=null):ModuleSnapshot|null{
 const [snapshot,setSnapshot]=useState<DisplaySnapshot|null>(null);
 // Start the handoff clock when a valid current snapshot first becomes outdated.
 // Do not restart it on subsequent reference changes or failed requests.
 const [handoff,setHandoff]=useState<{snapshot:DisplaySnapshot;startedAt:number}|null>(null);
 const now=Date.now();
 const waiting=kind==='tactical'&&!!snapshot&&!!ref&&!!context&&snapshot.session===session&&snapshot.context===context&&snapshot.value.ref!==ref&&snapshot.value.ref.split('-')[1]===ref.split('-')[1];
 const transition=waiting&&snapshot?(handoff?.snapshot===snapshot?handoff:{snapshot,startedAt:now}):null;
 if(transition!==handoff)setHandoff(transition);
 useEffect(()=>{
  if(!handoff)return;
  const timer=window.setTimeout(()=>setSnapshot(old=>old===handoff.snapshot?null:old),Math.max(0,1500-(Date.now()-handoff.startedAt)));
  return()=>clearTimeout(timer);
 },[handoff]);
 useEffect(()=>{if(!ref){setSnapshot(null);return;}let stopped=false,timer:number|undefined;const c=new AbortController();
  // Expire an old display if the replacement cannot be fetched. Do not extend on retries.
  const expiry=window.setTimeout(()=>setSnapshot(old=>old?.value.ref===ref?old:null),1500);
  const load=async()=>{try{const r=await fetch(`/api/modules/${kind}`,{signal:c.signal,cache:'no-store'});if(!r.ok)throw Error('snapshot unavailable');const v:unknown=await r.json();if(!isModuleSnapshot(v)||v.kind!==kind||v.ref!==ref)throw Error('snapshot changed');if(!stopped)setSnapshot({session,context,value:v,receivedAt:Date.now()});}catch{if(!stopped)timer=window.setTimeout(load,250);}};void load();return()=>{stopped=true;c.abort();clearTimeout(timer);clearTimeout(expiry);};},[kind,ref,session,context]);
 const result=displaySnapshot(snapshot,ref,session,context,kind==='tactical',now,transition?.startedAt);
 return result?.kind===kind?result:null;
}
function EngineText({hex,encoding}:{hex:string|null;encoding:LegacyEncoding}){return <>{normalizeRuns(engineRuns(hex,encoding)).map((r,i)=><span key={i} style={r.color?{color:r.color}:undefined}>{r.text}</span>)}</>;}
// Keep article text readable if a locally generated asset is unavailable.
function GuideImage({icon,registry}:{icon:string|null;registry:PortraitRegistry}){
 const src=icon?registry.get(icon):undefined;
 const [failed,setFailed]=useState<string>();
 return src&&failed!==src?<img className="guide-art" src={src} alt="" data-guide-icon={icon} loading="lazy" decoding="async" onError={()=>setFailed(src)}/>:null;
}
function initialEncoding():LegacyEncoding{try{return localStorage.getItem('zonelink.gameEncoding')==='windows-1251'?'windows-1251':'windows-1252';}catch{return 'windows-1252';}}
export function ModulesPanel({kind,refId,session,active,locale,registry,commandToken}:{commandToken:string|null;kind:Exclude<ModuleKind,'tactical'|'statistics'>;refId:string|null;session:number;active:boolean;locale:Locale;registry:PortraitRegistry}){
 const snapshot=useModule(kind,active?refId:null,session),[encoding,setEncoding]=useState<LegacyEncoding>(initialEncoding),[search,setSearch]=useState(''),[category,setCategory]=useState(''),[selected,setSelected]=useState('');
 const cmd=useCommands(active?commandToken:null,locale);
 const [boardCategory,setBoardCategory]=useState(initialBoardCategory);
 const chooseBoardCategory=(id:string)=>{setBoardCategory(id);try{sessionStorage.setItem('zonelink.taskboardCategory',id);}catch{}};
 const boardCats=snapshot?.kind==='taskboard'?taskboardCategories(snapshot.data,locale,encoding):[];
 const effectiveBoard=selectedBoardCategory(boardCats,boardCategory);
 const boardText=taskboardLabels[locale];
 const l=labels[locale],tr=translator(locale),text=(v:string|null)=>v===null?'':normalizeGameText(decodeEngineText(v,encoding)),catName=(v:string)=>kind==='guide'?l[25+categories.indexOf(v.replace(/^encyclopedia_/,''))]??categoryFallback(locale):boardCats.find(c=>c.id===v)?.label??categoryFallback(locale);
 // Unknown category must not accidentally index into another label.
 const displayCategory=(v:string)=>kind==='guide'&&!categories.includes(v.replace(/^encyclopedia_/,''))?categoryFallback(locale):catName(v);
 const changeEncoding=(v:LegacyEncoding)=>{setEncoding(v);try{localStorage.setItem('zonelink.gameEncoding',v);}catch{}};
 const entries=snapshot?.kind==='guide'?snapshot.data.entries:snapshot?.kind==='taskboard'?snapshot.data.entries:[];
 const cats=[...new Set(entries.map(e=>e.category))],effectiveCategory=cats.includes(category)?category:'';
 const matches=(...v:string[])=>v.join(' ').toLocaleLowerCase(locale).includes(search.toLocaleLowerCase(locale));
 const guide=snapshot?.kind==='guide'?snapshot.data.entries.filter(e=>(!effectiveCategory||e.category===effectiveCategory)&&matches(text(e.titleHex),e.id)):[];
 const item=guide.find(e=>e.id===selected)??null;
 const offers=snapshot?.kind==='taskboard'?snapshot.data.entries.filter(e=>e.category===effectiveBoard&&matches(text(e.nameHex),text(e.titleHex),text(e.detailsHex),text(e.descriptionHex))):[];
 const radio=snapshot?.kind==='radio'?snapshot.data:null;
 const status=(v:boolean|null)=>v===null?l[7]:v?l[8]:l[9];
 const fmt=(n:number|null)=>n===null?'—':new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(n);
 const duration=(n:number|null)=>n===null?'—':`${Math.floor(n/60000)}:${String(Math.floor(n/1000)%60).padStart(2,'0')}`;
 return <section className="mirror-panel modules-panel"><div className="comms-heading"><h2>{tr(kind)}</h2><label className="comms-encoding"><span>{l[22]}</span><select aria-label={l[22]} value={encoding} onChange={e=>changeEncoding(e.target.value as LegacyEncoding)}><option value="windows-1252">UTF-8 / CP1252</option><option value="windows-1251">UTF-8 / CP1251</option></select></label></div>
 {active&&kind!=='guide'&&<div className="command-status"><span>{cmd.enabled?cmd.l[0]:cmd.l[1]}</span>{kind==='taskboard'&&<button disabled={!cmd.enabled||cmd.pending} onClick={()=>void cmd.send('board.refresh')}>{cmd.l[2]}</button>}<span role="status" aria-live="polite">{cmd.message}</span></div>}
 {!active?<p className="mirror-empty">{tr('noSignal')}</p>:!snapshot?<p className="mirror-empty">{l[0]}</p>:<>
 {kind==='guide'&&<div className="modules-controls"><select aria-label={l[2]} value={effectiveCategory} onChange={e=>{setCategory(e.target.value);setSelected('');}}><option value="">{l[2]}</option>{cats.map(c=><option key={c} value={c}>{displayCategory(c)}</option>)}</select><input value={search} onChange={e=>setSearch(e.target.value)} aria-label={l[1]} placeholder={l[1]}/><span>{guide.length}</span></div>}
 {kind==='guide'&&<div className="guide-layout"><select className="compact-guide-select" aria-label={l[4]} value={item?.id??''} onChange={e=>setSelected(e.target.value)}><option value="">{l[4]}</option>{guide.map(e=><option key={e.id} value={e.id}>{displayText(text(e.titleHex),locale,'article')}</option>)}</select><div className="guide-list mirror-scroll">{!guide.length?<p>{l[3]}</p>:guide.map(e=><button key={e.id} aria-pressed={item?.id===e.id} onClick={()=>setSelected(e.id)}>{displayText(text(e.titleHex),locale,'article')}</button>)}</div><article className="guide-article mirror-scroll">{!item?<p className="mirror-empty">{l[4]}</p>:<><h3>{displayText(text(item.titleHex),locale,'article')}</h3><GuideImage key={item.id} icon={item.icon} registry={registry}/><div className="engine-text">{item.bodyHex===null?l[7]:<EngineText hex={item.bodyHex} encoding={encoding}/>}</div>{item.extraHex&&<div className="engine-text"><EngineText hex={item.extraHex} encoding={encoding}/></div>}</>}</article></div>}
 {kind==='taskboard'&&<>
  <div className="modules-controls taskboard-search">
   <input value={search} onChange={e=>setSearch(e.target.value)} aria-label={l[1]} placeholder={l[1]}/>
   <span>{l[23]}: {offers.length} / {boardCats.find(c=>c.id===effectiveBoard)?.count??0}</span>
  </div>
  <div className="taskboard-layout">
   <div className="taskboard-categories mirror-scroll" role="group" aria-label={boardText[0]}>
    {boardCats.map(c=>{const icon=registry.get(`ui_inGame2_pda_taskboard_custom_category_${c.id}`);return <button key={c.id} type="button" aria-pressed={effectiveBoard===c.id} onClick={()=>chooseBoardCategory(c.id)}>{icon&&<img src={icon} alt="" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}<span>{c.label}</span><b>{c.count}</b></button>;})}
   </div>
   <select className="taskboard-compact" aria-label={boardText[0]} value={effectiveBoard} disabled={!boardCats.length} onChange={e=>chooseBoardCategory(e.target.value)}>
    {!boardCats.length&&<option value="">{l[3]}</option>}
    {boardCats.map(c=><option key={c.id} value={c.id}>{c.label} ({c.count})</option>)}
   </select>
   <div className="taskboard-offers mirror-scroll">
    {effectiveBoard&&<h3 className="taskboard-category-title">{displayCategory(effectiveBoard)}</h3>}
    {!offers.length?<p className="mirror-empty">{l[3]}</p>:offers.map(o=>{
     const title=text(o.titleHex).trim();
     const heading=title?displayText(title,locale,'mission'):boardText[1];
     return <article key={`${o.category}:${o.id}:${o.npc}`} className="offer-card">
      <header><Portrait icon={o.portrait} registry={registry}/><div><strong>{text(o.nameHex)||'—'}</strong><div>{displayCategory(o.category)}{o.blocked===true?` · ${l[21]}`:''}</div></div>{o.icon&&registry.has(o.icon)&&<Portrait icon={o.icon} registry={registry}/>}</header>
      <h3>{heading}</h3>
      {text(o.detailsHex).trim()?<div className="engine-text"><EngineText hex={o.detailsHex} encoding={encoding}/></div>:!title&&<small className="taskboard-no-details">{boardText[2]}</small>}
      {o.descriptionHex&&<p className="engine-text"><EngineText hex={o.descriptionHex} encoding={encoding}/></p>}
      <button disabled={!cmd.enabled||cmd.pending||o.blocked!==false||!refId} onClick={()=>{if(refId&&window.confirm(`${cmd.l[4]}\n${heading}`))void cmd.send('board.accept',{revision:refId,category:o.category,task:o.id,npc:o.npc});}}>{cmd.l[3]}</button>
     </article>;
    })}
   </div>
  </div>
 </>}
 {radio&&<div className="mirror-scroll radio-layout"><section className="radio-card"><h3>{l[10]} · {status(radio.radio)}</h3><div className="radio-dial">{[1,2].map(c=><button key={c} aria-pressed={radio.channel===c} className={radio.channel===c?'selected':''} disabled={!cmd.enabled||cmd.pending||radio.radio!==true||radio.busy===true||radio.channel===c} onClick={()=>void cmd.send('radio.channel',{channel:c})}>{c===1?'ZONE.FM':'CHPR'}</button>)}</div><p>{l[12]}: {fmt(radio.channel)} · {l[13]}: {fmt(radio.radioVolume)} · {l[19]}: {status(radio.busy)}</p><div className="command-buttons"><button disabled={!cmd.enabled||cmd.pending||radio.radio!==false||radio.busy===true} onClick={()=>void cmd.send('radio.start')}>{cmd.l[11]}</button><button disabled={!cmd.enabled||cmd.pending||radio.radio!==true||radio.busy===true} onClick={()=>void cmd.send('radio.stop')}>{cmd.l[12]}</button><button disabled={!cmd.enabled||cmd.pending||radio.radio!==true||radio.busy===true} onClick={()=>void cmd.send('radio.volume_down')}>{cmd.l[18]}</button><button disabled={!cmd.enabled||cmd.pending||radio.radio!==true||radio.busy===true} onClick={()=>void cmd.send('radio.volume_up')}>{cmd.l[19]}</button></div></section><section className="radio-card"><h3>{l[11]} · {status(radio.player)}</h3><h2>{text(radio.trackHex)||'—'}</h2><dl><dt>{l[15]}</dt><dd>{text(radio.playlistHex)||'—'} ({fmt(radio.playlists)})</dd><dt>{l[16]}</dt><dd>{duration(radio.lengthMs)}</dd><dt>{l[13]}</dt><dd>{fmt(radio.playerVolume)}</dd><dt>{l[20]}</dt><dd>{status(radio.playing)}</dd><dt>{l[17]}</dt><dd>{fmt(radio.loop)}</dd><dt>{l[18]}</dt><dd>{status(radio.shuffle)}</dd></dl><p>{l[24]}</p><div className="command-buttons"><button disabled={!cmd.enabled||cmd.pending||radio.player!==false} onClick={()=>void cmd.send('player.start')}>{cmd.l[11]}</button><button disabled={!cmd.enabled||cmd.pending||radio.player!==true} onClick={()=>void cmd.send('player.stop')}>{cmd.l[12]}</button>{([['player.previous',13],['player.next',14],['player.playlist',15],['player.loop',16],['player.shuffle',17],['player.volume_down',18],['player.volume_up',19]] as const).map(([a,i])=><button key={a} disabled={!cmd.enabled||cmd.pending||radio.player!==true} onClick={()=>void cmd.send(a)}>{cmd.l[i]}</button>)}</div></section></div>}
 </>}</section>;
}
