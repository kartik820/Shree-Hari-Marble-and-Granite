const db = window.supabaseClient;

if (!db) {
    alert("Supabase client not initialized. Check js/supabase.js and admin.html script paths.");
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

async function checkAdmin(user) {
    const { data, error } = await db
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error || !data) {
        await db.auth.signOut();
        showLogin();
        message(
            "loginMessage",
            "This account is not authorized as an admin.",
            true
        );
        return false;
    }

    return true;
}

async function uploadImage(file, folder) {
    if (!file) return null;

    const extensions = new Map([
        ["image/jpeg", "jpg"], ["image/png", "png"],
        ["image/webp", "webp"], ["image/avif", "avif"]
    ]);
    const safeExtension = extensions.get(file.type);
    if (!safeExtension || !file.size || file.size > 5 * 1024 * 1024) {
        throw new Error("Choose a JPG, PNG, WebP or AVIF image up to 5 MB.");
    }
    const preview = new Image();
    const url = URL.createObjectURL(file);
    try {
        preview.src = url;
        await preview.decode();
    } catch {
        throw new Error("This image could not be opened.");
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
        const slug = id ? existing?.slug : $("categoryNameEn").value.trim().toLowerCase()
            .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        if (!slug) throw new Error("Enter an English name using letters or numbers.");
        if (window.adminCategories.some(row => row.slug === slug && String(row.id) !== id)) {
            throw new Error("This category already exists. Please use a different name.");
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
        message("categoryMessage", error.message, true);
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
        message("varietyMessage", error.message, true);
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

            window.scrollTo({ top: 0, behavior: "smooth" });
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

            window.scrollTo({ top: 0, behavior: "smooth" });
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
        alert(error.message);
    }
});


// LOGIN

$("loginForm").addEventListener("submit", async event => {
    event.preventDefault();

    message("loginMessage", "Signing in...");

    try {
        const { data, error } = await db.auth.signInWithPassword({
            email: $("loginEmail").value.trim(),
            password: $("loginPassword").value
        });

        $("loginPassword").value = "";
        if (error) throw new Error("Sign-in failed. Check your details and try again.");

        const authorized = await checkAdmin(data.user);
        if (!authorized) return;

        showDashboard();
        await refreshDashboard();

    } catch (error) {
        message("loginMessage", error.message, true);
    }
});


// LOGOUT

logoutBtn.addEventListener("click", async () => {
    showLogin();
    try {
        await db.auth.signOut({ scope: "local" });
    } finally {
        location.reload();
    }
});


// Always show the login form when the admin page is opened.
// The user must explicitly submit the login form to enter the dashboard.
showLogin();

