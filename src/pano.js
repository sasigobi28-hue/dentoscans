// Panoramic and side pictures worked out from the 3D scan.
// Places are in mm along the patient's own axes: x from right to left, y from front to back, z upwards.
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const HALF=72,UP=46,DOWN=46;
// how one step along x, y or z moves inside the stored slices
export function walk(S){const A=[0,0,0],K=[0,0,0];let B=0,K0=0;for(let a=0;a<3;a++){const m=S.map[a],g=m.flip?-1:1,e=m.flip?S.cd[a]-1:0;if(m.src===2){K[a]=g;K0+=e}else{const w=m.src?S.w:1;A[a]=g*w;B+=e*w}}return{A,K,B,K0}}
// the tooth arch: the parabola that has bright teeth on it and little brightness just inside and outside
export function findArch(S,near){ // near: look only around this height
  const{A,K,B,K0}=walk(S),sl=S.slices,[cx,cy,cz]=S.cs,X=Math.floor(S.cd[0]*cx),Y=Math.floor(S.cd[1]*cy),Z=Math.floor(S.cd[2]*cz),H=3,nz=Math.floor(Z/H),W=X;
  if(X<20||Y<15||nz<1)return null;
  const ix=a=>Array.from({length:[X,Y,Z][a]},(_,i)=>Math.min(S.cd[a]-1,Math.round((i+.5)/S.cs[a]-.5))),xi=ix(0),yi=ix(1),zi=ix(2);let best=null;
  // enamel and metal are brighter than any smooth bone; in a tall scan of the head the teeth stand about 2 to 7 cm above the floor
  const HU=S.hi-S.lo>1500,E=HU&&S.peak!=null?Math.min(S.peak+1750,S.lo+(S.hi-S.lo)*.8):S.thr+(S.hi-S.thr)*.6,tall=Z>95,far=z=>{if(near!=null)return Math.abs(z-near)>7?9:0;return tall?Math.max(0,z-72)/22+Math.max(0,20-z)/22:0};
  for(const part of[.3,.08]){const T=S.thr+(S.hi-S.thr)*part;
    for(let s=0;s<nz;s++){const off_=far((s+.5)*H);if(off_>2)continue;
      const o=new Uint8Array(W*Y),d=new Uint8Array(W*Y),m_=new Uint8Array(W*Y);let n=0;
      for(let y=0;y<Y;y++)for(let x=0;x<X;x++){let c=0,b=0;for(let h=0;h<H;h++){const z=zi[s*H+h],v=sl[xi[x]*K[0]+yi[y]*K[1]+z*K[2]+K0][xi[x]*A[0]+yi[y]*A[1]+z*A[2]+B];if(v>T)c++;if(v>E)b++}if(b&&x>1&&y>1&&x<X-2&&y<Y-2)for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)m_[(y+j)*W+x+i]=1;if(c>1){o[y*W+x]=1;n++}}
      if(n<40)continue;
      for(let y=2;y<Y-2;y++)for(let x=2;x<X-2;x++)if(o[y*W+x])for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)d[(y+j)*W+x+i]=1;
      const em=(x,y)=>x>=0&&y>=0&&x<X&&y<Y?m_[(y|0)*W+(x|0)]:0,at=(x,y)=>x>=0&&y>=0&&x<X&&y<Y?d[(y|0)*W+(x|0)]:0;
      for(let a=.0175;a<.056;a+=.0055)for(let x0=X/2-18;x0<=X/2+18;x0+=3)for(let y0=2;y0<Y-12;y0+=3){
        let on=0,off=0,en=0,m=0;for(let g=-1;g<=1;g+=2){let x=g*1.5,l=1.5;while(l<52){const t=2*a*x,q=Math.hypot(1,t),px=x0+x,py=y0+a*x*x,nx=-t/q,ny=1/q;on+=at(px,py);en+=em(px,py);off+=at(px+nx*10,py+ny*10)+at(px-nx*9,py-ny*9);m++;x+=g*2.5/q;l+=2.5}}
        const v=(on-.6*off+.8*en)/m-off_;if(!best||v>best.v+1e-9)best={v,a,x0,y0,s,o,part}}
    }
    if(best&&best.v>.6)break}
  if(!best||best.v<.32)return null;
  // move the line onto the middle of the teeth: every tooth within reach counts, over the height of both rows, and bone only where no tooth stands.
  // front teeth often stand well ahead of the plain curve
  const{a,x0,y0,o,s}=best,zc=(s+.5)*H,den=new Float32Array(W*Y),nl=Math.max(0,Math.floor(zc-13)),nh=Math.min(Z-1,Math.ceil(zc+13));
  const T2=HU&&S.peak!=null?Math.min(S.peak+1350,E):E;for(let z=nl;z<=nh;z++){const k=zi[z];for(let y=0;y<Y;y++)for(let x=0;x<X;x++)if(sl[xi[x]*K[0]+yi[y]*K[1]+k*K[2]+K0][xi[x]*A[0]+yi[y]*A[1]+k*A[2]+B]>T2)den[y*W+x]++}
  for(let i=0;i<den.length;i++)den[i]=den[i]<2?0:Math.min(den[i],9);
  let C=[];for(const g of[-1,1]){let x=0,l=0;while(l<=HALF){const t=2*a*x,q=Math.hypot(1,t);C.push({l:g*l,px:x0+x,py:y0+a*x*x,nx:-t/q,ny:1/q});x+=g*2/q;l+=2}}C.sort((p,q)=>p.l-q.l);
  let P=[];for(const reach of[17,9,6]){
    for(const c of C){let w=0,m=0,bw=0,bm=0;for(let h=-reach;h<=reach;h++){const u=Math.floor(c.px+c.nx*h),v=Math.floor(c.py+c.ny*h);if(u<0||v<0||u>=X||v>=Y)continue;const i=v*W+u,f=den[i];w+=f;m+=f*h;if(Math.abs(h)<=6&&o[i]){bw++;bm+=h}}
      c.w=w>=6?1:bw?.12:0;c.h=w>=6?m/w:bw?bm/bw:0}
    const at=l=>{let w=0,m=0;for(const k of C)if(k.w){const e=k.w*Math.exp(-(((k.l-l)/5)**2));w+=e;m+=e*k.h}return w>.02?m/w:null};
    const Q=[];for(let i=0;i<=12;i++){const l=(i/6-1)*HALF;let c=C[0];for(const k of C)if(Math.abs(k.l-l)<Math.abs(c.l-l))c=k;Q.push({c,h:at(c.l)})}
    // a stretch with nothing on it follows its neighbours
    for(let i=0;i<Q.length;i++)if(Q[i].h==null){let p=i,n=i;while(p>=0&&Q[p].h==null)p--;while(n<Q.length&&Q[n].h==null)n++;const u=p>=0?Q[p].h:n<Q.length?Q[n].h:0,v=n<Q.length?Q[n].h:u;Q[i].f=p>=0&&n<Q.length?u+(v-u)*(i-p)/(n-p):u*.5+v*.0}
    P=Q.map(q=>{const h=q.h??q.f;return[clamp(q.c.px+q.c.nx*h,1,X-1),clamp(q.c.py+q.c.ny*h,1,Y-1)]});
    const R=curve(P,2),c0=P[P.length>>1];let k0=0,b0=1e9;R.forEach((r,i)=>{const d=Math.hypot(r[0]-c0[0],r[1]-c0[1]);if(d<b0){b0=d;k0=i}});C=R.map((r,i)=>({l:(i-k0)*2,px:r[0],py:r[1],nx:r[2],ny:r[3]}))}
  return{P,z:(s+.5)*H,score:best.v}
}
export function plainArch(S){const x=S.cd[0]*S.cs[0],y=S.cd[1]*S.cs[1],h=Math.min(48,x*.42),d=Math.min(48,y*.5),P=[];for(let i=-4;i<=4;i++){const t=i/4;P.push([x/2+h*t,y*.2+d*t*t])}return{P,z:S.cd[2]*S.cs[2]/2}}
// a smooth line through the points, in equal steps
export function curve(P,step){
  const D=[],n=P.length,g=i=>i<0?[2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]:i>=n?[2*P[n-1][0]-P[n-2][0],2*P[n-1][1]-P[n-2][1]]:P[i];
  for(let i=0;i<n-1;i++){const p=[g(i-1),g(i),g(i+1),g(i+2)];for(let k=0;k<32;k++){const t=k/32,f=a=>.5*(2*p[1][a]+(p[2][a]-p[0][a])*t+(2*p[0][a]-5*p[1][a]+4*p[2][a]-p[3][a])*t*t+(3*p[1][a]-p[0][a]-3*p[2][a]+p[3][a])*t*t*t);D.push([f(0),f(1)])}}D.push(P[n-1]);
  const R=[];let l=0,next=0;for(let i=1;i<D.length;i++){const u=D[i][0]-D[i-1][0],v=D[i][1]-D[i-1][1],q=Math.hypot(u,v);if(!q)continue;while(next<=l+q){const t=(next-l)/q;R.push([D[i-1][0]+u*t,D[i-1][1]+v*t,-v/q,u/q]);next+=step}l+=q}
  return R}
