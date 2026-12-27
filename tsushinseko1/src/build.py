#!/usr/bin/env python3
"""1級電気通信工事施工管理ドリルの組み立て。このフォルダの .txt → ../index.html と、照合の記録 ../../src100/check/tsushinseko1.tsv
使い方: python3 tsushinseko1/src/build.py（そのあと src100/build.py で一覧の数を直し、node check/run.mjs で調べる）
base.txt    はじめの146問（番号~問題|正解|誤答3つ|解説）。根拠は tsv にあるものを引き継ぐ
first.txt   一次の追加分（番号~根拠|問題|正解|誤答3つ|解説）
ouyou.txt   応用能力。番号~問い|根拠 の下に、o=正しい記述2〜3つ、x=誤った記述|どこが誤りか
symbol.txt / term.txt / essay.txt / law2.txt  二次の図記号・用語・記述・法規。工程表の問題はこのファイルの NET から計算で作る
番号は学習記録のキーなので、公開後は変えない・消さない。足すときは続きの番号をつける。"""
import re,json,math,os,random
from collections import Counter
from itertools import combinations
D=os.path.dirname(os.path.abspath(__file__));R=os.path.join(D,"..","..");TSV=os.path.join(R,"src100/check/tsushinseko1.tsv")
def rows(f):return [l for l in open(os.path.join(D,f+".txt"),encoding="utf-8").read().split("\n") if l.strip() and not l.startswith("//")]
def cut(l,n):
    i,b=l.split("~",1);p=[x.strip() for x in b.split("|")];assert len(p)==n and all(p),(len(p),l);return [i]+p
U=["電気理論・電子回路","通信理論・コンピュータ","有線・光通信","無線・アンテナ","ネットワーク","情報設備・セキュリティ","放送・映像","レーダ・交通・防災設備","関連分野（電源・空調・土木・建築）","設計・契約","建設業法・労働法","通信・道路などの法規","工事施工","施工計画・工程・品質","安全管理"]
AP="応用能力";C2="二次：工程の計算";L2="二次：法規（穴埋め）";S2="二次：図記号"
# はじめの146問の、いまの単元への振り分け
OLD={"通信理論・コンピュータ":"7,9,127,130,131,133,134","有線・光通信":"5,6,12,128,129,143","無線・アンテナ":"1-4,11,14,15,135,141","ネットワーク":"8,132,136-138","情報設備・セキュリティ":"139,140","放送・映像":"10","レーダ・交通・防災設備":"13,16","関連分野（電源・空調・土木・建築）":"142","設計・契約":"123-125","建設業法・労働法":"17,26,27,31-58","通信・道路などの法規":"28-30,59-74","工事施工":"21,22,144-146","施工計画・工程・品質":"18-20,23,104-122","安全管理":"24,25,75-103,126"}
UN={}
for u,s in OLD.items():
    for x in s.split(","):
        a,_,b=x.partition("-")
        for k in range(int(a),int(b or a)+1):
            i=f"q{k:03d}";assert i not in UN,i;UN[i]=u
SRC={l.split("\t")[0]:l.split("\t")[1] for l in open(TSV,encoding="utf-8").read().split("\n") if "\t" in l}
Q=[];KON={}
def add(i,t,q,o,e,k,**x):
    assert i not in KON,i;assert len(o)==4 and len(set(o))==4 and e,(i,o);KON[i]=k
    Q.append({"id":i,"t":t,"q":q,"o":o,"e":e+("" if k in "-" or k=="計算" else "（確かめた資料："+k+"）"),**x})
for l in rows("base"):
    if l[0]=="#":continue
    i,q,a,b,c,d,e=cut(l,6);add(i,UN.pop(i),q,[a,b,c,d],e,SRC[i])
assert not UN,UN
u=None
for l in rows("first"):
    if l[0]=="#":u=l[1:];assert u in U,u;continue
    i,k,q,a,b,c,d,e=cut(l,7);add(i,u,q,[a,b,c,d],e,k)
# ---- 応用能力：記述の並びと選択肢を、番号から決まる乱数で作る（作り直しても変わらない） ----
G=[]
for l in rows("ouyou"):
    if re.match(r"o\d+~",l):G.append((cut(l,2),[]))
    else:G[-1][1].append(l)
