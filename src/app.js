import {Vol3D} from './gl.js';
import {makeXV,XN,NOTE} from './xv.js';
import {guessTeeth,ROWS} from './teeth.js';
import * as fx from './fx.js';import * as snd from './snd.js';import {dust,area} from './erase.js';import {pal,door,peek,switches} from './pin.js';import {goOut,leavingNow,copy,post,filmer,oops,rub,split,join} from './scenes.js';import {sprouts} from './sprout.js';
import {clean,noise} from './clean.js';
import {calm as smooth} from './calm.js';
import {makeHome} from './home.js';
import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
const screen_=window.screen,$=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v,N=window.Native;
const ERR={password:['This ZIP has a password. Ask the centre for one without a password.'],
rar:['This is a RAR or 7z file. The scan must be sent as a ZIP.'],
zip:['The ZIP is incomplete or damaged. Download it again.'],
nodicom:['No DICOM scan was found in this file.'],
corrupt:['The scan files are damaged and could not be read.'],
format:['This DICOM compression type is not supported.'],
memory:['Not enough phone memory. Close other apps and try again.'],
saved:['This saved project is damaged. Delete it and open the scan file again.'],
stuck:['The scan stopped loading. Close other apps, open the page again in Chrome and try once more. If it happens again, send this screen to The Dentoscans.'],
read:['The file could not be read. Open it again from WhatsApp.']};
const PL={ax:{n:'Axial',u:0,v:1,s:2,l:['R','L','A','P'],c:'#f2b632'},co:{n:'Coronal',u:0,v:2,s:1,l:['R','L','S','I'],c:'#c65cf0'},sa:{n:'Sagittal',u:1,v:2,s:0,l:['A','P','S','I'],c:'#22d8a6'}};
let S=null,all=[],big=false,main='d3',tool='cross',cur=[0,0,0],lo=0,hi=1,thr=.4,mode3=0,view={},meas=[],lut=new Uint32Array(65536),worker=null,job=0,lines=true,lutV=0,quick=false,inv=false,dirty=new Set(),raf=0,settle=0,busy=false;
const pane={};for(const k of['d3','ax','co','sa'])pane[k]=$('#p-'+k);
const gl=new Vol3D(pane.d3.querySelector('canvas'));gl.onrestore=()=>paint('d3');
if(!gl.ok)pane.d3.classList.add('nogl');

// the viewer is always sideways: on an upright phone the page turns itself
let turned=false;const VW=()=>turned?innerHeight:innerWidth,VH=()=>turned?innerWidth:innerHeight;
function turn(){const b=document.body,s=b.dataset.s;turned=!N&&innerHeight>innerWidth&&(s==='view'||s==='load');b.classList.toggle('turn',turned);b.style.setProperty('--vh',innerHeight+'px');b.style.setProperty('--vw',innerWidth+'px');b.classList.toggle('w8',VW()<790);b.classList.toggle('w7',VW()<730)}
addEventListener('resize',()=>{turn();if(S)paint('d3','ax','co','sa')});
// sizes and places inside the viewer, whichever way it is turned
const box=e=>({width:e.clientWidth,height:e.clientHeight});
function place(e){let x=0,y=0,q=e;while(q&&q.id!=='s-view'){x+=q.offsetLeft;y+=q.offsetTop;q=q.offsetParent}return{left:x,top:y,right:x+e.offsetWidth,bottom:y+e.offsetHeight}}
// projects: the scan as it was opened, with its marks and notes, kept in this phone's browser storage
let picked=null,project=null,restore=null,open_=null,notes='',dbp=null;
const db=()=>dbp=dbp||new Promise((ok,no)=>{const r=indexedDB.open('dentoscans',1);r.onupgradeneeded=()=>{r.result.createObjectStore('meta',{keyPath:'id'});r.result.createObjectStore('data')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(st,mode,f)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction(st,mode),q=f(t);t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error('storage'))})};
const state=()=>({print:S&&S.print||null,arch:xv.state(),teeth:S&&S.teeth||null,bms:S&&S.bms||null,meas:meas.filter(q=>q!==mq),notes,cur:[...cur],used:Date.now()});
let saveP=null;const keep=force=>saveP=autosave(force).then(()=>!!open_,()=>false);
async function autosave(force){
  open_=null;if(!force)notes='';const me=S,set=all,back=restore;restore=null;const id=[S.study,S.read.slices,S.meta.id,S.meta.name].join('|'),run=saving={stop:false};
  try{
    const old=back||await tx('meta','readonly',t=>t.objectStore('meta').get(id));if(S!==me)return;
    if(old){open_=old;if(pat())old.pat=true;notes=old.notes||'';S.print=old.print||null;xv.restore(old.arch);S.teeth=old.teeth||S.teeth;S.bms=old.bms||S.bms;starred();if(old.meas&&old.meas.length&&S.three){meas=old.meas;toast(old.meas.length+(old.meas.length===1?' mark':' marks')+' restored')}if(old.cur&&S.three)cur=old.cur.map((v,a)=>clamp(v,0,S.cd[a]-1));paint('d3','ax','co','sa');touch();if(old.v===2)return}
    if(!opt.save&&!force||!$('#one').hidden)return;
    await new Promise(r=>setTimeout(r,1200));if(run.stop||S!==me)return; // let the first picture settle
    const v=S.three?'d3':'ax',c=viewShot(v,360,240),thumb=c.toDataURL('image/jpeg',.8);paint(v);
    try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}
    const parts=[],heads=[];let size=0;const put=async(b,info)=>{const k=id+'#'+parts.length;await tx('data','readwrite',t=>t.objectStore('data').put(b,k));parts.push(info);size+=b.size;if(run.stop)throw{name:'stopped'};await new Promise(r=>setTimeout(r,15))};
    try{
      for(let x=0;x<set.length;x++){const q=set[x],{slices,tex,cd,cs,...head}=q;heads.push(head);const per=Math.max(1,Math.floor(6e6/(q.w*q.h*2)));for(let f=0;f<slices.length;f+=per)await put(new Blob(slices.slice(f,f+per)),{x,f,n:Math.min(per,slices.length-f)});if(tex)await put(new Blob([tex]),{x,tex:true})}
    }catch(e){if(!await shared(id))await wipe(id);throw e}
    const rec={...(old||{}),id,v:2,name:me.meta.name,who:me.who,when:me.when,slices:me.read.slices,size,parts,heads,thumb,pat:pat()||!!(old&&old.pat),...(S===me?state():{meas:old?old.meas:(run.last||{}).meas||[],notes:old?old.notes:(run.last||{}).notes||'',cur:(run.last||{}).cur,used:Date.now()})};delete rec.lens;
    await tx(['meta','data'],'readwrite',t=>{t.objectStore('data').delete(id);return t.objectStore('meta').put(rec)});
    if(S===me){open_=rec;if(!force)toast('Project saved');fx.saved($('#sv'))}projects();
  }catch(e){if(e&&e.name==='stopped')return;console.warn('save',e);if(S===me&&(opt.save||force))toast(/quota/i.test(e&&e.name||'')?'Phone storage is full. Delete an old project to save this one.':'This project could not be saved here')}
  finally{if(saving===run)saving=null}
}
const shared=async id=>{try{return(await tx('meta','readonly',t=>t.objectStore('meta').getAll())).some(q=>(q.src||q.id)===id)}catch(e){return true}};
const wipe=id=>tx('data','readwrite',t=>{t.objectStore('data').delete(id);return t.objectStore('data').delete(IDBKeyRange.bound(id+'#',id+'#\uffff'))}).catch(()=>{});
// the scan itself is kept once, however many copies of the project there are
async function dropProject(r){const id=r.src||r.id;await tx('meta','readwrite',q=>q.objectStore('meta').delete(r.id)).catch(()=>{});await tx('data','readwrite',t=>t.objectStore('data').delete(IDBKeyRange.bound(`pic:${r.id}:`,`pic:${r.id}:\uffff`))).catch(()=>{});if(!await shared(id))await wipe(id)}
async function twin(r){const id=(r.src||r.id)+'~'+Date.now().toString(36),q={...r,id,src:r.src||r.id,used:r.used-1,copy:true,shots:[]};for(const[i,s]of(r.shots||[]).entries()){const b=await tx('data','readonly',t=>t.objectStore('data').get(s.k));if(!b)continue;const k=`pic:${id}:${s.t+i}`;await tx('data','readwrite',t=>t.objectStore('data').put(b,k));q.shots.push({...s,k})}await tx('meta','readwrite',t=>t.objectStore('meta').put(q));return id}
let tick=0;function touch(){if(!open_)return;clearTimeout(tick);const rec=open_,me=S;tick=setTimeout(()=>{if(S===me)flush(rec)},700)}
// the button in the corner: everything so far goes into the project now
async function saveNow(b){if(!S||b.dataset.run)return;const me=S;let job;if(open_){clearTimeout(tick);const rec=open_;job=tx('meta','readwrite',t=>t.objectStore('meta').put(Object.assign(rec,state()))).then(()=>true,()=>false)}else job=saving?saveP:keep(true);const ok=await fx.saved(b,job);if(S===me)toast(ok&&await job?'Saved':'This project could not be saved here')}
function flush(rec){Object.assign(rec,state());return tx('meta','readwrite',t=>t.objectStore('meta').put(rec)).catch(()=>{})}
$('#picc').onclick=()=>$('#pic').close();
const opened=new Set();
async function viewShot_(r,s,leaf){const D=$('#pic');let b=null;try{b=await tx('data','readonly',t=>t.objectStore('data').get(s.k))}catch(e){}const u=b&&URL.createObjectURL(b);$('#pici').src=/pdf$/.test(s.n)?s.th:u||s.th;$('#pict').textContent=s.l||'Picture';$('#picd').hidden=!b;$('#picd').onclick=()=>saveFile(b,s.n,/pdf$/.test(s.n)?'Report saved in Downloads':'Picture saved');D.onclose=()=>{if(u)URL.revokeObjectURL(u)};
  $('#picx').onclick=async()=>{D.close();if(!fx.still()){const q=leaf.getBoundingClientRect(),h=document.createElement('div');h.className='cutter';document.body.append(h);leaf.style.visibility='hidden';dust(area(q,170,['#cfe5e3','#06383e','#8fcac5','#c79a63','#35d6d6']),h,{inside:false}).then(()=>h.remove());await new Promise(q=>setTimeout(q,900))}r.shots=(r.shots||[]).filter(q=>q.k!==s.k);await tx('data','readwrite',t=>t.objectStore('data').delete(s.k)).catch(()=>{});await tx('meta','readwrite',t=>t.objectStore('meta').put(r)).catch(()=>{});projects()};D.showModal();if(!fx.still())fx.run(D,[{opacity:0,transform:'scale(.75)'},{opacity:1,transform:'none'}],{duration:300,fill:'none'});snd.play('card')}
