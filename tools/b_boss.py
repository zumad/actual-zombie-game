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
def banshee(av):
    c=av.rP['Bip01 Head']
    for i in range(26):   # long wild hair and torn veil
        a=math.pi*(-.16+1.32*i/25);d=V(math.cos(a),math.sin(a)*.9,0);av.spike(c+V(0,.02,.13)+d*V(.085,.10,1),(d[0]*.5,d[1]*.9+.1,-.55),.50+.14*math.sin(i*2.3),.046,'Bip01 Head',1,(d[0]*.2,.35,-.7),5,4)
    for i in range(18):
        a=2*math.pi*i/18;d=V(math.cos(a),math.sin(a),0);b='Bip01 Pelvis';av.spike(av.rP[b]+V(0,.0,.02)+d*V(.14,.11,1),(d[0]*.3,d[1]*.3,-1),.66+.14*math.sin(i*4.1),.085,b,2+(i%2),(0,.15,0),4,4)
    for s in 'LR':
        h=av.rP[f'Bip01 {s} Hand']
        for f in '1234':q=av.rP[f'Bip01 {s} Finger{f}'];av.spike(q,nrm(q-h),.24,.012,f'Bip01 {s} Hand',1,(0,0,0),5,2)
B['banshee']=dict(m='Medical_Female_01',a='m_walk_drunk',sc=bulk(1.0,.92,1.4,.95,1.16),z=dict(seed=21,skin=(.62,.68,.72),blood=.70,sat=.15,smin=.22,lift=1.0),eye=(150,235,255),sw=[(196,204,214),(150,158,176),(120,126,146)],build=banshee,lean=10,
  walk=lambda t:(V(-.34,-.40,.02+.10*math.sin(t)),V(.34,-.40,.02-.10*math.sin(t))),hand=((-.2,-1,-.5),(.2,-1,-.5)),pole=((-1,.4,-.2),(1,.4,-.2)),
  atk=[(0,(V(-.34,-.4,.02),V(.34,-.4,.02),10)),(.38,(V(-.10,-.22,.10),V(.10,-.22,.10),34)),(.58,(V(-.62,.05,.34),V(.62,.05,.34),-30)),(.8,(V(-.62,.05,.30),V(.62,.05,.30),-28)),(1,(V(-.34,-.4,.02),V(.34,-.4,.02),10))])
def timber(av):
    for s,x in(('R',-1),('L',1)):   # an axe in each hand
        h=av.rP[f'Bip01 {s} Finger2'];b=f'Bip01 {s} Hand'
        av.cyl(h+V(0,-.16,-.02),(0,1,0),.82,.021,b,1,8);av.box(h+V(0,.58,-.06),(.04,.15,.16),b,11);av.box(h+V(0,.60,-.17),(.03,.27,.12),b,11);av.box(h+V(0,.60,-.24),(.012,.31,.04),b,10)
    b='Bip01 Spine2';c=av.rP[b]
    for i,(x,z) in enumerate(((-.12,-.10),(.02,-.10),(.15,-.10),(-.05,.02),(.09,.02),(.02,.13))):av.cyl(c+V(x-.32,.22,z),(1,0,0),.62,.062,b,2 if i%2 else 1,9);av.cyl(c+V(x-.325,.22,z),(1,0,0),.005,.052,b,3,9);av.cyl(c+V(x+.298,.22,z),(1,0,0),.005,.052,b,3,9)
B['timber']=dict(m='Wood_Male_01',a='m_walk_slow_01',sc=bulk(1.5,1.55,1.25,1.2,1),z=dict(seed=22,skin=(.50,.57,.42),blood=.66,sat=.95,smin=.24,lift=1.0),eye=(255,70,20),sw=[(96,66,40),(120,84,52),(196,160,110)],build=timber,lean=14,
  walk=lambda t:(V(-.36,-.30+.08*math.sin(t),-.34),V(.36,-.30-.08*math.sin(t),-.34)),hand=((-.15,-.6,-.7),(.15,-.6,-.7)),pole=((-1,.6,.1),(1,.6,.1)),
  atk=[(0,(V(-.36,-.3,-.34),V(.36,-.3,-.34),14)),(.4,(V(-.62,.10,.46),V(.62,.10,.46),-22)),(.52,(V(-.60,.14,.50),V(.60,.14,.50),-25)),(.68,(V(.05,-.72,-.12),V(-.05,-.72,-.12),36)),(1,(V(-.36,-.3,-.34),V(.36,-.3,-.34),14))])
