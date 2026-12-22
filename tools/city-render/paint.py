import OpenEXR,numpy as np,cv2,sys
rng=np.random.default_rng(3)
from brush import painterly,paint,orientation
SEED=int(sys.argv[1]) if len(sys.argv)>1 else 7
def load(n):
    P={p.name().split('.')[-1]:p.channels for p in OpenEXR.File(n+'.exr').parts}
    c=P['Combined']['ViewLayer.Combined'].pixels.astype('f4')
    z=P['Depth']['ViewLayer.Depth.Z'].pixels.astype('f4')
    nm=np.dstack([P['Normal']['ViewLayer.Normal.'+k].pixels for k in 'XYZ']).astype('f4')
    return c,z,nm
h2=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],'f4')/255
def grad(H,W,stops):
    y=np.linspace(0,1,H);out=np.zeros((H,3),'f4')
    for k in range(3):out[:,k]=np.interp(y,[s[0] for s in stops],[h2(s[1])[k] for s in stops])
    return np.repeat(out[:,None],W,1)
def fbm(H,W,sx,sy):
    o=np.zeros((H,W),'f4');a=1;t=0
    for i in range(5):
        k=2**i;n=rng.random((max(2,int(H/sy*k)),max(2,int(W/sx*k)))).astype('f4')
        o+=a*cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC);t+=a;a*=.55
    return o/t
def tone(x):
    x=np.where(x<.8,x,.8+.2*(1-np.exp(-(x-.8)/.6)))
    return np.clip(x,0,1)**(1/2.2)
def kuwahara(img,r):
    g=cv2.cvtColor(img,cv2.COLOR_RGB2GRAY);k=(r+1,r+1)
    best=None;out=None
    for ax,ay in((0,0),(r,0),(0,r),(r,r)):
        m=cv2.blur(img,k,anchor=(ax,ay));mg=cv2.blur(g,k,anchor=(ax,ay));v=cv2.blur(g*g,k,anchor=(ax,ay))-mg*mg
        if best is None:best,out=v,m
        else:
            s=v<best;best=np.where(s,v,best);out=np.where(s[...,None],m,out)
    return out
def ink(z,nm,a):
    lz=np.log(np.clip(z,1,1e5))
    d=np.abs(cv2.Laplacian(lz,cv2.CV_32F,ksize=1));e=(d>.035).astype('f4')
    nd=sum(np.abs(cv2.Laplacian(nm[...,i],cv2.CV_32F,ksize=1)) for i in range(3))
    e=np.maximum(e,(nd>.9).astype('f4')*.7)*(a>.3)
    H,W=e.shape
    wx=(fbm(H,W,23,23)-.5)*7;wy=(fbm(H,W,23,23)-.5)*7
    Y,X=np.mgrid[0:H,0:W].astype('f4')
    e1=cv2.remap(e,X+wx,Y+wy,cv2.INTER_LINEAR)
    e2=cv2.remap(e,X-wy+2.5,Y+wx-2,cv2.INTER_LINEAR)
    thick=cv2.dilate(e1,np.ones((2,2),'u1'))
    press=np.clip((fbm(H,W,90,90)-.3)*2.6,0,1)
    return np.clip(cv2.GaussianBlur(e1*(1-press)+thick*press+e2*.4,(0,0),.6),0,1)
def hatch(x,a,amt,ang=.95,step=7.5):
    H,W=a.shape;Y,X=np.mgrid[0:H,0:W].astype('f4')
    u=X*np.cos(ang)+Y*np.sin(ang)+(fbm(H,W,40,40)-.5)*9
    line=np.clip(1.6-np.abs((u%step)-step/2),0,1)
    lum=x@np.array([.3,.55,.15],'f4')
    k=line*np.clip((.3-lum)/.15,0,1)*np.clip((fbm(H,W,90,60)-.55)*7,0,1)*np.clip((fbm(H,W,14,14)-.4)*5,0,1)*a*amt
    return x*(1-k[...,None])+h2('#35b8ff')*.45*k[...,None]
def dots(H,W,cell,amt,ang=.4):
    Y,X=np.mgrid[0:H,0:W].astype('f4');u=X*np.cos(ang)+Y*np.sin(ang);v=-X*np.sin(ang)+Y*np.cos(ang)
    d=np.hypot((u%cell)-cell/2,(v%cell)-cell/2)/cell
    return np.clip((amt*.62-d)*cell+.5,0,1)
def cel(img,k):
    hsv=cv2.cvtColor(img,cv2.COLOR_RGB2HSV);v=hsv[...,2]
    n=5.;t=v*n;q=(np.floor(t)+np.clip((t-np.floor(t)-.5)*6+.5,0,1))/n
    hsv[...,2]=np.clip(v*(1-k)+q*k,0,1);hsv[...,1]=np.clip(hsv[...,1]*1.08,0,1)
    return cv2.cvtColor(hsv,cv2.COLOR_HSV2RGB)
