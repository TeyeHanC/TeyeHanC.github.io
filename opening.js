// Opening: a quiet night sky over a dark ridge. Half the stars spiral together into the brain, seen face-on; a coloured ring then scans along the brain from front to back while the camera turns,
// and the brain settles exactly where the home page draws it. Scroll, a key or Skip ends it at once.
(()=>{
 'use strict';
 const root=document.documentElement;
 if(!root.classList.contains('entering'))return;
 const cv=document.createElement('canvas'),g=cv.getContext('2d');
 if(!g){root.classList.remove('entering');return}
 // a reload can restore the old scroll position after this runs: put the page back at the top
 if(scrollY>1)scrollTo(0,0);
 cv.id='opening';cv.setAttribute('aria-hidden','true');
 const skip=document.createElement('button');skip.id='opening-skip';skip.textContent='Skip intro';
 document.body.append(cv,skip);
 const {PI,sin,cos,sqrt,min,max,floor,hypot}=Math,TAU=2*PI,mix=(a,b,k)=>a+(b-a)*k,clamp=x=>max(0,min(1,x));
 const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
 const io=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t<.5?4*t*t*t:1-(-2*t+2)**3/2};
 let seed=1610;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const gauss=()=>(rand()+rand()+rand()+rand()-2)/1.15;
 let W,H,D,frame,start,sky;
 const size=()=>{W=innerWidth;H=innerHeight;D=min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;g.setTransform(D,0,0,D,0,0);sky=null};
 size();
 const events=new AbortController();
 function exit(){cancelAnimationFrame(frame);events.abort();cv.remove();skip.remove();root.classList.remove('entering','in-orbit')}
 for(const type of ['wheel','keydown','hashchange','pagehide','touchmove'])addEventListener(type,exit,{passive:true,signal:events.signal});
 // scrolling ends the intro, except the browser's own scroll restoration in the first second, which is undone
 const t0=performance.now();
 addEventListener('scroll',()=>{if(performance.now()-t0<1200){if(scrollY>1)scrollTo(0,0)}else exit()},{passive:true,signal:events.signal});
 addEventListener('resize',size,{signal:events.signal});
 skip.addEventListener('click',exit,{signal:events.signal});

 // ---- timeline (seconds) ----
 const T_IN=1.4,T_JUP=2.0,T_MORPH=2.4,T_TURN=[4.3,6.5],T_SETTLE=[6.2,7.4],T_END=8.1;

 // ---- the sky: a cold, quiet night over a low dark ridge; the Milky Way is faint silver, the horizon holds a last
 // trace of dusk, and one star stands apart. Positions are screen fractions; the band runs lower left to upper right.
 const band=(u)=>[.04+.92*u,.9-.74*u];
 const ridge=x=>.885-.035*sin(x*3.1+.6)-.018*sin(x*7.3+2)-.006*sin(x*23);   // the skyline, as a fraction of height
 const STARS=[],NJ=innerWidth<700?1700:2600,NBG=innerWidth<700?1300:2000;
 for(let i=0;i<NJ+NBG;i++){let x,y;
  do{if(rand()<.5){const u=rand(),c=band(u),w=gauss()*.075;x=c[0]+w*.62;y=c[1]+w*.78}else{x=rand();y=rand()**1.25*.9}}while(y>.97||y<.04||x<.02||x>.98);
  const b=rand()**7,hue=rand();
  STARS.push({x,y,b:b*(1-.5*y),ph:rand()*TAU,sp:.4+rand()*1.6,col:hue<.06?'#f2b134':hue<.09?'#f2b134':'#f4efe2',d:rand()})}
 const LONE=[.21,.19];                                              // the one star that stands apart
 function paintSky(){sky=document.createElement('canvas');sky.width=W*D;sky.height=H*D;const s=sky.getContext('2d');s.scale(D,D);
  // a star chart, not a photograph: the home page's navy, a celestial graticule and plate rulers in the site's own hand
  const bg=s.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0a2c35');bg.addColorStop(1,'#0f3b47');s.fillStyle=bg;s.fillRect(0,0,W,H);
  const mob=W<700,cx=W*.5,cy=-H*.6,ink='rgba(244,239,226,';
  // the dot field the whole site sits on
  const st=mob?18:22;s.fillStyle=ink+'.07)';for(let y=st/2;y<H;y+=st)for(let x=st/2;x<W;x+=st)s.fillRect(x-.5,y-.5,1,1);
  // declination circles round a pole above the screen, and hour lines out of it
  s.lineWidth=1;s.strokeStyle=ink+'.09)';
  for(let k=1;k<9;k++){const R=H*.6+k*H*.19;s.beginPath();s.arc(cx,cy,R,0,PI);s.stroke()}
  for(let k=-6;k<=6;k++){const a=PI/2+k*.13;s.beginPath();s.moveTo(cx+cos(a)*H*.6,cy+sin(a)*H*.6);s.lineTo(cx+cos(a)*H*3,cy+sin(a)*H*3);s.stroke()}
  // the ecliptic: one dashed mustard curve along the band
  s.setLineDash([2,6]);s.strokeStyle='rgba(242,177,52,.35)';s.beginPath();for(let u=0;u<=1.001;u+=.02){const c=band(u),x=c[0]*W,y=(c[1]+.05*sin(PI*u))*H;u?s.lineTo(x,y):s.moveTo(x,y)}s.stroke();s.setLineDash([]);
  // plate frame: rulers along the top and left edges, corner marks, a caption
  const m=mob?14:28;s.strokeStyle=ink+'.28)';s.beginPath();
  for(let x=m,i=0;x<=W-m;x+=W/60,i++){const l=i%5?3:7;s.moveTo(x,m);s.lineTo(x,m+l)}
  for(let y=m,i=0;y<=H-m;y+=H/36,i++){const l=i%5?3:7;s.moveTo(m,y);s.lineTo(m+l,y)}
  for(const [x,y,dx,dy] of [[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]]){s.moveTo(x,y+dy*14);s.lineTo(x,y);s.lineTo(x+dx*14,y)}
  s.stroke();
  s.font='500 10.5px "JetBrains Mono",ui-monospace,monospace';s.fillStyle=ink+'.45)';s.textBaseline='top';
  s.fillText('PLATE 00 · NIGHT SKY · '+STARS.length.toLocaleString('en-US')+' stars',m+14,m+14);
  s.textAlign='right';s.fillStyle='rgba(242,177,52,.55)';s.fillText('ecliptic',W*.9,band(.92)[1]*H+.05*sin(PI*.92)*H-16)}
 const glow=document.createElement('canvas');glow.width=glow.height=64;{const s=glow.getContext('2d'),gr=s.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,250,240,.9)');gr.addColorStop(.2,'rgba(220,225,255,.25)');gr.addColorStop(1,'rgba(220,225,255,0)');s.fillStyle=gr;s.fillRect(0,0,64,64)}

 // the same rotation and perspective the engine uses
 const YF=PI/2,Y0=-.32,P0=-.18,o3=[0,0,0];
 function rot(x,y,z,yaw,pitch){const c=cos(yaw),s=sin(yaw),cp=cos(pitch),sp=sin(pitch),rx=x*c+z*s,rz=z*c-x*s,ry=y*cp+rz*sp,rz2=rz*cp-y*sp;o3[0]=rx;o3[1]=ry;o3[2]=rz2;return o3}

 // ---- brain: sampled from the home page's own point cloud, so the hand-off lines up ----
 let B=null,pair=null;
 function takeBrain(){const h=window.LAB?.hero;if(!h||!h.pos||!h.flat)return false;const P=h.pos,F=h.flat,idx=[];
  for(let i=0;i<P.length/3;i++)if(!F[i])idx.push(i);             // brain dots only, not the orbit ring
  if(idx.length<NJ)return false;
  B=new Float32Array(NJ*3);for(let i=0;i<NJ;i++){const k=idx[floor((i+.5)*idx.length/NJ)]*3;B[i*3]=P[k];B[i*3+1]=P[k+1];B[i*3+2]=P[k+2]}return true}
 function fallbackBrain(){B=new Float32Array(NJ*3);for(let i=0;i<NJ;i++){const u=rand()*TAU,v=Math.acos(2*rand()-1);B[i*3]=.95*sin(v)*cos(u);B[i*3+1]=.62*cos(v);B[i*3+2]=.72*sin(v)*sin(u)}}
 // each planet dot goes to the brain dot in the same place in the face-on view
 function makePair(jx,jy){const key=(x,y)=>Math.atan2(y,x);
  const ja=[...Array(NJ).keys()].sort((a,b)=>key(jx[a],jy[a])-key(jx[b],jy[b]));
  const bx=new Float32Array(NJ),by=new Float32Array(NJ);for(let i=0;i<NJ;i++){const r=rot(B[i*3],B[i*3+1],B[i*3+2],YF,0);bx[i]=r[0];by[i]=r[1]}
  const ba=[...Array(NJ).keys()].sort((a,b)=>key(bx[a],by[a])-key(bx[b],by[b]));
  pair=new Int32Array(NJ);for(let r=0;r<NJ;r++)pair[ja[r]]=ba[r]}

 // ---- Jupiter: fine, softly lit dots on a sphere, in cloud bands, with the Great Red Spot ----
 const J=[],GA=PI*(3-sqrt(5));
 for(let i=0;i<NJ;i++){const y=1-2*(i+.5)/NJ+(rand()-.5)*.6/NJ*40,yy=max(-1,min(1,y)),r=sqrt(1-yy*yy);J.push({y:yy,r,lon:i*GA+(rand()-.5)*.08,d:rand()})}
 const jband=(y,lon)=>{const v=y+.025*sin(lon*7+y*24)+.012*sin(lon*17-y*40),a=Math.abs(v);
  const spot=((((lon%TAU)+TAU)%TAU-2.2)/.36)**2+((y+.36)/.075)**2;
  if(spot<1)return 3;if(spot<1.7)return 0;
  if(a<.07)return 0;if(v>.07&&v<.26)return v<.13||v>.21?1:2;if(v<-.07&&v>-.3)return v>-.12||v<-.25?1:2;
  if(a<.4)return 0;if(a<.5)return 1;if(a<.6)return 0;return a<.72?1:4};
 const JCOL=['#f3e7d4','#d8ae84','#b27a55','#e48262','#c2b6a6'];
 const jupAt=(i,t,o)=>{const p=J[i],lon=p.lon+t*.28,x=p.r*sin(lon),z=p.r*cos(lon),tl=.12,X=x*cos(tl)-p.y*sin(tl),Y=x*sin(tl)+p.y*cos(tl);
  o[0]=X*.82;o[1]=Y*.82;o[2]=z;o[3]=max(0,-.5*X+.45*Y+.74*z);o[4]=jband(p.y,lon)};
 // which star becomes which planet dot: matched by direction from the centre, so the sky folds inward
 let sMap=null;const jo=[0,0,0,0,0];
 function makeStarMap(cx0,cy0,Ri){const ang=(x,y)=>Math.atan2(y,x);
  const si=[...Array(NJ).keys()].sort((a,b)=>ang(STARS[a].x*W-cx0,STARS[a].y*H-cy0)-ang(STARS[b].x*W-cx0,STARS[b].y*H-cy0));
  const ja=[...Array(NJ).keys()].map(i=>{jupAt(i,T_JUP,jo);return[i,ang(jo[0],-jo[1])]}).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
  sMap=new Int32Array(NJ);for(let r=0;r<NJ;r++)sMap[ja[r]]=si[r]}

 // ---- the dial: coloured arcs (one per project) and ticks, lying across the brain's front-back axis ----
 const ARCS=[['#f2b134',.02,.3],['#8fb0b6',.36,.64],['#f4efe2',.7,.98]];
  function ringPts(x0,rad,yaw,pitch,cx,cy,S){const pts=[];for(let q=0;q<=180;q++){const a=q/180*TAU,r=rot(x0,rad*cos(a),rad*sin(a),yaw,pitch),ps=1/(1-r[2]*.2);pts.push([cx+r[0]*ps*S,cy-r[1]*ps*S,r[2]])}return pts}

 const jx=new Float32Array(NJ),jy=new Float32Array(NJ);
 const buckets=new Map();
 const dot=(col,al,x,y,r)=>{if(al<.03||r<.15)return;const k=col+'|'+Math.round(al*6);let p=buckets.get(k);if(!p){p=new Path2D();buckets.set(k,p)}
  if(r<.9)p.rect(x-r,y-r,2*r,2*r);else{p.moveTo(x+r,y);p.arc(x,y,r,0,TAU)}};

 function draw(ms){
  if(start===undefined)start=ms;const t=(ms-start)/1000;
  if(t>=T_END)return exit();
  root.classList.add('in-orbit');
  if(!sky)paintSky();
  if(!B&&!takeBrain()&&t>T_MORPH-.3)fallbackBrain();
  const mob=W<700,Ri=mob?min(W*.34,H*.24):min(W*.2,H*.3),cx0=W*.5,cy0=H*(mob?.42:.46);
  const L=window.LAB?.hero?.L||[W*.645,H*.52,min(W*.2,H*.37)];
  const set=io(T_SETTLE[0],T_SETTLE[1],t),cx=mix(cx0,L[0],set),cy=mix(cy0,L[1],set),S=mix(Ri,L[2],set);
  const out=ease(T_END-.85,T_END-.05,t),keep=1-out,appear=ease(0,T_IN,t);
  g.globalAlpha=1;g.clearRect(0,0,W,H);
  g.globalAlpha=keep;g.fillStyle='#0a2c35';g.fillRect(0,0,W,H);
  g.globalAlpha=keep*mix(.35,1,appear);g.drawImage(sky,0,0,W,H);
  // the sky turns very slowly about a pole above the screen
  const sr=t*.004,cs=cos(sr),sn=sin(sr),px=W*.5,py=-H*.6;
  const turn=io(T_TURN[0],T_TURN[1],t),yaw=mix(YF,Y0,turn),pitch=mix(0,P0,turn)-.42*sin(PI*turn);
  // the scanning ring: it settles round the brain's face, then travels front to back as the camera turns
  const scanP=io(T_TURN[0]+.25,T_TURN[1]+.15,t),x0=mix(-1.12,1.12,scanP),phi=t*1.1,scanOn=scanP>0&&scanP<1?1:0;
  const ringA=ease(T_MORPH+1,T_TURN[0]+.1,t)*(1-ease(T_TURN[1]+.15,T_SETTLE[0]+.6,t)),sweep=ease(T_MORPH+1,T_TURN[0]+.2,t);
  const skyFade=1-ease(T_JUP+.4,T_SETTLE[1],t)*.7;
  if(!sMap)makeStarMap(cx0,cy0,Ri);
  // Jupiter's glow
  const jupA=0;
  if(jupA>0){const R=S*.82,gr=g.createRadialGradient(cx-R*.25,cy-R*.25,R*.2,cx,cy,R*1.5);gr.addColorStop(0,`rgba(240,214,180,${.10*jupA})`);gr.addColorStop(.6,`rgba(200,170,140,${.05*jupA})`);gr.addColorStop(1,'rgba(200,170,140,0)');
   g.globalAlpha=keep;g.fillStyle=gr;g.fillRect(cx-R*1.6,cy-R*1.6,R*3.2,R*3.2)}
  buckets.clear();const bright=[],used=new Uint8Array(STARS.length);for(let i=0;i<NJ;i++)used[sMap[i]]=1;
  const starAt=(s,o)=>{const x0=s.x*W-px,y0=s.y*H-py;o[0]=px+x0*cs-y0*sn;o[1]=py+x0*sn+y0*cs};const so=[0,0];
  // the stars that stay behind
  for(let i=0;i<STARS.length;i++){if(used[i])continue;const s=STARS[i];starAt(s,so);
   const tw=.62+.38*sin(t*s.sp+s.ph),r=.45+1.5*s.b,al=(.3+.7*s.b)*tw*appear*ease(s.d*.9,s.d*.9+.6,t)*skyFade*keep;
   dot(s.col,al,so[0],so[1],r);if(s.b>.62)bright.push([so[0],so[1],s.b*tw*appear*keep*skyFade,s.b>.88])}
  // the travelling dots: star → Jupiter → brain
  for(let i=0;i<NJ;i++){const s=STARS[sMap[i]],d=J[i].d;starAt(s,so);
   const tw=.62+.38*sin(t*s.sp+s.ph),rs=.45+1.5*s.b,as=(.3+.7*s.b)*tw*appear*ease(s.d*.9,s.d*.9+.6,t);
   jupAt(i,t,jo);jx[i]=(so[0]-cx0)/Ri;jy[i]=-(so[1]-cy0)/Ri;
   const kj=0,kb=pair?io(T_MORPH+d*.8,T_MORPH+d*.8+1.2,t):0;
   const Xj=cx+jo[0]*S,Yj=cy-jo[1]*S,face=jo[2]>0,rj=S/78*(.35+.65*jo[3])*(.6+.4*max(0,jo[2])),aj=face?(.28+.72*jo[3]):0;
   // stars spiral in to the planet
   const sw=sin(PI*kj)*.7,ux=mix(so[0],Xj,kj),uy=mix(so[1],Yj,kj),dx=ux-cx,dy=uy-cy;
   let X=cx+dx*cos(sw)-dy*sin(sw),Y=cy+dx*sin(sw)+dy*cos(sw),r=mix(rs,rj,kj),al=mix(as,aj,kj),col=kj>.55?JCOL[jo[4]]:s.col;
   if(kb>0){const b=pair[i],bx=B[b*3],by=B[b*3+1],bz=B[b*3+2];
    const R3=rot(bx,by,bz,yaw,pitch),ps=1/(1-R3[2]*.2),u=cx+R3[0]*ps*S,v=cy-R3[1]*ps*S,lift=sin(PI*kb)*S*.16*(d-.5);
    const sw2=sin(PI*kb)*.5,mx=mix(X,u,kb)-cx,my=mix(Y,v,kb)-cy;X=cx+mx*cos(sw2)-my*sin(sw2)+lift;Y=cy+mx*sin(sw2)+my*cos(sw2)-lift*.5;
    let rb=mix(S/108,1.05,set)*(1+.35*R3[2]),ab=mix(.82,.5,set)*(.72+.28*R3[2]),cb='#fff4e2';
    // the scan: dots ahead of the ring wait dim, the slice under it lights in the ring's colour, the ones behind stay lit
    if(turn>0&&scanP<1){const ahead=bx>x0,lit=scanOn*Math.exp(-(((bx-x0)/.05)**2));ab*=ahead?.55:1;
     if(lit>.25){const ang=(((Math.atan2(bz,by)+phi)/TAU)%1+1)%1,arc=ARCS.find(a=>ang>=a[1]-.02&&ang<a[2]+.02)||ARCS[0];cb=arc[0];rb*=1+.9*lit;ab=mix(ab,1,lit)}}
    r=mix(r,rb,kb);al=mix(al,ab,kb);if(kb>.6)col=cb}
   dot(col,al*keep,X,Y,r)}
  // the ring's far half, under the dots
  const RP=ringA>0?ringPts(x0,1.0,yaw,pitch,cx,cy,S):null;
  const ringPath=(front,a0,a1,off)=>{g.beginPath();let on=false;for(let k=floor(a0*180);k<=a1*180;k++){const P=RP[(k+off+1800)%180];if((P[2]<0)===front){on=false;continue}on?g.lineTo(P[0],P[1]):g.moveTo(P[0],P[1]);on=true}g.stroke()};
  const drawRing=front=>{if(!RP)return;const off=floor(phi/TAU*180);
   if(!front){g.globalAlpha=ringA*keep*.05*(scanOn?1:.4);g.fillStyle='#e9e4ff';g.beginPath();RP.forEach((P,k)=>k?g.lineTo(P[0],P[1]):g.moveTo(P[0],P[1]));g.fill()}
   g.lineWidth=2;g.globalAlpha=ringA*keep*(front?1:.45);for(const [col,a0,a1] of ARCS){if(a0>=sweep)break;g.strokeStyle=col;ringPath(front,a0,min(a1,sweep),off)}
   g.strokeStyle='#9a968d';g.lineWidth=1;g.globalAlpha=ringA*.45*keep*(front?1:.4);g.beginPath();
   for(let k=0;k<120;k++){if(k/120>sweep)break;const a=k/120*TAU+phi,r1=rot(x0,1.08*cos(a),1.08*sin(a),yaw,pitch);if((r1[2]<0)===front)continue;
    const p1=1/(1-r1[2]*.2),len=k%10?1.13:1.18,r2=rot(x0,len*cos(a),len*sin(a),yaw,pitch),p2=1/(1-r2[2]*.2);
    g.moveTo(cx+r1[0]*p1*S,cy-r1[1]*p1*S);g.lineTo(cx+r2[0]*p2*S,cy-r2[1]*p2*S)}g.stroke()};
  drawRing(false);
  for(const [key,p] of buckets){const s=key.indexOf('|');g.globalAlpha=+key.slice(s+1)/6;g.fillStyle=key.slice(0,s);g.fill(p)}
  drawRing(true);
  // the lone star stays, marked like a target on the plate, until the brain settles
  {const la=appear*keep*(1-ease(T_TURN[1],T_SETTLE[1],t)),x=LONE[0]*W,y=LONE[1]*H,R=11+1.5*sin(t*1.6);
   if(la>0){g.globalAlpha=la;g.fillStyle='#f2b134';g.fillRect(x-2,y-2,4,4);g.strokeStyle='#f2b134';g.lineWidth=1;g.beginPath();g.arc(x,y,R,0,TAU);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(x+dx*(R+3),y+dy*(R+3));g.lineTo(x+dx*(R+9),y+dy*(R+9))}g.stroke();
    g.globalAlpha=la*.7;g.font='500 10.5px "JetBrains Mono",ui-monospace,monospace';g.textBaseline='middle';g.textAlign='left';g.fillStyle='#f2b134';g.fillText('one star apart',x+R+14,y)}}
  g.lineWidth=1;g.strokeStyle='#f4efe2';for(const [x,y,a,spike] of bright){if(!spike)continue;g.globalAlpha=a*.45;g.beginPath();g.arc(x,y,4+5*a,0,TAU);g.stroke()}
  if(B&&!pair&&t>=T_MORPH-.05)makePair(jx,jy);
  g.globalAlpha=1;
  frame=requestAnimationFrame(draw)}
 frame=requestAnimationFrame(draw);
})();
