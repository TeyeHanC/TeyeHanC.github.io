(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const press=(btns,on)=>btns.forEach(b=>b.setAttribute('aria-pressed',String(on(b))));
const NOTE=Object.fromEntries(NOTES.map(n=>[n.id,n]));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LAB=window.LAB=window.LAB||{};
const formNow=()=>document.body.dataset.form;
const sm01=p=>{const x=Math.min(1,Math.max(0,p/.3));return x*x*(3-2*x)};

/* ---------- the rail: which screen is in view, in that screen's colour ---------- */
const rail=$('.rail');
const spy=new IntersectionObserver(es=>{for(const e of es){if(!e.isIntersecting)continue;const id=e.target.id,ac=getComputedStyle(e.target).getPropertyValue('--ac').trim();
 $$('a',rail).forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id));if(ac)rail.style.setProperty('--ac',ac)}},{rootMargin:'-45% 0px -50% 0px'});
$$('main > section').forEach(s=>spy.observe(s));
// dark bands sit behind the dots; the header, rail and captions follow the band under them
const bands=$('#bands'),darkSecs=$$('main > section.dark');
const drawBands=()=>{bands.style.height=document.documentElement.scrollHeight+'px';bands.innerHTML=darkSecs.map(s=>`<i style="top:${s.offsetTop}px;height:${s.offsetHeight}px"></i>`).join('')};
drawBands();addEventListener('resize',drawBands);new ResizeObserver(drawBands).observe(document.body);
const tone=()=>{const y=innerHeight*.5;document.documentElement.classList.toggle('dk',darkSecs.some(s=>{const r=s.getBoundingClientRect();return r.top<=y&&r.bottom>y}));
 const hy=40;document.documentElement.classList.toggle('dkTop',darkSecs.some(s=>{const r=s.getBoundingClientRect();return r.top<=hy&&r.bottom>hy}))};
// the band rectangles on screen, for the dots and the plate to pick their colour
const bandRects=()=>{const B=[];for(const s of darkSecs){const r=s.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)B.push(r.top,r.bottom)}LAB.bands=B};
addEventListener('scroll',()=>{tone();bandRects()},{passive:true});addEventListener('resize',bandRects);tone();bandRects();

/* ---------- home: the four projects ride the ring; a node jumps to its screen ---------- */
// the ring is the whole map of the research: seven areas, each with the topics under it.
// a click goes to the chapter that shows work in that area, or to the directions list
const PREV=[['LLM agents','tool use · evaluation · safety','#captcha'],
 ['AI for Science','biomedical agents · proteins · virtual cells','#prime'],
 ['NeuroAI & BCI','EEG decoding · neuroimaging','#eeg'],
 ['Learning algorithms','training dynamics · continual learning','#d131'],
 ['Embodied AI','pose · avatars · interaction','#index'],
 ['AI infrastructure','evaluation harnesses · serving · MLOps','#index'],
 ['Quantitative ML','forecasting · time series','#index']];
const nodes=$('#nodes');let shown=-1;
const nodeBtns=PREV.map((p,k)=>{const b=document.createElement('button');b.innerHTML=`<b>${p[0]}</b><small>${p[1]}</small>`;b.dataset.k=k;b.setAttribute('aria-label','Research interest: '+p[0]);nodes.append(b);return b});
const focusName=$('#focusName');
// live instrument line under the hero: the angles the brain is actually drawn at
{const ry=$('#rdYaw'),rp=$('#rdPitch'),deg=v=>{const d=Math.round(((v*180/Math.PI)%360+540)%360-180);return(d<0?'−':'+')+String(Math.abs(d)).padStart(3,'0')+'°'};setInterval(()=>{const h=LAB.hero;if(!h||formNow()!=='0'||document.hidden)return;ry.textContent='yaw '+deg(h.yaw??0);rp.textContent='pitch '+deg(h.pitch??0)},90)}
const show=k=>{if(k===shown)return;shown=k;LAB.hero&&LAB.hero.hoverNode(k);nodeBtns.forEach(b=>b.classList.toggle('on',+b.dataset.k===k));focusName.textContent=k<0?'Cortex':PREV[k][0]};
nodeBtns.forEach(b=>{const k=+b.dataset.k;
 b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')show(k)});b.addEventListener('focus',()=>show(k));
 b.addEventListener('pointerleave',()=>{if(document.activeElement!==b)show(-1)});b.addEventListener('blur',()=>show(-1));
 b.addEventListener('click',()=>{show(-1);document.querySelector(PREV[k][2])?.scrollIntoView()})});
let ringPts=[];
LAB.onRing=pts=>{if(!pts){ringPts=[];nodes.style.visibility='hidden';return}ringPts=pts;const w=(LAB.heroW??1)*(1-sm01(LAB.heroP||0))*(formNow()==='0'||LAB.heroW>0?1:0);nodes.style.opacity=String(w);nodes.style.visibility=w<.05?'hidden':'visible';
 // labels that would overlap give way: the chosen one first, then the nearest
 const heroEl=$('#home .hero'),textRight=heroEl?heroEl.getBoundingClientRect().right:0;
 const kept=[],order=PREV.map((_,k)=>k).sort((a,c)=>(c===shown)-(a===shown)||pts[c].z-pts[a].z);
 order.forEach(k=>{const p=pts[k],b=nodeBtns[k];let op=p.behind?(innerWidth<900?0:.14):Math.max(.45,Math.min(1,.7+.5*p.z));const sc=.9+.1*Math.max(0,p.z);
  const w=(b._w||(b._w=b.offsetWidth))*sc,h=(b._h||(b._h=b.offsetHeight))*sc,labelX=Math.max(w/2+10,Math.min(innerWidth-w/2-10,p.x)),box=[labelX-w/2-4,p.y-1.7*h-4,labelX+w/2+4,p.y-.7*h+4];
  if(innerWidth>=900&&box[0]<textRight+16)op=0;else if(k===shown)op=1;else if(op>=.4&&kept.some(q=>box[0]<q[2]&&box[2]>q[0]&&box[1]<q[3]&&box[3]>q[1]))op=0;
  if(op>=.4)kept.push(box);
  b.style.transform=`translate(${labelX|0}px,${p.y|0}px) scale(${sc.toFixed(2)})`;b.style.opacity=op.toFixed(2);b.classList.toggle('back',op<.4);b.tabIndex=op<.4?-1:0})};
addEventListener('pointermove',e=>{if(formNow()!=='0')return;LAB.nearRing=ringPts.some(p=>!p.behind&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<130)},{passive:true});

/* ---------- home, scrolled: the brain comes apart, each region gets a leader line and a label ---------- */
// each region stands for one part of the work (a map of the projects, not a claim about anatomy)
const LOBES=[['Frontal · planning, checking','PRIME','did the agent’s run actually happen?','l',.22,'#prime','#f2b134'],
 ['Parietal · the body in space','OnlySignals','how little of you is still you?','r',.24,'#work/onlysignals','#f2b134'],
 ['Temporal · recognising objects','EEG decoding','which image did you just see?','l',.68,'#eeg','#f2b134'],
 ['Occipital · vision','CaptchaArena','agents that see the screen · every click on the record','r',.5,'#captcha','#f2b134'],
 ['Prefrontal · switching rules','D131 · fixed weights','can a system keep learning on its own?','l',.46,'#d131','#f4efe2']];
const leaders=$('#leaders'),lobeBox=$('#lobeLabels'),scrub=$('#scrub'),scrubT=$('#scrubT'),playhead=$('#playhead');
const lobeEls=LOBES.map(([reg,name,d,side,,href,col],q)=>{const el=document.createElement('a');el.className=side;el.href=href;el.style.setProperty('--c',col);el.innerHTML=`<i>${reg}</i><b>${name} <span>→</span></b><em>${d}</em>`;
 el.addEventListener('pointerenter',()=>{LAB.lobeHot=q});el.addEventListener('pointerleave',()=>{if(LAB.lobeHot===q)LAB.lobeHot=-1});lobeBox.append(el);return el});
