import assert from 'node:assert/strict';
import {GET} from '../app/api/catalog/alternatives/route';
const call=(topic:string)=>GET(new Request('https://example.test/api/catalog/alternatives?topic='+topic));
async function run(){
 for(const k of ['APP_KEY','APP_SECRET','TRACKING_ID'])process.env['ALIEXPRESS_'+k]='';
 assert.equal((await call('0')).status,503);
 assert.equal((await call('abc')).status,400);
 for(const k of ['APP_KEY','APP_SECRET','TRACKING_ID'])process.env['ALIEXPRESS_'+k]='fixture';
 let calls=0;
 const raw={product_id:123,product_title:'Fixture',target_sale_price:'12000',target_sale_price_currency:'KRW',promotion_link:'https://s.click.aliexpress.com/e/test',product_main_image_url:'https://ae01.alicdn.com/test.jpg'};
 global.fetch=async (_,opts)=>{
   calls++;
   const p=new URLSearchParams(String(opts?.body));
   assert.equal(p.get('ship_to_country'),'KR');
   assert.equal(p.get('target_currency'),'KRW');
   assert.equal(p.get('tracking_id'),'fixture');
   if(calls===2)throw Error('private error');
   return Response.json({resp_result:{resp_code:200,result:{products:{product:[
     raw,raw,{...raw,product_id:124,target_sale_price_currency:'USD'},
     {...raw,product_id:125,promotion_link:'https://s.click.aliexpress.com.example.org/'},
     {...raw,product_id:126,target_sale_price:'0',sale_price:'40'},
     {...raw,product_id:127,product_main_image_url:'https://example.org/'},
     {...raw,product_id:128,promotion_link:'',product_detail_url:'https://example.org/'}
   ]}}}});
 };
 const results=await Promise.all([call('0'),call('0')]);
 assert.equal(calls,1);
 const {products}=await results[0].json();
 assert.equal(products.length,1);
 assert.equal(products[0].price,12000);
 const failure=await call('1');
 assert.equal(failure.status,502);
 assert.doesNotMatch(await failure.text(),/private/);
 console.log('PASS alternatives, mocked transport only');
}
run().catch(e=>{console.error(e);process.exitCode=1});
