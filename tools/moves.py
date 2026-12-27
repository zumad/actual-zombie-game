"""How everyone moves. Legs come from motion capture (stretched or planted with IK), everything above them is layered on top:
exaggerated hips and spine, arms that hang on springs so they lag and swing, hands that droop, and full-body key poses for attacks.
Arm offsets are (out, forward, up) from the shoulder in arm lengths. Angles are degrees: (bow forward, roll, yaw)."""
from ragdoll import *
SG={'L':1.,'R':-1.}
armlen=lambda sk:np.linalg.norm(sk.off[IX['L Forearm']])+np.linalg.norm(sk.off[IX['L Hand']])
def cyc(keys,t):
    k=[(a-1,b) for a,b in keys]+list(keys)+[(a+1,b) for a,b in keys];return curve(k,t%1)
def legphase(c,n):
    """0 when the left foot is furthest forward; n = strides per loop"""
    d=-(c['L Foot']-c['R Foot'])[:,1];w=np.exp(-2j*np.pi*n*np.arange(c.F)/c.F);return -np.angle((d*w).sum())/(2*np.pi)
def stretch(c,k,drop=.0,wide=0.):
    """longer steps: ankles travel k times as far, hips sink to make room"""
    pole={};T={}
    for q in 'LR':h,kn,a=c[q+' Thigh'],c[q+' Calf'],c[q+' Foot'];pole[q]=nrm(kn-(h+a)/2+V(0,-.02,0));t=a.copy();m=c['Pelvis'][:,1].mean();t[:,1]=m+(t[:,1]-m)*k;t[:,0]+=SG[q]*wide;T[q]=t
    c.move((0,0,-drop*c.sk.leg))
    for q in 'LR':c.leg(q,T[q],pole[q])
def arm(c,q,o=(.1,.9,0),sw=(0,.1,.05),ph=0,n=1,noise=.05,seed=0,w=9,z=.38,pole=(1,-.35,-.6),droop=.35,curl=.5,claw=.2,keys=None,rake=0,follow=.6,haft=None,palm=None,hold=None):
    """one arm: aims at a moving point, dragged behind it by a spring"""
    s=SG[q];L=armlen(c.sk);t=c.t*n+ph+(0 if q=='L' else .5);off=np.array(o)+np.sin(2*np.pi*t)[:,None]*np.array(sw)+wave(c.F,[noise]*3,seed+(q=='R')*50)
    if keys is not None:off=cyc(keys,t)+wave(c.F,[noise]*3,seed+(q=='R')*50)
    ch=c.R[:,IX['Spine2']]@c.sk.rR[IX['Spine2']].T;f=logm(ch);f[:,0]*=.35;Q=expm(f*follow);T=c[q+' UpperArm']+ap(Q,off*V(s,-1,1)*L)
    if hold is not None:T=hold(c)
    else:T=spring(T,c.dur,w,z,c.loop)
    c.arm(q,T,ap(Q,np.broadcast_to(V(s*pole[0],-pole[1],pole[2]),(c.F,3))));fa=nrm(c[q+' Hand']-c[q+' Forearm']);d=nrm(fa*(1-droop)+V(0,0,-droop));d=nrm(spring(d,c.dur,w*1.5,z,c.loop)+wave(c.F,[.12]*3,seed+7,(1,2)) if hold is None else d);c.hand(q,d,palm)
    if haft is not None:grip(c,q,haft)
    k=curl+claw*np.sin(2*np.pi*t+1.2)+wave(c.F,claw*.5,seed+9)[:,0];c.curl(q,np.clip(k,-.15,1.5))
def grip(c,q,d,axis=(0,-1,0)):
    """turn the hand so that the tool in it points along d"""
    i=IX[q+' Hand'];r=c.sk.rP;fa=nrm(c[q+' Hand']-c[q+' Forearm']);d=nrm(np.broadcast_to(np.asarray(d,float),(c.F,3)));a=np.array(axis,float);n=steady(d,np.cross(d,fa),c.loop)
    c.setR(q+' Hand',frame(d,n)@frame(a,np.cross(a,nrm(r[IX[q+' FA']]-r[i]))).T@c.sk.rR[i])
def settled(*a,seed=0,**k):
    """the first of a few throws that ends flat, with no arm or leg left in the air"""
    best=None
    for s in range(seed,seed+80,10):
        c=fall(*a,seed=s,**k);h=c.P[-14:,:26,2].max()/c.sk.leg
        if best is None or h<best[0]:best=(h,c)
        if h<.42:break
    print(c.sk.name,'highest joint at rest',round(best[0],2));return best[1]
