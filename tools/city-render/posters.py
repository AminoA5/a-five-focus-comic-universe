from PIL import Image,ImageDraw,ImageFont
import math,random
F='/home/user/a-five-focus-comic-universe/preview/fonts/bangers.ttf'
def bolt(d,cx,cy,s,c):
    d.polygon([(cx+a*s,cy+b*s) for a,b in[(.25,-1),(-.5,.1),(-.02,.1),(-.3,1),(.55,-.2),(.05,-.2)]],fill=c)
P=[('FOCUS','#ff2f7d','#ffe14d','bolt'),('NIGHT|PHARMACY','#0fbf9f','#ffffff','cross'),('CAFE|104','#ffb01f','#2b1050','cup'),('NOODLE|KING','#7a2bff','#5ff5ff','rays'),('RADIO|SEVEN','#10b6e8','#ff2f7d','rings'),('BOOKS','#ff5a36','#fff3c4','book'),('CITY|METRO','#2540e0','#ffe14d','rays'),('SLEEP|WELL','#1a1457','#ff9ad5','moon'),('SHAWARMA','#ffd23f','#d2342b','rays'),('VINYL','#ff4fa8','#1a1457','rings')]
for i,(t,bg,fg,k) in enumerate(P):
    W,H=(512,768) if (i%2 or i==0) else (900,520)
    im=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(im);cx,cy=W*.5,H*(.36 if W<H else .42);R=min(W,H)*.34
    for y in range(0,H,14):
        for x in range(0,W,14):
            r=5*(1-y/H); d.ellipse([x-r,y-r,x+r,y+r],fill=tuple(int(v*.82) for v in im.getpixel((1,H-1))))
    if k=='bolt': d.ellipse([cx-R,cy-R,cx+R,cy+R],fill='#1a1457');bolt(d,cx,cy,R*.8,fg)
    if k=='cross': d.rectangle([cx-R*.25,cy-R*.8,cx+R*.25,cy+R*.8],fill=fg);d.rectangle([cx-R*.8,cy-R*.25,cx+R*.8,cy+R*.25],fill=fg)
    if k=='cup': d.pieslice([cx-R*.7,cy-R*.9,cx+R*.7,cy+R*.7],0,180,fill=fg);d.arc([cx+R*.4,cy-R*.2,cx+R*1.05,cy+R*.35],-90,120,fill=fg,width=16)
    if k=='rays':
        for a in range(0,360,30): d.pieslice([cx-W,cy-W,cx+W,cy+W],a,a+13,fill=fg if a%60 else '#ffffff')
        d.ellipse([cx-R*.6,cy-R*.6,cx+R*.6,cy+R*.6],fill=bg)
    if k=='rings':
        for q in range(5): r=R*(1-q*.19);d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=fg if q%2==0 else bg)
    if k=='book': d.polygon([(cx-R,cy-R*.5),(cx,cy-R*.2),(cx,cy+R*.7),(cx-R,cy+R*.4)],fill=fg);d.polygon([(cx+R,cy-R*.5),(cx,cy-R*.2),(cx,cy+R*.7),(cx+R,cy+R*.4)],fill='#ffd0a0')
    if k=='moon': d.ellipse([cx-R*.8,cy-R*.8,cx+R*.8,cy+R*.8],fill=fg);d.ellipse([cx-R*.35,cy-R*1.0,cx+R*1.1,cy+R*.45],fill=bg)
    L=t.split('|');fs=int(min(W/ max(len(x) for x in L)*1.9,H*.24));f=ImageFont.truetype(F,fs);y=H-fs*1.02*len(L)-H*.03
    for l in L: w=d.textlength(l,font=f);d.text((cx-w/2,y),l,font=f,fill=fg if k!='rays' else '#ffffff',stroke_width=5,stroke_fill='#120b30');y+=fs
    im.save(f'p{i}.png')