// average (with a little of the brightest) through the thickness, along the line
export function panoramic(S,P,level,thick,quick){
  const{A,K,B,K0}=walk(S),sl=S.slices,[cx,cy,cz]=S.cs,step=Math.max(Math.min(cx,cy),.15)*(quick?3:1),C=curve(P,step),W=C.length,z1=clamp(Math.round((level+UP)/cz),1,S.cd[2]-1),z0=clamp(Math.round((level-DOWN)/cz),0,z1-1),zs=Math.max(1,Math.round(step/cz)),H=Math.floor((z1-z0)/zs)+1;
  const im=new Float32Array(W*H),ok=new Uint8Array(W*H),ts=Math.max(Math.min(cx,cy),.35)*(quick?2.5:1),n=Math.max(1,Math.round(thick/ts)),mx=S.cd[0]-1,my=S.cd[1]-1,air=S.lo;
  const sum=new Float32Array(H),top=new Float32Array(H);
  for(let i=0;i<W;i++){const c=C[i];sum.fill(0);top.fill(-1e9);let m=0;
    for(let t=0;t<n;t++){const d=n>1?(t/(n-1)-.5)*thick:0,x=(c[0]+c[2]*d)/cx-.5,y=(c[1]+c[3]*d)/cy-.5;if(x<0||y<0||x>=mx||y>=my)continue;m++;
      const X=x|0,Y=y|0,f=x-X,g=y-Y,w0=(1-f)*(1-g),w1=f*(1-g),w2=(1-f)*g,w3=f*g,o=X*A[0]+Y*A[1]+B,k=X*K[0]+Y*K[1]+K0,a0=A[0],a1=A[1],k0=K[0],k1=K[1];
      for(let r=0;r<H;r++){const z=z1-r*zs,q=o+z*A[2],e=k+z*K[2],v=sl[e][q]*w0+sl[e+k0][q+a0]*w1+sl[e+k1][q+a1]*w2+sl[e+k0+k1][q+a0+a1]*w3;sum[r]+=v;if(v>top[r])top[r]=v}}
    if(m)for(let r=0;r<H;r++){im[r*W+i]=Math.max(air,sum[r]/m*.75+top[r]*.25);ok[r*W+i]=1}}
  return{im,ok,W,H,mw:W*step,mh:H*zs*cz}}
