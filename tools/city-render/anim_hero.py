exec(open('hero.py').read())
import pickle,subprocess
sets=[paint_plates(s) for s in(7,8)]
hip=sprite('hip.webp',790,None);vic=sprite('victory.webp',950,(.64,.29))
FPS,N,OW,OH=24,168,1280,720
p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{OW}x{OH}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','streak_hero.mp4'],stdin=subprocess.PIPE)
T=[lettering(t,138,c,sh,3) for t,c,sh in(('YOUR STORY.',(255,247,235,255),(255,46,147,255)),('YOUR MISSIONS.',(255,247,235,255),(47,190,255,255)),('YOUR EVOLUTION.',(255,214,62,255),(255,46,147,255)))]
BTN=lettering('ENTER YOUR WORLD  >',78,(30,10,60,255),(255,255,255,255),3,panel=(255,214,62,255),sw=0)
FW=lettering('FWOOSH!',200,(255,222,60,255),(255,46,147,255),13)
ease=lambda t:1-(1-np.clip(t,0,1))**3
smooth=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
def pop(t):
    t=np.clip(t,0,1);return 1+.75*(1-t)**3-.09*np.sin(np.pi*t)
for f in range(N):
    q=f//2*2                     # the character moves on twos, the camera on ones
    zoom=.022*smooth(f/44)+.19*smooth((f-48)/44)+.012*smooth((f-100)/68)
    k=(f//4)%2
    P=[((im0*.5+[im0,im1][k]*.5),a,d) for (im0,a,d),(im1,_,_) in zip(sets[0],sets[1])]
    bg=camera(P,zoom,sway=6*np.sin(f/34))
    s=1+zoom*(1.25+.12);foot=np.array([SUN[0]*(1-s)+s*1290,HZ*(1-s)+700*(s-1)+s*1030])
    o=bg
    if q>=92:                    # apex: comic impact lines behind him
        o=streaks(o,1290,500,.55*max(0,1-(q-92)/34)+.13,40+q//3)
    if q<50:
        sd=np.zeros((H,W),'f4');cv2.ellipse(sd,(int(foot[0]),int(foot[1])),(170,20),0,0,360,1.0,-1);o=over(o,np.ones_like(o)*h2('#0b0524'),cv2.GaussianBlur(sd,(0,0),12)*(.8 if q<46 else .35))
    if q<38:                     # stand, breathing
        o,_=put(o,hip,foot,sy=(1+.007*np.sin(q/5))*s,sx=s,wrap=bg)
    elif q<46:                   # anticipation
        u=[.96,.92,.87,.85][(q-38)//2];o=puffs(o,*foot,.08+(q-38)/60)
        o,_=put(o,hip,foot,sy=u*s,sx=(1+(1-u)*.8)*s,rot=-1.5,wrap=bg)
    elif q<52:                   # launch: smear
        i=(q-46)//2;pos=(1290,[760,610,520][i]);sy,sx=[1.42,1.3,1.16][i],[.74,.82,.9][i]
        o=star(o,1290,foot[1],130+i*40,330+i*130,13,'#fff0b0',[.95,.7,.4][i],seed=i)
        o=puffs(o,*foot,.25+i*.16)
        o=streaks(o,1290,pos[1],.8,q,radial=False,n=70)
        for dy_,tint,al in((300,'#ff2e93',.3),(180,'#2fe0ff',.42),(80,'#ffd23f',.5)):
            o,_=put(o,vic,(pos[0],pos[1]+dy_*(1-i*.25)),anchor='mid',sx=sx*.9,sy=sy,scale=.82,alpha=al,tint=tint)
        o,_=put(o,vic,pos,anchor='mid',sx=sx,sy=sy,scale=.86,rot=-7,wrap=bg)
    else:                        # rise, overshoot, float
        t=(q-52)/36;e=ease(t)
        pos=(1290+18*np.sin(np.pi*min(t,1)),520+(470-520)*e+55*smooth(t-.6)+8*np.sin((q-52)/11)*min(1,t))
        sc=.86+.26*e;st=max(0,1-(q-52)/10)
        if q<76:o=streaks(o,1290,pos[1]+160,.6*(1-(q-52)/24),q,radial=False,n=60);o=puffs(o,*foot,.55+(q-52)/55) if q<76 and foot[1]<H+40 else o
        o,_=put(o,vic,pos,anchor='mid',sx=1-.08*st,sy=1+.12*st,scale=sc,rot=-7+10*e+1.2*np.sin(q/13),wrap=bg)
    if 46<=q<72:o=stamp(o,FW,790,800,pop((q-46)/8),min(1,(72-q)/6))
    for i,(tx,y0) in enumerate(zip(T,(235,425,615))):
        t0=92+i*14
        if q>=t0:o=stamp(o,tx,585,y0,pop((q-t0)/9),min(1,(q-t0+2)/6))
    if q>=138:o=stamp(o,BTN,585,850,pop((q-138)/10)*(1+.025*np.sin((q-138)/6)),min(1,(q-136)/6))
    out=post(o)
    if f in(46,47):out=1-(1-out)*.6       # impact flash
    fr=cv2.resize((np.clip(out,0,1)[...,::-1]*255).astype('u1'),(OW,OH),interpolation=cv2.INTER_AREA)
    p.stdin.write(fr.tobytes())
    if f in(0,20,42,48,58,70,100,N-1):cv2.imwrite(f'h{f}.png',fr)
    if f==N-1:save('streak_hero_poster.png',out)
p.stdin.close();p.wait();print('video ok',p.returncode)
