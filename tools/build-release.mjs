import {cpSync, mkdirSync, existsSync, readFileSync, writeFileSync, statSync, rmSync, renameSync} from 'node:fs';
import {resolve,dirname,join,isAbsolute,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../',import.meta.url));
const requireRoot=createRequire(join(root,'package.json'));
const requireBridge=createRequire(join(root,'apps/bridge/package.json'));
const requireWeb=createRequire(join(root,'apps/pda-web/package.json'));
const scripts=['zonelink_capabilities','zonelink_data_link','zonelink_comms','zonelink_modules','zonelink_commands','zonelink_tactical','zonelink_spatial','zonelink_travel'];
function run(exe,args,cwd=root,env=process.env){const r=spawnSync(exe,args,{cwd,env,stdio:'inherit',shell:false});if(r.error)throw r.error;if(r.status!==0)throw Error(`Failed: ${basename(exe)} (${r.status})`);}
function main(){
 if(process.platform!=='win32'||process.arch!=='x64')throw Error('RELEASE01 targets Windows x64');
 const [outputArg,appDataArg,nodeArg]=process.argv.slice(2);
 if(!outputArg||!appDataArg||!isAbsolute(outputArg)||!isAbsolute(appDataArg))throw Error('Usage: node tools/build-release.mjs <absolute-output> <absolute-appdata> [absolute-node.exe]');
 const output=resolve(outputArg), appData=resolve(appDataArg), node=resolve(nodeArg||process.execPath);
 if(existsSync(output))throw Error('Output already exists: '+output);
 if(!statSync(appData).isDirectory()||!statSync(node).isFile()||basename(node).toLowerCase()!=='node.exe')throw Error('Invalid appdata or node.exe');
 const runtimeCheck=spawnSync(node,['-p','JSON.stringify([process.versions.node,process.platform,process.arch])'],{encoding:'utf8',env:{...process.env,NODE_OPTIONS:'',NODE_PATH:''}});
 if(runtimeCheck.status!==0)throw Error('Cannot run chosen Node runtime');
 const [version,platform,arch]=JSON.parse(runtimeCheck.stdout),[major,minor]=version.split('.').map(Number);
 if(platform!=='win32'||arch!=='x64'||major<22||(major===22&&minor<12))throw Error('Node >=22.12 Windows x64 required');
 const stage=output+'.staging-'+process.pid;
 // Windows rejects recursive mkdir on an existing drive root (e.g. E:\).
 const parent=dirname(output);
 if(!existsSync(parent))mkdirSync(parent,{recursive:true});
 if(!statSync(parent).isDirectory())throw Error('Output parent is not a directory: '+parent);
 mkdirSync(stage);
 try{
  const bridge=join(stage,'bridge'),web=join(stage,'web');
  run(process.execPath,[requireRoot.resolve('typescript/bin/tsc'),'-p',join(root,'packaging/tsconfig.bridge.json'),'--outDir',bridge]);
  const vite=join(dirname(requireWeb.resolve('vite/package.json')),'bin','vite.js');
  run(process.execPath,[vite,'build','--outDir',web,'--emptyOutDir'],join(root,'apps/pda-web'),{...process.env,ZONELINK_RELEASE_BUILD:'1'});
  if(existsSync(join(web,'maps'))||existsSync(join(web,'game-assets')))throw Error('Unexpected game assets in frontend build');
  writeFileSync(join(bridge,'package.json'),JSON.stringify({type:'module',private:true},null,2));
  const wsRoot=dirname(requireBridge.resolve('ws/package.json'));
  const wsDest=join(bridge,'node_modules','ws');mkdirSync(wsDest,{recursive:true});
  for(const name of ['package.json','LICENSE','README.md','browser.js','index.js','wrapper.mjs','lib']){const src=join(wsRoot,name);if(existsSync(src))cpSync(src,join(wsDest,name),{recursive:true});}
  if(!existsSync(join(wsDest,'wrapper.mjs'))||!existsSync(join(wsDest,'LICENSE')))throw Error('Incomplete ws package');
  const nodeDest=join(stage,'runtime','node');mkdirSync(nodeDest,{recursive:true});cpSync(node,join(nodeDest,'node.exe'));
  const license=['LICENSE','LICENSE.txt'].map(n=>join(dirname(node),n)).find(existsSync);
  if(license)cpSync(license,join(nodeDest,'LICENSE.txt'));
  else console.warn('[LAB ONLY] Node license missing; use official runtime archive before redistribution.');
  mkdirSync(join(stage,'config'));mkdirSync(join(stage,'data','maps'),{recursive:true});
  writeFileSync(join(stage,'config','settings.json'),JSON.stringify({schema:1,appData,lanIP:null,commands:false},null,2)+'\n');
  const addon=join(stage,'addon','ZoneLink - AntimatterMX','gamedata','scripts');mkdirSync(addon,{recursive:true});
  for(const name of scripts)cpSync(join(root,'addon/gamedata/scripts',name+'.script'),join(addon,name+'.script'));
  for(const name of ['start.mjs','Start-ZoneLink.cmd'])cpSync(join(root,'packaging',name),join(stage,name));
  cpSync(join(root,'CREDITS.md'),join(stage,'CREDITS.md'));
  const notices=join(stage,'licenses');mkdirSync(notices);
  // Keep notices for the bundled frontend packages as well as runtime licenses.
  const reactDomRequire=createRequire(requireWeb.resolve('react-dom/package.json'));
  for(const [name,req] of [['react',requireWeb],['react-dom',requireWeb],['scheduler',reactDomRequire]]){
    const src=join(dirname(req.resolve(name+'/package.json')),'LICENSE');
    if(!existsSync(src))throw Error('Missing frontend license: '+name);
    cpSync(src,join(notices,name+'-LICENSE.txt'));
  }
  for(const name of ['LICENSE','LICENSE.md','LICENSE.txt'])if(existsSync(join(root,name)))cpSync(join(root,name),join(notices,'ZoneLink-'+name));
  writeFileSync(join(stage,'BUILD-INFO.json'),JSON.stringify({version:'1.0.0',node:version,ws:JSON.parse(readFileSync(join(wsDest,'package.json'),'utf8')).version,redistributable:false,assetsIncluded:false},null,2)+'\n');
  run(join(nodeDest,'node.exe'),['--check',join(bridge,'apps/bridge/src/index.js')],stage,{...process.env,NODE_OPTIONS:'',NODE_PATH:''});
  renameSync(stage,output);console.log('[OK] Portable lab package: '+output);console.log('[OK] No generated game assets included.');
 }catch(e){rmSync(stage,{recursive:true,force:true});throw e;}
}
try{main();}catch(e){console.error('[BUILD FAILED]',e instanceof Error?e.message:e);process.exitCode=1;}
