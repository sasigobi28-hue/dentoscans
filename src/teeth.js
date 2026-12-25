// where each tooth probably is, from the tooth line, the bite and usual tooth widths. A guess: the person can put any tooth right
import {curve} from './pano.js';
const WU=[8.5,6.6,7.6,7,6.8,10.2,9.6,8.8],WL=[5.4,6,6.9,7.1,7.2,11,10.4,10.2];
export const ROWS=[[18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28],[48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38]];
export function guessTeeth(S,arch){
  const C=curve(arch.P,.5),m=arch.P[arch.P.length>>1];let mid=0,b=1e9;C.forEach((p,i)=>{const d=Math.hypot(p[0]-m[0],p[1]-m[1]);if(d<b){b=d;mid=i}});
  const at=(x,y,z)=>{const c=[x/S.cs[0]-.5,y/S.cs[1]-.5,z/S.cs[2]-.5].map(Math.round),q=[0,0,0];for(let a=0;a<3;a++){if(c[a]<0||c[a]>=S.cd[a])return S.lo;const k=S.map[a];q[k.src]=k.flip?S.cd[a]-1-c[a]:c[a]}return S.slices[q[2]][q[1]*S.w+q[0]]};
  // enamel is brighter than bone, so crowns weigh more than roots
  const E=S.hi-S.lo>1500&&S.peak!=null?S.peak+1350:1e9;const H=S.cd[2]*S.cs[2],T=S.thr+(S.hi-S.thr)*.3,N=Math.floor(H),pr=new Float32Array(N);
  for(let z=0;z<N;z++){let n=0,o=0;for(let i=Math.max(0,mid-84);i<Math.min(C.length,mid+84);i+=2)for(const t of[-2,0,2]){n++;const v=at(C[i][0]+C[i][2]*t,C[i][1]+C[i][3]*t,z+.5);if(v>T)o++;if(v>E)o+=2.5}pr[z]=o/(n||1)}
  // the bite: a dim place with teeth or bone well above and well below it, near the height of the tooth line
  const av=(a,b)=>{let s=0;for(let z=a;z<b;z++)s+=pr[z]||0;return s/(b-a)},reach=arch.guess?1e9:16;let oc=arch.z,bs=-1e9;
  for(let z=4;z<N-4;z++){if(Math.abs(z-arch.z)>reach)continue;const u=av(z+2,z+10),d=av(z-9,z-1),v=1.4*Math.min(u,d)+.3*(u+d)-1.1*pr[z]-.004*Math.abs(z-arch.z);if(v>bs){bs=v;oc=z+.5}}
  const out={};
  for(const[row,W,g]of[[ROWS[0],WU,1],[ROWS[1],WL,-1]]){
    const f=C.map(p=>{let s=0;for(const h of[3,4.5,6])for(const t of[-1.5,0,1.5])s+=Math.min(S.hi,at(p[0]+p[2]*t,p[1]+p[3]*t,oc+g*h));return s/9}),so=[...f].sort((a,b)=>a-b),mn=so[so.length*.1|0],mx=so[so.length*.8|0],F=s=>{const v=f[Math.round(mid+s*2)];return v==null?0:Math.max(0,Math.min(1,(v-mn)/(mx-mn||1)))};
    // between two teeth: a narrow dark gap with brighter sides
    const G=s=>(F(s-1.5)+F(s+1.5))/2-Math.min(F(s-.5),F(s),F(s+.5));
    let best={v:-1e9,o:0,k:1};for(let o=-4;o<=4;o+=.5)for(let k=.86;k<1.15;k+=.02){let v=-.55*Math.abs(o)-14*Math.abs(k-1)+G(o);for(const d of[-1,1]){let e=0;for(let i=0;i<7;i++){e+=W[i]*k;v+=G(o+d*e)}}if(v>best.v)best={v,o,k}}
    for(const d of[-1,1]){let e=0;for(let i=0;i<8;i++){const w=W[i]*best.k,s=best.o+d*(e+w/2);e+=w;const p=C[Math.max(0,Math.min(C.length-1,Math.round(mid+s*2)))];out[d<0?row[7-i]:row[8+i]]=[p[0]/S.cs[0]-.5,p[1]/S.cs[1]-.5,(oc+g*9)/S.cs[2]-.5].map((v,a)=>Math.max(0,Math.min(S.cd[a]-1,Math.round(v))))}}}
  return out}
