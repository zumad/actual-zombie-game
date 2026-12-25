import sys;sys.path.insert(0,'/tmp/a');from bake import *
X,Y,Z=(1,0,0),(0,1,0),(0,0,1);rad=math.radians
# name: model, tris, anim, frames, clip part, arms, lean, head tilt, scales, look, eye colour
LO=0
S={
 'walker1':dict(m='Male_Adult_16',a='m_walk_bruised',arms='both',lean=14,tilt=12,z=dict(seed=1),eye=(255,190,40)),
 'walker2':dict(m='Female_Adult_01',a='m_walk_drunk',arms='right',lean=10,tilt=-20,z=dict(seed=2,skin=(.55,.60,.50)),eye=(255,190,40)),
 'walker3':dict(m='Business_Male_04',a='m_run_injured',arms='left',lean=16,tilt=18,z=dict(seed=3,skin=(.46,.56,.46)),eye=(255,190,40)),
 'walker4':dict(m='Construction_Male_02',a='m_walk_bruised',arms='both',lean=8,tilt=-10,z=dict(seed=4,skin=(.52,.56,.38)),eye=(255,190,40)),
 'runner':dict(m='Sports_Male_02',a='m_run_fast_01',arms='claw',lean=16,tilt=0,z=dict(seed=5,skin=(.56,.58,.40),blood=.62,sat=.5),eye=(255,50,20)),
 'brute':dict(m='Male_Adult_05',a='m_walk_slow_02',arms='wide',lean=16,tilt=0,z=dict(seed=6,skin=(.50,.56,.42),blood=.62,smin=.30,lift=.8,sat=.5),eye=(255,80,20),
   sc={'Bip01 Spine1':1.35,'Bip01 Spine2':1.55,'Bip01 Spine':1.25,'Bip01 Pelvis':1.15,'Bip01 Head':.92,'Bip01 Neck':1.35,**{f'Bip01 {s} {b}':k for s in 'LR' for b,k in dict(Clavicle=1.5,UpperArm=1.75,Forearm=1.7,Hand=1.6,Thigh=1.25,Calf=1.2).items()},**{f'len Bip01 {s} {b}':k for s in 'LR' for b,k in dict(UpperArm=1.35,Forearm=1.15,Hand=1.15).items()}}),
 'riot':dict(m='Police_Male_02',a='m_walk_slow_01',arms='shield',lean=6,tilt=6,z=dict(seed=7,skin=(.5,.56,.44)),eye=(255,60,20)),
}
def boils(av,spec,r=(.018,.040),sw=0):
    # glowing blisters: (bone, offset) pairs
    for i,(b,o) in enumerate(spec):av.ball(av.rP[b]+V(*o),r[0]+(r[1]-r[0])*((i*37)%10)/9,b,sw,LO or 6)
def bloater(av):
    c='Bip01 Spine1';d='Bip01 Spine2';e='Bip01 Spine'
    boils(av,[(c,(-.09,-.155,.06)),(c,(.11,-.15,-.01)),(c,(.01,-.175,-.05)),(e,(.10,-.14,-.02)),(e,(-.12,-.13,.01)),(d,(.13,-.10,.10)),(d,(-.12,.13,.05)),(d,(.06,.15,.10)),(c,(.0,.13,.0)),(d,(-.15,-.06,.15))])
    boils(av,[('Bip01 L UpperArm',(.10,-.03,.05)),('Bip01 R UpperArm',(-.10,-.02,.05)),('Bip01 R Forearm',(-.05,-.04,.04)),('Bip01 Head',(.07,-.02,.13))],(.016,.030))
def spitter(av):
    h=av.rP['Bip01 Head'];av.ball(h+V(0,-.105,.045),.042,'Bip01 Head',0,LO or 6);av.ball(av.rP['Bip01 Neck']+V(0,-.055,.03),.055,'Bip01 Neck',0,LO or 6);av.ball(av.rP['Bip01 Spine2']+V(0,-.12,.04),.07,'Bip01 Spine2',0,LO or 6)
    for x in(-.03,-.01,.012,.032):av.spike(h+V(x,-.13,.075),(0,-.25,-1),.05,.008,'Bip01 Head',1,(0,0,0),4,2)
    for i in range(4):av.spike(av.rP['Bip01 Spine2']+V(0,.09,.16-.10*i),(0,1,.6),.13,.022,'Bip01 Spine2',1,(0,0,0),5,2)
def screamer(av):
    h=av.rP['Bip01 Head'];av.ball(h+V(0,-.098,.035),.034,'Bip01 Head',1,LO or 6)
    for x,z,l in((-.07,.17,.20),(-.035,.21,.26),(0,.225,.30),(.035,.21,.26),(.07,.17,.20)):av.spike(h+V(x,.0,z-.03),(x*4,.25,1),l,.017,'Bip01 Head',2,(0,.2,0),5,3)