N="①②③④"
for (i,q,k),s in G:
    r=random.Random(i);s=s[:];assert len(s)==4 and all(x[0] in "ox" for x in s),i;r.shuffle(s)
    ok=[n for n,x in enumerate(s) if x[0]=="o"];assert len(ok) in(2,3),i
    al=[c for c in combinations(range(4),len(ok)) if list(c)!=ok];r.shuffle(al);nm=lambda c:"".join(N[x] for x in c)
    bad=[N[n]+"は誤り。"+x.split("|")[1].rstrip("。")+"。" for n,x in enumerate(s) if x[0]=="x"]
    assert all(("|" in x)==(x[0]=="x") for x in s),i
    add(i,AP,q+"のうち、正しいものをすべて選んだ組合せはどれか。\n"+"\n".join(N[n]+" "+x[1:].split("|")[0] for n,x in enumerate(s)),[nm(ok)]+[nm(c) for c in al[:3]],"".join(bad),k)
# ---- ネットワーク工程表：答えはすべて計算で出す ----
NET=[ # 点の位置, 作業(名,始,終,日数)。名が""はダミー
 ({1:(0,1),2:(1,0),3:(1,2),4:(2,1),5:(3,0),6:(4,1)},[("A",1,2,3),("B",1,3,6),("C",2,4,4),("D",3,4,5),("E",2,5,7),("F",4,6,8),("G",5,6,5)]),
 ({1:(0,1),2:(1,1),3:(2,0),4:(2,2),5:(3,1),6:(4,1)},[("A",1,2,4),("B",2,3,8),("C",2,4,5),("",3,4,0),("D",3,5,3),("E",4,5,6),("F",5,6,4)]),
 ({1:(0,1),2:(1,0),3:(1,2),4:(2.2,0),5:(2.2,2),6:(3.4,1),7:(4.4,1)},[("A",1,2,3),("B",1,3,7),("",2,3,0),("C",2,4,9),("D",3,5,6),("",4,5,0),("E",4,6,4),("F",5,6,6),("G",6,7,3)]),
 ({1:(0,1.4),2:(1.2,0),3:(1.4,1.4),4:(1.2,2.8),5:(2.9,0),6:(2.9,2.8),7:(4.1,1.4)},[("A",1,2,5),("B",1,3,4),("C",1,4,6),("D",2,5,6),("E",3,5,9),("F",3,6,5),("G",4,6,5),("H",5,7,7),("I",6,7,6)]),
 ({1:(0,1),2:(1,0),3:(1,2),4:(2,1),5:(3,0),6:(3,2),7:(4,1)},[("A",1,2,7),("B",1,3,5),("C",2,4,3),("D",3,4,6),("E",2,5,6),("F",4,5,4),("G",4,6,5),("H",3,6,7),("I",5,7,8),("J",6,7,5)]),
 ({1:(0,1),2:(1,1),3:(2,0),4:(2,2),5:(3,0),6:(3,2),7:(4,1)},[("A",1,2,3),("B",2,3,6),("C",2,4,4),("",3,4,0),("D",3,5,5),("E",4,6,8),("",5,6,0),("F",5,7,9),("G",6,7,4)]),
 ({1:(0,1),2:(1,0),3:(1,2),4:(2,0),5:(2,2),6:(3,1),7:(4,1)},[("A",1,2,4),("B",1,3,6),("C",2,4,5),("D",3,5,3),("",3,4,0),("E",4,6,7),("F",5,6,5),("G",6,7,2)]),
]
def solve(P,A):
    E={n:0 for n in P}
    for n in sorted(P):
        for _,a,b,d in A:
            if b==n:E[n]=max(E[n],E[a]+d)
    T=E[max(P)];L={n:T for n in P}
    for n in sorted(P,reverse=True):
        for _,a,b,d in A:
            if a==n:L[n]=min(L[n],L[b]-d)
    return E,L,T
def paths(P,A):
    r=[]
    def go(n,p,d):
        if n==max(P):r.append((d,p));return
        for x in A:
            if x[1]==n:go(x[2],p+[x],d+x[3])
    go(1,[],0);return sorted(r,key=lambda x:-x[0])
