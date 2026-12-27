"""Step 2: a small numpy animation rig. A Clip holds every frame of one move at once, so each helper edits the whole move.
Space is Blender's: the character faces -Y, its left is +X, Z is up."""
import os,json,math,pickle
import numpy as np
CACHE=os.environ.get('BAKE_CACHE','/tmp/a/cache');OUT=os.environ.get('BAKE_OUT','/tmp/a/out')
SIDE=('Clavicle','UpperArm','Forearm','Hand','FA','FB');LEG=('Thigh','Calf','Foot','Toe0')
BONES=['Pelvis','Spine','Spine1','Spine2','Neck','Head']+[f'{s} {b}' for s in 'LR' for b in SIDE]+[f'{s} {b}' for s in 'LR' for b in LEG]+['Hair']
IX={b:i for i,b in enumerate(BONES)}
PAR={'Pelvis':None,'Spine':'Pelvis','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck','Hair':'Head'}
for s in 'LR':
    PAR.update({f'{s} Clavicle':'Spine2',f'{s} Thigh':'Pelvis'})
    for a,b in zip(SIDE,SIDE[1:]):PAR[f'{s} {b}']=f'{s} {a}'
    for a,b in zip(LEG,LEG[1:]):PAR[f'{s} {b}']=f'{s} {a}'
PI=[IX[PAR[b]] if PAR[b] else -1 for b in BONES]
SUB=[]
for i in range(len(BONES)):
    o=[i]
    for j in range(i+1,len(BONES)):
        if PI[j] in o:o.append(j)
    SUB.append(np.array(o))   # Hair is a loose bone on the crown, only the Banshee uses it
X,Y,Z=np.eye(3);FWD=-Y
V=lambda *a:np.array(a,float)
nrm=lambda v:v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-9)
smooth=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def expm(w):
    """rotation vectors (..,3) to matrices"""
    w=np.asarray(w,float);a=np.linalg.norm(w,axis=-1)[...,None,None];k=w/(a[...,0]+1e-12);K=np.zeros(w.shape[:-1]+(3,3))
    K[...,0,1],K[...,0,2],K[...,1,0],K[...,1,2],K[...,2,0],K[...,2,1]=-k[...,2],k[...,1],k[...,2],-k[...,0],-k[...,1],k[...,0]
    return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*(K@K)
def quat(M):
    """matrices to quaternions (x,y,z,w)"""
    m=M.reshape(-1,3,3);t=np.stack([1+m[:,0,0]-m[:,1,1]-m[:,2,2],1-m[:,0,0]+m[:,1,1]-m[:,2,2],1-m[:,0,0]-m[:,1,1]+m[:,2,2],1+m[:,0,0]+m[:,1,1]+m[:,2,2]],1);b=t.argmax(1);q=np.zeros((len(m),4))
    A,B,C=m[:,2,1]-m[:,1,2],m[:,0,2]-m[:,2,0],m[:,1,0]-m[:,0,1];xy,xz,yz=m[:,0,1]+m[:,1,0],m[:,0,2]+m[:,2,0],m[:,1,2]+m[:,2,1]
    for k,r in enumerate((np.stack([t[:,0],xy,xz,A],1),np.stack([xy,t[:,1],yz,B],1),np.stack([xz,yz,t[:,2],C],1),np.stack([A,B,C,t[:,3]],1))):q[b==k]=r[b==k]
    return (q/np.linalg.norm(q,axis=1,keepdims=True)).reshape(M.shape[:-2]+(4,))
def mat(q):
    x,y,z,w=np.moveaxis(q,-1,0);return np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1).reshape(q.shape[:-1]+(3,3))
def logm(M):
    q=quat(M);q=q*np.where(q[...,3:]<0,-1,1);s=np.linalg.norm(q[...,:3],axis=-1,keepdims=True);return q[...,:3]/(s+1e-12)*2*np.arctan2(s,q[...,3:])
def slerp(A,B,k):
    """k may be a scalar or one value per frame"""
    k=np.asarray(k,float);k=k.reshape(k.shape+(1,)*(A.ndim-1-k.ndim)) if k.ndim else k
    return A@expm(logm(np.swapaxes(A,-1,-2)@B)*k)
