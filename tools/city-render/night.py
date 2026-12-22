exec(open('hero.py').read())
MOON=(400,330);MR=150
def night_plates(seed):
    global SEED,rng
    import builtins
    SEED=seed;globals()['SEED']=seed;rng=np.random.default_rng(3);globals()['rng']=rng
    sx,sy=MOON;d=np.hypot(X-sx,Y-sy);an=np.arctan2(Y-sy,X-sx)
    sky=grad(H,W,[(0,'#05031c'),(.22,'#0d0b45'),(.42,'#1f1f7a'),(.54,'#3a2f9c'),(.63,'#2a7fb0'),(.69,'#5fd0c4'),(.8,'#24306a'),(1,'#0b0a2a')])
    sky=1-(1-sky)*(1-h2('#6fa8ff')*np.exp(-(d/(MR*2.3))**2)[...,None]*.55)
    sang=(fbm(H,W,520,200)-.5)*.6+.08
    base=paint(sky.copy(),np.clip(sky+(fbm(H,W,240,30)[...,None]-.5)*.18,0,1),np.ones((H,W),'f4'),np.where(d<MR*2.2,(an+np.pi/2)%np.pi,sang),118,28,23,seed,jit=.045,opacity=.9)
    for col,num,L_,W_,lo,hi_,op in(('#14106a',30,300,30,0,.25,.7),('#5b2fb0',30,260,22,.12,.46,.65),('#d83a9a',16,240,10,.3,.52,.7),('#2fe0c8',20,230,12,.2,.6,.6),('#9ff0ff',10,150,6,.5,.64,.7)):
        mk=np.zeros((H,W),'f4')
        for _ in range(num):mk[int(rng.uniform(lo,hi_)*H),rng.integers(0,W)]=1
        mk=cv2.dilate(mk,np.ones((24,24),'u1'))
        lay=paint(np.zeros((H,W,3),'f4'),np.ones((H,W,3),'f4'),mk,sang,L_,W_,24,seed+num,jit=0)[...,0]
        base=over(base,np.ones_like(base)*h2(col),np.clip(lay*op,0,1))
    disc=np.clip(MR-d,0,1.5)/1.5;mc=grad(H,W,[(0,'#ffffff'),(.22,'#eefcff'),(.34,'#c4e8ff'),(.46,'#a9c4ff'),(1,'#a9c4ff')])
    crater=fbm(H,W,90,90)
    mc=mc*(1-np.clip((crater-.55)*2.2,0,.22))[...,None]
    moon=paint(mc.copy(),mc,disc,(an+np.pi/2)%np.pi,44,9,8,seed+3,jit=.03)
    sky=over(base,moon,cv2.GaussianBlur(disc,(0,0),.8))
    dt=dots(H,W,12,np.clip(1-np.abs(d-MR*1.5)/(MR*.55),0,1)*.55,.3)*(d>MR*1.04)
    sky=over(sky,np.ones_like(sky)*h2('#cfe8ff'),dt*.4)
    st=(rng.random((H,W))>.9986).astype('f4')*np.clip(1-Y/H/.5,0,1)*(d>MR*1.3);sky=np.clip(sky+cv2.GaussianBlur(st,(0,0),.8)[...,None]*3,0,1)
    L=[(sky.astype('f4'),None,.04)]
    im,a,z=layer('D2',h2('#3a55b0'),300,1500,.85,.2,0,{'s':1,'glow':.45,'keep':.8,'kw':dict(big=(14,4,4),small=(8,3,4),fine=(5,3,4),relief=.03,crisp=.9)})
    L.append((split(im,.0026),a,.16))
    im,a,z=layer('D1',h2('#4a3aa0'),250,900,.5,.75,0,{'s':2,'glow':.7,'lift':.1,'keep':.86,'kw':dict(big=(18,6,5),small=(9,4,4),fine=(6,3,3),relief=.06,crisp=.9)})
    mist=np.exp(-((Y/H-.8)/.09)**2)*np.clip((fbm(H,W,520,110)-.3)*2,0,1)*.4
    L.append((over(im*1,np.ones_like(im)*h2('#3fa0c8'),mist*a),a,.34))
    im,a,z=layer('D3',h2('#141a5a'),5,200,.0,1.0,0,{'s':4,'hard':True,'keep':.9,'kw':dict(big=(44,15,9),small=(18,7,5),fine=(8,4,3),relief=.1,vert=0.05)},hat=.4)
    im=im*np.array([.55,.55,.8],'f4')
    rim=np.clip(a-np.roll(a,6,0),0,1);im=over(im,np.ones_like(im)*h2('#6fe0ff'),cv2.GaussianBlur(rim,(0,0),1)*.8)
    L.append((im.astype('f4'),a,1.25))
    return L
OUT='/home/user/a-five-focus-comic-universe/preview/hero/img/'
sets=[night_plates(s) for s in(7,8)]
def bake(x):
    x=bloom(x,.7,.6);lum=x@np.array([.3,.55,.15],'f4')
    return np.clip(x*(1-.24*dots(H,W,7,np.clip(.45-lum,0,.45))[...,None]),0,1)
def webp(n,rgb,a=None,q=80):
    im=(rgb[...,::-1]*255).astype('u1')
    if a is not None:im=np.dstack([im,(np.clip(a,0,1)*255).astype('u1')])
    cv2.imwrite(OUT+n+'.webp',cv2.resize(im,(1600,900),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,q])
flat=None
for i,((i0,a0,_),(i1,a1,_)) in enumerate(zip(*sets)):
    b0,b1=bake(i0),bake(i1)
    webp(f't{i}a',b0,a0);webp(f't{i}b',b0*.5+b1*.5,None if a0 is None else a0*.5+a1*.5)
    flat=b0 if a0 is None else over(flat,b0,np.clip(a0,0,1))
save('night.png',flat)