# ---------- zombies ----------
def shamble(sk,src,F,n,k=1.3,drop=.03,lean=12,sway=1.5,head=(0,0),seed=0,dur=None,arms={},reach=0,run=False,twist=0,loll=5,stride=0):
    """walk or run. reach: 0 = the plain walk, 1 = the same steps while clawing at the squad"""
    c=Clip.of(sk,src,F,dur=dur);ph=legphase(c,n);c.swell('Spine',sway);c.swell('Head',1.4);stretch(c,k,drop);c.ground(0 if run else 1,2);c.lock();c.stride=stride or c.stride;s=np.sin(2*np.pi*(n*c.t-ph));u=np.sin(4*np.pi*n*c.t-1)
    ln=lean*(1+.35*reach);c.bend(np.stack([ln+u*2.5,s*2.5,s*(twist+7*reach)],1)+wave(F,[1.5,2,2],seed))
    c.rot('Neck',np.stack([0*s-ln*.25,s*1.5,0*s],1));h=spring(np.stack([-ln*(.5+.2*reach)+u*4+head[0],head[1]*(1-.5*reach)+s*loll,-s*(twist+7*reach)*.7],1)+wave(F,[4,5,5],seed+3),c.dur,11,.3);c.rot('Head',h)
    for q in 'LR':
        a=dict(arms.get(q,arms.get('both',{})))
        if reach:a.update(RAKE);a.update(arms.get('grab',{}))
        arm(c,q,n=n,ph=a.pop('ph',0)-ph,seed=seed+11,**a)
    return c
RAKE=dict(keys=[(0,(.12,.72,.42)),(.22,(.10,.98,.30)),(.45,(-.05,.88,-.22)),(.62,(.05,.55,-.35)),(.82,(.22,.52,.20))],noise=.03,w=15,z=.5,droop=.12,claw=.55,curl=.55)
REACH=dict(o=(.02,.93,-.02),sw=(.03,.10,.08),droop=.38,noise=.06)
DEAD=dict(o=(.14,.10,-.93),sw=(.03,.26,.04),droop=.25,noise=.05,w=7,z=.25,pole=(.5,-1,-.2),curl=.45)
PUMP=dict(o=(.24,.38,-.50),sw=(-.12,.52,.20),noise=.04,w=16,z=.45,droop=.1,pole=(.7,-1,-.4),curl=.7)
Zs={
 'walker1':dict(walk=dict(src='m_walk_bruised',F=72,n=2,k=1.4,drop=.05,lean=15,head=(4,12),seed=1,arms=dict(L=dict(REACH,o=(.05,.84,-.26)),R=REACH))),
 'walker2':dict(walk=dict(src='m_walk_drunk',F=72,n=2,k=1.3,drop=.04,lean=12,sway=1.7,head=(0,-20),seed=2,arms=dict(L=DEAD,R=dict(REACH,o=(.06,.92,.06))))),
 'walker3':dict(walk=dict(src='m_run_injured',F=36,n=1,k=1.0,drop=.02,lean=15,sway=1.35,head=(2,16),seed=3,dur=1.15,run=True,stride=2.17,arms=dict(L=dict(REACH,o=(0,.9,.10)),R=dict(DEAD,sw=(.03,.34,.06))))),
 'walker4':dict(walk=dict(src='m_walk_slow_02',F=48,n=1,k=1.7,drop=.07,lean=20,sway=1.9,head=(-4,-10),seed=4,dur=1.2,loll=9,twist=6,arms=dict(both=dict(DEAD,o=(.20,.34,-.80),sw=(.04,.30,.08))))),
 'runner':dict(walk=dict(src='m_run_fast_01',F=32,n=1,k=1.05,drop=.02,lean=20,sway=1.25,seed=5,dur=.62,run=True,twist=8,loll=4,arms=dict(both=dict(PUMP,claw=.35)))),
 'brute':dict(walk=dict(src='m_walk_slow_02',F=48,n=1,k=1.35,drop=.06,lean=18,sway=1.8,seed=6,dur=1.3,twist=9,loll=3,arms=dict(both=dict(o=(.40,.36,-.62),sw=(-.05,.38,.10),w=8,z=.35,curl=.85,droop=.3,pole=(1,-.4,.2),noise=.03)))),
 'riot':dict(walk=dict(src='m_walk_slow_01',F=48,n=1,k=1.4,drop=.05,lean=11,sway=1.5,head=(4,6),seed=7,dur=1.25,arms=dict(L=dict(o=(.10,.70,-.12),sw=(.02,.08,.06),curl=1.,droop=.1,noise=.03),R=dict(DEAD,o=(.22,.40,-.72),sw=(.02,.24,.10))))),
 'bloater':dict(walk=dict(src='m_walk_slow_02',F=48,n=1,k=1.25,drop=.03,lean=-3,sway=2.2,head=(4,8),seed=21,dur=1.35,loll=8,twist=6,arms=dict(both=dict(o=(.52,.28,-.58),sw=(.06,.24,.08),w=7,z=.25,curl=.5,noise=.04)))),
 'spitter':dict(walk=dict(src='m_walk_bruised',F=72,n=2,k=1.45,drop=.10,lean=30,seed=22,arms=dict(both=dict(o=(.16,.62,-.30),sw=(.03,.22,.16),claw=.5,noise=.05,pole=(1,-.7,.2))))),
 'screamer':dict(walk=dict(src='m_run_injured',F=36,n=1,k=1.,drop=.02,lean=-10,sway=1.5,seed=23,dur=1.0,loll=8,arms=dict(both=dict(o=(.62,.36,-.16),sw=(.08,.16,.18),w=8,z=.25,noise=.10,claw=.45,curl=.35)))),
}
def deaths(c,seed,k=1.):
    """k: heavier bodies fly less"""
    F=c.F;return dict(
      dieA=fall(c,int(F*.15),40,1.35,push=(.2,1.4*max(k,.9),.2),hit=(.5*k,3.*max(k,.9),.5),spin=(0,0,.8),brace=.10,seed=seed,flail=1.0),
      dieB=fall(c,int(F*.55),40,1.35,push=(-.1,-1.3,0),hit=(-.4,-1.5,-.2),buckle=1.2,brace=.16,seed=seed+1,flail=.4),
      dieC=settled(c,int(F*.8),56,2.0,push=(-.5,2.2*k,4.6*k),hit=(0,.8,.5),spin=(-5.2*k,1.2,2.4),brace=.02,seed=seed+2,flail=2.4,rest_at=.75))
