local actor,charged,selected,now,accessed={},true,'active',1000,{}
local objects={active={status='selected',current_title='Title',current_descr='Description',current_target=0,storyline=true},complete={status='completed',current_target=11},rf={status='selected',current_title='RF',current_target=nil}}
local native={active={},complete={},rf={}};local states={active=1,complete=2,rf=1}
function actor:alive()return true end;function actor:item_in_slot()return {} end
function actor:get_task(k)return native[k]end;function actor:get_task_state(k)return states[k]end
function actor:is_active_task(n)return n==native[selected]end;function actor:set_active_task(n)for k,v in pairs(native)do if v==n then selected=k end end end
item_device={is_pda_charged=function()return charged end};task={in_progress=1};task_manager={get_task_manager=function()return {task_info=objects}end};game={translate_string=function(s)return s end};db={actor=actor,smart_terrain_by_id={[30]={}},story_by_id={},storage={[40]={},[41]={},[43]={}}};treasure_manager={caches={[20]=true,[21]=true,[22]=true}}
local entries={[0]={{spot_type='storyline_task_location',text='target'}},[20]={{spot_type='treasure',text='known'}},[21]={},[22]={{spot_type='treasure_all',text='hidden'}},[30]={{spot_type='fast_travel',text='area'}},[40]={{spot_type='ui_pda2_trader_location',text='trader'}},[41]={{spot_type='campfire_lit',text='fire'}},[42]={{spot_type='level_changer_up',text='exit'}},[43]={{spot_type='deadbody_location_skul',text='hidden'}}}
level={name=function()return 'garbage'end,map_get_object_spots_by_id=function(i)return entries[i]or{}end,map_has_object_spot=function(i,s)for _,e in ipairs(entries[i]or{})do if e.spot_type==s then return 1 end end return 0 end,object_by_id=function()end};function alife_object(i)accessed[i]=true;return {m_game_vertex_id=1,position={x=i,y=0,z=1}}end
function game_graph()return {vertex=function()return {level_id=function()return 1 end}end}end;clsid={level_changer=94,level_changer_s=95};function alife()return {level_name=function()return 'garbage'end,iterate_objects=function(_,cb)cb({id=42,clsid=function()return 94 end});cb({id=44,clsid=function()return 5 end})end}end
local xml_calls=0
utils_catspaw_mapspots={get_mapspot_texture_data=function()xml_calls=xml_calls+1;error('native XML resolver must not run')end}
function CScriptXmlInit()xml_calls=xml_calls+1;error('native XML parser must not run')end
local entry=assert(io.tmpfile());local oldmeta=debug.getmetatable(entry);debug.setmetatable(entry,{__index=objects.active});objects.active=entry
assert(loadfile('addon/gamedata/scripts/zonelink_tactical.script'))();reset();tick(now);local body=capture();assert(body:find('"id":"active"',1,true));assert(not body:find('"id":"complete"',1,true));assert(body:find('"id":0',1,true));assert(body:find('"id":20',1,true));assert(body:find('ui_pda2_trader_location',1,true));assert(body:find('campfire_lit',1,true));assert(body:find('"icon":null',1,true));assert(xml_calls==0,'native XML resolver was called');entries[41]={{spot_type='campfire_unlit',text='fire'}};local switched=capture();assert(switched:find('campfire_unlit',1,true));assert(not switched:find('campfire_lit',1,true));assert(body:find('level_changer_up',1,true));assert(not accessed[43] and not accessed[44]);entries[41]={};assert(not capture():find('campfire_lit',1,true));assert(not accessed[21]and not accessed[22]and not accessed[11]);assert(body:find('"id":"rf"',1,true));assert(select_task(actor,'complete')=='rejected');assert(select_task(actor,'rf')=='dispatched');assert(capture():find('"id":"rf","selected":true',1,true));entries[20]={};assert(not capture():find('"id":20',1,true));charged=false;assert(not pcall(capture));charged=true;reset();assert(capture():find('"areasReady":false',1,true));for n=1,25 do tick(now+n*1000);capture() end;assert(xml_calls==0,'native XML resolver was called during repeated capture');-- Device progression: native spots may linger on downgrade; eligibility is authoritative.
local allowed={};item_milpda={actor_pda_can_see_mapspot=function(c)return allowed[c]==true end}
SIMBOARD={squads={[50]=true,[51]=true,[52]=true,[53]=true,[54]=true,[55]=true}}
local squads={[50]={player_id='stalker',m_game_vertex_id=1,position={x=50,y=0,z=1}},[51]={player_id='csky',m_game_vertex_id=1,position={x=51,y=0,z=1}},[52]={player_id='bandit',m_game_vertex_id=1,position={x=52,y=0,z=1}},[53]={player_id='stalker',m_game_vertex_id=1,position={x=53,y=0,z=1}},[54]={player_id='stalker',m_game_vertex_id=2,position={x=54,y=0,z=1}},[55]={player_id='bandit',m_game_vertex_id=1,position={x=55,y=0,z=1}}}
entries[50]={{spot_type='warfare_stalker_spot',text='Loner'}};entries[51]={{spot_type='warfare_csky_spot',text='Clear Sky'}};entries[52]={{spot_type='warfare_bandit_spot',text='Bandit'}};entries[54]=entries[50];entries[55]=entries[50]
local old_object=alife_object;function alife_object(i)if squads[i]then return squads[i]end;return old_object(i)end
function game_graph()return {vertex=function(_,v)return {level_id=function()return v end}end}end
local old_alife=alife;function alife()local v=old_alife();v.level_name=function(_,i)return i==1 and 'garbage' or 'other'end;return v end
local function has(body,i)return body:find('"id":'..i..',"spot":"warfare_',1,true)~=nil end
local p1=capture();assert(not has(p1,50) and not has(p1,51))
allowed.stalker=true;local p2=capture();assert(has(p2,50) and not has(p2,51) and not has(p2,52) and not has(p2,53) and not has(p2,54) and not has(p2,55))
allowed.csky=true;local p3=capture();assert(has(p3,50) and has(p3,51) and not has(p3,52))
allowed.bandit=true;assert(has(capture(),52));allowed={};assert(not has(capture(),50) and not has(capture(),52));allowed.stalker=true;entries[50]={};assert(not has(capture(),50));assert(xml_calls==0)
print('PASS DEVICE01: native registered spots, progression, region, spoofed spot, downgrade, removal, zero XML')
-- DEVICE02: bodies from the native tracked registry only, with native spots and dead state.
local corpses={[60]={m_game_vertex_id=1,position={x=60,y=0,z=1},alive=function()return false end},[61]={m_game_vertex_id=1,position={x=61,y=0,z=1},alive=function()return true end},[62]={m_game_vertex_id=2,position={x=62,y=0,z=1},alive=function()return false end},[63]={m_game_vertex_id=1,position={x=63,y=0,z=1},alive=function()return false end},[64]={m_game_vertex_id=1,position={x=64,y=0,z=1},alive=function()return false end}}
local mbr={m_game_vertex_id=1,position={x=65,y=0,z=1},alive=function()return true end,online=true}
local prev_object=alife_object;function alife_object(i)if i==65 then return mbr end;return corpses[i] or prev_object(i)end
local body_style='deadbody_location_whtx';local kills=false
item_milpda.actor_can_see_killspots=function()return kills end
ish_kill_tracker={tracked_bodies={[60]={icon=body_style},[61]={icon=body_style},[62]={icon=body_style},[63]={icon=body_style}}}
for _,i in ipairs({60,61,62,64})do entries[i]={{spot_type=body_style,text='native dead body'}}end
local function corpse_in(body,i)return body:find('"id":'..i..',"spot":"deadbody_',1,true)~=nil end
assert(not corpse_in(capture(),60));kills=true;local b=capture();assert(corpse_in(b,60));for i=61,64 do assert(not corpse_in(b,i))end
entries[60]={};assert(not corpse_in(capture(),60));entries[60]={{spot_type=body_style,text='native dead body'}};kills=false;assert(not corpse_in(capture(),60))
entries[50]={{spot_type='warfare_stalker_spot',text='Loner'}};entries[65]={{spot_type='squadmate_stalker_spot',text='Loner'}}
item_milpda.validated_faction=function(c)return c end;squads[50].commander_id=function()return 66 end;squads[50].squad_members=function()local done=false;return function()if not done then done=true;return {id=65}end end end
zzz_sim_squad_scripted_milpda={show_squadmate_mapspots=false};allowed.stalker=true
local function member_in()return capture():find('"id":65,"spot":"squadmate_stalker_spot"',1,true)~=nil end
assert(not member_in());zzz_sim_squad_scripted_milpda.show_squadmate_mapspots=true;assert(member_in());allowed.stalker=false;assert(not member_in());allowed.stalker=true;entries[65]={};assert(not member_in());assert(xml_calls==0)
print('PASS DEVICE02: native tracked dead bodies, unauthorized/hidden/live/remote exclusions, native members, MCM downgrade')
debug.setmetatable(entry,oldmeta);entry:close();print('PASS tactical: userdata, completed, ID 0, hidden spots, disappearing stash, select, PDA restriction, reset, zero native XML calls')
-- WAYPOINT02: native provider gates all mutations; no arbitrary object creation.
local current,sets,moves,deletes=nil,0,0,0
local wp='task_placeable_waypoint'
local original_object=alife_object
function alife_object(i)local o=original_object(i);o.id=i;return o end
tasks_placeable_waypoints={paw_enabled=true,valid_pda=function(f)return f=='show_w'end,get_current_waypoint=function()return current end,valid_waypoint_target=function(o)return o.id~=41 end,
 func_wp_set=function(args)sets=sets+1;current=args.se_obj.id;native[wp]={};states[wp]=1;objects[wp]={current_target=current,current_title='PAW',current_descr='go'}end,
 func_wp_mov=function(args)moves=moves+1;current=args.se_obj.id;objects[wp].current_target=current end,
 func_wp_del=function()deletes=deletes+1;current=nil;native[wp]=nil;states[wp]=nil;objects[wp]=nil;selected='active'end}
