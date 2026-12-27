#!/usr/bin/env python3
"""phrases.txt と page.html から kaiwa/index.html を作る。リポジトリの直下で python3 kaiwa/src/build.py
id は 場面2桁＋組2桁＋a/b。公開後は変えないので、場面も組も後ろに足す。"""
import json,os
S=os.path.dirname(os.path.abspath(__file__));NB='\u00a0'
def fix(k,t):
    if k!='f':return t
    for a,b in ((' ?',NB+'?'),(' !',NB+'!'),(' :',NB+':'),('« ','«'+NB),(' »',NB+'»')):t=t.replace(a,b)
    return t.replace("'",'’')
scenes=[];line=None
for n,l in enumerate(open(S+'/phrases.txt',encoding='utf-8'),1):
    l=l.rstrip('\n')
    if l.startswith('## '):scenes.append({'name':l[3:],'pairs':[]});continue
    if not l or l[0]=='#':continue
    f=l.split('|');k=f[0]
    if k=='A':pair={};scenes[-1]['pairs'].append(pair)
    if k in 'AB' and len(k)==1:
        line={'id':f"{len(scenes):02d}{len(scenes[-1]['pairs']):02d}{k.lower()}",'ja':f[1]};pair[k.lower()]=line
    elif k=='e':assert len(f)==3,n;line['e']={'t':f[1],'k':'','n':f[2],'alt':[]}
    elif k in('d','f'):assert len(f)==4 and all(f[1:3]),n;line[k]={'t':fix(k,f[1]),'k':f[2],'n':f[3],'alt':[]}
    elif k[0]=='=':
        x=line[k[1]];alt=fix(k[1],f[1]);assert sorted(alt.split(' '))==sorted(x['t'].split(' ')) ,(n,alt);x['alt'].append(alt)
    elif k=='x':pair['x']=['%02d%02db'%tuple(map(int,y.split('.'))) for y in f[1].split()]
    else:raise SystemExit(f'{n}行目: 不明な行 {l}')
ids={p[s]['id'] for c in scenes for p in c['pairs'] for s in 'ab'}
for c in scenes:
    for p in c['pairs']:
        assert len(p['x'])==2 and all(x in ids and x!=p['b']['id'] for x in p['x']),p
        for s in 'ab':assert all(q in p[s] for q in 'edf'),p[s]
for q in 'edf':
    t=[p[s][q]['t'] for c in scenes for p in c['pairs'] for s in 'ab'];assert len(t)==len(set(t)),q
js=json.dumps(scenes,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
h=open(S+'/page.html',encoding='utf-8').read();assert h.count('{{DATA}}')==1
open(os.path.dirname(S)+'/index.html','w',encoding='utf-8').write(h.replace('{{DATA}}',js))
print(len(scenes),'場面',len(ids),'文 ×3言語')