def zombie(name):
    sk=Skel(name);w=Zs[name]['walk'];c=shamble(sk,**w);g=shamble(sk,**w,reach=1);g.stride=c.stride;print(name,'stride',round(abs(c.stride),2),'slip',round(c.slide,3));heavy={'brute':.62,'bloater':.7,'riot':.85}.get(name,1)
    export(sk,dict(walk=c,grab=g,**deaths(c,w['seed'],heavy)));export(Skel(name+'_lo'));return c
# ---------- soldiers ----------
def dude():
    sk=Skel('dude')
    def hold(c):
        L=lambda q,p:np.broadcast_to(V(*p),(c.F,3));u=c.R[:,IX['Spine2']]@c.sk.rR[IX['Spine2']].T
        c.arm('R',L('R',(-.10,-.30,1.22)),(-1,.4,-.8));c.hand('R',(.1,-1,.1));c.curl('R',.55);c.arm('L',L('L',(.02,-.62,1.24)),(1,.2,-.9));c.hand('L',(-.5,-1,.25));c.curl('L',.5);return c
    r=Clip.of(sk,'m_run_neutral_01',32,dur=.73);r.lock();a=Clip.of(sk,'m_idle_breathe_01',48);stand(a,.17,.16);a.bend((7,0,0));a.rot('Head',(-5,0,0));hold(r);hold(a)
    export(sk,dict(run=r,aim=a,dieA=fall(r,4,40,1.35,push=(.2,1.0,.2),hit=(.3,2.4,.4),spin=(0,0,1.),brace=.1,seed=31,flail=1.2),dieB=fall(r,20,40,1.35,push=(0,-.6,0),buckle=1.6,brace=.14,seed=32)));export(Skel('dude_lo'))
# ---------- bosses ----------
def still(sk,F,dur,loop,f=0):
    """a frozen standing pose to build key-pose moves on"""
    c=Clip.of(sk,'m_idle_breathe_01',2);c=Clip(sk,np.repeat(c.R[:1],F,0),np.repeat(c.P[:1,0],F,0),dur,loop);c.floor=floor(c);return c
def floor(c):
    """hip position, floor height and ankle heights of the untouched pose"""
    b=c.soles()[0,...,2].min();return c['Pelvis'][0].copy(),b,[c[q+' Foot'][0,2]-b for q in 'LR']
def stand(c,w=.2,stag=.12,T=None,crouch=.05,lift=None,toe=None):
    """plant both feet: w = half the stance width, stag = left foot forward, T = per-foot moves on top (out, forward, up)"""
    k=c.sk.leg;h,base,ank=getattr(c,'floor',None) or floor(c);c.move((0,0,-base-crouch*k))
    for i,q in enumerate('LR'):
        s=SG[q];p=np.tile(V(h[0]+s*w*k/.8,h[1]-s*stag*k/.8+.02,ank[i]),(c.F,1))
        if T is not None:p+=T[q]*V(1,-1,1)*k
        pole=nrm(np.broadcast_to(V(s*.28,-1,.1),(c.F,3)));c.leg(q,p,pole);c.turn(q+' Foot',expm(np.tile(V(0,0,s*.22),(c.F,1))))
        if T is not None:up=np.clip(T[q][:,2:3]*k*2.2,0,.6);c.turn(q+' Foot',expm(np.concatenate([up,0*up,0*up],1)))
def feet(F,t,steps):
    """steps: (start, end, side, (x, forward)) in leg lengths, x is towards the character's left"""
    T={q:np.zeros((F,3)) for q in 'LR'}
    for a,b,q,(x,y) in steps:
        k=smooth((t-a)/(b-a));T[q]+=np.stack([x*k,y*k,.22*np.sin(np.pi*np.clip((t-a)/(b-a),0,1))**1.3],1)
    return T
