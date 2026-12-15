/* Home page: the works as square album covers on a turning ring (Gallery) or as a List, and a details panel
   with an Explore section that opens when a work is clicked. Data: assets/works.js. */
(function(){
  var W=window.WORKS||[],g=document.getElementById('gallery'),wrap=document.getElementById('ring-wrap'),ring=document.getElementById('ring'),l=document.getElementById('list'),peek=document.querySelector('.peek');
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

  // ---- the ring: square covers standing round a circle, each facing along its radius, turning slowly
  var N=W.length,cards=[],now=document.getElementById('now'),TILT=17;
  function build(R){
    var big=wrap.clientWidth>700,c=Math.round(R*(big?.4:.72));ring.textContent='';cards=[];
    for(var j=0;j<N;j++){
      var w=W[j],b=document.createElement('button');b.type='button';b.className='card';b.dataset.i=j;
      b.style.width=b.style.height=c+'px';b.style.setProperty('--px',w.px||'50%');
      b.style.transform='translate(-50%,-50%) rotateY('+(360*j/N)+'deg) translateZ('+R.toFixed(1)+'px) rotateY(90deg)';
      b.setAttribute('aria-label',w.name+', '+w.kind+'. Open details');
      b.innerHTML='<span class="cv"><img alt="" decoding="async"></span>';b.querySelector('img').src=pic(w);
      ring.appendChild(b);cards.push(b);
    }
  }
  // how much of the screen the ring covers right now, as drawn (perspective included)
  function bounds(){
    var t=1e9,bt=-1e9;cards.forEach(function(b){var r=b.getBoundingClientRect();if(r.height){t=Math.min(t,r.top);bt=Math.max(bt,r.bottom)}});
    return {t:t,b:bt,h:bt-t};
  }
  // size the ring so it, the hint under it and the footer all fit on one screen
  function fit(){
    if(g.hidden)return;
    var big=wrap.clientWidth>700,minR=50,R=Math.min(wrap.clientWidth*(big?.28:.33),380);
    var corner=document.querySelector('.corner');
    var foot=corner?window.innerHeight-corner.getBoundingClientRect().top:60,hh=g.getBoundingClientRect().bottom-wrap.getBoundingClientRect().bottom;
    var top=wrap.getBoundingClientRect().top+window.scrollY,avail=window.innerHeight-top-foot-hh-8;
    wrap.style.height='2000px';ring.style.top='1000px';set();
    for(var k=0;k<4;k++){
      build(R);var m=bounds();if(m.h<=avail||R<=minR)break;
      R=Math.max(minR,R*avail/m.h*.98);
    }
    var m=bounds(),wt=wrap.getBoundingClientRect().top,H=Math.max(m.h+16,avail);
    // centre what is drawn, not the ring's axis: perspective makes the near side larger
    var mid=(m.t+m.b)/2-wt;ring.style.top=(1000-(mid-H/2)).toFixed(1)+'px';wrap.style.height=Math.round(H)+'px';
  }
  var ang=0,vel=0,BASE=7,hover=false,drag=null,t0=0,moved=false;   // BASE: degrees a second
  function set(){ring.style.transform='rotateX('+(-TILT)+'deg) rotateY('+ang.toFixed(3)+'deg)'}
  function step(t){
    var dt=Math.min(0.05,(t-(t0||t))/1000);t0=t;
    if(!drag&&!g.hidden){
      if(Math.abs(vel)>0.5){ang+=vel*dt;vel*=Math.pow(0.15,dt)}
      else if(!hover&&!open&&!still.matches)ang+=BASE*dt;
      set();
    }
    requestAnimationFrame(step);
  }
  set();fit();requestAnimationFrame(step);
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(fit,150)});
  function name(i){if(i<0){now.textContent='';return}var w=W[i];now.textContent=w.name;var sm=document.createElement('small');sm.textContent=w.kind;now.appendChild(sm)}
  wrap.addEventListener('mouseover',function(e){if(touch)return;var b=e.target.closest('.card');hover=!!b;name(b?+b.dataset.i:-1)});
  wrap.addEventListener('mouseleave',function(){hover=false;name(-1)});
  wrap.addEventListener('focusin',function(e){var b=e.target.closest('.card');if(b){hover=true;name(+b.dataset.i)}});
  wrap.addEventListener('focusout',function(){hover=false;name(-1)});
  // drag or swipe sideways to turn it; a press that barely moves is a click
  wrap.addEventListener('pointerdown',function(e){if(e.button>0)return;drag={x:e.clientX,y:e.clientY,lx:e.clientX,t:performance.now(),id:e.pointerId,touch:e.pointerType==='touch'};moved=false;vel=0});
  window.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved){if(Math.hypot(dx,dy)<7)return;if(drag.touch&&Math.abs(dy)>Math.abs(dx)){drag=null;return}moved=true;wrap.classList.add('drag')}
    var d=(e.clientX-drag.lx)*.35,now2=performance.now(),dt=Math.max(1,now2-drag.t)/1000;
    ang+=d;vel=vel*.6+(d/dt)*.4;drag.lx=e.clientX;drag.t=now2;set();
  });
  function up(e){if(!drag||e.pointerId!==drag.id)return;drag=null;wrap.classList.remove('drag');if(!moved)vel=0;vel=Math.max(-540,Math.min(540,vel))}
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',function(e){if(drag&&e.pointerId===drag.id){drag=null;wrap.classList.remove('drag')}});
  wrap.addEventListener('click',function(e){var b=e.target.closest('.card');if(!b)return;if(moved){moved=false;return}show(+b.dataset.i,b)});
  wrap.addEventListener('dragstart',function(e){e.preventDefault()});
  var hint=g.querySelector('.hint');if(hint)hint.textContent=touch?'Tap a cover to open it. Swipe sideways to turn the ring.':'Click a cover to open it. Drag to turn the ring.';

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
    l.addEventListener('mouseover',function(e){var t=e.target.closest('.nm'),a=t&&t.closest('a');if(a){img.src=a.dataset.pic;peek.classList.add('on')}else peek.classList.remove('on')});
    l.addEventListener('mouseleave',function(){peek.classList.remove('on')});
    l.addEventListener('mousemove',function(e){peek.style.left=e.clientX+'px';peek.style.top=e.clientY+'px'});
  }

  // ---- Gallery | List switch, remembered
  var KEY='parrochoView',bs=document.querySelectorAll('.views button');
  function view(v){g.hidden=v!=='gallery';l.hidden=v!=='list';document.documentElement.classList.toggle('one',v==='gallery');if(v==='gallery'){window.scrollTo(0,0);fit()}bs.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.view===v))});if(peek)peek.classList.remove('on')}
  var v='gallery';try{v=localStorage.getItem(KEY)||'gallery'}catch(e){}
  view(v);
  bs.forEach(function(b){b.addEventListener('click',function(){view(b.dataset.view);try{localStorage.setItem(KEY,b.dataset.view)}catch(e){}})});
})();
