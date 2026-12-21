const SUPABASE_URL = "https://smrgyqpcqohztlzpvufi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_T2c4y9rUEFL3WQ5Pp-K82w_xXOnjxyk";

if (!window.supabase) {
    throw new Error("Supabase CDN failed to load.");
}

// Public catalogue pages must never restore the admin session.
const adminPage = !!document.getElementById("loginForm");
const adminKey = "shree-hari-admin-v1";
const authOptions = { persistSession: false, detectSessionInUrl: false };

if (adminPage) {
    const callback = new URLSearchParams(location.search);
    const fragment = new URLSearchParams(location.hash.slice(1));
    const code = callback.get("code");
    // Email credentials stay in the fragment, never in HTTP requests or query logs.
    let recoveryToken = fragment.get("recovery_token");
    const codeEntry = callback.get("reset") === "email-code";
    const recovery = codeEntry || fragment.has("recovery_token") || callback.has("code") || callback.has("error") || fragment.has("error") || fragment.has("access_token");
    if (recovery) history.replaceState(null, "", location.pathname);

    // Only PKCE state survives between the request and the email callback.
    // Keep recovery and unchecked sign-ins in memory, isolated from remembered users.
    const memory = new Map();
    let remember = false;
    let available = false;
    try {
        localStorage.setItem(adminKey + "-probe", "1");
        localStorage.removeItem(adminKey + "-probe");
        available = true;
        remember = !recovery && !!localStorage.getItem(adminKey);
    } catch { /* Private mode: sign-in still works in memory. */ }
    const useDisk = key => available && (key.includes("-code-verifier") || (remember && !recovery));
    const storage = {
        getItem(key) {
            return useDisk(key) ? localStorage.getItem(key) : memory.get(key) ?? null;
        },
        setItem(key, value) {
            if (useDisk(key)) localStorage.setItem(key, value);
            else memory.set(key, value);
        },
        removeItem(key) {
            memory.delete(key);
            if (useDisk(key)) localStorage.removeItem(key);
        }
    };
    Object.assign(authOptions, {
        storage, storageKey: adminKey, flowType: code ? "pkce" : "implicit", persistSession: true
    });
    window.adminAuth = {
        code, recovery, available, codeEntry,
        takeToken() {
            const value = recoveryToken;
            recoveryToken = null;
            return value;
        },
        remember(value) { remember = available && !recovery && value; },
        clear() {
            memory.clear();
            if (available) localStorage.removeItem(adminKey);
            remember = false;
        }
    };
}
window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: authOptions }
);
