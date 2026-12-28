"""Falling bodies: a small position-based ragdoll simulated offline and stored as a normal clip."""
from rig import *
N_=['L Thigh','R Thigh','Spine','pf','L UpperArm','R UpperArm','Neck','cf','Spine2','ht','hf','L Forearm','R Forearm','L Hand','R Hand','lf','rf','L Calf','R Calf','L Foot','R Foot','L Toe0','R Toe0'];K={n:i for i,n in enumerate(N_)}
LIMBS=[(4,11),(5,12),(11,13),(12,14),(13,15),(14,16),(0,17),(1,18),(17,19),(18,20),(19,21),(20,22),(2,8)]
def points(c,f):
    """joint positions of frame f plus helper points in front of the pelvis, chest and face"""
    P=c.P[f];q=lambda b:P[IX[b]];d=lambda b:c.R[f,IX[b]]@c.sk.rR[IX[b]].T;k=c.sk.S[IX['Spine2']]
    x={n:q(n) for n in N_ if n in IX};x.update(pf=q('Pelvis')+d('Pelvis')@V(0,-.13*k,0),cf=q('Spine2')+d('Spine2')@V(0,-.16*k,0),ht=q('Head')+d('Head')@V(0,-.02,.19)*c.sk.S[5],hf=q('Head')+d('Head')@V(0,-.13,.06)*c.sk.S[5],lf=q('L FB')+(q('L FB')-q('L FA')),rf=q('R FB')+(q('R FB')-q('R FA')));return np.array([x[n] for n in N_])
def fit(A,B,w=None):
    """best rigid turn from A to B"""
    a,b=A.mean(0),B.mean(0);U,_,W=np.linalg.svd((A-a).T@(B-b));D=np.diag([1,1,np.sign(np.linalg.det(W.T@U.T))]);return W.T@D@U.T,a,b
def fall(c0,f0,F=44,dur=1.5,push=(0,1.5,0),at=(4,5,6,8),hit=(0,0,0),spin=(0,0,0),brace=.12,limp=.0,g=11.,seed=0,flail=.6,buckle=0,rest_at=.55):
    """c0 frame f0 is the starting pose. push: speed of the whole body, hit: extra speed at the points `at`, spin: rad/s around the hips.
    brace: seconds the muscles keep the pose; buckle: knees give way forward"""
    sk=c0.sk;rng=np.random.default_rng(seed);x=points(c0,f0);x0=x.copy();S=sk.S;sub=5;H=1/30*dur*30/(F-1)/sub
    rad=np.zeros(23);rad[[0,1]]=.10*S[0];rad[[2,3]]=.09*S[1];rad[[4,5]]=.085*S[IX['L UpperArm']];rad[6]=.07;rad[7]=.03;rad[8]=.11*S[3];rad[[9,10]]=.05;rad[9]=.09*S[5];rad[[11,12]]=.05*S[IX['L Forearm']];rad[[13,14]]=.035*S[IX['L Hand']];rad[[15,16]]=.02;rad[[17,18]]=.06*S[IX['L Calf']];rad[[19,20]]=.055*S[IX['L Foot']];rad[[21,22]]=.03
    m=np.ones(23);m[[0,1,2,3]]=3.;m[[4,5,6,7,8]]=3.;m[[11,12,13,14,15,16]]=.7;m[[21,22]]=.7;iw=1/m
    hip=x[[0,1]].mean(0);v=np.tile(V(*push),(23,1))+np.cross(V(*spin),x-hip);v[list(at)]+=V(*hit);v+=rng.normal(0,.12,v.shape);v[11:17]+=rng.normal(0,flail,(6,3));v[[17,18]]+=V(0,-buckle,0)
    rest=[np.linalg.norm(x[a]-x[b]) for a,b in LIMBS];G=[(np.array([0,1,2,3]),1.),(np.array([4,5,6,7,8]),1.),(np.array([6,9,10]),1.),(np.arange(9),.05),(np.array([4,5,6,7,9,10]),.10),(np.array([17,19,21]),-1),(np.array([18,20,22]),-1)];ALL=np.arange(23);leg=np.linalg.norm(x0[0]-x0[17])+np.linalg.norm(x0[17]-x0[19]);out=[x.copy()];t=0.
    bent={}   # a joint that starts out over-stretched is not snapped back, that would launch the body
    for h,kn,an,la in((0,17,19,(0,1)),(1,18,20,(0,1)),(4,11,13,(4,5)),(5,12,14,(4,5))):bent[an]=(x0[an]-x0[kn])@np.cross(nrm(x0[kn]-x0[h]),nrm(x0[la[0]]-x0[la[1]]))
    for i in range((F-1)*sub):
        t+=H;v[:,2]-=g*H;v*=.997;p=x+v*H
        for it in range(10):
            br=.30*math.exp(-(t/max(brace,.01))**2)
            for ix,k in G+([(ALL,br)] if br>.01 else []):
                if k<0:k=.03+.3*math.exp(-t/.15)   # ankles go limp
                Q,a,b=fit(x0[ix],p[ix]);p[ix]+=k*((x0[ix]-a)@Q.T+b-p[ix])
            for (a,b),L in zip(LIMBS,rest):
                d=p[b]-p[a];n=np.linalg.norm(d)+1e-9;q=d/n*(n-L)/(iw[a]+iw[b]);p[a]+=q*iw[a];p[b]-=q*iw[b]
            soft=1-.95*np.clip((t/dur-rest_at)/.15,0,1)   # once down, joints give in and everything sinks to the road
            lat=nrm(p[0]-p[1]);la=nrm(p[4]-p[5])
            for h,kn,an in((0,17,19),(1,18,20)):   # knees only fold backwards, and never completely
                u=nrm(p[kn]-p[h]);a=np.cross(u,lat);w=((p[an]-p[kn])@a-max(0,bent[an]))*soft
                if w>0:p[an]-=a*w*.5;p[kn]+=a*w*.3
                d=p[an]-p[h];n=np.linalg.norm(d)
                fold=min(.42*leg,np.linalg.norm(x0[an]-x0[h]))
                if n<fold:q=d/n*(fold-n)*.5*soft;p[an]+=q;p[h]-=q*.4
            for h,kn,an in((4,11,13),(5,12,14)):
                u=nrm(p[kn]-p[h]);a=np.cross(u,la);w=((p[an]-p[kn])@a-min(0,bent[an]))*soft
                if w<0:p[an]-=a*w*.25;p[kn]+=a*w*.15
            for a in(11,12,13,14):   # arms stay outside the trunk
                for b,r in((8,.13*S[3]),(2,.12*S[1])):
                    d=p[a]-p[b];n=np.linalg.norm(d);r=min(r+rad[a],np.linalg.norm(x0[a]-x0[b]))
                    if n<r:p[a]+=d/n*(r-n)
            d=p[17]-p[18];n=np.linalg.norm(d)
            gap=min(.15,np.linalg.norm(x0[17]-x0[18]))
            if n<gap:q=d/n*(gap-n)*.5;p[17]+=q;p[18]-=q
            p[:,2]=np.maximum(p[:,2],rad)
        on=p[:,2]<rad+.004;v=(p-x)/H;sp=np.linalg.norm(v,axis=1,keepdims=True);v*=np.minimum(1,9/(sp+1e-9));v[on,:2]*=.72 if t>brace*.6 else .5;v[on,2]=np.maximum(v[on,2],-.0)*.2
        if t>rest_at*dur:v*=1-.06*min(1,(t-rest_at*dur)/(.25*dur))
        x=p
        if (i+1)%sub==0:out.append(x.copy())
    X=np.array(out);k=V(1,4,6,4,1)/16;pad=np.concatenate([X[:1]]*2+[X]+[X[-1:]]*2);S_=sum(w*pad[j:j+F] for j,w in enumerate(k));S_[0]=X[0];X=S_
    return cloth(c0,f0,X,dur)
