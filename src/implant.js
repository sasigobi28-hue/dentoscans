// cross cuts through the tooth line, and simple implant shapes on them. For looking and explaining only.
// Places are in mm along the patient's own axes, as in pano.js
import {walk} from './pano.js';
export const LEN=[6,8,10,11.5,13,15],DIA=[3.3,3.75,4.2,4.5,5,6],HALFW=14;
// the picture straight across the line at one place, 0.6 mm thick
export function section(S,c,z0,z1){
  const{A,K,B,K0}=walk(S),sl=S.slices,[cx,cy,cz]=S.cs,st=Math.max(.12,Math.min(cx,cy,cz)),W=Math.round(2*HALFW/st),H=Math.max(2,Math.round((z1-z0)/st)),v=new Float32Array(W*H).fill(S.lo),n=new Float32Array(W*H),mx=S.cd[0]-1,my=S.cd[1]-1,mz=S.cd[2]-1;
  for(const o of[-.3,0,.3])for(let i=0;i<W;i++){const d=(i+.5)*st-HALFW,x=(c[0]+c[2]*d+c[3]*o)/cx-.5,y=(c[1]+c[3]*d-c[2]*o)/cy-.5;if(x<0||y<0||x>=mx||y>=my)continue;
    const X=x|0,Y=y|0,f=x-X,g=y-Y,a=(1-f)*(1-g),b=f*(1-g),e=(1-f)*g,h=f*g,q0=X*A[0]+Y*A[1]+B,k0=X*K[0]+Y*K[1]+K0;
    const at=z=>{const q=q0+z*A[2],k=k0+z*K[2];return sl[k][q]*a+sl[k+K[0]][q+A[0]]*b+sl[k+K[1]][q+A[1]]*e+sl[k+K[0]+K[1]][q+A[0]+A[1]]*h};
    for(let r=0;r<H;r++){const z=(z1-(r+.5)*st)/cz-.5;if(z<0||z>=mz)continue;const Z=z|0,t=z-Z,j=r*W+i,w=at(Z)*(1-t)+at(Z+1)*t;v[j]=n[j]?v[j]+w:w;n[j]++}}
  for(let j=0;j<v.length;j++)if(n[j]>1)v[j]/=n[j];return{v,W,H,st}}
const seg=(p,q,a,b)=>{ // closest way between two pieces of line
  const d=[0,1,2].map(i=>q[i]-p[i]),e=[0,1,2].map(i=>b[i]-a[i]),r=[0,1,2].map(i=>p[i]-a[i]),D=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],A=D(d,d)||1e-9,E=D(e,e)||1e-9,F=D(e,r),C=D(d,r),B=D(d,e),m=A*E-B*B,cl=v=>v<0?0:v>1?1:v;let s=m>1e-9?cl((B*F-C*E)/m):0,t=cl((B*s+F)/E);s=cl((B*t-C)/A);
  return Math.hypot(...[0,1,2].map(i=>p[i]+d[i]*s-a[i]-e[i]*t))};
export const tip=m=>m.p.map((v,i)=>v+m.d[i]*m.len);
// from the side of the implant to the marked nerve line
export function toNerve(m,lines){let b=Infinity;const q=tip(m);for(const L of lines)for(let i=0;i<L.length;i++)b=Math.min(b,seg(m.p,q,L[i],L[Math.min(i+1,L.length-1)]));return b===Infinity?null:Math.max(0,b-m.dia/2)}
