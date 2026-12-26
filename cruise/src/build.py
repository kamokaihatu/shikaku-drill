#!/usr/bin/env python3
"""q1〜q5.txt（選択）と w.txt（カタカナ記述）から ../index.html を作る。見た目と記録の仕組みは src100/template.html を使う。
選択: 問題|正解|誤答|誤答|誤答|解説   記述: 問題|答え/別の書き方|解説   先頭の id~ は自動で付く。公開後は変えない。
"""
import re,json,os,sys
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(os.path.dirname(H))
T=open(R+'/src100/template.html',encoding='utf-8').read()
bad=[];data=[];seen=set();longest=n4=0
for fn,pre in [('q1','a'),('q2','b'),('q3','c'),('q4','d'),('q5','e'),('w','w')]:
    p=f'{H}/{fn}.txt';L=open(p,encoding='utf-8').read().split('\n');out=[];unit=''
    ids=[int(m) for l in L for m in re.findall(r'^[a-ew](\d{3})~',l)];assert len(ids)==len(set(ids)),fn;nx=max(ids,default=0)
    for l in L:
        if not l.strip():continue
        if l[0]=='#':unit=l[1:].strip();out.append(l);continue
        m=re.match(r'[a-ew](\d{3})~(.*)',l)
        if m:i,b=int(m[1]),m[2]
        else:nx+=1;i,b=nx,l
        f=[x.strip() for x in b.split('|')];out.append(f'{pre}{i:03d}~{b}')
        if len(f)!=(3 if fn=='w' else 6) or not all(f):bad.append(f'{fn} 項目数 {b}');continue
        if f[0] in seen:bad.append('同じ問題文 '+f[0])
        seen.add(f[0])
        if fn=='w':data.append([f'{pre}{i:03d}',unit,f[0],f[1].split('/'),f[2],1])
        else:
            if len(set(f[1:5]))!=4:bad.append('選択肢が重複 '+f[0])
            n4+=1;longest+=len(f[1])>max(map(len,f[2:5]));data.append([f'{pre}{i:03d}',unit,f[0],f[1:5],f[5]])
    open(p,'w',encoding='utf-8').write('\n'.join(out)+'\n')
if bad:print('\n'.join(bad));sys.exit(1)
def r(a,b,t):
    assert t.count(a)==1,(t.count(a),a);return t.replace(a,b)
js='[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in data)+'\n]'
T=r('{{FOOT}}',open(H+'/foot.html',encoding='utf-8').read().strip(),T)
T=r('</style>\n<div class="card" id="card">','.wr{width:100%;font:inherit;font-size:16px;padding:9px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink)}\n.go{font:inherit;font-size:14px;font-weight:700;width:100%;margin-top:9px;padding:10px;border:0;border-radius:10px;background:#0f766e;color:#fff;cursor:pointer}\n.go:disabled{opacity:.35}\n.go.alt{background:var(--accbg);color:var(--ink)}\n.tb{width:100%;border-collapse:collapse;font-size:13px;margin:4px 0 10px}\n.tb td{border-top:1px solid var(--line);padding:5px 2px}\n.tb td+td{text-align:right}\n</style>\n<div class="card" id="card">',T)
a=T.index('/* ===== 問題リストの組み立て ===== */');b=T.index('/* ===== 記録 ===== */');T=T[:a]+open(H+'/list.js',encoding='utf-8').read()+T[b:]
a=T.index('function pool(){');b=T.index('/* ===== まとめ・バックアップ ===== */');T=T[:a]+open(H+'/quiz.js',encoding='utf-8').read()+T[b:]
a=T.index('/* ===== 操作 ===== */');b=T.index('$("bSum").addEventListener');T=T[:a]+open(H+'/ops.js',encoding='utf-8').read()+T[b:]
T=r('force:null,last:null}','force:null,last:null,exam:null}',T)
T=T.replace('{{NAME}}','クルーズ・コンサルタント').replace('{{SLUG}}','cruise').replace('{{DATA}}',js.replace('<','\\u003c'))
assert '{{' not in T
open(os.path.dirname(H)+'/index.html','w',encoding='utf-8').write(T)
print(len(data),'問 / 正解が最長',longest,'/',n4)
