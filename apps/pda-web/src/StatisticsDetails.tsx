import {useState} from 'react';
import {useModule} from './Modules';
import {Portrait,type PortraitRegistry} from './Portrait';
import {engineRuns} from '../../../packages/protocol/src/modules';
import {completionRatio} from '../../../packages/protocol/src/statistics';
import type {Mirror} from '../../../packages/protocol/src/mirror';
import type {Locale} from '../../../packages/i18n/src/index';
import './statistics.css';
const labels:Record<Locale,string[]>={
 en:['Time in the Zone','Rank points','Ranking position','Reputation','days','hours','minutes','Exploration','Visited regions','Achievements','Unlocked articles','Unlocked achievements','Stalker ranking','Native ranking not available yet. Open the in-game Statistics tab.','No unlocked achievements','Detailed statistics unavailable','Search ranking','No matching stalkers'],
 es:['Tiempo en la Zona','Puntuación de rango','Posición en el ranking','Reputación','días','horas','minutos','Exploración','Regiones visitadas','Logros','Artículos desbloqueados','Logros desbloqueados','Clasificación de stalkers','Ranking nativo aún no disponible. Abre Estadísticas en el PDA del juego.','Sin logros desbloqueados','Estadísticas detalladas no disponibles','Buscar stalker','Sin coincidencias'],
 pt:['Tempo na Zona','Pontos de patente','Posição no ranking','Reputação','dias','horas','minutos','Exploração','Regiões visitadas','Conquistas','Artigos desbloqueados','Conquistas desbloqueadas','Ranking de stalkers','Ranking nativo ainda indisponível. Abra Estatísticas no PDA do jogo.','Sem conquistas desbloqueadas','Estatísticas detalhadas indisponíveis','Buscar stalker','Nenhum resultado'],
 ru:['Время в Зоне','Очки ранга','Место в рейтинге','Репутация','дн.','ч.','мин.','Исследование','Посещённые локации','Достижения','Открытые статьи','Полученные достижения','Рейтинг сталкеров','Рейтинг недоступен. Откройте статистику в игровом КПК.','Нет достижений','Подробная статистика недоступна','Поиск сталкера','Нет результатов'],
 uk:['Час у Зоні','Очки рангу','Місце в рейтингу','Репутація','дн.','год.','хв.','Дослідження','Відвідані локації','Досягнення','Відкриті статті','Отримані досягнення','Рейтинг сталкерів','Рейтинг недоступний. Відкрийте статистику в ігровому КПК.','Немає досягнень','Докладна статистика недоступна','Пошук сталкера','Немає збігів']};
export function StatisticsDetails({refId,session,context,mirror,locale,registry}:{refId:string|null;session:number;context:string|null;mirror:Mirror;locale:Locale;registry:PortraitRegistry}){
 const snapshot=useModule('statistics',refId,session,context),d=snapshot?.kind==='statistics'?snapshot.data:null;
 const [search,setSearch]=useState('');const l=labels[locale],fmt=new Intl.NumberFormat(locale),n=(v:number|null|undefined)=>v==null?'—':fmt.format(v);
 const encoding=locale==='ru'||locale==='uk'?'windows-1251':'windows-1252';
 const plain=(v:string|null)=>engineRuns(v,encoding).map(r=>r.text).join('');
 const rich=(v:string|null)=>engineRuns(v,encoding).map((r,i)=><span key={i} style={r.color?{color:r.color}:undefined}>{r.text}</span>);
 const sec=d?.elapsedSeconds,elapsed=sec==null?'—':sec>=86400?`${n(Math.floor(sec/86400))} ${l[4]} · ${n(Math.floor(sec%86400/3600))} ${l[5]}`:sec>=3600?`${n(Math.floor(sec/3600))} ${l[5]}`:sec>=60?`${n(Math.floor(sec/60))} ${l[6]}`:`${n(sec)} s`;
 const progress:[[string,number|null,number|null],[string,number|null,number|null],[string,number|null,number|null]]=[[l[8],mirror.stats.visited_levels,d?.visitedTotal??null],[l[9],mirror.stats.achievements,mirror.stats.achievements_total],[l[10],mirror.stats.articles,mirror.stats.articles_total]];
 const q=search.trim().toLocaleLowerCase(locale),rows=d?.ranking?.filter(r=>`${plain(r.nameHex)} ${plain(r.descriptionHex)}`.toLocaleLowerCase(locale).includes(q))??[];
 return <div className="statistics-details"><div className="mirror-grid mirror-profile">{[[l[0],elapsed],[l[1],n(d?.rankPoints)],[l[2],d?.rankPosition==null?'—':`#${n(d.rankPosition)}`],[l[3],d?.reputationHex?plain(d.reputationHex):'—']].map(([name,value])=><div className="mirror-stat" key={name}><span>{name}</span><strong>{value}</strong></div>)}</div>
 <h3>{l[7]}</h3><div className="statistics-progress">{progress.map(([name,value,total])=>{const pct=completionRatio(value,total);return <div className="mirror-stat" key={name}><span>{name}</span><strong>{n(value)} / {n(total)}</strong>{pct!==null&&<><progress value={pct} max={100} aria-label={name}/><small>{new Intl.NumberFormat(locale,{maximumFractionDigits:1}).format(pct)}%</small></>}</div>})}</div>
 <h3>{l[11]}</h3>{d?.achievements==null?<p>{l[15]}</p>:d.achievements.length===0?<p>{l[14]}</p>:<div className="statistics-achievements">{d.achievements.map(a=><article key={a.id}><Portrait registry={registry} icon={a.icon}/><div><strong>{a.nameHex?rich(a.nameHex):a.id}</strong><p>{rich(a.descriptionHex)}</p>{a.hintHex&&<small>{rich(a.hintHex)}</small>}</div></article>)}</div>}
 <h3>{l[12]}</h3>{!d?.ranking?.length?<p>{l[13]}</p>:<><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={l[16]} aria-label={l[16]}/>{rows.length===0?<p>{l[17]}</p>:<div className="statistics-ranking">{rows.map(r=><article key={r.slot} data-player={r.player}><Portrait registry={registry} icon={r.icon}/><div><strong>{rich(r.nameHex)}</strong><p>{rich(r.descriptionHex)}</p></div></article>)}</div>}</>}
 </div>;
}
