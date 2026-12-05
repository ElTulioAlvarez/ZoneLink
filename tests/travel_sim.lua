-- Simulation of the PDA callback contract, not an X-Ray runtime test.
local now=1000;os.time=function()return now end
local charged,registered,allowed=true,true,true
local slot=2
local actor={active_slot=function()return slot end,id=function()return 1 end,alive=function()return true end,item_in_slot=function()return {id=function()return 10 end}end}
item_device={is_pda_charged=function()return charged end};clsid={smart_terrain=1}
local o={clsid=function()return 1 end,m_game_vertex_id=5,name=function()return 'target' end}
function alife_object(i)if i==12 then return o end end
local origin='garbage';level={name=function()return origin end,map_has_object_spot=function(i,s)return registered and i==12 and s=='fast_travel' and 1 or 0 end}
function alife()return {level_name=function()return 'cordon' end}end
function game_graph()return {vertex=function()return {level_id=function()return 5 end}end}end
game={translate_string=function(k)assert(k=='st_pda_fast_travel_to');return 'Fast travel to'end};game_fast_travel={}
local clicks,menus,price,duplicate,blocked,seen=0,0,0,false,false,nil
local duration="";local color="";local messages={}
function printf(...)messages[#messages+1]=string.format(...)end
function SendScriptCallback(name,ui,i,region,prop)
 assert(i==12 and region=='cordon')
 if name=='map_spot_menu_add_property' then menus=menus+1;assert(prop=='');seen=nil;if allowed then seen=color..'Fast travel to target'..duration..(price>0 and ': '..price..' RU' or '');ui:AddItem(seen);if duplicate then ui:AddItem(seen) end end;ui:AddItem('Hire a guide to target');ui:AddItem('Set waypoint')
 else assert(name=='map_spot_menu_property_clicked' and prop==seen);if not blocked then clicks=clicks+1 end end
end
assert(loadfile('addon/gamedata/scripts/zonelink_travel.script'))()
local a,b=string.rep('a',32),string.rep('b',32)
local function q(id)return command(actor,'travel.quote','12','cordon',id or a,'-')end
local function e(id)return command(actor,'travel.execute','12','cordon',b,id or a)end
local result,extra=q();assert(result=='quoted' and extra:find('"provider":"native"',1,true) and clicks==0);assert(e()=='dispatched' and clicks==1);assert(e()=='rejected' and clicks==1)
game_fast_travel.script_version='2.20.0';price=1000;result,extra=q();assert(result=='quoted' and extra:find('"provider":"fair"',1,true));price=1200;assert(e()=='rejected' and clicks==1);assert(q()=='quoted');blocked=true;assert(e()=='dispatched' and clicks==1);blocked=false;assert(q()=='quoted');allowed=false;assert(e()=='rejected' and clicks==1);assert(q()=='rejected');allowed=true
assert(q()=='quoted');now=1021;assert(e()=='rejected');assert(q()=='quoted');assert(e(b)=='rejected');assert(q()=='quoted');origin='other';assert(e()=='rejected');origin='garbage'
assert(q()=='quoted');reset();assert(e()=='rejected');charged=false;assert(q()=='rejected');charged=true;registered=false;assert(q()=='rejected');registered=true;assert(command(actor,'travel.quote','12','fake',a,'-')=='rejected');duplicate=true;assert(q()=='rejected');duplicate=false
slot=8;assert(q()=='rejected');slot=2;duration=' (1:05)';assert(q()=='quoted');duration=' (1:44)';assert(e()=='dispatched' and clicks==2);duration=''
game_fast_travel.script_version='2.3.2';assert(q()=='quoted');game_fast_travel.script_version='unknown';assert(e()=='rejected');assert(q()=='rejected');game_fast_travel.script_version=nil;zz_game_fast_travel_limiter={};result,extra=q();assert(result=='quoted' and extra:find('"provider":"limited"',1,true));assert(e()=='dispatched' and clicks==3)
color='%c[255,255,255,255]';assert(q()=='quoted');assert(e()=='dispatched' and clicks==4);color='';slot=8;assert(q()=='rejected' and messages[#messages]:find('HOLSTER_PDA',1,true));slot=2;registered=false;assert(q()=='rejected' and messages[#messages]:find('MARKER_NOT_REGISTERED',1,true));registered=true;allowed=false;assert(q()=='rejected' and messages[#messages]:find('NO_NATIVE_OPTION',1,true));allowed=true
print('PATHFINDER simulation passed: native, FFT, limiter, menu denial, changed quote, replay, expiry, context, unregistered, ambiguous, unknown provider and no false success')

-- A non-settlement is merely a candidate; never dispatch without the native menu.
local old_cls=o.clsid;o.clsid=function()return 2 end
local visible=true
zonelink_tactical={travel_spot_registered=function(a,i,s)return visible and a==actor and i==12 and s=='secondary_task_location'end}
local function qs()return command(actor,'travel.quote','12','cordon',a,'-','secondary_task_location')end
local function es()return command(actor,'travel.execute','12','cordon',b,a,'secondary_task_location')end
zz_game_fast_travel_limiter=nil;game_fast_travel.script_version=nil
assert(qs()=='quoted');assert(es()=='dispatched' and clicks==5)
assert(qs()=='quoted');assert(e()=='rejected' and clicks==5)
assert(qs()=='quoted');visible=false;assert(es()=='rejected' and clicks==5);assert(qs()=='rejected');visible=true
allowed=false;assert(qs()=='rejected');allowed=true
game_fast_travel.script_version='2.20.0';assert(qs()=='rejected' and clicks==5)
game_fast_travel.script_version=nil;assert(qs()=='quoted');game_fast_travel.script_version='2.20.0';assert(es()=='rejected' and clicks==5)
print('PASS RC1: registered non-settlement, native denial, spot binding, disappearance, FFT restriction and provider change')
