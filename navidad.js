import{getDatabase,ref,get,set,onValue,runTransaction}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
const CFG={ini:Date.parse('2026-12-24T00:00:00-05:00'),fin:Date.parse('2027-01-07T00:00:00-05:00'),cierre:Date.parse('2027-01-14T00:00:00-05:00')};
const MIS=[['Jugar 2 partidas','play',2,{c:500}],['Ganar 1 partida','win',1,{g:3}],['Capturar 5 fichas','cap',5,{c:750}],['Jugar 5 partidas','play',5,{g:5}],['Ganar 3 partidas','win',3,{x:'Marco navideño'}]];
const RULETA=[{c:300},{c:600},{c:1000},{g:2},{g:4},{x:'Título Duende'},{x:'Marco Acebo'},{c:2000}];
let off=0,db,uid,D={},box;
const now=()=>Date.now()+off,on=()=>now()>=CFG.ini&&now()<CFG.fin;
const txt=r=>r.x||[r.c&&r.c+' monedas',r.g&&r.g+' gemas'].filter(Boolean).join(' y ');
const day=()=>new Date(now()-5*36e5).toISOString().slice(0,10);
const ico=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">${p}</svg>`;
const GIFT=ico('<path d="M3 8h18v4H3zM5 13h14v8H5z"/><path d="M12 8C8 8 6 3 9 3s3 5 3 5 0-5 3-5 1 5-3 5" fill="none" stroke="currentColor" stroke-width="2"/>');
const TREE=ico('<path d="M12 2l6 8h-3l5 7h-7v5h-2v-5H4l5-7H6z"/>');
const css=`#nvBtn{position:fixed;right:10px;bottom:90px;z-index:9000;width:52px;height:52px;border-radius:50%;border:2px solid #f4c85a;background:#a8142c;color:#fff}
#nv{position:fixed;inset:0;z-index:9001;background:#04160ee6;overflow:auto;padding:16px;color:#fff;font-family:system-ui}
#nv .card{max-width:420px;margin:auto;background:linear-gradient(#8f1026,#0d4a2c);border:2px solid #f4c85a;border-radius:20px;padding:16px;text-align:center}
#nv button{background:#f4c85a;color:#3a0710;border:0;border-radius:10px;padding:9px 14px;font-weight:700;margin:3px}#nv button:disabled{opacity:.45}
#nv .row{display:flex;justify-content:space-between;align-items:center;text-align:left;gap:8px;border-top:1px solid #ffffff33;padding:8px 0;width:auto}
.nvL{height:10px;background:radial-gradient(circle,#ffe38a 3px,#0000 4px) 0 0/28px 10px;animation:nvB 1s steps(2) infinite}
.nvS{position:fixed;inset:0;pointer-events:none;z-index:8999;background:radial-gradient(#fff 2px,#0000 3px) 0 0/90px 90px,radial-gradient(#fff 1px,#0000 2px) 40px 30px/60px 60px;opacity:.5;animation:nvN 9s linear infinite}
@keyframes nvN{to{background-position:0 360px,40px 390px}}@keyframes nvB{50%{filter:hue-rotate(90deg)}}
.nvT .frame{border:5px solid #b3142f;border-radius:14px;box-shadow:0 0 0 3px #f4c85a,0 0 24px #1d9d55;background:#0d4a2c}
.nvT #bd{filter:drop-shadow(0 0 6px #fff8)}.nvT #dice>*{box-shadow:0 0 0 3px #b3142f,0 0 10px #f4c85a}
@media(prefers-reduced-motion:reduce){.nvS,.nvL{animation:none}}`;
const R=p=>ref(db,p),P=()=>'navidad/'+uid;
function pay(r){if(r.c){coins+=r.c;save()}if(r.g){gems+=r.g;saveG()}updBal();window.__syncSoon&&__syncSoon()}
async function claim(key,r){
 try{const t=await runTransaction(R(P()+'/c/'+key),v=>v===null?txt(r):undefined,{applyLocally:false});
  if(!t.committed)return showToast('Ya reclamaste este premio');
  pay(r);showToast('Recibiste '+txt(r))}
 catch(e){showToast('No se pudo reclamar. Revisa tu conexión.')}
}
function modal(html){box?.remove();box=document.createElement('div');box.id='nv';box.innerHTML=`<div class="card"><div class="nvL"></div>${html}<p><button data-a="x">Cerrar</button></p></div>`;document.body.append(box)}
function panel(){
 const c=D.c||{},p=D.p||{};
 modal(`<h2>${TREE} Navidad Real de Yagui</h2>
 <div class="row"><span>${GIFT} Regalo: 2500 monedas y 5 gemas</span><button data-a="gift" ${c.gift||!on()?'disabled':''}>${c.gift?'Reclamado':'Reclamar'}</button></div>
 <div class="row"><span>Ruleta: 1 giro gratis al día</span><button data-a="spin" ${c['d'+day()]||!on()?'disabled':''}>${c['d'+day()]||'Girar'}</button></div>
 <h3>Misiones</h3>`+MIS.map(([n,k,t,r],i)=>{const v=Math.min(p[k]||0,t);return `<div class="row"><span>${n} (${v}/${t})<br><small>${txt(r)}</small></span><button data-a="m${i}" ${v<t||c['m'+i]?'disabled':''}>${c['m'+i]?'Listo':'Reclamar'}</button></div>`}).join('')+
 `<p><button data-a="rank">Clasificación</button></p><small>Puestos: 1.º título Rey de la Navidad, 2.º marco dorado, 3.º 5000 monedas, 4.º a 10.º insignia. Se reclaman del 7 al 13 de enero.</small>`);
}
const prize=i=>i==0?{x:'Rey de la Navidad'}:i==1?{x:'Marco dorado navideño'}:i==2?{c:5000}:i<10?{x:'Insignia navideña'}:null;
const esc=s=>String(s).replace(/[&<>"]/g,m=>'&#'+m.charCodeAt(0)+';');
let lista=[];
function ranking(){
 const i=lista.findIndex(x=>x[0]==uid);
 modal(`<h2>Clasificación navideña</h2>`+(lista.slice(0,10).map(([u,x],n)=>`<div class="row"><span>${n+1}. ${esc(x.n)}</span><b>${x.w} victorias</b></div>`).join('')||'<p>Gana una partida para aparecer.</p>')+
 `<p>Tu puesto: ${i<0?'sin clasificar':i+1}</p>`+(now()>=CFG.fin&&i>=0&&prize(i)?`<button data-a="prize">Reclamar premio</button>`:'')+`<button data-a="back">Volver</button>`);
}
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
 if(a=='x')return box.remove();
 if(a=='open'||a=='back')return panel();
 if(a=='rank')return ranking();
 e.target.disabled=true;
 if(a=='prize'){const i=lista.findIndex(x=>x[0]==uid);await claim('rank',prize(i));return ranking()}
 if(!on())return;
 if(a=='gift')await claim('gift',{c:2500,g:5});
 else if(a=='spin')await claim('d'+day(),RULETA[crypto.getRandomValues(new Uint32Array(1))[0]%RULETA.length]);
 else{const i=+a[1],[,k,t,r]=MIS[i];if((D.p?.[k]||0)>=t)await claim('m'+i,r)}
 panel();
});
function hook(){
 const prev=window.__mis;
 window.__mis=function(k){
  if(on()&&['play','win','cap'].includes(k)){
   runTransaction(R(P()+'/p/'+k),v=>(v||0)+1).catch(()=>{});
   if(k=='win')runTransaction(R('navidad_rank/'+uid),v=>({n:JSON.parse(localStorage.getItem('parchis_users')||'{}')[SES]?.n||'Jugador',w:(v?.w||0)+1})).catch(()=>{});
  }
  return prev?.apply(this,arguments);
 };
}
const wait=setInterval(()=>{
 if(!window.OLN?.uid?.())return;clearInterval(wait);
 uid=OLN.uid();db=getDatabase();
 onValue(R('.info/serverTimeOffset'),s=>{off=s.val()||0});
 let first=true;
 onValue(R(P()),s=>{
  D=s.val()||{};
  if(!first)return;first=false;
  if(now()<CFG.ini||now()>=CFG.cierre)return;
  document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
  document.body.insertAdjacentHTML('beforeend',`<button id="nvBtn" data-a="open" aria-label="Evento de Navidad">${TREE}</button>`);
  if(on()){document.body.classList.add('nvT');document.body.insertAdjacentHTML('beforeend','<div class="nvS"></div>');hook();
   if(!D.c?.gift)modal(`<h2>¡Feliz Navidad!</h2><p>Gracias por formar parte de Yagui Parchís. Tenemos un regalo especial para ti.</p><p style="color:#f4c85a">${GIFT}</p><button data-a="gift">Reclamar regalo</button>`)}
 },()=>showToast('Evento: faltan las reglas de Firebase'));
 onValue(R('navidad_rank'),s=>{lista=Object.entries(s.val()||{}).sort((a,b)=>b[1].w-a[1].w)},()=>{});
},1000);
