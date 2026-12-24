import sys;sys.path.insert(0,'/tmp/a');from bake import *
X,Y,Z=(1,0,0),(0,1,0),(0,0,1);rad=math.radians
def bulk(body,arm,arml,leg=1.15,head=.9):
    return {'Bip01 Spine':1+(body-1)*.6,'Bip01 Spine1':1+(body-1)*.85,'Bip01 Spine2':body,'Bip01 Pelvis':1+(body-1)*.45,'Bip01 Head':head,'Bip01 Neck':1+(body-1)*.7,
      **{f'Bip01 {s} {b}':k for s in 'LR' for b,k in dict(Clavicle=body,UpperArm=arm,Forearm=arm,Hand=arm*.95,Thigh=leg,Calf=leg).items()},**{f'len Bip01 {s} {b}':k for s in 'LR' for b,k in dict(UpperArm=arml,Forearm=arml,Hand=arml).items()}}
ease=lambda t:t*t*(3-2*t)
def keyed(keys,t):
    for (a,A),(b,B) in zip(keys,keys[1:]):
        if t<=b:
            k=ease((t-a)/(b-a));return [np.asarray(p,float)*(1-k)+np.asarray(q,float)*k for p,q in zip(A,B)]
    return [np.asarray(p,float) for p in keys[-1][1]]
B={}
# walk: (R hand offset from shoulder, L hand offset, lean) as a function of phase. attack: key frames of the same
def goliath(av):
    for s,x in (('L',1),('R',-1)):
        c=f'Bip01 {s} Clavicle';u=av.rP[f'Bip01 {s} UpperArm']
        for i in range(3):av.spike(u+V(x*(-.045+.035*i),.02+.02*i,.045),(x*(.1+.35*i),.4,1),.13-.02*i,.026,c,1,(0,.15,0))
        f=f'Bip01 {s} Forearm';av.cyl(av.rP[f]*.35+av.rP[f'Bip01 {s} Hand']*.65,av.rP[f'Bip01 {s} Hand']-av.rP[f],.075,.05,f,11,10)
    for i in range(4):av.spike(av.rP['Bip01 Spine2']+V(0,.09,.17-.12*i),(0,1,.45),.15,.035,'Bip01 Spine2',1)
B['goliath']=dict(m='Sports_Male_01',a='m_walk_slow_02',sc=bulk(1.75,2.1,1.5,1.35,.95),z=dict(seed=11,skin=(.47,.56,.42),blood=.72,smin=.24,sat=.6,lift=.82),eye=(255,60,20),sw=[(196,186,160)],build=goliath,lean=20,
  walk=lambda t:(V(-.42,-.30+.18*math.sin(t),-.62),V(.42,-.30-.18*math.sin(t),-.62)),hand=((0,-.4,-1),(0,-.4,-1)),pole=((-1,.7,.2),(1,.7,.2)),
  atk=[(0,(V(-.4,-.3,-.6),V(.4,-.3,-.6),18)),(.38,(V(-.25,.10,.78),V(.25,.10,.78),-22)),(.5,(V(-.25,.16,.80),V(.25,.16,.80),-26)),(.68,(V(-.22,-.75,-.35),V(.22,-.75,-.35),44)),(1,(V(-.4,-.3,-.6),V(.4,-.3,-.6),18))])
def surgeon(av):
    c=av.rP['Bip01 Spine2']
    for x in(-.11,.11):
        av.cyl(c+V(x,.21,-.22),(0,0,1),.40,.085,'Bip01 Spine2',10,10,((0,0),(0,1),(.2,1)));av.cyl(c+V(x,.21,-.14),(0,0,1),.24,.078,'Bip01 Spine2',0,10,((0,1),(1,1)));av.cyl(c+V(x,.21,.10),(0,0,1),.12,.085,'Bip01 Spine2',10,10,((0,1),(.5,1),(1,.3),(1,0)))
    for s in 'LR':
        h=av.rP[f'Bip01 {s} Hand'];
        for f in '1234':
            p=av.rP[f'Bip01 {s} Finger{f}'];d=nrm(p-h);av.spike(p,d,.30,.013,f'Bip01 {s} Hand',1,(0,0,0),5,2)