def between(a,b):
    a,b=nrm(a),nrm(b);c=np.cross(a,b);s=np.linalg.norm(c,axis=-1,keepdims=True);return expm(c/(s+1e-12)*np.arctan2(s,(a*b).sum(-1,keepdims=True)))
def frame(d,n):
    """axes from a bone direction and the hinge it bends around"""
    d=nrm(d);n=nrm(n-d*(n*d).sum(-1,keepdims=True));return np.stack([d,n,np.cross(d,n)],-1)
def steady(d,n,loop=False,rate=.3):
    """hinge n around the direction d: where the two line up it is undefined, so it rolls on by at most rate radians a frame"""
    n=nrm(n).copy()
    for j in range(1,len(n)*(2 if loop else 1)):
        j%=len(n);e=nrm(n[j-1]-d[j]*(n[j-1]@d[j]));w=np.clip(math.atan2(np.cross(e,n[j])@d[j],e@n[j]),-rate,rate);n[j]=e*math.cos(w)+np.cross(d[j],e)*math.sin(w)
    return n
def pace(d,rate=.61,lean=0):
    """a direction over time that never turns faster than rate radians a frame; when it has to turn right around it goes via lean"""
    d=nrm(d).copy()
    for j in range(1,len(d)):
        e=d[j-1];t=d[j];w=math.acos(np.clip(e@t,-1,1))
        if w>rate:v=t+lean;o=nrm(v-e*(e@v));d[j]=e*math.cos(rate)+o*math.sin(rate)
    return d
ap=lambda M,v:(M@np.asarray(v,float)[...,None])[...,0]
def spring(T,dur,w=9.,z=.4,loop=True,sub=4):
    """a heavy thing chasing T: lags behind, overshoots and settles. w is its speed, z its damping"""
    F=len(T);dt=dur/(F if loop else F-1)/sub;x=T[0].copy();v=np.zeros_like(x);o=T.copy()
    for r in range(4 if loop else 1):
        for i in range(F):
            o[i]=x;n=T[(i+1)%F] if loop else T[min(i+1,F-1)]
            for j in range(sub):t=T[i]+(n-T[i])*(j+1)/sub;v=v+dt*(w*w*(t-x)-2*z*w*v);x=x+dt*v
    return o
def wave(F,amp,seed,harm=(1,2,3)):
    """smooth looping noise, one column per entry of amp"""
    r=np.random.default_rng(seed);t=np.arange(F)/F*2*math.pi;amp=np.atleast_1d(amp);o=np.zeros((F,len(amp)))
    for h in harm:o+=r.uniform(.5,1,len(amp))/h*np.sin(h*t[:,None]+r.uniform(0,6.28,len(amp)))
    return o*amp/1.3
def curve(keys,ts):
    """smooth curve through (time, value) keys without overshoot between them (monotone cubic)"""
    t=np.array([k[0] for k in keys],float);v=np.array([np.atleast_1d(np.asarray(k[1],float)) for k in keys]);h=np.diff(t)[:,None];d=np.diff(v,axis=0)/h;m=np.zeros_like(v)
    if len(t)>2:
        a,b=d[:-1],d[1:];w1,w2=2*h[1:]+h[:-1],h[1:]+2*h[:-1]
        with np.errstate(divide='ignore',invalid='ignore'):m[1:-1]=np.where(a*b>0,(w1+w2)/(w1/a+w2/b),0)
    ts=np.clip(ts,t[0],t[-1]);i=np.clip(np.searchsorted(t,ts,'right')-1,0,len(t)-2);H=h[i];s=((ts-t[i])[:,None])/H
    return v[i]*(1+2*s)*(1-s)**2+m[i]*H*s*(1-s)**2+v[i+1]*s*s*(3-2*s)+m[i+1]*H*s*s*(s-1)
