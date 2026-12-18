import 'server-only';
import {createHmac,randomBytes,randomUUID,timingSafeEqual} from 'node:crypto';
const devSecret=randomBytes(32).toString('hex');
export function sessionSecret(){const configured=process.env.AGENT_SESSION_SECRET?.trim();if(configured&&configured.length>=32)return configured;if(process.env.NODE_ENV!=='production')return devSecret;throw Error('session_not_configured');}
const mac=(data:string,key:string)=>createHmac('sha256',key).update(data).digest('base64url');
export function guestSession(token:string|undefined,key:string,now=Date.now()){
 if(token&&token.length<500&&token.split('.').length===2){const[payload,signature]=token.split('.');try{const expected=mac(payload,key);const a=Buffer.from(signature),b=Buffer.from(expected);if(a.length===b.length&&timingSafeEqual(a,b)){const data=JSON.parse(Buffer.from(payload,'base64url').toString());if(typeof data.id==='string'&&/^[0-9a-f-]{36}$/.test(data.id)&&Number.isFinite(data.exp)&&data.exp>now&&data.exp<=now+86400000)return {id:data.id,token};}}catch{}}
 const id=randomUUID(),payload=Buffer.from(JSON.stringify({id,exp:now+86400000})).toString('base64url');return {id,token:payload+'.'+mac(payload,key)};
}
export function networkHash(ip:string,key:string){return mac('network:'+ip,key);}
