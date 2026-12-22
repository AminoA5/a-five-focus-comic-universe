import numpy as np,cv2
def stamps(L,Wd,seed,n_ang=32,n_var=4):
    rng=np.random.default_rng(seed);out=[]
    for v in range(n_var):
        S=int(L*1.3)|1;yy,xx=np.mgrid[0:S,0:S].astype('f4')-S//2
        base=[]
        streak=cv2.resize(rng.random((max(3,Wd//1),3)).astype('f4'),(S,S),interpolation=cv2.INTER_LINEAR)
        edge=cv2.resize(rng.random((max(3,Wd//2),max(3,L//3))).astype('f4'),(S,S),interpolation=cv2.INTER_CUBIC)
        e=(np.abs(xx)/(L/2))**4+(np.abs(yy+(edge-.5)*Wd*.45)/(Wd/2))**2
        a=np.clip((1.1-e)*2.2,0,1)*np.clip(.62+streak*.75,0,1)
        a*=np.clip(1-np.clip((xx/(L/2)-.2),0,1)*(streak<.45)*1.4,0,1)   # dry tail
        for k in range(n_ang):
            M=cv2.getRotationMatrix2D((S/2,S/2),-k*180/n_ang,1)
            base.append(cv2.warpAffine(a,M,(S,S)).astype('f4'))
        out.append(base)
    return out
def orientation(img,sig,vert_bias):
    g=cv2.cvtColor(img,cv2.COLOR_RGB2GRAY)
    gx=cv2.Sobel(g,cv2.CV_32F,1,0);gy=cv2.Sobel(g,cv2.CV_32F,0,1)
    J=[cv2.GaussianBlur(x,(0,0),sig) for x in(gx*gx,gy*gy,gx*gy)]
    th=.5*np.arctan2(2*J[2],J[0]-J[1])+np.pi/2           # along edges
    coh=np.sqrt((J[0]-J[1])**2+4*J[2]**2)/(J[0]+J[1]+1e-6)
    w=np.clip(coh*1.5-.25,0,1)
    c2=w*np.cos(2*th)+(1-w)*np.cos(2*vert_bias);s2=w*np.sin(2*th)+(1-w)*np.sin(2*vert_bias)
    return .5*np.arctan2(s2,c2)
def paint(canvas,ref,mask,ang,L,Wd,spacing,seed,thresh=None,jit=.07,opacity=1.0,height=None):
    rng=np.random.default_rng(seed);H,W=ref.shape[:2];st=stamps(L,Wd,seed)
    S=st[0][0].shape[0];r=S//2
    pad=lambda x:cv2.copyMakeBorder(x,r,r,r,r,cv2.BORDER_REFLECT)
    cv=pad(canvas);H_=pad(height) if height is not None else None
    ys,xs=np.mgrid[0:H:spacing,0:W:spacing]
    ys=(ys+rng.integers(0,spacing,ys.shape)).ravel();xs=(xs+rng.integers(0,spacing,xs.shape)).ravel()
    ys=np.clip(ys,0,H-1);xs=np.clip(xs,0,W-1)
    keep=mask[ys,xs]>.5
    if thresh is not None:
        err=cv2.blur(np.abs(canvas-ref).sum(2),(spacing,spacing));keep&=err[ys,xs]>thresh
    idx=np.flatnonzero(keep);rng.shuffle(idx)
    ref_s=cv2.GaussianBlur(ref,(0,0),max(.6,Wd*.18))
    hsv=cv2.cvtColor(ref_s,cv2.COLOR_RGB2HSV)
    h=hsv[ys[idx],xs[idx]].copy();n=len(idx)
    h[:,0]=(h[:,0]+rng.normal(0,jit*90,n))%360;h[:,1]=np.clip(h[:,1]*(1+rng.normal(.04,jit,n)),0,1);h[:,2]=np.clip(h[:,2]*(1+rng.normal(0,jit*1.3,n)),0,1)
    cols=cv2.cvtColor(h[None].astype('f4'),cv2.COLOR_HSV2RGB)[0]
    a_i=((ang[ys[idx],xs[idx]]+rng.normal(0,.06,n))%np.pi/np.pi*32).astype(int)%32
    var=rng.integers(0,4,n)
    for k in range(n):
        y,x=ys[idx[k]],xs[idx[k]];a=st[var[k]][a_i[k]]*opacity
        reg=cv[y:y+S,x:x+S];reg+= (cols[k]-reg)*a[...,None]
        if H_ is not None:
            hr=H_[y:y+S,x:x+S];hr+=(a*rng.uniform(.3,1)-hr)*a
    if height is not None:height[...]=H_[r:r+H,r:r+W]
    return cv[r:r+H,r:r+W].copy()
def painterly(img,mask,seed,big=(34,11,7),small=(13,5,4),fine=(7,3,3),vert=np.pi/2,relief=.16,crisp=.6):
    ang=orientation(img,6,vert);h=np.zeros(img.shape[:2],'f4')
    c=cv2.GaussianBlur(img,(0,0),3)
    c=paint(c,img,mask,ang,*big,seed,height=h)
    c=paint(c,img,mask,ang,*small,seed+1,thresh=.11,height=h)
    c=paint(c,img,mask,ang,*fine,seed+2,thresh=.22,jit=.05,height=h)
    # impasto: light catching the ridges of the paint
    hb=cv2.GaussianBlur(h,(0,0),.8)
    emb=cv2.Sobel(hb,cv2.CV_32F,1,0)+cv2.Sobel(hb,cv2.CV_32F,0,1)
    c=c*(1+relief*np.clip(-emb,-1,1)[...,None])
    # keep lit windows and signs readable
    lum=img.max(2);k=np.clip((lum-.62)/.2,0,1)*crisp
    c=c*(1-k[...,None])+img*k[...,None]
    return np.clip(c,0,1).astype('f4')