def layer(n,hz,near,far,hmax,inkk,paintr,brush=None,hat=0):
    c,z,nm=load(n);a=np.clip(c[...,3],0,1);rgb=c[...,:3]/np.maximum(a,1e-4)[...,None]
    img=tone(rgb).astype('f4')
    zz=np.where(z>1e9,far,z);f=np.clip((zz-near)/(far-near),0,1)**.8*hmax
    # keep lit windows shining through the haze
    lum=img.max(2);f=f*(1-(brush.get('glow',.6) if brush else .6)*np.clip((lum-.7)/.3,0,1))
    lift=brush.get('lift',0) if brush else 0
    img=np.clip(img*(1+lift),0,1)
    img=img*(1-f[...,None])+hz*f[...,None]
    e=ink(z,nm,a)*inkk*(1-f/max(hmax,.01)*.7)
    if brush is not None:
        m=cv2.dilate((a>.25).astype('f4'),np.ones((3,3),'u1'))
        base=cv2.inpaint((img*255).astype('u1'),((a<.6)*255).astype('u1'),3,cv2.INPAINT_TELEA).astype('f4')/255 if (a<.6).any() else img
        src=cel(img*a[...,None]+base*(1-a[...,None]),.7)
        p=painterly(src,m,SEED+brush['s'],**brush.get('kw',{}))
        # ragged, hand-painted silhouette
        am=paint(np.zeros_like(img),np.repeat(a[...,None],3,2),cv2.dilate(a,np.ones((5,5),'u1')),orientation(src,6,np.pi/2),15,5,4,SEED+9,jit=0)[...,0]
        if not brush.get('hard'):a=np.clip(np.maximum(cv2.erode(a,np.ones((3,3),'u1')),am*1.15),0,1)
        gs=cv2.cvtColor(src,cv2.COLOR_RGB2GRAY)
        ed=cv2.GaussianBlur(np.hypot(cv2.Sobel(gs,cv2.CV_32F,1,0),cv2.Sobel(gs,cv2.CV_32F,0,1)),(0,0),.8)
        k=(np.clip((ed-.25)/.6,0,1)*brush.get('keep',.7))[...,None]
        img=p*(1-k)+src*k
        img=np.clip(img+(img-cv2.GaussianBlur(img,(0,0),1.2))*.6,0,1)
    e_=e
    img=img*(1-e_[...,None])+h2('#140a33')*e_[...,None]
    if hat:img=hatch(img,a,hat)
    return img,a,z
def over(bg,img,a):return bg*(1-a[...,None])+img*a[...,None]
def bloom(x,th,k):
    b=np.clip(x-th,0,1)*np.clip((x.max(2,keepdims=True)-th)*4,0,1)
    g=cv2.GaussianBlur(b,(0,0),5)*.9+cv2.GaussianBlur(b,(0,0),22)*1.4
    return 1-(1-x)*(1-np.clip(g*k,0,1))
def split(x,amt):
    H,W=x.shape[:2];o=x.copy()
    for ch,s in((0,1),(2,-1)):
        M=cv2.getRotationMatrix2D((W/2,H/2),0,1+s*amt);o[...,ch]=cv2.warpAffine(x[...,ch],M,(W,H),borderMode=cv2.BORDER_REFLECT)
    return o
def finish(x,out,amt):
    H,W=x.shape[:2]
    lum=x@np.array([.3,.55,.15],'f4')
    sh=dots(H,W,7,np.clip(.55-lum,0,.55));x=x*(1-.34*sh[...,None])
    hi=dots(H,W,9,np.clip(lum-.62,0,.3),1.2)*(lum<.93);x=x+.07*hi[...,None]
    Y,X=np.mgrid[0:H,0:W].astype('f4');r=np.hypot((X-W/2)/W,(Y-H/2)/H)
    x=x*(1-.35*np.clip(r-.35,0,1)[...,None])
    x=split(x,amt)
    x=np.clip(x+(fbm(H,W,3,3)[...,None]-.5)*.07,0,1)
    cv2.imwrite(out,(x[...,::-1]*255).astype('u1'))
