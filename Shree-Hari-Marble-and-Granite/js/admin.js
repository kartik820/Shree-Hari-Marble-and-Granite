const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");
const logoutBtn = document.getElementById("logoutBtn");

const $ = id => document.getElementById(id);

let adminLanguage="en";try{if(localStorage.getItem("shAdminLanguage")==="gu")adminLanguage="gu"}catch{}
const adminWords={
    "Review after 90 days": "90 દિવસ પછી સમીક્ષા",
    "Review enquiries closed at least 90 days ago. Nothing is deleted automatically.": "પૂર્ણ થયાને 90 દિવસ થયા હોય એવી પૂછપરછ તપાસો. કોઈ માહિતી આપમેળે કાઢવામાં આવતી નથી.",
    "Session expired. Sign in again.": "લૉગિનનો સમય પૂરો થયો છે. ફરી લૉગિન કરો.",
    "Use only on a trusted device. You will be signed out after 15 minutes of inactivity.": "વિશ્વસનીય ડિવાઇસ પર જ વાપરો. 15 મિનિટ સુધી કોઈ પ્રવૃત્તિ નહીં થાય તો લૉગઆઉટ થશે.",
    "This password has appeared in a data breach. Choose a different password.": "આ પાસવર્ડ અગાઉ લીક થયેલો છે. બીજો પાસવર્ડ પસંદ કરો.",
    "Password check unavailable. Your password has not changed. Try again later.": "હમણાં પાસવર્ડ ચકાસી શકાતો નથી. તમારો પાસવર્ડ બદલાયો નથી. થોડી વાર પછી ફરી પ્રયાસ કરો.",
    "Change saved. Refresh the product list before editing again.": "ફેરફાર સાચવાઈ ગયો છે. બીજો ફેરફાર કરતાં પહેલાં પ્રોડક્ટની યાદી ફરી લોડ કરો.",
    "Refresh product list": "પ્રોડક્ટની યાદી ફરી લોડ કરો",
    "Use the quotation form to print an estimate.": "અંદાજિત ભાવ છાપવા માટે ક્વોટેશન ફોર્મ વાપરો.",
    "The material or quantity changed. Original measurements will be omitted.": "મટિરિયલ કે જથ્થો બદલાયો છે. જૂનું માપ ક્વોટેશનમાં છપાશે નહીં.",
    "View website ↗": "વેબસાઇટ જુઓ",
    "Logout": "લોગઆઉટ",
    "CATALOGUE ADMIN": "કેટલોગ એડમિન",
    "Admin login": "એડમિન લૉગિન",
    "Sign in to manage your products and photos.": "તમારા પ્રોડક્ટ અને ફોટા મેનેજ કરવા લૉગિન કરો.",
    "Email address": "ઈમેલ સરનામું",
    "Password": "પાસવર્ડ",
    "Show": "બતાવો",
    "Hide": "છુપાવો",
    "Remember me": "મને યાદ રાખો",
    "Forgot password?": "પાસવર્ડ ભૂલી ગયા?",
    "Only use this on a device you trust.": "માત્ર વિશ્વસનીય ડિવાઇસ પર આ વિકલ્પ વાપરો.",
    "Reset code · ઈમેલમાં આવેલો કોડ": "રીસેટ કોડ · ઈમેલમાં આવેલો કોડ",
    "Sign in": "લૉગિન કરો",
    "Enter a code I already have": "મારી પાસે કોડ છે",
    "Request a new code": "નવો કોડ મેળવો",
    "Authenticator code": "ઓથેન્ટિકેટર કોડ",
    "Verify and continue": "ચકાસો અને આગળ વધો",
    "New password": "નવો પાસવર્ડ",
    "Confirm new password": "નવો પાસવર્ડ ફરી લખો",
    "Update password": "પાસવર્ડ બદલો",
    "← Back to sign in": "← લૉગિન પર પાછા જાઓ",
    "Connecting…": "જોડાઈ રહ્યું છે…",
    "Enable JavaScript to sign in.": "લૉગિન કરવા JavaScript ચાલુ કરો.",
    "Two-step verification": "બે-પગલાની ચકાસણી",
    "Set up authenticator": "ઓથેન્ટિકેટર સેટ કરો",
    "In your authenticator app, add a time-based key for Shree Hari. Keep the key private. You will need the app to sign in and reset your password.": "ઓથેન્ટિકેટર એપમાં શ્રી હરિ માટે સમય આધારિત કી ઉમેરો. કી ખાનગી રાખો. લૉગિન અને પાસવર્ડ રીસેટ માટે એપની જરૂર પડશે.",
    "Enter the app’s six-digit code": "એપનો છ અંકનો કોડ લખો",
    "Enable two-step verification": "બે-પગલાની ચકાસણી ચાલુ કરો",
    "Cancel": "રદ કરો",
    "Dashboard": "ડેશબોર્ડ",
    "Manage your public product catalogue.": "તમારો જાહેર પ્રોડક્ટ કેટલોગ મેનેજ કરો.",
    "Authorized Admin": "અધિકૃત એડમિન",
    "Customer Enquiries": "ગ્રાહકોની પૂછપરછ",
    "Load enquiries": "પૂછપરછ લોડ કરો",
    "Create quotation": "ભાવપત્રક બનાવો",
    "Professional quotation": "પ્રોફેશનલ ભાવપત્રક",
    "Enter confirmed prices. This is an estimate, not a tax invoice.": "ખાતરી કરેલા ભાવ લખો. આ અંદાજ છે, ટેક્સ ઇન્વૉઇસ નથી.",
    "Customer name": "ગ્રાહકનું નામ",
    "Phone number": "મોબાઇલ નંબર",
    "Material": "મટિરિયલ",
    "Quantity / square feet": "જથ્થો / ચો. ફૂટ",
    "Rate per unit (INR)": "એકમ દીઠ ભાવ (₹)",
    "Notes / terms (optional)": "નોંધ / શરતો (વૈકલ્પિક)",
    "Print / Save PDF": "પ્રિન્ટ / PDF સાચવો",
    "Close": "બંધ કરો",
    "Product Categories": "પ્રોડક્ટ કેટેગરી",
    "Category Name (English)": "કેટેગરી નામ (અંગ્રેજી)",
    "Category Name (Gujarati)": "કેટેગરી નામ (ગુજરાતી)",
    "Description (English)": "વર્ણન (અંગ્રેજી)",
    "Description (Gujarati)": "વર્ણન (ગુજરાતી)",
    "Category Photo · JPG, PNG, WebP or AVIF up to 5 MB": "કેટેગરી ફોટો · JPG, PNG, WebP અથવા AVIF 5 MB સુધી",
    "Additional photos (up to 4)": "વધારાના ફોટા (4 સુધી)",
    "Replace or remove existing additional photos": "જૂના વધારાના ફોટા બદલો અથવા કાઢો",
    "Save Category": "કેટેગરી સાચવો",
    "Clear": "સાફ કરો",
    "Existing Categories": "હાલની કેટેગરી",
    "Product Varieties": "પ્રોડક્ટ વેરાયટી",
    "Select Category": "કેટેગરી પસંદ કરો",
    "Variety Name (English)": "વેરાયટી નામ (અંગ્રેજી)",
    "Variety Name (Gujarati)": "વેરાયટી નામ (ગુજરાતી)",
    "Colour": "રંગ",
    "Size": "માપ",
    "Thickness": "જાડાઈ",
    "Finish": "ફિનિશ",
    "Variety Photo · JPG, PNG, WebP or AVIF up to 5 MB": "વેરાયટી ફોટો · JPG, PNG, WebP અથવા AVIF 5 MB સુધી",
    "Save Variety": "વેરાયટી સાચવો",
    "Existing Varieties": "હાલની વેરાયટી",
    "Edit": "સુધારો",
    "Delete": "કાઢો",
    "Additional photos saved": "સાચવેલા વધારાના ફોટા",
    "Estimated total": "અંદાજિત કુલ",
    "Quotation": "ભાવપત્રક",
    "Status": "સ્થિતિ",
    "new": "નવી",
    "contacted": "સંપર્ક થયો",
    "closed": "પૂર્ણ",
    "Enquiries loaded": "પૂછપરછ લોડ થઈ",
    "No enquiries yet.": "હજુ કોઈ પૂછપરછ નથી.",
    "Could not load enquiries.": "પૂછપરછ લોડ થઈ શકી નથી.",
    "Permanently delete this enquiry?": "આ પૂછપરછ કાયમી કાઢી નાખવી છે?",
    "This is an estimate, not a tax invoice. Confirm availability and final terms with the factory.": "આ અંદાજ છે, ટેક્સ ઇન્વૉઇસ નથી. ઉપલબ્ધતા અને અંતિમ શરતોની ફેક્ટરી સાથે ખાતરી કરો.",
    "Category saved successfully.": "કેટેગરી સફળતાપૂર્વક સાચવાઈ.",
    "Variety saved successfully.": "વેરાયટી સફળતાપૂર્વક સાચવાઈ.",
    "Choose a valid, single-frame photo under 32 megapixels.": "32 મેગાપિક્સેલથી ઓછો માન્ય ફોટો પસંદ કરો.",
    "Too many edits. Wait a minute and try again.": "ઘણા ફેરફારો થયા. એક મિનિટ પછી પ્રયાસ કરો.",
    "This item already exists.": "આ આઇટમ પહેલેથી છે.",
    "Could not save this change. Check your connection and admin access.": "ફેરફાર સાચવી શક્યા નહીં. કનેક્શન અને એડમિન ઍક્સેસ તપાસો.",
    "Enter an English name.": "અંગ્રેજીમાં નામ લખો.",
    "Choose a JPG, PNG, WebP or AVIF image up to 5 MB.": "5 MB સુધી JPG, PNG, WebP અથવા AVIF ફોટો પસંદ કરો.",
    "Resize this photo before uploading.": "અપલોડ પહેલાં ફોટાનું માપ ઘટાડો.",
    "Choose at most four additional photos; remove existing photos first if needed.": "વધુમાં વધુ ચાર વધારાના ફોટા પસંદ કરો. જરૂર પડે તો જૂના ફોટા દૂર કરો.",
    "Enter an English name using letters or numbers.": "અંગ્રેજી અક્ષરો અથવા આંકડામાં નામ લખો.",
    "This category already exists. Please use a different name.": "આ કેટેગરી પહેલેથી છે. બીજું નામ વાપરો.",
    "Delete this category and all its varieties?": "કેટેગરી અને તેની બધી વેરાયટી કાઢવી છે?",
    "Delete this variety?": "આ વેરાયટી કાઢવી છે?",
    "Enter your admin email to receive a one-time code.": "એક વખતનો કોડ મેળવવા એડમિન ઈમેલ લખો.",
    "Enter reset code": "રીસેટ કોડ લખો",
    "Use your admin email and the code from the newest message. Never share the code.": "એડમિન ઈમેલ અને નવા મેસેજનો કોડ વાપરો. કોડ શેર કરશો નહીં.",
    "Enter the six-digit code from your authenticator app.": "ઓથેન્ટિકેટર એપનો છ અંકનો કોડ લખો.",
    "Choose a new password": "નવો પાસવર્ડ પસંદ કરો",
    "Use at least 12 characters. Choose a password you do not use anywhere else.": "ઓછામાં ઓછા 12 અક્ષરનો બીજે ન વાપરેલો પાસવર્ડ પસંદ કરો.",
    "Send reset code": "રીસેટ કોડ મોકલો",
    "Verify code": "કોડ ચકાસો",
    "Authenticator enabled.": "ઓથેન્ટિકેટર ચાલુ છે.",
    "Add a second sign-in step. Set it up within 10 minutes of a fresh password sign-in.": "બીજા લૉગિન પગલાને ચાલુ કરો. નવા પાસવર્ડ લૉગિન પછી 10 મિનિટમાં સેટ કરો.",
    "Sign out and sign in again with your password to start setup.": "સેટઅપ માટે લૉગઆઉટ કરીને પાસવર્ડથી ફરી લૉગિન કરો.",
    "Could not verify. Check the current app code and try again.": "કોડ ચકાસી શક્યા નહીં. એપનો હાલનો કોડ તપાસો.",
    "Cookies cleared on this device. Server sign-out could not be confirmed. Close all admin tabs and contact the owner if needed.": "આ ડિવાઇસની cookies સાફ થઈ. સર્વર લૉગઆઉટની ખાતરી નથી. એડમિન ટૅબ બંધ કરો.",
    "Sign-out failed. Check your connection and try again.": "લૉગઆઉટ થયું નહીં. કનેક્શન તપાસીને ફરી પ્રયાસ કરો.",
    "Too many attempts. Wait before trying again.": "ઘણા પ્રયાસો થયા. થોડો સમય રાહ જુઓ.",
    "Service unavailable. Try again shortly.": "સેવા ઉપલબ્ધ નથી. થોડી વાર પછી ફરી પ્રયાસ કરો.",
    "Requesting a code…": "કોડ મંગાવી રહ્યા છીએ…",
    "Check your inbox and spam folder for the latest reset code.": "નવા કોડ માટે ઇનબોક્સ અને સ્પામ તપાસો.",
    "Verifying code…": "કોડ ચકાસી રહ્યા છીએ…",
    "Checking access…": "ઍક્સેસ ચકાસી રહ્યા છીએ…",
    "Check your email, password and admin access.": "ઈમેલ, પાસવર્ડ અને એડમિન ઍક્સેસ તપાસો.",
    "Unable to request a code. Try again later.": "કોડ મંગાવી શક્યા નહીં. પછી પ્રયાસ કરો.",
    "Check your email and the newest code.": "ઈમેલ અને સૌથી નવો કોડ તપાસો.",
    "Check your authenticator code or sign in again.": "ઓથેન્ટિકેટર કોડ તપાસો અથવા ફરી લૉગિન કરો.",
    "Enter matching passwords of at least 12 characters and at most 72 bytes.": "સરખા પાસવર્ડ લખો: ઓછામાં ઓછા 12 અક્ષર અને મહત્તમ 72 બાઇટ.",
    "Password updated. Sign in with your new password.": "પાસવર્ડ બદલાઈ ગયો. નવા પાસવર્ડથી લૉગિન કરો.",
    "Password updated. Other sessions might still be active.": "પાસવર્ડ બદલાઈ ગયો. અન્ય સેશન ચાલુ હોઈ શકે છે.",
    "Choose a less predictable password. Try several unrelated words.": "આ પાસવર્ડ સહેલાઈથી ધારી શકાય છે. એકબીજા સાથે સંબંધ ન હોય એવા કેટલાક શબ્દો ભેગા કરીને નવો પાસવર્ડ બનાવો.",
    "Choose another password or request a fresh code.": "બીજો પાસવર્ડ પસંદ કરો અથવા નવો કોડ મંગાવો.",
    "Request a new email code to reset your password.": "પાસવર્ડ રીસેટ કરવા નવો ઈમેલ કોડ મંગાવો.",
    "Could not restore your session. Please sign in.": "સેશન ફરી શરૂ કરી શક્યા નહીં. લૉગિન કરો.",
    "Name, phone or material": "નામ, ફોન અથવા મટિરિયલ",
    "All statuses": "બધી સ્થિતિ",
    "Search enquiries": "પૂછપરછ શોધો",
    "Previous": "પાછળ",
    "Next": "આગળ",
    "Page": "પાનું",
    "No matching enquiries.": "મેળ ખાતી પૂછપરછ મળી નથી.",
    "Loading enquiries…": "પૂછપરછ લોડ થઈ રહી છે…",
    "Pieces": "નંગ",
    "ft": "ફૂટ",
    "sq ft": "ચો. ફૂટ",
    "Admin Dashboard": "એડમિન ડેશબોર્ડ",
    "Measurements": "માપ",
    "Loading…": "લોડ થઈ રહ્યું છે…"
};
const englishWords=Object.fromEntries(Object.entries(adminWords).map(([en,gu])=>[gu,en]));
function tr(value){return adminLanguage==="gu"?(adminWords[value]||value):(englishWords[value]||value)}
function applyAdminLanguage(){
    if(document.documentElement)document.documentElement.lang=adminLanguage;
    document.querySelectorAll("[data-admin-text]").forEach(e=>e.textContent=tr(e.dataset.adminText));
    ["authTitle","authHint","submitLogin","loginMessage","securityStatus","categoryMessage","varietyMessage","enquiriesMessage"].forEach(id=>{const e=$(id);if(e?.textContent)e.textContent=tr(e.textContent)});
    document.querySelectorAll("[data-reveal]").forEach(b=>{b.textContent=tr(b.textContent)});
    document.querySelectorAll(".record-actions button").forEach(b=>{b.textContent=tr(b.textContent)});
    $("adminLanguage").textContent=adminLanguage==="gu"?"English":"ગુજરાતી";
    $("adminLanguage").lang=adminLanguage==="gu"?"en":"gu";
    document.body.setAttribute?.("data-print-hint",tr("Use the quotation form to print an estimate."));
    document.title=tr("Admin Dashboard")+" | Shree Hari Marble and Granite";
    if (window.adminCategories) renderCategories(window.adminCategories);
    if (window.adminVarieties) renderVarieties(window.adminVarieties);
    for(const prefix of ["category","variety"]){
        const count=$(prefix+"ExtraCount");
        if (count.dataset.count!==undefined) count.textContent=tr("Additional photos saved")+": "+count.dataset.count;
    }
}
$("adminLanguage").onclick=()=>{adminLanguage=adminLanguage==="gu"?"en":"gu";try{localStorage.setItem("shAdminLanguage",adminLanguage)}catch{}applyAdminLanguage();if(enquiryLoaded)renderEnquiries();if($("quotationDialog").open)quoteTotal();};
function message(id, text, error = false) {
    const el = $(id);
    el.textContent = tr(text);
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

// Server activity is authoritative. Only a trusted interaction in an unlocked
// tab can send a pulse. A background timer alone never extends a session.
const idleLimit=15*60*1000;
let lastInput=0, lastPulse=0, idleTimer, pulseTimer, locked=false;
const sessionTabs=typeof window.BroadcastChannel==='function'?
    new window.BroadcastChannel('shree-hari-dashboard'):null;
function stopClock(){
    if(idleTimer) window.clearTimeout(idleTimer);
    if(pulseTimer) window.clearTimeout(pulseTimer);
    idleTimer=pulseTimer=undefined;
    lastInput=0;
}
function checkDeadline(){
    if(!lastInput || locked)return;
    const left=lastInput+idleLimit-Date.now();
    if(left<=0){ lockDashboard(true); return; }
    if(idleTimer)window.clearTimeout(idleTimer);
    idleTimer=window.setTimeout(checkDeadline,left);
}
function lockDashboard(notify){
    if(locked)return;
    locked=true;
    stopClock();
    if(notify)sessionTabs?.postMessage('locked');
    // Hide the data immediately, even offline or if a request is in flight.
    cancelEnrollment();
    recovery=false;
    screen('login');
    $('loginEmail').value='';
    for (const id of ['quotationForm','categoryForm','varietyForm']) $(id).reset();
    $('enquiryQuery').value='';
    $('loadEnquiries').disabled=false;
    $('enquiriesList').inert=false;
    enquirySearch={query:'',status:''}; enquiryPage=0; enquiryMore=false;
    quoteSource=null;
    document.body.classList?.remove('printing-quotation');
    notice('Session expired. Sign in again.');
    lock(false);
    if(notify)api('logout').catch(()=>{});
}
function pulse(){
    pulseTimer=undefined;
    if(!lastInput || locked || lastInput<=lastPulse)return;
    if(Date.now()>=lastInput+idleLimit){lockDashboard(true);return;}
    lastPulse=Date.now();
    api('activity').catch(err=>{
        if(!locked && (err.status===401||err.status===403))lockDashboard(true);
    });
}
function onInput(event){
    if(!event.isTrusted || !lastInput || locked || document.hidden)return;
    const now=Date.now();
    if(now-lastInput>=idleLimit){lockDashboard(true);return;}
    if(now-lastInput<500)return;
    lastInput=now;
    sessionTabs?.postMessage('input');
    if(!pulseTimer)pulseTimer=window.setTimeout(pulse,Math.max(1000,45000-(now-lastPulse)));
}
function startClock(){
    stopClock();locked=false;
    lastInput=lastPulse=Date.now();
    checkDeadline();
}
for(const type of ['keydown','pointerdown','wheel','input','touchstart']){
    document.addEventListener(type,onInput,{capture:true,passive:true});
}
document.addEventListener('visibilitychange',checkDeadline);
window.addEventListener('focus',checkDeadline);
if(sessionTabs)sessionTabs.onmessage=event=>{
    if(!lastInput)return;
    if(event.data==='locked')lockDashboard(false);
    else if(event.data==='input'){
        if(Date.now()-lastInput>=idleLimit)lockDashboard(false);
        else lastInput=Date.now();
    }
};

function showLogin() {
    stopClock();
    if (typeof enquiryRows !== "undefined") { enquiryRows=[]; enquiryLoaded=false; enquiryRevision++;
        $("enquirySearch").reset(); $("enquiryPages").hidden=true; $("reviewHint").hidden=true;
        $("enquiriesMessage").textContent=""; $("enquiriesList").innerHTML=""; if($("quotationDialog").open)$("quotationDialog").close(); $("printQuotation").hidden=true; $("printQuotation").innerHTML=""; }
    loginSection.hidden = false;
    dashboardSection.hidden = true;
    logoutBtn.hidden = true;
}

function showDashboard() {
    startClock();
    loginSection.hidden = true;
    dashboardSection.hidden = false;
    logoutBtn.hidden = false;
}

// Queue requests so simultaneous operations do not rotate a refresh token twice.
let pending = Promise.resolve();
function api(action, payload = {}, file) {
    const run = async () => {
        if (locked && !['login','status','recover','otp','mfa','logout'].includes(action))
            throw Object.assign(new Error("Session locked"),{status:401});
        const headers = {"X-SH-Admin":"1","Content-Type":file?"application/octet-stream":"application/json"};
        if (file) headers["X-Folder"]=payload.table;
        const response = await fetch("/api/admin", {
            method:"POST", credentials:"same-origin", cache:"no-store", redirect:"error", headers,
            body:file || JSON.stringify({action,...payload})
        });
        const result = await response.json();
        if (!response.ok) {
            if ((response.status===401 || response.status===403) && !dashboardSection.hidden) lockDashboard(true);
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

async function extraPhotos(prefix,folder,existing) {
    const prior=$(prefix+"ClearExtras").checked?[]:(Array.isArray(existing?.additional_images)?existing.additional_images:[]);
    const files=[...($(prefix+"Extras").files||[])];
    if(prior.length+files.length>4)throw new FormError("Choose at most four additional photos; remove existing photos first if needed.");
    const paths=[...prior];
    for(const file of files)paths.push(await uploadImage(file,folder));
    return paths;
}
function extraCount(prefix,existing){
    $(prefix+"Image").value="";
    $(prefix+"ExtraCount").dataset.count=String(existing?.additional_images?.length||0);
    $(prefix+"ExtraCount").textContent=tr("Additional photos saved")+": "+(existing?.additional_images?.length||0);
    $(prefix+"Extras").value="";$(prefix+"ClearExtras").checked=false;
}
async function getImagePath(file, folder, oldPath) {
    return file ? await uploadImage(file, folder) : oldPath || null;
}


// LOAD CATEGORIES

async function loadCategories() {
    const {rows:data} = await api("list",{table:"categories"});
    window.adminCategories = data;
    renderCategories(data);
}
function adminName(row){
    return adminLanguage==="gu"?(row.name_gu||row.name_en):row.name_en;
}
function renderCategories(data) {
    const list = $("categoryList");
    const select = $("varietyCategory");

    list.innerHTML = "";
    const previous=select.value;
    select.innerHTML = '<option value="">'+tr('Select Category')+'</option>';

    data.forEach(category => {
        const option = document.createElement("option");
        option.value = category.id;
        option.textContent = adminLanguage==="gu"?(category.name_gu||category.name_en):category.name_en;
        select.appendChild(option);

        const item = document.createElement("div");
        item.className = "record";

        item.innerHTML = `
            <div class="record-info">
                <strong>${escapeHTML(adminName(category))}</strong>
                <small>${escapeHTML(adminLanguage==="gu" ? (category.name_gu ? category.name_en : "") : category.name_gu || "")}</small>
            </div>
            <div class="record-actions">
                <button class="edit-btn" data-edit-category="${escapeHTML(category.id)}">${tr("Edit")}</button>
                <button class="delete-btn" data-delete-category="${escapeHTML(category.id)}">${tr("Delete")}</button>
            </div>
        `;

        list.appendChild(item);
    });

    if (data.some(row=>String(row.id)===previous)) select.value=previous;
}


// LOAD VARIETIES

async function loadVarieties() {
    const {rows:data} = await api("list",{table:"varieties"});
    window.adminVarieties=data;
    renderVarieties(data);
}
function renderVarieties(data){
    const list = $("varietyList");
    list.innerHTML = "";

    data.forEach(variety => {
        const parent=window.adminCategories?.find(c=>String(c.id)===String(variety.category_id));
        const item = document.createElement("div");
        item.className = "record";

        item.innerHTML = `
            <div class="record-info">
                <strong>${escapeHTML(adminName(variety))}</strong>
                <small>${escapeHTML(parent ? adminName(parent) : variety.categories?.name_en || "")}</small>
            </div>
            <div class="record-actions">
                <button class="edit-btn" data-edit-variety="${escapeHTML(variety.id)}">${tr("Edit")}</button>
                <button class="delete-btn" data-delete-variety="${escapeHTML(variety.id)}">${tr("Delete")}</button>
            </div>
        `;

        list.appendChild(item);
    });

}


async function refreshDashboard() {
    await loadCategories();
    await loadVarieties();
}


// Keep a pending file upload bound to the record that was submitted.
let savingProduct=false, staleProducts=false;
function lockProductEditor(value) {
    savingProduct=value;
    document.querySelector(".dashboard-grid").inert=value || staleProducts;
}
function resetProduct(prefix){
    $(prefix+"Form").reset();
    $(prefix+"Id").value="";
    $(prefix+"Message").textContent="";
    extraCount(prefix);
}
// A failed refresh must not invite resubmission of a change that was already saved.
async function refreshAfterChange(){
    const retry=$("refreshProducts");
    retry.disabled=true;
    try {
        await refreshDashboard();
        staleProducts=false;
    } catch {
        staleProducts=true;
    } finally {
        $("refreshNotice").hidden=!staleProducts;
        retry.disabled=false;
        if(staleProducts)retry.focus();
    }
}
$("refreshProducts").onclick=async()=>{
    if(savingProduct||!staleProducts)return;
    lockProductEditor(true);
    try { await refreshAfterChange(); }
    finally { lockProductEditor(false); }
};
async function removeProduct(prefix,id){
    lockProductEditor(true);
    try {
        const table=prefix==="category"?"categories":"varieties";
        await api("delete",{table,id});
        if($(prefix+"Id").value===id)resetProduct(prefix);
        if(prefix==="category" && window.adminVarieties?.some(row=>
            String(row.id)===$("varietyId").value && String(row.category_id)===id
        ))resetProduct("variety");
        await refreshAfterChange();
    } finally { lockProductEditor(false); }
}

// CATEGORY FORM

$("categoryForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("categoryId").value;
    const existing = window.adminCategories?.find(item => String(item.id) === id);

    if(savingProduct || staleProducts) return;
    lockProductEditor(true);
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
            additional_images: await extraPhotos("category","categories",existing)
        };

        await api(id ? "update" : "insert", {table:"categories",id,record});
        resetProduct("category");
        message("categoryMessage", "Category saved successfully.");
        await refreshAfterChange();

    } catch (error) {
        message("categoryMessage", formMessage(error), true);
    } finally { lockProductEditor(false); }
});

$("resetCategory").addEventListener("click", () => {
    resetProduct("category");
});


// VARIETY FORM

$("varietyForm").addEventListener("submit", async event => {
    event.preventDefault();

    const id = $("varietyId").value;
    const existing = window.adminVarieties?.find(item => String(item.id) === id);

    if(savingProduct || staleProducts) return;
    lockProductEditor(true);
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
            additional_images: await extraPhotos("variety","varieties",existing)
        };

        await api(id ? "update" : "insert", {table:"varieties",id,record});
        resetProduct("variety");
        message("varietyMessage", "Variety saved successfully.");
        await refreshAfterChange();

    } catch (error) {
        message("varietyMessage", formMessage(error), true);
    } finally { lockProductEditor(false); }
});

