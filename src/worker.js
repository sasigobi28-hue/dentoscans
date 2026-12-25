import {calm} from './calm.js';
import {Unzip,UnzipInflate,unzipSync,inflateSync} from 'fflate';
import dicomParser from 'dicom-parser';
import {Decoder as JLL} from 'jpeg-lossless-decoder-js';
import ojFactory from '@cornerstonejs/codec-openjpeg/decode';
import ojWasm from '@cornerstonejs/codec-openjpeg/decodewasm';
import clFactory from '@cornerstonejs/codec-charls/decode';
import clWasm from '@cornerstonejs/codec-charls/decodewasm';

const SKIP=/(^|\/)(DICOMDIR|__MACOSX\/.*|\._[^/]*)$|\.(exe|dll|jpe?g|png|bmp|pdf|txt|xml|html?|js|css|ini|inf|stl|ico|msi|db|json|chm|mp4)$/i;
let minB=null,seen=null,files=0,ts0='',only='',lead=false,budget=2e8,used=0,series=new Map(),count=0,lastErr=null,uz=null,mode=null,raw=[],queue=[],oj,cl;
class Bad extends Error{constructor(code){super(code);this.code=code}}

const codec=async(f,wasm)=>f({wasmBinary:Uint8Array.from(atob(wasm),c=>c.charCodeAt(0)),locateFile:p=>p,print(){},printErr(){}});
async function wasmDecode(which,data){
  let dec;
  if(which==='j2k'){oj=oj||await codec(ojFactory,ojWasm);dec=new oj.J2KDecoder()}
  else{cl=cl||await codec(clFactory,clWasm);dec=new cl.JpegLSDecoder()}
  try{
    dec.getEncodedBuffer(data.length).set(data);dec.decode();
    const o=dec.getDecodedBuffer(),i=dec.getFrameInfo(),c=o.slice();
    return i.bitsPerSample>8?(i.isSigned?new Int16Array(c.buffer):new Uint16Array(c.buffer)):(i.isSigned?new Int8Array(c.buffer):c);
  }finally{dec.delete()}
}
function rle(d,n,bytes){
  const v=new DataView(d.buffer,d.byteOffset,d.byteLength),segs=v.getUint32(0,true),out=new Uint8Array(n*bytes);
  for(let s=0;s<Math.min(segs,bytes);s++){
    let p=v.getUint32(4+s*4,true),e=s+1<segs?v.getUint32(8+s*4,true):d.length,o=bytes-1-s,c=0;
    while(p<e&&c<n){const b=v.getInt8(p++);
      if(b>=0)for(let i=0;i<=b&&c<n;i++,c++)out[o+c*bytes]=d[p++];
      else if(b!==-128){const x=d[p++];for(let i=0;i<1-b&&c<n;i++,c++)out[o+c*bytes]=x}}
  }
  return out;
}
const nums=(ds,t)=>{const s=ds&&ds.string(t);if(!s)return null;const a=s.split('\\').map(Number);return a.some(isNaN)?null:a};
const seq=(ds,t,i=0)=>{const e=ds&&ds.elements[t];return e&&e.items&&e.items[i]?e.items[i].dataSet:null};
function text(ds,t){
  const e=ds.elements[t];if(!e||!e.length)return '';
  const b=ds.byteArray.subarray(e.dataOffset,e.dataOffset+e.length),cs=ds.string('x00080005')||'';
  let s;try{s=new TextDecoder(/192/.test(cs)?'utf-8':'windows-1252').decode(b)}catch(_){s=ds.string(t)||''}
  return s.replace(/\0/g,'').trim();
}
function view(b,bits,signed,big){
  if(bits===8)return signed?new Int8Array(b.buffer,b.byteOffset,b.length):b;
  const c=b.slice(0,b.length&~1);
  if(big)for(let i=0;i<c.length;i+=2){const t=c[i];c[i]=c[i+1];c[i+1]=t}
  return signed?new Int16Array(c.buffer):new Uint16Array(c.buffer);
}
function halve(a,w,h){
  const W=w>>1,H=h>>1,o=new Int16Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=2*y*w+2*x;o[y*W+x]=(a[i]+a[i+1]+a[i+w]+a[i+w+1])>>2}
  return o;
}
// a scan too large for this phone is reduced as it is read, not after
function setBin(m){minB=m;for(const s of series.values())if(s.fw===m.cols&&s.fh===m.rows)while(s.bin<m.bin){for(const q of s.slices)q.d=halve(q.d,s.w,s.h);s.w>>=1;s.h>>=1;s.bin*=2}
  used=0;for(const s of series.values())for(const q of s.slices)used+=q.d.byteLength}
