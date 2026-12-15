/* Home page: the works on a turning record (Gallery) or as a List, and a details panel
   with an Explore section that opens when a work is clicked. Data: assets/works.js. */
(function(){
  var W=window.WORKS||[],g=document.getElementById('gallery'),rec=document.getElementById('record'),l=document.getElementById('list'),peek=document.querySelector('.peek');
  var touch=window.matchMedia('(hover: none)').matches,still=window.matchMedia('(prefers-reduced-motion: reduce)');
  function pic(w){return 'assets/works/'+w.slug+'.svg'}
  function href(w){return 'studies/'+w.slug+'/'}

  // ---- details panel
  var info=document.getElementById('info'),shade=document.getElementById('shade'),last=null,open=false;
  function fact(dl,k,v){if(!v)return;var dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=k;dd.textContent=v;dl.appendChild(dt);dl.appendChild(dd)}
  function show(i,from){
    var w=W[i];if(!w)return;last=from||document.activeElement;
    var im=document.getElementById('info-img');im.src=pic(w);im.alt=w.alt||w.name;im.style.objectPosition=(w.px||'50%')+' 50%';
    document.getElementById('info-name').textContent=w.name;
    var dl=document.getElementById('info-facts');dl.textContent='';
    fact(dl,'Kind',w.kind);fact(dl,'Place',w.place);fact(dl,'Added',w.date);
    document.getElementById('info-desc').textContent=w.desc||'';
    var go=document.getElementById('info-go');go.href=href(w);go.textContent=w.go||'Explore';
    info.hidden=false;shade.hidden=false;info.scrollTop=0;
    requestAnimationFrame(function(){requestAnimationFrame(function(){info.classList.add('on');shade.classList.add('on')})});
    open=true;document.getElementById('info-x').focus({preventScroll:true});
  }
  function hide(){
    if(!open)return;open=false;info.classList.remove('on');shade.classList.remove('on');
    setTimeout(function(){if(!open){info.hidden=true;shade.hidden=true}},still.matches?0:420);
    if(last&&last.focus)last.focus({preventScroll:true});
  }
  document.getElementById('info-x').addEventListener('click',hide);
  shade.addEventListener('click',hide);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&open)hide()});
  // swipe the iPhone sheet down to close it
  var sy=null;
  info.addEventListener('touchstart',function(e){sy=info.scrollTop<=0?e.touches[0].clientY:null},{passive:true});
  info.addEventListener('touchend',function(e){if(sy!==null&&e.changedTouches[0].clientY-sy>90)hide();sy=null},{passive:true});

  // ---- the record
  var N=W.length,lw=rec.querySelector('.lw'),cur=-1;
  W.forEach(function(w,i){
    var a=document.createElement('a');a.className='slot';a.href=href(w);a.setAttribute('role','listitem');
    a.setAttribute('aria-label',w.name+', '+w.kind+'. Open details');a.dataset.i=i;
    a.style.setProperty('--a',(360*i/N)+'deg');a.style.setProperty('--px',w.px||'50%');
    a.innerHTML='<span class="disc"><img alt="" decoding="async"></span>';a.querySelector('img').src=pic(w);
    rec.appendChild(a);
  });
  function label(i){
    if(i===cur||!W[i])return;cur=i;var old=lw.firstElementChild,nu=document.createElement('span');
    nu.textContent=W[i].name;
    if(still.matches||!old){lw.textContent='';lw.appendChild(nu);return}
    nu.className='in';lw.appendChild(nu);old.className='out';
    requestAnimationFrame(function(){requestAnimationFrame(function(){nu.className=''})});
    setTimeout(function(){old.remove()},600);
  }
  // the work nearest the top of the record is the one the label names
  function topmost(a){var k=Math.round(((-a%360)+360)%360/(360/N))%N;return k}
  var ang=0,vel=0,BASE=6,hover=false,drag=null,t0=0,moved=false;   // BASE: degrees a second (one turn a minute)
  function set(){rec.style.setProperty('--spin',ang.toFixed(3)+'deg');if(!hover)label(topmost(ang))}
  function step(t){
    var dt=Math.min(0.05,(t-(t0||t))/1000);t0=t;
    if(!drag&&!g.hidden){
      if(Math.abs(vel)>0.5){ang+=vel*dt;vel*=Math.pow(0.12,dt)}
      else if(!hover&&!open&&!still.matches)ang+=BASE*dt;
      set();
    }
    requestAnimationFrame(step);
  }
  set();requestAnimationFrame(step);

  rec.addEventListener('mouseover',function(e){if(touch)return;var s=e.target.closest('.slot');hover=!!s;if(s)label(+s.dataset.i)});
  rec.addEventListener('mouseleave',function(){hover=false});
  rec.addEventListener('focusin',function(e){var s=e.target.closest('.slot');if(s){hover=true;label(+s.dataset.i)}});
  rec.addEventListener('focusout',function(){hover=false});

  var hint=g.querySelector('.hint');if(hint)hint.textContent=touch?'Tap a work to open it. Swipe round to spin.':'Click a work to open it. Drag to spin.';
  // drag or swipe turns the record; a press that barely moves is a click
  function angle(e){var r=rec.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI}
  rec.addEventListener('pointerdown',function(e){
    if(e.button>0)return;drag={a:angle(e),x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};moved=false;vel=0;
  });
  window.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>6){moved=true;rec.classList.add('drag');try{rec.setPointerCapture(e.pointerId)}catch(_){}}
    if(!moved)return;
    var a=angle(e),d=a-drag.a;if(d>180)d-=360;if(d<-180)d+=360;
    var now=performance.now(),dt=Math.max(1,now-drag.t)/1000;
    ang+=d;vel=vel*0.6+(d/dt)*0.4;drag.a=a;drag.t=now;set();
  });
  function up(e){if(!drag||e.pointerId!==drag.id)return;drag=null;rec.classList.remove('drag');if(!moved)vel=0;vel=Math.max(-720,Math.min(720,vel))}
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  rec.addEventListener('click',function(e){
    var s=e.target.closest('.slot');if(!s)return;e.preventDefault();
    if(moved){moved=false;return}
    show(+s.dataset.i,s);
  });
  rec.addEventListener('dragstart',function(e){e.preventDefault()});

  // ---- List
  W.forEach(function(w,i){
    var li=document.createElement('li'),a=document.createElement('a');a.href=href(w);a.dataset.pic=pic(w);a.dataset.i=i;
    a.innerHTML='<span class="th"><img alt="" loading="lazy"></span><span class="nm"></span><span class="k"></span><span class="pl"></span><span class="yr"></span>';
    a.querySelector('.th img').src=pic(w);a.querySelector('.nm').textContent=w.name;a.querySelector('.k').textContent=w.kind;
    a.querySelector('.pl').textContent=w.place;a.querySelector('.yr').textContent=w.year;
    li.appendChild(a);l.appendChild(li);
  });
  l.addEventListener('click',function(e){var a=e.target.closest('a');if(!a)return;e.preventDefault();if(peek)peek.classList.remove('on');show(+a.dataset.i,a)});
  if(peek&&!touch){
    var img=peek.querySelector('img');
    l.addEventListener('mouseover',function(e){var a=e.target.closest('a');if(a){img.src=a.dataset.pic;peek.classList.add('on')}});
    l.addEventListener('mouseleave',function(){peek.classList.remove('on')});
    l.addEventListener('mousemove',function(e){peek.style.left=e.clientX+'px';peek.style.top=e.clientY+'px'});
  }

  // ---- Gallery | List switch, remembered
  var KEY='parrochoView',bs=document.querySelectorAll('.views button');
  function view(v){g.hidden=v!=='gallery';l.hidden=v!=='list';bs.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.view===v))});if(peek)peek.classList.remove('on')}
  var v='gallery';try{v=localStorage.getItem(KEY)||'gallery'}catch(e){}
  view(v);
  bs.forEach(function(b){b.addEventListener('click',function(){view(b.dataset.view);try{localStorage.setItem(KEY,b.dataset.view)}catch(e){}})});
})();
