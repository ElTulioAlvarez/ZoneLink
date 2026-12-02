import { test } from 'node:test';
import assert from 'node:assert/strict';
import { worldToPixel,pixelToWorld,mapHeading,type MapGeometry } from '../packages/map-engine/src/projection.ts';
const g:MapGeometry={bounds:[-100,-200,100,200],width:2048,height:4096};
test('map corners and center',()=>{
  assert.deepEqual(worldToPixel(g,-100,200),{x:0,y:0,inside:true});
  assert.deepEqual(worldToPixel(g,100,-200),{x:2048,y:4096,inside:true});
  assert.deepEqual(worldToPixel(g,0,0),{x:1024,y:2048,inside:true});
});
test('inverse round-trip and no clamping',()=>{
  const p=worldToPixel(g,23.5,-83.2); const w=pixelToWorld(g,p);
  assert.ok(Math.abs(w.x-23.5)<1e-10 && Math.abs(w.z+83.2)<1e-10);
  assert.equal(worldToPixel(g,120,0).inside,false);
});
test('heading follows texture axes',()=>{
  assert.equal(mapHeading(g,0,1),0);assert.equal(mapHeading(g,1,0),90);
  assert.equal(mapHeading(g,0,-1),180);assert.equal(mapHeading(g,-1,0),270);
  assert.equal(mapHeading(g,0,0),null);
});
test('reject invalid bounds and nonfinite coordinates',()=>{
  assert.throws(()=>worldToPixel({...g,bounds:[0,0,0,1]},0,0),RangeError);
  assert.throws(()=>worldToPixel(g,NaN,0),RangeError);
});
