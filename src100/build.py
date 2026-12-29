#!/usr/bin/env python3
"""src100/data/*.txt から 1資格1枚のHTMLを作り、一覧ページの数字も直す。リポジトリの直下で python3 src100/build.py
データの形:  #単元名  の行のあとに  問題|正解|誤答|誤答|誤答|解説  （先頭の id~ は自動で付く。公開後は変えない）
"""
import re,json,os,sys,datetime
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kako  # 公式の過去問へのリンク（元は sankou/src/refs.txt）
import moura  # 網羅度の目安（元は src100/moura.txt）
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=R+'/src100/data/'
T=open(R+'/src100/template.html',encoding='utf-8').read()
FOOT='問題は自作で、過去問の転載ではありません。Claude（AI）が作成し、専門家の確認は受けていません。{extra}法令・制度・数値は改正されることがあるので、試験の前に、実施団体の最新の案内と公式テキストで確認してください。'
# 過去問のある資格: src100/<slug>_past/ に answers.txt（id|公式の正解番号）と、回ごとの解説 <回>.txt（id|解説）、画像は <slug>/img/<id>.webp
PAST={'denken3':dict(
    foot='過去問は、一般財団法人電気技術者試験センターが公表した第三種電気主任技術者試験（令和5年度下期から令和8年度上期まで）の問題と解答です。問題は、問ごとに画像に切り出して載せています（出典は各問に表示）。解説と、過去問以外の問題は自作で、Claude（AI）が作成し、専門家の確認は受けていません。{extra}法令・制度・数値は改正されることがあるので、試験の前に、実施団体の最新の案内と公式テキストで確認してください。',
    src='{term}第三種電気主任技術者試験',
    terms=[('r8a','令和8年度上期'),('r7b','令和7年度下期'),('r7a','令和7年度上期'),('r6b','令和6年度下期'),('r6a','令和6年度上期'),('r5b','令和5年度下期')],
    subj=[('t','理論'),('p','電力'),('m','機械'),('h','法規')]),
# 配線図の問題（h）は、回ごとの配線図 img/<回>fig.webp も開けるようにする
'denko2':dict(
    foot='過去問は、一般財団法人電気技術者試験センターが公表した第二種電気工事士学科試験（令和6年度下期から令和8年度下期まで）の問題と解答です。問題は、問ごとに画像に切り出し、問いと答えの配置を縦に並べ替えて載せています（出典は各問に表示）。解説と、過去問以外の問題は自作で、Claude（AI）が作成し、専門家の確認は受けていません。{extra}法令・制度・数値は改正されることがあるので、試験の前に、実施団体の最新の案内と公式テキストで確認してください。',
    src='{term}第二種電気工事士学科試験',ops=['イ','ロ','ハ','ニ'],fig='h',
    terms=[('r8b','令和8年度下期'),('r8a','令和8年度上期'),('r7b','令和7年度下期'),('r7a','令和7年度上期'),('r6b','令和6年度下期')],
    subj=[('g','一般問題'),('h','配線図')])}
def past(slug):
    c=PAST[slug];d=f'{R}/src100/{slug}_past/'
    rd=lambda f:[l.rstrip('\n').split('|') for l in open(d+f,encoding='utf-8') if l.strip()]
    ans=dict(rd('answers.txt'));ex={}
    for t,_ in c['terms']:
        for i,e in rd(t+'.txt'):assert i not in ex and e,i;ex[i]=e
    assert set(ans)==set(ex),set(ans)^set(ex)
    out=[]
    for k,sn in c['subj']:
        for t,tn in c['terms']:
            for i in [x for x in ans if x.startswith(t+k)]:
                no=int(i[4:6]);ab=f'({i[6]})' if i[6:] else ''
                assert os.path.exists(f'{R}/{slug}/img/{i[:6]}.webp'),i
                out.append([i,f'過去問 {sn} {tn}',f'{tn} {sn} 問{no}{ab}',c.get('ops',['(1)','(2)','(3)','(4)','(5)']),ex[i],int(ans[i])-1,f'img/{i[:6]}.webp',c['src'].format(term=tn)+f' {sn} 問{no}']+([f'img/{t}fig.webp'] if k==c.get('fig') else []))
                if k==c.get('fig'):assert os.path.exists(f'{R}/{slug}/img/{t}fig.webp'),t
    return out
names={};fields=[];bad=[]
for l in open(R+'/src100/list.txt',encoding='utf-8'):
    if l.startswith('#') or not l.strip():continue
    a,b,c=l.strip().split('|');names[a]=(b,c)
    if c not in fields:fields.append(c)
notes={}
if os.path.exists(R+'/src100/notes.txt'):
    for l in open(R+'/src100/notes.txt',encoding='utf-8'):
        if '|' in l:a,b=l.strip().split('|',1);notes[a]=b
