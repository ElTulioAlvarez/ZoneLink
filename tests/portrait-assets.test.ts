import {test} from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,readFile} from 'node:fs/promises';import {join} from 'node:path';import {tmpdir} from 'node:os';
import {portraitAssetName,portraitAssetPath} from '../apps/bridge/src/portrait-assets.ts';
import {parsePortraitRegistry} from '../packages/protocol/src/portraits.ts';
const img='0123456789abcdef0123456789abcdef.webp',id='encyclopedia_anomalies_burner_image';
test('guide assets accept only registry and generated hash names',()=>{
 assert.equal(portraitAssetName('/maps/portraits/registry.json'),'registry.json');assert.equal(portraitAssetName('/maps/portraits/'+img),img);
 for(const p of ['/maps/portraits/../registry.json','/maps/portraits/other.json','/maps/portraits/sub/'+img,'/maps/portraits/%2e%2e/'+img])assert.equal(portraitAssetName(p),null);
});
test('fresh local registry and its crops take priority over old build',async()=>{
 const root=await mkdtemp(join(tmpdir(),'zl-guide-'));const source=join(root,'public'),dist=join(root,'dist');try{
 await mkdir(source);await mkdir(dist);await writeFile(join(dist,'registry.json'),'old');await writeFile(join(dist,img),'old image');
 assert.equal(await portraitAssetPath('registry.json',source,dist),join(dist,'registry.json'));
 const fresh={schema:1,icons:{[id]:{image:img}}};await writeFile(join(source,'registry.json'),JSON.stringify(fresh));
 const registry=parsePortraitRegistry(JSON.parse(await readFile(await portraitAssetPath('registry.json',source,dist),'utf8')));
 assert.equal(registry.get(id),'/maps/portraits/'+img);assert.equal(await portraitAssetPath(img,source,dist),join(source,img));
 await assert.rejects(readFile(await portraitAssetPath(img,source,dist))); // no stale bundled image fallback
 await writeFile(join(source,img),'new image');assert.equal(await readFile(await portraitAssetPath(img,source,dist),'utf8'),'new image');
 await assert.rejects(portraitAssetPath('../registry.json',source,dist));
 }finally{await rm(root,{recursive:true,force:true});}
});