B['surgeon']=dict(m='Medical_Male_05',a='m_walk_bruised',sc=bulk(1.15,1.05,1.32,1,1.02),z=dict(seed=12,skin=(.50,.62,.34),blood=.66,sat=.5,smin=.24,lift=.88),eye=(120,255,40),sw=[(150,156,160)],build=surgeon,lean=22,
  walk=lambda t:(V(-.20,-.46,-.12+.07*math.sin(t)),V(.20,-.44,-.16-.07*math.sin(t))),hand=((-.1,-1,.35),(.1,-1,.35)),pole=((-1,.4,-.2),(1,.4,-.2)),
  atk=[(0,(V(-.2,-.46,-.1),V(.2,-.44,-.1),20)),(.4,(V(-.55,.12,.35),V(.55,.12,.35),-20)),(.6,(V(-.08,-.7,.10),V(.08,-.7,.10),30)),(1,(V(-.2,-.46,-.1),V(.2,-.44,-.1),20))])
def warden(av):
    c=V(.14,-.50,1.16);b='Bip01 Spine1'
    for x,ang in((-.25,16),(0,0),(.25,-16)):av.box(c+V(x,.0+abs(x)*.14,0),(.262,.035,1.12),b,11,axrot(Z,rad(ang)))
    av.box(c+V(0,-.028,.36),(.34,.02,.11),b,2);av.box(c+V(0,-.028,-.12),(.62,.03,.10),b,12)
    for z in(-.55,.55):av.box(c+V(0,-.02,z),(.62,.06,.05),b,10)
    h=av.rP['Bip01 R Finger2'];av.box(h+V(0,-.28,-.02),(.035,.70,.035),'Bip01 R Hand',11)
    av.ball(h+V(0,-.62,-.02),.03,'Bip01 R Hand',0,5)
B['warden']=dict(m='Police_Male_01',a='m_walk_slow_01',sc=bulk(1.32,1.4,1.12,1.15,1),z=dict(seed=13,skin=(.48,.56,.42),blood=.66,sat=.7),eye=(255,70,30),sw=[(48,54,64),(90,130,150)],build=warden,lean=8,
  walk=lambda t:(V(-.28,-.30,-.30+.05*math.sin(t)),V(-.02,-.50,-.18)),hand=((0,-.6,.3),(-1,-.2,0)),pole=((-1,.6,-.2),(1,.3,-.6)),
  atk=[(0,(V(-.28,-.30,-.30),V(-.02,-.5,-.18),8)),(.4,(V(-.30,.05,.62),V(.02,-.5,-.12),-10)),(.62,(V(-.05,-.72,-.05),V(-.02,-.5,-.2),30)),(1,(V(-.28,-.30,-.30),V(-.02,-.5,-.18),8))])
def inferno(av):
    b='Bip01 Spine2';c=av.rP[b]
    for x in(-.12,.12):av.cyl(c+V(x,.24,-.32),(0,0,1),.52,.095,b,13,12,((0,0),(0,.8),(.08,1),(.86,1),(.96,.6),(1,.25),(1,0)));av.cyl(c+V(x,.24,-.02),(0,0,1),.04,.098,b,0,12,((0,1),(1,1)))
    s='Bip01 Spine1';g=V(-.09,-.30,1.33)
    av.box(g,(.075,.40,.085),s,11);av.cyl(g+V(0,-.18,0),(0,-1,0),.42,.028,s,10,8);av.cyl(g+V(0,-.56,0),(0,-1,0),.14,.05,s,11,10,((0,.4),(0,1),(1,1.2),(1,.8)));av.ball(g+V(0,-.68,0),.034,s,0,6);av.cyl(g+V(0,-.02,-.10),(0,-1,0),.26,.045,s,13,10);av.box(g+V(0,.10,-.09),(.04,.06,.14),s,11)
