const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));

function el(tag,cls,text){
  const n=document.createElement(tag);
  if(cls) n.className=cls;
  if(text!==undefined&&text!==null) n.textContent=String(text);
  return n;
}

function source(parent,value){
  if(value) parent.appendChild(el('div','source-attribution',value));
}

function formatDevanagariLines(value){
  let s=String(value||'').replace(/\r\n?/g,'\n');

  // Protect double punctuation so the single-bar pass cannot split it.
  const DOUBLE_BAR='\uE000';
  const DOUBLE_DANDA='\uE001';

  s=s.replace(/[ \t]*\|[ \t]*\|[ \t]*/g,DOUBLE_BAR);
  s=s.replace(/[ \t]*॥[ \t]*/g,DOUBLE_DANDA);

  // Single verse separators: keep punctuation on the preceding line.
  s=s.replace(/[ \t]*\|[ \t]*/g,'\u00A0|\n');
  s=s.replace(/[ \t]*।[ \t]*/g,'\u00A0।\n');

  // Restore double punctuation only after single punctuation has been handled.
  s=s.replaceAll(DOUBLE_BAR,'\u00A0||\n');
  s=s.replaceAll(DOUBLE_DANDA,'\u00A0॥\n');

  // Defensive cleanup: punctuation can never occupy a line by itself.
  s=s.replace(/\n[ \t]*(\|\||\||॥|।)[ \t]*(?=\n|$)/g,' $1');

  return s.replace(/\n{2,}/g,'\n').trim();
}

function scriptPair(item,{verified=false}={}){
  const pair=el('div','script-pair');
  const iw=el('div','iast-transliteration');
  iw.appendChild(el('div','iast-label','IAST'));
  iw.appendChild(el('div','iast-text',String(item.iast||'').toUpperCase()));
  source(iw,item.sourceRoman);
  pair.appendChild(iw);

  const dev=el('div',(verified?'chapter-source-verified ':'')+'devanagari-wrap');
  dev.appendChild(el('div','devanagari-label','Devanagari'));
  dev.appendChild(el('pre','devanagari-text',formatDevanagariLines(item.devanagari||'')));
  source(dev,item.sourceDevanagari);
  pair.appendChild(dev);
  return pair;
}

function meaning(parent,item,{general=false}={}){
  if(!item.meaning) return;
  const box=el('div','simple-meaning');
  box.appendChild(el('div','simple-meaning-label',item.meaningReview?'General meaning · provisional':general?'General meaning':'Simple Meaning'));
  box.appendChild(el('div','simple-meaning-body',item.meaning));
  parent.appendChild(box);
}

function audioWrap(audio,label,kind){
  if(!audio||!audio.src) return null;
  const wrap=el(kind==='verse-audio'?'span':'div',kind);
  if(label) wrap.appendChild(el('span','chant-label',label));
  const btn=el('button','mobile-play','▶ Chanting');
  btn.type='button';
  btn.style.setProperty('min-width','8.6em','important');
  btn.style.setProperty('flex-shrink','0','important');
  btn.style.touchAction='manipulation';
  wrap.appendChild(btn);

  const progress=el('div','audio-progress');
  const elapsed=el('span','audio-elapsed','0:00');
  const range=document.createElement('input');
  range.type='range';range.min='0';range.max='1000';range.step='1';range.value='0';
  range.setAttribute('aria-label','Audio position');
  const remaining=el('span','audio-time','-0:00');
  progress.append(elapsed,range,remaining);
  wrap.appendChild(progress);

  const a=document.createElement('audio');
  a.preload=kind==='chapter-audio-item'?'metadata':'none';
  const src=document.createElement('source');
  src.src=audio.src;
  if(audio.type) src.type=audio.type;
  a.appendChild(src);
  wrap.appendChild(a);
  return wrap;
}

