/* Home page: album ring and project details. Data: assets/works.js. */
(function(){
  var W=window.WORKS||[],g=document.getElementById('gallery'),wrap=document.getElementById('ring-wrap'),ring=document.getElementById('ring');
  var touch=window.matchMedia('(hover: none)').matches,still=window.matchMedia('(prefers-reduced-motion: reduce)');
  function pic(w){return 'assets/works/'+w.slug+'.svg'}
  function href(w){return w.href||'studies/'+w.slug+'/'}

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
    info.inert=false;info.hidden=false;shade.hidden=false;info.scrollTop=0;
    requestAnimationFrame(function(){requestAnimationFrame(function(){if(open){info.classList.add('on');shade.classList.add('on')}})});
    open=true;document.getElementById('info-x').focus({preventScroll:true});
  }
  function hide(){
    if(!open)return;open=false;info.inert=true;info.classList.remove('on');shade.classList.remove('on');
    setTimeout(function(){if(!open){info.hidden=true;shade.hidden=true}},still.matches?0:420);
    if(last&&last.focus)last.focus({preventScroll:true});
    animate();
  }
  document.getElementById('info-x').addEventListener('click',hide);
  shade.addEventListener('click',hide);
  document.addEventListener('keydown',function(e){if(!open)return;
    if(e.key==='Escape'){hide();return}
    if(e.key!=='Tab')return;
    var first=document.getElementById('info-x'),end=document.getElementById('info-go');
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();end.focus()}
    else if(!e.shiftKey&&document.activeElement===end){e.preventDefault();first.focus()}
  });
  // swipe the iPhone sheet down to close it
  var sy=null;
  info.addEventListener('touchstart',function(e){sy=info.scrollTop<=0?e.touches[0].clientY:null},{passive:true});
  info.addEventListener('touchend',function(e){if(sy!==null&&e.changedTouches[0].clientY-sy>90)hide();sy=null},{passive:true});

  // ---- the ring: square covers standing round a circle, each facing along its radius, turning slowly
  var N=W.length,cards=[],now=document.getElementById('now'),TILT=17;
  function build(R){
    var big=wrap.clientWidth>700,c=Math.round(R*(big ? .4 : .72));
    // Keep the same buttons and keyboard focus during a resize or phone rotation.
    if(cards.length===N){
      cards.forEach(function(b,j){size(b,j)});
      return;
    }
    function size(b,j){
      b.style.width=b.style.height=c+'px';
      b.style.transform='translate(-50%,-50%) rotateY('+(360*j/N)+'deg) translateZ('+R.toFixed(1)+'px) rotateY(90deg)';
    }
    for(var j=0;j<N;j++){
      var w=W[j],b=document.createElement('button');b.type='button';b.className='card';b.dataset.i=j;
      size(b,j);b.style.setProperty('--px',w.px||'50%');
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
    TILT=wrap.clientWidth>700?17:23;
    var big=wrap.clientWidth>700,minR=50,R=Math.min(wrap.clientWidth*(big ? .31 : .33),400);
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
  var ang=-87,vel=0,BASE=7,hover=false,drag=null,t0=0,moved=false;   // BASE: degrees a second
  var keyboardCard=null,queued=false;
  function set(){ring.style.transform='rotateX('+(-TILT)+'deg) rotateY('+ang.toFixed(3)+'deg)'}
  function animate(){
    if(queued||still.matches||keyboardCard||open||drag||document.hidden)return;
    if(hover&&Math.abs(vel)<=.5)return;
    queued=true;requestAnimationFrame(step);
  }
  function step(t){
    queued=false;
    var dt=Math.min(0.05,(t-(t0||t))/1000);t0=t;
    if(!drag&&!open&&!still.matches&&!keyboardCard&&!document.hidden){
      if(Math.abs(vel)>0.5){ang+=vel*dt;vel*=Math.pow(0.15,dt)}
      else if(!hover)ang+=BASE*dt;
      set();
    }
    animate();
  }
  set();fit();animate();
  document.addEventListener('visibilitychange',animate);
  if(still.addEventListener)still.addEventListener('change',function(){vel=0;animate()});
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(fit,150)});
  function name(i){if(i<0){now.textContent='';return}var w=W[i];now.textContent=w.name;var sm=document.createElement('small');sm.textContent=w.kind;now.appendChild(sm)}
  wrap.addEventListener('mouseover',function(e){
    if(touch||keyboardCard)return;
    var b=e.target.closest('.card');hover=!!b;name(b?+b.dataset.i:-1);animate();
  });
  wrap.addEventListener('mouseleave',function(){hover=false;if(!keyboardCard)name(-1);animate()});
  wrap.addEventListener('focusin',function(e){
    var b=e.target.closest('.card');if(!b)return;
    name(+b.dataset.i);
    if(!b.matches(':focus-visible')||drag)return;
    // A side-on sleeve can hide the focus outline. Show the selected cover
    // at a readable angle in the near arc, with no animated settling.
    keyboardCard=b;vel=0;ang=-54-360*Number(b.dataset.i)/N;set();
  });
  wrap.addEventListener('focusout',function(){keyboardCard=null;hover=false;name(-1);animate()});
  // drag or swipe sideways to turn it; a press that barely moves is a click
  wrap.addEventListener('pointerdown',function(e){
    if(e.button>0||!e.isPrimary)return;
    keyboardCard=null;moved=false;vel=0;
    drag={x:e.clientX,y:e.clientY,lx:e.clientX,t:performance.now(),id:e.pointerId,touch:e.pointerType==='touch'};
  });
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!moved){
      if(Math.hypot(dx,dy)<7)return;
      if(drag.touch&&Math.abs(dy)>Math.abs(dx)){cancel();return}
      moved=true;wrap.classList.add('drag');
      if(e.buttons&&e.type==='pointermove')wrap.setPointerCapture(e.pointerId);
    }
    if(e.clientX===drag.lx)return;
    var d=(e.clientX-drag.lx)*.35,now2=performance.now(),dt=Math.max(1,now2-drag.t)/1000;
    ang+=d;vel=vel*.6+(d/dt)*.4;drag.lx=e.clientX;drag.t=now2;set();
  }
  function cancel(){
    if(!drag)return;
    moved=true;drag=null;vel=0;wrap.classList.remove('drag');animate();
  }
  window.addEventListener('pointermove',move);
  window.addEventListener('pointerup',function(e){
    move(e);
    if(!drag||e.pointerId!==drag.id)return;
    if(!moved||still.matches||performance.now()-drag.t>100)vel=0;
    vel=Math.max(-540,Math.min(540,vel));
    drag=null;wrap.classList.remove('drag');animate();
  });
  window.addEventListener('pointercancel',function(e){if(drag&&e.pointerId===drag.id)cancel()});
  window.addEventListener('blur',cancel);
  wrap.addEventListener('lostpointercapture',function(e){if(e.target===wrap&&drag&&drag.id===e.pointerId)cancel()});
  wrap.addEventListener('click',function(e){
    var b=e.target.closest('.card');if(!b)return;
    if(moved&&(e.detail!==0||e.pointerType))return;
    show(+b.dataset.i,b);
  });
  wrap.addEventListener('dragstart',function(e){e.preventDefault()});
  var hint=g.querySelector('.hint');if(hint)hint.textContent=touch?'Tap a cover to open it. Swipe sideways to turn the ring.':'Click a cover to open it. Drag to turn the ring.';
})();