def key(c,K,ch,default,scale=1.):
    k=[(t,d[ch]) for t,d in K if ch in d]
    if not k:return np.tile(np.array(default,float),(c.F,1))
    if k[0][0]>0:k=[(0,default)]+k
    if k[-1][0]<1:k+=[(1,default)]
    return curve(k,c.t)*scale
def attack(sk,B,F=60):
    """full-body key poses. Channels: hip (left, forward, up), yaw of the hips, bend of the spine, head, R and L hands, tool directions hR/hL"""
    K=B['atk'];dur=B.get('dur',1.);c=still(sk,F,dur,False);k=sk.leg;hip=key(c,K,'hip',(0,0,0));c.move(hip*V(1,-1,1)*k);yaw=key(c,K,'yaw',0)[:,0];c.rot('Pelvis',np.stack([0*yaw,0*yaw,yaw],1));T=feet(F,c.t,B.get('steps',()))
    stand(c,B.get('w',.24),B.get('stag',.12),T);b0=B.get('lean',10);bd=spring(key(c,K,'bend',(b0,0,0)),1.,34,.62,False);c.bend(bd);c.rot('Neck',np.stack([-bd[:,0]*.2]*1+[0*yaw]*2,1));hd=spring(key(c,K,'head',(-b0*.55,0,0)),1.,26,.45,False);c.rot('Head',hd);upper(c,B,K);return c
def upper(c,B,K=None,n=1,ph=0,seed=0,amp=1.,over={}):
    """arms for boss moves: rest pose B['R'/'L'], or keys when attacking"""
    for q in 'RL':
        a=dict(B.get(q,B.get('both',{})));a.update(over);reach=a.pop('tip',None);hf=a.pop('haft',None);h2=a.pop('two',None);hold=a.pop('hold',None);ax=a.pop('axis',(0,-1,0));P=a.pop('pole',(1,-.5,.1));L=armlen(c.sk);s=SG[q];k0=c.sk.leg/.8
        if hold:   # keeps a grip on something bolted to the chest
            i=IX['Spine1'];Q,t=c.M();pt=ap(Q[:,i],np.array(hold)*c.sk.S[i])+t[:,i];d=nrm(pt-c[q+' UpperArm']);c.arm(q,pt-nrm(d*.6+V(0,-.5,0))*.09*c.sk.S[IX[q+' Hand']],V(s*P[0],-P[1],P[2]));c.hand(q,pt-c[q+' Hand']);c.curl(q,.8);continue
        if K:
            o=key(c,K,q,a['o']);T=c[q+' UpperArm']+o*V(s,-1,1)*L;T=spring(T,1.,B.get('snap',38),.6,False);pl=key(c,K,'p'+q,P)*V(s,-1,1);c.arm(q,T,pl);fa=nrm(c[q+' Hand']-c[q+' Forearm']);c.hand(q,nrm(spring(fa+V(0,0,-.15),1.,30,.4,False)));c.curl(q,key(c,K,'c'+q,a.get('curl',.8))[:,0])
        else:
            z=dict(sw=(.02,.05,.04),noise=.04,w=8,z=.3);z.update({k:v for k,v in a.items()});z['sw']=np.array(z['sw'])*amp;arm(c,q,n=n,ph=ph,seed=seed+3,pole=P,**z)
        if h2:   # second hand on the same tool
            i=IX['R Hand'];Q,t=c.M();pt=ap(Q[:,i],(c.sk.rP[IX['R FA']]+V(*h2))*c.sk.S[i])+t[:,i];w=key(c,K,'two',1.)[:,0] if K else np.ones(c.F);T=c[q+' Hand']*(1-w[:,None])+(pt+V(0,.05,.02))*w[:,None];c.arm(q,T,V(s*P[0],-P[1],P[2]));fa=nrm(c[q+' Hand']-c[q+' Forearm']);c.hand(q,fa+.9*nrm(pt-c[q+' Hand']+V(0,-.03,0)));c.curl(q,1.)   # the wrist only gives part of the way
        if hf is not None:
            d=key(c,K,'h'+q,hf) if K else np.tile(np.array(hf,float),(c.F,1))+wave(c.F,[.06]*3,seed+5,(1,2));d=d*V(s,-1,1);d=nrm(spring(nrm(d),1. if K else c.dur,34 if K else 12,.55,c.loop))
            if reach:lo=np.clip((.16*k0-c[q+' Hand'][:,2])/(reach*c.sk.S[IX[q+' Hand']]),-1,.9)[:,None];d=np.where(d[:,2:]<lo,np.concatenate([nrm(d[:,:2])*np.sqrt(1-lo**2),lo],1),d)   # the tool stops at the road
            grip(c,q,d if c.loop else pace(d,.6,FWD*.3),ax)
