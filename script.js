(async function(){
let products=window.ELYBOND_PRODUCTS || [];
try {
  const cfg=window.ELYBOND_SUPABASE;
  if(cfg && cfg.url.startsWith("https://") && cfg.anonKey && !cfg.anonKey.startsWith("YOUR_")){
    const response=await fetch(cfg.url + "/rest/v1/products?select=*&published=eq.true&order=created_at.desc",{
      headers:{apikey:cfg.anonKey,Authorization:"Bearer "+cfg.anonKey}
    });
    if(response.ok){
      const rows=await response.json();
      // Keep the complete bundled catalogue visible. Cloud records update matching
      // products or add new ones; an empty/incomplete database cannot hide existing tiles.
      const key=p=>[p.category||"",p.catalogueNumber||p.catalogue_number||p.name||"",p.size||""].join("|").toLowerCase();
      const merged=new Map(products.map(p=>[key(p),p]));
      rows.forEach(row=>{
        const normalized={...row,catalogueNumber:row.catalogue_number||row.catalogueNumber||"",image:row.image_url||row.image||""};
        merged.set(key(normalized),normalized);
      });
      products=[...merged.values()];
    } else console.warn("Elybond cloud catalogue unavailable; using bundled catalogue.");
  }
} catch(err){ console.warn("Elybond cloud catalogue unavailable; using bundled catalogue.",err); }

const grid=document.getElementById('product-grid'), count=document.getElementById('result-count'), empty=document.getElementById('empty-note');
let activeCategory='All';
if(products.length){populateSizeFilter();render();populateVisualizer();}else{grid.innerHTML='<p>The product catalogue could not be loaded. Please check that products-data.js is present in this folder.</p>'; }
function populateSizeFilter(){const sel=document.getElementById('size-filter');const current=sel.value;const sizes=[...new Set(products.map(p=>p.size).filter(s=>s&&s!=='Size to be confirmed'))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));sel.innerHTML='<option value="All">All sizes</option>'+sizes.map(s=>`<option value="${s}">${s}</option>`).join('')+'<option value="Other / To be confirmed">Other / To be confirmed</option>';if([...sel.options].some(o=>o.value===current))sel.value=current;}
function render(){
 const size=document.getElementById('size-filter').value;
 const q=document.getElementById('product-search').value.trim().toLowerCase();
 const shown=products.filter(p=>(activeCategory==='All'||p.category===activeCategory)&&
   (size==='All'||(size==='Other / To be confirmed'&&p.size==='Size to be confirmed')||p.size===size)&&
   (p.name.toLowerCase().includes(q)||p.category.toLowerCase().includes(q)||(p.catalogueNumber||'').toLowerCase().includes(q)));
 grid.innerHTML=shown.map(p=>`<article class="product-card"><img src="${p.image}" alt="${p.name}" loading="lazy"><div class="product-info"><h3>${p.name}</h3><p>${p.category} · ${p.size}</p><a class="button whatsapp" target="_blank" rel="noopener" href="${waLink(p)}">Enquire on WhatsApp</a></div></article>`).join('');
 count.textContent=`${shown.length} product${shown.length===1?'':'s'}`;empty.hidden=shown.length!==0;
}
function waLink(p){return 'https://wa.me/2349063485404?text='+encodeURIComponent(`Hello Elybond International Limited, I would like to enquire about ${p.name} (${p.category}), size: ${p.size}. Please share availability and details.`);}
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));b.classList.add('active');activeCategory=b.dataset.category;render();}));
document.getElementById('size-filter').addEventListener('change',render);document.getElementById('product-search').addEventListener('input',render);
function populateVisualizer(){const tiles=products.filter(p=>p.category==='Foreign Tiles'||p.category==='Nigerian Tiles');['tile-one','tile-two'].forEach(id=>{document.getElementById(id).innerHTML=tiles.map((p,i)=>`<option value="${i}">${p.name} — ${p.size}</option>`).join('');});if(tiles.length>1)document.getElementById('tile-two').selectedIndex=1;}
function updatePreview(){
 const tiles=products.filter(p=>p.category==='Foreign Tiles'||p.category==='Nigerian Tiles');if(!tiles.length)return;
 const a=tiles[Number(document.getElementById('tile-one').value)],b=tiles[Number(document.getElementById('tile-two').value)],mode=document.getElementById('pattern').value,preview=document.getElementById('tile-preview');
 preview.className='preview'+(mode==='checker'?' checker':mode==='stripes'?' stripes':'');
 let imgs=mode==='checker'?[a,b,b,a,a,b,b,a]:[a,b];
 preview.innerHTML=imgs.map(p=>`<img src="${p.image}" alt="${p.name}">`).join('');
 document.getElementById('visualizer-enquiry').href='https://wa.me/2349063485404?text='+encodeURIComponent(`Hello Elybond International Limited, I would like to enquire about this tile combination: ${a.name} (${a.size}) and ${b.name} (${b.size}). Please share availability and details.`);
}
document.getElementById('update-preview').addEventListener('click',updatePreview);
document.getElementById('tile-one').addEventListener('change',updatePreview);document.getElementById('tile-two').addEventListener('change',updatePreview);document.getElementById('pattern').addEventListener('change',updatePreview);
document.querySelector('.menu-toggle').addEventListener('click',()=>{const nav=document.getElementById('main-nav');nav.classList.toggle('open');document.querySelector('.menu-toggle').setAttribute('aria-expanded',nav.classList.contains('open'));});
document.getElementById('year').textContent=new Date().getFullYear();

// Homepage slideshow: approved images rotate every 5 seconds and loop.
(function(){const slides=[...document.querySelectorAll('.home-slideshow .slide')];const dots=[...document.querySelectorAll('.slide-dots button')];if(slides.length<2)return;let current=0;function show(i){slides[current].classList.remove('active');if(dots[current])dots[current].classList.remove('active');current=i;slides[current].classList.add('active');if(dots[current])dots[current].classList.add('active');}dots.forEach((dot,i)=>dot.addEventListener('click',()=>show(i)));setInterval(()=>show((current+1)%slides.length),5000);})();

})();
