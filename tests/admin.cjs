const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
process.chdir(require('node:path').resolve(__dirname,'../Shree-Hari-Marble-and-Granite'));
const submit={preventDefault(){}};
async function fixture(query='',mfa=false) {
    const elements={},events=[],removed=[];
    const el=id=>elements[id]??={id,value:'',style:{},dataset:{},hidden:false,open:false,showModal(){this.open=true},close(){this.open=false},reportValidity(){return true},reset(){},setAttribute(){},focus(){},addEventListener(){},appendChild(){},querySelectorAll(){return []}};
    const html=fs.readFileSync('admin.html','utf8');
    const ctx=vm.createContext({
        window:{setTimeout:(fn,ms)=>setTimeout(fn,ms).unref(),clearTimeout,addEventListener(){},print(){events.push("print")}},localStorage:{removeItem:k=>removed.push(k)},
        document:{body:{classList:{add(){},remove(){}}},getElementById(id){assert(html.includes('id="'+id+'"'),id);return el(id)},querySelector:el,querySelectorAll(){return[]},addEventListener(){}},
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
    return {el,events,ctx};
}
(async()=>{
    for(const mfa of [true,false]){
        const {el,events,ctx}=await fixture('',mfa);
        for(const prefix of ['category','variety']){
            el(prefix+'Image').value='prior.webp';el(prefix+'Extras').value='prior2.webp';
            el(prefix+'ClearExtras').checked=true;
            ctx.extraCount(prefix,{additional_images:['existing.webp']});
            assert.equal(el(prefix+'Image').value,'');
            assert.equal(el(prefix+'Extras').value,'');
            assert.equal(el(prefix+'ClearExtras').checked,false);
            assert.equal(el(prefix+'ExtraCount').dataset.count,'1');
        }
        ctx.openQuotation({material:"Marble",quantity:2,length_ft:10,width_ft:12,area_sqft:240});
        assert.equal(el('quoteArea').value,240);
        assert.match(el('quoteMeasurements').textContent,/10 × 12 ft .*Pieces: 2 .*240 sq ft/);
        el('quoteArea').value='300';
        assert.equal(ctx.quoteDetails(),'');
        el('quoteArea').value='240';
        assert.match(ctx.quoteDetails(),/240 sq ft/);
        el('quoteMaterial').value='Granite';
        assert.equal(ctx.quoteDetails(),'');
        el('quotationDialog').close();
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
        el('adminLanguage').onclick();assert.equal(el('adminLanguage').textContent,'English');
        el('adminLanguage').onclick();assert.equal(el('adminLanguage').textContent,'ગુજરાતી');
        el('newQuote').onclick();assert(el('quotationDialog').open);
        el('quoteCustomer').value='<test>';el('quotePhone').value='1234567890';
        el('quoteMaterial').value='Marble';el('quoteArea').value='20';el('quoteRate').value='30';
        el('quotationForm').onsubmit({preventDefault(){},target:el('quotationForm')});
        assert(events.includes('print'));assert(el('printQuotation').innerHTML.includes('&lt;test&gt;'));assert(el('printQuotation').innerHTML.includes('600'));
        await el('logoutBtn').onclick();assert.equal(events.at(-1),'left');
    }
    {
        const {ctx,el}=await fixture();
        let requests=0;
        ctx.refreshDashboard=async()=>{requests++;if(requests===1)throw new Error('offline')};
        await ctx.refreshAfterChange();
        assert(!el('refreshNotice').hidden);
        await el('refreshProducts').onclick();
        assert.equal(requests,2);assert(el('refreshNotice').hidden);
        el('varietyId').value='old';
        await ctx.removeProduct('variety','old');
        assert.equal(el('varietyId').value,'');
    }
    const {el,events}=await fixture('?reset=email-code');
    el('emailCode').value='000000';await el('loginForm').onsubmit(submit);assert(el('newPasswordForm').hidden);
    el('emailCode').value='123456';await el('loginForm').onsubmit(submit);assert(!el('newPasswordForm').hidden);
    el('newPassword').value='test passphrase';await el('newPasswordForm').onsubmit(submit);assert(!events.includes('password'));
    el('confirmPassword').value='test passphrase';await el('newPasswordForm').onsubmit(submit);assert(events.includes('password'));
    assert(el('dashboardSection').hidden);assert(!el('credentials').hidden);
    {
        const {el,events,ctx}=await fixture();
        el('loginPassword').value='admin test';await el('loginForm').onsubmit(submit);
        assert(!el('dashboardSection').hidden);
        vm.runInContext('lastInput=Date.now()-14*60*1000;checkDeadline()',ctx);
        assert(!el('dashboardSection').hidden);
        vm.runInContext('lastInput=Date.now()-15*60*1000;checkDeadline()',ctx);
        await new Promise(setImmediate);
        assert(el('dashboardSection').hidden && !el('loginSection').hidden);
        assert(events.includes('logout'));
        assert.equal(el('enquiriesList').innerHTML,'');
        assert.equal(el('printQuotation').innerHTML,'');
        assert.equal(el('loginEmail').value,'');
        assert.equal(el('loginPassword').value,'');
        console.log('PASS UI idle boundary, clearing customer details and server logout');
    }
    console.log('PASS UI login, MFA challenge and enrollment, cleanup, signout, email recovery and password matching');
})().catch(err=>{console.error(err);process.exitCode=1});
