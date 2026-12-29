(function(){
  var root=document.documentElement;

  // Header border once the page scrolls
  var top=document.querySelector('.top'),foot=document.querySelector('.foot');
  var first=!window.__siteBound;window.__siteBound=true;
  var onScroll=function(){var t=document.querySelector('.top');if(t)t.classList.toggle('scrolled',window.scrollY>4)};
  onScroll();if(first)window.addEventListener('scroll',onScroll,{passive:true});

  // Theme: System (default) / Light / Dark, remembered per browser
  var seg=[].slice.call(document.querySelectorAll('.theme-seg button'));
  // Remembered in browser storage; window.name is a backup for viewers that block storage
  function fromName(){var m=/(?:^|;)theme:(light|dark)/.exec(window.name||'');return m&&m[1]}
  function saved(){var t;try{t=localStorage.getItem('theme')}catch(e){}return t||fromName()||'system'}
  function remember(t){
    try{if(t==='system')localStorage.removeItem('theme');else localStorage.setItem('theme',t)}catch(e){}
    try{window.name=t==='system'?'':'theme:'+t}catch(e){}
  }
  function apply(t){
    if(t==='light'||t==='dark')root.setAttribute('data-theme',t);else root.removeAttribute('data-theme');
    seg.forEach(function(b){b.setAttribute('aria-checked',b.getAttribute('data-t')===t?'true':'false')});
  }
  apply(saved());
  seg.forEach(function(b){b.addEventListener('click',function(){
    var t=b.getAttribute('data-t');
    remember(t);
    apply(t);
  })});

  // Measure the fixed header and footer so the left panels sit exactly between them
  var sizes=function(){
    var t=document.querySelector('.top'),f=document.querySelector('.foot');
    if(t)root.style.setProperty('--hh',t.offsetHeight+'px');
    if(f)root.style.setProperty('--fh',f.offsetHeight+'px');
  };
  sizes();if(first){window.addEventListener('resize',sizes);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(sizes)}

  // Left panels (Home, About): shrink the text slightly, if needed, so the
  // whole panel fits between the header and footer with no inner scrolling
  var fitSide=function(){
    var sd=document.querySelector('.side');if(!sd)return;
    sd.style.fontSize='';
    if(getComputedStyle(sd).position!=='sticky')return;
    var f=16;
    while(sd.scrollHeight>sd.clientHeight+1&&f>12){f-=.25;sd.style.fontSize=f+'px'}
  };
  fitSide();window.__fitSide=fitSide;
  if(first){window.addEventListener('resize',function(){sizes();window.__fitSide()});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){sizes();window.__fitSide()})}

  // Section guide in the left panel: highlight the section being read.
  // The active section is the last one whose heading has passed the header;
  // at the very top it is the first, and at the very bottom it is the last.
  var guide=[].slice.call(document.querySelectorAll('.index a'));
  var secs=guide.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
  window.__spy=function(){
    if(!guide.length)return;
    var head=(document.querySelector('.top')||{offsetHeight:0}).offsetHeight, line=head+Math.min(160,window.innerHeight*0.25), i=0;
    secs.forEach(function(el,k){if(el&&el.getBoundingClientRect().top<=line)i=k});
    var doc=document.documentElement;
    if(window.scrollY+window.innerHeight>=doc.scrollHeight-2)i=secs.length-1;
    guide.forEach(function(a,k){a.classList.toggle('on',k===i)});
  };
  window.__spy();
  if(first){window.addEventListener('scroll',function(){if(window.__spy)window.__spy()},{passive:true});window.addEventListener('resize',function(){if(window.__spy)window.__spy()})}
  guide.forEach(function(a,k){a.addEventListener('click',function(){setTimeout(function(){guide.forEach(function(x,j){x.classList.toggle('on',j===k)})},700)})});

  // Local date and time in the visitor's own time zone
  var clock=document.querySelector('.clock');
  if(clock&&window.Intl){
    var fmt=new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
    var tick=function(){var n=new Date();clock.textContent=fmt.format(n).replace(/,(?=[^,]*$)/,' ·');clock.setAttribute('datetime',n.toISOString())};
    tick();clearInterval(window.__clock);window.__clock=setInterval(tick,20000);
  }

  // Post search
  var box=document.querySelector('.hsearch'),input=box&&box.querySelector('input'),res=box&&box.querySelector('.hs-res');
  var P=window.SITE_POSTS||[],sel=-1;
  if(!input)return;
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function links(){return [].slice.call(res.querySelectorAll('a'))}
  function show(){
    var q=input.value.trim().toLowerCase();sel=-1;
    if(!q){res.hidden=true;return}
    var words=q.split(/\s+/);
    var m=P.filter(function(p){var h=(p.t+' '+p.p+' '+p.x).toLowerCase();return words.every(function(w){return h.indexOf(w)>-1})}).slice(0,6);
    res.innerHTML=m.length?m.map(function(p){return '<li><a href="'+esc(p.u)+'">'+esc(p.t)+'<small>'+esc(p.d)+(p.p?' · '+esc(p.p):'')+'</small></a></li>'}).join(''):'<li class="none">No posts match “'+esc(input.value.trim())+'”</li>';
    res.hidden=false;
  }
  input.addEventListener('input',show);
  input.addEventListener('focus',show);
  input.addEventListener('keydown',function(e){
    var a=links();if(!a.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+a.length)%a.length;a.forEach(function(x,i){x.classList.toggle('sel',i===sel)})}
    if(e.key==='Enter'){e.preventDefault();window.location.href=(a[sel]||a[0]).href}
  });
  if(first){
    document.addEventListener('click',function(e){var r=document.querySelector('.hs-res');if(r&&!e.target.closest('.hsearch'))r.hidden=true});
    document.addEventListener('keydown',function(e){
      var i=document.querySelector('.hsearch input'),r=document.querySelector('.hs-res');if(!i)return;
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();i.focus();i.select()}
      if(e.key==='Escape'){r.hidden=true;i.blur()}
    });
  }
})();
