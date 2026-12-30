const assert = require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'../Shree-Hari-Marble-and-Granite');
// Stub only the provider here. Production has no test key or bypass switch.
const botModule=require.resolve('botid/server',{paths:[root]});
let verdict={isBot:false,isHuman:true,bypassed:false},checks=0;
require.cache[botModule]={loaded:true,exports:{checkBotId:async opts=>{
    assert.deepEqual(opts,{developmentOptions:{isDevelopment:false},advancedOptions:{checkLevel:'basic'}});
    checks++;
    if(verdict instanceof Error)throw verdict;
    return verdict;
}}};
const oidcModule=require.resolve('@vercel/oidc',{paths:[root]});
const gateway='https://smrgyqpcqohztlzpvufi.supabase.co/functions/v1/enquiry-gateway';
require.cache[oidcModule]={loaded:true,exports:{getVercelOidcToken:async opts=>{
    assert.equal(opts.audience,gateway);
    return 'mock-service';
}}};
const handler=require(path.join(root,'api/admin.js'));
const sharp=require(require.resolve('sharp',{paths:[root]}));
const id='40e3a537-6cf0-4d02-87c5-42242060ac9c';
const origin='https://shreeharimarbleandgranite.vercel.app';
const makeToken=(aal='aal1',method='password')=>'test.'+Buffer.from(JSON.stringify({aal,amr:[{method,timestamp:Date.now()/1000}]})).toString('base64url')+'.test';
const token=makeToken();
let isAdmin=true,factors=[],calls=0, logoutMode='ok',refreshes=0;
let activity=true,breachMode='clear',expectedRange='',expectedSuffix='',checksMade=0,passwordWrites=0;
let latestEnquiry, latestSearch, refuseBudget=false, authCalls=0;
const logs=[];
const originalLog=console.info;
console.info=line=>logs.push(line);
global.fetch=async (url,opt)=>{
    calls++;
    assert.equal(opt.redirect,'error');
    if (url.startsWith('https://api.pwnedpasswords.com/')) {
        checksMade++;
        assert.equal(url,'https://api.pwnedpasswords.com/range/'+expectedRange);
        assert.deepEqual(Object.keys(opt.headers).sort(),['Add-Padding','User-Agent']);
        assert.equal(opt.headers['Add-Padding'],'true');
        assert(!opt.body);
        if (breachMode==='offline') throw Error('unavailable');
        if (breachMode==='bad') return new Response('invalid');
        if (breachMode==='limited') return new Response('',{status:429});
        return new Response('A'.repeat(35)+':3\r\n'+expectedSuffix+':'+(breachMode==='leaked'?'27':'0')+'\r\n');
    }
    assert.equal(new URL(url).origin,'https://smrgyqpcqohztlzpvufi.supabase.co');
    const json=v=>new Response(JSON.stringify(v));
    if(url===gateway){
        assert.equal(opt.headers.Authorization,'Bearer mock-service');
        const payload=JSON.parse(opt.body);
        assert.equal(opt.method,'POST');
        if(payload.operation==='submit')latestEnquiry=payload.entry;
        else if(payload.operation==='budget'){
            assert.deepEqual(Object.keys(payload).sort(),['bucket','maximum','operation']);
            assert.match(payload.bucket,/^[a-f0-9]{64}$/);
            if(refuseBudget)return new Response('{}',{status:429});
        }else assert.deepEqual(payload,{operation:'check'});
        return json({ok:true});
    }
    if(url.includes('/logout?')) {
        if (logoutMode==='offline') throw new Error('unreachable');
        if (opt.headers.Authorization==='Bearer expired') return new Response('{}',{status:401});
        return new Response(null,{status:204});
    }
    if(url.includes('grant_type=refresh_token')) refreshes++;
    if(url.includes('/token?')){authCalls++;return json({access_token:token,refresh_token:'mock-refresh'})}
    if(url.endsWith('/user') && opt.method==='PUT') passwordWrites++;
    if(url.endsWith('/user'))return json({id,factors});
    if(url.endsWith('/rpc/record_admin_activity'))return json(isAdmin?activity:null);
    if(url.endsWith('/rpc/enquiries_due_for_review')){
        assert.deepEqual(JSON.parse(opt.body),{page_index:0,search_term:'Stone'});
        return json([{id,status:'closed'}]);
    }
    if(url.endsWith('/challenge'))return json({id});
    if(url.endsWith('/verify'))return json({access_token:makeToken('aal2'),refresh_token:'mock-refresh'});
    if(url.includes('/admin_users?'))return json(isAdmin?[{user_id:id}]:[]);
    if(url.includes('/storage/')){assert.equal((await sharp(opt.body).metadata()).format,'webp');return json({})}
    if(url.endsWith('/rest/v1/customer_enquiries')&&opt.method==='POST'){
        throw new Error('public direct inserts are prohibited');
    }
    if(url.endsWith('/rest/v1/rpc/search_customer_enquiries')){
        assert.equal(opt.method,'POST');
        latestSearch=JSON.parse(opt.body);
        return json(Array.from({length:21},(_,i)=>({id:i})));
    }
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
    const health=await run(null,{method:'GET',query:{check:'enquiry'}});
    assert.equal(health.status,200);
    assert.deepEqual(health.body,{enquiries:'ready'});
    assert.equal(latestEnquiry,undefined);
    isAdmin=false;
    assert.equal((await run(list)).status,403);
    isAdmin=true;
    refuseBudget=true;
    assert.equal((await run({action:'login',email:'blocked@example.org',password:'mock'})).status,429);
    assert.equal(authCalls,0);
    refuseBudget=false;
    console.log('PASS shared account budget stops authentication before a login attempt');
    activity=false;
    const idle=await run({action:'enquiryList'});
    assert.equal(idle.status,401);
    assert.equal(idle.body.code,'idle');
    assert(idle.headers['Set-Cookie'].every(s=>s.includes('Max-Age=0')));
    activity=true;
    assert.equal((await run({action:'activity'})).body.active,true);
    assert.equal((await run({action:'enquiryList',query:'Stone',status:'review'})).body.rows.length,1);
    console.log('PASS expired session rejected, idle cookies removed, active session and review filter');
    const login=await run({action:'login',email:'test@example.org',password:'example',remember:true});
    assert.equal(login.status,200);
    assert(!JSON.stringify(login.body).includes(token));
    assert(login.headers['Set-Cookie'].every(s=>s.includes('Secure; HttpOnly; SameSite=Strict')&&s.includes('Path=/')&&s.includes('Max-Age=')));
    assert.equal((await run({...list,table:'other'})).status,400);
    const write={action:'update',table:'categories',id,record:{name_en:'Stone',slug:'stone'}};
    assert.equal((await run({...write,id:'unknown'})).status,400);
    assert.equal((await run({...write,record:{...write.record,user_id:id}})).status,400);
    assert.equal((await run(write)).status,200);
    const photo='categories/'+id+'.webp';
    assert.equal((await run({...write,record:{...write.record,additional_images:[photo]}})).status,200);
    assert.equal((await run({...write,record:{...write.record,additional_images:["https://example.org/x"]}})).status,400);
    assert.equal((await run({...write,record:{...write.record,additional_images:Array(5).fill(photo)}})).status,400);
    const enquiry={action:'enquiry',customer_name:'Synthetic test',phone:'9999990000',material:'Stone',area_sqft:20,notes:''};
    assert.equal(checks,0);
    const protectedClient={cookies:{},headers:{origin,'content-type':'application/json','x-sh-admin':'1','x-vercel-forwarded-for':'192.0.2.83'}};
    const before=calls;
    for (verdict of [{isBot:true,isHuman:false},{},{isBot:false,isHuman:true,bypassed:true},new Error('offline')]){
        assert.equal((await run(enquiry,protectedClient)).status,verdict instanceof Error?503:403);
    }
    assert.equal((await run({...enquiry,isHuman:true},protectedClient)).status,400);
    assert.equal(checks,4);assert.equal(calls,before);assert.equal(latestEnquiry,undefined);
    verdict={isBot:false,isHuman:true,bypassed:false};
    console.log('PASS deny bot, bypass, spoof, malformed and unavailable verification before saving');
    assert.equal((await run(enquiry,{cookies:{}})).status,200);
    assert.equal(latestEnquiry.area_sqft,20);
    assert.equal((await run({...enquiry,quantity:3},{cookies:{}})).status,200);
    assert.equal(latestEnquiry.quantity,3);
    assert.equal(latestEnquiry.area_sqft,null);
    const measured={...enquiry,quantity:2,length_ft:10,width_ft:12};
    assert.equal((await run(measured,{cookies:{}})).status,200);
    assert.equal(latestEnquiry.area_sqft,240);
    assert.equal(latestEnquiry.length_ft,10);
    assert.equal(latestEnquiry.width_ft,12);
    const secondClient={cookies:{},headers:{origin,'content-type':'application/json','x-sh-admin':'1','x-vercel-forwarded-for':'192.0.2.50'}};
    for(const changes of [{quantity:1.5},{length_ft:null},{width_ft:0},{width_ft:0.01234}]){
        assert.equal((await run({...measured,...changes},secondClient)).status,400);
    }
    assert.equal((await run({...enquiry,status:'closed'},{cookies:{}})).status,400);
    assert.equal((await run({...enquiry,phone:'bad'},{cookies:{}})).status,400);
    assert.equal((await run({action:'enquiryList'},{cookies:{}})).status,401);
    isAdmin=false;assert.equal((await run({action:'enquiryList'})).status,403);isAdmin=true;
    assert.equal((await run({action:'enquiryList'})).status,200);
    assert.deepEqual(latestSearch,{page_index:0,search_term:'',status_filter:''});
    const lookup={action:'enquiryList',query:'  Stone  ',page:10,status:'contacted'};
    const result=await run(lookup);
    assert.equal(result.body.rows.length,20);
    assert.equal(result.body.hasMore,true);
    assert.deepEqual(latestSearch,{page_index:10,search_term:'Stone',status_filter:'contacted'});
    for(const changes of [{page:-1},{status:'bad'},{query:'x'.repeat(101)}]){
        assert.equal((await run({...lookup,...changes})).status,400);
    }
    console.log('PASS legacy, measured and quantity-only enquiries, validation, search and pagination');
    assert.equal((await run({action:'enquiryStatus',id,status:'contacted'})).status,200);
    assert.equal((await run({action:'enquiryStatus',id,status:'bad'})).status,400);
    assert.equal((await run({action:'enquiryDelete',id})).status,200);

    factors=[{factor_type:'totp',status:'verified',id}];
    assert.deepEqual((await run(list)).body,{needsMfa:true});
    assert.deepEqual((await run({action:'enquiryList'})).body,{needsMfa:true});
    assert.equal((await run({action:'mfa',code:'123456'})).body.mfa,true);
    factors=[];
    assert.equal((await run({action:'password',password:'sample phrase'})).status,403);
    const reset={cookies:{'__Host-sh-a':makeToken('aal1','otp')}};
    const repeated='1'.repeat(14);
    assert.equal((await run({action:'password',password:repeated},reset)).body.code,'weakPassword');
    assert(!logs.join('').includes(repeated));
    const strong=require('node:crypto').randomBytes(22).toString('base64url');
    assert.equal(checksMade,0);
    const hashed=require('node:crypto').createHash('sha1').update(strong).digest('hex').toUpperCase();
    expectedRange=hashed.slice(0,5);expectedSuffix=hashed.slice(5);
    for(breachMode of ['offline','bad','limited','leaked']){
        const result=await run({action:'password',password:strong},reset);
        assert.equal(result.body.code,breachMode==='leaked'?'leakedPassword':'passwordCheckUnavailable');
        assert.equal(passwordWrites,0);
    }
    breachMode='clear';
    assert.equal((await run({action:'password',password:strong},reset)).body.revoked,true);
    assert.equal(passwordWrites,1);
    assert.equal(checksMade,5);
    assert(!logs.join('').includes(expectedRange));
    console.log('PASS breach rejection, padding, no change on outage, partial hash only');
    assert(!logs.join('').includes(strong));
    console.log('PASS private strength check only on verified password reset');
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
    assert(!logs.join('').includes(token));assert(!logs.join('').includes('9999990000'));
    console.log('PASS logout refresh, failure reporting, redacted events, account throttle');
    console.log('PASS origin, missing session, role, cookie flags, IDs, writable fields, MFA, recovery, images, catalogue, throttling');
})().catch(err=>{console.error(err);process.exitCode=1});
