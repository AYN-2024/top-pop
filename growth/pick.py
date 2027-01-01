# Lists the stretches from the first pop of one row to the first pop of the next, so that every cut can be a landing. python3 growth/pick.py <json>...
import json,sys
for f in sys.argv[1:]:
    d=json.load(open(f));ev=d['log'];pos=d['pos'];pops=[n for n,e in ev if e['k'] in('pop','fat')]
    firsts=[n for i,n in enumerate(pops) if i==0 or n-pops[i-1]>24]
    for a,b in zip(firsts,firsts[1:]):
        if 88<=b-a<=120 and not any(a-3<n<=b+12 and e['k'] in('land','clang','saved','end','ram','bonk','gate','slow') for n,e in ev):
            ks=[e['k'] for n,e in ev if a<=n<b]; print(f.split('/')[-1],f'{a}-{b}',b-a,'pops',ks.count('pop'),'at',[round(v) for v in pos[a][:2]],'->',[round(v) for v in pos[b][:2]],'top',round(min(pos[i][1] for i in range(a,b))),sorted(set(ks)-{'pop','jump'}))
