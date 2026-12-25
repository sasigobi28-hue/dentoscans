// the tooth at work: a real arm that reaches to a place, a body that turns its back to us, leans, bends its knees and walks
import {node} from './pin.js';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,NS='http://www.w3.org/2000/svg',R=Math.PI/180;
const GLOVE='<ellipse rx="5.600" ry="5.900" fill="url(#tg-g)"/><path d="M-5-2.400q4-2.200 7.600-.6M-5.500.9q4-1.900 8 0M-4.700 3.700q3.600-1.500 6.800-.1" fill="none" stroke="#0e6c9b" stroke-width="1.100" stroke-linecap="round" opacity=".75"/><path d="M-3-4q1.800-1.200 3.800-.7" stroke="#c9f4ff" stroke-width="1.100" stroke-linecap="round" fill="none" opacity=".9"/>';
const RUB='<rect x="-15" y="-9" width="30" height="18" rx="4.500" fill="#17a7a9" stroke="#07595e" stroke-width=".7"/><path d="M4-9h6.500q4.500 0 4.500 4.500v9q0 4.500-4.500 4.500H4z" fill="#f7fbfc"/><path d="M-11-5.500h13" stroke="#a8fbf6" stroke-width="1.800" stroke-linecap="round" opacity=".8"/>';
// where the working end of each tool is, seen from the hand
const TIP={pen:[0,14],scan:[-5,-38],rub:[0,0],grip:[0,0]};
export class Rig{
  constructor(e,tool,back=false){this.e=e;this.s=e.querySelector('svg');this.up=e.querySelector('.up');this.fc=e.querySelector('.fc');this.L=[e.querySelector('.l1'),e.querySelector('.l2')];this.tool=tool;this.g=document.createElementNS(NS,'g');
    const src=tool==='pen'?`<g transform="translate(0 -4)">${e.querySelector('.pn').innerHTML}</g>`:tool==='scan'?`<g transform="translate(2 3)">${e.querySelector('.sn').innerHTML}</g>`:tool==='grip'?'':RUB;
    this.g.innerHTML='<path stroke="#a7b4bd" stroke-width="7.600"/><path stroke="#eef2f5" stroke-width="5.800"/><path stroke="#fff" stroke-width="2.200" transform="translate(-.6 -1.300)" opacity=".9"/><g class="tl">'+src+'</g><g class="gv">'+GLOVE+'</g>';this.P=[...this.g.children].slice(0,3);for(const p of this.P){p.setAttribute('fill','none');p.setAttribute('stroke-linecap','round')}this.t=this.g.querySelector('.tl');this.v=this.g.querySelector('.gv');this.face(back)}
  // turn towards us or away from us, at once
  face(back){this.back=back;this.e.classList.add('rig');this.e.classList.toggle('bk',back);this.e.querySelector(back?'.ikb':'.ikf').append(this.g)}
  // x,y: the place (in the units of the drawing, feet at 0,0) the tool must touch; dir: which way the tool points, in degrees
  set({x,y,dir=100,lean=0,down=0,walk=null,look=null}){const w=walk==null?0:walk*Math.PI*2,sy=1-.13*down+(walk==null?0:Math.abs(Math.sin(w))*.02),ca=Math.cos(lean*R),sa=Math.sin(lean*R);this.up.style.transform=`rotate(${lean}deg) scale(${1+.05*down},${sy})`;
    this.L.forEach((l,i)=>{const q=walk==null?0:Math.sin(w+i*Math.PI);l.style.transform=walk==null?'':`translate(${Math.cos(w+i*Math.PI)*3.2}px,${-Math.max(0,q)*4.5}px) rotate(${q*9}deg)`});
    if(!this.back)this.fc.style.transform=look?`translate(${look[0]}px,${look[1]}px) scale(${1-Math.abs(look[0])*.016},1)`:'';
    // into the leaning body
    const X=(x*ca+y*sa)/(1+.05*down),Y=(-x*sa+y*ca)/sy,D=dir-lean,T=TIP[this.tool],a0=Math.atan2(T[1],T[0])/R,l=Math.hypot(T[0],T[1]),A=l?D-a0:this.ang||0,hx=X-l*Math.cos(D*R),hy=Y-l*Math.sin(D*R),S=this.back?[23,-33]:[-24,-30];
    let dx=hx-S[0],dy=hy-S[1],d=Math.hypot(dx,dy)||.01;const len=Math.max(15.500,d/2+.4),h=Math.sqrt(Math.max(0,len*len-d*d/4)),n=this.back?1:-1,ex=S[0]+dx/2-dy/d*h*n,ey=S[1]+dy/2+dx/d*h*n,f=ey>S[1]+dy/2?1:-1,Ex=f>0?ex:S[0]+dx/2+dy/d*h*n,Ey=f>0?ey:S[1]+dy/2-dx/d*h*n;
    const p=`M${S[0]} ${S[1]}Q${2*Ex-(S[0]+hx)/2} ${2*Ey-(S[1]+hy)/2} ${hx} ${hy}`;for(const q of this.P)q.setAttribute('d',p);this.t.setAttribute('transform',`translate(${hx} ${hy}) rotate(${A})`);this.v.setAttribute('transform',`translate(${hx} ${hy}) rotate(${Math.atan2(hy-Ey,hx-Ex)/R+(this.back?90:80)})`)}
  off(){this.e.classList.remove('rig','bk');this.g.remove();this.up.style.transform='';this.fc.style.transform='';this.L.forEach(l=>l.style.transform='')}}
