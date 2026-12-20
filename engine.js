// One set of 42,000 dots moves through six scenes as the page scrolls:
// a brain with a ring of projects, a dataset matrix, a protein that becomes evidence,
// brain responses over 200 candidates, a body reduced to one bit, and a marker for the notebook.
(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const N=42000,TAU=Math.PI*2,{sin,cos,sqrt,abs,min,max,round,floor,exp,hypot,PI,acos,cbrt}=Math;
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed=7;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),sm=(a,b,x)=>ease(clamp((x-a)/(b-a)));
const hash=(...n)=>{const x=sin(n.reduce((a,v,i)=>a+v*(12.9898+i*78.233),0))*43758.5453;return x-floor(x)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const LAB=window.LAB=Object.assign(window.LAB||{},{time:0,paused:REDUCED,modes:{}});
// ?t=2.3 freezes the clock at that second (for review stills)
const QS=new URLSearchParams(location.search);if(QS.has('t'))LAB.freezeT=+QS.get('t');
const R=Float32Array.from({length:N},rnd),R2=Float32Array.from({length:N},rnd);
// Per-dot delay for staggered morphs: about one dot in ten leads, the rest follow in waves.
const DEL=Float32Array.from({length:N},()=>{const u=rnd();return u<.1?u*.5:.05+.95*u});
const HIDE=5;
// Palettes: [mid, dark, hot, haze, second, unused]
const PAL=[
 ['#f4efe2','#8fb0b6','#f2b134','#a7c3c8','#f2b134','#ffffff'],   // brain on the deep-sea band
 ['#0f3b47','#0f2a33','#9c6b12','#c9d4d4','#3f7f8c','#ffffff'],   // captcha on paper
 ['#f2b134','#f4efe2','#ffffff','#5d8a93','#f4efe2','#ffffff'],   // prime on the deep-sea band: slot 1 is the ink
 ['#0f3b47','#0f2a33','#9c6b12','#c9d4d4','#3f7f8c','#ffffff'],   // eeg on paper
 ['#b9cfd3','#f4efe2','#f2b134','#3d6e78','#f2b134','#ffffff'],   // d131 on the deep-sea band
 ['#0f3b47','#0f2a33','#9c6b12','#c9d4d4','#3f7f8c','#ffffff']].map(p=>p.map(hex));
// each scene also has a version for the other kind of band, so a dot changes colour the moment it crosses an edge
const PALX=[
 ['#0f3b47','#0f2a33','#9c6b12','#c9d4d4','#9c6b12','#ffffff'],   // brain on paper
 ['#b9cfd3','#f4efe2','#f2b134','#3d6e78','#f2b134','#ffffff'],   // captcha on deep sea
 ['#0f3b47','#0f2a33','#9c6b12','#b8c7c9','#9c6b12','#ffffff'],   // prime on paper
 ['#b9cfd3','#f4efe2','#f2b134','#3d6e78','#f2b134','#ffffff'],   // eeg on deep sea
 ['#0f3b47','#0f2a33','#9c6b12','#b3c2c4','#3f7f8c','#ffffff'],   // d131 on paper
 ['#b9cfd3','#f4efe2','#f2b134','#3d6e78','#f2b134','#ffffff']].map(p=>p.map(hex));
const HOMEDARK=[1,0,1,0,1,0];let LD=0;

/* ---------- helpers ---------- */
// Order dots by spatial quantiles so dot i sits in a similar region of every scene.
function reorder(f,arrays){
 const P=f.pos,ids=Uint32Array.from({length:N},(_,i)=>i);
 (function part(lo,hi,d){
  if(hi-lo<12)return;const dim=d%3,mid=(lo+hi)>>1;let a=lo,b=hi-1;
  while(a<b){const pv=P[ids[(a+b)>>1]*3+dim];let i=a,j=b;
   while(i<=j){while(P[ids[i]*3+dim]<pv)i++;while(P[ids[j]*3+dim]>pv)j--;if(i<=j){const k=ids[i];ids[i++]=ids[j];ids[j--]=k}}
   if(mid<=j)b=j;else if(mid>=i)a=i;else break}
  part(lo,mid,d+1);part(mid,hi,d+1)})(0,N,0);
 for(const [arr,s] of [[f.pos,3],[f.tag,1],[f.size,1],...arrays]){const c=arr.slice();for(let i=0;i<N;i++)for(let k=0;k<s;k++)arr[i*s+k]=c[ids[i]*s+k]}
}
function blank(){const f={pos:new Float32Array(N*3),tag:new Uint8Array(N),size:new Float32Array(N).fill(1)};f.cur=f.pos;f.tagNow=f.tag;f.alpha=new Float32Array(N).fill(1);return f}
const W2S=(L,x,y)=>[L[0]+x*L[2],L[1]-y*L[2]];
let W=innerWidth,H=innerHeight,DPR=min(2,devicePixelRatio||1),mobile=W<900;
const chapterLayout=()=>mobile?[W*.5,H*.29,min(W*.42,H*.22)]:[W*.645,H*.52,min(W*.2,H*.37)];
// Switches a scene between its internal views with an interruptible, staggered morph.
function stager(dur=1.1){return{from:0,to:0,p:1,dur,
 set(m){if(m===this.to)return;if(this.p<1&&m===this.from){this.from=this.to;this.to=m;this.p=1-this.p;return}
  if(this.p>=.5)this.from=this.to;this.to=m;this.p=0},
 step(dt){this.p=min(1,this.p+dt/this.dur)},
 e(i){return this.p>=1?1:ease(clamp((this.p-.42*DEL[i])/.58))}}}
// Weighted sampling of simple 2D shapes: disc, ring, rect, box (outline), line.
function shapes(list){const w=list.map(p=>p.t==='disc'?PI*p.r*p.r:p.t==='rect'?(p.x1-p.x0)*(p.y1-p.y0):p.t==='ring'?TAU*p.r*.03:p.t==='box'?2*((p.x1-p.x0)+(p.y1-p.y0))*.03:hypot(p.x1-p.x0,p.y1-p.y0)*.03),tot=w.reduce((a,b)=>a+b,0);
 return(u,v,s,o)=>{let x=u*tot,k=0;for(;k<list.length-1&&x>w[k];k++)x-=w[k];const p=list[k];
  if(p.t==='disc'){const r=p.r*sqrt(v),a=s*TAU;o[0]=p.x+r*cos(a);o[1]=p.y+r*sin(a)}
  else if(p.t==='ring'){const a=v*TAU;o[0]=p.x+p.r*cos(a);o[1]=p.y+p.r*sin(a)}
  else if(p.t==='rect'){o[0]=mix(p.x0,p.x1,v);o[1]=mix(p.y0,p.y1,s)}
  else if(p.t==='box'){const bw=p.x1-p.x0,bh=p.y1-p.y0;let d=v*2*(bw+bh);if(d<bw){o[0]=p.x0+d;o[1]=p.y1}else if((d-=bw)<bh){o[0]=p.x1;o[1]=p.y1-d}else if((d-=bh)<bw){o[0]=p.x1-d;o[1]=p.y0}else{o[0]=p.x0;o[1]=p.y0+d-bw}}
  else{o[0]=mix(p.x0,p.x1,v);o[1]=mix(p.y0,p.y1,v)}}}
const rectPerim=(u,hw,o)=>{let d=u*8*hw;if(d<2*hw){o[0]=-hw+d;o[1]=hw}else if((d-=2*hw)<2*hw){o[0]=hw;o[1]=hw-d}else if((d-=2*hw)<2*hw){o[0]=hw-d;o[1]=-hw}else{o[0]=-hw;o[1]=-hw+d-2*hw}};

/* ---------- 0 · Home: a lit cortex inside a thin ring that carries four projects ---------- */
const hero=(()=>{
 const f=blank();f.rot=true;f.dot=.7;f.dark=1;f.bbox=[-.95,-.9,.95,.9];
 const Y0=-.32,P0=-.18;f.yaw=Y0;f.pitch=P0;
 f.nrm=new Float32Array(N*3);f.expo=new Float32Array(N).fill(.5);f.act=new Float32Array(N);f.flat=new Uint8Array(N);
 const raw=Uint8Array.from(atob(BRAIN),c=>c.charCodeAt(0)),dv=new DataView(raw.buffer),M=raw.length/11|0,NB=33600;
 const role=new Uint8Array(N),rr=new Float32Array(N),th=new Float32Array(N),dy=new Float32Array(N),nid=new Int8Array(N).fill(-1);
 for(let i=0;i<NB;i++){const o=floor(i*M/NB)*11;
  for(let d=0;d<3;d++){f.pos[i*3+d]=dv.getInt16(o+2*d,true)/28000;f.nrm[i*3+d]=dv.getInt8(o+6+d)/127}
  const ex=dv.getUint8(o+9)/255,part=dv.getUint8(o+10);f.expo[i]=ex;f.size[i]=.95+.15*R[i];
  if(part){f.pos[i*3]-=.03;f.pos[i*3+1]+=.055}
  else{const b=(ex-.5)*.034;for(let d=0;d<3;d++)f.pos[i*3+d]+=f.nrm[i*3+d]*b;f.expo[i]=clamp(.5+(ex-.5)*1.25)}
  f.size[i]=.68+.12*R[i]}
 // cortex only: the brainstem and cerebellum dots are moved onto the cortex, so the figure is the cerebrum alone
 {const ctx=[];for(let i=0;i<NB;i++)if(!dv.getUint8(floor(i*M/NB)*11+10))ctx.push(i);
  for(let i=0;i<NB;i++){if(!dv.getUint8(floor(i*M/NB)*11+10))continue;const s=ctx[floor(rnd()*ctx.length)];
   for(let d=0;d<3;d++){f.pos[i*3+d]=f.pos[s*3+d];f.nrm[i*3+d]=f.nrm[s*3+d]}f.expo[i]=f.expo[s]}}
 // hairline contours: the dots that lie on a slice plane trace the outline; every other dot is moved onto
 // the short segment between one of those and its nearest neighbour, so each slice reads as one thin line
 {const DY=.05,DZ=.075,G=new Map();
  for(let q=0;q<NB;q++){const j=q*3,ax=abs(f.nrm[j+1])<.72?1:2,D=ax===1?DY:DZ,v=f.pos[j+ax]/D,k=round(v),key=ax*1000+k;
   let g=G.get(key);if(!g){g={ax,val:k*D,C:[],O:[]};G.set(key,g)}(abs(v-k)<.2?g.C:g.O).push(q);f.pos[j+ax]=k*D}
  const P=f.pos;
  for(const g of G.values()){const C=g.C;if(C.length<3)continue;
   const nb=C.map((a,ia)=>{let b=-1,bd=1e9,b2=-1,bd2=1e9;for(let ib=0;ib<C.length;ib++){if(ib===ia)continue;const d=(P[a*3]-P[C[ib]*3])**2+(P[a*3+1]-P[C[ib]*3+1])**2+(P[a*3+2]-P[C[ib]*3+2])**2;
     if(d<bd){b2=b;bd2=bd;bd=d;b=C[ib]}else if(d<bd2){bd2=d;b2=C[ib]}}return[bd<.01?b:-1,bd2<.01?b2:-1]});
   for(const o of g.O){let c=0,cd=1e9;for(let ic=0;ic<C.length;ic++){const a=C[ic],d=(P[o*3]-P[a*3])**2+(P[o*3+1]-P[a*3+1])**2+(P[o*3+2]-P[a*3+2])**2;if(d<cd){cd=d;c=ic}}
    const a=C[c],b=nb[c][rnd()<.5?0:1]>=0?nb[c][rnd()<.5?0:1]:nb[c][0],u=rnd();for(let d=0;d<3;d++){P[o*3+d]=b<0?P[a*3+d]:mix(P[a*3+d],P[b*3+d],u);f.nrm[o*3+d]=f.nrm[a*3+d]}f.expo[o]=f.expo[a]}}}

 // regions for the scroll sequence: approximate, from surface position (x runs front to back, y up, z left to right)
 const lobe=new Uint8Array(N);
 for(let q=0;q<NB;q++){const j=q*3,x=f.pos[j],y=f.pos[j+1];
  lobe[q]=x>.5?3:(y<-.12&&x>-.45)?2:x<-.5?4:x<-.12?0:1}
 let i=NB;const put=(r,n,fn)=>{for(let k=0;k<n;k++,i++){role[i]=r;f.flat[i]=1;f.size[i]=r===3?1.3:r===4?1.15:.72;fn(k)}};
 put(1,1800,()=>{rr[i]=1.22+.07*rnd()**1.4;th[i]=rnd()*TAU;dy[i]=(rnd()-.5)*.01});   // inner fine dust
 put(2,4600,()=>{rr[i]=1.31+.055*(rnd()+rnd()-1);th[i]=rnd()*TAU;dy[i]=(rnd()-.5)*.012});        // main band
 put(3,700,k=>{nid[i]=k%7;rr[i]=rnd();th[i]=rnd()*TAU;dy[i]=rnd()});                // four project nodes
 put(4,N-i,()=>{rr[i]=1.4+.16*rnd();th[i]=rnd()*TAU;dy[i]=(rnd()-.5)*.03});         // sparse outer grains
 // ring geometry is defined in view space (tilted 24°), then mapped into the brain's frame
 const TILT=24*PI/180,ROLL=-.12,cT=cos(TILT),sT=sin(TILT),cR=cos(ROLL),sR=sin(ROLL),NR=1.35,FRONT=PI/2-.62;
 const NODE=[0,1,2,3,4,5,6].map(k=>.35+k*TAU/7);
 let phi=0,spd=1,focus=-1,hover=-1,rip=null;const V=[0,0,0];
 const ringView=(r,a,y)=>{const x=r*cos(a),z=r*sin(a),vy=-z*sT+y;V[0]=x*cR-vy*sR;V[1]=x*sR+vy*cR-.02;V[2]=z*cT};
 const nodeView=(k,i)=>{ringView(NR,NODE[k]+phi,0);if(i<0)return;
  if(dy[i]<.72){const r=.015*cbrt(rr[i]),a=th[i],b=acos(2*R2[i]-1);V[0]+=r*sin(b)*cos(a);V[1]+=r*cos(b);V[2]+=r*sin(b)*sin(a)}
  else{const a=th[i];V[0]+=.075*cos(a);V[1]+=.075*sin(a)}};
 const toLocal=(c,s,cp,sp,o,j)=>{const ax=V[0],ay=V[1],az2=V[2],y=ay*cp-az2*sp,az=ay*sp+az2*cp;o[j]=ax*c-az*s;o[j+1]=y;o[j+2]=ax*s+az*c};
 {const c=cos(Y0),s=sin(Y0),cp=cos(P0),sp=sin(P0);for(let q=NB;q<N;q++){if(role[q]===3)nodeView(nid[q],q);else ringView(rr[q],th[q],dy[q]);toLocal(c,s,cp,sp,f.pos,q*3)}}
 reorder(f,[[f.nrm,3],[f.expo,1],[f.flat,1],[role,1],[rr,1],[th,1],[dy,1],[nid,1],[lobe,1]]);
 const base=f.pos.slice();f.cur=f.pos.slice();f.tagNow=f.tag.slice();
 // where each region moves when the brain is taken apart, and its centre (for the labels)
 const XD=[[-.55,.7,0],[.1,1,0],[-.15,-.75,0],[1,.12,0],[-1,.05,0]],CEN=[0,1,2,3,4].map(()=>[0,0,0,0]);
 for(let q=0;q<NB;q++){const c=CEN[lobe[q]];c[0]+=base[q*3];c[1]+=base[q*3+1];c[2]+=base[q*3+2];c[3]++}
 CEN.forEach(c=>{c[0]/=c[3];c[1]/=c[3];c[2]/=c[3];if(c===CEN[2])c[2]=.45});
 const homeEl=document.getElementById('home');
 const G=[0,0,0],OG=72,occ=new Uint8Array(OG*OG),occ2=new Uint8Array(OG*OG);let occT=-1;
 const hidden=()=>{const ps=1/(1-V[2]*.2),gx=floor((V[0]*ps+1.25)/2.5*OG),gy=floor((V[1]*ps+1.25)/2.5*OG);return gx>=0&&gy>=0&&gx<OG&&gy<OG&&occ2[gy*OG+gx]===1};
 f.update=(t,dt,rdt)=>{
  const sp0=homeEl?clamp((scrollY-.1*H)/(1.55*H)):0,P=REDUCED?(sp0>.05?1:0):sp0;LAB.heroP=P;
  const e1=sm(0,.34,P),e2=sm(.36,.58,P),e3=sm(.55,.92,P);f.e1=e1;f.e2=e2;f.solid=e1*(1-e2);   // turn while solid, then hollow, then the labels
  const tg=focus>=0||hover>=0?0:LAB.nearRing?.3:1;spd+=(tg-spd)*(1-exp(-rdt*3));
  if(focus>=0){let d=FRONT-NODE[focus]-phi;d-=TAU*round(d/TAU);phi+=d*(1-exp(-rdt*2.6))}
  else phi+=dt*TAU/40*spd;
  const L=f.L,c=cos(f.yaw),s=sin(f.yaw),cp=cos(f.pitch),sp=sin(f.pitch),lit=focus>=0?focus:hover;
  let gon=0;if(lit>=0){ringView(NR,NODE[lit]+phi,0);toLocal(c,s,cp,sp,G,0);const l=hypot(G[0],G[1],G[2])||1;G[0]/=l;G[1]/=l;G[2]/=l;gon=1}
  if(++occT%3===0){occ.fill(0);for(let q=0;q<NB;q+=2){const j=q*3,x=f.cur[j],y=f.cur[j+1],z=f.cur[j+2],rx=x*c+z*s,rz=z*c-x*s,ry=y*cp+rz*sp,rz2=rz*cp-y*sp,ps=1/(1-rz2*.2);
    const gx=floor((rx*ps+1.25)/2.5*OG),gy=floor((ry*ps+1.25)/2.5*OG);if(gx>=0&&gy>=0&&gx<OG&&gy<OG)occ[gy*OG+gx]=1}
   occ2.set(occ);for(let y=1;y<OG-1;y++)for(let x=1;x<OG-1;x++)if(occ[y*OG+x])occ2[y*OG+x-1]=occ2[y*OG+x+1]=occ2[(y-1)*OG+x]=occ2[(y+1)*OG+x]=1}
  const ripAge=rip?t-rip.t:9,edge=-1e9,tick=floor(t*6),k=min(1,(rdt||1/60)*6);
  for(let i=0,j=0;i<N;i++,j+=3){
   const r=role[i];
   if(r===0){let a=0;
    if(gon){const d=f.nrm[j]*G[0]+f.nrm[j+1]*G[1]+f.nrm[j+2]*G[2];a=.36*sm(.5,.97,d)}
    if(ripAge<2.4){const dd=hypot(base[j]-rip.p[0],base[j+1]-rip.p[1],base[j+2]-rip.p[2]),g=abs(dd-ripAge*.7);if(g<.07)a=max(a,(1-g/.07)*(1-ripAge/2.4)*.9)}
    if(hash(i,tick)>.9989)a=max(a,.3);
    const lb=lobe[i];if(LAB.lobeHot===lb)a=max(a,.55*e3);
    f.act[i]+=(a-f.act[i])*k;const b=f.act[i]*.02,d=XD[lb],m=0,hz=0;
    f.cur[j]=base[j]+f.nrm[j]*b+d[0]*m;f.cur[j+1]=base[j+1]+f.nrm[j+1]*b+d[1]*m;f.cur[j+2]=base[j+2]+f.nrm[j+2]*b+d[2]*m+hz+(lb===2?hz*1.5:0);continue}
   if(r===3)nodeView(nid[i],i);else ringView(rr[i],th[i]+phi*(r===1?1.35:r===4?.8:1),dy[i]);
   let a=r===4?.7:r===1?.62:1;
   if(V[2]<0)a*=hidden()?0:.5;                                               // the far side passes behind the brain
   a*=(1-e1)*(r===3?1:.19);
   if(r===3&&dy[i]>=.72&&nid[i]!==lit)a=0;
   if(L)a*=sm(edge-30,edge+70,L[0]+V[0]*L[2]);                              // keep the text column clear
   f.alpha[i]=a;f.tagNow[i]=r===1||r===4?3:r===2?0:nid[i]===lit?2:4;
   toLocal(c,s,cp,sp,f.cur,j)}
  if(LAB.onRing&&L){const out=[];for(let q=0;q<7;q++){ringView(NR,NODE[q]+phi,0);const sc=1/(1-V[2]*.2),e=(V[0]/.84)**2+((V[1]+.03)/.76)**2;
   out.push({x:L[0]+V[0]*L[2]*sc,y:L[1]-V[1]*L[2]*sc,z:V[2],behind:V[2]<0&&hidden()})}LAB.onRing(out)}
  if(LAB.onLobes&&L){const c=cos(f.yaw),s2=sin(f.yaw),cp=cos(f.pitch),sp=sin(f.pitch),out=[];
   for(let q=0;q<5;q++){const C=CEN[q],d=XD[q],m=.13*e2,x=C[0]+d[0]*m,y=C[1]+d[1]*m,z=C[2]+d[2]*m,rx=x*c+z*s2,rz=z*c-x*s2,ry=y*cp+rz*sp,rz2=rz*cp-y*sp,ps=1/(1-rz2*.2);
    out.push({x:L[0]+rx*ps*L[2],y:L[1]-ry*ps*L[2]})}
   LAB.onLobes({p:P,e3,pts:out})}
 };
 f.focus=k=>{focus=k};f.hoverNode=k=>{hover=k};
 let introTime=0;
 f.aim=t=>{if(document.documentElement.classList.contains("entering"))introTime=t; t-=introTime;const e=f.e1||0;return[mix(Y0+.2*sin(t*.11),-.1,e)+TAU*e,mix(P0+.05*sin(t*.07),-.1,e)-.28*sin(PI*e)]};
 f.reset=()=>{f.user=false;focus=-1};f.dbl=f.reset;
 f.click=(sx,sy,scr)=>{let best=28*28,bi=-1;for(let i=0;i<N;i++){if(role[i])continue;const dx=scr[i*3]-sx,dy2=scr[i*3+1]-sy,d=dx*dx+dy2*dy2;if(d<best&&scr[i*3+2]>-.2){best=d;bi=i}}
  if(bi>=0)rip={p:[base[bi*3],base[bi*3+1],base[bi*3+2]],t:LAB.time};return true};
 f.layout=()=>{const e=f.e1||0;return mobile?[W*.5,mix(H*.3,H*.33,e),min(W*.3,H*.17)*mix(1,1.15,e)]:[mix(W*.7,W*.5,e),H*.5,min(W*.215,H*.34)*mix(1,1.06,e)]};
 return f})();

/* ---------- 1 · CaptchaArena: 20 equal types, regrouped by interaction mode, then 50 marks ---------- */
const captcha=(()=>{
 const f=blank();f.bbox=[-1.05,-1.05,1.05,1.05];
 const TYPES=[['Geometry Click','S'],['Misleading Click','S'],['Pick Area','S'],['Place Dot','S'],['Select Animal','S'],['Bingo','M'],['Click Order','M'],['Image Recognition','M'],['Patch Select','M'],['Unusual Detection','M'],
  ['Connect Icon','A'],['Coordinates','A'],['Dart Count','A'],['Image Matching','A'],['Object Match','A'],['Path Finder','A'],['Rotation Match','A'],['Hold Button','R'],['Slide Puzzle','R'],['Dice Count','T']];
 const MODES='SMART',MNAME={S:'single-click',M:'multi-click',A:'arrow-cycle',R:'real-time',T:'text-entry'};
 const col=TYPES.map(t=>MODES.indexOf(t[1])),row=TYPES.map((t,k)=>TYPES.slice(0,k).filter(u=>u[1]===t[1]).length);
 // a small glyph per type, drawn from its interaction mode
 const glyph=k=>{const m=TYPES[k][1],h=(a)=>hash(k,a);
  if(m==='S'){const L=[];for(let q=0;q<6;q++)L.push({t:'disc',x:mix(-.33,.33,h(q)),y:mix(-.3,.3,h(q+9)),r:.055});L.push({t:'ring',x:L[0].x,y:L[0].y,r:.11});return L}
  if(m==='M'){const L=[];for(let q=0;q<9;q++){const x=-.27+(q%3)*.27,y=.27-floor(q/3)*.27,on=h(q)>.55;L.push({t:on?'rect':'box',x0:x-.1,x1:x+.1,y0:y-.1,y1:y+.1})}return L}
  if(m==='A')return[{t:'box',x0:-.4,x1:-.04,y0:-.15,y1:.3},{t:'box',x0:.04,x1:.4,y0:-.15,y1:.3},{t:'disc',x:-.22,y:.07,r:.07},{t:'disc',x:.22+.06*(h(1)-.5),y:.07+.06*(h(2)-.5),r:.07},
   {t:'line',x0:-.12,y0:-.3,x1:-.2,y1:-.25},{t:'line',x0:-.12,y0:-.3,x1:-.2,y1:-.35},{t:'line',x0:.12,y0:-.3,x1:.2,y1:-.25},{t:'line',x0:.12,y0:-.3,x1:.2,y1:-.35}];
  if(m==='R')return k===17?[{t:'disc',x:0,y:.03,r:.14},{t:'ring',x:0,y:.03,r:.25}]:[{t:'line',x0:-.38,y0:-.25,x1:.38,y1:-.25},{t:'rect',x0:.02,x1:.14,y0:-.31,y1:-.19},{t:'box',x0:-.35,x1:.35,y0:-.05,y1:.35},{t:'rect',x0:-.1,x1:.06,y0:.06,y1:.22}];
  return[{t:'box',x0:-.36,x1:-.06,y0:.0,y1:.3},{t:'box',x0:.06,x1:.36,y0:.0,y1:.3},{t:'disc',x:-.21,y:.15,r:.035},{t:'disc',x:.14,y:.08,r:.03},{t:'disc',x:.28,y:.22,r:.03},{t:'box',x0:-.36,x1:.36,y0:-.36,y1:-.16},{t:'line',x0:-.3,y0:-.26,x1:-.3,y1:-.2}]};
 // where each type's recorded actions happen, in glyph coordinates, and how they read in the log
 const G300=v=>round((v+.5)*300);
 const plan=k=>{const m=TYPES[k][1],G=glyph(k);
  if(m==='S'){const r=G.find(p=>p.t==='ring');return{pts:[[r.x,r.y]],steps:[`click (${G300(r.x)}, ${G300(-r.y)})`,'submit']}}
  if(m==='M'){const on=G.map((p,q)=>[p,q]).filter(([p])=>p.t==='rect');return{pts:on.map(([p])=>[(p.x0+p.x1)/2,(p.y0+p.y1)/2]),steps:[...on.map(([,q])=>`click cell ${q+1}`),'submit']}}
  if(m==='A')return{pts:[[.16,-.3],[.16,-.3],[-.16,-.3]],steps:['click → next option','click → next option','click ← back one','submit']};
  if(m==='R')return k===17?{pts:[[0,.03]],steps:['press (150, 141)','hold 2.0 s','release']}:{pts:[[.08,-.25],[.3,-.25]],steps:['press the slider (174, 225)','drag to (240, 225)','release']};
  return{pts:[[-.3,-.26]],steps:['click the answer box','type 7','submit']}};
 // the workflow at a glance: four puzzle types replay and get checked, then the grid opens to sixteen
 // slots are a 4x4 grid; the centre four (5,6,9,10) are the first act, shown 2x2 and large
 const TT=12,HW=.465,CEN=[5,6,9,10];
 const SLOT_T=[12,1,15,4, 13,6,16,11, 9,18,0,14, 3,10,19,7];   // type per slot: centre = click order, rotation match, slide puzzle, geometry click
 const RING=[0,1,2,3,7,11,15,14,13,12,8,4];                    // outer slots, clockwise from top left
 const WT=Array.from({length:16},(_,q)=>CEN.includes(q)?3:1),WS=[];{let c=0;for(let q=0;q<16;q++){WS.push(c);c+=WT[q]}}
 const slotOf=v=>{const x=v*24;let q=15;while(WS[q]>x)q--;return[q,(x-WS[q])/WT[q]]};
 const C16=q=>{const r=floor(q/4),c=q%4,ts=(1.9-3*.08)/4;return[-.95+ts/2+c*(ts+.08),.95-ts/2-r*(ts+.08),ts]};
 const C4=q=>{const j=CEN.indexOf(q);if(j<0){const c=C16(q);return[c[0]*1.7,c[1]*1.7,c[2]]}const ts=(1.9-.14)/2;return[(j%2?1:-1)*(ts/2+.07),(j<2?1:-1)*(ts/2+.07),ts]};
 const SL=[];for(let q=0;q<16;q++){const k=SLOT_T[q],P=plan(k),G=glyph(k),m=TYPES[k][1];
  const path=[[-.44,-.44],...P.pts],cum=[0];for(let z=1;z<path.length;z++)cum.push(cum[z-1]+max(.05,hypot(path[z][0]-path[z-1][0],path[z][1]-path[z-1][1])));
  SL.push({k,m,P,path,cum,tot:cum[cum.length-1],content:shapes(m==='M'?G.map(p=>({t:'box',x0:p.x0,x1:p.x1,y0:p.y0,y1:p.y1})):G),targets:m==='M'?G.filter(p=>p.t==='rect'):[],a4:C4(q),a16:C16(q)})}
 // when each slot starts and how long its replay lasts
 const START=new Float32Array(16),DUR=new Float32Array(16);
 CEN.forEach((q,j)=>{START[q]=1.0+.45*j;DUR[q]=2.0});RING.forEach((q,j)=>{START[q]=6.0+.22*j;DUR[q]=1.3});
 const ROLE=new Uint8Array(N),SLOT=new Uint8Array(N),loc=new Float32Array(N*2),aux=new Float32Array(N);
 const CNT=[3200,20000,5200,4200,2600,600,1800];   // frame, content, targets, trail, rings, cursor, check
 {const o=[0,0];let i=0;CNT.forEach((c,r)=>{for(let q=0;q<c;q++,i++){const[sq,v]=slotOf((q+.5)/c),S=SL[sq];ROLE[i]=r;SLOT[i]=sq;
   const u=(i*.7548776662)%1,w=(i*.5698402910)%1;
   if(r===0)rectPerim(v,HW,o);
   else if(r===1||(r===2&&!S.targets.length))S.content(u,w,rnd(),o);
   else if(r===2){const tI=min(S.targets.length-1,floor(v*S.targets.length)),T=S.targets[tI];o[0]=mix(T.x0,T.x1,rnd());o[1]=mix(T.y0,T.y1,rnd());aux[i]=tI}
   else if(r===3){const d=v*S.tot;let z=1;while(z<S.cum.length-1&&S.cum[z]<d)z++;const e=clamp((d-S.cum[z-1])/(S.cum[z]-S.cum[z-1]));o[0]=mix(S.path[z-1][0],S.path[z][0],e);o[1]=mix(S.path[z-1][1],S.path[z][1],e);aux[i]=v}
   else if(r===4){const n=S.P.pts.length,j=min(n-1,floor(v*n)),an=(v*n%1)*TAU;o[0]=S.P.pts[j][0]+.075*cos(an);o[1]=S.P.pts[j][1]+.075*sin(an);aux[i]=j}
   else if(r===5){const an=rnd()*TAU,rr=.035*sqrt(rnd());o[0]=rr*cos(an);o[1]=rr*sin(an)}
   else{let px,py;if(v<.55){const an=v/.55*TAU;px=.075*cos(an);py=.075*sin(an)}else{const z=(v-.55)/.45;px=z<.4?mix(-.035,-.008,z/.4):mix(-.008,.04,(z-.4)/.6);py=z<.4?mix(.002,-.028,z/.4):mix(-.028,.035,(z-.4)/.6)}
    o[0]=HW-.1+px*1.25;o[1]=HW-.1+py*1.25}
   loc[i*2]=o[0];loc[i*2+1]=o[1]}});
  for(;i<N;i++){ROLE[i]=9}}
 const U=new Float32Array(16),CX=new Float32Array(16),CY=new Float32Array(16),SC=new Float32Array(16),VA=new Float32Array(16),CUR=new Float32Array(32),VER=new Float32Array(16);
 for(let i=0;i<N;i++){const q=SLOT[i],a=SL[q].a4,sc=a[2]/(2*HW);f.pos.set([a[0]+loc[i*2]*sc,a[1]+loc[i*2+1]*sc,0],i*3);f.size[i]=ROLE[i]===5?1.25:ROLE[i]===3?1.05:.85}
 f.cur=f.pos.slice();f.tagNow=f.tag.slice();
 let lastSig='';
 f.update=(t,dt,rdt)=>{
  const ph=REDUCED?11:t%TT;
  // 0 = the 2x2 view, 1 = the 4x4 view; it opens after the first four are checked and closes as the loop restarts
  const open=ease(clamp((ph-4.9)/1.0))*(1-ease(clamp((ph-11.2)/.8)));
  const fadeAll=ph<11.2?1:1-sm(11.2,11.7,ph);
  for(let q=0;q<16;q++){const S=SL[q],cen=CEN.includes(q);
   CX[q]=mix(S.a4[0],S.a16[0],open);CY[q]=mix(S.a4[1],S.a16[1],open);SC[q]=mix(S.a4[2],S.a16[2],open)/(2*HW);
   VA[q]=(cen?1:open)*(cen?mix(1,.62,open):1)*(ph>11.2?fadeAll:1)*sm(0,.5,ph);
   const u=clamp((ph-START[q])/DUR[q]);U[q]=ph>11.2?0:u;
   const cd=U[q]*S.tot;let z=1;while(z<S.cum.length-1&&S.cum[z]<cd)z++;const e=clamp((cd-S.cum[z-1])/(S.cum[z]-S.cum[z-1]));
   CUR[q*2]=mix(S.path[z-1][0],S.path[z][0],e);CUR[q*2+1]=mix(S.path[z-1][1],S.path[z][1],e);
   VER[q]=ph>11.2?0:sm(START[q]+DUR[q]+.05,START[q]+DUR[q]+.35,ph)}
  // the terminal: one line per checked run
  const done=[];for(let q=0;q<16;q++)if(VER[q]>.5)done.push(q);done.sort((x,y)=>START[x]-START[y]);
  const act=open<.5?'four':'sixteen',sig=act+done.join(',');
  if(sig!==lastSig){lastSig=sig;LAB.onCa&&LAB.onCa({act,open,runs:done.map(q=>({name:TYPES[SL[q].k][0],mode:SL[q].m,steps:SL[q].P.steps.length})),shown:act==='four'?4:16})}
  for(let i=0,j=0;i<N;i++,j+=3){const r=ROLE[i];if(r===9){f.alpha[i]=0;continue}
   const q=SLOT[i],S=SL[q],sc=SC[q],u=U[q],cd=u*S.tot,reached=z=>cd>=S.cum[z+1]-1e-4;let a=1,tg=0,lx=loc[i*2],ly=loc[i*2+1];
   if(r===0){a=.55+.45*VER[q];tg=VER[q]>.3?4:0}
   else if(r===1)a=.85;
   else if(r===2){a=S.m==='M'?(reached(aux[i])?.9:0):.85;tg=S.m==='M'?2:0}
   else if(r===3){a=aux[i]<=u?.95:0;tg=2}
   else if(r===4){a=reached(aux[i])?.9:0;tg=2}
   else if(r===5){lx+=CUR[q*2];ly+=CUR[q*2+1];a=u>0&&u<1?1:0;tg=2}
   else{a=VER[q];tg=4}
   f.cur[j]=CX[q]+lx*sc;f.cur[j+1]=CY[q]+ly*sc;f.cur[j+2]=0;f.alpha[i]=a*VA[q];f.tagNow[i]=tg}};
 f.layout=chapterLayout;
 f.hover=()=>null;f.click=()=>false;
 f.setMode=()=>{};f.setType=()=>{};
 f.local=1;LAB.modes.ca='types';
 return f})();

/* ---------- 2 · PRIME: a claim, the run log line by line, then a verdict (illustrative tasks) ---------- */
const prime=(()=>{
 const f=blank();f.dark=1;f.bbox=[-1.05,-1.05,1.05,1.05];
 const CASES=[
  {task:'0217',ok:false,lines:[['claim','"analysis finished, report saved"',''],['log','load_data ...... exit 0','ok'],['log','run_analysis ... exit 1','no'],['log','save_report ....','miss']]},
  {task:'0342',ok:true,lines:[['claim','"DE analysis on 3 samples: 41 genes"',''],['log','load_counts .... exit 0','ok'],['log','run_deseq2 ..... exit 0','ok'],['log','write_table .... 41 rows','ok']]}];
 const TC=7.2,T0=[.3,1.3,2.4,3.5],TV=4.8;
 const words=(x0,x1,y,sd)=>{const W=[];let x=x0,q=0;while(x<x1-.03){const l=min(x1-x,.07+.17*hash(sd,q++));W.push({t:'rect',x0:x,x1:x+l,y0:y-.018,y1:y+.018});x+=l+.035}return W};
 const box=(x0,x1,y0,y1)=>({t:'box',x0,x1,y0,y1});
 const check=(x,y,s)=>[{t:'line',x0:x-.6*s,y0:y,x1:x-.15*s,y1:y-.45*s},{t:'line',x0:x-.15*s,y0:y-.45*s,x1:x+.65*s,y1:y+.5*s}];
 const cross=(x,y,s)=>[{t:'line',x0:x-.5*s,y0:y-.5*s,x1:x+.5*s,y1:y+.5*s},{t:'line',x0:x-.5*s,y0:y+.5*s,x1:x+.5*s,y1:y-.5*s}];
 // each piece: shapes, when it appears (seconds into the case), whether it writes left to right, colour slot, strength
 function pieces(C){const L=[];
  L.push({S:[box(-.95,.95,.56,.96)],t:.1,tg:3,a:.8});
  L.push({S:[{t:'rect',x0:-.9,x1:-.84,y0:.86,y1:.92}],t:.2,tg:1,a:1});
  L.push({S:words(-.78,.75,.84,C.task*1),t:T0[0],grow:1,tg:1,a:1});
  L.push({S:words(-.78,.25,.7,C.task*1+7),t:T0[0]+.25,grow:1,tg:1,a:1});
  L.push({S:[box(-.95,.95,-.42,.44)],t:.9,tg:3,a:.8});
  for(let r=1;r<4;r++){const y=.3-(r-1)*.27,st=C.lines[r][2];
   L.push({S:[{t:'disc',x:-.84,y,r:.025}],t:T0[r],tg:1,a:1});
   L.push({S:words(-.74,st==='miss'?-.05:.42,y,r*13+C.ok),t:T0[r],grow:1,tg:1,a:.95});
   L.push({S:st==='ok'?check(.76,y,.09):st==='no'?cross(.76,y,.08):[box(.68,.84,y-.06,y+.06)],t:T0[r]+.55,tg:st==='ok'?0:2,a:1});
   // a thin rule from the claim down to the line being checked
   L.push({S:[{t:'line',x0:.9,y0:.56,x1:.9,y1:y}],t:T0[r]+.3,tg:3,a:.5})}
  L.push({S:words(-.9,.25,-.72,C.ok?5:6),t:TV,grow:1,tg:C.ok?0:2,a:1});
  L.push({S:[{t:'ring',x:.66,y:-.72,r:.19},{t:'ring',x:.66,y:-.72,r:.17}],t:TV,tg:C.ok?0:2,a:1});
  L.push({S:C.ok?check(.66,-.72,.14):cross(.66,-.72,.12),t:TV+.2,tg:C.ok?0:2,a:1});
  return L}
 const nz=v=>{const l=hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 // Cα trace of ubiquitin, RCSB PDB 1UBQ (CC0), in a viewing frame with the helix in front of the sheet (tools/ubq.mjs)
 const UBQ=[-254,-496,-32,-116,-468,-93,-82,-328,-146,49,-273,-205,118,-142,-162,217,-90,-270,325,7,-219,406,109,-302,533,21,-296,471,-95,-372,446,-181,-249,303,-237,-236,254,-284,-99,137,-382,-81,41,-362,37,-76,-445,91,-195,-355,121,-347,-351,132,-434,-247,60,-485,-205,199,-344,-158,240,-320,-9,251,-209,64,174,-141,94,310,-134,-58,334,-73,-85,196,36,20,224,67,-49,358,83,-186,286,181,-119,187,261,-59,305,265,-196,374,319,-265,248,412,-162,181,434,-61,293,379,65,225,313,161,327,163,183,295,183,336,293,275,321,170,176,233,91,85,287,-21,-3,174,-80,-63,190,-221,-171,104,-291,-246,138,-420,-188,279,-413,-244,312,-273,-157,333,-147,-213,238,-39,-258,302,94,-226,235,230,-369,223,289,-434,157,165,-432,5,139,-381,-68,13,-528,-101,-21,-559,50,-27,-468,58,-150,-516,-74,-214,-375,-138,-202,-394,-287,-242,-298,-407,-226,-165,-397,-300,-174,-245,-319,-43,-164,-318,-29,-34,-235,87,63,-261,170,112,-142,238,250,-154,325,295,-34,315,438,20,439,466,108,437,577,214,559,664,181,642,700,57];
 const ELS=[[23,34,'H','α-helix · residues 23–34'],[56,59,'H','3₁₀ helix · residues 56–59'],[1,7,'E','β-strand · residues 1–7'],[10,17,'E','β-strand · residues 10–17'],
  [40,45,'E','β-strand · residues 40–45'],[48,50,'E','β-strand · residues 48–50'],[64,72,'E','β-strand · residues 64–72']];
 const CA=[],SS=[],EL=[];for(let r=0;r<76;r++){CA.push([UBQ[r*3]/1000,UBQ[r*3+1]/1000,UBQ[r*3+2]/1000]);const e=ELS.findIndex(q=>r+1>=q[0]&&r+1<=q[1]);SS.push(e<0?'L':ELS[e][2]);EL.push(e)}
 // ribbon normals: radial for the helix, the pleat direction for strands (kept on one side)
 const NV=CA.map((p,j)=>{const a=CA[max(0,j-1)],b=CA[min(75,j+1)];return nz([0,1,2].map(q=>p[q]-(a[q]+b[q])/2))});
 for(let j=1;j<76;j++)if(SS[j]==='E'&&SS[j-1]==='E'&&NV[j].reduce((s,v,q)=>s+v*NV[j-1][q],0)<0)NV[j]=NV[j].map(v=>-v);
 const NS=NV.map((n,j)=>SS[j]!=='E'?n:nz([0,1,2].map(q=>n[q]+(SS[j-1]==='E'?NV[j-1][q]:0)+(SS[j+1]==='E'?NV[j+1][q]:0))));
 const cat=(j,s)=>{const g=k=>CA[clamp(k,0,CA.length-1)],p0=g(j-1),p1=g(j),p2=g(j+1),p3=g(j+2),s2=s*s,s3=s2*s;
  return[0,1,2].map(q=>.5*((2*p1[q])+(-p0[q]+p2[q])*s+(2*p0[q]-5*p1[q]+4*p2[q]-p3[q])*s2+(-p0[q]+3*p1[q]-3*p2[q]+p3[q])*s3))};
 const kind=j=>SS[j]===SS[j+1]?SS[j]:(SS[j]==='E'&&SS[j+1]==='L'&&SS[j-1]==='E')?'A':'L';   // A: the last step of a strand carries the arrowhead
 const WH=.12,WE=.13,WA=.23,RL=.011;
 const segW=[];for(let j=0;j<75;j++){const l=hypot(...[0,1,2].map(q=>CA[j+1][q]-CA[j][q])),t=kind(j);segW.push(l*(t==='H'?WH:t==='E'?WE:t==='A'?WA*.5:.045))}
 const segTot=segW.reduce((a,b)=>a+b,0);
 // ---- the structure: ubiquitin as a ribbon (each dot remembers its residue) ----
 const SEQ='MQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYNIQKESTLHLVLRLRGG';
 f.nrm=new Float32Array(N*3);f.expo=new Float32Array(N);f.act=new Float32Array(N);f.flat=new Uint8Array(N);
 const res=new Uint8Array(N),PB=new Float32Array(N*3),NB=new Float32Array(N*3);
 for(let i=0;i<N;i++){let x=rnd()*segTot,j=0;for(;j<segW.length-1&&x>segW[j];j++)x-=segW[j];const s=clamp(x/segW[j]),P=cat(j,s),Pa=cat(j,s+.02),Pb=cat(j,s-.02),T=nz([0,1,2].map(q=>Pa[q]-Pb[q]));
  const t=kind(j),side=rnd()<.5?1:-1;let off,nn;
  if(t==='L'){const a0=nz(cr(T,[.3,.5,.8])),a1=cr(T,a0),a=rnd()*TAU;nn=[0,1,2].map(q=>a0[q]*cos(a)+a1[q]*sin(a));off=nn.map(v=>v*RL)}
  else{const nb=t==='A'?NS[j]:NS[j+1],hint=nz([0,1,2].map(q=>mix(NS[j][q],nb[q],s))),bw=nz(cr(T,hint)),n2=nz(cr(bw,T));
   let w=t==='H'?WH*(SS[j-1]!=='H'?sm(0,1,s)*.7+.3:1)*(SS[j+2]!=='H'?sm(1,0,s)*.7+.3:1):t==='E'?WE:WA*(1-s)+.012;
   const v=rnd()<.34?(rnd()<.5?-1:1)*(.5-.035*rnd()):rnd()-.5;off=[0,1,2].map(q=>bw[q]*v*w+n2[q]*side*.007);nn=n2.map(q=>q*side)}
  for(let q=0;q<3;q++){PB[i*3+q]=P[q]+off[q];NB[i*3+q]=nn[q]}
  res[i]=s<.5?j:j+1;f.expo[i]=.5+.1*nn[1]-.32*P[2];f.size[i]=(t==='L'?.75:.85)+.2*R[i]}
 // ---- the text: the same 76 residues as one-letter codes, coloured by structure ----
 const TX=new Float32Array(N*2),TT=new Uint8Array(N),COLS=19,CW=.1,ROWY=[.5,.26,.02,-.22];
 let textReady=false;
 function rasterText(){const S=400,cv=document.createElement('canvas');cv.width=COLS*40;cv.height=4*80;const g=cv.getContext('2d');
  g.fillStyle='#000';g.font='600 46px "JetBrains Mono", ui-monospace, monospace';g.textAlign='center';g.textBaseline='middle';
  for(let r=0;r<76;r++)g.fillText(SEQ[r],(r%COLS)*40+20,floor(r/COLS)*80+40);
  const d=g.getImageData(0,0,cv.width,cv.height).data,cells=Array.from({length:76},()=>[]);
  for(let y=0;y<cv.height;y+=1)for(let x=0;x<cv.width;x+=1){if(d[(y*cv.width+x)*4+3]<140)continue;const c=floor(x/40),rw=floor(y/80),r=rw*COLS+c;if(r<76)cells[r].push(x,y)}
  for(let i=0;i<N;i++){const r=res[i],L=cells[r];if(!L.length){TX[i*2]=-9;continue}const q=floor(hash(i,31)*L.length/2)*2;
   TX[i*2]=-.95+L[q]/S;TX[i*2+1]=ROWY[floor(r/COLS)]-(L[q+1]-floor(r/COLS)*80-40)/S;TT[i]=SS[r]==='H'?2:SS[r]==='E'?0:1}
  textReady=true}
 // ---- the check: the claim card as before ----
 const tgt=new Float32Array(N*2),tA=new Float32Array(N),gx=new Float32Array(N),tgN=new Uint8Array(N),aN=new Float32Array(N);
 const o=[0,0];let C=null;
 function build(c){C=CASES[c];const L=pieces(C),Sm=L.map(p=>shapes(p.S));
  const wt=L.map(p=>p.S.reduce((a,q)=>a+(q.t==='rect'?(q.x1-q.x0)*(q.y1-q.y0)*9:q.t==='disc'?PI*q.r*q.r*9:q.t==='box'?2*((q.x1-q.x0)+(q.y1-q.y0))*.05:q.t==='ring'?TAU*q.r*.06:hypot(q.x1-q.x0,q.y1-q.y0)*.06),0)),tot=wt.reduce((a,b)=>a+b,0);
  const cumw=[];wt.reduce((a,b,i)=>(cumw[i]=a+b,a+b),0);
  for(let i=0;i<N;i++){const u=(i*.7548776662)%1*tot;let k=0;while(k<L.length-1&&cumw[k]<u)k++;Sm[k](((i*.5698402910)%1),R[i],R2[i],o);
   tgt[i*2]=o[0];tgt[i*2+1]=o[1];tA[i]=L[k].t;gx[i]=L[k].grow?(o[0]+1)/2:0;tgN[i]=L[k].tg;aN[i]=L[k].a}}
 build(0);
 for(let i=0;i<N;i++){f.pos.set([PB[i*3],PB[i*3+1],PB[i*3+2]],i*3)}
 f.cur=f.pos.slice();f.tagNow=f.tag.slice();f.yaw=0;f.pitch=0;
 // one cycle: structure (0–4.6 s), structure → sequence (4.6–6.6), sequence, sequence → check (8.8–9.6), check, back to structure
 const TCY=17,TQ=4.6,TK=8.8,TB=16.2,CK=9.4;let cyc=-1,lastShown=-1,lastPh='',lastRes=-1;
 const Pp=[0,0,0];
 f.update=(t,dt,rdt)=>{
  if(!textReady)rasterText();
  const c=floor(t/TCY),lt=t-c*TCY;if(c!==cyc){cyc=c;build(c%2);lastShown=-1}
  const ph=lt<TQ?'structure':lt<TK?'sequence':'check';
  const typed=clamp(floor((lt-TQ)/1.2*76),0,76);
  if(ph!==lastPh||(ph==='sequence'&&typed!==lastRes)){lastPh=ph;lastRes=typed;LAB.onPrPhase&&LAB.onPrPhase({phase:ph,typed,seq:SEQ})}
  const lc=lt-CK,shown=lc>=TV?5:T0.filter(x=>lc>=x).length;
  if(ph==='check'&&shown!==lastShown){lastShown=shown;LAB.onPr&&LAB.onPr({task:C.task,lines:C.lines,shown,verdict:C.ok})}
  const ang=t*.32,ca=cos(ang),sa=sin(ang),cp=cos(-.18),sp=sin(-.18);
  for(let i=0,j=0;i<N;i++,j+=3){
   // structure, rotated here so the text and the card stay flat
   const x0=PB[j],y0=PB[j+1],z0=PB[j+2],rx=x0*ca+z0*sa,rz=z0*ca-x0*sa,ry=y0*cp-rz*sp,rz2=y0*sp+rz*cp;
   const nx0=NB[j],ny0=NB[j+1],nz0=NB[j+2],nrx=nx0*ca+nz0*sa,nrz=nz0*ca-nx0*sa;f.nrm[j]=nrx;f.nrm[j+1]=ny0*cp-nrz*sp;f.nrm[j+2]=ny0*sp+nrz*cp;
   const kt=ease(clamp((lt-TQ-res[i]/76*1.2)/.75)),kc=ease(clamp((lt-TK-.45*DEL[i])/.7)),kb=ease(clamp((lt-TB-.3*DEL[i])/.65));
   const hasT=TX[j/3*2]>-5,tx=hasT?TX[i*2]:rx,ty=hasT?TX[i*2+1]:ry;
   let x=rx,y=ry,z=rz2,al=1,tg=0,flat=0;
   if(kt>0){const arc=sin(PI*kt)*.12*(R[i]-.5);x=mix(rx,tx,kt);y=mix(ry,ty,kt)+arc;z=mix(rz2,0,kt);if(kt>.5){flat=1;tg=TT[i]}}
   if(kc>0){x=mix(x,tgt[i*2],kc);y=mix(y,tgt[i*2+1],kc);z=0;flat=1;if(kc>.5)tg=tgN[i]}
   if(lt>=TK&&kc>.5){const vis=sm(0,.25,lc-tA[i]-gx[i]*.55);al=aN[i]*max(vis,1-kc)}
   if(kb>0){x=mix(x,rx,kb);y=mix(y,ry,kb);z=mix(z,rz2,kb);al=mix(al,1,kb);if(kb>.5){flat=0;tg=0}}
   if(!hasT&&ph==='sequence')al*=1-kt;
   f.cur[j]=x;f.cur[j+1]=y;f.cur[j+2]=z;f.alpha[i]=al;f.tagNow[i]=tg;f.flat[i]=flat}};
 f.layout=chapterLayout;
 f.hover=()=>null;
 f.setMode=()=>{};f.reveal=()=>{};
 f.local=1;LAB.modes.pr='evidence';
 return f})();

/* ---------- 5 · EEG: single trials average into one response, which is compared with 200 images ---------- */
const eeg=(()=>{
 const f=blank();f.bbox=[-1.15,-1.05,1.15,1.05];
 // one loop, image → brain → image: an image is seen, the brain's 17-channel response is recorded and averaged,
 // an encoder turns it into an image-feature vector, the vector is compared with 200 images, and the best match
 // grows back into the picture. The drawing and the signal are illustrative; the accuracies on the page are measured.
 const NG=42,GC=25,LP=.058,LT=.042,LX0=-1.08,LY0=-.40,MT=137,NAX=3400,NM=N-200*NG-NAX;
 const IC=[-.76,.55],RCN=[.79,-.6],IS=.23,FH=.27;                    // the image shown, the image read back
 const TX=ms=>-.36+(ms+100)/700*1.44,CHY=c=>.97-c*.05,AMP=.026;       // 17 channels, −100 to 600 ms
 const VX0=-.30,VP=.026,VY=-.3,NB=32;                                // the feature vector
 const tileC=g=>[LX0+LT/2+(g%GC)*LP,LY0-LT/2-floor(g/GC)*LP];
 // the illustrative image: an apple, with a stem, a leaf and a highlight
 const apple=(o,k)=>{let x=0,y=0,s=0;for(let t=0;t<60;t++){x=hash(k,t,1)*2-1;y=hash(k,t,2)*2-1;
   const body=(hypot(x+.3,y+.08)<.6||hypot(x-.3,y+.08)<.6)&&hypot(x,y-.62)>.22&&y>-.72+.12*x*x*0;
   const stem=abs(x-.04-(y-.5)*.15)<.035&&y>.4&&y<.88,leaf=(((x-.3)*cos(.5)+(y-.76)*sin(.5))/.24)**2+((-(x-.3)*sin(.5)+(y-.76)*cos(.5))/.09)**2<1;
   if(stem){s=1;break}if(leaf){s=4;break}if(body){s=hypot(x+.32,y-.2)<.18?3:2;break}}
  if(!s){x=0;y=0;s=2}o[0]=x;o[1]=y;return s};
 const role=new Uint8Array(N),k1=new Int16Array(N),u1=new Float32Array(N),v1=new Float32Array(N);let i=0;
 for(let q=0;q<NM;q++,i++){role[i]=1;k1[i]=q;u1[i]=rnd();v1[i]=rnd()}
 for(let g=0;g<200;g++)for(let q=0;q<NG;q++,i++){role[i]=2;k1[i]=g;u1[i]=(q%7)/6-.5+(rnd()-.5)*.04;v1[i]=floor(q/7)/5-.5+(rnd()-.5)*.04}
 for(;i<N;i++){role[i]=3;u1[i]=rnd();v1[i]=rnd()}
 const erp=(ms,c)=>{const g=(.55+.8*hash(c,3))*(c%5===2?-1:1),d=18*(hash(c,4)-.5);ms-=d;
  return g*(1.1*exp(-.5*((ms-100)/16)**2)-1.6*exp(-.5*((ms-170)/22)**2)+1*exp(-.5*((ms-250)/34)**2)-.45*exp(-.5*((ms-410)/60)**2))};
 const noise=(k,ms)=>{let v=0;for(let j=0;j<5;j++)v+=sin(ms/1000*(5+34*hash(7,k,j))*TAU+TAU*hash(j,k,7,2))/(1+j*.35);return v*.5};
 const SC=Array.from({length:200},(_,g)=>g===MT?1:.12+.62*hash(g,41)**2);
 const BH=Array.from({length:NB},(_,b)=>.025+.12*hash(b,5));
 // per-dot positions for each step of the main group (x,y pairs)
 const P0=new Float32Array(N*2),P1=new Float32Array(N*2),P2=new Float32Array(N*2),P3=new Float32Array(N*2),P4=new Float32Array(N*2);
 const T0=new Uint8Array(N),E=new Float32Array(N),NZ=new Float32Array(N),DL=new Float32Array(N);
 const A=[0,0,0];
 const placeStatic=(q,o)=>{const r=role[q],u=u1[q],v=v1[q];o[2]=0;
  if(r===2){const c=tileC(k1[q]);o[0]=c[0]+u*LT;o[1]=c[1]+v*LT;return}
  // frames: the image shown, the image read back, the 0 ms line, the time axis, the box on the best match
  if(u<.26){const s=u/.26;sq(o,IC,FH,s)}else if(u<.5){sq(o,RCN,FH,(u-.26)/.24)}else if(u<.62){o[0]=TX(0);o[1]=mix(CHY(16)-.04,CHY(0)+.04,v)}
  else if(u<.84){o[0]=mix(TX(-100),TX(600),v);o[1]=CHY(16)-.05}else{const c=tileC(MT);sq(o,c,LT/2+.014,(u-.84)/.16)}};
 const sq=(o,c,h,s)=>{const e=floor(s*4),w=(s*4)%1,C=[[-1,1],[1,1],[1,-1],[-1,-1],[-1,1]];o[0]=c[0]+h*mix(C[e][0],C[e+1][0],w);o[1]=c[1]+h*mix(C[e][1],C[e+1][1],w)};
 for(let q=0;q<N;q++){if(role[q]===1){apple(A,k1[q]);P0[q*2]=IC[0]+A[0]*IS;P0[q*2+1]=IC[1]+A[1]*IS;f.pos[q*3]=P0[q*2];f.pos[q*3+1]=P0[q*2+1]}else{placeStatic(q,A);f.pos[q*3]=A[0];f.pos[q*3+1]=A[1]}f.pos[q*3+2]=0}
 reorder(f,[[role,1],[k1,1],[u1,1],[v1,1]]);
 for(let q=0;q<N;q++){const j=q*2;
  if(role[q]!==1){placeStatic(q,A);f.pos.set(A,q*3);f.size[q]=role[q]===2?(k1[q]===MT?1.4:.9):.55;continue}
  const k=k1[q];T0[q]=apple(A,k);P0[j]=IC[0]+A[0]*IS;P0[j+1]=IC[1]+A[1]*IS;P4[j]=RCN[0]+A[0]*IS;P4[j+1]=RCN[1]+A[1]*IS;
  const c=k%17,ms=-100+hash(k,9)*700;P1[j]=TX(ms);P1[j+1]=CHY(c);E[q]=erp(ms,c)*.6;NZ[q]=noise(c*7+3,ms)*1.3;
  const b=k%NB;P2[j]=VX0+b*VP+(hash(k,11)-.5)*.012;P2[j+1]=VY+hash(k,12)*BH[b];
  const m=tileC(MT);P3[j]=m[0]+(hash(k,13)-.5)*LT;P3[j+1]=m[1]+(hash(k,14)-.5)*LT;
  DL[q]=clamp((P0[j]-IC[0]+IS)/(2*IS))*.7+hash(k,15)*.3;
  f.pos[q*3]=P0[j];f.pos[q*3+1]=P0[j+1];f.size[q]=.62}
 f.cur=f.pos.slice();f.tagNow=f.tag.slice();
 // timeline (s): see · record · average · encode · compare · match · read back · hold
 const TC=18,S1=[2.2,3.6],AV=[3.8,7.6],S2=[7.8,9.0],SCN=[9.3,11.4],S3=[11.6,12.6],S4=[12.8,14.2];let lastKey='';
 const go=(lt,w,d)=>ease(clamp(((lt-w[0])/(w[1]-w[0])-.4*d)/.6));
 f.update=(t,dt,rdt)=>{const lt=REDUCED?16:t-floor(t/TC)*TC,out=1-sm(TC-.6,TC-.1,lt),fin=sm(0,.5,lt);
  const g=clamp((lt-AV[0])/(AV[1]-AV[0])),n=lt<AV[0]?1:max(1,min(80,round(exp(Math.log(80)*g**1.15)))),inv=1/sqrt(n);
  const scan=clamp((lt-SCN[0])/(SCN[1]-SCN[0])),mk=sm(SCN[1],SCN[1]+.3,lt),back=sm(S4[1]-.2,S4[1]+.4,lt);
  const phase=lt<S1[0]?'see':lt<AV[0]?'record':lt<S2[0]?'avg':lt<SCN[0]?'encode':lt<SCN[1]?'scan':lt<S4[1]?'match':'back',seen=floor(scan*200);
  const key=phase+n+'|'+(phase==='scan'?floor(seen/10):'');
  if(key!==lastKey){lastKey=key;LAB.onEeg&&LAB.onEeg({n,phase,seen})}
  for(let q=0,j=0,h=0;q<N;q++,j+=3,h+=2){const r=role[q];
   if(r===1){const d=DL[q],e1=go(lt,S1,d),e2=go(lt,S2,d),e3=go(lt,S3,d),e4=go(lt,S4,1-d);
    let x,y,tg,al;const ty=P1[h+1]+AMP*(E[q]+NZ[q]*inv);
    if(e2<=0){x=mix(P0[h],P1[h],e1);y=mix(P0[h+1],ty,e1)+sin(PI*e1)*.05*(d-.5);tg=e1<.5?T0[q]:(q%3?1:0);al=e1<.5?.85:.32}
    else if(e3<=0){x=mix(P1[h],P2[h],e2);y=mix(ty,P2[h+1],e2);tg=e2<.5?(q%3?1:0):2;al=mix(.32,.7,e2)}
    else if(e4<=0){x=mix(P2[h],P3[h],e3);y=mix(P2[h+1],P3[h+1],e3)+sin(PI*e3)*.12;tg=2;al=mix(.7,.25,e3)}
    else{x=mix(P3[h],P4[h],e4);y=mix(P3[h+1],P4[h+1],e4);tg=e4<.5?2:T0[q];al=mix(.25,.85,e4)}
    f.cur[j]=x;f.cur[j+1]=y;f.tagNow[q]=tg;f.alpha[q]=al*fin*out}
   else if(r===2){const gg=k1[q],front=scan*200-gg,done=front>0,pulse=done?exp(-front*.25):0,hit=gg===MT;
    f.tagNow[q]=hit&&mk>.5?2:pulse>.3?4:done?(SC[gg]>.5?0:1):3;
    f.alpha[q]=(lt<SCN[0]?.18*sm(S2[0],S2[1],lt):hit?mix(done?.95:.25,1,mk):(done?(SC[gg]>.5?.85:.12+.4*SC[gg]):.45)+.3*pulse)*(1-.4*back*(hit?0:1))*out}
   else{const u=u1[q];let al;
    if(u<.26){f.tagNow[q]=3;al=.8*fin*(1-.5*sm(S1[0],S1[1],lt))}
    else if(u<.5){f.tagNow[q]=2;al=sm(S4[0],S4[0]+.6,lt)}
    else if(u<.84){f.tagNow[q]=3;al=.75*sm(S1[0],S1[1],lt)*(1-.6*sm(S2[0],S2[1],lt))}
    else{f.tagNow[q]=2;al=mk*(u*20%1<.6?1:0)}
    f.alpha[q]=al*out}}};
 f.layout=chapterLayout;
 f.hover=(sx,sy)=>{const L=f.L,x=(sx-L[0])/L[2],y=(L[1]-sy)/L[2];
  if(y<LY0+.02&&y>LY0-8*LP&&x>LX0-.02&&x<LX0+GC*LP)return{label:'One of the 200 candidate images (illustrative)'};
  if(abs(x-IC[0])<FH&&abs(y-IC[1])<FH)return{label:'The image shown (illustrative drawing)'};
  if(abs(x-RCN[0])<FH&&abs(y-RCN[1])<FH)return{label:'Best match, read back from the brain response'};
  if(x>TX(-100)&&x<TX(600)&&y>CHY(16)-.06&&y<CHY(0)+.05)return{label:'Illustrative 17-channel signal, not recorded data'};
  if(x>VX0-.02&&x<VX0+NB*VP&&y>VY-.02&&y<VY+.18)return{label:'Encoder output: one vector in image-feature space (illustrative)'};
  return null};
 f.setAvg=()=>{};f.local=1;
 return f})();

/* ---------- 3 · D131: 42 measured training curves; each run learns its level or stays at chance ---------- */
const d131=(()=>{
 const f=blank();f.bbox=[-1.12,-.98,1.15,.78];
 // D131 as four steps, from the Stage R final report and the Stage L science report:
 // 01 a task with no shortcut · 02 Stage R, can a standard GRU hold the solution · 03 Stage L, does training find it · 04 why not
 const VL='2.81 0.17 0.02 0.01 0 0 0 0 0 0 0 0 0|2.86 0.1 0.01 0.01 0 0 0 0 0 0 0 0 0|2.9 0.17 0.02 0.01 0 0 0 0 0 0 0 0 0|2.9 0.01 0 0 0 0 0 0 0 0 0 0 0|3 0 0 0 0 0 0 0 0 0 0 0 0|2.81 0 0 0 0 0 0 0 0 0 0 0 0|2.84 2.78 2.77 2.78 2.78 2.77 1.55 0.91 0.86 0.84 0.83 0.81 0.81|2.87 2.78 2.77 2.41 1.43 1.22 1.2 1.21 1.12 0.89 0.86 0.85 0.85|2.86 2.78 2.77 2.77 2.79 2.77 2.77 2.78 2.78 2.78 2.78 2.77 2.78|2.87 2.77 2.78 2.78 2.79 2.77 2.77 2.78 2.78 2.78 2.78 2.77 2.78|2.87 2.78 2.78 2.78 2.79 2.77 2.77 2.78 2.78 2.78 0.87 0.83 0.81|2.88 2.78 2.78 2.78 2.79 2.77 2.77 2.78 2.78 2.78 2.78 2.77 0.95|2.85 2.78 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.84 2.77 2.49 0.85 0.36 0.16 0.13 0.12 0.11 0.11 0.12 0.11 0.11|2.87 2.78 2.78 1.02 0.53 0.29 0.2 0.16 0.12 0.12 0.11 0.11 0.11|2.85 2.78 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.89 2.78 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.87 2.78 2.78 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.85 2.78 2.78 2.78 2.77 2.78 2.77 2.78 2.77 1.62 1.18 0.98 0.93|2.85 2.78 2.78 2.78 2.77 2.78 2.77 2.78 2.77 2.78 2.78 2.77 2.77|2.87 2.78 2.78 2.78 2.77 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77|2.86 2.78 2.78 2.78 2.77 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77|2.89 2.78 2.78 2.78 2.77 2.77 2.77 2.78 2.77 2.78 2.78 2.77 2.77|2.85 2.78 2.78 2.78 2.77 2.77 2.77 2.78 2.77 2.78 2.78 2.77 2.77|2.85 2.78 2.77 2.77 2.78 2.77 2.77 2.77 2.77 2.78 2.78 2.77 2.78|2.86 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.78|2.85 2.78 2.77 2.77 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.78|2.87 2.78 2.78 2.77 2.78 2.77 2.77 2.77 2.77 2.78 2.77 2.77 2.78|2.9 2.78 2.78 2.77 2.78 2.77 2.77 2.77 2.77 2.78 2.78 2.77 2.78|2.87 2.78 2.78 2.77 2.78 2.77 2.77 2.77 2.77 2.78 2.78 2.77 2.78|2.84 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.77|2.85 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.77|2.87 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.77|2.86 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.77|2.9 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.77|2.86 2.78 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.78 2.77 2.77 2.77|2.84 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.83 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.84 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.85 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.86 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77|2.85 2.78 2.78 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77 2.77'.split('|').map(s=>s.split(' ').map(Number));
 const OK=[[1,1,1,1,1,1],[1,1,0,0,1,1],[0,1,1,0,0,0],[1,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0],[0,0,0,0,0,0]].flat();
 const LN16=Math.log(16);
 // where each run first leaves the plateau (loss below ln 16 − 0.05), in updates, linearly between checkpoints
 const LEAVE=VL.map(v=>{for(let j=1;j<13;j++)if(v[j]<LN16-.05){const a=v[j-1],b=v[j],s=a<LN16-.05?0:(a-(LN16-.05))/(a-b);return(j-1+s)*250}return 1e9});
 // the four panels
 const CX=[-.57,.59,-.57,.59],CY=[.40,.40,-.52,-.52],HW=.51,HH=.34;
 // 01 · ring task
 const RC=[-.84,.36],R=.15,CH=[.48,.36,.24],CHX=-.6,CHS=.045;
 // 02 · 36 hand-set units inside H64 inside H256 (the rest zero-coupled)
 const BX0=.24,BX1=.62,BY1=.52,UP=(BX1-BX0)/16,BY0=BY1-16*UP,unit=j=>[BX0+(j%16+.5)*UP,BY1-(floor(j/16)+.5)*UP],H36=j=>j%16<6&&floor(j/16)<6,H64=j=>j%16<8&&floor(j/16)<8,INY=BY1-3*UP;
 // 03 · the 42 runs
 const GX0=-.93,GP=.056,GS=.042,GT=-.37,cell=k=>{const r=floor(k/6),c=k%6;return[GX0+GS/2+c*GP+(c>2?.03:0),GT-GS/2-r*GP]},GX1=GX0+5*GP+GS+.03;
 // 04 · one scale for both: 80 spans the bar
 const BAX=.16,BW=.86,B1Y=-.40,B2Y=-.57,BT=.045,AXY=-.63;
 const ROLES=[['frame',2200],['ring',1500],['tick',500],['band',1100],['inA',420],['outA',420],['chip',700],['unit',2560],['box',1300],['io',500],['run',5040],['brk',600],['bar1',360],['bar2',2600],['axis',600],['conn',900]];
 const TOT=ROLES.reduce((s,r)=>s+r[1],0);
 const role=new Uint8Array(N),sub=new Int16Array(N),u1=new Float32Array(N),v1=new Float32Array(N);
 {let i=0;ROLES.forEach(([,c],r)=>{const n=r===ROLES.length-1?N-i:floor(c*N/TOT);for(let q=0;q<n;q++,i++){role[i]=r;u1[i]=rnd();v1[i]=rnd();sub[i]=q}})}
 const SUBN=[4,1,16,16,1,1,3,256,1,1,42,1,1,1,1,3];
 for(let i=0;i<N;i++)sub[i]=sub[i]%SUBN[role[i]];
 const rect=(o,x0,y0,x1,y1,s)=>{const w=x1-x0,h=y1-y0,P=2*(w+h);let d=s*P;if(d<w){o[0]=x0+d;o[1]=y1}else if((d-=w)<h){o[0]=x1;o[1]=y1-d}else if((d-=h)<w){o[0]=x1-d;o[1]=y0}else{o[0]=x0;o[1]=y0+d-w}};
 const arrow=(o,cx,cy,a,r0,r1,u,v)=>{if(u<.8){const r=mix(r0,r1,u/.8);o[0]=cx+cos(a)*r;o[1]=cy+sin(a)*r}else{const t=(u-.8)/.2*.04,b=a+PI+(v<.5?.5:-.5);o[0]=cx+cos(a)*r1+cos(b)*t;o[1]=cy+sin(a)*r1+sin(b)*t}};
 const place=(i,o,th=.6,ph=1.2)=>{const r=role[i],k=sub[i],u=u1[i],v=v1[i];o[2]=0;
  switch(r){
  case 0:{const leg=floor(u*8),t=(u*8)%1,cn=leg>>1,sx=cn&1?1:-1,sy=cn&2?-1:1,x=CX[k]+sx*HW,y=CY[k]+sy*HH;if(leg&1){o[0]=x;o[1]=y-sy*.07*t}else{o[0]=x-sx*.07*t;o[1]=y}return}
  case 1:{const a=u*TAU;o[0]=RC[0]+cos(a)*R;o[1]=RC[1]+sin(a)*R;return}
  case 2:{const a=k/16*TAU,rr=mix(R+.012,R+.034,u);o[0]=RC[0]+cos(a)*rr;o[1]=RC[1]+sin(a)*rr;return}
  case 3:{const a=(k+.12+u*.76)/16*TAU,rr=mix(R+.042,R+.068,v);o[0]=RC[0]+cos(a)*rr;o[1]=RC[1]+sin(a)*rr;return}
  case 4:arrow(o,RC[0],RC[1],th,.015,R-.02,u,v);return
  case 5:arrow(o,RC[0],RC[1],th+ph,.015,R+.035,u,v);return
  case 6:o[0]=CHX+u*CHS;o[1]=CH[k]-CHS/2+v*CHS;return
  case 7:{const c=unit(k),a=u*TAU,rr=sqrt(v)*UP*.3;o[0]=c[0]+cos(a)*rr;o[1]=c[1]+sin(a)*rr;return}
  case 8:if(u<.35)rect(o,BX0-.006,BY1-8*UP-.006,BX0+8*UP+.006,BY1+.006,u/.35);else rect(o,BX0-.012,BY0-.012,BX1+.012,BY1+.012,(u-.35)/.65);return
  case 9:o[0]=mix(BX0-.13,BX0-.016,u);o[1]=INY;return
  case 10:{const c=cell(k);o[0]=c[0]+(u-.5)*GS;o[1]=c[1]+(v-.5)*GS;return}
  case 11:rect(o,GX0-.014,GT-GS-6*GP-.014,GX1+.014,GT-4*GP+.014,u);return
  case 12:o[0]=BAX+u*BW*2.9/80;o[1]=B1Y+(v-.5)*BT;return
  case 13:o[0]=BAX+u*BW;o[1]=B2Y+(v-.5)*BT;return
  case 14:if(u<.75){o[0]=BAX+u/.75*BW;o[1]=AXY}else{const t=floor((u-.75)/.25*5);o[0]=BAX+t/4*BW;o[1]=AXY-.018*v}return
  case 15:if(k===0||k===2){const y=k?-.52:.40;arrow(o,-.04,y,0,0,.09,u,v);return}
   {const L1=.10,L2=1.16,L3=.10,T=L1+L2+L3,d=u*T;if(d<L1){o[0]=.59;o[1]=.04-d}else if(d<L1+L2){o[0]=.59-(d-L1);o[1]=-.06}else{o[0]=-.57;o[1]=-.06-(d-L1-L2)}}return}};
 const A=[0,0,0];for(let q=0;q<N;q++){place(q,A);f.pos.set(A,q*3)}
 reorder(f,[[role,1],[sub,1],[u1,1],[v1,1]]);
 for(let q=0;q<N;q++){place(q,A);f.pos.set(A,q*3);const r=role[q];f.size[q]=r===0||r===14||r===15||r===11||r===8?.55:r===7?.75:.7}
 f.cur=f.pos.slice();f.tagNow=f.tag.slice();
 const MOV=[];for(let q=0;q<N;q++)if(role[q]===4||role[q]===5)MOV.push(q);
 // timeline: each step lights in turn, then all four hold together
 const TC=21,W=[[0,3.6],[3.6,7],[7,12],[12,15]];let lastKey='';
 f.update=(t,dt,rdt)=>{const lt=REDUCED?15.5:t-floor(t/TC)*TC,out=1-sm(TC-.6,TC-.1,lt);
  const on=W.map(w=>sm(w[0],w[0]+.5,lt)),foc=W.map((w,s)=>lt<w[0]?0:lt<w[1]?1:.62);
  const stage=lt<W[1][0]?0:lt<W[2][0]?1:lt<W[3][0]?2:3;
  // 01: a trial every 0.45 s; the hidden angle changes every five trials; one clue is dropped late in step 01
  const tr=floor(lt/.45),th=(tr*2.39996)%TAU,ph=(floor(tr/5)*1.7+.9)%TAU,bin=floor(((th+ph)%TAU+TAU)%TAU/TAU*16)%16;
  const drop=lt>2.1&&lt<W[0][1];
  for(const q of MOV){place(q,A,th,ph);f.cur[q*3]=A[0];f.cur[q*3+1]=A[1]}
  // 02: units wire up one by one, then a signal runs in
  const n2=lt-W[1][0],pulse=(n2-2.2)%1;
  // 03: 0 → 3,000 updates; each run lights where it really left chance
  const upd=clamp((lt-7.3)/3.6)*3000;let learned=0;for(let k=0;k<42;k++)if(OK[k]&&LEAVE[k]<=upd)learned++;
  const done3=lt>=11,brk=sm(11.2,11.7,lt);
  // 04: both bars grow on the same scale
  const g=sm(12.3,13.8,lt);
  const phase=stage<2?'pre':stage===2?(done3?'done':'train'):'three';
  const key=stage+'|'+(stage===2?floor(upd/100):'')+'|'+learned+'|'+phase;
  if(key!==lastKey){lastKey=key;LAB.onD131&&LAB.onD131({stage,upd:round(upd),learned,phase})}
  for(let q=0;q<N;q++){const r=role[q],k=sub[q],u=u1[q];let tg=1,al=0;
   switch(r){
   case 0:{tg=foc[k]===1?2:3;al=.35+.6*on[k]*(foc[k]===1?1:.6);break}
   case 1:tg=0;al=.75*on[0];break
   case 2:tg=3;al=.9*on[0];break
   case 3:tg=2;al=on[0]*(drop?.32:k===bin?1:0);break
   case 4:tg=1;al=on[0];break
   case 5:tg=2;al=on[0]*(drop?0:(u*8%1<.6?1:0));break
   case 6:tg=drop&&k===1?3:1;al=on[0]*(drop&&k===1?.35:.95);break
   case 7:{if(H36(k)){const lit=sm(.2+(floor(k/16)*6+k%16)*.045,.4+(floor(k/16)*6+k%16)*.045,n2);tg=lit>.5?2:3;al=on[1]*mix(.3,1,lit)}else{tg=3;al=on[1]*(H64(k)?.45:.28)}break}
   case 8:{const s=u<.35?u/.35:(u-.35)/.65,pr=u<.35?sm(0,.8,n2):sm(.4,1.4,n2);tg=u<.35?1:0;al=on[1]*(s<=pr?.85:0);break}
   case 9:{tg=2;const near=n2>2.2&&abs(u-pulse)<.12;al=on[1]*(near?1:.35);break}
   case 10:{const lit=OK[k]&&LEAVE[k]<=upd;tg=lit?2:done3?0:3;al=on[2]*(lit?1:done3?.7:.4);break}
   case 11:tg=2;al=brk*(u*30%1<.55?.95:0);break
   case 12:tg=1;al=on[3]*(u<=g*80/2.9?1:0);break
   case 13:tg=2;al=on[3]*(u<=g?.95:0);break
   case 14:tg=3;al=on[3]*.9;break
   case 15:tg=3;al=(k===0?on[1]:k===1?on[2]:on[3])*(k===1?(u*60%1<.5?.8:0):.8);break}
   f.tagNow[q]=tg;f.alpha[q]=al*out}};
 f.layout=chapterLayout;
 f.hover=(sx,sy)=>{const L=f.L,x=(sx-L[0])/L[2],y=(L[1]-sy)/L[2];
  for(let k=0;k<42;k++){const c=cell(k);if(abs(x-c[0])<GP/2&&abs(y-c[1])<GP/2){const LV=['T1','T2','T2x','T3a','T3b','T3b′','T3c'],r=floor(k/6),cc=k%6;
   return{label:`${LV[r]} · H = ${cc<3?64:256} · init ${cc%3+1} · ${OK[k]?'learned':'stayed at chance'}`}}}
  if(hypot(x-RC[0],y-RC[1])<R+.08)return{label:'Answer = direction turned by a hidden angle, in one of 16 bins'};
  if(x>BX0-.02&&x<BX1+.02&&y>BY0-.02&&y<BY1+.02)return{label:'Hand-set 36-unit GRU, embedded in H64 and H256; the other units are zero-coupled'};
  if(x>BAX-.02&&x<BAX+BW+.02&&y>AXY-.03&&y<B1Y+.05)return{label:'Largest trained weight change vs largest weight in the hand-built solution'};
  return null};
 f.local=1;
 return f})();

/* ---------- 4 · OnlySignals: one sculpted figure, then landmarks, five values, one value, one bit ---------- */
const signals=(()=>{
 const f=blank();f.rot=true;f.dot=.66;f.dark=1;f.bbox=[-1,-1.05,1.2,.95];f.yaw=-.35;f.pitch=-.04;
 f.nrm=new Float32Array(N*3);f.expo=new Float32Array(N);f.act=new Float32Array(N);f.flat=new Uint8Array(N);
 const V3=(a,b,c)=>[a,b,c],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],scl=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>scl(a,1/(hypot(a[0],a[1],a[2])||1)),lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
 const Rz=a=>{const c=cos(a),s=sin(a);return[c,-s,0,s,c,0,0,0,1]},Rx=a=>{const c=cos(a),s=sin(a);return[1,0,0,0,c,-s,0,s,c]},Ry=a=>{const c=cos(a),s=sin(a);return[c,0,s,0,1,0,-s,0,c]};
 const mm=(A,B)=>{const C=new Array(9);for(let r=0;r<3;r++)for(let c=0;c<3;c++)C[r*3+c]=A[r*3]*B[c]+A[r*3+1]*B[3+c]+A[r*3+2]*B[6+c];return C};
 const mv=(M,v)=>[M[0]*v[0]+M[1]*v[1]+M[2]*v[2],M[3]*v[0]+M[4]*v[1]+M[5]*v[2],M[6]*v[0]+M[7]*v[1]+M[8]*v[2]];
 const tr=M=>[M[0],M[3],M[6],M[1],M[4],M[7],M[2],M[5],M[8]];
 // a frame from a direction and a reference: columns a, b (reference made orthogonal), a×b
 const frame=(a,ref)=>{a=unit(a);let b=sub(ref,scl(a,dot(ref,a)));b=unit(b);const c=crs(a,b);return[a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2]]};
 const K=1.12,OX=-.13,OY=-.92,L1=.3,L2=.27;
 const world=(v,o,j=0)=>{o[j]=OX+K*v[0];o[j+1]=OY+K*v[1];o[j+2]=K*v[2]};
 /* body points */
 const raw=Uint8Array.from(atob(BODY),c=>c.charCodeAt(0)),dv=new DataView(raw.buffer),NB=raw.length/12|0;
 const role=new Uint8Array(N),slot=new Int16Array(N),bone=new Uint8Array(N*2),bw=new Float32Array(N),bp=new Float32Array(N*3),bn=new Float32Array(N*3),ao=new Float32Array(N);
 for(let i=0;i<NB;i++){const o=i*12;for(let k=0;k<3;k++){bp[i*3+k]=dv.getInt16(o+2*k,true)/20000;bn[i*3+k]=dv.getInt8(o+6+k)/127}
  ao[i]=dv.getUint8(o+9)/255;const b=dv.getUint8(o+10);bone[i*2]=b>>4;bone[i*2+1]=b&15;bw[i]=dv.getUint8(o+11)/255;role[i]=1}
 let i=NB;const NLM=15;
 for(let k=0;k<1500;k++,i++){role[i]=2;slot[i]=k%NLM;f.flat[i]=1}
 for(let k=0;k<1400;k++,i++){role[i]=3;slot[i]=k%9;f.flat[i]=1}
 for(let k=0;k<2500;k++,i++){role[i]=4;slot[i]=k%5;f.flat[i]=1}
 const NAV=N-i;for(let k=0;i<N;k++,i++){role[i]=5;slot[i]=k;f.flat[i]=1}
 /* ---- skeleton and pose ---- */
 const BB=BODY_BIND,Bf={};for(const s of [-1,1]){const A=BB[s];Bf[s]={up:frame(sub(A.E,A.S),A.pole),fo:frame(sub(A.W,A.E),A.pole),hd:frame(A.a,A.n)}}
 const MB=Array.from({length:9},()=>({M:[1,0,0,0,1,0,0,0,1],t:[0,0,0]}));
 const J={},HF={};let gesture=0,gt0=0;
 const KEYS=['tilt','lean','leftHand','rightHand','energy'],q={tilt:0,lean:0,leftHand:0,rightHand:0,energy:0},raw5={energy:0},prevW={'-1':[0,0,0],'1':[0,0,0]};
 function ik(S,W,pole){let d=sub(W,S),dl=hypot(d[0],d[1],d[2]);const dd=clamp(dl,.05,L1+L2-.002);d=scl(d,1/(dl||1));
  const a=(L1*L1-L2*L2+dd*dd)/(2*dd),h=sqrt(max(0,L1*L1-a*a));let pp=sub(pole,scl(d,dot(pole,d)));pp=unit(pp);
  const E=add(add(S,scl(d,a)),scl(pp,h)),Wc=add(E,scl(unit(sub(add(S,scl(d,dd)),E)),L2));return[E,Wc]}
 const arc=(u,a,b)=>sm(a,b,u);
 function pose(t,dt){
  let u=gesture===0?t-gt0:t-gt0;if(REDUCED)u=2.25;
  let raise=0,wave=0,ph=0,lean=.012*sin(t*.6),twist=0,tilt=.02*sin(t*.5),nod=-.02,shrug=0;
  const arms={};
  if(gesture===0){const v=u%6.2;
   // shoulder leads, the elbow follows, the wrist settles last; the same order in reverse on the way down
   const up=x=>arc(v,.6+x,1.85+x)*(1-arc(v,4.15-x*.6,5.3-x*.6));raise=up(0);
   wave=sm(1.95,2.25,v)*(1-sm(3.75,4.1,v));ph=TAU*1.45*(v-1.95);
   const eS=up(0),eE=up(.12),eW=up(.26);
   lean+=-.045*eS;twist=.07*eS;tilt+=.075*eS;nod+=-.02*eS;
   arms[1]={eS,eE,eW}}
  else if(gesture===1){const v=u%3.6;shrug=sm(.2,.7,v)*(1-sm(2.1,2.8,v));tilt+=.12*shrug;nod-=.04*shrug}
  else{const v=sin(u*1.25);lean+=.14*v;tilt-=.1*sin(u*1.25-.5);twist=.05*v}
  const breath=.004*sin(t*1.6);
  const Rc=mm(Rz(lean),Ry(twist)),Pc=[0,.05,0];MB[0].M=Rc;MB[0].t=add(sub(Pc,mv(Rc,Pc)),[0,breath,0]);
  const X0=(v)=>add(mv(MB[0].M,v),MB[0].t);
  const Jn=[0,.93,0],Rn=mm(Rc,mm(Rz(tilt*.4),Rx(nod*.4)));MB[1].M=Rn;MB[1].t=sub(X0(Jn),mv(Rn,Jn));
  const Jh=[0,1.12,.01],Rh=mm(Rc,mm(Rz(tilt),Rx(nod)));MB[2].M=Rh;MB[2].t=sub(add(mv(Rn,Jh),MB[1].t),mv(Rh,Jh));
  for(const s of [-1,1]){const A=BB[s],[bu,bf,bh]=s<0?[3,4,5]:[6,7,8];
   const S=add(X0(A.S),[0,(s<0?-.008:0)+.05*shrug,0]);
   let W=add(S,mv(Rc,[s*.085,-.535,.11+.01*sin(t*.7+s)])),pole=[s*.3,-.2,-1],fa=null,pn=[-s,0,0];
   if(gesture===1){W=lerp3(W,add(S,mv(Rc,[s*.2,-.3,.26])),shrug);pole=lerp3(pole,[s*.4,-1,-.3],shrug)}
   const R=arms[s];
   if(R){const key=add(S,mv(Rc,[.05,.27,.1])),sw=.05*wave*sin(ph);
    const Wk=add(key,[sw,-.018*wave*(1-cos(ph)),0]);
    W=lerp3(W,Wk,R.eE);W=add(W,mv(Rc,[s*.09*sin(PI*R.eE),0,.05*sin(PI*R.eE)]));
    pole=lerp3(pole,[s*.8,-.6,-.2],R.eS)}
   const [E,Wc]=ik(S,W,pole);
   const fdir=unit(sub(Wc,E));
   // hand: relaxed it follows the forearm with the palm in; raised it turns the palm out, fingers up
   let ha=fdir,hn=pn;
   if(gesture===1){ha=unit(lerp3(fdir,[s*.35,.05,1],shrug));hn=unit(lerp3(pn,[0,1,0],shrug))}
   if(R){const ka=unit([-.14,1,.04]),psi=-.42*wave*sin(ph-1.15),c=cos(psi),sn=sin(psi);
    const kn=unit([.2,.05,1]),kaw=unit(add(scl(ka,c),scl(crs(kn,ka),sn)));
    ha=unit(lerp3(fdir,kaw,R.eW));hn=unit(lerp3(pn,kn,R.eW))}
   const Fu=frame(sub(E,S),pole),Ff=frame(sub(Wc,E),pole),Fh=frame(ha,hn);
   MB[bu].M=mm(Fu,tr(Bf[s].up));MB[bu].t=sub(S,mv(MB[bu].M,A.S));
   MB[bf].M=mm(Ff,tr(Bf[s].fo));MB[bf].t=sub(E,mv(MB[bf].M,A.E));
   MB[bh].M=mm(Fh,tr(Bf[s].hd));MB[bh].t=sub(Wc,mv(MB[bh].M,A.W));
   J[s]={S,E,W:Wc,tip:add(Wc,scl(ha,.17))}}
  const hp=v=>add(mv(MB[2].M,v),MB[2].t);J.hipL=X0([-.15,.3,0]);J.hipR=X0([.15,.3,0]);
  J.nose=hp([0,1.192,.13]);J.eyeL=hp([-.035,1.238,.112]);J.eyeR=hp([.035,1.238,.112]);J.earL=hp([-.105,1.22,-.012]);J.earR=hp([.105,1.22,-.012]);
  J.neck=X0([0,.95,0]);
  // the five values the prototype sends, rounded to 0.1
  const hand=s=>clamp((J[s].W[1]-J[s].S[1])/.55,-1,1);let sp=0;
  for(const s of [-1,1]){const w=J[s].W;if(dt>0)sp=max(sp,hypot(w[0]-prevW[s][0],w[1]-prevW[s][1])/dt);prevW[s]=w.slice()}
  if(dt>0)raw5.energy+=(clamp(sp/1.1)-raw5.energy)*(1-exp(-dt*4));
  const vals={tilt:clamp(tilt/.2,-1,1),lean:clamp(lean/.14,-1,1),leftHand:hand(-1),rightHand:hand(1),energy:raw5.energy};
  for(const k of KEYS)q[k]=round(vals[k]*10)/10;
 }
 /* ---- the stylized avatar, drawn only from the five values ---- */
 const HIST=90,hist={'-1':[],'1':[]};let lastT=-1;
 const AV={};
 function avatar(t){const lx=q.lean*.13,base=[lx,0,0];AV.lx=lx;AV.tiltA=q.tilt*.32;
  for(const s of [-1,1]){const v=s<0?q.leftHand:q.rightHand,p=[lx+s*.36,.9+v*.42,.03];AV['h'+s]=p;
   if(t!==lastT){hist[s].unshift([p[0],p[1],t]);if(hist[s].length>HIST)hist[s].pop()}}
  lastT=t;AV.trail=.12+.9*q.energy;
  AV.D=[OX+K*lx,OY+K*.72];AV.dr=.06+.3*q.energy;AV.bit=q.energy>=.3}
 const trailAt=(s,back,o)=>{const H=hist[s];if(!H.length){o[0]=0;o[1]=.9;return}const t0=H[0][2];let k=0;while(k<H.length-1&&t0-H[k+1][2]<back)k++;o[0]=H[k][0];o[1]=H[k][1]};
 // shapes of the avatar in figure space; each dot keeps one place on one shape
 const AVS=(()=>{const n=NAV,arcN=round(n*.27),headN=round(n*.2),torN=round(n*.33),handN=n-arcN-headN-torN;return{arcN,headN,torN,handN}})();
 const TMP=[0,0],P=[0,0,0],Q=[0,0,0];
 function avatarPt(k,o){const {arcN,headN,torN}=AVS,lx=AV.lx;
  if(k<arcN){const u=(k+.5)/arcN*2-1,th=.013*(1-.8*abs(u)),a=hash(k,1)*TAU,r=th*sqrt(hash(k,2));
   o[0]=lx+.31*u;o[1]=1.0-.11*u*u+r*sin(a);o[2]=.07*(1-u*u)+r*cos(a);return .95}
  k-=arcN;if(k<headN){const th=(k+.5)/headN*TAU,a=AV.tiltA,cx=lx+sin(a)*.16,cy=.98+cos(a)*.16+.105;
   const ex=.095*(1-.18*max(0,-cos(th))),ey=.125,x=ex*sin(th),y=ey*cos(th);o[0]=cx+x*cos(a)+y*sin(a);o[1]=cy-x*sin(a)+y*cos(a);o[2]=.02;
   return th>PI*.82&&th<PI*1.18?0:.85}
  k-=headN;if(k<torN){const u=hash(k,5)*2-1,v=hash(k,6),w=.3-.07*v;   // a thin curved sheet under the shoulder arc, fading down
   o[0]=lx*(1-v*.25)+w*u;o[1]=.985-.1*u*u-v*.3;o[2]=.07*(1-u*u)-.02*v;return .22*(1-v)**2.2*(1-.6*u*u)}
  k-=torN;const s=k%2?1:-1,j=k>>1,nh=AVS.handN>>1;
  if(j<nh*.35){const a=hash(k,3)*TAU,r=.02*sqrt(hash(k,4)),h=AV['h'+s];o[0]=h[0]+r*cos(a);o[1]=h[1]+r*sin(a);o[2]=h[2];return 1}
  const back=(j-nh*.35)/(nh*.65)*AV.trail;trailAt(s,back,TMP);o[0]=TMP[0];o[1]=TMP[1];o[2]=.03;return .55*(1-back/(AV.trail+.001))}
 const BARY=k=>-.3-k*.14;let TG=0;
 // position of dot i in stage st (world coordinates); returns alpha and sets TG (palette slot)
 function place(i,stg,t,o){const r=role[i];o[2]=0;TG=0;
  if(r===1){if(stg<=1){const b0=bone[i*2],b1=bone[i*2+1],w=bw[i],A=MB[b0],B=MB[b1],p=[bp[i*3],bp[i*3+1],bp[i*3+2]];
    const pa=add(mv(A.M,p),A.t),pb=add(mv(B.M,p),B.t);let x=mix(pb[0],pa[0],w),y=mix(pb[1],pa[1],w),z=mix(pb[2],pa[2],w);
    if(stg===1){const n=mv(A.M,[bn[i*3],bn[i*3+1],bn[i*3+2]]),d=.03+.08*R2[i];x+=n[0]*d;y+=n[1]*d;z+=n[2]*d}
    world([x,y,z],o);return(stg===1?.08:1)*sm(.22,.52,bp[i*3+1])}
   if(stg===2){avatarPt(i%NAV,P);world(P,o);TG=3;return .12}
   return disc(i,stg,o)}
  if(r===2){const k=slot[i],g=.012*sqrt(R[i]),a=R2[i]*TAU,L=[J.nose,J.eyeL,J.eyeR,J.earL,J.earR,J[-1].S,J[1].S,J[-1].E,J[1].E,J[-1].W,J[1].W,J[-1].tip,J[1].tip,J.hipL,J.hipR][k];
   if(stg<=1){world(L,o);o[0]+=g*cos(a);o[1]+=g*sin(a);o[2]+=.05;TG=2;return stg===1?1:0}
   if(stg===2){avatarPt((i*7)%NAV,P);world(P,o);TG=0;return 0}
   return disc(i,stg,o)*1.4}
  if(r===3){const k=slot[i],SEG=[[J[-1].S,J[1].S],[J[-1].S,J[-1].E],[J[-1].E,J[-1].W],[J[1].S,J[1].E],[J[1].E,J[1].W],[J[-1].S,J.hipL],[J[1].S,J.hipR],[J.hipL,J.hipR],[J.neck,J.nose]][k],u=R[i];
   if(stg<=1){world(lerp3(SEG[0],SEG[1],u),o);o[2]+=.04;TG=0;return stg===1?.5:0}
   if(stg===2){avatarPt((i*13)%NAV,P);world(P,o);return 0}
   return disc(i,stg,o)}
  if(r===4){const k=slot[i],y=BARY(k),val=q[KEYS[k]];
   if(R[i]<.35){o[0]=mix(.62,1.14,R2[i]);o[1]=y-.022;TG=3}else{const c=k===4?.62:.88,span=k===4?.52:.26;o[0]=c+R2[i]*val*span;o[1]=y+(hash(i,3)-.5)*.016;TG=k===4?2:0}
   if(stg<2)return 0;if(stg===2)return R[i]<.35?.5:1;if(stg===3)return k===4?(R[i]<.35?.5:1):0;return 0}
  if(stg<=1){const k=slot[i];avatarPt(k,P);world(P,o);return 0}
  if(stg===2){const k=slot[i],al=avatarPt(k,P);world(P,o);const {arcN,headN,torN}=AVS;TG=k<arcN?0:k<arcN+headN?0:k<arcN+headN+torN?3:2;return al}
  return disc(i,stg,o)}
 function disc(i,stg,o){if(stg===3){const a=R[i]*TAU,rr=AV.dr*sqrt(R2[i]);o[0]=AV.D[0]+rr*cos(a);o[1]=AV.D[1]+rr*sin(a);TG=0;return R2[i]<.2?.7:0}
  const a=R[i]*TAU,rr=.024*sqrt(R2[i]);o[0]=AV.D[0]+rr*cos(a);o[1]=AV.D[1]+rr*sin(a);TG=AV.bit?4:3;return R2[i]<.05?(AV.bit?1:.35):0}
 pose(0,0);avatar(0);
 const O=[0,0,0];
 for(let p=0;p<N;p++){place(p,0,0,O);f.pos.set(O,p*3);const hand=role[p]===1&&(bone[p*2]===5||bone[p*2]===8);f.size[p]=role[p]===1?(hand?.95:.78)+.25*R[p]:role[p]===2?1.2:.9;f.expo[p]=role[p]===1?.36+.32*ao[p]-(hand?.26:0):.5}
  reorder(f,[[role,1],[slot,1],[bone,2],[bw,1],[bp,3],[bn,3],[ao,1],[f.flat,1],[f.expo,1]]);
 f.cur=f.pos.slice();f.tagNow=f.tag.slice();
 let S=0,lastSent=-1;
 const NM=new Float32Array(3);
 // it plays by itself: the body, then the landmarks found on the device, then the five values that are sent
 const SEQ=[[0,0],[3.4,0],[4.4,1],[6.6,1],[7.6,2],[12.2,2],[13.2,0]],TCYC=13.2;
 const autoS=t=>{const lt=t-floor(t/TCYC)*TCYC;for(let q=1;q<SEQ.length;q++)if(lt<SEQ[q][0]){const [t0,a]=SEQ[q-1],[t1,b]=SEQ[q];return a===b?a:mix(a,b,ease((lt-t0)/(t1-t0)))}return 0};
 f.update=(t,dt,rdt)=>{pose(t,dt);avatar(t);
  if(!f.manual){S=autoS(t);const r=round(S);if(LAB.osStage!==r){LAB.osStage=r;LAB.modes.os=String(r)}}
  const a=min(3,floor(S)),b=min(4,a+1),fr=S-a;f.rot=true;
  for(let p=0,j=0;p<N;p++,j+=3){
   const e=fr<=0?0:ease(clamp((fr-.4*DEL[p])/.6));
   let al=place(p,a,t,P);const tg0=TG;
   if(e>0){const al2=place(p,b,t,Q);const tg1=TG;P[0]=mix(P[0],Q[0],e);P[1]=mix(P[1],Q[1],e);P[2]=mix(P[2],Q[2],e);al=mix(al,al2,e);TG=e>.5?tg1:tg0}else TG=tg0;
   f.cur[j]=P[0];f.cur[j+1]=P[1];f.cur[j+2]=P[2];f.alpha[p]=al;f.tagNow[p]=TG;
   if(role[p]===1){const lit=(a+e)<1.5;f.flat[p]=lit?0:1;
    if(lit){const A=MB[bone[p*2]],n=mv(A.M,[bn[p*3],bn[p*3+1],bn[p*3+2]]);f.nrm[j]=n[0];f.nrm[j+1]=n[1];f.nrm[j+2]=n[2]}}}
  if(LAB.onSignals&&floor(t/.25)!==lastSent){lastSent=floor(t/.25);LAB.onSignals({...q})}};
 f.aim=t=>[-.35+.05*sin(t*.21),-.04];
 f.layout=()=>mobile?[W*.5,H*.29,min(W*.4,H*.2)]:[W*.65,H*.53,min(W*.215,H*.39)];
 f.hover=()=>null;
 f.setStage=v=>{S=clamp(v,0,4);LAB.modes.os=String(round(S))};
 f.setGesture=k=>{gesture=k;gt0=LAB.time};
 f.state=()=>q;
 LAB.modes.os='0';
 return f})();