assert(capture():find('"waypoint":{"target":null,"freePlacement":false}',1,true));assert(waypoint_command(actor,'waypoint.set','fast_travel','-','30','-')=='dispatched');assert(current==30 and sets==1 and selected==wp)
assert(waypoint_command(actor,'waypoint.set','fast_travel','-','30','-')=='dispatched' and sets==1)
assert(waypoint_command(actor,'waypoint.set','fast_travel','-','99','-')=='rejected')
assert(waypoint_command(actor,'waypoint.set','warfare_stalker_spot','-','50','-')=='rejected')
assert(waypoint_command(actor,'waypoint.set','ui_pda2_trader_location','-','40','-')=='dispatched' and current==40 and moves==1)
assert(waypoint_command(actor,'waypoint.edit','54657374','2d','30','-')=='rejected')
assert(waypoint_command(actor,'waypoint.edit','54657374','2d','40','-')=='dispatched');assert(tasks_placeable_waypoints.custom_name=='Test' and tasks_placeable_waypoints.custom_desc=='-')
assert(waypoint_command(actor,'waypoint.edit','00','-','40','-')=='rejected');assert(waypoint_command(actor,'waypoint.edit','25635b7265645d','-','40','-')=='rejected')
assert(waypoint_command(actor,'waypoint.delete','-','-','30','-')=='rejected');charged=false;assert(waypoint_command(actor,'waypoint.delete','-','-','40','-')=='rejected');charged=true
tasks_placeable_waypoints.paw_enabled=false;assert(not capture():find('"waypoint"',1,true));assert(waypoint_command(actor,'waypoint.delete','-','-','40','-')=='rejected');tasks_placeable_waypoints.paw_enabled=true
assert(waypoint_command(actor,'waypoint.delete','-','-','40','-')=='dispatched' and current==nil and deletes==1);assert(xml_calls==0)
print('PASS WAYPOINT02: provider availability, registered targets, create/move/select/edit/delete, stale target and PDA rejection')

