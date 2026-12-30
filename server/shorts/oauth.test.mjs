import {service} from './oauth.mjs';
import assert from 'node:assert/strict';
const CHANNEL_ID="UC"+"A".repeat(22),CLIENT_ID="123.apps.googleusercontent.com";
let owner=CHANNEL_ID;
const app=service({CHANNEL_ID,CLIENT_ID,CLIENT_SECRET:'test'},async(url,args)=>{
 if(url.includes('channels'))return Response.json({items:[{id:owner}]});
 assert.equal(args.body.get('client_secret'),'test');
 if(args.body.has('code'))return Response.json({refresh_token:'never-return',access_token:'one',expires_in:3600});
 assert.equal(args.body.get('refresh_token'),'never-return');
 return Response.json({access_token:'two',expires_in:3600})
});
await new Promise(ok=>app.listen(0,'127.0.0.1',ok));
const post=(path,body,origin='https://fullauto.kr')=>fetch('http://127.0.0.1:'+app.address().port+'/shorts-auth/'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Requested-With':'FullAuto'},body:JSON.stringify(body)});
try{
 const input={client:CLIENT_ID,code:'demo'};
 assert.equal((await post('login',input,'https://example.org')).status,403);
 owner='B';assert.equal((await post('login',input)).status,403);
 owner=CHANNEL_ID;
 const j=await(await post('login',input)).json();
 assert(j.sid&&j.token==='one'&&!JSON.stringify(j).includes('never-return'));
 const payload={sid:j.sid};
 assert.deepEqual(await(await post('renew',payload)).json(),{token:'two',ttl:3600});
 assert.equal((await post('logout',payload)).status,200);
 assert.equal((await post('renew',payload)).status,401);
 console.log('origin/channel isolation, login, renewal, logout OK')
}finally{app.close()}
