const SUPABASE_URL = "https://smrgyqpcqohztlzpvufi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_T2c4y9rUEFL3WQ5Pp-K82w_xXOnjxyk";

if (!window.supabase) {
    throw new Error("Supabase CDN failed to load.");
}

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("Supabase connected:", !!window.supabaseClient);