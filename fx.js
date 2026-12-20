/* motion for the words: headlines decode like the dot field, copy rises in order, figures count up */
(()=>{
const R=matchMedia('(prefers-reduced-motion: reduce)').matches;if(R)return;
const D=document.documentElement;D.classList.add('fx');
const GL='▖▗▘▙▚▛▜▝▞▟░▒#*+:·01';
// headlines: every letter cycles through block glyphs, then settles left to right
function decode(h){
 const nodes=[];const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3&&c.data.trim()){nodes.push(c)}else if(c.nodeType===1&&c.tagName!=='BR')walk(c)}};walk(h);
 const items=nodes.map(n=>({n,t:n.data}));const total=items.reduce((a,b)=>a+b.t.length,0);if(!total)return;
 h.style.minHeight=h.offsetHeight+'px';const t0=performance.now(),dur=520+total*22;
 (function step(now){const k=(now-t0)/dur;let idx=0;
  for(const it of items){let s='';for(const ch of it.t){const at=idx/total;idx++;
    if(ch===' '||k>=at*.8+.2)s+=ch;else s+=k<at*.8?(Math.random()<.35?GL[Math.random()*GL.length|0]:'\u00a0'):GL[Math.random()*GL.length|0]}
   it.n.data=s}
  if(k<1)requestAnimationFrame(step);else{for(const it of items)it.n.data=it.t;h.style.minHeight=''}})(t0);
}
// figures: 50,000 · 3.2% · 13 / 29 · ≤160 count up with their own formatting
function count(dt){
 const src=dt.textContent,parts=src.split(/(\d[\d,]*\.?\d*)/);if(parts.length<2)return;
 const t0=performance.now(),dur=1100;
 (function step(now){const k=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-k,3);
  dt.textContent=parts.map((p,i)=>{if(i%2===0)return p;const dec=(p.split('.')[1]||'').length,v=parseFloat(p.replace(/,/g,''))*e;
   let s=v.toFixed(dec);if(p.includes(','))s=Number(s).toLocaleString('en-US',{minimumFractionDigits:dec,maximumFractionDigits:dec});return s}).join('');
  if(k<1)requestAnimationFrame(step);else dt.textContent=src})(t0);
}
const boxes=[...document.querySelectorAll('main .copy, main .lhead')];
boxes.forEach(b=>{[...b.children].forEach((c,i)=>c.style.setProperty('--i',i))});
const io=new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;const b=e.target;io.unobserve(b);b.classList.add('on');
 b.querySelectorAll('.stats dt').forEach((d,i)=>setTimeout(()=>count(d),380+i*120))}},{threshold:.25});
// the hero waits for the opening to end
const start=()=>boxes.forEach(b=>io.observe(b));
if(D.classList.contains('entering')){const mo=new MutationObserver(()=>{if(!D.classList.contains('entering')){mo.disconnect();start()}});mo.observe(D,{attributes:true,attributeFilter:['class']})}else start();
// rows: rise in as the list scrolls past
const rio=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('on');rio.unobserve(e.target)}},{rootMargin:'0px 0px -8% 0px'});
const watchRows=()=>document.querySelectorAll('#rows .row, #rows .group>h3, #rows .gh, .contactrows .row').forEach(r=>rio.observe(r));
watchRows();setTimeout(watchRows,800);
})();
/* text clears out of the way before it reaches the name bar, so section changes pass through empty space */
(()=>{
const head=document.querySelector('header');let items=[],hb=70,queued=false;
const collect=()=>{items=[...document.querySelectorAll('main section .copy>*, main .lhead>*')];hb=head.getBoundingClientRect().bottom};
const run=()=>{queued=false;const H=innerHeight,band=Math.max(90,H*.14);
 for(const e of items){const r=e.getBoundingClientRect();if(r.bottom<-50||r.top>H){continue}
  const k=Math.min(1,Math.max(0,(r.top-hb)/band));const v=k>.995?'':`opacity(${k.toFixed(3)})`;if(e.style.filter!==v)e.style.filter=v;
  e.style.pointerEvents=k<.3?'none':''}};
const ask=()=>{if(!queued){queued=true;requestAnimationFrame(run)}};
collect();run();addEventListener('scroll',ask,{passive:true});addEventListener('resize',()=>{collect();ask()});setTimeout(()=>{collect();ask()},1200);
})();
