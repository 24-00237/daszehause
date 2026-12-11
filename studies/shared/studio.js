/* Design Studies: shared tools for every study page.
   Load it in <head>, before the page's own scripts:
     <script src="../shared/studio.js" data-study="zuhause"></script>
   It adds two chips after "Save image" in the page's Show menu:
   - Share this setup: copies a link that carries the page's saved design (S) and scene (V).
     Opening that link puts that setup in place and keeps the visitor's own to go back to.
   - Revisions: a timeline of the study's past versions, loaded straight from this repo's
     git history (raw.githubusercontent.com) into a live, sealed-off frame.
   A new study: add it to REG below (its localStorage keys, title, revisions) and add the tag. */
(function(){
'use strict';
if(window.__studioRev)return; // inside a revision frame: stay out of the way
const me=document.currentScript,STUDY=me&&me.dataset.study,REPO='24-00237/daszehause',
 /* the studies folder, wherever the site is served (parrocho.org/studies/, a local preview…) */
 SITE=new URL('../',(me&&me.src)||location.href).href;

/* Revisions: [commit, folder the page lived in then, date, what changed]. The newest stop is always the live page.
   The folder is the repo path at that commit: 'zuhause/' before the 11 Dec 2026 move, 'studies/zuhause/' after it. */
const REG={
 zuhause:{t:'das Zuhause',s:'zuhauseS2',v:'zuhauseV',now:'The cistern view draws the house above as X-ray lines.',rev:[
  ['5a62832bd35f125948c47b9fde0e88d4e6b578df','','24 Nov 2026','First version on GitHub. The first two idea batches were already in: the colonnade, the diagonal pool, the cistern with its hanging glass chamber, the glass elevator core, the skylight and the roof solar.'],
  ['1fd536dddb837be22a1aeee0fc1ae25851de22e5','','24 Nov 2026','Study E, the first-home version, with a rough cost. Railings, a staff wing, a water loop, heat control, a smart home and the phase timeline.'],
  ['78df6b62eed398d7dfc9014a6a659bec25835a2a','','24 Nov 2026','Light shaft, water channel, tea house, cinema, stargazing deck and cornerstone. Walk-through, compare and the sun study.'],
  ['e2a4fcb7f6a11d2b2f6009a77c815c47d651e8e1','','24 Nov 2026','Cellar, engawa, rain room, seasonal planting and the orchid desk. Time-lapse, rain mode and material cards.'],
  ['eaa6e2510f677d3621f1de48a25753a6f00c54a6','','24 Nov 2026','Langit, the sky room. The cellar moved clear of the chamber behind a glass bridge; a library stair, bedrooms in the glass room and roller storm shutters.'],
  ['3e41d79c360ce5325158570194dc6c9c751fb0c6','','25 Nov 2026','A void round the core, a security and data room, elevator doors across the void, and storm shutters floor by floor.'],
  ['d53fd3c78c31b82dbf7ca132731ef1a263c817c8','zuhause/','25 Nov 2026','Its own page in Design Studies, with a title card and the controls gathered into Camera, Show and Tools menus.'],
  ['5f23b2daba2aeac166bb6e90c9fd1717a21e2efd','zuhause/','26 Nov 2026','The cistern can flood to 200%, with solid ground in the half section.']]},
 fernweh:{t:'Fernweh',s:'fernwehS',v:'fernwehV',now:'Kept in step with the other studies since 25 Nov.',rev:[
  ['d1b505e4712390b7ea8fe84c88d645ac203986ce','fernweh/','25 Nov 2026','First drawing of the explorer yacht, docked at das Zuhause.'],
  ['23d88d5eb6043bd9266ac36c95f7c072c86a3c3c','fernweh/','25 Nov 2026','A new base design: dark gloss hull, two decks, 40 m wings and a raked bow. The Philippine flag corrected.'],
  ['ba872b981b60190c6f3d0df453765f650d37fe37','fernweh/','25 Nov 2026','The 25-idea batch.'],
  ['3dd9437188ec995765c9af94ac59ca087deefabd','fernweh/','25 Nov 2026','An underwater observatory and 15 more ideas. The observatory came out again in the next revision.'],
  ['c9280a5fae63848dee93d11098118129f98d9c59','fernweh/','25 Nov 2026','Grouped menus, a performance mode, the loading screen, the tour and share previews.']]},
 bergruhe:{t:'Bergruhe',s:'bergruheS',v:'bergruheV',now:'Look up from any view, Heimweg in the garage, and X-ray ghost lines.',rev:[
  ['64647eaf7fbcce9b0babcc070e9c61a876ef38cb','bergruhe/','25 Nov 2026','First drawing of the Alpine cabin.']]},
 heimweg:{t:'Heimweg',s:'heimwegS',v:'heimwegV',now:'A tyre width option, and no gap at the open doorways.',rev:[
  ['d08efb8a4c3cd65ed7a6d0a35a86149f39484e2e','heimweg/','26 Nov 2026','First drawing of the off-roader.'],
  ['75d58130715cc06536513ea8429a0dbb8ed15fc5','heimweg/','26 Nov 2026','Doors that open properly, with their own glass and a doorway.'],
  ['cd029b81d1473c7794a14f50d4007a023c18b81c','heimweg/','26 Nov 2026','A real cabin to sit in, a boot under a lift-up tailgate, and a steeper approach angle.'],
  ['abf18692f7d797e31be2add0d92ff0f4607e6da4','heimweg/','26 Nov 2026','A real B-pillar, a side-hinged tailgate, side tail lights, a taller stance and step boards.'],
  ['7ba4a0a033c32e4e96b8053f8514a42a733ce996','heimweg/','26 Nov 2026','Rear lamps, the spare wheel and high-lift jack, a 2.75 m base height and expedition gear.'],
  ['46bd1e6212e794e5226b47fd74e255110c7a8f1a','heimweg/','26 Nov 2026','A wider body, a wider track and chunky flares.']]},
 denkraum:{t:'Denkraum',s:'denkraumS',v:'denkraumV',now:'Opens on the facade at night, with streets, traffic, trees and lamps below.',rev:[
  ['6e24aaaae7cf5f26f747d5a4828b878000d6c078','denkraum/','26 Nov 2026','First drawing of the studio round its vault.']]},
 geborgenheit:{t:'Geborgenheit',s:'geborgenheitS',v:'geborgenheitV',now:'Drawn once, on 27 Nov, and kept in step with the other studies since.',rev:[]},
 sternweh:{t:'Sternweh',s:'sternwehS',v:'sternwehV',now:'Finishing touches: a faster first paint and eased light between views.',rev:[
  ['9e476da1b7bda6cc4f8df9899b4b0c630cc9b226','sternweh/','27 Nov 2026','First drawing of the observatory home in the Atacama.'],
  ['4e546439113ee2b0d1f6df4b992bb814a2e0ab64','sternweh/','28 Nov 2026','First critique: structure, heat, floods, circulation, light and views.'],
  ['0091cdaf87a42fc2f2b3cea55d37e29ff216c5e6','sternweh/','28 Nov 2026','Second critique: glass sizes, heat, light locks, the arrival and water.'],
  ['bacd6aafa1de728ebc3ce75245c2b8e32e0eeb44','sternweh/','28 Nov 2026','Third critique: a lighter lens, a clean sky, doors, fire and floods.']]},
 durchfahrt:{t:'Durchfahrt',s:'durchfahrtS',v:'durchfahrtV',now:'Installs as a home-screen app.',rev:[
  ['01a8167e8730fd676d24b05e7f5c6006a41e03ac','durchfahrt/','28 Nov 2026','First drawing: the network map, the journey timer, the 3D train and the typhoon story run.'],
  ['c5572c3f1e34fa08344fb01d183793eadd331bb0','durchfahrt/','28 Nov 2026','First critique: water-only crossings, slip order, the cab, the pods, a sectioned station and sound.'],
  ['17fb003fbd42898f89d0de72c891ec5d8c9b2e4d','durchfahrt/','28 Nov 2026','Second critique: a route true to the land, timer changes, orange stripes and the story express.'],
  ['f452820b760112f0024bb395bea34b61573cd0c4','durchfahrt/','28 Nov 2026','Keeping the line clear, and the third critique: cab screens with real slip times.']]},
 endlich:{t:'Endlich',s:'endlichS',v:'endlichV',now:'The vines drawn as vines: real plants with trunks and grapes near the drive, a leafy canopy beyond, swaying in the wind.',rev:[
  ['8ab48468daffbe2f12c4a440315451af501de348','endlich/','11 Dec 2026','First drawing: the ring sunk into the vineyards by Lake Neusiedl, an embassy for each place, and the two drawn sheets.'],
  ['e690f43ad33b05209630720dd23d9e147ded8663','endlich/','11 Dec 2026','Warm afternoon light, wider windows, a planted roof, a limestone court and colonnade options.'],
  ['c98215a36e34fc4f3262e21302c62ed0ef9343e1','endlich/','11 Dec 2026','A limestone neoclassical facade and portico, a freestanding Doric colonnade, solar turned to the east and six turbines.'],
  ['1a7d72326fc932745bbcb2895b6fd98c0e20d8fb','endlich/','11 Dec 2026','The colonnade bowed round the house, with round arched heads on every window and the front door.'],
  ['44f06f9c73568cde376f02e0c12dbc191165ebcd','studies/endlich/','11 Dec 2026','The cornice and carvings built on the colonnade; the entry hall view beside the round table.']]}
};
const R=REG[STUDY];if(!R)return;
const BK='studioMine:'+STUDY,LS=window.localStorage;
const get=k=>{try{return LS.getItem(k)}catch(e){return null}},put=(k,v)=>{try{v==null?LS.removeItem(k):LS.setItem(k,v)}catch(e){}};

/* ---------- encoding: JSON, deflated where the browser can, as base64url ---------- */
const b64=u=>{let s='';for(let i=0;i<u.length;i++)s+=String.fromCharCode(u[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const unb64=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const pipe=async(u,st)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(st)).arrayBuffer());
async function encode(o){const u=new TextEncoder().encode(JSON.stringify(o));
 if(window.CompressionStream)try{return 'z'+b64(await pipe(u,new CompressionStream('deflate-raw')))}catch(e){}
 return 'j'+b64(u)}
async function decode(c){let u=unb64(c.slice(1));if(c[0]==='z')u=await pipe(u,new DecompressionStream('deflate-raw'));else if(c[0]!=='j')throw 0;return JSON.parse(new TextDecoder().decode(u))}
/* Only plain values (and one level of objects of plain values) go through; each page checks types itself too. */
const prim=x=>x===null||typeof x==='boolean'||(typeof x==='number'&&isFinite(x))||(typeof x==='string'&&x.length<200);
function tidy(o){if(!o||typeof o!=='object'||Array.isArray(o))return null;const r={};let n=0;
 for(const k in o){if(++n>300||k.length>40)break;const x=o[k];
  if(prim(x))r[k]=x;else if(x&&typeof x==='object'&&!Array.isArray(x)){const y={};for(const j in x)if(prim(x[j]))y[j]=x[j];r[k]=y}}
 return r}

/* ---------- opening a shared link ---------- */
function sharedCode(){const m=location.hash.match(/[#&]setup=([A-Za-z0-9_-]+)/);return m&&m[1]}
async function openShared(code){
 const hide=document.documentElement.style;hide.visibility='hidden';
 try{const p=await decode(code);if(!p||p.t!==STUDY)throw 0;
  if(get(BK)===null)put(BK,JSON.stringify({s:get(R.s),v:get(R.v)})); // keep the visitor's own setup, once
  const s=tidy(p.s),v=tidy(p.v);put(R.s,s?JSON.stringify(s):null);put(R.v,v?JSON.stringify(v):null);
  history.replaceState(null,'',location.pathname+location.search);location.reload()}
 catch(e){hide.visibility='';history.replaceState(null,'',location.pathname+location.search);whenReady(()=>toast('This shared link could not be opened. You are looking at your own setup.'))}}
const first=sharedCode();if(first)openShared(first);
addEventListener('hashchange',()=>{const c=sharedCode();if(c)openShared(c)});

/* ---------- styles ---------- */
const css=`
.stu-bar{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 24px);padding:8px 10px 8px 14px;border-radius:8px;background:var(--panel,#f8f3ea);color:var(--ink,#221d18);border:1px solid var(--line,#cbbfac);box-shadow:0 6px 24px rgba(0,0,0,.18);font:500 13.5px/1.35 Archivo,system-ui,sans-serif}
.stu-b{font:600 13px Archivo,system-ui,sans-serif;min-height:34px;padding:0 12px;border-radius:6px;border:1px solid var(--line,#cbbfac);background:transparent;color:inherit;cursor:pointer}
.stu-b:hover{border-color:var(--ink,#221d18)}.stu-b.pri{background:var(--ink,#221d18);color:var(--panel,#f8f3ea);border-color:var(--ink,#221d18)}
.stu-b:focus-visible,.stu-rev input:focus-visible{outline:2px solid var(--acc,var(--glow,#b5742a));outline-offset:2px}
.stu-toast{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:100001;max-width:min(520px,calc(100vw - 24px));padding:10px 14px;border-radius:8px;background:var(--ink,#221d18);color:var(--panel,#f8f3ea);font:500 13.5px/1.4 Archivo,system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)}
.stu-toast input{display:block;width:100%;margin-top:8px;font:12px ui-monospace,monospace;padding:6px;border-radius:4px;border:0}
.stu-rev{position:fixed;inset:0;z-index:100000;display:flex;flex-direction:column;background:var(--bg,#efe7da);color:var(--ink,#221d18);font:15px/1.5 Archivo,system-ui,sans-serif}
.stu-rev header{display:flex;align-items:flex-start;gap:12px;padding:12px 16px;border-bottom:1px solid var(--line,#cbbfac)}
.stu-rev header div{flex:1}.stu-rev h2{margin:0;font:700 17px/1.25 Archivo,system-ui,sans-serif;font-stretch:115%;letter-spacing:.01em}
.stu-rev header p{margin:2px 0 0;color:var(--mute,#6d6457);font-size:13px}
.stu-stage{position:relative;flex:1;min-height:0;background:var(--panel,#f8f3ea)}
.stu-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--panel,#f8f3ea)}
.stu-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;color:var(--mute,#6d6457);font-size:14px}
.stu-msg b{display:block;color:var(--ink,#221d18);font:700 22px/1.2 Archivo,system-ui,sans-serif;font-stretch:115%;margin-bottom:6px}
.stu-rev footer{padding:10px 16px 14px;border-top:1px solid var(--line,#cbbfac);background:var(--bg,#efe7da)}
.stu-row{display:flex;align-items:center;gap:10px}.stu-row input{flex:1;accent-color:var(--acc,var(--glow,#b5742a))}
.stu-ticks{display:flex;justify-content:space-between;margin:0 54px 0 54px;font:600 11px Archivo,system-ui,sans-serif;letter-spacing:.06em;color:var(--mute,#6d6457)}
.stu-ticks span.on{color:var(--ink,#221d18)}
.stu-note{display:flex;gap:12px;align-items:baseline;margin:8px 0 0;font-size:14px;max-width:820px}
.stu-note b{flex:none;font:700 12px/1.4 Archivo,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;border:1px solid var(--ink,#221d18);border-radius:4px;padding:1px 6px}
.stu-note span{color:var(--ink,#221d18)}.stu-note i{font-style:normal;color:var(--mute,#6d6457)}
@media (max-width:600px){.stu-rev header{padding:10px 12px}.stu-rev footer{padding:8px 12px 12px}.stu-note{flex-direction:column;gap:4px;font-size:13.5px}.stu-ticks{margin:0 50px}}
.stu-fs{position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:9;display:flex;align-items:center;justify-content:center;width:30px;height:48px;padding:0;margin:0;border:1px solid var(--line,#cbbfac);border-right:0;border-radius:6px 0 0 6px;background:var(--panel,#f8f3ea);color:var(--ink,#221d18);opacity:.82;cursor:pointer;transition:opacity .2s,width .15s}
.stu-fs:hover,.stu-fs:focus-visible{opacity:1;width:34px}.stu-fs:focus-visible{outline:2px solid var(--acc,var(--glow,#b5742a));outline-offset:-4px}
.stu-fs svg{width:16px;height:16px;display:block}
html.stu-full,html.stu-full body{overflow:hidden!important}
html.stu-full #stage{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;z-index:99990!important}
html.stu-full #stage>:not(canvas,svg,#labs,#dims,.vig,.flash,.load,.titlecard,.cap,.stu-fs){display:none!important}
html.stu-full .stu-fs{opacity:.55;right:env(safe-area-inset-right,0px)}html.stu-full .stu-fs:hover,html.stu-full .stu-fs:focus-visible{opacity:1}
@media (max-width:600px){.stu-fs{width:26px;height:44px}}`;
function whenReady(f){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',f,{once:true}):f()}
whenReady(()=>{const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)});
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let toastT=0;
function toast(html,ms){document.querySelectorAll('.stu-toast').forEach(t=>t.remove());const t=el('div','stu-toast',html);t.setAttribute('role','status');document.body.appendChild(t);clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),ms||4200);return t}

/* After a shared link: a quiet bar until the visitor keeps it or goes back to their own. */
function sharedBar(){if(get(BK)===null)return;
 const b=el('div','stu-bar',`<span>You're looking at a shared setup of ${esc(R.t)}.</span><button class="stu-b pri" type="button">Keep it</button><button class="stu-b" type="button">Back to mine</button>`);
 const [keep,mine]=b.querySelectorAll('button');
 keep.onclick=()=>{put(BK,null);b.remove()};
 mine.onclick=()=>{let o={};try{o=JSON.parse(get(BK))||{}}catch(e){}put(R.s,o.s==null?null:o.s);put(R.v,o.v==null?null:o.v);put(BK,null);location.reload()};
 document.body.appendChild(b)}
whenReady(sharedBar);

/* ---------- Share this setup ---------- */
async function share(){
 let s=null,v=null;try{s=JSON.parse(get(R.s)||'null')}catch(e){}try{v=JSON.parse(get(R.v)||'null')}catch(e){}
 const url=location.origin+location.pathname+'#setup='+await encode({t:STUDY,s:tidy(s),v:tidy(v)});
 try{await navigator.clipboard.writeText(url);toast('Link copied. Whoever opens it sees '+esc(R.t)+' exactly as you have it now.')}
 catch(e){const t=toast('Copy this link to share your setup:<input readonly>',12000),i=t.querySelector('input');i.value=url;i.focus();i.select()}}

/* ---------- Revisions ---------- */
let sheet=null;const cache=new Map();
const shim=`<script>window.__studioRev=1;(function(){function mk(){var m={},s={getItem:function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null}};Object.defineProperty(s,'length',{get:function(){return Object.keys(m).length}});return s}var l=mk();${Object.keys(REG).map(k=>`l.setItem('${k}Tour','done');`).join('')}try{Object.defineProperty(window,'localStorage',{value:l,configurable:true})}catch(e){}try{Object.defineProperty(window,'sessionStorage',{value:mk(),configurable:true})}catch(e){}})()<\/script>`;
async function source(r){if(cache.has(r[0]))return cache.get(r[0]);
 const res=await fetch(`https://raw.githubusercontent.com/${REPO}/${r[0]}/${r[1]}index.html`);if(!res.ok)throw 0;
 let h=await res.text();const head=`<base href="${SITE}${r[1].replace(/^studies\//,'')}" target="_top">`+shim;
 h=/<head[^>]*>/i.test(h)?h.replace(/<head[^>]*>/i,m=>m+head):head+h;cache.set(r[0],h);return h}
function revisions(){
 if(sheet){sheet.remove();sheet=null}
 const stops=R.rev.concat([null]),n=stops.length,L=i=>i===n-1?'Now':String.fromCharCode(65+i);
 sheet=el('div','stu-rev',`<header><div><h2>Revisions · ${esc(R.t)}</h2><p>Every version on GitHub, rebuilt from the repository's history. Each one is live: orbit it, open its menus, try its options.</p></div><button class="stu-b" type="button" data-stx="close">Close</button></header>
<div class="stu-stage"><iframe title="Past revision" sandbox="allow-scripts allow-popups allow-downloads allow-top-navigation-by-user-activation"></iframe><div class="stu-msg"></div></div>
<footer><div class="stu-row"><button class="stu-b" type="button" data-stx="prev" aria-label="Earlier revision">‹</button><input type="range" min="0" max="${n-1}" step="1" aria-label="Revision"><button class="stu-b" type="button" data-stx="next" aria-label="Later revision">›</button></div>
<div class="stu-ticks">${stops.map((_,i)=>`<span>${L(i)}</span>`).join('')}</div><p class="stu-note"></p></footer>`);
 sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','Revisions of '+R.t);
 const fr=sheet.querySelector('iframe'),msg=sheet.querySelector('.stu-msg'),rg=sheet.querySelector('input'),note=sheet.querySelector('.stu-note'),ticks=sheet.querySelectorAll('.stu-ticks span');
 let want=-1,t=0;
 async function show(i){i=Math.max(0,Math.min(n-1,i));rg.value=i;ticks.forEach((s,j)=>s.classList.toggle('on',j===i));
  const r=stops[i];note.innerHTML=r?`<b>Rev ${L(i)}</b><span>${esc(r[3])} <i>${esc(r[2])}</i></span>`:`<b>Now</b><span>${esc(R.now)} <i>The study as it stands.</i></span>`;
  if(want===i)return;want=i;clearTimeout(t);
  if(!r){fr.removeAttribute('srcdoc');fr.style.visibility='hidden';msg.style.display='';msg.innerHTML=`<div><b>As it stands</b>${n>1?'Close this to go back to the live study.':'This is the first drawing of '+esc(R.t)+'. Later revisions will appear here.'}</div>`;return}
  fr.style.visibility='hidden';msg.style.display='';msg.innerHTML='<div>Loading Rev '+L(i)+'…</div>';
  t=setTimeout(async()=>{try{const h=await source(r);if(want!==i)return;fr.onload=()=>{if(want===i){fr.style.visibility='';msg.style.display='none'}};fr.srcdoc=h}
   catch(e){if(want===i){want=-1;msg.innerHTML='<div>Rev '+L(i)+' could not be loaded just now. Check the connection and try again.</div>'}}},280)}
 rg.oninput=()=>show(+rg.value);
 sheet.addEventListener('click',e=>{const x=e.target.closest('[data-stx]');if(!x)return;if(x.dataset.stx==='close')close();else show(+rg.value+(x.dataset.stx==='next'?1:-1))});
 const close=()=>{sheet.remove();sheet=null;document.removeEventListener('keydown',esc1,true)};
 const esc1=e=>{if(sheet&&e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}};
 document.addEventListener('keydown',esc1,true);
 sheet.addEventListener('keydown',e=>{if(e.target!==rg&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();show(+rg.value+(e.key==='ArrowRight'?1:-1))}e.stopPropagation()});
 ['keyup','keypress','wheel','pointerdown','click'].forEach(ev=>sheet.addEventListener(ev,e=>e.stopPropagation()));
 document.body.appendChild(sheet);show(0);sheet.querySelector('[data-stx=close]').focus()}

/* ---------- Full screen: a tab on the right edge of the view ---------- */
const D=document,H=D.documentElement;
const fsEl=()=>D.fullscreenElement||D.webkitFullscreenElement||null;
const canFs=()=>!!((D.fullscreenEnabled||D.webkitFullscreenEnabled)&&(H.requestFullscreen||H.webkitRequestFullscreen));
const ICON_IN='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1.75 5.5V1.75H5.5M10.5 1.75h3.75V5.5M14.25 10.5v3.75H10.5M5.5 14.25H1.75V10.5"/></svg>';
const ICON_OUT='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5.5 1.75V5.5H1.75M14.25 5.5H10.5V1.75M10.5 14.25V10.5h3.75M1.75 10.5H5.5v3.75"/></svg>';
let full=false,fsBtn=null;
function paint(){if(!fsBtn)return;const l=full?'Exit full screen':'Full screen';fsBtn.innerHTML=full?ICON_OUT:ICON_IN;fsBtn.setAttribute('aria-label',l);fsBtn.title=l+(full?' (Esc)':'');fsBtn.setAttribute('aria-pressed',full?'true':'false')}
function setFull(on){if(full===on)return;full=on;H.classList.toggle('stu-full',on);paint();
 requestAnimationFrame(()=>dispatchEvent(new Event('resize')))} // pages that size on window resize redraw at once
async function enter(){
 if(canFs())try{await(H.requestFullscreen?H.requestFullscreen({navigationUI:'hide'}):H.webkitRequestFullscreen());setFull(true);return}catch(e){}
 setFull(true); // no true full screen here: fill the browser window
 if(!canFs())toast('This browser keeps its own bars, so the view fills the window instead. Tap the tab on the right to come back.',5200)}
function leave(){setFull(false);if(fsEl())try{(D.exitFullscreen||D.webkitExitFullscreen).call(D)}catch(e){}}
function onFsChange(){if(fsEl())setFull(true);else if(full)setFull(false)}
D.addEventListener('fullscreenchange',onFsChange);D.addEventListener('webkitfullscreenchange',onFsChange);
addEventListener('keydown',e=>{if(e.key==='Escape'&&full&&!sheet)leave()},true); // browsers usually take Escape themselves in true full screen; this covers the rest
function addFs(){const st=D.getElementById('stage');if(!st||(fsBtn&&st.contains(fsBtn)))return;
 if(!fsBtn){fsBtn=el('button','stu-fs');fsBtn.type='button';fsBtn.dataset.stu='fs';
  fsBtn.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();full?leave():enter()});
  ['pointerdown','pointerup','mousedown','touchstart','wheel','dblclick'].forEach(ev=>fsBtn.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  paint()}
 st.appendChild(fsBtn)}
whenReady(addFs);

/* ---------- chips in the Show menu, after "Save image" (menus are rebuilt often, so keep watching) ---------- */
function closeMenus(){document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))}
function addChips(){for(const b of document.querySelectorAll('button')){
 if(b.textContent.trim()!=='Save image'||b.dataset.stu||b.closest('.stu-rev'))continue;
 const nx=b.nextElementSibling;if(nx&&nx.dataset.stu)continue;
 const mk=(label,fn)=>{const c=document.createElement('button');c.type='button';c.className=b.className.replace(/\bon\b/,'').trim();c.dataset.stu='1';c.textContent=label;
  c.addEventListener('click',e=>{e.preventDefault();closeMenus();fn()});return c};
 b.after(mk('Share this setup',share),mk('Revisions',revisions))}}
let q=0;whenReady(()=>{addChips();new MutationObserver(()=>{if(!q)q=requestAnimationFrame(()=>{q=0;addChips();addFs()})}).observe(document.body,{childList:true,subtree:true})});
window.STUDIO={share,revisions,fullscreen:on=>on===undefined?(full?leave():enter()):on?enter():leave()};
})();
