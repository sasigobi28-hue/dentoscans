// the panoramic and side pictures: a screen of its own over the four views
import {section,LEN,DIA,HALFW,tip,toNerve} from './implant.js';
import {findArch,plainArch,curve,panoramic,side,tone,UP,DOWN} from './pano.js';
export const XN={pan:'Panoramic view',ceph:'Ceph view',imp:'Implant view'};
export const NOTE={pan:'Computer-made from the CBCT scan. Not an OPG X-ray. For viewing only, not for diagnosis or measurement.',ceph:'Computer-made from the CBCT scan. Not a cephalometric X-ray. For viewing only, not for diagnosis or tracing.',imp:'For viewing and explaining only. Not for surgical planning. Plan every implant in approved implant software.'};
const $=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v,COL='#45e6f0';
export function makeXV(h){ // h: what the viewer lends (scan, slice pictures, saving, screen turning)
  let on=null,A=null,keep={},R={},key={},drag=-1,raf=0,calm=0,I={s:null,sel:-1,cz:null,nv:false,len:10,dia:4.2,up:false},sc={},light={pan:0,ceph:0},z={k:1,x:0,y:0};const pic={pan:document.createElement('canvas'),ceph:document.createElement('canvas')};
  const el=$('#xv'),xa=$('#xa'),xp=$('#xp'),ca=xa.querySelector('canvas'),cp=xp.querySelector('canvas');
  const ready=()=>{const S=h.S();if(!A){A=keep.P&&keep.P.length>2?{P:keep.P.map(p=>[...p]),z:keep.z}:findArch(S);if(!A){A=plainArch(S);A.guess=true}A.thick=keep.thick||12;const H=S.cd[2]*S.cs[2];A.z=clamp(A.z,0,H)}return A};
  const make=(k,quick)=>{if(k==='imp')k='pan';const S=h.S(),a=k==='pan'?ready():null,id=[h.id(),k,quick,a&&JSON.stringify([a.P,a.z,a.thick])].join('|');if(key[k]!==id){const old=R[k];R[k]=k==='pan'?panoramic(S,a.P,a.z,a.thick,quick):side(S,quick);if(quick&&old&&old.lo!=null){R[k].lo=old.lo;R[k].hi=old.hi}key[k]=id;R[k].l=null}
    if(R[k].l!==light[k]){tone(R[k],light[k],pic[k]);R[k].l=light[k]}return pic[k]};
  const size=(cv,e)=>{const d=Math.min(devicePixelRatio||1,3),w=e.clientWidth,H=e.clientHeight;if(cv.width!==(w*d|0)||cv.height!==(H*d|0)){cv.width=w*d|0;cv.height=H*d|0}const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.fillStyle='#000';c.fillRect(0,0,w,H);c.imageSmoothingQuality='high';return[c,w,H]};
  // the slice with the line on it, facing the way of the other pictures
  const fit=()=>{const S=h.S(),w=xa.clientWidth,H=xa.clientHeight-8,W=S.cd[0]*S.cs[0],D=S.cd[1]*S.cs[1],s=Math.min(w/W,H/D);return{s,x:(w-W*s)/2,y:4+(H-D*s)/2,W,D}};
  function drawAx(){const S=h.S(),a=ready(),[c]=size(ca,xa),g=fit(),imp=on==='imp',lv=clamp(Math.round(a.z/S.cs[2]-.5),0,S.cd[2]-1);c.drawImage(h.slice(lv),g.x,g.y,g.W*g.s,g.D*g.s);
    if(imp)paintArch(c,g);else{
    const C=curve(a.P,1),off=d=>{c.beginPath();C.forEach((p,i)=>{const x=g.x+(p[0]+p[2]*d)*g.s,y=g.y+(p[1]+p[3]*d)*g.s;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()};
    c.strokeStyle=COL;c.lineWidth=1;c.globalAlpha=.5;off(a.thick/2);off(-a.thick/2);c.globalAlpha=1;c.lineWidth=2;off(0);
    a.P.forEach((p,i)=>{c.beginPath();c.arc(g.x+p[0]*g.s,g.y+p[1]*g.s,i===drag?8:5,0,7);c.fillStyle='#06383e';c.fill();c.stroke()})}
    if(S.known){c.fillStyle='#f4fbfa';c.font='600 12px Dento,sans-serif';c.textBaseline='middle';c.textAlign='left';c.fillText('R',6,xa.clientHeight/2);c.textAlign='right';c.fillText('L',xa.clientWidth-6,xa.clientHeight/2)}
    $('#xl').value=a.z/(S.cd[2]*S.cs[2])*1000}
  // ---- implants ----
  const xc=$('#xc'),cc=xc.querySelector('canvas'),imps=()=>keep.imps||(keep.imps=[]),line=()=>{const a=ready(),id=JSON.stringify(a.P);if(sc.id!==id){sc.id=id;sc.C=curve(a.P,.25);sc.key=''}return sc.C},
    at=()=>{const C=line();if(I.s==null){I.s=Math.round(C.length*.3);I.cz=null}I.s=clamp(I.s,0,C.length-1);return C[I.s|0]},near=p=>{const C=line();let b=1e9,k=0;C.forEach((q,i)=>{const d=(q[0]-p[0])**2+(q[1]-p[1])**2;if(d<b){b=d;k=i}});return k},
    bite=()=>{const b=h.bite();return b==null?ready().z:b},view_=()=>{const S=h.S(),H=S.cd[2]*S.cs[2];if(I.cz==null){const b=sc.b,B=bite();let t=B+(I.up?14:-15);if(!I.up&&b&&b.low.end!=null)t=clamp(b.low.end+(sc.mm||34)/2-3,B-27,B-9);I.cz=sc.last!=null&&Math.abs(sc.last-t)<12?sc.last+(t-sc.last)*.5:t}sc.last=I.cz;I.cz=clamp(I.cz,0,H);return I.cz},
    // where the jaw begins and ends in this cut, seen from the bite
    jaws=(o,Zt)=>{const T=h.S().thr,B=bite(),row=z=>{const r=Math.round((Zt-z)/o.st-.5);if(r<0||r>=o.H)return[0,0];let n=0,m=0;for(let i=0;i<o.W;i++){const t=(i+.5)*o.st-HALFW;if(Math.abs(t)<10&&o.v[r*o.W+i]>T){n++;m+=t}}return[n*o.st,n?m/n:0]},
      go=g=>{let top=null,end=null,gap=0;for(let d=1;d<48;d+=.5){const[w]=row(B+g*d);if(top==null){if(w>2.5&&row(B+g*(d+1))[0]>2.5)top=d}else if(w<1){gap+=.5;if(gap>=3)break}else{gap=0;end=d}}if(top==null)return{top:null,end:null,t:0};let n=0,m=0;for(let d=top+1;d<top+9;d++){const q=row(B+g*d);if(q[0]){n++;m+=q[1]}}return{top:B+g*top,end:end==null?null:B+g*end,t:n?clamp(m/n,-8,8):0}};return{low:go(-1),up:go(1)}},
    flat=(p,c)=>[(p[0]-c[0])*c[2]+(p[1]-c[1])*c[3],(p[0]-c[0])*c[3]-(p[1]-c[1])*c[2]],nerves=()=>{const cs=h.S().cs;return h.nerves().map(q=>q.pts.map(v=>v.map((n,a)=>(n+.5)*cs[a])))},
    info=m=>{const d=toNerve(m,nerves());return`${m.len} × ${m.dia} mm`+(d==null||d>15?'':` · nerve ${d.toFixed(1)} mm`)};
  const shape=(c,m,X,Y,ang,s,on)=>{const r=m.dia/2*s,L=m.len*s;c.save();c.translate(X,Y);c.rotate(ang);c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.lineTo(r*.96,L*.55);c.quadraticCurveTo(r*.86,L*.93,r*.42,L);c.lineTo(-r*.42,L);c.quadraticCurveTo(-r*.86,L*.93,-r*.96,L*.55);c.closePath();c.fillStyle=on?'rgba(150,240,240,.34)':'rgba(214,226,232,.30)';c.fill();c.strokeStyle=on?'#7ff6f2':'#e8f1f3';c.lineWidth=on?2:1.4;c.stroke();
    c.lineWidth=1;c.globalAlpha=.55;c.beginPath();for(let y=L*.12;y<L*.9;y+=Math.max(3,1.1*s)){const q=r*(y>L*.55?1-.35*((y/L-.55)/.45)**2:.97);c.moveTo(-q,y);c.lineTo(q,y+Math.min(2.5,.35*s))}c.stroke();c.globalAlpha=.7;c.setLineDash([4,3]);c.beginPath();c.moveTo(0,-r);c.lineTo(0,L+r);c.stroke();c.restore()};
  // the cross cut: cheek to tongue, 10 mm marks at the side
  function paintSec(c,w,H,big){const S=h.S(),q=at(),k=[h.id(),I.s|0,h.look()].join('|');const Zt=S.cd[2]*S.cs[2];
    if(sc.key!==k){sc.key=k;const o=section(S,q,0,Zt);h.tidy(o.v,o.W,o.H);sc.o=sc.o||document.createElement('canvas');sc.o.width=o.W;sc.o.height=o.H;const d=sc.o.getContext('2d'),im=d.createImageData(o.W,o.H);h.grey(o.v,new Uint32Array(im.data.buffer));d.putImageData(im,0,0);sc.b=jaws(o,Zt)}
    const s=Math.max(w/(2*HALFW),H/Math.min(34,Zt));if(!big)sc.mm=H/s;const z=view_(),X=t=>w/2+t*s,Y=v=>H/2-(v-z)*s;c.fillStyle='#000';c.fillRect(0,0,w,H);c.imageSmoothingQuality='high';c.drawImage(sc.o,X(-HALFW),Y(Zt),2*HALFW*s,Zt*s);
    if(S.spacing){c.strokeStyle='#dcebea';c.fillStyle='#dcebea';c.lineWidth=1;c.globalAlpha=.8;const y0=Math.ceil((H-8)/s);c.beginPath();for(let i=0;i*s<H-46;i++){const y=H-24-i*s;c.moveTo(w-1,y);c.lineTo(w-(i%10?4:9),y)}c.stroke();c.font=`600 ${big?22:10}px Dento,sans-serif`;c.textAlign='right';c.textBaseline='middle';c.globalAlpha=1;const lx=w-(big?18:12),ly=H-24-10*s,lw=c.measureText('10 mm').width,lh=big?15:8;c.fillStyle='rgba(3,28,32,.82)';c.beginPath();c.roundRect(lx-lw-5,ly-lh,lw+9,2*lh,lh);c.fill();c.fillStyle='#fff';c.fillText('10 mm',lx,ly+.5)}
    // the line runs so that its inner side is on the right
    c.font=`600 ${big?24:11}px Dento,sans-serif`;c.textBaseline='middle';c.fillStyle='#ffd34d';c.shadowColor='#000';c.shadowBlur=5;c.textAlign='left';c.fillText('Cheek',big?14:8,big?34:36);c.textAlign='right';c.fillText(I.up?'Palate':'Tongue',w-(big?14:10),big?34:36);c.shadowBlur=0;
    // where the nerve line passes through this cut
    c.fillStyle='#ff8a3c';for(const L of nerves())for(let i=0;i<L.length;i++){const a=flat(L[i],q),b=L[i+1]&&flat(L[i+1],q);if(b&&a[1]*b[1]<=0&&a[1]!==b[1]){const t=a[1]/(a[1]-b[1]),u=a[0]+(b[0]-a[0])*t,v=L[i][2]+(L[i+1][2]-L[i][2])*t;if(Math.abs(u)<HALFW){c.beginPath();c.arc(X(u),Y(v),1.1*s,0,7);c.globalAlpha=.85;c.fill();c.globalAlpha=1}}else if(Math.abs(a[1])<.4){c.beginPath();c.arc(X(a[0]),Y(L[i][2]),1.1*s,0,7);c.fill()}}
    sc.fit={s,z,w,H};const L=[];imps().forEach((m,i)=>{const a=flat(m.p,q);if(Math.abs(a[1])>m.dia/2+.4)return;const e=flat(tip(m),q),ang=Math.atan2(X(a[0])-X(e[0]),Y(tip(m)[2])-Y(m.p[2]));shape(c,m,X(a[0]),Y(m.p[2]),ang,s,i===I.sel);L.push([i,m]);
      if(i===I.sel&&!big){const T=tip(m),hx=X(flat(T,q)[0])+(X(e[0])-X(a[0]))/(m.len*s)*20,hy=Y(T[2])+(Y(T[2])-Y(m.p[2]))/(m.len*s)*20;c.beginPath();c.arc(hx,hy,8,0,7);c.fillStyle='rgba(6,56,62,.85)';c.fill();c.strokeStyle='#7ff6f2';c.lineWidth=2;c.stroke();sc.turn=[hx,hy]}});
    const px=big?24:11.5;c.font=`600 ${px}px Dento,sans-serif`;c.textAlign='center';c.textBaseline='bottom';c.fillStyle='#fff';c.shadowColor='#000';c.shadowBlur=5;L.forEach(([i,m],j)=>c.fillText(`${i+1}: ${info(m)}`,w/2,H-6-(L.length-1-j)*px*1.3));c.shadowBlur=0}
  // the arch from above, with the cut and a circle for every implant
  function paintArch(c,g,big){const a=ready(),q=at(),P=p=>[g.x+p[0]*g.s,g.y+p[1]*g.s],C=line(),u=big?2:1;c.strokeStyle=COL;c.lineWidth=2*u;c.beginPath();C.forEach((p,i)=>i?c.lineTo(...P(p)):c.moveTo(...P(p)));c.stroke();
    c.strokeStyle='#ffd34d';c.lineWidth=2*u;c.beginPath();c.moveTo(...P([q[0]-q[2]*HALFW,q[1]-q[3]*HALFW]));c.lineTo(...P([q[0]+q[2]*HALFW,q[1]+q[3]*HALFW]));c.stroke();
    imps().forEach((m,i)=>{const t=clamp((a.z-m.p[2])/(m.d[2]*m.len||1),0,1),o=P([0,1].map(k=>m.p[k]+m.d[k]*m.len*t)),r=Math.max(m.dia/2*g.s,3);c.beginPath();c.arc(...o,r,0,7);c.fillStyle='rgba(150,240,240,.35)';c.fill();c.strokeStyle=i===I.sel?'#7ff6f2':'#fff';c.lineWidth=1.6*u;c.stroke();c.fillStyle='#fff';c.font=`650 ${big?24:11}px Dento,sans-serif`;c.textAlign='center';c.textBaseline='middle';c.shadowColor='#000';c.shadowBlur=4;c.fillText(i+1,o[0],o[1]-r-(big?18:9));c.shadowBlur=0})}
  // on the panoramic picture: the cut as a line, implants in place
  function paintPan(c,x0,y0,W,T,big){const r=R.pan,C=line(),L=C.length,a=ready(),S=h.S(),top=clamp(Math.round((a.z+UP)/S.cs[2]),1,S.cd[2]-1)*S.cs[2],Y=z=>y0+(top-z)/r.mh*T,X=i=>x0+i/(L-1)*W,s=T/r.mh;
    c.strokeStyle='#ffd34d';c.lineWidth=big?3:1.5;c.globalAlpha=.9;c.beginPath();c.moveTo(X(I.s),y0);c.lineTo(X(I.s),y0+T);c.stroke();c.globalAlpha=1;sc.pan={x0,W,L,s,Y,X};
    c.strokeStyle='#ff8a3c';c.lineWidth=big?5:2.5;c.lineCap=c.lineJoin='round';for(const N of nerves()){c.beginPath();N.map(p=>[X(near(p)),Y(p[2])]).forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()}c.lineCap='butt';
    imps().forEach((m,i)=>{const k=near(m.p),e=tip(m);shape(c,m,X(k),Y(m.p[2]),Math.atan2(X(k)-X(near(e)),Y(e[2])-Y(m.p[2])),s,i===I.sel)})}
  function letters(c,k,w,H,px){const S=h.S();if(!S.known)return;c.font=`600 ${px}px Dento,sans-serif`;c.fillStyle='#f4fbfa';c.shadowColor='#000';c.shadowBlur=px/3;c.textBaseline='middle';c.textAlign='center';const t=k!=='ceph'?['R','L']:['P','A'];c.fillText(t[0],px*1.1,H/2);c.fillText(t[1],w-px*1.1,H/2);c.shadowBlur=0}
  function drawPic(quick){const k=on,o=make(k,quick),r=R[k==='imp'?'pan':k],[c,w,H]=size(cp,xp),s=Math.min(w/r.mw,H/r.mh)*z.k,W=r.mw*s,T=r.mh*s;const lx=Math.max(0,(W-w)/2),ly=Math.max(0,(T-H)/2);z.x=clamp(z.x,-lx,lx);z.y=clamp(z.y,-ly,ly);c.drawImage(o,(w-W)/2+z.x,(H-T)/2+z.y,W,T);if(k==='imp')paintPan(c,(w-W)/2+z.x,(H-T)/2+z.y,W,T);letters(c,k,w,H,13)}
  function draw(quick){if(!on||!h.S()||raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!on||!h.S())return;if(on!=='ceph')drawAx();drawPic(quick);if(on==='imp'){const[c,w,H]=size(cc,xc);paintSec(c,w,H)}h.fill();if(quick){clearTimeout(calm);calm=setTimeout(()=>draw(false),220)}})}
  function ui(){document.body.classList.toggle('xn',!!on);el.hidden=!on;if(!on)return;const imp=on==='imp';xa.hidden=on==='ceph';xc.hidden=!imp;el.classList.toggle('imp',imp);xa.querySelector('b').textContent=imp?'Arch':'Tooth line';document.querySelectorAll('#c4 .im').forEach(b=>b.hidden=!imp);$('#xn').textContent=NOTE[on];xp.querySelector('b').textContent=imp?'Panoramic':XN[on];document.querySelectorAll('#c4 [data-x]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.x===on));$('#xauto').hidden=on==='ceph';$('#bxt').hidden=on!=='pan';$('#xb').value=light[imp?'pan':on]*100;if(imp)sizes();if(on==='pan'){$('#xt').value=ready().thick;$('#xtl').textContent=A.thick+' mm'}}
  const save=()=>{keep={v:3,P:A.P,z:A.z,thick:A.thick,imps:keep.imps||[]};h.touch()};
  const cap=v=>v+' mm';function sizes(){const m=imps()[I.sel];if(m){I.len=m.len;I.dia=m.dia}$('#il span').textContent=cap(I.len);$('#iw span').textContent=cap(I.dia);$('#ij span').textContent=I.up?'Upper':'Lower';$('#inv').setAttribute('aria-pressed',I.nv);$('#idl').disabled=!m;
    for(const[id,v]of[['#pop-il',I.len],['#pop-iw',I.dia]])document.querySelectorAll(id+' button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.z===v))}
  const place=(m,t,z,ang,up)=>{const q=at(),sn=Math.sin(ang),cs_=Math.cos(ang)*(up?1:-1);m.p=[q[0]+q[2]*t,q[1]+q[3]*t,z];m.d=[q[2]*sn,q[3]*sn,cs_]},lean=m=>{const q=at();return[flat(m.p,q)[0],m.p[2],Math.atan2(m.d[0]*q[2]+m.d[1]*q[3],Math.abs(m.d[2])),m.d[2]>0]};
  const jump=i=>{I.sel=i;const m=imps()[i];if(m){I.s=near(m.p);I.up=m.d[2]>0;I.cz=m.p[2]+m.d[2]*m.len/2}sizes();draw()};
  const fresh_guess=()=>ready().guess;
  const api={get on(){return on},get arch(){return A},line:()=>ready(),state:()=>keep.P||imps().length?keep:null,
    reset(){on=null;A=null;keep={};I={s:null,sel:-1,cz:null,nv:false,len:10,dia:4.2,up:false};sc.id=sc.key='';R={};key={};light={pan:0,ceph:0};ui()},
    get imps(){return keep.imps||[]},addImp(){$('#ia').click()},
    restore(q){if(q&&(q.P||q.imps)){const S=h.S(),H=S.cd[2]*S.cs[2];if((q.v||0)<3&&H>95)q={thick:q.thick,imps:q.imps};keep=q;A=null;if(on){ui();draw()}}},
    open(k){on=k;z={k:1,x:0,y:0};const fresh=k!=='ceph'&&!A;I.nv=false;ui();h.layout();if(k==='imp'&&!fresh_guess()&&!imps().length)h.toast('Tap a place on the arch, then tap Add');if(fresh&&ready().guess)h.toast('The teeth could not be found. Drag the points onto the tooth line.')},
    close(){if(on){on=null;ui()}},draw,
    // the whole picture at its own size, for saving
    picture(k,w){if(k==='imp'){const o=make('pan',false),r=R.pan,T=Math.round(w*r.mh/r.mw),q=(w-16)/2,cv=document.createElement('canvas');cv.width=w;cv.height=T+16+q;const c=cv.getContext('2d'),S=h.S(),a=ready();c.fillStyle='#000';c.fillRect(0,0,w,cv.height);c.imageSmoothingQuality='high';c.drawImage(o,0,0,w,T);paintPan(c,0,0,w,T,true);letters(c,k,w,T,30);
        const sub=(x,f)=>{c.save();c.translate(x,T+16);c.beginPath();c.rect(0,0,q,q);c.clip();f();c.restore()},W=S.cd[0]*S.cs[0],D=S.cd[1]*S.cs[1],s=Math.min(q/W,q/D),g={s,x:(q-W*s)/2,y:(q-D*s)/2};sub(0,()=>{c.drawImage(h.slice(clamp(Math.round(a.z/S.cs[2]-.5),0,S.cd[2]-1)),g.x,g.y,W*s,D*s);paintArch(c,g,true)});sub(q+16,()=>paintSec(c,q,q,true));return cv}
      const o=make(k,false),r=R[k],H=Math.round(w*r.mh/r.mw),cv=document.createElement('canvas');cv.width=w;cv.height=H;const c=cv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,w,H);c.imageSmoothingQuality='high';c.drawImage(o,0,0,w,H);letters(c,k,w,H,30);return cv},
    ratio(k){make(k,false);return R[k].mh/R[k].mw}};
  // drag a point of the line
  const slide=(e)=>{const g=fit(),p=h.loc(e,xa);I.s=near([(p[0]-g.x)/g.s,(p[1]-g.y)/g.s]);I.sel=imps().findIndex(m=>Math.abs(near(m.p)-I.s)<8);if(I.sel<0)I.cz=null;sizes();draw()};
  xa.addEventListener('pointerdown',e=>{if(e.target.closest('input'))return;if(on==='imp'){xa.setPointerCapture(e.pointerId);xa.cut=true;slide(e);return}const g=fit(),p=h.loc(e,xa);let b=34;drag=-1;ready().P.forEach((q,i)=>{const d=Math.hypot(g.x+q[0]*g.s-p[0],g.y+q[1]*g.s-p[1]);if(d<b){b=d;drag=i}});if(drag>=0){xa.setPointerCapture(e.pointerId);xa.from=[p[0]-g.x-A.P[drag][0]*g.s,p[1]-g.y-A.P[drag][1]*g.s];draw(true)}});
  xa.addEventListener('pointermove',e=>{if(xa.cut)return slide(e);if(drag<0)return;const g=fit(),p=h.loc(e,xa);A.P[drag]=[clamp((p[0]-xa.from[0]-g.x)/g.s,0,g.W),clamp((p[1]-xa.from[1]-g.y)/g.s,0,g.D)];draw(true)});
  for(const t of['pointerup','pointercancel'])xa.addEventListener(t,()=>{xa.cut=false;if(drag<0)return;drag=-1;save();draw(true)});
  // the cross cut: drag an implant, turn it by its ring, pull the background up or down
  let G=null;const mm=p=>{const f=sc.fit;return[(p[0]-f.w/2)/f.s,f.z+(f.H/2-p[1])/f.s]};
  xc.addEventListener('pointerdown',e=>{if(e.target.closest('button')||!sc.fit||G)return;xc.setPointerCapture(e.pointerId);const p=h.loc(e,xc),v=mm(p),q=at();G={p,from:p,cz:I.cz,t:e.timeStamp};if(I.nv)return;
    const m=imps()[I.sel];if(m&&sc.turn&&Math.abs(flat(m.p,q)[1])<m.dia/2+.4&&Math.hypot(sc.turn[0]-p[0],sc.turn[1]-p[1])<24){G.how='turn';return}
    let b=1e9,k=-1;imps().forEach((n,i)=>{const a=flat(n.p,q);if(Math.abs(a[1])>n.dia/2+.4)return;const e_=flat(tip(n),q),T=tip(n)[2];for(let f=0;f<=1;f+=.1){const d=Math.hypot(a[0]+(e_[0]-a[0])*f-v[0],n.p[2]+(T-n.p[2])*f-v[1]);if(d<b){b=d;k=i}}});
    if(k>=0&&b<Math.max(imps()[k].dia/2+1,14/sc.fit.s)){I.sel=k;sizes();const n=lean(imps()[k]);G.how='move';G.n=n;G.v=v;draw()}});
  xc.addEventListener('pointermove',e=>{if(!G)return;const p=h.loc(e,xc),m=imps()[I.sel];if(G.how==='move'){const v=mm(p);place(m,G.n[0]+v[0]-G.v[0],G.n[1]+v[1]-G.v[1],G.n[2],G.n[3]);draw()}
    else if(G.how==='turn'){const v=mm(p),n=lean(m),a=clamp(Math.atan2(v[0]-n[0],Math.abs(v[1]-n[1])),-.9,.9);place(m,n[0],n[1],a,n[3]);draw()}
    else{if(Math.abs(p[1]-G.from[1])>6)G.how='pull';if(G.how==='pull'){I.cz=G.cz+(p[1]-G.from[1])/sc.fit.s;draw()}}G.p=p});
  for(const t of['pointerup','pointercancel'])xc.addEventListener(t,e=>{if(!G)return;const g=G;G=null;if(g.how==='move'||g.how==='turn')save();else if(!g.how&&t==='pointerup'&&I.nv){const v=mm(g.p),q=at(),cs=h.S().cs,C=line(),S=h.S();h.nerveAt([q[0]+q[2]*v[0],q[1]+q[3]*v[0],v[1]].map((n,a)=>clamp(n/cs[a]-.5,0,S.cd[a]-1)),p=>near(p.map((n,a)=>(n+.5)*cs[a])),C.length/2);I.sel=imps()[I.sel]?I.sel:-1;draw()}});
  xc.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();I.s=clamp((I.s||0)+(e.deltaY>0?2:-2),0,line().length-1);if(I.sel<0)I.cz=null;draw()},{passive:false});
  $('#ia').onclick=()=>{const S=h.S(),m={len:I.len,dia:I.dia};view_();const B=bite(),b=sc.b&&sc.b[I.up?'up':'low'],on=b&&b.top!=null&&Math.abs(b.top-B)<30;place(m,on?b.t:0,clamp(I.up?Math.max(B+9,on?b.top:0):Math.min(B-9,on?b.top:1e9),0,S.cd[2]*S.cs[2]),0,I.up);imps().push(m);jump(imps().length-1);save();if(imps().length===1)h.toast('Implant added. Drag it into place, turn it by the ring.')};
  $('#idl').onclick=()=>{if(I.sel>=0){imps().splice(I.sel,1);I.sel=-1;save();sizes();draw()}};$('#ij').onclick=()=>{I.up=!I.up;I.cz=null;I.sel=-1;sizes();draw()};
  $('#inv').onclick=()=>{I.nv=!I.nv;sizes();if(I.nv)h.toast('Tap the nerve canal in the section. Move along the arch and tap again.')};
  for(const[id,L,k]of[['#pop-il',LEN,'len'],['#pop-iw',DIA,'dia']])for(const v of L){const b=document.createElement('button');b.textContent=cap(v);b.dataset.z=v;b.onclick=()=>{I[k]=v;const m=imps()[I.sel];h.pop(null);if(m){m[k]=v;save();sizes();draw()}else $('#ia').click()};$(id).append(b)}
  // move and enlarge the picture
  const pts=new Map();const mid=()=>{const v=[...pts.values()],a=v[0],b=v[1]||a;return{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.hypot(a[0]-b[0],a[1]-b[1])||1}};let last=null,tap=0;
  const zoom=(f,x,y,dx,dy)=>{const n=clamp(z.k*f,1,8),r=n/z.k,cx=x-xp.clientWidth/2,cy=y-xp.clientHeight/2;z={k:n,x:cx-(cx-z.x)*r+dx,y:cy-(cy-z.y)*r+dy};draw(false)};
  xp.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;xp.setPointerCapture(e.pointerId);if(on==='imp'&&sc.pan&&!pts.size){const p=h.loc(e,xp),i=imps().findIndex(m=>{const k=sc.pan;return Math.abs(k.X(near(m.p))-p[0])<Math.max(14,m.dia/2*k.s)&&p[1]>Math.min(k.Y(m.p[2]),k.Y(tip(m)[2]))-8&&p[1]<Math.max(k.Y(m.p[2]),k.Y(tip(m)[2]))+8});if(i>=0)jump(i);xp.cut={imp:i,off:i>=0?near(imps()[i].p)-(p[0]-sc.pan.x0)/sc.pan.W*(sc.pan.L-1):0}}else xp.cut=null;pts.set(e.pointerId,h.loc(e,xp));last=mid();if(pts.size===1){if(e.timeStamp-tap<320){z.k>1?z={k:1,x:0,y:0}:zoom(2.5,last.x,last.y,0,0);tap=0;draw(false)}else tap=e.timeStamp}});
  xp.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,h.loc(e,xp));const m=mid();if(Math.hypot(m.x-last.x,m.y-last.y)>3)tap=0;if(xp.cut&&pts.size===1){const c=xp.cut,k=sc.pan,i=clamp((m.x-k.x0)/k.W*(k.L-1)+c.off,0,k.L-1),n=c.imp>=0&&imps()[c.imp],l=n&&lean(n);I.s=i;if(n){place(n,...l);c.did=true}else{I.sel=imps().findIndex(m=>Math.abs(near(m.p)-I.s)<8);if(I.sel<0)I.cz=null;sizes()}last=m;draw();return}zoom(pts.size>1?m.d/last.d:1,m.x,m.y,m.x-last.x,m.y-last.y);last=m});
  for(const t of['pointerup','pointercancel'])xp.addEventListener(t,e=>{if(xp.cut){if(xp.cut.did)save();else if(xp.cut.imp<0&&tap&&sc.pan){I.s=clamp((h.loc(e,xp)[0]-sc.pan.x0)/sc.pan.W*(sc.pan.L-1),0,sc.pan.L-1);if(I.sel<0)I.cz=null;draw()}xp.cut=null}pts.delete(e.pointerId);if(pts.size)last=mid()});
  xp.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const p=h.loc(e,xp);zoom(Math.exp(-e.deltaY*.002),p[0],p[1],0,0)},{passive:false});
  $('#xl').oninput=e=>{const S=h.S();const a=ready();a.z=e.target.value/1000*S.cd[2]*S.cs[2];a.moved=true;draw(true)};$('#xl').onchange=save;
  $('#xt').oninput=e=>{ready().thick=+e.target.value;$('#xtl').textContent=A.thick+' mm';draw(true)};$('#xt').onchange=save;
  $('#xb').oninput=e=>{light[on==='imp'?'pan':on]=e.target.value/100;draw(false)};
  $('#xauto').onclick=()=>{const S=h.S(),z=A&&A.moved?A.z:null,a=z!=null&&findArch(S,z);keep={thick:A&&A.thick,imps:keep.imps};A=null;if(a){a.thick=keep.thick||12;A=a}else ready();sc.id='';h.toast(A.guess?'The teeth could not be found. Drag the points onto the tooth line.':'Line placed on the teeth');save();ui();draw()};
  document.querySelectorAll('#c4 [data-x]').forEach(b=>b.onclick=()=>api.open(b.dataset.x));
  $('#xd').onclick=()=>h.save(on);
  return api}
