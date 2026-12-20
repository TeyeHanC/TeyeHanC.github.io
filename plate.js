// A specimen plate behind each figure: dot field, rulers, crop marks, a slow scan line and a pointer readout.
// It follows the figure between screens and takes the colour of whichever band it sits on.
(()=>{
 const cv=document.createElement('canvas'),g=cv.getContext('2d');if(!g)return;
 cv.id='plate';cv.setAttribute('aria-hidden','true');document.body.append(cv);
 const LAB=window.LAB=window.LAB||{},REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const hs=n=>{const x=Math.sin(n*12.9898+78.233)*43758.5453;return x-Math.floor(x)};
 const CHARS=['0123456789+-·','↑↓←→×+□0123456789','ACDEFGHIKLMNPQRSTVWY','0123456789.−+','·····.:·0123'];
 const TITLE=['PLATE 00 · CORTEX · fsaverage5','PLATE 01 · CAPTCHAARENA · replay','PLATE 02 · PRIME · structure → sequence → check','PLATE 03 · EEG · average → compare → match','PLATE 04 · D131 · 42 training runs'];
 let W,H,D,mouse=null;const t0=performance.now();
 const size=()=>{W=innerWidth;H=innerHeight;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;g.setTransform(D,0,0,D,0,0)};
 size();addEventListener('resize',size);
 addEventListener('pointermove',e=>{mouse=[e.clientX,e.clientY]},{passive:true});addEventListener('pointerleave',()=>{mouse=null});
 const dark=y=>{const B=LAB.bands||[];for(let q=0;q<B.length;q+=2)if(y>=B[q]&&y<B[q+1])return true;return false};
 const ink=(y,a)=>dark(y)?`rgba(244,239,226,${a})`:`rgba(15,42,51,${a})`;
 const mix=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 function draw(){
  requestAnimationFrame(draw);g.clearRect(0,0,W,H);
  const v=LAB.vis;if(!v||LAB.paused&&draw._once)return;draw._once=1;
  // a flat crosshair at the focal point while one figure pours into the next: linework, no glow
  if(v.k>0&&v.k<1){const gl=Math.sin(Math.PI*v.k)**2,r=10+26*gl,c=dark(v.FY)?'242,177,52':'156,107,18';
   g.strokeStyle=`rgba(${c},${.85*gl})`;g.lineWidth=1;g.beginPath();g.arc(v.FX,v.FY,r,0,7);
   g.moveTo(v.FX-r-10,v.FY);g.lineTo(v.FX-r+4,v.FY);g.moveTo(v.FX+r-4,v.FY);g.lineTo(v.FX+r+10,v.FY);
   g.moveTo(v.FX,v.FY-r-10);g.lineTo(v.FX,v.FY-r+4);g.moveTo(v.FX,v.FY+r-4);g.lineTo(v.FX,v.FY+r+10);g.stroke()}
  const k=v.k,show=f=>f<5,ka=show(v.a)?1:0,kb=show(v.b)?1:0,vis=mix(ka,kb,k);if(vis<=0)return;
  const cx=mix(v.LA[0],v.LB[0],k),cy=mix(v.LA[1],v.LB[1],k),R=mix(v.LA[2],v.LB[2],k),mob=W<900;
  const hw=R*(mob?1.2:1.34),hh=R*(mob?1.1:1.2),x0=cx-hw,x1=cx+hw,y0=cy-hh,y1=cy+hh;
  const A=vis*(1-.75*Math.sin(Math.PI*k)),t=REDUCED?0:(performance.now()-t0)/1000,scan=y0+((t*.09)%1)*(y1-y0);
  // character field: each plate writes in its own alphabet, densest round the figure, fading toward the text
  // column; a few characters change every moment, and the scan line lights the row it crosses
  const st=mob?15:16,CH=CHARS[k<.5?v.a:v.b]||CHARS[0];g.font=`500 ${mob?10:11}px "JetBrains Mono",monospace`;g.textAlign='center';g.textBaseline='middle';
  let ci=0;
  for(let y=y0+st/2;y<y1;y+=st)for(let x=x0+st/2;x<x1;x+=st,ci++){
   const dx=(x-cx)/hw,dy=(y-cy)/hh,f=Math.max(0,1-(dx*dx+dy*dy)*.62)*sm(x0,x0+hw*.7,x),near=Math.max(0,1-Math.abs(y-scan)/22);
   const h=hs(ci),a=((.1+.16*h*h)*f+.55*near*f)*A;if(a<.02)continue;
   const ch=CH[(hs(ci*7+Math.floor(t*(.4+h*1.6)+h*9))*CH.length)|0];g.fillStyle=ink(y,a);g.fillText(ch,x,y)}
  g.textAlign='left';
  // crop marks
  g.lineWidth=1;const c=14;
  for(const [x,y,sx,sy] of [[x0,y0,1,1],[x1,y0,-1,1],[x0,y1,1,-1],[x1,y1,-1,-1]]){g.strokeStyle=ink(y,.55*A);g.beginPath();g.moveTo(x+sx*c,y);g.lineTo(x,y);g.lineTo(x,y+sy*c);g.stroke()}
  // rulers along the top and the right edge
  g.font='500 9px "JetBrains Mono",monospace';g.textBaseline='bottom';
  for(let q=0,x=x0;x<=x1;q++,x+=st){const big=q%5===0,L=big?8:4;g.strokeStyle=ink(y0,(big?.45:.25)*A);g.beginPath();g.moveTo(x+.5,y0-10);g.lineTo(x+.5,y0-10-L);g.stroke();
   if(big&&!mob&&q){g.fillStyle=ink(y0,.4*A);g.fillText(String(q),x+3,y0-12)}}
  g.textBaseline='middle';
  for(let q=0,y=y0;y<=y1;q++,y+=st){const big=q%5===0,L=big?8:4;g.strokeStyle=ink(y,(big?.45:.25)*A);g.beginPath();g.moveTo(x0-10,y+.5);g.lineTo(x0-10-L,y+.5);g.stroke()}
  // scan line
  g.strokeStyle=ink(scan,.16*A);g.beginPath();g.moveTo(x0,scan+.5);g.lineTo(x1,scan+.5);g.stroke();
  // title, swapped at the midpoint of a move
  const f=k<.5?v.a:v.b;if(show(f)&&!(mob&&y0<70)){g.font='500 10.5px "JetBrains Mono",monospace';g.textBaseline='bottom';g.fillStyle=ink(y0-26,.6*A);g.fillText(TITLE[f],x0,y0-24)}
  // the pointer: crosshair and plate coordinates
  if(mouse&&!mob&&k===0&&mouse[0]>x0&&mouse[0]<x1&&mouse[1]>y0&&mouse[1]<y1){const [mx,my]=mouse;
   g.strokeStyle=ink(my,.18*A);g.setLineDash([2,4]);g.beginPath();g.moveTo(x0,my+.5);g.lineTo(x1,my+.5);g.moveTo(mx+.5,y0);g.lineTo(mx+.5,y1);g.stroke();g.setLineDash([]);
   g.font='500 10px "JetBrains Mono",monospace';g.textBaseline='top';g.fillStyle=ink(y1,.55*A);
   const px=((mx-cx)/R).toFixed(2),py=((cy-my)/R).toFixed(2);g.textAlign='right';g.fillText(`x ${px}  y ${py}`,x1,y1+8);g.textAlign='left'}
 }
 requestAnimationFrame(draw);
})();