// everything between the two sides added up, seen from the side with the face to the right
export function side(S,quick){
  const{A,K,B,K0}=walk(S),sl=S.slices,[cx,cy,cz]=S.cs,big=Math.max(1,Math.round(.25/Math.min(cy,cz)))*(quick?3:1),W=Math.floor((S.cd[1]-1)/big)+1,H=Math.floor((S.cd[2]-1)/big)+1,xs=Math.max(1,Math.round(.8/cx)),im=new Float32Array(W*H),air=S.lo,cap=S.hi;let n=0;
  for(let x=xs>>1;x<S.cd[0];x+=xs){n++;for(let r=0;r<H;r++){const z=S.cd[2]-1-r*big,o=x*A[0]+z*A[2]+B,k=x*K[0]+z*K[2]+K0;for(let i=0;i<W;i++){const y=S.cd[1]-1-i*big,v=sl[k+y*K[1]][o+y*A[1]];if(v>air)im[r*W+i]+=(v>cap?cap:v)-air}}}
  for(let i=0;i<im.length;i++)im[i]/=n;return{im,ok:null,W,H,mw:W*big*cy,mh:H*big*cz}}
// grey picture with its own contrast; light is -1 to 1
export function tone(R,light,o){
  const{im,ok,W,H}=R;if(!R.lo&&R.lo!==0){const s=[];const q=Math.max(1,im.length/4e4|0);for(let i=0;i<im.length;i+=q)if(!ok||ok[i])s.push(im[i]);s.sort((a,b)=>a-b);const at=f=>s[s.length*f|0]||0,m=at(.5),t=at(.97);R.lo=at(.03);R.hi=Math.max(R.lo+1,Math.min(at(.995),t+(t-m)*.5))} // metal must not darken the rest
  const g=Math.pow(2,-light*1.2),T=new Uint8Array(1025);for(let i=0;i<1025;i++)T[i]=Math.pow(i/1024,g)*255;
  o.width=W;o.height=H;const c=o.getContext('2d'),d=c.createImageData(W,H),u=new Uint32Array(d.data.buffer),k=1024/(R.hi-R.lo);for(let i=0;i<im.length;i++){const v=ok&&!ok[i]?0:T[clamp((im[i]-R.lo)*k,0,1024)|0];u[i]=0xff000000|v<<16|v<<8|v}c.putImageData(d,0,0);return o}
