#!/bin/sh
# Rebuilds every model, four at a time. PY = a Python with bpy, numpy and Pillow
cd "$(dirname "$0")" && echo "${@:-walker1 walker2 walker3 walker4 runner brute riot bloater spitter screamer dude goliath surgeon warden inferno wrecker banshee timber general leaper payday}" | tr ' ' '\n' | OPENBLAS_NUM_THREADS=1 BAKE_OUT="${BAKE_OUT:-../models}" xargs -P4 -n2 "${PY:-python3}" bake_all.py