def general(av):
    b='Bip01 Spine2';c=av.rP[b];H='Bip01 Head';t=av.rP[H]
    av.cyl(t+V(0,.015,.155),(0,-.05,1),.10,.135,H,2,14,((0,0),(0,.86),(.35,.86),(.75,1.22),(1,1.12),(1,0)));av.cyl(t+V(0,-.02,.15),(0,-.12,1),.022,.15,H,1,14,((0,0),(0,1),(1,1),(1,0)));av.ball(t+V(0,-.125,.215),.026,H,3,6)
    for s,x in(('L',1),('R',-1)):av.box(av.rP[f'Bip01 {s} UpperArm']+V(-x*.02,0,.065),(.16,.13,.03),f'Bip01 {s} Clavicle',3,axrot(Y,rad(x*14)));[av.cyl(av.rP[f'Bip01 {s} UpperArm']+V(x*(.055),-.05+.033*i,.055),(x*.25,0,-1),.07,.012,f'Bip01 {s} Clavicle',3,5) for i in range(4)]
    for i in range(6):av.box(c+V(.05+.05*(i%3),-.150,-.03-.055*(i//3)),(.036,.02,.036),b,(3,4,5)[i%3] if i<3 else 3)
    for x in(-.17,.17):   # mortar tubes on the back
        av.cyl(c+V(x,.20,-.22),(x*.4,.16,1),.78,.066,b,11,12,((0,0),(0,1.15),(.12,1.15),(.12,1),(.9,1),(.9,1.18),(1,1.18),(1,.72),(.8,.7)))
    av.box(c+V(0,.20,-.05),(.40,.10,.24),b,11)
B['general']=dict(m='Military_Male_03',a='m_walk_slow_02',sc=bulk(1.42,1.35,1.12,1.18,1.04),z=dict(seed=23,skin=(.50,.60,.44),blood=.70,sat=.8,smin=.24,lift=.95),eye=(255,50,30),sw=[(20,22,24),(58,66,44),(230,180,60),(170,30,28),(40,70,150)],build=general,lean=4,
  walk=lambda t:(V(-.30,-.26,-.36+.08*math.sin(t)),V(.30,-.26,-.36-.08*math.sin(t))),hand=((0,-.8,-.5),(0,-.8,-.5)),pole=((-1,.6,-.1),(1,.6,-.1)),
  atk=[(0,(V(-.3,-.26,-.36),V(.3,-.26,-.36),4)),(.35,(V(-.30,-.10,.66),V(.34,-.22,-.40),-8)),(.6,(V(-.06,-.72,.10),V(.34,-.22,-.40),18)),(.85,(V(-.06,-.72,.10),V(.34,-.22,-.40),16)),(1,(V(-.3,-.26,-.36),V(.3,-.26,-.36),4))])
def leaper(av):
    b='Bip01 Spine2'
    for i in range(5):av.spike(av.rP['Bip01 Spine1']+V(0,.10,.26-.12*i),(0,1,.55),.22-.02*i,.034,b if i<3 else 'Bip01 Spine1',1)
    for s,x in(('L',1),('R',-1)):
        f=f'Bip01 {s} Forearm';e=av.rP[f];av.spike(e,(x*.2,1,.25),.24,.035,f,1);h=av.rP[f'Bip01 {s} Hand']
        for k in '1234':q=av.rP[f'Bip01 {s} Finger{k}'];av.spike(q,nrm(q-h),.26,.017,f'Bip01 {s} Hand',1,(0,0,0),5,2)
        c=f'Bip01 {s} Calf';av.spike(av.rP[c]+V(0,-.05,.02),(0,-1,.5),.14,.03,c,1);av.cyl(av.rP[c]*.8+av.rP[f'Bip01 {s} Foot']*.2,av.rP[f'Bip01 {s} Foot']-av.rP[c],.24,.072,c,11,10)
B['leaper']=dict(m='Sports_Male_03',a='m_walk_bruised',sc=bulk(1.25,1.4,1.45,1.42,1),z=dict(seed=24,skin=(.62,.40,.36),blood=.62,sat=.7,smin=.22,lift=.95),eye=(255,220,40),sw=[(222,212,186)],build=leaper,lean=34,
  walk=lambda t:(V(-.40,-.46+.16*math.sin(t),-.42),V(.40,-.46-.16*math.sin(t),-.42)),hand=((0,-.7,-.7),(0,-.7,-.7)),pole=((-1,.7,.3),(1,.7,.3)),
  atk=[(0,(V(-.4,-.46,-.42),V(.4,-.46,-.42),34)),(.3,(V(-.35,.25,-.45),V(.35,.25,-.45),56)),(.5,(V(-.50,-.20,.62),V(.50,-.20,.62),-16)),(.72,(V(-.20,-.72,-.40),V(.20,-.72,-.40),50)),(1,(V(-.4,-.46,-.42),V(.4,-.46,-.42),34))])
def payday(av):
    H='Bip01 Head';t=av.rP[H];b='Bip01 Spine1';c=av.rP['Bip01 Spine2']
    av.cyl(t+V(0,.02,.165),(0,.06,1),.20,.105,H,1,14,((0,0),(0,1.55),(.05,1.55),(.05,1),(.28,1),(.28,1.03),(1,1.08),(1,0)));av.cyl(t+V(0,.022,.178),(0,.06,1),.035,.108,H,2,14,((0,1),(1,1)))
    for i in range(15):   # fat gold chain and medallion
        a=math.pi*(.12+.76*i/14);av.ball(c+V(-.16*math.cos(a),-.155-.02*math.sin(a),.12-.30*math.sin(a)),.021,'Bip01 Spine2',2,5)
    av.cyl(c+V(0,-.165,-.24),(0,-1,0),.025,.066,'Bip01 Spine2',2,14)
    h=av.rP['Bip01 R Finger2'];k='Bip01 R Hand';av.box(h+V(0,-.02,-.22),(.13,.46,.34),k,2);av.box(h+V(0,-.02,-.22),(.14,.47,.03),k,1);av.cyl(h+V(0,.08,-.035),(0,-1,0),.18,.014,k,1,6)
    b2='Bip01 Spine2';av.ball(c+V(0,.27,-.10),.22,b2,3,10);av.cyl(c+V(0,.25,.06),(0,.1,1),.12,.075,b2,3,10,((0,1),(.5,.5),(1,1.1)))
    for i in range(7):av.cyl(c+V(-.09+.03*i,.24+.03*math.sin(i*2),.17+.012*(i%3)),(math.sin(i),.5,1),.012,.036,b2,2,8)
B['payday']=dict(m='Business_Male_04',a='m_walk_slow_01',sc=bulk(1.55,1.35,1.1,1.15,1.06),z=dict(seed=25,skin=(.52,.60,.42),blood=.70,sat=.8,smin=.24,lift=1.0),eye=(255,200,40),sw=[(22,20,26),(236,178,52),(122,94,58)],build=payday,lean=2,
  walk=lambda t:(V(-.34,-.10,-.52+.05*math.sin(t)),V(.34,-.36-.10*math.sin(t),-.20)),hand=((0,-.4,-1),(.1,-1,.3)),pole=((-1,.6,.1),(1,.5,-.2)),
  atk=[(0,(V(-.34,-.1,-.52),V(.34,-.36,-.20),2)),(.4,(V(-.44,.06,-.44),V(.44,.12,.56),-20)),(.62,(V(-.40,-.06,-.48),V(.02,-.70,.12),20)),(1,(V(-.34,-.1,-.52),V(.34,-.36,-.20),2))])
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
