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

-- ORIGIN08: stock Anomaly 1.5.3 sets started=true BEFORE its warning
-- period. Use independent game clocks and the engine's time-factor scaling.
local milspec=false
zonelink_capabilities={installed=function(name)assert(name=='item_milpda');return milspec end}
local factor=10
level={get_time_factor=function()return factor end}
local clocks={emission=0,psi=0}
game.get_game_time=function()return {diffSec=function(_,start)return clocks[start] end}end
local function forbidden()error('must not instantiate or mutate native managers')end
surge_manager={SurgeManager={started=false,inited_time='emission',surge_time=222},get_surge_manager=forbidden}
psi_storm_manager={PsiStormManager={started=false,inited_time='psi',psi_storm_duration=254},get_psi_storm_manager=forbidden}
local emission,psi=surge_manager.SurgeManager,psi_storm_manager.PsiStormManager
local messages={}
function printf(...)messages[#messages+1]=string.format(...)end
local function phase(a,b)
 now=now+250
 assert(payload('active')=='{"emission":"'..a..'","psiStorm":"'..b..'"}',payload('active'))
end
reset()
phase('idle','idle')
emission.started=true
phase('warning','idle')
clocks.emission=460;phase('warning','idle')
clocks.emission=470;phase('active','idle')
local count=#messages
clocks.emission=700;phase('active','idle')
assert(#messages==count,'no per-sample log spam')
assert(messages[count]:find('emission phase=active',1,true))
clocks.emission=2220;phase('active','idle') -- only native started=false ends an event
emission.started=false;phase('idle','idle')
psi.started=true
phase('idle','warning')
clocks.psi=390;phase('idle','warning')
clocks.psi=400;phase('idle','active')
emission.started=true;clocks.emission=10;phase('warning','active')
clocks.emission=470;phase('active','active')
psi.started=false;emission.started=false;phase('idle','idle')
-- Moving across saves, re-equipping or joining an active phenomenon.
emission.started=true;clocks.emission=1000
assert(payload('uncharged')=='null')
phase('active','idle')
reset();phase('active','idle')
-- Invalid clock data must not falsely report that a known event has ended.
factor=0;phase('active','idle')
factor=10;clocks.emission=nil;phase('active','idle')
clocks.emission=0;phase('warning','idle')
factor=5;clocks.emission=235;phase('active','idle')
-- A modded provider keeps the original negative-time behavior.
milspec=true;reset();clocks.emission=10;phase('active','idle')
clocks.emission=-10;phase('warning','idle')
-- Unknown manager shapes also retain the original behavior.
milspec=false;reset();emission.surge_time=300;clocks.emission=10;phase('active','idle')
surge_manager=nil;phase('unknown','idle')
print('PASS ORIGIN08: stock warning windows, time factor, native end, simultaneous events, reset, clock failures, legacy compatibility and transition diagnostics')