/* ---------- 6 · Notebook: the last signal becomes a small marker beside the title ---------- */
const marker=(()=>{const f=blank();f.bbox=[0,0,0,0];
 for(let i=0;i<N;i++){const a=rnd()*TAU,r=sqrt(rnd());f.pos.set([r*cos(a)*.25,r*sin(a)*.25,0],i*3);f.size[i]=1.2}
 reorder(f,[]);f.cur=f.pos;f.tagNow=f.tag;for(let i=0;i<N;i++)f.alpha[i]=R2[i]<.012?1:0;
 const t=$('#index h2');
 f.layout=()=>{const r=t.getBoundingClientRect();return mobile?[r.left+8,r.top-14,24]:[r.left-26,r.top+r.height*.55,26]};return f})();

const FORMS=[hero,captcha,prime,eeg,d131,marker];

/* ---------- renderer ---------- */
const canvas=$('#gl');
const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});
if(!gl){document.documentElement.classList.add('nogl');return}
const prog=gl.createProgram();
for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 p;attribute vec2 sa;attribute vec3 c;varying float va;varying vec3 vc;void main(){gl_Position=vec4(p,0.,1.);gl_PointSize=sa.x;va=sa.y;vc=c;}'],
 [gl.FRAGMENT_SHADER,'precision mediump float;varying float va;varying vec3 vc;void main(){float d=length(gl_PointCoord-.5);float a=va*(1.-smoothstep(.3,.5,d));if(a<.004)discard;gl_FragColor=vec4(vc*a,a);}']]){
 const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
gl.linkProgram(prog);gl.useProgram(prog);
const buf=gl.createBuffer(),data=new Float32Array(N*7);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
[['p',2,0],['sa',2,8],['c',3,16]].forEach(([n,k,off])=>{const l=gl.getAttribLocation(prog,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,28,off)});
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);
const scr=new Float32Array(N*3),wakeX=new Float32Array(N),wakeY=new Float32Array(N);

