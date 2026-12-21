const db = window.supabaseClient;

if (!db) {
    document.getElementById("loginMessage").textContent = "Cannot connect. Check your internet connection and reload.";
    throw new Error("Supabase client is undefined.");
}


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

async function isAdmin(user) {
    if (!user?.id) return false;
    const { data, error } = await db.from("admin_users")
        .select("user_id").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    return data?.user_id === user.id;
}

class FormError extends Error {}

function formMessage(error) {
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

    const extensions = new Map([
        ["image/jpeg", "jpg"], ["image/png", "png"],
        ["image/webp", "webp"], ["image/avif", "avif"]
    ]);
    const safeExtension = extensions.get(file.type);
    if (!safeExtension || !file.size || file.size > 5 * 1024 * 1024) {
        throw new FormError("Choose a JPG, PNG, WebP or AVIF image up to 5 MB.");
    }
    const preview = new Image();
    const url = URL.createObjectURL(file);
    try {
        preview.src = url;
        await preview.decode();
    } catch {
        throw new FormError("This image could not be opened.");
    } finally {
        URL.revokeObjectURL(url);
    }

    const path = `${folder}/${crypto.randomUUID()}.${safeExtension}`;

    const { error } = await db.storage
        .from("product-images")
        .upload(path, file, {
            upsert: false,
            contentType: file.type
        });

    if (error) throw error;

    return path;
}

async function getImagePath(file, folder, oldPath) {
    return file ? await uploadImage(file, folder) : oldPath || null;
}


// LOAD CATEGORIES

async function loadCategories() {
    const { data, error } = await db
        .from("categories")
        .select("*")
        .order("sort_order");

    if (error) throw error;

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
    const { data, error } = await db
        .from("varieties")
        .select("*, categories(name_en)")
        .order("sort_order");

    if (error) throw error;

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
            image_path: imagePath,
            updated_at: new Date().toISOString()
        };

        const result = id
            ? await db.from("categories").update(record).eq("id", id)
            : await db.from("categories").insert(record);

        if (result.error) throw result.error;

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
            image_path: imagePath,
            updated_at: new Date().toISOString()
        };

        const result = id
            ? await db.from("varieties").update(record).eq("id", id)
            : await db.from("varieties").insert(record);

        if (result.error) throw result.error;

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

            const { error } = await db
                .from("categories")
                .delete()
                .eq("id", button.dataset.deleteCategory);

            if (error) throw error;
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

            const { error } = await db
                .from("varieties")
                .delete()
                .eq("id", button.dataset.deleteVariety);

            if (error) throw error;
            await refreshDashboard();
        }

    } catch (error) {
        alert(formMessage(error));
    }
});


// Admin access
const access = window.adminAuth;
const recoveryURL = "https://shreeharimarbleandgranite.vercel.app/admin.html";
let mode = "login";
let busy = false;
const notice = (text, error = false) => message("loginMessage", text, error);
function lock(active) {
    busy = active;
    loginSection.setAttribute("aria-busy", String(active));
    loginSection.querySelectorAll("button,input").forEach(el => el.disabled = active);
    $("loginPassword").disabled = active || mode !== "login";
    $("loginEmail").disabled = active || mode === "change";
    $("remember").disabled = active || !access.available;
    $("emailCode").disabled = active || mode !== "otp";
}
function screen(next) {
    mode = next;
    showLogin();
    $("loginForm").hidden = next === "change" || next === "verify";
    $("verifyReset").hidden = next !== "verify";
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
        verify: ["Reset your password", "Continue only if you requested this email. This link can be used once. Your password will not change until you save a new one."],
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
$("backLogin").onclick = async () => {
    if (access.recovery || mode === "change") {
        lock(true);
        try { await db.auth.signOut({scope:"local"}); }
        finally { location.reload(); }
        return;
    }
    screen("login");
    $("loginEmail").focus();
};
async function openDashboard() {
    const {data, error} = await db.auth.getUser();
    if (error || !await isAdmin(data?.user)) throw new Error("Access denied");
    await refreshDashboard();
    showDashboard();
}
async function discardSession() {
    try { await db.auth.signOut({scope:"local"}); }
    catch { /* Local cleanup is required even when offline. */ }
    finally { access.clear(); }
}
$("loginForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !["login","request","otp"].includes(mode)) return;
    const email = $("loginEmail").value.trim();
    const save = $("remember").checked;
    lock(true);
    try {
        if (mode === "otp") {
            const token = $("emailCode").value.trim();
            $("emailCode").value = "";
            if (!/^[0-9]{6,10}$/.test(token)) {
                notice("Enter the digits from the latest email.", true);
                return;
            }
            access.remember(false);
            notice("Verifying code…");
            const response = await db.auth.verifyOtp({email, token, type:"recovery"});
            if (response.error) {
                notice(response.error.status === 429 ? "Too many attempts. Please wait before trying again." :
                    "Check your email address and the latest code. If it expired, request a new code.", true);
                return;
            }
            try { await acceptRecovery(response); }
            catch { await failedRecovery(); }
            return;
        }
        if (mode === "request") {
            notice("Requesting a code…");
            const {error} = await db.auth.resetPasswordForEmail(email, {redirectTo:recoveryURL});
            if (error) {
                notice(error.status === 429 ? "Too many requests. Please wait before trying again." :
                    "Could not request a code. Check your connection or contact the site owner.", true);
                return;
            }
            screen("otp");
            notice("Check your inbox and spam folder for the latest reset code.");
            return;
        }
        notice("Checking access…");
        access.remember(save);
        const {data, error} = await db.auth.signInWithPassword({
            email, password:$("loginPassword").value
        });
        if (error?.status === 429 || error?.code === "invalid_credentials") {
            await discardSession();
            notice(error.status === 429 ? "Too many attempts. Wait before trying again." :
                "Check your email and password. If autofill used an old password, type the new one.", true);
            return;
        }
        if (error || !data?.session) throw new Error("Sign-in failed");
        await openDashboard();
    } catch {
        if (mode === "login") await discardSession();
        notice(mode === "login" ? "Sign-in failed. Check your details and admin access." :
            "Check your connection and try again.", true);
    } finally {
        $("loginPassword").value = "";
        $("loginPassword").type = "password";
        document.querySelector('[data-reveal="loginPassword"]').textContent = "Show";
        lock(false);
    }
});

