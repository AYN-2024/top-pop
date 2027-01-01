#!/bin/bash
# Films every clip of clips.json, each one starting exactly where the one before it landed. TAIL more pictures keep the old world going while the new one opens.
cd "$(dirname "$0")/.."; export OUT=${OUT:-/tmp/growth}; python3 - <<'P' | xargs -P4 -L1 bash -c 'OUT=$OUT LEVEL=$3 ADD=$4 timeout 110 node growth/film.cjs shoot $0 $1 $2 $5'
import json,os,sys
ONLY=os.environ.get("ONLY","").split(); C=json.load(open('growth/clips.json')); O=os.environ['OUT']; add=0; land=None
for c in C:
    d=json.load(open(f"{O}/{c['v']}-{c['seed']}.json")); p=d['pos'][c['from']]; off=(0,0) if land is None else (land[0]-p[0],land[1]-p[1]); land=d['pos'][c['to']]
    if not ONLY or c["v"] in ONLY: print(c['v'],c['seed'],f"{c['from']}-{c['to']+27}",c['level'],add,f"{off[0]:.1f},{off[1]:.1f}")
    add+=sum(1 for n,e in d['log'] if e['k'] in('pop','fat') and c['from']<=n<c['to'])
P
