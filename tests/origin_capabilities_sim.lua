-- Run from repo root with Lua 5.1+ or LuaJIT.
local files={}
function getFS() return {exist=function(_,root,name) assert(root=='$game_scripts$');return files[name] end} end
local loaded=0
setmetatable(_G,{__index=function(_,name) if name=='pda_taskboard' then loaded=loaded+1;error('unexpected lazy-load') end end})
dofile('addon/gamedata/scripts/zonelink_capabilities.script')
assert(taskboard()==false and loaded==0)
assert(payload()=='{"taskboard":false}')
files['pda_taskboard.script']=true
reset();assert(taskboard()==false and loaded==1)
pda_taskboard={get_data=function()error('must not execute')end,get_details=function()end,refresh_tasks=function()end,get_nearby_npcs=function()end,accept_task=function()end}
reset();assert(taskboard()==true and payload()=='{"taskboard":true}')
pda_taskboard.accept_task=nil;reset();assert(taskboard()==false)
print('PASS ORIGIN02: absent, broken, compatible and incomplete Taskboard providers')
