// the 3D copy: grain is smoothed away while edges stay, and the bone level is set clear of the soft tissue
export function calm(t,td,out){const lo=out.lo,k=255/(out.hi-lo);
  const[X,Y,Z]=td,XY=X*Y,b=new Uint8Array(t.length),line=new Uint8Array(Math.max(X,Y,Z)+2);
  const blur=(src,dst,n,st,m,so,q,sp)=>{for(let j=0;j<q;j++)for(let i=0;i<m;i++){let p=j*sp+i*so,a=src[p],c=a;for(let l=0;l<n;l++,p+=st){const e=l+1<n?src[p+st]:c;line[l]=(a+2*c+e+2)>>2;a=c;c=e}p=j*sp+i*so;for(let l=0;l<n;l++,p+=st)dst[p]=line[l]}};
  blur(t,b,X,1,Y,X,Z,XY);blur(b,b,Y,X,X,1,Z,XY);blur(b,b,Z,XY,XY,1,1,0);
  // grain, measured where the scan is even
  const G=new Float64Array(256);let n=0;for(let i=7;i<t.length;i+=13)if(b[i]>8&&b[i]<200){G[Math.abs(t[i]-b[i])]++;n++}let c=0,md=0;while(md<255&&(c+=G[md])<n/2)md++;const sd=Math.max(1,md*1.48),L=new Float32Array(256);if(out.grain==null)out.grain=Math.min(1,Math.max(0,(sd-2)/5));
  for(let i=0;i<256;i++){const x=Math.min(1,Math.max(0,(i/sd-2.6)/2.2));L[i]=x*x*(3-2*x)}
  if(sd>1.5)for(let i=0;i<t.length;i++){const d=t[i]-b[i];t[i]=b[i]+d*L[d<0?-d:d]}
  if(sd>5){blur(t,b,X,1,Y,X,Z,XY);blur(b,b,Y,X,X,1,Z,XY);blur(b,b,Z,XY,XY,1,1,0);blur(b,b,X,1,Y,X,Z,XY);blur(b,b,Y,X,X,1,Z,XY);blur(b,b,Z,XY,XY,1,1,0);for(let i=0;i<t.length;i++){const d=t[i]-b[i];t[i]=b[i]+d*L[d<0?-d:d]}}
  // the soft tissue is the highest hill above air
  const H=new Float64Array(256);for(let i=3;i<t.length;i+=5)H[t[i]]++;const S=i=>(H[i-2]||0)+(H[i-1]||0)+H[i]+(H[i+1]||0)+(H[i+2]||0),a0=Math.max(6,Math.min(200,(out.soft-lo)*k*.6));let pk=a0|0;for(let i=a0|0;i<Math.min(215,(out.thr-lo)*k+40);i++)if(S(i)>S(pk))pk=i;
  out.peak=lo+pk/k;let r=pk;while(r<250&&S(r)>S(pk)*.32)r++;const wide=(r-pk)/1.51,hu=k*(out.hi-lo>1500?300:0),need=pk+Math.max(3.4*wide,hu,6),now=(out.thr-lo)*k;
  if(now<need)out.thr=Math.round(lo+Math.min(need,200)/k)}