function renderOpening(root,data){
  root.innerHTML='';
  // The page already has a static hero; do not render a second title.
  const items=data.items||[];
  const inv=items.find(x=>x.kind==='invocation');
  if(inv){
    const card=el('div','intro-card searchable');
    card.id=inv.id||'dhanvantari-japa';
    const aw=audioWrap(inv.audio,inv.audioLabel||'Dhanvantari Invocation','attached-audio');
    if(aw) card.appendChild(aw);
    if(inv.title) card.appendChild(el('div','shloka-title',inv.title));
    card.appendChild(scriptPair(inv));
    meaning(card,inv);
    root.appendChild(card);
  }
  const general=items.filter(x=>x.kind!=='invocation');
  if(general.length) root.appendChild(el('h3','general-shlokas-title','General Shlokas'));
  general.forEach(item=>{
    const card=el('div','intro-card general-shloka searchable');
    card.id=item.id||'';
    const pair=scriptPair(item);
    const lines=[item.iast.toUpperCase(),item.devanagari].map(text=>text.split('\n'));
    pair.style.setProperty('--lines',Math.max(...lines.map(rows=>rows.length)));
    pair.querySelectorAll('.iast-text,.devanagari-text').forEach((block,i)=>{
      block.replaceChildren(...lines[i].map(line=>el('span','verse-line',line)));
    });
    card.appendChild(pair);
    meaning(card,item);
    root.appendChild(card);
  });
}

function renderHerbs(root,data){
  root.innerHTML='';
  // The static hero is the sole collection title.
  const links=document.querySelector('.herb-tabs');
  if(links) links.replaceChildren(...data.items.map(item=>{
    const a=el('a','',item.title.slice(0,1)+item.title.slice(1).toLowerCase());
    a.href='#'+item.id;
    return a;
  }));

  const grid=el('div','herb-grid');
  (data.items||[]).forEach(item=>{
    const card=el('article','card herb-card searchable');
    card.id=item.id||'';
    const head=el('div','herb-head');
    head.appendChild(el('h3','',item.title||item.id));
    const aw=audioWrap(item.audio,item.audioLabel||'Chanting','attached-audio');
    if(aw) head.appendChild(aw);
    card.appendChild(head);
    card.appendChild(scriptPair(item));
    meaning(card,item);
    grid.appendChild(card);
  });
  root.appendChild(grid);
}

function chapterScripts(v){
  const pair=el('div','parallel-verse');
  const columns=[
    ['IAST',String(v.iast||'').toUpperCase(),v.sourceRoman,'sa-Latn'],
    ['Devanagari',v.devanagari||'',v.sourceDevanagari,'sa-Deva']
  ];
  const lines=columns.map(([,text])=>text.trim().split(/\r?\n/));
  const last=Math.max(...lines.map(list=>list.length))+2;
  columns.forEach(([title,,credit,lang],i)=>{
    function cell(kind,value,row){
      const node=el('div',kind,value);
      node.style.gridArea=row+' / '+(i+1);
      if(kind==='parallel-line')node.lang=lang;
      pair.appendChild(node);
    }
    cell('parallel-label',title,1);
    lines[i].forEach((line,k)=>cell('parallel-line',line.trim().replace(/ +([।॥|०-९]+)/g,'\u00a0$1'),k+2));
    if(credit)cell('parallel-credit',credit,last);
  });
  return pair;
}

