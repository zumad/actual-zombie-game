"""Step 1 (needs Blender's bpy): caches everything the later steps read, so motion can be tuned without Blender.
python3 extract.py anim <clip names>   |   python3 extract.py mesh <model names> [--paint]"""
import sys,pickle
from bake import *
import b_zom,b_boss,b_dude
CACHE=os.environ.get('BAKE_CACHE','/tmp/a/cache')
FINGER=re.compile(r'Finger|Eye|Mouth|Lip|Cheek|Nose|Jaw|Tongue|Masseter|Caninus|Nub|Footsteps')
def anim(name):
    """every source frame: world rotation of each body bone, and the pelvis position, facing -Y"""
    reset();bpy.ops.import_scene.fbx(filepath=AN(name));arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    a,b=[ac.frame_range for ac in bpy.data.actions if ac.name.startswith('Bip01|')][0];b=min(b,a+400);sc=bpy.context.scene
    bones=[p.name for p in arm.pose.bones if not FINGER.search(p.name)];R=[];pel=[];sh=[]
    for t in range(int(round(a)),int(round(b))+1):
        sc.frame_set(t);M=arm.matrix_world;R.append([R3(M@arm.pose.bones[k].matrix) for k in bones]);g=lambda k:np.array((M@arm.pose.bones['Bip01 '+k].matrix).translation);pel.append(g('Pelvis'));sh.append(g('L UpperArm')-g('R UpperArm'))
    R=np.array(R);pel=np.array(pel);d=sum(sh);Z=axrot((0,0,1),-math.atan2(d[1],d[0]));pel=(pel-[*pel.mean(0)[:2],0])@Z.T
    np.savez(f'{CACHE}/a_{name}.npz',bones=bones,R=Z@R,pel=pel);print('ANIM',name,len(pel),flush=True)
def look(name):
    if name=='dude':return dict(m='Military_Male_03',tone=b_dude.tone,sw=[(40,170,255)],eyes=0)
    c=b_boss.B.get(name) or b_zom.S[name];return dict(c,tone=zombify(**c['z']),sw=[c['eye'],*c.get('sw',[])],eyes=(.014,.022,5) if name in b_boss.B else (.012,.019,4))
def mesh(name,paint):
    lo=name.endswith('_lo');k=name.replace('_lo','');c=look(k);boss=k in b_boss.B;b_zom.low(lo)
    tris=4200 if boss else (850 if lo else 1700) if k=='dude' else 430 if lo else 1450
    av=Avatar(c['m'],tris,**(dict(skip=('opacity','pistol','knife','tools','flashlight')) if boss else {}))
    if c['eyes']:
        y,r,n=c['eyes']
        for e in('Bip01 LEye','Bip01 REye'):av.ball(av.rP[e]+V(0,-y,0),r,'Bip01 Head',0,n)
    if 'build' in c:c['build'](av)
    uv=atlas(av,name,c['tone'],c['sw'],paint=paint)
    pickle.dump(dict(n=av.n,P=av.P,wts=av.wts,tri=av.tri,vi=av.vi,uv=uv,rR=av.rR,rP=av.rP,par=av.par,order=av.order,sc=c.get('sc',{})),open(f'{CACHE}/m_{name}.pkl','wb'));print('MESH',name,len(av.vi),len(av.tri),flush=True)
if __name__=='__main__':
    os.makedirs(CACHE,exist_ok=True);paint='--paint' in sys.argv
    for n in sys.argv[2:]:
        if n!='--paint':anim(n) if sys.argv[1]=='anim' else mesh(n,paint)