// a deleted project waits five seconds before it is really gone; Undo brings it back as it was
let gone_=null;
function lift(){const g=gone_;if(!g)return Promise.resolve();gone_=null;clearTimeout(g.t);undoBar(false);return open_&&open_.id===g.r.id?Promise.resolve():dropProject(g.r)}
function undoBar(on){const e=$('#undel');if(!on){if(!e.hidden)fx.run(e,[{opacity:1,transform:'translateX(-50%)'},{opacity:0,transform:'translateX(-50%) translateY(30px)'}],{duration:220}).then(()=>{if(!gone_)e.hidden=true});return}e.hidden=false;fx.run(e,[{opacity:0,transform:'translateX(-50%) translateY(40px) scale(.9)'},{opacity:1,transform:'translateX(-50%)'}],{duration:300,easing:'cubic-bezier(.3,1.4,.5,1)'});fx.run(e.querySelector('u'),[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:5000,easing:'linear'})}
function hold_(r){gone_={r,t:setTimeout(lift,5000)};undoBar(true)}
$('#undob').onclick=async()=>{const g=gone_;if(!g)return;gone_=null;clearTimeout(g.t);undoBar(false);snd.play('good');fx.buzz(15);const P=$('#pl'),was=new Map([...P.children].map(e=>[e.dataset.id,e.getBoundingClientRect()]));await projects();if(!fx.still())for(const e of P.children){const n=e.getBoundingClientRect(),w=was.get(e.dataset.id);if(e.dataset.id===g.r.id)fx.run(e,[{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1.03)',offset:.65},{opacity:1,transform:'none'}],{duration:460,fill:'none'});else if(w&&w.top!==n.top)fx.run(e,[{transform:`translate(${w.left-n.left}px,${w.top-n.top}px)`},{transform:'none'}],{duration:380,fill:'none'})}};
async function projects(){
  let L=[];try{L=await tx('meta','readonly',t=>t.objectStore('meta').getAll())}catch(e){}if(gone_)L=L.filter(q=>q.id!==gone_.r.id);
  if(pat())L=L.filter(r=>r.pat);if(!role)L=[];L.sort((a,b)=>b.used-a.used);$('#pj').hidden=!L.length;$('#s-home').classList.toggle('has',!!L.length);$('#pn').textContent=L.length||'';const P=$('#pl');P.textContent='';home.fit();
  const tops=()=>new Map([...P.children].map(e=>[e.dataset.id,e.getBoundingClientRect()])),settle_=(was,from)=>{if(fx.still())return;for(const e of P.children){const n=e.getBoundingClientRect(),w=was.get(e.dataset.id)||(from&&was.get(from));if(w&&(w.top!==n.top||w.left!==n.left))fx.run(e,[{transform:`translate(${w.left-n.left}px,${w.top-n.top}px)`},{transform:'none'}],{duration:480,fill:'none',easing:'cubic-bezier(.4,0,.2,1.15)'})}};
  for(const r of L){const el=(t,c)=>{const e=document.createElement(t);if(c)e.className=c;return e},d=el('div','pr'),w=el('div','rw'),o=el('button','o'),i=el('img'),t=el('div'),b=el('b'),m=el('small'),m2=el('small'),c=el('button','ic dp'),x=el('button','ic x'),pics=r.shots||[],z=el('button','bz'),y=el('div','tree');
    d.dataset.id=r.id;i.src=r.thumb;i.alt='';b.textContent=(r.name||'No name');m.textContent=[r.copy&&'Copy',r.who,r.when&&'Scan '+r.when].filter(Boolean).join('  ·  ');const n=(r.meas||[]).length;m2.textContent=[(r.size/1048576).toFixed(0)+' MB',n?n+(n===1?' mark':' marks'):''].filter(Boolean).join('  ·  ');
    x.setAttribute('aria-label','Delete '+(r.name||'project'));x.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>';c.hidden=r.v!==2;c.setAttribute('aria-label','Duplicate '+(r.name||'project'));c.innerHTML='<svg viewBox="0 0 24 24"><path d="M9 9h11v11H9zM5 15H4V4h11v1M14.500 12v5M12 14.500h5"/></svg>';
    t.append(b,m,m2);o.append(i,t);o.onclick=()=>{fx.grow(i);openProject(r)};
    x.onclick=()=>{$('#dt').textContent=`${r.name||'This project'}, its marks and its pictures will be removed from this phone. The original scan file is not touched.`;$('#dy').onclick=async()=>{$('#del').close();await lift();if(z.getAttribute('aria-expanded')==='true')await show(false);await rub(d,['#e8f4f2','#9fc9c6','#17a7a9','#cfe5e3','#7fa9ab']).catch(()=>{});const was=tops();d.style.visibility='hidden';hold_(r);await projects();settle_(was)};$('#del').showModal()};
    c.onclick=async()=>{if(c.disabled)return;c.disabled=true;let id=null;const job=twin(r).then(v=>id=v,()=>0);await copy(w,async()=>{await job;const was=tops();await projects();settle_(was,r.id)});if(!id)toast('Phone storage is full. The copy could not be made.')};
    // the pictures of this patient hang below like branches
    z.setAttribute('aria-expanded','false');z.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg><span></span>';z.lastChild.textContent=pics.length?`Pictures ${pics.length}`:'No pictures yet';z.disabled=!pics.length;y.hidden=true;
    const show=open=>{z.setAttribute('aria-expanded',open);if(!open){if(fx.still()){y.hidden=true;return}const h=y.offsetHeight;return fx.run(y,[{height:h+'px',opacity:1},{height:'0px',opacity:0}],{duration:240,fill:'none'}).then(()=>{y.hidden=true;y.textContent=''})}
      y.textContent='';pics.forEach((s,j)=>{const g=el('button','leaf'),p=el('img'),q=el('span'),e1=el('b'),e2=el('small');p.src=s.th;p.alt='';e1.textContent=s.l||'Picture';e2.textContent=new Date(s.t).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});q.append(e1,e2);g.append(p,q);g.onclick=()=>viewShot_(r,s,g);y.append(g);if(!fx.still())fx.run(g,[{opacity:0,transform:'translate(-14px,-10px) rotate(-3deg)'},{opacity:1,transform:'none'}],{duration:320,delay:60+j*70,fill:'backwards',easing:'cubic-bezier(.3,1.4,.5,1)'})});y.hidden=false;if(!fx.still()){const h=y.offsetHeight;fx.run(y,[{height:'0px'},{height:h+'px'}],{duration:260,fill:'none'})}snd.play('branch')};
    z.onclick=()=>show(z.getAttribute('aria-expanded')!=='true');if(opened.has(r.id)&&pics.length)show(true);z.addEventListener('click',()=>{z.getAttribute('aria-expanded')==='true'?opened.add(r.id):opened.delete(r.id)});
    w.append(o,c,x);d.append(w,z,y);P.append(d)}
}
async function openProject(r){
  if(r.v===2){const me=begin(r.name||'Project');restore=r;try{
      const out=r.heads.map(h=>({...h,slices:new Array(h.dims[2])}));let next=0,done=0;
      const get=async()=>{while(next<r.parts.length){const i=next++,p=r.parts[i],b=await tx('data','readonly',t=>t.objectStore('data').get((r.src||r.id)+'#'+i));if(!b)throw 0;const a=await b.arrayBuffer();if(me!==job)return;const q=out[p.x];
        if(p.tex)q.tex=new Uint8Array(a);else{const n=q.w*q.h;for(let j=0;j<p.n;j++)q.slices[p.f+j]=new Int16Array(a,j*n*2,n)}pct(++done/r.parts.length*.97);$('#l-st').textContent='Saved project'}};
      await Promise.all([get(),get(),get()]);if(me!==job)return;for(const q of out)if(q.tex&&q.peak==null)smooth(q.tex,q.td,q);show(me,out)}catch(e){console.warn('project',e);if(me===job)fail('saved')}return}
  let b;try{b=await tx('data','readonly',t=>t.objectStore('data').get(r.src||r.id))}catch(e){}if(!b){screen('load');fail('read');return}
  project=r;const nm=r.name||'Project';if(r.lens.length===1){picked=b;openScan('',nm,b.size,false)}else{let o=0;openScan('',nm,0,false,r.lens.map(n=>{const c=b.slice(o,o+n);o+=n;return c}))}}
let bars=false;let gliding=0,lone=false;const rect=g=>[g.offsetLeft,g.offsetTop,g.offsetWidth,g.offsetHeight];
function setBars(v){glide(()=>{bars=v;lone=false;closeList();document.body.classList.toggle('nobar',!v);document.body.classList.remove('lone')});$('#hm').setAttribute('aria-expanded',v)}
// one large picture and three small ones: the left and bottom bars leave too, the home button brings them back
function setLone(v){if(lone!==v)glide(()=>{lone=v;closeList();document.body.classList.toggle('lone',v)})}
function glide(change){const g=$('#grid'),a=rect(g);change();const b=rect(g);if(S&&S.three&&!xv.on&&(a[2]!==b[2]||a[3]!==b[3])){draw3(true);clearTimeout(settle)}
  if(a[2]&&b[2]&&(a[2]!==b[2]||a[3]!==b[3])&&g.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches){gliding=performance.now()+640;g.animate([{transform:`translate(${a[0]-b[0]}px,${a[1]-b[1]}px) scale(${a[2]/b[2]},${a[3]/b[3]})`},{transform:'none'}],{duration:620,easing:'cubic-bezier(.22,.9,.24,1)'})}}
function screen(s){const had=document.body.dataset.s;document.body.dataset.s=s;if(s==='load'&&had!=='load')fx.load.start();if(s!=='home')$('#np').open=false;else requestAnimationFrame(()=>home.fit());if(s!=='view'){$('#one').hidden=true;document.body.classList.add('nobar')}turn();N&&N.bars(s!=='view'&&s!=='load')}
let where='';
function fail(code){clearInterval(watch);step(null);$('#e-d').textContent=code==='password'||code==='rar'?'':`Version ${VER} · ${code} · ${where} · ${navigator.hardwareConcurrency||'?'} cores · ${navigator.deviceMemory||'?'} GB · Chrome ${(/Chrome\/(\d+)/.exec(navigator.userAgent)||[])[1]||'?'}`;busy=false;for(const w of crew)w.terminate();crew=[];if(worker){worker.terminate();worker=null}const e=ERR[code]||ERR.read;$('#e-ta').textContent='Could not open this scan';$('#e-en').textContent=e[0];screen('error');requestAnimationFrame(()=>oops($('#oops')))}
// a background worker where the host allows one, otherwise the same reader on this page
function startWorker(inline){
  const local=()=>{const sc={},w={postMessage:m=>setTimeout(()=>sc.onmessage&&sc.onmessage({data:m})),terminate(){sc.onmessage=null;w.onmessage=null}};sc.post=m=>setTimeout(()=>w.onmessage&&w.onmessage({data:m}));window.__wk(sc);return w};
  if(inline)return Promise.resolve(local());
  return new Promise(res=>{let w;try{w=new Worker(URL.createObjectURL(new Blob(['self.post=function(m,t){self.postMessage(m,t)};('+window.__wk+')(self)'],{type:'text/javascript'})))}catch(e){return res(local())}
    const t=setTimeout(()=>{w.terminate();res(local())},15000);
    w.onerror=e=>{e.preventDefault&&e.preventDefault();clearTimeout(t);w.terminate();res(local())};
    w.onmessage=()=>{clearTimeout(t);w.onerror=null;res(w)}});
}
let study='';
// honest progress: 92% is reading the files, the rest is building the 3D view
function pct(f){const p=Math.round(clamp(f,0,1)*100);$('#bar').setAttribute('aria-valuenow',p);$('#bar i').style.transform=`scaleX(${p/100})`;fx.load.to(clamp(f,0,1))}
const VER='2.9';let saving=null,watch=0,beat=0;
$('#ver').textContent='Version '+VER;
function begin(name){lift();$('#bar').classList.remove('wait');if(S&&open_){clearTimeout(tick);flush(open_)}open_=null;if(saving)saving.stop=true;for(const w of crew)w.terminate();crew=[];if(worker)worker.terminate();worker=null;S=null;all=[];meas=[];busy=true;gl.d=null;$('#l-name').textContent=name||'';pct(0);$('#l-st').textContent='';screen('load');return++job}
let clock={};const lap=k=>{const t=performance.now();clock[k]=(t-clock.at)/1000;clock.at=t};
function show(me,series){clearInterval(watch);if(clock.on){lap('build');clock.on=false;for(const s of series)s.read.time={find:clock.find||0,read:clock.read||0,build:clock.build}}for(const w of warm)w.then(x=>x.terminate());warm=[];step(null);gentle=false;pct(1);$('#l-st').textContent='Ready';setTimeout(()=>{if(me!==job)return;busy=false;for(const w of crew)w.terminate();crew=[];worker=null;all=series;screen('view');pick(0);setBars(true);keep();{const c=!fx.still();if(c)fx.patient({name:S.meta.name||'Scan',who:S.who,when:S.when},place($('#who')));if(S.three)fx.arrive(['ax','d3','sa','co'].map(k=>pane[k]).filter(e=>e.offsetWidth),c?fx.PATIENT:0)}if(N)N.loaded()},200+fx.load.done())}
let crew=[],warm=[];
const poolSize=()=>clamp((navigator.hardwareConcurrency||4)-1,2,4);
function warmUp(){if(gentle||warm.length)return;for(let i=0;i<poolSize();i++)warm.push(startWorker())}
// where the bytes come from: a chosen file, or the Android app
const viaUrl=async b=>{const u=URL.createObjectURL(b);try{return await(await fetch(u)).arrayBuffer()}finally{URL.revokeObjectURL(u)}};
const fromBlob=(b,safe)=>({size:b.size,read:async(o,n)=>new Uint8Array(await(safe?viaUrl(b.slice(o,o+n)):b.slice(o,o+n).arrayBuffer()))});
const fromApp=(url,size)=>({size,read:async(o,n)=>{const r=await fetch(url+'?r='+o+'-'+n);if(!r.ok)throw 0;const d=new Uint8Array(await r.arrayBuffer());if(d.length!==n)throw 0;return d}});
// the list at the end of a ZIP says where every file is, so many can be read at once
async function zipList(src){
  const n=Math.min(src.size,65557),t=await src.read(src.size-n,n),v=new DataView(t.buffer,t.byteOffset,n);let e=n-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)return null;
  let cnt=v.getUint16(e+10,true),len=v.getUint32(e+12,true),at=v.getUint32(e+16,true);const big=(d,o)=>d.getUint32(o,true)+d.getUint32(o+4,true)*4294967296;
  if(at===0xffffffff||cnt===0xffff||len===0xffffffff){if(e<20||v.getUint32(e-20,true)!==0x07064b50)return null;const z=await src.read(big(v,e-12),56),q=new DataView(z.buffer,z.byteOffset,56);if(q.getUint32(0,true)!==0x06064b50)return null;cnt=big(q,32);len=big(q,40);at=big(q,48)}
  const c=await src.read(at,len),d=new DataView(c.buffer,c.byteOffset,len),L=[],td=new TextDecoder();let p=0;
  for(let i=0;i<cnt;i++){if(p+46>len||d.getUint32(p,true)!==0x02014b50)return null;const fl=d.getUint16(p+8,true),m=d.getUint16(p+10,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),name=td.decode(c.subarray(p+46,p+46+nl));let cs=d.getUint32(p+20,true),us=d.getUint32(p+24,true),of=d.getUint32(p+42,true);
    for(let x=p+46+nl,X=x+xl;x+4<=X;){const id=d.getUint16(x,true),z=d.getUint16(x+2,true);if(id===1){let y=x+4;if(us===0xffffffff){us=big(d,y);y+=8}if(cs===0xffffffff){cs=big(d,y);y+=8}if(of===0xffffffff)of=big(d,y)}x+=4+z}
    p+=46+nl+xl+cl;if(name.endsWith('/')||JUNK.test(name)||/(^|\/)(DICOMDIR|\._[^/]*)$|__MACOSX\//.test(name)||us<140)continue;if(fl&1)throw{code:'password'};
    L.push({size:cs,zip:m===8,full:us,bad:m!==0&&m!==8,get:async()=>{const h=await src.read(of,Math.min(30+nl+xl+64+cs,src.size-of)),g=new DataView(h.buffer,h.byteOffset),o=30+g.getUint16(26,true)+g.getUint16(28,true);return o+cs<=h.length?h.slice(o,o+cs):src.read(of+o,cs)}})}
  return L}
// a note of the step under way: if the phone kills the page, the next start can say so and go easier
const step=t=>{try{t?localStorage.setItem('dento-step',JSON.stringify([t,Date.now()])):localStorage.removeItem('dento-step')}catch(e){}};
let gentle=false;try{const v=JSON.parse(localStorage.getItem('dento-step')||'null');if(v&&Date.now()-v[1]<9e5){const l=v[0]!=='choosing';gentle=l;$('#hint').textContent=l?`The phone closed this page while loading (${v[0]}), most likely for lack of memory. Close other apps and open the scan again. It will now load one file at a time.`:'The phone closed this page while the folder was being chosen. Close other apps and try again, or make the folder a ZIP in My Files and open that.';$('#hint').hidden=false}}catch(e){}step(null);
addEventListener('pagehide',()=>step(null));
// Chrome can hand over the folder itself, so files are read one by one instead of all being collected first
async function fromFolder(){
  let h;step('choosing');try{h=await window.showDirectoryPicker({id:'scans',mode:'read'})}catch(e){step(null);if(e&&e.name==='AbortError')return true;return false}
  const me=begin(h.name);$('#l-st').textContent='Finding files';$('#bar').classList.add('wait');const t0=performance.now();const L=[];
  const walk=async(d,n)=>{for await(const x of d.values()){if(me!==job)return;if(x.kind==='directory'){if(n<6)await walk(x,n+1)}else if(!JUNK.test(x.name)&&!/^(DICOMDIR$|\.)/i.test(x.name)){L.push({name:x.name,size:0,arrayBuffer:async()=>(await x.getFile()).arrayBuffer()});if(L.length%20===0)$('#l-st').textContent=L.length+' files found'}}};
  try{await walk(h,0)}catch(e){console.warn('folder',e);if(me===job&&!L.length){where='folder '+(e&&e.name);fail('read');return true}}
  $('#bar').classList.remove('wait');if(me!==job)return true;clock={find:(performance.now()-t0)/1000,found:true};where=`folder ${L.length} files, ${((performance.now()-t0)/1000).toFixed(1)} s`;if(!L.length){fail('nodicom');return true}
  if(L.length===1){try{picked=new File([await L[0].arrayBuffer()],L[0].name)}catch(e){fail('read');return true}openScan('',L[0].name,picked.size,false)}else openScan('',h.name,0,false,L);return true}
window.openScan=async(url,name,size,low,files,lead,again)=>{
  const want=again?again.want:files&&study;study='';const me=begin(name),file=again?again.file:picked,level=again?again.level:gentle?1:0,safe=level>0;picked=null;restore=again?again.restore:project;project=null;
  // if nothing moves for a while, start over one file at a time; if that stops too, say where
  if(!again){if(clock.found){clock.found=false}else clock={};clock.at=performance.now();clock.on=true}
  let room=0;const keepBack=restore,tap=t=>{beat=performance.now();if(t){where=['fast ','safe ','inline '][level]+t;step(where)}};tap('start');clearInterval(watch);
  watch=setInterval(()=>{if(me!==job||document.body.dataset.s!=='load'){clearInterval(watch);return}if(document.hidden){beat=performance.now();return}
    if(performance.now()-beat>[12000,20000,60000][level]+room/2e3){clearInterval(watch);console.warn('stalled',where);if(level>1)fail('stuck');else openScan(url,name,size,low,files,lead,{want,file,restore:keepBack,level:level+1})}},1000);
  const mem=navigator.deviceMemory||4,budget=low?9e7:gentle?1.3e8:mem>=8?4.2e8:mem>=4?2.6e8:1.4e8,live=()=>me===job;
  const hire=async()=>{const w=await(level<1&&warm.length?warm.pop():startWorker(level>1));if(!live()){w.terminate();throw 0}crew.push(w);w.onerror=()=>live()&&fail('memory');w.wait=null;
    w.onmessage=e=>{const m=e.data;if(!live())return;tap();if(m.t==='ack'||m.t==='part'){const f=w.wait;w.wait=null;f&&f(m)}else if(m.t==='count'){if(w.solo)$('#l-st').textContent=m.count+' slices'}else if(m.t==='building'){tap('building');room=3e7;$('#l-st').textContent='Building 3D view';pct(.95)}else if(m.t==='error'){console.warn('scan',m.code,m.detail);fail(m.code)}else if(m.t==='done')show(me,m.series)};
    w.ask=(m,t)=>new Promise(r=>{w.wait=r;w.postMessage(m,t||[])});w.postMessage({t:'start',study:want||'',lead:!!lead,budget});return w};
  try{
    let list=null,src=null;
    if(files)list=files.map(f=>({size:f.size||0,get:async()=>new Uint8Array(safe&&f instanceof Blob?await viaUrl(f):await f.arrayBuffer())}));
    else{src=file?fromBlob(file,safe):size>0?fromApp(url,size):null;
      if(src)try{const h=await src.read(0,Math.min(4,src.size));if(h[0]===0x52&&h[1]===0x61&&h[2]===0x72||h[0]===0x37&&h[1]===0x7a){fail('rar');return}
        if(h[0]===0x50&&h[1]===0x4b)list=await zipList(src);else if(file)list=[{size:src.size,get:()=>src.read(0,src.size)}]}catch(e){if(e&&e.code){fail(e.code);return}list=null}}
    if(!live())return;
    if(list&&!list.length){fail('nodicom');return}
    if(list){
      const few=list.length<12,most=few||safe?1:poolSize();room=Math.max(...list.map(x=>x.full||x.size||0));let bad=0,done=0,held=0,got=0;const n=list.length,free=[],lineup=[],mems=new Map();
      const give=w=>{const f=lineup.shift();f?f(w):free.push(w)},take=()=>free.length?Promise.resolve(free.pop()):new Promise(r=>lineup.push(r));
      tap('worker');$('#l-st').textContent=`0 of ${n} files`;const crewed=[];let only=null,bin=0,weight=list.reduce((t,x)=>Math.max(t,x.full||x.size),0),ready=null;const opened=new Promise(r=>ready=r);
      const greet=w=>{crewed.push(w);if(only)w.postMessage({t:'study',study:only});if(bin)w.postMessage(bin);give(w)};
      // the first picture tells how large the whole will be, and for a tapped slice whose scan it is
      const learn=s=>{if(!s||ready.done)return;ready.done=true;if(lead){only=s.study;for(const w of crewed)w.postMessage({t:'study',study:only})}
        if(s.frames===1&&n>8){let b=1;while(s.rows*s.cols*2*n/(b*b)>budget&&b<8)b*=2;if(b>1){bin={t:'bin',bin:b,rows:s.rows,cols:s.cols};for(const w of crewed)w.postMessage(bin)}}ready()};
      const one=async x=>{let d=null;try{if(x.bad)throw 0;d=await x.get();weight=Math.max(weight,d.length)}catch(e){bad++}if(!live())throw 0;
        if(d){const w=await take();if(!live())throw 0;const r=await w.ask({t:'file',d,zip:x.zip,size:x.full},[d.buffer]);give(w);got+=r.n;held+=r.mem-(mems.get(w)||0);mems.set(w,r.mem);learn(r.seen);if(held>budget){held=0;mems.clear();for(const q of crewed)q.postMessage({t:'compact'})}}
        done++;tap(`file ${done} of ${n}`);pct(done/n*.92);$('#l-st').textContent=`${done} of ${n} files`};
      const staff=Array.from({length:most},()=>hire().then(greet));await Promise.race(staff);if(!live())return;
      const par=few||safe?1:16,m=lead?0:n>>1,rest=list.filter((_,i)=>i!==m);let next=0;
      const main=one(list[m]).then(()=>{if(!ready.done)ready()});if(lead||par===1)await main; // a tapped slice names the scan before others are read
      await Promise.all([main,...Array.from({length:Math.min(par,rest.length)},async(_,i)=>{if(i>3)await opened;if(i>=clamp(Math.floor(6e7/(weight||1)),2,16))return;while(next<rest.length)await one(rest[next++])})]);await Promise.all(staff);if(!live())return;
      if(bad===n){fail('read');return}
      tap('joining');lap('read');const parts=[];for(const w of crewed)parts.push((await w.ask({t:'part'})).p);if(!live())return;
      const first=crewed[0];for(const w of crewed)if(w!==first)w.terminate();crew=[first];const tr=[];for(const p of parts)for(const x of p.series)for(const q of x.slices)tr.push(q.d.buffer);
      first.postMessage({t:'merge',parts,err:bad?'partial':null},tr);return;
    }
    // no random access: read the file from start to end
    const w=await hire();w.solo=true;const send=(d,last)=>w.ask({t:'chunk',d,last},[d.buffer]);
    tap('stream');const u2=file?URL.createObjectURL(file):url,r=await fetch(u2);if(!r.ok)throw 0;const rd=r.body.getReader();let got=0,parts=[],pn=0;
    const flush=async()=>{const b=new Uint8Array(pn);let o=0;for(const p of parts){b.set(p,o);o+=p.length}parts=[];pn=0;await send(b,false)};
    for(;;){const{done,value}=await rd.read();if(!live())return;if(done)break;got+=value.length;parts.push(value);pn+=value.length;if(pn>1<<20)await flush();if(!live())return;if(size>0)pct(Math.min(1,got/size)*.92)}
    if(!got)throw 0;if(pn)await flush();w.ask({t:'chunk',d:new Uint8Array(0),last:true});
  }catch(e){if(live()&&document.body.dataset.s==='load'){if(e)console.warn('open',e);fail('read')}}
};
{const np=$('#np'),sm=np.querySelector('summary'),C=[$('#open'),$('#openf')],mid=$('#npm'),fold=v=>{np.open=v;$('#s-home').classList.toggle('open',v);home.fit()};let busy=false;const shut=async()=>{if(!np.open||busy)return;busy=true;try{await join(()=>fold(false),sm,C,mid)}finally{busy=false}};np.shut=shut;
sm.addEventListener('click',e=>{e.preventDefault();if(busy)return;if(np.open)shut();else split(()=>fold(true),sm,C,mid)});
addEventListener('pointerdown',e=>{if(np.open&&!e.target.closest('#np,#pj,#chip'))shut()},true);mid.onclick=()=>shut()}
window.goBack=()=>{const b=document.body.dataset.s;for(const d of document.querySelectorAll('dialog'))if(d.open){if(d.id==='pin')$('#pc').click();else d.close();return true}if(b==='home'){if($('#np').open){$('#np').shut();return true}if(home.goal){home.go(0);return true}if(leavingNow())return true;if(role){exit();return true}return false}if(b==='view'&&!$('#th').hidden){chart(null);return true}if(b==='view'&&xv.on){xv.close();layout();return true}if(b==='view'&&big&&S.three&&!pat()){big=false;layout();return true}if(b==='view'&&focus&&S.three&&!pat()){focus=false;layout();setLone(false);return true}if(b==='view'&&!bars){setBars(true);return true}if(offering)offering.finish();const bye=leaving(),tn=turned;job++;for(const w of crew)w.terminate();crew=[];worker=null;busy=false;if(S&&saving)saving.last=state();if(S&&open_){clearTimeout(tick);flush(open_)}open_=null;S=null;all=[];gl.d=null;screen('home');projects();if(bye)fx.leave(bye,tn);return true};
// small copies of what is on the screen, for the pictures that fly
function thumb(k){const c=document.createElement('canvas'),e=k==='xv'?$('#xp'):pane[k],b=box(e),s=Math.min(1,520/Math.max(b.width,1));c.width=Math.max(1,b.width*s);c.height=Math.max(1,b.height*s);const x=c.getContext('2d');x.fillStyle='#04161a';x.fillRect(0,0,c.width,c.height);try{if(k==='d3')draw3(true);const [w,h]=[c.width,c.height];for(const q of e.querySelectorAll('canvas'))if(q.width)x.drawImage(q,0,0,w,h)}catch(e){}return c}
function leaving(){if(!S||document.body.dataset.s!=='view'||fx.still())return null;return['ax','d3','sa','co'].filter(k=>pane[k].offsetWidth).map(k=>({pic:thumb(k),at:place(pane[k])}))}
const goal=()=>bars?place($('#down')):place($('#hm'));
function flash(k){if(!S)return;if(fx.quiet()){snd.play('shutter',true);return}const e=k==='xv'?$('#xp'):pane[k];if(e.offsetWidth)fx.shot(thumb(k),place(e),goal())}

function pick(i){
  xv.reset();$('#th').hidden=true;$('#bl').hidden=true;S=all[i];S.cd=[0,1,2].map(a=>S.dims[S.map[a].src]);S.cs=[0,1,2].map(a=>S.sp[S.map[a].src]);
  meas=[];cur=S.cd.map(d=>d>>1);thr=(S.thr-S.lo)/(S.hi-S.lo);thr=clamp(thr,.05,.92);mode3=0;
  gl.reset();if(S.three)gl.load(S);
  document.body.classList.toggle('two',!S.three);main=S.three?'d3':'ax';big=!S.three;focus=false;setTool('cross');
  $('#thr').value=thr*1000;$('#cut').value=0;$('#v-name').textContent=S.meta.name||'Scan';
  const d=S.meta.date;S.when=/^\d{8}$/.test(d)?`${d.slice(6)}/${d.slice(4,6)}/${d.slice(0,4)}`:'';S.who=person();names();
  const sel=$('#ser');sel.hidden=all.length<2;sel.innerHTML='';all.forEach((s,j)=>{const o=document.createElement('option');o.value=j;o.textContent=(s.desc||s.mod||'Series')+(s.three?` · 3D ${s.dims[2]}`:' · 2D');o.selected=j===i;sel.append(o)});
  const w=S.warn,t=[];if(w.includes('gap'))t.push('Some slices are missing in this file. Lengths may be wrong.');if(w.includes('partial'))t.push('Some files in this ZIP could not be read.');if(!S.known&&S.three)t.push('Left/right is not marked in this file.');
  const one=S.read.slices===1&&/^(CT|OT|)$/.test(S.mod)&&all.length===1;$('#one').hidden=!one;study=one?S.study:'';
  $('#warn').textContent=t.join(' ');$('#warn').hidden=!t.length;
  resetView();
}
function wl(a,b){lutV++;lo=a;hi=Math.max(b,a+1);const k=255/(hi-lo);for(let i=0;i<65536;i++){let v=(i-32768-lo)*k;v=v<0?0:v>255?255:v|0;if(S.inv!==inv)v=255-v;lut[i]=0xff000000|v<<16|v<<8|v}}
function autoWL(){const s=S;if(s.three&&s.peak!=null&&s.hi-s.lo>1500&&s.peak>s.lo+200&&s.peak<s.thr){wl(Math.max(s.lo,s.peak-620),Math.min(s.hi,s.peak+2050));return}if(s.ww>1&&s.wc!=null){const c=s.wc-s.off;wl(c-s.ww/2,c+s.ww/2)}else wl(s.lo,s.hi)}
function preset(p){const s=S,r=s.hi-s.lo;if(p==='inv'){inv=!inv;wl(lo,hi)}else if(p==='auto')autoWL();else if(p==='bone')wl(s.soft,s.hi);else wl(s.lo+r*.02,s.thr+(s.hi-s.thr)*.25);paintSlices()}
function resetView(){inv=false;for(const k in PL)view[k]={z:1,x:0,y:0,slab:0,ip:'avg',split:1};gl.reset();$('#cut').value=0;autoWL();layout()}
// age as recorded, else worked out from the birth date on the day of the scan
function person(){const m=S.meta;let a='';const g=/^0*(\d+)([YMWD])$/.exec(m.age);if(g)a=g[1]+g[2];
  else if(/^\d{8}$/.test(m.born)&&/^\d{8}$/.test(m.date)){const y=Math.floor((+m.date-+m.born)/10000);if(y>0&&y<130)a=y+'Y'}
  return[a,/^[MFO]$/.test(m.sex)?m.sex:''].filter(Boolean).join(' / ')}
const home=makeHome();
const xv=makeXV({S:()=>S,id:()=>job+'.'+all.indexOf(S),slice:at=>slice('ax',at,'x'),layout:()=>layout(),toast:t=>toast(t),touch:()=>touch(),fill:()=>fill(),loc:(e,el)=>loc(e,el),save:k=>saveX(k),pop:k=>pop(k)});
// two ways in: a patient sees the plain 3D view, a doctor all the tools after a PIN.
// The page has no server, so this keeps the tools out of a patient's way; it is not a safe for secrets
const mix=t=>{let a=0x9e3779b9,b=0x85ebca6b;for(let r=0;r<4000;r++)for(let i=0;i<t.length;i++){const c=t.charCodeAt(i)+r;a=Math.imul(a^c,2654435761)>>>0;b=Math.imul(b^c,1597334677)>>>0;a^=b>>>13;b^=a>>>16}return(a>>>0).toString(36)+(b>>>0).toString(36)},KEY='5pftq1ga19xc';
let role='';try{const v=localStorage.getItem('dento-role');role=v==='pat'?'pat':v==='doc:'+KEY?'doc':''}catch(e){}
const pat=()=>role==='pat';
function setRole(r){role=r;try{r?localStorage.setItem('dento-role',r==='doc'?'doc:'+KEY:r):localStorage.removeItem('dento-role')}catch(e){}document.body.classList.toggle('pat',r==='pat');document.body.classList.toggle('norole',!r);$('#chip b').textContent=r==='pat'?'Patient view':'Doctor view';$('#np').open=false;home.go(0,true);projects()}
let focus=false,opt={lines:true,let:true,name:true,save:true,smooth:true,anim:true,snd:true,col:{}};try{opt=Object.assign(opt,JSON.parse(localStorage.getItem('dento')||'{}'))}catch(e){}
function names(){const n=S.meta.name||'No name';$('#v-name').textContent=opt.name?n:'Patient';$('#v-sub').textContent=opt.name?S.who:'';pane.d3.querySelector('small').textContent=opt.name?[S.meta.name,S.who.replace(' / ',' ')].filter(Boolean).join(' '):''}
function setMax(){if(!N)try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else{const p=document.documentElement.requestFullscreen();p&&p.then(()=>screen_.orientation.lock('landscape')).catch(()=>{});setBars(false)}}catch(e){setBars(false)}else setBars(false)}
const toSlice=()=>{if(main==='d3'){main='ax';if(S.three&&big)big=true}};
function rail(k){if(k==='views'&&listOf==='views')return closeList();const was=popped;pop(null);if(xv.on&&k!=='rep'&&k!=='views'){xv.close();if(tool===k)tool='cross'}
  if(k==='len'){if(was==='mea')return;toSlice();layout();if(PEN.includes(tool)||tool==='nerve')pop('mea');else setTool(S.spacing?'len':'arrow')}
  else if(k==='wl'){if(was==='wl'){setTool('cross');return}toSlice();layout();setTool('wl')}
  else if(k==='rep'){$('#rs').textContent=`${S.three?'Four views':'One image'}, scan details and ${meas.length} mark${meas.length===1?'':'s'} go into the PDF.`;$('#rn').value=notes;$('#rep').showModal()}
  else if(k==='views')menu('views',$('[data-r=views]'),[['Four views',!xv.on&&!big&&!focus,()=>{big=focus=false;setLone(false)}],['One large, three small',!xv.on&&!big&&focus,()=>{big=false;focus=true;if(bars)setLone(true)}],...['ax','co','sa','d3'].map(x=>[x==='d3'?'3D only':PL[x].n+' only',!xv.on&&big&&main===x,()=>{main=x;big=true;setLone(false)}]),...['pan','ceph'].map(x=>[XN[x],xv.on===x,()=>x])],true)
}
function menu(id,btn,items,relay){const L=$('#list');if(listOf===id)return closeList();pop(null);L.textContent='';
  for(const[t,on,f]of items){const b=document.createElement('button');b.textContent=t;b.setAttribute('role',relay?'menuitemradio':'menuitem');if(relay)b.setAttribute('aria-checked',on);b.onclick=()=>{closeList();const x=f();if(relay){if(x)return xv.open(x);xv.close();layout()}};L.append(b)}
  L.classList.toggle('side',!!relay);L.hidden=false;listOf=id;const b=place(btn);L.style.maxHeight=VH()-16+'px';L.style.left=clamp(relay?b.right+8:b.right-196,8,VW()-204)+'px';L.style.top=clamp(relay?b.top:b.bottom+8,8,Math.max(8,VH()-L.offsetHeight-8))+'px'}
let mark=null;async function loadMark(){if(mark)return;await document.fonts.ready;const g=$('#s-load .logo').cloneNode(true);g.removeAttribute('class');for(const[k,v]of[['xmlns','http://www.w3.org/2000/svg'],['width','274'],['height','300'],['fill','#d9eeec']])g.setAttribute(k,v);const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(g.outerHTML);try{await i.decode();mark=i}catch(e){}}
// every picture and PDF carries the same details in the same places as the centre's own prints
const info=()=>{const p=S.print||{},m=S.meta,v=(a,b)=>a==null?b||'':a;return{name:opt.name?v(p.name,[m.name,S.who.replace(' / ',' ')].filter(Boolean).join(' ')):'',id:v(p.id,m.id),date:v(p.date,S.when.replace(/\//g,'-'))}};
function fit(c,t,x,y,max,px,al){c.textAlign=al;let f=px;do{c.font=`650 ${f}px Dento,sans-serif`;f*=.94}while(c.measureText(t).width>max&&f>px*.45);c.fillText(t,x,y)}
const TOP=186,LOW=196,PAPER='#06383e',INK='#e9f7f5',SOFT='#a9d4d1';
function head(c,W,k){const d=info();c.fillStyle=INK;c.textBaseline='alphabetic';fit(c,d.name,40*k,56*k,W*.4,31*k,'left');fit(c,d.id,W*.486,56*k,W*.2,31*k,'center');fit(c,d.date,W*.763,56*k,W*.24,31*k,'center');
  c.textAlign='center';c.font=`${46*k}px W,serif`;c.fillText('The Dentoscans',W/2,120*k);c.fillStyle=SOFT;c.font=`500 ${24*k}px Dento,sans-serif`;c.fillText('See Well.. Treat Better..!',W/2,157*k)}
// the logo stands beside the centre's name, the two together in the middle
function foot(c,W,y,k){const a='The Dentoscans - Maxillofacial Imaging Center',b='Gobichettipalayam - 9940170888';c.textBaseline='alphabetic';c.font=`650 ${33*k}px Dento,sans-serif`;const w=c.measureText(a).width,l=mark?100*k:0,g=mark?26*k:0,x=(W-w-l-g)/2,m=x+l+g+w/2;if(mark)c.drawImage(mark,x,y+31*k,l,l*300/274);c.fillStyle=INK;c.textAlign='center';c.fillText(a,m,y+79*k);c.fillText(b,m,y+124*k)}
// the name lies lightly and level over every picture that leaves the viewer (once, in the middle, also where there are four views)
function stamp(c,x,y,w,h){c.save();c.textAlign='center';c.textBaseline='middle';const z=Math.min(w*.088,h*.17);c.font=z+'px W,serif';c.lineJoin='round';c.lineWidth=Math.max(1.500,z*.022);c.strokeStyle='rgba(0,25,28,.34)';c.strokeText('The Dentoscans',x+w/2,y+h/2);c.fillStyle='rgba(255,255,255,.27)';c.fillText('The Dentoscans',x+w/2,y+h/2);c.restore()}
async function sheet(w,h,draw,angle,note){await loadMark();const k=w/1600,W=Math.round(w+80*k),o=document.createElement('canvas'),t=Math.round(TOP*k);o.width=W;const low=note?46*k:0;o.height=t+h+Math.round(LOW*k+low);const c=o.getContext('2d');c.fillStyle=PAPER;c.fillRect(0,0,o.width,o.height);for(const r of await draw(c,Math.round(40*k),t)||[[Math.round(40*k),t,w,h]])stamp(c,...r);head(c,W,k);c.fillStyle=INK;if(note){c.fillStyle='#ffd98a';fit(c,note,W/2,t+h+38*k,W-80*k,27*k,'center');c.fillStyle=INK}fit(c,angle,40*k,t+h+42*k+low,W*.4,31*k,'left');foot(c,W,t+h+20*k+low,k);return new Promise(f=>o.toBlob(f,'image/jpeg',.93))}
const views=()=>S.three?['ax','co','sa','d3']:['ax'],vname=k=>k==='d3'?'3D':S.three?PL[k].n:{PX:'OPG',DX:'X-ray',CR:'X-ray',IO:'Intraoral'}[S.mod]||'Image',vlabel=(c,k,x,y,px)=>{if(!S.three)return;c.textAlign='left';c.fillStyle=k==='d3'?'#8fb4ff':PL[k].c;c.font=`650 ${px}px Dento,sans-serif`;c.fillText(vname(k),x+px*.6,y+px*1.4)};
function downloads(){if(pat()&&S.three)return menu('down',$('#down'),[['3D picture',0,()=>full('d3')],...(gl.ok?[['Turning 3D video',0,()=>film()]]:[])]);menu('down',$('#down'),[...(S.three?[['All four in one picture',0,allViews],['Four separate pictures',0,async()=>{await fourIn();if(!S)return;const L=[];for(const k of views())L.push(await full(k,true));offer(L.filter(Boolean))}]]:[]),...views().map(k=>[vname(k)+' picture',0,()=>full(k)]),...(S.three?['pan','ceph',].map(k=>[XN[k]+' picture',0,()=>saveX(k)]):[]),...(S.three&&gl.ok?[['Turning 3D video',0,()=>film()]]:[]),['Report PDF',0,()=>rail('rep')],['Edit name, ID, date',0,details]])}
function details(){const d=info();$('#d-name').value=opt.name?d.name:'';$('#d-id').value=d.id;$('#d-date').value=d.date;$('#det').showModal()}
// one view at full size, whatever its size on the screen
async function full(k,quiet){const nm=vname(k);if(!quiet)flash(k);await loadMark();if(!S)return;const w=1600,h=S.three?1200:clamp(Math.round(w*S.cd[1]*S.cs[1]/(S.cd[0]*S.cs[0])),500,2200),b=await sheet(w,h,(c,x,y)=>{c.drawImage(viewShot(k,w,h),x,y,w,h)},nm);if(S)paint(k);const f={blob:b,name:`Dentoscans-${nm}-Full.jpg`,label:nm};if(quiet)return f;offer([f])}
async function saveX(k){if(xv.on===k)flash('xv');const w=1600,cv=xv.picture(k,w);offer([{blob:await sheet(w,cv.height,(c,x,y)=>c.drawImage(cv,x,y),XN[k],NOTE[k]),name:k==='pan'?'Dentoscans-Panoramic.jpg':'Dentoscans-Ceph.jpg',label:XN[k]}])}
// one large picture of the four views, each drawn at full size
async function fourIn(){if(fx.quiet())return;const g=place(grid),w=(g.right-g.left)/2,h=(g.bottom-g.top)/2,shown=!big&&!focus&&!xv.on&&!pat();const L=['ax','d3','sa','co'].map((k,i)=>{const x=g.left+(i===1||i===2?w:0),y=g.top+(i>1?h:0);if(shown)return{pic:thumb(k),at:place(pane[k])};const c=document.createElement('canvas'),v=viewShot(k,360,Math.round(360*h/w));c.width=v.width;c.height=v.height;c.getContext('2d').drawImage(v,0,0);return{pic:c,at:{left:x+3,top:y+3,right:x+w-3,bottom:y+h-3}}});paint('d3','ax','co','sa');await fx.four(L)}
async function allViews(){await fourIn();if(!S)return;const w=960,h=720,g=10,b=await sheet(2*w+g,2*h+g,(c,x0,y0)=>{['ax','d3','co','sa'].forEach((k,i)=>{const x=x0+(i%2)*(w+g),y=y0+(i>>1)*(h+g);c.drawImage(viewShot(k,w,h),x,y,w,h);vlabel(c,k,x,y,30)});},'Four views');paint('d3','ax','co','sa');offer([{blob:b,name:'Dentoscans-Four-Views.jpg',label:'Four views'}])}
function railMark(){const on=S&&(xv.on?'views':(PEN.includes(tool)||tool==='nerve')&&main!=='d3'?'len':tool==='wl'&&main!=='d3'?'wl':big&&S.three?'views':focus?'views':'');document.querySelectorAll('#rail [data-r]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===on));$('#lay').setAttribute('aria-pressed',focus&&!big)}
// what changed decides how the views move: a large one flies, a new arrangement turns over like cards
let lay={};function travel(R){const mode=xv.on?'x'+xv.on:big?'big':focus?'focus':'four',o=lay;lay={S,mode,main};if(o.S!==S||!S.three||pat()||document.body.dataset.s!=='view')return;const seen=['ax','d3','sa','co'].map(k=>pane[k]).filter(e=>e.offsetWidth);
  if(o.mode!==mode){if(xv.on)fx.flip(['#xa','#xp'].map(q=>$(q)).filter(e=>e.offsetWidth));else if(o.mode[0]==='x')fx.flip(seen);else if(mode==='big')fx.flight(pane[main],R[main],[]);else if(o.mode==='big')fx.flight(pane[o.main],R[o.main],seen.filter(e=>e!==pane[o.main]));else fx.flip(seen)}
  else if(mode==='focus'&&o.main!==main)for(const e of seen)fx.flight(e,R[e.id.slice(2)],[])}
function layout(){if(!S)return;
  if(pat()&&S.three){main='d3';big=true;focus=false}
  const R={};for(const k in pane)R[k]=rect(pane[k]);
  $('#grid').classList.toggle('focus',focus);
  for(const k in pane)pane[k].classList.toggle('main',k===main);$('#grid').classList.toggle('big',big);
  const is3=main==='d3',ctx_=xv.on?'x':is3?'3':'2';if(layout.c!==ctx_){layout.c=ctx_;$('#rail').scrollTop=0}$('#c3').hidden=!is3||!!xv.on;$('#c2').hidden=$('#c5').hidden=is3||!!xv.on;$('#c4').hidden=!xv.on;travel(R);$('#bm').hidden=!!xv.on||!S.three;$('#bl').hidden=true;starred();stay();if(xv.on){pop(null);railMark();requestAnimationFrame(()=>xv.draw());return}
  if(!is3){const p=PL[main];const r=$('#sl');r.max=S.cd[p.s]-1;r.value=slVal(p);r.style.setProperty('--c',p.c);r.disabled=S.cd[p.s]<2;$('#slrow').hidden=S.cd[p.s]<2}
  for(const t of['len','area'])$(`[data-t=${t}]`).hidden=!S.spacing||!S.three;for(const q of['[data-t=arrow]','[data-t=text]','[data-t=nerve]','#undo'])$(q).hidden=!S.three;const was=popped;pop(null);if(!is3&&S.three)pop(tool==='wl'?'wl':tool==='nerve'||PEN.includes(tool)&&was==='mea'?'mea':null);else if(tool==='wl'&&!is3)pop('wl');marks();railMark();if(N)$('#onet').textContent='Tap the button, then tap “Use this folder”. Next time it opens by itself.';if(S.three)for(const k in PL)chips(k);
  document.querySelectorAll('#c3 [data-m]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===mode3));
  requestAnimationFrame(()=>paint('d3','ax','co','sa'));
}
const slVal=p=>cur[p.s];
const INKS=[['White','#ffffff'],['Yellow','#ffe14d'],['Orange','#ff9a3c'],['Red','#ff5a5a'],['Pink','#ff7be0'],['Green','#4df08a'],['Aqua','#45e6f0'],['Blue','#7db2ff']],PEN=['len','arrow','text','area'],inkOf=t=>opt.col[t]||'#ffffff';
function inks(){document.querySelectorAll('.inks button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===inkOf(tool)))}
let popped=null,nerve=null;
const POPS=['wl','views','mea','thr','cut','xt','xb'],HOME={mea:'[data-r=len]',wl:'[data-r=wl]'};
function pop(k){popped=k;closeList();if(k)$('#toast').hidden=true;for(const n of POPS){const e=$('#pop-'+n);if(n===k){e.classList.remove('out');$('#mn').hidden=tool!=='nerve';$('#mc').hidden=tool==='nerve';if(e.hidden)snd.play('card',true);e.hidden=false;const b=$(HOME[k]||`#rail [data-pop=${k}]`),a=b&&b.offsetWidth?place(b):null,H=$('#pops').offsetHeight;e.style.setProperty('--y',clamp(a?(a.top+a.bottom)/2-$('#pops').offsetTop-e.offsetHeight/2:8,4,Math.max(4,H-e.offsetHeight-8))+'px')}else if(!e.hidden&&!e.classList.contains('out')){e.classList.add('out');setTimeout(()=>{if(e.classList.contains('out')){e.classList.remove('out');e.hidden=true}},document.hidden?0:170)}}
  for(const q in HOME)$(HOME[q]).setAttribute('aria-expanded',q===k);document.querySelectorAll('[data-pop]').forEach(b=>{if(b.hasAttribute('aria-expanded'))b.setAttribute('aria-expanded',b.dataset.pop===k)});fill()}
function marks(){const P=(q,f)=>document.querySelectorAll(q).forEach(b=>b.setAttribute('aria-pressed',f(b)));P('#lines',()=>lines)}
// per-view menus: slice thickness, and how many slices to show side by side
const fine=k=>S.cs[PL[k].s],thick=(k,v)=>v?v.toFixed(1)+' mm':S.spacing?Math.round(fine(k)*1000)+' µm':'1 slice',SPL={1:[1,1],2:[2,1],4:[2,2],9:[3,3]};
function chips(k){const v=view[k];pane[k].querySelector('[data-ls=split]').textContent=SPL[v.split].slice().reverse().join('×');pane[k].querySelector('[data-ls=slab]').textContent=thick(k,v.slab)+(v.slab?' '+v.ip.toUpperCase():'')}
let listOf='';
function closeList(){$('#list').hidden=true;listOf=''}
function openList(k,what,btn){
  const id=k+what;if(listOf===id)return closeList();const L=$('#list'),v=view[k];L.textContent='';
  const add=(t,on,fn,to=L)=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('role','menuitemradio');b.setAttribute('aria-checked',on);b.onclick=()=>{fn();chips(k);closeList();paint(k)};to.append(b)};
  if(what==='slab'){const d=document.createElement('div');L.append(d);for(const m of['avg','max'])add(m.toUpperCase(),v.ip===m,()=>{v.ip=m;if(!v.slab)v.slab=5},d);
    add(thick(k,0),!v.slab,()=>{v.slab=0});if(S.spacing)for(const t of[.3,.5,1,1.5,2,3,5,7.5,10,15,20,25,30,40,50,60,80,100,120])if(t>=fine(k)*1.9)add(t.toFixed(1)+' mm',v.slab===t,()=>{v.slab=t})}
  else for(const n of[1,2,4,9])add(SPL[n].slice().reverse().join('×'),v.split===n,()=>{v.split=n});
  L.hidden=false;listOf=id;const b=place(btn),h=Math.min(L.scrollHeight+4,VH()-16);L.style.maxHeight=VH()-16+'px';
  L.classList.remove('side');L.style.left=clamp(b.left,8,VW()-204)+'px';L.style.top=clamp(b.top-h-4,8,VH()-h-8)+'px';const on=L.querySelector(':scope>[aria-checked=true]');if(on)L.scrollTop=on.offsetTop-h/2;
}
function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>e.hidden=true,2600)}
function setTool(t){tool=t;document.querySelectorAll('#s-view [data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t));pop(t==='wl'?'wl':t==='nerve'||PEN.includes(t)?'mea':null);inks();if(t!=='nerve')nerve=null;railMark()}
let calm=0;
const fill=()=>document.querySelectorAll('input[type=range]').forEach(r=>r.style.setProperty('--p',(r.value-r.min)/((r.max-r.min)||1)*100+'%'));
document.addEventListener('input',fill);
function paint(...k){if(S&&S.three&&Object.values(view).some(v=>v.slab>5)&&!paint.last){quick=true;clearTimeout(calm);calm=setTimeout(()=>{quick=false;paint.last=true;paint('ax','co','sa');paint.last=false},260)}for(const x of k)dirty.add(x);if(!raf)raf=requestAnimationFrame(()=>{raf=0;const d=[...dirty];dirty.clear();if(!S||document.body.dataset.s!=='view')return;if(xv.on){xv.draw();return}for(const x of d)x==='d3'?draw3(true):draw2(x);fill()})}
const paintSlices=()=>{starred();paint('ax','co','sa');touch()};
let still=0;
function draw3(fast,now){if(!shot)ride('d3');
  if(!S.three)return;const b=shot?shot.b:box(pane.d3);if(!b.width)return;const dpr=devicePixelRatio||1,q=shot?shot.dpr:fast?Math.min(.6*dpr,700/Math.max(b.width,b.height),1.2):Math.min(dpr,2,1500/Math.max(b.width,b.height));
  const w=Math.max(1,b.width*q|0),h=Math.max(1,b.height*q|0),pass=n=>gl.draw(w,h,thr,mode3,fast?0:1,n);pass(0);const all_=mode3===1?1:7,mine=++still;
  if(!fast){if(shot||now)for(let n=1;n<Math.min(all_,4);n++)pass(n);else{let n=1;const more=()=>{if(mine!==still||!S||n>=all_)return;pass(n++);requestAnimationFrame(more)};requestAnimationFrame(more)}}
  overlay(b,dpr);clearTimeout(settle);if(fast)settle=setTimeout(()=>S&&draw3(false),200);
}
// slice planes and the orientation cube, drawn over the 3D picture
function overlay(b,dpr){
  const cv=pane.d3.querySelector('.ov'),W=b.width,H=b.height;cv.width=W*dpr;cv.height=H*dpr;const c=cv.getContext('2d');c.scale(dpr,dpr);
  const cy=Math.cos(gl.yaw),sy=Math.sin(gl.yaw),cp=Math.cos(gl.pitch),sp=Math.sin(gl.pitch),r=[cy,sy,0],u=[-sy*sp,cy*sp,cp],f=[-sy*cp,cy*cp,-sp],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],m=Math.min(W,H);
  if(lines&&!pat()){const k=.5/Math.hypot(...S.size)*1.12,B=S.size.map(v=>v*k),P=v=>[W/2+m*gl.zoom*(dot(v,r)+gl.px),H/2-m*gl.zoom*(dot(v,u)+gl.py)];
    for(const n of['ax','co','sa']){const p=PL[n],pos=((cur[p.s]+.5)/S.cd[p.s]*2-1)*B[p.s];c.strokeStyle=p.c;c.lineWidth=1.3;c.globalAlpha=.85;c.beginPath();
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([x,y],i)=>{const v=[0,0,0];v[p.s]=pos;v[p.u]=x*B[p.u]*1.08;v[p.v]=y*B[p.v]*1.08;const q=P(v);i?c.lineTo(...q):c.moveTo(...q)});c.closePath();c.stroke()}
    c.globalAlpha=1}
  for(const q of meas)if(q.t==='nerve'){const k=.5/Math.hypot(...S.size)*1.12,P=q.pts.map(v=>{const n=v.map((x,a)=>((x+.5)/S.cd[a]*2-1)*S.size[a]*k);return[W/2+m*gl.zoom*(dot(n,r)+gl.px),H/2-m*gl.zoom*(dot(n,u)+gl.py)]});c.strokeStyle=c.fillStyle='#ff8a3c';c.lineWidth=3;c.lineJoin='round';c.beginPath();P.forEach((z,i)=>i?c.lineTo(...z):c.moveTo(...z));c.stroke();for(const z of P){c.beginPath();c.arc(...z,3,0,7);c.fill()}}
  if(!S.known||!shot&&tiny('d3'))return;
  const h=17,ox=!shot&&rides('d3')?58:40,oy=H-36,F=[['L',[1,0,0],[0,1,0]],['R',[-1,0,0],[0,-1,0]],['P',[0,1,0],[-1,0,0]],['A',[0,-1,0],[1,0,0]],['S',[0,0,1],[1,0,0]],['I',[0,0,-1],[1,0,0]]];
  for(const[t,n,e]of F){const z=-dot(n,f);if(z<=.02)continue;
    const d=t==='S'?[0,-1,0]:t==='I'?[0,1,0]:[0,0,1],X=[dot(e,r),-dot(e,u)],Y=[-dot(d,r),dot(d,u)],N0=[dot(n,r),-dot(n,u)];
    c.save();c.transform(X[0],X[1],Y[0],Y[1],ox+N0[0]*h,oy+N0[1]*h);const g=30+z*45|0;c.fillStyle=`rgb(${g>>1},${g},${g+4})`;c.fillRect(-h,-h,2*h,2*h);c.strokeStyle='#d9eeec';c.lineWidth=1;c.strokeRect(-h,-h,2*h,2*h);c.fillStyle='#fff';c.font='700 20px Dento,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,1);c.restore()}
}
const off={};
let moving=false,rest=0,rush=false;const go_=()=>{moving=true;clearTimeout(rest);rest=setTimeout(()=>{moving=false;if(S)paint('ax','co','sa')},150)};
function slice(k,at=cur[PL[k].s],tile=0){
  const {slab,ip}=view[k];
  const p=PL[k],W=S.cd[p.u],H=S.cd[p.v],id=k+tile,o=off[id]=off[id]||document.createElement('canvas'),q0=quick&&slab>5,key=[job,all.indexOf(S),at,lutV,slab,ip,q0,opt.smooth,rush=moving&&W*H>15e4].join();if(o.key===key)return o;o.key=key;
  if(o.width!==W||o.height!==H||!o.im){o.width=W;o.height=H;o.cx=o.getContext('2d');o.im=o.cx.createImageData(W,H)}
  const out=new Uint32Array(o.im.data.buffer),raw=!o.v||o.v.length!==W*H?o.v=new Float32Array(W*H):o.v,c=[0,0,0];c[p.s]=at;const vf=p.v===2;c[p.u]=0;c[p.v]=vf?H-1:0;
  const st=[0,0,0],du=[0,0,0],dv=[0,0,0];
  for(let a=0;a<3;a++){const m=S.map[a];st[m.src]=m.flip?S.cd[a]-1-c[a]:c[a];if(a===p.u)du[m.src]=m.flip?-1:1;if(a===p.v)dv[m.src]=(m.flip?-1:1)*(vf?-1:1)}
  const w=S.w,sl=S.slices,half=slab?Math.floor(slab/S.cs[p.s]/2):0;
  if(!half){let n=0;for(let y=0;y<H;y++){let i=st[0]+dv[0]*y,j=st[1]+dv[1]*y,z=st[2]+dv[2]*y;
    if(!du[2]){const a=sl[z],s=du[1]*w+du[0];let q=j*w+i;for(let x=0;x<W;x++,q+=s)raw[n++]=a[q]}
    else{const q=j*w+i;for(let x=0;x<W;x++,z+=du[2])raw[n++]=sl[z][q]}}}
  else{const acc=new Float32Array(W*H),mx=ip==='max';if(mx)acc.fill(-32768);const step=q0?Math.max(1,Math.ceil((2*half+1)/24)):1,m=S.map[p.s];let cnt=0;
    for(let t=-half;t<=half;t+=step){const cc=at+t;if(cc<0||cc>=S.cd[p.s])continue;cnt++;st[m.src]=m.flip?S.cd[p.s]-1-cc:cc;let n=0;
      for(let y=0;y<H;y++){const i=st[0]+dv[0]*y,j=st[1]+dv[1]*y;let z=st[2]+dv[2]*y,q=j*w+i;const s=du[1]*w+du[0];
        for(let x=0;x<W;x++,n++){const v=sl[z][q];if(mx){if(v>acc[n])acc[n]=v}else acc[n]+=v;q+=s;z+=du[2]}}}
    for(let n=0;n<acc.length;n++)raw[n]=mx?acc[n]:acc[n]/cnt}
  if(opt.smooth&&S.three){if(S.nz==null)S.nz=noise(S);const f=half?S.nz/Math.sqrt(Math.min(9,2*half+1)):S.nz;if(f>4)clean(raw,W,H,f,rush)}
  for(let n=0;n<raw.length;n++){const v=raw[n];out[n]=lut[(v<-32768?-32768:v>32767?32767:v|0)+32768]}
  o.cx.putImageData(o.im,0,0);return o;
}
let shot=null; // set while a report picture is drawn at its own size
function geo(k){const p=PL[k],b=shot?shot.b:box(pane[k]),W=S.cd[p.u],H=S.cd[p.v],su=S.cs[p.u],sv=S.cs[p.v],v=view[k];
  const s=Math.min(b.width/(W*su),b.height/(H*sv))*v.z;return{b,W,H,su,sv,s,x0:b.width/2+v.x-W*su*s/2,y0:b.height/2+v.y-H*sv*s/2,vf:p.v===2,p}}
// mean grey value inside an oval, read from the scan itself
function mean(q){const p=PL[q.k],[x0,x1]=[q.a[0],q.b[0]].sort((a,b)=>a-b),[y0,y1]=[q.a[1],q.b[1]].sort((a,b)=>a-b),cx=(x0+x1)/2,cy=(y0+y1)/2,rx=(x1-x0)/2||1,ry=(y1-y0)/2||1;let n=0,t=0;
  for(let v=Math.max(0,Math.ceil(y0));v<=Math.min(S.cd[p.v]-1,y1);v++)for(let u=Math.max(0,Math.ceil(x0));u<=Math.min(S.cd[p.u]-1,x1);u++){if(((u-cx)/rx)**2+((v-cy)/ry)**2>1)continue;
    const c=[0,0,0],k=[0,0,0];c[p.u]=u;c[p.v]=v;c[p.s]=q.s;for(let a=0;a<3;a++)k[S.map[a].src]=S.map[a].flip?S.cd[a]-1-c[a]:c[a];t+=S.slices[k[2]][k[1]*S.w+k[0]];n++}
  return n?Math.round(t/n+S.off):null}
const toScr=(g,u,v)=>[g.x0+(u+.5)*g.su*g.s,g.y0+((g.vf?g.H-1-v:v)+.5)*g.sv*g.s];
const toVox=(g,x,y)=>{const v=(y-g.y0)/(g.sv*g.s)-.5;return[(x-g.x0)/(g.su*g.s)-.5,g.vf?g.H-1-v:v]};
// several neighbouring slices in one view; tap one to go to it
function tileAt(k,i){const p=PL[k],v=view[k],st=Math.max(1,Math.round(Math.max(v.slab,1)/S.cs[p.s]));return cur[p.s]+(i-(v.split>>1))*st}
function tiles(k,c,b){const p=PL[k],[nx,ny]=SPL[view[k].split],tw=b.width/nx,th=b.height/ny,W=S.cd[p.u]*S.cs[p.u],H=S.cd[p.v]*S.cs[p.v],s=Math.min(tw/W,th/H)*.98;
  c.font='600 11px Dento,sans-serif';c.textAlign='right';c.textBaseline='bottom';
  for(let i=0;i<nx*ny;i++){const at=tileAt(k,i),x=(i%nx)*tw,y=(i/nx|0)*th;if(at>=0&&at<S.cd[p.s]){c.drawImage(slice(k,at,i+1),x+(tw-W*s)/2,y+(th-H*s)/2,W*s,H*s);
      c.fillStyle='#fff';c.shadowColor='#000';c.shadowBlur=4;c.fillText(S.spacing?((at-(S.cd[p.s]-1)/2)*S.cs[p.s]).toFixed(1)+' mm':at+1,x+tw-6,y+th-4);c.shadowBlur=0}
    c.strokeStyle=at===cur[p.s]?p.c:'#29474b';c.lineWidth=1;c.strokeRect(x+.5,y+.5,tw-1,th-1)}
  pane[k].querySelector('small').textContent='';if(k===main){$('#slno').textContent=`${cur[p.s]+1} / ${S.cd[p.s]}`;$('#sl').value=slVal(p)}
}
const tiny=k=>focus&&!big&&k!==main; // a small side view: no letters over it
function draw2(k){if(!shot)ride(k);
  if(!S.three&&k!=='ax')return;const cv=shot?shot.cv:pane[k].querySelector('canvas'),g=geo(k),b=g.b;if(!b.width)return;const dpr=shot?shot.dpr:Math.min(devicePixelRatio||1,3);
  const w=b.width*dpr|0,h=b.height*dpr|0;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#000';c.fillRect(0,0,b.width,b.height);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(S.three&&view[k].split>1){tiles(k,c,b);return}
  c.drawImage(slice(k),g.x0,g.y0,g.W*g.su*g.s,g.H*g.sv*g.s);
  // scale marks and machine name on saved pictures, as on the centre's prints
  if(shot&&S.spacing&&view[k].split<2){const m=g.s,y=b.height-1;c.strokeStyle='#e8efee';c.lineWidth=.8;c.globalAlpha=.8;c.beginPath();for(let i=0;i*m<b.width;i++){if(i%10&&m<2.2)continue;const x=i*m+.5;c.moveTo(x,y);c.lineTo(x,y-(i%10?3:8))}c.stroke();c.globalAlpha=1;c.fillStyle='#fff';c.font='650 11px Dento,sans-serif';c.textBaseline='alphabetic';c.textAlign='left';c.fillText('10 mm',10*m+4,y-10);if(S.meta.model){c.textAlign='right';c.fillText(S.meta.model,b.width-6,y-10)}}
  if(!S.three)return;
  const[X,Y]=toScr(g,cur[g.p.u],cur[g.p.v]),colOf=a=>PL[a===2?'ax':a===1?'co':'sa'].c,gap=12;c.lineWidth=1;c.globalAlpha=.7;
  if(opt.lines||shot){c.strokeStyle=colOf(g.p.u);c.beginPath();c.moveTo(X,0);c.lineTo(X,Y-gap);c.moveTo(X,Y+gap);c.lineTo(X,b.height);c.stroke();
  c.strokeStyle=colOf(g.p.v);c.beginPath();c.moveTo(0,Y);c.lineTo(X-gap,Y);c.moveTo(X+gap,Y);c.lineTo(b.width,Y);c.stroke();c.globalAlpha=1;}
  c.font='600 13px Dento,sans-serif';c.textBaseline='middle';c.textAlign='center';
  if(S.known&&(shot||opt.let&&!tiny(k))){c.fillStyle='#f4fbfa';c.shadowColor='#000';c.shadowBlur=4;const l=g.p.l;c.fillText(l[0],!shot&&rides(k)?30:14,b.height/2);c.fillText(l[1],b.width-14,b.height/2);c.fillText(l[2],b.width/2,14);c.fillText(l[3],b.width/2,b.height-(!shot&&rides(k)?34:14));c.shadowBlur=0}
  for(const q of meas)if(q.t==='nerve'){const P=q.pts.map(v=>[toScr(g,v[g.p.u],v[g.p.v]),Math.abs(v[g.p.s]-cur[g.p.s])*S.cs[g.p.s]]);c.lineCap='round';
    for(let i=0;i<P.length;i++){const near=d=>d<=1.5;if(i){c.globalAlpha=near(Math.min(P[i][1],P[i-1][1]))?.95:.3;c.strokeStyle='#ff8a3c';c.lineWidth=3;c.beginPath();c.moveTo(...P[i-1][0]);c.lineTo(...P[i][0]);c.stroke()}
      c.globalAlpha=near(P[i][1])?1:.3;c.fillStyle='#ff8a3c';c.beginPath();c.arc(...P[i][0],4,0,7);c.fill()}c.globalAlpha=1;c.lineCap='butt'}
  if(!shot&&!$('#th').hidden&&$('#th').classList.contains('one')&&TH.g){const q=teethOf()[tooth];if(q&&q.every((v,i)=>v===cur[i])){c.font='700 13px Dento,sans-serif';c.textAlign='center';c.textBaseline='middle';const x=X+22,y=Y-20;c.beginPath();c.roundRect(x-15,y-11,30,22,11);c.fillStyle='rgba(69,230,240,.92)';c.fill();c.fillStyle='#04282d';c.fillText(tooth,x,y+.5)}}
  const label=(t,x,y,col)=>{const tw=c.measureText(t).width+14,tx=clamp(x,tw/2+4,b.width-tw/2-4),ty=clamp(y,16,b.height-16);c.fillStyle='rgba(4,28,32,.88)';c.fillRect(tx-tw/2,ty-12,tw,24);c.fillStyle=col||'#fff';c.fillText(t,tx,ty+1)};
  for(const q of meas)if(q.k===k&&q.s===cur[g.p.s]){const a=toScr(g,...q.a),e=toScr(g,...q.b),du=Math.abs(q.a[0]-q.b[0])*g.su,dv=Math.abs(q.a[1]-q.b[1])*g.sv,up=Math.min(a[1],e[1])-20,mx=(a[0]+e[0])/2;
    const col=q.c||'#fff';c.strokeStyle=c.fillStyle=col;c.lineWidth=2;
    if(q.t==='text'){c.beginPath();c.arc(...a,3,0,7);c.fill();label(q.txt,a[0],a[1]-20,col);continue}
    if(q.t==='area'){c.beginPath();c.ellipse(mx,(a[1]+e[1])/2,Math.abs(a[0]-e[0])/2,Math.abs(a[1]-e[1])/2,0,0,7);c.stroke();label(`${du.toFixed(1)} × ${dv.toFixed(1)} mm · grey ${q.m==null?'…':q.m}`,mx,up,col);continue}
    c.beginPath();c.moveTo(...a);c.lineTo(...e);c.stroke();
    if(q.t==='arrow'){const t=Math.atan2(e[1]-a[1],e[0]-a[0]);c.beginPath();c.moveTo(...e);for(const d of[2.65,-2.65])c.lineTo(e[0]+14*Math.cos(t+d),e[1]+14*Math.sin(t+d));c.fill();continue}
    for(const r of[a,e]){c.beginPath();c.arc(r[0],r[1],4,0,7);c.fill()}
    label(Math.hypot(du,dv).toFixed(1)+' mm',mx,up,col)}
  pane[k].querySelector('small').textContent=(S.spacing?((cur[g.p.s]-(S.cd[g.p.s]-1)/2)*S.cs[g.p.s]).toFixed(1)+' mm':'')+(view[k].z!==1?` ×${view[k].z.toFixed(1)}`:'');
  if(k===main){const p=g.p;$('#slno').textContent=`${cur[p.s]+1} / ${S.cd[p.s]}`;$('#sl').value=slVal(p)}
}
// gestures on the large view
const pts=new Map();let last=null,down=null,mq=null;
const grid=$('#grid');let tapT=0,tapK='',moved=0;
const loc=(e,el)=>{const o=place(el||pane[hk()]),x=turned?e.clientY:e.clientX,y=turned?innerWidth-e.clientX:e.clientY;return[x-o.left,y-o.top]};
function two(){const[a,b]=[...pts.values()];return{d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}}
// in the layout with small side pictures the finger works on the picture it touches; a tap makes that one large
let hot='';const hk=()=>hot||main,tl=()=>hot?'cross':tool;
// one finger, anywhere on a picture: the lines stand under it and all the other views show that place at once. A tap brings the lines there.
// Only when one view fills the screen does a pull go through its slices
// after every step an enlarged view moves so that the place stays in its middle (from: the view under the finger, which stays)
function follow(from){if(!S||!S.three)return;for(const k of['ax','co','sa']){const v=view[k];if(k===from||v.z<=1.02||v.split>1)continue;const b=box(pane[k]);if(!b.width)continue;const g=geo(k),[x,y]=toScr(g,cur[g.p.u],cur[g.p.v]),W=g.W*g.su*g.s,H=g.H*g.sv*g.s,lx=Math.max(0,(W-b.width)/2),ly=Math.max(0,(H-b.height)/2);const dx=b.width/2-x,dy=b.height/2-y;if(dx)v.x=dx>0?Math.min(v.x+dx,Math.max(v.x,lx)):Math.max(v.x+dx,Math.min(v.x,-lx));if(dy)v.y=dy>0?Math.min(v.y+dy,Math.max(v.y,ly)):Math.max(v.y+dy,Math.min(v.y,-ly))}}
const joint=from=>{follow(from);paintSlices();lines3()};
let hold=null,coast=0;const lines3=()=>{if(!S||pane.d3.hidden)return;const b=box(pane.d3);if(b.width&&lines)overlay(b,devicePixelRatio||1)};
function through(d){const a=PL[hk()].s,o=cur[a];hold.acc+=d;const n=Math.trunc(hold.acc);if(!n)return true;hold.acc-=n;cur[a]=clamp(o+n,0,S.cd[a]-1);if(cur[a]===o)return false;go_();joint(hk());return true}
const pace=()=>clamp(S.cd[PL[hk()].s]/(Math.max(box(pane[hk()]).height,230)*1.25),.12,1.3);
function pull(p,dx,dy,t){const h=hold;if(!h)return;h.x+=dx;h.y+=dy;
  if(!h.how){if(Math.hypot(h.x,h.y)<(h.all?3:6))return;if(h.all){h.how='all';dx=dy=0}else{const side=Math.abs(h.x)>Math.abs(h.y);h.how=h.nx&&h.ny?'both':side&&h.nx?'x':!side&&h.ny?'y':side&&view[hk()].z>1?'pan':'go';dy=h.y;dx=h.x}}
  if(h.how==='all'){const g=geo(hk()),v=toVox(g,...p),a=g.p.s,o=cur+'';cur[g.p.u]=clamp(Math.round(v[0]),0,g.W-1);cur[g.p.v]=clamp(Math.round(v[1]),0,g.H-1);
    // up and down also goes through the slices of this view; sideways leaves its slice as it is
    if(Math.abs(dy)>Math.abs(dx)){h.acc-=dy*pace()*.6;const n=Math.trunc(h.acc);if(n){h.acc-=n;cur[a]=clamp(cur[a]+n,0,S.cd[a]-1)}}if(o!==cur+''){go_();joint(hk())}}
  else if(h.how==='go'){const dt=Math.max(1,t-h.t);h.v=h.v*.6+(-dy*pace()/dt)*.4;h.t=t;through(-dy*pace())}
  else if(h.how==='pan')zoomAt(1,0,0,dx,0);
  else{const g=geo(hk()),c=toScr(g,cur[g.p.u],cur[g.p.v]);setCross(h.how==='y'?c[0]:p[0],h.how==='x'?c[1]:p[1])}}
function letgo(t){const h=hold;if(!h||h.how!=='go'){hold=null;return}if(t-h.t>80||Math.abs(h.v)<.02){hold=null;return}let l=performance.now();h.v=clamp(h.v,-.35,.35);
  const f=n=>{if(hold!==h||!S)return;const dt=Math.min(40,n-l);l=n;h.v*=Math.pow(.9955,dt);if(Math.abs(h.v)<.008||!through(h.v*dt)){hold=null;return}coast=requestAnimationFrame(f)};coast=requestAnimationFrame(f)}
function setCross(x,y){const g=geo(hk()),v=toVox(g,x,y);cur[g.p.u]=clamp(Math.round(v[0]),0,g.W-1);cur[g.p.v]=clamp(Math.round(v[1]),0,g.H-1);joint(hk())}
let turning=0;function turnTo(y,p,centre){cancelAnimationFrame(turning);const T=2*Math.PI,a=gl.yaw,c=gl.pitch,d=((y-a+Math.PI)%T+T)%T-Math.PI,q=[gl.px,gl.py,gl.zoom],t0=performance.now(),me=S,set=k=>{gl.yaw=a+d*k;gl.pitch=c+(p-c)*k;if(centre){gl.px=q[0]*(1-k);gl.py=q[1]*(1-k);gl.zoom=q[2]+(1-q[2])*k}};if(fx.quiet()){set(1);paint('d3');return}
  const f=n=>{if(S!==me)return;const k=clamp((n-t0)/620,0,1);set(1-(1-k)**3);if(k===1){gl.yaw=y;gl.pitch=p}paint('d3');if(k<1)turning=requestAnimationFrame(f)};turning=requestAnimationFrame(f)}
const toggle=k=>{main=k;big=!big;layout()};
grid.addEventListener('click',e=>{const l=e.target.closest('[data-ls]');if(l){openList(l.closest('.pane').id.slice(2),l.dataset.ls,l);return}const b=e.target.closest('.ex,.cam,.dn');if(!b)return;const k=b.closest('.pane').id.slice(2);b.matches('.cam')?snap(k):b.matches('.dn')?full(k):toggle(k)});
grid.addEventListener('pointerdown',e=>{if(!S||pts.size>1||e.target.closest('.pt,.ch,.sr'))return;cancelAnimationFrame(turning);hold=null;closeList();$('#bl').hidden=true;if(popped)pop(null);const el=e.target.closest('.pane');if(!el)return;const k=el.id.slice(2);
  if(!pts.size){moved=0;hot=focus&&!big&&k!==main?k:'';if(!hot&&k!==main){main=k;layout()}}else if(k!==hk())return;
  grid.setPointerCapture(e.pointerId);const p=loc(e);pts.set(e.pointerId,p);
  if(pts.size===2){last=two();hold=null;if(mq){meas=meas.filter(q=>q!==mq);mq=null}return}
  down=p;if(hk()==='d3')return;
  if(!S.three)return;
  if(view[hk()].split>1&&tl()!=='cross'){const b=box(pane[hk()]),[nx,ny]=SPL[view[hk()].split],at=tileAt(hk(),Math.min(ny-1,p[1]/b.height*ny|0)*nx+Math.min(nx-1,p[0]/b.width*nx|0));if(tl()!=='wl'&&at>=0&&at<S.cd[PL[hk()].s]){cur[PL[hk()].s]=at;paint('ax','co','sa','d3')}return}
  if(tl()==='cross'){const g=geo(hk()),c=toScr(g,cur[g.p.u],cur[g.p.v]),near=!hot&&opt.lines&&view[hk()].split<2,dx=Math.abs(c[0]-p[0]),dy=Math.abs(c[1]-p[1]),q=dx<22&&dy<22;hold={x:0,y:0,acc:0,v:0,t:e.timeStamp,all:!big&&view[hk()].split<2&&!pat(),nx:near&&(q||dx<13),ny:near&&(q||dy<13)}}
  else if(tl()==='nerve'){const g=geo(hk()),v=toVox(g,...p),q=[0,0,0];q[g.p.u]=clamp(v[0],0,g.W-1);q[g.p.v]=clamp(v[1],0,g.H-1);q[g.p.s]=cur[g.p.s];if(!nerve||!meas.includes(nerve))meas.push(nerve={t:'nerve',pts:[]});nerve.pts.push(q);paint('ax','co','sa','d3')}
  else if(tl()!=='wl'){const v=toVox(geo(hk()),...p);mq={t:tool,c:inkOf(tool),k:hk(),s:cur[PL[hk()].s],a:v,b:v,txt:'…'};meas.push(mq);paint(hk())}});
function zoomAt(f,x,y,dx,dy){const b=box(pane[hk()]);
  if(hk()==='d3'){const m=Math.min(b.width,b.height),z=clamp(gl.zoom*f,.5,8);gl.px+=dx/m/z;gl.py-=dy/m/z;gl.zoom=z;paint('d3')}
  else{const v=view[hk()],z=clamp(v.z*f,.7,12),r=z/v.z,cx=x-b.width/2,cy=y-b.height/2;v.x=cx-(cx-v.x)*r+dx;v.y=cy-(cy-v.y)*r+dy;v.z=z;paint(hk())}}
grid.addEventListener('pointermove',e=>{if(!S||!pts.has(e.pointerId))return;const p=loc(e),o=pts.get(e.pointerId);pts.set(e.pointerId,p);const dx=p[0]-o[0],dy=p[1]-o[1];moved+=Math.abs(dx)+Math.abs(dy);
  if(pts.size===2){const t=two();zoomAt(t.d/last.d,t.x,t.y,t.x-last.x,t.y-last.y);last=t;return}
  if(hk()==='d3'){gl.yaw-=dx*.009;gl.pitch=clamp(gl.pitch+dy*.009,-1.57,1.57);paint('d3');return}
  if(!S.three&&tl()!=='wl'){zoomAt(1,0,0,dx,dy);return}
  if(tl()==='cross')pull(p,dx,dy,e.timeStamp);
  else if(tl()==='wl'){const r=(S.hi-S.lo)/500,w=Math.max((hi-lo)+dx*r*1.5,(S.hi-S.lo)*.02),c=(hi+lo)/2-(-dy)*r;wl(c-w/2,c+w/2);paintSlices()}
  else if(mq){mq.b=toVox(geo(hk()),...p);paint(hk())}});
const up=e=>{if(!pts.delete(e.pointerId)||!S)return;
  if(hot&&!pts.size&&moved<8&&e.type==='pointerup'){hold=null;main=hot;hot='';layout();return}
  if(!pts.size&&tl()==='cross'&&hk()!=='d3'&&S.three){if(e.type==='pointerup'&&moved<8&&hold){hold=null;
      if(view[hk()].split>1){const b=box(pane[hk()]),[nx,ny]=SPL[view[hk()].split],p=down,at=tileAt(hk(),Math.min(ny-1,p[1]/b.height*ny|0)*nx+Math.min(nx-1,p[0]/b.width*nx|0));if(at>=0&&at<S.cd[PL[hk()].s]){cur[PL[hk()].s]=at;paint('ax','co','sa','d3')}}
      else setCross(...down)}
    else letgo(e.timeStamp)}
  if(!pts.size&&e.type==='pointerup'&&moved<8&&S.three&&(tl()==='cross'||tl()==='wl'||hk()==='d3')){const t=e.timeStamp;if(t-tapT<320&&tapK===hk()){tapT=0;if(hk()==='d3')turnTo(0,0,true);else toggle(hk());return}tapT=t;tapK=hk()}
  if(mq){const g=geo(hk()),q=mq;mq=null;
    if(e.type==='pointercancel')meas=meas.filter(x=>x!==q);
    else if(q.t==='text')askText(q);
    else if(Math.hypot((q.a[0]-q.b[0])*g.su*g.s,(q.a[1]-q.b[1])*g.sv*g.s)<8)meas=meas.filter(x=>x!==q);
    else if(q.t==='area')q.m=mean(q);
    paint(hk())}};
let noteQ=null;
function askText(q){noteQ=q;$('#nt').value='';inks();$('#note').showModal()}
$('#nf').onsubmit=e=>{e.preventDefault();const t=$('#nt').value.trim();if(noteQ){if(t)noteQ.txt=t;else meas=meas.filter(x=>x!==noteQ);noteQ=null}$('#note').close();paintSlices()};
$('#note').onclose=()=>{if(noteQ){meas=meas.filter(x=>x!==noteQ);noteQ=null;paintSlices()}};$('#nx').onclick=()=>$('#note').close();
grid.addEventListener('pointerup',up);grid.addEventListener('pointercancel',up);
let roll=0;grid.addEventListener('wheel',e=>{e.preventDefault();if(!S)return;const el=e.target.closest('.pane');hot='';if(el&&el.id.slice(2)!==main){if(focus&&!big)hot=el.id.slice(2);else{main=el.id.slice(2);layout()}}
  if(hk()==='d3'||!S.three||e.ctrlKey)return zoomAt(Math.exp(-e.deltaY*.002),...loc(e),0,0);roll+=e.deltaY/(e.deltaMode?3:60);const n=Math.trunc(roll);if(n){roll-=n;const a=PL[hk()].s;cur[a]=clamp(cur[a]-n,0,S.cd[a]-1);joint(hk())}},{passive:false});
// a thin glass slider at the left edge of the large view: through the slices, and into the 3D picture
const rider={};for(const k of['ax','co','sa','d3']){const r=document.createElement('div');r.className='sr';r.setAttribute('role','slider');r.tabIndex=0;r.setAttribute('aria-label',k==='d3'?'Cut into the 3D view':PL[k].n+' slice');r.innerHTML='<i></i><b></b><span></span>';pane[k].append(r);rider[k]=r;let id=null;
  const n=()=>k==='d3'?800:S.cd[PL[k].s]-1,get=()=>k==='d3'?gl.cut*1000:cur[PL[k].s],put=v=>{v=clamp(Math.round(v),0,n());if(k==='d3'){gl.cut=v/1000;$('#cut').value=v;fill();paint('d3')}else{if(v===cur[PL[k].s])return;cur[PL[k].s]=v;go_();joint('')}ride(k)};
  const to=e=>{const y=loc(e,r)[1],H=r.clientHeight-24;put((k==='d3'?(y-12)/H:1-(y-12)/H)*n())};
  r.addEventListener('pointerdown',e=>{if(!S||id!=null)return;e.stopPropagation();closeList();hold=null;id=e.pointerId;r.setPointerCapture(id);r.classList.add('on');to(e)});
  r.addEventListener('pointermove',e=>{if(e.pointerId===id){e.stopPropagation();if(S)to(e)}});for(const t of['pointerup','pointercancel'])r.addEventListener(t,e=>{if(e.pointerId===id){id=null;e.stopPropagation();r.classList.remove('on')}});
  r.addEventListener('keydown',e=>{const d={ArrowUp:1,ArrowDown:-1}[e.key];if(d&&S){e.preventDefault();e.stopPropagation();put(get()+(k==='d3'?-d*20:d))}})}
// its twin along the bottom moves the upright line of the picture from side to side (in 3D: the left-right plane)
const floor={},across=k=>k==='d3'?0:PL[k].u;for(const k of['ax','co','sa','d3']){const r=document.createElement('div');r.className='sr sb';r.setAttribute('role','slider');r.tabIndex=0;r.setAttribute('aria-label','Move the line from side to side');r.style.setProperty('--c',PL[across(k)===0?'sa':'co'].c);r.innerHTML='<i></i><b></b><span></span>';pane[k].append(r);floor[k]=r;let id=null;
  const put=v=>{const a=across(k);v=clamp(Math.round(v),0,S.cd[a]-1);if(v===cur[a])return;cur[a]=v;go_();joint('');ride(k)},to=e=>put((loc(e,r)[0]-12)/(r.clientWidth-24)*(S.cd[across(k)]-1));
  r.addEventListener('pointerdown',e=>{if(!S||id!=null)return;e.stopPropagation();closeList();hold=null;id=e.pointerId;r.setPointerCapture(id);r.classList.add('on');to(e)});
  r.addEventListener('pointermove',e=>{if(e.pointerId===id){e.stopPropagation();if(S)to(e)}});for(const t of['pointerup','pointercancel'])r.addEventListener(t,e=>{if(e.pointerId===id){id=null;e.stopPropagation();r.classList.remove('on')}});
  r.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d&&S){e.preventDefault();e.stopPropagation();put(cur[across(k)]+d)}})}
// only the large picture beside the three small ones has it
function rides(k){return(focus||big)&&k===main&&S.three&&!pat()}
function ride(k){const r=rider[k];if(!r||!S||!S.three)return;const d=k==='d3',n=d?800:S.cd[PL[k].s]-1,v=d?gl.cut*1000:cur[PL[k].s],f=n?clamp(v/n,0,1):0;r.style.setProperty('--f',d?f:1-f);r.setAttribute('aria-valuemax',n);r.setAttribute('aria-valuenow',Math.round(v));r.lastChild.textContent=d?Math.round(f*100)+'%':Math.round(v)+1;
  const q=floor[k],m=across(k),M=S.cd[m]-1;q.style.setProperty('--f',M?cur[m]/M:0);q.setAttribute('aria-valuemax',M);q.setAttribute('aria-valuenow',cur[m]);q.lastChild.textContent=cur[m]+1}
$('#sl').oninput=e=>{cur[PL[main].s]=+e.target.value;go_();joint('')};
for(const[b,d]of[['#prev',-1],['#next',1]])$(b).onclick=()=>{const a=PL[main].s;cur[a]=clamp(cur[a]+d,0,S.cd[a]-1);joint('')};
$('#thr').oninput=e=>{thr=e.target.value/1000;paint('d3')};$('#cut').oninput=e=>{gl.cut=e.target.value/1000;paint('d3')};
document.querySelectorAll('#c3 [data-m]').forEach(b=>b.onclick=()=>{mode3=+b.dataset.m;layout()});
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>turnTo(...b.dataset.v.split(',').map(Number)));
document.querySelectorAll('#s-view [data-t]').forEach(b=>b.onclick=()=>setTool(b.dataset.t));
document.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>preset(b.dataset.p));
document.querySelectorAll('[data-pop]').forEach(b=>b.onclick=()=>pop(popped===b.dataset.pop?null:b.dataset.pop));
// a colour is for the next marks of this tool, and for the one just drawn with it
for(const box of document.querySelectorAll('.inks'))for(const[n,v]of INKS){const b=document.createElement('button');b.type='button';b.dataset.c=v;b.style.setProperty('--k',v);b.setAttribute('aria-label',n);b.onclick=()=>{opt.col={...opt.col,[tool]:v};try{localStorage.setItem('dento',JSON.stringify(opt))}catch(e){}const q=meas[meas.length-1];if(q&&q.t===tool)q.c=v;inks();paintSlices()};box.append(b)}
$('#film').onclick=()=>film();
$('#lines').onclick=()=>{lines=!lines;marks();paint('d3')};
// erased marks fall as dust into the bin, wherever they were on the screen
const gone=L=>{if(L.length&&!fx.quiet())dust(L,$('#s-view'));else if(L.length)snd.play('lid',true)};
function specks(Q_){const L=[];if(!S||!S.three)return L;for(const q of Q_){if(q.t==='nerve'){for(const k of['ax','co','sa']){if(!pane[k].offsetWidth||xv.on)continue;const g=geo(k),o=place(pane[k]),P=q.pts.map(v=>toScr(g,v[g.p.u],v[g.p.v]));P.forEach((p,i)=>{const r=P[i+1]||p,n=P[i+1]?14:6;for(let j=0;j<n;j++)L.push({x:p[0]+(r[0]-p[0])*j/n,y:p[1]+(r[1]-p[1])*j/n,o,c:'#ff8a3c'})})}continue}
    if(!q.a||!pane[q.k]||!pane[q.k].offsetWidth)continue;const g=geo(q.k),o=place(pane[q.k]),a=toScr(g,...q.a),b=toScr(g,...q.b),c=q.c||'#ffffff';for(let j=0;j<56;j++){const f=j/55;if(q.t==='area'){const t=f*2*Math.PI;L.push({x:(a[0]+b[0])/2+Math.cos(t)*(b[0]-a[0])/2,y:(a[1]+b[1])/2+Math.sin(t)*(b[1]-a[1])/2,o,c})}else L.push({x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,o,c})}
    for(let j=0;j<20;j++)L.push({x:(a[0]+b[0])/2+(Math.random()-.5)*44,y:Math.min(a[1],b[1])-20+(Math.random()-.5)*16,o,c})}
  return L.map(p=>({x:p.o.left+p.x,y:p.o.top+p.y,c:p.c,k:p.x>0&&p.y>0&&p.x<p.o.right-p.o.left&&p.y<p.o.bottom-p.o.top})).filter(p=>p.k)}
$('#undo').onclick=()=>{const q=meas[meas.length-1];if(q)gone(specks([q.t==='nerve'&&q.pts.length>1?{t:'nerve',pts:q.pts.slice(-2)}:q]));if(q&&q.t==='nerve'&&q.pts.length>1)q.pts.pop();else meas.pop();paint('ax','co','sa','d3')};$('#nnew').onclick=()=>{nerve=null;toast('Tap to start a new line')};$('#nclr').onclick=()=>{gone(specks(meas.filter(q=>q.t==='nerve')));meas=meas.filter(q=>q.t!=='nerve');nerve=null;paint('ax','co','sa','d3')};
// save the picture of one view, with its marks
let dl=null;if(!N&&window.claude&&window.claude.use)window.claude.use('downloads').then(d=>{dl=d}).catch(()=>{});
async function snap(k){
  flash(k);  if(k==='d3')draw3(false,true);const cs=[...pane[k].querySelectorAll('canvas')],b=box(pane[k]),w=1600,h=Math.round(w*b.height/b.width);
  offer([{blob:await sheet(w,h,(c,x,y)=>{for(const q of cs)c.drawImage(q,x,y,w,h)},vname(k)),name:`Dentoscans-${vname(k)}.jpg`,label:vname(k)}])}
// a new picture: download it, keep it with the project, or both. Left alone, it goes to the project
let offering=null;
function offer(L){if(!S||!L.length)return;if(offering)offering.finish();const me=S,rec=open_,pid=[S.study,S.read.slices,S.meta.id,S.meta.name].join('|'),e=$('#offer'),b1=$('#of1'),b2=$('#of2'),url=URL.createObjectURL(L[0].pic||L[0].blob),pdf=!!L[0].pic;let kept=false,got=false,over=false,timer=0;$('#ofi').src=url;$('#ofn').textContent=L.length>1?L.length:'';$('#ofn').hidden=L.length<2;for(const b of[b1,b2]){b.classList.remove('ok');b.disabled=false}
  const bar=ms=>{clearTimeout(timer);timer=setTimeout(()=>finish(),ms);fx.run(e.querySelector('u'),[{transform:'scaleX(1)'},{transform:'scaleX(0)'}],{duration:ms,easing:'linear'})},
  keepIt=async()=>{if(kept)return;kept=true;b2.classList.add('ok');b2.disabled=true;let r=S===me?open_:rec;if(!r&&S===me){const j=saving?saveP:keep(true);r=await j&&S===me?open_:await tx('meta','readonly',t=>t.objectStore('meta').get(pid)).catch(()=>null)}const ok=r?await addShots(r,L):false;if(ok){if(S===me)fx.saved($('#sv'));toast(L.length>1?L.length+' pictures kept in the project':'Kept in the project')}else toast('This project could not be saved here')},
  finish=()=>{if(over)return;over=true;clearTimeout(timer);if(offering&&offering.finish===finish)offering=null;if(!got&&!kept)keepIt();fx.run(e,[{opacity:1,transform:'translateX(-50%)'},{opacity:0,transform:'translateX(-50%) translateY(26px) scale(.9)'}],{duration:fx.quiet()?1:240}).then(()=>{if(over&&!offering)e.hidden=true;URL.revokeObjectURL(url)})};
  offering={finish};b1.onclick=async()=>{got=true;b1.classList.add('ok');b1.disabled=true;kept?bar(500):bar(4000);for(const f of L){await saveFile(f.blob,f.name,L.length>1?'':pdf?'Report saved in Downloads':'Picture saved');if(L.length>1)await new Promise(r=>setTimeout(r,350))}if(L.length>1)toast(L.length+' pictures saved')};b2.onclick=()=>{keepIt();got?bar(500):bar(4000)};
  e.hidden=false;snd.play('card',true);fx.run(e,[{opacity:0,transform:'translateX(-50%) translateY(30px) scale(.85)'},{opacity:1,transform:'translateX(-50%)'}],{duration:fx.quiet()?1:360,delay:fx.quiet()?0:520,easing:'cubic-bezier(.3,1.4,.5,1)',fill:'both'});bar(pdf?15000:7000)}
// pictures that belong to a project: the picture itself beside the scan, a small one in the list
async function addShots(rec,L){try{const at=Date.now(),out=[];for(let i=0;i<L.length;i++){const f=L[i],k=`pic:${rec.id}:${at+i}`,m=await createImageBitmap(f.pic||f.blob),c=document.createElement('canvas'),s=220/Math.max(m.width,m.height);c.width=m.width*s;c.height=m.height*s;c.getContext('2d').drawImage(m,0,0,c.width,c.height);await tx('data','readwrite',t=>t.objectStore('data').put(f.blob,k));out.push({k,n:f.name,l:f.label,t:at+i,th:c.toDataURL('image/jpeg',.72)})}
    rec.shots=[...(rec.shots||[]),...out];await tx('meta','readwrite',t=>t.objectStore('meta').put(S&&rec===open_?Object.assign(rec,state()):rec));if(document.body.dataset.s==='home')projects();return true}catch(e){console.warn('picture',e);return false}}
async function saveFile(blob,name,done){
  if(N){const f=new FileReader();f.onload=()=>N.save(name,f.result.split(',')[1]);f.readAsDataURL(blob);return}
  if(dl)try{await dl.save({filename:name,data:blob});return}catch(e){return}
  if(window.claude){toast('Saving is not available here');return}
  const l=document.createElement('a');l.href=URL.createObjectURL(blob);l.download=name;l.click();setTimeout(()=>URL.revokeObjectURL(l.href),9000);if(done)toast(done);
}
// one A4 page: letterhead, patient, the views as they stand, the marks and the notes
function viewShot(k,w,h){
  const cv=document.createElement('canvas');shot={b:{width:w/2,height:h/2},dpr:2,cv};const keep=k==='d3'?null:view[k];
  if(k==='d3'){const c0=[gl.zoom,gl.px,gl.py];draw3(false);cv.width=w;cv.height=h;const c=cv.getContext('2d');for(const x of pane.d3.querySelectorAll('canvas'))c.drawImage(x,0,0,w,h);[gl.zoom,gl.px,gl.py]=c0}
  else{view[k]={...keep,z:1,x:0,y:0,split:1};draw2(k);view[k]=keep}
  shot=null;return cv}
// each view has a page of its own; the last page shows all four together, with the marks and the notes. The name lies once in the middle of every page's pictures
async function report(notes){
  await loadMark();const W=1240,H=1754,k=W/1600,M=31,gap=10,top=Math.round(TOP*k*1.1),L=[],page=()=>{const o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d');c.fillStyle=PAPER;c.fillRect(0,0,W,H);head(c,W,k*1.1);return[o,c]},
    done=async(o,c)=>{foot(c,W,H-195,k*1.05);c.fillStyle=SOFT;c.textAlign='left';c.font='16px Dento,sans-serif';c.fillText('For viewing only. Not a diagnosis.',M,H-18);if(S.three){c.textAlign='right';c.fillText(`${L.length+1} / 5`,W-M,H-18)}L.push(new Uint8Array(await(await new Promise(f=>o.toBlob(f,'image/jpeg',.92))).arrayBuffer()));o.width=o.height=1;await new Promise(r=>setTimeout(r))};
  if(S.three)for(const q of['ax','co','sa','d3']){const[o,c]=page(),w=W-2*M,h=1290;c.drawImage(viewShot(q,w,h),M,top,w,h);vlabel(c,q,M,top,34);stamp(c,M,top,w,h);await done(o,c)}
  const[o,c]=page();let y=top;const ks=S.three?['ax','d3','co','sa']:['ax'],cw=S.three?(W-2*M-gap)/2:W-2*M,need=(meas.length?Math.min(meas.length,9)*30+40:0)+(notes?notes.split('\n').reduce((n,t)=>n+1+Math.floor(t.length/95),0)*30+40:0),ch=S.three?Math.round(clamp((H-300-top-need)/2,452,600)):Math.min(900,Math.round(cw*S.cd[1]*S.cs[1]/(S.cd[0]*S.cs[0])));
  ks.forEach((q,i)=>{const x=M+(i%2)*(cw+gap),yy=y+(i>>1)*(ch+gap);c.drawImage(viewShot(q,cw,ch),x,yy,cw,ch);vlabel(c,q,x,yy,24)});const all_=S.three?2*ch+gap:ch;stamp(c,M,y,W-2*M,all_);y+=all_+40;
  const end=H-250,line=(t,f,col)=>{c.textAlign='left';c.font=f;c.fillStyle=col;let r='';for(const w of t.split(' ')){if(c.measureText(r+w).width>W-2*M&&r){if(y>end)return;c.fillText(r,M,y);y+=30;r=''}r+=w+' '}if(y<=end){c.fillText(r,M,y);y+=30}};
  const ms=meas.map(q=>{if(q.t==='nerve')return `Nerve line, marked by hand with ${q.pts.length} points`;const p=PL[q.k],du=Math.abs(q.a[0]-q.b[0])*S.cs[p.u],dv=Math.abs(q.a[1]-q.b[1])*S.cs[p.v],at=`${p.n}, slice ${q.s+1}: `;return q.t==='len'?at+'length '+Math.hypot(du,dv).toFixed(1)+' mm':q.t==='area'?at+`area ${du.toFixed(1)} × ${dv.toFixed(1)} mm`:q.t==='text'?at+q.txt:''}).filter(Boolean),B='650 24px Dento,sans-serif',R='21px Dento,"Noto Sans Tamil",sans-serif';
  if(ms.length){line('Marks',B,'#fff');for(const t of ms.slice(0,8))line(t,R,'#dfe9e8');if(ms.length>8)line(`and ${ms.length-8} more`,R,'#dfe9e8');y+=10}
  if(notes){line('Notes',B,'#fff');for(const t of notes.split('\n'))line(t,R,'#dfe9e8')}
  const small=document.createElement('canvas');small.width=220;small.height=Math.round(220*H/W);small.getContext('2d').drawImage(o,0,0,small.width,small.height);await done(o,c);
  const enc=new TextEncoder(),parts=[],off=[];let n=0;const put=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);n+=b.length},ob=(i,x)=>{off[i]=n;put(i+' 0 obj\n'+x)},P=L.map((_,i)=>3+i*3);
  put('%PDF-1.4\n');ob(1,'<</Type/Catalog/Pages 2 0 R>>\nendobj\n');ob(2,`<</Type/Pages/Kids[${P.map(p=>p+' 0 R').join(' ')}]/Count ${L.length}>>\nendobj\n`);const s='q 595 0 0 842 0 0 cm /I Do Q';
  L.forEach((j,i)=>{const p=P[i];ob(p,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I ${p+1} 0 R>>>>/Contents ${p+2} 0 R>>\nendobj\n`);ob(p+1,`<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`);put(j);put('\nendstream\nendobj\n');ob(p+2,`<</Length ${s.length}>>\nstream\n${s}\nendstream\nendobj\n`)});
  const x=n,N1=3+L.length*3;put(`xref\n0 ${N1}\n0000000000 65535 f \n`+Array.from({length:N1-1},(_,i)=>String(off[i+1]).padStart(10,'0')+' 00000 n \n').join('')+`trailer<</Size ${N1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  paint('d3','ax','co','sa');return{blob:new Blob(parts,{type:'application/pdf'}),pic:await new Promise(f=>small.toBlob(f,'image/jpeg',.85))};
}
// one turn of the 3D view as a tall MP4 with the centre's name and the patient's name, age and date
let reel=null;
async function film(){
  const D=$('#vid'),P=$('#vp'),V=$('#vv'),W=720,H=1280,T=212,B=872,FPS=24,N0=192,say=t=>{$('#vt').textContent=t};if(reel)reel.stop=true;const me=reel={stop:false},scan=S;
  V.hidden=true;P.hidden=false;let crew_=null;$('#vs').hidden=$('#vd').hidden=true;$('#vx').textContent='Cancel';P.value=0;say('Making the video. Keep this page open.');if(!D.open)D.showModal();crew_=filmer($('#vw'));
  const keep=[gl.yaw,gl.pitch,gl.zoom,gl.px,gl.py];let enc=null;
  try{
    if(!window.VideoEncoder)throw{code:'old'};
    let cfg=null;for(const codec of['avc1.64001f','avc1.4d001f','avc1.42001f'])for(const hw of['no-preference','prefer-software']){if(cfg)break;const c={codec,width:W,height:H,bitrate:4.5e6,framerate:FPS,hardwareAcceleration:hw};try{if((await VideoEncoder.isConfigSupported(c)).supported)cfg=c}catch(e){}}
    if(!cfg)throw{code:'old'};
    await loadMark();const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width:W,height:H,frameRate:FPS},fastStart:'in-memory'});let bad=null;
    enc=new VideoEncoder({output:(k,m)=>mux.addVideoChunk(k,m),error:e=>{bad=e}});enc.configure(cfg);
    const o=document.createElement('canvas');o.width=W;o.height=H;const c=o.getContext('2d',{alpha:false}),src=pane.d3.querySelector('canvas');
    c.fillStyle=PAPER;c.fillRect(0,0,W,H);c.textAlign='center';c.fillStyle=INK;c.font='66px W,serif';c.fillText('The Dentoscans',W/2,92);c.fillStyle=SOFT;c.font='500 30px Dento,sans-serif';c.fillText('See Well.. Treat Better..!',W/2,136);
    // whose scan it is: one phone may get the scans of a whole family
    {const d=info(),t=[d.name,d.date].filter(Boolean).join('   ');c.fillStyle='#fff';fit(c,t,W/2,188,W-60,30,'center')}c.textAlign='center';
    foot(c,W,T+B+4,.8);c.fillStyle=SOFT;c.textAlign='center';c.font='500 19px Dento,sans-serif';c.fillText('For viewing only. Not a diagnosis.',W/2,H-22);
    // the name also stands across the middle, so cutting off the top and bottom does not remove it
    const wm=document.createElement('canvas');wm.width=W;wm.height=B;{const x=wm.getContext('2d');x.translate(W/2,B/2);x.rotate(-.36);x.textAlign='center';x.textBaseline='middle';x.font='98px W,serif';x.lineWidth=2;x.strokeStyle='rgba(0,25,28,.30)';x.strokeText('The Dentoscans',0,0);x.fillStyle='rgba(255,255,255,.27)';x.fillText('The Dentoscans',0,0)}
    // a slower phone gets fewer passes for each frame
    let rich=1;if(mode3!==1){const q=document.createElement('canvas').getContext('2d');q.canvas.width=q.canvas.height=1;let t=0;for(let n=0;n<2;n++){t=performance.now();gl.draw(W,B,thr,mode3,1,n);q.drawImage(src,0,0,1,1);q.getImageData(0,0,1,1)}rich=performance.now()-t<45?3:2}
    for(let i=0;i<N0;i++){
      if(me.stop||S!==scan)throw{code:'stop'};if(bad)throw bad;
      gl.yaw=i/N0*2*Math.PI;gl.pitch=.12;gl.zoom=1.12;gl.px=gl.py=0;still++;for(let n=0;n<rich;n++)gl.draw(W,B,thr,mode3,1,n);c.drawImage(src,0,T,W,B);c.drawImage(wm,0,T);
      const f=new VideoFrame(o,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:i%48===0});f.close();P.value=(i+1)/N0;if(crew_)crew_.step((i+1)/N0,src);
      do await new Promise(r=>setTimeout(r));while(enc.encodeQueueSize>4&&!bad&&!me.stop)}
    await enc.flush();if(bad)throw bad;mux.finalize();if(me.stop)throw{code:'stop'};
    const blob=new Blob([mux.target.buffer],{type:'video/mp4'});me.file=new File([blob],'Dentoscans-3D.mp4',{type:'video/mp4'});$('#vd').hidden=false;if(crew_){P.hidden=true;say('');await crew_.done($('#vd'));crew_=null}if(V.src)URL.revokeObjectURL(V.src);V.src=URL.createObjectURL(blob);V.hidden=false;P.hidden=true;V.play().catch(()=>{});
    let can=false;try{can=!!navigator.canShare&&navigator.canShare({files:[me.file]})}catch(e){}$('#vs').hidden=!can;$('#vd').hidden=false;$('#vx').textContent='Close';say(`Video ready, ${(blob.size/1048576).toFixed(1)} MB`)
  }catch(e){if(!me.stop){if(!(e&&e.code))console.warn('video',e);P.hidden=true;$('#vx').textContent='Close';say(e&&e.code==='old'?'This browser cannot make videos. Update Chrome and try again.':'The video could not be made. Close other apps and try again.')}}
  finally{if(crew_)crew_.stop();try{if(enc&&enc.state!=='closed')enc.close()}catch(e){}[gl.yaw,gl.pitch,gl.zoom,gl.px,gl.py]=keep;if(S===scan)paint('d3')}
}
$('#vid').onclose=()=>{if(reel)reel.stop=true;const V=$('#vv');V.pause();if(V.src){URL.revokeObjectURL(V.src);V.removeAttribute('src');V.load()}};
$('#vx').onclick=()=>$('#vid').close();$('#vd').onclick=()=>reel&&reel.file&&saveFile(reel.file,'Dentoscans-3D.mp4','Video saved');
$('#vs').onclick=async()=>{try{await navigator.share({files:[reel.file],title:'The Dentoscans'})}catch(e){if(!e||e.name!=='AbortError')toast('Sharing did not open. Save the video and send it from your gallery.')}};
// the tooth chart: tap a number and every view goes there
let tooth=0;const TH={key:'',g:null};
function teethOf(){const a=xv.line(),k=job+'.'+all.indexOf(S)+JSON.stringify(a.P);if(TH.key!==k){TH.key=k;TH.g=guessTeeth(S,a)}return{...TH.g,...(S.teeth||{})}}
// in a scan of the whole head a tooth is small: bring it near
let nearT=false;function bring(){if(Math.max(...S.cd.map((n,a)=>n*S.cs[a]))<95)return;for(const k in PL){const v=view[k],p=PL[k],b=box(pane[k]);if(!b.width)continue;const W=S.cd[p.u]*S.cs[p.u],H=S.cd[p.v]*S.cs[p.v],s0=Math.min(b.width/W,b.height/H),z=clamp(Math.min(b.width,b.height)/60/s0,1,12),s=s0*z,q=p.v===2?S.cd[2]-1-cur[2]:cur[p.v];v.z=z;v.x=(W/2-(cur[p.u]+.5)*S.cs[p.u])*s;v.y=(H/2-(q+.5)*S.cs[p.v])*s}nearT=true}
function chart(show){const e=$('#th');if(!show&&!e.hidden&&S){if(nearT)for(const k in PL)Object.assign(view[k],{z:1,x:0,y:0});nearT=false;requestAnimationFrame(paintSlices)}e.hidden=!show;if(!show)return;
  e.classList.toggle('one',show==='one');$('#tn').textContent='Tooth '+tooth;$('#ts').textContent=S.teeth&&S.teeth[tooth]?'Set by you':'Estimated place, please check';
  document.querySelectorAll('#tc button').forEach(b=>{const n=+b.dataset.n;b.setAttribute('aria-pressed',n===tooth);b.classList.toggle('fix',!!(S.teeth&&S.teeth[n]))})}
function goTooth(n){const t=teethOf()[n];if(!t)return;tooth=n;if(xv.on)xv.close();if(big&&main==='d3')big=false;if(focus&&main==='d3')main='ax';cur=t.map((v,a)=>clamp(v,0,S.cd[a]-1));if(tool!=='cross')setTool('cross');layout();chart('one');bring();paintSlices()}
for(const row of ROWS){const d=document.createElement('div');row.forEach((n,i)=>{const b=document.createElement('button');b.dataset.n=b.textContent=n;b.setAttribute('aria-label','Tooth '+n);if(i===8)b.className='mid';b.onclick=()=>goTooth(n);d.append(b)});$('#tc').append(d)}
const near=d=>{const L=[...ROWS[0],...ROWS[1]];goTooth(L[(L.indexOf(tooth)+d+32)%32])};$('#tp').onclick=()=>near(-1);$('#tq').onclick=()=>near(1);$('#ta').onclick=()=>chart('all');$('#tx').onclick=()=>chart(null);
$('#tf').onclick=()=>{S.teeth={...(S.teeth||{}),[tooth]:[...cur]};touch();chart('one');toast(`Tooth ${tooth} set here`)};
// the rows of tools slide under the finger and stay where they were left
function stay(){edge($('#rail'))}
function edge(e){const p=e.scrollTop,m=e.scrollHeight-e.clientHeight;e.classList.toggle('m0',p>3);e.classList.toggle('m1',p<m-3)}
$('#rail').addEventListener('scroll',e=>edge(e.currentTarget),{passive:true});new ResizeObserver(()=>stay()).observe($('#rail'));
// on an upright phone the page is turned by itself, and the browser does not slide turned rows: follow the finger here
for(const id of['pop-mea','pop-views','rail','bl']){const e=$('#'+id),v=id==='rail'||id==='bl';let at=null,moved=0,speed=0,t0=0,run=0;const pos=t=>v?-t.clientX:t.clientY,go=d=>{v?e.scrollTop+=d:e.scrollLeft+=d};
  e.addEventListener('touchstart',x=>{cancelAnimationFrame(run);if(!turned||x.touches.length!==1){at=null;return}at=pos(x.touches[0]);moved=speed=0;t0=x.timeStamp},{passive:true});
  e.addEventListener('touchmove',x=>{if(at==null)return;const p=pos(x.touches[0]),d=at-p;moved+=Math.abs(d);if(moved>6){x.cancelable&&x.preventDefault();go(d);const dt=Math.max(1,x.timeStamp-t0);speed=speed*.6+d/dt*.4}at=p;t0=x.timeStamp},{passive:false});
  e.addEventListener('touchend',x=>{if(at==null)return;at=null;if(moved>6&&x.cancelable)x.preventDefault();if(x.timeStamp-t0>90)speed=0;let l=performance.now();const f=n=>{const dt=n-l;l=n;speed*=Math.pow(.996,dt);if(Math.abs(speed)<.02)return;go(speed*dt);run=requestAnimationFrame(f)};if(Math.abs(speed)>.05)run=requestAnimationFrame(f)})}
// bookmarks: a star keeps the place, the list goes back to it
const same=b=>b.cur.every((v,a)=>Math.abs(v-cur[a])<=1);
function starred(){if(!S)return;const L=S.bms||[],on=L.some(same);$('#star').setAttribute('aria-pressed',on);$('#star').setAttribute('aria-label',on?'Remove this bookmark':'Bookmark this place');$('#bn').textContent=L.length||'';$('#bn').hidden=!L.length}
$('#star').onclick=()=>{const was=$('#star').getAttribute('aria-pressed')==='true';snd.play(was?'unstar':'star',true);fx.buzz(12);if(!fx.quiet())fx.run($('#star .k'),[{transform:'none'},{transform:`rotate(${was?-200:200}deg) scale(.7)`,offset:.5},{transform:`rotate(${was?-360:360}deg)`}],{duration:560,fill:'none'});closeList();const L=S.bms||[];if(L.some(same)){S.bms=L.filter(b=>!same(b));toast('Bookmark removed')}
  else{const k=main==='d3'?'ax':main,n=L.reduce((m,b)=>Math.max(m,b.n),0)+1,v=viewShot(k,640,480),q=document.createElement('canvas');q.width=160;q.height=120;const qc=q.getContext('2d');qc.imageSmoothingQuality='high';qc.drawImage(v,0,0,160,120);const pic=q.toDataURL('image/jpeg',.75);paint(k);S.bms=[...L,{n,cur:[...cur],k,pic}];toast(`Bookmark ${n} saved`)}
  starred();touch();if(!$('#bl').hidden)marksList()};
function marksList(){const B=$('#bl'),L=S.bms||[];B.textContent='';if(!L.length){const p=document.createElement('p');p.textContent='No bookmarks yet. Go to a place and tap the star.';B.append(p)}
  for(const b of L){const d=document.createElement('div'),o=document.createElement('button'),i=document.createElement('img'),t=document.createElement('span'),n=document.createElement('b'),m=document.createElement('small'),x=document.createElement('button');d.className='br';i.src=b.pic;i.alt='';n.textContent='Bookmark '+b.n;m.textContent=['ax','co','sa'].map(k=>PL[k].n[0]+' '+(b.cur[PL[k].s]+1)).join('  ·  ');t.append(n,m);o.append(i,t);
    o.onclick=()=>{B.hidden=true;cur=b.cur.map((v,a)=>clamp(v,0,S.cd[a]-1));if(big||focus)main=b.k;layout();toast('Bookmark '+b.n)};
    x.className='bx';x.setAttribute('aria-label','Delete bookmark '+b.n);x.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';x.onclick=()=>{gone(area(((r,w)=>({left:w.left+d.offsetLeft,right:w.left+d.offsetLeft+d.offsetWidth,top:w.top+d.offsetTop-B.scrollTop,bottom:w.top+d.offsetTop-B.scrollTop+d.offsetHeight}))(0,place(B)),130,['#d9fffc','#35d6d6','#0f6a70','#ffffff']));S.bms=L.filter(q=>q!==b);starred();touch();marksList()};d.append(o,x);B.append(d)}}
$('#blist').onclick=()=>{const B=$('#bl'),h=B.hidden;closeList();pop(null);B.hidden=!h;if(h)marksList()};
document.querySelectorAll('#rail [data-r]').forEach(b=>b.onclick=()=>rail(b.dataset.r));
$('#lay').onclick=()=>{xv.close();focus=big||lone&&!focus?focus:!focus;big=false;pop(null);layout();if(bars)setLone(focus)};$('#max').onclick=setMax;$('#hm').onclick=()=>lone&&bars?setLone(false):setBars(!bars);$('#down').onclick=downloads;
switches();$('#set').onclick=()=>{$('#o-lines').checked=opt.lines;$('#o-let').checked=opt.let;$('#o-name').checked=opt.name;$('#o-save').checked=opt.save;$('#o-smooth').checked=opt.smooth;$('#o-anim').checked=opt.anim;$('#o-snd').checked=opt.snd;$('#sets').querySelectorAll('.sw input').forEach(i=>i.sync());$('#sets').showModal()};$('#sx').onclick=()=>$('#sets').close();
for(const[i,k]of[['#o-lines','lines'],['#o-let','let'],['#o-name','name'],['#o-save','save'],['#o-smooth','smooth'],['#o-anim','anim'],['#o-snd','snd']])$(i).onchange=e=>{opt[k]=e.target.checked;fx.setInner(opt.anim);snd.set(opt.snd);try{localStorage.setItem('dento',JSON.stringify(opt))}catch(x){}names();paintSlices()};
$('#rn').oninput=e=>{notes=e.target.value;touch()};$('#dform').onsubmit=e=>{e.preventDefault();S.print={name:$('#d-name').value.trim(),id:$('#d-id').value.trim(),date:$('#d-date').value.trim()};if(!opt.name)delete S.print.name;$('#det').close();touch();toast('Details saved')};$('#d-x').onclick=()=>$('#det').close();$('#d-r').onclick=()=>{S.print=null;$('#det').close();touch();details()};// the details were opened from the report: back to it when they are done
let fromRep=false;$('#red').onclick=()=>{notes=$('#rn').value;fromRep=true;$('#rep').close();details()};$('#det').addEventListener('close',()=>{if(!fromRep||$('#det').open)return;fromRep=false;if(S&&document.body.dataset.s==='view')rail('rep')});
$('#rx').onclick=()=>$('#rep').close();
$('#rg').onclick=async()=>{const b=$('#rg');b.disabled=true;b.textContent='Making PDF…';try{const t=$('#rn').value.trim(),go=()=>report(t);$('#rep').close();const f=await post(go,goal());offer([{...f,name:'Dentoscans-Report.pdf',label:'Report PDF'}])}catch(e){console.error(e);shot=null;toast('The report could not be made')}b.disabled=false;b.textContent='Save PDF'};
$('#reset').onclick=()=>{gone(specks(meas));meas=[];resetView()};$('#reset3').onclick=()=>{gl.reset();thr=clamp((S.thr-S.lo)/(S.hi-S.lo),.05,.92);$('#thr').value=thr*1000;$('#cut').value=0;paint('d3')};
$('#ser').onchange=e=>pick(+e.target.value);
$('#lx').onclick=()=>{$('#bar').classList.remove('wait');window.goBack()};$('#back').onclick=()=>{if(!$('#th').hidden||S&&(xv.on||S.three&&!pat()&&(big||focus))){window.goBack();return}if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});bars=true;window.goBack()};
$('#np').addEventListener('toggle',()=>{if($('#np').open)warmUp();$('#s-home').classList.toggle('open',$('#np').open);home.fit()});
$('#asp').onclick=()=>door($('#asp'),'Patient',()=>setRole('pat'));const exit=()=>{const p=pat();home.go(0,true);goOut($('#chip'),p?'Patient':'Doctor',()=>setRole(''),()=>$(p?'#asp':'#asd'))};$('#chip').onclick=exit;
{let wrong=0,until=0,step='in',busy=false;const D=$('#pin'),I=$('#pi'),M=$('#pm'),own=()=>{try{return localStorage.getItem('dento-pin')||''}catch(e){return''}},boxes=()=>document.querySelectorAll((step==='new'?'#pd2':'#pd')+' i'),dots=()=>boxes().forEach((e,i)=>e.classList.toggle('on',i<I.value.length)),
  T={in:['Doctor PIN','Enter your 4 digit PIN'],old:['Change PIN','Enter your current PIN'],new:['Change PIN','Choose a new 4 digit PIN']},
  to=(t,m)=>{step=t;busy=false;I.readOnly=false;I.value='';dots();const ch=t!=='in';$('#pt').textContent=T[t][0];$('#ps').textContent=T[t][1];M.className='';M.textContent=m||'';$('#pg').hidden=ch;for(const q of['#pla','#plb','#pd2','#po'])$(q).hidden=!ch;$('#po').disabled=true;if(t!=='new')$('#pt1').hidden=true;D.classList.toggle('two',ch);I.focus();if(t!=='new'){document.querySelectorAll('#pd i,#pd2 i').forEach(e=>e.classList.remove('on'));pal.home()}},
  no=m=>{busy=true;M.textContent=m;const p=$('#pd');p.classList.remove('no');void p.offsetWidth;p.classList.add('no');pal.wrong();setTimeout(()=>{I.value='';dots();busy=false;I.readOnly=false},fx.still()?260:470)},
  enter=(fresh,m)=>{busy=true;I.readOnly=true;pal.right(D,()=>setRole('doc'),fresh).then(ok=>{busy=false;I.readOnly=false;if(D.open)D.close();if(ok&&m)toast(m)})};
D.addEventListener('close',()=>{I.readOnly=false;busy=false;I.value='';pal.clean(D)});
$('#asd').onclick=()=>door($('#asd'),'Doctor',()=>{if(!D.open)D.showModal();to('in');fx.run(D,[{opacity:0,transform:'scale(.8)'},{opacity:1,transform:'none'}],{duration:320,fill:'none'})});$('#pc').onclick=()=>step==='in'?D.close():to('in');$('#pw').onclick=()=>I.focus();$('#pg').onclick=()=>to('old');
let had=0;I.oninput=async()=>{if(busy){return}I.value=I.value.replace(/\D/g,'').slice(0,4);const n=I.value.length,add=n>had||n===1&&had===4;had=n;dots();if(add){fx.buzz(10);snd.play('key');if(n===1)M.textContent=''}
  if(step==='new'){$('#po').disabled=n<4;pal.blind(n);return}
  if(add)pal.key(n);else pal.back(n);if(n<4)return;busy=true;I.readOnly=true;const v=I.value;await pal.idle();if(!D.open||I.value!==v){busy=false;I.readOnly=false;return}had=0;
  const w=Math.ceil((until-Date.now())/1000);if(w>0){no(`Wait ${w} seconds and try again.`);return}
  // the centre's PIN always lets a doctor choose a new one
  const centre=mix('tds-'+v)===KEY,mine=own(),good=mine?mix('own-'+v)===mine||step==='old'&&centre:centre;
  if(good){wrong=0;if(step==='old'){to('new');document.querySelectorAll('#pd i').forEach(e=>e.classList.add('on','sc'));pal.down()}else enter(false)}
  else{let m=mine&&centre?'You have set your own PIN. If you forgot it, tap Change PIN and enter this one there.':'That PIN is not right. Ask The Dentoscans for it.';if(++wrong%5===0){until=Date.now()+30000;m='Too many tries. Wait 30 seconds.'}no(m)}};
const save=async()=>{const v=I.value;if(step!=='new'||busy||v.length<4)return;busy=true;I.readOnly=true;had=0;$('#po').disabled=true;let kept=true;try{localStorage.setItem('dento-pin',mix('own-'+v))}catch(e){kept=false}await pal.idle();if(kept&&!await pal.locked(D))return;enter(true,kept?'':'This browser could not keep the new PIN')};
$('#po').onclick=save;I.onkeydown=e=>{if(e.key==='Enter')save()}}
// a few steps are laid down with every touch: a browser skips steps that were made without one
if(!N&&top===self){const at=()=>history.state&&history.state.dento||0,arm=()=>{try{for(let i=at()+1;i<=5;i++)history.pushState({dento:i},'')}catch(e){}};addEventListener('pointerup',()=>{if(role||document.querySelector('dialog[open]'))arm()});
  addEventListener('popstate',()=>{const n=at();if(!window.goBack()&&n)history.go(-n)})}
$('#i').onclick=()=>{const s=S,r=[['Patient',s.meta.name],['Age / sex',s.who],['Scan date',s.when],['ID',s.meta.id],['Machine',[s.meta.maker,s.meta.model].filter(Boolean).join(' ')],['Size',s.dims.join(' × ')]];if(s.spacing)r.push(['Voxel',s.sp.slice(0,s.three?3:2).map(v=>v.toFixed(2)).join(' × ')+' mm']);r.push(['Read',`${s.read.files} files, ${s.read.slices} slices`],['Format',s.read.ts+(s.read.err?' · '+s.read.err:'')]);{const t=s.read.time;if(t)r.push(['Loading time',`find ${t.find.toFixed(1)} s, read ${t.read.toFixed(1)} s, build ${t.build.toFixed(1)} s`])}if(s.bin>1)r.push(['Detail',`Reduced ${s.bin}× to fit this phone`]);
  $('#i-l').innerHTML='';for(const[a,b]of r)if(b){const t=document.createElement('dt'),d=document.createElement('dd');t.textContent=a;d.textContent=b;$('#i-l').append(t,d)}$('#info').showModal()};
$('#onex').onclick=()=>$('#one').hidden=true;
$('#i-x').onclick=()=>$('#info').close();
const JUNK=/\.(exe|dll|jpe?g|png|bmp|pdf|txt|xml|html?|js|css|ini|inf|stl|ico|msi|db|json|chm|mp4)$/i;
// the app hands over a list of addresses instead of files
window.openMany=(base,n,name,low,lead)=>openScan('',name,0,low,Array.from({length:n},(_,i)=>({size:0,arrayBuffer:async()=>{const r=await fetch(base+i);if(!r.ok)throw 0;return r.arrayBuffer()}})),lead);
for(const f of[$('#file'),$('#file2'),$('#dir'),$('#dir2')]){
  const folder=f.id.startsWith('dir');
  if(N){f.parentNode.onclick=()=>f.id==='dir2'?N.siblings(true):(study='',folder?N.pickFolder():N.pick());f.remove();continue}
  // a file window takes the focus away; if it does not, this host has no file access
  f.onclick=e=>{if(f.id!=='dir2')study='';
    if(folder){
      if(window.showDirectoryPicker&&!f.plain){e.preventDefault();fromFolder().then(ok=>{if(!ok){f.plain=true;f.click()}});return}
      // Chrome gathers every file before it answers: show that it is working as soon as the folder window closes
      step('choosing');let me=0;const back=()=>setTimeout(()=>{if(f.waiting&&!me&&!document.hidden){me=begin('');$('#l-st').textContent='Your phone is collecting the files';$('#bar').classList.add('wait')}},300);f.waiting=true;
      f.stop=()=>{f.waiting=false;$('#bar').classList.remove('wait');step(null);removeEventListener('focus',back);document.removeEventListener('visibilitychange',back)};addEventListener('focus',back);document.addEventListener('visibilitychange',back);return}
    let left=false;const a=()=>{left=true};addEventListener('blur',a,{once:true});document.addEventListener('visibilitychange',a,{once:true});setTimeout(()=>{if(!left&&!busy&&document.hasFocus()&&document.body.dataset.s==='home')$('#hint').hidden=false},2500)};
  f.addEventListener('cancel',()=>{f.stop&&f.stop();if(document.body.dataset.s==='load')screen('home')});
  f.onchange=e=>{f.stop&&f.stop();$('#hint').hidden=true;const all=[...e.target.files],a=all.filter(x=>!JUNK.test(x.name)),x=a[0];if(a.length>1)openScan('',a.length+' files',0,false,a);else if(x){picked=x;openScan('',x.name,x.size,false)}else{begin('');where=`folder gave ${all.length} files`;fail('nodicom')}e.target.value=''};
}
$('#home').onclick=()=>{screen('home')};
let calm3=0;new ResizeObserver(()=>{closeList();if(S){paint('ax','co','sa');clearTimeout(calm3);calm3=setTimeout(()=>paint('d3'),Math.max(90,gliding-performance.now()))}}).observe(grid);
for(const q of['#sv','#sv2'])$(q).onclick=()=>saveNow($(q));sprouts();fx.setInner(opt.anim);snd.set(opt.snd);fx.sea(()=>home.o);fx.intro();peek(()=>document.body.dataset.s==='home'&&home.o<.05&&!$('#np').open&&!$('#intro'));
window.__t={home,fx,snd,xv,get teeth(){return teethOf()},get bms(){return S.bms},get S(){return S},get cur(){return cur},get meas(){return meas},get wl(){return[lo,hi]},slice:k=>{const o=slice(k),d=o.im.data,r=[];for(let i=0;i<d.length;i+=4)r.push(d[i]);return r},gl};
screen('home');setRole(role);N&&N.ready();
