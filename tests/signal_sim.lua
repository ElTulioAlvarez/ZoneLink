-- Run from the repository root; tests the exact isolated adapter section.
local f=assert(io.open('addon/gamedata/scripts/zonelink_data_link.script','rb'))
local raw=f:read('*a');f:close()
local block=assert(raw:match('%-%- SIGNAL01 BEGIN:(.-)%-%- SIGNAL01 END'))
-- BEGIN line contains a comment; remove text through its newline.
block=assert(block:match('\n(.*)'))
local loader=loadstring or load
local chunk=assert(loader(block..'\nreturn signal_payload,reset_signal'))
local payload,reset=chunk()
local now,elapsed=0,0
function time_global() return now end
game={get_game_time=function() return {diffSec=function()return elapsed end} end}
surge_manager={SurgeManager={started=false}}
psi_storm_manager={PsiStormManager={started=false}}
assert(payload('active')=='{"emission":"idle","psiStorm":"idle"}')
surge_manager.SurgeManager.started=true
elapsed=-10
assert(payload('active')=='{"emission":"idle","psiStorm":"idle"}') -- rate limit
now=250
assert(payload('active')=='{"emission":"warning","psiStorm":"idle"}')
elapsed=10;now=500
assert(payload('active')=='{"emission":"active","psiStorm":"idle"}')
psi_storm_manager.PsiStormManager.started=true;now=750
assert(payload('active')=='{"emission":"active","psiStorm":"active"}')
assert(payload('no_pda')=='null')
surge_manager=nil
assert(payload('active')=='{"emission":"unknown","psiStorm":"active"}')
reset();psi_storm_manager.PsiStormManager=nil
assert(payload('active')=='{"emission":"unknown","psiStorm":"unknown"}')
print('SIGNAL01 adapter simulation OK')
