import bpy,sys,math,random,numpy as np
from mathutils import Vector,Euler
shot,layer,scale,spp=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4])
CAM=shot
if shot in('C','D'):shot='A'
random.seed(12)
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils;addon_utils.enable('cycles')
S=bpy.context.scene;S.render.engine='CYCLES'
S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=4
hx=lambda h:tuple(((int(h[i:i+2],16)/255)**2.2) for i in(1,3,5))
class M:
    def __init__(s):s.v=[];s.f=[];s.uv=[];s.c=[];s.p=[]
    def quad(s,a,uv,c,p):
        n=len(s.v);s.v+=a;s.f.append((n,n+1,n+2,n+3));s.uv+=uv;s.c.append((*c,1));s.p.append(p)
    def box(s,x,y,z,sx,sy,h,c,rot=0,cell=(3,3.6),lit=.35,ty=0,roof=None):
        C,Q=math.cos(rot),math.sin(rot);pt=lambda a,b,z:(x+a*C-b*Q,y+a*Q+b*C,z)
        k=[(-sx/2,-sy/2),(sx/2,-sy/2),(sx/2,sy/2),(-sx/2,sy/2)];r=random.random()*100
        for i in range(4):
            a,b=k[i],k[(i+1)%4];w=sx if i%2==0 else sy
            nu=max(1,round(w/cell[0]));nv=max(1,round(h/cell[1]))
            s.quad([pt(*a,z),pt(*b,z),pt(*b,z+h),pt(*a,z+h)],[(0,0),(nu,0),(nu,nv),(0,nv)],c,(r+i*7.3,lit,ty))
        rc=roof or tuple(v*.55 for v in c)
        s.quad([pt(*q,z+h) for q in k],[(0,0)]*4,rc,(r,0,1 if ty!=2 else 2))
    def obj(s,name,mat):
        me=bpy.data.meshes.new(name);me.from_pydata(s.v,[],s.f)
        u=me.uv_layers.new(name='uv');u.data.foreach_set('uv',np.array(s.uv,'f').ravel())
        a=me.attributes.new('col','FLOAT_COLOR','FACE');a.data.foreach_set('color',np.array(s.c,'f').ravel())
        a=me.attributes.new('par','FLOAT_VECTOR','FACE');a.data.foreach_set('vector',np.array(s.p,'f').ravel())
        o=bpy.data.objects.new(name,me);me.materials.append(mat);S.collection.objects.link(o);return o
# material
mt=bpy.data.materials.new('city');mt.use_nodes=True;N=mt.node_tree;nd=N.nodes;nd.clear()
def A(t,**k):
    n=nd.new(t)
    for a,b in k.items():setattr(n,a,b)
    return n
def ln(a,b):N.links.new(a,b)
def math_(op,a,b=None,c=None):
    n=A('ShaderNodeMath',operation=op)
    for i,x in enumerate((a,b,c)):
        if x is None:continue
        if isinstance(x,(int,float)):n.inputs[i].default_value=x
        else:ln(x,n.inputs[i])
    return n.outputs[0]
