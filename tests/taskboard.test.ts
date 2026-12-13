import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isModuleSnapshot,type Offer,type TaskboardData} from '../packages/protocol/src/modules';
import {taskboardCategories,selectedBoardCategory} from '../packages/i18n/src/taskboard';
const offer=(category:string):Offer=>({category,id:'example',npc:10,nameHex:null,portrait:null,blocked:false,titleHex:null,detailsHex:null,descriptionHex:null,icon:null});
const hex=(v:string)=>Buffer.from(v).toString('hex');
const data:TaskboardData={entries:[offer('setup_fetch_task'),offer('rest'),offer('setup_fetch_task'),offer('on_init_fate_task'),offer('mod_extra')],categories:[{id:'setup_fetch_task',labelHex:null},{id:'mod_extra',labelHex:hex('Scripted Tasks')},{id:'rest',labelHex:null},{id:'on_init_fate_task',labelHex:null},{id:'empty',labelHex:hex('Empty category')}]};
const frame=(d:unknown)=>({schema:1,kind:'taskboard',ref:'a-test-1',data:d});
test('TASKBOARD02 native category order, counts and labels',()=>{
 const categories=taskboardCategories(data,'es','windows-1252');
 assert.deepEqual(categories.map(c=>c.id),['empty','mod_extra','on_init_fate_task','rest','setup_fetch_task']);
 assert.equal(categories.find(c=>c.id==='rest')?.label,'Otras tareas');
 assert.equal(categories.find(c=>c.id==='mod_extra')?.label,'Scripted Tasks');
 assert.equal(categories.find(c=>c.id==='setup_fetch_task')?.count,2);
 assert.equal(categories.find(c=>c.id==='empty')?.count,0);
});
test('TASKBOARD02 selects one category and preserves a valid preference',()=>{
 const cats=taskboardCategories(data,'en','windows-1252');
 assert.equal(selectedBoardCategory(cats,''),'mod_extra');
 assert.equal(selectedBoardCategory(cats,'rest'),'rest');
 assert.equal(selectedBoardCategory(cats,'gone'),'mod_extra');
 assert.equal(selectedBoardCategory([], 'rest'),'');
});
test('TASKBOARD02 metadata is optional for old add-ons',()=>{
 assert(isModuleSnapshot(frame(data)));
 assert(isModuleSnapshot(frame({entries:[offer('rest')]})));
 assert.equal(taskboardCategories({entries:[offer('rest')]},'en','windows-1252')[0].label,'Other Tasks');
});
test('TASKBOARD02 rejects invalid or duplicate category metadata',()=>{
 for(const categories of [[{id:'../bad',labelHex:null}],[{id:'rest',labelHex:'zz'}],[{id:'rest',labelHex:null},{id:'rest',labelHex:null}],Array.from({length:257},(_,i)=>({id:`cat_${i}`,labelHex:null}))])
  assert(!isModuleSnapshot(frame({...data,categories})));
});
test('TASKBOARD02 untranslated keys are not treated as category labels',()=>{
 const cats=taskboardCategories({entries:[offer('mod_extra')],categories:[{id:'mod_extra',labelHex:hex('st_pda_caption_mod_extra')}]},'en','windows-1252');
 assert.notEqual(cats[0].label,'st_pda_caption_mod_extra');
 assert.notEqual(cats[0].label,'mod_extra');
});
