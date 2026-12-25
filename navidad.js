import{getDatabase,ref,get,set,onValue,runTransaction,serverTimestamp}from'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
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
#nv{padding:0}#nv .box{max-width:520px;height:100%;max-height:100%;border-radius:0;padding:12px 12px calc(20px + env(safe-area-inset-bottom));background:radial-gradient(#ffffff22 1.5px,#0000 2px) 0 0/34px 34px,linear-gradient(#1b0650,#4a1a9e 45%,#25085f)!important}
#nv .tabs{position:sticky;top:-12px;z-index:3;flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;background:#1b0650;padding:8px 2px;margin:0 -4px}#nv .tabs .btn{flex:none}
#nv .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}
#nv .tile{font:700 13px var(--y-font);color:#fff;background:var(--gl),linear-gradient(#6a1fd6,#32097a);border:3px solid var(--ink);border-radius:18px;padding:10px 4px;box-shadow:0 4px 0 var(--ink)}#nv .tile b{display:block;font-size:30px;line-height:1.3}#nv .tile:disabled{opacity:.45}#nv .tile.hot{border-color:#ffd34d;animation:nvP 1.4s infinite}
#nv .time{display:flex;gap:8px;justify-content:center}#nv .time span{background:#16053499;border:3px solid var(--ink);border-radius:14px;padding:6px 0;width:64px;font:800 22px var(--y-font)}#nv .time small{display:block;font-size:10px}
.art .fly{animation:nvS 9s linear infinite}@keyframes nvS{from{transform:translateX(-90px)}to{transform:translateX(330px)}}
.art .f{animation:nvD 4s linear infinite}@keyframes nvD{to{transform:translateY(150px)}}
#nv progress{width:100%;accent-color:#ffd34d}
#nv h1{font-size:30px;text-shadow:0 0 14px #cfaeff,0 3px 0 var(--ink)}
#nv .box:before{content:'🔴 🟡 🟢 🔵 🔴 🟡 🟢 🔵 🔴 🟡 🟢 🔵';display:block;white-space:nowrap;overflow:hidden;font-size:11px;animation:nvL 1.2s steps(2) infinite;border-top:2px solid #0d5c33}
#nv .nvL{display:none}#nv .nvX{float:right;width:38px;height:38px;border-radius:50%;border:3px solid var(--ink);background:#c9253a;color:#fff;font:800 18px sans-serif;margin:4px 0}
#nv .tabs{clear:both}#nv .tabs em{font:800 11px sans-serif;background:#e02f35;border-radius:9px;padding:1px 6px;margin-left:4px}
#nv .row,#nv .tile{animation:nvIn .35s both}#nv.quieto .row,#nv.quieto .tile{animation:none}@keyframes nvIn{from{opacity:0;transform:translateY(14px)}}
#nv .row{background:linear-gradient(120deg,#5a1cb8aa,#1c0660cc);box-shadow:0 4px 0 var(--ink)}#nv .art{box-shadow:0 0 22px #a66bff}#nv .tile.hot{animation:nvP 1.4s infinite}
#nvC{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:#10022fbb;overflow:hidden}
#nvC div{font:800 24px var(--y-font);color:#fff;text-align:center;padding:24px 34px;border:4px solid var(--gold);border-radius:24px;background:linear-gradient(#6a1fd6,#32097a);animation:nvIn .4s}#nvC b{display:block;font-size:64px}
#nvC i{position:absolute;top:-30px;font-style:normal;font-size:22px;animation:nvF2 2s linear forwards}@keyframes nvF2{to{transform:translateY(110vh) rotate(360deg)}}
#nvBtn[data-n]:not([data-n=""]):after{content:attr(data-n);position:absolute;top:-6px;right:-6px;min-width:20px;border-radius:10px;background:#e02f35;border:2px solid #fff;font:800 12px/18px sans-serif;color:#fff}
#nv .row.sig{border-color:#ffd34d;background:linear-gradient(120deg,#8a2be2,#4a0fa8);box-shadow:0 0 16px #ffd34d88}
#nv .box>p:last-child{position:sticky;bottom:-8px;z-index:3;margin:8px 0 0;padding:6px 0;background:#25085fee;border-radius:14px}
@keyframes nvP{50%{transform:scale(1.12)}}
#nv .tabs{display:flex;gap:4px;justify-content:center;flex-wrap:wrap}#nv .tabs .btn{margin:0;padding:6px 9px;font-size:13px}#nv .tabs .on{outline:3px solid #cfaeff}
#nv .art{width:100%;border-radius:18px;border:3px solid var(--ink);display:block;margin-bottom:8px}
.art .l{animation:nvL 1s steps(2) infinite}.art .l:nth-of-type(odd){animation-delay:.5s}@keyframes nvL{50%{opacity:.25}}
#nvW{width:220px;height:220px;border-radius:50%;margin:14px auto 4px;border:6px solid var(--ink);position:relative;transition:transform 3.5s cubic-bezier(.15,.7,.1,1)}
#nvW i{position:absolute;left:50%;top:50%;width:92px;margin-top:-8px;transform-origin:0 50%;font:800 11px var(--y-font);text-align:right}
#nvG{position:relative;height:280px;overflow:hidden;background:#16053466;border:3px solid var(--ink);border-radius:20px}
#nvG>button{position:absolute;top:-50px;font-size:34px;background:none;border:0;padding:4px;touch-action:none;user-select:none}
#nvG{touch-action:none}@keyframes nvF{to{top:290px}}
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
function fiesta(r){
 const e=document.createElement('div');e.id='nvC';e.innerHTML=Array.from({length:36},(_,i)=>`<i style="left:${i*37%100}%;animation-delay:${i%9/10}s">${['🎉','✨','❄️','⭐','🎊'][i%5]}</i>`).join('')+`<div><b>🎁</b>¡Ganaste!<br>${txt(r)}</div>`;
 e.onclick=()=>e.remove();document.body.append(e);setTimeout(()=>e.remove(),2600);
 try{const a=new AudioContext();[523,659,784,1046].forEach((f,i)=>{const o=a.createOscillator(),v=a.createGain(),t=a.currentTime+i*.11;o.frequency.value=f;v.gain.setValueAtTime(.12,t);v.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(v).connect(a.destination);o.start(t);o.stop(t+.3)});setTimeout(()=>a.close(),900)}catch(x){}
}
async function claim(key,r){
 const had=(D.c||{})[key];await claim0(key,r);
 if(!had&&(D.c||{})[key]&&!spinning)fiesta(r);
}
async function claim0(key,r){
 try{const t=await runTransaction(R(P()+'/c/'+key),v=>v===null?txt(r):undefined,{applyLocally:false});
  if(!t.committed)return showToast('Ya reclamaste este premio');
  pay(r);showToast('Recibiste '+txt(r))}
 catch(e){showToast('No se pudo reclamar. Revisa tu conexión.')}
}
function modal(html){box?.remove();box=document.createElement('div');box.id='nv';box.className='ov';box.innerHTML=`<div class="box"><div class="nvL"></div>${html}<p><button class="btn sm" data-a="x">Cerrar</button></p></div>`;document.body.append(box)}
const dot=(x,y,r,c,k='',d=0)=>`<circle class="${k}" cx="${x}" cy="${y}" r="${r}" fill="${c}" style="animation-delay:-${d}s"/>`;
const house=(x,c)=>`<path fill="${c}" d="M${x} 128h40v30h-40z"/><path fill="#fff" d="M${x-6} 130l26-22 26 22z"/><path class="l" fill="#ffd34d" d="M${x+8} 136h9v9h-9zM${x+24} 136h9v9h-9z"/>`;
const ART=`<svg class="art" viewBox="0 0 300 170"><defs><linearGradient id="nvSky" x2="0" y2="1"><stop stop-color="#0b0233"/><stop offset="1" stop-color="#6a2bc4"/></linearGradient></defs><rect width="300" height="170" fill="url(#nvSky)"/>${dot(255,32,19,'#ffe9a8')}${dot(247,27,17,'#24106a')}<g class="fly"><text y="42" font-size="22">🦌🦌🛷🎅</text></g><path d="M0 140Q70 115 150 138T300 132V170H0Z" fill="#eef0ff"/>${house(16,'#c0303a')}${house(242,'#2b74d9')}<path d="M150 42l30 38h-14l28 34h-17l27 30H96l27-30h-17l28-34h-14z" fill="#1f9d55"/><path fill="#7a4a21" d="M143 144h14v14h-14z"/><text x="150" y="47" text-anchor="middle" font-size="24" fill="#ffd34d">★</text>${[[140,72,'#f55'],[162,86,'#fd4'],[132,104,'#5cf'],[170,112,'#f7c'],[146,126,'#fd4'],[118,134,'#f55'],[180,136,'#5cf']].map(([x,y,c],i)=>dot(x,y,4.5,c,'l',i%2/2)).join('')}<text x="102" y="160" font-size="20">🎁</text><text x="178" y="160" font-size="20">⛄</text>${Array.from({length:22},(_,i)=>dot(i*47%300,i*29%40-20,1.6,'#fff','f',i%8/2)).join('')}</svg>`;
const dn=()=>Math.max(0,Math.floor((now()-CFG.ini)/864e5));
const DIA=i=>i%7==6?{g:6}:i%3==2?{g:2}:{c:400+100*(i%7)};
const left=()=>{const s=Math.max(0,(CFG.fin-now())/1e3|0);return [[s/86400,'días'],[s/3600%24,'horas'],[s/60%60,'min'],[s%60,'seg']].map(([v,n])=>`<span>${v|0}<small>${n}</small></span>`).join('')};
const btn=(a,t,off2)=>`<button class="btn sm" data-a="${a}" ${off2?'disabled':''}>${t}</button>`;
const row=(t,b)=>`<div class="row"><span>${t}</span>${b}</div>`;
let tab='ini',spinning=false,playing=false;
const pts=()=>Object.keys(D.c||{}).filter(k=>k[0]!='L').length*10+(D.p?.play||0)*5+(D.p?.win||0)*10;
const LV=[{c:500},{g:2},{c:800},{d:'ev-nav',x:'Dado navideño'},{g:4},{c:1500},{t:'noel',x:'Título Duende'},{g:6},{c:2500},{f:'nav',x:'Marco navideño'},{g:10},{c:6000,g:15}];
const PASO=30;
const DAILY=[['Juega 1 partida hoy','play',1,{c:300}],['Juega 3 partidas hoy','play',3,{g:2}],['Gana 1 partida hoy','win',1,{c:600}],['Captura 2 fichas hoy','cap',2,{c:400}]];
const ORN=['🔴','🟡','🔵','⭐','🎀','🔔','🍬','🕯️'];
const tree=()=>{try{return JSON.parse(localStorage.getItem('nv_tree'))||[]}catch(e){return[]}};
const tile=(a,ic,t,dis,hot)=>`<button class="tile ${hot?'hot':''}" data-a="${a}" ${dis?'disabled':''}><b>${ic}</b>${t}</button>`;
const bar=(n,v,q,r,a,done)=>row(`${n} (${Math.min(v,q)}/${q})<br><small>${txt(r)}</small><progress value="${v}" max="${q}"></progress>`,btn(a,done?'Listo':'Reclamar',v<q||done||!on()));
const can=()=>now()<CFG.cierre;
function listos(){
 const c=D.c||{},p=D.p||{},d=day(),P2=pts(),l=[];
 DAILY.forEach(([,k,q,r],i)=>{if((p[k+d]||0)>=q&&!c['D'+i+'_'+d])l.push(['D'+i+'_'+d,r])});
 MIS.forEach(([,k,q,r],i)=>{if((p[k]||0)>=q&&!c['m'+i])l.push(['m'+i,r])});
 LV.forEach((r,i)=>{if(P2>=(i+1)*PASO&&!c['L'+i])l.push(['L'+i,r])});
 return can()?l:[];
}
const nav=t=>'<button class="nvX" data-a="x" aria-label="Cerrar">✕</button><h1>Navidad Real de Yagui</h1><div class="tabs">'+[['ini','🎅 Hoy'],['cam','🎁 Premios'],['rank','🏆 Ranking']].map(([k,n])=>`<button class="btn sm ${k==t?'on':''}" data-a="t_${k}">${n}${k=='cam'&&listos().length?`<em>${listos().length}</em>`:''}</button>`).join('')+'</div>';
function panel(t=tab){
 const sc=t==tab?box?.querySelector('.box')?.scrollTop||0:0;tab=t;playing=false;const c=D.c||{},p=D.p||{},d=day(),P2=pts(),L=listos();
 let h=nav(t);
 if(t=='ini'){
  const hecho=[c['k'+dn()],c['d'+d],c['g'+d],c['mm'+d],...DAILY.map((_,i)=>c['D'+i+'_'+d])].filter(Boolean).length;
  h+=ART+(on()?`<div class="time" id="nvT">${left()}</div>`:'<p><b>El evento terminó. Reclama lo que te falte antes del 14 de enero.</b></p>');
  h+='<p><b>Cómo funciona:</b> completa las tareas, gana ⭐ estrellas y abre premios cada vez más grandes.</p>';
  const falta=DAILY.findIndex((x,i)=>!c['D'+i+'_'+d]);
  const sig=!on()?null:L.length?[`Tienes ${L.length} premio(s) esperando`,'todo','Reclamar']:!c.gift?['Abre tu regalo de bienvenida','gift','Abrir']:!c['k'+dn()]?['Abre el regalo de hoy','cal','Abrir']:!c['d'+d]?['Gira la ruleta','spin_ver','Ver ruleta']:!c['g'+d]?['Juega a atrapar regalos','play','Jugar']:!c['mm'+d]?['Juega a la memoria','mem','Jugar']:falta>=0?[DAILY[falta][0],'jugar','Ir a jugar']:null;
  const rs=Math.ceil((864e5-(now()-5*36e5)%864e5)/6e4);
  if(on())h+=sig?`<div class="row sig"><span><small>SIGUIENTE PASO</small><br><b>${sig[0]}</b></span>${btn(sig[1],sig[2])}</div>`:'<div class="row sig"><span><b>🎉 ¡Completaste todo hoy!</b><br><small>Vuelve mañana por más.</small></span></div>';
  if(on())h+=`<p><small>Las tareas diarias se renuevan en ${rs/60|0} h ${rs%60} min</small></p>`;
  if(!c.gift&&sig?.[1]!='gift')h+=row('🎀 <b>Regalo de bienvenida</b><br><small>2500 monedas y 5 gemas</small>',btn('gift','Abrir',!on()));
  h+=`<h2>Hoy llevas ${hecho} de 8</h2><progress value="${hecho}" max="8"></progress>`
  +row(`📅 <b>Regalo del día ${dn()+1}</b><br><small>${txt(DIA(dn()))}</small>`,btn('cal',c['k'+dn()]?'✓ Listo':'Abrir',c['k'+dn()]||!on()))
  +`<h2>Juega Parchís</h2>`+DAILY.map(([n,k,q,r],i)=>{const v=Math.min(p[k+d]||0,q),ok=c['D'+i+'_'+d];return row(`${n} (${v}/${q})<br><small>${txt(r)}</small><progress value="${v}" max="${q}"></progress>`,ok?btn('no','✓ Listo',1):v>=q?btn('D'+i,'Reclamar'):btn('jugar','Ir a jugar',!on()))}).join('')
  +`<h2>Diversión rápida</h2><div class="grid">${tile('spin_ver','🎡',c['d'+d]?'✓ Girada':'Ruleta',0,!c['d'+d])}${tile('play','🎁',c['g'+d]?'✓ Atrapa':'Atrapa<br><small>500 monedas</small>',!on())}${tile('mem','🧠',c['mm'+d]?'✓ Memoria':'Memoria<br><small>3 gemas</small>',!on())}</div><p id="nvS">Atrapa: toca 15 regalos en 20 s y evita las bombas. Memoria: 6 parejas en 18 turnos.</p><div id="nvG" style="display:none"></div><div id="nvR"></div>`;
 }
 if(t=='cam'){const nx=LV.findIndex((r,i)=>P2<(i+1)*PASO);
  h+=`<h2>⭐ ${P2} estrellas</h2><p>${nx<0?'¡Llegaste al último nivel!':`Te faltan <b>${(nx+1)*PASO-P2}</b> para el nivel ${nx+1}: <b>${txt(LV[nx])}</b>`}</p><progress value="${nx<0?PASO:P2%PASO}" max="${PASO}"></progress><p><small>+10 por cada premio reclamado · +5 por partida · +10 extra por victoria</small></p>`;
  if(L.length)h+=btn('todo',`Reclamar todo (${L.length})`);
  h+='<h2>Niveles</h2>'+LV.map((r,i)=>row(`<b>Nivel ${i+1}</b> · ⭐ ${(i+1)*PASO}<br><small>${txt(r)}</small>`,btn('L'+i,c['L'+i]?'✓':P2<(i+1)*PASO?'🔒':'Reclamar',c['L'+i]||P2<(i+1)*PASO||!can()))).join('')
  +'<h2>Retos de todo el evento</h2>'+MIS.map(([n,k,q,r],i)=>{const v=p[k]||0;return row(`${n} (${Math.min(v,q)}/${q})<br><small>${txt(r)}</small><progress value="${v}" max="${q}"></progress>`,btn('m'+i,c['m'+i]?'✓':'Reclamar',v<q||c['m'+i]||!can()))}).join('')}
 modal(h);if(sc)box.classList.add('quieto');box.querySelector('.box').scrollTop=sc;
}
function ruleta(){
 const c=D.c||{},d=day(),n=RULETA.length,z=document.getElementById('nvR');
 z.innerHTML=`<div style="font-size:24px">▼</div><div id="nvW" style="background:conic-gradient(${RULETA.map((_,i)=>`${i%2?'#e02f35':'#1f8a4c'} ${i*360/n}deg ${(i+1)*360/n}deg`)})">${RULETA.map((r,i)=>`<i style="transform:rotate(${(i+.5)*360/n-90}deg)">${r.x?r.x.split(' ')[0]:r.c?r.c+' 🪙':r.g+' 💎'}</i>`).join('')}</div><p>${c['d'+d]?'Hoy ganaste: '+c['d'+d]+'. Vuelve mañana.':'Tienes 1 giro hoy'}</p>`+btn('spin','Girar',c['d'+d]||!on());
 z.scrollIntoView({block:'nearest'});
}
async function spin(){
 if(spinning)return;spinning=true;const n=RULETA.length,i=crypto.getRandomValues(new Uint32Array(1))[0]%n,w=document.getElementById('nvW'),key='d'+day();
 const before=(D.c||{})[key];await claim(key,RULETA[i]);
 if(!before&&(D.c||{})[key]){const fin=`rotate(${1800-(i+.5)*360/n}deg)`;w.animate([{transform:'rotate(0deg)'},{transform:fin}],{duration:3500,easing:'cubic-bezier(.15,.7,.1,1)',fill:'forwards'});await new Promise(r=>setTimeout(r,3700));fiesta(RULETA[i])}
 spinning=false;if(w.isConnected)panel('ini');
}
async function win(key,r,m){m.textContent='¡Ganaste!';if(on()&&!(D.c||{})[key]){await claim(key,r);m.textContent='¡Ganaste '+txt(r)+'!';if(m.isConnected)panel('ini')}else m.textContent='¡Ganaste! El premio de hoy ya es tuyo.'}
function play(ic='🎁',meta=15,key='g',r={c:500},cada=600){
 if(playing)return;playing=true;let n=0,t=20;const g=document.getElementById('nvG'),m=document.getElementById('nvS');g.innerHTML='';g.style.display='';
 const show=()=>m.textContent=`${ic} ${n}/${meta} · ${t} s`;show();g.scrollIntoView({block:'nearest'});
 const a=setInterval(()=>{const b=document.createElement('button'),bad=Math.random()<.18;b.textContent=bad?'💣':ic;b.style.left=Math.random()*80+'%';b.onpointerdown=()=>{n=bad?Math.max(0,n-3):n+1;b.remove();show()};g.append(b);b.animate([{transform:'translateY(0)'},{transform:'translateY(340px)'}],{duration:2600,fill:'forwards'}).onfinish=()=>b.remove()},cada);
 const z=setInterval(()=>{t--;show();if(t>0&&g.isConnected)return;clearInterval(a);clearInterval(z);playing=false;if(!g.isConnected)return;g.innerHTML='';
  if(n>=meta)win(key+day(),r,m);else m.textContent=`${n}/${meta}. Inténtalo otra vez.`},1000);
}
function memoria(){
 if(playing)return;const g=document.getElementById('nvG'),m=document.getElementById('nvS');let open=[],turn=0,ok=0;
 const cards=['🎅','🎄','⛄','🦌','🎁','🔔'].flatMap(x=>[x,x]).sort(()=>Math.random()-.5);
 g.style.display='contents';g.innerHTML='<div class="grid"></div>';m.textContent='Encuentra las parejas. Turnos: 0/18';
 cards.forEach(x=>{const b=document.createElement('button');b.className='tile';b.innerHTML='<b>❔</b>';b.onclick=()=>{
  if(open.length>1||b.dataset.v||turn>=18)return;b.dataset.v=x;b.innerHTML=`<b>${x}</b>`;open.push(b);if(open.length<2)return;
  turn++;m.textContent=`Turnos: ${turn}/18`;const[u,v]=open;
  if(u.dataset.v==v.dataset.v){open=[];if(++ok==6)return win('mm'+day(),{g:3},m)}else setTimeout(()=>{for(const e of open){delete e.dataset.v;e.innerHTML='<b>❔</b>'}open=[]},700);
  if(turn>=18)m.textContent='Sin turnos. Toca Memoria para reintentar.'};g.firstChild.append(b)});
}
setInterval(()=>{const e=document.getElementById('nvT');if(e)e.innerHTML=left()},1000);
const prize=i=>i==0?{x:'Rey de la Navidad',t:'reyn'}:i==1?{x:'Marco dorado navideño',f:'ndo'}:i==2?{c:5000}:i<10?{x:'Insignia navideña',t:'insn'}:null;
const esc=s=>String(s).replace(/[&<>"]/g,m=>'&#'+m.charCodeAt(0)+';');
let lista=[];
function ranking(){
 const i=lista.findIndex(x=>x[0]==uid);
 modal(`${nav('rank')}<h2>Clasificación por victorias</h2>`+(lista.slice(0,10).map(([u,x],n)=>`<div class="row"><span>${n+1}. ${esc(x.n)}</span><b>${x.w} victorias</b></div>`).join('')||'<p>Gana una partida para aparecer.</p>')+
 `<p>Tu puesto: ${i<0?'sin clasificar':i+1}</p>`+(now()>=CFG.fin&&i>=0&&prize(i)?`<button class="btn sm" data-a="prize">Reclamar premio</button>`:'')+`<p><small>1.º título Rey de la Navidad, 2.º marco dorado, 3.º 5000 monedas, 4.º a 10.º insignia. Se reclaman del 7 al 13 de enero.</small></p>`);
}
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
 if(a=='x')return box.remove();
 if(a=='jugar'){box.remove();return document.getElementById('hPlay')?.click()}
 if(a=='open'||a=='back')return panel('ini');
 if(a=='t_rank')return ranking();
 if(a.startsWith('t_'))return panel(a.slice(2));
 if(a=='prize'){const i=lista.findIndex(x=>x[0]==uid);await claim('rank',prize(i));return ranking()}
 if(a=='todo'){let n=0;for(let v=0;v<3;v++)for(const[k,r]of listos()){await claim0(k,r);if(D.c?.[k])n++}if(n)fiesta({x:n+' premios'});return panel()}
 if(a[0]=='L'||a[0]=='D'||/^m\d/.test(a)){const l=listos().find(([k])=>k==a||a[0]=='D'&&k==a+'_'+day());if(l)await claim(...l);return panel()}
 if(!on())return;
 if(a=='spin_ver')return ruleta();
 if(a=='spin')return spin();
 if(a=='play')return play();
 if(a=='mem')return memoria();
 if(a=='gift')await claim('gift',{c:2500,g:5});
 else if(a=='cal')await claim('k'+dn(),DIA(dn()));
 panel();
});
function hook(){
 const prev=window.__mis;
 window.__mis=function(k){
  if(on()&&['play','win','cap'].includes(k)){
   for(const q of[k,k+day()])runTransaction(R(P()+'/p/'+q),v=>(v||0)+1).catch(()=>{});
   if(k=='win')runTransaction(R('navidad_rank/'+uid),v=>({n:JSON.parse(localStorage.getItem('parchis_users')||'{}')[SES]?.n||'Jugador',w:(v?.w||0)+1,at:serverTimestamp()})).catch(()=>{});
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
  const all=[...LV,...RULETA,...MIS.map(m=>m[3]),...[0,1,3].map(prize)];Object.values(D.c||{}).forEach(v=>{const r=all.find(x=>x.x==v);if(r)window.__yxGive?.(r)});
  if(now()<CFG.ini||now()>=CFG.cierre)return;
  document.head.insertAdjacentHTML('beforeend','<style>'+css+'</style>');
  document.body.insertAdjacentHTML('beforeend',`<button type="button" id="nvBtn" data-a="open" aria-label="Evento de Navidad">${TREE}</button>`);
  setInterval(()=>{const h=document.getElementById('home'),b=document.getElementById('nvBtn'),v=h&&!h.classList.contains('hide')&&h.getClientRects().length&&getComputedStyle(h).visibility!='hidden'&&getComputedStyle(h).opacity!='0';const n=on()?listos().length+(D.c?.['k'+dn()]?0:1)+(D.c?.['d'+day()]?0:1):listos().length;b.dataset.n=n||'';b.style.setProperty('display',v?'block':'none','important')},300);
  if(on()){document.body.classList.add('nvT');document.body.insertAdjacentHTML('beforeend','<div class="nvS"></div>');hook();
   if(!D.c?.gift)modal(`<h1>¡Feliz Navidad!</h1><p>Gracias por formar parte de Yagui Parchís. Tenemos un regalo especial para ti.</p><p style="color:#cfaeff">${GIFT}</p><button class="btn sm" data-a="gift">Reclamar regalo</button>`)}
 },()=>showToast('Evento: faltan las reglas de Firebase'));
 onValue(R('navidad_rank'),s=>{lista=Object.entries(s.val()||{}).sort((a,b)=>b[1].w-a[1].w)},()=>{});
},1000);
