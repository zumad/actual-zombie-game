# How each zombie looks: source model, body proportions, skin and extra geometry. How they move is in moves.py
from bake import *
X,Y,Z=(1,0,0),(0,1,0),(0,0,1);rad=math.radians
# name: model, tris, anim, frames, clip part, arms, lean, head tilt, scales, look, eye colour
LO=0
def low(on):
    global LO;LO=3 if on else 0
S={
 'walker1':dict(m='Male_Adult_16',z=dict(seed=1),eye=(255,190,40)),
 'walker2':dict(m='Female_Adult_01',z=dict(seed=2,skin=(.55,.60,.50)),eye=(255,190,40)),
 'walker3':dict(m='Business_Male_04',z=dict(seed=3,skin=(.46,.56,.46)),eye=(255,190,40)),
 'walker4':dict(m='Construction_Male_02',z=dict(seed=4,skin=(.52,.56,.38)),eye=(255,190,40)),
 'runner':dict(m='Sports_Male_02',z=dict(seed=5,skin=(.56,.58,.40),blood=.62,sat=.5),eye=(255,50,20)),
 'brute':dict(m='Male_Adult_05',z=dict(seed=6,skin=(.50,.56,.42),blood=.62,smin=.30,lift=.8,sat=.5),eye=(255,80,20),
   sc={'Bip01 Spine1':1.35,'Bip01 Spine2':1.55,'Bip01 Spine':1.25,'Bip01 Pelvis':1.15,'Bip01 Head':.92,'Bip01 Neck':1.35,**{f'Bip01 {s} {b}':k for s in 'LR' for b,k in dict(Clavicle=1.5,UpperArm=1.75,Forearm=1.7,Hand=1.6,Thigh=1.25,Calf=1.2).items()},**{f'len Bip01 {s} {b}':k for s in 'LR' for b,k in dict(UpperArm=1.35,Forearm=1.15,Hand=1.15).items()}}),
 'riot':dict(m='Police_Male_02',z=dict(seed=7,skin=(.5,.56,.44)),eye=(255,60,20)),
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
S['bloater']=dict(m='Male_Adult_08',z=dict(seed=21,skin=(.56,.62,.30),blood=.70,sat=.45,smin=.24),eye=(78,140,10),build=bloater,
   sc={'Bip01 Spine':1.95,'Bip01 Spine1':2.05,'Bip01 Spine2':1.6,'Bip01 Pelvis':1.6,'Bip01 Head':.88,'Bip01 Neck':1.5,**L(Clavicle=1.3,UpperArm=1.45,Forearm=1.3,Hand=1.15,Thigh=1.45,Calf=1.25)})
S['spitter']=dict(m='Sports_Male_04',z=dict(seed=22,skin=(.50,.70,.46),blood=.68,sat=.35,smin=.22,lift=.95),eye=(60,170,24),sw=[(205,200,170)],build=spitter,
   sc={'Bip01 Head':1.12,'len Bip01 Head':2.3,'len Bip01 Neck':1.5,'Bip01 Spine1':.92,'Bip01 Spine':.85,**L(UpperArm=.85,Forearm=.85,Hand=1.25),**{f'len Bip01 {s} {b}':1.3 for s in 'LR' for b in('Forearm','Hand')}})
S['screamer']=dict(m='Female_Adult_01',z=dict(seed=23,skin=(.80,.80,.86),blood=.67,sat=.12,lift=.92),eye=(255,30,60),sw=[(60,4,12),(24,20,30)],build=screamer,
   sc={'Bip01 Head':1.1,'len Bip01 Neck':1.2,'Bip01 Spine1':.92,**L(Hand=1.25),**{f'len Bip01 {s} {b}':1.18 for s in 'LR' for b in('Forearm','Hand')}})
