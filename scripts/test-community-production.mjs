import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
const port=3134,base=`http://127.0.0.1:${port}`;
const env={...process.env,NODE_ENV:'production',VERCEL:'',COMMUNITY_DATABASE_URL:'',CATALOG_ADMIN_TOKEN:'',AGENT_SESSION_SECRET:'integration-test-session-key-not-for-deployment',GOOGLE_AI_API_KEY:'',GEMINI_API_KEY:'',gemini:''};
const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env,stdio:'ignore'});
try{
 let ready=false;for(let i=0;i<40;i++){if(server.exitCode!==null)throw Error('test server exited');try{const r=await fetch(base+'/community/about');if(r.status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,250));}assert.ok(ready,'production server ready');
 for(const[path,status]of [['/',307],['/community',200],['/community/products',200],['/community/agent',200],['/community/admin',200],['/community/about',200],['/api/catalog/products',503],['/api/catalog/admin',401],['/go/not-valid',404]]){const r=await fetch(base+path,{redirect:'manual'});assert.equal(r.status,status,path);if(path==='/')assert.equal(r.headers.get('location'),'/community');if(path==='/community/agent')assert.ok((await r.text()).includes('무엇을 입고 싶은가요'));console.log('PASS HTTP',path,status);}
 const response=await fetch(base+'/api/catalog/agent',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify({prompt:'출근용 제품을 추천해 주세요'})});assert.equal(response.status,503);assert.ok(response.headers.get('set-cookie')?.includes('HttpOnly'));console.log('PASS production anonymous session, same-origin proxy handling, unavailable DB and safe errors; no model call');
}finally{server.kill('SIGTERM');}
