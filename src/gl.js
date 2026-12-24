const VS=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler3D;
uniform sampler3D V;uniform vec2 R,P;uniform mat3 M;uniform vec3 B,T;uniform float Z,thr,cut;uniform int mode;out vec4 o;
float s(vec3 p){return texture(V,p).r;}
void main(){
  vec2 q=(gl_FragCoord.xy-.5*R)/min(R.x,R.y)/Z-P;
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
  vec3 c=vec3(0);float A=0.;vec3 e=1.2/T;
  for(int i=0;i<900;i++){
    if(t0>t1||A>.97)break;
    vec3 p=(ro+rd*t0)*sc+.5;float v=s(p);
    float al=smoothstep(thr-.025,thr+.05,v);
    if(al>.01){
      vec3 g=vec3(s(p+vec3(e.x,0,0))-s(p-vec3(e.x,0,0)),s(p+vec3(0,e.y,0))-s(p-vec3(0,e.y,0)),s(p+vec3(0,0,e.z))-s(p-vec3(0,0,e.z)))*(T/T.x);
      float gl=length(g);vec3 N=gl>.004?-g/gl:-rd;
      vec3 L=normalize(M*vec3(-.45,-1.,.6));float df=max(dot(N,L),0.),fr=max(dot(N,-rd),0.),sp=pow(max(dot(reflect(-L,N),-rd),0.),24.);
      vec3 col=mix(vec3(.80,.64,.46),vec3(.99,.96,.90),smoothstep(thr,thr+.42*(1.-thr)+.05,v));
      col=col*(.16+.30*fr+.66*df)+sp*.16;
      al=1.-pow(1.-al*.75,1.);c+=(1.-A)*al*col;A+=(1.-A)*al;
    }
    t0+=dt;
  }
  o=vec4(c+(1.-A)*bg,1);
}`;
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
    gl.linkProgram(p);gl.useProgram(p);this.u={};for(const n of['R','P','M','B','T','Z','thr','cut','mode'])this.u[n]=gl.getUniformLocation(p,n);
    gl.bindVertexArray(gl.createVertexArray())}
  load(d){this.d=d;if(!this.ok)return;const gl=this.gl;if(this.tex)gl.deleteTexture(this.tex);
    this.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,this.tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,...d.td,0,gl.RED,gl.UNSIGNED_BYTE,d.tex);
    for(const[k,v]of[['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE'],['WRAP_R','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_3D,gl['TEXTURE_'+k],gl[v])}
  draw(w,h,thr,mode){if(!this.ok||!this.d)return;const gl=this.gl,cv=this.cv;
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    gl.viewport(0,0,w,h);const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
    // columns: screen right, view direction, screen up
    gl.uniformMatrix3fv(this.u.M,false,[cy,sy,0, -sy*cp,cy*cp,-sp, -sy*sp,cy*sp,cp]);
    const s=this.d.size,k=.5/Math.hypot(...s)*1.12;
    gl.uniform3f(this.u.B,s[0]*k,s[1]*k,s[2]*k);gl.uniform3f(this.u.T,...this.d.td);gl.uniform2f(this.u.R,w,h);gl.uniform2f(this.u.P,this.px,this.py);
    gl.uniform1f(this.u.Z,this.zoom);gl.uniform1f(this.u.thr,thr);gl.uniform1f(this.u.cut,this.cut);gl.uniform1i(this.u.mode,mode);
    gl.drawArrays(gl.TRIANGLES,0,3)}
}