def svg(P,A):
    X=lambda n:28+P[n][0]*82;Y=lambda n:30+P[n][1]*62
    W=max(X(n) for n in P)+28;H=max(Y(n) for n in P)+34
    s=f'<svg viewBox="0 0 {W:.0f} {H:.0f}" role="img" aria-label="ネットワーク工程表">'
    for nm,a,b,d in A:
        x1,y1,x2,y2=X(a),Y(a),X(b),Y(b);L=math.hypot(x2-x1,y2-y1);ux,uy=(x2-x1)/L,(y2-y1)/L
        sx,sy,ex,ey=x1+ux*13,y1+uy*13,x2-ux*14,y2-uy*14
        s+=f'<path d="M{sx:.1f} {sy:.1f}L{ex:.1f} {ey:.1f}"'+(' stroke-dasharray="5 4"' if d==0 else '')+'/>'
        s+=f'<path class="f" d="M{ex:.1f} {ey:.1f}L{ex-ux*9-uy*4:.1f} {ey-uy*9+ux*4:.1f}L{ex-ux*9+uy*4:.1f} {ey-uy*9-ux*4:.1f}Z"/>'
        if d:
            mx,my=(x1+x2)/2,(y1+y2)/2;nx,ny=(uy,-ux) if ux>=0 else (-uy,ux);k=17 if abs(uy)>.2 else 10
            s+=f'<text x="{mx+nx*k:.1f}" y="{my+ny*k+(4 if abs(uy)>.2 else 0):.1f}" text-anchor="middle">{nm} {d}日</text>'
    for n in P:s+=f'<circle cx="{X(n)}" cy="{Y(n)}" r="13"/><text x="{X(n)}" y="{Y(n)+4.5}" text-anchor="middle">{n}</text>'
    return s+'</svg>'
def opts(a,c):
    c=[x for i,x in enumerate(c) if x!=a and x not in c[:i]][:3];assert len(c)==3,(a,c);return [a]+c
F=[]
for k,(P,A) in enumerate(NET,1):
    E,L,T=solve(P,A);PA=paths(P,A);assert PA[0][0]==T;F.append(svg(P,A));fig=len(F)-1
    nm=lambda p:"→".join(str(x) for x in [p[0][1]]+[x[2] for x in p]);wk=lambda p:"→".join(x[0] for x in p if x[0])
    crit=[p for d,p in PA if d==T];assert len(crit)==1,(k,[nm(p) for p in crit]);cr=nm(crit[0])
    pre="図のネットワーク工程表で、";pe="全経路の日数は、"+"、".join(f"{nm(p)}が{d}日" for d,p in PA[:4])+("など" if len(PA)>4 else "")+"。"
    pl=U[13];J=lambda j,t,q,o,e:add(f"j{k}{j}",t,pre+q,o,e,"計算",fig=fig)
    J(1,pl,"所要工期は何日か。",opts(f"{T}日",[f"{x}日" for x in [PA[1][0],T+1,T-2,T+3,T-1]]),pe+"最も長い経路（クリティカルパス）が所要工期になる。")
    if len(PA)>=4:J(2,pl,"クリティカルパスはどれか。",opts(cr,[nm(p) for d,p in PA[1:]]),pe+f"最も長い{cr}（作業は{wk(crit[0])}）がクリティカルパス。")
    fl=[(x,L[x[2]]-E[x[1]]-x[3],E[x[2]]-E[x[1]]-x[3]) for x in A if x[0]]
    w,tf,ff=max(fl,key=lambda z:(z[1]!=z[2],z[1]));assert tf>0,k
    days=lambda a,c:opts(f"{a}日",[f"{y}日" for y in c if y>=0])
    J(3,C2,f"作業{w[0]}のトータルフロートは何日か。",days(tf,([ff] if ff!=tf else [])+[0,tf+1,tf+2,tf-1]),f"終点{w[2]}の最遅完了時刻{L[w[2]]}日から、始点{w[1]}の最早開始時刻{E[w[1]]}日と作業日数{w[3]}日を引いて、{tf}日。")
    # フリーフロートが0でない作業を優先して聞く。なければ、余裕が違う作業を聞く
    v,tf2,ff2=max(fl,key=lambda z:(z[2]>0 and z[1]!=z[2],z[2]>0,z[2]));assert ff2>0,k
    J(4,C2,f"作業{v[0]}のフリーフロートは何日か。",days(ff2,([tf2] if tf2!=ff2 else [])+[0,ff2+1,ff2+2,ff2-1,ff2+3]),f"終点{v[2]}の最早開始時刻{E[v[2]]}日から、始点{v[1]}の最早開始時刻{E[v[1]]}日と作業日数{v[3]}日を引いて、{ff2}日。")
    ev=[(n,sorted({E[a]+d for _,a,b,d in A if b==n},reverse=True)) for n in P];ev=[(n,c) for n,c in ev if len(c)>1 and n!=max(P)];n0,c0=max(ev)
    y=next(x for x in A if x[1]==n0 and x[0]) if any(x[1]==n0 and x[0] for x in A) else None;assert y,(k,n0)
    J(5,C2,f"作業{y[0]}の最早開始時刻は何日か。",days(c0[0],c0[1:]+[c0[0]+1,c0[0]+2,c0[0]-1]),f"点{n0}に入る作業が全部終わるのは、{'と'.join(str(c)+'日' for c in c0)}のうち最も遅い{c0[0]}日。")
    dl=tf+2;T2=solve(P,[(a,b,c,d+(dl if a==w[0] else 0)) for a,b,c,d in A])[2];assert T2==T+2
    J(6,C2,f"作業{w[0]}が{dl}日遅れた。ほかの作業が予定どおりのとき、工期は何日延びるか。",days(2,[dl,0,1,tf,3,4]),f"作業{w[0]}のトータルフロートは{tf}日。余裕を超えた分だけ延びるので、{dl}－{tf}＝2日。")
