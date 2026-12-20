// Trace the relief and visible turning edges of the cortical surface.
(()=>{
 const unpack=s=>new Int16Array(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer);
 const mesh=unpack(INK[0]),tri=unpack(INK[1]),n=mesh.length/6;
 const layer=document.createElement('canvas'),g=layer.getContext('2d');
 layer.style.cssText='position:fixed;pointer-events:none;z-index:2';
 layer.setAttribute('aria-hidden','true');document.body.append(layer);
 const X=new Float32Array(n),Y=X.slice(),Z=X.slice(),D=X.slice();
 const S=260,depth=new Float32Array(S*S);
 // Level sets of cortical relief wrap around each fold. A second oblique
 // field adds fine pen strokes on the slopes, anchored to the rotating mesh.
 const relief=unpack(INK[2]),hatch=new Float32Array(n),cross=hatch.slice();
 for(let i=0;i<n;i++){
   const x=mesh[6*i]/28000,y=mesh[6*i+1]/28000,z=mesh[6*i+2]/28000;
   hatch[i]=(x*.86+y*.51+.35*z+1.55*relief[i]/28000+.011*Math.sin(12*y+4*x))*28000;
   cross[i]=(y*.85-x*.45-.21*z+.71*relief[i]/28000)*28000;
 }
 // Store crossings as edge indices and fractions so ink cannot slide over the skin.
 const cuts=[];
 function engrave(field,spacing,kind){
   for(let k=0;k<tri.length;k+=3){
     let i=tri[k],j=tri[k+1],l=tri[k+2];
     if(field[i]>field[j])[i,j]=[j,i];
     if(field[j]>field[l])[j,l]=[l,j];
     if(field[i]>field[j])[i,j]=[j,i];
     const v=field[i],w=field[l];
     for(let h=(Math.floor(v/spacing)+1)*spacing;h<w;h+=spacing){
       const lo=h<=field[j]?i:j,hi=h<=field[j]?j:l;
       const t=(h-v)/(w-v),q=(h-field[lo])/(field[hi]-field[lo]);
       const rel=relief[i]+t*(relief[l]-relief[i]);
       if(kind===2 && rel>100)continue;
       cuts.push(i,l,t,lo,hi,q,kind===0?(h===0||h===-spacing*2?3:2):kind===1?1:0);
     }
   }
 }
 engrave(relief,179,0);
 engrave(hatch,425,1);
 engrave(cross,481,2);
 const marks=new Float32Array(cuts);cuts.length=0;
 let last='',visible=false;
 window.drawInk=(F,fade)=>{
   if(fade<=0){if(visible)layer.hidden=true;visible=false;return}
   layer.hidden=false;visible=true;
   const [cx,cy,r]=F.L,w=Math.ceil(r*2.2),px=Math.min(2,devicePixelRatio||1);
   layer.style.opacity=fade;
   layer.style.left=cx-w/2+'px';layer.style.top=cy-w/2+'px';
   const key=[w,px,F.yaw.toFixed(3),F.pitch.toFixed(3)].join(',');
   if(key===last)return;last=key;
   if(layer.width!==Math.floor(w*px)){
     layer.width=layer.height=w*px;layer.style.width=layer.style.height=w+'px';
   }
   const a=Math.cos(F.yaw),b=Math.sin(F.yaw),c=Math.cos(F.pitch),d=Math.sin(F.pitch);
   depth.fill(-10);
   for(let i=0,j=0;i<n;i++,j+=6){
     const x=mesh[j],y=mesh[j+1],z=mesh[j+2]*a-x*b;
     const h=Z[i]=(z*c-y*d)/28000,k=S/(2.2*28000*(1-h*.2));
     X[i]=S/2+(x*a+mesh[j+2]*b)*k;Y[i]=S/2-(y*c+z*d)*k;
     D[i]=(mesh[j+5]*a-mesh[j+3]*b)*c-mesh[j+4]*d;
   }
   // Triangle depth buffer prevents strokes on the hidden hemisphere showing through.
   for(let k=0;k<tri.length;k+=3){
     const i=tri[k],j=tri[k+1],l=tri[k+2],x=X[i],y=Y[i],u=X[j]-x,v=Y[j]-y,s=X[l]-x,t=Y[l]-y;
     const det=u*t-v*s;if(Math.abs(det)<.01)continue;
     const x0=Math.ceil(Math.min(x,X[j],X[l])),x1=Math.max(x,X[j],X[l]),y1=Math.max(y,Y[j],Y[l]);
     for(let m=Math.ceil(Math.min(y,Y[j],Y[l]));m<=y1;m++)for(let h=x0;h<=x1;h++){
       const p=((h-x)*t-(m-y)*s)/det,q=((m-y)*u-(h-x)*v)/det;
       if(p<0||q<0||p+q>1)continue;
       const idx=m*S+h;depth[idx]=Math.max(depth[idx],Z[i]+p*(Z[j]-Z[i])+q*(Z[l]-Z[i]));
     }
   }
   const scale=w*px/S;g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,S,S);
   g.lineCap='round';
   const pens=Array.from({length:4},()=>[new Path2D(),new Path2D()]);
   // a soft lit core behind the cortex gives the drawing depth
   {const gr=g.createRadialGradient(S*.5,S*.47,0,S*.5,S*.5,S*.5);gr.addColorStop(0,'rgba(244,239,226,.13)');gr.addColorStop(.55,'rgba(244,239,226,.05)');gr.addColorStop(1,'rgba(244,239,226,0)');g.fillStyle=gr;g.fillRect(0,0,S,S)}
   const targets=document.documentElement.classList.contains('entering')&&!window.inkDestinations?[]:null;
   for(let k=0;k<marks.length;k+=7){
     const i=marks[k],j=marks[k+1],p=marks[k+2],l=marks[k+3],h=marks[k+4],q=marks[k+5],type=marks[k+6];
     const x=X[i]+p*(X[j]-X[i]),y=Y[i]+p*(Y[j]-Y[i]),z=Z[i]+p*(Z[j]-Z[i]);
     if(depth[Math.round(x)+S*Math.round(y)]>z+.038)continue;
     const u=X[l]+q*(X[h]-X[l]),v=Y[l]+q*(Y[h]-Y[l]);
     if(depth[Math.round(u)+S*Math.round(v)]>Z[l]+q*(Z[h]-Z[l])+.038)continue;
     const path=pens[type][0];path.moveTo(x,y);path.lineTo(u,v);
     if(targets&&type>=1)targets.push([(x-S/2)*2.2/S,(y-S/2)*2.2/S]);
   }
   if(targets)window.inkDestinations=targets;
   pens.forEach(([p,gold],i)=>{
     g.lineWidth=[.43,.48,.61,.89][i]*px/scale;
     g.strokeStyle=['#ffefe045','#fff9e94c','#fff9ed9f','#fffcf5de'][i];g.stroke(p);
   });
   const lines=[new Path2D(),new Path2D(),new Path2D()];
   for(let k=0;k<tri.length;k+=3){
     let i=tri[k],j=tri[k+1],l=tri[k+2];
     if((D[i]>0)===(D[j]>0)){if((D[i]>0)===(D[l]>0))continue;[i,l]=[l,i]}
     else if((D[i]>0)===(D[l]>0))[i,j]=[j,i];
     const p=D[i]/(D[i]-D[j]),q=D[i]/(D[i]-D[l]);
     const x=X[i]+p*(X[j]-X[i]),y=Y[i]+p*(Y[j]-Y[i]),z=Z[i]+p*(Z[j]-Z[i]);
     const u=X[i]+q*(X[l]-X[i]),v=Y[i]+q*(Y[l]-Y[i]);
     const m=Math.round((x+u)/2)+S*Math.round((y+v)/2);
     if(depth[m]>z+.105)continue;
     const path=lines[depth[m+2]<-2||depth[m-2]<-2||depth[m+2*S]<-2||depth[m-2*S]<-2?2:z>.27?1:0];
     path.moveTo(x,y);path.lineTo(u,v);
   }
   // Short engraved strokes follow the folia, clipped against the visible cortex.
   function stroke(fn,pen){
     let active=false;
     for(let k=0;k<=90;k++){
       const [x,y,z]=fn(k/90),h=z*a-x*b,t=h*c-y*d,m=S/(2.2*(1-t*.2));
       const u=S/2+(x*a+z*b)*m,v=S/2-(y*c+h*d)*m;
       if(depth[Math.round(v)*S+Math.round(u)]>t+.012){active=false;continue}
       if(targets)targets.push([(u-S/2)*2.2/S,(v-S/2)*2.2/S]);
       if(active)pen.lineTo(u,v);else pen.moveTo(u,v);
       active=true;
     }
   }
   lines.forEach((p,i)=>{g.lineWidth=[.69,.9,1.35][i]*px/scale;g.strokeStyle=['#fffaf278','#fffcf5cb','#fffef9'][i];g.stroke(p)});
 };
})();
