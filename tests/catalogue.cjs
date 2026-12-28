process.chdir(require('node:path').resolve(__dirname,'../Shree-Hari-Marble-and-Granite'))
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const elements={},el=id=>elements[id]??={id,validity:{valid:true},options:[],dataset:{},classList:{toggle(){}},setAttribute(){},addEventListener(k,fn){this[k]=fn},add(o){this.options.push(o)},replaceChildren(){this.options=[]},querySelectorAll:()=>[],children:[],value:'',href:"https://shreeharimarbleandgranite.vercel.app/"}
const cats=[{id:2,slug:'granite',name_en:'Granite',name_gu:'ગ્રેનાઇટ'},{id:7,slug:'new',name_en:'Sample & Stone'}]
const vars=[{id:3,category_id:2,name_en:'Granite Collection',name_gu:'ગ્રેનાઇટ કલેક્શન',size:'All Sizes',colour:'Black, White & Premium Colours'}]
const ctx=vm.createContext({document:{getElementById:el,addEventListener(){},querySelector:el,querySelectorAll:()=>[],documentElement:{}},localStorage:{getItem(){},setItem(){}},fetch:async()=>({ok:true,json:async()=>({categories:cats,varieties:vars})}),window:{addEventListener(){}},location:{hash:''},Option:class{constructor(t,v){this.value=v}},console,URL})
vm.runInContext(fs.readFileSync('js/script.js','utf8'),ctx)
setImmediate(()=>{
const html=()=>el('.products-grid').innerHTML
assert(html().includes('Sample &amp; Stone'));assert(!html().includes('id="p-marble"'))
assert(html().includes('id="v-3"'))
el('.products-grid').querySelectorAll=sel=>sel.includes('details')?[el('v-3')]:[]
ctx.setLanguage('gu');assert(el('v-3').open);assert(html().includes('બધી સાઇઝ'));assert(!html().includes('Black, White'))
el('len').valueAsNumber=10;el('wid').valueAsNumber=12;el('qty').valueAsNumber=2;ctx.calculate();assert(el('area').textContent.startsWith('240'))
for(let [,k] of fs.readFileSync('index.html','utf8').matchAll(/data-i18n="([^"]+)"/g))assert(ctx.getText(k),k)
const granite=el('p-granite'),other=el('p-new');
granite.querySelectorAll=()=>[el('v-3')];
el('.products-grid').children=[granite,other];
granite.open=false;
el('findStone').value='collection';ctx.filterCards();
assert(granite.open && !granite.hidden && !el('v-3').hidden && other.hidden);
ctx.resetFilters();
assert(!granite.open && !other.hidden);
granite.open=true;
ctx.setLanguage('en');
el('findStone').value='બધી સાઇઝ';ctx.filterCards();
assert(!granite.hidden && !el('v-3').hidden && other.hidden);
ctx.resetFilters();
assert(granite.open);
console.log('Verified matching varieties, restored selections, Gujarati terms in English');
console.log('Verified catalogue, new/deleted categories, translation, selection and area')
})
const sample = {id:9,slug:'sample',name_en:'A < B & "C"',description_en:'<example>test</example>'}
const card = ctx.renderCategory(sample,0)
assert(card.includes('A &lt; B &amp; &quot;C&quot;'))
assert(!card.includes('<example>'))
assert.equal(ctx.getStorageImageURL('invalid/path'), '')
assert.equal(vm.runInContext("morePhotos({additional_images:['categories/40e3a537-6cf0-4d02-87c5-42242060ac9c.webp','https://example.org/a']}).length",ctx),1)
assert(card.includes('data-action="compare"'))
assert.equal(ctx.getText('compare'),'Compare products')
assert(ctx.getText('offlineNotice'))
assert.match(ctx.imageHTML(null,'images/marble.webp','Marble','product-image'),/marble-400.webp 400w/)
assert.match(ctx.imageHTML(null,'images/marble.webp','Marble','variety-image'),/sizes="88px"/)
assert(!ctx.imageHTML('categories/40e3a537-6cf0-4d02-87c5-42242060ac9c.webp','images/marble.webp','Marble','product-image').includes('srcset='))
