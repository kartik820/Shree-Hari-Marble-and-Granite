const BASE = "https://smrgyqpcqohztlzpvufi.supabase.co";
const KEY = "sb_publishable_T2c4y9rUEFL3WQ5Pp-K82w_xXOnjxyk";
const {checkBotId}=require('botid/server');
const { randomUUID, createHash } = require('node:crypto');
const ORIGIN = 'https://shreeharimarbleandgranite.vercel.app';
const uuid = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const tables = ['categories', 'varieties'];
const windows = new Map();
const authActions = new Set(['login','otp','recover','mfa','password','enroll']);
const auditActions = new Set([...authActions,'logout','insert','update','delete','upload','enquiry','enquiryStatus','enquiryDelete']);
function logEvent(action,status) {
    // Only static action names and numeric outcomes. Never include request or response data.
    if (auditActions.has(action) || status >= 400) {
        console.info(JSON.stringify({event:auditActions.has(action)?action:'request',status}));
    }
}
const digest = value => createHash('sha256').update(value).digest('hex');
const columns = {
    categories:'id,slug,name_en,name_gu,description_en,description_gu,image_path,is_active,additional_images',
    varieties:'id,category_id,name_en,name_gu,description_en,description_gu,colour,size,thickness,finish,image_path,is_active,additional_images'
};
async function readRows(table,token) {
    const fields = columns[table] + (token && table==='varieties' ? ',categories(name_en)' : '');
    const rows=[];
    for(let offset=0;offset<2000;offset+=200) {
        const path='/rest/v1/'+table+'?select='+fields+'&order=sort_order.asc,id.asc&limit=200&offset='+offset;
        const page=await upstream(path,token);
        if (!Array.isArray(page)) fail(502);
        rows.push(...page);
        if (page.length<200) return rows;
    }
    // Never silently present a truncated catalogue.
    fail(502);
}
async function revokeLocal(token,refresh) {
    if (token) {
        try { await auth('logout?scope=local',{},token); return true; }
        catch (err) { if (![400,401,403].includes(err.status)) return false; }
    }
    if (!refresh) return !token;
    try {
        const session=await auth('token?grant_type=refresh_token',{refresh_token:refresh});
        if (!session?.access_token) return false;
        await auth('logout?scope=local',{},session.access_token);
        return true;
    } catch { return false; }
}
function fail(status, code = 'denied') {
    throw Object.assign(new Error('Request rejected'), {status, code});
}
function limit(key, max) {
    const now = Date.now();
    let slot = windows.get(key);
    if (!slot || slot.until <= now) {
        if (windows.size >= 5000) windows.delete(windows.keys().next().value);
        slot = {until: now + 60000, count: 0};
        windows.set(key, slot);
    }
    if (++slot.count > max) fail(429, 'PT429');
}
async function upstream(path, token, method = 'GET', body, extra = {}) {
    const headers = {apikey: KEY, ...extra};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body && !Buffer.isBuffer(body)) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(body);
    }
    const result = await fetch(BASE + path, {
        method, headers, body, redirect:'error', signal:AbortSignal.timeout(12000)
    });
    const data = await result.json().catch(() => null);
    if (!result.ok) {
        if (result.status === 429) fail(429,'PT429');
        if (data?.code === '23505') fail(409,'23505');
        fail(result.status >= 500 ? 502 : result.status === 401 ? 401 : result.status === 403 ? 403 : 400);
    }
    return data;
}
const auth = (path, body, token) => upstream('/auth/v1/' + path, token, 'POST', body);
async function catalogue() {
    const [categories,varieties]=await Promise.all(tables.map(table=>readRows(table)));
    return {categories,varieties};
}
function cookies(res, session, remember) {
    const values = {a:session?.access_token, r:session?.refresh_token, m:session && remember ? '1' : ''};
    res.setHeader('Set-Cookie',Object.entries(values).map(([key,value]) => {
        const age = !value ? '; Max-Age=0' : remember ? '; Max-Age=604800' : '';
        return '__Host-sh-' + key + '=' + encodeURIComponent(value || '') + '; Path=/; Secure; HttpOnly; SameSite=Strict' + age;
    }));
}
async function identity(token) {
    const user = await upstream('/auth/v1/user',token);
    if (!uuid.test(user?.id)) fail(401);
    return user;
}
// Keep the server-side session deadline independent from the browser clock.
// A refresh token cannot renew an idle dashboard. The RPC checks the caller's
// own session, admin role and second factor before recording activity.
async function admin(token,user,res,refresh) {
    const active=await upstream('/rest/v1/rpc/record_admin_activity',token,'POST',{});
    if (active===false) {
        cookies(res,null);
        await revokeLocal(token,refresh);
        fail(401,'idle');
    }
    if (active!==true) fail(403);
    const rows = await upstream('/rest/v1/admin_users?select=user_id&user_id=eq.' + user.id,token);
    if (rows?.[0]?.user_id !== user.id) fail(403);
}
async function upload(token, folder, bytes) {
    if (!tables.includes(folder) || !Buffer.isBuffer(bytes) || !bytes.length || bytes.length > 4200000) fail(400);
    const sharp = require('sharp');
    let output;
    try {
        const img = sharp(bytes,{limitInputPixels:32000000,failOn:'warning'});
        const meta = await img.metadata();
        if (!['jpeg','png','webp','heif'].includes(meta.format) ||
            (meta.format==='heif' && meta.compression!=='av1') || (meta.pages||1)>1) fail(400);
        output = await img.rotate().resize(2560,2560,{fit:'inside',withoutEnlargement:true}).webp({quality:87}).toBuffer();
    } catch { fail(400,'image'); }
    if (!output.length || output.length>5242880) fail(400,'image');
    const path = folder + '/' + randomUUID() + '.webp';
    await upstream('/storage/v1/object/product-images/' + path,token,'POST',output,{'Content-Type':'image/webp','x-upsert':'false'});
    return {path};
}
function validImagePath(path,table) {
    if (typeof path!=='string') return false;
    const [dir,name,...tail]=path.split('/');
    const [id,ext,...rest]=(name||'').split('.');
    return dir===table && !tail.length && !rest.length && uuid.test(id) && ['jpg','webp','avif','png'].includes(ext);
}
function enquiryRecord(b) {
    const allowed=['action','customer_name','phone','material','area_sqft','notes','length_ft','width_ft','quantity'];
    if (Object.keys(b).some(k=>!allowed.includes(k))) fail(400);
    const clean=(key,max,required=true)=>{
        const v=b[key];
        if(typeof v!=='string'||v.length>max||/[\u0000-\u001f\u007f]/.test(v.replace(/\n/g,''))||(required&&!v.trim()))fail(400);
        return v.trim();
    };
    const phone=clean('phone',20).replace(/[ ()-]/g,'');
    if(!/^\+?[0-9]{10,15}$/.test(phone))fail(400);
    const entry={customer_name:clean('customer_name',120),phone,material:clean('material',250),notes:clean('notes',600,false)};
    if (!('quantity' in b || 'length_ft' in b || 'width_ft' in b)) {
        // Keep already open, older forms working without guessing their quantities.
        const area=b.area_sqft;
        if(area!==null&&(typeof area!=='number'||!Number.isFinite(area)||area<0.0001||area>10000000000))fail(400);
        return {...entry,area_sqft:area};
    }
    const {quantity,length_ft=null,width_ft=null}=b;
    if (!Number.isInteger(quantity)||quantity<1||quantity>100000) fail(400);
    let area_sqft=null;
    if (length_ft!==null || width_ft!==null) {
        const valid=v=>Number.isFinite(v)&&v>=0.01&&v<=100000&&Number(v.toFixed(4))===v;
        if (!valid(length_ft)||!valid(width_ft)) fail(400);
        const scaled=v=>BigInt(Math.round(v*10000));
        const total=scaled(length_ft)*scaled(width_ft)*BigInt(quantity);
        if (total>1000000000000000000n) fail(400);
        area_sqft=Number((total+5000n)/10000n)/10000;
    }
    return {...entry,quantity,length_ft,width_ft,area_sqft};
}
function record(table,input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400);
    const isCat = table==='categories';
    const limits = {name_en:120,name_gu:120,description_en:3000,description_gu:3000,image_path:100,
        ...(isCat ? {slug:120} : {category_id:36,colour:160,size:160,thickness:160,finish:160})};
    const out = {updated_at:new Date().toISOString()};
    for (const [key,v] of Object.entries(input)) {
        if (key==='additional_images') {
            if (!Array.isArray(v)||v.length>4||v.some(path=>typeof path!=='string'||!validImagePath(path,table))) fail(400);
            out[key]=[...new Set(v)];
            continue;
        }
        if (!Object.hasOwn(limits,key)) fail(400);
        if (v!==null && (typeof v!=='string' || v.length>limits[key] || v.includes(String.fromCharCode(0)))) fail(400);
        out[key]=v?.trim() || null;
    }
    if (!out.name_en || (isCat ? !out.slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(out.slug) : !uuid.test(out.category_id))) fail(400);
    if (out.image_path) {
        const [dir,name,...tail]=out.image_path.split('/');
        const [id,ext,...rest]=(name||'').split('.');
        if (dir!==table || tail.length || rest.length || !uuid.test(id) || !['jpg','webp','avif','png'].includes(ext)) fail(400);
    }
    return out;
}
// Offline screening only on authenticated password changes. Never send
// credentials to a strength service, cache a user's password or log the result.
let passwordScreen;
function screenPassword(password) {
    if (!passwordScreen) {
        const {ZxcvbnFactory}=require('@zxcvbn-ts/core');
        const {dictionary,adjacencyGraphs}=require('@zxcvbn-ts/language-common');
        passwordScreen=new ZxcvbnFactory({
            dictionary:{...dictionary,store:['shreehari','shreeharimarbleandgranite','botad','marble','granite']},
            graphs:adjacencyGraphs
        });
    }
    if (passwordScreen.check(password).score<3) fail(400,'weakPassword');
}
// Pwned Passwords range protocol. SHA-1 is used only for matching the
// provider's public range format, never for password storage. Do not forward
// any browser headers, user identifiers, credentials or full hash.
async function screenBreaches(password) {
    const hash=createHash('sha1').update(password,'utf8').digest('hex').toUpperCase();
    const prefix=hash.slice(0,5), suffix=hash.slice(5);
    let text;
    try {
        const response=await fetch('https://api.pwnedpasswords.com/range/'+prefix,{
            method:'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000),
            headers:{'Add-Padding':'true','User-Agent':'ShreeHari-Password-Check/1.0'}
        });
        if (response.status!==200 || Number(response.headers.get('content-length'))>524288) throw Error();
        text=await response.text();
    } catch { fail(503,'passwordCheckUnavailable'); }
    if (!text || text.length>524288) fail(503,'passwordCheckUnavailable');
    let realEntries=0;
    for (const line of text.trim().split(/\r?\n/)) {
        const match=/^([0-9a-f]{35}):([0-9]+)$/i.exec(line);
        if (!match) fail(503,'passwordCheckUnavailable');
        if (Number(match[2])>0) {
            if (match[1].toUpperCase()===suffix) fail(400,'leakedPassword');
            realEntries++;
        }
    }
    if (!realEntries) fail(503,'passwordCheckUnavailable');
}

