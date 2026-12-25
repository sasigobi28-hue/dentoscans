# the contour tooth as a small map: red = the lines, green = when each place of a line is drawn, blue = the inside of the tooth
import re,numpy as np,cv2,heapq
import cairocffi as C
s=open('logo.svg').read();P=re.findall(r'<path[^>]*d="([^"]*)"',s);W,H=360,394;S=3
sf=C.ImageSurface(C.FORMAT_A8,W*S,H*S);c=C.Context(sf);k=W*S/2740;c.scale(k,k);c.translate(0,3000);c.scale(.1,-.1);c.set_fill_rule(C.FILL_RULE_WINDING)
tk=re.compile(r'[a-zA-Z]|-?\d+\.?\d*')
for d in P:
    t=tk.findall(d);i=0;cmd='';x=y=sx=sy=0
    while i<len(t):
        if t[i].isalpha():cmd=t[i];i+=1
        if cmd in'zZ':c.close_path();x,y=sx,sy;continue
        n={'m':2,'l':2,'c':6}[cmd.lower()];v=[float(q) for q in t[i:i+n]];i+=n
        if cmd.islower():v=[q+(x if j%2==0 else y) for j,q in enumerate(v)]
        if cmd in'mM':c.move_to(*v);sx,sy=v;cmd='l' if cmd=='m' else 'L'
        elif cmd in'lL':c.line_to(*v)
        else:c.curve_to(*v)
        x,y=v[-2:]
    c.fill()
A=np.frombuffer(bytes(sf.get_data()),np.uint8).reshape(H*S,-1)[:,:W*S].copy()
line=cv2.resize(A,(W,H),interpolation=cv2.INTER_AREA)
m2=cv2.resize(A,(W*2,H*2),interpolation=cv2.INTER_AREA)>110
n,l=cv2.connectedComponents(m2.astype(np.uint8),connectivity=8);sz=np.bincount(l.ravel());print('parts',n-1,sorted(sz[1:])[::-1][:12])
T=np.full(m2.shape,np.inf)
for q in range(1,n):
    if sz[q]<30:continue
    ys,xs=np.nonzero(l==q);b=[(ys.max(),xs[ys.argmax()])]
    # begin at the tips of the roots
    if sz[q]>4000:
        for half in(xs<W,xs>=W):
            if half.any():j=np.where(half)[0][ys[half].argmax()];b.append((ys[j],xs[j]))
    h=[(0.,*p) for p in set(b)];
    for _,a,e in h:T[a,e]=0
    heapq.heapify(h)
    while h:
        d,a,e=heapq.heappop(h)
        if d>T[a,e]:continue
        for u in(-1,0,1):
            for v in(-1,0,1):
                f,g=a+u,e+v
                if(u or v)and 0<=f<H*2 and 0<=g<W*2 and m2[f,g]:
                    w=d+(1.414 if u and v else 1)
                    if w<T[f,g]:T[f,g]=w;heapq.heappush(h,(w,f,g))
    M=T[l==q];M=M[np.isfinite(M)];print(q,sz[q],M.max());T[l==q]/=max(M.max(),300)
F=np.isfinite(T);T[~F]=0
num=cv2.resize((T*F).astype(np.float32),(W,H),interpolation=cv2.INTER_AREA);den=cv2.resize(F.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA);tm=np.where(den>.02,num/np.maximum(den,.02),1)
# even pace: equal amounts of line in equal time
v=tm[line>60];o=np.sort(v);tm=np.interp(tm,o,np.linspace(0,1,len(o)))
cl=cv2.morphologyEx((line>60).astype(np.uint8)*255,cv2.MORPH_CLOSE,np.ones((9,9)));ct,_=cv2.findContours(cl,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);fill=np.zeros((H,W),np.uint8);cv2.drawContours(fill,[max(ct,key=cv2.contourArea)],-1,255,-1);fill=cv2.GaussianBlur(fill,(3,3),0)
cv2.imwrite('tooth.png',np.dstack([fill,(tm*255).astype(np.uint8)*(line>4),line]))
pv=[]
for t in(.15,.4,.7,1):pv.append(np.where(tm<=t,line,0).astype(np.uint8))
pv.append(fill);cv2.imwrite('/home/claude/dento/shots/lt.png',np.hstack(pv))