$("resetVariety").addEventListener("click", () => {
    resetProduct("variety");
});


// EDIT / DELETE BUTTONS

document.addEventListener("click", async event => {
    const button = event.target;
    if(savingProduct || staleProducts)return;

    try {
        if (button.dataset.editCategory) {
            const item = window.adminCategories.find(
                row => String(row.id) === button.dataset.editCategory
            );

            $("categoryForm").reset();
            $("categoryMessage").textContent="";
            $("categoryId").value = item.id;
            $("categoryNameEn").value = item.name_en;
            $("categoryNameGu").value = item.name_gu || "";
            $("categoryDescriptionEn").value = item.description_en || "";
            $("categoryDescriptionGu").value = item.description_gu || "";

            extraCount("category",item);
            $("categoryNameEn").focus();
        }

        if (button.dataset.deleteCategory) {
            if (!confirm(tr("Delete this category and all its varieties?"))) return;

            await removeProduct("category",button.dataset.deleteCategory);
        }

        if (button.dataset.editVariety) {
            const item = window.adminVarieties.find(
                row => String(row.id) === button.dataset.editVariety
            );

            $("varietyForm").reset();
            $("varietyMessage").textContent="";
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

            extraCount("variety",item);
            $("varietyNameEn").focus();
        }

        if (button.dataset.deleteVariety) {
            if (!confirm(tr("Delete this variety?"))) return;

            await removeProduct("variety",button.dataset.deleteVariety);
        }

    } catch (error) {
        alert(tr(formMessage(error)));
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
        b.textContent = tr("Show");
    }
    const [title, hint] = {
        login: ["Admin login", "Sign in to manage your products and photos."],
        request: ["Forgot password?", "Enter your admin email to receive a one-time code."],
        otp: ["Enter reset code", "Use your admin email and the code from the newest message. Never share the code."],
        mfa: ["Two-step verification", "Enter the six-digit code from your authenticator app."],
        change: ["Choose a new password", "Use at least 12 characters. Choose a password you do not use anywhere else."]
    }[next];
    $("authTitle").textContent = tr(title);
    $("authHint").textContent = tr(hint);
    $("submitLogin").textContent = tr(next === "request" ? "Send reset code" : next === "otp" ? "Verify code" : "Sign in");
    notice("");
    lock(busy);
}
for (const b of document.querySelectorAll("[data-reveal]")) {
    b.addEventListener("click", () => {
        const field = $(b.dataset.reveal);
        field.type = field.type === "password" ? "text" : "password";
        b.textContent = tr(field.type === "password" ? "Show" : "Hide");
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
    $("securityStatus").textContent=tr(enabled ? "Authenticator enabled." :
        "Add a second sign-in step. Set it up within 10 minutes of a fresh password sign-in.");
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
        $("securityStatus").textContent=tr("Sign out and sign in again with your password to start setup.");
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
        $("securityStatus").textContent=tr("Could not verify. Check the current app code and try again.");
    } finally { $("setupCode").value=""; busy=false; }
};
async function finish(result) {
    if (result.needsMfa) { screen("mfa"); $("mfaCode").focus(); return; }
    if (!result.signedIn) { screen("login"); return; }
    locked=false;
    if (recovery) { screen("change"); $("newPassword").focus(); return; }
    await refreshDashboard();
    securityState(result.mfa);
    showDashboard();
}
async function leave() {
    if (busy) return;
    stopClock();
    lock(true);
    cancelEnrollment();
    try {
        const result=await api("logout");
        sessionTabs?.postMessage('locked');
        if (result.revoked===false) {
            showLogin();
            alert(tr("Cookies cleared on this device. Server sign-out could not be confirmed. Close all admin tabs and contact the owner if needed."));
        }
        location.replace(location.pathname);
    } catch {
        if(!dashboardSection.hidden)lockDashboard(false);
        alert(tr("Sign-out failed. Check your connection and try again."));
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
        document.querySelector('[data-reveal="loginPassword"]').textContent=tr("Show");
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
    } catch(err) {
        if (err.code==="leakedPassword") notice("This password has appeared in a data breach. Choose a different password.",true);
        else if (err.code==="passwordCheckUnavailable") notice("Password check unavailable. Your password has not changed. Try again later.",true);
        else if (err.code==="weakPassword") notice("Choose a less predictable password. Try several unrelated words.",true);
        else authError(err,"Choose another password or request a fresh code.");
    }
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
// Business tools are behind the same authenticated admin API. No contact info in localStorage.
let enquiryRows=[], enquiryLoaded=false, enquiryRevision=0;
let enquiryPage=0, enquiryMore=false, enquirySearch={query:"",status:""};
let quoteSource=null;
function quoteDetails(){
    const target=$("quoteMeasurements");
    target.hidden=!quoteSource;
    const same=quoteSource && $("quoteMaterial").value.trim()===quoteSource.material &&
        Number($("quoteArea").value)===Number(quoteSource.area_sqft??quoteSource.quantity);
    const details=same ? tr("Measurements")+": "+measurements(quoteSource) : "";
    target.textContent=details || (quoteSource ? tr("The material or quantity changed. Original measurements will be omitted.") : "");
    return details;
}
function quoteTotal(){
    quoteDetails();
    const n=Number($("quoteArea").value),r=$("quoteRate").value===""?NaN:Number($("quoteRate").value);
    $("quoteTotal").textContent=Number.isFinite(n*r)&&n>0&&r>=0?tr("Estimated total")+": "+money(n*r):"";
}
const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n);
function openQuotation(row){
    $("quotationForm").reset();
    $("quoteCustomer").value=row?.customer_name||"";$("quotePhone").value=row?.phone||"";
    $("quoteMaterial").value=row?.material||"";$("quoteArea").value=row?.area_sqft??row?.quantity??"";
    quoteSource=row?.quantity ? {material:row.material,length_ft:row.length_ft,width_ft:row.width_ft,area_sqft:row.area_sqft,quantity:row.quantity} : null;
    quoteTotal();$("quotationDialog").showModal();
}
$("newQuote").onclick=()=>openQuotation();
$("cancelQuotation").onclick=()=>$("quotationDialog").close();
$("quotationDialog").addEventListener("close",()=>{
    if($("quotationDialog").open)return;
    quoteSource=null;
    $("quotationForm").reset();
    $("quoteMeasurements").textContent="";
    $("quoteTotal").textContent="";
});
$("quotationForm").oninput=quoteTotal;
$("quotationForm").onsubmit=event=>{
    event.preventDefault();if(!event.target.reportValidity()||dashboardSection.hidden)return;
    const qty=Number($("quoteArea").value),rate=Number($("quoteRate").value);
    if(!Number.isFinite(qty*rate)||qty<=0||rate<0||!$("quoteCustomer").value.trim()||!$("quoteMaterial").value.trim())return;
    const val=id=>escapeHTML($(id).value.trim());
    $("printQuotation").innerHTML=`
      <div class="quote-letterhead"><img src="images/logo-display.webp" width="60" alt=""><div><h1>Shree Hari Marble and Granite</h1><p>Turkha Road, Botad, Gujarat · +91 99248 89521</p></div></div>
      <h2 id="printTitle">${escapeHTML(tr("Quotation"))}</h2><p>${escapeHTML(new Date().toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"}))}</p>
      <p><strong>${escapeHTML(tr("Customer name"))}:</strong> ${val("quoteCustomer")} · ${val("quotePhone")}</p>
      <table><thead><tr><th>${escapeHTML(tr("Material"))}</th><th>${escapeHTML(tr("Quantity / square feet"))}</th><th>${escapeHTML(tr("Rate per unit (INR)"))}</th><th>${escapeHTML(tr("Estimated total"))}</th></tr></thead><tbody><tr><td>${val("quoteMaterial")}</td><td>${qty}</td><td>${money(rate)}</td><td>${money(qty*rate)}</td></tr></tbody></table>
      <h2>${escapeHTML(tr("Estimated total"))}: ${money(qty*rate)}</h2><p class="quote-terms">${escapeHTML([quoteDetails(),$("quoteTerms").value.trim()].filter(Boolean).join("\n"))}</p><p>${escapeHTML(tr("This is an estimate, not a tax invoice. Confirm availability and final terms with the factory."))}</p>`;
    $("quotationDialog").close();
    document.body.classList.add("printing-quotation");$("printQuotation").hidden=false;
    window.print();
};
window.addEventListener("afterprint",()=>{document.body.classList.remove("printing-quotation");$("printQuotation").hidden=true;$("printQuotation").replaceChildren();});
function measurements(r){
    const details=[];
    if(r.length_ft!=null&&r.width_ft!=null) details.push(r.length_ft+" × "+r.width_ft+" "+tr("ft"));
    if(r.quantity!=null) details.push(tr("Pieces")+": "+r.quantity);
    if(r.area_sqft!=null) details.push(r.area_sqft+" "+tr("sq ft"));
    return details.join(" · ");
}
function renderEnquiries(){
    const list=$("enquiriesList");
    list.innerHTML=enquiryRows.map(r=>`<article class="enquiry-record"><div><strong>${escapeHTML(r.customer_name)}</strong> · ${escapeHTML(r.phone)}
    <p>${escapeHTML(r.material)}${measurements(r)?" · "+escapeHTML(measurements(r)):""}</p><p>${escapeHTML(r.notes||"")}</p><small>${escapeHTML(new Date(r.created_at).toLocaleString(adminLanguage==="gu"?"gu-IN":"en-IN",{timeZone:"Asia/Kolkata"}))}</small></div>
    <div class="enquiry-actions"><label>${escapeHTML(tr("Status"))}<select data-enquiry-status="${escapeHTML(r.id)}">${["new","contacted","closed"].map(v=>`<option value="${v}" ${r.status===v?"selected":""}>${escapeHTML(tr(v))}</option>`).join("")}</select></label>
    <button type="button" class="secondary-btn" data-enquiry-quote="${escapeHTML(r.id)}">${escapeHTML(tr("Create quotation"))}</button>
    <button type="button" class="delete-btn" data-enquiry-delete="${escapeHTML(r.id)}">${escapeHTML(tr("Delete"))}</button></div></article>`).join("");
    const filtered=enquirySearch.status||enquirySearch.query;
    message("enquiriesMessage",enquiryRows.length?tr("Enquiries loaded")+": "+enquiryRows.length:tr(filtered?"No matching enquiries.":"No enquiries yet."));
    $("enquiryPages").hidden=!enquiryPage&&!enquiryMore;
    $("enquiryPage").textContent=tr("Page")+" "+(enquiryPage+1);
    $("enquiryPrev").disabled=enquiryPage===0;
    $("enquiryNext").disabled=!enquiryMore;
}
async function loadEnquiries(page=enquiryPage,filter=enquirySearch){
    if(dashboardSection.hidden)return;
    const revision=++enquiryRevision;
    $("loadEnquiries").disabled=true;
    $("enquiryPages").hidden=true;
    $("reviewHint").hidden=filter.status!=="review";
    $("enquiriesList").inert=true;
    message("enquiriesMessage","Loading enquiries…");
    try{
        const result=await api("enquiryList",{page,...filter});
        if(revision!==enquiryRevision||dashboardSection.hidden)return;
        if(!Array.isArray(result.rows))throw new Error();
        if(page>0&&!result.rows.length)return loadEnquiries(page-1,filter);
        enquiryRows=result.rows;
        enquiryPage=page;
        enquiryMore=!!result.hasMore;
        enquirySearch=filter;
        enquiryLoaded=true;
        renderEnquiries();
    }catch{
        if(revision!==enquiryRevision)return;
        enquiryLoaded=false;enquiryRows=[];
        $("enquiriesList").innerHTML="";
        message("enquiriesMessage","Could not load enquiries.",true);
    }finally{
        if(revision===enquiryRevision){
            $("enquiriesList").inert=false;
            $("loadEnquiries").disabled=false;
        }
    }
}
function searchEnquiries(){
    return loadEnquiries(0,{query:$("enquiryQuery").value.trim(),status:$("enquiryFilter").value});
}
$("enquirySearch").onsubmit=event=>{event.preventDefault();searchEnquiries()};
$("enquiryFilter").onchange=searchEnquiries;
$("resetEnquiries").onclick=()=>{$("enquirySearch").reset();searchEnquiries()};
$("enquiryPrev").onclick=()=>{if(enquiryPage>0)loadEnquiries(enquiryPage-1)};
$("enquiryNext").onclick=()=>{if(enquiryMore)loadEnquiries(enquiryPage+1)};
$("enquiriesList").addEventListener("change",async event=>{
    const e=event.target,id=e.dataset.enquiryStatus;if(!id)return;e.disabled=true;
    try{await api("enquiryStatus",{id,status:e.value});await loadEnquiries();}
    catch{renderEnquiries();message("enquiriesMessage","Could not save this change. Check your connection and admin access.",true);}
    finally{e.disabled=false;}
});
$("enquiriesList").addEventListener("click",async event=>{
    const b=event.target,id=b.dataset.enquiryQuote||b.dataset.enquiryDelete;
    const row=enquiryRows.find(r=>r.id===id);if(!row)return;
    if(b.dataset.enquiryQuote){openQuotation(row);return;}
    if(!confirm(tr("Permanently delete this enquiry?")))return;
    b.disabled=true;try{await api("enquiryDelete",{id});await loadEnquiries();}catch{message("enquiriesMessage","Could not save this change. Check your connection and admin access.",true);}finally{b.disabled=false;}
});
applyAdminLanguage();
startAdmin();