function renderChapter(root,data){
  root.innerHTML='';
  // Chapter title and subtitle are rendered in the static page header.
  if((data.chapterAudio||[]).length){
    const suite=el('div','chapter-audio-suite');
    suite.appendChild(el('h3','','Chapter 11 Chanting'));
    const items=el('div','chapter-audio-items');
    data.chapterAudio.forEach((entry,i)=>{
      const row=audioWrap(entry.audio,i===0?'Normal chanting':'Slow chanting','chapter-audio-item');
      if(row) items.appendChild(row);
    });
    suite.appendChild(items);
    root.appendChild(suite);
  }

  const verses=data.verses||[];
  const numbered=verses.filter(v=>Number.isFinite(v.number)||v.verseRef);
  const index=el('div','shloka-index');
  index.appendChild(el('h3','','Shloka Index'));
  const links=el('div','shloka-index-links');
  numbered.forEach(v=>{
    const a=el('a','',v.verseRef||String(v.number));
    if(v.verseRef)a.setAttribute('aria-label',v.label);
    a.href='#'+v.id;
    links.appendChild(a);
  });
  index.setAttribute('role','navigation');
  index.setAttribute('aria-label','Shloka index');
  const arrow=dir=>{
    const button=el('button','verse-arrow',dir<0?'‹':'›');
    button.type='button';
    button.setAttribute('aria-label',dir<0?'Earlier shlokas':'Later shlokas');
    button.onclick=()=>links.scrollBy({left:dir*Math.max(50,links.clientWidth-64),behavior:'smooth'});
    return button;
  };
  const back=arrow(-1),forward=arrow(1);
  index.append(back,links,forward);
  const sync=()=>{
    back.disabled=links.scrollLeft<=1;
    forward.disabled=links.scrollLeft+links.clientWidth>=links.scrollWidth-1;
  };
  links.addEventListener('scroll',sync,{passive:true});
  new ResizeObserver(sync).observe(links);
  document.fonts.ready.then(sync);
  if(verses.some(v=>v.meaning)){
    index.classList.add('with-meaning-toggle');
    const label=el('label','meaning-toggle');
    const checkbox=el('input','meaning-toggle-input');
    checkbox.type='checkbox';
    checkbox.checked=true;
    try{if(!new URLSearchParams(location.search).has('q'))checkbox.checked=localStorage.getItem('ayurnada.showMeanings')!=='false';}catch(e){}
    checkbox.setAttribute('role','switch');label.append(checkbox,el('span','','Meanings'));
    index.appendChild(label);
    // Set visibility on the detached index/grid parent before first paint.
    root.classList.toggle('meanings-hidden',!checkbox.checked);
    checkbox.addEventListener('change',()=>{
      const section=document.getElementById(verses[0]?.id)?.closest('.section');
      if(section)section.classList.toggle('meanings-hidden',!checkbox.checked);
      try{localStorage.setItem('ayurnada.showMeanings',String(checkbox.checked));}catch(e){}
    });
  }
  root.appendChild(index);

  const grid=el('div','verse-grid');
  verses.forEach(v=>{
    const card=el('div','verse searchable');
    card.id=v.id||'';
    const head=el('div','verse-head');
    const label=Number.isInteger(v.number)?'Shloka '+v.number+(v.kind==='introduction'?' · Introduction':''):(v.label||'Additional passage');
    head.appendChild(el('span','verse-number',label));
    const aw=audioWrap(v.audio,'','verse-audio');
    if(aw) head.appendChild(aw);
    card.appendChild(head);
    card.appendChild(chapterScripts(v));
    meaning(card,v,{general:true});
    grid.appendChild(card);
  });
  root.appendChild(grid);
}

async function loadJson(path){
  const r=await fetch(path,{cache:'default'});
  if(!r.ok) throw new Error(path+' '+r.status);
  return r.json();
}

async function renderPage(){
  const page=document.body.dataset.page;
  const config={
    opening:['#opening','data/opening.json?v=ayurnada-chapter1-1',renderOpening],
    herbs:['#herbs','data/herbs.json?v=ayurnada-meanings-2',renderHerbs],
    chapter1:['#ayushkamiya','data/chapter-1.json',renderChapter],
    chapter11:['#doshaadi','data/chapter-11.json',renderChapter],
    chapter12:['#doshabhediyam','data/chapter-12.json?v=full79',renderChapter]
  }[page];
  if(!config)return;
  const [selector,path,render]=config;
  const root=$(selector);
  if(!root)return;
  const data=await loadJson(path);
  if(page==='opening' && location.hash && (data.movedToChapter1||[]).includes(location.hash.slice(1))){
    location.replace('chapter-1.html'+location.search+location.hash);
    return;
  }
  // Build off screen so there is one commit of the finished collection.
  const scratch=document.createElement('div');
  render(scratch,data);
  root.classList.toggle('meanings-hidden',scratch.classList.contains('meanings-hidden'));
  root.replaceChildren(...scratch.childNodes);
  root.setAttribute('aria-busy','false');
}

function fmt(sec){
  if(!Number.isFinite(sec)||sec<0) return '0:00';
  sec=Math.floor(sec);
  return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}

