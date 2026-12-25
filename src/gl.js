const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler3D;
uniform sampler3D V;uniform vec2 R,P;uniform mat3 M;uniform vec3 B,T;uniform float Z,thr,cut;uniform int mode,hq;uniform float F,G;uniform vec2 J;out vec4 o;
float s(vec3 p){return texture(V,p).r;}
float rnd(inout uvec2 r){r=r*1664525u+1013904223u;r.x+=r.y*1664525u;r.y+=r.x*1664525u;r^=r>>16u;return float(r.x>>8u)/16777216.;}
vec3 gr(vec3 p,float k){vec3 e=k/T;return vec3(s(p+vec3(e.x,0,0))-s(p-vec3(e.x,0,0)),s(p+vec3(0,e.y,0))-s(p-vec3(0,e.y,0)),s(p+vec3(0,0,e.z))-s(p-vec3(0,0,e.z)))*(T/T.x)/k;}
void main(){
  vec2 q=(gl_FragCoord.xy+J-.5*R)/min(R.x,R.y)/Z-P;
  vec3 rd=M*vec3(0,1,0),ro=M*vec3(q.x,-2.,q.y);
  vec3 inv=1./(rd+vec3(equal(rd,vec3(0)))*1e-6),a=(-B-ro)*inv,b=(B-ro)*inv,lo=min(a,b),hi=max(a,b);
  float t0=max(max(lo.x,lo.y),lo.z),t1=min(min(hi.x,hi.y),hi.z);
  vec3 bg=mix(vec3(.035,.045,.055),vec3(.085,.10,.115),smoothstep(-.6,.6,gl_FragCoord.y/R.y-.5));
  if(t1<=t0){o=vec4(bg,1);return;}
  float ext=length(B);t0=max(t0,2.-ext+cut*2.*ext);
  vec3 sc=.5/B;float dt=min(min(2.*B.x/T.x,2.*B.y/T.y),2.*B.z/T.z)*.8;
  t0+=dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  if(mode==1){float m=0.,sum=0.,n=0.;for(int i=0;i<900;i++){if(t0>t1)break;float v=s((ro+rd*t0)*sc+.5);m=max(m,v);sum+=v;n+=1.;t0+=dt;}
    float x=smoothstep(thr*.25,1.,m*.55+sum*dt*.9);o=vec4(mix(bg,vec3(.93,.96,1.),x),1);return;}
  uvec2 r=uvec2(gl_FragCoord.xy)*uvec2(1973u,9277u)+uvec2(uint(F)*26699u+7u,uint(F)*3571u+11u);rnd(r);
  float t=t0,v=0.;bool hit=false;for(int i=0;i<900;i++){if(t>t1)break;v=s((ro+rd*t)*sc+.5);if(v>thr){hit=true;break;}t+=dt;}
  if(!hit){o=vec4(bg,1);return;}
  bool cutf=t-t0<dt*.5&&cut>0.;
  if(!cutf){float a0=t-dt,b0=t;for(int i=0;i<6;i++){float m=.5*(a0+b0);if(s((ro+rd*m)*sc+.5)>thr)b0=m;else a0=m;}t=b0;}
  vec3 w=ro+rd*t,p=w*sc+.5;float dv=2.*B.x/T.x;
  // the surface direction from a near and a wider look, so scan steps do not show as stripes
  vec3 g=gr(p,1.)*.35+gr(p,2.1)*.65+gr(p,3.2)*(.35+1.2*G)+gr(p,5.)*1.9*G;float gl=length(g);vec3 N=cutf||gl<.002?-rd:-g/gl;if(dot(N,rd)>0.)N=normalize(N-rd*dot(N,rd)*1.02);
  float dn=s(p-N*dv*1.6*sc);dn=max(dn,s(p+rd*dv*2.2*sc));
  vec3 L=normalize(M*vec3(-.62,-.80,.86)),K=normalize(M*vec3(.8,-.7,-.1));
  // closeness of other surfaces darkens gaps and hollows
  float ao=0.;if(!cutf){if(hq>0){for(int k=0;k<4;k++){float u=rnd(r)*6.2832,z=sqrt(rnd(r));vec3 X=normalize(abs(N.z)<.9?cross(N,vec3(0,0,1)):cross(N,vec3(1,0,0))),Y=cross(N,X),D=normalize(N*max(z,.08)+(X*cos(u)+Y*sin(u))*sqrt(1.-z*z));float st=dv*(1.2+1.2*rnd(r));vec3 h=w+N*dv*1.3;for(int m=0;m<9;m++){h+=D*st;if(s(h*sc+.5)>thr){ao+=.25*(1.-float(m)/11.);break;}st*=1.32;}}}
    else{float d=dv*2.;for(int k=0;k<4;k++){ao+=.2*smoothstep(thr-.06,thr+.02,s((w+N*d)*sc+.5));d*=1.9;}}}
  float sh=1.;if(!cutf&&hq>0&&dot(N,L)>0.){vec3 D=normalize(L+(vec3(rnd(r),rnd(r),rnd(r))-.5)*.16),h=w+N*dv*1.6;float st=dv*(1.+rnd(r));for(int k=0;k<44;k++){h+=D*st;vec3 z=h*sc+.5;if(any(lessThan(z,vec3(0)))||any(greaterThan(z,vec3(1))))break;if(s(z)>thr){sh=0.;break;}st*=1.045;}}
  vec3 col=mix(vec3(.80,.64,.46),vec3(.95,.86,.72),.62*smoothstep(thr,thr+.42*(1.-thr)+.05,dn));col*=col;
  vec3 E=-rd,Hh=normalize(L+E);float nl=dot(N,L),df=max((nl+.18)/1.18,0.),ne=max(dot(N,E),0.),nh=max(dot(N,Hh),0.),oc=1.-clamp(ao,0.,1.)*.92,up=.5+.5*dot(N,M*vec3(0,0,1));
  float fz=.04+.96*pow(1.-max(dot(E,Hh),0.),5.),gloss=mix(.35,1.,smoothstep(thr+.1,thr+.5,dn));
  oc=pow(oc,1.45);
  vec3 lit=col*mix(vec3(.050,.034,.026),vec3(.150,.155,.165),up)*oc;                       // sky and ground
  lit+=col*vec3(.34,.315,.285)*ne*ne*mix(1.,oc,.8);                                        // soft lamp near the eye
  lit+=col*vec3(1.16,1.06,.93)*df*df*mix(vec3(.05,.018,.010),vec3(1),sh)*mix(1.,oc,.5);     // main lamp, warm where its shadow begins
  lit+=col*vec3(.07,.09,.12)*max(dot(N,K),0.)*oc;
  lit+=sh*fz*max(nl,0.)*(pow(nh,90.)*7.*gloss+pow(nh,18.)*1.3)*oc;
  lit+=vec3(.42,.50,.58)*pow(1.-ne,3.5)*.13*oc;
  if(cutf)lit=col*.95;
  lit=lit/(1.+lit*.16);
  o=vec4(sqrt(clamp(lit,0.,1.)),1);
}`;
const clamp_=v=>v<0?0:v>199?199:v|0;
export class Vol3D{
  constructor(cv){this.cv=cv;this.reset();
    const gl=this.gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
    this.ok=!!gl;if(!gl)return;this.init();
    cv.addEventListener('webglcontextlost',e=>e.preventDefault());
    cv.addEventListener('webglcontextrestored',()=>{this.init();if(this.d)this.load(this.d);this.onrestore&&this.onrestore()});
  }
  reset(){this.yaw=-.5;this.pitch=.18;this.zoom=1;this.px=0;this.py=0;this.cut=0}
  init(){const gl=this.gl,p=gl.createProgram();
    for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS)&&!gl.isContextLost()){console.error(gl.getShaderInfoLog(h));this.ok=false}gl.attachShader(p,h)}
    gl.linkProgram(p);gl.useProgram(p);this.u={};for(const n of['R','P','M','B','T','Z','thr','cut','mode','hq','F','J','G'])this.u[n]=gl.getUniformLocation(p,n);
    gl.bindVertexArray(gl.createVertexArray())}
  load(d){this.d=d;if(!this.ok)return;const gl=this.gl;if(this.tex)gl.deleteTexture(this.tex);
    this.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,this.tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,...d.td,0,gl.RED,gl.UNSIGNED_BYTE,d.tex);
    for(const[k,v]of[['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['WRAP_R','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_3D,gl['TEXTURE_'+k],gl[v])}
  // how deep the bone lies along the line of sight, so the cut starts at its front and not in the empty air before it
  deep(thr,rd,B){const d=this.d,[X,Y,Z]=d.td,key=[thr,...rd].join();if(this.dk===key)return this.dv;
    if(this.pd!==d.tex||this.pt!==thr){this.pd=d.tex;this.pt=thr;const L=[],T=thr*255,s=Math.max(2,Math.round(Math.max(X,Y,Z)/72));for(let z=s>>1;z<Z;z+=s)for(let y=s>>1;y<Y;y+=s)for(let x=s>>1;x<X;x+=s)if(d.tex[(z*Y+y)*X+x]>T)L.push((x+.5)/X*2-1,(y+.5)/Y*2-1,(z+.5)/Z*2-1);this.pl=new Float32Array(L)}
    const L=this.pl,n=L.length/3,H=new Uint32Array(200),e=Math.hypot(...B);if(n<20)return this.dv=[-e,e];for(let i=0;i<L.length;i+=3)H[clamp_((L[i]*B[0]*rd[0]+L[i+1]*B[1]*rd[1]+L[i+2]*B[2]*rd[2]+e)/(2*e)*200)]++;
    let a=0,b=199,c=0;while(a<199&&(c+=H[a])<n*.004)a++;c=0;while(b>0&&(c+=H[b])<n*.004)b--;this.dk=key;return this.dv=[(a-.5)/200*2*e-e,(b+1.5)/200*2*e-e]}
  draw(w,h,thr,mode,hq=1,n=0){if(!this.ok||!this.d)return;const gl=this.gl,cv=this.cv;
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    gl.viewport(0,0,w,h);const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
    // columns: screen right, view direction, screen up
    gl.uniformMatrix3fv(this.u.M,false,[cy,sy,0, -sy*cp,cy*cp,-sp, -sy*sp,cy*sp,cp]);
    const s=this.d.size,k=.5/Math.hypot(...s)*1.12;
    gl.uniform3f(this.u.B,s[0]*k,s[1]*k,s[2]*k);gl.uniform3f(this.u.T,...this.d.td);gl.uniform2f(this.u.R,w,h);gl.uniform2f(this.u.P,this.px,this.py);
    gl.uniform1f(this.u.Z,this.zoom);gl.uniform1f(this.u.thr,thr);let cut=this.cut;if(cut>0){const B=s.map(v=>v*k),e=Math.hypot(...B),[a,b]=this.deep(thr,[-sy*cp,cy*cp,-sp],B);cut=Math.max(1e-4,(a+(b-a)*cut/.8*.94+e)/(2*e))}gl.uniform1f(this.u.cut,cut);gl.uniform1i(this.u.mode,mode);
    // further passes of a still picture are averaged in: smooth edges and soft shadows
    const g=1.32472,jx=n?(n/g)%1-.5:0,jy=n?(n/g/g)%1-.5:0;gl.uniform1i(this.u.hq,hq);gl.uniform1f(this.u.F,n);gl.uniform1f(this.u.G,this.d.grain||0);gl.uniform2f(this.u.J,jx,jy);
    if(n){gl.enable(gl.BLEND);gl.blendColor(0,0,0,1/(n+1));gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA)}else gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES,0,3)}
}
