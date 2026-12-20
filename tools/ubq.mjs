// Cα trace of RCSB PDB 1UBQ in a viewing frame: z from the sheet toward the helix (helix in front)
import fs from 'fs';
const L=fs.readFileSync(process.argv[2],'utf8').split('\n').filter(l=>l.startsWith('ATOM')&&l.slice(12,16).trim()==='CA');
const P=L.map(l=>[+l.slice(30,38),+l.slice(38,46),+l.slice(46,54)]);
const res=L.map(l=>+l.slice(22,26));
const cen=a=>{const c=[0,0,0];a.forEach(p=>p.forEach((v,k)=>c[k]+=v/a.length));return c};
const sub=(a,b)=>a.map((v,k)=>v-b[k]),nz=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const idx=(a,b)=>P.filter((_,i)=>res[i]>=a&&res[i]<=b);
const C=cen(P),H=cen(idx(23,34)),S=cen([...idx(1,7),...idx(10,17),...idx(40,45),...idx(64,72)]);
const z=nz(sub(H,S));
let x=sub(P[6],P[0]);x=nz(sub(x,z.map(v=>v*dot(x,z))));   // strand 1–7 direction, in the picture plane
const ang=+process.argv[3]*Math.PI/180;{const y0=cr(z,x);x=nz(x.map((v,k)=>v*Math.cos(ang)+y0[k]*Math.sin(ang)))}
const y=cr(z,x);
const Q=P.map(p=>{const d=sub(p,C);return[dot(d,x),dot(d,y),dot(d,z)]});
const r=Math.max(...Q.map(q=>Math.hypot(q[0],q[1]))),k=.95/r;
console.log(Q.length, 'scale', k.toFixed(4));
console.log(Q.map(q=>q.map(v=>Math.round(v*k*1000)).join(',')).join(','));