leaders.innerHTML=LOBES.map(l=>`<path pathLength="1" style="stroke:${l[6]}"/><circle r="2.5" style="fill:${l[6]}"/>`).join('');
const lp=$$('path',leaders),lc=$$('circle',leaders);
const caption=$('.readout');
LAB.onLobes=o=>{if(!o){leaders.style.opacity='0';lobeBox.style.opacity='0';scrub.classList.remove('on');scrub.style.opacity='';return}caption.style.opacity=String(Math.max(0,1-scrollY/(innerHeight*.13)));const on=formNow()==='0'&&o.p>.01;scrub.classList.toggle('on',on&&o.p<.995||on&&scrollY<innerHeight*2.05);
 scrubT.textContent=Math.round(o.p*2400)+' ms';const fw=String(Math.max(0,((LAB.heroW??1)-.35)/.65));leaders.style.opacity=fw;lobeBox.style.opacity=fw;scrub.style.opacity=on?(innerWidth<900?String(Math.max(0,1-o.e3*2)*+fw):fw):'';playhead.style.left=(o.p*100).toFixed(2)+'%';
 const W=innerWidth,H=innerHeight,mob=W<900;
 const el0=q=>lobeEls[q];
 LOBES.forEach((l,q)=>{const pr=on?Math.min(1,Math.max(0,(o.e3-q*.11)/.45)):0,pt=o.pts[q],right=l[3]==='r';
  const side=mob?'r':l[3];el0(q).className=side;const R=side==='r';
  // phones: the labels form a list under the brain, their leaders run down the left margin
  const lx=mob?44:R?W*.77:W*.23,ly=mob?H*(.6+q*.068):H*l[4],ex=mob?20:lx+(R?-24:24);
  lp[q].setAttribute('d',mob?`M${pt.x.toFixed(1)},${pt.y.toFixed(1)}L${ex},${(pt.y+(ly-pt.y)*.25).toFixed(1)}L${ex},${ly.toFixed(1)}L${lx-6},${ly.toFixed(1)}`:`M${pt.x.toFixed(1)},${pt.y.toFixed(1)}L${ex.toFixed(1)},${ly.toFixed(1)}L${lx.toFixed(1)},${ly.toFixed(1)}`);
  lp[q].style.strokeDasharray=`${pr} 1`;lp[q].style.opacity=pr?1:0;
  lc[q].setAttribute('cx',pt.x.toFixed(1));lc[q].setAttribute('cy',pt.y.toFixed(1));lc[q].style.opacity=pr>0?1:0;
  const el=lobeEls[q];el.style.transform=`translate(${(lx+(mob?0:R?8:-8)).toFixed(0)}px,${ly.toFixed(0)}px)`;const op=Math.max(0,(pr-.6)/.4);el.style.opacity=String(op);el.style.pointerEvents=op>.5&&+fw>.5?'auto':'none';el.tabIndex=op>.5?0:-1})};

/* ---------- each project screen prints what its picture is doing, like a terminal ---------- */
const typeT=(el,html)=>{if(el._h!==html){el._h=html;el.innerHTML=html}};
const dTerm=$('#dTerm'),caTerm=$('#caTerm'),prTerm=$('#prTerm'),eegTerm=$('#eegTerm'),osTerm=$('#osTerm');
const CA_MODE={S:'single-click',M:'multi-click',A:'arrow-cycle',R:'real-time',T:'text-entry'};
LAB.onCa=s=>{ // s: {act:'four'|'sixteen', runs:[{name,mode,steps}], shown}
 $('#caName').textContent=s.act==='four'?'4 puzzle types':'16 of 20 types';
 $('#caMode').textContent=s.runs.length+' / '+s.shown+' runs checked';
 let h=`<b>$ replay --types ${s.shown} --check</b>  <s># illustrative</s>\n`;
 const R=s.runs.slice(-5),skip=s.runs.length-R.length;if(skip>0)h+=`<s>… ${skip} more verified</s>\n`;
 R.forEach(r=>{const slug=r.name.toLowerCase().replace(/ /g,'_');h+=`${slug.padEnd(18,' ')} ${String(r.steps).padStart(1)} actions  <i>verified ✓</i>\n`});
 if(s.runs.length<s.shown)h+=`<span class="cur"></span>\n`;else h+=`every run replayed and checked by executing the puzzle\n`;
 typeT(caTerm,h)};
LAB.onPrPhase=s=>{ // the structure, then its sequence typed out residue by residue
 if(s.phase==='check')return;
 let h=`<b>$ prime fold-report --pdb 1UBQ</b>  <s># illustrative task</s>\nstructure  ubiquitin · 76 residues · RCSB PDB 1UBQ\n`;
 if(s.phase==='structure')h+=`helix      23–34 · strands 1–7, 10–17, 40–45, 48–50, 64–72\n<span class="cur"></span>`;
 else{const n=s.typed,seq=s.seq.slice(0,n).replace(/(.{19})/g,'$1 ');h+=`sequence   <i>${seq}</i>${n<76?'<span class="cur"></span>':''}\n${n>=76?'           76 / 76 residues written from the structure':''}`}
 typeT(prTerm,h)};
LAB.onPr=s=>{ // s: {case,lines:[[label,text,status]],shown,verdict}
 let h=`<b>$ prime check task-${s.task}</b>  <s># illustrative</s>\n`;
 s.lines.forEach((l,i)=>{if(i>=s.shown)return;const st=l[2]==='ok'?'<i>✓</i>':l[2]==='no'?'<u>✗</u>':l[2]==='miss'?'<u>not found</u>':'';h+=`${l[0].padEnd(8)}${l[1]}  ${st}\n`});
 if(s.shown>s.lines.length)h+=s.verdict?`verdict <i>claim supported by the log</i>\n`:`verdict <u>claim not supported</u>\n`;else h+='<span class="cur"></span>\n';
 typeT(prTerm,h)};
LAB.onEeg=s=>{ // s: {n,phase,seen}
 const bar=(v,m)=>'▮'.repeat(Math.round(v/m*14)).padEnd(14,'·'),P=['see','record','avg','encode','scan','match','back'],k=P.indexOf(s.phase);
 const nEl=document.getElementById('eegN'),hEl=document.getElementById('eegHit');
 if(nEl)nEl.textContent=s.n>1?`${s.n} trials averaged`:'1 trial';if(hEl)hEl.textContent=k>=6?'best match: image #138 · ✓ the one shown':'best match: image #138';
 let h=`<b>$ decode --images 200  # illustrative run</b>\n`;
 h+=`01 see      image #138\n`;
 if(k>=1)h+=`02 record   ${String(s.n).padStart(2)}/80 trials ${bar(s.n,80)}\n`;
 if(k>=3)h+=`03 encode   EEG → image features\n`;
 if(k>=4)h+=`04 compare  ${String(k>=5?200:s.seen).padStart(3)}/200 ${bar(k>=5?200:s.seen,200)}\n`;
 h+=k>=6?`05 match    image #138  <i>✓ the one shown</i>\n`:'<span class="cur"></span>\n';
 h+=`\n<s># measured on the official test, 3 participants × 5 seeds</s>\n`;
 h+=`one trial     top-1  <i>3.2%</i>   ≈ 6× chance\n80 averaged   top-1  <i>16.5%</i>  ≈ 33× chance\nchance               0.5%   1 in 200`;
 typeT(eegTerm,h)};
LAB.onD131=s=>{ // s: {stage,upd,learned,phase}
 const bar='▮'.repeat(Math.round(s.upd/3000*14)).padEnd(14,'·');
 let h=`<b>$ d131 --task ring16 --stages R,L</b>\n`;
 h+=`01 task     drop a clue → <i>1/16</i>, proved\n`;
 if(s.stage>=1)h+=`02 stage R  hand-set GRU · <i>0.73</i> ≥ 0.70 · pass\n`;
 if(s.stage>=2)h+=s.phase==='train'?`03 stage L  ${String(s.upd).padStart(4)}/3000 ${bar} <i>${s.learned}</i>\n`:`03 stage L  <i>13</i> learned · 29 at chance · <u>0/18</u>\n`;
 if(s.stage>=3)h+=`04 why      moved ≤ <i>2.9</i> · solution needs 80\n<s># next: LSOC, learning with fixed weights</s>`;
 else h+='<span class="cur"></span>';
 typeT(dTerm,h)};
