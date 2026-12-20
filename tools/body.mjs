// Builds body.js: an original half-body sculpture for the OnlySignals chapter.
// The figure is one continuous signed-distance surface (smoothly blended shapes) in a neutral
// bind pose. Each surface point keeps a normal, an occlusion value and two bone weights, so the
// page can pose it with the same skeleton that drives the landmarks and the five values.
// Run from the website folder:  node tools/body.mjs > body.js
const {sqrt,abs,min,max,exp,sin,cos,PI,round,hypot}=Math;
let seed=3;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const clamp=(x,a,b)=>x<a?a:x>b?b:x,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],nrm=a=>mul(a,1/hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const smin=(a,b,k)=>{const h=clamp(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)};
const smax=(a,b,k)=>-smin(-a,-b,k);
const ell=(p,c,r)=>{const q=[(p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]],k0=hypot(...q),k1=hypot(q[0]/r[0],q[1]/r[1],q[2]/r[2]);return k0*(k0-1)/(k1||1e-9)};
const sph=(p,c,r)=>hypot(...sub(p,c))-r;
// round cone between a (radius r1) and b (radius r2)
const cone=(p,a,b,r1,r2)=>{const ba=sub(b,a),l2=dot(ba,ba),rr=r1-r2,a2=l2-rr*rr,il2=1/l2,pa=sub(p,a),y=dot(pa,ba),z=y-l2,xv=sub(mul(pa,l2),mul(ba,y)),x2=dot(xv,xv),y2=y*y*l2,z2=z*z*l2,k=Math.sign(rr)*rr*rr*x2;
 if(Math.sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(Math.sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return(sqrt(x2*a2*il2)+y*rr)*il2-r1};
const rbox=(q,c,h,r)=>{const d=[abs(q[0]-c[0])-h[0]+r,abs(q[1]-c[1])-h[1]+r,abs(q[2]-c[2])-h[2]+r];return hypot(max(d[0],0),max(d[1],0),max(d[2],0))+min(max(d[0],max(d[1],d[2])),0)-r};

/* ---------- bind skeleton (also written to body.js) ---------- */
const BIND={arms:{}};
for(const s of [-1,1]){
 const S=[s*.25,.9,-.01],E=add(S,mul(nrm([s*sin(22*PI/180),-cos(22*PI/180),.04]),.3)),W=add(E,mul(nrm([s*.12,-1,.2]),.27));
 const a=nrm(sub(W,E));let n=[-s,0,0];n=nrm(sub(n,mul(a,dot(n,a))));const t=mul(cross(n,a),s);
 BIND.arms[s]={S,E,W,a,n,t,pole:[s*.3,-.2,-1]};
}
const BONES=['chest','neck','head','upperR','foreR','handR','upperL','foreL','handL'];  // R = screen left (s=-1), L = screen right (s=+1)
const armBones=s=>s<0?[3,4,5]:[6,7,8];

/* ---------- the sculpture: distance to each bone's shapes ---------- */
const HO=.08;
function groups(p){
 const d=new Array(9).fill(9),x=abs(p[0]),q=[x,p[1],p[2]];   // q: mirrored for symmetric torso shapes
 // chest and shoulders: ribcage, waist, pectorals, lats, a sloping trapezius, the shoulder cap and clavicles
 let c=ell(p,[0,.665,-.012],[.19,.3,.125]);
 c=smin(c,ell(p,[0,.36,0],[.162,.28,.116]),.08);
 c=smin(c,ell(q,[.088,.765,.058],[.098,.074,.058]),.045);
 c=smin(c,ell(q,[.1,.67,-.045],[.098,.17,.07]),.06);
 c=smin(c,cone(q,[0,1.03,-.03],[.205,.922,-.018],.058,.034),.065);
 c=smin(c,sph(q,[.222,.9,-.006],.048),.045);
 c=smin(c,cone(q,[.026,.942,.083],[.205,.95,.02],.009,.009),.028);
 c=smax(c,-sph(p,[0,.958,.108],.022),.02);                          // jugular notch
 c=smax(c,-ell(p,[0,.62,-.165],[.024,.3,.04]),.02);                // spine groove
 d[0]=c;
 // neck
 let nk=cone(p,[0,.9,-.005],[0,1.2-HO,.012],.062,.053);
 nk=smin(nk,cone(q,[.05,1.2-HO,-.004],[.02,.96,.06],.013,.015),.03);
 d[1]=nk;
 // head (built 0.08 higher, moved down here)
 {const p0=p;p=[p0[0],p0[1]+HO,p0[2]];const q=[abs(p[0]),p[1],p[2]];
 let h=ell(p,[0,1.372,-.014],[.1,.12,.116]);
 h=smin(h,ell(p,[0,1.29,.028],[.081,.1,.088]),.035);
 h=smin(h,ell(p,[0,1.222,.028],[.07,.052,.078]),.03);
 h=smin(h,sph(p,[0,1.196,.074],.028),.03);
 h=smin(h,ell(q,[.054,1.292,.068],[.03,.022,.03]),.02);
 h=smin(h,ell(p,[0,1.342,.084],[.07,.018,.03]),.02);
 h=smin(h,cone(p,[0,1.318,.104],[0,1.272,.127],.011,.016),.012);
 h=smin(h,ell(q,[.098,1.3,-.012],[.014,.034,.024]),.01);
 d[2]=h;p=p0}
 // arms
 for(const s of [-1,1]){
  const A=BIND.arms[s],[u,f,hd]=armBones(s);
  let ua=cone(p,A.S,A.E,.056,.042);
  ua=smin(ua,ell(p,add(A.S,[s*.01,-.05,0]),[.062,.095,.066]),.03);   // deltoid
  ua=smin(ua,ell(p,add(mix3(A.S,A.E,.45),[0,0,.012]),[.05,.11,.052]),.02);
  d[u]=ua;
  let fa=cone(p,A.E,A.W,.043,.028);
  fa=smin(fa,ell(p,mix3(A.E,A.W,.28),[.047,.085,.048]),.03);
  fa=smin(fa,sph(p,add(A.E,[0,.006,-.02]),.036),.02);                  // elbow
  d[f]=fa;
  // hand, in its own frame: u along the fingers, v toward the thumb, w out of the palm
  const r=sub(p,A.W),L=[dot(r,A.a),dot(r,A.t),dot(r,A.n)];
  let hn=rbox(L,[.05,.002,-.004],[.046,.04,.012],.011);
  hn=smin(hn,cone(L,[-.012,0,-.004],[.02,0,-.004],.027,.03),.012);
  const V0=[.03,.0102,-.0098,-.0292],LEN=[.072,.081,.075,.058];
  for(let k=0;k<4;k++){const b=[.092,V0[k],-.002],m=[.092+.55*LEN[k],V0[k]*1.16,.004],tip=[.092+LEN[k],V0[k]*1.32,.013];
   let fg=cone(L,b,m,.0098,.0089);fg=smin(fg,cone(L,m,tip,.0089,.0074),.004);hn=smin(hn,fg,.007)}
  let th=cone(L,[.018,.034,.01],[.05,.068,.02],.0135,.0115);th=smin(th,cone(L,[.05,.068,.02],[.08,.09,.024],.0115,.0094),.005);
  hn=smin(hn,th,.012);
  d[hd]=hn;
 }
 return d;
}
function mix3(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
const JOIN=[.0,.045,.035,.055,.03,.02,.055,.03,.02];  // how softly each bone's shapes blend into the rest
function sdf(p){const d=groups(p);let f=d[0];for(let b=1;b<9;b++)f=smin(f,d[b],JOIN[b]);return max(f,-(p[1]-.2))}
const grad=p=>{const e=.0007,g=[0,0,0];for(let k=0;k<3;k++){const a=p.slice(),b=p.slice();a[k]+=e;b[k]-=e;g[k]=(sdf(a)-sdf(b))/(2*e)}return g};

/* ---------- sample the surface roughly evenly by area ---------- */
const H=.006,X0=-.66,X1=.66,Y0=.18,Y1=1.52,Z0=-.22,Z1=.24,cand=[];
const C=H*4;   // coarse pass first, then only the coarse cells near the surface
for(let x=X0;x<X1;x+=C)for(let y=Y0;y<Y1;y+=C)for(let z=Z0;z<Z1;z+=C){
 if(abs(sdf([x+C/2,y+C/2,z+C/2]))>C*.9)continue;
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){const c=[x+(i+.5)*H,y+(j+.5)*H,z+(k+.5)*H];if(abs(sdf(c))<H*.9)cand.push(c)}}
const pts=[];
for(const c of cand){
 let p=[c[0]+(rnd()-.5)*H,c[1]+(rnd()-.5)*H,c[2]+(rnd()-.5)*H];
 for(let it=0;it<5;it++){const f=sdf(p),g=grad(p),gl=dot(g,g)||1;p=sub(p,mul(g,f/gl))}
 if(abs(sdf(p))>.0006||p[1]<.202)continue;
 const d=groups(p),bi=d.indexOf(min(...d));
 // more detail where the eye looks: hands, head, the shoulder line; less at the waist, which fades out
 const dens=(bi===5||bi===8)?3:bi===2?1.4:p[1]<.4?.45:1;
 pts.push({p,d,dens});
}
const TARGET=33500,tot=pts.reduce((a,q)=>a+q.dens,0),out=[];
for(const q of pts)if(rnd()<q.dens*TARGET/tot)out.push(q);
// normals, occlusion and two bone weights per point
const buf=Buffer.alloc(out.length*12);
out.forEach((q,i)=>{const o=i*12,p=q.p,n=nrm(grad(p));
 const ao=clamp(sdf(add(p,mul(n,.03)))/.03,0,1)*.6+clamp(sdf(add(p,mul(n,.01)))/.01,0,1)*.4;
 const d=q.d,dm=min(...d),w=d.map(v=>exp(-(v-dm)/.018)),ord=w.map((v,b)=>[v,b]).sort((a,b)=>b[0]-a[0]),b0=ord[0][1],b1=ord[1][1],wa=ord[0][0]/(ord[0][0]+ord[1][0]);
 for(let k=0;k<3;k++){buf.writeInt16LE(round(p[k]*20000),o+2*k);buf.writeInt8(round(n[k]*127),o+6+k)}
 buf.writeUInt8(round(ao*255),o+9);buf.writeUInt8(b0<<4|b1,o+10);buf.writeUInt8(round(wa*255),o+11)});
const r4=a=>a.map(v=>+v.toFixed(4));
const bind={};for(const s of [-1,1]){const A=BIND.arms[s];bind[s]={S:r4(A.S),E:r4(A.E),W:r4(A.W),a:r4(A.a),n:r4(A.n),t:r4(A.t),pole:A.pole}}
process.stdout.write(`// ${out.length} points of an original half-body sculpture: x,y,z (int16/20000), normal (int8/127), occlusion (uint8), two bones (4 bits each), weight of the first (uint8).
// Built by tools/body.mjs. Bones: ${BONES.join(', ')}. Bind pose arms below; the page poses the figure with the same skeleton.
const BODY_BIND=${JSON.stringify(bind)};
const BODY="${buf.toString('base64')}";
`);
console.error(out.length+' points from '+cand.length+' surface cells');
