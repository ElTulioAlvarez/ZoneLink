import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseRegistry,viewport,clampZoom} from '../packages/map-engine/src/viewport';
import {worldToPixel} from '../packages/map-engine/src/projection';
const map={id:'l02_garbage',image:'/maps/l02_garbage.webp',width:2048,height:2048,bounds:[-370,-422,370,327.866848],calibration:'candidate'};
test('pilot registry and actual first contact sample',()=>{const g=parseRegistry({schema:1,maps:{l02_garbage:map}}).maps.l02_garbage;const p=worldToPixel(g,95.55011,170.39049);assert.ok(p.inside);assert.ok(Math.abs(p.x-1288.4413855)<1e-5);assert.ok(Math.abs(p.y-430.0917984)<1e-5);});
test('reject invalid bounds and foreign texture paths',()=>{for(const m of [{...map,bounds:[1,0,0,1]},{...map,image:'https://example.com/map.webp'}])assert.throws(()=>parseRegistry({schema:1,maps:{l02_garbage:m}}));});
test('viewport fit and edge clamping',()=>{const g=parseRegistry({schema:1,maps:{l02_garbage:map}}).maps.l02_garbage;assert.deepEqual(viewport(g,2,1,{x:0,y:0}),{x:-1024,y:0,width:4096,height:2048,cx:1024,cy:1024});assert.deepEqual(viewport(g,2,4,{x:0,y:0}),{x:0,y:0,width:1024,height:512,cx:512,cy:256});assert.equal(clampZoom(100),16);});
