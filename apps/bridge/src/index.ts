import {loadRuntimeConfig,staticLocation} from './runtime-config.ts';
import {assetCache,matchesAssetTag} from './asset-cache.ts';
import {CommandLink} from './commands.ts';
import {portraitAssetName,portraitAssetPath} from './portrait-assets.ts';
import {type ModuleKind} from '../../../packages/protocol/src/modules.ts';
import {readModule} from './modules.ts';
import {JournalStore,JournalError} from './journal.ts';
import {historyPage} from './comms-history.ts';
import {CommsSession,sourceKey} from './comms-session.ts';
import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve,extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { Reader } from './reader.ts';
import {PORT,lanAddress,newSecrets,accessKind,hasSession,validCode,originAllowed} from './lan.ts';
import {fromAcceptLanguage,supportedLocale,translator} from '../../../packages/i18n/src/index.ts';
import {loginPage} from './login.ts';
import type { LiveMessage } from '../../../packages/protocol/src/index.ts';
const config=loadRuntimeConfig(process.env,fileURLToPath(new URL('../../pda-web/dist/',import.meta.url)));
const dir=config.appData,lan=lanAddress(config.lanIP),host='127.0.0.1';
const secrets=newSecrets(),dist=config.webRoot;
const generatedPortraits=fileURLToPath(new URL('../../pda-web/public/maps/portraits/',import.meta.url));
const reader=new Reader(dir);
const journal=new JournalStore(resolve(dir,'zonelink-journal.json'));
// Installed runtime paths come from the validated application config, not the developer's environment.
const commsPython=config.dataRoot?resolve(config.dataRoot,'../runtime/python/python.exe'):process.env.ZONELINK_COMMS_PYTHON;
const commsWorker=config.dataRoot?resolve(config.dataRoot,'../tools/comms/read_comms_save.py'):fileURLToPath(new URL('../../../tools/read_comms_save.py',import.meta.url));
const commsSession=new CommsSession(dir,commsPython,commsWorker);
const commands=new CommandLink(dir,reader,config.commands);
const msg=():LiveMessage=>({protocol:1,type:'status',status:reader.status(),session:reader.session,sampleHz:reader.sampleHz,commandsEnabled:commands.enabled});
const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
function plain(res:http.ServerResponse,status:number,body:string){res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'}).end(body,'utf8');}
function headers(res:http.ServerResponse){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','same-origin');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' ws:; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");}
const attempts=new Map<string,{count:number;until:number}>();
async function handle(req:http.IncomingMessage,res:http.ServerResponse){
 headers(res);const kind=accessKind(req,lan);if(!kind){res.writeHead(403).end();return;}
 let url:URL;try{url=new URL(req.url||'/',`http://${req.headers.host}`);}catch{res.writeHead(400).end();return;}
 const p=url.pathname,manual=supportedLocale(url.searchParams.get('lang')),locale=manual??fromAcceptLanguage(req.headers['accept-language']),t=translator(locale);
 if(p==='/login'&&kind==='lan'&&req.method==='POST'){
  if(!originAllowed(req,kind,lan)||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded')){plain(res,403,t('forbidden'));return;}
  const peer=req.socket.remoteAddress??'',now=Date.now();for(const [k,v] of attempts)if(v.until<=now)attempts.delete(k);
  const prior=attempts.get(peer);if(prior&&prior.count>=8){plain(res,429,t('tooMany'));return;}
  if(attempts.size>=256&&!prior){plain(res,429,t('tooMany'));return;}
  let body='';for await(const chunk of req){body+=String(chunk);if(body.length>1024){res.writeHead(413).end();return;}}
  if(!validCode(new URLSearchParams(body).get('code')??'',secrets.code)){attempts.set(peer,{count:(prior?.count??0)+1,until:prior?.until??now+60000});res.writeHead(403,{'Content-Type':'text/html; charset=utf-8','Content-Language':locale}).end(loginPage(locale,manual,true),'utf8');return;}
  attempts.delete(peer);res.writeHead(303,{'Location':manual?`/?lang=${manual}`:'/','Set-Cookie':`zl_session=${secrets.session}; Path=/; HttpOnly; SameSite=Strict`}).end();return;
 }
 if(kind==='lan'&&!hasSession(req,secrets.session)){
  if(p==='/'&&req.method==='GET'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Language':locale}).end(loginPage(locale,manual),'utf8');}else res.writeHead(401).end();return;
 }
 if(p==='/api/commands'&&req.method==='POST'){
  if(!originAllowed(req,kind,lan)||req.headers['content-type']?.split(';')[0].trim()!=='application/json'){res.writeHead(403).end();return;}
  const chunks:Buffer[]=[];let size=0;for await(const chunk of req){const b=Buffer.from(chunk);size+=b.length;if(size>2048){res.writeHead(413).end();return;}chunks.push(b);}
  let input:unknown;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{res.writeHead(400).end();return;}
  const result=await commands.submit(input);res.writeHead(result.status,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify({result:result.result,id:result.id,quote:result.quote,reason:result.reason}));return;
 }
 if(p==='/api/journal'){
  if(req.method==='POST'){
   if(!originAllowed(req,kind,lan)||req.headers['content-type']?.split(';')[0].trim()!=='application/json'){res.writeHead(403).end();return;}
   const chunks:Buffer[]=[];let size=0;for await(const chunk of req){const b=Buffer.from(chunk);size+=b.length;if(size>65536){res.writeHead(413).end();return;}chunks.push(b);}
   let input:unknown;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{res.writeHead(400).end();return;}
   try{const result=await journal.apply(input);res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(result));}catch(e){res.writeHead(e instanceof JournalError?e.status:503).end();}return;
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
  try{const result=await journal.get();res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(req.method==='HEAD'?undefined:JSON.stringify(result));}catch{res.writeHead(503).end();}return;
 }
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
 if(p==='/api/comms/history'){
  const before=reader.status().telemetry,context=before?.commsContext;
  if(before?.state!=='active'||!context){res.writeHead(409).end();return;}
  const session=reader.session,key=sourceKey(session,context);
  commsSession.observe(session,context,before.messages?.entries??[]);
  const selected=commsSession.archive;
  if(!selected?.configured){res.writeHead(503).end();return;}
  let archive;try{archive=await selected.load();}catch{res.writeHead(503).end();return;}
  const after=reader.status().telemetry,next=after?.commsContext;
  if(after?.state!=='active'||!next||sourceKey(reader.session,next)!==key){res.writeHead(409).end();return;}
  commsSession.observe(reader.session,next,after.messages?.entries??[]);
  let result;try{result=historyPage(archive,url.searchParams,commsSession.live(next),next.day);}catch{res.writeHead(400).end();return;}
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(req.method==='HEAD'?undefined:JSON.stringify(result));return;
 }
 const match=/^\/api\/modules\/(guide|taskboard|radio|tactical|statistics)$/.exec(p);
 if(match){const k=match[1] as ModuleKind;const before=reader.status().telemetry,ref=before?.state==='active'?before.modules?.[k]:null,session=reader.session;
  if(!ref){res.writeHead(409).end();return;}
  const snapshot=await readModule(dir,k,ref),after=reader.status().telemetry;
  if(!snapshot||reader.session!==session||after?.state!=='active'||after.modules?.[k]!==ref){res.writeHead(409).end();return;}
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(req.method==='HEAD'?undefined:JSON.stringify(snapshot));return;
 }
 if(['/api/status','/api/live'].includes(p)){
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(req.method==='HEAD'?undefined:JSON.stringify(p==='/api/live'?msg():reader.status()));return;
 }
 const location=staticLocation(p,dist,config.dataRoot);
 if(!location){res.writeHead(404).end();return;}
 const portrait=portraitAssetName(p);
 if(p.startsWith('/maps/portraits/')&&!portrait){res.writeHead(404).end();return;}
 const file=portrait&&!config.dataRoot?await portraitAssetPath(portrait,generatedPortraits,resolve(dist,'maps/portraits')):location.file;
 if(!mime[extname(file)]){res.writeHead(404).end();return;}
 try{const info=await stat(file);if(!info.isFile())throw Error('not file');const cache=assetCache(p,info.size,info.mtimeMs);if(cache){res.setHeader('Cache-Control',cache.policy);res.setHeader('ETag',cache.etag);if(matchesAssetTag(req.headers['if-none-match'],cache.etag)){res.writeHead(304).end();return;}}res.writeHead(200,{'Content-Type':mime[extname(file)],'Content-Length':info.size});if(req.method==='HEAD'){res.end();return;}const stream=createReadStream(file);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);}
 catch{if(p==='/'&&kind==='local'){res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(reader.status()));}else if(p==='/'){plain(res,503,t('buildFirst'));}else res.writeHead(404).end();}
}
const requestHandler: http.RequestListener=(req,res)=>{void handle(req,res).catch(()=>{if(!res.headersSent)res.writeHead(500).end();else res.destroy();});};
const server=http.createServer(requestHandler),lanServer=lan?http.createServer(requestHandler):null;
const servers=lanServer?[server,lanServer]:[server];
for(const s of servers){s.requestTimeout=10000;s.headersTimeout=5000;}
const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
for(const s of servers)s.on('upgrade',(req,socket,head)=>{
 const kind=accessKind(req,lan);
 if(req.url!=='/ws'||!kind||!originAllowed(req,kind,lan)||(kind==='lan'&&!hasSession(req,secrets.session))){socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return;}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
});
wss.on('connection',ws=>{ws.on('error',()=>ws.terminate());ws.on('message',()=>ws.close(1008,'Read only'));ws.send(JSON.stringify(msg()));});
const POLL_INTERVAL_MS = 25;
let running=true, timer:ReturnType<typeof setTimeout>|undefined, lastLink='', lastSend=0;
async function loop(){
 if(!running)return;
 try{const updated=await reader.poll(),m=msg(),now=Date.now();const frame=m.status.telemetry;if(updated&&frame?.state==='active'&&frame.commsContext)commsSession.observe(m.session,frame.commsContext,frame.messages?.entries??[]);if(updated||m.status.link!==lastLink||now-lastSend>=1000){const raw=JSON.stringify(m);for(const ws of wss.clients){if(ws.readyState===WebSocket.OPEN){if(ws.bufferedAmount>262144)ws.terminate();else ws.send(raw);}}if(m.status.link!==lastLink)console.log(`[LINK] ${m.status.link}`);lastLink=m.status.link;lastSend=now;}}
 catch(e){console.error('[POLL]',e);}if(running)timer=setTimeout(loop,POLL_INTERVAL_MS);
}
for(const s of servers)s.on('error',e=>{console.error(e.message);process.exitCode=1;stop();});
server.listen(PORT,host,()=>{console.log(`ZONE//LINK 1.0.0-release01\nLOCAL http://127.0.0.1:${PORT}/\nHTTP /api/status | WS /ws\nCOMMAND LINK ${commands.enabled?'ARMED':'READ ONLY'}\nReading ${dir}`);void loop();});
if(lanServer&&lan)lanServer.listen(PORT,lan,()=>console.log(`LAN http://${lan}:${PORT}/\nSESSION CODE: ${secrets.code}\nPrivate trusted network only; HTTP is not encrypted.`));
function stop(){running=false;clearTimeout(timer);for(const ws of wss.clients)ws.terminate();wss.close();for(const s of servers)if(s.listening)s.close();}
process.once('SIGINT',stop);process.once('SIGTERM',stop);
