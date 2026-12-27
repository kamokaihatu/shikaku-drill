import sys,re,glob,subprocess,os
import numpy as np
from PIL import Image
code,s=sys.argv[1:];pdf=f'/tmp/dk2/{code}q.pdf';o=f'/tmp/dk2/out/{s}';os.makedirs(o,exist_ok=True);K=200/72
def grp(v,g=6):
    out=[]
    for x in v:
        if out and x-out[-1][-1]<=g:out[-1].append(x)
        else:out.append([x])
    return [(a[0],a[-1]) for a in out]
def words(p):
    t=subprocess.run(['pdftotext','-bbox','-f',str(p),'-l',str(p),pdf,'-'],capture_output=True).stdout.decode('utf8','replace')
    return [tuple(float(m[i])*K for i in(1,2,3,4))+(m[5],) for m in re.finditer(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>',t)]
def trim(im,pad=8):
    a=np.array(im.convert('L'))<215;ys=np.flatnonzero(a.any(1));xs=np.flatnonzero(a.any(0))
    return im.crop((max(0,xs[0]-pad),max(0,ys[0]-pad),min(im.width,xs[-1]+pad),min(im.height,ys[-1]+pad)))
got=[];col=0
for f in sorted(glob.glob(f'/tmp/dk2/c/{code}-*.ppm')):
    p=int(re.search(r'-(\d+)\.ppm',f)[1]);im=Image.open(f).convert('RGB');a=np.array(im.convert('L'))<140;H,W=a.shape
    x=np.array(im).astype(np.int16);col=max(col,int((abs(x[...,0]-x[...,2])>30).sum()))
    if p==15:trim(im.crop((int(W*.08),int(H*.06),int(W*.93),int(H*.945)))).save(f'{o}/fig.png');continue
    # table: long horizontals
    L=[]
    for y0,y1 in grp(np.flatnonzero(a.sum(1)>W*.35)):
        idx=np.flatnonzero(a[y0:y1+1].any(0));
        r=max(grp(idx,8),key=lambda g:g[1]-g[0])
        if r[1]-r[0]>W*.6:L.append((y0,y1,r[0],r[1]))
    if len(L)<3:continue
    x0=np.median([l[2] for l in L]);x1=np.median([l[3] for l in L]);L=[l for l in L if abs(l[2]-x0)<12 and abs(l[3]-x1)<12]
    WS=words(p)
    for A,B in zip(L[:-1],L[1:]):
        if B[0]-A[1]<70:continue
        r=(A[1]+2,B[0]-2);sub=a[r[0]:r[1]]
        vs=[v for v in grp([c for c in range(int(x0)+5,int(x1)-5) if sub[:,c].mean()>.97],3)]
        c0=[v for v in vs if v[0]-x0<120];
        if not c0:print(s,p,'nocol',r,vs[:5]);continue
        num=''.join(w[4] for w in sorted(WS) if x0<(w[0]+w[2])/2<c0[0][0] and r[0]<(w[1]+w[3])/2<r[1])
        mid=[v for v in vs if .2<(v[0]-x0)/(x1-x0)<.5]
        if not num.isdigit():
            print(s,p,'nonum',num,r);continue
        n=int(num)
        if not mid:print(s,n,'nomid',vs);continue
        q=trim(im.crop((c0[0][1]+2,r[0],mid[0][0]-1,r[1])));an=trim(im.crop((mid[0][1]+2,r[0],int(x1)-3,r[1])))
        w=max(q.width,an.width);g=24;C=Image.new('RGB',(w,q.height+g+an.height),'white');C.paste(q,(0,0));C.paste(an,(0,q.height+g));C.save(f'{o}/{n:02d}.png');got.append(n)
print(s,len(got),'missing',sorted(set(range(1,51))-set(got)),'colorpx',col)
