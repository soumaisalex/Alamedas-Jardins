// ══════ TAB NAVIGATION ══════
const TABS=["prestadores","documentos","apps","avisos"];
function switchTab(tab,btn){
  TABS.forEach(t=>document.getElementById("tab-"+t).classList.toggle("active",t===tab));
  document.querySelectorAll(".tab-btn").forEach(b=>b.classList.remove("active"));
  if(btn)btn.classList.add("active");
  document.getElementById("admin-fab").style.display="flex";
  if(tab==="prestadores")renderPublic();
  if(tab==="documentos")renderDocs();
  if(tab==="avisos")renderAvisos();
  window.scrollTo(0,0);
  trackEvent('aba_acessada', tab);
}

// ══════ PRESTADORES ══════
let activeCategory=null;
async function renderPublic(){await renderCategories();await renderCards();}

async function renderCategories(){
  const wrap=document.getElementById("cats-wrap");
  const cats=await loadCats();
  wrap.innerHTML=`<div class="cat-chip ${!activeCategory?"active":""}" onclick="filterCat(null)">Todos</div>`;
  cats.forEach(cat=>{
    const c=document.createElement("div");
    c.className="cat-chip"+(activeCategory===cat?" active":"");
    c.textContent=getIcon(cat)+" "+cat;
    c.onclick=()=>filterCat(cat);
    wrap.appendChild(c);
  });
}

async function filterCat(cat){
  activeCategory=cat;
  document.getElementById("search-input").value="";
  document.getElementById("clear-btn").style.display="none";
  await renderCategories();await renderCards();
  if(cat) trackEvent('busca_categoria', cat);
}

async function renderCards(q=""){
  const grid=document.getElementById("cards-grid");
  const empty=document.getElementById("empty-state");
  const info=document.getElementById("results-info");
  grid.innerHTML=`<div class="loading">Carregando…</div>`;
  let p=await loadProviders();
  if(activeCategory)p=p.filter(x=>x.category===activeCategory);
  if(q){const lq=q.toLowerCase();p=p.filter(x=>x.name.toLowerCase().includes(lq)||x.category.toLowerCase().includes(lq)||(x.note||"").toLowerCase().includes(lq));}
  if(!p.length){grid.innerHTML="";empty.style.display="block";info.textContent="";return;}
  empty.style.display="none";
  info.textContent=p.length===1?"1 resultado":`${p.length} resultados`;
  grid.innerHTML=p.map((x,i)=>{
    const wa=x.phone.replace(/\D/g,"");
    return`<div class="svc-card" style="animation-delay:${i*.03}s">
      <div class="card-avatar">${getIcon(x.category)}</div>
      <div class="card-info">
        <div class="card-category">${esc(x.category)}</div>
        <div class="card-name">${esc(x.name)}</div>
        ${x.bloco?`<div class="card-bloco">🏢 Bloco ${esc(x.bloco)}</div>`:""}
        ${x.note?`<div class="card-note">${esc(x.note)}</div>`:""}
      </div>
      <a class="card-wa" href="https://wa.me/55${wa}" target="_blank" rel="noopener" data-track="${esc(x.name+' - '+x.category)}" onclick="trackEvent('clique_whatsapp', this.dataset.track)">
        <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
    </div>`;
  }).join("");
}

document.getElementById("search-input").addEventListener("input",async function(){
  const q=this.value.trim();
  document.getElementById("clear-btn").style.display=q?"block":"none";
  activeCategory=null;await renderCategories();await renderCards(q);
});
async function clearSearch(){
  document.getElementById("search-input").value="";
  document.getElementById("clear-btn").style.display="none";
  await renderCards();
}

// ══════ AVISO LEGAL ══════
const LEGAL_SHORT="Site independente, sem vínculo com o Condomínio Alamedas de Aracaju – Jardins. Os prestadores se cadastram por conta própria, não têm vínculo com o condomínio nem com o desenvolvedor, e sua divulgação não é recomendação ou garantia de serviço. A contratação é feita diretamente com o prestador, por conta e risco do contratante.";
function fillLegal(){
  document.querySelectorAll(".legal-short").forEach(el=>{el.innerHTML=LEGAL_SHORT+` <a href="#" onclick="openLegal();return false;">Aviso legal completo</a>`;});
}
function openLegal(){document.getElementById("legal-modal").classList.add("show");}
function closeLegal(){document.getElementById("legal-modal").classList.remove("show");}

