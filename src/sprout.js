// the windows Scan details and Settings come out of the button that was touched, slide to their place and grow; closed, they go back into it
import {run,quiet} from './fx.js';import {play} from './snd.js';
const $=q=>document.querySelector(q),G='cubic-bezier(.25,.85,.3,1)',B='cubic-bezier(.55,.05,.7,.4)';let last=null;
const mid=r=>[(r.left+r.right)/2,(r.top+r.bottom)/2];
// the button last touched in the viewer; what is chosen from a menu belongs to the button of that menu
export function sprouts(){const V=$('#s-view');V.addEventListener('click',e=>{const b=e.target.closest('button,#who');if(b&&!b.closest('#list,#bl,.pop'))last=b},true);const from=()=>last&&last.isConnected&&last.offsetWidth?last:null;
  for(const q of['#info','#sets']){const D=$(q),show=D.showModal,shut=D.close;let b=null;
    D.showModal=function(){const was=D.open;show.call(D);D.scrollTop=0;b=from();if(was||!b||quiet())return;const r=mid(D.getBoundingClientRect()),a=mid(b.getBoundingClientRect()),dx=a[0]-r[0],dy=a[1]-r[1];play('card',true);
      run(D,[{translate:`${dx}px ${dy}px`,scale:'.05',opacity:.2},{translate:`${dx*.5}px ${dy*.42}px`,scale:'.34',opacity:1,offset:.42},{translate:'0px 0px',scale:'1.03',opacity:1,offset:.82},{translate:'0px 0px',scale:'1',opacity:1}],{duration:440,easing:G,fill:'none'});try{D.animate([{opacity:0},{opacity:1}],{duration:380,pseudoElement:'::backdrop'})}catch(e){}};
    D.close=function(...v){if(D.open&&b&&b.isConnected&&b.offsetWidth&&!quiet()){const d=D.getBoundingClientRect(),r=mid(d),a=mid(b.getBoundingClientRect()),c=D.cloneNode(true),t=D.querySelectorAll('textarea,input'),dx=a[0]-r[0],dy=a[1]-r[1];c.removeAttribute('open');c.inert=true;c.querySelectorAll('textarea,input').forEach((e,i)=>{e.value=t[i].value;e.checked=t[i].checked});
        Object.assign(c.style,{display:'block',position:'fixed',inset:'auto',left:r[0]-D.offsetWidth/2+'px',top:r[1]-D.offsetHeight/2+'px',width:D.offsetWidth+'px',height:D.offsetHeight+'px',maxHeight:'none',margin:0,zIndex:70,overflow:'hidden',pointerEvents:'none'});document.body.append(c);play('roll',true);
        run(c,[{translate:'0px 0px',scale:'1',opacity:1},{translate:`${dx*.5}px ${dy*.42}px`,scale:'.34',opacity:1,offset:.6},{translate:`${dx}px ${dy}px`,scale:'.05',opacity:.15}],{duration:320,easing:B}).then(()=>{c.remove();run(b,[{transform:'none'},{transform:'scale(1.12)'},{transform:'none'}],{duration:180,fill:'none'})})}
      return shut.apply(D,v)}}}