# ---- establishing shot
def shotA():
    c,_,_=load('A0');H,W=c.shape[:2]
    sky=grad(H,W,[(0,'#14104a'),(.14,'#3a1f86'),(.25,'#8e2fa8'),(.33,'#ee4f93'),(.39,'#ff8a6a'),(.45,'#ffc98a'),(1,'#5a2f86')])
    Y,X=np.mgrid[0:H,0:W].astype('f4')
    sx,sy=W*.615,H*.315;d=np.hypot(X-sx,Y-sy);R=H*.155
    sky=1-(1-sky)*(1-h2('#ff9a70')*np.exp(-(d/(R*1.7))**2)[...,None]*.75)
    disc=np.clip(R-d,0,1.5)/1.5;sc=grad(H,W,[(0,'#fff6c8'),(.3,'#ffe3a0'),(.45,'#ff9d78'),(1,'#ff9d78')])
    sky=over(sky,sc,disc)
    for col,off,thr,sc_y,lo,hi_ in(('#5b2596',0,.56,26,.02,.30),('#e2408f',1,.585,20,.10,.36),('#ffb27e',2,.6,16,.22,.40)):
        n=fbm(H,W,560,sc_y*4)+ (fbm(H,W,60,8)-.5)*.22
        band=np.clip((Y/H-lo)/.07,0,1)*np.clip((hi_-Y/H)/.07,0,1)
        m=np.clip((n-thr)*22,0,1)*band
        sky=over(sky,np.ones_like(sky)*h2(col),m*.9)
        rim=np.clip(m-np.roll(m,-5,0),0,1);sky=over(sky,np.ones_like(sky)*h2('#ffd0a0'),rim*.55)
    st=(rng.random((H,W))>.9993).astype('f4')*np.clip(1-Y/H/.17,0,1);sky=np.clip(sky+cv2.GaussianBlur(st,(0,0),.8)[...,None]*2.5,0,1)
    sang=(fbm(H,W,520,200)-.5)*.55-.06
    sk=sky.copy()
    base_=paint(sk.copy(),np.clip(sk+(fbm(H,W,240,30)[...,None]-.5)*.22,0,1),np.ones((H,W),'f4'),sang,120,30,24,SEED,jit=.04,opacity=.9)
    for col,num,L_,W_,lo,hi_,op in(('#2a1a78',26,260,26,0,.16,.75),('#7b34b8',30,230,20,.08,.28,.7),('#ff4f9e',24,210,13,.18,.36,.8),('#35d6ff',7,170,5,.05,.2,.8),('#ffb884',18,150,9,.27,.39,.85)):
        lay=np.zeros((H,W),'f4');hh=np.zeros((H,W),'f4')
        mk=np.zeros((H,W),'f4')
        for _ in range(num):
            px,py=rng.integers(0,W),int(rng.uniform(lo,hi_)*H);mk[py,px]=1
        mk=cv2.dilate(mk,np.ones((24,24),'u1'))
        lay=paint(np.zeros((H,W,3),'f4'),np.ones((H,W,3),'f4'),mk,sang,L_,W_,24,SEED+num,jit=0)[...,0]
        base_=over(base_,np.ones_like(base_)*h2(col),np.clip(lay*op,0,1))
    sun_=paint(sc.copy(),sc,disc,sang,60,9,8,SEED+3,jit=.035)
    sky=over(base_,sun_,cv2.GaussianBlur(disc,(0,0),.8))
    ring=np.abs(d-R*1.28);dt=dots(H,W,11,np.clip(1-np.abs(d-R*1.6)/(R*.6),0,1)*.5,.3)*(d>R*1.1)
    sky=over(sky,np.ones_like(sky)*h2('#ffd9a0'),dt*.55)
    out=sky
    # distant silhouettes behind the far layer
    for base,col,hh,wd in((.355,'#b4569f',.075,22),(.375,'#8a449c',.06,30)):
        m=np.zeros((H,W),'u1');x=0
        while x<W:
            w=int(rng.integers(wd,wd*2));t=int(H*(base-rng.random()**2*hh));cv2.rectangle(m,(x,t),(x+w-3,int(H*.5)),255,-1);x+=w
        out=over(out,np.ones_like(out)*h2(col),m/255.)
    im,a,z=layer('A2',h2('#e585b8'),260,1500,.96,.18,0,{'s':1,'glow':.25,'keep':.8,'kw':dict(big=(14,4,4),small=(8,3,4),fine=(5,3,4),relief=.03,crisp=.9)});dx=7;ghost=np.roll(im,dx,1);ga=np.roll(a,dx,1)
    out=over(out,split(im,.0026),a);out=over(out,ghost*np.array([1.15,.55,1.25],'f4'),ga*(1-a*.5)*.35)
    hz=np.exp(-((Y/H-.40)/.055)**2)*.42;out=over(out,np.ones_like(out)*h2('#ff93a0'),hz*(1-disc))
    im,a,z=layer('A1',h2('#8a55c0'),170,800,.66,.7,0,{'s':2,'glow':.45,'lift':.14,'keep':.85,'kw':dict(big=(18,6,5),small=(9,4,4),fine=(6,3,3),relief=.06,crisp=.9)});out=over(out,im,a)
    mist=np.exp(-((Y/H-.62)/.13)**2)*np.clip((fbm(H,W,520,110)-.3)*2,0,1);out=over(out,np.ones_like(out)*h2('#d85fae'),mist*.42)
    im,a,z=layer('A0',h2('#4a2a86'),120,520,.24,.95,0,{'s':3,'lift':.08,'keep':.75,'kw':dict(big=(32,10,8),small=(13,4,4),fine=(7,3,3),relief=.12,crisp=.9)});out=over(out,im,a)
    sh=np.roll(np.roll(a,14,1),10,0);out=out*(1-(np.clip(sh-a,0,1)*0)[...,None])
    im,a,z=layer('A3',h2('#2a1a66'),20,200,.0,1.0,0,{'s':4,'hard':True,'keep':.9,'kw':dict(big=(44,15,9),small=(18,7,5),fine=(8,4,3),relief=.1,vert=0.05)},hat=.4)
    im=im*np.array([.55,.52,.72],'f4')
    rim=np.clip(a-np.roll(np.roll(a,5,0),-4,1),0,1);im=over(im,np.ones_like(im)*h2('#ff5fb4'),cv2.GaussianBlur(rim,(0,0),1)*.8)
    rim=np.clip(a-np.roll(np.roll(a,4,0),5,1),0,1);im=over(im,np.ones_like(im)*h2('#35d6ff'),cv2.GaussianBlur(rim,(0,0),1)*.6)
    out=over(out,im,a)
    out=bloom(out,.72,.55)
    lum=out.max(2);ys_,xs_=np.nonzero((lum>.93)&(Y>H*.3)&(Y<H*.8));sp_=np.zeros((H,W),'f4')
    done_=[]
    for i in rng.permutation(len(ys_)):
        px,py=int(xs_[i]),int(ys_[i])
        if any(abs(px-a_)+abs(py-b_)<170 for a_,b_ in done_) or (W*.14<px<W*.22 and H*.38<py<H*.86):continue
        done_.append((px,py));ln_=int(rng.integers(6,15))
        if len(done_)>16:break
        cv2.line(sp_,(px-ln_,py),(px+ln_,py),.9,1,cv2.LINE_AA);cv2.line(sp_,(px,py-ln_),(px,py+ln_),.9,1,cv2.LINE_AA);cv2.circle(sp_,(px,py),2,1.0,-1,cv2.LINE_AA)
    out=1-(1-out)*(1-np.clip(sp_+cv2.GaussianBlur(sp_,(0,0),3)*1.5,0,1)[...,None]*h2('#fff2da')*.85)
    finish(out,f'A_{SEED}.png',.0016)
