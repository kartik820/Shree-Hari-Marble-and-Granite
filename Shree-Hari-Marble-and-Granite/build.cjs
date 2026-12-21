// Only these browser assets go to the static deployment. Vercel handles api/ separately.
const fs = require('node:fs');
const path = require('node:path');
const files = [
  "admin.html",
  "css/admin.css",
  "css/style.css",
  "googleeb486234d04c750d.html",
  "images/all-granite.webp",
  "images/artificial-marble.webp",
  "images/chirai-polish.webp",
  "images/granite.webp",
  "images/green-marble.webp",
  "images/hero-showroom.png",
  "images/kota-stone.webp",
  "images/logo.png",
  "images/marble.webp",
  "images/rajsaman-marble.webp",
  "index.html",
  "js/admin.js",
  "js/script.js",
  "js/supabase.js",
  "robots.txt",
  "sitemap.xml",
  "privacy.html",
  "css/privacy.css",
  "marble-botad.html",
  "granite-botad.html",
  "kota-stone-botad.html",
  "css/guides.css"
];
for (const file of files) {
    const destination = path.join('dist',file);
    fs.mkdirSync(path.dirname(destination),{recursive:true});
    fs.copyFileSync(file,destination);
}