/* ---------- state, scroll and pointer ---------- */
const sections=$$('main > section[data-form]');let tops=[];
LAB.forms=FORMS;
function measure(){W=innerWidth;H=innerHeight;DPR=min(2,devicePixelRatio||1);mobile=W<900;
 canvas.width=round(W*DPR);canvas.height=round(H*DPR);gl.viewport(0,0,canvas.width,canvas.height);tops=sections.map(s=>s.offsetTop)}
addEventListener('resize',measure);measure();new ResizeObserver(()=>{tops=sections.map(s=>s.offsetTop)}).observe(document.body);
const hit=$('#hit'),tip=$('#tip');
// moving the pointer over a picture fast-forwards it: the faster the motion, the faster the scene plays (up to 4×);
// it eases back to normal speed when the pointer rests or leaves the picture, and the text column never affects it
let travel=0,rate=0;const rateEl=document.createElement('div');rateEl.id='rate';rateEl.setAttribute('aria-hidden','true');document.body.append(rateEl);
let mouse=null,moveX=0,moveY=0,drag=null,burst=null,active=0,settled=true,overHit=false,Ps=0,lastOp='';
addEventListener('pointermove',e=>{
 if(mouse){moveX=clamp((e.clientX-mouse[0])*.6,-14,14);moveY=clamp((e.clientY-mouse[1])*.6,-14,14);if(overHit&&!drag&&e.pointerType==='mouse'&&!REDUCED)travel+=Math.hypot(e.clientX-mouse[0],e.clientY-mouse[1])}
 mouse=e.pointerType==='touch'&&!drag?null:[e.clientX,e.clientY];const F=FORMS[active];
 if(drag&&F.rot&&hypot(e.clientX-drag.x0,e.clientY-drag.y0)>4){F.yaw+=(e.clientX-drag.x)*.008;F.pitch=clamp(F.pitch+(e.clientY-drag.y)*.005,-.7,.7);F.spinV=(e.clientX-drag.x)*.008;drag.x=e.clientX;drag.y=e.clientY;drag.moved=true;F.user=true;hit.style.cursor='grabbing'}
},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{mouse=null});
hit.addEventListener('pointerenter',()=>{overHit=true});
hit.addEventListener('pointerleave',()=>{overHit=false;tip.classList.remove('on');const F=FORMS[active];F.leave&&F.leave()});
hit.addEventListener('pointerdown',e=>{if(e.button)return;drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY};if(FORMS[active].rot)hit.setPointerCapture(e.pointerId)});
hit.addEventListener('dblclick',()=>{const F=FORMS[active];F.dbl&&F.dbl()});
addEventListener('pointerup',e=>{if(!drag)return;const F=FORMS[active],tap=!drag.moved;drag=null;hit.style.cursor='';
 if(tap&&overHit){const used=F.click&&F.click(e.clientX,e.clientY,scr);if(!used)burst={x:e.clientX,y:e.clientY,t:LAB.time}}});
