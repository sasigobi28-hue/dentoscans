// the moving parts: the logo that draws and fills itself, the opening, the small tooth of the PIN page, pictures that fly.
// Nothing here holds up the work: every piece runs over the page and lets touches through
import MAP from '../brand/tooth.png';
import {play} from './snd.js';import {node} from './pin.js';import {Worker_} from './rig.js';import PEN from '../brand/pen.txt';
const $=q=>document.querySelector(q),clamp=(v,a,b)=>v<a?a:v>b?b:v,W=360,H=394,wait=ms=>new Promise(r=>setTimeout(r,ms));
export const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// the settings can switch off what moves inside a scan; the way in and out always moves
let inner=true;export const setInner=v=>inner=v,quiet=()=>!inner||still();
export const buzz=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const EO='cubic-bezier(.22,.9,.24,1)',BO='cubic-bezier(.3,1.5,.5,1)';
export const run=(e,k,o)=>{if(!e||!e.animate)return Promise.resolve();const a=e.animate(k,{duration:400,easing:EO,fill:'both',...o});return a.finished.catch(()=>{})};
// ---- the contour tooth
let M=null;const map=new Promise(ok=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);M=x.getImageData(0,0,W,H).data;ok()};i.onerror=()=>ok();i.src=MAP});
export const ready=()=>map;
// draw: how much of the lines is there, level: how full it is, light: a gleam over all of it
export class Tooth{
  constructor(cv,ink=[217,238,236]){this.cv=cv;cv.width=W;cv.height=H;this.x=cv.getContext('2d');this.im=this.x.createImageData(W,H);this.ink=ink}
  paint({draw=1,level=0,t=0,light=0,scan=-1,dim=1}={}){if(!M)return;const d=this.im.data,[r,g,b]=this.ink,top=H*(1-level),wave=level>0&&level<1?5:0,pen=draw>=1?9:draw;
    for(let y=0,p=0;y<H;y++){const near=scan<0?0:Math.max(0,1-Math.abs(y-scan*H)/16),gone=scan>=0&&y>scan*H?.35:1;for(let x=0;x<W;x++,p+=4){const F=M[p+2];let L=M[p];if(!F&&!L){d[p+3]=0;continue}
      let a=0,R=r,G=g,B=b;if(L){const q=pen-M[p+1]/255;if(q<=0)L=0;else if(q<.05){const k=1-q/.05;R+=(255-R)*k;G+=(255-G)*k;B+=(255-B)*k}a=L*dim*gone}
      if(level>0&&F){const s=y-top-wave*Math.sin(x*.035+t*4)-wave*.6*Math.sin(x*.071-t*5.3);if(s>0){const k=Math.min(1,s/26),c=.5+.28*(1-k);const o=F*c;const k2=L?a/255:0;const lr=69+60*(1-k),lg=214+30*(1-k),lb=212+34*(1-k);a=Math.max(o,L?255:0);if(!L){R=lr;G=lg;B=lb}else{R=lr+(255-lr)*Math.max(k2,.6);G=lg+(255-lg)*Math.max(k2,.6);B=lb+(255-lb)*Math.max(k2,.6)}}}
      if(near&&(L||F)){a=Math.max(a,(L?255:120)*near);R+=(190-R)*near*.5;G+=(255-G)*near;B+=(250-B)*near}
      if(light){a=Math.min(255,a+(F||L)*light*.55);R+=(255-R)*light;G+=(255-G)*light;B+=(255-B)*light}
      d[p]=R;d[p+1]=G;d[p+2]=B;d[p+3]=a}}this.x.putImageData(this.im,0,0)}
  // play for ms; f gives what to paint at 0..1
  play(ms,f){return new Promise(ok=>{const t0=performance.now();let last=0;const s=n=>{const k=clamp((n-t0)/ms,0,1);if(n-last>15||k===1){last=n;this.paint(f(k,(n-t0)/1000))}k<1&&!this.off?requestAnimationFrame(s):ok()};requestAnimationFrame(s)})}
}
const io=k=>k<.5?2*k*k:1-(-2*k+2)**2/2,tick=()=>{const d=document.createElement('div');d.className='tick';d.innerHTML='<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21"/><path d="M14 25l7 7 13-15"/></svg>';return d};
const cv=()=>document.createElement('canvas');
// ---- opening the page: the lines draw the tooth, T D S opens into the name, the two halves of the line meet
export async function intro(){const o=$('#intro');if(!o)return;const end=()=>o.remove();if(still()||document.body.dataset.s!=='home'){end();return}
  try{await Promise.race([Promise.all([map,document.fonts?document.fonts.load('400 24px W'):0]),wait(2500)]);if(!M){end();return}
    const lg=$('#hero .logo').getBoundingClientRect(),wm=$('#hero .wm'),wr=wm.getBoundingClientRect(),tg=$('#hero .tg'),tr=tg.getBoundingClientRect();if(!lg.height||!wr.width){end();return}
    const c=cv();Object.assign(c.style,{left:lg.left+'px',top:lg.top+'px',width:lg.height*W/H+'px',height:lg.height+'px',marginLeft:(lg.width-lg.height*W/H)/2+'px'});o.append(c);const T=new Tooth(c);
    const word=document.createElement('div');word.className='wm iw';Object.assign(word.style,{left:wr.left+'px',top:wr.top+'px',width:wr.width+'px',fontSize:getComputedStyle(wm).fontSize});const S=[];for(const ch of'The DentoScans'){const s=document.createElement('span');s.textContent=ch===' '?'\u00a0':ch;word.append(s);S.push(s)}o.append(word);
    const st=getComputedStyle(tg),line=document.createElement('p'),U=[];line.className='tg it';Object.assign(line.style,{left:tr.left+'px',top:tr.top+'px',width:tr.width+'px',fontSize:st.fontSize,opacity:.85});for(const ch of tg.textContent){const s=document.createElement('span');s.textContent=ch===' '?'\u00a0':ch;s.style.opacity=0;line.append(s);U.push(s)}o.append(line);
    const caps=[0,4,9],mid=wr.width/2,pos=S.map(s=>[s.offsetLeft,s.offsetWidth]),big=1.75,cw=caps.map(i=>pos[i][1]*big*1.12),sum=cw[0]+cw[1]+cw[2];let x=mid-sum/2;const from=cw.map(w=>{const q=x;x+=w;return q});
    const hide=S;hide.forEach(e=>e.style.opacity=0);
    play('draw');const drawn=T.play(1150,k=>({draw:io(k)*1.04}));run(c,[{transform:'perspective(900px) rotateY(-50deg) scale(.86)'},{transform:'none'}],{duration:1500});
    await wait(820);
    // T, D and S fall in one after the other
    play('tds');caps.forEach((i,n)=>run(S[i],[{opacity:0,transform:`translate(${from[n]-pos[i][0]}px,-26px) scale(${big})`},{opacity:1,transform:`translate(${from[n]-pos[i][0]}px,0) scale(${big})`}],{duration:340,delay:n*90,easing:BO}));
    await Promise.all([drawn,wait(760)]);
    // and open: each capital goes to its own place and lets out the rest of its word
    play('open');S.forEach((s,i)=>{const n=i<4?0:i<9?1:2,cap=caps[n];if(cap===i)run(s,[{opacity:1,transform:`translate(${from[n]-pos[i][0]}px,0) scale(${big})`},{opacity:1,transform:'none'}],{duration:560});else run(s,[{opacity:0,transform:`translate(${pos[cap][0]-pos[i][0]}px,0) scaleX(.2)`},{opacity:1,transform:'none'}],{duration:560,delay:40+(i-cap)*26})});
    await wait(420);// each letter of the line below jumps out of a letter of the name and drops into its place
    const base=line.getBoundingClientRect(),N=S.filter(s=>s.textContent.trim()).map(s=>[s,s.getBoundingClientRect()]),K=U.filter(u=>u.textContent.trim());K.forEach((u,i)=>{const[s,q]=N[Math.min(N.length-1,Math.floor(i*N.length/K.length))],r=u.getBoundingClientRect(),dx=q.left+q.width/2-r.left-r.width/2,dy=q.top+q.height/2-r.top-r.height/2,d=i*44;
      run(u,[{opacity:0,transform:`translate(${dx}px,${dy}px) scale(1.700)`},{opacity:1,transform:`translate(${dx}px,${dy-20}px) scale(1.500)`,offset:.3},{opacity:1,transform:`translate(${dx*.3}px,${dy*.2}px) scale(1.080)`,offset:.72},{opacity:1,transform:'translate(0,2px) scale(1,.9)',offset:.88},{opacity:1,transform:'none'}],{duration:560,delay:d,easing:'linear'});run(s,[{transform:'none'},{transform:'translateY(-3px) scale(1.06,1.1)',offset:.4},{transform:'none'}],{duration:260,delay:d,easing:'ease-out',fill:'none'});if(i%3===0)setTimeout(()=>play('hop'),d)});await wait(K.length*44+60);
    await wait(560);T.play(420,k=>({light:Math.sin(k*Math.PI)*.8}));await wait(420);await run(o,[{opacity:1},{opacity:0}],{duration:420,easing:'ease'})}catch(e){console.warn('intro',e)}end()}
