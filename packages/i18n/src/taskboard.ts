import type {Locale} from './index';
import type {TaskboardData} from '../../protocol/src/modules';
import {decodeEngineText,type LegacyEncoding} from '../../protocol/src/comms';
import {categoryFallback,normalizeGameText} from './game-labels';

const ids=['on_init_fate_task','rest','setup_assault_task','setup_bounty_task','setup_fetch_task','on_init_delivery_task'] as const;
const names:Record<Locale,readonly string[]>={
 en:['Fate Tasks','Other Tasks','Camp Assault Tasks','Bounty Tasks','Fetch Tasks','Delivery Tasks'],
 es:['Tareas de destino','Otras tareas','Asalto a campamentos','Recompensas','Recolección','Entregas'],
 pt:['Tarefas de destino','Outras tarefas','Ataques a acampamentos','Recompensas','Coleta','Entregas'],
 ru:['Задания судьбы','Другие задания','Штурм лагерей','Награды за цели','Поиск предметов','Доставка'],
 uk:['Завдання долі','Інші завдання','Штурм таборів','Нагороди за цілі','Пошук предметів','Доставка']
};
export const taskboardLabels:Record<Locale,readonly [string,string,string]>={
 en:['Task category','Untitled offer','No additional details'],
 es:['Categoría de tarea','Oferta sin título','Sin detalles adicionales'],
 pt:['Categoria da tarefa','Oferta sem título','Sem detalhes adicionais'],
 ru:['Категория задания','Задание без названия','Нет дополнительных сведений'],
 uk:['Категорія завдання','Завдання без назви','Немає додаткових відомостей']
};
export interface BoardCategory {id:string;label:string;count:number}
export function taskboardCategories(data:TaskboardData,locale:Locale,encoding:LegacyEncoding):BoardCategory[]{
 const counts=new Map<string,number>();
 for(const entry of data.entries)counts.set(entry.category,(counts.get(entry.category)??0)+1);
 const meta=new Map((data.categories??[]).map(c=>[c.id,c.labelHex] as const));
 return [...new Set([...meta.keys(),...counts.keys()])].sort().map(id=>{
  const known=ids.findIndex(key=>key===id);
  const raw=meta.get(id);
  const native=raw?normalizeGameText(decodeEngineText(raw,encoding)).trim():'';
  const label=known>=0?names[locale][known]:native&&native!==`st_pda_caption_${id}`?native:categoryFallback(locale);
  return {id,label,count:counts.get(id)??0};
 });
}
export function selectedBoardCategory(categories:readonly BoardCategory[],preferred:string):string{
 return categories.some(c=>c.id===preferred)?preferred:categories.find(c=>c.count>0)?.id??categories[0]?.id??'';
}
