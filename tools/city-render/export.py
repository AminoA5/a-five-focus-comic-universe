exec(open('hero.py').read())
OUT='/home/user/a-five-focus-comic-universe/preview/hero/img/'
sets=[paint_plates(s) for s in(7,8)]
def bake(x):
    x=bloom(x,.74,.5);lum=x@np.array([.3,.55,.15],'f4')
    return np.clip(x*(1-.26*dots(H,W,7,np.clip(.5-lum,0,.5))[...,None]),0,1)
size=(1600,900)
def webp(n,rgb,a=None,q=80):
    im=(rgb[...,::-1]*255).astype('u1')
    if a is not None:im=np.dstack([im,(np.clip(a,0,1)*255).astype('u1')])
    cv2.imwrite(OUT+n+'.webp',cv2.resize(im,size,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,q])
for i,((i0,a0,_),(i1,a1,_)) in enumerate(zip(*sets)):
    b0,b1=bake(i0),bake(i1)
    webp(f'l{i}a',b0,a0);webp(f'l{i}b',b0*.5+b1*.5,None if a0 is None else a0*.5+a1*.5)
import json
meta={}
for name,file,ht,head in(('hip','hip.webp',790,None),('victory','victory.webp',950,(.64,.29))):
    s=sprite(file,ht,head);p=s['p'];a=p[...,3];rgb=np.clip(p[...,:3]/np.maximum(a[...,None],1e-4),0,1)
    cv2.imwrite(OUT+name+'.webp',(np.dstack([rgb[...,::-1],a])*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,88])
    meta[name]=dict(w=p.shape[1],h=p.shape[0],foot=[round(s['foot'][0]),round(s['foot'][1])],mid=[round(s['mid'][0]),round(s['mid'][1])])
print(json.dumps(meta))
D=''  # crouch_cut.png: AI-generated pose (FLUX.2 Klein) from the approved front art, cut out
s=sprite('crouch_cut.png',510,(.50,.14));p=s['p'];a=p[...,3];rgb=np.clip(p[...,:3]/np.maximum(a[...,None],1e-4),0,1)
cv2.imwrite(OUT+'crouch.webp',(np.dstack([rgb[...,::-1],a])*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,88])
print('crouch',dict(w=p.shape[1],h=p.shape[0],foot=[round(s['foot'][0]),round(s['foot'][1])],mid=[round(s['mid'][0]),round(s['mid'][1])]))