// ---- loading: the tooth stands with its back to us on a small lift and draws the logo with its pen, one whole line after another.
// A line is seen only where the pen has already been; the pen goes as fast as the file is read
let drawing=null,WAY=null;
// the way of the pen (brand/strokes.py): lengths and places of all lines; when it is where; and for every dot of the logo the moment the pen passes it
function way(){if(WAY||!M)return WAY;const b=atob(PEN),n=b.length>>1,A=new Uint16Array(n);for(let i=0;i<n;i++)A[i]=b.charCodeAt(2*i)|b.charCodeAt(2*i+1)<<8;const X=[],Y=[],T=[],up=[];let t=0,k=0,px=0,py=0;while(k<n){const m=A[k++];for(let i=0;i<m;i++){const x=A[k++]/32,y=A[k++]/32,d=X.length?Math.hypot(x-px,y-py):0;t+=i?d:X.length?d*.3+2:0;X.push(x);Y.push(y);T.push(t);up.push(!i);px=x;py=y}}
  const C=new Map(),key=(x,y)=>(y>>3)*64+(x>>3);X.forEach((x,i)=>{const q=key(x|0,Y[i]|0);C.has(q)?C.get(q).push(i):C.set(q,[i])});const L=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=M[(y*W+x)*4];if(a<4)continue;let b=1e9,at=0;let e=-1;for(let u=-1;u<2;u++)for(let v=-1;v<2;v++){const c=C.get(((y>>3)+u)*64+(x>>3)+v);if(c)for(const i of c){const d=(X[i]-x)**2+(Y[i]-y)**2;if(d<b){b=d;at=i}if(d<4.400&&(e<0||i<e))e=i}}if(e>=0)at=e;L.push([T[at]/t,y*W+x])}L.sort((a,b)=>a[0]-b[0]);return WAY={X,Y,T:T.map(v=>v/t),up,dots:L.map(q=>q[1]),when:L.map(q=>q[0])}}
