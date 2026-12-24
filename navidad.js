import{getDatabase,ref,get,set,onValue,runTransaction}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
const CFG={ini:Date.parse('2026-12-24T00:00:00-05:00'),fin:Date.parse('2027-01-07T00:00:00-05:00'),cierre:Date.parse('2027-01-14T00:00:00-05:00')};
const MIS=[['Jugar 2 partidas','play',2,{c:500}],['Ganar 1 partida','win',1,{g:3}],['Capturar 5 fichas','cap',5,{c:750}],['Jugar 5 partidas','play',5,{g:5}],['Ganar 3 partidas','win',3,{x:'Marco navideño',f:'nav'}]];
const RULETA=[{c:300},{c:600},{c:1000},{g:2},{g:4},{x:'Título Duende',t:'noel'},{x:'Dado navideño',d:'ev-nav'},{c:2000}];
let off=0,db,uid,D={},box;
const now=()=>Date.now()+off,on=()=>now()>=CFG.ini&&now()<CFG.fin;
const txt=r=>r.x||[r.c&&r.c+' monedas',r.g&&r.g+' gemas'].filter(Boolean).join(' y ');
const day=()=>new Date(now()-5*36e5).toISOString().slice(0,10);
const ico=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">${p}</svg>`;
const GIFT=ico('<path d="M3 8h18v4H3zM5 13h14v8H5z"/><path d="M12 8C8 8 6 3 9 3s3 5 3 5 0-5 3-5 1 5-3 5" fill="none" stroke="currentColor" stroke-width="2"/>');
const TREE=ico('<path d="M12 2l6 8h-3l5 7h-7v5h-2v-5H4l5-7H6z"/>');
const css=`#nvBtn{position:fixed!important;right:10px;top:225px;z-index:9;width:52px!important;height:52px;padding:0;border-radius:50%;border:3px solid var(--gold);background:var(--gl),linear-gradient(#5909d0,#4407a3);box-shadow:0 3px 0 var(--ink);color:#fff;animation:nvP 1.6s ease-in-out infinite}
@keyframes nvP{50%{transform:scale(1.12)}}
#nv .tabs{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}#nv .tabs .btn{margin:0;padding:6px 9px;font-size:13px}#nv .tabs .on{outline:3px solid #cfaeff}
#nv .art{width:100%;border-radius:18px;border:3px solid var(--ink);display:block;margin-bottom:8px}
.art .l{animation:nvL 1s steps(2) infinite}.art .l:nth-of-type(odd){animation-delay:.5s}@keyframes nvL{50%{opacity:.25}}
#nvW{width:220px;height:220px;border-radius:50%;margin:14px auto 4px;border:6px solid var(--ink);position:relative;transition:transform 3.5s cubic-bezier(.15,.7,.1,1)}
#nvW i{position:absolute;left:50%;top:50%;width:92px;margin-top:-8px;transform-origin:0 50%;font:800 11px var(--y-font);text-align:right}
#nvG{position:relative;height:280px;overflow:hidden;background:#16053466;border:3px solid var(--ink);border-radius:20px}
#nvG button{position:absolute;top:-50px;font-size:34px;background:none;border:0;padding:4px;animation:nvF 2.6s linear forwards}@keyframes nvF{to{top:290px}}
#nv{position:fixed;inset:0;z-index:9001;display:flex;padding:14px;overflow:auto}
#nv .box{display:block;box-sizing:border-box;width:100%;max-width:420px;max-height:92vh;overflow-y:auto;margin:auto;padding:16px;text-align:center;color:#fff}
#nv h1{font-size:25px;margin:8px 0 14px}#nv h2{margin:14px 0 8px}
#nv .row{display:flex;flex-direction:row;justify-content:space-between;align-items:center;text-align:left;gap:10px;box-sizing:border-box;width:100%;margin:8px 0;padding:10px 12px;background:#16053466;border:3px solid var(--ink);border-radius:20px}
#nv .row>span{flex:1;min-width:0}
#nv .row .btn{flex:none;width:auto;min-width:104px;margin:0}
#nv .btn:disabled{opacity:.45}
.nvL{height:10px;background:radial-gradient(circle,#ffe38a 3px,#0000 4px) 0 0/28px 10px;animation:nvB 1s steps(2) infinite}
.nvS{position:fixed;inset:0;pointer-events:none;z-index:8999;background:radial-gradient(#fff 2px,#0000 3px) 0 0/90px 90px,radial-gradient(#fff 1px,#0000 2px) 40px 30px/60px 60px;opacity:.5;animation:nvN 9s linear infinite}
@keyframes nvN{to{background-position:0 360px,40px 390px}}@keyframes nvB{50%{filter:hue-rotate(90deg)}}
.nvT .frame{border:5px solid #b3142f;border-radius:14px;box-shadow:0 0 0 3px #f4c85a,0 0 24px #1d9d55;background:#0d4a2c}
.nvT #bd{filter:drop-shadow(0 0 6px #fff8)}.nvT #dice>*{box-shadow:0 0 0 3px #b3142f,0 0 10px #f4c85a}
@media(prefers-reduced-motion:reduce){.nvS,.nvL{animation:none}}`;
const R=p=>ref(db,p),P=()=>'navidad/'+uid;
function pay(r){if(r.c){coins+=r.c;save()}if(r.g){gems+=r.g;saveG()}updBal();if(r.t||r.f||r.d)window.__yxGive?.(r);window.__syncSoon&&__syncSoon()}
async function claim(key,r){
 try{const t=await runTransaction(R(P()+'/c/'+key),v=>v===null?txt(r):undefined,{applyLocally:false});
  if(!t.committed)return showToast('Ya reclamaste este premio');
  pay(r);showToast('Recibiste '+txt(r))}
 catch(e){showToast('No se pudo reclamar. Revisa tu conexión.')}
}
function modal(html){box?.remove();box=document.createElement('div');box.id='nv';box.className='ov';box.innerHTML=`<div class="box"><div class="nvL"></div>${html}<p><button class="btn sm" data-a="x">Cerrar</button></p></div>`;document.body.append(box)}
const ART=`<svg class="art" viewBox="0 0 300 130"><rect width="300" height="130" fill="#1b0650"/><circle cx="252" cy="30" r="16" fill="#ffe9a8"/><path d="M0 105Q75 85 150 105T300 100V130H0Z" fill="#eef0ff"/><path d="M150 14l28 36h-13l25 32h-16l24 28H102l24-28h-16l25-32h-13Z" fill="#1f9d55"/><path d="M150 4l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1Z" fill="#ffd34d"/>${[[140,45,'#f55'],[162,60,'#fd4'],[132,77,'#5cf'],[170,88,'#f7c'],[145,100,'#fd4']].map(([x,y,c])=>`<circle class="l" cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join('')}<path fill="#e02f35" d="M55 90h34v28H55zM215 95h30v25h-30z"/><path fill="#ffd34d" d="M69 90h6v28h-6zM227 95h6v25h-6z"/></svg>`;
const dn=()=>Math.max(0,Math.floor((now()-CFG.ini)/864e5));
const DIA=i=>i%7==6?{g:6}:i%3==2?{g:2}:{c:400+100*(i%7)};
const left=()=>{const s=Math.max(0,(CFG.fin-now())/1e3|0);return `${s/86400|0}d ${s/3600%24|0}h ${s/60%60|0}m ${s%60}s`};
const btn=(a,t,off2)=>`<button class="btn sm" data-a="${a}" ${off2?'disabled':''}>${t}</button>`;
const row=(t,b)=>`<div class="row"><span>${t}</span>${b}</div>`;
let tab='ini',spinning=false,playing=false;
function panel(t=tab){
 tab=t;playing=false;const c=D.c||{},p=D.p||{},d=day();
 let h=`<h1>Navidad Real de Yagui</h1><div class="tabs">`+[['ini','Inicio'],['mis','Misiones'],['rul','Ruleta'],['jue','Juego'],['rank','Ranking']].map(([k,n])=>`<button class="btn sm ${k==t?'on':''}" data-a="t_${k}">${n}</button>`).join('')+'</div><br>';
 if(t=='ini')h+=ART+`<p>${on()?'El evento termina en <b id="nvT">'+left()+'</b>':'El evento terminó. Reclama tus premios.'}</p>`+row(`${GIFT} Regalo de bienvenida<br><small>2500 monedas y 5 gemas</small>`,btn('gift',c.gift?'Reclamado':'Reclamar',c.gift||!on()))+row(`Calendario, día ${dn()+1}<br><small>${txt(DIA(dn()))}</small>`,btn('cal',c['a'+d]?'Reclamado':'Abrir',c['a'+d]||!on()));
 if(t=='mis')h+=MIS.map(([n,k,q,r],i)=>{const v=Math.min(p[k]||0,q);return row(`${n} (${v}/${q})<br><small>${txt(r)}</small><progress value="${v}" max="${q}" style="width:100%"></progress>`,btn('m'+i,c['m'+i]?'Listo':'Reclamar',v<q||c['m'+i]))}).join('');
 if(t=='rul'){const n=RULETA.length;h+=`<div style="font-size:24px">▼</div><div id="nvW" style="background:conic-gradient(${RULETA.map((_,i)=>`${i%2?'#e02f35':'#1f8a4c'} ${i*360/n}deg ${(i+1)*360/n}deg`)})">${RULETA.map((r,i)=>`<i style="transform:rotate(${(i+.5)*360/n-90}deg)">${r.x?r.x.split(' ')[0]:r.c?r.c+' 🪙':r.g+' 💎'}</i>`).join('')}</div><p>${c['d'+d]?'Hoy ganaste: '+c['d'+d]:'Tienes 1 giro hoy'}</p>`+btn('spin','Girar',c['d'+d]||!on())}
 if(t=='jue')h+=`<p>Atrapa 15 regalos en 20 segundos y gana 500 monedas. Un premio al día.</p><div id="nvG"></div><p id="nvS">${c['g'+d]?'Premio de hoy ya reclamado':''}</p>`+btn('play','Jugar',!on());
 modal(h);
}
setInterval(()=>{const e=document.getElementById('nvT');if(e)e.textContent=left()},1000);
async function spin(){
 if(spinning)return;spinning=true;const n=RULETA.length,i=crypto.getRandomValues(new Uint32Array(1))[0]%n,w=document.getElementById('nvW'),key='d'+day();
 const before=(D.c||{})[key];await claim(key,RULETA[i]);
 if(!before&&(D.c||{})[key]){w.style.transform=`rotate(${1800-(i+.5)*360/n}deg)`;await new Promise(r=>setTimeout(r,3700))}
 spinning=false;if(w.isConnected)panel('rul');
}
function play(){
 if(playing)return;playing=true;let n=0,t=20;const g=document.getElementById('nvG'),m=document.getElementById('nvS');
 const show=()=>m.textContent=`Regalos: ${n}. Quedan ${t} s`;show();
 const a=setInterval(()=>{const b=document.createElement('button');b.textContent='🎁';b.style.left=Math.random()*80+'%';b.onpointerdown=()=>{n++;b.remove();show()};b.onanimationend=()=>b.remove();g.append(b)},600);
 const z=setInterval(async()=>{t--;show();if(t>0&&g.isConnected)return;clearInterval(a);clearInterval(z);playing=false;if(!g.isConnected)return;g.innerHTML='';
  m.textContent=n>=15?`¡Ganaste! Atrapaste ${n}.`:`Atrapaste ${n}. Necesitas 15, inténtalo otra vez.`;if(n>=15&&on())await claim('g'+day(),{c:500})},1000);
}
const prize=i=>i==0?{x:'Rey de la Navidad',t:'reyn'}:i==1?{x:'Marco dorado navideño',f:'ndo'}:i==2?{c:5000}:i<10?{x:'Insignia navideña',t:'insn'}:null;
const esc=s=>String(s).replace(/[&<>"]/g,m=>'&#'+m.charCodeAt(0)+';');
let lista=[];
function ranking(){
 const i=lista.findIndex(x=>x[0]==uid);
 modal(`<h1>Clasificación navideña</h1>`+btn('t_ini','Inicio')+(lista.slice(0,10).map(([u,x],n)=>`<div class="row"><span>${n+1}. ${esc(x.n)}</span><b>${x.w} victorias</b></div>`).join('')||'<p>Gana una partida para aparecer.</p>')+
 `<p>Tu puesto: ${i<0?'sin clasificar':i+1}</p>`+(now()>=CFG.fin&&i>=0&&prize(i)?`<button class="btn sm" data-a="prize">Reclamar premio</button>`:'')+`<p><small>1.º título Rey de la Navidad, 2.º marco dorado, 3.º 5000 monedas, 4.º a 10.º insignia. Se reclaman del 7 al 13 de enero.</small></p>`);
}
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
 if(a=='x')return box.remove();
 if(a=='open'||a=='back')return panel('ini');
 if(a=='t_rank')return ranking();
 if(a.startsWith('t_'))return panel(a.slice(2));
 if(a=='play')return play();
 if(a=='prize'){const i=lista.findIndex(x=>x[0]==uid);await claim('rank',prize(i));return ranking()}
 if(!on())return;
 if(a=='spin')return spin();
 if(a=='gift')await claim('gift',{c:2500,g:5});
 else if(a=='cal')await claim('a'+day(),DIA(dn()));
 else if(a[0]=='m'){const k=+a.slice(1),[,q,n,r]=MIS[k];if((D.p?.[q]||0)>=n)await claim('m'+k,r)}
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
  const all=[...RULETA,...MIS.map(m=>m[3]),...[0,1,3].map(prize)];Object.values(D.c||{}).forEach(v=>{const r=all.find(x=>x.x==v);if(r)window.__yxGive?.(r)});
  if(now()<CFG.ini||now()>=CFG.cierre)return;
  document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
  document.body.insertAdjacentHTML('beforeend',`<button type="button" id="nvBtn" data-a="open" aria-label="Evento de Navidad">${TREE}</button>`);
  setInterval(()=>{const h=document.getElementById('home'),b=document.getElementById('nvBtn'),v=h&&!h.classList.contains('hide')&&h.getClientRects().length&&getComputedStyle(h).visibility!='hidden'&&getComputedStyle(h).opacity!='0';b.style.setProperty('display',v?'block':'none','important')},300);
  if(on()){document.body.classList.add('nvT');document.body.insertAdjacentHTML('beforeend','<div class="nvS"></div>');hook();
   if(!D.c?.gift)modal(`<h1>¡Feliz Navidad!</h1><p>Gracias por formar parte de Yagui Parchís. Tenemos un regalo especial para ti.</p><p style="color:#cfaeff">${GIFT}</p><button class="btn sm" data-a="gift">Reclamar regalo</button>`)}
 },()=>showToast('Evento: faltan las reglas de Firebase'));
 onValue(R('navidad_rank'),s=>{lista=Object.entries(s.val()||{}).sort((a,b)=>b[1].w-a[1].w)},()=>{});
},1000);