# 照合の記録: src100/check/<slug>.tsv （id、タブ、根拠。根拠が - の問題は未照合）。あるドリルだけ、照合した数をページの下に出す
def checked(slug,ids):
    p=f'{R}/src100/check/{slug}.tsv'
    if not os.path.exists(p):return ''
    c=dict(l.rstrip('\n').split('\t') for l in open(p,encoding='utf-8') if l.strip())
    lost=[i for i in ids if i not in c]
    if lost:bad.append(f'{slug}: 照合の記録がない {lost[:5]}')
    ng=sum(c.get(i,'-')=='-' for i in ids)
    return f'自作の{len(ids)}問のうち{len(ids)-ng}問は、法令の条文、公表された試験問題、計算などで正解を確かめました。'+(f'残りの{ng}問は、公的な資料での確認がまだです。' if ng else '')
# しぼる一覧: src100/keep/<slug>.txt があるドリルは、書いてある id の問題だけをページに出す。元データと照合の記録は全問残すので、一覧を消して作り直せば元に戻る
def keep(slug,data):
    p=f'{R}/src100/keep/{slug}.txt'
    if not os.path.exists(p):return data
    k=set(open(p,encoding='utf-8').read().split());lost=k-{x[0] for x in data}
    if lost:bad.append(f'{slug}: しぼる一覧にあるが、元データにない {sorted(lost)[:5]}')
    return [x for x in data if x[0] in k]
count={}
for slug,(name,field) in names.items():
    p=D+slug+'.txt'
    if not os.path.exists(p):continue
    out=[];data=[];unit='';ids=[int(m) for m in re.findall(r'^q(\d+)~',open(p,encoding='utf-8').read(),re.M)]
    nx=max(ids,default=0);assert len(ids)==len(set(ids)),slug;seen=set()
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
        seen.add(f[0])
        out.append(f'q{i:03d}~{b}');data.append([f'q{i:03d}',unit,f[0],f[1:5],f[5]])
    open(p,'w',encoding='utf-8').write('\n'.join(out)+'\n')
    data=keep(slug,data);longest=sum(len(x[3][0])>max(map(len,x[3][1:4])) for x in data)
    if longest>len(data)*.5:print(f'注意 {slug}: 正解が最長の問題 {longest}/{len(data)}')
    note=checked(slug,[x[0] for x in data])+notes.get(slug,'')
    if slug in PAST:data+=past(slug)
    js='[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in data)+'\n]'
    h=T.replace('{{FOOT}}',(PAST[slug]['foot'] if slug in PAST else FOOT).format(extra=note)).replace('{{NAME}}',name).replace('{{SLUG}}',slug).replace('{{KAKO}}',kako.line(slug)).replace('{{DATA}}',js.replace('<','\\u003c'))
    os.makedirs(f'{R}/{slug}',exist_ok=True);open(f'{R}/{slug}/index.html','w',encoding='utf-8').write(h);count[slug]=len(data)
if bad:print('\n'.join(bad));sys.exit(1)
# 手で作ったページ（src100 にデータのないドリル）にも同じ行を入れる。仕訳ドリルの元は別のリポジトリなので、そちらにも同じ行を入れておく
kako.apply([x for x in names if x not in count])
p=R+'/index.html';s=open(p,encoding='utf-8').read()
# src100 にデータのないドリルは、問題数と説明を今の一覧ページから引き継ぐ
hand=dict((m[0],m[1:]) for m in re.findall(r'<li><a href="([a-z0-9]+)/"><b>[^<]*</b><em>([\d,]+問)</em>(?:<i>[^<]*</i>)?(<span>[^<]*</span>)?</a></li>',s) if m[0] not in count)
lost=[x for x in names if x not in count and x not in hand]+[x for x in hand if x not in names]
if lost:print('list.txt と一覧ページが合いません:',*lost);sys.exit(1)
sec='<!-- src100:start -->\n'
for f in fields:
    sec+=f'<section><h2>{f}</h2>\n<ul>\n'
    for x in names:
        if names[x][1]==f:
            n,d=hand.get(x) or (f'{count[x]}問','');m=moura.short(x);g=(f'<i>{m}</i>' if m else '')+d
            sec+=f'<li><a href="{x}/"><b>{names[x][0]}</b><em>{n}</em>{g}</a></li>\n'
    sec+='</ul></section>\n'
sec+='<!-- src100:end -->'
no=[x for x in names if x not in moura.M]
if no:print('注意 網羅度の目安がない。src100/moura.txt に1行足す:',*no)
no=[x for x in moura.M if x not in names]
if no:print('注意 moura.txt にあるが list.txt にない:',*no)
s,k=re.subn(r'<!-- src100:start -->.*<!-- src100:end -->',lambda _:sec,s,flags=re.S);assert k==1
tot=sum(int(x.replace(',','')) for x in re.findall(r'<em>([\d,]+)問</em>',s))
d=datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9)))
s,k=re.subn(r'<strong>[\d,]+問</strong>（[^）]*現在）',f'<strong>{tot:,}問</strong>（{d.year}年{d.month}月{d.day}日現在）',s);assert k==1
open(p,'w',encoding='utf-8').write(s)
print(len(count),'資格',sum(count.values()),'問 / 一覧の合計',tot)
# 最後に問題集のチェックをかける。要修正が1件でもあれば止まるので、直してから送る（決まりは check/rules.js、使い方は README）
import subprocess,shutil
if shutil.which('node'):sys.exit(subprocess.call(['node',R+'/check/run.mjs','--src100']))
print('node がないため、チェックをしていません。送る前に node check/run.mjs を実行してください');sys.exit(1)
