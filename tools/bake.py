# Bakes a Rocketbox avatar + clips into a vertex-animation file (.bin/.json) and one texture atlas (.webp)
import bpy,sys,os,math,json,re
import numpy as np
from mathutils import Vector,Matrix,Quaternion
from PIL import Image,ImageFilter
RB='/tmp/a/rb/Assets';OUT='/tmp/a/out'
AV=lambda n:f"{RB}/Avatars/{'Adults' if 'Adult' in n else 'Professions'}/{n}"
AN=lambda n:next(f"{RB}/Animations/{d}/{n}.max.fbx" for d in os.listdir(RB+'/Animations') if os.path.exists(f"{RB}/Animations/{d}/{n}.max.fbx"))
V=lambda *a:np.array(a,float)
nrm=lambda v:v/(np.linalg.norm(v)+1e-9)
def rot_between(a,b):
    a,b=nrm(a),nrm(b);c=np.cross(a,b);d=float(a@b)
    if d>.99999:return np.eye(3)
    if d<-.99999:return -np.eye(3)
    K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]]);return np.eye(3)+K+K@K/(1+d)
def axrot(ax,an):return np.array(Matrix.Rotation(an,3,Vector(ax)))
def noise(n,cells,rng):
    o=np.zeros((n,n))
    for k,c in enumerate(cells):
        im=Image.fromarray((rng.random((c,c))*255).astype('uint8')).resize((n,n),Image.BICUBIC);o+=np.asarray(im)/255/(k+1)
    return (o-o.min())/(o.max()-o.min())
def reset():bpy.ops.wm.read_factory_settings(use_empty=True)
def R3(M):
    a=np.array(M)[:3,:3];return a/np.linalg.norm(a,axis=0)
def load_anim(name,N,start=None,end=None):
    """world rotation of each bone and pelvis height per sampled frame"""
    reset();bpy.ops.import_scene.fbx(filepath=AN(name));arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    a,b=[ac.frame_range for ac in bpy.data.actions if ac.name.startswith('Bip01|')][0]
    if start is not None:a,b=a+start*(b-a),a+end*(b-a)
    fr=[];sc=bpy.context.scene
    for i in range(N):
        t=a+(b-a)*i/N;sc.frame_set(int(t),subframe=t%1);M=arm.matrix_world
        fr.append({'R':{p.name:R3(M@p.matrix) for p in arm.pose.bones},'pel':np.array((M@arm.pose.bones['Bip01 Pelvis'].matrix).translation),
          'foot':[np.array((M@arm.pose.bones[f'Bip01 {s} Toe0'].matrix).translation) for s in 'LR'],'head':np.array((M@arm.pose.bones['Bip01 Head'].matrix).translation),
          'sh':[np.array((M@arm.pose.bones[f'Bip01 {s} UpperArm'].matrix).translation) for s in 'LR']})
    # face -Y: average shoulder line L-R should point to +X
    d=sum(f['sh'][0]-f['sh'][1] for f in fr);yaw=-math.atan2(d[1],d[0]);Z=axrot((0,0,1),yaw);c=sum(f['pel'] for f in fr)/N;drift=(fr[-1]['pel']-fr[0]['pel'])/max(1,N-1)
    for i,f in enumerate(fr):
        for k in f['R']:f['R'][k]=Z@f['R'][k]
        p=f['pel']-drift*(i-(N-1)/2);p=Z@(p-c);f['pel']=V(p[0],p[1],f['pel'][2])
    return fr