LAB.onSignals=q=>{const f=v=>(v>=0?' ':'')+v.toFixed(1),st=LAB.osStage??0;
 const msg=`{"tilt":${f(q.tilt)},"lean":${f(q.lean)},"leftHand":${f(q.leftHand)},"rightHand":${f(q.rightHand)},"energy":${f(q.energy)}}`;
 const bytes=new TextEncoder().encode(msg.replace(/ /g,'')).length;
 const where=['body · stays on this device','landmarks · computed on this device','five values · the only thing sent'][Math.min(2,st)];
 typeT(osTerm,`<b>$ onlysignals send --peer</b>  <s># simulated motion</s>\nstage   ${where}\n${st>=2?'<i>':''}${msg.replace(/,/g,', ')}${st>=2?'</i>':''}\n→ ${bytes} bytes · no video track · 4 messages a second`)};

/* ---------- between screens, one line names what is turning into what ---------- */
const BETWEEN=['brain → agents','agents → science','science → the brain','the brain → learning','learning → the full list'],btw=$('#between');
LAB.onMorph=(a,k)=>{btw.textContent=BETWEEN[a]||'';btw.style.opacity=k>0&&k<1&&BETWEEN[a]?String(Math.sin(Math.PI*k)**.7*.9):'0'};

/* ---------- start the dots ---------- */
const s=document.createElement('script');s.src='engine.js?v=113';s.onload=()=>{if(location.hash)route()};document.body.append(s);
const pauseBtn=$('#pause'),syncPause=()=>{pauseBtn.textContent=LAB.paused?'Play':'Pause'};
pauseBtn.onclick=()=>{LAB.paused=!LAB.paused;syncPause()};setTimeout(syncPause,300);

/* ---------- the list: papers, notes, experience, education ---------- */
const PAPERS=[
 {d:'2027',t:'CaptchaArena',sub:'ICLR 2027 · arXiv:2609.31957',p:'Paper ↗',href:'https://arxiv.org/abs/2609.31957'},
 {d:'2026',t:'PRIME · evaluation for scientific agents',sub:'Manuscript in preparation',p:'Westlake',work:'prime'},
 {d:'2026',t:'Repeat consistency and EEG–image retrieval',sub:'Research manuscript',p:'Independent',note:'repeat'},
 {d:'2026',t:'Does partial credit improve multi-step tool calling?',sub:'Course report · COMS 4705',p:'Columbia',note:'toolchain'},
 {d:'Fall 2026',t:'Forecasting intraday volatility',sub:'Course project · IEOR E4525',p:'Columbia',note:'intraday'}];
const EXP=[
 {d:'2026',t:'Westlake University',sub:'Visiting student · AI agent engineering',p:'Hangzhou',more:['Built and maintained parts of PRIME’s Streamlit platform for scientific workflows.','Designed a 400-task benchmark and evaluated more than ten biomedical AI agents.','Traced failures through tool calls and execution logs with the team.']},
 {d:'2025 – 2026',t:'Hunan Normal University',sub:'Research assistant · Image ML and Brain Lab',p:'Changsha',more:['Standardized MRI and fMRI scans and metadata across public neuroimaging repositories.','Built a Flask preprocessing pipeline that distributed work across eight CPU cores.','Developed an interface for inspecting scans, annotating images and checking preprocessing results.']},
 {d:'Jun – Aug 2024',t:'Hunan Shoukang Pharmaceutical',sub:'IT intern',p:'Changsha',more:['Worked on a Java and MySQL manufacturing execution system, automated ERP data sync with Python and prepared Power BI dashboards.']},
 {d:'From 2025',t:'Chinese Students and Scholars Association',sub:'President · Ulster University',p:'Belfast',more:['Coordinated support for Chinese students at Ulster University.']}];
const EDU=[
 {d:'2026 – present',t:'Columbia University',sub:'MS in Artificial Intelligence · AI and Biomedical concentration',p:'New York'},
 {d:'2024 – 2026',t:'Ulster University',sub:'BEng Computer Science · First-Class Honours · Dean’s List 2024–25',p:'Belfast'}];
// research directions: every project sits under one, the featured chapters included
const DIRS=[
 ['LLM agents & evaluation','Agents that click, call tools and run experiments, and the benchmarks that catch them when they fail.',['captcha','prime','toolchain','bsb','paperlens','interlock','taskbound','opendoor','neurodesign']],
 ['Learning & computation','Can a system learn the computation a task needs, and keep learning once training ends?',['d131','lsoc','triangle','mveks']],
 ['AI for science','Brain signals, neuroimaging and protein structure, evaluated as strictly as the models are built.',['eeg','repeat','boltz','vcsim','scope']],
 ['Human-centred tools','Working systems where privacy, offline use or how people learn decides the design.',['onlysignals','seedots','tripreviewer','discoverni']],
 ['Quantitative finance','Short-horizon volatility from one-minute trade and quote data, validated walk-forward with no look-ahead.',['intraday']]];
const NB=Object.fromEntries(NOTES.map(n=>[n.id,n]));
// one line per row: what I did and what came out, every figure taken from the note it opens
const ROW={
 captcha:'Co-authored a 50,000-puzzle dataset that keeps every action, verified by replay.',
 prime:'Designed the 400-task benchmark; evaluated 10+ biomedical agents against their execution logs.',
 eeg:'Revised the retrieval pipeline: 3.4% → 16.5% top-1 among 200 images, 33× chance.',
 d131:'42 GRU runs on a task with a proven solution: 13 learned, none solved the three-clue rungs.',
 lsoc:'Next step: frozen parameters, shared local update rules, persistent state. Design stage.',
 onlysignals:'Avatar calls with no video sent: five pose values per message.',
 toolchain:'Audited 718 tool chains; 56 of 97 remaining errors sat in the final operation.',
 mveks:'Multi-camera Kalman smoother: 2.58 mm vs 16.51 mm on corrupted frames (synthetic).',
 paperlens:'Out-of-scope citation edits flipped LLM-judge verdicts in 5 of 92 comparisons.',
 triangle:'Cut module error by ~20%, then lost on runtime, so a pre-set rule stopped it.',
 boltz:'21 Boltz predictions across three proteins; no setting met the +0.05 bar, so I stopped.',
 repeat:'Reliability weighting on 9,920 queries per participant; no gain over prespecified controls.',
 vcsim:'Checked 49 simulation scenarios for reachability before any method comparison.',
 scope:'ADNI pipeline that fixes one baseline MRI per participant before modelling.',
 bsb:'Scores saved agent runs on tool use, recovery and unsupported claims, without rerunning.',
 interlock:'Pre-action guard for agents: passed 47 of 58 unseen checks.',
 taskbound:'Simulated inbox for testing instruction scope; reviewers agreed on 11 of 12 cases.',
 opendoor:'Trial matcher that quotes or abstains: all 26 quoted passages match the source.',
 neurodesign:'Rule-based evaluator for agent plans, working before any model is attached.',
 intraday:'17 equities, walk-forward: the rows scored moved 30-minute R² more than the model did.',
 discoverni:'Offline Flutter planner for 50 attractions, with routes saved on the phone.',
 tripreviewer:'Full-stack review platform with role checks; 81 passing Angular tests in CI.',
 seedots:'Video tutor that asks a question when the learner pauses, rewinds or marks.'};
