# the lines of the logo as strokes of a pen: one whole line after another, and for every place the moment the pen is there
import numpy as np,cv2,json,base64,sys
from skimage.morphology import skeletonize
from scipy.spatial import cKDTree
im=cv2.imread('tooth.png',-1);R=im[:,:,2] if im.shape[2]>=3 else im;H,W=R.shape;K=3
B=cv2.resize(R,(W*K,H*K),interpolation=cv2.INTER_CUBIC)>105
sk=skeletonize(B);ys,xs=np.nonzero(sk);P={(y,x) for y,x in zip(ys,xs)}
def nb(p):
    y,x=p;o=[(y+a,x+b) for a,b in((-1,0),(1,0),(0,-1),(0,1)) if (y+a,x+b) in P]
    for a,b in((-1,-1),(-1,1),(1,-1),(1,1)):
        if (y+a,x+b) in P and (y+a,x) not in P and (y,x+b) not in P:o.append((y+a,x+b))
    return o
def edges():
    N={p:nb(p) for p in P};node={p for p in P if len(N[p])!=2};seen=set();E=[]
    for s in node:
        for q in N[s]:
            if (s,q) in seen:continue
            path=[s,q];seen.add((s,q))
            while path[-1] not in node:
                n=[k for k in N[path[-1]] if k!=path[-2]]
                if not n:break
                path.append(n[0])
            seen.add((path[-1],path[-2]));E.append(path)
    used={p for e in E for p in e}|node
    for p in P:
        if p in used:continue
        path=[p];used.add(p);cur=p
        while True:
            n=[k for k in N[cur] if k not in used]
            if not n:break
            cur=n[0];used.add(cur);path.append(cur)
        path.append(p);E.append(path)
    return E,node,N
for _ in range(3):   # drop the little spurs of the skeleton
    E,node,N=edges();cut=0
    for e in E:
        if len(e)<9 and (len(N[e[0]])==1)!=(len(N[e[-1]])==1):
            for p in(e if len(N[e[0]])==1 else e[::-1])[:-1]:P.discard(p)
            cut+=1
    if not cut:break
E,node,N=edges();E=[np.array(e,float) for e in E if len(e)>2]
# at a crossing go straight on
def d(e,end):q=e if end==0 else e[::-1];v=q[0]-q[min(len(q)-1,14)];return v/(np.linalg.norm(v)+1e-9)
while True:
    best=None;ends={}
    for i,e in enumerate(E):
        for k in(0,1):
            p=e[0 if k==0 else -1];ends.setdefault((round(p[0]/6),round(p[1]/6)),[]).append((i,k))
    for L in ends.values():
        for a in range(len(L)):
            for b in range(a+1,len(L)):
                if L[a][0]==L[b][0]:continue
                c=float(d(E[L[a][0]],L[a][1])@d(E[L[b][0]],L[b][1]))
                if c<-.45 and(best is None or c<best[0]):best=(c,L[a],L[b])
    if not best:break
    _,(i,k),(j,m)=best;x=E[i] if k==1 else E[i][::-1];y=E[j] if m==0 else E[j][::-1];E=[e for n,e in enumerate(E) if n not in(i,j)]+[np.vstack([x,y])]
ln=lambda e:np.hypot(*np.diff(e,axis=0).T).sum()
E=[e for e in E if ln(e)>12]
S=[]
for e in E:
    e=e[:,::-1]/K-1/K;c=np.linalg.norm(e[0]-e[-1])<2.5
    k=np.ones(7)/7;q=np.vstack([e[-4:-1],e,e[1:4]]) if c else np.vstack([[e[0]]*3,e,[e[-1]]*3]);e=np.stack([np.convolve(q[:,a],k,'valid') for a in(0,1)],1)
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(e,axis=0).T))];n=max(3,int(s[-1]/2.2));t=np.linspace(0,s[-1],n);S.append((np.stack([np.interp(t,s,e[:,0]),np.interp(t,s,e[:,1])],1),c))
print('strokes',len(S),'length',sum(ln(e) for e,_ in S))
# order: begin at the root on the left, always the nearest line next, with a wish to finish low places first
left=S[:];pos=np.array([W*.3,H*.97]);O=[]
# the outline comes first, piece after piece
F=im[:,:,0]>127;df=cv2.distanceTransform(F.astype(np.uint8),cv2.DIST_L2,5);edge=lambda e:np.mean([df[min(H-1,int(y)),min(W-1,int(x))]<5 for x,y in e])
out=[q for q in left if edge(q[0])>.7 and ln(q[0])>60];left=[q for q in left if not any(q is o for o in out)];print('outline',[(int(ln(e)),e[0].astype(int).tolist(),e[-1].astype(int).tolist()) for e,_ in out])
while out:
    D=[(np.hypot(*(e[k]-pos)),i,k) for i,(e,c) in enumerate(out) for k in(0,-1)];_,i,k=min(D);e,c=out.pop(i);e=e if k==0 else e[::-1];O.append(e);pos=e[-1]
while left:
    b=None
    for i,(e,c) in enumerate(left):
        dd=np.hypot(*(e-pos).T)
        C=[int(dd.argmin())] if c else [0,len(e)-1]
        for j in C:
            v=dd[j]+(H-e[:,1].max())*.35
            if b is None or v<b[0]:b=(v,i,j)
    _,i,j=b;e,c=left.pop(i);e=np.vstack([e[j:-1],e[:j+1]]) if c else(e if j==0 else e[::-1]);O.append(e);pos=e[-1]
# time runs with the length; between two lines the pen is lifted and hurries
T=[];t=0
for i,e in enumerate(O):
    if i:t+=np.linalg.norm(e[0]-O[i-1][-1])*.3+2
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(e,axis=0).T))];T.append(t+s);t+=s[-1]
pts=np.vstack(O);tm=np.concatenate(T)/t;print('hops',sum(np.linalg.norm(O[i+1][0]-O[i][-1]) for i in range(len(O)-1)))
yy,xx=np.nonzero(R>3);dist,ix=cKDTree(pts).query(np.stack([xx,yy],1));print('far',np.percentile(dist,[50,95,99.5,100]))
G=np.zeros((H,W,3),np.uint8);v=(tm[ix]*65535).astype(int);G[yy,xx,2]=v>>8;G[yy,xx,1]=v&255;
# the way of the pen: x*8,y*8 (each line begins with its own length)
a=[]
for e,s in zip(O,T):
    a.append(len(e))
    for (x,y),q in zip(e,s):a+=[int(round(x*32)),int(round(y*32))]
open('pen.txt','w').write(base64.b64encode(np.array(a,np.uint16).tobytes()).decode());print('bytes',len(a)*2)
pv=[np.where((R>3),0,0)]
o=[]
for f in(.05,.25,.5,.8,1):
    m=np.zeros((H,W),np.uint8);k=(tm[ix]<=f);m[yy[k],xx[k]]=R[yy[k],xx[k]];o.append(m)
cv2.imwrite('/tmp/pen.png',np.hstack(o))