def boss(name):
    B=Bs[name];sk=Skel(name);k=sk.leg;lean=B.get('lean',10);w=B.get('w',.24);sg=B.get('stag',.12)
    # idle: breathing, weight moving from leg to leg, head searching
    F=72;c=still(sk,F,3.,True);t=c.t*2*np.pi;s=np.sin(t);c.move(np.stack([.055*s,.015*np.cos(t),-.018*np.cos(2*t)],1)*k*B.get('sway',1));c.rot('Pelvis',np.stack([0*s,-2.5*s,4*np.cos(t)],1));stand(c,w,sg)
    c.bend(np.stack([lean+2.6*np.sin(2*t-.6),3.5*s,-6*np.cos(t-.5)],1)+wave(F,[.8,1,1],5));c.rot('Head',spring(np.stack([-lean*.6+2*np.sin(2*t),-3*s,9*np.sin(t+.8)],1)+wave(F,[3,4,5],6),3.,9,.35));upper(c,B,n=1,ph=.1,seed=2,amp=1.4);idle=c
    # side-step: one foot out, the other follows, hips over the standing leg
    F=44;D=.62;c=still(sk,F,1.,True);t=c.t;L=D*smooth(t/.46);R=D*smooth((t-.48)/.46);up=lambda a,b:.17*np.sin(np.pi*np.clip((t-a)/(b-a),0,1))**1.2;b=D*t;bob=-.025*np.cos(4*np.pi*t);s=np.sin(2*np.pi*t)
    T=dict(L=np.stack([L-b-D*.02,0*t,up(0,.46)],1),R=np.stack([R-b+D*.02,0*t,up(.48,.94)],1));c.move(np.stack([-.045*s,0*s,bob-.02],1)*k);c.rot('Pelvis',np.stack([0*s,5*s,4*s],1));stand(c,w,sg*.6,T,.07);c.stride=D*k
    c.bend(np.stack([lean+3*np.cos(4*np.pi*t),-6*s,-6*s],1));c.rot('Head',spring(np.stack([-lean*.6+3*np.cos(4*np.pi*t+1),3*s,2*s],1),1.,11,.35));upper(c,B,n=1,ph=.2,seed=4,amp=3.);step=c
    # run: used to storm in and to charge
    r=dict(src='m_run_neutral_01',k=1.25,lean=16,F=36,sway=1.3);r.update(B.get('run',{}));c=Clip.of(sk,r['src'],r['F'],dur=.8);ph=legphase(c,1);c.swell('Spine',r['sway']);stretch(c,r['k'],.05,.02);c.ground(0);c.lock();s=np.sin(2*np.pi*(c.t-ph));u=np.sin(4*np.pi*c.t)
    c.bend(np.stack([r['lean']+u*3,s*3,s*7],1));c.rot('Head',np.stack([-r['lean']*.75-u*3,0*s,-s*6],1));upper(c,dict(B,**{q:dict(B.get(q,B.get('both',{})),**r.get('arms',{})) for q in 'LR'}),n=1,ph=-ph,seed=6,amp=r.get('amp',5.));run=c
    # stunned: reeling on the spot
    F=48;c=still(sk,F,1.5,True);t=c.t*2*np.pi;c.move(np.stack([.10*np.sin(t),.06*np.cos(t),-.05+.02*np.cos(2*t)],1)*k);stand(c,w*1.1,sg,None,.06);c.bend(np.stack([lean+12+7*np.cos(t-.7),9*np.sin(t-.7),6*np.sin(t)],1));c.rot('Head',spring(np.stack([12+10*np.cos(t-1.6),20*np.sin(t-1.6),0*t],1),1.5,9,.3));hang=dict(o=(.22,.22,-.85),sw=(.08,.14,.05),w=6,z=.2,noise=.05,curl=.35);upper(c,{q:{**B.get(q,B.get('both',{})),**({} if 'hold' in B.get(q,{}) or 'two' in B.get(q,{}) else hang)} for q in 'LR'},n=1,seed=8);stun=c
    atk=attack(sk,B);die=fall(idle,6,60,2.1,**{**dict(push=(.1,-.7,0),hit=(.5,-1.1,0),buckle=1.0,brace=.30,g=9.,seed=40,flail=.5),**B.get('die',{})})
    print(name,'run stride',round(abs(run.stride),2),'slip',round(run.slide,3),'step',round(step.stride,2));C=dict(walk=step,idle=idle,run=run,stun=stun,atk=atk,die=die);export(sk,C);return C

