local lines, cb = {}, nil
function printf(fmt,s) lines[#lines+1]=string.format(fmt,s) end
function RegisterScriptCallback(name,f) assert(name=='on_map_right_click'); cb=f end
local function vec(x,y,z) return {x=x,y=y,z=z} end
function vector() return {set=function(_,x,y,z) return vec(x,y,z) end} end
function rq_result() return {} end
local hit=true
local current='garbage'
local rays=0
level={name=function() return current end,get_bounding_volume=function() return {min=vec(-100,-20,-100),max=vec(100,50,100)} end,ray_pick=function(start,dir,range,flags,result,actor) assert(flags==2 and dir.y==-1 and range==70 and actor==db.actor);rays=rays+1;result.range=45;return hit end,vertex_id=function(p) assert(p.y==5);return 123 end}
db={actor={}}
local vs={{lid=1,p=vec(10,7,10),lv=55},{lid=2,p=vec(10,99,10),lv=89},{lid=1,p=vec(30,8,30),lv=77}}
function alife() return {level_name=function(_,id) return ({[1]='garbage',[2]='cordon'})[id] end} end
local endless=false
function game_graph() return {valid_vertex_id=function(_,id) return endless or id<#vs end,vertex=function(_,id) local v=vs[id+1];if not v then return nil end;return {level_id=function() return v.lid end,level_point=function() return v.p end,level_vertex_id=function() return v.lv end} end} end
dofile('addon/gamedata/scripts/zonelink_spatial.script')
local function check(name,x,z,y,lv,gv,mode)
 local v,err=resolve(name,x,z,db.actor);assert(v,err);assert(v.y==y and v.lvid==lv and v.gvid==gv and v.mode==mode)
end
check('garbage',10,10,5,123,0,'ray');check('garbage',28,30,5,123,2,'ray')
local n=rays;check('cordon',10,10,99,89,1,'graph_fallback');assert(rays==n)
hit=false;check('garbage',10,10,7,55,0,'graph_fallback')
local function reject(name,x,z,reason)local v,e=resolve(name,x,z,db.actor);assert(not v and e==reason)end
reject('garbage',200,0,'outside_bounds');reject('unknown',10,10,'no_graph_vertex');reject('garbage',0/0,10,'bad_input');endless=true;reject('garbage',10,10,'graph_limit')
print('PASS spatial: 8 simulated cases')
