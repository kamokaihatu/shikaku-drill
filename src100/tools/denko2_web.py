import subprocess,re,numpy as np
from PIL import Image
D=dict(r8b='20261025',r8a='20260524',r7b='20251026',r7a='20250525',r6b='20241027')
O='/home/user/shikaku-drill/denko2/img/'
def trim(im,p=8):
    a=np.array(im.convert('L'))<215;ys=np.flatnonzero(a.any(1));xs=np.flatnonzero(a.any(0))
    return im.crop((max(0,xs[0]-p),max(0,ys[0]-p),min(im.width,xs[-1]+p),min(im.height,ys[-1]+p)))
for s,d in D.items():
    for n in range(1,51):
        Image.open(f'/tmp/dk2/out/{s}/{n:02d}.png').save(f"{O}{s}{'g' if n<31 else 'h'}{n:02d}.webp",quality=70,method=4)
    im=Image.open(f'/tmp/dk2/c/{d}-11.ppm').convert('RGB');a=np.array(im.convert('L'))<140;W=im.width
    top=min(y for y in np.flatnonzero(a.sum(1)>W*.35));y0=int(im.height*.06)
    note=trim(im.crop((int(W*.08),y0,int(W*.93),top-3)));f=Image.open(f'/tmp/dk2/out/{s}/fig.png')
    # 冊子用の「図面を引き抜いて」の枠とページ番号は残してよい
    w=max(note.width,f.width);C=Image.new('RGB',(w,note.height+30+f.height),'white');C.paste(note,(0,0));C.paste(f,(0,note.height+30));C.save(f'{O}{s}fig.webp',quality=70,method=4);C.resize((w//2,C.height//2)).save(f'/tmp/dk2/out/{s}_f.png');print(s,C.size)
