const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const logoutBtn = document.getElementById("logoutBtn");

const $ = id => document.getElementById(id);

function message(id, text, error = false) {
    const el = $(id);
    el.textContent = text;
    el.style.color = error ? "#b42318" : "#28733b";
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showLogin() {
    loginSection.hidden = false;
    dashboardSection.hidden = true;
    logoutBtn.hidden = true;
}

function showDashboard() {
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    logoutBtn.hidden = false;
}

// Queue requests so simultaneous operations do not rotate a refresh token twice.
let pending = Promise.resolve();
function api(action, payload = {}, file) {
    const run = async () => {
        const headers = {"X-SH-Admin":"1","Content-Type":file?"application/octet-stream":"application/json"};
        if (file) headers["X-Folder"]=payload.table;
        const response = await fetch("/api/admin", {
            method:"POST", credentials:"same-origin", cache:"no-store", redirect:"error", headers,
            body:file || JSON.stringify({action,...payload})
        });
        const result = await response.json();
        if (!response.ok) {
            if (response.status===401 && !dashboardSection.hidden) location.reload();
            throw Object.assign(new Error("Request failed"),{code:result.code,status:response.status});
        }
        if (result.needsMfa && !["login","otp","status"].includes(action)) {
            if (!dashboardSection.hidden) location.reload();
            throw new Error("Verification required");
        }
        return result;
    };
    const next = pending.then(run);
    pending = next.catch(()=>{});
    return next;
}

class FormError extends Error {}

function formMessage(error) {
    if (error?.code === "image") return "Choose a valid, single-frame photo under 32 megapixels.";
    if (error instanceof FormError) return error.message;
    if (error?.code === "PT429") return "Too many edits. Wait a minute and try again.";
    if (error?.code === "23505") return "This item already exists.";
    return "Could not save this change. Check your connection and admin access.";
}

function validateName(prefix) {
    if (!$(prefix + "NameEn").value.trim()) throw new FormError("Enter an English name.");
}

async function uploadImage(file, folder) {
    if (!file) return null;

    const safeExtension = ["image/jpeg","image/png","image/webp","image/avif"].includes(file.type);
    if (!safeExtension || !file.size || file.size > 5 * 1024 * 1024) {
        throw new FormError("Choose a JPG, PNG, WebP or AVIF image up to 5 MB.");
    }
    // Recompress large originals before Vercel's request-size limit. Server validates again.
    if (file.size>4200000) {
        const bitmap=await createImageBitmap(file,{resizeWidth:2048,resizeQuality:"high"});
        const canvas=document.createElement("canvas");
        canvas.width=bitmap.width;
        canvas.height=bitmap.height;
        if (canvas.height>8192) { bitmap.close(); throw new FormError("Resize this photo before uploading."); }
        canvas.getContext("2d").drawImage(bitmap,0,0);
        bitmap.close();
        file=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",0.85));
        if (!file || file.size>4200000) throw new FormError("Resize this photo before uploading.");
    }
    return (await api("upload",{table:folder},file)).path;
}

async function getImagePath(file, folder, oldPath) {
    return file ? await uploadImage(file, folder) : oldPath || null;
}


// LOAD CATEGORIES

async function loadCategories() {
    const {rows:data} = await api("list",{table:"categories"});
    const list = $("categoryList");
    const select = $("varietyCategory");

    list.innerHTML = "";
    select.innerHTML = '<option value="">Select Category</option>';

    data.forEach(category => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = category.name_en;
        select.appendChild(option);

        const item = document.createElement("div");
        item.className = "record";

        item.innerHTML = `
            <div class="record-info">
                <strong>${escapeHTML(category.name_en)}</strong>
                <small>${escapeHTML(category.name_gu || "")}</small>
            </div>
            <div class="record-actions">
                <button class="edit-btn" data-edit-category="${escapeHTML(category.id)}">Edit</button>
                <button class="delete-btn" data-delete-category="${escapeHTML(category.id)}">Delete</button>
            </div>
        `;

        list.appendChild(item);
    });

    window.adminCategories = data;
}


// LOAD VARIETIES

