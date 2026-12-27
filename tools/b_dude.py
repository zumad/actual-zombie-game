# How the soldiers look. How they move is in moves.py
from bake import *
def tone(im,m):
    a=np.asarray(im)/255.;l=(a@V(.3,.59,.11))[...,None]
    if m.endswith('head'):return Image.fromarray((np.clip(a**1.15*V(.8,.86,1),0,1)*255).astype('uint8'))
    c=l*.5+a*.5;c=(c**1.35)*V(.52,.72,1.05)*.92   # navy tint so the squad reads as "ours"
    return Image.fromarray((np.clip(c,0,1)*255).astype('uint8'))