uv=A('ShaderNodeUVMap',uv_map='uv');su=A('ShaderNodeSeparateXYZ');ln(uv.outputs[0],su.inputs[0])
col=A('ShaderNodeAttribute',attribute_name='col');par=A('ShaderNodeAttribute',attribute_name='par');sp=A('ShaderNodeSeparateXYZ');ln(par.outputs['Vector'],sp.inputs[0])
fu,fv=math_('FRACT',su.outputs[0]),math_('FRACT',su.outputs[1]);cu,cv=math_('FLOOR',su.outputs[0]),math_('FLOOR',su.outputs[1])
sty=math_('FRACT',math_('MULTIPLY',math_('FLOOR',sp.outputs[0]),.37))
mg=math_('MULTIPLY',sty,.28)
inu=math_('MULTIPLY',math_('GREATER_THAN',fu,mg),math_('LESS_THAN',fu,math_('SUBTRACT',1.0,mg)))
inv=math_('MULTIPLY',math_('GREATER_THAN',fv,.24),math_('LESS_THAN',fv,.82))
wall=math_('LESS_THAN',sp.outputs[2],.5)
win=math_('MULTIPLY',math_('MULTIPLY',inu,inv),wall)
kind=math_('FRACT',math_('MULTIPLY',math_('FLOOR',sp.outputs[0]),.618))
def band(x,a,b):return math_('MULTIPLY',math_('GREATER_THAN',x,a),math_('LESS_THAN',x,b))
dx=math_('ABSOLUTE',math_('SUBTRACT',fu,.5))
rx=math_('DIVIDE',dx,math_('SUBTRACT',.5,mg));ry=math_('DIVIDE',math_('SUBTRACT',fv,.6),.22)
outarch=math_('MULTIPLY',math_('GREATER_THAN',fv,.6),math_('GREATER_THAN',math_('ADD',math_('MULTIPLY',rx,rx),math_('MULTIPLY',ry,ry)),1.0))
win=math_('MULTIPLY',win,math_('SUBTRACT',1.0,math_('MULTIPLY',math_('LESS_THAN',kind,.28),outarch)))
mull=math_('MULTIPLY',math_('LESS_THAN',dx,.035),math_('GREATER_THAN',kind,.45))
rail=math_('MULTIPLY',band(fv,.5,.555),band(kind,.6,.85))
win=math_('MULTIPLY',win,math_('SUBTRACT',1.0,math_('MAXIMUM',mull,rail)))
cb=A('ShaderNodeCombineXYZ');ln(cu,cb.inputs[0]);ln(cv,cb.inputs[1]);ln(sp.outputs[0],cb.inputs[2])
wn=A('ShaderNodeTexWhiteNoise',noise_dimensions='3D');ln(cb.outputs[0],wn.inputs[0])
cb2=A('ShaderNodeCombineXYZ');ln(cv,cb2.inputs[0]);ln(sp.outputs[0],cb2.inputs[1]);wf=A('ShaderNodeTexWhiteNoise',noise_dimensions='2D');ln(cb2.outputs[0],wf.inputs[0])
wn2=A('ShaderNodeTexWhiteNoise',noise_dimensions='3D');cb3=A('ShaderNodeCombineXYZ');ln(cv,cb3.inputs[0]);ln(cu,cb3.inputs[1]);ln(sp.outputs[0],cb3.inputs[2]);ln(cb3.outputs[0],wn2.inputs[0]);s2=A('ShaderNodeSeparateColor');ln(wn2.outputs[1],s2.inputs[0])
prob=math_('MULTIPLY',sp.outputs[1],math_('ADD',.35,math_('MULTIPLY',wf.outputs[0],1.3)))
lit=math_('MULTIPLY',win,math_('LESS_THAN',wn.outputs[0],prob))
ramp=A('ShaderNodeValToRGB');ramp.color_ramp.interpolation='CONSTANT';el=ramp.color_ramp.elements
cs=[(0,'#ffc24a'),(.38,'#ffe9a8'),(.6,'#ff9340'),(.74,'#ff5fa0'),(.84,'#58e6ff'),(.94,'#ffffff')]
el[0].position=0;el[0].color=(*hx(cs[0][1]),1);el[1].position=cs[1][0];el[1].color=(*hx(cs[1][1]),1)
for p,c in cs[2:]:e=el.new(p);e.color=(*hx(c),1)
sc=A('ShaderNodeSeparateColor');ln(wn.outputs[1],sc.inputs[0]);ln(sc.outputs[1],ramp.inputs[0])
geo=A('ShaderNodeNewGeometry');nz=A('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=.09;nz.inputs['Detail'].default_value=6;ln(geo.outputs['Position'],nz.inputs['Vector'])
hsv=A('ShaderNodeHueSaturation');ln(col.outputs['Color'],hsv.inputs['Color']);ln(math_('ADD',.55,math_('MULTIPLY',nz.outputs[0],.9)),hsv.inputs['Value']);ln(math_('ADD',.46,math_('MULTIPLY',nz.outputs[0],.08)),hsv.inputs['Hue'])
glass=A('ShaderNodeMix',data_type='RGBA');ln(math_('SUBTRACT',win,lit),glass.inputs[0]);ln(hsv.outputs[0],glass.inputs[6]);glass.inputs[7].default_value=(*hx('#1c2a6b'),1)
bs=A('ShaderNodeBsdfPrincipled');ln(glass.outputs[2],bs.inputs['Base Color']);ln(math_('SUBTRACT',.85,math_('MULTIPLY',win,.65)),bs.inputs['Roughness'])
em2=math_('GREATER_THAN',sp.outputs[2],1.5)
ec=A('ShaderNodeMix',data_type='RGBA');ln(em2,ec.inputs[0]);ln(ramp.outputs[0],ec.inputs[6]);ln(col.outputs['Color'],ec.inputs[7])
ln(ec.outputs[2],bs.inputs['Emission Color'])
wl=3.0 if CAM=='D' else {'A':1.5,'B':3.2}[shot]
blind=math_('MULTIPLY',math_('GREATER_THAN',fv,math_('ADD',.45,s2.outputs[0])),.6)
head=math_('LESS_THAN',math_('ADD',math_('POWER',math_('DIVIDE',math_('SUBTRACT',fu,math_('ADD',.3,math_('MULTIPLY',.4,s2.outputs[2]))),.13),2),math_('POWER',math_('DIVIDE',math_('SUBTRACT',fv,.24),.3),2)),1.0)
person=math_('MULTIPLY',head,math_('LESS_THAN',s2.outputs[1],.09))
inside=math_('MULTIPLY',math_('SUBTRACT',1.0,blind),math_('SUBTRACT',1.0,math_('MULTIPLY',person,.9)))
inside=math_('MULTIPLY',inside,math_('ADD',.6,math_('MULTIPLY',fv,.9)))
ln(math_('ADD',math_('MULTIPLY',math_('MULTIPLY',lit,inside),math_('MULTIPLY',wl,math_('ADD',.3,sc.outputs[2]))),math_('MULTIPLY',em2,7)),bs.inputs['Emission Strength'])
out=A('ShaderNodeOutputMaterial');ln(bs.outputs[0],out.inputs[0])
# posters
def poster(i):
    m=bpy.data.materials.new(f'p{i}');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];im=t.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(f'{__import__("os").getcwd()}/p{i}.png')
    t.links.new(im.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1.6 if shot=='A' else 2.6;b.inputs['Base Color'].default_value=(0,0,0,1);return m
PM=[poster(i) for i in range(10)]
G={0:M(),1:M(),2:M(),3:M()};PO=[]
SKIP=[False]
def bill(g,x,y,z,w,h,rot,i):
    if SKIP[0]:return
    C,Q=math.cos(rot),math.sin(rot);me=bpy.data.meshes.new('b');me.from_pydata([(x+a*C,y+a*Q,z+b) for a,b in((-w/2,0),(w/2,0),(w/2,h),(-w/2,h))],[],[(0,1,2,3)])
    u=me.uv_layers.new();u.data.foreach_set('uv',[0,0,1,0,1,1,0,1]);me.materials.append(PM[i]);o=bpy.data.objects.new('bill',me);S.collection.objects.link(o);PO.append((g,o))
pal=['#3d6be0','#5a3fd0','#c23a93','#1f9c9a','#e0607a','#2f8f6c','#7a52c8','#e08a5a','#4d86d6','#a83fa6','#2aa3b8','#d0476a']
grey=(.03,.028,.06)
cam={'A':(Vector((-6,-70,142)),(math.radians(79),math.radians(-5),math.radians(-3)),23),'B':(Vector((6,120,330)),(math.radians(13),math.radians(0),math.radians(24)),17)}[shot]
if CAM=='C':cam=(Vector((-6,-70,129.0)),(math.radians(90),0,math.radians(-3)),28)
if CAM=='D':cam=(Vector((-6,-70,129.0)),(math.radians(90),0,0),28)
# the four exam towers of shot D: screen column, screen row of the top
TW=[(-6+(sx-1000)*380/1556,129+(762-top)*380/1556) for sx,top in((760,250),(1080,400),(1400,330),(1720,420))]
def grp(x,y):
    if shot=='B':return 0
    d=math.hypot(x-cam[0].x,y-cam[0].y);return 0 if d<190 else 1 if d<520 else 2
def clutter(g,x,y,z,w,d,big):
    for _ in range(random.randint(3,7) if big else random.randint(1,3)):
        a,b=x+random.uniform(-.38,.38)*w,y+random.uniform(-.38,.38)*d;t=random.random()
        if t<.4:G[g].box(a,b,z,random.uniform(2,5),random.uniform(2,5),random.uniform(1.5,3.5),hx('#8b8fc0'),ty=1)
        elif t<.65:
            for q in((-1,-1),(1,-1),(1,1),(-1,1)):G[g].box(a+q[0]*1.4,b+q[1]*1.4,z,.35,.35,3,hx('#33284f'),ty=1)
            for k in range(3):G[g].box(a,b,z+3,3.8,3.8,4.2,hx('#a8553c'),rot=k*math.pi/6,ty=1)
        elif t<.85:G[g].box(a,b,z,.25,.25,random.uniform(5,14),hx('#2a2140'),ty=1);G[g].box(a,b,z+random.uniform(5,9),.7,.7,.7,hx('#ff3040'),ty=2)
        else:G[g].box(a,b,z,5,4,3.4,hx('#b9a0d8'),ty=1);G[g].box(a,b-2.05,z+.3,1.2,.1,2.2,hx('#ffc24a'),ty=2)
def facade(x,y,w,d,h,c):
    M_=G[0];trim=tuple(min(1,v*1.5+.02) for v in c)
    sx=-1 if x>0 else 1
    # front face (towards camera) and the street face
    for face in('front','side'):
        span=w if face=='front' else d
        def put(u,z,uw,uh,depth,col,ty=1):
            if face=='front':M_.box(x+u,y-d/2-depth/2,z,uw,depth,uh,col,ty=ty)
            else:M_.box(x+sx*(w/2+depth/2),y+u,z,depth,uw,uh,col,ty=ty)
        if random.random()<.55:
            u=random.uniform(-.25,.25)*span;z=10
            while z<h-6:
                put(u,z,5.5,.25,1.6,hx('#1d1636'));put(u,z+1.3,5.5,.14,1.7,hx('#1d1636'))
                for k in(-2.7,-1.35,0,1.35,2.7):put(u+k,z,.12,1.4,1.65,hx('#1d1636'))
                for k in range(6):put(u-2+k*.8,z+.25+k*.6,.9,.14,1.0,hx('#1d1636'))
                z+=4.2
        for _ in range(random.randint(4,14)):
            put(random.uniform(-.45,.45)*span,random.uniform(8,max(9,h-3)),1.5,1.0,.9,hx('#c9c4e8'))
        if random.random()<.8:
            n=int(span//6)
            for k in range(n):
                u=-span/2+(k+.5)*span/n;cc=hx(random.choice(['#e0344a','#14a89a','#ffb01f','#2f6fd0']))
                put(u,4.0,span/n*.8,.5,2.4,cc);put(u,.4,span/n*.7,3.0,.15,hx(random.choice(['#ffd98a','#8ff0ff','#ff9ad5'])),2)
        put(0,h+4.2,span+1.6,.7,.9,trim)
def building(x,y,w,d,h):
    g=grp(x,y);c=hx(random.choice(pal));cell=(random.choice([2.4,3,3.6,5]),random.choice([3.4,3.8,4.2]));lit=random.choice([.18,.28,.4,.55]);t=random.random();M_=G[g]
    kw=dict(cell=cell,lit=lit)
    M_.box(x,y,0,w+.8,d+.8,5,hx('#2a1c4a'),cell=(4,5),lit=.95)
    if h>90 and t<.55:
        z=5;W,D=w,d
        for f in(.5,.28,.22):hh=h*f;M_.box(x,y,z,W,D,hh,c,**kw);M_.box(x,y,z+hh-1,W+.9,D+.9,1.4,tuple(v*1.3 for v in c),ty=1);z+=hh;W*=.76;D*=.76
        clutter(g,x,y,z,W,D,False)
        M_.box(x,y,z,1.2,1.2,h*.18,hx('#3a2f66'),ty=1);M_.box(x,y,z+h*.18,1.6,1.6,1.6,hx('#ff3040'),ty=2)
    elif t<.7:
        M_.box(x,y,5,w,d,h,c,**kw)
        for s1 in(-1,1):
            for s2 in(-1,1):M_.box(x+s1*w*.5,y+s2*d*.5,5,1.4,1.4,h+2,tuple(v*.6 for v in c),ty=1)
        M_.box(x,y,5+h,w+1.2,d+1.2,1.6,tuple(v*.7 for v in c),ty=1);clutter(g,x,y,h+6.6,w,d,True)
    else:
        M_.box(x,y,5,w,d,h,c,**kw)
        z=5+cell[1]
        while z<h:M_.box(x,y,z,w+1.1,d+1.1,.5,tuple(min(1,v*1.25) for v in c),ty=1);z+=cell[1]*random.choice([1,1,3])if g==0 else cell[1]*6
        M_.box(x,y,5+h,w+.6,d+.6,1.2,tuple(v*.7 for v in c),ty=1);clutter(g,x,y,h+6.2,w,d,True)
    if g==0 and shot=='A':facade(x,y,w,d,h,c)
    if h<130 and random.random()<(.55 if g<2 else .15):
        i=random.randrange(10);r=8+random.random()*7;ww,hh=(r*1.7,r) if i%2==0 else(r*.8,r*1.2)
        if random.random()<.5:bill(g,x,y-d/2-1.3,h*random.uniform(.35,.8),min(ww,w*1.0),hh,0,i)
        else:
            sx=-1 if x>0 else 1;bill(g,x+sx*(w/2+1.3),y,h*random.uniform(.3,.75),ww*.9,hh,math.pi/2*sx,i)
B=64;AV=34
LM=[(-90,220,22,620),(34,210,28,672),(86,190,34,800)]   # x, y, plot half-size, lowest screen row that must stay visible
def place(X,Y,w,dd,h):
    global G
    if CAM=='D':
        if any(abs(X-tx)<30 and abs(Y-310)<34 for tx,_ in TW):return
        D_=Y+70;row=735 if D_<420 else 665
        if D_>0:h=min(h,max(10,129+(762-row)*D_/1556-random.random()*14))
        return building(X,Y,w,dd,h)
    hh=h;hit=False
    for lx,ly,rad,row in LM:
        if abs(X-lx)<rad and abs(Y-ly)<rad:hit=True
        D=Y+70;DL=ly+70
        if 0<D<DL and abs((X+6)/max(D,1)-(lx+6)/DL)*1278<rad*1278/DL+w*639/max(D,1):
            hh=min(hh,max(14,142-(row-314)*D/1278))
    if not hit and hh==h:return building(X,Y,w,dd,h)
    st=random.getstate();real=G;G={0:M(),1:M(),2:M(),3:M()};SKIP[0]=True
    building(X,Y,w,dd,h);end=random.getstate();G=real;SKIP[0]=False
    if not hit:random.setstate(st);building(X,Y,w,dd,hh)
    random.setstate(end)
for iy in range(-4,34):
    for ix in range(-15,15):
        x0=(AV/2 if ix>=0 else -AV/2)+ix*B+(B-14)/2+(0 if ix>=0 else 14);y0=iy*B
        if ix<0:x0=-AV/2-(-ix-1)*B-(B-14)/2
        d=math.hypot(x0*1.3-60,y0-760);base=34+120*math.exp(-(d/330)**2)
        near=math.hypot(x0-cam[0].x,y0-cam[0].y)
        if shot=='B':base=70+60*random.random()
        for a in(-1,1):
            for b in(-1,1):
                w=random.uniform(18,24);dd=random.uniform(18,24);h=base*random.uniform(.45,1.5)
                if d<230 and random.random()<.28 and shot=='A':h*=1.55
                X,Y=x0+a*12.4,y0+b*12.4
                if shot=='A':
                    if near<200:h=min(h,70)*random.uniform(.8,1.25)
                    if abs(X)<40 and Y<-10:h=min(h,34)
                    if Y<-60:continue
                if shot=='A':place(X,Y,w,dd,h)
                else:building(X,Y,w,dd,h)
def cone(g,x,y,z,rad,hh,c,n=14):
    for i in range(n):
        a,b=2*math.pi*i/n,2*math.pi*(i+1)/n;t=(x,y,z+hh)
        G[g].quad([(x+rad*math.cos(a),y+rad*math.sin(a),z),(x+rad*math.cos(b),y+rad*math.sin(b),z),t,t],[(0,0)]*4,c,(0,0,1))
def cyl(g,x,y,z,rad,hh,c,n=14):
    for i in range(n):
        a,b=2*math.pi*i/n,2*math.pi*(i+1)/n;p=lambda q,zz:(x+rad*math.cos(q),y+rad*math.sin(q),zz)
        G[g].quad([p(a,z),p(b,z),p(b,z+hh),p(a,z+hh)],[(0,0)]*4,tuple(v*(1 if i%2 else .8) for v in c),(0,0,1))
def disc(g,x,y,z,rad,col,n=24,ty=2):
    for i in range(n):
        a,b=2*math.pi*i/n,2*math.pi*(i+1)/n;o=(x,y,z)
        G[g].quad([(x+rad*math.cos(a),y,z+rad*math.sin(a)),(x+rad*math.cos(b),y,z+rad*math.sin(b)),o,o],[(0,0)]*4,col,(0,0,ty))
def dome(g,x,y,z,rad,col,n=22,m=7):
    for j in range(m):
        t0,t1=j/m*math.pi/2,(j+1)/m*math.pi/2
        for i in range(n):
            a,b=2*math.pi*i/n,2*math.pi*(i+1)/n
            p=lambda q,t:(x+rad*math.cos(t)*math.cos(q),y+rad*math.cos(t)*math.sin(q),z+rad*math.sin(t)*1.12)
            G[g].quad([p(a,t0),p(b,t0),p(b,t1),p(a,t1)],[(0,0)]*4,tuple(v*(1.25 if i%4==0 else 1) for v in col),(0,0,1))
def glow(c,k):return tuple(v*k for v in hx(c))
def clocktower(x,y):
    g=grp(x,y);M_=G[g];brick=hx('#d8704a');stone=hx('#f2c99a')
    M_.box(x,y,0,26,26,26,stone,cell=(4.4,6),lit=.8);M_.box(x,y,26,28,28,2,brick,ty=1)
    M_.box(x,y,28,17,17,72,brick,cell=(5.6,7),lit=.45)
    for a in(-1,1):
        for b in(-1,1):M_.box(x+a*8.6,y+b*8.6,28,2.2,2.2,74,stone,ty=1)
    for z in(52,76,100):M_.box(x,y,z,20,20,1.4,stone,ty=1);M_.box(x,y-10.1,z+.2,20,.2,.7,hx('#ffd27a'),ty=2)
    M_.box(x,y,101,22,22,23,stone,ty=1,roof=stone);M_.box(x,y,124,25,25,2,brick,ty=1)
    fy=y-11.25;disc(g,x,fy,112.5,9.6,hx('#3a1c3c'),ty=1);disc(g,x,fy-.15,112.5,8.4,glow('#fff0c8',.42))
    for k in range(12):
        a=k*math.pi/6;M_.box(x+6.9*math.sin(a),fy-.3,112.5+6.9*math.cos(a)-.45,.7,.15,.9,hx('#2a1030'),ty=1)
    M_.box(x,fy-.45,112.3,.8,.15,6.2,hx('#2a1030'),ty=1);M_.box(x+2.2,fy-.45,112.2,4.4,.15,.9,hx('#2a1030'),ty=1)
    for a in(-1,1):
        for b in(-1,1):M_.box(x+a*10.6,y+b*10.6,126,2,2,7,stone,ty=1);cone(g,x+a*10.6,y+b*10.6,133,1.8,4,hx('#22a8a0'),4)
    cone(g,x,y,126,15,26,hx('#1f9c9a'),4);M_.box(x,y,152,.5,.5,9,hx('#2a1030'),ty=1);M_.box(x,y,161,1.4,1.4,1.4,hx('#ffd23f'),ty=2)
def library(x,y):
    g=grp(x,y);M_=G[g];stone=hx('#f0c4b4');dk=hx('#b86a8a')
    M_.box(x,y,0,34,30,40,stone,cell=(4,13),lit=.9)
    for k in range(9):cyl(g,x-16+k*4,y-16.4,4,.85,32,hx('#ffe0c8'),10)
    M_.box(x,y-16,36,36,3.4,3,stone,ty=1);M_.box(x,y-16,0,37,5,4,dk,ty=1);M_.box(x,y,40,37,33,3,dk,ty=1)
    M_.box(x,y-17.8,37.2,34,.2,.8,hx('#ffd27a'),ty=2)
    cyl(g,x,y,43,13.5,13,stone,20)
    for i in range(14):
        a=2*math.pi*i/14;M_.box(x+13.6*math.cos(a),y+13.6*math.sin(a),45.5,2,2,7.5,glow('#ffc966',.5),rot=a,ty=2)
    cyl(g,x,y,56,14.6,2,dk,20);dome(g,x,y,58,14,hx('#22c1b0'))
    cyl(g,x,y,73,3.4,5,stone,10);M_.box(x,y-3.5,74,2.2,.2,3,glow('#ffe9a8',.8),ty=2);dome(g,x,y,78,3.6,hx('#ffb340'),10,4);M_.box(x,y,82,.4,.4,8,hx('#2a1030'),ty=1)
def hospital(x,y):
    g=grp(x,y);M_=G[g];wall=hx('#cfe0ff');trim=hx('#2f6fd0')
    M_.box(x,y,0,22,22,80,wall,cell=(3.2,4.4),lit=.75)
    for s_ in(-1,1):
        M_.box(x+s_*18,y+3,0,14,18,50,wall,cell=(3.2,4.4),lit=.7);M_.box(x+s_*18,y+3,50,15,19,1.5,trim,ty=1)
    M_.box(x,y,80,24,24,2,trim,ty=1)
    M_.box(x,y-11.4,64,14,.5,14,hx('#1550c8'),ty=2)
    for dx_ in(-2.8,2.8):M_.box(x+dx_,y-11.8,66,2.2,.2,10,glow('#ffffff',.8),ty=2)
    M_.box(x,y-11.8,69.9,8,.2,2.2,glow('#ffffff',.8),ty=2)
    cyl(g,x,y,82,9,1.2,hx('#3a4a8c'),20)
    for i in range(16):
        a=2*math.pi*i/16;M_.box(x+8.4*math.cos(a),y+8.4*math.sin(a),83.2,.7,.7,.5,hx('#35d6ff'),ty=2)
    M_.box(x,y-13,6,14,5,1.2,trim,ty=1);M_.box(x,y-11.6,0,9,.3,6,glow('#d8fbff',.7),ty=2)
def strip(x,y,z,wd,h,c,k=.42):G[1].box(x,y,z,wd,.4,h,glow(c,k),ty=2)
def tw_surgery(x,top):                       # stepped spire with a needle and red blades
    M_=G[1];c=hx('#b8283c');dk=hx('#5c1430');Y=310;h=top-34
    z=0
    for wd,f in((34,.5),(26,.3),(18,.2)):
        M_.box(x,Y,z,wd,wd,h*f,c,cell=(4.5,6),lit=.3);M_.box(x,Y,z+h*f-1.5,wd+2.5,wd+2.5,2,hx('#ff8a78'),ty=1)
        for a in(-1,1):strip(x+a*wd*.34,Y-wd/2-.4,z+4,1.5,h*f-10,'#ff3a4a')
        z+=h*f
    cone(1,x,Y,z,9,24,dk,4);M_.box(x,Y,z+20,1,1,14,hx('#2a1030'),ty=1);M_.box(x,Y,z+33,2.4,2.4,2.4,glow('#ff3040',1),ty=2)
    for a in(-1,1):M_.box(x+a*19,Y,0,4,8,h*.56,dk,ty=1);cone(1,x+a*19,Y,h*.56,3.6,20,c,4);strip(x+a*19,Y-4.4,h*.2,.9,h*.33,'#ff3a4a')
def tw_child(x,top):                         # round tower, balcony rings and a soft dome
    M_=G[1];c=hx('#14a89a');Y=310;h=top-26
    cyl(1,x,Y,0,16,h,c,20)
    z=22
    while z<h-6:
        cyl(1,x,Y,z,18.5,1.8,hx('#aef2e4'),20)
        for i in range(12):
            a=math.pi+math.pi*(i+.5)/12;M_.box(x+16.4*math.cos(a),Y+16.4*math.sin(a),z+6,2.4,.5,6,glow(['#ffe9a8','#8ff0ff','#ffd23f'][(i+int(z))%3],.36),rot=a+math.pi/2,ty=2)
        z+=19
    cyl(1,x,Y,h,19,3,hx('#aef2e4'),20);dome(1,x,Y,h+3,14,hx('#2fe0c8'));cyl(1,x,Y,h+18,2.4,5,hx('#aef2e4'),10);M_.box(x,Y,h+23,2.6,2.6,2.6,glow('#8ffff0',1),ty=2)
def tw_medicine(x,top):                      # tall slab, ring window and twin antennae
    M_=G[1];c=hx('#2348b8');Y=310;h=top-20
    M_.box(x,Y,0,30,22,h,c,cell=(3.6,5),lit=.34)
    for a in(-1,1):M_.box(x+a*17,Y,0,4,24,h+8,hx('#16306e'),ty=1);strip(x+a*17,Y-12.4,8,1.2,h-4,'#35e0c2');M_.box(x+a*12,Y,h+6,.8,.8,22,hx('#16306e'),ty=1);M_.box(x+a*12,Y,h+28,2,2,2,glow('#35e0c2',1),ty=2)
    M_.box(x,Y,h,38,26,4,hx('#16306e'),ty=1)
    fy=Y-11.6;disc(1,x,fy,h-20,13,glow('#35e0c2',.5),32);disc(1,x,fy-.3,h-20,10.4,hx('#0b1a4a'),32,ty=1)
    disc(1,x-.5,fy-.6,h-20,7.8,glow('#d8fff4',.6),40)                      # crescent
    disc(1,x+2.3,fy-.9,h-18.8,6.5,hx('#0b1a4a'),40,ty=1)
def tw_women(x,top):                         # tapering drums with a petal crown
    M_=G[1];c=hx('#a82f9a');Y=310;h=top-30;z=0
    for rad,f in((17,.42),(14,.33),(11,.25)):
        cyl(1,x,Y,z,rad,h*f,c,18);cyl(1,x,Y,z+h*f-2,rad+2.2,2.4,hx('#ffb8e0'),18)
        for i in range(7):
            a=math.pi+math.pi*(i+.5)/7;M_.box(x+(rad+.2)*math.cos(a),Y+(rad+.2)*math.sin(a),z+5,1.1,.5,h*f-12,glow('#ff6ad0',.34),rot=a+math.pi/2,ty=2)
        z+=h*f
    for i in range(8):
        a=2*math.pi*i/8;cone(1,x+10*math.cos(a),Y+10*math.sin(a),z,3.6,17,hx('#e65ac0'),5)
    cone(1,x,Y,z,5,30,hx('#7a2070'),8);M_.box(x,Y,z+29,2.2,2.2,2.2,glow('#ff9ae0',1),ty=2)
if CAM=='D':
    for f_,(tx,top) in zip((tw_surgery,tw_child,tw_medicine,tw_women),TW):f_(tx,top)
if shot=='A' and CAM!='D':
    clocktower(-90,220);library(34,210);hospital(86,190)
    for X,Y,h,c in((-62,24,176,'#5a2fb8'),(84,58,150,'#c23a93')):
        for w,z,hh in((30,0,h*.72),(23,h*.72,h*.2),(15,h*.92,h*.1)):G[0].box(X,Y,z,w,w,hh,hx(c),cell=(2.6,3.6),lit=.34);G[0].box(X,Y,z+hh-1,w+1,w+1,1.5,hx('#ff8fc4'),ty=1)
        clutter(0,X,Y,h*1.02,14,14,True)
    bill(0,-45.5,24,113 if CAM=='C' else 92,22,34,math.pi/2,0);bill(0,67.5,58,84,20,30,-math.pi/2,7)
# streets
gr=M();gr.quad([(-1600,-400,0),(1600,-400,0),(1600,2400,0),(-1600,2400,0)],[(0,0)]*4,hx('#241a4c'),(0,0,1))
def road_x(x,w,main):
    y=-300
    while y<2150:
        g=gr
        for s_ in(-1,1):
            if random.random()<(.8 if main else .4):
                lane=random.choice([.2,.62]) if main else .22;X=x+s_*w*lane*.5+0;c=hx(random.choice(['#ffb800','#ffb800','#d8d8f0','#3a3ab0','#c02850','#1f1f3a']))
                yy=y+random.uniform(-3,3);g.box(X,yy,.4,2,4.6,1,c,ty=1);g.box(X,yy-.2,1.4,1.7,2.4,.8,hx('#151530'),ty=1)
                f=-1 if s_<0 else 1
                for q in(-.6,.6):
                    g.box(X+q,yy+2.4*(-f if f>0 else 1)*1,.7,.5,.2,.45,hx('#ff1f30'),ty=2);g.box(X+q,yy-2.4*(-f if f>0 else 1),.7,.5,.2,.45,hx('#fff2c0'),ty=2)
        if int(y/9)%4==0:
            for s_ in(-1,1):g.box(x+s_*w*.47,y,0,.3,.3,8,hx('#2a2140'),ty=1);g.box(x+s_*w*.42,y,7.8,1.8,.7,.3,hx('#ffb35a'),ty=2)
        if main:g.box(x,y,.02,.4,4,.05,hx('#ffe08a'),ty=1)
        y+=9
road_x(0,AV,True)
for k in range(1,8):
    for s_ in(-1,1):road_x(s_*(AV/2+k*B-7),13,False)
for iy in range(-4,34):
    y=iy*B+B/2;x=-600
    gr.box(0,y,.03,AV,3,.04,hx('#c9c4e8'),ty=1)
    while x<600:
        if random.random()<.5:
            c=hx(random.choice(['#ffb800','#d8d8f0','#c02850']));gr.box(x,y+random.choice([-3,3]),.4,4.6,2,1.5,c,ty=1);gr.box(x+2.4,y,.7,.2,2,.4,hx('#ff1f30'),ty=2);gr.box(x-2.4,y,.7,.2,2,.4,hx('#fff2c0'),ty=2)
        x+=11
# metro
if shot=='A':
    ym=2*B+B/2
    G[0].box(0,ym,24,1500,9,2.2,hx('#4a3a8c'),ty=1);G[0].box(0,ym-4.6,26,1500,.4,1.3,hx('#ff8fc4'),ty=1)
    for x in range(-700,701,28):G[0].box(x+14,ym,0,2.4,3,24,hx('#3a2f70'),ty=1)
    for k in range(7):G[0].box(-112+k*21,ym,26.4,20,3.4,4.4,hx('#f2f0ff'),cell=(2.2,4.4),lit=1);G[0].box(-112+k*21,ym-1.75,27,20,.1,.6,hx('#e02b3c'),ty=2)
if CAM in('C','D'):
    F_=G[3];dk=hx('#2a1550');ed=hx('#8a3a86')
    F_.box(-6,-55,100,60,8,26.0,dk,ty=1);F_.box(-6,-55,126.0,60.5,8.6,.4,ed,ty=1)
    for X,W_,H_ in((3,2.2,.9),):F_.box(X,-53,126.4,W_,2,H_,hx('#43286a'),ty=1)
    cyl(3,5.2,-53,126.4,.4,2.0,hx('#9a90c0'));cone(3,5.2,-53,128.4,.7,.45,hx('#6b5f96'))
    F_.box(-17.5,-52,126.4,.14,.14,9,hx('#160c30'),ty=1)
    for k in range(3):F_.box(-17.5,-52,134.9-k*.9,1.9-k*.4,.08,.08,hx('#160c30'),ty=1)
elif shot=='A':
    F_=G[3];dk=hx('#2a1550');ed=hx('#8a3a86')
    for X,W_,top in((-27,14,126.2),(-12,16,124.8),(5,18,123.6),(23,18,125.6)):
        F_.box(X,-44,60,W_,5,top-60,dk,ty=1);F_.box(X,-44,top,W_+.5,5.6,.45,ed,ty=1)
    # water tower
    HERO='--hero' in sys.argv
    tx,ty_=-9.0,-41
    if not HERO:
        for a,b in((-1,-1),(1,-1),(1,1),(-1,1)):F_.box(tx+a*1.3,ty_+b*1.3,126,.3,.3,3.6,hx('#1b0e36'),ty=1)
        cyl(3,tx,ty_,129.6,2.1,3.4,hx('#b0502f'));cone(3,tx,ty_,133,2.45,1.7,hx('#6a2a3a'))
        for zz in(130.2,131.4,132.6):cyl(3,tx,ty_,zz,2.16,.16,hx('#2b1230'))
    # vents, antenna, laundry line, dish
    F_.box(10,-43,124.0,2.6,2.2,1.5,hx('#8f86b8'),ty=1);F_.box(10,-44.2,124.3,1.8,.15,.9,hx('#2b1f4a'),ty=1)
    cyl(3,14,-43,124.2,.45,2.2,hx('#9a90c0'));cone(3,14,-43,126.4,.8,.5,hx('#6b5f96'))
    for X,H_ in((19,9.5),(21,6.5)):
        F_.box(X,-42,127,.14,.14,H_,hx('#160c30'),ty=1)
        for k in range(3):F_.box(X,-42,127+H_-.5-k*.9,1.9-k*.4,.08,.08,hx('#160c30'),ty=1)
    F_.box(19,-42,136.6,.3,.3,.3,hx('#ff3040'),ty=2)
    for X in(-3,7):F_.box(X,-43,125.6,.12,.12,3.4,hx('#160c30'),ty=1)
    F_.box(2,-43,128.75,10,.04,.04,hx('#160c30'),ty=1)
    for X,cc,hh in((-1.6,'#35d6ff',1.3),(.2,'#ff3d9a',1.0),(2.4,'#f4eefe',1.5),(4.6,'#ffd23f',1.1)):F_.box(X,-43,128.72-hh,1.25,.05,hh,hx(cc),rot=random.uniform(-.1,.1),ty=1)
obs={k:G[k].obj(f'g{k}',mt) for k in G if G[k].v};go=gr.obj('ground',mt)
L=int(layer)
if L>=0:
    for k,o in obs.items():o.visible_camera=(k==L)
    for g,o in PO:o.visible_camera=(g==L)
    go.visible_camera=(L==2)
# light
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;t=w.node_tree;bg=t.nodes['Background'];tc=t.nodes.new('ShaderNodeTexCoord');sx=t.nodes.new('ShaderNodeSeparateXYZ');t.links.new(tc.outputs['Generated'],sx.inputs[0]);r=t.nodes.new('ShaderNodeValToRGB');t.links.new(sx.outputs[2],r.inputs[0]);e=r.color_ramp.elements
if CAM=='D':
    e[0].color=(*hx('#3a2a9a'),1)
e[0].position=0
if CAM!='D':e[0].color=(*hx('#ff8a78'),1)
e[1].position=.75;e[1].color=(*hx('#2f2aa0'),1);q=e.new(.22);q.color=(*hx('#d04fc0'),1)
if CAM=='D':e[2].color=(*hx('#05031c'),1);q.color=(*hx('#26207a'),1)
t.links.new(r.outputs[0],bg.inputs[0]);bg.inputs[1].default_value={'A':.75,'B':.4}[shot]
sun=bpy.data.lights.new('s','SUN');sun.energy={'A':4.2,'B':.9}[shot];sun.angle=.03;sun.color=hx('#ffa25e');so=bpy.data.objects.new('s',sun);so.rotation_euler=Euler((math.radians(-79),0,math.radians(-38)));S.collection.objects.link(so)
s2_=bpy.data.lights.new('r','SUN');s2_.energy={'A':1.7,'B':.6}[shot];s2_.angle=.05;s2_.color=hx('#22d8ff');o2=bpy.data.objects.new('r',s2_);o2.rotation_euler=Euler((math.radians(66),0,math.radians(-62)));S.collection.objects.link(o2)
if CAM=='D':sun.energy=1.7;sun.color=hx('#7fb0ff');s2_.energy=1.8;s2_.color=hx('#ff4fb0')
cd=bpy.data.cameras.new('c');cd.lens=cam[2];cd.clip_end=5000;cd.shift_y=.1 if CAM in('C','D') else 0;co=bpy.data.objects.new('c',cd);co.location=cam[0];co.rotation_euler=Euler(cam[1]);S.collection.objects.link(co);S.camera=co
R=S.render;R.resolution_x,R.resolution_y=int(2000*scale),int((1125 if shot=='A' else 1125)*scale);R.film_transparent=True
S.view_settings.view_transform='Standard'
vl=S.view_layers[0];vl.use_pass_z=True;vl.use_pass_normal=True
R.image_settings.media_type='MULTI_LAYER_IMAGE' if hasattr(R.image_settings,'media_type') else None
R.image_settings.file_format='OPEN_EXR_MULTILAYER';R.image_settings.color_depth='16'
R.filepath=f'{__import__("os").getcwd()}/{CAM}{layer}.exr'
bpy.ops.render.render(write_still=True);print('done',sum(len(g.f) for g in G.values())+len(gr.f))
