"""問題集のページの上に、公式の過去問ページへのリンクを1行出す。リンクは sankou/src/refs.txt から取る（直すのは refs.txt だけ）。
src100/build.py が呼ぶ。手で作った問題集（src100 にデータのないもの）は、ここの apply() が目印の間を書き換える"""
import re,os,html
import moura  # 網羅度の目安（元は moura.txt）。同じ目印の中に一緒に出す
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A,Z='<!-- kako:start -->','<!-- kako:end -->'
def refs():
    S={};G=[]
    for l in open(R+'/sankou/src/refs.txt',encoding='utf-8'):
        l=l.strip()
        if not l or l[0]=='#':continue
        f=l.split('|');P=[tuple(x.strip().rsplit(' ',1)) for x in f[1:] if ' http' in x and x.strip()[0]!='※']
        if l[0]=='>':continue
        if l[0]=='@':G=P;continue
        for t in f[0].split(';'):S.setdefault(t,[]).extend(P+G)
    return S
REFS=refs()
REFS['chiri']=REFS['ryoko']  # 観光地理は旅行業務の一部
def kind(slug):
    L=REFS.get(slug,[]);g=lambda k:list(dict.fromkeys(x for x in L if x[0].startswith(k)))
    if g('過去'):return 'past',g('過去')
    if g('例題') or g('公式・例題'):return 'rei',g('例題') or g('公式・例題')
    return 'non',(g('公式') or g('案内') or g('教則') or g('法令') or L)[:1]
def line(slug):
    m=moura.line(slug)
    if slug=='kaiwa':return f'{A}{m}{Z}' if m else ''
    if slug=='kojutsu':k,L='non',[]
    else:k,L=kind(slug)
    a=lambda t,u:f'<a href="{html.escape(u)}" target="_blank" rel="noopener" style="color:inherit">{t}</a>'
    if slug=='kojutsu':s='公式の過去問や試験の案内は、'+'<a href="../sankou/" style="color:inherit">参考資料のページ</a>にまとめてあります。'
    elif k=='past':s='本物の過去問（公式サイト）：'+'、'.join(a(x[0].replace('過去問（','').rstrip('）') if '（' in x[0] and len(L)>1 else x[0],x[1]) for x in L)
    elif k=='rei':s='本物の例題（公式サイト）：'+'、'.join(a(*x) for x in L)
    else:s='公式の過去問のページは見つかっていません。試験や講習の案内：'+'、'.join(a(*x) for x in L)
    if k=='non' and L and not L[0][0].startswith(('公式','案内','講座')):s=s.replace('試験や講習の案内：','参考資料：')
    if os.path.exists(f'{R}/src100/keep/{slug}.txt') and k=='non':s=s.replace('公式の過去問のページは見つかっていません。','')
    return f'{A}{m}<p style="margin:2px 0 6px;font-size:12px;line-height:1.5">{s}</p>{Z}'
def put(h,slug):
    """手で作ったページに入れる。前に入れたものがあれば書き換え、なければ見出しの下に足す"""
    n=line(slug);h=re.sub(re.escape(A)+'.*?'+re.escape(Z)+'\n?','',h,flags=re.S)
    if not n:return h
    i=h.index('<h1');j=h.find('</header>',i,i+600)
    if j>0:j+=len('</header>')
    else:
        j=h.index('</h1>',i)+5;m=re.match(r'\s*<div class="stat"[^>]*>.*?</div>',h[j:],re.S);j+=m.end() if m else 0
    return h[:j]+'\n'+n+h[j:]
def apply(slugs):
    for s in slugs:
        p=f'{R}/{s}/index.html';h=open(p,encoding='utf-8').read();x=put(h,s)
        if x!=h:open(p,'w',encoding='utf-8').write(x)