$("newPasswordForm").addEventListener("submit", async event => {
    event.preventDefault();
    if (mode !== "change" || busy) return;
    const password = $("newPassword").value;
    if (password.length < 12 || password !== $("confirmPassword").value) {
        notice("Enter the same password of at least 12 characters twice.", true);
        return;
    }
    lock(true);
    notice("Updating password…");
    try {
        const {error} = await db.auth.updateUser({password});
        if (error) {
            notice("Choose a different password or request a new reset code.", true);
            return;
        }
        $("newPasswordForm").reset();
        let revoked = false;
        try { revoked = !(await db.auth.signOut({scope:"global"})).error; } catch {}
        access.clear();
        try {
            sessionStorage.setItem("shree-hari-reset-result", revoked ? "done" : "local");
        } catch { /* Session may be unavailable in a private window. */ }
        location.reload();
    } catch {
        notice("Could not update the password. Request a fresh code if needed.", true);
    } finally { lock(false); }
});
logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    showLogin();
    lock(true);
    try { await discardSession(); } finally { location.reload(); }
});
window.addEventListener("pageshow", e => { if(e.persisted) location.reload(); });
window.addEventListener("storage", e => {
    if ((e.key === adminKey || e.key === null) && !e.newValue && !dashboardSection.hidden) location.reload();
});
db.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT" && !dashboardSection.hidden) location.reload();
});
async function acceptRecovery(result) {
    const {data, error} = result;
    if (error || !data?.session || !await isAdmin(data.user)) throw new Error("Invalid recovery");
    screen("change");
    $("authTitle").focus();
}
async function failedRecovery() {
    try { await db.auth.signOut({scope:"local"}); } catch {}
    screen("request");
    notice("Could not verify this link. Request a new code and enter it here.", true);
}
// Require an explicit action so simply previewing the email cannot redeem the link.
function prepareRecovery(token) {
    screen("verify");
    $("verifyReset").onclick = async () => {
        if (busy || mode !== "verify" || !token) return;
        lock(true);
        notice("Checking your reset link…");
        try {
            const result = await db.auth.verifyOtp({type:"recovery", token_hash:token});
            await acceptRecovery(result);
        } catch {
            await failedRecovery();
        } finally {
            token = null;
            $("verifyReset").onclick = null;
            lock(false);
        }
    };
}
async function startAdmin() {
    lock(true);
    screen("login");
    $("remember").checked = false;
    try {
        if (access.recovery) {
            if (access.codeEntry) {
                screen("otp");
                return;
            }
            const token = access.takeToken();
            if (token) {
                prepareRecovery(token);
                return;
            }
            // Older messages used the PKCE redirect. Keep those working on the originating device.
            notice("Checking the reset link…");
            if (!access.code || !access.available) throw new Error("Invalid link");
            await acceptRecovery(await db.auth.exchangeCodeForSession(access.code));
            return;
        }
        if (!access.available) {
            notice("Browser storage is disabled. Enable it to remember this device.", true);
        }
        if (access.available) {
            const result = sessionStorage.getItem("shree-hari-reset-result");
            sessionStorage.removeItem("shree-hari-reset-result");
            if (result) notice(result === "done" ? "Password updated. Sign in with your new password." :
                "Password updated. Sign out other devices manually.", result !== "done");
        }
        const {data,error} = await db.auth.getSession();
        if (error) throw error;
        if (data?.session) await openDashboard();
    } catch {
        if (access.recovery) {
            await failedRecovery();
        } else {
            await discardSession();
            screen("login");
            notice("Could not verify your saved session. Sign in again.", true);
        }
    } finally { lock(false); }
}
startAdmin();