addEventListener('pointercancel',()=>{drag=null});

// Lit scenes: Lambert light on the rotated normal; activity mixes toward the hot colour.
const LC=new Float32Array(5),LX=-.42,LY=.6,LZ=.68;
function lit(F,i,j,c,s,cp,sp,pal){
 const nx=F.nrm[j],ny=F.nrm[j+1],nz=F.nrm[j+2];let rx=nx*c+nz*s,rz=nz*c-nx*s;const ry=ny*cp+rz*sp;rz=rz*cp-ny*sp;
 const lam=max(0,rx*LX+ry*LY+rz*LZ),ex=F.expo[i],tone=clamp(.05+.45*lam+1.05*(ex-.42)),act=F.act[i],dk=pal[1],mid=pal[0],hot=pal[2];
 for(let k=0;k<3;k++)LC[k]=mix(mix(dk[k],mid[k],tone*.85),hot[k],act);
 const face=sm(-.18,.3,rz),rim=sm(.55,.05,abs(rz))*.5;
 LC[3]=(mix(.035,1,face)*(LD?mix(.4,1.35,tone):mix(1,.34,tone))+rim*face)*(1+.6*act);LC[4]=(1+.25*(1-tone))*(1+.8*act)
}
let prev=performance.now(),FRN=0;
function frame(now){
 const rdt=min(.05,(now-prev)/1000);prev=now;let dt=!LAB.paused&&!document.hidden?rdt:0;
 {const goal=overHit?clamp(travel/max(rdt,.008)/900)*3:0;travel=0;rate+=(goal-rate)*(1-exp(-rdt*(goal>rate?6:2.2)));if(rate<.01)rate=0;dt*=1+rate;
  const on=rate>.12&&mouse;rateEl.classList.toggle('on',!!on);if(on){rateEl.textContent='▶▶ '+(1+rate).toFixed(1)+'×';rateEl.style.transform=`translate(${mouse[0]+16|0}px,${mouse[1]-30|0}px)`}}if(LAB.freezeT!=null){LAB.time=LAB.freezeT;dt=0}LAB.time+=dt;const t=LAB.time;
 const y=scrollY;let a0=0;while(a0<tops.length-1&&y>=tops[a0+1]-1)a0++;
 // the morph uses the last screen before the next scene, smoothed so it takes about a second; fast scrolling skips it
 const nx=a0<tops.length-1?tops[a0+1]:0,from=max(tops[a0],nx-H*.9),raw=a0<tops.length-1?clamp((y-from)/max(1,nx-from)):0,Pt=a0+raw;
 if(REDUCED||abs(Pt-Ps)>1.15)Ps=Pt;else Ps+=(Pt-Ps)*(1-exp(-rdt*5.5));if(abs(Pt-Ps)<.002)Ps=Pt;
 const a=min(floor(Ps),FORMS.length-1),k=REDUCED?round(Ps-a):Ps-a,b=min(a+1,FORMS.length-1),A=FORMS[a],B=FORMS[b],both=b!==a&&k>0;
 // after the notebook title passes, the full-screen layer fades out and stops drawing
 const fade=clamp((y-tops[tops.length-1])/(H*.45)),op=String(round((1-fade)*100)/100);if(op!==lastOp){canvas.style.opacity=op;lastOp=op}
 LAB.heroW=a===0?1-k:0;LAB.onMorph&&LAB.onMorph(a,both?k:0);
 active=k>.5?b:a;settled=!both||k>=.98;
 if(String(active)!==document.body.dataset.form){document.body.dataset.form=active;LAB.onActive&&LAB.onActive(active);tip.classList.remove('on')}
 if(a!==0)window.drawInk?.(hero,0);
 if(fade>=1){hit.style.display='none';hit._box='';requestAnimationFrame(frame);return}
 if(A!==hero&&B!==hero&&!hero.off&&LAB.onRing){hero.off=1;LAB.onRing(null);LAB.onLobes&&LAB.onLobes(null)}if(A===hero||B===hero)hero.off=0;
 FRN++;for(const F of new Set([A,B])){if(F.local){if(F._seen!==FRN-1)F._run=0;if((F===A&&k<.02)||(F===B&&k>.98))F._run=1;F.lt=F._run&&F._seen===FRN-1?F.lt+dt:0;F._seen=FRN}
  if(F.rot||F.aim){if(!drag){F.spinV=(F.spinV||0)*exp(-rdt*2.5);F.yaw+=F.spinV;const g=F.aim&&!F.user?F.aim(t):null;if(g){const e=1-exp(-rdt*1.6);F.yaw=mix(F.yaw,g[0],e);F.pitch=mix(F.pitch,g[1],e)}}}
  F.L=F.layout();F.update&&F.update(F.local&&LAB.freezeT==null?F.lt:t,dt,rdt)}
 if(a===0)window.drawInk?.(hero,1-(hero.solid??hero.e1));
 const LA=A.L,LB=B.L,ca=cos(A.yaw||0),sa=sin(A.yaw||0),cpa=cos(A.pitch||0),spa=sin(A.pitch||0),
  cb=cos(B.yaw||0),sb=sin(B.yaw||0),cpb=cos(B.pitch||0),spb=sin(B.pitch||0),palA=PAL[a],palB=PAL[b];
 const base=max(1.1,min(3,mix(LA[2],LB[2],k)*.0082))*DPR*mix(A.dot||1,B.dot||1,k),follow=1-exp(-rdt*14),spring=1-exp(-rdt*4.5);
 moveX*=exp(-rdt*6);moveY*=exp(-rdt*6);
 const bAge=burst&&!LAB.paused?(t-burst.t):9;
 const BANDS=LAB.bands||[],NB2=BANDS.length,edgeY=both?tops[b]-y:H*.5,FX=mix(LA[0],LB[0],.5),FY=clamp(edgeY,H*.2,H*.8);
 LAB.vis={LA,LB,k:both?k:0,a,b,FX,FY};
 for(let i=0,j=0,u=0;i<N;i++,j+=3,u+=7){
  const r=R[i];
  let x=A.cur[j],yy=A.cur[j+1],z=A.cur[j+2];
  let ax=x*ca+z*sa,az=z*ca-x*sa,ay=yy*cpa+az*spa;az=az*cpa-yy*spa;
  let sx=LA[0]+ax*LA[2]*(1/(1-az*.2)),sy=LA[1]-ay*LA[2]*(1/(1-az*.2)),pz=az,e=0,ki=0,arc=0,bx=0,by=0,bz=0;
  if(both){
   x=B.cur[j];yy=B.cur[j+1];z=B.cur[j+2];bx=x*cb+z*sb;bz=z*cb-x*sb;by=yy*cpb+bz*spb;bz=bz*cpb-yy*spb;
   const tx=LB[0]+bx*LB[2]*(1/(1-bz*.2)),ty=LB[1]-by*LB[2]*(1/(1-bz*.2));
   // a scan, not a scatter: the old figure is read out row by row into one line on the band edge,
   // starting with the rows nearest the edge, and the next figure prints out of that line the same way
   const dl=clamp(abs(sy-FY)/(H*.6)),da=clamp(abs(ty-FY)/(H*.6)),jit=(r-.5)*.04;
   const p1=ease(clamp((k-.42*dl-jit)/.3)),p2=ease(clamp((k-.4-.4*da-jit)/.18));
   const lx=mix(sx,tx,.8),ly=FY+(hash(i,9)-.5)*3;
   const qx=mix(sx,lx,p1),qy=mix(sy,ly,p1);
   sx=mix(qx,tx,p2);sy=mix(qy,ty,p2);pz=mix(pz*(1-p1),bz,p2);
   e=p2;arc=p1*(1-p2);ki=p2}
  // which band is under this dot decides its palette
  let dk=0;for(let q=0;q<NB2;q+=2)if(sy>=BANDS[q]&&sy<BANDS[q+1]){dk=1;break}
  LD=dk;const pA=dk===HOMEDARK[a]?palA:PALX[a];
  let ta=A.tagNow[i],col0=pA[ta],al=(ta===HIDE?0:1)*A.alpha[i],sz=A.size[i],cr=col0[0],cg=col0[1],cbv=col0[2];
  if(A.nrm&&!(A.flat&&A.flat[i])){lit(A,i,j,ca,sa,cpa,spa,pA);cr=LC[0];cg=LC[1];cbv=LC[2];al*=LC[3];sz*=LC[4]}
  if(A===hero&&!A.flat[i]&&window.drawInk){const so=hero.solid??hero.e1;al*=(.26+.74*so)*(1+.5*so)*(1-.78*(hero.e2||0));sz*=1+.9*so}   // solid: larger, brighter dots
  if(both){
   const pB=dk===HOMEDARK[b]?palB:PALX[b],tb=B.tagNow[i],col1=pB[tb];let r1=col1[0],g1=col1[1],b1=col1[2],a1=(tb===HIDE?0:1)*B.alpha[i],s1=B.size[i];
   if(B.nrm&&!(B.flat&&B.flat[i])){lit(B,i,j,cb,sb,cpb,spb,pB);r1=LC[0];g1=LC[1];b1=LC[2];a1*=LC[3];s1*=LC[4]}
   const sw=sm(.35,.65,mix(arc*.5,1,e));cr=mix(cr,r1,sw);cg=mix(cg,g1,sw);cbv=mix(cbv,b1,sw);al=mix(al,a1,e)*(1+.35*arc);sz=mix(sz,s1,e)*(1-.45*arc)
  }
  // the pointer pushes dots along its motion; they drift back with some inertia
  let gx=0,gy=0,glow=0;
  if(mouse&&!LAB.paused){const dx=sx-mouse[0],dy=sy-mouse[1],d2=dx*dx+dy*dy,Rr=(mobile?60:90);if(d2<Rr*Rr){const d=sqrt(d2)+1e-3,f=(1-d2/(Rr*Rr))**3;gx=(dx/d*12+moveX*(r+.4)*1.2)*f;gy=(dy/d*12+moveY*(r+.4)*1.2)*f;glow=f*.45}}
  wakeX[i]+=(gx-wakeX[i])*(gx?follow:spring);wakeY[i]+=(gy-wakeY[i])*(gy?follow:spring);sx+=wakeX[i];sy+=wakeY[i];
  if(bAge<1.4){const dx=sx-burst.x,dy=sy-burst.y,d=hypot(dx,dy)+1e-3,gap=abs(d-bAge*600);if(gap<44){const f=(1-gap/44)**2*(1-bAge/1.4);sx+=dx/d*f*12;sy+=dy/d*f*12;glow+=f*.8}}
  scr[j]=sx;scr[j+1]=sy;scr[j+2]=pz;
  const front=clamp(.5+.8*pz);
  data[u]=2*sx/W-1;data[u+1]=1-2*sy/H;
  data[u+2]=base*sz*(.7+.55*r+glow*.8)*(1/(1-pz*.2));
  data[u+3]=al*clamp((.35+.65*front)+glow*.4)*(.8+.2*r);
  data[u+4]=cr;data[u+5]=cg;data[u+6]=cbv
 }
 gl.clear(gl.COLOR_BUFFER_BIT);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,N);
 // the hit area follows the active scene
 const F=FORMS[active],L=F.L||F.layout(),bb=F.bbox;
 if(settled&&bb[2]>bb[0]){const [l,tp]=W2S(L,bb[0],bb[3]),[rr,bt]=W2S(L,bb[2],bb[1]);const css=`${l|0},${tp|0},${(rr-l)|0},${(bt-tp)|0}`;if(hit._box!==css){hit._box=css;Object.assign(hit.style,{display:'block',left:(l|0)+'px',top:(tp|0)+'px',width:((rr-l)|0)+'px',height:((bt-tp)|0)+'px'})}}else if(hit._box!==''){hit._box='';hit.style.display='none';overHit=false;tip.classList.remove('on')}
 if(mouse&&overHit&&settled&&!drag){const h=F.hover?F.hover(mouse[0],mouse[1],scr):null;tip.classList.toggle('on',!!h);hit.style.cursor=h&&h.pointer?'pointer':F.rot?'grab':'';
  if(h){tip.textContent=h.label;tip.style.transform=`translate(${min(mouse[0]+14,W-tip.offsetWidth-8)}px,${mouse[1]+16}px)`}}
 // labels anchored to world positions; some belong to one view of a scene
 for(const el of overlays){const fi=+el.dataset.form,Fx=FORMS[fi],show=el.dataset.show;let w=fi===a?(both?1-k:1):fi===b&&both?k:0;
  if(show){const [key,val]=show.split(':');if(LAB.modes[key]!==val)w=0}
  const o=String(round(sm(.55,1,w)*100)/100);if(el._o!==o){el.style.opacity=o;el._o=o}
  if(w>0){const Lx=Fx.L||Fx.layout(),[px,py]=W2S(Lx,+el.dataset.x,+el.dataset.y);el.style.transform=`translate(${px|0}px,${py|0}px)`}}
 requestAnimationFrame(frame)
}
const overlays=$$('.ov [data-x]');
document.addEventListener('visibilitychange',()=>{prev=performance.now()});
Object.assign(LAB,{hero,captcha,prime,d131,eeg,signals,marker});
document.documentElement.classList.add('gl-ready');
requestAnimationFrame(frame);
})();
