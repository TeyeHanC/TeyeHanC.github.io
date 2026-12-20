// Builds brain.js: 30,000 surface points with normals and a geometric exposure value.
// Input: the cortex samples in cortex.js (FreeSurfer fsaverage5 pial surfaces via Nilearn, see SOURCES.md).
// Cerebellum and brainstem are stylised. Brightness encodes geometry, never recorded activity.
// Usage: node tools/brain.mjs path/to/cortex.js > brain.js
import fs from 'node:fs';
const src=fs.readFileSync(process.argv[2],'utf8').match(/"([^"]+)"/)[1];
const raw=new Int16Array(Uint8Array.from(Buffer.from(src,'base64')).buffer);
let seed=11;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const M=raw.length/4,P=[];
// Frame: x posterior, y up, z towards the left hemisphere (left lateral view faces the camera).
for(let i=0;i<M;i++)P.push([raw[4*i]/28000,-raw[4*i+1]/28000,raw[4*i+2]/28000,raw[4*i+3]/28000]);

// Normals from the 18 nearest neighbours (PCA), oriented away from each hemisphere's centre.
const cell=.03,grid=new Map(),key=(a,b,c)=>a+','+b+','+c;
P.forEach((p,i)=>{const k=key(Math.floor(p[0]/cell),Math.floor(p[1]/cell),Math.floor(p[2]/cell));(grid.get(k)||grid.set(k,[]).get(k)).push(i)});
const hemi=[0,1].map(s=>{const q=P.filter(p=>(p[2]>0)===!!s),c=[0,1,2].map(d=>q.reduce((a,p)=>a+p[d],0)/q.length);return c});
function eigSmall(C){ // Jacobi on a symmetric 3×3, returns the eigenvector of the smallest eigenvalue
 const A=C.map(r=>r.slice()),V=[[1,0,0],[0,1,0],[0,0,1]];
 for(let it=0;it<24;it++){let p=0,q=1;if(Math.abs(A[0][2])>Math.abs(A[p][q])){p=0;q=2}if(Math.abs(A[1][2])>Math.abs(A[p][q])){p=1;q=2}
  if(Math.abs(A[p][q])<1e-12)break;const th=(A[q][q]-A[p][p])/(2*A[p][q]),t=Math.sign(th||1)/(Math.abs(th)+Math.sqrt(th*th+1)),c=1/Math.sqrt(t*t+1),s=t*c;
  for(let k=0;k<3;k++){const akp=A[k][p],akq=A[k][q];A[k][p]=c*akp-s*akq;A[k][q]=s*akp+c*akq}
  for(let k=0;k<3;k++){const apk=A[p][k],aqk=A[q][k];A[p][k]=c*apk-s*aqk;A[q][k]=s*apk+c*aqk}
  for(let k=0;k<3;k++){const vkp=V[k][p],vkq=V[k][q];V[k][p]=c*vkp-s*vkq;V[k][q]=s*vkp+c*vkq}}
 let m=0;for(let k=1;k<3;k++)if(A[k][k]<A[m][m])m=k;return[V[0][m],V[1][m],V[2][m]]}
const N3=P.map((p,i)=>{
 const gx=Math.floor(p[0]/cell),gy=Math.floor(p[1]/cell),gz=Math.floor(p[2]/cell),cand=[];
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++)for(const j of grid.get(key(gx+a,gy+b,gz+c))||[]){const q=P[j],d=(q[0]-p[0])**2+(q[1]-p[1])**2+(q[2]-p[2])**2;cand.push([d,j])}
 cand.sort((a,b)=>a[0]-b[0]);const nb=cand.slice(0,18).map(c=>P[c[1]]);
 const m=[0,1,2].map(d=>nb.reduce((a,q)=>a+q[d],0)/nb.length),C=[[0,0,0],[0,0,0],[0,0,0]];
 for(const q of nb)for(let r=0;r<3;r++)for(let s=0;s<3;s++)C[r][s]+=(q[r]-m[r])*(q[s]-m[s]);
 let n=eigSmall(C);const h=hemi[p[2]>0?1:0],out=[p[0]-h[0],p[1]-h[1],p[2]-h[2]];
 if(n[0]*out[0]+n[1]*out[1]+n[2]*out[2]<0)n=n.map(v=>-v);return n});

// Smooth the normals over the same neighbourhoods (two passes) to remove sampling jitter.
let NS=N3;
for(let pass=0;pass<2;pass++){NS=P.map((p,i)=>{
 const gx=Math.floor(p[0]/cell),gy=Math.floor(p[1]/cell),gz=Math.floor(p[2]/cell);let a=[0,0,0];
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)for(let w=-1;w<=1;w++)for(const j of grid.get(key(gx+u,gy+v,gz+w))||[]){const q=P[j],d=(q[0]-p[0])**2+(q[1]-p[1])**2+(q[2]-p[2])**2;if(d<.0009&&(q[2]>0)===(p[2]>0)){const wt=Math.exp(-d/.0003);for(let k=0;k<3;k++)a[k]+=NS[j][k]*wt}}
 const l=Math.hypot(...a)||1;return a.map(x=>x/l)})}
// Keep every cortex sample, then add the stylised cerebellum and brainstem.
const keep=[...P.keys()];
const pts=keep.map(i=>[...P[i].slice(0,3),...NS[i],P[i][3],0]);
for(let k=0;k<4800;k++){ // two lobes with transverse folia
 const side=k%2?1:-1,u=rnd()*2-1,a=rnd()*Math.PI*2,r=Math.sqrt(1-u*u);
 let ex=r*Math.cos(a),ey=u,ez=r*Math.sin(a);const ang=Math.atan2(ey,ex),fol=1+.03*Math.abs(Math.sin(ang*24));
 const R=[.25,.14,.24],c=[.4,-.43,side*.17];
 const x=c[0]+R[0]*ex*fol,y=c[1]+R[1]*ey*fol,z=c[2]+R[2]*ez*fol;
 let n=[ex/R[0],ey/R[1],ez/R[2]];const l=Math.hypot(...n);n=n.map(v=>v/l);
 pts.push([x,y,z,...n,.2+.75*Math.abs(Math.sin(ang*24))**.6,1])}
for(let k=0;k<1200;k++){
 const t=rnd(),a=rnd()*Math.PI*2,r=.06+.035*(1-t)+.03*Math.exp(-80*(t-.3)**2);
 pts.push([.06+.12*t+r*Math.cos(a)*.8,-.22-.6*t,r*Math.sin(a),Math.cos(a),0,Math.sin(a),.45,2])}

const buf=Buffer.alloc(pts.length*11);
pts.forEach((p,i)=>{const o=i*11;for(let d=0;d<3;d++)buf.writeInt16LE(Math.round(p[d]*28000),o+2*d);
 for(let d=0;d<3;d++)buf.writeInt8(Math.round(p[3+d]*127),o+6+d);buf.writeUInt8(Math.round(Math.min(1,Math.max(0,p[6]))*255),o+9);buf.writeUInt8(p[7],o+10)});
const ext=[0,1,2].map(d=>[Math.min(...pts.map(p=>p[d])).toFixed(3),Math.max(...pts.map(p=>p[d])).toFixed(3)]);
process.stdout.write('// '+pts.length+' points: x,y,z (int16/28000), normal (int8/127), exposure (uint8), part (0 cortex, 1 cerebellum, 2 brainstem).\n// Built by tools/brain.mjs from cortex.js (FreeSurfer fsaverage5 via Nilearn). Extent '+JSON.stringify(ext)+'\nconst BRAIN="'+buf.toString('base64')+'";\n');
