from PIL import Image,ImageFilter
import numpy as np,json,sys
NEW=len(sys.argv)>1 # any argument: only the version 3 art
O='/home/claude/actual-zombie-game/art/';A='/tmp/art/'
hz={}
for i in range(11 if NEW else 1,21):
    im=Image.open(f'{A}bg{i}.png').convert('RGB');im.save(f'{O}bg{i}.webp',quality=84,method=6)
    a=np.asarray(im)/255.;h=a.shape[0];hz[i]=['#%02x%02x%02x'%tuple(int(255*x) for x in a[int(h*q)-6:int(h*q)+6,480:960].mean((0,1))) for q in(.70,.60,.1)]
print(hz)
for g in ('' if NEW else 'asphalt rubble sand snow neon jungle toxic grave lava mars stone steel ').split()+'fair sakura farm crystal moon moss grid'.split():
    im=Image.open(A+('g_' if g!='steel' else '')+g+'.png').convert('RGB')
    # guarantee a seamless wrap: cross-fade the outer 8% with the opposite side
    a=np.asarray(im).astype('float32');n=a.shape[0];k=n//12
    for ax in(0,1):
        a=np.moveaxis(a,ax,0);w=np.linspace(0,1,k)[:,None,None];m=a[:n-k].copy();m[:k]=a[:k]*w+a[n-k:]*(1-w);a=np.moveaxis(m,0,ax)
    Image.fromarray(a.clip(0,255).astype('uint8')).resize((512,512),Image.LANCZOS).save(f'{O}{g}.webp',quality=80,method=6)
box={}
for p in range(11 if NEW else 2,21):
    im=Image.open(f'{A}p{p}.png').convert('RGBA');bb=[]
    M=np.asarray(im)[...,3]>60;cut=lambda m:492+int(np.argmin(m[492:533].sum(1)+abs(np.arange(-20,21))*.01)) # the emptiest line near the middle
    cx=[cut(M[:512].T),cut(M[512:].T)];cy=[cut(M[:,:512]),cut(M[:,512:])]
    for q in range(4):
        i,j=q%2,q//2;x0,x1=(cx[j],1024) if i else (0,cx[j]);y0,y1=(cy[i],1024) if j else (0,cy[i]);m=M[y0:y1,x0:x1];xs=np.nonzero(m.sum(0)>1)[0];ys=np.nonzero(m.sum(1)>1)[0]
        bb.append([round((x0+xs[0]-i*512)/512,3),round(1-(y0+ys[-1]+1-j*512)/512,3),round((x0+xs[-1]+1-i*512)/512,3),round(1-(y0+ys[0]-j*512)/512,3)])
    box[p]=bb
    # bleed colour outward so filtering has no dark fringe
    a=np.asarray(im).astype('float32');al=a[...,3:]/255;bl=im
    pm=Image.fromarray(np.concatenate([a[...,:3]*al,a[...,3:]],-1).astype('uint8'));bb2=np.asarray(pm.filter(ImageFilter.GaussianBlur(6))).astype('float32');rgb=np.where(al>.5,a[...,:3],bb2[...,:3]/np.maximum(bb2[...,3:]/255,.02));Image.fromarray(np.concatenate([rgb.clip(0,255),a[...,3:]],-1).astype('uint8')).save(f'{O}p{p}.webp',quality=82,method=6)
print(json.dumps(box))
for n in ['icons2'] if NEW else ['icons','icons2']:Image.open(f'{A}{n}.png').convert('RGBA').resize((768,768) if n=='icons' else (512,512),Image.LANCZOS).save(f'{O}{n}.webp',quality=84,method=6)
