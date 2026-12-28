#!/usr/bin/env python3
"""q/*.txt と page.html から kojutsu/index.html を作る。リポジトリの直下で python3 kojutsu/src/build.py

q/<試験>.txt の形
  @名前|口述か記述|関係する問題集のフォルダ名（, 区切り）
  >見出し|案内の文
  #節の名前
  ~題|カードの文や設例（次の # までの問題に付く）
  問い|模範解答|要点；要点|根拠      模範解答が = のときは、要点を並べたものが答え。問いの頭の [en] は英語で読み上げる印
番号は ids.tsv で決まる（学習記録のキー）。問いの文を直すときは ids.tsv の文も同じに直す。新しい問いには続きの番号が付く。"""
import json,os,sys
S=os.path.dirname(os.path.abspath(__file__))
ORDER=[('口述・面接',['anzen','eisei','kaijidairi','shoshi','chosashi','benrishi','drone','glider','fp1','eiken2','eiken3']),
       ('施工管理の2次検定（記述）',['keiken','sekokyotsu','sekodoboku','sekokenchiku','sekodenki','sekotsushin','sekokan','sekozoen','sekokenki'])]
ids={}
if os.path.exists(S+'/ids.tsv'):
    for l in open(S+'/ids.tsv',encoding='utf-8'):
        i,x,k=l.rstrip('\n').split('\t');ids[x,k]=i
last={}
for (x,_),i in ids.items():last[x]=max(last.get(x,0),int(i[len(x)+1:]))
EX,ALL,used=[],[],set()
for g,xs in ORDER:
    for x in xs:
        ex={'x':x,'g':g,'info':[],'secs':[],'ctx':[]};ctx=-1
        for n,l in enumerate(open(f'{S}/q/{x}.txt',encoding='utf-8'),1):
            l=l.rstrip('\n')
            if not l:continue
            where=f'{x}.txt {n}行目'
            if l[0]=='@':ex['name'],ex['kind'],r=l[1:].split('|');ex['rel']=r.split(',')
            elif l[0]=='>':ex['info'].append(l[1:].split('|',1))
            elif l[0]=='#':ex['secs'].append(l[1:]);ctx=-1
            elif l[0]=='~':ex['ctx'].append(l[1:].split('|',1));ctx=len(ex['ctx'])-1
            else:
                f=l.split('|')
                if len(f)!=4 or not all(f):sys.exit(where+': 4つの欄がそろっていない')
                q,a,p,e=f;p=[y for y in p.split('；') if y];sec=ex['secs'][-1]
                k=(x,(ex['ctx'][ctx][0]+' / ' if ctx>=0 else '')+q)
                if k in used:sys.exit(where+': 同じ問いがある')
                used.add(k)
                if k not in ids:last[x]=last.get(x,0)+1;ids[k]=f'{x}-{last[x]:03d}'
                o={'id':ids[k],'x':x,'t':sec,'q':q.removeprefix('[en]'),'a':'\n'.join(p) if a=='=' else a,'p':p,'e':e}
                if a=='=':o['s']=1
                if q.startswith('[en]'):o['l']='en'
                if ctx>=0:o['c']=ctx
                ALL.append(o)
        ex['n']=sum(o['x']==x for o in ALL);EX.append(ex)
gone=set(ids)-used
if gone:sys.exit('消えた問いがある（ids.tsv の文も直す）: '+str(sorted(gone)[:5]))
with open(S+'/ids.tsv','w',encoding='utf-8') as f:
    for (x,k),i in sorted(ids.items(),key=lambda v:v[1]):f.write(f'{i}\t{x}\t{k}\n')
js=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
h=open(S+'/page.html',encoding='utf-8').read()
for k,v in (('{{EX}}',js(EX)),('{{ALL}}',js(ALL))):assert h.count(k)==1;h=h.replace(k,v)
open(os.path.dirname(S)+'/index.html','w',encoding='utf-8').write(h)
print(len(EX),'試験',len(ALL),'問')
