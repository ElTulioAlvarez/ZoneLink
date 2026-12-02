import http from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { Reader } from './reader.ts';
import type { LiveMessage } from '../../../packages/protocol/src/index.ts';
const dir=process.env.ZONELINK_APPDATA || 'E:\\GAMMA\\Anomaly\\appdata';
const port=7410, host='127.0.0.1';
const reader=new Reader(dir);
const msg=():LiveMessage=>({protocol:1,type:'status',status:reader.status(),session:reader.session,sampleHz:reader.sampleHz});
const server=http.createServer((req,res)=>{
  let p:string; try {p=new URL(req.url||'/',`http://${host}`).pathname;} catch {res.writeHead(400).end();return;}
  if(req.method!=='GET'||!['/','/api/status','/api/live'].includes(p)){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
  res.end(JSON.stringify(p==='/api/live'?msg():reader.status()));
});
const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{
  const origins=new Set(['http://127.0.0.1:5173','http://localhost:5173','http://127.0.0.1:7410','http://localhost:7410']);
  if(req.url!=='/ws'||!origins.has(req.headers.origin||'')){socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return;}
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req));
});
wss.on('connection',ws=>{ws.on('error',()=>ws.terminate());ws.on('message',()=>ws.close(1008,'Read only'));ws.send(JSON.stringify(msg()));});
let running=true, timer:ReturnType<typeof setTimeout>|undefined, lastLink='', lastSend=0;
async function loop(){
  if(!running)return;
  try {
    const updated=await reader.poll(), m=msg(), now=Date.now();
    if(updated||m.status.link!==lastLink||now-lastSend>=1000){
      const raw=JSON.stringify(m);
      for(const ws of wss.clients){if(ws.readyState===WebSocket.OPEN){if(ws.bufferedAmount>65536)ws.terminate();else ws.send(raw);}}
      if(m.status.link!==lastLink)console.log(`[LINK] ${m.status.link}`);
      lastLink=m.status.link;lastSend=now;
    }
  } catch(e){console.error('[POLL]',e);}
  if(running)timer=setTimeout(loop,100);
}
server.on('error',e=>{console.error(e.message);process.exitCode=1;running=false;});
server.listen(port,host,()=>{console.log(`ZONE//LINK LIVE LINK 0.0.3\nHTTP http://${host}:${port}/api/status\nWS ws://${host}:${port}/ws\nReading ${dir}`);void loop();});
function stop(){running=false;clearTimeout(timer);for(const ws of wss.clients)ws.terminate();wss.close();server.close();}
process.once('SIGINT',stop);process.once('SIGTERM',stop);
