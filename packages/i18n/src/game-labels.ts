import {objectSpotName,patrolSpotName,corpseLabel} from './map-spots';
// Presentation only: never use display labels as protocol identifiers.
import type {Locale} from './index';
import type {EngineRun,TacticalMarker,TacticalData,TacticalTask} from '../../protocol/src/modules';
import {engineRuns} from '../../protocol/src/modules';
import type {LegacyEncoding} from '../../protocol/src/comms';
export const regionNames: Readonly<Record<string,string>> = Object.freeze({
  "l03_agroprom": "Agroprom",
  "l03u_agr_underground": "Agroprom Underground",
  "l07_military": "Army Warehouses",
  "l12_stancia_2": "Chernobyl NPP (North)",
  "l12_stancia": "Chernobyl NPP (South)",
  "l01_escape": "Cordon",
  "k01_darkscape": "Darkscape",
  "l04_darkvalley": "Dark Valley",
  "l09_deadcity": "Dead City",
  "l11_hospital": "Deserted Hospital",
  "fake_start": "Fake Start",
  "l02_garbage": "Garbage",
  "l13_generators": "Generators",
  "k00_marsh": "Great Swamps",
  "jupiter": "Jupiter",
  "jupiter_underground": "Jupiter Underground",
  "l08u_brainlab": "Laboratory X16 (Yantar)",
  "l04u_labx18": "Laboratory X18 (Dark Valley)",
  "l10u_bunker": "Laboratory X19 (Radar)",
  "labx8": "Laboratory X8 (Outskirts)",
  "l10_limansk": "Limansk",
  "l12u_control_monolith": "Monolith Control Center",
  "l13u_warlab": "Monolith War Lab",
  "pripyat": "Outskirts",
  "l11_pripyat": "Pripyat",
  "l10_radar": "Radar",
  "l10_red_forest": "Red Forest",
  "l05_bar": "Rostok",
  "l12u_sarcofag": "Sarcophagus",
  "k02_trucks_cemetery": "Truck Cemetery",
  "l06_rostok": "Wild Territory",
  "l08_yantar": "Yantar",
  "zaton": "Zaton",
  "y04_pole": "Meadow"
});
const labels:Record<Locale,readonly string[]>={
  "en": [
    "Unknown region",
    "Point of interest",
    "Stash",
    "Searched stash",
    "Unique stash",
    "Player stash",
    "Mission objective",
    "Guide to objective",
    "Mission",
    "Article",
    "Unknown category",
    "Unknown faction",
    "Unknown rank",
    "Trader",
    "Civilian",
    "PDA",
    "Unknown device"
  ],
  "es": [
    "Región desconocida",
    "Punto de interés",
    "Alijo",
    "Alijo registrado como revisado",
    "Alijo especial",
    "Alijo del jugador",
    "Objetivo de misión",
    "Guía hacia el objetivo",
    "Misión",
    "Artículo",
    "Categoría desconocida",
    "Facción desconocida",
    "Rango desconocido",
    "Comerciante",
    "Civil",
    "PDA",
    "Dispositivo desconocido"
  ],
  "pt": [
    "Região desconhecida",
    "Ponto de interesse",
    "Esconderijo",
    "Esconderijo revistado",
    "Esconderijo especial",
    "Esconderijo do jogador",
    "Objetivo da missão",
    "Guia até o objetivo",
    "Missão",
    "Artigo",
    "Categoria desconhecida",
    "Facção desconhecida",
    "Patente desconhecida",
    "Comerciante",
    "Civil",
    "PDA",
    "Dispositivo desconhecido"
  ],
  "ru": [
    "Неизвестная локация",
    "Точка интереса",
    "Тайник",
    "Обысканный тайник",
    "Особый тайник",
    "Тайник игрока",
    "Цель задания",
    "Проводник к цели",
    "Задание",
    "Статья",
    "Неизвестная категория",
    "Неизвестная группировка",
    "Неизвестный ранг",
    "Торговец",
    "Гражданский",
    "КПК",
    "Неизвестное устройство"
  ],
  "uk": [
    "Невідома локація",
    "Точка інтересу",
    "Схованка",
    "Оглянута схованка",
    "Особлива схованка",
    "Схованка гравця",
    "Ціль завдання",
    "Провідник до цілі",
    "Завдання",
    "Стаття",
    "Невідома категорія",
    "Невідоме угруповання",
    "Невідомий ранг",
    "Торговець",
    "Цивільний",
    "КПК",
    "Невідомий пристрій"
  ]
};
const ranks:Record<Locale,readonly string[]>={
  "en": [
    "Rookie",
    "Trainee",
    "Experienced",
    "Professional",
    "Veteran",
    "Expert",
    "Master",
    "Legend"
  ],
  "es": [
    "Novato",
    "Aprendiz",
    "Experimentado",
    "Profesional",
    "Veterano",
    "Experto",
    "Maestro",
    "Leyenda"
  ],
  "pt": [
    "Novato",
    "Aprendiz",
    "Experiente",
    "Profissional",
    "Veterano",
    "Especialista",
    "Mestre",
    "Lenda"
  ],
  "ru": [
    "Новичок",
    "Стажёр",
    "Опытный",
    "Профессионал",
    "Ветеран",
    "Эксперт",
    "Мастер",
    "Легенда"
  ],
  "uk": [
    "Новачок",
    "Стажер",
    "Досвідчений",
    "Професіонал",
    "Ветеран",
    "Експерт",
    "Майстер",
    "Легенда"
  ]
};