def cloth(c0,f0,X,dur):
    """dress the simulated points with the full skeleton"""
    sk=c0.sk;F=len(X);D=lambda ix:np.array([fit(X[0][ix],x[ix])[0] for x in X]);pe,ch,he=D([0,1,2,3]),D([4,5,6,7,8]),D([6,9,10]);R0=c0.R[f0];R=np.repeat(R0[None],F,0)
    for b,Q in(('Pelvis',pe),('Spine',slerp(pe,ch,.35)),('Spine1',slerp(pe,ch,.7)),('Spine2',ch),('Neck',slerp(ch,he,.5)),('Head',he)):R[:,IX[b]]=Q@R0[IX[b]]
    for i,b in enumerate(BONES):
        if b[1]==' ':Q=pe if b[2:] in LEG else ch;R[:,i]=Q@R0[i]
    hip=X[:,[0,1]].mean(1);pel=hip+ap(pe,c0.P[f0,0]-X[0][[0,1]].mean(0));c=Clip(sk,R,pel,dur,False)
    for q in 'LR':
        i=q=='R';f=lambda n:X[:,K[n]]
        ch=[(f'{q} {a}',f(f'{q} {b}')-f(f'{q} {a}')) for a,b in(('UpperArm','Forearm'),('Forearm','Hand'))]+[(q+' Hand',f('lf' if q=='L' else 'rf')-f(q+' Hand'))]+[(f'{q} {a}',f(f'{q} {b}')-f(f'{q} {a}')) for a,b in(('Thigh','Calf'),('Calf','Foot'),('Foot','Toe0'))]
        for b,d in ch:   # swing each bone from its last direction to the next, so it never flips around its own length
            d=pace(d);r=[R0[IX[b]]]
            for j in range(1,F):r.append(between(d[j-1],d[j])@r[-1])
            c.setR(b,np.array(r))
    zs=np.array([np.percentile(c.verts(j)[sk.body,2],.4) for j in range(0,F,4)]+[np.percentile(c.verts(F-1)[sk.body,2],.4)]);z=np.interp(np.arange(F),[*range(0,F,4),F-1],zs);c.move(np.stack([0*z,0*z,np.maximum(-z,0)],1));return c
