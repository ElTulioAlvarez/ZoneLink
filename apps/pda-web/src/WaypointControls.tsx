import {useEffect,useRef,useState} from 'react';
import {useCommands} from './CommandControls';
import {waypointText} from '../../../packages/protocol/src/commands';
import {engineRuns,type TacticalData,type TacticalMarker} from '../../../packages/protocol/src/modules';
import type {LegacyEncoding} from '../../../packages/protocol/src/comms';
import type {Locale} from '../../../packages/i18n/src/index';
import {taskName} from '../../../packages/i18n/src/game-labels';
const labels:Record<Locale,readonly string[]>={
 en:['Set waypoint','Replace waypoint with this target?','Custom waypoint','Edit','Name','Description','Save','Cancel','Remove waypoint','Remove the current waypoint in GAMMA?','Select a registered marker in your current region.'],
 es:['Fijar waypoint','¿Reemplazar el waypoint por este objetivo?','Marcador personalizado','Editar','Nombre','Descripción','Guardar','Cancelar','Eliminar waypoint','¿Eliminar el waypoint actual en GAMMA?','Selecciona un marcador registrado de tu región actual.'],
 pt:['Definir waypoint','Substituir waypoint por este alvo?','Marcador personalizado','Editar','Nome','Descrição','Salvar','Cancelar','Remover waypoint','Remover o waypoint atual no GAMMA?','Selecione um marcador registrado na região atual.'],
 ru:['Установить метку','Заменить текущую метку этой целью?','Личная метка','Изменить','Название','Описание','Сохранить','Отмена','Удалить метку','Удалить текущую метку в GAMMA?','Выберите зарегистрированную метку в текущей области.'],
 uk:['Встановити позначку','Замінити поточну позначку цією ціллю?','Особиста позначка','Редагувати','Назва','Опис','Зберегти','Скасувати','Видалити позначку','Видалити поточну позначку в GAMMA?','Виберіть зареєстровану позначку в поточній області.']};
export function WaypointTargetButton({marker,data,token,revision,actorLevel,locale}:{marker:TacticalMarker;data:TacticalData;token:string|null;revision:string|null;actorLevel:string;locale:Locale}){
 const cmd=useCommands(token,locale),l=labels[locale];
 if(!data.waypoint||marker.level!==actorLevel||!['area','stash','object'].includes(marker.kind))return null;
 return <><button disabled={!cmd.enabled||!revision||cmd.pending} onClick={()=>{if(revision&&(data.waypoint!.target===null||data.waypoint!.target===marker.id||window.confirm(l[1])))void cmd.send('waypoint.set',{revision,npc:marker.id,category:marker.spot});}}>{l[0]}</button><span role="status">{cmd.message}</span></>;
}
export function WaypointEditor({data,token,revision,locale,encoding}:{data:TacticalData;token:string|null;revision:string|null;locale:Locale;encoding:LegacyEncoding}){
 const cmd=useCommands(token,locale),l=labels[locale],target=data.waypoint?.target;
 const [name,setName]=useState(''),[description,setDescription]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 const [editingTarget,setEditingTarget]=useState<number|null>(null);
 const task=data.tasks.find(t=>t.id==='task_placeable_waypoint');
 // Revisions can change while the user types. Only a different target or lost
 // command authorization invalidates the draft; a missing revision disables Save.
 useEffect(()=>{if(dialog.current?.open&&(target!==editingTarget||!token))dialog.current.close();},[target,token,editingTarget]);
 if(!data.waypoint)return null;
 const enabled=cmd.enabled&&!!revision&&!cmd.pending;
 const canSave=enabled&&target!=null&&editingTarget===target&&!!waypointText(name,64,true)&&!!waypointText(description,240);
 function openEditor(){
  if(target==null||!task||!enabled||!dialog.current)return;
  setEditingTarget(target);
  setName(taskName(task,encoding,locale));
  setDescription(engineRuns(task.descriptionHex,encoding).map(v=>v.text).join('').replace(/[\x00-\x1f\x7f]/g,' '));
  if(!dialog.current.open)dialog.current.showModal();
 }
 return <div className="tactical-row waypoint-editor">
  <span>{l[2]}</span>
  {target==null?<small>{l[10]}</small>:<>
   <button disabled={!enabled||!task} onClick={openEditor}>{l[3]}</button>
   <button disabled={!enabled} onClick={()=>{if(revision&&window.confirm(l[9]))void cmd.send('waypoint.delete',{revision,npc:target});}}>{l[8]}</button>
  </>}
  <span role="status">{cmd.message}</span>
  <dialog ref={dialog} className="waypoint-dialog" aria-label={`${l[3]} · ${l[2]}`} onClose={()=>{setEditingTarget(null);}}>
   <form className="waypoint-dialog-form" onSubmit={e=>{e.preventDefault();if(canSave&&revision&&target!=null)void cmd.send('waypoint.edit',{revision,npc:target,name,description});}}>
    <header><strong>{l[3]} · {l[2]}</strong><button type="button" aria-label={l[7]} onClick={()=>dialog.current?.close()}>×</button></header>
    <label>{l[4]}<input value={name} maxLength={64} onChange={e=>setName(e.target.value)}/></label>
    <label>{l[5]}<textarea value={description} maxLength={240} rows={3} onChange={e=>setDescription(e.target.value)}/></label>
    <div className="waypoint-dialog-actions"><button type="submit" disabled={!canSave}>{l[6]}</button><button type="button" onClick={()=>dialog.current?.close()}>{l[7]}</button></div>
    <small role="status" aria-live="polite">{cmd.message}</small>
   </form>
  </dialog>
 </div>;
}