export const load={goal:0,start(){const c=$('#lt'),host=$('#lw');if(!c)return;if(drawing)drawing.off=true;const D=drawing={v:0,at:0,i:0};this.goal=0;host.querySelectorAll('.pal,.lift').forEach(e=>e.remove());c.width=W;c.height=H;const x=c.getContext('2d'),num=$('#l-p');num.textContent='0%';if(still()){map.then(()=>new Tooth(c).paint({draw:1.05}));return}
    const im=x.createImageData(W,H),t0=performance.now();let last=0,w=null,s=1,lift=null,looked=false,busy=false;D.t0=t0;
    const paint=()=>{const P=way();let a=false;while(D.i<P.dots.length&&P.when[D.i]<=D.v){const p=P.dots[D.i++]*4;im.data[p]=217;im.data[p+1]=238;im.data[p+2]=236;im.data[p+3]=M[p];a=true}if(a)x.putImageData(im,0,0)};
    const f=n=>{if(D.off||document.body.dataset.s!=='load'&&n-t0>400)return;requestAnimationFrame(f);if(document.hidden||n-last<14)return;const dt=Math.min(.1,(n-last)/1000);last=n;const P=way();if(!P)return;
      if(!w){s=c.offsetHeight/H;const z=clamp(c.offsetHeight/300,.62,1.05);lift=document.createElement('div');lift.className='lift';lift.innerHTML='<u></u><u></u><i></i>';host.append(lift);w=new Worker_(host,'pen',z);D.w=w}
      if(D.end)return;
      if(D.rush){const k=clamp((n-D.rush)/D.ms,0,1);D.v=D.from+(1-D.from)*(k*k*(3-2*k)*.6+k*.4);if(k>=1)D.v=1}
      else if(!busy){const g=$('#bar').classList.contains('wait')?Math.min(.12,(n-t0)/40e3):Math.min(.985,load.goal);D.v+=clamp((g-D.v)*3,0,.45)*dt;
        // once, half way, it looks round at us
        if(!looked&&n-t0>2200&&D.v>.4&&D.v<.8){looked=true;busy=true;(async()=>{await w.turn(true,'wave');await wait(D.rush?60:620);if(!D.rush&&!D.off)await w.turn(false);else if(!D.off)await w.turn(false,'',120);busy=false})()}}
      while(D.at<P.T.length-1&&P.T[D.at+1]<=D.v)D.at++;const i=D.at,j=Math.min(i+1,P.T.length-1),k=j===i?0:clamp((D.v-P.T[i])/(P.T[j]-P.T[i]||1),0,1),air=P.up[j]&&j!==i?Math.sin(k*Math.PI):0,X=c.offsetLeft+(P.X[i]+(P.X[j]-P.X[i])*k)*s,Y=c.offsetTop+(P.Y[i]+(P.Y[j]-P.Y[i])*k)*s;
      paint();num.textContent=Math.round(D.v*100)+'%';if(!busy)w.step(X,Y,dt,air);lift.style.transform=`translate(${w.x}px,${w.y}px) scale(${w.z})`};
    map.then(()=>requestAnimationFrame(f))},
  to(p){this.goal=p},
  // the file is there: the pen finishes every line that is left, the tooth turns to us: thumb up
  done(){this.goal=1;const c=$('#lt'),D=drawing;if(still()||!c||!D||!M)return 0;const ms=clamp((1-D.v)*2300,300,1900);D.from=D.v;D.ms=ms;D.rush=performance.now();
    setTimeout(async()=>{if(D.off||!D.w)return;D.end=true;$('#l-p').textContent='100%';const w=D.w;await w.turn(true,'thumb',200);play('full');run(w.e.firstElementChild,[{transform:'none'},{transform:'translateY(-14px) scale(.94,1.1)',offset:.4},{transform:'none'}],{duration:420,fill:'none'});const T=new Tooth(c);T.play(420,k=>({draw:1.05,light:Math.sin(k*Math.PI)*.75}));run(c,[{transform:'scale(1)'},{transform:'scale(1.05)',offset:.4},{transform:'scale(1)'}],{duration:420,fill:'none'})},ms+60);return ms+860}};
