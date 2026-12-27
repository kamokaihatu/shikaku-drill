#!/usr/bin/env python3
"""照合のための条文の取り寄せと検索。法令は e-Gov の API から /tmp/law に入れる（リポジトリには入れない）。
取り寄せ: python3 src100/law.py get anei=347AC0000000057 aneisoku=347M50002000032 ...
表示:     python3 src100/law.py aneisoku:400:563,150-4,563@すき間   （名前:文字数:条,枝番のある条,条@探す言葉）
番号の例: 安衛法 347AC0000000057、安衛令 347CO0000000318、安衛則 347M50002000032、有機則 …36、特化則 …39、クレーン則 …34、
ボイラー則 …33、ゴンドラ則 …35、鉛則 …37、高圧則 …40、電離則 …41、酸欠則 …42、事務所則 …43、粉じん則 354M50002000018、
石綿則 417M60000100021、労基法 322AC0000000049、労基則 322M40000100023、女性則 361M50002000003
"""
import sys,re,os,urllib.request
import xml.etree.ElementTree as E
W='/tmp/law/';K='〇一二三四五六七八九'
def kan(n):
    n=int(n);s=''
    for u,c in((1000,'千'),(100,'百'),(10,'十')):
        d=n//u;n%=u
        if d:s+=('' if d==1 else K[d])+c
    return s+(K[n] if n else '')
def flat(e):return re.sub(r'\s+','',''.join(e.itertext()))
def get(name,num):
    os.makedirs(W,exist_ok=True)
    r=E.fromstring(urllib.request.urlopen('https://laws.e-gov.go.jp/api/1/lawdata/'+num,timeout=120).read())
    out=['## '+(a.findtext('ArticleTitle') or '')+(flat(a.find('ArticleCaption')) if a.find('ArticleCaption') is not None else '')+' '+' '.join(flat(p) for p in a.findall('Paragraph')) for a in next(r.iter('MainProvision')).iter('Article')]
    out+=['@@ '+flat(a) for a in r.iter('AppdxTable')]
    open(W+name+'.txt','w',encoding='utf-8').write('\n'.join(out));print(name,r.findtext('.//LawTitle'),len(out))
def show(spec):
    law,n,arts=spec.split(':',2);T=open(W+law+'.txt',encoding='utf-8').read().split('\n')
    for a in arts.split(','):
        a,_,rx=a.partition('@');p=a.split('-');name='第'+kan(p[0])+'条'+''.join('の'+kan(x) for x in p[1:])
        hit=[l for l in T if re.match('## '+name+'[（ ]',l)]
        for l in hit or ['見つからない '+law+name]:
            if rx:
                for m in list(re.finditer(rx,l))[:3]:print(law,name,'…',l[max(0,m.start()-60):m.start()+int(n)])
            else:print(law,l[:int(n)])
if __name__=='__main__':
    if sys.argv[1:2]==['get']:
        for x in sys.argv[2:]:get(*x.split('='))
    else:
        for x in sys.argv[1:]:show(x)
