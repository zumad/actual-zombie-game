import sys;sys.path.insert(0,'/tmp/a');from bake import *
LO='lo' in sys.argv;N=16;run=load_anim('m_run_neutral_01',N)
aimf=load_anim('m_idle_angry_01',8,0,.25);ground=lambda q:q-V(0,0,np.percentile(q[:,2],.3))
av=Avatar('Military_Male_03',850 if LO else 1700)
def fix(k):
    sp=axrot((0,0,1),math.radians(-28))
    # fixed gun position in root space, so the weapon mesh can stay rigid
    k['reach']('R',V(-.10,-.30,1.22),(-1,.4,-.8),(.1,-1,.1));k['curl']('R',.55)
    k['reach']('L',V(.02,-.62,1.24),(1,.2,-.9),(-.5,-1,.25));k['curl']('L',.5)
def tone(im,m):
    a=np.asarray(im)/255.;l=(a@V(.3,.59,.11))[...,None]
    if m.endswith('head'):return Image.fromarray((np.clip(a**1.15*V(.8,.86,1),0,1)*255).astype('uint8'))
    c=l*.5+a*.5;c=(c**1.35)*V(.52,.72,1.05)*.92   # navy tint so the squad reads as "ours"
    return Image.fromarray((np.clip(c,0,1)*255).astype('uint8'))
uv=atlas(av,'dude_lo' if LO else 'dude',tone,[(40,170,255)])
export(av,'dude_lo' if LO else 'dude',{'run':[av.pose(f,fix=fix) for f in run],'aim':[ground(av.pose(f,fix=fix)) for f in aimf]},uv)
