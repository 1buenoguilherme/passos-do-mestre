# Prepara as texturas: converte as do Poly Haven (CC0), desenha o atlas de folhas e a normal da água, e o céu em JPEG.
import numpy as np,sys,os
from PIL import Image,ImageDraw,ImageFilter
SRC,SKY,OUT=sys.argv[1:4];os.makedirs(OUT,exist_ok=True);rng=np.random.default_rng(5)
T={'pedra_calcaria':'stone_wall','pedra_amarela':'yellow_stone_wall','basalto':'rock_wall_13','cantaria':'white_sandstone_blocks_02','reboco':'withered_grass','trilha':'rocky_trail','relva':'leafy_grass','campo':'grass_path_2','areia':'coast_sand_01','rocha':'rock_boulder_dry','tabuas':'old_planks_02','madeira':'rough_wood','casca_palmeira':'palm_tree_bark','casca':'bark_willow','palha':'reed_roof_03','linho':'rough_linen','lajes':'monastery_stone_floor'}
NORM={'pedra_calcaria','pedra_amarela','basalto','cantaria','trilha','rocha','madeira','casca','linho','casca_palmeira','reboco'}
for n,s in T.items():
    if n!='linho':Image.open(f'{SRC}/{s}_albedo.png').convert('RGB').point(lambda v,g={'tabuas':1.75,'madeira':1.9,'casca':1.35,'casca_palmeira':1.15}.get(n,1):min(255,int(v*g))).resize((256,512) if 'palmeira' in n else (512,512),Image.LANCZOS).save(f'{OUT}/{n}.webp',quality=80)
    if n in NORM:Image.open(f'{SRC}/{s}_normal.png').convert('RGB').resize((256,256) if n in('linho','casca','casca_palmeira','madeira','reboco') else (512,512),Image.LANCZOS).save(f'{OUT}/{n}_n.webp',quality=78)
# céu
def hdr(p):
    b=open(p,'rb').read();i=b.index(b'\n\n')+2;j=b.index(b'\n',i);h,w=int(b[i:j].split()[1]),int(b[i:j].split()[3]);d=np.frombuffer(b,'u1',offset=j+1);o=0;im=np.zeros((h,w,4),'u1')
    for y in range(h):
        o+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[o]);o+=1
                if n>128:im[y,x:x+n-128,c]=d[o];o+=1;x+=n-128
                else:im[y,x:x+n,c]=d[o:o+n];o+=n;x+=n
    return im[...,:3]*np.exp2(im[...,3:].astype(float)-136)
for n in('06',):
    a=hdr(f'{SKY}/kloppenheim_{n}_puresky.hdr');l=a.mean(-1);s=np.unravel_index(np.argmax(l),l.shape);print(n,'sol linha',s[0]/l.shape[0]*180,'coluna',s[1]/l.shape[1]*360,'med',np.median(a[:512].reshape(-1,3),0),'horizonte',a[500:512].mean((0,1)),'chão',a[700:].mean((0,1)))
    e=.55/np.percentile(a[:500],60);x=a*e*.8;L=x.mean(-1,keepdims=True);N_=L*(1+L/90)/(1+L*.82);c=x/np.maximum(L,1e-6);x=N_*(1+(c-1)*1.12)*np.array([1.03,1.,.965]);x=x*1.04;ang=(np.arange(1024)+.5)/1024*180;k=np.clip((ang-74)/15,0,1)**1.4;nev=np.array([.60,.62,.60]);x=x*(1-k[:,None,None]*.92)+nev*k[:,None,None]*.92;m=ang>91;q=np.clip((ang-91)/14,0,1)[:,None,None];x=np.where(m[:,None,None],nev*(1-q)+np.array([.34,.27,.18])*q,x);Image.fromarray((np.clip(x,0,1)**(1/2.2)*255).astype('u1')).save(f'{OUT}/ceu_{n}.jpg',quality=86)
# água: soma de ondas periódicas
N=256;y,x=np.mgrid[0:N,0:N]/N*2*np.pi;h=np.zeros((N,N))
for _ in range(70):
    k=rng.integers(-11,12,2);m=np.hypot(*k)
    if m<1:continue
    h+=np.sin(k[0]*x+k[1]*y+rng.uniform(0,6.28))/m**1.15