// ══════ SELETOR DE CATEGORIA (busca + emoji) ══════
const CP={};
function norm(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
function cpInit(prefix,cats,selected){
  CP[prefix]={cats,selected:selected||""};
  document.getElementById(prefix+"-q").value="";
  cpRender(prefix);
}
function cpRender(prefix){
  const st=CP[prefix];
  const q=norm(document.getElementById(prefix+"-q").value.trim());
  const list=st.cats.filter(c=>norm(c).includes(q));
  document.getElementById(prefix+"-list").innerHTML=list.length
    ?list.map(c=>`<div class="cp-opt ${c===st.selected?"sel":""}" data-c="${esc(c)}" onclick="cpPick('${prefix}',this.dataset.c)">${getIcon(c)} ${esc(c)}</div>`).join("")
    :`<div class="cp-empty">Nenhuma categoria encontrada</div>`;
  document.getElementById(prefix+"-cat").value=st.selected;
  document.getElementById(prefix+"-sel").innerHTML=st.selected?`Selecionada: <strong>${getIcon(st.selected)} ${esc(st.selected)}</strong>`:"Nenhuma categoria selecionada";
}
function cpPick(prefix,c){CP[prefix].selected=c;cpRender(prefix);}
function blocoOptions(required){
  let h=required?`<option value="">— Selecione —</option><option value="nao">Não sou morador do Alamedas</option>`:`<option value="">Não mora no Alamedas</option>`;
  for(let i=1;i<=26;i++)h+=`<option value="${i}">Bloco ${i}</option>`;
  return h;
}

// ══════ CADASTRO DE PRESTADOR (público) ══════
async function openSignup(){
  const cats=await loadAllCats();
  cpInit("su",cats,"");
  const bl=document.getElementById("su-bloco");
  bl.innerHTML=blocoOptions(true);bl.value="";
  document.getElementById("su-aceite").checked=false;
  document.getElementById("signup-modal").classList.add("show");
}
function closeSignup(){document.getElementById("signup-modal").classList.remove("show");}
async function submitSignup(){
  const name=document.getElementById("su-name").value.trim();
  const phone=document.getElementById("su-phone").value.replace(/\D/g,"");
  const category=document.getElementById("su-cat").value;
  const bloco=document.getElementById("su-bloco").value;
  const note=document.getElementById("su-note").value.trim();
  const website=document.getElementById("su-web").value;
  if(!name||!phone||!category||!bloco){showToast("⚠️ Preencha nome, telefone, categoria e bloco");return;}
  if(phone.length<10){showToast("⚠️ Telefone inválido");return;}
  if(!document.getElementById("su-aceite").checked){showToast("⚠️ Aceite os termos para continuar");return;}
  const btn=document.getElementById("su-btn");btn.disabled=true;
  showToast("⏳ Enviando…");
  const r=await dbSignup({name,phone,category,bloco,note,website,aceite:true});
  btn.disabled=false;
  if(r.success){
    ["su-name","su-phone","su-note"].forEach(id=>document.getElementById(id).value="");
    closeSignup();
    showToast("✅ Enviado! Aguarde a aprovação");
  }else if(r.error==="duplicado"){showToast("⚠️ Este telefone já está cadastrado");}
  else if(r.error==="limite"){showToast("⚠️ Tente novamente mais tarde");}
  else if(r.error==="categoria"){showToast("⚠️ Categoria inválida");}
  else{showToast("❌ Erro ao enviar");}
}

// ══════ PEDIDO DE EXCLUSÃO DE CADASTRO (público) ══════
const DL={list:[],selected:null};
async function openDelReq(){
  DL.list=await loadProviders();DL.selected=null;
  ["dl-q","dl-note"].forEach(id=>document.getElementById(id).value="");
  dlRender();
  document.getElementById("delreq-modal").classList.add("show");
}
function closeDelReq(){document.getElementById("delreq-modal").classList.remove("show");}
function dlRender(){
  const q=norm(document.getElementById("dl-q").value.trim());
  const box=document.getElementById("dl-list");
  if(!q){box.innerHTML=`<div class="cp-empty">Digite seu nome para buscar</div>`;}
  else{
    const res=DL.list.filter(x=>norm(x.name).includes(q));
    box.innerHTML=res.length
      ?res.map(x=>`<div class="cp-opt ${String(x.id)===String(DL.selected)?"sel":""}" data-id="${esc(x.id)}" onclick="dlPick(this.dataset.id)">${getIcon(x.category)} ${esc(x.name)} <small style="opacity:.7">· ${esc(x.category)}</small></div>`).join("")
      :`<div class="cp-empty">Nenhum cadastro encontrado</div>`;
  }
  const sel=DL.list.find(x=>String(x.id)===String(DL.selected));
  document.getElementById("dl-sel").innerHTML=sel?`Selecionado: <strong>${getIcon(sel.category)} ${esc(sel.name)}</strong>`:"Nenhum cadastro selecionado";
}
function dlPick(id){DL.selected=id;dlRender();}
async function submitDelReq(){
  if(DL.selected===null){showToast("⚠️ Busque e selecione seu cadastro");return;}
  const btn=document.getElementById("dl-btn");btn.disabled=true;
  showToast("⏳ Enviando…");
  const r=await dbRequestDelete({id:DL.selected,motivo:document.getElementById("dl-note").value.trim(),website:document.getElementById("dl-web").value});
  btn.disabled=false;
  if(r.success){closeDelReq();showToast("✅ Enviado! Aguarde a confirmação");}
  else if(r.error==="duplicado"){showToast("⚠️ Já existe um pedido para este cadastro");}
  else if(r.error==="limite"){showToast("⚠️ Tente novamente mais tarde");}
  else{showToast("❌ Erro ao enviar");}
}

// ══════ DOCUMENTOS ══════
async function renderDocs(){
  const grid=document.getElementById("docs-grid");
  grid.innerHTML=`<div class="loading">Carregando…</div>`;
  const docs=await loadDocs();
  if(!docs.length){grid.innerHTML=`<div style="text-align:center;padding:40px 20px;color:var(--text-soft);">Nenhum documento cadastrado.</div>`;return;}
  grid.innerHTML=docs.map((d,i)=>{
    const isPdf=d.type==="pdf";
    return`<a class="doc-card" href="${d.url}" target="_blank" rel="noopener" onclick="trackEvent('documento_baixado', '${d.name}')" style="animation-delay:${i*.05}s">
      <div class="doc-icon ${isPdf?"":"link-type"}">${isPdf?"📄":"🔗"}</div>
      <div class="doc-info">
        <div class="doc-cat ${isPdf?"":"link-cat"}">${isPdf?"PDF":"Link"}</div>
        <div class="doc-name">${d.name}</div>
        ${d.description?`<div class="doc-desc">${d.description}</div>`:""}
      </div>
      <div class="doc-action">${isPdf?"⬇️":"›"}</div>
    </a>`;
  }).join("");
}

// ══════ AVISOS ══════
async function renderAvisos(){
  const grid=document.getElementById("avisos-grid");
  const noAv=document.getElementById("no-avisos");
  grid.innerHTML=`<div class="loading">Carregando…</div>`;
  const avisos=await loadAvisos();
  if(!avisos.length){grid.innerHTML="";noAv.style.display="block";return;}
  noAv.style.display="none";
  const typeLabel={info:"ℹ️ Informação",alerta:"⚠️ Alerta",urgente:"🚨 Urgente"};
  grid.innerHTML=avisos.map((av,i)=>`
    <div class="aviso-card" style="animation-delay:${i*.05}s">
      <div class="aviso-header">
        <span class="aviso-badge ${av.type}">${typeLabel[av.type]||"ℹ️"}</span>
        <span class="aviso-date">${av.date}</span>
      </div>
      <div class="aviso-title">${av.title}</div>
      <div class="aviso-body">${av.body}</div>
    </div>`).join("");
}

// ══════ WIFI ══════
function copyWifi(pass,btn){
  navigator.clipboard.writeText(pass).then(()=>{
    const orig=btn.textContent;btn.textContent="Copiado!";
    setTimeout(()=>btn.textContent=orig,1800);
  }).catch(()=>{btn.textContent="Copie: "+pass;});
}

// ══════ NAVIGATION ══════
function goAdmin(){
  TABS.forEach(t=>document.getElementById("tab-"+t).classList.remove("active"));
  document.getElementById("page-admin").classList.add("active");
  document.getElementById("tabbar").style.display="none";
  document.getElementById("admin-fab").style.display="none";
  window.scrollTo(0,0);
}
function goPublic(){
  document.getElementById("page-admin").classList.remove("active");
  document.getElementById("tabbar").style.display="flex";
  document.getElementById("admin-fab").style.display="flex";
  isAuth=false;adminPw="";
  document.getElementById("pw-gate").style.display="block";
  document.getElementById("admin-panel").style.display="none";
  document.getElementById("pw-input").value="";
  document.getElementById("pw-error").style.display="none";
  window.scrollTo(0,0);
  switchTab("prestadores",document.querySelector(".tab-btn"));
}
