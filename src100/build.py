#!/usr/bin/env python3
"""src100/data/*.txt から 1資格1枚のHTMLを作り、一覧ページの数字も直す。リポジトリの直下で python3 src100/build.py
データの形:  #単元名  の行のあとに  問題|正解|誤答|誤答|誤答|解説  （先頭の id~ は自動で付く。公開後は変えない）
"""
import re,json,os,sys,datetime
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=R+'/src100/data/'
T=open(R+'/src100/template.html',encoding='utf-8').read()
FOOT='問題は自作で、過去問の転載ではありません。Claude（AI）が作成し、専門家の確認は受けていません。{extra}法令・制度・数値は改正されることがあるので、試験の前に、実施団体の最新の案内と公式テキストで確認してください。'
names={};fields=[];bad=[]
for l in open(R+'/src100/list.txt',encoding='utf-8'):
    if l.startswith('#') or not l.strip():continue
    a,b,c=l.strip().split('|');names[a]=(b,c)
    if c not in fields:fields.append(c)
notes={}
if os.path.exists(R+'/src100/notes.txt'):
    for l in open(R+'/src100/notes.txt',encoding='utf-8'):
        if '|' in l:a,b=l.strip().split('|',1);notes[a]=b
count={}
for slug,(name,field) in names.items():
    p=D+slug+'.txt'
    if not os.path.exists(p):continue
    out=[];data=[];unit='';ids=[int(m) for m in re.findall(r'^q(\d+)~',open(p,encoding='utf-8').read(),re.M)]
    nx=max(ids,default=0);assert len(ids)==len(set(ids)),slug;seen=set();longest=0
    for n,l in enumerate(open(p,encoding='utf-8'),1):
        l=l.rstrip('\n')
        if not l.strip():continue
        if l.startswith('#'):unit=l[1:].strip();out.append(l);continue
        m=re.match(r'q(\d+)~(.*)',l)
        if m:i,b=int(m[1]),m[2]
        else:nx+=1;i,b=nx,l
        f=[x.strip() for x in b.split('|')]
        if len(f)!=6 or not all(f):bad.append(f'{slug}:{n} 項目が{len(f)}個 {b[:40]}');out.append(l);continue
        if len(set(f[1:5]))!=4:bad.append(f'{slug}:{n} 選択肢が重複 {b[:40]}')
        if f[0] in seen:bad.append(f'{slug}:{n} 同じ問題文 {f[0][:40]}')
        if not unit:bad.append(f'{slug}:{n} 単元なし')
        seen.add(f[0]);longest+=len(f[1])>max(map(len,f[2:5]))
        out.append(f'q{i:03d}~{b}');data.append([f'q{i:03d}',unit,f[0],f[1:5],f[5]])
    open(p,'w',encoding='utf-8').write('\n'.join(out)+'\n')
    if longest>len(data)*.5:print(f'注意 {slug}: 正解が最長の問題 {longest}/{len(data)}')
    js='[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in data)+'\n]'
    h=T.replace('{{FOOT}}',FOOT.format(extra=notes.get(slug,''))).replace('{{NAME}}',name).replace('{{SLUG}}',slug).replace('{{DATA}}',js.replace('<','\\u003c'))
    os.makedirs(f'{R}/{slug}',exist_ok=True);open(f'{R}/{slug}/index.html','w',encoding='utf-8').write(h);count[slug]=len(data)
if bad:print('\n'.join(bad));sys.exit(1)
p=R+'/index.html';s=open(p,encoding='utf-8').read()
# src100 にデータのないドリルは、問題数と説明を今の一覧ページから引き継ぐ
hand=dict((m[0],m[1:]) for m in re.findall(r'<li><a href="([a-z0-9]+)/"><b>[^<]*</b><em>([\d,]+問)</em>(<span>[^<]*</span>)?</a></li>',s) if m[0] not in count)
lost=[x for x in names if x not in count and x not in hand]+[x for x in hand if x not in names]
if lost:print('list.txt と一覧ページが合いません:',*lost);sys.exit(1)
sec='<!-- src100:start -->\n'
for f in fields:
    sec+=f'<section><h2>{f}</h2>\n<ul>\n'
    for x in names:
        if names[x][1]==f:
            n,d=hand.get(x) or (f'{count[x]}問','')
            sec+=f'<li><a href="{x}/"><b>{names[x][0]}</b><em>{n}</em>{d}</a></li>\n'
    sec+='</ul></section>\n'
sec+='<!-- src100:end -->'
s,k=re.subn(r'<!-- src100:start -->.*<!-- src100:end -->',lambda _:sec,s,flags=re.S);assert k==1
tot=sum(int(x.replace(',','')) for x in re.findall(r'<em>([\d,]+)問</em>',s))
d=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
s,k=re.subn(r'<strong>[\d,]+問</strong>（[^）]*現在）',f'<strong>{tot:,}問</strong>（{d.year}年{d.month}月{d.day}日現在）',s);assert k==1
open(p,'w',encoding='utf-8').write(s)
print(len(count),'資格',sum(count.values()),'問 / 一覧の合計',tot)
