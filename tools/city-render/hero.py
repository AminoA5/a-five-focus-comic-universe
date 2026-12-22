import sys,numpy as np,cv2
src=open('paint.py').read().split('# ---- establishing shot')[0]
exec(src)
from PIL import Image,ImageDraw,ImageFont
W,H=2000,1125;HZ=762;SUN=(1300,420);SR=255
Y,X=np.mgrid[0:H,0:W].astype('f4')
def paint_plates(seed):
    global SEED,rng
    SEED=seed;rng=np.random.default_rng(3)
    sx,sy=SUN;d=np.hypot(X-sx,Y-sy);an=np.arctan2(Y-sy,X-sx)
    sky=grad(H,W,[(0,'#0e0a3a'),(.2,'#2c1670'),(.37,'#6d229c'),(.5,'#c9358f'),(.6,'#ff6f6e'),(.68,'#ffc27a'),(.8,'#8a3f8c'),(1,'#2a1660')])
    sky=1-(1-sky)*(1-h2('#ff9a60')*np.exp(-(d/(SR*1.9))**2)[...,None]*.8)
    ray=np.clip((np.sin(an*22+fbm(H,W,90,90)*2.2)-.25)*3,0,1)*np.clip(1-(d-SR)/900,0,1)*(d>SR*.9)
    sky=over(sky,np.ones_like(sky)*h2('#ffb073'),ray*.17)
    sang=(fbm(H,W,520,200)-.5)*.5-.05
    base=paint(sky.copy(),np.clip(sky+(fbm(H,W,240,30)[...,None]-.5)*.2,0,1),np.ones((H,W),'f4'),np.where(d<SR*2.1,(an+np.pi/2)%np.pi,sang),118,28,23,seed,jit=.045,opacity=.9)
    for col,num,L_,W_,lo,hi_,op in(('#241668',30,280,28,0,.22,.75),('#7b34b8',30,240,21,.14,.42,.7),('#ff4f9e',26,220,14,.34,.56,.85),('#35d6ff',8,180,5,.06,.3,.8),('#ffd08a',20,150,9,.48,.63,.85)):
        mk=np.zeros((H,W),'f4')
        for _ in range(num):mk[int(rng.uniform(lo,hi_)*H),rng.integers(0,W)]=1
        mk=cv2.dilate(mk,np.ones((24,24),'u1'))
        lay=paint(np.zeros((H,W,3),'f4'),np.ones((H,W,3),'f4'),mk,sang,L_,W_,24,seed+num,jit=0)[...,0]
        base=over(base,np.ones_like(base)*h2(col),np.clip(lay*op,0,1))
    disc=np.clip(SR-d,0,1.5)/1.5;sc=grad(H,W,[(0,'#fff8d0'),(.22,'#ffeab0'),(.45,'#ffc06e'),(.6,'#ff8a70'),(1,'#ff8a70')])
    sun=paint(sc.copy(),sc,disc,(an+np.pi/2)%np.pi,58,9,8,seed+3,jit=.035)
    sky=over(base,sun,cv2.GaussianBlur(disc,(0,0),.8))
    dt=dots(H,W,12,np.clip(1-np.abs(d-SR*1.45)/(SR*.55),0,1)*.55,.3)*(d>SR*1.04)
    sky=over(sky,np.ones_like(sky)*h2('#ffd9a0'),dt*.5)
    st=(rng.random((H,W))>.9992).astype('f4')*np.clip(1-Y/H/.25,0,1);sky=np.clip(sky+cv2.GaussianBlur(st,(0,0),.8)[...,None]*2.5,0,1)
    for base_,col,hh,wd in((.66,'#b4569f',.09,24),(.69,'#8a449c',.07,32)):
        m=np.zeros((H,W),'u1');x=0
        while x<W:
            w=int(rng.integers(wd,wd*2));t=int(H*(base_-rng.random()**2*hh));cv2.rectangle(m,(x,t),(x+w-3,int(H*.9)),255,-1);x+=w
        sky=over(sky,np.ones_like(sky)*h2(col),m/255.)
        gx,gy=np.meshgrid(np.arange(3,W,9),np.arange(int(H*.56),int(H*.9),11))
        lit=np.zeros((H,W),'f4')
        for px,py in zip(gx.ravel(),gy.ravel()):
            if m[py,px]>200 and m[max(py-7,0),px]>200 and rng.random()<.2:cv2.rectangle(lit,(int(px),int(py)),(int(px)+2,int(py)+3),float(rng.uniform(.4,.95)),-1)
        sky=over(sky,np.ones_like(sky)*h2('#ffe2a8'),lit*.8)
    L=[(sky.astype('f4'),None,.04)]
    im,a,z=layer('C2',h2('#e585b8'),260,1500,.9,.2,0,{'s':1,'glow':.25,'keep':.8,'kw':dict(big=(14,4,4),small=(8,3,4),fine=(5,3,4),relief=.03,crisp=.9)})
    L.append((split(im,.0026),a,.16))
    im,a,z=layer('C1',h2('#8a55c0'),170,800,.6,.7,0,{'s':2,'glow':.45,'lift':.12,'keep':.85,'kw':dict(big=(18,6,5),small=(9,4,4),fine=(6,3,3),relief=.06,crisp=.9)})
    mist=np.exp(-((Y/H-.86)/.1)**2)*np.clip((fbm(H,W,520,110)-.3)*2,0,1)*.45
    L.append((over(im*1,np.ones_like(im)*h2('#d85fae'),mist*a),a,.34))
    im,a,z=layer('C0',h2('#4a2a86'),120,520,.24,.95,0,{'s':3,'lift':.08,'keep':.75,'kw':dict(big=(32,10,8),small=(13,4,4),fine=(7,3,3),relief=.12,crisp=.9)})
    L.append((im,a,.6))
    im,a,z=layer('C3',h2('#2a1a66'),5,200,.0,1.0,0,{'s':4,'hard':True,'keep':.9,'kw':dict(big=(44,15,9),small=(18,7,5),fine=(8,4,3),relief=.1,vert=0.05)},hat=.4)
    im=im*np.array([.55,.52,.74],'f4')
    rim=np.clip(a-np.roll(a,6,0),0,1);im=over(im,np.ones_like(im)*h2('#ffb27e'),cv2.GaussianBlur(rim,(0,0),1)*.85)
    L.append((im.astype('f4'),a,1.25))
    return L