gx=(np.roll(h,-1,1)-np.roll(h,1,1));gy=(np.roll(h,-1,0)-np.roll(h,1,0));n=np.dstack([-gx*2.2,gy*2.2,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);Image.fromarray(((n*.5+.5)*255).astype('u1')).save(f'{OUT}/agua_n.webp',quality=88)
# folhas
Z=4
class Fol:
    def __init__(s,w,h):s.w,s.h=w,h;s.im=Image.new('RGBA',(w*Z//2,h*Z//2));s.d=ImageDraw.Draw(s.im)
    def leaf(s,x,y,a,L,W,c,ner=1):
        k=Z/2;t=np.linspace(0,1,12);prof=np.sin(np.pi*t**.8)*W/2;ca,sa=np.cos(a),np.sin(a);bend=rng.uniform(-.25,.25)*L*t**2
        P=lambda o:[((x+t_*L*ca-(o_+b)*sa)*k,(y+t_*L*sa+(o_+b)*ca)*k) for t_,o_,b in zip(t,o,bend)]
        up,dn,md=P(prof),P(-prof),P(prof*0);c=np.array(c)
        s.d.polygon(up+md[::-1],fill=tuple((c*1.12).clip(0,255).astype(int))+(255,));s.d.polygon(dn+md[::-1],fill=tuple((c*.84).astype(int))+(255,))
        if ner:s.d.line(md,fill=tuple((c*1.3).clip(0,255).astype(int))+(255,),width=1)
    def twig(s,p,c,w):s.d.line([(a*Z/2,b*Z/2) for a,b in p],fill=c+(255,),width=int(w*Z/2))
    def fim(s):
        im=s.im.resize((s.w,s.h),Image.LANCZOS);a=np.array(im).astype(float);m=a[...,3]>60;med=a[...,:3][m].mean(0);bl=np.asarray(Image.fromarray(a.astype('u1')).filter(ImageFilter.GaussianBlur(5))).astype(float);al=bl[...,3:]/255;cor=np.where(al>.02,bl[...,:3]/np.maximum(al,.02),med);a[...,:3]=np.where(m[...,None],a[...,:3],cor.clip(0,255));return Image.fromarray(a.astype('u1'),'RGBA')
def cor(base,v=18):return np.clip(np.array(base)+rng.normal(0,v,1)+rng.normal(0,v*.35,3),8,250)
def ramo(f,base,L,W,n,cx,cy,R,passo,tw=(92,76,58)):
    for _ in range(n):
        a=rng.uniform(0,6.28);r0=rng.uniform(0,R*.35);x,y=cx+r0*np.cos(a),cy+r0*np.sin(a);a+=rng.normal(0,.5);P=[(x,y)];LL=rng.uniform(.5,1)*R
        for i in range(int(LL/passo)):
            a+=rng.normal(0,.13);x+=passo*np.cos(a);y+=passo*np.sin(a)
            if np.hypot(x-cx,y-cy)>R*.92:break
            P.append((x,y))
        if len(P)<2:continue
        f.twig(P,tw,1.6);sh=rng.uniform(.62,1.12)
        for i,(x,y) in enumerate(P[1:]):
            for s in(-1,1):f.leaf(x,y,a+s*rng.uniform(.5,1.05),L*rng.uniform(.7,1.1),W*rng.uniform(.8,1.15),cor(base)*sh)
        f.leaf(*P[-1],a,L,W,cor(base)*sh)
A=Image.new('RGBA',(1024,1024))
f=Fol(512,512);ramo(f,(112,124,88),44,9,95,256,256,250,13);A.paste(f.fim(),(0,0))
f=Fol(512,512);ramo(f,(70,98,44),52,36,52,256,256,245,25);A.paste(f.fim(),(512,0))
f=Fol(512,256);f.twig([(4,128),(508,128)],(150,140,90),5)
for i in range(74):
    t=i/73;x=20+t*485;LL=118*np.sin(np.pi*min(1,.16+t*.86))**.6
    for s in(-1,1):f.leaf(x,128,s*(1.12-.62*t)+rng.normal(0,.05),LL*rng.uniform(.88,1.05),7.5,cor((98,118,62),12)*rng.uniform(.75,1.1))
A.paste(f.fim(),(0,512))
def tufo(base,base2,n,hm,W,esp=0):
    f=Fol(256,256)
    for i in range(n):
        x=128+rng.normal(0,34);a=-1.57+(x-128)/150+rng.normal(0,.16);LL=hm*rng.uniform(.5,1);t=rng.random();f.leaf(x,254,a,LL,W,cor(np.array(base)*(1-t)+np.array(base2)*t,12)*rng.uniform(.65,1.08),0)
        if esp:
            ex,ey=x+LL*np.cos(a),254+LL*np.sin(a)
            for j in range(9):
                for s in(-1,1):f.leaf(ex-np.cos(a)*j*5,ey-np.sin(a)*j*5,a+s*.45,13,5,cor((206,170,98),10)*rng.uniform(.8,1.08),0)
                f.leaf(ex-np.cos(a)*j*5,ey-np.sin(a)*j*5,a+rng.normal(0,.25),34,1.3,(214,184,120),0)
    return f
A.paste(tufo((112,122,58),(172,156,98),95,215,7).fim(),(512,512));A.paste(tufo((190,162,92),(168,142,78),42,215,5,1).fim(),(768,512))
f=Fol(256,256)
for i in range(900):
    y=rng.uniform(6,250);x=128+rng.normal(0,52);f.leaf(x,y,-1.57+rng.normal(0,.5),22,5,cor((58,80,46),12)*rng.uniform(.5,1.15),0)
A.paste(f.fim(),(0,768))
def flor(cs,mi):
    f=tufo((96,116,54),(120,132,70),45,120,6)
    for i in range(13):
        x=rng.uniform(40,216);y=rng.uniform(70,170);f.twig([(128+(x-128)*.6,252),(x,y)],(92,110,56),1.6)
        for p in range(6):f.leaf(x,y,p*1.047+rng.normal(0,.1),15,12,cor(cs[i%len(cs)],9),0)
        f.d.ellipse([(x-4)*2,(y-4)*2,(x+4)*2,(y+4)*2],fill=mi+(255,))
    return f.fim()
A.paste(flor([(196,34,30),(176,26,34)],(30,20,26)),(256,768));A.paste(flor([(238,232,216),(232,196,70)],(206,160,40)),(512,768))
f=tufo((120,130,72),(166,150,96),34,250,11);A.paste(f.fim(),(768,768))
A.save(f'{OUT}/folhas.webp',quality=88)
# rede de pesca
r=Image.new('RGBA',(256,256),(96,80,58,0));d=ImageDraw.Draw(r)
for i in range(-256,512,16):
    d.line([(i,0),(i+256,256)],fill=(112,94,66,255),width=2);d.line([(i+256,0),(i,256)],fill=(104,86,60,255),width=2)
r.save(f'{OUT}/rede.webp',quality=90)