function compact(){
  used=0;
  for(const s of series.values()){
    if(s.slices.length>4){for(const q of s.slices)q.d=halve(q.d,s.w,s.h);s.w>>=1;s.h>>=1;s.bin*=2}
    for(const q of s.slices)used+=q.d.byteLength;
  }
}
async function addDicom(bytes){
  if(bytes.length<140)return;
  if(bytes[0]===0x50&&bytes[1]===0x4b&&bytes[2]===3){ // a ZIP inside the ZIP, or among chosen files
    if(bytes[6]&1){lastErr='password';return}
    let z;try{z=unzipSync(bytes,{filter:f=>!SKIP.test(f.name)&&!f.name.endsWith('/')})}catch(e){lastErr='zip';return}
    for(const k in z){const b=z[k];delete z[k];await addDicom(b)}return}
  files++;
  const magic=String.fromCharCode(...bytes.subarray(128,132))==='DICM',bare=!magic&&bytes[0]===8&&bytes[1]===0&&bytes[3]===0;
  if(!magic&&!bare)return;
  let ds;try{ds=dicomParser.parseDicom(bytes,bare?{TransferSyntaxUID:/[A-Z]/.test(String.fromCharCode(bytes[4]))&&/[A-Z]/.test(String.fromCharCode(bytes[5]))?'1.2.840.10008.1.2.1':'1.2.840.10008.1.2'}:undefined)}catch(e){lastErr='corrupt';return}
  const px=ds.elements.x7fe00010,rows=ds.uint16('x00280010'),cols=ds.uint16('x00280011');
  if(!px||!rows||!cols||(ds.uint16('x00280002')||1)!==1)return;
  if(lead){lead=false;only=ds.string('x0020000d')||''}
  if(only&&ds.string('x0020000d')!==only)return; // same visit only, never another patient's scan
  const ts=(ds.string('x00020010')||(bare&&/[A-Z]/.test(String.fromCharCode(bytes[4]))?'1.2.840.10008.1.2.1':'1.2.840.10008.1.2')).trim(),bits=ds.uint16('x00280100'),stored=ds.uint16('x00280101')||bits;
  const signed=ds.uint16('x00280103')===1,frames=Math.max(1,parseInt(ds.string('x00280008')||'1',10)||1);
  if(bits!==8&&bits!==16){lastErr='format';return}
  const shared=seq(ds,'x52009229'),sm=seq(shared,'x00289110'),so=seq(shared,'x00209116'),sv=seq(shared,'x00289145');
  ts0=ts;
  const uid=(ds.string('x0020000e')||'?')+'|'+rows+'x'+cols;
  let s=series.get(uid);
  const f0=seq(ds,'x52009230',0);
  if(!s){
    const ps=nums(ds,'x00280030')||nums(sm,'x00280030')||nums(seq(f0,'x00289110'),'x00280030')||nums(ds,'x00181164');
    s={key:uid,fw:cols,fh:rows,study:ds.string('x0020000d')||'',w:cols,h:rows,bin:1,slices:[],ps,iop:nums(ds,'x00200037')||nums(so,'x00200037')||nums(seq(f0,'x00209116'),'x00200037'),
      thick:(nums(ds,'x00180088')||nums(ds,'x00180050')||nums(sm,'x00180050')||[0])[0],
      off:0,inv:(ds.string('x00280004')||'').trim()==='MONOCHROME1',mod:(ds.string('x00080060')||'').trim(),
      desc:text(ds,'x0008103e'),wc:(nums(ds,'x00281050')||[null])[0],ww:(nums(ds,'x00281051')||[null])[0],
      meta:{age:(ds.string('x00101010')||'').trim(),sex:(ds.string('x00100040')||'').trim(),born:(ds.string('x00100030')||'').trim(),name:text(ds,'x00100010').replace(/\^+/g,' ').trim(),id:text(ds,'x00100020'),date:(ds.string('x00080020')||'').trim(),maker:text(ds,'x00080070'),model:text(ds,'x00081090')}};
    if(minB&&minB.cols===cols&&minB.rows===rows)for(;s.bin<minB.bin;s.bin*=2){s.w>>=1;s.h>>=1}
    series.set(uid,s);
  }
  seen={study:s.study,rows,cols,frames};
  const n=rows*cols,gfov=nums(ds,'x3004000c');
  const sl=(nums(ds,'x00281053')||nums(sv,'x00281053')||[1])[0]||1,ic=(nums(ds,'x00281052')||nums(sv,'x00281052')||[0])[0];
  const hi=(signed?2**(stored-1):2**stored)*sl+ic;
  if(!s.slices.length&&hi>32768)s.off=Math.round(ic+32768);
  for(let f=0;f<frames;f++){
    let p;
    try{
      if(px.encapsulatedPixelData){
        let d;const fr=px.fragments;
        if(frames===1)d=dicomParser.readEncapsulatedPixelDataFromFragments(ds,px,0,fr.length);
        else if(px.basicOffsetTable.length)d=dicomParser.readEncapsulatedImageFrame(ds,px,f);
        else if(fr.length===frames)d=dicomParser.readEncapsulatedPixelDataFromFragments(ds,px,f,1);
        else d=dicomParser.readEncapsulatedImageFrame(ds,px,f,dicomParser.createJPEGBasicOffsetTable(ds,px));
        if(/\.4\.(57|70)$/.test(ts)){const c=d.slice(),o=new JLL().decode(c.buffer,0,c.length,bits>>3);p=bits===8?new Uint8Array(o.buffer,o.byteOffset,n):signed?new Int16Array(o.buffer,o.byteOffset,n):new Uint16Array(o.buffer,o.byteOffset,n)}
        else if(/\.4\.(80|81)$/.test(ts))p=await wasmDecode('jls',d);
        else if(/\.4\.(90|91)$/.test(ts))p=await wasmDecode('j2k',d);
        else if(ts==='1.2.840.10008.1.2.5')p=view(rle(d,n,bits>>3),bits,signed,false);
        else throw new Bad('format');
        if(signed&&p instanceof Uint16Array)p=new Int16Array(p.buffer,p.byteOffset,p.length);
      }else{const z=n*(bits>>3),o=px.dataOffset+f*z;p=view(bytes.subarray(o,o+z),bits,signed,ts==='1.2.840.10008.1.2.2')}
      if(p.length<n)throw new Bad('corrupt');
    }catch(e){lastErr=e.code||'corrupt';return}
    let d=new Int16Array(n);const add=ic-s.off;
    if(sl===1&&Number.isInteger(add)){for(let i=0;i<n;i++){const v=p[i]+add;d[i]=v<-32768?-32768:v>32767?32767:v}}
    else for(let i=0;i<n;i++){const v=Math.round(p[i]*sl+add);d[i]=v<-32768?-32768:v>32767?32767:v}
    let w=cols,h=rows;for(let b=1;b<s.bin;b*=2){d=halve(d,w,h);w>>=1;h>>=1}
    const pf=seq(ds,'x52009230',f);
    let ipp=nums(seq(pf,'x00209113'),'x00200032')||nums(ds,'x00200032'),along=0;
    if(frames>1&&!pf)along=gfov&&gfov.length===frames?gfov[f]:f*(s.thick||1);
    s.slices.push({d,ipp,along,no:frames>1?f:parseInt(ds.string('x00200013')||count,10)||0});
    used+=d.byteLength;count++;
    if(used>budget)compact();
    if(count%8===0)postMessage({t:'count',count});
  }
}
function finish(s){
  const three=s.slices.length>=8;let known=!!s.iop,iop=s.iop||[1,0,0,0,1,0],warn=[];
  const n=[iop[1]*iop[5]-iop[2]*iop[4],iop[2]*iop[3]-iop[0]*iop[5],iop[0]*iop[4]-iop[1]*iop[3]];
  const hasPos=s.slices.every(q=>q.ipp);
  for(const q of s.slices)q.pos=hasPos?q.ipp[0]*n[0]+q.ipp[1]*n[1]+q.ipp[2]*n[2]+q.along:(q.along||q.no*(s.thick||1));
  s.slices.sort((a,b)=>a.pos-b.pos||a.no-b.no);
  // some exports repeat one position on every slice: fall back to the slice number
  if(three&&hasPos&&new Set(s.slices.map(q=>q.pos.toFixed(3))).size<s.slices.length/2){for(const q of s.slices)q.pos=q.no*(s.thick||1);s.slices.sort((a,b)=>a.pos-b.pos);s.warnPos=true}
  if(three&&hasPos)s.slices=s.slices.filter((q,i,a)=>!i||q.pos-a[i-1].pos>1e-4);
  if(!hasPos)known=false;
  let dz=s.thick||1;
  if(three){
    const g=s.slices.slice(1).map((q,i)=>q.pos-s.slices[i].pos).sort((a,b)=>a-b);
    dz=g[g.length>>1]||dz;if(g[g.length-1]>dz*1.5)warn.push('gap');
  }
  const ps=s.ps&&s.ps[0]>0&&s.ps[1]>0?s.ps:null;if(!ps)warn.push('nospacing');
  let bz=1;
  if(three&&s.bin>1&&ps)while(bz<s.bin&&dz*bz*1.5<ps[0]*s.bin){
    const o=[];for(let i=0;i+1<s.slices.length;i+=2){const a=s.slices[i].d,b=s.slices[i+1].d;for(let j=0;j<a.length;j++)a[j]=(a[j]+b[j])>>1;o.push(s.slices[i])}
    s.slices=o;bz*=2;
  }
  const dims=[s.w,s.h,s.slices.length],sp=[(ps?ps[1]:1)*s.bin,(ps?ps[0]:1)*s.bin,dz*bz];
  // map patient axes (x to Left, y to Posterior, z to Superior) onto stored axes
  const dirs=[iop.slice(0,3),iop.slice(3,6),n],map=[];
  if(three){const free=new Set([0,1,2]);
    for(let r=0;r<3;r++){let best=[-1];for(let a=0;a<3;a++)if(!map[a])for(const j of free){const v=Math.abs(dirs[j][a]);if(v>best[0])best=[v,a,j]}
      map[best[1]]={src:best[2],flip:dirs[best[2]][best[1]]<0};free.delete(best[2])}
  }else map.push({src:0,flip:false},{src:1,flip:false},{src:2,flip:false});
  // histogram
  const H=new Float64Array(65536),D=s.slices,ks=Math.max(1,D.length>>6),ps2=D.length<8?1:5;let tot=0;
  for(let k=0;k<D.length;k+=ks){const a=D[k].d;for(let i=0;i<a.length;i+=ps2){H[a[i]+32768]++;tot++}}
  const pct=p=>{let c=0;for(let i=0;i<65536;i++){c+=H[i];if(c>=p*tot)return i-32768}return 32767};
  const otsu=(a,b)=>{const N=256,st=(b-a)/N||1,h=new Float64Array(N);let w=0,m=0;
    for(let v=a;v<b;v++){const q=Math.min(N-1,((v-a)/st)|0);h[q]+=H[v+32768]}
    for(let i=0;i<N;i++){w+=h[i];m+=i*h[i]}let w0=0,m0=0,bs=-1,bi=0;
    for(let i=0;i<N;i++){w0+=h[i];m0+=i*h[i];const w1=w-w0;if(!w0||!w1)continue;const d=m0/w0-(m-m0)/w1,v=w0*w1*d*d;if(v>bs){bs=v;bi=i}}
    return Math.round(a+(bi+1)*st)};
  // four classes: air, soft tissue, bone, enamel/metal
  const cuts=(a,b)=>{const N=128,st=(b-a)/N,P=[0],M=[0];for(let i=0;i<N;i++){let w=0;const e=Math.min(65535,Math.round(a+(i+1)*st)+32768);for(let v=Math.round(a+i*st)+32768;v<e;v++)w+=H[v];P.push(P[i]+w);M.push(M[i]+w*i)}
    const q=(i,j)=>{const w=P[j]-P[i],m=M[j]-M[i];return w?m*m/w:0};let bs=-1,r=[0,0,0];
    for(let i=1;i<N-2;i++)for(let j=i+1;j<N-1;j++){const h=q(0,i)+q(i,j);for(let k=j+1;k<N;k++){const v=h+q(j,k)+q(k,N);if(v>bs){bs=v;r=[i,j,k]}}}
    return r.map(i=>Math.round(a+i*st))};
  const lo=pct(.01),top=pct(.9997),t1=otsu(lo,top),cu=three&&top-lo>256?cuts(lo,top):[t1,t1,t1],soft=cu[0],thr=cu[1];
  const out={study:s.study,w:s.w,h:s.h,dims,sp,map,three,known,warn,bin:s.bin,lo,hi:Math.max(top,lo+1),soft,thr,off:s.off,inv:s.inv,spacing:!!ps,
    wc:s.wc,ww:s.ww,meta:s.meta,desc:s.desc,mod:s.mod,slices:D.map(q=>q.d)};
  if(three){ // 8-bit copy for the 3D view
    const cd=[0,1,2].map(a=>dims[map[a].src]),cs=[0,1,2].map(a=>sp[map[a].src]),st=Math.max(1,...cd.map(d=>d/288));
    const td=cd.map(d=>Math.max(1,Math.floor(d/st))),t=new Uint8Array(td[0]*td[1]*td[2]),k=255/(out.hi-lo),m=out.slices;
    const idx=[0,1,2].map(a=>{const r=[];for(let i=0;i<td[a];i++){const p=[.25,.75].map(o=>{const c=Math.min(cd[a]-1,Math.floor((i+o)*cd[a]/td[a]));return map[a].flip?cd[a]-1-c:c});r.push(p)}return r});
    // each axis adds either to the place inside a slice or to the slice number
    const add=[0,1,2].map(a=>{const w=map[a].src===0?1:map[a].src===1?s.w:0,at=new Int32Array(2*td[a]),sl=new Int32Array(2*td[a]);idx[a].forEach((p,i)=>{for(const c of[0,1]){at[2*i+c]=p[c]*w;sl[2*i+c]=w?0:p[c]}});return{at,sl}});
    const[X,Y,Z]=add,flat=map[2].src===2,kk=k/8,base=lo*k;let o=0;
    for(let z=0;z<td[2];z++)for(let y=0;y<td[1];y++){
      if(flat){const A=m[Z.sl[2*z]],B=m[Z.sl[2*z+1]],y0=Y.at[2*y],y1=Y.at[2*y+1],xa=X.at;for(let x=0,e=2*td[0];x<e;x+=2){const a=xa[x],b=xa[x+1],v=(A[y0+a]+A[y0+b]+A[y1+a]+A[y1+b]+B[y0+a]+B[y0+b]+B[y1+a]+B[y1+b])*kk-base;t[o++]=v<0?0:v>255?255:v}}
      else for(let x=0;x<td[0];x++){let sum=0;for(let c=0;c<8;c++){const i=2*x+(c&1),j=2*y+(c>>1&1),l=2*z+(c>>2);sum+=m[X.sl[i]+Y.sl[j]+Z.sl[l]][X.at[i]+Y.at[j]+Z.at[l]]}const v=sum*kk-base;t[o++]=v<0?0:v>255?255:v}
    }
    calm(t,td,out);
    out.tex=t;out.td=td;out.size=cd.map((d,a)=>d*cs[a]);
  }
  return out;
}
function onfile(f){
  const skip=f.name.endsWith('/')||SKIP.test(f.name);let buf=null,parts=[],at=0;
  f.ondata=(e,d,fin)=>{
    if(e){if(!skip)lastErr='zip';return}
    if(skip)return;
    if(!buf&&f.originalSize>0&&f.originalSize<2**31)buf=new Uint8Array(f.originalSize);
    if(buf&&at+d.length<=buf.length)buf.set(d,at);else parts.push(d);
    at+=d.length;
    if(fin){let b=buf;if(!b||parts.length){b=new Uint8Array(at);let o=0;for(const p of parts){b.set(p,o);o+=p.length}}parts=[];buf=null;queue.push(b)}
  };
  try{f.start()}catch(e){if(!skip)lastErr='zip'}
}
function build(list){
    let all=list.filter(s=>s.slices.length);series=null;
    // some exports give every slice its own series: join the ones that belong together
    const g=new Map();for(const s of all)if(s.slices.length<8){const k=[s.study,s.w*s.bin,s.h*s.bin,s.iop,s.ps].join('|');g.has(k)?g.get(k).push(s):g.set(k,[s])}
    for(const a of g.values())if(a.length>=8&&a.every(s=>s.slices.every(q=>q.ipp))){const b=Math.max(...a.map(s=>s.bin)),m=a[0];
      for(const s of a){while(s.bin<b){for(const q of s.slices)q.d=halve(q.d,s.w,s.h);s.w>>=1;s.h>>=1;s.bin*=2}if(s!==m)for(const q of s.slices){if(s.off!==m.off)for(let i=0;i<q.d.length;i++)q.d[i]+=s.off-m.off;m.slices.push(q)}}
      all=all.filter(s=>s===m||!a.includes(s))}
    if(!all.length)throw new Bad(lastErr||'nodicom');
    postMessage({t:'building'});
    all.sort((a,b)=>b.slices.length-a.slices.length||b.w*b.h-a.w*a.h);
    const out=all.map(finish),tr=[];for(const o of out){for(const q of o.slices)tr.push(q.buffer);if(o.tex)tr.push(o.tex.buffer)}
    for(const o of out)o.read={files,slices:count,ts:ts0,err:lastErr};
    if(lastErr)out[0].warn.push('partial');
    postMessage({t:'done',series:out},tr);
}
// slices decoded by several workers come back together here
function merge(parts){
  const M=new Map();files=count=0;
  for(const p of parts){files+=p.files;count+=p.count;lastErr=lastErr||p.err;ts0=p.ts||ts0;
    for(const s of p.series){const m=M.get(s.key);if(!m){M.set(s.key,s);continue}
      for(const x of[m,s]){const o=x===m?s:m;while(x.bin<o.bin){for(const q of x.slices)q.d=halve(q.d,x.w,x.h);x.w>>=1;x.h>>=1;x.bin*=2}}
      for(const q of s.slices){if(s.off!==m.off)for(let i=0;i<q.d.length;i++)q.d[i]+=s.off-m.off;m.slices.push(q)}}}
  build([...M.values()]);
}
async function inflate(d,size){
  if(typeof DecompressionStream!=='undefined')try{return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}catch(e){}
  return inflateSync(d,size?{out:new Uint8Array(size)}:undefined);
}
async function chunk(d,last){
  if(mode===null&&d.length){
    if(d[0]===0x50&&d[1]===0x4b){mode='zip';if(d[2]===3&&d[6]&1)throw new Bad('password');uz=new Unzip(onfile);uz.register(UnzipInflate)}
    else if(d[0]===0x52&&d[1]===0x61&&d[2]===0x72||d[0]===0x37&&d[1]===0x7a)throw new Bad('rar');
    else mode='dcm';
  }
  if(mode==='zip'){try{uz.push(d,last)}catch(e){if(!last||!count&&!queue.length)throw new Bad('zip')}}
  else if(mode==='dcm')raw.push(d);
  while(queue.length)await addDicom(queue.shift());
  if(last){
    if(mode==='dcm'){let n=0;for(const r of raw)n+=r.length;const b=new Uint8Array(n);n=0;for(const r of raw){b.set(r,n);n+=r.length}raw=[];await addDicom(b)}
    build([...series.values()]);
  }
}
scope.onmessage=async e=>{
  const m=e.data;
  try{if(m.t==='start'){budget=m.budget;only=m.study||'';lead=!!m.lead}else if(m.t==='file'){const c=count;seen=null;let d=m.d;if(m.zip){try{d=await inflate(d,m.size)}catch(e){d=null;lastErr='zip'}}if(d)await addDicom(d);postMessage({t:'ack',n:count-c,mem:used,seen})}
    else if(m.t==='study')only=m.study;else if(m.t==='bin')setBin(m);else if(m.t==='compact')compact();
    else if(m.t==='part'){const L=[...series.values()],tr=[];for(const s of L)for(const q of s.slices)tr.push(q.d.buffer);postMessage({t:'part',p:{series:L,files,count,err:lastErr,ts:ts0}},tr);series=new Map()}
    else if(m.t==='merge'){lastErr=m.err||null;merge(m.parts)}else{await chunk(m.d,m.last);postMessage({t:'ack'})}}
  catch(x){postMessage({t:'error',code:x.code||'memory',detail:String(x&&x.message)})}
};

postMessage({t:'hi'});