def shotB():
    im,a,z=layer('B-1',h2('#27309a'),185,340,.6,1.0,2)
    H,W=a.shape;out=over(np.ones((H,W,3),'f4')*h2('#1c1a6e'),im,a)
    Y,X=np.mgrid[0:H,0:W].astype('f4');cx,cy=W*.5,H*.52
    r=np.hypot((X-cx)/W,(Y-cy)/H)
    out=1-(1-out)*(1-h2('#35d6ff')*np.exp(-(r/.17)**2)[...,None]*.2)
    acc=out.copy();mx,my=(X-cx),(Y-cy)
    for k in range(1,6):
        s=1-k*.0036;acc+=cv2.remap(out,(cx+mx*s).astype('f4'),(cy+my*s).astype('f4'),cv2.INTER_LINEAR)
    acc/=6;w=np.clip((r-.36)/.22,0,1)[...,None];out=out*(1-w)+acc*w
    m=np.zeros((H,W),'f4')
    for _ in range(150):
        an=rng.random()*6.283;r0=rng.uniform(.34,.6)*W;r1=r0+rng.uniform(.04,.2)*W
        cv2.line(m,(int(cx+np.cos(an)*r0),int(cy+np.sin(an)*r0)),(int(cx+np.cos(an)*r1),int(cy+np.sin(an)*r1)),float(rng.uniform(.2,.8)),1,cv2.LINE_AA)
    out=over(out,np.ones_like(out)*h2('#dff6ff'),m*.45)
    hsv=cv2.cvtColor(out.astype('f4'),cv2.COLOR_RGB2HSV);hsv[...,1]=np.clip(hsv[...,1]*1.18,0,1);hsv[...,2]=np.clip(hsv[...,2]*1.16,0,1);out=cv2.cvtColor(hsv,cv2.COLOR_HSV2RGB)
    out=bloom(out,.68,.8)
    finish(out,'B.png',.0028)
shotA()
if '--b' in sys.argv: shotB()