async function checkEnquiryBrowser() {
    // Only Vercel's per-request verdict can authorize this operation.
    // Never accept a verdict or a development override in the request body.
    let verdict;
    try {
        verdict=await checkBotId({
            developmentOptions:{isDevelopment:false},
            advancedOptions:{checkLevel:'basic'}
        });
    } catch { fail(503); }
    if (verdict?.isHuman!==true || verdict.isBot!==false || verdict.bypassed===true) fail(403);
}
// Only a short-lived Vercel production identity can call this project's
// enquiry gateway. Supabase administrator keys stay inside Supabase.
const gatewayPath='/functions/v1/enquiry-gateway';
async function enquiryGateway(payload) {
    const {getVercelOidcToken}=require('@vercel/oidc');
    const identity=await getVercelOidcToken({
        audience:BASE+gatewayPath,signal:AbortSignal.timeout(5000)
    });
    if (!identity) fail(502);
    try {
        const result=await upstream(gatewayPath,identity,'POST',payload);
        if (result?.ok!==true) fail(502);
    } catch (err) {
        // A service identity failure is not a bad customer password or session.
        if (err.status===429 || (err.status===400 && payload.operation==='submit')) throw err;
        fail(502);
    }
}
// Keep the per-instance check as a fast first filter. The database update
// serializes attempts for the same account across regions and cold starts.
async function accountBudget(scope,identifier,maximum) {
    const bucket=digest(scope+':'+identifier);
    limit(bucket,maximum);
    await enquiryGateway({operation:'budget',bucket,maximum});
}
async function handle(req,res) {
    if (req.method==='GET') {
        if (req.headers.origin && req.headers.origin!==ORIGIN) fail(403);
        if (req.query?.check==='enquiry') {
            // Readiness only: verify the production connection without a customer record.
            await enquiryGateway({operation:'check'});
            res.setHeader('Cache-Control','public, max-age=0, s-maxage=120');
            return {enquiries:'ready'};
        }
        const data=await catalogue();
        res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
        return data;
    }
    if (req.method!=='POST') fail(405);
    const h=req.headers;
    if (h.origin!==ORIGIN || h['x-sh-admin']!=='1' || (h['sec-fetch-site'] && h['sec-fetch-site']!=='same-origin')) fail(403);
    const binary=h['content-type']==='application/octet-stream';
    if (!binary && h['content-type']?.split(';')[0]!=='application/json') fail(415);
    const b=binary ? {action:'upload',table:h['x-folder']} : req.body;
    if (!b || (!binary && Buffer.byteLength(JSON.stringify(b))>32000)) fail(400);
    const {action,table,id,password,code}=b;
    const ip=digest(String(h['x-vercel-forwarded-for'] || h['x-real-ip'] || 'unknown'));
    if (action==='enquiry') {
        limit('enquiry:'+ip,5);
        const entry=enquiryRecord(b);
        await checkEnquiryBrowser();
        await enquiryGateway({operation:'submit',entry});
        return {received:true};
    }
    if (authActions.has(action)) limit('auth:'+ip,30);
    const c=req.cookies || {};
    let token=c['__Host-sh-a'], refresh=c['__Host-sh-r'], remember=c['__Host-sh-m']==='1';
    if (action==='logout') {
        cookies(res,null);
        return {revoked:await revokeLocal(token,refresh)};
    }
    let session,user;
    if (['login','recover','otp'].includes(action)) {
        limit(action+ip,action==='recover'?3:10);
        const email=typeof b.email==='string'?b.email.trim().toLowerCase():'';
        if (!email || email.length>254 || !/^[^@\s]+@[^@\s]+$/.test(email)) fail(400);
        await accountBudget(action,email,action==='recover'?3:10);
        if (action==='recover') {
            try { await auth('recover?redirect_to='+encodeURIComponent(ORIGIN+'/admin.html'),{email}); }
            catch (err) { if (![400,422].includes(err.status)) throw err; }
            return {};
        }
        if (action==='otp') {
            if (typeof code!=='string' || !/^\d{6,10}$/.test(code)) fail(400);
            session=await auth('verify',{email,token:code,type:'recovery'});
        } else {
            if (typeof password!=='string' || !password || password.length>1024) fail(400);
            session=await auth('token?grant_type=password',{email,password});
        }
        remember=action==='login' && b.remember===true;
    } else {
        if (!token && !refresh) {
            if (action==='status') return {signedIn:false};
            fail(401);
        }
        try { if (token) user=await identity(token); }
        catch (err) { if (![400,401].includes(err.status)) throw err; }
        if (!user) {
            if (!refresh) fail(401);
            try { session=await auth('token?grant_type=refresh_token',{refresh_token:refresh}); }
            catch (err) {
                if (err.status===400 || err.status===401) { cookies(res,null); fail(401); }
                throw err;
            }
        }
    }
    if (session) {
        if (!session.access_token || !session.refresh_token) fail(401);
        token=session.access_token;
        user=await identity(token);
    }
    if (!user) fail(401);
    const factors=(user.factors||[]).filter(f=>f.status==='verified');
    // Read assurance only after Supabase has authenticated this exact access token.
    const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString());
    if (action==='mfa') {
        await accountBudget('mfa',user.id,8);
        if (typeof code!=='string'||!/^\d{6}$/.test(code)) fail(400);
        const factor=factors.length ? factors.find(f=>f.factor_type==='totp') :
            user.factors?.find(f=>f.id===b.factor && f.factor_type==='totp');
        if (!uuid.test(factor?.id)) fail(403);
        const path='factors/'+factor.id;
        const challenge=await auth(path+'/challenge',{},token);
        session=await auth(path+'/verify',{challenge_id:challenge.id,code},token);
        if (!session?.access_token || !session.refresh_token) fail(403);
        token=session.access_token;
        user=await identity(token);
    } else if (factors.length && claims.aal!=='aal2') {
        if (session) cookies(res,session,remember);
        return {needsMfa:true};
    }
    await admin(token,user,res,session?.refresh_token||refresh);
    if (session) cookies(res,session,remember);
    if (['status','login','otp','mfa'].includes(action)) return {signedIn:true,mfa:action==='mfa'||!!factors.length};
    if (action==='activity') return {active:true};
    if (action==='enroll') {
        if (factors.length || !claims.amr?.some(m=>m.method==='password' && Date.now()/1000-m.timestamp<600)) fail(403);
        await accountBudget('enroll',user.id,4);
        const data=await auth('factors',{factor_type:'totp',friendly_name:'Shree Hari '+randomUUID().slice(0,8),issuer:'Shree Hari'},token);
        return {factor:data.id,secret:data.totp.secret};
    }
    if (action==='password') {
        if (!claims.amr?.some(m=>m.method==='otp' && Date.now()/1000-m.timestamp<900)) fail(403);
        if (typeof password!=='string'||password.length<12||Buffer.byteLength(password)>72) fail(400);
        screenPassword(password);
        await screenBreaches(password);
        await upstream('/auth/v1/user',token,'PUT',{password});
        cookies(res,null);
        const revoked=await auth('logout?scope=global',{},token).then(()=>true,()=>false);
        return {revoked};
    }
    if (action==='enquiryList') {
        const {page=0,query='',status=''}=b;
        if (!Number.isInteger(page)||page<0||page>1000000||
            typeof query!=='string'||query.length>100||/[\u0000-\u001f\u007f]/.test(query)||
            !['','new','contacted','closed','review'].includes(status)) fail(400);
        const rows=status==='review'
            ? await upstream('/rest/v1/rpc/enquiries_due_for_review',token,'POST',{page_index:page,search_term:query.trim()})
            : await upstream('/rest/v1/rpc/search_customer_enquiries',token,'POST',{
            page_index:page,search_term:query.trim(),status_filter:status
        });
        if (!Array.isArray(rows)) fail(502);
        return {rows:rows.slice(0,20),hasMore:rows.length>20};
    }
    if (action==='enquiryStatus' || action==='enquiryDelete') {
        if(typeof id!=='string'||!uuid.test(id))fail(400);
        if(action==='enquiryStatus'&&!['new','contacted','closed'].includes(b.status))fail(400);
        const rows=await upstream('/rest/v1/customer_enquiries?id=eq.'+id+'&select=id',token,action==='enquiryStatus'?'PATCH':'DELETE',action==='enquiryStatus'?{status:b.status}:undefined,{Prefer:'return=representation'});
        if(rows?.length!==1)fail(403);
        return {};
    }
    if (!tables.includes(table)) fail(400);
    if (action==='upload') {
        limit('upload:'+ip,20);
        await accountBudget('image',user.id,12);
        return upload(token,table,req.body);
    }
    const base='/rest/v1/'+table;
    if (action==='list') return {rows:await readRows(table,token)};
    if (!['insert','update','delete'].includes(action) || (action!=='insert' && (typeof id!=='string'||!uuid.test(id)))) fail(400);
    const rows=await upstream(base+(action==='insert'?'?':'?id=eq.'+id+'&')+'select=id',token,
        {insert:'POST',update:'PATCH',delete:'DELETE'}[action],
        action==='delete'?undefined:record(table,b.record),{Prefer:'return=representation'});
    if (rows?.length!==1) fail(403);
    return {};
}
module.exports=async (req,res)=>{
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Vary','Origin');
    res.setHeader('X-Content-Type-Options','nosniff');
    let event;
    try {
        if (req.method==='POST') event=req.headers['content-type']==='application/octet-stream'?'upload':req.body?.action;
        const result = await handle(req,res);
        logEvent(event,result.revoked===false ? 502 : 200);
        res.status(200).json(result);
    }
    catch (err) {
        const status=[400,401,403,405,409,415,429,503].includes(err.status)?err.status:502;
        logEvent(event,status);
        res.status(status).json({code:['image','23505','PT429','weakPassword','leakedPassword','passwordCheckUnavailable','idle'].includes(err.code)?err.code:'denied'});
    }
};
