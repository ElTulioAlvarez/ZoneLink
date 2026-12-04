-- Standalone simulation; run from the repository root with Lua 5.4.
local clock=1000;os.time=function()return clock end
local path=os.tmpname();os.remove(path)
getFS=function()return {update_path=function()return path end}end
printf=function(...)print(string.format(...))end
local npc={id=function()return 5 end,alive=function()return true end,relation=function()return 0 end}
local item={id=function()return 15 end}
local actor={id=function()return 1 end,item_in_slot=function()return item end,alive=function()return true end,get_task=function(self,id)return self.tasks[id] end,tasks={}}
local manager={task_info={}};task_manager={get_task_manager=function()return manager end,task_ini={section_exist=function()return true end}}
local calls,refresh,accepted=0,0,0;local board={cat={{task_id='test',npc_id=5}}}
pda_taskboard={refresh_tasks=function()refresh=refresh+1 end,get_data=function()return board end,get_nearby_npcs=function()return {npc}end,accept_task=function(id,n)accepted=accepted+1;manager.task_info[id]={task_giver_id=n};actor.tasks[id]={}end}
level={object_by_id=function(id)if id==5 then return npc end end};game_object={enemy=2};dialogs={has_tasks_by_npc=function()return false end};item_device={is_pda_charged=function()return true end};zonelink_modules={current_ref=function()return 'a-rev-1'end,invalidate=function()end};ui_pda_radio_tab={action_radio_start=function()calls=calls+1 end,action_radio_ch=function(n)assert(n==2);calls=calls+1 end}
dofile('addon/gamedata/scripts/zonelink_commands.script')
local function payload(seq,state)return payload_fn(actor,state or 'active','"l02_garbage"','device_pda_1',seq)end
payload_fn=_G.payload
local function tok(v)return assert(v:match('"token":"([^"]+)"'))end
local function put(token,seq,action,revision,category,task,npc,channel,expiry)
 local id=string.rep('a',32);local f=assert(io.open(path,'wb'));f:write(table.concat({'ZLC1',id,token,seq,expiry or clock+2,action,revision or '-',category or '-',task or '-',npc or '-',channel or '-'},'|')..'\nEND:'..id..'\n');f:close()
end
local function scope(v)return assert(v:match('"scope":"([^"]+)"'))end
local initial=payload(1);local oldscope=scope(initial);local a=tok(initial);put(a,1,'radio.start');local v=payload(2);assert(v:find('dispatched') and calls==1);local b=tok(v);assert(a~=b and scope(v)==oldscope);payload(3);assert(calls==1)
put(b,3,'radio.channel',nil,nil,nil,nil,0);v=payload(4);assert(v:find('rejected') and calls==1)
put(tok(v),4,'radio.channel',nil,nil,nil,nil,2);v=payload(5);assert(v:find('dispatched') and calls==2)
put(tok(v),5,'board.refresh');v=payload(6);assert(v:find('refreshed') and refresh==1)
put(tok(v),6,'board.accept','b-old-1','cat','test',5);v=payload(7);assert(v:find('rejected') and accepted==0)
put(tok(v),7,'board.accept','a-rev-1','cat','test',5);v=payload(8);assert(v:find('accepted') and accepted==1 and board.cat==nil);payload(9);assert(accepted==1)
put(tok(v),9,'radio.start',nil,nil,nil,nil,nil,clock-1);v=payload(10);assert(v:find('expired') and calls==2)
put(tok(v),10,'radio.start');assert(payload(11,'no_pda')=='null');v=payload(12);assert(calls==2 and scope(v)~=oldscope)
put(tok(v),12,'radio.start');reset();v=payload(13);assert(calls==2)
local selections=0;zonelink_tactical={select_task=function(a,k)assert(a==actor and k=='test');selections=selections+1;return 'dispatched'end}
put(tok(v),13,'task.select','b-old-1',nil,'test');v=payload(14);assert(v:find('rejected') and selections==0)
put(tok(v),14,'task.select','a-rev-1',nil,'test');v=payload(15);assert(v:find('dispatched') and selections==1);payload(16);assert(selections==1)
local wpCalls,invalidated=0,nil
zonelink_tactical.waypoint_command=function(a,action,x,y,i,extra)assert(a==actor and action=='waypoint.edit' and x=='54657374' and y=='-' and i=='30' and extra=='-');wpCalls=wpCalls+1;return 'dispatched'end
zonelink_modules.invalidate=function(k)invalidated=k end
put(tok(v),16,'waypoint.edit','a-rev-1','54657374','-',30);v=payload(17);assert(v:find('dispatched') and wpCalls==1 and invalidated=='tactical');payload(18);assert(wpCalls==1)
local travelCalls=0
zonelink_travel={reset=function()end,command=function(a,action,i,region,request,qid)
 assert(a==actor and i=='30' and region=='l02_garbage');travelCalls=travelCalls+1
 if action=='travel.quote' then return 'quoted','{"labelHex":"54657374","provider":"native"}' end
 assert(action=='travel.execute' and qid==string.rep('a',32));return 'dispatched'
end}
put(tok(v),18,'travel.quote','b-old-1','l02_garbage',nil,30);v=payload(19);assert(v:find('quoted') and travelCalls==1)
put(tok(v),19,'travel.quote','a-rev-1','l02_garbage',nil,30);v=payload(20);assert(v:find('"result":"quoted"',1,true) and v:find('"provider":"native"',1,true) and travelCalls==2 and invalidated=='tactical')
put(tok(v),20,'travel.execute','a-rev-1','l02_garbage',string.rep('a',32),30);v=payload(21);assert(v:find('dispatched') and travelCalls==3 and not v:find('"quote":',1,true));payload(22);assert(travelCalls==3)
os.remove(path);print('COMMAND simulation passed')
