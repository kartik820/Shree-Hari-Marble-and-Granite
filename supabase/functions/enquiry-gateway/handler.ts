// Gateway JWT validation must be off for third-party OIDC. Validate the
// Vercel issuer, custom audience and this production deployment's identity here.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.3.1";

const issuer = "https://oidc.vercel.com/kartik-a0ad";
const base = "https://smrgyqpcqohztlzpvufi.supabase.co";
const audience = base + "/functions/v1/enquiry-gateway";
const subject = "owner:kartik-a0ad:project:shreeharimarbleandgranite:environment:production";
const keys = createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"), { timeoutDuration: 4000 });
const result = (status: number) => Response.json({ok:status===200}, {
    status, headers: {"Cache-Control":"no-store"}
});

// Fixed destination, operation and fields. Never forward headers supplied
// by the visitor, a table name, a caller-provided row ID or a status.
export async function handler(req: Request): Promise<Response> {
    if (req.method!=="POST") return result(405);
    const header = req.headers.get("authorization") ?? "";
    if (!header.startsWith("Bearer ") || header.length>8192) return result(401);
    try {
        const {payload} = await jwtVerify(header.slice(7), keys, {
            issuer, audience, subject, algorithms:["RS256"],
            requiredClaims:["exp","iat","project_id","environment"], clockTolerance:5
        });
        if (payload.project_id!=="prj_UcE99loEtcSNzE4kle7F8RXTJw9Q" ||
            payload.environment!=="production") return result(403);
    } catch { return result(401); }

    try {
        const body = await req.json();
        const probe = body?.operation==="check";
        const limit = body?.operation==="budget";
        if (!probe && !limit && body?.operation!=="submit") return result(400);
        if (limit && (typeof body.bucket!=="string" || !/^[a-f0-9]{64}$/.test(body.bucket) ||
                ![3,4,8,10,12].includes(body.maximum))) return result(400);
        const entry=body.entry;
        const fields=["customer_name","phone","material","quantity","length_ft","width_ft","area_sqft","notes"];
        if (!probe && !limit && (!entry || typeof entry!=="object" || Array.isArray(entry) ||
            Object.keys(entry).some(key=>!fields.includes(key)) ||
            !["customer_name","phone","material","notes"].every(k=>typeof entry[k]==="string") ||
            !entry.customer_name.trim() || !entry.material.trim() ||
            !/^\+?[0-9]{10,15}$/.test(entry.phone) || JSON.stringify(entry).length>5000)) return result(400);

        const key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default ||
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
        if (!key || Deno.env.get("SUPABASE_URL")?.replace(/\/$/,"")!==base) return result(503);
        const headers: Record<string,string> = {apikey:key,"Content-Type":"application/json","Prefer":"return=minimal"};
        if (!key.startsWith("sb_secret_")) headers.Authorization="Bearer "+key;
        if (limit) {
            const response=await fetch(base+"/rest/v1/rpc/consume_request_budget",{
                method:"POST",headers:{...headers,Prefer:"return=representation"},
                redirect:"error",signal:AbortSignal.timeout(4000),
                body:JSON.stringify({bucket_key:body.bucket,window_limit:body.maximum})
            });
            if (!response.ok) return result(response.status===429?429:502);
            const allowed=await response.json();
            return result(allowed===true?200:allowed===false?429:502);
        }
        // A readiness check cannot return customer data or make a write.
        const response=await fetch(base+"/rest/v1/customer_enquiries"+(probe?"?select=id&limit=0":""), {
            method:probe?"HEAD":"POST", headers, redirect:"error", signal:AbortSignal.timeout(7000),
            body:probe?undefined:JSON.stringify(entry)
        });
        if (response.status===429) return result(429);
        if (!response.ok) return result(response.status===400?400:502);
        return result(200);
    } catch { return result(502); }
}
