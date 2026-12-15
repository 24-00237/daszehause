/* Home page: the Gallery (floating circles, endless) and List views of WORKS. */
(function(){
  var W=window.WORKS||[],g=document.getElementById('gallery'),l=document.getElementById('list'),peek=document.querySelector('.peek');
  var touch=window.matchMedia('(hover: none)').matches;
  function pic(w){return 'assets/works/'+w.slug+'.svg'}
  function href(w){return 'studies/'+w.slug+'/'}
  // a gentle, repeatable scatter: sizes and offsets vary per set so the loop doesn't look tiled
  var n=0;
  function rnd(s){var x=Math.sin(s*9301+49297)*233280;return x-Math.floor(x)}
  function makeSet(){
    var set=document.createElement('div');set.className='set';set.setAttribute('data-set',n);
    W.forEach(function(w,i){
      var k=n*31+i,a=document.createElement('a');a.className='orb';a.href=href(w);
      a.style.setProperty('--s',(50+rnd(k)*28).toFixed(0)+'%');
      a.style.setProperty('--y',(rnd(k+7)*70).toFixed(0)+'px');
      a.style.setProperty('--d',(6+rnd(k+3)*5).toFixed(1)+'s');
      a.style.setProperty('--dl',(-rnd(k+5)*8).toFixed(1)+'s');
      a.style.setProperty('--px',w.px||'50%');
      if(n>0){a.setAttribute('aria-hidden','true');a.tabIndex=-1}
      a.innerHTML='<span class="disc"><img alt="" loading="lazy" decoding="async"></span><span class="cap"></span>';
      a.querySelector('img').src=pic(w);
      var c=a.querySelector('.cap');c.textContent=w.name;var s=document.createElement('small');s.textContent=w.kind;c.appendChild(s);
      if(n===0)a.setAttribute('aria-label',w.name+', '+w.kind);
      set.appendChild(a);
    });
    n++;return set;
  }
  var sentinel=document.createElement('div');sentinel.className='sentinel';
  g.appendChild(makeSet());g.appendChild(makeSet());g.appendChild(sentinel);
  var MAX=8;
  function more(){
    g.insertBefore(makeSet(),sentinel);
    var sets=g.querySelectorAll('.set');
    if(sets.length>MAX){var first=sets[0],h=first.offsetHeight;var top=first.getBoundingClientRect().top;
      if(top+h<0){first.remove();window.scrollBy(0,-h)}}
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&!g.hidden)more()})},{rootMargin:'1200px 0px'}).observe(sentinel);
  }
  // iPhone: first tap lifts the circle and shows its name, second tap opens it
  g.addEventListener('click',function(e){
    var a=e.target.closest('.orb');if(!a||!touch)return;
    if(!a.classList.contains('lift')){e.preventDefault();g.querySelectorAll('.orb.lift').forEach(function(o){o.classList.remove('lift')});a.classList.add('lift')}
  });
  document.addEventListener('click',function(e){if(touch&&!e.target.closest('.orb'))g.querySelectorAll('.orb.lift').forEach(function(o){o.classList.remove('lift')})});

  // List
  W.forEach(function(w){
    var li=document.createElement('li'),a=document.createElement('a');a.href=href(w);a.dataset.pic=pic(w);
    a.innerHTML='<span class="th"><img alt="" loading="lazy"></span><span class="nm"></span><span class="k"></span><span class="pl"></span><span class="yr"></span>';
    a.querySelector('.th img').src=pic(w);a.querySelector('.nm').textContent=w.name;a.querySelector('.k').textContent=w.kind;
    a.querySelector('.pl').textContent=w.place;a.querySelector('.yr').textContent=w.year;
    li.appendChild(a);l.appendChild(li);
  });
  if(peek&&!touch){
    var img=peek.querySelector('img');
    l.addEventListener('mouseover',function(e){var a=e.target.closest('a');if(a){img.src=a.dataset.pic;peek.classList.add('on')}});
    l.addEventListener('mouseleave',function(){peek.classList.remove('on')});
    l.addEventListener('mousemove',function(e){peek.style.left=e.clientX+'px';peek.style.top=e.clientY+'px'});
  }

  // Gallery | List switch, remembered
  var KEY='parrochoView',bs=document.querySelectorAll('.views button');
  function show(v){g.hidden=v!=='gallery';l.hidden=v!=='list';bs.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.view===v))});if(peek)peek.classList.remove('on')}
  var v='gallery';try{v=localStorage.getItem(KEY)||'gallery'}catch(e){}
  show(v);
  bs.forEach(function(b){b.addEventListener('click',function(){show(b.dataset.view);try{localStorage.setItem(KEY,b.dataset.view)}catch(e){}})});
})();