function initAudio(){
  const audios=Array.from(document.querySelectorAll('audio'));
  // Only request metadata for audio close to the viewport. Browser play() still fetches on demand.
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      const audio=$('audio',entry.target);
      if(audio&&audio.preload==='none')audio.preload='metadata';
      observer.unobserve(entry.target);
    }),{rootMargin:'200px 0px'});
    audios.forEach(a=>{if(a.preload!=='none')return;const wrap=a.closest('.verse-audio,.attached-audio');if(wrap)observer.observe(wrap);});
  }else{
    audios.forEach(a=>{if(a.preload==='none')a.preload='metadata';});
  }
  const sync=(a)=>{
    const wrap=a.closest('.verse-audio,.attached-audio,.chapter-audio-item');
    if(!wrap)return;
    const b=$('.mobile-play',wrap),range=$('input[type=range]',wrap),e=$('.audio-elapsed',wrap),r=$('.audio-time',wrap);
    const playing=!a.paused&&!a.ended;
    if(b){const label=playing?'❚❚ Pause':!a.ended&&a.currentTime>0?'▶ Resume':'▶ Chanting';if(b.textContent!==label)b.textContent=label;b.classList.toggle('is-playing',playing);}
    const d=a.duration,c=a.currentTime||0;
    if(e)e.textContent=fmt(c);
    if(r)r.textContent=Number.isFinite(d)?'-'+fmt(Math.max(0,d-c)):'-0:00';
    if(range&&Number.isFinite(d)&&d>0)range.value=String(Math.round(c/d*1000));
  };
  audios.forEach(a=>{
    const control=$('.mobile-play',a.closest('.verse-audio,.attached-audio,.chapter-audio-item'));
    control.onclick=()=>{
      if(!a.paused){
        a.pause();
        sync(a);
        return;
      }
      for(const other of audios){
        if(other!==a&&!other.paused){other.pause();sync(other);}
      }
      const request=a.play();
      sync(a);
      request?.catch(error=>{
        sync(a);
        if(error.name!=='AbortError' && a.paused)control.textContent='▶ Retry';
      });
    };
    ['loadedmetadata','durationchange','timeupdate','play','pause','ended'].forEach(ev=>a.addEventListener(ev,()=>sync(a)));
    const wrap=a.closest('.verse-audio,.attached-audio,.chapter-audio-item');
    const range=wrap&&$('input[type=range]',wrap);
    if(range)range.addEventListener('input',()=>{
      if(Number.isFinite(a.duration)&&a.duration>0)a.currentTime=(Number(range.value)/1000)*a.duration;
    });
    sync(a);
  });
}

function setHeights(){
  const nav=$('.site-nav');
  const menuHeight=nav?nav.offsetHeight:58;
  document.documentElement.style.setProperty('--main-menu-h',menuHeight+'px');
  document.documentElement.style.setProperty('--site-nav-h',(menuHeight+($('.chapter-dock')?.offsetHeight||0))+'px');
  const player=$('.chapter-audio-suite');
  document.documentElement.style.setProperty('--chapter-player-h',(player?player.offsetHeight:0)+'px');
  const index=$('.shloka-index, .herb-dock');
  document.documentElement.style.setProperty('--chapter-index-h',(index?index.offsetHeight:0)+'px');
}

function scrollToId(id,smooth=true){
  const t=document.getElementById(id);
  if(!t)return;
  const navH=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-nav-h'))||58;
  const playerH=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chapter-player-h'))||0;
  const indexH=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chapter-index-h'))||0;
  const extra=document.body.dataset.page==='chapter11'?(playerH+indexH+18):(['chapter1','chapter12'].includes(document.body.dataset.page)?(indexH+16):indexH+12);
  const y=t.getBoundingClientRect().top+window.scrollY-navH-extra;
  window.scrollTo({top:Math.max(0,y),behavior:smooth?'smooth':'auto'});
}

function initAnchors(){
  $$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    const id=a.getAttribute('href').slice(1);
    if(!document.getElementById(id))return;
    e.preventDefault();
    history.pushState(null,'','#'+id);
    scrollToId(id,true);
  }));
  if(location.hash){
    try{scrollToId(decodeURIComponent(location.hash.slice(1)),false);}catch(e){}
  }
}