L=lambda **k:{**{f'Bip01 {s} {b}':v for s in 'LR' for b,v in k.items()}}
S['bloater']=dict(m='Male_Adult_08',a='m_walk_slow_02',arms='wide',lean=-4,tilt=8,z=dict(seed=21,skin=(.56,.62,.30),blood=.70,sat=.45,smin=.24),eye=(78,140,10),build=bloater,
   sc={'Bip01 Spine':1.95,'Bip01 Spine1':2.05,'Bip01 Spine2':1.6,'Bip01 Pelvis':1.6,'Bip01 Head':.88,'Bip01 Neck':1.5,**L(Clavicle=1.3,UpperArm=1.45,Forearm=1.3,Hand=1.15,Thigh=1.45,Calf=1.25)})
S['spitter']=dict(m='Sports_Male_04',a='m_walk_bruised',arms='claw',lean=30,tilt=0,z=dict(seed=22,skin=(.50,.70,.46),blood=.68,sat=.35,smin=.22,lift=.95),eye=(60,170,24),sw=[(205,200,170)],build=spitter,
   sc={'Bip01 Head':1.12,'len Bip01 Head':2.3,'len Bip01 Neck':1.5,'Bip01 Spine1':.92,'Bip01 Spine':.85,**L(UpperArm=.85,Forearm=.85,Hand=1.25),**{f'len Bip01 {s} {b}':1.3 for s in 'LR' for b in('Forearm','Hand')}})
S['screamer']=dict(m='Female_Adult_01',a='m_run_injured',arms='scream',lean=-14,tilt=0,z=dict(seed=23,skin=(.80,.80,.86),blood=.67,sat=.12,lift=.92),eye=(255,30,60),sw=[(60,4,12),(24,20,30)],build=screamer,
   sc={'Bip01 Head':1.1,'len Bip01 Neck':1.2,'Bip01 Spine1':.92,**L(Hand=1.25),**{f'len Bip01 {s} {b}':1.18 for s in 'LR' for b in('Forearm','Hand')}})
def bake(name,tris=1450,N=16):
    global LO;lo=name.endswith('_lo');LO=3 if lo else 0;out=name;name=name.replace('_lo','')
    if lo:tris,N=430,8
    c=S[name];fr=load_anim(c['a'],N);av=Avatar(c['m'],tris)
    for e in ('Bip01 LEye','Bip01 REye'):av.ball(av.rP[e]+V(0,-.012,0),.019,'Bip01 Head',0,4)
    if 'build' in c:c['build'](av)
    if name=='riot':
        # a scuffed ballistic shield strapped to the left forearm
        H=av.rP['Bip01 L Hand'];
        av.shield=True
    P=[]
    for i,f in enumerate(fr):
        t=2*math.pi*i/N
        def fix(k):
            k['turn']('Bip01 Spine',axrot(X,rad(c['lean'])));k['turn']('Bip01 Head',axrot(Y,rad(c['tilt']+5*math.sin(t)))@axrot(X,rad(-c['lean']*.7)))
            p=k['P'];r=p['Bip01 R UpperArm'];l=p['Bip01 L UpperArm'];a=c['arms'];w=math.sin(t)*.05;w2=math.cos(t*2)*.04
            if a in('both','right'):k['reach']('R',r+V(.03,-.50,.02+w),(-1,.3,-.6),(.1,-1,-.35));k['curl']('R',.35)
            if a in('both','left'):k['reach']('L',l+V(-.03,-.52,-.04+w2),(1,.3,-.6),(-.1,-1,-.3));k['curl']('L',.35)
            if a=='claw':
                k['reach']('R',r+V(-.02,-.40,.10+w*1.6),(-1,.5,-.4),(.1,-1,.3));k['curl']('R',.8);k['reach']('L',l+V(.02,-.42,.02-w*1.6),(1,.5,-.4),(-.1,-1,.3));k['curl']('L',.8)
            if a=='wide':
                k['reach']('R',r+V(-.36,-.34,-.42+w),(-1,.6,.3),(.3,-.6,-1));k['curl']('R',.9);k['reach']('L',l+V(.36,-.34,-.42-w),(1,.6,.3),(-.3,-.6,-1));k['curl']('L',.9)
            if a=='scream':
                k['reach']('R',r+V(-.40,-.18,-.14+w*1.5),(-.6,.6,-1),(-.7,-.7,.3));k['curl']('R',.5);k['reach']('L',l+V(.40,-.18,-.14-w*1.5),(.6,.6,-1),(.7,-.7,.3));k['curl']('L',.5)
            if a=='shield':
                k['reach']('L',l+V(-.12,-.40,-.22+w*.3),(1,.1,-.7),(-1,-.3,0));k['curl']('L',1.1);k['reach']('R',r+V(.0,-.45,-.05+w),(-1,.3,-.6),(.1,-1,-.35));k['curl']('R',.4)
        P.append(av.pose(f,c.get('sc',{}),fix))
    if name=='riot':pass
    if name=='brute':P=[q-V(0,0,q[:,2].min()) for q in P]
    uv=atlas(av,out,zombify(**c['z']),[c['eye'],*c.get('sw',[])]);export(av,out,{'walk':P},uv)
for n in sys.argv[1:]:bake(n)
