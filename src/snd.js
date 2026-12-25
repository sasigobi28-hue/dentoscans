// small sounds, made on the spot. A browser gives no sound before the first touch, so until then they are simply left out
let C=null,G=null;const o={inside:true};export const set=v=>o.inside=v;
const wake=()=>{try{if(!C){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;C=new A();const k=C.createDynamicsCompressor();G=C.createGain();G.gain.value=1.5;G.connect(k);k.connect(C.destination)}if(C.state!=='running')C.resume()}catch(e){}};
for(const t of['pointerdown','touchend','keydown'])addEventListener(t,wake,{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>{try{if(C)document.hidden?C.suspend():C.resume()}catch(e){}});
const tone=(t,f,g,d,v,type='sine')=>{const n=C.createOscillator(),a=C.createGain();n.type=type;n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(Math.max(20,g),t+d);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+Math.min(.012,d*.3));a.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(a);a.connect(G);n.start(t);n.stop(t+d+.02)};
let N=null;const hiss=(t,d,v,f,g,q=1,type='bandpass',up=.2)=>{if(!N){N=C.createBuffer(1,C.sampleRate*2,C.sampleRate);const b=N.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}const s=C.createBufferSource(),F=C.createBiquadFilter(),a=C.createGain();s.buffer=N;F.type=type;F.Q.value=q;F.frequency.setValueAtTime(f,t);F.frequency.exponentialRampToValueAtTime(g,t+d);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+d*up);a.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(F);F.connect(a);a.connect(G);s.start(t,Math.random());s.stop(t+d+.02)};
const bell=(t,f,v=.14,d=.9)=>{tone(t,f,f,d,v);tone(t,f*2.01,f*2,d*.6,v*.35);tone(t,f*3.02,f*3,d*.3,v*.14)};
const S={
  key:t=>{tone(t,1150,760,.05,.16,'triangle');hiss(t,.03,.08,4200,2600)},
  scan:t=>{tone(t,620,1750,.2,.055);tone(t+.02,930,2600,.18,.03);hiss(t,.2,.03,2500,6000,3)},
  hop:t=>tone(t,330,690,.13,.13),pop:t=>{tone(t,420,980,.09,.16);tone(t+.05,880,1240,.07,.07)},
  bad:t=>{tone(t,240,170,.16,.17,'triangle');tone(t+.17,190,105,.28,.19,'triangle')},run:t=>{for(let i=0;i<6;i++)tone(t+i*.068,i%2?520:430,260,.04,.08,'triangle')},
  good:t=>{bell(t,659,.10,.5);bell(t+.09,880,.10,.5);bell(t+.18,1319,.13,.9)},hello:t=>{bell(t,784,.10,.5);bell(t+.13,1047,.12,.8)},
  door:t=>{for(let i=0;i<7;i++)tone(t+i*.075,120+i*9+(i%2)*14,95+i*10,.09,.05,'sawtooth');hiss(t,.65,.07,240,900,.8);bell(t+.42,1047,.05,.9)},stand:t=>hiss(t,.42,.10,320,1700,.9),
  whoosh:t=>hiss(t,.4,.12,380,2200,.8),flip:t=>hiss(t,.24,.06,700,2400,.9),
  draw:t=>{const m=[523,587,659,784,880,1047,1175,1319,1568];m.forEach((f,i)=>bell(t+i*.115,f,.032,.6));hiss(t,1.15,.022,1800,6500,2)},
  tds:t=>{[523,659,784].forEach((f,i)=>bell(t+i*.09,f,.13,.8))},open:t=>{hiss(t,.5,.07,500,3200,.8);bell(t+.34,1047,.09,1.1)},meet:t=>{hiss(t,.45,.06,900,2600);bell(t+.5,1319,.07,1)},
  full:t=>{bell(t,784,.11,.7);bell(t+.1,1175,.12,1)},card:t=>{hiss(t,.25,.05,900,2600);bell(t+.08,988,.06,.6)},roll:t=>{for(let i=0;i<9;i++)hiss(t+i*.055,.06,.07+.02*(i%2),1500+i*230,2600+i*260,1.4)},
  arrive:t=>{[392,523,659,784].forEach((f,i)=>tone(t+i*.11,f*.7,f,.14,.05,'triangle'))},
  shutter:t=>{hiss(t,.035,.3,3500,1800,.7,'bandpass',.1);hiss(t+.075,.05,.24,2400,1100,.7,'bandpass',.1)},fill:t=>tone(t,300,760,.4,.05),ding:t=>bell(t,1319,.13,.8),drop:t=>tone(t,760,1140,.07,.09),
  dust:t=>{hiss(t,.8,.06,5200,2300,.8);for(let i=0;i<16;i++)tone(t+.28+Math.random()*.62,2400+Math.random()*2600,1700,.02,.028)},lid:t=>{tone(t,210,92,.12,.24,'triangle');hiss(t,.05,.13,900,400,1,'bandpass',.1)},
  snip:t=>{hiss(t,.055,.24,5600,3300,2,'bandpass',.15);tone(t,3300,2500,.04,.05,'square');hiss(t+.07,.045,.2,3900,6300,2.4,'bandpass',.1)},fall:t=>hiss(t,.55,.08,3600,900,.8),
  lock:t=>{tone(t,1500,620,.04,.2,'square');hiss(t,.04,.24,3000,1500,2,'bandpass',.1);tone(t+.04,330,170,.1,.24,'triangle');bell(t+.12,1319,.10,.9)},merge:t=>tone(t,260,820,.3,.08),
  write:t=>{for(let i=0;i<14;i++)hiss(t+i*.1,.075,.09,2600+(i%3)*500,3600-(i%2)*700,2.2)},fold:t=>hiss(t,.16,.14,1800,3800,1.2),keys:t=>{for(let i=0;i<5;i++)tone(t+i*.09,2600+i%2*500,2300,.05,.045,'square')},
  reel:t=>{hiss(t,.03,.12,2600,1700,3,'bandpass',.1);tone(t,900,700,.03,.05,'square')},hm:t=>{tone(t,250,300,.16,.13,'triangle');tone(t+.2,290,220,.26,.13,'triangle')},star:t=>{tone(t,500,1500,.24,.06);bell(t+.2,1568,.08,.7)},unstar:t=>tone(t,1100,420,.24,.07),branch:t=>{for(let i=0;i<4;i++)tone(t+i*.06,420+i*110,520+i*120,.07,.07,'triangle')},
  step:t=>{hiss(t,.035,.07,900,500,1.4);tone(t,190,120,.05,.05,'sine')},rub:t=>{for(let i=0;i<4;i++)hiss(t+i*.13,.11,.13,1500+(i%2)*700,2300-(i%2)*800,1.1)},blow:t=>hiss(t,.42,.2,500,1700,.8),split:t=>{hiss(t,.09,.16,2600,1200,1.2);tone(t+.05,420,760,.16,.08,'triangle');tone(t+.15,560,980,.18,.07,'triangle')},
  glad:t=>{tone(t,420,760,.1,.10);bell(t+.22,1047,.07,.4);bell(t+.31,1319,.08,.5)},low:t=>{tone(t,520,330,.2,.09,'triangle');tone(t+.24,330,205,.34,.09,'triangle')},
  bye:t=>{bell(t,1047,.07,.5);bell(t+.12,784,.07,.5);bell(t+.24,523,.09,1)}};
// inside: a sound of the scan pages, which the settings can switch off
export function play(n,inside){try{if(!C||C.state!=='running'||inside&&!o.inside)return;S[n](C.currentTime+.005)}catch(e){}}
export const names=Object.keys(S),live=()=>!!C&&C.state==='running',graph=()=>[C,G];