function initActiveIndex(){
  const strip=$('.shloka-index-links, .herb-tabs');
  if(!strip)return;
  const links=Array.from(strip.querySelectorAll('a'));
  const rows=links.map(a=>({a,el:document.getElementById(a.getAttribute('href').slice(1))})).filter(x=>x.el);
  if(!rows.length)return;

  let current=null;
  let ticking=false;

  function setActive(row){
    if(!row||row===current)return;
    current=row;
    if(strip.matches('.herb-tabs'))links.forEach(a=>{a.classList.toggle('active',a===row.a);if(a===row.a)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
    links.forEach(a=>a.classList.toggle('is-current',a===row.a));

    // Keep the active number visible without moving the page itself.
    const left=row.a.offsetLeft;
    const right=left+row.a.offsetWidth;
    const viewLeft=strip.scrollLeft;
    const viewRight=viewLeft+strip.clientWidth;
    if(left<viewLeft+12){
      strip.scrollTo({left:Math.max(0,left-12),behavior:'auto'});
    }else if(right>viewRight-12){
      strip.scrollTo({left:Math.max(0,right-strip.clientWidth+12),behavior:'auto'});
    }
  }

  function update(){
    ticking=false;
    const navH=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--site-nav-h'))||58;
    const playerH=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chapter-player-h'))||0;
    const indexH=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--chapter-index-h'))||0;
    const probeY=navH+playerH+indexH+18;

    // Prefer the verse physically underneath the sticky bars.
    let active=rows.find(row=>{
      const r=row.el.getBoundingClientRect();
      return r.top<=probeY && r.bottom>probeY;
    });

    // Between cards, keep the most recently passed verse active.
    if(!active){
      const passed=rows.filter(row=>row.el.getBoundingClientRect().top<=probeY);
      active=passed.length?passed[passed.length-1]:rows[0];
    }
    if(strip.matches('.herb-tabs') && window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2)active=rows[rows.length-1];
    setActive(active);
  }

  links.forEach(link=>{
    link.addEventListener('click',()=>{
      const row=rows.find(r=>r.a===link);
      if(row)setActive(row);
    });
  });

  window.addEventListener('scroll',()=>{
    if(!ticking){
      ticking=true;
      requestAnimationFrame(update);
    }
  },{passive:true});
  window.addEventListener('resize',update,{passive:true});
  update();
}

function foldSearch(value){
  let s=String(value||'').toLowerCase();
  try{s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'');}catch(e){}
  return s.replace(/[–—]/g,'-').replace(/\s+/g,' ').trim();
}

function appendHighlightedText(parent,text,query){
  const value=String(text||'');
  const terms=String(query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
  if(!terms.length){ parent.textContent=value; return; }

  const lower=value.toLowerCase();
  let pos=0;

  while(pos<value.length){
    let bestIndex=-1;
    let bestTerm='';

    terms.forEach(term=>{
      const found=lower.indexOf(term,pos);
      if(found!==-1 && (bestIndex===-1 || found<bestIndex || (found===bestIndex && term.length>bestTerm.length))){
        bestIndex=found;
        bestTerm=term;
      }
    });

    if(bestIndex===-1){
      parent.appendChild(document.createTextNode(value.slice(pos)));
      break;
    }

    if(bestIndex>pos) parent.appendChild(document.createTextNode(value.slice(pos,bestIndex)));
    parent.appendChild(el('mark','search-match',value.slice(bestIndex,bestIndex+bestTerm.length)));
    pos=bestIndex+bestTerm.length;
  }
}

function makeSearchSnippet(text,query){
  const value=String(text||'').replace(/\s+/g,' ').trim();
  if(!value) return '';

  const terms=String(query||'').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const lower=value.toLowerCase();
  let first=-1;

  terms.forEach(term=>{
    const found=lower.indexOf(term);
    if(found!==-1 && (first===-1 || found<first)) first=found;
  });

  if(first===-1) first=0;
  const start=Math.max(0,first-55);
  const end=Math.min(value.length,start+180);
  return (start>0?'…':'')+value.slice(start,end)+(end<value.length?'…':'');
}

function highlightDestination(){
  const query=new URLSearchParams(location.search).get('q');
  if(!query) return;

  let target=null;
  if(location.hash){
    try{ target=document.getElementById(decodeURIComponent(location.hash.slice(1))); }catch(e){}
  }
  if(!target) target=$('main');
  if(!target) return;

  const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
  const nodes=[];
  while(walker.nextNode()){
    const node=walker.currentNode;
    const parent=node.parentElement;
    if(parent && !parent.closest('script,style,input,textarea,audio,source,mark')) nodes.push(node);
  }

  nodes.forEach(node=>{
    const holder=document.createDocumentFragment();
    appendHighlightedText(holder,node.nodeValue,query);
    if(holder.querySelector && holder.querySelector('mark')) node.replaceWith(holder);
  });
}

let siteSearchIndexPromise=null;

function searchText(item){
  return [
    item.title,item.label,item.devanagari,String(item.iast||'').toUpperCase(),item.meaning,
    item.sourceRoman,item.sourceDevanagari
  ].filter(Boolean).join(' ');
}

function buildSiteSearchIndex(){
  if(siteSearchIndexPromise) return siteSearchIndexPromise;

  siteSearchIndexPromise=Promise.all([
    loadJson('data/opening.json?v=ayurnada-chapter1-1'),
    loadJson('data/herbs.json?v=ayurnada-meanings-2'),
    loadJson('data/chapter-1.json'),
    loadJson('data/chapter-11.json'),
    loadJson('data/chapter-12.json?v=full79')
  ]).then(([opening,herbs,ch1,ch11,ch12])=>{
    const out=[];

    (opening.items||[]).forEach((item,i)=>{
      out.push({
        section:'Invocations',
        title:item.title || (item.kind==='invocation'?'Dhanvantari Japa':'Foundational Shloka '+i),
        href:'foundational.html#'+(item.id||'opening'),
        text:foldSearch(searchText(item)),
        raw:searchText(item)
      });
    });

    (herbs.items||[]).forEach(item=>{
      out.push({
        section:'Herbs',
        title:item.title||item.id,
        href:'herbs.html#'+item.id,
        text:foldSearch(searchText(item)),
        raw:searchText(item)
      });
    });

    (ch1.verses||[]).forEach(v=>{
      out.push({
        section:'Āyuṣkāmīya · Chapter 1',
        title:v.label,
        href:'chapter-1.html#'+v.id,
        text:foldSearch(searchText(v)+' Ayushkamiya Ashtanga Hridayam Sutrasthana Chapter 1'),
        raw:searchText(v)
      });
    });

    (ch11.verses||[]).forEach(v=>{
      out.push({
        section:'Doshaadi Vignyaaneeyam · Chapter 11',
        title:Number.isFinite(v.number)?'Shloka '+v.number:(v.label||'Chapter 11'),
        href:'chapter-11.html#'+v.id,
        text:foldSearch(searchText(v)+' Doshaadi Vignyaaneeyam Ashtanga Hridayam Sutrasthana Chapter 11'),
        raw:searchText(v)
      });
    });

    (ch12.verses||[]).forEach(v=>{
      out.push({
        section:'Doshabhediyam · Chapter 12',
        title:Number.isFinite(v.number)?'Shloka '+v.number:(v.label||'Chapter 12'),
        href:'chapter-12.html#'+v.id,
        text:foldSearch(searchText(v)+' Doshabhediyam Ashtanga Hridayam Sutrasthana Chapter 12'),
        raw:searchText(v)
      });
    });


    return out;
  }).catch(err=>{
    siteSearchIndexPromise=null;
    throw err;
  });

  return siteSearchIndexPromise;
}

function initSearch(){
  const input=$('#siteSearch');
  const panel=$('#siteSearchResults');
  const count=$('#siteSearchCount');
  if(!input||!panel) return;

  const incomingQuery=new URLSearchParams(location.search).get('q')||'';
  if(incomingQuery) input.value=incomingQuery;

  let requestId=0;

  function close(){
    panel.hidden=true;
    panel.innerHTML='';
    input.setAttribute('aria-expanded','false');
    if(count) count.textContent='';
  }

  function renderResults(results,query){
    panel.innerHTML='';
    if(!results.length){
      panel.appendChild(el('div','site-search-empty','No matches found.'));
      panel.hidden=false;
      input.setAttribute('aria-expanded','true');
      if(count) count.textContent='0';
      return;
    }

    const list=el('div','site-search-list');
    results.slice(0,14).forEach(result=>{
      const a=el('a','site-search-result');
      const hashAt=result.href.indexOf('#');
      const base=hashAt===-1?result.href:result.href.slice(0,hashAt);
      const hash=hashAt===-1?'':result.href.slice(hashAt);
      a.href=base+'?q='+encodeURIComponent(query)+hash;

      const textWrap=el('span','site-search-result-text');
      const title=el('span','site-search-result-title');
      appendHighlightedText(title,result.title,query);
      textWrap.appendChild(title);

      const snippetValue=makeSearchSnippet(result.raw,query);
      if(snippetValue){
        const snippet=el('span','site-search-result-snippet');
        appendHighlightedText(snippet,snippetValue,query);
        textWrap.appendChild(snippet);
      }

      const section=el('span','site-search-result-section');
      appendHighlightedText(section,result.section,query);

      a.append(textWrap,section);
      list.appendChild(a);
    });

    panel.appendChild(list);
    if(results.length>14){
      panel.appendChild(el('div','site-search-more',(results.length-14)+' more matches — refine your search'));
    }
    panel.hidden=false;
    input.setAttribute('aria-expanded','true');
    if(count) count.textContent=String(results.length);
  }

  async function run(){
    const raw=input.value.trim();
    const query=foldSearch(raw);
    if(!query){close();return;}

    const mine=++requestId;
    if(count) count.textContent='…';

    try{
      const index=await buildSiteSearchIndex();
      if(mine!==requestId) return;

      const terms=query.split(' ').filter(Boolean);
      const matches=index.filter(item=>terms.every(term=>item.text.includes(term)));

      // Prioritize title/section matches, then content matches.
      matches.sort((a,b)=>{
        const aa=foldSearch(a.title+' '+a.section);
        const bb=foldSearch(b.title+' '+b.section);
        const as=terms.reduce((n,t)=>n+(aa.includes(t)?1:0),0);
        const bs=terms.reduce((n,t)=>n+(bb.includes(t)?1:0),0);
        return bs-as;
      });

      renderResults(matches,raw);
    }catch(err){
      console.warn('Site search could not load:',err);
      panel.innerHTML='';
      panel.appendChild(el('div','site-search-empty','Search is temporarily unavailable.'));
      panel.hidden=false;
      input.setAttribute('aria-expanded','true');
      if(count) count.textContent='';
    }
  }

  input.addEventListener('focus',()=>{
    if(input.value.trim()) run();
    else buildSiteSearchIndex().catch(()=>{});
  });
  input.addEventListener('input',run);
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'){input.value='';close();input.blur();}
    if(e.key==='Enter'){
      const first=$('.site-search-result',panel);
      if(first){e.preventDefault();location.href=first.href;}
    }
  });

  document.addEventListener('click',e=>{
    if(!e.target.closest('.site-search-row')) close();
  });
}


