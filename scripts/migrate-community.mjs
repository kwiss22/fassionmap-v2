import { readFile, readdir } from 'node:fs/promises';
import pg from 'pg';
if(!process.env.COMMUNITY_DATABASE_URL){console.error('COMMUNITY_DATABASE_URL must be configured on the server.');process.exit(1)}
const client=new pg.Client({connectionString:process.env.COMMUNITY_DATABASE_URL,connectionTimeoutMillis:5000,statement_timeout:15000});
try{await client.connect();for(const name of (await readdir(new URL('../db/migrations/',import.meta.url))).filter(n=>/^\d+_community.*\.sql$/.test(n)).sort()){await client.query(await readFile(new URL('../db/migrations/'+name,import.meta.url),'utf8'));}console.log('Community schema is ready. No demo content was seeded.');}catch{console.error('Community migration failed. Check private database connectivity and schema permissions.');process.exitCode=1;}finally{await client.end().catch(()=>{});}