class Skel:
    """one character: mesh, weights reduced to BONES, and its scaled skeleton"""
    def __init__(s,name):
        d=pickle.load(open(f'{CACHE}/m_{name}.pkl','rb'));s.name=name;B='Bip01 ';d['rP']['Bip01 Hair']=d['rP']['Bip01 Head']+V(0,.02,.13);d['rR']['Bip01 Hair']=np.eye(3);d['par']['Bip01 Hair']='Bip01 Head';src=lambda b:B+b.replace('FA','Finger2').replace('FB','Finger21')
        s.rP=np.array([d['rP'][src(b)] for b in BONES]);s.rR=np.array([d['rR'][src(b)] for b in BONES]);sc=d['sc'];s.S=np.array([sc.get(B+(b[:2]+'Hand' if b[2:] in('FA','FB') else b),1.) for b in BONES]);s.tri=np.array(d['tri']);s.vi=np.array(d['vi']);s.uv=d['uv'];s.P=d['P']
        s.off=np.zeros((len(BONES),3))
        for i,b in enumerate(BONES):
            if PI[i]<0:continue
            p=PI[i];pn=d['par'][src(b)];k=sc.get('len '+B+b,1.)
            if any(q in b for q in('Clavicle','Head','Neck')) or 'Spine' in BONES[p] or b[2:]=='FA':k*=sc.get(pn,1.)
            if b[2:]=='FB':k*=s.S[i]
            s.off[i]=s.rR[p].T@(s.rP[i]-s.rP[p])*k
        def home(n):
            while True:
                k=n.replace(B,'')
                if k in IX:return IX[k]
                if 'Finger' in k and 'Finger0' not in k and 'Nub' not in k:return IX[k[:2]+('FA' if len(k)==9 else 'FB')]
                n=d['par'][n]
                if n is None:return 0
        s.bi=np.zeros((len(s.P),4),int);s.bw=np.zeros((len(s.P),4))
        for i,w in enumerate(d['wts']):
            a={}
            for n,k in w:h=home(n);a[h]=a.get(h,0)+k
            a=sorted(a.items(),key=lambda q:-q[1])[:4];t=sum(q[1] for q in a)
            for j,(h,k) in enumerate(a):s.bi[i,j]=h;s.bw[i,j]=k/t
        s.body=slice(0,d['n'])   # the person alone, without hair, skirt or gear
        s.hair=any(w[0][0]==B+'Hair' for w in d['wts'] if w);hz=s.rP[IX['L Thigh']][2]
        for i,w in enumerate(d['wts']) if s.hair else ():   # her torn skirt swings with the legs, more towards the hem
            if len(w)==1 and w[0]==(B+'Pelvis',1):k=.75*np.clip((hz-s.P[i][2])/.45,0,1);l=np.clip(.5+s.P[i][0]/.16,0,1);s.bi[i]=(0,IX['L Thigh'],IX['R Thigh'],0);s.bw[i]=(1-k,k*l,k*(1-l),0)
        dom=np.where(s.bw.max(1)>.5,s.bi[np.arange(len(s.bi)),s.bw.argmax(1)],0);s.sole={}
        for q in 'LR':   # heel, ball and toe tip of each shoe, in rest space
            f=s.P[(dom==IX[q+' Foot'])&(s.bw[:,0]>.5)];t=s.P[dom==IX[q+' Toe0']];lo=min(f[:,2].min(),t[:,2].min());hl=f[f[:,2]<lo+.04];hl=hl[hl[:,1].argmax()].copy();tp=t[t[:,1].argmin()].copy();ball=s.rP[IX[q+' Toe0']].copy();hl[2]=tp[2]=ball[2]=lo
            s.sole[q]=((IX[q+' Foot'],hl),(IX[q+' Foot'],ball),(IX[q+' Toe0'],tp))
        s.size=1.;s.leg=np.linalg.norm(s.off[IX['L Calf']])+np.linalg.norm(s.off[IX['L Foot']])
    def fk(s,R,pel):
        P=np.zeros(R.shape[:2]+(3,))
        for i,p in enumerate(PI):P[:,i]=pel if p<0 else P[:,p]+ap(R[:,p],s.off[i])
        return P
_an={}
def mocap(name):
    if name not in _an:
        z=np.load(f'{CACHE}/a_{name}.npz');k=[b.replace('Bip01 ','') for b in z['bones']];_an[name]=(z['R'][:,[k.index(b) if b in k else 0 for b in BONES]],z['pel'],[b in k for b in BONES])
    return _an[name]