async function loadVarieties() {
    const {rows:data} = await api("list",{table:"varieties"});
    const list = $("varietyList");
    list.innerHTML = "";

    data.forEach(variety => {
        const item = document.createElement("div");
        item.className = "record";

        item.innerHTML = `
            <div class="record-info">
                <strong>${escapeHTML(variety.name_en)}</strong>
                <small>${escapeHTML(variety.categories?.name_en || "")}</small>
            </div>
            <div class="record-actions">
                <button class="edit-btn" data-edit-variety="${escapeHTML(variety.id)}">Edit</button>
                <button class="delete-btn" data-delete-variety="${escapeHTML(variety.id)}">Delete</button>
            </div>
        `;

        list.appendChild(item);
    });

    window.adminVarieties = data;
}


async function refreshDashboard() {
    await loadCategories();
    await loadVarieties();
}


// CATEGORY FORM

$("categoryForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("categoryId").value;
    const existing = window.adminCategories?.find(item => String(item.id) === id);

    try {
        validateName("category");
        const slug = id ? existing?.slug : $("categoryNameEn").value.trim().toLowerCase()
            .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (!slug) throw new FormError("Enter an English name using letters or numbers.");
        if (window.adminCategories.some(row => row.slug === slug && String(row.id) !== id)) {
            throw new FormError("This category already exists. Please use a different name.");
        }
        const imagePath = await getImagePath(
            $("categoryImage").files[0],
            "categories",
            existing?.image_path
        );

        const record = {
            slug,
            name_en: $("categoryNameEn").value.trim(),
            name_gu: $("categoryNameGu").value.trim() || null,
            description_en: $("categoryDescriptionEn").value.trim() || null,
            description_gu: $("categoryDescriptionGu").value.trim() || null,
            image_path: imagePath
        };

        await api(id ? "update" : "insert", {table:"categories",id,record});
        $("categoryForm").reset();
        $("categoryId").value = "";
        message("categoryMessage", "Category saved successfully.");

        await refreshDashboard();

    } catch (error) {
        message("categoryMessage", formMessage(error), true);
    }
});

$("resetCategory").addEventListener("click", () => {
    $("categoryForm").reset();
    $("categoryId").value = "";
});


// VARIETY FORM

$("varietyForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("varietyId").value;
    const existing = window.adminVarieties?.find(item => String(item.id) === id);

    try {
        validateName("variety");
        const imagePath = await getImagePath(
            $("varietyImage").files[0],
            "varieties",
            existing?.image_path
        );

        const record = {
            category_id: $("varietyCategory").value,
            name_en: $("varietyNameEn").value.trim(),
            name_gu: $("varietyNameGu").value.trim() || null,
            description_en: $("varietyDescriptionEn").value.trim() || null,
            description_gu: $("varietyDescriptionGu").value.trim() || null,
            colour: $("varietyColour").value.trim() || null,
            size: $("varietySize").value.trim() || null,
            thickness: $("varietyThickness").value.trim() || null,
            finish: $("varietyFinish").value.trim() || null,
            image_path: imagePath
        };

        await api(id ? "update" : "insert", {table:"varieties",id,record});
        $("varietyForm").reset();
        $("varietyId").value = "";
        message("varietyMessage", "Variety saved successfully.");

        await refreshDashboard();

    } catch (error) {
        message("varietyMessage", formMessage(error), true);
    }
});

$("resetVariety").addEventListener("click", () => {
    $("varietyForm").reset();
    $("varietyId").value = "";
});


// EDIT / DELETE BUTTONS

document.addEventListener("click", async event => {
    const button = event.target;

    try {
        if (button.dataset.editCategory) {
            const item = window.adminCategories.find(
                row => String(row.id) === button.dataset.editCategory
            );

            $("categoryId").value = item.id;
            $("categoryNameEn").value = item.name_en;
            $("categoryNameGu").value = item.name_gu || "";
            $("categoryDescriptionEn").value = item.description_en || "";
            $("categoryDescriptionGu").value = item.description_gu || "";

            $("categoryNameEn").focus();
        }

        if (button.dataset.deleteCategory) {
            if (!confirm("Delete this category and all its varieties?")) return;

            await api("delete",{table:"categories",id:button.dataset.deleteCategory});
            await refreshDashboard();
        }

        if (button.dataset.editVariety) {
            const item = window.adminVarieties.find(
                row => String(row.id) === button.dataset.editVariety
            );

            $("varietyId").value = item.id;
            $("varietyCategory").value = item.category_id;
            $("varietyNameEn").value = item.name_en;
            $("varietyNameGu").value = item.name_gu || "";
            $("varietyDescriptionEn").value = item.description_en || "";
            $("varietyDescriptionGu").value = item.description_gu || "";
            $("varietyColour").value = item.colour || "";
            $("varietySize").value = item.size || "";
            $("varietyThickness").value = item.thickness || "";
            $("varietyFinish").value = item.finish || "";

            $("varietyNameEn").focus();
        }

        if (button.dataset.deleteVariety) {
            if (!confirm("Delete this variety?")) return;

            await api("delete",{table:"varieties",id:button.dataset.deleteVariety});
            await refreshDashboard();
        }

    } catch (error) {
        alert(formMessage(error));
    }
});