Bs={
 'goliath':dict(lean=20,w=.30,both=dict(o=(.42,.42,-.62),curl=.8,pole=(1,-.6,.2)),run=dict(lean=26),steps=[(.40,.60,'R',(-.02,.34)),(.84,.99,'R',(.02,-.34))],
   atk=[(.16,dict(hip=(0,-.05,-.13),bend=(34,0,0),head=(-14,0,0),R=(.40,-.10,-.75),L=(.40,-.10,-.75))),(.42,dict(hip=(0,-.10,.02),bend=(-24,0,0),head=(-6,0,0),R=(.22,-.12,1.05),L=(.22,-.12,1.05),pR=(1,.6,.2),pL=(1,.6,.2))),(.53,dict(hip=(0,-.08,.03),bend=(-29,0,0),head=(-2,0,0),R=(.18,-.22,1.02),L=(.18,-.22,1.02))),(.63,dict(hip=(0,.17,-.08),bend=(26,0,0),head=(-18,0,0),R=(.02,.98,.22),L=(.02,.98,.22))),(.73,dict(hip=(0,.22,-.17),bend=(48,0,0),head=(-26,0,0),R=(.06,.62,-.72),L=(.06,.62,-.72))),(.84,dict(hip=(0,.20,-.15),bend=(43,0,0),head=(-24,0,0),R=(.12,.55,-.76),L=(.12,.55,-.76)))]),
 'surgeon':dict(lean=20,w=.18,stag=.18,both=dict(o=(.16,.60,-.42),curl=.25,claw=.35,noise=.07,pole=(1,-.7,.1)),run=dict(lean=24),dur=.9,steps=[(.40,.60,'R',(0,.42)),(.82,.99,'R',(0,-.42))],
   atk=[(.18,dict(hip=(-.03,-.05,-.05),yaw=-10,bend=(14,0,-14),R=(.30,.10,-.50),L=(.10,.70,-.10))),(.42,dict(hip=(-.05,-.12,-.02),yaw=-26,bend=(-10,-8,-30),head=(4,0,34),R=(.50,-.42,.62),L=(.10,.95,.30),pR=(1,-.2,.4))),(.52,dict(hip=(-.03,-.10,-.01),yaw=-24,bend=(-14,-8,-32),head=(4,0,34),R=(.45,-.50,.72),L=(.10,.92,.25))),(.63,dict(hip=(.02,.14,-.05),yaw=16,bend=(20,4,24),head=(-8,0,-24),R=(-.05,.95,.34),L=(.35,.10,-.35),cR=-.1)),(.75,dict(hip=(.03,.18,-.10),yaw=22,bend=(38,6,30),head=(-16,0,-30),R=(-.45,.62,-.58),L=(.45,-.20,-.45)))]),
 'warden':dict(lean=8,w=.24,stag=.2,R=dict(o=(.34,.38,-.42),curl=1.2,haft=(0,.7,.8),tip=.66,pole=(1,-.6,-.2)),L=dict(hold=(.20,-.42,1.16),pole=(1,-.2,-.6)),run=dict(lean=16,amp=2.5),dur=1.2,steps=[(.42,.60,'R',(0,.30)),(.84,.99,'R',(0,-.30))],
   atk=[(.18,dict(hip=(0,-.04,-.08),bend=(16,0,-8),R=(.40,.10,-.40),hR=(0,.6,.8))),(.42,dict(hip=(-.02,-.10,.02),yaw=-16,bend=(-12,0,-22),head=(0,0,20),R=(.28,-.10,.92),hR=(0,-.75,.6),pR=(1,.3,.3))),(.53,dict(hip=(-.02,-.10,.03),yaw=-16,bend=(-15,0,-24),head=(0,0,20),R=(.26,-.20,.90),hR=(0,-.9,.3))),(.63,dict(hip=(0,.13,-.12),yaw=10,bend=(28,0,12),head=(-14,0,-10),R=(.02,.92,-.05),hR=(0,1,-.1))),(.72,dict(hip=(0,.17,-.18),yaw=12,bend=(40,0,14),head=(-22,0,-12),R=(-.05,.72,-.62),hR=(-.1,.8,-.6))),(.84,dict(hip=(0,.16,-.16),yaw=10,bend=(36,0,12),head=(-20,0,-10),R=(-.02,.70,-.62),hR=(-.1,.8,-.6)))]),
 'inferno':dict(lean=9,w=.26,stag=.2,R=dict(hold=(-.09,-.20,1.26),pole=(1,-.6,-.6)),L=dict(hold=(-.07,-.56,1.29),pole=(1,-.1,-.9)),run=dict(lean=14),dur=1.9,
   atk=[(.20,dict(hip=(0,-.06,-.06),bend=(16,0,-6))),(.45,dict(hip=(0,-.10,0),yaw=-14,bend=(-15,0,-18),head=(6,0,20))),(.55,dict(hip=(0,-.09,0),yaw=-15,bend=(-16,0,-20),head=(6,0,22))),(.64,dict(hip=(0,.08,-.10),yaw=-16,bend=(17,0,-22),head=(-10,0,14))),(.76,dict(hip=(0,.05,-.09),yaw=0,bend=(12,0,2),head=(-8,0,0))),(.88,dict(hip=(0,.05,-.10),yaw=16,bend=(15,0,24),head=(-9,0,-14)))]),
 'wrecker':dict(lean=16,w=.30,R=dict(o=(.12,.62,-.44),curl=1.2,haft=(-.55,.6,.55),tip=.92,pole=(1,-.6,-.1),noise=.02),L=dict(o=(.10,.70,-.30),two=(0,-.34,-.02),pole=(1,-.5,-.2)),run=dict(lean=24,amp=1.5),dur=1.,snap=44,steps=[(.46,.62,'R',(0,.30)),(.86,.99,'R',(0,-.30))],
   atk=[(.16,dict(hip=(0,-.05,-.12),bend=(26,0,-14),R=(.20,.35,-.75),hR=(-.4,.5,-.7))),(.40,dict(hip=(0,-.10,.03),bend=(-22,0,-6),head=(-4,0,0),R=(-.14,.12,.95),hR=(0,-.6,.8),pR=(1,.5,.1),pL=(1,.5,.1))),(.52,dict(hip=(0,-.09,.04),bend=(-27,0,-4),head=(0,0,0),R=(-.14,-.02,.98),hR=(0,-1,.1))),(.62,dict(hip=(0,.18,-.12),bend=(30,0,2),head=(-16,0,0),R=(-.18,.86,-.20),hR=(0,1,-.05))),(.70,dict(hip=(0,.22,-.20),bend=(46,0,4),head=(-24,0,0),R=(-.20,.66,-.66),hR=(0,.8,-.55))),(.85,dict(hip=(0,.21,-.19),bend=(43,0,4),head=(-22,0,0),R=(-.20,.62,-.68),hR=(0,.8,-.55)))]),
 'banshee':dict(lean=8,w=.13,stag=.10,sway=1.6,both=dict(o=(.42,.52,-.30),sw=(.05,.06,.10),curl=.15,claw=.3,noise=.10,w=6,z=.22,pole=(1,-.6,.2)),run=dict(lean=22,amp=2),dur=1.7,snap=26,die=dict(push=(.1,.3,.1),hit=(0,1.2,.2),spin=(0,0,1.4),buckle=.6),
   atk=[(.22,dict(hip=(0,-.02,-.10),bend=(30,0,0),head=(18,0,0),R=(-.05,.45,-.05),L=(-.05,.45,-.05),cR=1.1,cL=1.1)),(.46,dict(hip=(0,-.05,-.17),bend=(44,0,0),head=(26,0,0),R=(-.22,.36,.10),L=(-.22,.36,.10),cR=1.3,cL=1.3)),(.60,dict(hip=(0,.06,.03),bend=(-24,0,0),head=(-16,0,0),R=(.86,.10,.42),L=(.86,.10,.42),cR=-.1,cL=-.1)),(.66,dict(hip=(0,.05,.03),bend=(-30,2,0),head=(-20,8,0),R=(.90,-.08,.44),L=(.90,-.08,.44),cR=-.1,cL=-.1)),(.72,dict(bend=(-27,-2,0),head=(-20,-10,0),R=(.88,-.02,.36),L=(.88,-.04,.48))),(.78,dict(bend=(-29,2,0),head=(-18,10,0),R=(.88,-.06,.46),L=(.88,-.02,.36))),(.86,dict(hip=(0,.03,.01),bend=(-20,0,0),head=(-14,-4,0),R=(.80,.06,.24),L=(.80,.06,.24),cR=0,cL=0))]),
 'timber':dict(lean=13,w=.27,stag=.16,both=dict(o=(.36,.42,-.40),curl=1.2,haft=(.5,.6,.65),tip=.80,axis=(0,1,0),pole=(1,-.6,.0)),run=dict(lean=22,amp=4),dur=1.5,steps=[(.44,.60,'R',(0,.32)),(.84,.99,'R',(0,-.32))],
   atk=[(.18,dict(hip=(0,-.04,-.12),bend=(28,0,0),R=(.45,-.05,-.70),L=(.45,-.05,-.70),hR=(.2,-.4,-.8),hL=(.2,-.4,-.8))),(.42,dict(hip=(0,-.10,.02),bend=(-22,0,0),head=(-2,0,0),R=(.42,-.22,.88),L=(.42,-.22,.88),hR=(.1,-.8,.5),hL=(.1,-.8,.5),pR=(1,.4,.3),pL=(1,.4,.3))),(.53,dict(hip=(0,-.09,.03),bend=(-27,0,0),head=(2,0,0),R=(.38,-.32,.88),L=(.38,-.32,.88),hR=(.1,-1,.1),hL=(.1,-1,.1))),(.63,dict(hip=(0,.16,-.08),bend=(24,0,0),head=(-14,0,0),R=(.10,.96,.12),L=(.10,.96,.12),hR=(0,1,.3),hL=(0,1,.3))),(.73,dict(hip=(0,.20,-.16),bend=(42,0,0),head=(-22,0,0),R=(-.25,.66,-.62),L=(-.25,.66,-.62),hR=(-.5,.6,-.6),hL=(-.5,.6,-.6))),(.84,dict(hip=(0,.17,-.14),bend=(36,0,0),head=(-20,0,0),R=(-.15,.62,-.60),L=(-.15,.62,-.60),hR=(-.4,.7,-.4),hL=(-.4,.7,-.4)))]),
 'general':dict(lean=4,w=.22,both=dict(o=(.34,.24,-.78),curl=1.,pole=(1,-.8,-.1)),run=dict(lean=14),dur=1.4,steps=[(.46,.62,'L',(0,.26)),(.84,.99,'L',(0,-.26))],
   atk=[(.16,dict(hip=(0,-.03,-.05),yaw=6,bend=(10,0,8),R=(.35,.10,-.70),L=(.36,.10,-.75))),(.40,dict(hip=(-.02,-.07,.03),yaw=-14,bend=(-11,0,-16),head=(-2,0,20),R=(.25,.02,.98),L=(.30,-.10,-.80),cR=.1,pR=(1,.2,.2))),(.54,dict(hip=(-.02,-.07,.04),yaw=-15,bend=(-13,0,-17),head=(-2,0,20),R=(.22,-.06,.99),L=(.30,-.12,-.80),cR=0)),(.64,dict(hip=(0,.15,-.06),yaw=14,bend=(15,0,18),head=(-8,0,-24),R=(-.02,1.0,.06),L=(.42,-.25,-.62),cR=0)),(.72,dict(hip=(0,.17,-.08),yaw=16,bend=(18,0,20),head=(-10,0,-26),R=(-.02,.98,-.08),L=(.42,-.25,-.62),cR=.1)),(.86,dict(hip=(0,.15,-.07),yaw=14,bend=(15,0,18),head=(-9,0,-24),R=(0,.99,.0),L=(.40,-.2,-.66),cR=.1))]),
 'leaper':dict(lean=34,w=.26,stag=.1,both=dict(o=(.40,.52,-.48),curl=.35,claw=.4,noise=.06,pole=(1,-.7,.4)),run=dict(src='m_run_fast_01',lean=34,k=1.1),dur=1.9,snap=40,
   atk=[(.12,dict(hip=(0,-.04,-.22),bend=(50,0,0),head=(-44,0,0),R=(.45,-.30,-.70),L=(.45,-.30,-.70))),(.25,dict(hip=(0,-.05,-.36),bend=(58,0,0),head=(-50,0,0),R=(.45,-.60,-.50),L=(.45,-.60,-.50))),(.32,dict(hip=(0,.12,.06),bend=(8,0,0),head=(-20,0,0),R=(.30,.45,.70),L=(.30,.45,.70))),(.48,dict(hip=(0,.10,.0),bend=(-12,0,0),head=(-10,0,0),R=(.62,.0,.78),L=(.62,.0,.78),cR=-.1,cL=-.1)),(.62,dict(hip=(0,.05,-.02),bend=(14,0,0),head=(-20,0,0),R=(.40,.65,.62),L=(.40,.65,.62),cR=-.1,cL=-.1)),(.69,dict(hip=(0,.02,-.38),bend=(56,0,0),head=(-42,0,0),R=(.22,.72,-.62),L=(.22,.72,-.62),cR=.3,cL=.3)),(.78,dict(hip=(0,.02,-.36),bend=(60,0,0),head=(-36,0,0),R=(.24,.70,-.66),L=(.24,.70,-.66)))],
   steps=[(.28,.36,'L',(.05,-.30)),(.28,.36,'R',(-.05,-.30)),(.56,.68,'L',(-.05,.30)),(.56,.68,'R',(.05,.30))]),
 'payday':dict(lean=2,w=.24,stag=.14,R=dict(o=(.44,.06,-.88),curl=1.2,pole=(1,-1,0),droop=.8,w=6,z=.2),L=dict(o=(.32,.62,-.20),curl=.5,pole=(1,-.6,-.2)),run=dict(lean=12,amp=2.5),steps=[(.42,.60,'L',(0,.34)),(.84,.99,'L',(0,-.34))],
   atk=[(.18,dict(hip=(0,-.04,-.07),yaw=8,bend=(10,0,10),L=(.25,.15,-.70),R=(.30,.15,-.90),cL=1.2)),(.42,dict(hip=(.03,-.11,-.02),yaw=24,bend=(-12,6,28),head=(2,0,-34),L=(.46,-.45,.66),R=(.24,.50,-.75),pL=(1,-.2,.4),cL=1.2)),(.53,dict(hip=(.03,-.10,-.01),yaw=23,bend=(-15,6,30),head=(2,0,-34),L=(.42,-.52,.74),R=(.22,.55,-.72),cL=1.2)),(.63,dict(hip=(-.01,.14,-.05),yaw=-14,bend=(18,-4,-22),head=(-8,0,22),L=(-.05,.96,.30),R=(.40,-.25,-.80),cL=-.1)),(.75,dict(hip=(-.02,.18,-.10),yaw=-20,bend=(32,-6,-28),head=(-14,0,28),L=(-.42,.62,-.52),R=(.45,-.45,-.70),cL=.1))]),
}
