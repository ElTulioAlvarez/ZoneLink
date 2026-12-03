-- Run from repository root in a standalone Lua 5.1+ interpreter.
local now=0; local unlocked=true; local detail=false; local radio=false; local actor={}; local writes={}; local files={}
local oldopen=io.open
io.open=function(path,mode)
 local chunks={};return {write=function(self,...) for _,v in ipairs({...})do chunks[#chunks+1]=tostring(v)end;return self end,close=function()files[path]=table.concat(chunks);writes[#writes+1]=path;return true end}
end
function time_global()return now end
function getFS()return {update_path=function(_,root,file)return file end}end
function printf()end
function ini_file()local data={encyclopedia={'encyclopedia__notes','encyclopedia_achievements'},encyclopedia__notes={'encyclopedia__notes_a'},encyclopedia_achievements={'encyclopedia_achievements_a','encyclopedia_achievements_locked'}};return {section_exist=function(_,k)return data[k]~=nil end,line_count=function(_,k)return #data[k] end,r_line=function(_,k,i)return true,data[k][i+1]end}end
ui_pda_encyclopedia_tab={is_unlocked_note=function()return unlocked end,is_unlocked_article=function(k)return k=='encyclopedia_achievements_a'end,UpdateName=function(k)return k end,UpdateDescr=function(k,s)return s..'\\nextra' end}
game={translate_string=function(k)return k:match('_text2$') and k or 'real '..k end}
local npc={character_name=function()return 'Test'end,character_icon=function()return 'ui_portrait'end}
level={object_by_id=function()return npc end};dialogs={has_tasks_by_npc=function()return false end}
pda_taskboard={get_data=function()return {setup_fetch_task={{task_id='abc',npc_id=10,task_description='test'}}}end,get_details=function()return detail and {task_title='Details'} or nil end}
local radio_state=false;local radio_selected=2;local radio_vol=1.1;local plyr_vol=.5
ui_pda_radio_tab={action_radio_start=function()return radio_state end,action_radio_ch=function()return radio_selected end,action_radio_v_up=function()return radio_vol end,action_plyr_v_up=function()return plyr_vol end,get_plyr_param=function()return {state=false,loop=1,shuffle=true,display='Track',playlist='OST',now={playing=function()return false end,length=function()return 1000 end}}end,get_num_of_plyr=function()return 4 end,is_snd_playing=function()return false end}
dofile('addon/gamedata/scripts/zonelink_modules.script')
local function sample(state)return payload(actor,state or 'active','"l02_garbage"','device_pda_1')end
local first=sample();assert(#writes==3 and first:find('guide'));assert(not files['zonelink-module-guide-a.frame']:find('encyclopedia_achievements_locked',1,true));assert(files['zonelink-module-guide-a.frame']:find('"bodyHex"'));assert(sample()==first and #writes==3)
now=2000;detail=true;radio_state=true;local second=sample();assert(second~=first and #writes==5);assert(files['zonelink-module-taskboard-b.frame']:find('44657461696c73'));assert(files['zonelink-module-radio-b.frame']:find('"radio":true',1,true));assert(sample('no_pda')=='null');now=2100;assert(sample()~=second and #writes==8);io.open=oldopen;print('MODULES simulation OK')