class Avatar:
    def __init__(s,name,tris,skip=('opacity','pistol','knife','tools'),extras=None):
        reset();d=AV(name);bpy.ops.import_scene.fbx(filepath=f'{d}/Export/{name}.fbx')
        s.arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];ob=[o for o in bpy.data.objects if o.type=='MESH'][0];s.dir=d
        bpy.context.view_layer.objects.active=ob
        # drop unwanted materials
        me=ob.data;names=[m.name.split('.')[0].lower() for m in me.materials];bad=[i for i,n in enumerate(names) if any(k in n for k in skip)]
        import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in bad],context='FACES');bm.to_mesh(me);bm.free()
        for m in list(ob.modifiers):ob.modifiers.remove(m)
        # keep detail in the head: weight group for decimation
        n0=sum(len(p.vertices)-2 for p in me.polygons)
        m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,tris/n0);m.use_collapse_triangulate=True
        dg=bpy.context.evaluated_depsgraph_get();ev=ob.evaluated_get(dg);me2=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=dg)
        me2.calc_loop_triangles();W=ob.matrix_world;s.P=np.array([W@v.co for v in me2.vertices]);uv=me2.uv_layers.active.data
        gn=[g.name for g in ob.vertex_groups];s.wts=[[(gn[g.group],g.weight) for g in sorted(v.groups,key=lambda g:-g.weight)[:4] if g.weight>.01] for v in me2.vertices]
        s.used=sorted({me2.polygons[t.polygon_index].material_index for t in me2.loop_triangles},key=lambda i:('body' not in names[i],'head' not in names[i],names[i]));s.mat=[names[i] for i in s.used]
        s.tri=[];s.vi=[];s.uv=[];key={}
        for t in me2.loop_triangles:
            mi=s.used.index(me2.polygons[t.polygon_index].material_index);q=[]
            for l,v in zip(t.loops,t.vertices):
                u=uv[l].uv;k=(v,round(u[0],4),round(u[1],4),mi)
                if k not in key:key[k]=len(s.vi);s.vi.append(v);s.uv.append((mi,u[0],u[1]))
                q.append(key[k])
            s.tri.append(q)
        A=s.arm.matrix_world;s.rest={b.name:np.array(A@b.matrix_local) for b in s.arm.data.bones};s.par={b.name:b.parent.name if b.parent else None for b in s.arm.data.bones};s.order=[]
        def walk(b):
            s.order.append(b.name);[walk(c) for c in b.children]
        for b in s.arm.data.bones:
            if not b.parent:walk(b)
        s.rR={k:R3(M) for k,M in s.rest.items()};s.rP={k:M[:3,3] for k,M in s.rest.items()}
        s.n=len(s.P);s.extra_uv=None
    def add(s,P,tris,bone,swatch,uv=None):
        """extra rigid geometry on a bone, coloured by an atlas swatch"""
        o=len(s.vi);b=len(s.P);s.P=np.vstack([s.P,P]);s.wts+= [[(bone,1)]]*len(P)
        for i in range(len(P)):s.vi.append(b+i);s.uv.append((-1-swatch,*(uv[i] if uv else (.5,.5))))
        s.tri+= [[o+a for a in t] for t in tris]
    def ball(s,c,r,bone,sw,seg=6):
        P=[];T=[]
        for i in range(seg+1):
            for j in range(seg):
                a=math.pi*i/seg;b=2*math.pi*j/seg;P.append(c+r*V(math.sin(a)*math.cos(b),math.sin(a)*math.sin(b),math.cos(a)))
        for i in range(seg):
            for j in range(seg):
                p,q=i*seg+j,i*seg+(j+1)%seg;T+=[[p,p+seg,q],[q,p+seg,q+seg]]
        s.add(np.array(P),T,bone,sw,[((k%seg)/seg,(k//seg)/seg) for k in range(len(P))])
    def cyl(s,c,d,l,r,bone,sw,seg=10,prof=((0,0),(0,1),(1,1),(1,0))):
        """lathe along d from c; prof = (t along length, radius factor)"""
        d=nrm(V(*d));u=nrm(np.cross(d,V(.3,.2,1)));w=np.cross(d,u);P=[];T=[];U=[]
        for k in range(len(prof)-1):
            b=len(P)
            for t,q in prof[k:k+2]:
                for j in range(seg+1):a=j*2*math.pi/seg;P.append(c+d*l*t+r*q*(u*math.cos(a)+w*math.sin(a)));U.append((j/seg,t if prof[k][0]!=prof[k+1][0] else q*.3))
            for j in range(seg):p=b+j;n=p+seg+1;T+=[[p,p+1,n],[p+1,n+1,n]]
        s.add(np.array(P),T,bone,sw,U)
    def spike(s,c,d,l,r,bone,sw,bend=(0,0,0),seg=7,rings=4):
        d=nrm(V(*d));u=nrm(np.cross(d,V(.3,.2,1)));w=np.cross(d,u);P=[];T=[]
        for k in range(rings+1):
            t=k/rings;q=c+d*l*t+V(*bend)*l*t*t;rr=r*(1-t)**.8+.001
            for j in range(seg):P.append(q+rr*(u*math.cos(j*2*math.pi/seg)+w*math.sin(j*2*math.pi/seg)))
        for k in range(rings):
            for j in range(seg):
                a,b=k*seg+j,k*seg+(j+1)%seg;T+=[[a,b,a+seg],[b,b+seg,a+seg]]
        s.add(np.array(P),T,bone,sw)
    def box(s,c,size,bone,sw,rot=np.eye(3)):
        P=[];F=[]
        for ax in range(3):
            for sg in (-1,1):
                b=len(P);u,w=(ax+1)%3,(ax+2)%3
                for a1,a2 in ((-1,-1),(1,-1),(1,1),(-1,1)):
                    q=np.zeros(3);q[ax]=sg;q[u]=a1;q[w]=a2;P.append(c+rot@(q*np.array(size)/2))
                F+= [[b,b+1,b+2],[b,b+2,b+3]] if sg>0 else [[b,b+2,b+1],[b,b+3,b+2]]
        s.add(np.array(P),F,bone,sw,[(0,0),(1,0),(1,1),(0,1)]*6)
    def pose(s,fr,scale={},fix=None,ground=True):
        """fr: anim frame. returns skinned vertex positions"""
        R={};P={};S={}
        for b in s.order:
            p=s.par[b];S[b]=scale.get(b,1.)
            if b in fr['R'] and 'Finger' not in b and not re.search(r'Eye|Mouth|Lip|Cheek|Nose|Jaw|Tongue|Masseter|Caninus',b):R[b]=fr['R'][b].copy()
            else:R[b]=(R[p]@s.rR[p].T@s.rR[b]) if p else s.rR[b]
            P[b]=(P[p]+R[p]@s.rR[p].T@((s.rP[b]-s.rP[p])*scale.get('len '+b,1.)*(S[p] if 'Clavicle' in b or 'Head' in b or 'Neck' in b or 'Finger' in b or 'Spine' in p else 1))) if p else fr['pel'].copy()
        def sub(b):
            i=s.order.index(b);o=[b]
            for c in s.order[i+1:]:
                if s.par[c] in o:o.append(c)
            return o
        def turn(b,Q):
            o=P[b].copy()
            for c in sub(b):R[c]=Q@R[c];P[c]=o+Q@(P[c]-o)
        def reach(side,T,pole,hand=None):
            U,F,H=[f'Bip01 {side} {k}' for k in('UpperArm','Forearm','Hand')];l1=np.linalg.norm(P[F]-P[U]);l2=np.linalg.norm(P[H]-P[F]);T=np.asarray(T,float);d=T-P[U];L=min(np.linalg.norm(d),(l1+l2)*.995);dn=nrm(d)
            a=math.acos(np.clip((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1));pv=V(*pole);pv=nrm(pv-dn*(pv@dn));E=P[U]+l1*(dn*math.cos(a)+pv*math.sin(a))
            turn(U,rot_between(P[F]-P[U],E-P[U]));turn(F,rot_between(P[H]-P[F],P[U]+dn*L-P[F]))
            if hand is not None:
                k=f'Bip01 {side} Finger2';turn(H,rot_between(P[k]-P[H],V(*hand)))
        def curl(side,an):
            H=f'Bip01 {side} Hand'
            ax=nrm(np.cross(P[f'Bip01 {side} Finger2']-P[H],P[f'Bip01 {side} Finger1']-P[f'Bip01 {side} Finger4']))
            ax2=nrm(P[f'Bip01 {side} Finger1']-P[f'Bip01 {side} Finger4'])*(1 if side=='R' else 1)
            for f in '1234':
                for q in('','1','2'):turn(f'Bip01 {side} Finger{f}{q}',axrot(ax2,an))
        s.R,s.Pj=R,P
        if fix:fix(dict(P=P,R=R,turn=turn,reach=reach,curl=curl,sub=sub))
        out=np.zeros_like(s.P);cache={}
        for b in s.order:cache[b]=(R[b]@s.rR[b].T*S[b],P[b])
        for i,(p,w) in enumerate(zip(s.P,s.wts)):
            t=sum(x[1] for x in w)
            for b,k in w:
                M,o=cache[b];out[i]+=k/t*(M@(p-s.rP[b])+o)
        return out
def smooth_normals(P,tri,vi):
    vi=np.array(vi);T=vi[np.array(tri)];a,b,c=P[T[:,0]],P[T[:,1]],P[T[:,2]];n=np.cross(b-a,c-a);N=np.zeros_like(P)
    for k in range(3):np.add.at(N,T[:,k],n)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;return N[vi]
def atlas(av,name,grade,swatches,size=1024):
    """body fills the left square, the other parts stack on the right; last strip holds flat swatches"""
    A=Image.new('RGB',(size,size//2),(90,90,90));h=size//2;T=os.listdir(av.dir+'/Textures');rects=[]
    parts=av.mat;side=[p for p in parts[1:]]
    cells=[(h,0,h//2),(h+h//2,0,h//2),(h,h//2,h//2),(h+h//2,h//2,h//2-32)]
    for i,m in enumerate(parts):
        x,y,z=(0,0,h) if i==0 else cells[i-1]
        k=re.sub('equpiment','equipment',m);c=sorted(t for t in T if t.lower().startswith(k+'_color'));assert c,(m,T)
        im=Image.open(f'{av.dir}/Textures/{c[0]}').convert('RGB').resize((z,z),Image.LANCZOS);A.paste(grade(im,m),(x,y));rects.append((x,y,z,z))
    Q=(h//2-32)//2
    if any(q[0]<=-11 for q in av.uv):   # free cell: worn steel in four paints for the bolted-on gear
        assert len(parts)<=4,parts;st=np.asarray(Image.open('/tmp/art/steel.png').convert('RGB').crop((0,0,640,640)).resize((Q,Q),Image.LANCZOS))/255.
        for i,t in enumerate(((1.25,1.3,1.35),(.55,.58,.64),(2.3,1.55,.35),(1.7,.35,.25))):A.paste(Image.fromarray((np.clip(st*V(*t),0,1)*255).astype('uint8')),(cells[3][0]+(i%2)*Q,cells[3][1]+(i//2)*Q))
    sw=[]
    for i,c in enumerate(swatches):x=size-24*(i+1);A.paste(c,(x,h-24,x+24,h));sw.append((x+12,h-12))
    uv=[]
    for mi,u,v in av.uv:
        if mi<=-11:q=-11-mi;x=cells[3][0]+(q%2)*Q+3+u*(Q-6);y=cells[3][1]+(q//2)*Q+3+v*(Q-6)
        elif mi<0:x,y=sw[-1-mi]
        else:
            x0,y0,w,_=rects[mi];u=u if 0<=u<=1 else u%1;v=v if 0<=v<=1 else v%1;x=x0+np.clip(u*w,1,w-1);y=y0+np.clip((1-v)*w,1,w-1)
        uv.append((x/size,1-y/h))
    A.save(f'{OUT}/{name}.webp',quality=84);return np.array(uv)
def export(av,name,clips,uv,meta={}):
    """clips: {name:[P per frame]}; game space: x right, y up, z towards camera(+z). Blender -Y (front) maps to +z"""
    vi=np.array(av.vi);allP=np.vstack([f for c in clips.values() for f in c]);conv=lambda p:np.stack([p[:,0],p[:,2],-p[:,1]],1)
    Q=conv(allP);lo,hi=Q.min(0),Q.max(0);buf=[];info={};k=0
    # drop unused verts by going through the split list; interleave pos(3xu16)+normal(oct 2xi8)
    for cn,fs in clips.items():
        info[cn]=[k,len(fs)]
        for P in fs:
            N=conv(smooth_normals(P,av.tri,av.vi));p=conv(P)[vi];q=np.round((p-lo)/(hi-lo)*65535).astype('<u2')
            n=N/(np.abs(N).sum(1,keepdims=True)+1e-9);o=n[:,:2].copy();m=n[:,2]<0;sg=np.where(n[:,:2]>=0,1,-1);o[m]=((1-np.abs(n[:,1::-1]))*sg)[m];o=np.round((o*.5+.5)*255).astype('u1')
            a=np.zeros(len(vi),dtype=[('p','<u2',3),('n','u1',2)]);a['p']=q;a['n']=o;buf.append(a.tobytes());k+=1
    ix=np.array(av.tri,dtype='<u2');u=np.round(np.clip(uv,0,1)*65535).astype('<u2')
    h=dict(v=len(vi),t=len(ix),lo=lo.round(4).tolist(),hi=hi.round(4).tolist(),clips=info,frames=k,**meta);H=json.dumps(h).encode();H+=b' '*(-len(H)%4)
    with open(f'{OUT}/{name}.bin','wb') as f:f.write(len(H).to_bytes(4,'little')+H+ix.tobytes()+(b'' if ix.nbytes%4==0 else b'\0\0')+u.tobytes()+b''.join(buf))
    print('BAKED',name,h['v'],h['t'],k,os.path.getsize(f'{OUT}/{name}.bin')//1024,'KB',av.mat)
def skin_mask(a,smin=.2):
    r,g,b=a[...,0],a[...,1],a[...,2];mx,mn=a.max(-1),a.min(-1);s=(mx-mn)/(mx+1e-3);return np.clip(((r>g)&(g>b*.98)&(s>smin)&(s<.72)&(mx>.22)&((r-g)>.25*(r-b))).astype(float),0,1)
def zombify(seed,skin=(.50,.58,.42),blood=.66,grime=.5,sat=.7,lift=.95,force_skin=False,smin=.2):
    rng=np.random.default_rng(seed)
    def g(im,m):
        a=np.asarray(im)/255.;n=a.shape[0];lum=a@V(.3,.59,.11);k=skin_mask(a,smin)
        if m.endswith('head') or force_skin:pass
        k=np.asarray(Image.fromarray((k*255).astype('uint8')).filter(ImageFilter.GaussianBlur(n/200)))/255.;k=k[...,None]
        c=lum[...,None]*(1-sat)+a*sat;c=c*(1-k)+k*(np.clip(lum*1.25,0,1)[...,None]**1.35)*V(*skin)*1.42
        ve=noise(n,(24,48,96),rng);c=c*(1-k*.35*(np.abs(ve-.5)<.05)[...,None])
        gr=noise(n,(6,14,40),rng);c=c*(1-grime*np.clip((gr-.45)*2,0,1)[...,None]*.8)
        bl=noise(n,(5,12,30,80),rng);thr=blood+(0.0 if m.endswith('body') else -.03);bm=np.clip((bl-thr)*14,0,1)[...,None];c=c*(1-bm*.92)+bm*V(.20,.012,.012)*(.45+lum[...,None])
        return Image.fromarray((np.clip(c*lift,0,1)*255).astype('uint8'))
    return g
