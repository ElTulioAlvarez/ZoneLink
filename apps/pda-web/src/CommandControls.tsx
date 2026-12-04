import {useRef,useState} from 'react';
import {isTravelQuote,type Action,type Command} from '../../../packages/protocol/src/commands';
import type {Locale} from '../../../packages/i18n/src/index';
const strings:Record<Locale,string[]>={
 en:['Remote controls enabled','Read only / command link unavailable','Fetch tasks','Accept task','Confirm accepting this task in GAMMA?','Waiting for engine…','Native action dispatched; check the game state.','Task accepted by engine','Taskboard refreshed','Rejected or expired; refresh and check conditions.','Outcome uncertain. Check GAMMA before trying again.','Start','Stop','Previous','Next','Playlist','Repeat','Shuffle','Volume −','Volume +'],
 es:['Control remoto habilitado','Solo lectura / canal de comandos no disponible','Buscar tareas','Aceptar tarea','¿Aceptar esta tarea en GAMMA?','Esperando al motor…','Acción enviada al motor; comprueba el estado.','Tarea aceptada por el motor','Tablón actualizado','Rechazado o caducado; comprueba las condiciones.','Resultado incierto. Comprueba GAMMA antes de volver a intentar.','Iniciar','Detener','Anterior','Siguiente','Lista','Repetición','Aleatorio','Volumen −','Volumen +'],
 pt:['Controle remoto habilitado','Somente leitura / canal indisponível','Buscar tarefas','Aceitar tarefa','Aceitar esta tarefa no GAMMA?','Aguardando motor…','Ação enviada ao motor; verifique o estado.','Tarefa aceita pelo motor','Quadro atualizado','Rejeitado ou expirado; verifique as condições.','Resultado incerto. Verifique o GAMMA antes de tentar novamente.','Iniciar','Parar','Anterior','Próxima','Lista','Repetir','Aleatório','Volume −','Volume +'],
 ru:['Удалённое управление включено','Только чтение / канал недоступен','Получить задания','Принять задание','Принять это задание в GAMMA?','Ожидание движка…','Команда передана; проверьте состояние игры.','Задание принято движком','Доска обновлена','Отклонено или просрочено; проверьте условия.','Результат неизвестен. Проверьте GAMMA перед повтором.','Пуск','Стоп','Назад','Далее','Плейлист','Повтор','Случайно','Громкость −','Громкость +'],
 uk:['Віддалене керування увімкнено','Лише читання / канал недоступний','Отримати завдання','Прийняти завдання','Прийняти це завдання в GAMMA?','Очікування рушія…','Команду передано; перевірте стан гри.','Завдання прийнято рушієм','Дошку оновлено','Відхилено або прострочено; перевірте умови.','Результат невідомий. Перевірте GAMMA перед повтором.','Пуск','Стоп','Назад','Далі','Список','Повтор','Випадково','Гучність −','Гучність +']};
export function useCommands(token:string|null,locale:Locale){
 const l=strings[locale],guard=useRef(false),[pending,setPending]=useState(false),[result,setResult]=useState('');
 const send=async(action:Action,params:Omit<Command,'token'|'action'>={})=>{
  if(!token||guard.current)return;guard.current=true;setPending(true);setResult('');
  const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),6500);
  try{const res=await fetch('/api/commands',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,action,...params}),signal:controller.signal});const v=await res.json() as {result?:string;id?:string;quote?:unknown};setResult(v.result??'uncertain');return {result:v.result,id:v.id,quote:isTravelQuote(v.quote)?v.quote:undefined};}catch{setResult('uncertain');}finally{clearTimeout(timer);guard.current=false;setPending(false);}
 };
 const message=pending?l[5]:!result?'':result==='quoted'?'':result==='dispatched'?l[6]:result==='accepted'?l[7]:result==='refreshed'?l[8]:['uncertain','unconfirmed','engine_error'].includes(result)?l[10]:l[9];
 return {l,pending,enabled:!!token,send,message};
}
