/* parrocho.org shared frame: dark mode switch, the Menu dropdown, the Manila clock
   and the swapping headline. Loaded with defer by every portfolio page. */
(function(){
  var root=document.documentElement, KEY='parrochoTheme';
  var dark=window.matchMedia('(prefers-color-scheme: dark)');
  function setMeta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.content=root.dataset.theme==='dark'?'#0f0f0f':'#ffffff'}
  function apply(t){root.dataset.theme=t;setMeta()}
  setMeta();
  var tb=document.querySelector('.theme');
  if(tb)tb.addEventListener('click',function(){var t=root.dataset.theme==='dark'?'light':'dark';apply(t);try{localStorage.setItem(KEY,t)}catch(e){}});
  // follow the Mac or iPhone setting until a choice is made with the switch
  var follow=function(e){var s=null;try{s=localStorage.getItem(KEY)}catch(x){}if(!s)apply(e.matches?'dark':'light')};
  if(tb){if(dark.addEventListener)dark.addEventListener('change',follow);else if(dark.addListener)dark.addListener(follow)}

  // Menu
  var btn=document.querySelector('.menubtn'),nav=document.getElementById('nav');
  function close(){if(!nav)return;nav.classList.remove('open');btn.setAttribute('aria-expanded','false')}
  if(btn&&nav){
    btn.addEventListener('click',function(e){e.stopPropagation();var o=!nav.classList.contains('open');nav.classList.toggle('open',o);btn.setAttribute('aria-expanded',String(o))});
    document.addEventListener('click',function(e){if(!nav.contains(e.target))close()});
    document.addEventListener('focusin',function(e){
      if(nav.classList.contains('open')&&e.target!==btn&&!nav.contains(e.target))close();
    });
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&nav.classList.contains('open')){close();btn.focus()}});
  }

  // Clock: always Philippine time, wherever the visitor is
  var clock=document.querySelector('.clock span');
  if(clock){
    var f;try{f=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit',second:'2-digit',hour12:true})}catch(e){}
    var tick=function(){if(f)clock.textContent=f.format(new Date());};
    tick();setInterval(tick,1000);
  }
  var yr=document.querySelector('.year');if(yr)yr.textContent=new Date().getFullYear();

  // Swapping headline: <span class="swap" data-words="a|b|c"><span>a</span></span>
  var sw=document.querySelector('.swap');
  var still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(sw&&!still){
    var words=(sw.dataset.words||'').split('|'),i=0,w=sw.querySelector('span');
    if(w&&words.length>1)setInterval(function(){
      w.className='out';
      setTimeout(function(){
        i=(i+1)%words.length;w.textContent=words[i];
        w.style.transition='none';w.className='in';void w.offsetWidth;w.style.transition='';w.className='';
      },560);
    },2800);
  }
})();