-- WAYPOINT03: coordinate creation uses only the spatial resolver + native PAW.
local p=tasks_placeable_waypoints
local created,zones,expired,spatial_calls=0,{}, {},0
p.waypoint_is_scriptzone=true
p.get_script_zone=function()return zones end
p.pin_exists=function(i)return i==101 end
p.set_pingspot_persistence=function(i,on)assert(on==false);expired[i]=true end
function vector()return {set=function(_,x,y,z)return {x=x,y=y,z=z}end}end
p.register_script_zone=function(pos,lv,gv)assert(pos.x==12.5 and pos.z==-3.25 and pos.y==4 and lv==123 and gv==456);created=created+1;local o={id=100+created};zones[o.id]=o;return o end
local original_move=p.func_wp_mov;p.func_wp_mov=function(args)assert(p.waypoint_is_scriptzone==false);original_move(args)end
zonelink_spatial={resolve=function(region,x,z,a)spatial_calls=spatial_calls+1;assert(x==12.5 and z==-3.25 and a==actor);if region=='missing' then return nil,'no_graph_vertex' end;return {y=4,lvid=123,gvid=456,mode='graph_fallback',graph_distance=region=='far' and 129 or 10} end}
assert(capture():find('"freePlacement":true',1,true))
local function place(region,x,z)return waypoint_command(actor,'waypoint.place',region,x or '12500',z or '-3250','-')end
assert(place('missing')=='rejected' and created==0);assert(place('far')=='rejected' and created==0)
assert(place('garbage','1e4')=='rejected' and created==0);assert(place('garbage','10000001')=='rejected' and created==0)
charged=false;assert(place('garbage')=='rejected' and created==0);charged=true
assert(place('garbage')=='dispatched' and created==1 and current==101)
assert(place('other')=='dispatched' and created==2 and current==102 and not expired[101])
p.waypoint_is_scriptzone=true;assert(place('garbage')=='dispatched' and created==3 and current==103 and expired[102])
assert(waypoint_command(actor,'waypoint.delete','-','-','103','-')=='dispatched' and current==nil)
assert(spatial_calls==5 and xml_calls==0)
print('PASS WAYPOINT03: local/remote placement, graph rejection, coordinate validation, PDA gate, old temporary cleanup, pin preservation')

assert(travel_spot_registered(actor,40,'ui_pda2_trader_location'));assert(not travel_spot_registered(actor,40,'campfire_lit'));assert(not travel_spot_registered(actor,60,'deadbody_location_whtx'));assert(not travel_spot_registered(actor,0,'storyline_task_location'));
entries[100]={{spot_type='secondary_task_location',text='wp'}};objects[wp]={current_target=100};native[wp]={};states[wp]=1;assert(travel_spot_registered(actor,100,'secondary_task_location'));states[wp]=2;assert(not travel_spot_registered(actor,100,'secondary_task_location'));
zonelink_travel={provider_mode=function()return 'native'end};assert(capture():find('"travelMode":"native"',1,true));print('PASS RC1 live travel marker and provider publication')