# ------------------------------------------------------------- STREAK
D='/home/user/a-five-focus-comic-universe/assets/world/streak-v2/cutouts/'
def mv(a,dx,dy):return cv2.warpAffine(a,np.float32([[1,0,dx],[0,1,dy]]),(a.shape[1],a.shape[0]))
def sprite(name,ht,head):
    x=cv2.imread(D+name,cv2.IMREAD_UNCHANGED).astype('f4')/255
    w=round(x.shape[1]*ht/x.shape[0]);p=x.copy();p[...,:3]*=p[...,3:]
    p=cv2.resize(p,(w,ht),interpolation=cv2.INTER_AREA if ht<x.shape[0] else cv2.INTER_CUBIC)
    P=60;p=cv2.copyMakeBorder(p,P,P,P,P,cv2.BORDER_CONSTANT)
    a=np.clip(p[...,3],0,1);c=np.clip(p[...,:3]/np.maximum(a[...,None],1e-4),0,1)[...,::-1]
    c=np.ascontiguousarray(c,'f4');hh,ww=a.shape;yy,xx=np.mgrid[0:hh,0:ww].astype('f4')
    s=ht/1000
    # rounded normals from the silhouette (no redrawing, lighting only)
    solid=(a>.5).astype('u1');dist=cv2.distanceTransform(solid,cv2.DIST_L2,5);R=46*s
    dd=np.minimum(dist,R);hm=np.sqrt(np.maximum(dd*(2*R-dd),0));hm=cv2.GaussianBlur(hm,(0,0),7*s)
    nx=-cv2.Sobel(hm,cv2.CV_32F,1,0,ksize=5)/96;ny=-cv2.Sobel(hm,cv2.CV_32F,0,1,ksize=5)/96
    nz=np.ones_like(nx)*.75;n=np.dstack([nx,ny,nz]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    # protect the face and keep the skin light
    if head is None:
        top=a[P:P+int(ht*.14)];xs=np.nonzero(top>.5)[1];head=((xs.mean()-P)/w,.085)
    hx_,hy_=head;face=np.clip((1.55-np.hypot(xx-(P+hx_*w),(yy-(P+hy_*ht))*.85)/(.062*ht))*2,0,1)
    hsv=cv2.cvtColor(c,cv2.COLOR_RGB2HSV)
    skin=((hsv[...,0]>8)&(hsv[...,0]<42)&(hsv[...,1]>.12)&(hsv[...,1]<.7)&(hsv[...,2]>.42)).astype('f4')
    skin=cv2.GaussianBlur(skin,(0,0),1.2)*np.clip(face*2,0,1)
    body=1-np.maximum(face,skin)
    step=lambda v,t,soft=.05:np.clip((v-t)/soft+.5,0,1)
    out=c.copy()
    # body: a little brush, like the city
    src=c*a[...,None]+cv2.GaussianBlur(c*a[...,None],(0,0),6)/np.maximum(cv2.GaussianBlur(a,(0,0),6),1e-3)[...,None]*(1-a[...,None])
    src=np.clip(src,0,1).astype('f4')
    pnt=painterly(src,(a>.3).astype('f4'),31,big=(15,5,4),small=(8,3,3),fine=(5,2,2),relief=.1,crisp=0)
    out=src+(pnt-src)*(.28*body)[...,None]
    # backlit: cool front, two cel shadow steps
    Lf=np.array([-.55,-.55,.62]);Lf/=np.linalg.norm(Lf);nl=n@Lf.astype('f4')
    sh1=1-step(nl,.56);sh2=1-step(nl,.30)
    w1=sh1*(body*.9+.14*(1-body));out=out*(1-w1[...,None]*(1-np.array([.70,.58,.92],'f4')))
    out=out*(1-(sh2*body*.8)[...,None]*(1-np.array([.66,.55,.86],'f4')))
    out=1-(1-out)*(1-h2('#3fd8ff')*(step(nl,.9,.04)*body*.16)[...,None])
    # halftone inside the shadow
    cs,sn=np.cos(.45),np.sin(.45);uu=(xx*cs+yy*sn)%7-3.5;vv=(-xx*sn+yy*cs)%7-3.5
    out=over(out,np.ones_like(out)*h2('#3a2bd0'),np.clip(1.9-np.hypot(uu,vv),0,1)*sh2*body*.45)
    # rim light: sun behind-right is gold, city on the left is cyan then pink
    inside=cv2.erode(a,np.ones((3,3),'u1'))
    def rim(dx,dy):
        r=np.clip(inside-mv(inside,dx*s,dy*s),0,1);return np.clip(cv2.GaussianBlur(r,(0,0),.7)*1.6-.2,0,1)
    gold=rim(-9,6);out=over(out,np.ones_like(out)*h2('#ffcf7a'),gold*(1-face*.72))
    hot=rim(-4,2);out=over(out,np.ones_like(out)*h2('#fff4cf'),hot*(1-face*.6))
    cyan=rim(7,2);out=over(out,np.ones_like(out)*h2('#3fd8ff'),cyan*(1-face*.72)*(1-gold))
    out=np.clip(out+(out-cv2.GaussianBlur(out,(0,0),1.1))*.35,0,1)
    ink_=np.clip(cv2.GaussianBlur(cv2.dilate(a,np.ones((3,3),'u1')),(0,0),.6)-a,0,1)
    A=np.clip(a+ink_,0,1);C=(out*a[...,None]+h2('#12062f')*ink_[...,None]*(1-a[...,None]))/np.maximum(a+ink_*(1-a),1e-4)[...,None]
    C=np.clip(C,0,1).astype('f4')
    pm=np.dstack([C*A[...,None],A]).astype('f4')
    ys,xs=np.nonzero(a>.5);foot=(float(xs[ys>ys.max()-20].mean()),float(ys.max()))
    mid=(P+w/2,P+ht/2)
    return dict(p=pm,foot=foot,mid=mid,ht=ht,P=P,raw=c,a=a)
def put(canvas,sp,pos,anchor='foot',sx=1.,sy=1.,rot=0.,scale=1.,wrap=None,alpha=1.,tint=None):
    ax,ay=sp[anchor];c,s=np.cos(np.radians(rot)),np.sin(np.radians(rot))
    M=np.array([[c*sx*scale,-s*sy*scale,0],[s*sx*scale,c*sy*scale,0]],'f4')
    M[:,2]=np.array(pos,'f4')-M[:,:2]@np.array([ax,ay],'f4')
    g=cv2.warpAffine(sp['p'],M,(W,H),flags=cv2.INTER_LINEAR)
    A=g[...,3]*alpha;C=g[...,:3]*alpha
    if tint is not None:C=np.ones_like(C)*h2(tint)*A[...,None]
    out=canvas*(1-A[...,None])+C
    if wrap is not None:
        # light wrap: the sky bleeds over his edges
        edge=cv2.erode(A,np.ones((5,5),'u1'))*np.clip(cv2.GaussianBlur(1-A,(0,0),7)*2,0,1)
        out=1-(1-out)*(1-cv2.GaussianBlur(wrap,(0,0),16)*edge[...,None]*.26)
    return out,A
def star(canvas,cx,cy,r0,r1,n,col,alpha,seed=1,outline=True):
    g=np.random.default_rng(seed);pts=[]
    for i in range(n*2):
        r=(r1*g.uniform(.75,1.15)) if i%2==0 else r0*g.uniform(.85,1.1);t=i*np.pi/n
        pts.append((int(cx+np.cos(t)*r),int(cy+np.sin(t)*r*.62)))
    m=np.zeros((H,W),'u1');cv2.fillPoly(m,[np.array(pts)],255,cv2.LINE_AA);m=m.astype('f4')/255
    out=over(canvas,np.ones_like(canvas)*h2(col),m*alpha)
    if outline:
        e=np.clip(cv2.dilate(m,np.ones((7,7),'u1'))-m,0,1);out=over(out,np.ones_like(out)*h2('#14062e'),e*alpha)
    return out
def puffs(canvas,cx,cy,t,seed=5):
    g=np.random.default_rng(seed)
    for i in range(14):
        sgn=-1 if i%2 else 1;x=cx+sgn*(30+g.uniform(0,190))*(.35+t);y=cy-g.uniform(0,50)*t+g.uniform(-8,10);r=(22+g.uniform(0,44))*(.5+t*.7)*(1-t*.55)
        m=np.zeros((H,W),'u1');cv2.circle(m,(int(x),int(y)),max(2,int(r)),255,-1,cv2.LINE_AA);m=m.astype('f4')/255
        e=np.clip(cv2.dilate(m,np.ones((5,5),'u1'))-m,0,1)
        k=1-t
        canvas=over(canvas,np.ones_like(canvas)*h2('#f1dcff'),m*.92*k);canvas=over(canvas,np.ones_like(canvas)*h2('#2a1150'),e*k)
    return canvas
def streaks(canvas,cx,cy,k,seed,radial=True,n=110):
    g=np.random.default_rng(seed);m=np.zeros((H,W),'f4')
    for _ in range(n):
        if radial:
            t=g.uniform(0,6.283);r0=g.uniform(520,900);r1=r0+g.uniform(150,700)
            d=np.array([np.cos(t),np.sin(t)]);p0=np.array([cx,cy])+d*r0;p1=np.array([cx,cy])+d*r1
            tri=np.array([p0,p1+d[::-1]*[-1,1]*g.uniform(2,8),p1-d[::-1]*[-1,1]*g.uniform(2,8)]).astype(int)
        else:
            x=cx+g.normal(0,150);y=cy+g.uniform(-60,380);ln_=g.uniform(120,420);tri=np.array([[x,y],[x-3,y+ln_],[x+3,y+ln_]]).astype(int)
        cv2.fillPoly(m,[tri],float(g.uniform(.4,1)),cv2.LINE_AA)
    return over(canvas,np.ones_like(canvas)*h2('#fff0e0'),m*k)
FONT='/home/user/a-five-focus-comic-universe/preview/fonts/bangers.ttf'
def lettering(text,size,fill,shadow,rot=0,panel=None,sw=8):
    f=ImageFont.truetype(FONT,size);l,t,r,b=f.getbbox(text,stroke_width=8);pad=50
    im=Image.new('RGBA',(r-l+pad*2,b-t+pad*2),(0,0,0,0));d=ImageDraw.Draw(im);o=(pad-l,pad-t)
    if panel:
        d.polygon([(14,30),(im.width-8,18),(im.width-22,im.height-24),(4,im.height-14)],fill=panel,outline=(20,6,46,255),width=9)
    if sw:d.text((o[0]+10,o[1]+10),text,font=f,fill=shadow,stroke_width=sw,stroke_fill=(20,6,46,255))
    d.text(o,text,font=f,fill=fill,stroke_width=sw,stroke_fill=(20,6,46,255))
    if rot:im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    q=np.asarray(im).astype('f4')/255;q=q.copy();q[...,:3]*=q[...,3:]
    return q
def stamp(canvas,q,cx,cy,scale=1.,alpha=1.):
    h,w=q.shape[:2];M=np.float32([[scale,0,cx-w*scale/2],[0,scale,cy-h*scale/2]])
    g=cv2.warpAffine(q,M,(W,H))*alpha
    return canvas*(1-g[...,3:])+g[...,:3]
def camera(P,zoom,sway=0):
    out=None
    for im,a,d in P:
        s=1+zoom*(d+.12);M=np.float32([[s,0,SUN[0]*(1-s)+sway*d],[0,s,HZ*(1-s)+700*(s-1)*min(1,d*1.6)]])
        w=cv2.warpAffine(im,M,(W,H),borderMode=cv2.BORDER_REPLICATE)
        if a is None:out=w;continue
        am=cv2.warpAffine(a,M,(W,H))
        out=out*(1-am[...,None])+w*am[...,None]
    return out
def post(x):
    x=bloom(x,.74,.5)
    lum=x@np.array([.3,.55,.15],'f4')
    x=x*(1-.26*dots(H,W,7,np.clip(.5-lum,0,.5))[...,None])
    r=np.hypot((X-W/2)/W,(Y-H/2)/H);x=x*(1-.35*np.clip(r-.35,0,1)[...,None])
    return split(x,.0016)
def save(n,x):cv2.imwrite(n,(np.clip(x,0,1)[...,::-1]*255).astype('u1'))
