-- Stock Anomaly corpse discovery: no map mutation, external addons or offline reads.
local device,charged,region,milspec='device_pda_3',true,'l01_escape',false
-- X-Ray's luabind game_object lacks operator== in stock 1.5.3.
-- Simulate that behavior rather than plain Lua table equality.
local game_object_mt={__eq=function()error('No such operator defined')end}
local actor=setmetatable({id=function()return 99 end,alive=function()return true end,item_in_slot=function()return {section=function()return device end}end},game_object_mt)
local function body(kind,alive,x)
 return setmetatable({kind=kind,alive=function(self)return self.living end,living=alive,x=x,
  position=function(self)return {x=self.x,y=2,z=3}end},game_object_mt)
end
local online={
 [10]=body('stalker',false,10),
 [11]=body('monster',false,11),
 [12]=body('stalker',true,12),
 [13]=body('item',false,13),
 [14]=body('stalker',false,0/0),
 [16]=body('stalker',false,16),
 [99]=actor,
}
local registered={[10]=true,[11]=true,[12]=true,[13]=true,[14]=true,[15]=true}
db={actor=actor,OnlineStalkers={10,12,14,16,99}}
item_device={is_pda_charged=function()return charged end}
zonelink_capabilities={installed=function(name)return name=='item_milpda' and milspec end}
release_body_manager={get_release_body_manager=function()return {release_objects_table=registered}end}
function IsStalker(o)return o.kind=='stalker'end
function IsMonster(o)return o.kind=='monster'end
level={name=function()return region end,object_by_id=function(i)return online[i]end,
 map_has_object_spot=function()error('no native map registration needed')end}
function alife_object()error('no offline coordinates allowed')end
task_manager={get_task_manager=function()return {task_info={}}end}
task={in_progress=1}
local messages={}
function printf(...)messages[#messages+1]=string.format(...)end
assert(loadfile('addon/gamedata/scripts/zonelink_tactical.script'))()
local function has(frame,i)return frame:find('"id":'..i..',"spot":"deadbody_location"',1,true)~=nil end
local initial=capture()
assert(messages[#messages]:find('provider=vanilla pda=device_pda_3',1,true),'provider trace')
assert(messages[#messages]:find('cleanup=6(table) stalkers=5(table) resolved=6 dead=5 characters=4 emitted=3',1,true),'diagnostic counters')
local count=#messages;capture();assert(#messages==count,'identical diagnostics not repeated')
assert(not travel_spot_registered(actor,10,'deadbody_location'),'corpse is never a travel target')
assert(has(initial,10) and has(initial,11) and has(initial,16),'normal, mutant and story bodies')
for _,i in ipairs({12,13,14,15})do assert(not has(initial,i),'live, non-character, bad position, offline')end
local _,duplicates=initial:gsub('"id":10,"spot":"deadbody_location"','')
assert(duplicates==1,'deduplicate cleanup and online registries')
assert(initial:find('"level":"l01_escape","position":[10.00000,2.00000,3.00000]',1,true))
online[10].x=20
assert(capture():find('"level":"l01_escape","position":[20.00000,2.00000,3.00000]',1,true),'body movement')
online[10]=nil
online[11].living=true
assert(not has(capture(),10) and not has(capture(),11),'removal and ID reuse')
online[12].living=false
assert(has(capture(),12),'new death')
for _,v in ipairs({'device_pda_1','device_pda_2'})do
 device=v;assert(not capture():find('"kind":"corpse"',1,true),'PDA downgrade')
 assert(messages[#messages]:find('disabled pda='..v,1,true),'PDA downgrade trace')
end
device='device_pda_3';charged=false;assert(not pcall(capture),'uncharged PDA');charged=true
milspec=true
item_milpda={actor_can_see_killspots=function()return false end}
assert(not capture():find('"kind":"corpse"',1,true),'Milspec rules retained')
milspec=false
release_body_manager=nil
assert(has(capture(),16),'online stalker fallback without manager')
region='l02_garbage';online={};db.OnlineStalkers={}
reset()
assert(not capture():find('"kind":"corpse"',1,true),'no stale deaths across levels or saves')
print('PASS ORIGIN07: PDA gate, pre-existing bodies, new deaths, mutants, story NPCs, deduplication, invalid/offline/live exclusion, movement, removal and provider isolation, unsupported object equality and diagnostic counters')