class Clip:
    def __init__(s,sk,R,pel,dur,loop=True):s.sk,s.R,s.dur,s.loop=sk,R,dur,loop;s.F=len(R);s.stride=0;s.P=sk.fk(R,pel);s.t=np.arange(s.F)/(s.F if loop else s.F-1)
    @staticmethod
    def of(sk,name,F,start=0,end=None,dur=None,loop=True,shift=0.):
        """sample a mocap clip; loops lose their forward travel and can start at another point of the cycle"""
        A,pel,have=mocap(name);n=len(A)-1;end=n if end is None else end;u=((np.arange(F)/F+shift)%1 if loop else np.arange(F)/(F-1))*(end-start)+start;i=np.minimum(u.astype(int),n-1);k=u-i
        R=slerp(A[i],A[i+1],k);p=pel[i]+(pel[i+1]-pel[i])*k[:,None];dr=(pel[int(end)]-pel[int(start)])/(end-start);dr[2]=0;p=p-dr*(u-(start+end)/2)[:,None]
        for b in range(len(BONES)):
            if not have[b]:q=PI[b];R[:,b]=R[:,q]@sk.rR[q].T@sk.rR[b]
        return Clip(sk,R,p,dur or (end-start)/30,loop)
    def copy(s):c=Clip(s.sk,s.R.copy(),s.P[:,0].copy(),s.dur,s.loop);c.stride=s.stride;return c
    def __getitem__(s,b):return s.P[:,IX[b]]
    def turn(s,b,Q):
        i=IX[b];o=s.P[:,i:i+1].copy();j=SUB[i];Q=np.broadcast_to(Q,(s.F,3,3))[:,None];s.R[:,j]=Q@s.R[:,j];s.P[:,j]=o+ap(Q,s.P[:,j]-o)
    def rot(s,b,deg):
        """turn a bone by (pitch, roll, yaw) degrees: +pitch bows forward, +roll drops the left side, +yaw turns to its left"""
        d=np.radians(np.broadcast_to(np.asarray(deg,float),(s.F,3)));s.turn(b,expm(np.stack([d[:,0],d[:,1],d[:,2]],1)))
    def bend(s,deg,parts=(('Spine',.3),('Spine1',.35),('Spine2',.35))):
        for b,k in parts:s.rot(b,np.asarray(deg,float)*k)
    def swell(s,b,k):
        """exaggerate how a bone moves around its average pose, children follow"""
        i=IX[b];p=PI[i];L=np.swapaxes(s.R[:,p],-1,-2)@s.R[:,i];m=L[0]
        for _ in range(4):m=m@expm(logm(m.T@L).mean(0))
        N=m@expm(logm(m.T@L)*k);s.turn(b,s.R[:,p]@N@np.swapaxes(s.R[:,i],-1,-2))
    def move(s,d):s.P+=np.broadcast_to(np.asarray(d,float),(s.F,3))[:,None]
    def limb(s,U,F,H,T,pole):
        l1=np.linalg.norm(s.sk.off[IX[F]]);l2=np.linalg.norm(s.sk.off[IX[H]]);d=T-s[U];n=np.linalg.norm(d,axis=1,keepdims=True);mx=(l1+l2)
        L=np.where(n<.94*mx,n,mx*(.94+.055*(1-np.exp(-(n/mx-.94)/.055))));L=np.maximum(L,abs(l1-l2)*1.1+.02);u=nrm(d)
        if 'Arm' in U and not s.loop:u=pace(u,.5,FWD*.2)
        a=np.arccos(np.clip((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1));pv=np.broadcast_to(np.asarray(pole,float),(s.F,3));pv=nrm(pv-u*(pv*u).sum(1,keepdims=True));n=np.cross(u,pv)
        if 'Arm' in U:n=steady(u,n,s.loop);pv=np.cross(n,u)
        E=s[U]+l1*(u*np.cos(a)+pv*np.sin(a))
        # both bones share one hinge, so they never spin around their own length
        T=s[U]+u*L;r=s.sk.rP;a,b,c=r[IX[U]],r[IX[F]],r[IX[H]];n0=np.cross(nrm(c-a),Y if 'Arm' in U else FWD)
        s.setR(U,frame(E-s[U],n)@frame(b-a,n0).T@s.sk.rR[IX[U]]);s.setR(F,frame(T-s[F],n)@frame(c-b,n0).T@s.sk.rR[IX[F]])
    def arm(s,q,T,pole):s.limb(f'{q} UpperArm',f'{q} Forearm',f'{q} Hand',T,pole)
    def leg(s,q,T,pole):
        f=s.R[:,IX[q+' Foot']].copy();t=s.R[:,IX[q+' Toe0']].copy();s.limb(f'{q} Thigh',f'{q} Calf',f'{q} Foot',T,pole);s.setR(q+' Foot',f);s.setR(q+' Toe0',t)
    def setR(s,b,R):s.turn(b,R@np.swapaxes(s.R[:,IX[b]],-1,-2))
    def hand(s,q,d,palm=None):
        """point the hand along d; palm = where the palm faces"""
        s.turn(f'{q} Hand',between(s[f'{q} FA']-s[f'{q} Hand'],np.broadcast_to(np.asarray(d,float),(s.F,3))))
        if palm is not None:
            i=IX[f'{q} Hand'];a=nrm(s[f'{q} FA']-s[f'{q} Hand']);n=ap(s.R[:,i],s.sk.rR[i].T@V(0,0,-1) if 0 else s.palm0(q));f=lambda v:nrm(v-a*(v*a).sum(1,keepdims=True));w=f(np.broadcast_to(np.asarray(palm,float),(s.F,3)));n=f(n);an=np.arctan2((np.cross(n,w)*a).sum(1),(n*w).sum(1));s.turn(f'{q} Hand',expm(a*an[:,None]*.7));s.turn(f'{q} Forearm',np.eye(3))
    def palm0(s,q):
        if not hasattr(s.sk,'_palm'):
            s.sk._palm={}
            for k in 'LR':
                h,a=IX[k+' Hand'],IX[k+' FA'];d=nrm(s.sk.rP[a]-s.sk.rP[h]);y=FWD-d*(FWD@d);n=np.cross(d,nrm(y));n=n if n[2]<0 else -n;s.sk._palm[k]=s.sk.rR[h].T@n   # rest pose: arms out, palms down
        return s.sk._palm[q]
    def curl(s,q,an,tip=None):
        """close the fingers by an radians at the knuckles, tip at the middle joints"""
        n=ap(s.R[:,IX[q+' Hand']],s.palm0(q));d=nrm(s[q+' FA']-s[q+' Hand']);ax=np.cross(d,n);an=np.broadcast_to(an,(s.F,));tip=an*1.1 if tip is None else np.broadcast_to(tip,(s.F,));s.turn(q+' FA',expm(ax*an[:,None]));s.turn(q+' FB',expm(ax*tip[:,None]))
    def loose(s,dead=False):
        """hair hangs down and swings after the head"""
        i=IX['Hair'];H=s.R[:,5]@s.sk.rR[5].T;k=0 if dead else .85*smooth((H[:,2,2]+.3)/.6);s.setR('Hair',expm(spring(logm(H)*(1-k*np.ones(s.F))[:,None],s.dur,9,.22,s.loop)))
    def M(s):
        """skinning transform of every bone: rotation, scale, offset"""
        Q=s.R@np.swapaxes(s.sk.rR,-1,-2);return Q,s.P-ap(Q,s.sk.rP*s.sk.S[:,None])
    def verts(s,fr):
        Q,t=s.M();sk=s.sk;o=np.zeros((len(sk.P),3))
        for j in range(4):b=sk.bi[:,j];o+=sk.bw[:,j,None]*(ap(Q[fr][b],sk.P*sk.S[b,None])+t[fr][b])
        return o
    def soles(s):
        Q,t=s.M();return np.stack([np.stack([ap(Q[:,b],p*s.sk.S[b])+t[:,b] for b,p in s.sk.sole[q]],1) for q in 'LR'],1)
    def ground(s,follow=1.,soft=0):
        """put the lowest shoe on the floor: follow=1 every frame (walking), 0 only once (running, airborne)"""
        z=s.soles()[...,2].min((1,2))
        if soft:
            k=np.exp(-.5*(np.arange(-3*soft,3*soft+1)/soft)**2);k/=k.sum();z=np.convolve(np.pad(z,3*soft,mode='wrap' if s.loop else 'edge'),k,'valid')
        s.move(np.stack([0*z,0*z,-(z*follow+z.min()*(1-follow))],1))
    def lock(s):
        """how fast the planted foot travels = how far one loop carries the body"""
        a=s.soles().reshape(s.F,6,3);n=np.roll(a,-1,0)-a;k=(a[...,2]+np.roll(a,-1,0)[...,2]).argmin(1);z=a[...,2].min(1);v=n[np.arange(s.F),k,1][z<z.min()+.03]
        s.stride=float(np.median(v)*s.F);s.slide=float(np.median(np.abs(v*s.F-s.stride))/max(.01,s.stride));return s
def normals(P,tri,vi):
    T=vi[tri];a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]];n=np.cross(b-a,c-a);N=np.zeros_like(P)
    for k in range(3):np.add.at(N,T[:,k],n)
    return nrm(N)[vi]
