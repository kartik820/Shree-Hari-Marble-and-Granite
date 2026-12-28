// Run in an isolated Deno test process. Test identities only, no live connection.
import {generateKeyPair,exportJWK,SignJWT} from "npm:jose@6.3.1";
import {handler} from "../supabase/functions/enquiry-gateway/handler.ts";
import assert from "node:assert/strict";

Deno.test("production-only enquiry gateway", async ()=>{
    const base="https://smrgyqpcqohztlzpvufi.supabase.co";
    const issuer="https://oidc.vercel.com/kartik-a0ad";
    const audience=base+"/functions/v1/enquiry-gateway";
    const claims={iss:issuer,aud:audience,sub:"owner:kartik-a0ad:project:shreeharimarbleandgranite:environment:production",
        project_id:"prj_UcE99loEtcSNzE4kle7F8RXTJw9Q",environment:"production"};
    const {privateKey,publicKey}=await generateKeyPair("RS256");
    const jwk=await exportJWK(publicKey);
    const sign=(changes={})=>new SignJWT({...claims,...changes})
        .setProtectedHeader({alg:"RS256",kid:"local"}).setIssuedAt().setExpirationTime("2m").sign(privateKey);
    const original=globalThis.fetch;
    const oldGet=Deno.env.get;
    let calls=0,status=201;
    const entry={customer_name:"Local",phone:"0000000000",notes:"",material:"Sample",quantity:1};
    const probe={operation:"check"};
    try {
        Deno.env.get=(key:string)=>key==="SUPABASE_URL"?base:key==="SUPABASE_SECRET_KEYS"?JSON.stringify({default:"sb_secret_test"}):undefined;
        globalThis.fetch=async(request,init)=>{
            const url=request instanceof Request?request.url:String(request);
            if(url===issuer+"/.well-known/jwks")return Response.json({keys:[{...jwk,kid:"local"}]});
            calls++;
            assert.equal(init?.redirect,"error");
            if(init.method==="HEAD"){
                assert.equal(url,base+"/rest/v1/customer_enquiries?select=id&limit=0");
                assert.equal(init.body,undefined);return new Response(null,{status:200});
            }
            assert.equal(init.method,"POST");
            if(url===base+"/rest/v1/rpc/consume_request_budget"){
                assert.deepEqual(JSON.parse(String(init.body)),{bucket_key:"b".repeat(64),window_limit:3});
                return Response.json(status!==429);
            }
            assert.equal(url,base+"/rest/v1/customer_enquiries");
            assert.deepEqual(JSON.parse(String(init.body)),entry);
            return new Response(null,{status});
        };
        const run=(token:string,body:unknown)=>handler(new Request(audience,{
            method:"POST",headers:{Authorization:"Bearer "+token},body:JSON.stringify(body)
        }));
        assert.equal((await run("missing",probe)).status,401);
        for(const args of [{iss:"invalid"},{aud:"invalid"},{sub:"preview"},{project_id:"wrong"},{environment:"preview"}]){
            assert.ok([401,403].includes((await run(await sign(args),probe)).status));
        }
        const jwt=await sign();
        assert.equal((await run(jwt,{operation:"submit",entry:{...entry,status:"closed"}})).status,400);
        assert.equal(calls,0);
        assert.equal((await run(jwt,probe)).status,200);
        assert.equal((await run(jwt,{operation:"submit",entry})).status,200);
        status=429;
        assert.equal((await run(jwt,{operation:"submit",entry})).status,429);
        const budget={operation:"budget",bucket:"b".repeat(64),maximum:3};
        assert.equal((await run(jwt,budget)).status,429);
        status=200;
        assert.equal((await run(jwt,budget)).status,200);
        assert.equal((await run(jwt,{...budget,maximum:1000})).status,400);
        assert.equal((await run(jwt,{...budget,bucket:"not-a-digest"})).status,400);
        assert.equal(calls,5);
    }finally{globalThis.fetch=original;Deno.env.get=oldGet}
});