async function init(){
  setHeights();
  try{
    await renderPage();
  }catch(err){
    console.error('Collection data could not be loaded:',err);
    const main=$('main');
    if(main){
      const m=el('div','no-results','The collection data could not be loaded. Please refresh.');
      m.style.display='block';
      const pending=main.querySelector('[aria-busy="true"]');
      if(pending){pending.replaceChildren(m);pending.setAttribute('aria-busy','false');}else main.prepend(m);
    }
    return;
  }

  const enhancements=[
    ['layout',setHeights],
    ['audio',initAudio],
    ['anchors',initAnchors],
    ['active index',initActiveIndex]
  ];
  enhancements.forEach(([name,fn])=>{
    try{fn();}catch(err){console.warn(name+' enhancement failed:',err);}
  });
  window.addEventListener('resize',()=>{try{setHeights();}catch(e){}},{passive:true});
  if('ResizeObserver' in window){
    const resize=new ResizeObserver(()=>setHeights());
    ['.site-nav','.chapter-audio-suite','.shloka-index','.herb-dock','.chapter-dock'].forEach(selector=>{const node=$(selector);if(node)resize.observe(node);});
  }
  document.documentElement.dataset.collectionReady='true';
  document.dispatchEvent(new CustomEvent('collection:ready'));
}

init();