// the views come floating in, one after the other
export function arrive(L,after=0){if(quiet())return;setTimeout(()=>play('arrive',true),after);L.forEach((e,i)=>run(e,[{opacity:0,transform:'perspective(900px) translate3d(0,46px,-220px) rotateX(-24deg)'},{opacity:1,transform:'perspective(900px) translate3d(0,0,0) rotateX(0deg)'}],{duration:620,delay:after+60+i*110,fill:'backwards'}))}
// a card turning over
export function flip(L){if(quiet())return;play('flip',true);L.forEach((e,i)=>run(e,[{opacity:.15,transform:'perspective(1000px) rotateY(-78deg) scale(.94)'},{opacity:1,transform:'perspective(1000px) rotateY(0deg) scale(1)'}],{duration:520,delay:i*55,fill:'backwards'}))}
// a view flies from where it was to where it is
export function flight(e,a,others){if(quiet()||!a||!a[2])return;const b=[e.offsetLeft,e.offsetTop,e.offsetWidth,e.offsetHeight];if(!b[2])return;play('whoosh',true);e.style.transformOrigin='0 0';e.style.zIndex=3;run(e,[{transform:`translate(${a[0]-b[0]}px,${a[1]-b[1]}px) scale(${a[2]/b[2]},${a[3]/b[3]})`},{transform:'none'}],{duration:460,fill:'none'}).then(()=>{e.style.transformOrigin='';e.style.zIndex=''});others.forEach(o=>run(o,[{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:420,delay:120,fill:'backwards'}))}
// ---- pictures. The stage lies inside the viewer, so it turns with it
const stage=()=>{const s=document.createElement('div');s.className='stage';$('#s-view').append(s);return s};
const put=(e,r)=>Object.assign(e.style,{left:r.left+'px',top:r.top+'px',width:r.right-r.left+'px',height:r.bottom-r.top+'px'});
// the shutter, then the picture shrinks into the button it was saved with
export function shot(thumb,from,to){play('shutter',true);if(quiet())return;const s=stage(),f=document.createElement('i');f.className='flash';put(f,from);s.append(f);buzz(15);put(thumb,from);thumb.className='ph';s.append(thumb);
  run(f,[{opacity:.95},{opacity:0}],{duration:300,easing:'ease-out'});const w=from.right-from.left,h=from.bottom-from.top,k=26/Math.max(w,h),dx=(to.left+to.right)/2-(from.left+from.right)/2,dy=(to.top+to.bottom)/2-(from.top+from.bottom)/2;
  run(thumb,[{transform:'none',opacity:1},{transform:'scale(.72)',opacity:1,offset:.3},{transform:`translate(${dx*.55}px,${dy*.55-20}px) scale(.3) rotate(-7deg)`,opacity:1,offset:.68},{transform:`translate(${dx}px,${dy}px) scale(${k})`,opacity:.2}],{duration:760,delay:90,easing:'cubic-bezier(.45,.1,.3,1)'}).then(()=>s.remove())}
// four pictures go into the tooth, clockwise; it fills by a quarter each time
export async function four(L){if(quiet()||!M)return;const s=stage();s.classList.add('dark');const w=s.clientWidth,h=s.clientHeight,c=cv();c.className='ft';const th=Math.min(h*.46,190),tw=th*W/H;Object.assign(c.style,{width:tw+'px',height:th+'px',left:(w-tw)/2+'px',top:(h-th)/2+'px'});const T=new Tooth(c);let goal=0,v=0,t0=performance.now(),fin=false;
  const f=n=>{if(T.off)return;v+=(goal-v)*.14;if(goal===1&&v>.99)v=1;T.paint({level:v,t:(n-t0)/1000,light:T.glow||0});requestAnimationFrame(f)};requestAnimationFrame(f);
  for(const q of L){put(q.pic,q.at);q.pic.className='ph';s.append(q.pic)}s.append(c);run(s,[{backgroundColor:'rgba(1,18,21,0)'},{backgroundColor:'rgba(1,18,21,.72)'}],{duration:260});run(c,[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'none'}],{duration:420,easing:BO});await wait(300);
  await Promise.all(L.map(async(q,i)=>{await wait(i*270);const r=q.at,dx=w/2-(r.left+r.right)/2,dy=h/2-(r.top+r.bottom)/2;await run(q.pic,[{transform:'none',opacity:1},{transform:'scale(.6)',opacity:1,offset:.35},{transform:`translate(${dx}px,${dy}px) scale(.06) rotate(${i%2?-20:20}deg)`,opacity:.3}],{duration:470,easing:'cubic-bezier(.5,.1,.4,1)'});goal=(i+1)/L.length;buzz(8);play('fill',true);run(c,[{transform:'scale(1)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],{duration:220,fill:'none'})}));
  await wait(260);play('ding',true);const k=tick();k.style.left=w/2+'px';k.style.top=h/2+'px';s.append(k);run(c,[{transform:'none',opacity:1},{transform:'scale(1.12)',opacity:.3}],{duration:260});await run(k,[{transform:'translate(-50%,-50%) scale(.2)',opacity:0},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],{duration:380,easing:BO});await wait(160);run(s,[{opacity:1},{opacity:0}],{duration:260}).then(()=>{T.off=true;s.remove()})}
// ---- the save button: its picture turns into the tooth, fills, hops and becomes a tick
export async function saved(b,job){let ok=true;if(!b||b.dataset.run){if(job)await job;return ok}
  if(quiet()||!M||!b.offsetWidth){try{if(job)ok=await job}catch(e){ok=false}if(ok)play('ding',true);return ok}
  b.dataset.run=1;const c=cv();c.className='st';b.append(c);const k=b.querySelector('.k'),T=new Tooth(c,[255,255,255]);let goal=.72,v=0,off=false;const t0=performance.now(),f=n=>{if(off)return;v+=(goal-v)*.13;if(goal===1&&v>.985)v=1;T.paint({level:v,t:(n-t0)/1000});requestAnimationFrame(f)};requestAnimationFrame(f);
  run(k,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.4)'}],{duration:180});run(c,[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'none'}],{duration:260,easing:BO});
  try{const r=await Promise.all([job,wait(420)]);if(r[0]===false)ok=false}catch(e){ok=false}goal=ok?1:0;play('fill',true);await wait(ok?300:200);
  if(ok){await run(c,[{transform:'none'},{transform:'translateY(3px) scale(1.12,.86)',offset:.2},{transform:'translateY(-9px) scale(.94,1.08)',offset:.55},{transform:'translateY(1px) scale(1.06,.94)',offset:.82},{transform:'none'}],{duration:420,fill:'none',easing:'ease-out'});play('ding',true);const d=tick();b.append(d);run(c,[{opacity:1},{opacity:0,transform:'scale(1.3)'}],{duration:200});await run(d,[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'none'}],{duration:320,easing:BO});await wait(650);await run(d,[{opacity:1},{opacity:0}],{duration:240});d.remove()}
  off=true;c.remove();run(k,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:260}).then(()=>k.getAnimations&&k.getAnimations().forEach(a=>a.cancel()));delete b.dataset.run;return ok}
// ---- leaving a scan: the views draw together into the tooth
export async function leave(L,turned){if(still()||!M||!L.length)return;const o=document.createElement('div');play('whoosh');setTimeout(()=>play('bye'),520);o.className='bye'+(turned?' tn':'');document.body.append(o);try{const w=o.clientWidth,h=o.clientHeight;for(const q of L){put(q.pic,q.at);q.pic.className='ph';o.append(q.pic)}
  const c=cv(),th=Math.min(h*.42,200),tw=th*W/H;c.className='ft';Object.assign(c.style,{width:tw+'px',height:th+'px',left:(w-tw)/2+'px',top:(h-th)/2-24+'px'});o.append(c);const T=new Tooth(c);const p=document.createElement('p');p.className='bt';p.innerHTML='<span>See Well..</span> <span>Treat Better..!</span>';p.style.top=(h+th)/2-6+'px';o.append(p);p.style.opacity=0;c.style.opacity=0;
  L.forEach((q,i)=>{const r=q.at;run(q.pic,[{transform:'none',opacity:1},{transform:`translate(${w/2-(r.left+r.right)/2}px,${h/2-24-(r.top+r.bottom)/2}px) scale(.08) rotate(${i%2?25:-25}deg)`,opacity:0}],{duration:460,delay:i*35,easing:'cubic-bezier(.5,.05,.5,1)'})});await wait(330);
  c.style.opacity=1;T.play(420,k=>({draw:io(k)*1.04}));run(c,[{transform:'scale(.4)',opacity:0},{transform:'none',opacity:1}],{duration:380,easing:BO});await wait(200);p.style.opacity=1;const[a,b]=p.children;run(a,[{transform:'translateX(-60px)',opacity:0},{transform:'none',opacity:1}]);run(b,[{transform:'translateX(60px)',opacity:0},{transform:'none',opacity:1}]);await wait(820);await run(o,[{opacity:1},{opacity:0}],{duration:320,easing:'ease'})}finally{o.remove()}}
// a saved file grows until it fills the page
export function grow(img){if(still())return;play('whoosh');const r=img.getBoundingClientRect();if(!r.width)return;const c=cv(),s=innerWidth/innerHeight;c.width=img.naturalWidth||360;c.height=img.naturalHeight||240;try{c.getContext('2d').drawImage(img,0,0)}catch(e){return}c.className='grow';Object.assign(c.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});document.body.append(c);const k=Math.max(innerWidth/r.width,innerHeight/r.height)*1.02;
  run(c,[{transform:'scale(.94)',opacity:1},{transform:`translate(${innerWidth/2-r.left-r.width/2}px,${innerHeight/2-r.top-r.height/2}px) scale(${k})`,opacity:1,offset:.7},{transform:`translate(${innerWidth/2-r.left-r.width/2}px,${innerHeight/2-r.top-r.height/2}px) scale(${k*1.05})`,opacity:0}],{duration:620,easing:'cubic-bezier(.4,.1,.3,1)'}).then(()=>c.remove())}
// ---- who is it: a small glass card in the middle, for a moment; then it rolls up like paper and goes to the name at the top
export async function patient(d,to){if(still())return;const s=stage();s.classList.add('pc');const c=document.createElement('div');c.className='pcard';for(const[t,k]of[[d.name,'b'],[d.who,'span'],[d.when,'small']])if(t){const e=document.createElement(k);e.textContent=t;c.append(e)}const h=document.createElement('div');h.className='phold';h.append(c);const r=document.createElement('i');r.className='proll';h.append(r);s.append(h);r.style.opacity=0;
  try{play('card');await run(h,[{opacity:0,transform:'translate(-50%,-50%) perspective(900px) translate3d(0,34px,-160px) rotateX(-22deg)'},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:420});await wait(1050);const H=h.offsetHeight;play('roll');r.style.opacity=1;run(c,[{clipPath:'inset(0 0 0% 0 round 22px)'},{clipPath:'inset(0 0 96% 0 round 22px)'}],{duration:560,easing:'cubic-bezier(.5,.05,.6,1)'});
    await run(r,[{transform:`translateY(${H-9}px) scaleY(.55)`},{transform:'translateY(-4px) scaleY(1.25)'}],{duration:560,easing:'cubic-bezier(.5,.05,.6,1)'});c.style.visibility='hidden';const y=(to.top+to.bottom)/2-s.clientHeight/2+H/2,x=(to.left+to.right)/2-s.clientWidth/2;await run(r,[{transform:'translateY(-4px) scaleY(1.25)',opacity:1},{transform:`translate(${x}px,${y}px) scale(.42,.7)`,opacity:.1}],{duration:330,easing:'cubic-bezier(.5,0,.7,1)'})}finally{s.remove()}}
export const PATIENT=2250;
// a picture unrolls from its left edge
export function unroll(c,host){if(quiet()||!host.offsetWidth)return;host.querySelectorAll('.uroll').forEach(e=>e.remove());const r=document.createElement('i');r.className='uroll';host.append(r);const w=host.clientWidth;play('roll',true);const o={duration:780,easing:'cubic-bezier(.45,.05,.3,1)'};run(c,[{clipPath:'inset(0 97% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],{...o,fill:'none'});run(r,[{transform:'translateX(0) scaleX(1.5)'},{transform:`translateX(${w-10}px) scaleX(.5)`}],o).then(()=>run(r,[{opacity:1},{opacity:0}],{duration:120}).then(()=>r.remove()))}
// ---- the first page: slow contour waves behind, and everything leans a little with the phone
export function sea(homeOpen){const c=$('#sea'),H_=$('#s-home');if(!c||still())return;const x=c.getContext('2d');let last=0,w=0,h=0,tx=0,ty=0,gx=0,gy=0,b0=null;
  const f=n=>{requestAnimationFrame(f);if(n-last<48||document.body.dataset.s!=='home'||document.hidden)return;last=n;const d=Math.min(devicePixelRatio||1,1.5),W_=c.clientWidth,Hh=c.clientHeight;if(!W_)return;if(w!==W_||h!==Hh){w=W_;h=Hh;c.width=w*d;c.height=h*d}x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const t=n/1000;x.lineWidth=1.1;
    for(let i=0;i<17;i++){const y0=h*(i+.5)/17;x.globalAlpha=.10+.07*Math.sin(i*1.7+t*.3);x.strokeStyle='#1f8f92';x.beginPath();for(let k=0;k<=36;k++){const u=k/36,y=y0+15*Math.sin(u*5.1+i*.55+t*.42)+9*Math.sin(u*9.7-i*.8-t*.31)+22*Math.sin(u*2.3+t*.17+i*.12);k?x.lineTo(u*w,y):x.moveTo(0,y)}x.stroke()}
    tx+=(gx-tx)*.12;ty+=(gy-ty)*.12;const q=homeOpen()>.02?0:1;H_.style.setProperty('--tx',(tx*q).toFixed(2)+'px');H_.style.setProperty('--ty',(ty*q).toFixed(2)+'px')};requestAnimationFrame(f);
  addEventListener('deviceorientation',e=>{if(e.gamma==null)return;if(b0==null)b0=e.beta;b0+=(e.beta-b0)*.01;gx=clamp(e.gamma/4,-9,9);gy=clamp((e.beta-b0)/4,-9,9)});
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;gx=(e.clientX/innerWidth-.5)*14;gy=(e.clientY/innerHeight-.5)*10})}
