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

// Bundle only the pinned, framework-independent browser module. The site uses
// plain JavaScript, so supply the production build constant at build time.
const browserModule = path.join(path.dirname(require.resolve('botid/client/core')), 'index.mjs');
const client = fs.readFileSync(browserModule, 'utf8')
    .replaceAll('process.env.NODE_ENV', JSON.stringify('production'));
fs.writeFileSync('dist/js/enquiry-guard.js', client);

// Use the emblem above the wordmark so it stays legible in small search icons.
const sharp = require('sharp');
async function writeIcons() {
    const source = sharp('images/logo.png');
    const { width, height } = await source.metadata();
    const emblem = source.extract({
        top: 0, left: Math.round(width * 0.14),
        width: Math.round(width * 0.74), height: Math.round(height * 0.69)
    });
    for (const size of [96, 192]) {
        const pad = size / 16;
        const inner = size - 2 * pad;
        const background = '#10100e';
        await emblem.clone()
            .resize(inner, inner, { fit: 'contain', background })
            .extend({ top: pad, bottom: pad, left: pad, right: pad, background })
            .png().toFile(path.join('dist', 'favicon-' + size + '.png'));
    }
}
async function writeOptimizedImages() {
    // Retain the original PNG URLs for social previews and structured data.
    // Only the storefront requests these visually equivalent WebP variants.
    for (const width of [640, 1200, 1672]) {
        await sharp('images/hero-showroom.png').resize({width, withoutEnlargement:true})
            .webp({quality:80, effort:6}).toFile(path.join('dist','images',`hero-${width}.webp`));
    }
    await sharp('images/logo.png').resize({width:192, withoutEnlargement:true})
        .webp({quality:90, effort:6}).toFile(path.join('dist','images','logo-display.webp'));
}
// Present the existing catalogue textures with a tight, consistent 4:3 framing.
// Only generated browser assets are cropped; original source photos remain untouched.
async function frameCataloguePhotos() {
    const names = ['all-granite.webp','artificial-marble.webp','chirai-polish.webp',
        'granite.webp','green-marble.webp','kota-stone.webp','marble.webp','rajsaman-marble.webp'];
    for (const name of names) {
        const input = sharp(path.join('images', name));
        const { width, height } = await input.metadata();
        const framedWidth = Math.floor(width * 0.92);
        const framedHeight = Math.floor(height * 0.92);
        const photo = input.extract({ left: 0, top: 0, width: framedWidth, height: framedHeight });
        await photo.clone().webp({ quality: 91, effort: 6 }).toFile(path.join('dist','images',name));
        for (const width of [200, 400, 660, 840]) {
            const file = name.replace('.webp', '-' + width + '.webp');
            await photo.clone().resize({width, withoutEnlargement:true})
                .webp({quality: 79, effort: 5}).toFile(path.join('dist', 'images', file));
        }
    }
}
Promise.all([writeIcons(), writeOptimizedImages(), frameCataloguePhotos()]).catch(error => {
    console.error('Image build failed:', error.message);
    process.exitCode = 1;
});

