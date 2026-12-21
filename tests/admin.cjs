process.chdir(require('node:path').resolve(__dirname, '../Shree-Hari-Marble-and-Granite'))
const fs=require("fs"),vm=require("vm"),assert=require("node:assert/strict");
const read=n=>fs.readFileSync('js/'+n+'.js','utf8');
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const localStorage=storage(),sessionStorage=storage(),key='shree-hari-admin-v1',submit={preventDefault(){}};
async function browser({admin=true,hash='',query='',bad=false,broken=false}={}){
 const elements={}, el=id=>elements[id]??={id,value:'',textContent:'',hidden:id==='dashboardSection',dataset:{},style:{},querySelectorAll(){return[]},focus(){},reset(){},setAttribute(){},addEventListener(k,f){this[k]=f},appendChild(){}};
 const user={id:'example'},session={user},log=[];
 const win={addEventListener(){},supabase:{createClient(u,k,{auth:opt}){
   assert.equal(opt.detectSessionInUrl,false);assert.equal(opt.flowType,query.startsWith('?code=')?'pkce':'implicit');
   const a=opt.storage;
   return {auth:{
    onAuthStateChange(){},async getSession(){return {data:{session:a.getItem(key)?session:null}}},
    async getUser(){return {data:{user}}},
    async signInWithPassword(){if(bad)return {error:{}};a.setItem(key,'mock-session');return {data:{user,session}}},
    async signOut(options){log.push(options.scope);a.removeItem(key);return{}},
    async resetPasswordForEmail(email,options){log.push(options.redirectTo);a.setItem(key+'-code-verifier','test');return{}},
    async exchangeCodeForSession(code){if(code!=='valid'||!a.getItem(key+'-code-verifier'))return {error:{}};a.removeItem(key+'-code-verifier');a.setItem(key,'temporary');return{data:{session,user}}},
    async verifyOtp(input){
      log.push(input.type);
      if(input.type!=='recovery'||(input.token_hash!=='demo' && !(input.email==='admin@example.invalid' && input.token==='12345678')))return {error:{}};
      a.setItem(key,'temporary');return{data:{session,user}}
    },
    async updateUser(){log.push('update');return{}}
   },from(){return {select(){return this},eq(){return this},maybeSingle:async()=>({data:admin?{user_id:user.id}:null}),order(){return this},data:[]}}}
 }}};
 const ctx=vm.createContext({window:win,sessionStorage,localStorage:broken?{setItem(){throw Error()}}:localStorage,document:{getElementById:el,querySelectorAll(){return[]},querySelector:el,addEventListener(){}},location:{search:query,pathname:'/admin.html',hash,reload(){log.push('reload')},replace(){}},history:{replaceState(){log.push('scrub')}},URLSearchParams,console})
 vm.runInContext(read('supabase'),ctx);vm.runInContext(read('admin'),ctx);await new Promise(setImmediate);
 const login=async remember=>{el('remember').checked=remember;el('loginPassword').value='example';await el('loginForm').submit(submit);assert.equal(el('loginPassword').value,'')};
 return {el,login,log}
}
(async()=>{
 let b=await browser();await b.login(false);assert(!b.el('dashboardSection').hidden);assert(!localStorage.getItem(key));
 b=await browser();assert(b.el('dashboardSection').hidden);await b.login(true);assert(localStorage.getItem(key));
 b=await browser();assert(!b.el('dashboardSection').hidden);await b.el('logoutBtn').click();assert(!localStorage.getItem(key));
 for (const options of [{admin:false},{bad:true}]){b=await browser(options);await b.login(true);assert(b.el('dashboardSection').hidden);assert(!localStorage.getItem(key))}
 b=await browser({broken:true});assert(b.el('remember').disabled);await b.login(false);assert(!b.el('dashboardSection').hidden)
 b=await browser({query:'?code=expired'});assert(b.el('newPasswordForm').hidden);assert.match(b.el('loginMessage').textContent,/Could not verify/);
 b=await browser();b.el('forgot').onclick();assert(b.el('loginPassword').disabled);await b.el('loginForm').submit(submit);assert.equal(b.log[0],'https://shreeharimarbleandgranite.vercel.app/admin.html');
 b=await browser({query:'?code=valid'});assert(!b.el('newPasswordForm').hidden);assert(!localStorage.getItem(key));assert(b.el('dashboardSection').hidden);b.el('newPassword').value='sample phrase for test';await b.el('newPasswordForm').submit(submit);assert(!b.log.includes('update'));b.el('confirmPassword').value=b.el('newPassword').value;await b.el('newPasswordForm').submit(submit);assert.deepEqual(b.log,['scrub','update','global','reload']);
 b=await browser({query:'?code=valid'});assert(b.el('newPasswordForm').hidden);
 for (const [hash,admin,success] of [['#recovery_token=demo',true,true],['#recovery_token=demo',false,false],['#recovery_token=invalid',true,false]]) {
   b=await browser({hash,admin});assert.deepEqual(b.log,['scrub']);assert(b.el('newPasswordForm').hidden);
   const click=b.el('verifyReset').onclick;await Promise.all([click(),click()]);
   assert.equal(b.log.filter(x=>x==='recovery').length,1);assert.equal(!b.el('newPasswordForm').hidden,success);assert(b.el('dashboardSection').hidden);assert(!localStorage.getItem(key));assert(!b.log.includes('update'));
 }
 console.log('Cross-device simulated recovery, access denial, preview and double click passed')
 for(const [query,admin,otp,ok] of [['',true,'12345678',true],['?reset=email-code',true,'12345678',true],['?reset=email-code',false,'12345678',false],['',true,'000000',false]]) {
    b=await browser({query,admin});b.el('loginEmail').value='admin@example.invalid';
    if(!query){b.el('forgot').onclick();await b.el('loginForm').submit(submit)}
    assert(!b.el('codeFields').hidden);assert(b.el('loginPassword').disabled);
    b.el('emailCode').value=otp;await b.el('loginForm').submit(submit);
    assert.equal(b.el('emailCode').value,'');assert.equal(!b.el('newPasswordForm').hidden,ok);assert(b.el('dashboardSection').hidden);assert(!localStorage.getItem(key))
 }
 console.log('Mocked email code flow, cross-device, wrong code and role checks passed')
 console.log('PASS mocked login, persistence, logout, denial, disabled storage, recovery, mismatch, reset, link reuse')
})()
