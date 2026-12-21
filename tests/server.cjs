const assert = require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'../Shree-Hari-Marble-and-Granite');
const handler=require(path.join(root,'api/admin.js'));
const sharp=require(require.resolve('sharp',{paths:[root]}));
const id='40e3a537-6cf0-4d02-87c5-42242060ac9c';
const origin='https://shreeharimarbleandgranite.vercel.app';
const makeToken=(aal='aal1',method='password')=>'test.'+Buffer.from(JSON.stringify({aal,amr:[{method,timestamp:Date.now()/1000}]})).toString('base64url')+'.test';
const token=makeToken();
let isAdmin=true,factors=[],calls=0, logoutMode='ok',refreshes=0;
const logs=[];
const originalLog=console.info;
console.info=line=>logs.push(line);
global.fetch=async (url,opt)=>{
    calls++;
    assert.equal(opt.redirect,'error');
    assert.equal(new URL(url).origin,'https://smrgyqpcqohztlzpvufi.supabase.co');
    const json=v=>new Response(JSON.stringify(v));
    if(url.includes('/logout?')) {
        if (logoutMode==='offline') throw new Error('unreachable');
        if (opt.headers.Authorization==='Bearer expired') return new Response('{}',{status:401});
        return new Response(null,{status:204});
    }
    if(url.includes('grant_type=refresh_token')) refreshes++;
    if(url.includes('/token?'))return json({access_token:token,refresh_token:'mock-refresh'});
    if(url.endsWith('/user'))return json({id,factors});
    if(url.endsWith('/challenge'))return json({id});
    if(url.endsWith('/verify'))return json({access_token:makeToken('aal2'),refresh_token:'mock-refresh'});
    if(url.includes('/admin_users?'))return json(isAdmin?[{user_id:id}]:[]);
    if(url.includes('/storage/')){assert.equal((await sharp(opt.body).metadata()).format,'webp');return json({})}
    if(url.includes('/rest/'))return json([{id}]);
    return json({});
};
async function run(body,changes={}){
    let out={headers:{}};
    await handler({method:'POST',headers:{origin,'content-type':'application/json','x-sh-admin':'1'},cookies:{'__Host-sh-a':token},body,...changes},
      {setHeader(k,v){out.headers[k]=v},status(v){out.status=v;return this},json(v){out.body=v}});
    return out;
}
(async()=>{
    const list={action:'list',table:'categories'};
    assert.equal((await run(list,{headers:{origin:'https://example.org','x-sh-admin':'1'}})).status,403);
    assert.equal((await run(list,{headers:{origin}})).status,403);
    assert.equal((await run(list,{cookies:{}})).status,401);
    assert.equal(calls,0);
    isAdmin=false;
    assert.equal((await run(list)).status,403);
    isAdmin=true;
    const login=await run({action:'login',email:'test@example.org',password:'example',remember:true});
    assert.equal(login.status,200);
    assert(!JSON.stringify(login.body).includes(token));
    assert(login.headers['Set-Cookie'].every(s=>s.includes('Secure; HttpOnly; SameSite=Strict')&&s.includes('Path=/')&&s.includes('Max-Age=')));
    assert.equal((await run({...list,table:'other'})).status,400);
    const write={action:'update',table:'categories',id,record:{name_en:'Stone',slug:'stone'}};
    assert.equal((await run({...write,id:'unknown'})).status,400);
    assert.equal((await run({...write,record:{...write.record,user_id:id}})).status,400);
    assert.equal((await run(write)).status,200);
    factors=[{factor_type:'totp',status:'verified',id}];
    assert.deepEqual((await run(list)).body,{needsMfa:true});
    assert.equal((await run({action:'mfa',code:'123456'})).body.mfa,true);
    factors=[];
    assert.equal((await run({action:'password',password:'sample phrase'})).status,403);
    assert.equal((await run({action:'password',password:'sample phrase'},{cookies:{'__Host-sh-a':makeToken('aal1','otp')}})).body.revoked,true);
    const binary={headers:{origin,'content-type':'application/octet-stream','x-sh-admin':'1','x-folder':'categories'}};
    assert.equal((await run(Buffer.from('invalid image'),binary)).status,400);
    const png=await sharp({create:{width:10,height:10,channels:3,background:'white'}}).png().toBuffer();
    assert.match((await run(png,binary)).body.path,/^categories\/.+\.webp$/);
    assert.equal((await run(null,{method:'GET',cookies:{}})).body.categories.length,1);
    for(let i=0;i<3;i++)assert.equal((await run({action:'recover',email:'tester@example.org'})).status,200);
    assert.equal((await run({action:'recover',email:'tester@example.org'})).status,429);
    const expired={cookies:{'__Host-sh-a':'expired','__Host-sh-r':'mock-refresh'}};
    const logout=await run({action:'logout'},expired);
    assert.equal(logout.body.revoked,true);
    assert.equal(refreshes,1);
    assert(logout.headers['Set-Cookie'].every(line=>line.includes('Max-Age=0')));
    logoutMode='offline';
    const offline=await run({action:'logout'});
    assert.equal(offline.body.revoked,false);
    assert(offline.headers['Set-Cookie'].every(line=>line.includes('Max-Age=0')));
    const recover={action:'recover',email:'tester@example.org'};
    assert.equal((await run(recover,{headers:{origin,'content-type':'application/json','x-sh-admin':'1','x-vercel-forwarded-for':'192.0.2.2'}})).status,429);
    console.info=originalLog;
    assert(logs.length && logs.every(s=>Object.keys(JSON.parse(s)).join(',')==='event,status'));
    assert(!logs.join('').includes('tester@example.org'));
    assert(!logs.join('').includes(token));
    console.log('PASS logout refresh, failure reporting, redacted events, account throttle');
    console.log('PASS origin, missing session, role, cookie flags, IDs, writable fields, MFA, recovery, images, catalogue, throttling');
})().catch(err=>{console.error(err);process.exitCode=1});
