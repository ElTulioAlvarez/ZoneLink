import {test} from 'node:test';import assert from 'node:assert/strict';import {rulerTicks} from '../packages/map-engine/src/rulers';
test('horizontal ticks align to screen and zero',()=>{const t=rulerTicks(-100,100,400,80);assert.deepEqual(t.find(t=>t.value===0),{value:0,offset:200});assert.ok(t.every(x=>x.offset>=0&&x.offset<=400));});
test('vertical world axis decreases downscreen',()=>{const t=rulerTicks(100,-100,400,80);assert.equal(t.find(t=>t.value===100)?.offset,0);assert.equal(t.find(t=>t.value===-100)?.offset,400);});
test('ticks handle invalid extent and fractional zoom',()=>{assert.deepEqual(rulerTicks(0,0,200),[]);assert.ok(rulerTicks(-0.3,0.3,500).some(t=>t.value===0));});
