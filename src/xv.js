// the panoramic and side pictures: a screen of its own over the four views
import {unroll} from './fx.js';
import {findArch,plainArch,curve,panoramic,side,tone,UP,DOWN} from './pano.js';
export const XN={pan:'Panoramic view',ceph:'Ceph view'};
export const NOTE={pan:'Computer-made from the CBCT scan. Not an OPG X-ray. For viewing only, not for diagnosis or measurement.',ceph:'Computer-made from the CBCT scan. Not a cephalometric X-ray. For viewing only, not for diagnosis or tracing.'};
const $=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v,COL='#45e6f0';
export function makeXV(h){ // h: what the viewer lends (scan, slice pictures, saving, screen turning)
  let on=null,A=null,keep={},R={},key={},drag=-1,raf=0,calm=0,light={pan:0,ceph:0},z={k:1,x:0,y:0};const pic={pan:document.createElement('canvas'),ceph:document.createElement('canvas')};
  const el=$('#xv'),xa=$('#xa'),xp=$('#xp'),ca=xa.querySelector('canvas'),cp=xp.querySelector('canvas');
  const ready=()=>{const S=h.S();if(!A){A=keep.P&&keep.P.length>2?{P:keep.P.map(p=>[...p]),z:keep.z}:findArch(S);if(!A){A=plainArch(S);A.guess=true}A.thick=keep.thick||12;const H=S.cd[2]*S.cs[2];A.z=clamp(A.z,0,H)}return A};
  const make=(k,quick)=>{const S=h.S(),a=k==='pan'?ready():null,id=[h.id(),k,quick,a&&JSON.stringify([a.P,a.z,a.thick])].join('|');if(key[k]!==id){const old=R[k];R[k]=k==='pan'?panoramic(S,a.P,a.z,a.thick,quick):side(S,quick);if(quick&&old&&old.lo!=null){R[k].lo=old.lo;R[k].hi=old.hi}key[k]=id;R[k].l=null}
    if(R[k].l!==light[k]){tone(R[k],light[k],pic[k]);R[k].l=light[k]}return pic[k]};
  const size=(cv,e)=>{const d=Math.min(devicePixelRatio||1,3),w=e.clientWidth,H=e.clientHeight;if(cv.width!==(w*d|0)||cv.height!==(H*d|0)){cv.width=w*d|0;cv.height=H*d|0}const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.fillStyle='#000';c.fillRect(0,0,w,H);c.imageSmoothingQuality='high';return[c,w,H]};
  // the slice with the line on it, facing the way of the other pictures
  const fit=()=>{const S=h.S(),w=xa.clientWidth,H=xa.clientHeight-8,W=S.cd[0]*S.cs[0],D=S.cd[1]*S.cs[1],s=Math.min(w/W,H/D);return{s,x:(w-W*s)/2,y:4+(H-D*s)/2,W,D}};
  function drawAx(){const S=h.S(),a=ready(),[c]=size(ca,xa),g=fit(),lv=clamp(Math.round(a.z/S.cs[2]-.5),0,S.cd[2]-1);c.drawImage(h.slice(lv),g.x,g.y,g.W*g.s,g.D*g.s);
    const C=curve(a.P,1),off=d=>{c.beginPath();C.forEach((p,i)=>{const x=g.x+(p[0]+p[2]*d)*g.s,y=g.y+(p[1]+p[3]*d)*g.s;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()};
    c.strokeStyle=COL;c.lineWidth=1;c.globalAlpha=.5;off(a.thick/2);off(-a.thick/2);c.globalAlpha=1;c.lineWidth=2;off(0);
    a.P.forEach((p,i)=>{c.beginPath();c.arc(g.x+p[0]*g.s,g.y+p[1]*g.s,i===drag?8:5,0,7);c.fillStyle='#06383e';c.fill();c.stroke()})
    if(S.known){c.fillStyle='#f4fbfa';c.font='600 12px Dento,sans-serif';c.textBaseline='middle';c.textAlign='left';c.fillText('R',6,xa.clientHeight/2);c.textAlign='right';c.fillText('L',xa.clientWidth-6,xa.clientHeight/2)}
    $('#xl').value=a.z/(S.cd[2]*S.cs[2])*1000}
  function letters(c,k,w,H,px){const S=h.S();if(!S.known)return;c.font=`600 ${px}px Dento,sans-serif`;c.fillStyle='#f4fbfa';c.shadowColor='#000';c.shadowBlur=px/3;c.textBaseline='middle';c.textAlign='center';const t=k!=='ceph'?['R','L']:['P','A'];c.fillText(t[0],px*1.1,H/2);c.fillText(t[1],w-px*1.1,H/2);c.shadowBlur=0}
  function drawPic(quick){const k=on,o=make(k,quick),r=R[k],[c,w,H]=size(cp,xp),s=Math.min(w/r.mw,H/r.mh)*z.k,W=r.mw*s,T=r.mh*s;const lx=Math.max(0,(W-w)/2),ly=Math.max(0,(T-H)/2);z.x=clamp(z.x,-lx,lx);z.y=clamp(z.y,-ly,ly);c.drawImage(o,(w-W)/2+z.x,(H-T)/2+z.y,W,T);letters(c,k,w,H,13)}
  function draw(quick){if(!on||!h.S()||raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!on||!h.S())return;if(on!=='ceph')drawAx();drawPic(quick);h.fill();if(quick){clearTimeout(calm);calm=setTimeout(()=>draw(false),220)}})}
  function ui(){document.body.classList.toggle('xn',!!on);el.hidden=!on;if(!on)return;xa.hidden=on==='ceph';$('#xn').textContent=NOTE[on];xp.querySelector('b').textContent=XN[on];document.querySelectorAll('#c4 [data-x]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.x===on));$('#xauto').hidden=on==='ceph';$('#bxt').hidden=on!=='pan';$('#xb').value=light[on]*100;if(on==='pan'){$('#xt').value=ready().thick;$('#xtl').textContent=A.thick+' mm'}}
  const save=()=>{keep={v:3,P:A.P,z:A.z,thick:A.thick};h.touch()};
  const api={get on(){return on},get arch(){return A},line:()=>ready(),state:()=>keep.P?keep:null,
    reset(){on=null;A=null;keep={};R={};key={};light={pan:0,ceph:0};ui()},
    restore(q){if(q&&q.P){const S=h.S(),H=S.cd[2]*S.cs[2];if((q.v||0)<3&&H>95)q={thick:q.thick};keep={v:q.v,P:q.P,z:q.z,thick:q.thick};A=null;if(on){ui();draw()}}},
    open(k){on=k;z={k:1,x:0,y:0};const fresh=k!=='ceph'&&!A;ui();h.layout();unroll(cp,xp);if(fresh&&ready().guess)h.toast('The teeth could not be found. Drag the points onto the tooth line.')},
    close(){if(on){on=null;ui()}},draw,
    // the whole picture at its own size, for saving
    picture(k,w){const o=make(k,false),r=R[k],H=Math.round(w*r.mh/r.mw),cv=document.createElement('canvas');cv.width=w;cv.height=H;const c=cv.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,w,H);c.imageSmoothingQuality='high';c.drawImage(o,0,0,w,H);letters(c,k,w,H,30);return cv},
    ratio(k){make(k,false);return R[k].mh/R[k].mw}};
  // drag a point of the line
  xa.addEventListener('pointerdown',e=>{if(e.target.closest('input'))return;const g=fit(),p=h.loc(e,xa);let b=34;drag=-1;ready().P.forEach((q,i)=>{const d=Math.hypot(g.x+q[0]*g.s-p[0],g.y+q[1]*g.s-p[1]);if(d<b){b=d;drag=i}});if(drag>=0){xa.setPointerCapture(e.pointerId);xa.from=[p[0]-g.x-A.P[drag][0]*g.s,p[1]-g.y-A.P[drag][1]*g.s];draw(true)}});
  xa.addEventListener('pointermove',e=>{if(drag<0)return;const g=fit(),p=h.loc(e,xa);A.P[drag]=[clamp((p[0]-xa.from[0]-g.x)/g.s,0,g.W),clamp((p[1]-xa.from[1]-g.y)/g.s,0,g.D)];draw(true)});
  for(const t of['pointerup','pointercancel'])xa.addEventListener(t,()=>{if(drag<0)return;drag=-1;save();draw(true)});
  // move and enlarge the picture
  const pts=new Map();const mid=()=>{const v=[...pts.values()],a=v[0],b=v[1]||a;return{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.hypot(a[0]-b[0],a[1]-b[1])||1}};let last=null,tap=0;
  const zoom=(f,x,y,dx,dy)=>{const n=clamp(z.k*f,1,8),r=n/z.k,cx=x-xp.clientWidth/2,cy=y-xp.clientHeight/2;z={k:n,x:cx-(cx-z.x)*r+dx,y:cy-(cy-z.y)*r+dy};draw(false)};
  xp.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;xp.setPointerCapture(e.pointerId);pts.set(e.pointerId,h.loc(e,xp));last=mid();if(pts.size===1){if(e.timeStamp-tap<320){z.k>1?z={k:1,x:0,y:0}:zoom(2.5,last.x,last.y,0,0);tap=0;draw(false)}else tap=e.timeStamp}});
  xp.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,h.loc(e,xp));const m=mid();if(Math.hypot(m.x-last.x,m.y-last.y)>3)tap=0;zoom(pts.size>1?m.d/last.d:1,m.x,m.y,m.x-last.x,m.y-last.y);last=m});
  for(const t of['pointerup','pointercancel'])xp.addEventListener(t,e=>{pts.delete(e.pointerId);if(pts.size)last=mid()});
  xp.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const p=h.loc(e,xp);zoom(Math.exp(-e.deltaY*.002),p[0],p[1],0,0)},{passive:false});
  $('#xl').oninput=e=>{const S=h.S();const a=ready();a.z=e.target.value/1000*S.cd[2]*S.cs[2];a.moved=true;draw(true)};$('#xl').onchange=save;
  $('#xt').oninput=e=>{ready().thick=+e.target.value;$('#xtl').textContent=A.thick+' mm';draw(true)};$('#xt').onchange=save;
  $('#xb').oninput=e=>{light[on]=e.target.value/100;draw(false)};
  $('#xauto').onclick=()=>{const S=h.S(),z=A&&A.moved?A.z:null,a=z!=null&&findArch(S,z);keep={thick:A&&A.thick};A=null;if(a){a.thick=keep.thick||12;A=a}else ready();h.toast(A.guess?'The teeth could not be found. Drag the points onto the tooth line.':'Line placed on the teeth');save();ui();draw()};
  document.querySelectorAll('#c4 [data-x]').forEach(b=>b.onclick=()=>api.open(b.dataset.x));
  $('#xd').onclick=()=>h.save(on);
  return api}