let mode = "login";
let busy = false;
const notice = (text, error = false) => message("loginMessage", text, error);
function lock(active) {
    busy = active;
    loginSection.setAttribute("aria-busy", String(active));
    loginSection.querySelectorAll("button,input").forEach(el => el.disabled = active);
    $("loginPassword").disabled = active || mode !== "login";
    $("loginEmail").disabled = active || mode === "change";
    $("remember").disabled = active;
    $("emailCode").disabled = active || mode !== "otp";
}
function screen(next) {
    mode = next;
    showLogin();
    $("loginForm").hidden = next === "change" || next === "mfa";
    $("mfaForm").hidden = next !== "mfa";
    $("mfaCode").value = "";
    $("newPasswordForm").hidden = next !== "change";
    $("credentials").hidden = next !== "login";
    $("codeFields").hidden = next !== "otp";
    $("haveCode").hidden = next !== "request";
    $("requestAgain").hidden = next !== "otp";
    $("emailCode").value = "";
    $("backLogin").hidden = next === "login";
    $("loginPassword").value = "";
    $("newPasswordForm").reset();
    for (const b of document.querySelectorAll("[data-reveal]")) {
        $(b.dataset.reveal).type = "password";
        b.textContent = "Show";
    }
    const [title, hint] = {
        login: ["Admin login", "Sign in to manage your products and photos."],
        request: ["Forgot password?", "Enter your admin email to receive a one-time code."],
        otp: ["Enter reset code", "Use your admin email and the code from the newest message. Never share the code."],
        mfa: ["Two-step verification", "Enter the six-digit code from your authenticator app."],
        change: ["Choose a new password", "Use at least 12 characters. Choose a password you do not use anywhere else."]
    }[next];
    $("authTitle").textContent = title;
    $("authHint").textContent = hint;
    $("submitLogin").textContent = next === "request" ? "Send reset code" : next === "otp" ? "Verify code" : "Sign in";
    notice("");
    lock(busy);
}
for (const b of document.querySelectorAll("[data-reveal]")) {
    b.addEventListener("click", () => {
        const field = $(b.dataset.reveal);
        field.type = field.type === "password" ? "text" : "password";
        b.textContent = field.type === "password" ? "Show" : "Hide";
    });
}
$("haveCode").onclick = () => {
    screen("otp");
    ($("loginEmail").value ? $("emailCode") : $("loginEmail")).focus();
};
$("requestAgain").onclick = () => {
    screen("request");
    $("loginEmail").focus();
};
$("forgot").onclick = () => {
    screen("request");
    $("loginEmail").focus();
};
let recovery=false;
let enrolling=null;
function cancelEnrollment() {
    $("setupKey").textContent="";
    $("setupCode").value="";
    $("enrollForm").hidden=true;
    enrolling=null;
}
function securityState(enabled) {
    cancelEnrollment();
    $("enroll").hidden=enabled;
    $("securityStatus").textContent=enabled ? "Authenticator enabled." :
        "Add a second sign-in step. Set it up within 10 minutes of a fresh password sign-in.";
}
$("enroll").onclick=async()=>{
    $("enroll").disabled=true;
    try {
        const {factor,secret}=await api("enroll");
        if (!secret || !factor) throw new Error();
        enrolling=factor;
        $("setupKey").textContent=secret;
        $("enrollForm").hidden=false;
        $("enroll").hidden=true;
        $("setupCode").focus();
    } catch {
        $("securityStatus").textContent="Sign out and sign in again with your password to start setup.";
    } finally { $("enroll").disabled=false; }
};
$("cancelSetup").onclick=()=>securityState(false);
$("enrollForm").onsubmit=async event=>{
    event.preventDefault();
    if (!enrolling || busy) return;
    busy=true;
    const factor=enrolling;
    try {
        await api("mfa",{factor,code:$("setupCode").value});
        securityState(true);
    } catch {
        $("securityStatus").textContent="Could not verify. Check the current app code and try again.";
    } finally { $("setupCode").value=""; busy=false; }
};
async function finish(result) {
    if (result.needsMfa) { screen("mfa"); $("mfaCode").focus(); return; }
    if (!result.signedIn) { screen("login"); return; }
    if (recovery) { screen("change"); $("newPassword").focus(); return; }
    await refreshDashboard();
    securityState(result.mfa);
    showDashboard();
}
async function leave() {
    if (busy) return;
    lock(true);
    cancelEnrollment();
    try {
        const result=await api("logout");
        if (result.revoked===false) {
            showLogin();
            alert("Cookies cleared on this device. Server sign-out could not be confirmed. Close all admin tabs and contact the owner if needed.");
        }
        location.replace(location.pathname);
    } catch {
        alert("Sign-out failed. Check your connection and try again.");
        lock(false);
    }
}
logoutBtn.onclick=leave;
$("backLogin").onclick=()=>{
    if (mode==="mfa" || mode==="change") return leave();
    recovery=false;
    screen("login");
};
function authError(err,fallback) {
    notice(err.status===429 ? "Too many attempts. Wait before trying again." :
        err.status===502 ? "Service unavailable. Try again shortly." : fallback,true);
}
$("loginForm").onsubmit=async event=>{
    event.preventDefault();
    if (busy) return;
    const email=$("loginEmail").value.trim();
    lock(true);
    try {
        if (mode==="request") {
            notice("Requesting a code…");
            await api("recover",{email});
            screen("otp");
            notice("Check your inbox and spam folder for the latest reset code.");
        } else if (mode==="otp") {
            notice("Verifying code…");
            recovery=true;
            await finish(await api("otp",{email,code:$("emailCode").value.trim()}));
        } else if (mode==="login") {
            notice("Checking access…");
            recovery=false;
            await finish(await api("login",{email,password:$("loginPassword").value,remember:$("remember").checked}));
        }
    } catch (err) {
        authError(err,mode==="login" ? "Check your email, password and admin access." :
            mode==="request" ? "Unable to request a code. Try again later." : "Check your email and the newest code.");
    } finally {
        $("loginPassword").value="";
        $("loginPassword").type="password";
        document.querySelector('[data-reveal="loginPassword"]').textContent="Show";
        $("emailCode").value="";
        lock(false);
    }
};
$("mfaForm").onsubmit=async event=>{
    event.preventDefault();
    if (mode!=="mfa" || busy) return;
    lock(true);
    try { await finish(await api("mfa",{code:$("mfaCode").value})); }
    catch (err) { authError(err,"Check your authenticator code or sign in again."); }
    finally { $("mfaCode").value=""; lock(false); }
};
$("newPasswordForm").onsubmit=async event=>{
    event.preventDefault();
    if (mode!=="change" || busy) return;
    const password=$("newPassword").value;
    if (password.length<12 || password!==$("confirmPassword").value || new TextEncoder().encode(password).length>72) {
        notice("Enter matching passwords of at least 12 characters and at most 72 bytes.",true);
        return;
    }
    lock(true);
    try {
        const result=await api("password",{password});
        recovery=false;
        screen("login");
        notice(result.revoked ? "Password updated. Sign in with your new password." :
            "Password updated. Other sessions might still be active.",!result.revoked);
    } catch(err) { authError(err,"Choose another password or request a fresh code."); }
    finally { lock(false); }
};
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});
window.addEventListener("pagehide",cancelEnrollment);
async function startAdmin() {
    lock(true);
    screen("login");
    $("remember").checked=false;
    const params=new URLSearchParams(location.search);
    const codeEntry=params.get("reset")==="email-code";
    const oldLink=location.hash || params.has("code") || params.has("error");
    if (codeEntry || oldLink) history.replaceState(null,"",location.pathname);
    try {
        if (codeEntry) screen("otp");
        else if (oldLink) {
            screen("request");
            notice("Request a new email code to reset your password.");
        } else await finish(await api("status"));
    } catch { screen("login"); notice("Could not restore your session. Please sign in.",true); }
    finally { lock(false); }
}
startAdmin();
