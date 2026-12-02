import {randomBytes,randomInt,timingSafeEqual} from 'node:crypto';
import {isIPv4} from 'node:net';
import {networkInterfaces} from 'node:os';
import type {IncomingMessage} from 'node:http';
export const PORT=7410;
export function privateIPv4(ip:string){if(!isIPv4(ip))return false;const [a,b]=ip.split('.').map(Number);return a===10||(a===172&&b>=16&&b<=31)||(a===192&&b===168);}
export function lanAddress(value:string|undefined){if(!value)return null;if(!privateIPv4(value)||!Object.values(networkInterfaces()).flat().some(n=>n?.address===value&&!n.internal))throw Error('ZONELINK_LAN_IP must be a private IPv4 assigned to this computer');return value;}
export function equalSecret(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export const CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH=10;
export function newSecrets(){return {code:Array.from({length:CODE_LENGTH},()=>CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join(''),session:randomBytes(32).toString('hex')};}
export function validCode(input:string,expected:string){const value=input.trim();return /^[A-Za-z2-9]{10}$/.test(value)&&equalSecret(value.toUpperCase(),expected);}
const localHosts=new Set([`127.0.0.1:${PORT}`,`localhost:${PORT}`,'127.0.0.1:5173','localhost:5173']);
export function accessKind(req:IncomingMessage,lan:string|null):'local'|'lan'|null{
 const host=req.headers.host??'',peer=req.socket.remoteAddress??'';
 if((peer==='127.0.0.1'||peer==='::ffff:127.0.0.1')&&localHosts.has(host))return 'local';
 if(lan&&host===`${lan}:${PORT}`&&req.socket.localAddress===lan&&privateIPv4(peer))return 'lan';
 return null;
}
export function hasSession(req:IncomingMessage,session:string){return (req.headers.cookie??'').split(';').some(v=>{const [k,...rest]=v.trim().split('=');return k==='zl_session'&&equalSecret(rest.join('='),session);});}
export function originAllowed(req:IncomingMessage,kind:'local'|'lan',lan:string|null){const origin=req.headers.origin??'';return kind==='local'?['http://127.0.0.1:5173','http://localhost:5173',`http://127.0.0.1:${PORT}`,`http://localhost:${PORT}`].includes(origin):origin===`http://${lan}:${PORT}`;}
