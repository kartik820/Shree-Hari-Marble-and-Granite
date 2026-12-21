const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
process.chdir(require('node:path').resolve(__dirname,'../Shree-Hari-Marble-and-Granite'));
const submit={preventDefault(){}};
async function fixture(query='',mfa=false) {
    const elements={},events=[],removed=[];
    const el=id=>elements[id]??={id,value:'',style:{},dataset:{},hidden:false,reset(){},setAttribute(){},focus(){},addEventListener(){},appendChild(){},querySelectorAll(){return []}};
    const html=fs.readFileSync('admin.html','utf8');
    const ctx=vm.createContext({
        window:{addEventListener(){}},localStorage:{removeItem:k=>removed.push(k)},
        document:{getElementById(id){assert(html.includes('id="'+id+'"'),id);return el(id)},querySelector:el,querySelectorAll(){return[]},addEventListener(){}},
        location:{search:query,pathname:'/admin.html',replace(){events.push('left')}},history:{replaceState(){}},URLSearchParams,TextEncoder,
        async fetch(url,init){
            assert.equal(url,'/api/admin');assert.equal(init.headers['X-SH-Admin'],'1');
            const body=JSON.parse(init.body);events.push(body.action);
            const ok=body.code!=='000000' && body.password!=='wrong';
            const value={status:{signedIn:false},list:{rows:[]},login:mfa?{needsMfa:true}:{signedIn:true},otp:{signedIn:true},mfa:{signedIn:true,mfa:true},password:{revoked:true},enroll:{factor:'sample',secret:'sample'}}[body.action]||{};
            return {ok,status:ok?200:400,json:async()=>value};
        }
    });
    for(const name of ['supabase','admin'])vm.runInContext(fs.readFileSync('js/'+name+'.js','utf8'),ctx);
    await new Promise(setImmediate);
    assert(removed.includes('shree-hari-admin-v1'));
    return {el,events};
}
(async()=>{
    for(const mfa of [true,false]){
        const {el,events}=await fixture('',mfa);
        el('loginPassword').value='wrong';
        await el('loginForm').onsubmit(submit);
        assert(el('dashboardSection').hidden);
        el('loginPassword').value='sample password';el('remember').checked=true;
        await el('loginForm').onsubmit(submit);
        if (mfa){
            assert(el('dashboardSection').hidden);
            el('mfaCode').value='000000';await el('mfaForm').onsubmit(submit);
            assert(el('dashboardSection').hidden);
            el('mfaCode').value='123456';await el('mfaForm').onsubmit(submit);
        }
        assert(!el('dashboardSection').hidden);
        if (!mfa){
            await el('enroll').onclick();assert(!el('enrollForm').hidden);
            el('setupCode').value='123456';await el('enrollForm').onsubmit(submit);
            assert.equal(el('setupKey').textContent,'');
        }
        assert(el('enroll').hidden);
        await el('logoutBtn').onclick();assert.equal(events.at(-1),'left');
    }
    const {el,events}=await fixture('?reset=email-code');
    el('emailCode').value='000000';await el('loginForm').onsubmit(submit);assert(el('newPasswordForm').hidden);
    el('emailCode').value='123456';await el('loginForm').onsubmit(submit);assert(!el('newPasswordForm').hidden);
    el('newPassword').value='test passphrase';await el('newPasswordForm').onsubmit(submit);assert(!events.includes('password'));
    el('confirmPassword').value='test passphrase';await el('newPasswordForm').onsubmit(submit);assert(events.includes('password'));
    assert(el('dashboardSection').hidden);assert(!el('credentials').hidden);
    console.log('PASS UI login, MFA challenge and enrollment, cleanup, signout, email recovery and password matching');
})().catch(err=>{console.error(err);process.exitCode=1});
