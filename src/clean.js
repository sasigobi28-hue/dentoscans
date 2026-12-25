// the look of a single slice: grain is evened out only between like greys, then edges get a little of their crispness back
export function noise(S){const d=[],Z=S.slices.length,w=S.w,h=S.h;for(const f of[.35,.5,.65]){const a=S.slices[Math.floor(Z*f)];for(let i=0;i<6000;i++){const x=Math.floor(w*(.25+.5*((i*.7548776662)%1))),y=Math.floor(h*(.25+.5*((i*.5698402910)%1))),q=y*w+x,v=a[q],m=(a[q-2]+a[q+2]+a[q-2*w]+a[q+2*w])/4;if(v>S.lo+(S.hi-S.lo)*.04)d.push(Math.abs(v-m))}}
  if(d.length<200)return 0;d.sort((a,b)=>a-b);return d[d.length>>1]*1.48/1.118}
const T=new Float32Array(257);for(let i=0;i<256;i++)T[i]=Math.exp(-((i/255*4)**2)/2);
let A=new Float32Array(0),B=A;
export function clean(v,W,H,sd,quick){
  const n=W*H;if(A.length<n){A=new Float32Array(n);B=new Float32Array(n)}
  const pass=(s,o,e,k)=>{const f=255/(4*k),d=[-e-e*W,-e*W,e-e*W,-e,e,e*W-e,e*W,e*W+e],u=[.7,1,.7,1,1,.7,1,.7];o.set(s.subarray(0,n));
    for(let y=e;y<H-e;y++)for(let i=y*W+e,z=y*W+W-e;i<z;i++){const c=s[i];let a=c*1.5,b=1.5;for(let j=0;j<8;j++){const q=s[i+d[j]];let t=(q-c)*f;t=t<0?-t:t;if(t<255){const g=T[t|0]*u[j];a+=q*g;b+=g}}o[i]=a/b}};
  pass(v,A,1,sd*2.3);if(quick)B.set(A.subarray(0,n));else{pass(A,B,2,sd*1.7);pass(B,A,3,sd*1);B.set(A.subarray(0,n))}
  const lim=sd*.22;for(let i=0;i<n;i++)v[i]=B[i]+(v[i]-B[i])*.24; // a part of the scan's own texture stays
  for(let y=1;y<H-1;y++)for(let i=y*W+1,z=y*W+W-1;i<z;i++){const c=B[i];let d=c-(2*c+B[i-1]+B[i+1]+B[i-W]+B[i+W])/6;d=d>lim?d-lim:d<-lim?d+lim:0;v[i]+=d*1.5}
  return v}
