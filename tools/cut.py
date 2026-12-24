from PIL import Image
import numpy as np
im=Image.open('art/icons.webp').convert('RGBA');A=np.array(im);C=192
# flood labels at quarter size in plain numpy: propagate the largest label
s=2;a=A[::s,::s,3]>40;lab=np.where(a,np.arange(1,a.size+1).reshape(a.shape),0)
while True:
    p=np.pad(lab,1);n=np.max([p[1:-1,1:-1],p[:-2,1:-1],p[2:,1:-1],p[1:-1,:-2],p[1:-1,2:]],0)*a
    if (n==lab).all():break
    lab=n
full=np.kron(lab,np.ones((s,s),int));box={}
for i in np.unique(lab)[1:]:
    ys,xs=np.nonzero(full==i)
    if len(ys)<60:continue
    box.setdefault((int(ys.mean()//C),int(xs.mean()//C)),[]).append(i)
o=Image.new('RGBA',im.size)
for (r,c),v in sorted(box.items()):
    m=np.isin(full,v);d=m.copy()
    for _ in range(5):q=np.pad(d,1);d=q[1:-1,1:-1]|q[:-2,1:-1]|q[2:,1:-1]|q[1:-1,:-2]|q[1:-1,2:]
    ys,xs=np.nonzero(d);B=A.copy();B[~d]=0;q=Image.fromarray(B[ys.min():ys.max()+1,xs.min():xs.max()+1]);k=min(1,184/max(q.size));q=q.resize((round(q.width*k),round(q.height*k)),Image.LANCZOS);print((r,c),len(v),q.size,end=' ')
    o.paste(q,(c*C+(C-q.width)//2,r*C+(C-q.height)//2))
o.save('art/icons.webp',quality=88,method=6);b=Image.new('RGB',im.size,(29,17,64));b.paste(o,(0,0),o);b.save('/tmp/a/z.png')