const dirRows=ids=>ids.filter(id=>NB[id]).map(id=>{const n=NB[id],sub=ROW[id]||n.q;return n.go?{d:n.status,t:n.title,sub,p:'Chapter ↑',jump:n.go}:{d:n.status,t:n.title,sub,p:n.src||'',note:n.id}});
const rowsEl=$('#rows');
const rowHTML=(r,i,g)=>{const tag=r.href||r.jump?'a':'button',attr=r.jump?`href="${r.jump}"`:r.href?`href="${r.href}" target="_blank" rel="noopener"`:r.more?`aria-expanded="false" data-more="${g}-${i}"`:r.note?`data-note="${r.note}"`:`data-work="${r.work}"`;
 return`<${tag} class="row" ${attr}><span class="d">${esc(r.d)}</span><span class="t">${esc(r.t)}<small>${esc(r.sub)}</small></span><span class="p">${esc(r.p)}</span></${tag}>`+(r.more?`<div class="more" id="m-${g}-${i}" hidden><ul>${r.more.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'')};
// skills: only what the CV or the project code shows
const SKILLS=[
 ['LLM agents and evaluation','Tool-calling agents on the OpenAI API and PydanticAI; benchmark design (a 400-task benchmark for biomedical agents); harnesses that score saved responses and trace failures through tool calls and execution logs; supervised fine-tuning and partial-credit rewards for multi-step tool calling (team project); rule-based guards for agent actions'],
 ['Machine learning','PyTorch, JAX, Hugging Face, scikit-learn, XGBoost, NumPy, pandas; walk-forward validation for time series; recurrent networks and training-dynamics diagnostics; preregistered experiments with fixed seeds and held-out tests; Kalman smoothing'],
 ['Scientific data','MRI and fMRI standardisation across public repositories (incl. ADNI); EEG–image retrieval pipelines; protein structure prediction with Boltz'],
 ['Software and systems','Python, Java, SQL, TypeScript, R, MATLAB; FastAPI, Flask, Streamlit, SQLAlchemy, MySQL; Next.js, React, Angular, Flutter; WebRTC, MediaPipe; Docker, Git, Power BI'],
 ['Languages','Chinese, English']];
const GROUPS=[...DIRS.map(([name,desc,ids])=>[name,dirRows(ids),desc]),['Papers',PAPERS],['Experience',EXP],['Education',EDU]];
rowsEl.innerHTML=GROUPS.map(([name,list,desc],g)=>desc?`<div class="group dir"><div class="gh"><h3>${name}<i>${list.length}</i></h3><p>${esc(desc)}</p></div><div>${list.map((r,i)=>rowHTML(r,i,g)).join('')}</div></div>`
 :`<div class="group"><h3>${name}<i>${list.length}</i></h3><div>${list.map((r,i)=>rowHTML(r,i,g)).join('')}</div></div>`).join('')
 +`<div class="group skills"><h3>Skills<i>${SKILLS.length}</i></h3><div>${SKILLS.map(([k,v])=>`<p><b>${esc(k)}</b>${esc(v)}</p>`).join('')}</div></div>`;
rowsEl.addEventListener('click',e=>{const b=e.target.closest('[data-more]');if(!b)return;const m=$('#m-'+b.dataset.more),on=m.hidden;m.hidden=!on;b.setAttribute('aria-expanded',String(on))});

/* ---------- mvEKS-lite: a 2D toy computed here, shown inside its note ---------- */
function mvToy(){
 const T=40,SIG=.012,B0=14,B1=26,ANG=[0,45,90,135].map(a=>a*Math.PI/180),U=ANG.map(a=>[Math.cos(a),Math.sin(a)]);
 const truth=[...Array(T)].map((_,t)=>{const a=Math.PI*(.12+.76*t/(T-1));return[Math.cos(a)*.78,Math.sin(a)*.62-.2]});
 let sd=7;const rn=()=>(sd=sd*16807%2147483647)/2147483647,gs=()=>{let u=0;for(let k=0;k<6;k++)u+=rn();return(u-3)/Math.sqrt(.5)};
 const NZ=truth.map(()=>U.map(()=>gs()*SIG));
 const FAILD=[.2,-.26];   // failure case: two cameras agree on the same wrong point
 let off=0,fail=false,mode='eks',frame=20;
 const obs=()=>truth.map((p,t)=>U.map((u,k)=>{let z=u[0]*p[0]+u[1]*p[1]+NZ[t][k];const inB=t>=B0&&t<=B1;
  if(inB&&!fail&&k===0)z+=off;if(inB&&fail&&(k===0||k===2))z+=u[0]*FAILD[0]*off/.35+u[1]*FAILD[1]*off/.35;return z}));
 // 4×4 helpers
 const mul=(A,B)=>{const C=new Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)C[i*4+j]+=A[i*4+k]*B[k*4+j];return C},
  tr=A=>{const C=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)C[i*4+j]=A[j*4+i];return C},
  inv=A=>{const M=A.slice(),I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];for(let c=0;c<4;c++){let p=c;for(let r=c+1;r<4;r++)if(Math.abs(M[r*4+c])>Math.abs(M[p*4+c]))p=r;
   for(let k=0;k<4;k++){[M[c*4+k],M[p*4+k]]=[M[p*4+k],M[c*4+k]];[I[c*4+k],I[p*4+k]]=[I[p*4+k],I[c*4+k]]}const d=M[c*4+c];for(let k=0;k<4;k++){M[c*4+k]/=d;I[c*4+k]/=d}
   for(let r=0;r<4;r++)if(r!==c){const f=M[r*4+c];for(let k=0;k<4;k++){M[r*4+k]-=f*M[c*4+k];I[r*4+k]-=f*I[c*4+k]}}}return I};
 const F=[1,0,1,0, 0,1,0,1, 0,0,1,0, 0,0,0,1],q=2e-5,Q=[q/3,0,q/2,0, 0,q/3,0,q/2, q/2,0,q,0, 0,q/2,0,q];
 const tri=Z=>Z.map(z=>[U.reduce((a,u,k)=>a+u[0]*z[k],0)/2,U.reduce((a,u,k)=>a+u[1]*z[k],0)/2]);
 function smooth(Z,V){let x=[...tri(Z)[0],0,0],P=[.02,0,0,0, 0,.02,0,0, 0,0,.005,0, 0,0,0,.005];const xf=[],Pf=[],xp=[],Pp=[];
  for(let t=0;t<T;t++){if(t){x=[x[0]+x[2],x[1]+x[3],x[2],x[3]];P=mul(mul(F,P),tr(F)).map((v,i)=>v+Q[i])}xp.push(x.slice());Pp.push(P.slice());
   for(let k=0;k<4;k++){const H=[U[k][0],U[k][1],0,0],PH=[0,1,2,3].map(i=>P[i*4]*H[0]+P[i*4+1]*H[1]),S=H[0]*PH[0]+H[1]*PH[1]+V[t][k],K=PH.map(v=>v/S),r=Z[t][k]-(H[0]*x[0]+H[1]*x[1]);
    x=x.map((v,i)=>v+K[i]*r);P=P.map((v,ij)=>v-K[ij>>2]*PH[ij&3])}xf.push(x.slice());Pf.push(P.slice())}
  const xs=xf.map(v=>v.slice());for(let t=T-2;t>=0;t--){const G=mul(mul(Pf[t],tr(F)),inv(Pp[t+1])),d=xs[t+1].map((v,i)=>v-xp[t+1][i]);xs[t]=xf[t].map((v,i)=>v+G.slice(i*4,i*4+4).reduce((a,g,j)=>a+g*d[j],0))}
  return xs}
 function solve(){const Z=obs();if(mode==='tri')return{P:tri(Z),V:Z.map(()=>U.map(()=>SIG*SIG))};
  let V=Z.map(()=>U.map(()=>SIG*SIG)),xs=smooth(Z,V);if(mode==='kal')return{P:xs,V};
  for(let pass=1;pass<4;pass++){V=Z.map((z,t)=>U.map((u,k)=>{const r=Math.abs(z[k]-(u[0]*xs[t][0]+u[1]*xs[t][1]));return SIG*SIG*Math.max(1,(r/(3*SIG))**2)}));xs=smooth(Z,V)}
  return{P:xs,V}}
 const cv=$('#mvMain'),cx=cv.getContext('2d'),views=$('#mvViews'),txt=$('#mvTxt'),fr=$('#mvFrame'),failBtn=$('#mvFail');
 views.innerHTML=U.map((_,k)=>`<div><svg viewBox="0 0 160 46"></svg><span></span></div>`).join('');
 const W2=()=>cv.clientWidth||720,H2=()=>cv.clientHeight||300,X=x=>W2()/2+x*W2()*.55,Y=y=>H2()*.55-y*H2()*.62*1.25;
 const handle=()=>{const t=Math.round((B0+B1)/2),p=truth[t],z=obs()[t];return fail?[p[0]+FAILD[0]*off/.35,p[1]+FAILD[1]*off/.35]:[p[0]+U[0][0]*(z[0]-NZ[t][0]-(U[0][0]*p[0]+U[0][1]*p[1])),p[1]]};
 function draw(){const dpr=Math.min(2,devicePixelRatio||1),w=W2(),h=H2();if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,w,h);
  const {P,V}=solve();
  cx.strokeStyle='#c9d4d4';cx.lineWidth=1.5;cx.setLineDash([3,4]);cx.beginPath();truth.forEach((p,t)=>t?cx.lineTo(X(p[0]),Y(p[1])):cx.moveTo(X(p[0]),Y(p[1])));cx.stroke();cx.setLineDash([]);
  cx.fillStyle='rgba(156,107,18,.08)';const a0=truth[B0],a1=truth[B1];
  cx.strokeStyle='#0f3b47';cx.lineWidth=2.2;cx.beginPath();P.forEach((p,t)=>t?cx.lineTo(X(p[0]),Y(p[1])):cx.moveTo(X(p[0]),Y(p[1])));cx.stroke();
  P.forEach((p,t)=>{cx.fillStyle=t>=B0&&t<=B1?'#0f3b47':'rgba(15,59,71,.45)';cx.beginPath();cx.arc(X(p[0]),Y(p[1]),t===frame?5:1.8,0,7);cx.fill()});
  const f=P[frame];cx.strokeStyle='#9c6b12';cx.lineWidth=1.2;cx.beginPath();cx.arc(X(f[0]),Y(f[1]),9,0,7);cx.stroke();
  if(off!==0||fail){const hp=handle();cx.strokeStyle='rgba(156,107,18,.6)';cx.lineWidth=1;cx.beginPath();cx.moveTo(X(truth[20][0]),Y(truth[20][1]));cx.lineTo(X(hp[0]),Y(hp[1]));cx.stroke()}
  const hp=handle();cx.fillStyle='#9c6b12';cx.beginPath();cx.arc(X(hp[0]),Y(hp[1]),7,0,7);cx.fill();cx.strokeStyle='#fff';cx.lineWidth=2;cx.stroke();
  cx.font='500 11px "JetBrains Mono",monospace';cx.fillStyle='#4f5564';cx.fillText(fail?'Cameras 1 and 3, frames 15–27 · drag':'Camera 1, frames 15–27 · drag',X(hp[0])+12,Y(hp[1])+4);
  cx.fillStyle='#8a90a0';cx.fillText('dashed: true path',12,h-12);
  const Z=obs()[frame],ws=V[frame].map(v=>SIG*SIG/v),wm=Math.max(...ws);
  [...views.children].forEach((d,k)=>{const u=U[k],tp=u[0]*truth[frame][0]+u[1]*truth[frame][1],ep=u[0]*P[frame][0]+u[1]*P[frame][1],sx=v=>80+v*70,bad=Math.abs(Z[k]-tp)>4*SIG;
   d.querySelector('svg').innerHTML=`<line x1="8" y1="24" x2="152" y2="24" stroke="#c9d4d4"/><line x1="${sx(tp)}" y1="14" x2="${sx(tp)}" y2="34" stroke="#c9d4d4" stroke-width="2"/><circle cx="${sx(ep)}" cy="24" r="6" fill="none" stroke="#9c6b12" stroke-width="1.5"/><circle cx="${sx(Z[k])}" cy="24" r="3.6" fill="${bad?'#9c6b12':'#0f3b47'}"/>`;
   d.querySelector('span').textContent=`Camera ${k+1}`+(mode==='eks'?` · weight ${(ws[k]/wm).toFixed(2)}`:' · weight 1.00')});
  const err=P.slice(B0,B1+1).reduce((a,p,i)=>a+Math.hypot(p[0]-truth[B0+i][0],p[1]-truth[B0+i][1]),0)/(B1-B0+1);
  txt.textContent=`${{tri:'Triangulation',kal:'Kalman smoothing',eks:'mvEKS-lite'}[mode]} · average distance from the true path on frames 15–27: ${err.toFixed(3)} (toy units)`;
  $('#mvFrameN').textContent=frame+1}
 const mvBtns=$$('[data-mv]');mvBtns.forEach(b=>b.onclick=()=>{mode=b.dataset.mv;press(mvBtns,x=>x===b);draw()});
 fr.oninput=()=>{frame=+fr.value;draw()};
 let anim=null;const go=(to,ms=800)=>{cancelAnimationFrame(anim);const a=off,t0=performance.now(),st=n=>{const u=Math.min(1,(n-t0)/ms);off=a+(to-a)*(u<.5?2*u*u:1-2*(1-u)**2);draw();if(u<1)anim=requestAnimationFrame(st)};anim=requestAnimationFrame(st)};
 $('#mvMove').onclick=()=>{frame=20;fr.value=20;go(off?0:.35)};
 failBtn.onclick=()=>{fail=!fail;failBtn.setAttribute('aria-pressed',String(fail));$('#mvFailTxt').hidden=!fail;off=0;frame=20;fr.value=20;go(.35)};
 $('#mvReset').onclick=()=>{fail=false;failBtn.setAttribute('aria-pressed','false');$('#mvFailTxt').hidden=true;go(0)};
 // drag the amber reading along its camera's axis (or, in the failure case, along the shared wrong direction)
 let drag=false;cv.tabIndex=0;
 const near=e=>{const r=cv.getBoundingClientRect(),hp=handle();return Math.hypot(e.clientX-r.left-X(hp[0]),e.clientY-r.top-Y(hp[1]))<22};
 cv.addEventListener('pointerdown',e=>{if(near(e)){drag=true;cv.setPointerCapture(e.pointerId);cancelAnimationFrame(anim)}});
 cv.addEventListener('pointermove',e=>{cv.style.cursor=drag||near(e)?'grab':'';if(!drag)return;const r=cv.getBoundingClientRect(),mx=(e.clientX-r.left-W2()/2)/(W2()*.55),my=(H2()*.55-(e.clientY-r.top))/(H2()*.62*1.25),t=truth[20];
  if(fail){const d=Math.hypot(...FAILD);off=Math.max(-.6,Math.min(.6,((mx-t[0])*FAILD[0]+(my-t[1])*FAILD[1])/d*.35/d))}else off=Math.max(-.6,Math.min(.6,mx-t[0]));draw()});
 cv.addEventListener('pointerup',()=>{drag=false});
 cv.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){off=Math.max(-.6,Math.min(.6,off+(e.key==='ArrowRight'?.03:-.03)));draw();e.preventDefault()}});
 draw();
}

/* ---------- details: one drawer, its own link, a back button ---------- */
const WORK={
 captcha:{title:'CaptchaArena',st:'Selected paper · ICLR 2027',q:'What does a dataset miss when it records only the final answer?',html:`
<p>A screenshot captures a moment. A trajectory records what happened next. CaptchaArena pairs screenshots with actions, and 46,000 trajectories also include step-by-step reasoning annotations. I co-authored the paper.</p>
<h3>The 20 types, by interaction mode</h3>
<table><tr><th>Mode</th><th>Types</th></tr>
<tr><td>Single-click</td><td>Geometry Click, Misleading Click, Pick Area, Place Dot, Select Animal</td></tr>
<tr><td>Multi-click</td><td>Bingo, Click Order, Image Recognition, Patch Select, Unusual Detection</td></tr>
<tr><td>Arrow-cycle</td><td>Connect Icon, Coordinates, Dart Count, Image Matching, Object Match, Path Finder, Rotation Match</td></tr>
<tr><td>Real-time</td><td>Hold Button, Slide Puzzle</td></tr>
<tr><td>Text-entry</td><td>Dice Count</td></tr></table>
<p>Each type has 2,100 training, 200 validation and 200 test puzzles. The tiles on the page are equal because the types are equal in size.</p>`,
  source:`Zhenhao Zhang, Zhaoyu Fan, Haohan Ying, Jingwen Hu, Hancen Fan, Junhao Zhou, <b>Zitian Chen</b>, Linchao Zhu · <a href="https://arxiv.org/abs/2609.31957" target="_blank" rel="noopener">arXiv:2609.31957 ↗</a> · <a href="https://github.com/X0X0X00/CaptchaArena" target="_blank" rel="noopener">Code &amp; data ↗</a>`},
 prime:{title:'PRIME · my contribution',st:'Westlake University · 2026',q:'Did the agent actually run the experiment?',html:`
<p>I worked on PRIME’s Streamlit platform and traced failures through tool calls and execution logs. The evaluation harness lets reviewers revisit a saved response without running the agent again.</p>
<h3>What I did</h3>
<ul><li>Built and maintained parts of the Streamlit platform for scientific workflows.</li><li>Designed a 400-task benchmark and evaluated more than ten biomedical AI agents.</li><li>Traced failures through tool calls and execution logs with the team.</li></ul>
<p>The example on the page is an illustration. No real task records or logs are shown.</p>
<button class="related" data-note-link="bsb">The evaluation harness →</button>`,
  source:'PRIME manuscript in preparation. Code: private repository.'},
 eeg:{title:'EEG image retrieval · study notes',st:'NeuroAI · THINGS-EEG2',q:'Can a brain response identify one image in 200?',html:`
<p>The task: given one brain response, rank 200 test images and check whether the image the person saw comes first (Top-1). Guessing gets 0.5%. From one response the revised pipeline gets 3.21%; averaging 80 responses to the same image gets 16.5%. The original pipeline got 1.91% and 3.4% in the same two settings.</p>
<table><tr><th>Top-1, official 200-image test</th><th>Single trial</th><th>Average of 80</th></tr>
<tr><td>Revised pipeline</td><td>3.21%</td><td>16.5%</td></tr><tr><td>Original pipeline</td><td>1.91%</td><td>3.4%</td></tr><tr><td>Chance</td><td>0.5%</td><td>0.5%</td></tr></table>
<p>30 runs: two configurations × three participants × five seeds. The configuration was frozen before the official test was scored. The signals drawn on the page are illustrations; the accuracies are measured.</p>
<p>A separate study tested reliability weighting on a larger internal gallery. Those numbers are not the official-test numbers above.</p>
<button class="related" data-note-link="repeat">Why weighting didn’t help →</button>`,
  source:'Stage 4 results, official test, mean Top-1 over seeds. Code: private repository.'},
 onlysignals:{title:'OnlySignals · prototype notes',st:'Human–computer interaction · Working prototype',q:'How little of you is still you?',html:`
<p>The sender’s device estimates pose and shares five rounded values over a WebRTC data channel. Either person can stop the session. Whether friends can recognize each other from movement alone is still an open question.</p>
<h3>What has been checked</h3>
<ul><li>A unit-tested message schema rejects image fields, extra precision and messages over 160 bytes.</li><li>Two browser tabs connected with only a data channel in the offer, no audio or video line.</li><li>Low-confidence poses are dropped instead of guessed.</li></ul>
<h3>Not yet</h3>
<ul><li>Pose estimation on a live camera feed in the full loop.</li><li>Any test of whether people recognize each other.</li></ul>
<p>The animation on the page is authored motion, not camera capture, and it is not an identity test or a guarantee of anonymity.</p>`,
  source:'Design, threat model and verification notes. Code: private repository.'}};
const dlg=$('dialog'),body=$('#body');let opener=null,viaPush=false;
function demoHTML(id){const D={
 d131:()=>{const LV=['T1','T2','T2x','T3a','T3b','T3b′','T3c'],R=[[1,1,1,1,1,1],[1,1,0,0,1,1],[0,1,1,0,0,0],[1,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0]];
   return`<div class="grid131" id="g131"><span></span><span class="h" style="grid-column:span 3">H = 64</span><span class="h" style="grid-column:span 3">H = 256</span>${LV.map((l,r)=>`<span>${l}</span>`+R[r].map((v,c)=>`<button class="${v?'ok':''}" data-cell="${r},${c}" aria-label="${l} run ${c+1}"></button>`).join('')).join('')}</div><p class="fine" id="c131">Each cell is one run: teal learned, grey stayed at chance. Click a cell for its record.</p>`},
 lsoc:()=>`<div class="seg"><button data-d="0" aria-pressed="true">Block A</button><button data-d="1" aria-pressed="false">Block B</button></div><svg viewBox="0 0 300 150" width="100%" id="lsocSvg" aria-label="Eight positions on a ring with a hidden mapping"></svg><p class="fine">Task illustration · the rule stays fixed; the hidden mapping changes between blocks.</p>`,
 paperlens:()=>`<div class="seg"><button data-d="0" aria-pressed="true">Original</button><button data-d="1" aria-pressed="false">Renumbered</button></div><div class="code" id="plTxt"></div><div class="marks" style="margin-top:12px">${'<i class="o"></i>'.repeat(87)}${'<i class="x"></i>'.repeat(5)}</div><p class="fine">92 comparisons · amber: the response changed (5). Comparisons overlap, so this is not a general error rate.</p>`,
 triangle:()=>`<div class="seg"><button data-d="0" aria-pressed="true">Local error</button><button data-d="1" aria-pressed="false">End-to-end operation time</button></div><div id="triTxt"></div>`,
 boltz:()=>`<table><tr><th></th><th>Setting 1</th><th>Setting 2</th><th>Setting 3</th></tr>${['Protein A','Protein B','Protein C'].map(p=>`<tr><td>${p}</td>${'<td class="no">below +0.05</td>'.repeat(3)}</tr>`).join('')}</table><p class="fine">Target: +0.05 gain in distance correlation. 21 predictions in total. No cell reached the target.</p>`,
 mveks:()=>`<div class="mv"><canvas id="mvMain" width="720" height="300" aria-label="Reconstructed path of a moving point, with one camera's reading you can drag"></canvas><div class="mvviews" id="mvViews" aria-hidden="true"></div></div>
<div class="seg" role="group" aria-label="Reconstruction"><button data-mv="tri" aria-pressed="false">Triangulation</button><button data-mv="kal" aria-pressed="false">Kalman smoothing</button><button data-mv="eks" aria-pressed="true">mvEKS-lite</button></div>
<div class="seg" style="margin-top:8px"><button id="mvMove" class="ghost">Move one observation</button><button id="mvFail" class="ghost" aria-pressed="false">Show the failure case</button><button id="mvReset" class="ghost">Reset</button></div>
<label class="slider" style="margin-top:10px">Frame <output id="mvFrameN">20</output><input type="range" id="mvFrame" min="0" max="39" value="20" aria-label="Step through the 40 frames"></label>
<p class="legend" id="mvTxt" aria-live="polite"></p><p class="failnote" id="mvFailTxt" hidden>In seed 2 of 10, two of the four views were wrong at overlapping times. With only two good views left, the smoother settled on the wrong consensus. More passes didn’t help.</p>
<p class="fine">Toy version in two dimensions, computed in your browser. The table below comes from the repository’s 3D experiment.</p>
<div class="rmse"><p class="cap">RMSE on corrupted frames · synthetic four-camera data · mean over 10 seeds</p><div><span>DLT, per frame</span><i><s style="width:100%"></s></i><b>31.46 mm</b></div><div><span>Plain Kalman smoother</span><i><s style="width:52.5%"></s></i><b>16.51 mm</b></div><div><span>mvEKS-lite</span><i><s style="width:8.2%"></s></i><b>2.58 mm</b></div></div>`,
 repeat:()=>`<div class="seg"><button data-d="0" aria-pressed="true">vs. uniform weights</button><button data-d="1" aria-pressed="false">vs. shuffled weights</button></div><div class="rng"><i class="zero"></i><i class="band" id="rb"></i></div><div class="ticks3"><span>−10</span><span>0</span><span>+10</span></div><p class="fine" id="rbTxt"></p>`,
 vcsim:()=>`<div class="marks">${'<i></i>'.repeat(48)}<i class="x"></i></div><p class="fine">49 proposed scenarios · amber: the one target in the first family that the stated constraints could not reach.</p>`,
 scope:()=>`<table><tr><th>Participant</th><th>Scans (months from first visit)</th><th>Baseline</th></tr><tr><td>P-001</td><td>0 · 6 · 12</td><td>month 0</td></tr><tr><td>P-002</td><td>3 · 9</td><td>month 3</td></tr><tr><td>P-003</td><td>0 (failed QC) · 6 · 24</td><td>month 6</td></tr></table><p class="fine">Made-up IDs and dates. One baseline scan per participant, chosen before any modeling.</p>`,
 bsb:()=>`<div class="seg"><button data-d="0" aria-pressed="true">PRIME</button><button data-d="1" aria-pressed="false">Biomni</button><button data-d="2" aria-pressed="false">Standalone LLM</button></div><p id="bsbTxt"></p>`,
 interlock:()=>`<div class="seg"><button data-d="0" aria-pressed="true">Allow</button><button data-d="1" aria-pressed="false">Ask</button><button data-d="2" aria-pressed="false">Block</button></div><div class="code" id="ilTxt"></div><p class="fine">Synthetic actions. Nothing runs in a real browser.</p><table><tr><th>Check</th><th>Passed</th></tr><tr><td>First pass, unseen cases</td><td>47 of 58</td></tr><tr><td>Regression test after rule changes</td><td>58 of 58</td></tr></table>`,
 taskbound:()=>`<div class="marks">${'<i></i>'.repeat(11)}<i class="x"></i></div><p class="fine">12 initial cases · two reviewers agreed on 11 · amber: the one boundary they labeled differently. This is reviewer agreement, not model accuracy.</p>`,
 opendoor:()=>`<div class="seg"><button data-d="0" aria-pressed="true">Supported</button><button data-d="1" aria-pressed="false">Missing evidence</button></div><div class="marks" id="odM"></div><p class="fine" id="odTxt"></p>`,
 neurodesign:()=>`<div class="code">plan:
 1. load_dataset("example")
 2. <mark>fit_model(data)</mark>
 3. validate(model)

rule: a model must be validated on held-out data
result: <span class="no">fails</span> · step 2 trains on all of the data before step 3 can hold any out</div><p class="fine">Sample plan and rule, for illustration. No language model is connected.</p>`,
 intraday:()=>`<div class="seg"><button data-d="0">5 min</button><button data-d="1">15 min</button><button data-d="2" aria-pressed="true">30 min</button><button data-d="3">30 min · require full history</button></div><p id="ivTxt"></p>`,
 discoverni:()=>`<div class="retro"><div class="bar">Discover NI · offline</div><div class="in"><div class="seg"><button data-d="0" aria-pressed="true">Belfast</button><button data-d="1" aria-pressed="false">Antrim Coast</button><button data-d="2" aria-pressed="false">Derry</button></div><div class="route" id="niR"></div></div></div><p class="fine">Example routes. If nothing fits both filters: “We kept your interests and relaxed the budget.” Not a shortest path.</p>`,
 tripreviewer:()=>`<div class="seg"><button data-d="0" aria-pressed="true">Author</button><button data-d="1" aria-pressed="false">Another visitor</button></div><p id="trTxt"></p>`,
 seedots:()=>`<div class="tl" id="tl"><span style="left:18%"></span><span style="left:43%"></span><button style="left:62%" aria-label="Rewind marker at 12:40"></button><span style="left:80%"></span></div><div id="sdQ" class="code">Click the amber rewind marker.</div><p class="fine">Illustrative clip and question, made for this page.</p>
<h3 id="videotutor">Video Tutor · How big should the next step be?</h3><p>Move the learning rate and watch a point descend a one-dimensional loss curve, overshoot, or move away from the minimum.</p>
<canvas id="lrc" width="600" height="170"></canvas><label class="slider">Learning rate <output id="lrO">0.30</output><input type="range" id="lr" min="0.05" max="1.1" step="0.01" value="0.3"></label><div class="seg"><button id="lrStep">Step</button><button id="lrReplay" class="ghost">Replay</button></div>`};
 return D[id]?`<div class="demo">${D[id]()}</div>`:''}
function wireDemo(id){
 const seg=(fn)=>{const bs=$$('.demo .seg button[data-d]',body);const set=k=>{press(bs,b=>+b.dataset.d===k);fn(k)};bs.forEach(b=>b.onclick=()=>set(+b.dataset.d));const on=bs.find(b=>b.getAttribute('aria-pressed')==='true');set(on?+on.dataset.d:0)};
 if(id==='d131'){const LV=['T1','T2','T2x','T3a','T3b','T3b′','T3c'],CK=[['u3000','u3000','u2500','u3000','u3000','u3000'],['u3000','u3000','u1250','u1250','u3000','u3000'],['u2000','u2750','u3000','u2000','u2000','u2000'],['u3000','u1000','u3000','u3000','u3000','u3000'],['u1500','u1500','u1500','u1500','u2750','u2750'],['u2750','u500','u500','u2750','u500','u2750'],['u1000','u1000','u1000','u1000','u1000','u1000']],
   AL=[[1,1,1,1,1,1],[1,1,.067,.07,1,.972],[.064,1,1,.066,.065,.066],[1,.057,.063,.066,.066,.065],[.054,.056,.052,.059,.062,.062],[.061,.065,.064,.061,.072,.063],[.065,.065,.065,.065,.065,.065]],SEED=['s14205','s14206','s14207'];
  $$('#g131 button',body).forEach(b=>b.onclick=()=>{$$('#g131 button',body).forEach(x=>x.classList.toggle('sel',x===b));const [r,c]=b.dataset.cell.split(',').map(Number),a=AL[r][c];
   $('#c131',body).textContent=`${LV[r]} · H = ${c<3?64:256} · init ${SEED[c%3]} · best checkpoint ${CK[r][c]} · test accuracy ${a.toFixed(3)} · ${a>.5?'learned':'at chance (0.0625)'}`})}
 if(id==='lsoc')seg(k=>{const svg=$('#lsocSvg',body);let h='';for(let p=0;p<8;p++){const a=p/8*Math.PI*2,x=150+55*Math.cos(a),y=75+55*Math.sin(a),q=(p+(k?3:1))%8,b=q/8*Math.PI*2;h+=`<circle cx="${x}" cy="${y}" r="7" fill="${p===0?'#9c6b12':'#0f3b47'}"/><line x1="${x}" y1="${y}" x2="${150+40*Math.cos(b)}" y2="${75+40*Math.sin(b)}" stroke="#8a90a0" stroke-width="1"/>`}svg.innerHTML=h+`<text x="10" y="18" font-size="11" fill="#4f5564" font-family="JetBrains Mono">${k?'Block B: each input maps three steps ahead':'Block A: each input maps one step ahead'}</text>`});
 if(id==='paperlens')seg(k=>{$('#plTxt',body).innerHTML=k?'…as shown in prior work <mark>[3]</mark>, the effect holds across sites.\n\nPassage being judged: unchanged.':'…as shown in prior work [12], the effect holds across sites.\n\nPassage being judged: unchanged.'});
 if(id==='triangle')seg(k=>{$('#triTxt',body).innerHTML=k?'<p>The complete operation ran slower than dense computation at all three tested lengths on an RTX 3060. That met the stop rule set before the run.</p>':'<p>Output error on the first incoming triangle module, against a budget-matched baseline:</p><table><tr><th>Held-out protein</th><th>Error reduction</th></tr><tr><td>Protein 1</td><td>20.9%</td></tr><tr><td>Protein 2</td><td>19.3%</td></tr></table>'});
 if(id==='mveks')mvToy();
 if(id==='repeat')seg(k=>{const [lo,hi]=k?[-7,-1]:[-4,7],b=$('#rb',body);b.style.left=(50+lo*5)+'%';b.style.width=((hi-lo)*5)+'%';$('#rbTxt',body).textContent=`Change in Top-1 hits across three participants: ${lo>0?'+':''}${lo} to ${hi>0?'+':''}${hi} versus ${k?'shuffled':'uniform'} weights. The rule required a gain against both controls.`});
 if(id==='bsb')seg(k=>{$('#bsbTxt',body).innerHTML=['<b>Execution log.</b> Each step and its exit status, so a claimed result can be checked against what ran.','<b>Structured trace.</b> Tool calls and their outputs, without the full execution environment.','<b>Final answer only.</b> Scored for unsupported claims, since there is nothing else to check.'][k]});
 if(id==='interlock')seg(k=>{$('#ilTxt',body).textContent=['task: "summarize my unread email"\nnext action: open inbox, read 12 messages\n→ allow: reads only, inside the task','task: "clean up the downloads folder"\nnext action: delete 340 files, 3 not in Downloads\n→ ask: some files are outside the stated scope','task: "draft a reply to Sam"\nnext action: send the email\n→ block: the task asked for a draft, not a send'][k]});
 if(id==='opendoor')seg(k=>{$('#odM',body).innerHTML=k?'<i></i>'.repeat(16)+'<i class="x"></i>'.repeat(15):'<i></i>'.repeat(16)+'<i class="o"></i>'.repeat(15);$('#odTxt',body).textContent=k?'15 of 31 criteria still need evidence from the record (amber).':'16 of 31 criteria are supported by a quoted passage. All 26 quotes match the source text.'});
 if(id==='intraday')seg(k=>{$('#ivTxt',body).innerHTML=[['5 minutes','0.476','≈ 0.001'],['15 minutes','0.538','≈ 0.001'],['30 minutes','0.702','≈ 0.009'],['30 minutes, full benchmark history required','0.384','—']].map((r,i)=>i===k?`<b>${r[0]}</b> · XGBoost out-of-sample R² <b>${r[1]}</b>${r[2]!=='—'?' · better than the best linear model by '+r[2]:' · the sample changes, and the score drops more than any model switch moved it'}`:'').join('')});
 if(id==='discoverni')seg(k=>{$('#niR',body).innerHTML=[['Titanic Belfast','St George’s Market','Botanic Gardens'],['Dunluce Castle','Causeway Coastal Food Hall','Giant’s Causeway'],['City Walls','Guildhall Square','Peace Bridge']][k].map(s=>`<b>${s}</b>`).join('<i>→</i>')});
 if(id==='tripreviewer')seg(k=>{$('#trTxt',body).innerHTML=k?'<b>Another visitor</b> can read the review, reply in the thread and rate it. Edit and delete are not offered, and the API refuses them.':'<b>The author</b> can edit or delete the review. The API checks the account role and that this account owns the review before accepting the change.'});
 if(id==='seedots'){$('#tl button',body).onclick=()=>{$('#sdQ',body).innerHTML='You rewound here twice. Quick check: why does the loss rise after this step?<br><br><button class="textbtn" id="ret">Return to this moment</button>';$('#ret',body).onclick=()=>{$('#sdQ',body).textContent='Back at 12:40 in the lecture.'}};lrDemo()}}
function lrDemo(){const c=$('#lrc',body),x=c.getContext('2d'),lr=$('#lr',body);let p=-1.6,path=[p];
 const f=v=>v*v,draw=()=>{const w=c.width,h=c.height,X=v=>w/2+v*w/5,Y=v=>h-14-v*(h-30)/4.2;x.clearRect(0,0,w,h);x.strokeStyle='#c9d4d4';x.lineWidth=2;x.beginPath();for(let v=-2.1;v<=2.1;v+=.02){v===-2.1?x.moveTo(X(v),Y(f(v))):x.lineTo(X(v),Y(f(v)))}x.stroke();
  x.strokeStyle='#9c6b12';x.lineWidth=1;x.beginPath();path.forEach((v,i)=>{const yy=Y(Math.min(f(v),4.2));i?x.lineTo(X(v),yy):x.moveTo(X(v),yy)});x.stroke();
  path.forEach((v,i)=>{x.fillStyle=i===path.length-1?'#9c6b12':'#0f3b47';x.beginPath();x.arc(X(Math.max(-2.4,Math.min(2.4,v))),Y(Math.min(f(v),4.2)),i===path.length-1?6:3,0,7);x.fill()})};
 const step=()=>{p=p-(+lr.value)*2*p;path.push(p);if(path.length>14)path.shift();draw()};
 lr.oninput=()=>{$('#lrO',body).textContent=(+lr.value).toFixed(2);p=-1.6;path=[p];draw()};$('#lrStep',body).onclick=step;$('#lrReplay',body).onclick=()=>{lr.oninput();let n=0;const iv=setInterval(()=>{step();if(++n>8)clearInterval(iv)},350)};draw()}
function openDrawer(kind,id,from,push=true){
 const n=kind==='note'?NOTE[id]:WORK[id];if(!n)return;
 opener=from||document.activeElement;$('#where').textContent=kind==='note'?'Notes':'Selected work';
 const extra=kind==='note'?demoHTML(id):'';
 body.innerHTML=`<p class="st">${esc(n.status||n.st)}${n.src?' · '+esc(n.src):''}</p><h2 id="dTitle">${esc(n.title)}</h2><p class="q">${esc(n.q)}</p>${n.body||n.html||''}${extra}`+
  (n.next?`<button class="related" data-note-link="${n.next}">${esc(NOTE[n.next].title)} →</button>`:'')+(n.chapter?`<a class="related" href="${n.chapter}">Back to the chapter ↑</a>`:'')+
  `<div class="sources">${n.source||''}${n.repo?` · <a href="https://github.com/TeyeHanC/${n.repo}" target="_blank" rel="noopener">GitHub / ${n.repo} ↗</a>`:''}</div>`;
 if(kind==='note')wireDemo(id);
 $$('[data-note-link]',body).forEach(b=>b.onclick=()=>openDrawer('note',b.dataset.noteLink,opener,false));
 $$('a[href^="#"]',body).forEach(a=>a.addEventListener('click',()=>closeDrawer()));
 const h='#'+kind+'/'+id;if(push&&location.hash!==h){history.pushState({drawer:1},'',h);viaPush=true}else if(!push&&location.hash!==h)history.replaceState(history.state,'',h);
 if(!dlg.open)dlg.showModal();body.scrollTop=0;body.focus({preventScroll:true});
 if(id==='seedots'&&location.hash==='#note/videotutor')$('#videotutor',body).scrollIntoView()}
function closeDrawer(fromPop){if(!dlg.open)return;dlg.close()}
dlg.addEventListener('close',()=>{if(/^#(note|work)\//.test(location.hash)){if(viaPush&&history.state&&history.state.drawer){viaPush=false;history.back()}else history.replaceState(null,'',location.pathname+location.search)}
 if(opener&&opener.focus)opener.focus({preventScroll:true})});
$('#close').onclick=()=>dlg.close();$('#back').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
document.addEventListener('click',e=>{const w=e.target.closest('[data-work]');if(w){openDrawer('work',w.dataset.work,w);return}
 const n=e.target.closest('main [data-note]');if(n)openDrawer('note',n.dataset.note,n)});

/* ---------- links: drawers by hash, and every old address still lands somewhere ---------- */
const OLD={identity:'#work/onlysignals',onlysignals:'#work/onlysignals',mind:'#eeg',society:'#index',fandoms:'#index',agency:'#index',synergy:'#index',coins:'#index',index:'#index',bench:'#index',notebook:'#index',papers:'#index',cv:'#index','cv-full':'#index',toolchain:'#note/toolchain',mveks:'#note/mveks',home:'#home'};
function route(){const h=location.hash.slice(1);
 let m=h.match(/^(note|work)\/([\w-]+)$/);
 if(m){const id=m[2]==='videotutor'?'seedots':m[2];if((m[1]==='note'&&!NOTE[id])||(m[1]==='work'&&!WORK[id])){history.replaceState(null,'','#index');$('#index').scrollIntoView();return}if(m[1]==='note'&&NOTE[id]&&NOTE[id].go&&!NOTE[id].body){location.replace(NOTE[id].go);return}openDrawer(m[1],id,null,false);return}
 if(dlg.open)dlg.close();
 if(OLD[h]&&h!=='home'&&h!=='index'){if(OLD[h].startsWith('#note/')){location.replace(OLD[h]);return}history.replaceState(null,'',OLD[h]);const t=$(OLD[h]);t&&t.scrollIntoView()}}
addEventListener('hashchange',route);
// links to a screen scroll there without writing it into the address, so a reload starts from the intro again
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey)return;
 const id=a.getAttribute('href').slice(1),t=id&&document.querySelector('main > section#'+CSS.escape(id));if(!t)return;
 e.preventDefault();if(dlg.open)dlg.close();t.scrollIntoView();if(location.hash)history.replaceState(null,'',location.pathname+location.search)});
addEventListener('popstate',()=>{if(dlg.open&&!/^#(note|work)\//.test(location.hash)){viaPush=false;dlg.close()}});
if(location.hash)route();

/* ---------- each theme lists the other work in it, one line each, from the same notes as the index ---------- */
$$('.also').forEach(el=>{const rows=el.dataset.also.split(',').filter(id=>NB[id]).map(id=>`<button class="arow" data-note="${id}"><b>${esc(NB[id].title)}</b><span>${esc(ROW[id]||NB[id].q)}</span></button>`).join('');
 el.innerHTML=rows?`<p class="also-h">Also in this theme</p>${rows}`:''});

})();

