#!/usr/bin/env python3
"""問題をまとめて足し、照合の記録も付ける。リポジトリの直下で  python3 src100/add.py <フォルダ名> <新しい問題のファイル>...
新しい問題の形:  #単元名  の行のあとに  根拠|問題|正解|誤答|誤答|誤答|解説
根拠には、照合した条文や公表試験の問番号などを書く。公的な資料で確かめていないものは - にする。
同じ問題文がすでにあるときは足さない。根拠は src100/check/<フォルダ名>.tsv （id、タブ、根拠）に入る。このあと build.py を実行する。
"""
import sys,re,os
D=os.path.dirname(os.path.abspath(__file__));slug=sys.argv[1]
p=f'{D}/data/{slug}.txt';c=f'{D}/check/{slug}.tsv'
units={};unit=None;seen=set();mx=0
for l in open(p,encoding='utf-8'):
    l=l.rstrip('\n')
    if not l.strip():continue
    if l[0]=='#':unit=l[1:].strip();units.setdefault(unit,[]);continue
    m=re.match(r'q(\d+)~(.*)',l);assert m,('先に build.py で id を付ける',l)
    mx=max(mx,int(m[1]));seen.add(m[2].split('|')[0].strip());units[unit].append(l)
chk=[l.rstrip('\n') for l in open(c,encoding='utf-8')] if os.path.exists(c) else []
# 使った id は、問題を消したあとも使い回さない
mx=max([mx]+[int(l[1:].split('\t')[0]) for l in chk if l]);n=skip=0
for f in sys.argv[2:]:
    for k,l in enumerate(open(f,encoding='utf-8'),1):
        l=l.strip()
        if not l:continue
        if l[0]=='#':unit=l[1:].strip();units.setdefault(unit,[]);continue
        x=[y.strip() for y in l.split('|')]
        if len(x)!=7 or not all(x):sys.exit(f'{f}:{k} 項目が{len(x)}個 {l[:50]}')
        if x[1] in seen:skip+=1;continue
        seen.add(x[1]);mx+=1;n+=1;units[unit].append(f'q{mx:03d}~'+'|'.join(x[1:]));chk.append(f'q{mx:03d}\t{x[0]}')
open(p,'w',encoding='utf-8').write(''.join('#'+u+'\n'+''.join(q+'\n' for q in qs) for u,qs in units.items() if qs))
os.makedirs(D+'/check',exist_ok=True);open(c,'w',encoding='utf-8').write('\n'.join(chk)+'\n')
print(slug,'追加',n,'重複で見送り',skip)