conv=lambda p:np.stack([p[...,0],p[...,2],-p[...,1]],-1)
def export(sk,clips=None):
    """game space is x right, y up, z towards the camera. clips: {name: Clip}; a low-detail mesh has none and uses its big sibling's"""
    import base64
    vi=sk.vi;nb=len(BONES);R=sk.rR[None];c=Clip(sk,R.copy(),sk.rP[:1].copy(),1);N=conv(normals(c.verts(0),sk.tri,vi));P=conv(sk.P)[vi];lo,hi=P.min(0),P.max(0)
    a=np.zeros(len(vi),dtype=[('p','<u2',3),('n','u1',2),('b','u1',4),('w','u1',4)]);a['p']=np.round((P-lo)/(hi-lo)*65535)
    n=N/(np.abs(N).sum(1,keepdims=True)+1e-9);o=n[:,:2].copy();m=n[:,2]<0;sg=np.where(n[:,:2]>=0,1,-1);o[m]=((1-np.abs(n[:,1::-1]))*sg)[m];a['n']=np.round((o*.5+.5)*255)
    w=np.round(sk.bw[vi]*255);w[:,0]+=255-w.sum(1);a['w']=w;a['b']=sk.bi[vi]
    ix=sk.tri.astype('<u2');u=np.round(np.clip(sk.uv,0,1)*65535).astype('<u2');h=dict(v=len(vi),t=len(ix),lo=lo.round(4).tolist(),hi=hi.round(4).tolist());body=[a.tobytes()]
    if clips:
        if sk.hair:[c.loose(n[:3]=='die') for n,c in clips.items()]
        C=V((1,0,0),(0,0,1),(0,-1,0));Q=[];T=[];h['clips']={};k=0
        for cn,cl in clips.items():
            q,t=cl.M();Q.append(C@q@C.T);T.append(conv(t));h['clips'][cn]=[k,cl.F,round(cl.dur,3),round(abs(cl.stride),3)];k+=cl.F
        Q=quat(np.concatenate(Q));T=np.concatenate(T);tl,th=T.min((0,1)),T.max((0,1));f=np.zeros(T.shape[:2],dtype=[('q','<i2',4),('t','<u2',3)]);f['q']=np.round(Q*32767);f['t']=np.round((T-tl)/(th-tl)*65535);h.update(bones=nb,frames=k,sc=sk.S.round(4).tolist(),tlo=tl.round(4).tolist(),thi=th.round(4).tolist());body.append(f.tobytes())
    H=json.dumps(h,separators=(',',':')).encode();H+=b' '*(-len(H)%4);raw=len(H).to_bytes(4,'little')+H+ix.tobytes()+(b'\0\0' if ix.nbytes%4 else b'')+u.tobytes()+b''.join(body);n=57*1024
    os.makedirs(OUT,exist_ok=True);open(f'{OUT}/{sk.name}.json','w').write('[\n'+',\n'.join(json.dumps(base64.b64encode(raw[i:i+n]).decode()) for i in range(0,len(raw),n))+'\n]\n');print('BAKED',sk.name,h['v'],h['t'],h.get('frames',0),len(raw)//1024,'KB',flush=True)