const rankIds=['novice','trainee','experienced','professional','veteran','expert','master','legend'];
const own=(o:Readonly<Record<string,string>>,k:string)=>Object.hasOwn(o,k)?o[k]:undefined;
export function regionName(id:string|null|undefined,locale:Locale):string{return id?own(regionNames,id)??labels[locale][0]:'—';}
export function rankName(id:string|null,locale:Locale):string{return id===null?'—':ranks[locale][rankIds.indexOf(id)]??labels[locale][12];}
export function otherFactionName(id:string,locale:Locale):string{return id==='trader'?labels[locale][13]:id==='civilian'?labels[locale][14]:labels[locale][11];}
export function deviceName(id:string|null|undefined,locale:Locale):string{
 if(!id)return `${labels[locale][15]} —`;
 const model=/^device_pda_([0-4])$/.exec(id);
 if(model)return `${labels[locale][15]} ${model[1]}`;
 if(id==='device_pda_milspec')return `${labels[locale][15]} Milspec`;
 if(id==='device_pda_getac')return `${labels[locale][15]} Getac`;
 if(id==='device_pda_actor')return labels[locale][15];
 return labels[locale][16];
}
// Replace only complete, known technical tokens. Do not replace ordinary words
// like Jupiter or Zaton in a sentence, nor rewrite mission prose or command IDs.
const tokenPattern=/[A-Za-z0-9_-]+/g;
export function normalizeGameText(text:string):string{
 return text.replace(tokenPattern,token=>token.includes('_')?own(regionNames,token)??token:token);
}
export function normalizeRuns(runs:readonly EngineRun[]):EngineRun[]{return runs.map(r=>({...r,text:normalizeGameText(r.text)}));}
const technical=/^(?:[a-z0-9]+_)+[a-z0-9_.-]+$/i;
const noHint=/^(?:no hint|nil|null|undefined|none|без подсказки)$/i;
export function displayText(text:string,locale:Locale,fallback:'mission'|'article'|'category'|'marker'='marker'):string{
 const cleaned=text.trim();const known=own(regionNames,cleaned);if(known)return known;
 if(cleaned&&!technical.test(cleaned)&&!noHint.test(cleaned))return normalizeGameText(cleaned);
 return labels[locale][fallback==='mission'?8:fallback==='article'?9:fallback==='category'?10:1];
}
export function taskName(t:TacticalTask,encoding:LegacyEncoding,locale:Locale):string{const text=engineRuns(t.titleHex,encoding).map(r=>r.text).join('');if(t.id==='task_placeable_waypoint'&&/script_zone\d+/i.test(text))return ({en:'Custom waypoint',es:'Marcador personalizado',pt:'Marcador personalizado',ru:'Личная метка',uk:'Особиста позначка'} as const)[locale];return displayText(text,locale,'mission');}
export function markerDisplayName(m:TacticalMarker,data:TacticalData,encoding:LegacyEncoding,locale:Locale):string{
 if(m.kind==='patrol')return patrolSpotName(m.spot,locale);
 const task=data.tasks.find(t=>t.id===m.task);
 if(task)return taskName(task,encoding,locale);
 const raw=engineRuns(m.hintHex,encoding).map(r=>r.text).join('').trim();
 if(m.kind==='object'&&/^(?:trader|mechanic|medic|barman|scout|guide|campfire|level changer)$/i.test(raw))return objectSpotName(m.spot,locale);
 if(raw&&!noHint.test(raw)&&(!technical.test(raw)||own(regionNames,raw)))return normalizeGameText(raw);
 if(m.kind==='object')return objectSpotName(m.spot,locale);
 if(m.kind==='corpse')return corpseLabel[locale];
 const index=m.kind==='area'?1:m.kind==='task'?6:m.kind==='guider'?7:m.spot==='treasure_searched'?3:m.spot==='treasure_unique'?4:m.spot==='treasure_player'?5:2;
 return labels[locale][index];
}
export function categoryFallback(locale:Locale):string{return labels[locale][10];}