// a tooth with its back to us that works on something large: the hand is exactly where the work is, the body comes after it
export class Worker_{
  constructor(host,tool,z,floor){const e=node();e.className='pal act';this.e=e;Object.assign(e.firstElementChild.style,{width:128+'px',height:84+'px',left:-64+'px',top:-80+'px'});host.append(e);this.r=new Rig(e,tool,true);this.z=z;this.x=null;this.ph=0;this.floor=floor;this.v=0}
  // X,Y: where the tool works now, in the pixels of the host; air: the tool is lifted off
  step(X,Y,dt,air=0,min=-1e9,max=1e9){const z=this.z,tx=clamp(X-31*z,min,max),ty=Math.min(Y+58*z,this.floor!=null?this.floor:1e9);if(this.x==null){this.x=tx;this.y=ty}const ox=this.x,oy=this.y;this.x+=(tx-this.x)*Math.min(1,dt*7);this.y+=(ty-this.y)*Math.min(1,dt*4.500);
    // never further away than the arm is long
    const lx=clamp(this.x,tx-15*z,tx+15*z),ly=clamp(this.y,ty-13*z,ty+17*z);this.x=lx;this.y=ly;const sp=Math.abs(this.x-ox)/z/Math.max(dt,.001);this.v+=((sp>9?1:0)-this.v)*Math.min(1,dt*12);this.ph+=Math.min(3.600*dt,Math.abs(this.x-ox)/z/26);
    const u=(X-this.x)/z,w=(Y-this.y)/z;this.r.set({x:u+air*3,y:w+air*3,dir:this.r.tool==='pen'?-122:0,lean:clamp((u-31)*.32,-7,9),down:clamp((w+58)/16,-.55,1),walk:this.v>.3?this.ph:null});this.put()}
  put(k=1){this.e.style.transform=`translate(${this.x}px,${this.y}px) scale(${this.z*k},${this.z})`}
  // it turns round to us (or away again)
  turn(front,cls='',ms=230){return new Promise(ok=>{const t0=performance.now();let done=false;const f=n=>{const k=clamp((n-t0)/ms,0,1);if(k>=.5&&!done){done=true;if(front){this.r.off();this.e.className='pal act free '+cls}else{this.e.className='pal act';this.r=new Rig(this.e,this.r.tool,true);this.again&&this.again()}}this.put(Math.max(.06,Math.abs(1-2*k)));if(k<1&&this.e.isConnected)requestAnimationFrame(f);else{this.put();ok()}};requestAnimationFrame(f)})}}