B['inferno']=dict(m='Fire_Male_04',a='m_walk_slow_02',sc=bulk(1.4,1.35,1.05,1.2,1),z=dict(seed=14,skin=(.5,.42,.34),blood=.74,grime=.95,sat=.75,lift=.72),eye=(255,130,20),sw=[(150,30,18),(44,44,48)],build=inferno,lean=8,
  walk=lambda t:(V(.10,-.30,-.24),V(-.24,-.55,-.18)),hand=((.1,-1,.1),(-.5,-1,.2)),pole=((-1,.4,-.8),(1,.2,-.9)),
  atk=[(0,(V(.10,-.30,-.24),V(-.24,-.55,-.18),8)),(.35,(V(.10,-.26,-.2),V(-.24,-.5,-.14),-14)),(.6,(V(.10,-.34,-.24),V(-.24,-.58,-.18),16)),(1,(V(.10,-.30,-.24),V(-.24,-.55,-.18),8))])
def wrecker(av):
    h=av.rP['Bip01 R Finger2'];b='Bip01 R Hand'
    av.cyl(h+V(0,.18,-.02),(0,-1,0),1.0,.022,b,1,8);av.box(h+V(0,-.80,-.02),(.34,.17,.17),b,11)
    for x in(-.185,.185):av.box(h+V(x,-.80,-.02),(.05,.20,.20),b,12)
    for s,x in(('L',1),('R',-1)):av.box(av.rP[f'Bip01 {s} UpperArm']+V(-x*.01,0,.055),(.13,.17,.035),f'Bip01 {s} Clavicle',12,axrot(Y,rad(x*22)))
B['wrecker']=dict(m='Construction_Male_01',a='m_walk_bruised',sc=bulk(1.6,1.7,1.25,1.25,1),z=dict(seed=15,skin=(.52,.56,.40),blood=.64,sat=.85,smin=.24),eye=(255,60,20),sw=[(92,66,44),(96,100,108),(225,160,30)],build=wrecker,lean=16,
  walk=lambda t:(V(-.34,-.34+.06*math.sin(t),-.34),V(.42,-.26-.14*math.sin(t),-.58)),hand=((.2,-.3,-1),(0,-.4,-1)),pole=((-1,.6,.1),(1,.7,.2)),
  atk=[(0,(V(-.34,-.34,-.34),V(.42,-.3,-.5),14)),(.42,(V(-.05,.10,.72),V(.02,.06,.60),-24)),(.52,(V(-.05,.14,.74),V(.02,.10,.62),-27)),(.68,(V(.06,-.78,-.30),V(-.06,-.70,-.36),42)),(1,(V(-.34,-.34,-.34),V(.42,-.3,-.5),14))])
def bake(name,tris=2400,N=16,A=16):
    c=B[name];fr=load_anim(c['a'],N);idle=load_anim('m_idle_angry_01',1)[0];av=Avatar(c['m'],tris,skip=('opacity','pistol','knife','tools','flashlight'))
    for e in('Bip01 LEye','Bip01 REye'):av.ball(av.rP[e]+V(0,-.014,0),.022,'Bip01 Head',0,5)
    c['build'](av)
    def pose(f,R,L,lean):
        def fix(k):
            k['turn']('Bip01 Spine',axrot(X,rad(float(lean))));k['turn']('Bip01 Head',axrot(X,rad(-float(lean)*.8)));p=k['P']
            k['reach']('R',p['Bip01 R UpperArm']+R,c['pole'][0],c['hand'][0]);k['curl']('R',.75);k['reach']('L',p['Bip01 L UpperArm']+L,c['pole'][1],c['hand'][1]);k['curl']('L',.75)
        q=av.pose(f,c['sc'],fix);return q-V(0,0,np.percentile(q[:,2],.3))
    walk=[pose(f,*c['walk'](2*math.pi*i/N),c['lean']) for i,f in enumerate(fr)]
    atk=[pose(idle,*keyed(c['atk'],i/(A-1))) for i in range(A)]
    g=dict(c['z']);uv=atlas(av,name,zombify(**g),[c['eye']]+c['sw']);export(av,name,{'walk':walk,'atk':atk},uv)
for n in sys.argv[1:]:bake(n)
