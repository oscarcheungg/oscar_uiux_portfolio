"""Makes ../man.bin: Oscar's running man, taught to run. Needs numpy and scipy:

    python3 bake.py

1. Soft limbs (a curve with a thickness that changes along it) are fitted to
   the logo's own outline, so the rig starts out as the logo.
2. Each limb is keyed through a stride that passes through the logo's pose:
   the front leg becomes the back leg one step later, and the arms likewise.
3. The outline of every pose is traced, with the lines where a near limb
   crosses the body, and written as steps of a quarter of a unit.
"""
import os, re
import numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import distance_transform_edt as edt
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
svg=open(HERE+'logo.svg').read()
def flat(d,n=24):
    v=[float(x) for x in re.findall(r'-?\d+\.?\d*',d)]
    p=[np.array(v[:2])]; out=[p[0]]; v=v[2:]
    for i in range(0,len(v),6):
        a=out[-1]; b,c,e=[np.array(v[i+j:i+j+2]) for j in (0,2,4)]
        for t in np.linspace(0,1,n+1)[1:]: out.append((1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*e)
    return np.array(out)
body=flat(re.search(r'Flowing body" d="([^"]+)',svg)[1])
def sdf_poly(P,X,Y):
    q=np.stack([X,Y],-1); best=np.full(X.shape,1e9); ins=np.zeros(X.shape,bool)
    for a,b in zip(P,np.roll(P,-1,0)):
        e=b-a; L=e@e
        if L<1e-9: continue
        w=q-a; t=np.clip((w@e)/L,0,1); d=w-t[...,None]*e; best=np.minimum(best,(d**2).sum(-1))
        c=(a[1]>Y)!=(b[1]>Y); 
        with np.errstate(all='ignore'): ins^=c&(X<(b[0]-a[0])*(Y-a[1])/(b[1]-a[1])+a[0])
    return np.where(ins,-1,1)*np.sqrt(best)
def limb(P,R,X,Y,n=18):
    P=np.array(P,float); a,m,b=P; c=2*m-.5*(a+b); r0,rm,r1=R; rc=2*rm-.5*(r0+r1)
    t=np.linspace(0,1,n+1)[:,None]; C=(1-t)**2*a+2*t*(1-t)*c+t*t*b; t=t[:,0]; r=(1-t)**2*r0+2*t*(1-t)*rc+t*t*r1
    out=np.full(X.shape,1e9)
    for i in range(n):
        e=C[i+1]-C[i]; L=e@e+1e-9; u=np.clip(((X-C[i,0])*e[0]+(Y-C[i,1])*e[1])/L,0,1)
        out=np.minimum(out,np.hypot(X-C[i,0]-u*e[0],Y-C[i,1]-u*e[1])-(r[i]+u*(r[i+1]-r[i])))
    return out
def smin(a,b,k):
    h=np.maximum(k-abs(a-b),0)/k; return np.minimum(a,b)-h*h*k/4
def field(p,X,Y):
    sh,hp=p[0:2],p[2:4]
    tor=limb([sh,p[4:6],hp],p[6:9],X,Y)
    fa=limb([sh,p[9:11],p[11:13]],p[13:16],X,Y); ba=limb([sh,p[16:18],p[18:20]],p[20:23],X,Y)
    fl=limb([hp,p[23:25],p[25:27]],p[27:30],X,Y); bl=limb([hp,p[30:32],p[32:34]],p[34:37],X,Y)
    ka,kl=abs(p[37])+1,abs(p[38])+1
    d=smin(smin(tor,fa,ka),ba,ka); return smin(smin(d,bl,kl),fl,kl)
p0=np.array([350,335, 290,535, 330,440,40,50,50, 440,315,528,252,38,38,30, 260,330,158,345,38,40,50, 455,505,445,665,40,45,55, 190,590,85,640,50,52,60, 40,30],float)
if True:
    x=np.arange(-40,640,8.); y=np.arange(180,780,8.); X,Y=np.meshgrid(x,y); T=sdf_poly(body,X,Y); m=abs(T)<40
    f=lambda p:np.concatenate([np.clip(field(p,X,Y)-T,-30,30)[m],.8*(p[30:32]-[172,600]),.8*(p[16:18]-[255,330]),.5*(p[4:6]-[320,440]),1.*(p[2:4]-[290,540])])
    print('start',np.abs(f(p0)).mean())
    w=np.full(39,60.);w[:4]=25;lo,hi=p0-w,p0+w
    for i in [6,7,8,13,14,15,20,21,22,27,28,29,34,35,36]: lo[i]=24;hi[i]=80
    lo[37]=lo[38]=5;hi[37]=hi[38]=110
    r=least_squares(f,p0,x_scale=np.maximum(abs(p0)*.05,3),max_nfev=80,bounds=(lo,hi)); 
    b=abs(T)<10; e=np.abs(field(r.x,X,Y)-T)[b]; print('fit',np.abs(f(r.x)).mean(),'edge mean/max',e.mean(),e.max()); print(np.round(r.x,1).tolist()); q = r.x

# the stride
from scipy.interpolate import CubicSpline
S,H=q[0:2],q[2:4]
def cyc(keys,per):
    t=[k[0] for k in keys]; v=[np.r_[tuple(np.atleast_1d(x) for x in k[1:])] for k in keys]
    return CubicSpline(t+[per],np.array(v+[v[0]],float),bc_type='periodic')
rel=lambda i,o:q[i:i+2]-o
GY=818.
LEG=cyc([(0,rel(23,H),rel(25,H),q[27:30]),
 (.25,(95,82),(152,208),(38,42,52)),
 (.5,(32,115),(-14,229),(36,38,46)),
 (.75,(-34,118),(-128,210),(37,42,50)),
 (1,rel(30,H),rel(32,H),q[34:37]),
 (1.25,(-30,112),(-205,95),(40,44,54)),
 (1.5,(78,98),(-62,140),(38,40,46)),
 (1.75,(150,30),(60,146),(37,44,52))],2)
ARM=cyc([(0,rel(16,S),rel(18,S),q[20:23]),
 (.25,(-104,14),(-150,74),(31,33,44)),
 (.5,(-70,66),(20,116),(32,30,33)),
 (.75,(58,44),(146,2),(36,36,33)),
 (1,rel(9,S),rel(11,S),q[13:16]),
 (1.25,(58,46),(148,6),(36,36,33)),
 (1.5,(34,88),(128,58),(33,31,33)),
 (1.75,(-102,18),(-150,78),(31,33,44))],2)
def pose(f):
    c=np.cos(2*np.pi*f); s_=np.sin(2*np.pi*f)
    dip=(1-c)/2
    hip=H+[42*dip,-6*dip]; sh=S+[-4*s_-14*dip,-8*dip+5*s_]
    P={'sh':sh,'hp':hip,'mid':(q[4:6]-(S+H)/2)*(1-.75*dip)+(sh+hip)/2,'tr':q[6:9]+np.array([10,8,6])*dip}
    for n,ph in(('n',f%2),('f',(f+1)%2)):
        l=LEG(ph);a=ARM(ph); P[n+'l']=([hip,hip+l[:2],hip+l[2:4]],l[4:]); P[n+'a']=([sh,sh+a[:2],sh+a[2:4]],a[4:])
    P['head']=np.array([-5*s_+14*dip,-8*dip+9*s_]); P['turn']=3.5*s_
    return P
ka,kl=abs(q[37])+1,abs(q[38])+1
def fields(P,X,Y):
    t=limb([P['sh'],P['mid'],P['hp']],P['tr'],X,Y); L={k:limb(*P[k],X,Y) for k in('na','fa','nl','fl')}
    d=smin(smin(t,L['fa'],ka),L['na'],ka); d=smin(smin(d,L['fl'],kl),L['nl'],kl); return d,t,L

# tracing
FR=56; ST=4.
x=np.arange(-60,660,ST); y=np.arange(150,850,ST); X,Y=np.meshgrid(x,y)
TL=sdf_poly(body,X,Y)
def march(F):
    "zero lines of a grid, as chains of points"
    E={}; pt={}
    h,w=F.shape; s=F<0
    def edge(k):
        if k not in pt:
            o,j,i=k; a=F[j,i]; b=F[j,i+1] if o==0 else F[j+1,i]; t=a/(a-b)
            pt[k]=(x[i]+t*ST*(o==0),y[j]+t*ST*(o==1))
        return k
    c=s[:-1,:-1]*1+s[:-1,1:]*2+s[1:,1:]*4+s[1:,:-1]*8
    for j,i in zip(*np.where((c>0)&(c<15))):
        t,r,b,l=(0,j,i),(1,j,i+1),(0,j+1,i),(1,j,i); k=c[j,i]
        seg={1:[(l,t)],2:[(t,r)],3:[(l,r)],4:[(r,b)],5:[(l,t),(r,b)],6:[(t,b)],7:[(l,b)],8:[(b,l)],9:[(b,t)],10:[(t,r),(b,l)],11:[(b,r)],12:[(r,l)],13:[(r,t)],14:[(t,l)]}[k]
        for a,bb in seg: E[edge(a)]=edge(bb)
    out=[]
    while E:
        a=next(iter(E)); ch=[a]
        while a in E: a=E.pop(a); ch.append(a)
        out.append(np.array([pt[k] for k in ch]))
    return out
def resample(P,closed,gap=15):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; n=max(3,int(round(d[-1]/gap)))
    t=np.linspace(0,d[-1],n+1)[:-1] if closed else np.linspace(0,d[-1],n+1)
    return np.stack([np.interp(t,d,P[:,0]),np.interp(t,d,P[:,1])],1)
from scipy.ndimage import map_coordinates
at=lambda F,P:map_coordinates(F,[(P[:,1]-y[0])/ST,(P[:,0]-x[0])/ST],order=1,mode='nearest')
P0=pose(0); base=fields(P0,X,Y)[0]; res=TL-base
frames=[]
for n in range(FR):
    f=n/FR; P=pose(f); d,t,L=fields(P,X,Y)
    away=min(f,1-f)*FR; d=d+res*max(0,1-away/5)**1
    loops=[resample(c,True) for c in march(d) if len(c)>18]
    lines=[]
    for k,o in(('nl','fl'),('na','fa')):
        rest=np.minimum(L[o],t) if k=='na' else L[o]
        root=np.array(P[k][0][0])
        for c in march(L[k]):
            c=c[:-1]; ok=(at(rest,c)<2)&(at(d,c)<-8)&(np.hypot(*(c-root).T)>88)
            if ok.all() or not ok.any(): continue
            c=np.roll(c,-np.where(~ok)[0][0],0); ok=np.roll(ok,-np.where(~ok)[0][0])
            e=np.flatnonzero(np.diff(np.r_[0,ok,0]))
            for a,b in zip(e[::2],e[1::2]):
                s=c[a:b]
                if len(s)>12 and at(d,s).min()<-24: lines.append(resample(s,False))
    frames.append((loops,lines,P['head'],P['turn']))
q4=lambda v:int(round(v*4))
out=bytearray()
for loops,lines,h,t in frames:
    out+=bytes([len(loops),len(lines)])+np.array([q4(h[0]),q4(h[1]),q4(t)],'<i2').tobytes()
    for c in loops+lines:
        Q=np.round(c*4).astype(int); D=np.diff(Q,axis=0); assert abs(D).max()<128,abs(D).max()
        out+=np.array([len(c),*Q[0]],'<i2').tobytes()+D.astype('i1').tobytes()
open(HERE+'../man.bin','wb').write(out); print('bytes',len(out))
print([(len(l),len(k)) for l,k,_,_ in frames]); print(sum(len(p) for l,k,_,_ in frames for p in l+k))
