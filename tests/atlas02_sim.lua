-- ATLAS02: run from repository root using Lua 5.1+ / LuaJIT.
local actor={alive=function()return true end,item_in_slot=function()return {} end}
db={actor=actor,storage={[12]=true},smart_terrain_by_id={},story_by_id={}}
item_device={is_pda_charged=function()return true end}
task_manager={get_task_manager=function()return {task_info={}} end}
game={translate_string=function(s)return s end}
function printf()end
local entries={
 [10]={{spot_type='ui_pda2_trader_location',text='Remote trader'}},
 [11]={{spot_type='treasure',text='Known stash'}},
 [12]={{spot_type='campfire_lit',text='Local fire'}},
 [13]={{spot_type='warfare_stalker_spot',text='Remote squad'}},
 [15]={{spot_type='fast_travel',text='Remote area'}},
 [16]={{spot_type='deadbody_location_skul',text='Remote corpse'}},
}
local rows={
 {id=10,spot_type='ui_pda2_trader_location',x=9999},
 {id=10,spot_type='ui_pda2_trader_location'},
 {id=11,spot_type='treasure'},
 {id=12,spot_type='campfire_lit'},
 {id=13,spot_type='warfare_stalker_spot'},
 {id=14,spot_type='ui_pda2_medic_location'}, -- not actually registered
 {id=15,spot_type='fast_travel'},
 {id=16,spot_type='deadbody_location_skul'},
 {id=17,spot_type='treasure_all'}, -- hidden stash
 {id=-1,spot_type='ui_pda2_trader_location'},
}
local accessed={}
function alife_object(i)
 accessed[i]=true
 return {m_game_vertex_id=i==12 and 1 or 2,position={x=i,y=0,z=1}}
end
function game_graph()return {vertex=function(_,v)return {level_id=function()return v end}end}end
function alife()return {level_name=function(_,i)return i==1 and 'local_region' or 'remote_region'end,iterate_objects=function()end}end
level={name=function()return 'local_region'end,object_by_id=function()end,
 map_get_object_spots_by_id=function(i)return entries[i] or {} end,
 map_has_object_spot=function(i,s)for _,e in ipairs(entries[i] or {})do if e.spot_type==s then return 1 end end return 0 end,
 map_get_all_object_spots=function()return rows end}
dofile('addon/gamedata/scripts/zonelink_tactical.script')
local function has(s,i)return s:find('"id":'..i..',"spot":',1,true)~=nil end
reset();tick(1000);local body=capture()
assert(has(body,10) and has(body,11) and has(body,12) and has(body,15))
assert(body:find('"id":10,"spot":"ui_pda2_trader_location","kind":"object","level":"remote_region"',1,true))
assert(not body:find('9999',1,true),'cached bulk position used')
local _,count=body:gsub('"id":10,','');assert(count==1,'duplicate marker')
for _,i in ipairs({13,14,16,17})do assert(not has(body,i) and not accessed[i],'unregistered or dynamic candidate leaked')end
entries[10]={};assert(not has(capture(),10),'removed marker persisted')
entries[18]={{spot_type='ui_pda2_medic_location',text='New remote medic'}}
rows[#rows+1]={id=18,spot_type='ui_pda2_medic_location'}
tick(11001);assert(has(capture(),18),'new global marker not discovered')
level.map_get_all_object_spots=nil;reset();tick(12000);body=capture()
assert(has(body,12) and not has(body,18),'legacy fallback failed')
level.map_get_all_object_spots=function()error('unsupported API')end;reset();tick(13000)
assert(has(capture(),12),'throwing native API broke legacy fallback')
print('PASS ATLAS02: remote POIs, allowlist, native registration, deduplication, removal, refresh, legacy fallback')


-- ATLAS02-HF2: legacy executable can discover native POIs outside db.storage.
level.map_get_all_object_spots=nil
entries[70]={{spot_type='ui_pda2_actor_sleep_location',text='Remote bed'}}
entries[71]={{spot_type='ui_pda2_trader_location',text='Remote trader'}}
entries[72]={{spot_type='warfare_stalker_spot',text='Remote squad'}}
entries[73]={{spot_type='deadbody_location_skul',text='Remote body'}}
entries[74]={{spot_type='treasure_all',text='Hidden stash'}}
entries[75]={}
local old_alife=alife
local enumeration=0
function alife()
 local a=old_alife()
 a.iterate_objects=function(_,cb)
  enumeration=enumeration+1
  for i=70,75 do cb({id=i}) end
  cb({id=70}) -- duplicate server object
 end
 return a
end
reset();tick(20000)
assert(not has(capture(),70),'remote bed should not yet be discovered')
tick(20100) -- bounded compatibility scan in idle tick
assert(not accessed[70] and not accessed[71],'scan resolved coordinates prematurely')
tick(30001) -- normal candidate refresh picks up the discovered IDs
local remote=capture()
assert(has(remote,70) and has(remote,71),'compatibility scan lost remote POIs')
assert(remote:find('"id":70,"spot":"ui_pda2_actor_sleep_location","kind":"object","level":"remote_region"',1,true))
local _,bed_count=remote:gsub('"id":70,','');assert(bed_count==1,'duplicate bed')
for i=72,75 do assert(not has(remote,i) and not accessed[i],'hidden or dynamic object exposed')end
entries[70]={};assert(not has(capture(),70),'removed bed persisted')
reset();assert(not has(capture(),71),'compatibility candidates survived reset')
print('PASS ATLAS02-HF2: remote native POIs, incremental fallback, no hidden coordinates, removal, reset')

-- ORIGIN04: vanilla X-Ray without extended enumeration APIs.
level.map_get_all_object_spots=nil
level.map_get_object_spots_by_id=nil

entries[40]={
 {spot_type='ui_pda2_medic_location',text='Vanilla medic'}
}

entries[41]={
 {spot_type='treasure_all',text='Hidden stash'}
}

local vanilla_base=alife

function alife()
 local sim=vanilla_base()

 sim.iterate_objects=nil

 sim.object=function(_,i)
  if i==40 or i==41 then return {id=i} end
 end

 return sim
end

accessed[40]=nil
accessed[41]=nil

reset()
tick(40000)
tick(40100)
tick(50001)

local vanilla=capture()

assert(has(vanilla,40),'Vanilla registered medic missing')
assert(not has(vanilla,41),'Hidden stash exposed')
assert(not accessed[41],'Hidden object coordinates accessed')

entries[40]={}

assert(not has(capture(),40),'Removed native marker persisted')

print('PASS ORIGIN04: vanilla discovery, native visibility, removal')

