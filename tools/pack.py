# Turns baked .bin models into the .json files the game loads: python3 pack.py out/*.bin
import base64, json, sys
N = 57 * 1024  # a multiple of 3, so every line decodes by itself
for f in sys.argv[1:]:
    b = open(f, 'rb').read()
    open(f[:-3] + 'json', 'w').write('[\n' + ',\n'.join(json.dumps(base64.b64encode(b[i:i + N]).decode()) for i in range(0, len(b), N)) + '\n]\n')