STD="国交省 公共建築設備工事標準図（電気設備工事編）令和7年版"
for l in rows("symbol"):
    i,a,g,b,c,d,fn=cut(l,6);F.append('<svg class="sy" viewBox="0 0 120 80" role="img" aria-label="図記号">'+g+'</svg>')
    add(i,S2,"図記号の名称はどれか。機能も言えるようにする。",[a,b,c,d],"機能："+fn,STD,fig=len(F)-1)
for l in rows("law2"):
    i,k,q,a,b,c,d,e=cut(l,7);assert "［　　］" in q,i;add(i,L2,q,[a,b,c,d],e,k)
CARD=[];ESS=[]
for l in rows("term"):
    i,t,w,*p=cut(l,5);CARD.append({"id":i,"t":t,"w":w,"p":p});KON[i]="-"
for l in rows("essay"):
    i,b=l.split("~",1);p=b.split("|");assert len(p)>=5 and all(p),l;ESS.append({"id":i,"t":p[0],"q":p[1],"p":p[2:]});KON[i]="-"
order={t:n for n,t in enumerate(U+[AP,C2,L2,S2])};Q.sort(key=lambda q:order[q["t"]])
ids=[x["id"] for x in Q+CARD+ESS];assert len(set(ids))==len(ids)==len(KON)
open(TSV,"w",encoding="utf-8").write("".join(i+"\t"+KON[i]+"\n" for i in KON))
ck=sum(v!="-" for v in KON.values());ca=sum(v=="計算" for v in KON.values())
J=lambda x:json.dumps(x,ensure_ascii=False,separators=(",",":"))
app=open(os.path.join(D,"app.js"),encoding="utf-8").read().replace("/*DATA*/","const Q="+J(Q)+",\nCARD="+J(CARD)+",\nESS="+J(ESS)+",\nFIG="+J(F)+";")
h=open(os.path.join(D,"page.html"),encoding="utf-8").read()
for a,b in {"ALLN":len(ids),"CKN":ck-ca,"CAN":ca,"RESTN":len(ids)-ck}.items():h=h.replace("{{"+a+"}}",str(b))
open(os.path.join(D,"..","index.html"),"w",encoding="utf-8").write(h.replace("/*APP*/",app))
print(*[f"{t} {c}" for t,c in Counter(q["t"] for q in Q).items()],sep="\n");print("用語",len(CARD),"記述",len(ESS),"計",len(ids),"照合",ck-ca,"計算",ca)
