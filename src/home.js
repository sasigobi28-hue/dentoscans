// the first page: pull the saved files up over it, and the logo, name and line shrink into the top; pull down and they come back
const $=q=>document.querySelector(q),clamp=(v,a,b)=>v<a?a:v>b?b:v;
export function makeHome(){
  const H=$('#s-home'),sheet=$('#pj'),list=$('#pl'),mid=$('#mid'),bar=$('#ph'),big=['.lock .logo','.lock .wm','.lock .tg'].map(q=>H.querySelector(q)),small=['.logo','.wm','.tg'].map(q=>$('#hh').querySelector(q));
  let o=0,v=0,goal=0,run=0,D=1,G=[];
  const has=()=>H.classList.contains('has'),still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  function put(x){o=x;const c=clamp(o,0,1.06);G.forEach(([e,dx,dy,k,w],i)=>{e.style.transform=`translate3d(${dx*c}px,${dy*c}px,0) scale(${1+(k-1)*c})`+(i||c<.002||c>.998&&c<1.002?'':` perspective(900px) translateX(${w/2}px) rotateY(${360*c}deg) translateX(${-w/2}px)`)});
    // the files rise like a hand of cards
    if(!still())[...list.children].slice(0,12).forEach((e,i)=>{const q=clamp(c*1.75-.35-i*.085,0,1),r=1-(1-q)**3;e.style.transform=r>=1?'':`perspective(700px) translate3d(0,${(1-r)*70}px,0) rotateX(${-46*(1-r)}deg)`;e.style.opacity=r>=1?'':r});
    const m=clamp(1-c*1.9,0,1);mid.style.opacity=m;mid.style.transform=`translate3d(0,${-34*c}px,0) scale(${1-.14*c})`;mid.style.visibility=m?'visible':'hidden';
    sheet.style.transform=`translate3d(0,${(1-c)*D}px,0)`;bar.style.setProperty('--r',180*clamp(c,0,1)+'deg')}
  // where each part stands on the open page and where it belongs in the small heading
  function fit(){if(!H.offsetWidth)return;H.style.setProperty('--tx','0px');H.style.setProperty('--ty','0px');for(const e of big)e.style.transform='';mid.style.transform='';sheet.style.transform='';const peek=bar.offsetHeight;D=Math.max(1,sheet.offsetHeight-30-peek);
    G=big.map((e,i)=>{const a=e.getBoundingClientRect(),b=small[i].getBoundingClientRect();return[e,b.left-a.left,b.top-a.top,b.height/(a.height||1),a.width]});if(!has()){goal=0;put(0)}else put(o);say()}
  const say=()=>{const up=goal===1;bar.setAttribute('aria-expanded',up);list.inert=!up;H.classList.toggle('up',up)};
  function go(t,now){goal=has()?t:0;say();cancelAnimationFrame(run);if(now||still()){v=0;put(goal);return}let l=performance.now();
    const f=n=>{let dt=Math.min(.034,(n-l)/1000);l=n;for(let i=0;i<4;i++){v+=(-150*(o-goal)-20.5*v)*dt/4;o+=v*dt/4}if(Math.abs(o-goal)<.0008&&Math.abs(v)<.01){v=0;put(goal);return}put(o);run=requestAnimationFrame(f)};run=requestAnimationFrame(f)}
  // the page follows the finger, then finishes by itself
  let s=null;
  const start=(x,y,t,el)=>{s={x,y,y0:y,t,o,on:false,no:!has(),inList:goal===1&&!!el.closest('#pl')}},
  move=(x,y,t)=>{if(!s||s.no)return false;const dx=x-s.x,dy=y-s.y0;
    if(!s.on){if(Math.hypot(dx,dy)<8)return false;if(Math.abs(dx)>Math.abs(dy)*1.2||s.inList&&(dy<0||list.scrollTop>0)||goal===1&&dy<0&&!s.inList||goal===0&&dy>0){s.no=true;return false}s.on=true;s.y0=y;s.y=y;s.o=o;cancelAnimationFrame(run);v=0}
    const dt=Math.max(1,t-s.t);v=v*.55+((s.y-y)/D/dt*1000)*.45;s.y=y;s.t=t;let q=s.o+(s.y0-y)/D;q=q<0?q*.25:q>1?1+(q-1)*.25:q;put(q);return true},
  end=t=>{const d=s&&s.on;if(d){if(t-s.t>90)v=0;v=clamp(v,-6,6);go(Math.abs(v)>.55?(v>0?1:0):o>.42?1:0)}s=null;return d};
  H.addEventListener('touchstart',e=>{if(e.touches.length!==1){s=null;return}const t=e.touches[0];start(t.clientX,t.clientY,e.timeStamp,e.target)},{passive:true});
  H.addEventListener('touchmove',e=>{const t=e.touches[0];if(move(t.clientX,t.clientY,e.timeStamp)&&e.cancelable)e.preventDefault()},{passive:false});
  H.addEventListener('touchend',e=>{if(end(e.timeStamp)&&e.cancelable)e.preventDefault()});H.addEventListener('touchcancel',e=>end(e.timeStamp));
  let ate=false;H.addEventListener('pointerdown',e=>{ate=false;if(e.pointerType==='mouse'&&e.button===0)start(e.clientX,e.clientY,e.timeStamp,e.target)});
  addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&s&&e.buttons)move(e.clientX,e.clientY,e.timeStamp)});addEventListener('pointerup',e=>{if(e.pointerType==='mouse'&&s)ate=end(e.timeStamp)});
  H.addEventListener('click',e=>{if(ate){ate=false;e.stopPropagation();e.preventDefault()}},true);
  H.addEventListener('wheel',e=>{if(!has()||Math.abs(e.deltaY)<8)return;if(goal===0&&e.deltaY>0)go(1);else if(goal===1&&e.deltaY<0&&list.scrollTop<=0)go(0)},{passive:true});
  bar.onclick=()=>go(goal?0:1);$('#hh').onclick=()=>go(0);
  addEventListener('resize',()=>fit());document.fonts&&document.fonts.ready.then(()=>fit());
  return{fit,go,get o(){return o},get goal(){return goal}}}
