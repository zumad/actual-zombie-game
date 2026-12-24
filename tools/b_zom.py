import sys;sys.path.insert(0,'/tmp/a');from bake import *
X,Y,Z=(1,0,0),(0,1,0),(0,0,1);rad=math.radians
# name: model, tris, anim, frames, clip part, arms, lean, head tilt, scales, look, eye colour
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
def bake(name,tris=1450,N=16):
    lo=name.endswith('_lo');out=name;name=name.replace('_lo','')
    if lo:tris,N=430,8
    c=S[name];fr=load_anim(c['a'],N);av=Avatar(c['m'],tris)
    for e in ('Bip01 LEye','Bip01 REye'):av.ball(av.rP[e]+V(0,-.012,0),.019,'Bip01 Head',0,4)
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
            if a=='shield':
                k['reach']('L',l+V(-.12,-.40,-.22+w*.3),(1,.1,-.7),(-1,-.3,0));k['curl']('L',1.1);k['reach']('R',r+V(.0,-.45,-.05+w),(-1,.3,-.6),(.1,-1,-.35));k['curl']('R',.4)
        P.append(av.pose(f,c.get('sc',{}),fix))
    if name=='riot':pass
    if name=='brute':P=[q-V(0,0,q[:,2].min()) for q in P]
    uv=atlas(av,out,zombify(**c['z']),[c['eye']]);export(av,out,{'walk':P},uv)
for n in sys.argv[1:]:bake(n)
