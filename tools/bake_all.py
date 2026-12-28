"""Step 3: writes models/*.json. BAKE_OUT=../models python3 bake_all.py [names]; no names = everyone."""
import sys
from moves import *
if __name__=='__main__':
    for n in sys.argv[1:] or [*Zs,*Bs,'dude']:dude() if n=='dude' else boss(n) if n in Bs else zombie(n)
