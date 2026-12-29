"""網羅度の目安。元は src100/moura.txt（書き方はその先頭）。kako.py が各ページの上に、build.py が一覧ページに出す。直すのは moura.txt だけ"""
import os,html
M={}
for n,l in enumerate(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'moura.txt'),encoding='utf-8'),1):
    l=l.rstrip('\n')
    if not l.strip() or l[0]=='#':continue
    f=[x.strip() for x in l.split('|')]
    assert len(f)==5,f'moura.txt:{n} 項目が{len(f)}個'
    assert f[0] not in M,f'moura.txt:{n} {f[0]} が2回ある'
    assert f[2]=='-' or f[2].isdigit() and 0<int(f[2])<=95 and int(f[2])%5==0,f'moura.txt:{n} ％は5刻みで95まで'
    assert f[3],f'moura.txt:{n} 足りないところが空'
    M[f[0]]=f[1:]
def short(slug):
    """一覧ページ用"""
    if slug not in M or M[slug][1]=='-':return ''
    return f'網羅度 約{M[slug][1]}%'
def line(slug):
    """各ページ用。1行にたたんでおき、押すと足りないところが出る"""
    if slug not in M:return ''
    sc,p,lack,more=M[slug];e=html.escape
    if p=='-':return f'<p style="margin:2px 0 6px;font-size:12px;line-height:1.5">{e(lack)}</p>'
    guess=sc[0]=='?';sc=sc.lstrip('?')
    kou=sc.startswith(('講習','講座','教育','特別教育'))
    name=sc+('の' if sc.endswith(('内容','範囲','部分','知識','全分野','科目','課目')) else 'の範囲の')
    t=f'この問題集で触れているのは、{name}約{p}%です。足りない分は、'+('講習や教育のテキスト' if kou else '市販や公式のテキスト')+f'で補ってください。とくに足りないのは、{lack}です。'
    if more:t+=f'このほかに必要なもの：{more}。'
    t+='％は合格率ではなく、AIが試験や講習の科目と問題の中身を見くらべて見積もった目安です。'
    if guess:t+='範囲がくわしく公表されていないか、確かめられていないため、範囲も推定です。'
    return f'<details style="margin:2px 0 4px;font-size:12px;line-height:1.5"><summary style="cursor:pointer;padding:4px 0">網羅度の目安：<b>約{p}%</b>（足りない分はテキストで）</summary>{e(t)}</details>'
