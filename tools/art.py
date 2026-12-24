from PIL import Image,ImageFilter
import numpy as np,json
O='/home/claude/actual-zombie-game/art/';A='/tmp/art/'
hz={}
for i in range(1,11):
    im=Image.open(f'{A}bg{i}.png').convert('RGB');im.save(f'{O}bg{i}.webp',quality=84,method=6)
    a=np.asarray(im)/255.;h=a.shape[0];hz[i]=['#%02x%02x%02x'%tuple(int(255*x) for x in a[int(h*q)-6:int(h*q)+6,480:960].mean((0,1))) for q in(.70,.60,.1)]
print(hz)
for g in 'asphalt rubble sand snow neon jungle toxic grave lava mars stone steel'.split():
    im=Image.open(A+('g_' if g!='steel' else '')+g+'.png').convert('RGB')
    # guarantee a seamless wrap: cross-fade the outer 8% with the opposite side
    a=np.asarray(im).astype('float32');n=a.shape[0];k=n//12
    for ax in(0,1):
        a=np.moveaxis(a,ax,0);w=np.linspace(0,1,k)[:,None,None];m=a[:n-k].copy();m[:k]=a[:k]*w+a[n-k:]*(1-w);a=np.moveaxis(m,0,ax)
    Image.fromarray(a.clip(0,255).astype('uint8')).resize((512,512),Image.LANCZOS).save(f'{O}{g}.webp',quality=80,method=6)
box={}
for p in range(2,11):
    im=Image.open(f'{A}p{p}.png').convert('RGBA');bb=[]
    for q in range(4):
        c=im.crop(((q%2)*512,(q//2)*512,(q%2)*512+512,(q//2)*512+512));b=c.getchannel('A').point(lambda v:255*(v>60)).getbbox();bb.append([round(b[0]/512,3),round(1-b[3]/512,3),round(b[2]/512,3),round(1-b[1]/512,3)])
    box[p]=bb
    # bleed colour outward so filtering has no dark fringe
    a=np.asarray(im).astype('float32');al=a[...,3:]/255;bl=im
    pm=Image.fromarray(np.concatenate([a[...,:3]*al,a[...,3:]],-1).astype('uint8'));bb2=np.asarray(pm.filter(ImageFilter.GaussianBlur(6))).astype('float32');rgb=np.where(al>.5,a[...,:3],bb2[...,:3]/np.maximum(bb2[...,3:]/255,.02));Image.fromarray(np.concatenate([rgb.clip(0,255),a[...,3:]],-1).astype('uint8')).save(f'{O}p{p}.webp',quality=82,method=6)
print(json.dumps(box))
im=Image.open(A+'icons.png').convert('RGBA');im.resize((768,768),Image.LANCZOS).save(O+'icons.webp',quality=84,method=6)
