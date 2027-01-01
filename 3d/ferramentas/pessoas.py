# Gera as pessoas do jogo: corpo MakeHuman (CC0) + túnica, manto, véu, barba, mechas e sandálias modelados aqui em grades regulares,
# com pregas calculadas. O ajuste do pano às pernas e aos braços é feito no jogo (js/pessoas.js).
# uso: python3 pessoas.py NOME SAIDA   (HUMANGEN aponta para a pasta data do HumanGenWeb)
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from humano import *
import bpy,bmesh
from mathutils.kdtree import KDTree
from mathutils import noise as N,Vector
from PIL import Image,ImageDraw,ImageFilter
NOME=sys.argv[1];OUT=sys.argv[2];rng=np.random.default_rng(len(NOME)*7+ord(NOME[0]))
Y=dict(cupsize=.5,firmness=.5)
ME=dict(caucasian=.62,african=.23,asian=.15)
nariz={'nose-hump-decr-incr':.45,'nose-scale-vert-decr-incr':.25}
PES={
 'jesus':dict(m=dict(gender=1,age=.56,muscle=.55,weight=.4,height=.56,proportions=.7),det={**nariz,'head-oval':.5},hair='long01',barba=.02,skin='young_caucasian_male',tom=(.76,.59,.45),hc=(.26,.17,.12),hem=.2,manto=1,borla=1),
 'homem':dict(m=dict(gender=1,age=.58,muscle=.6,weight=.45,height=.45,proportions=.55),det={**nariz,'head-square':.5,'nose-scale-horiz-decr-incr':.3},hair='short04',barba=.014,skin='middleage_caucasian_male',tom=(.72,.55,.41),hc=(.12,.09,.075),hem=.3,manto=1,borla=1),
 'velho':dict(m=dict(gender=1,age=.8,muscle=.4,weight=.52,height=.42,proportions=.45),det={**nariz,'head-rectangular':.5},hair='short02',barba=.032,skin='old_caucasian_male',tom=(.78,.6,.46),hc=(.56,.53,.49),hem=.18,manto=1,borla=1),
 'jovem':dict(m=dict(gender=1,age=.48,muscle=.55,weight=.4,height=.48,proportions=.6),det={'nose-hump-decr-incr':.3,'head-triangular':.4},hair='afro01',barba=0,skin='young_caucasian_male',tom=(.68,.5,.37),hc=(.13,.09,.07),hem=.38,manto=0),
 'zaqueu':dict(m=dict(gender=1,age=.62,muscle=.35,weight=.72,height=.18,proportions=.35),det={'nose-scale-horiz-decr-incr':.5,'head-round':.6},hair='short01',barba=.012,skin='middleage_caucasian_male',tom=(.8,.62,.48),hc=(.16,.11,.09),hem=.17,manto=1),
 'mulher':dict(m=dict(gender=0,age=.55,muscle=.45,weight=.48,height=.42,proportions=.6),det={'nose-hump-decr-incr':.3,'head-oval':.4},hair='long01',barba=0,skin='young_caucasian_female',tom=(.76,.58,.44),hc=(.16,.1,.08),hem=.1,manto=0,veu=1),
 'senhora':dict(m=dict(gender=0,age=.72,muscle=.4,weight=.56,height=.38,proportions=.45),det={'nose-hump-decr-incr':.45,'head-round':.3},hair='long01',barba=0,skin='middleage_caucasian_female',tom=(.76,.59,.45),hc=(.2,.14,.11),hem=.1,manto=0,veu=1),
 'menino':dict(m=dict(gender=.9,age=.27,muscle=.5,weight=.45,height=.5,proportions=.5),det={},hair='short04',barba=0,skin='young_caucasian_male',tom=(.74,.56,.42),hc=(.14,.1,.08),hem=.34,manto=0),
}
C=PES[NOME];C.setdefault('sob',dict(jesus='eyebrow001',homem='eyebrow012',velho='eyebrow009',jovem='eyebrow012',zaqueu='eyebrow004',menino='eyebrow004').get(NOME,'eyebrow001'));C['det'].update({'mouth-angles-down-up':.25});bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
parts,bones,hier=human({**C['m'],**Y,**ME},C['det'],arm=6,assets=[('olhos',''),('hair',C['hair']),('eyebrows',C['sob']),('eyelashes','eyelashes02')])
c=parts['corpo'];P=c['P'];W=c['W'];used=np.unique(RV);SOLA=.012
for p in parts.values():p['P'][:,1]+=SOLA
for b in bones.values():b[1]+=SOLA
B=bones;K={n:i for i,n in enumerate(KEEP)}
armw=sum(W[:,K[n]] for n in KEEP if 'arm' in n or 'hand' in n);headw=W[:,K['head']]+W[:,K['neck_01']]
body=np.zeros(NV,bool);body[used]=1
torso=P[body&(armw<.35)&(headw<.45)];ALT=P[body][:,1].max();S=ALT/1.72
up=lambda p:np.c_[p[:,0],-p[:,2],p[:,1]];dn=lambda p:np.c_[p[:,0],p[:,2],-p[:,1]]
def obj(n,V,F,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata(up(np.asarray(V,float)).tolist(),[],[list(map(int,f)) for f in F]);me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons));o=bpy.data.objects.new(n,me);sc.collection.objects.link(o);return o
def verts(o):
    a=np.zeros(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',a);return dn(a.reshape(-1,3))
def act(o):
    for x in bpy.context.selected_objects:x.select_set(False)
    o.select_set(True);bpy.context.view_layer.objects.active=o
from mathutils.bvhtree import BVHTree
from scipy.ndimage import gaussian_filter1d as gf,gaussian_filter as gf2
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
B=bones;HEM=C['hem']*S+SOLA;WA=B['spine_01'][1]+.03*S;SH=B['upperarm_l'][1];NK=B['neck_01'][1];NC=B['neck_01'];ph=rng.uniform(0,6.28,12)
E3=np.eye(23)
def grade(G_,fecha=False,topo=True):  # [linhas,colunas,3] -> faces; fecha: une a última coluna à primeira
    n,m=G_.shape[:2];F=[]
    for a in range(n-1):
        for i in range(m if fecha else m-1):F.append([a*m+i,(a+1)*m+i,(a+1)*m+(i+1)%m,a*m+(i+1)%m])
    return F
def bvh(Vx,F):return BVHTree.FromPolygons([Vector(v) for v in np.asarray(Vx,float)],[list(map(int,f)) for f in F])
def raio(bv,o,D,longe=True):  # distância da última superfície na direção; nan se não há
    r=np.full(len(D),np.nan)
    for i,d in enumerate(D):
        p=Vector(o);acc=0;d=Vector(d)
        while 1:
            h=bv.ray_cast(p,d,2)
            if h[0] is None:break
            acc+=h[3]+1e-4;p=h[0]+d*1e-4;r[i]=acc
            if not longe:break
    return r
def tapa(r,eixo_ciclico=True):  # preenche nan pela vizinhança
    m=np.isnan(r)
    if not m.any():return r
    w=(~m).astype(float);v=np.where(m,0,r)
    for s in(1.5,4,10):
        a=gf2(v,s,mode=('nearest','wrap'));b=gf2(w,s,mode=('nearest','wrap'));r=np.where(np.isnan(r)&(b>.02),a/np.maximum(b,1e-9),r)
    return np.where(np.isnan(r),np.nanmean(r),r)
def suporte(Pt,c,th,folga):
    q=Pt[:,[0,2]]-c;d=np.c_[np.sin(th),np.cos(th)];h=(q@d.T).max(0);D=np.cos(th[:,None]-th[None]);R=np.where(D>.1,(h[None]+folga)/np.maximum(D,.1),9).min(1);return R
prega=lambda x:(np.cos(x)+.32*np.cos(2*x+.6)+.12*np.cos(3*x))/1.25
def forro(a):a=a.copy();a[:,0]=a[:,-1]=a[-1]=0;return a  # a dobra da borda fica por dentro
G={};PX={};UVS={};PANO={};GRADES={}
def vestir(n,X,nome_parte,pesos_,pano,uv,fecha=False):  # X: [linhas,colunas,3]
    F=grade(X,fecha);o=obj(n,X.reshape(-1,3),F);G[n]=o;PX[n]=pesos_.reshape(-1,23);UVS[n]=uv.reshape(-1,2);PANO[n]=pano.reshape(-1,3);GRADES[n]=(X.shape[0],X.shape[1]);return o
def uvc(X,passo=1.):  # u ao redor em metros, v pela altura percorrida
    du=np.linalg.norm(np.diff(X,axis=1),axis=2);k=len(X)//2;u=np.r_[0,np.cumsum(du[k])];dv=np.linalg.norm(np.diff(X,axis=0),axis=2).mean(1);v=np.r_[0,np.cumsum(dv)]
    return np.stack(np.broadcast_arrays(u[None,:],-v[:,None]),-1)*passo
corpo_ok=body&(armw<.5);quad_torso=QUADS[((armw[RV[QUADS]]<.75)&(headw[RV[QUADS]]<.7)).all(1)];bt=bvh(P,RV[quad_torso])
# ---------- saia da túnica ----------
NT=80;TH=np.linspace(-np.pi,np.pi,NT+1);th=TH[:-1];ns=19
tt=np.linspace(0,1,ns)**.9;YS=WA-(WA-HEM)*tt;CZ=[];R=[]
for y in YS:
    near=torso[abs(torso[:,1]-y)<.035*S];cz=(near[:,2].max()+near[:,2].min())/2;CZ.append(cz);R.append(suporte(near,[0,cz],th,0))
cz0=CZ[0];CZ=gf(np.array(CZ),2,mode='nearest');CZ=CZ[0]+(CZ-CZ[0])*.6;R=np.array(R)
for k in range(1,ns):R[k]=np.maximum(R[k],R[k-1]-.004*S)   # o pano cai reto depois do quadril
R=gf2(R,(1.6,1.5),mode=('nearest','wrap'));fl=(np.interp(tt,[0,.25,1],[.014,.03,.052])+ (0 if C['m']['gender'] else .012)*tt)*S
def dobras(a,t,k,amp):  # pregas que nascem miúdas no cinto e se juntam para baixo
    w=a+.10*np.sin(2*a+ph[k])+.07*np.sin(3*a+ph[k+1]+t*1.1);n1,n2=(13,27);return amp*(ss(0,.45,t)*prega(n1*w+ph[k+2])*(.55+.45*np.sin(3*a+ph[k+3]))+.38*(1-ss(.1,.75,t))*prega(n2*w+ph[k+4]))
A_,T_=np.meshgrid(th,tt);FO=dobras(A_,T_,0,1);amp=np.interp(tt,[0,.1,.5,1],[.0035,.007,.013,.019])[:,None]*S
RR=R+fl[:,None]+FO*amp;yb=YS[:,None]+ss(.6,1,T_)*(.010*np.sin(2*A_+ph[5])+.006*FO)*S
X=np.stack([RR*np.sin(A_),yb,CZ[:,None]+RR*np.cos(A_)],-1)
dentro=X[-1:]*1.;dentro[...,0]-=np.sin(A_[-1:])*.007*S;dentro[...,2]-=np.cos(A_[-1:])*.007*S;dentro[...,1]+=.008*S;X=np.concatenate([X,dentro])
X=np.concatenate([X,X[:,:1]],1);f_=lambda a:np.concatenate([np.concatenate([a,a[-1:]]),np.concatenate([a,a[-1:]])[:,:1]],1)
Wp=np.tile(E3[K['pelvis']],(X.shape[0],X.shape[1],1));k_=np.clip(1-f_(T_)*6,0,1)[...,None]*.5;Wp=Wp*(1-k_)+E3[K['spine_01']]*k_
PN=np.stack([f_(FO)*.5+.5,f_(T_),np.full(X.shape[:2],1/10)],-1);uv=uvc(X);uv[...,0]=np.linspace(0,1.9*S,X.shape[1]);vestir('saia',X,0,Wp,PN,uv);SAIA=X[:-1]
# ---------- corpo da túnica ----------
nb=20;oc=np.array([0,WA+.52*(NK-WA),cz0*.5+NC[2]*.5]);czw=cz0
anel=np.stack([(R[0]+.012*S)*np.sin(th),np.full(NT,WA),cz0+(R[0]+.012*S)*np.cos(th)],-1)
fr=.5+.5*np.cos(th);gola=np.stack([.088*S*np.sin(th)*(1+.06*fr),NK+(.016-.058*fr**1.5)*S,NC[2]+.004*S+.078*S*np.cos(th)],-1)
d0=anel-oc;d1=gola-oc;e0=np.arctan2(d0[:,1],np.hypot(d0[:,0],d0[:,2]));e1=np.arctan2(d1[:,1],np.hypot(d1[:,0],d1[:,2]));a0=np.unwrap(np.arctan2(d0[:,0],d0[:,2]));a1=np.unwrap(np.arctan2(d1[:,0],d1[:,2]))
v_=np.linspace(0,1,nb);EL=e0+(e1-e0)*v_[:,None];AZ=a0+(a1-a0)*v_[:,None];DI=np.stack([np.cos(EL)*np.sin(AZ),np.sin(EL),np.cos(EL)*np.cos(AZ)],-1)
r=raio(bt,oc,DI.reshape(-1,3)).reshape(nb,NT);r[(abs((oc+DI*np.nan_to_num(r)[...,None])[...,0])>.235*S)]=np.nan;r=tapa(r)
rs=gf2(r,(1.6,2.2),mode=('nearest','wrap'));r=np.maximum(rs,r-.004*S);r=gf2(r,(.8,1),mode=('nearest','wrap'))
blusa=np.exp(-((v_-.1)/.085)**2)[:,None];FB=dobras(AZ,.15+0*AZ,6,1)*(1-ss(.12,.55,v_))[:,None]
peito=.5*np.sin(5*AZ+ph[6]+6*v_[:,None])*np.sin(np.pi*np.clip(v_[:,None]*1.2,0,1))
r=r+(.014+.026*blusa+.008*FB*np.clip(v_*9,0,1)[:,None]+.0035*peito+.006*np.sin(np.pi*v_)[:,None])*S
r[-1]-=.004*S
X=oc+DI*r[...,None];X[:,:,1]-=(.020*np.exp(-((v_-.09)/.07)**2))[:,None]*S;X[0]=anel-np.array([0,.012*S,0]);X[0][:,[0,2]]=(anel[:,[0,2]]-[0,cz0])*.97+[0,cz0]
# borda da gola dobrada para dentro
gd=X[-1]*1.;gd[:,1]-=.008*S;gd[:,[0,2]]=(gd[:,[0,2]]-NC[[0,2]])*.95+NC[[0,2]];X=np.concatenate([X,gd[None]]);X=np.concatenate([X,X[:,:1]],1)
BUSTO=X;PN=np.zeros(X.shape);PN[...,0]=.5;uv=uvc(X);uv[...,0]=np.linspace(0,1.9*S,X.shape[1])
# ---------- mangas ----------
nm,mv=15,20;MG=[];cuff={};EIXO={}
for s in 'lr':
    a,b,h=B['upperarm_'+s],B['lowerarm_'+s],B['hand_'+s];g=1 if s=='l' else -1;fim=C.get('manga',.56)
    pts=np.array([a+np.array([-.062*g,.012,-.002])*S,a+np.array([-.022*g,-.004,0])*S,a+np.array([.0,-.03,0])*S,a*.5+b*.5,b,b*(1-fim)+h*fim]);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    u=np.linspace(0,1,nm)**1.05*l[-1];q=np.stack([gf(np.interp(np.linspace(0,l[-1],120),l,pts[:,k]),5,mode='nearest') for k in range(3)],-1);q[0]=pts[0];ax=np.stack([np.interp(u,np.linspace(0,l[-1],120),q[:,k]) for k in range(3)],-1)
    rr=np.interp(u,[0,l[1],l[2],l[3],l[4],l[5]],np.array([.062,.064,.067,.070,.076,.092])*S*(np.array([.95,.9,.86,.84,.82,.84]) if C['manto'] else 1));V=[];al=np.linspace(-np.pi,np.pi,mv+1)
    for i in range(nm):
        d=ax[min(i+1,nm-1)]-ax[max(i-1,0)];d/=np.linalg.norm(d);f=np.array([0,0,1.])-d*d[2];f/=np.linalg.norm(f);o_=np.cross(d,f)*-g;o_=o_ if o_[0]*g>0 else -o_
        t=u[i]/l[-1];w=ss(.15,.6,t);fo=prega(5*al+ph[7]+2.5*t)*(.0035+.006*w)+.004*np.sin(t*26+2*np.sin(al))*ss(.25,.5,t)*(1-ss(.75,1,t))*(.5+.5*np.cos(al))
        ca=np.cos(al);R_=rr[i]*(1+.10*w*np.maximum(-np.cos(al+.5),0))+fo*S;V.append(ax[i]+R_[:,None]*(f*np.cos(al)[:,None]+o_*np.sin(al)[:,None]))
    V=np.array(V);V=np.concatenate([V,(V[-1:]-ax[-1])*.93+ax[-1]+(ax[-3]-ax[-1])*.12]);V[:,-1]=V[:,0];t=np.r_[u/l[-1],1]
    wu=ss(.10,.27,t);wl=ss((l[4]-.05*S)/l[-1],(l[4]+.05*S)/l[-1],t)
    Wm=(1-wu)[:,None]*(E3[K['clavicle_'+s]]*.6+E3[K['spine_03']]*.4)+(wu*(1-wl))[:,None]*E3[K['upperarm_'+s]]+(wu*wl)[:,None]*E3[K['lowerarm_'+s]];Wm=np.repeat(Wm[:,None],mv+1,1)
    PN=np.zeros(V.shape);PN[...,0]=.5;PN[...,1]=t[:,None];PN[...,2]=.3 if s=='l' else .4;uv=uvc(V);uv[...,0]=np.linspace(0,.55*S,mv+1)
    if g<0:V=V[:,::-1];uv=uv[:,::-1]
    vestir('manga_'+s,V,0,Wm,PN,uv);MG.append(V);cuff[s]=(ax[-1],(ax[-1]-ax[-2])/np.linalg.norm(ax[-1]-ax[-2]))
# ---------- pesos a partir do corpo ----------
idx=np.where(body)[0];kd=KDTree(len(idx))
for i in idx:kd.insert(P[i],int(i))
kd.balance();ARM=[K[n] for n in KEEP if 'arm' in n or 'hand' in n];PERNA=[K[n] for n in KEEP if 'thigh' in n or 'calf' in n or 'foot' in n or 'ball' in n]
def pesar(Vx,sem,k=60):
    R=np.zeros((len(Vx),23));
    for a,v in enumerate(Vx):
        for co,i,dd in kd.find_n(v,k):
            w=W[i].copy();w[sem]=0;R[a]+=w/(dd+.02)**2
    z=R.sum(1)<1e-4;R[z]=E3[K['spine_02']];return R/R.sum(1,keepdims=True)
def pesar_grade(X,sem,s=1.5):
    w=pesar(X.reshape(-1,3),sem).reshape(*X.shape[:2],23);w=gf(gf(w,s,axis=0,mode='nearest'),s,axis=1,mode='nearest');return w/w.sum(-1,keepdims=True)
wb=pesar_grade(BUSTO,ARM+PERNA+[K['head']]);wb[:,-1]=wb[:,0];vestir('busto',BUSTO,0,wb,PN if 0 else np.stack([np.full(BUSTO.shape[:2],.5),np.zeros(BUSTO.shape[:2]),np.zeros(BUSTO.shape[:2])],-1),uvc(BUSTO)*0+np.stack(np.broadcast_arrays(np.linspace(0,1.9*S,BUSTO.shape[1])[None],np.linspace(0,.55*S,BUSTO.shape[0])[:,None]),-1))
# ---------- capa / véu: curva por coluna, do pescoço (ou testa) até a barra ----------
vf=np.concatenate([BUSTO.reshape(-1,3)]+[m.reshape(-1,3) for m in MG]);ff=grade(BUSTO);o1=BUSTO.shape[0]*BUSTO.shape[1]
for m in MG:ff+=[[i+o1 for i in f] for f in grade(m)];o1+=m.shape[0]*m.shape[1]
bu=bvh(vf,ff);maos=P[body&(armw>.5)];TUDO=np.concatenate([vf,maos,SAIA.reshape(-1,3),torso[torso[:,1]>WA]])
ND=144;td=np.linspace(-np.pi,np.pi,ND,endpoint=False);IO=np.array([0,SH-.13*S,NC[2]*.7+cz0*.3])
def ombros(folga,el0):  # superfície sobre os ombros: [elevações, ND] raio
    el=np.linspace(el0,0,16);D=np.array([[[np.cos(e)*np.sin(a),np.sin(e),np.cos(e)*np.cos(a)] for a in td] for e in el]);r=tapa(raio(bu,IO,D.reshape(-1,3)).reshape(16,ND));r=np.maximum(gf2(r,(1.2,3),mode=('nearest','wrap')),r-.003*S)+folga
    return el,r
def abaixo(y0,y1,folga,n=26):
    ys=np.linspace(y0,y1,n);R=[]
    for y in ys:
        q=TUDO[abs(TUDO[:,1]-y)<.03*S];R.append(suporte(q,IO[[0,2]],td,folga) if len(q)>8 else R[-1])
    R=np.array(R)
    for k in range(1,n):R[k]=np.maximum(R[k],R[k-1]-.22*(ys[0]-ys[1]))
    return ys,gf2(R,(2,3),mode=('nearest','wrap'))
def reamostra(c,n,sig=2.2):  # c: [m,(rho,y)] -> n pontos a passos iguais
    l=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))];g=np.linspace(0,l[-1],160);p=np.stack([gf(np.interp(g,l,c[:,k]),sig,mode='nearest') for k in(0,1)],-1);q=np.linspace(0,159,n);return np.stack([np.interp(q,np.arange(160),p[:,k]) for k in(0,1)],-1)
def coluna(cols,al):  # interpola as colunas densas no ângulo al
    i=(al+np.pi)/(2*np.pi)*ND;a=np.floor(i).astype(int);f=i-a;f=f[:,None,None];return cols[a%ND]*(1-f)+cols[(a+1)%ND]*f
def polar(rho,y,a):return np.stack([IO[0]+rho*np.sin(a),y,IO[2]+rho*np.cos(a)],-1)
if C['manto']:
    hb=HEM+.10*S;el,r1=ombros(.010*S,np.radians(58));ys,r2=abaixo(IO[1]-.02*S,hb,.017*S);cols=[]
    for j in range(ND):cols.append(reamostra(np.r_[np.c_[r1[:,j]*np.cos(el),IO[1]+r1[:,j]*np.sin(el)],np.c_[r2[:,j],ys]],36))
    cols=np.array(cols);cols=gf(cols,1.2,axis=0,mode='wrap');nc=70;u=np.linspace(-1,1,nc);t=np.linspace(0,1,36)
    ab=[np.radians(C.get('abre',(40,48))[k]) for k in(0,1)];a=np.where(u>0,np.pi-(np.pi-ab[0])*abs(u)**.94,-(np.pi-(np.pi-ab[1])*abs(u)**.94))  # u=0 nas costas
    a=np.where(u>0,a,a+2*np.pi);a=np.sort(a);AA=np.broadcast_to(a,(36,nc));abr=np.interp(t,[0,.12,.3,1],[1.12,1,.92,.86])[:,None];ce=AA-np.pi;lim=np.pi-np.where(ce<0,ab[0],ab[1]);AA=np.pi+ce*(1+(1-abr)*.25*abs(ce/lim)**3)
    cc=np.stack([coluna(cols,((AA[k]+np.pi)%(2*np.pi))-np.pi)[np.arange(nc),k] for k in range(36)]);T_=np.broadcast_to(t[:,None],(36,nc))
    w=ce+.12*np.sin(2*ce+ph[8])+.05*np.sin(5*ce+ph[9]);F1=prega(8.5*w+ph[10]+.5*T_)*(.6+.4*np.sin(2.3*ce+ph[11]));F2=prega(19*w+ph[3]);FO=F1*ss(.06,.36,T_)+.35*F2*ss(.05,.25,T_)*(1-ss(.5,.9,T_))
    amp=np.interp(t,[0,.12,.4,1],[.002,.005,.015,.024])[:,None]*S;rho=cc[...,0]+(FO*.5+.35)*amp*2.3;y=cc[...,1]+ss(.7,1,T_)*(.014*np.sin(1.5*ce+ph[1])+.008*F1)*S
    rho+=.006*S*np.exp(-((t-.03)/.03)**2)[:,None];X=polar(rho,y,AA)
    e1=X[:,:1]*1;e2=X[:,-1:]*1;o_=np.array([IO[0],0,IO[2]])
    def dentro_(e):
        q=e*1;d=q-o_;d[...,1]=0;d/=np.linalg.norm(d,axis=-1,keepdims=True);return q-d*.006*S
    def lado(e,k):q=dentro_(e);t_=np.stack([np.cos(AA[:,k]),0*AA[:,k],-np.sin(AA[:,k])],-1)[:,None];return q+t_*(.008*S if k==0 else -.008*S)
    X=np.concatenate([lado(e1,0),X,lado(e2,-1)],1);b=dentro_(X[-1:]);b[...,1]+=.008*S;X=np.concatenate([X,b]);p_=lambda m:np.pad(m,((0,1),(1,1)),mode='edge')
    wm=pesar_grade(X,ARM+PERNA+[K['head']],2);t3=p_(T_);yy=X[...,1];k=ss(WA+.05*S,WA-.18*S,yy)[...,None];wm=wm*(1-k)+E3[K['pelvis']]*k
    vestir('manto',X,1,wm,np.stack([forro(np.clip(p_(FO)*.4+.5,0,1)),t3,np.full(t3.shape,.2)],-1),uvc(X))
if C.get('veu'):
    hq=QUADS[(headw[RV[QUADS]]>.5).all(1)];hp=parts['hair']['P'];hdm=P[body&(W[:,K['head']]>.6)];hv=hp[(hp[:,1]>hdm[:,1].min()+.1*S)];
    dh=parts['hair']['d'];mh=np.array(dh['map']);qh=mh[np.array(dh['quads']).reshape(-1,4)];cab_v=lambda V:(lambda c:c+(V-c)*[.925,.95,.925])(np.array([0,hdm[:,1].max()-.105*S,hdm[:,2].mean()-.008]));HQ_=qh[(hp[qh][:,:,1]>hdm[:,1].min()+.14*S).all(1)];
    hc=np.array([0,hdm[:,1].max()-.095*S,hdm[:,2].mean()-.012*S]);bh=bvh(np.r_[P,cab_v(hp)],[list(f) for f in RV[hq]]+[[x+len(P) for x in f] for f in HQ_]);el=np.linspace(np.radians(89),0,22);DV_=np.array([[[np.cos(e)*np.sin(a_),np.sin(e),np.cos(e)*np.cos(a_)] for a_ in td] for e in el])
    r0=tapa(raio(bh,hc,DV_.reshape(-1,3)).reshape(22,ND));cab=.021*S;r0=np.maximum(gf2(r0,(1.5,4),mode=('nearest','wrap')),r0)+cab
    e2_,r1=ombros(.020*S,np.radians(60));comp=lambda a_:WA+(.20-.27*ss(1.7,2.9,abs(a_))+.0*abs(a_))*S;cols=[];NV_=40
    ys,r2=abaixo(IO[1]-.02*S,WA-.12*S,.024*S)
    for j,a_ in enumerate(td):
        H=polar(0,0,0);ca=np.c_[r0[:,j]*np.cos(el),hc[1]+r0[:,j]*np.sin(el)]
        dz=(hc[2]-IO[2])*np.cos(a_);ca[:,0]+=dz*ss(0,1,1-el/1.55);ca[:,0]=np.maximum(ca[:,0],.001)
        o_=np.c_[r1[:,j]*np.cos(e2_),IO[1]+r1[:,j]*np.sin(e2_)];x0=ca[-1,0]*.97;o_=o_[o_[:,0]>x0+.01*S];yo=o_[0,1] if len(o_) else SH
        cai=np.c_[np.interp(np.linspace(0,1,8),[0,.5,1],[ca[-1,0],x0*.97,x0]),np.linspace(ca[-1,1]-.015*S,yo+.02*S,8)]
        k=ys>comp(a_);cc=np.r_[ca,cai,o_,np.c_[r2[k,j],ys[k]]];cols.append(reamostra(cc,NV_,3.2))
    cols=np.array(cols);cols=gf(cols,1.6,axis=0,mode='wrap');nc=72;u=np.linspace(-1,1,nc);yl=cols[ND//4*3,:,1]*.5+cols[ND//4,:,1]*.5
    eb=P[body&(headw>.5)];yn_=hc[1];yt=hdm[:,1].max()
    al=np.interp(-yl,[-(yt-.012*S),-(yt-.035*S),-(yt-.06*S),-(yt-.1*S),-(yt-.17*S),-(yt-.235*S),-(SH+.02*S),-(SH-.1*S),-(SH-.3*S)],np.radians([-5,-5,16,34,42,41,31,24,27]));al=gf(al,1.0,mode='nearest');al[yl>yt-.034*S]=np.radians(-5)
    AA=np.pi+np.sign(u)[None]*(np.pi-al)[:,None]*(abs(u)**.96)[None];cc=np.stack([coluna(cols,((AA[k]+np.pi)%(2*np.pi))-np.pi)[np.arange(nc),k] for k in range(NV_)]);ce=AA-np.pi
    som=ss(NK+.05*S,SH-.06*S,cc[...,1]);w=ce+.1*np.sin(2*ce+ph[8]);FO=prega(9*w+ph[9])*(.65+.35*np.sin(2*ce+ph[2]));cab_=1-ss(yt-.22*S,yt-.05*S,cc[...,1])
    tl=np.linspace(0,1,NV_)[:,None];rho=cc[...,0]+FO*S*(.004*cab_+.012*som)+.008*S*som+.005*S*np.cos(3*ce+cc[...,1]*30/S)*cab_;rho*=ss(0,.0001,rho)
    X=polar(rho,cc[...,1]+.01*S*som*np.sin(2*ce+ph[4]),AA);T_=som
    def dentro_(e):q=e*1;d=q-np.array([IO[0],0,IO[2]]);d[...,1]=0;d/=np.maximum(np.linalg.norm(d,axis=-1,keepdims=True),1e-6);return q-d*.005*S
    lat=lambda e,s:dentro_(e)+np.stack([np.cos(AA[:,0 if s>0 else -1]),0*AA[:,0],-np.sin(AA[:,0 if s>0 else -1])],-1)[:,None]*.007*S*s
    X=np.concatenate([lat(X[:,:1],1),X,lat(X[:,-1:],-1)],1);b=dentro_(X[-1:]);b[...,1]+=.007*S;X=np.concatenate([X,b]);p_=lambda m:np.pad(m,((0,1),(1,1)),mode='edge')
    wm=pesar_grade(X,ARM+PERNA+[K['head'],K['neck_01']],2);k=ss(SH+.02*S,yt-.20*S,X[...,1])[...,None];wm=wm*(1-k)+E3[K['head']]*k
    vestir('veu',X,2,wm,np.stack([np.clip(p_(FO)*.4+.5,0,1),p_(T_),np.full(X.shape[:2],.2)],-1),uvc(X))
# ---------- cinto de pano torcido ----------
V=[];nr=7;pr=np.linspace(0,np.pi,nr);rc=np.maximum(R[0]+.020*S,0)
for a_ in pr:V.append([[ (rc[i]-.008*S+.014*S*np.sin(a_))*np.sin(th[i]),WA-.020*S*np.cos(a_)+.004*S*np.sin(3*th[i])+.0035*S*np.sin(24*th[i]+a_*2)*np.sin(a_),cz0+(rc[i]-.008*S+.014*S*np.sin(a_)+.002*S*np.sin(24*th[i]+a_*2))*np.cos(th[i])] for i in range(NT)])
X=np.array(V)[::-1];X=np.concatenate([X,X[:,:1]],1);wc=np.tile(E3[K['pelvis']]*.5+E3[K['spine_01']]*.5,(nr,NT+1,1));PN=np.zeros(X.shape);PN[...,0]=.5;vestir('cinto',X,3,wc,PN,uvc(X))
# ---------- sandálias ----------
V=[];F=[];from scipy.spatial import ConvexHull
def fita(c,n_,larg,esp=.004):  # tira sobre a curva c, com normal n_
    b=len(V);m=len(c);d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];l=np.cross(d,n_);l/=np.linalg.norm(l,axis=1)[:,None]
    for p_,k_,n in zip(c,l,n_):V.extend([p_-k_*larg-n*.002,p_-k_*larg*.8+n*esp,p_+k_*larg*.8+n*esp,p_+k_*larg-n*.002])
    F.extend([[b+4*i+k,b+4*i+k+1,b+4*i+5+k,b+4*i+4+k] for i in range(m-1) for k in range(3)])
wsand=[]
for s in 'lr':
    ft=P[body&((W[:,K['foot_'+s]]+W[:,K['ball_'+s]])>.5)];lo=ft[ft[:,1]<SOLA+.03*S][:,[0,2]];h=lo[ConvexHull(lo).vertices];ce=h.mean(0);an=np.unwrap(np.arctan2(*(h-ce).T));
    thh=np.linspace(-np.pi,np.pi,30,endpoint=False);hh=suporte(np.c_[lo[:,0],lo[:,0]*0,lo[:,1]],ce,thh,.004*S);hh=gf(hh,1,mode='wrap');h=np.c_[ce[0]+hh*np.sin(thh),ce[1]+hh*np.cos(thh)];n=len(h);b=len(V)
    for yk,e_ in((.0,-.002),(.003,.001),(SOLA,.001),(SOLA+.003,-.003)):V+= [[ce[0]+(p[0]-ce[0])*(1+e_*10),yk,ce[1]+(p[1]-ce[1])*(1+e_*10)] for p in h]
    F+=[[b+k*n+i,b+k*n+(i+1)%n,b+(k+1)*n+(i+1)%n,b+(k+1)*n+i] for k in range(3) for i in range(n)]+[list(range(b+3*n,b+4*n))]
    z0,z1=ft[:,2].min(),ft[:,2].max()
    for f0 in(.74,.53):
        zc=z0+(z1-z0)*f0;sl=ft[(abs(ft[:,2]-zc)<.016*S)&(ft[:,1]<.11*S)];cx=(sl[:,0].max()+sl[:,0].min())/2;a_=np.linspace(-.05,np.pi+.05,18);d=np.c_[np.cos(a_),np.sin(a_)];q=sl[:,:2]-[cx,SOLA];hq_=(q@np.c_[np.cos(np.linspace(0,2*np.pi,48)),np.sin(np.linspace(0,2*np.pi,48))].T).max(0);la=np.linspace(0,2*np.pi,48)
        R_=np.array([min(hq_[j]/np.cos(x-la[j]) for j in range(48) if np.cos(x-la[j])>.2) for x in a_])+.002;c=np.c_[cx+R_*d[:,0],SOLA+np.maximum(R_*d[:,1],0),np.full(18,zc)];fita(c,np.c_[d,np.zeros(18)],.0075*S)
    ya=B['foot_'+s][1]+.012*S;ank=P[body&(abs(P[:,1]-ya)<.014*S)&(P[:,0]*(1 if s=='l' else -1)>0)&(P[:,1]<.2*S)];ca_=[(ank[:,0].max()+ank[:,0].min())/2,(ank[:,2].max()+ank[:,2].min())/2];a_=np.linspace(0,2*np.pi,25);R_=suporte(ank,ca_,a_[:-1],.0025);R_=np.r_[R_,R_[0]]
    c=np.c_[ca_[0]+R_*np.sin(a_),np.full(25,ya)-.008*S*np.cos(a_),ca_[1]+R_*np.cos(a_)];fita(c,np.c_[np.sin(a_),a_*0,np.cos(a_)],.0065*S)
    wsand+=[s]*(len(V)-len(wsand))
G['sandalia']=obj('sandalia',V,F);VS=np.array(V,float);ws=pesar(VS,[K[n] for n in KEEP if 'thigh' in n or 'arm' in n],12);ob=np.array(wsand)
for s in 'lr':ws[ob==s]*=1;ws[np.ix_(ob==s,[K[n+('r' if s=='l' else 'l')] for n in('calf_','foot_','ball_')])]=0
PX['sandalia']=ws/np.maximum(ws.sum(1,keepdims=True),1e-6);UVS['sandalia']=VS[:,[0,2]]*3;PANO['sandalia']=np.tile([.5,0,0],(len(VS),1))
if C.get('borla'):  # tsitsit: fios nos quatro cantos do manto
    X=PO=None;X=verts(G['manto']).reshape(*GRADES['manto'],3);V=[];F=[]
    l_=X.shape[0]-2;n_=X.shape[1];wb_=[]
    for cpt in(1,n_//2-10,n_//2+10,n_-2):
        p=X[l_,cpt]
        for a in range(5):
            d=rng.uniform(-.005,.005,2);b=len(V);k=.0016*S
            for j,(yy,e_) in enumerate(((.004,1),(-.03,1),(-.055,1.6),(-.085,2.2))):
                q=p+np.array([d[0]*e_,yy*S,d[1]*e_]);V+=[q+[-k,0,0],q+[k*.5,0,k],q+[k*.5,0,-k]]
            F+=[[b+3*j+i,b+3*j+(i+1)%3,b+3*j+3+(i+1)%3,b+3*j+3+i] for j in range(3) for i in range(3)]
    G['borla']=obj('borla',V,F);PX['borla']=np.tile(E3[K['pelvis']],(len(V),1));UVS['borla']=np.zeros((len(V),2));PANO['borla']=np.tile([.5,1,.2],(len(V),1))


# ---------- pele visível ----------
vis=(P[:,1]>NK-.10*S)&(headw>.02)
for s in 'lr':
    q,dr=cuff[s];g=1 if s=='l' else -1;vis|=((P-q)@dr>-.15*S)&(armw>.9)&(P[:,0]*g>0)
vis|=P[:,1]<max(HEM+.20*S,.2);vis&=body
fq=QUADS[vis[RV[QUADS]].all(1)];skin=obj('pele',P[RV],fq);G['pele']=skin;PX['pele']=W[RV]
# atlas da pele: a cabeça ocupa quase toda a textura, mãos e pés ficam embaixo
def faixa(m):
    u=UV[np.unique(fq[m[RV[fq]].all(1)])];return u.min(0)-.004,u.max(0)+.004
mc=headw>.35;f_cab=mc[RV[fq]].all(1);res=C.get('res',1024);im=Image.open(D+'skins/'+C['skin']+'.jpg').convert('RGB');NUV=UV.copy()
quads_grupo=[fq[f_cab],fq[~f_cab]];slots=[(0,.30,1,1),(0,0,1,.298)];tex_=Image.new('RGB',(res,res));luva=Image.new('L',(res,res))
for qd,(x0,y0,x1,y1) in zip(quads_grupo,slots):
    u=UV[np.unique(qd)];lo,hi=u.min(0)-.003,u.max(0)+.003;W0,H0=im.size;cr=im.crop((int(lo[0]*W0),int((1-hi[1])*H0),int(hi[0]*W0),int((1-lo[1])*H0)));pw,phh=int((x1-x0)*res),int((y1-y0)*res)
    tex_.paste(cr.resize((pw,phh),Image.LANCZOS),(int(x0*res),res-int(y0*res)-phh));iv=np.unique(qd);NUV[iv]=(UV[iv]-lo)/(hi-lo)*[x1-x0,y1-y0]+[x0,y0]
# vértices partilhados entre cabeça e pescoço: duplica para o segundo grupo
so=np.intersect1d(quads_grupo[0],quads_grupo[1]);PRx=P[RV];WRx=W[RV]
if len(so):
    u=UV[np.unique(quads_grupo[1])];lo,hi=u.min(0)-.003,u.max(0)+.003;nx_=np.arange(len(RV),len(RV)+len(so));mp_=dict(zip(so,nx_));RV2=np.r_[RV,RV[so]];uu=UV[np.unique(quads_grupo[0])];l0,h0=uu.min(0)-.003,uu.max(0)+.003
    NUV[so]=(UV[so]-l0)/(h0-l0)*[1,.70]+[0,.30];NUV=np.r_[NUV,(UV[so]-lo)/(hi-lo)*[1,.298]];q1=np.vectorize(lambda i:mp_.get(i,i))(quads_grupo[1]);fq=np.r_[quads_grupo[0],q1]
else:RV2=RV
PR=P[RV2];WR=W[RV2];bpy.data.objects.remove(skin);skin=obj('pele',PR,fq);G['pele']=skin;PX['pele']=WR;UVS['pele']=NUV
# ---------- barba: base curta + fios em cartões ----------
face=P[body&(W[:,K['head']]>.7)];nt=face[np.argmax(face[:,2]-abs(face[:,0])*3-abs(face[:,1]-B['head'][1]-.03*S)*.3)];yn=nt[1];ch=face[(abs(face[:,0])<.01)&(face[:,2]>nt[2]-.05)][:,1].min();um=(yn-ch)
yr=(yn-PR[:,1])/um;ax_=abs(PR[:,0])/um;zr=(nt[2]-PR[:,2])/um
lim=np.interp(ax_,[0,.12,.25,.45,.62,.8],[.2,.17,.22,.4,.1,-.25]);mask=ss(0,.16,yr-lim)*ss(1.55,1.2,yr)*ss(1.5,1.28,zr)*(WR[:,K['head']]>.35)
lips=ss(.27,.17,np.hypot(ax_*.95,(yr-.475)*2.3));mask*=1-lips;mask*=(PR[:,1]>B['neck_01'][1])
uvp=np.c_[NUV[:,0]*(res-1),(1-NUV[:,1])*(res-1)];bar=Image.new('L',(res,res));db=ImageDraw.Draw(bar);dc=ImageDraw.Draw(luva);lab=Image.new('L',(res,res));dl=ImageDraw.Draw(lab)
for q in fq:
    pg=[tuple(uvp[i]) for i in q];dc.polygon(pg,fill=255,outline=255)
    if C['barba'] and mask[q].max()>.02:db.polygon(pg,fill=int(255*mask[q].mean()))
a=np.asarray(tex_).astype(float)/255;ma=np.asarray(luva)>0;a=a**2.2;cz_=a.mean(-1,keepdims=True);a=(a*.72+cz_*.28)*np.array(C['tom'])*[1.10,1.17,1.28]
# couro cabeludo pintado na cor do cabelo, para não aparecer pele entre as mechas
cz0h=face[:,2].mean()*0+P[body&(W[:,K['head']]>.6)][:,2].mean()-.008;hl=yn+np.interp((PR[:,2]-cz0h)/S,[-.06,-.01,.03,.065,.09],[-.07,.0,.075,.126,.142])*S
ms=ss(-.006,.012,(PR[:,1]-hl)/S)*ss(.9,.6,0*hl)*(WR[:,K['head']]>.3)*(1-ss(.074,.080,abs(PR[:,0])/S)*ss(yn+.075*S,yn+.06*S,PR[:,1]));cou=Image.new('L',(res,res));dh_=ImageDraw.Draw(cou)
for q in fq:
    if ms[q].max()>.02:
        for t in((0,1,2),(0,2,3)):dh_.polygon([tuple(uvp[q[i]]) for i in t],fill=int(255*ms[q[list(t)]].mean()))
bb=np.asarray(cou.filter(ImageFilter.GaussianBlur(3*res/1024))).astype(float)/255;a=a*(1-bb[...,None])+np.array(C['hc'])**2.0*bb[...,None]
# variação de cor: sangue nas faces e nariz, sol na testa, grão fino
gn=gf2(rng.normal(size=(res,res)),(14,14));gn/=gn.std();g2_=gf2(rng.normal(size=(res,res)),(1,1));g2_/=g2_.std();a*=(1+.035*gn+.03*g2_)[...,None]*np.array([1,1,1]);a[...,1:]*=(1-.03*np.clip(gn,0,2))[...,None]
if C['barba']:
    bb=np.asarray(bar.filter(ImageFilter.GaussianBlur(9*res/1024))).astype(float)/255;ns=gf2(rng.random((res,res)),(.9,.6));ns=(ns-ns.mean())/ns.std();bb=np.clip(bb*(1.25+.13*ns),0,1)*.88;a=a*(1-bb[...,None])+np.array(C['hc'])**1.7*(1+.25*ns[...,None])*bb[...,None]
med=a[ma].mean(0);a=np.where((np.asarray(luva.filter(ImageFilter.MaxFilter(9)))>0)[...,None],a,med);Image.fromarray((np.clip(a,0,1)**(1/2.2)*255).astype('u1')).save(OUT+NOME+'_pele.jpg',quality=82)
skin_n=np.zeros((len(PR),3));fa=np.cross(PR[fq[:,1]]-PR[fq[:,0]],PR[fq[:,2]]-PR[fq[:,0]]);[np.add.at(skin_n,fq[:,k],fa) for k in range(4)]
NOR={};CX=[]  # cartões de fios: (posições, uv, normais, tipo)
def carta(raiz,d,n,comp,larg,segs=3,onda=.0,grav=0.,tile=0,colado=None,fn=None):
    d=d/np.linalg.norm(d);p=raiz.copy();V=[];U=[];Nn=[];passo=comp/segs;f0=rng.uniform(0,6.28);lado=np.cross(d,n);lado/=np.linalg.norm(lado)+1e-9
    for i in range(segs+1):
        t=i/segs;w=larg*(1-.25*t);o_=onda*np.sin(f0+t*7)*t;V+=[p-lado*w/2+lado*o_,p+lado*w/2+lado*o_];U+=[[tile*.25+.01,1-t*.98-.01],[tile*.25+.24,1-t*.98-.01]];m=n if fn is None else fn(p);Nn+=[m,m]
        d=d+np.array([0,-grav,0]);d/=np.linalg.norm(d);p=p+d*passo
        if colado is not None:p=colado(p,(i+1)/segs)
    CX.append((np.array(V),np.array(U),np.array(Nn)))
def fechar(nome,w_fn):
    global CX
    if not CX:return
    V=[];U=[];Nn=[];F=[]
    for v,u,n in CX:
        b=len(V);V+=list(v);U+=list(u);Nn+=list(n);F+=[[b+2*i,b+2*i+1,b+2*i+3,b+2*i+2] for i in range(len(v)//2-1)]
    V=np.array(V);G[nome]=obj(nome,V,F);PX[nome]=w_fn(V);UVS[nome]=np.array(U)*[.25,.25]+[.75,0];NOR[nome]=np.array(Nn);CX=[]
so_cab=lambda V:np.tile(E3[K['head']],(len(V),1))
if C['barba']:
    fb=fq[(mask[fq].min(1)>.5)];o=obj('barba',PR,fb);o.data.uv_layers.new();LEN=C['barba']*S
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bm.normal_update()
    bv_=[v.is_boundary for v in bm.verts];dist={v:0 if b else 9 for v,b in zip(bm.verts,bv_)}
    for _ in range(6):
        for v in bm.verts:dist[v]=min([dist[v]]+[dist[e.other_vert(v)]+1 for e in v.link_edges])
    mv={};raizes=[]
    for v in bm.verts:
        p=dn(np.array([v.co[:]]))[0];n=dn(np.array([v.normal[:]]))[0];yy=(yn-p[1])/um;k=min(dist[v]/4,1);down=ss(.55,1.05,yy);q=p+k*(n*(.003+LEN*.42*(.3+.7*down))+np.array([0,-1,.2])*LEN*.55*down)-(1-k)*n*.002;mv[v]=q;raizes.append((p,n,q,yy,k))
    for v,p in mv.items():v.co=up(p[None])[0]
    for _ in range(3):bmesh.ops.smooth_vert(bm,verts=[v for v in bm.verts if not v.is_boundary],factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    bm.to_mesh(o.data);bm.free();o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons));G['barba']=o;PX['barba']=so_cab(o.data.vertices);VB=verts(o)
    nf=C.get('fios',380);w_=np.array([.35+ss(.3,1.,r_[3])+(.6 if r_[4]<.6 else 0) for r_ in raizes]);w_/=w_.sum();ceb=np.array([0,yn-.25*um,nt[2]-.09*S])
    for j in rng.choice(len(raizes),nf,p=w_):
        p,n,q,yy,k=raizes[j];q=VB[j] if len(VB)==len(raizes) else q;n=n/np.linalg.norm(n);x=p[0]/um;big=yy<.42 and abs(x)<.42  # bigode
        d=np.array([np.sign(x+1e-4)*.9,-.55,.12]) if big else np.array([x*.25,-1,.18+.25*ss(.8,1.1,yy)]);d=d+rng.normal(size=3)*[.16,.1,.12];d-=n*(d@n)*.75;r0=q-n*.0025+rng.normal(size=3)*.0025
        co=(LEN*.7+.008 if big else LEN*(.55+.75*ss(.5,1.05,yy))+.008)*rng.uniform(.75,1.2)*(.55 if k<.6 and not big else 1);fnn=(q-ceb)*[1,.55,1];fnn=fnn/np.linalg.norm(fnn)*.75+n*.35
        carta(r0,d,fnn/np.linalg.norm(fnn),co,(.009 if big else .015)*S*(.65 if k<.6 and not big else 1),2 if big else 3,.0025,.12,rng.integers(4))
    fechar('fios_barba',so_cab)
# ---------- cabelo, sobrancelhas, olhos e cílios ----------
hdm=P[body&(W[:,K['head']]>.6)];cab_c=np.array([0,hdm[:,1].max()-.105*S,hdm[:,2].mean()-.008])
def n_cabelo(p):
    c_=np.array([0,min(p[1],cab_c[1]),cab_c[2]+.012*S]);d=(p-c_);return d/np.linalg.norm(d)
for k in('hair','eyebrows','olhos','eyelashes'):
    if k not in parts:continue
    p=parts[k];d=p['d'];mp=np.array(d['map']);qv=np.array(d['quads']).reshape(-1,4);V=p['P'][mp].copy();w=p['W'][mp]
    if k=='hair':
        if C['hair']=='short04':ok=~((V[:,2]>cab_c[2]+.045*S)&(V[:,1]<yn+.112*S));qv=qv[ok[qv].all(1)]
        if C.get('veu'):ok=(V[:,1]>yn-.0*S)&(V[:,2]>cab_c[2]-.0*S);qv=qv[ok[qv].all(1)];V=cab_c+(V-cab_c)*[.925,.95,.925]
        elif C['hair']=='long01':  # na altura dos ombros, pontas desfiadas
            y0=yn-.09*S;lo=np.clip(y0-V[:,1],0,9);V[:,1]=np.where(V[:,1]<y0,y0-lo*(.36+.05*np.sin(V[:,0]*37+1)),V[:,1]);V[:,2]-=ss(0,.11,lo)*(V[:,2]<B['head'][2]+.02)*.012*S
        NOR[k]=np.array([n_cabelo(v) for v in V])
        t=np.clip((yn-.12*S-V[:,1])/(.1*S),0,1)[:,None]*.5;w=w*(1-t)+E3[K['spine_03']]*t
    else:w=so_cab(V)
    G[k]=obj(k,V,qv);UVS[k]=np.array(d['uv']).reshape(-1,2);PX[k]=w
    if k=='hair' and not C.get('veu'):
        used_=np.unique(qv);HV=V[used_];bhh=bvh(V,qv);pw_=lambda Vx:(lambda t:so_cab(Vx)*(1-t)+E3[K['spine_03']]*t)(np.clip((yn-.12*S-np.asarray(Vx)[:,1])/(.1*S),0,1)[:,None]*.5)
        if C['hair']=='long01':
            def cola(p,t):  # segue a superfície do cabelo; a ponta solta um pouco
                h_=bhh.find_nearest(Vector(p));
                if h_[0] is None:return p
                c_=np.array([0,p[1],cab_c[2]]);q_=np.array(h_[0]);o_=(q_-c_)*[1,.3,1];o_/=np.linalg.norm(o_)+1e-9;ps=ss(yn-.20*S,yn-.25*S,p[1]);return (q_+o_*(.003+.004*t))*(1-ps)+p*ps
            topo_=HV[:,1].max();nj=0
            for tent in range(3000):
                if nj>=260:break
                p0=HV[rng.integers(len(HV))]+rng.normal(size=3)*.012*S;alto=rng.random()<.5
                if p0[1]<(topo_-.085*S if alto else yn-.14*S):continue
                p0=cola(p0,0);n=n_cabelo(p0);lado=np.sign(p0[0]+1e-5);d_=np.array([lado*.55,-1,-.25 if p0[2]>cab_c[2] else -.45])+rng.normal(size=3)*.10
                if p0[2]<cab_c[2]-.03*S:d_=np.array([p0[0]*2,-1,-.1])+rng.normal(size=3)*.10
                d_-=n*(d_@n);L_=rng.uniform(.16,.26)*S;nj+=1;carta(p0,d_,n,L_,rng.uniform(.024,.036)*S,7,.008,.10,rng.integers(4),colado=cola,fn=n_cabelo)
        else:
            nr_=C.get('mechas',240);L_=C.get('mecha',.03)*S
            HV=HV[~((HV[:,2]>cab_c[2]+.0*S)&(HV[:,1]<yn+np.where(HV[:,2]>cab_c[2]+.05*S,.112,.06)*S))&(HV[:,1]>yn-.05*S)]
            for j in rng.choice(len(HV),nr_):
                p0=HV[j];n=n_cabelo(p0);cima=np.array([0,1.,0]);tg=np.array([0,-1,.1])-n*(np.array([0,-1,.1])@n);fr_=ss(.3,.9,n[2]);tg=np.array([p0[0]*6,.75,-.8])*fr_+(tg+np.array([0,.0,.5])*ss(.5,.95,n[1]))*(1-fr_);tg=tg+rng.normal(size=3)*C.get('crespo',.45);tg-=n*(tg@n)*.96;tg/=np.linalg.norm(tg)+1e-9;tg+=n*.10
                carta(p0-n*.002,tg,n,L_*rng.uniform(.7,1.2),.017*S,2,.003,.1,rng.integers(4),fn=n_cabelo)
                v_=CX[-1][0]
                if ((v_[:,2]>cab_c[2]+.03*S)&(v_[:,1]<yn+.118*S)).any() or ((v_[:,2]>cab_c[2]+.0*S)&(v_[:,1]<yn+.045*S)).any():CX.pop()
        fechar('mechas',pw_)
# ---------- atlas de pelos ----------
AT=1024;at=Image.new('RGBA',(AT,AT));hcol=np.array(C['hc'])
def tint(img):
    a=np.asarray(img.convert('RGBA')).astype(float)/255;l=a[...,:3].mean(-1);m=l[a[...,3]>.3].mean();l=np.clip((l/m)**.9,.35,1.5);return Image.fromarray((np.clip(np.dstack([hcol[None,None]*l[...,None],a[...,3:]]),0,1)*255).astype('u1'),'RGBA')
def grosso(i,g=2.):
    a=np.array(i);a[...,3]=np.clip(a[...,3]*g,0,255).astype('u1');return Image.fromarray(a,'RGBA')
def bleed(img):
    a=np.array(img);al=a[...,3]>150;a[~al,:3]=(np.clip(hcol,0,1)*225).astype('u1');return Image.fromarray(a,'RGBA')
at.paste(bleed(tint(Image.open(D+f'proxies/hair/{C["hair"]}.webp').resize((1024,768),Image.LANCZOS))),(0,0))
at.paste(bleed(grosso(tint(Image.open(D+f'proxies/eyebrows/{C["sob"]}.webp').resize((256,256),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.8))),1.9)),(0,768))
ey=np.asarray(Image.open(D+'textures/eye_brown.png').convert('RGBA').resize((256,256),Image.LANCZOS)).astype(float);lum=ey[...,:3].mean(-1,keepdims=True);ey[...,:3]=np.where(lum>150,ey[...,:3]*[.93,.90,.86],ey[...,:3]*.95);at.paste(Image.fromarray(ey.clip(0,255).astype('u1'),'RGBA'),(256,768))
st=rng.random((1,128))*.22+.78;st=np.repeat(st,256,0)*(1+.3*(gf2(rng.random((256,128)),(5,.4))-.5)*2);at.paste(Image.fromarray(np.dstack([np.clip(hcol[None,None]*st[...,None]*.95,0,1)*255,np.full((256,128),255.)]).astype('u1'),'RGBA'),(512,768))
if 'eyelashes' in parts:
    l=Image.open(D+'proxies/eyelashes/eyelashes02.webp').convert('RGBA').resize((128,256),Image.LANCZOS);a=np.array(l);a[...,:3]=[28,20,16];a[...,3]=np.clip(a[...,3]*.9,0,255);at.paste(Image.fromarray(a,'RGBA'),(640,768))
Z_=4;ti=Image.new('L',(256*Z_,256*Z_));tl_=Image.new('L',(256*Z_,256*Z_),128);d1_=ImageDraw.Draw(ti);d2_=ImageDraw.Draw(tl_)
for t_ in range(4):
    cx_=(t_*64+32)*Z_
    for h_ in range(58):
        i0=int(rng.integers(0,6));x0=rng.uniform(-24,24)*Z_;x1=x0*rng.uniform(.25,.75)+rng.normal()*5*Z_;L0=rng.uniform(.55,.98)*256*Z_;f_w=rng.uniform(0,6.28);pts=[(cx_+x0+(x1-x0)*(k/14)**1.5+np.sin(f_w+k*.5)*1.6*Z_*(k/14),L0*k/14) for k in range(15)];tom_=int(rng.uniform(85,175))
        for k in range(i0,14):
            lw=max(1,int(Z_*(1.7-1.1*k/14)));d1_.line(pts[k:k+2],fill=255,width=lw);d2_.line(pts[k:k+2],fill=tom_,width=lw)
ti=np.asarray(ti.resize((256,256),Image.LANCZOS)).astype(float)/255;tl_=np.asarray(tl_.resize((256,256),Image.LANCZOS)).astype(float)/128;at.paste(Image.fromarray((np.clip(np.dstack([hcol[None,None]*(.35+.72*tl_[...,None]),np.clip(ti*1.25,0,1)[...,None]]),0,1)*255).astype('u1'),'RGBA'),(768,768))
at.save(OUT+NOME+'_pelos.webp',quality=84,alpha_quality=80,method=6)
UVS['hair']=UVS['hair']*[1,.75]+[0,.25];UVS['eyebrows']=UVS['eyebrows']*.25;UVS['olhos']=UVS['olhos']*.25+[.25,0]
if 'eyelashes' in UVS:UVS['eyelashes']=UVS['eyelashes']*[.125,.25]+[.625,0]
if 'barba' in G:UVS['barba']=np.c_[(VB[:,0]*9)%1*.115+.505,(VB[:,1]*5)%1*.24+.005]
# ---------- expressões: piscar e abrir a boca ----------
def alvo(ns):
    d=np.zeros((NV,3))
    for n,w in ns:i,x=target('expression/units/caucasian/'+n);d[i]+=x*w*1e-4
    return d
PIS=alvo([('eye-left-closure',1),('eye-right-closure',1)]);BOC=alvo([('mouth-open',.3),('mouth-part-later',.15)]);ks=KDTree(len(idx))
for i in idx:ks.insert(P[i],int(i))
ks.balance()
def exprs(Vx,n):
    if n not in('pele','barba','fios_barba','eyelashes'):return np.zeros((len(Vx),6))
    R_=[]
    for v in Vx:
        q=ks.find_n(v,3);w=np.array([1/(x[2]+1e-4) for x in q]);w/=w.sum();i=[x[1] for x in q];f=1 if n=='pele' else ss(.05,.02,q[0][2]);R_.append(np.r_[(PIS[i]*w[:,None]).sum(0),(BOC[i]*w[:,None]).sum(0)*f])
    return np.array(R_)
# ---------- oclusão por vértice ----------
bpy.context.view_layer.update();AV=[];AF=[]
for n,o in G.items():
    if n in('fios_barba','mechas','borla','eyelashes'):continue
    b=len(AV);AV+=[v.co.copy() for v in o.data.vertices];AF+=[[b+i for i in p.vertices] for p in o.data.polygons]
bvt=BVHTree.FromPolygons(AV,AF);dirs=rng.normal(size=(30,3));dirs/=np.linalg.norm(dirs,axis=1)[:,None]
def ao(Vx,Nx):
    r=np.ones(len(Vx));Vu,Nu=up(Vx),up(Nx)
    for i in range(len(Vx)):
        n=Nu[i];s_=np.sign(dirs@n);dd=dirs*s_[:,None];w=dd@n;o_=Vector(Vu[i]+n*.007);h_=0
        for d,wd in zip(dd,w):
            hit=bvt.ray_cast(o_,Vector(d),.22)
            if hit[0]:h_+=wd*(1-hit[3]/.22*.6)
        r[i]=1-h_/max(w.sum(),1e-6)*.85
    return r
# ---------- malhas finais ----------
PART={'saia':0,'busto':0,'manga_l':0,'manga_r':0,'manto':1,'veu':2,'cinto':3,'sandalia':4,'borla':5}
def normais(V,T_):
    f=np.cross(V[T_[:,1]]-V[T_[:,0]],V[T_[:,2]]-V[T_[:,0]]);n=np.zeros_like(V)
    for k in range(3):np.add.at(n,T_[:,k],f)
    _,inv=np.unique(np.round(V*5000).astype(int),axis=0,return_inverse=True);inv=inv.ravel();m=np.zeros((inv.max()+1,3));np.add.at(m,inv,n);n=m[inv];return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def tri(F):return np.array([[f[0],f[k],f[k+1]] for f in F for k in range(1,len(f)-1)])
def malha(n,lod):  # -> V,N,uv,W,pano,tri
    if n in GRADES:
        a,m=GRADES[n];V=verts(G[n]).reshape(a,m,3);li=np.arange(a);co=np.arange(m)
        if lod:li=np.unique(np.r_[li[:-1][::2],a-2]);co=np.unique(np.r_[co[::3 if n in('saia','busto','cinto') else 2],m-1])
        sel=lambda X:X.reshape(a,m,-1)[np.ix_(li,co)].reshape(len(li)*len(co),-1);V_=sel(V);T_=tri(grade(np.zeros((len(li),len(co),3))));A=V_[T_];ar=np.linalg.norm(np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]),axis=1);T_=T_[ar>1e-10];N_=normais(V_,T_)
        cen=np.c_[V_[:,0]*0+V_[:,0].mean(),V_[:,1],V_[:,2]*0+V_[:,2].mean()] if n[:5]!='manga' else V.reshape(a,m,3)[li].mean(1).repeat(len(co),0)
        if ((V_-cen)*N_).sum()<0:T_=T_[:,::-1];N_=-N_
        return V_,N_,sel(UVS[n]),sel(PX[n]),sel(PANO[n]),T_
    o=G[n];me=o.data;alv={'pele':(7200,1500),'hair':(5200,1100),'barba':(1500,260),'olhos':(900,0),'sandalia':(9e9,160)}.get(n,(9e9,0))[lod]
    uvv=UVS[n];V=verts(o);F=[list(p.vertices) for p in me.polygons];T_=tri(F)
    if len(T_)>alv:
        cp=o.copy();cp.data=me.copy();sc.collection.objects.link(cp);l=cp.data.uv_layers[0] if cp.data.uv_layers else cp.data.uv_layers.new();ix=np.zeros(len(cp.data.loops),int);cp.data.loops.foreach_get('vertex_index',ix);l.data.foreach_set('uv',np.asarray(uvv,float)[ix].ravel());act(cp)
        m=cp.modifiers.new('d','DECIMATE');m.ratio=alv/len(T_)
        if n=='pele':
            vg=cp.vertex_groups.new(name='f');fx=np.clip((PIS[RV2]**2).sum(1)**.5/.002+(BOC[RV2]**2).sum(1)**.5/.004,0,1)*(1-lod*.7)
            for i in np.where(fx>.02)[0]:vg.add([int(i)],float(fx[i]),'REPLACE')
            m.vertex_group='f';m.invert_vertex_group=True
        bpy.ops.object.modifier_apply(modifier='d');me=cp.data;me.calc_loop_triangles();V0=verts(cp);ix=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',ix);uq=np.zeros(len(me.loops)*2,'f4');me.uv_layers[0].data.foreach_get('uv',uq);uq=uq.reshape(-1,2)
        key=np.c_[ix,np.round(uq*4096).astype(int)];_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();t=np.zeros(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',t);T_=inv[t].reshape(-1,3);kk=KDTree(len(V))
        for i,v in enumerate(V):kk.insert(v,i)
        kk.balance();viz=np.array([kk.find(v)[1] for v in V0]);V=V0[ix[fi]];uvv=uq[fi];wx=PX[n][viz][ix[fi]];nn=NOR[n][viz][ix[fi]] if n in NOR else normais(V,T_);return V,nn,uvv,wx,np.tile([.5,0,0],(len(V),1)),T_
    return V,(NOR[n] if n in NOR else normais(V,T_)),np.asarray(uvv),PX[n],PANO.get(n,np.tile([.5,0,0],(len(V),1))),T_
GR={'pele':['pele'],'pelos':['hair','mechas','eyebrows','olhos','eyelashes','barba','fios_barba'],'roupa':['saia','busto','manga_l','manga_r','manto','veu','cinto','sandalia','borla']}
blob=b'';meta={'versao':2,'ossos':[[n,p,np.round(bones[n],4).tolist()] for n,p in hier],'altura':round(float(ALT),3),'S':round(float(S),4),'cz':round(float(IO[2]),4),'cs':round(float(CZ[-1]),4),'cinto':round(float(WA),4),'barra':round(float(HEM),4),'manto':int('manto' in G),'boca':round(float(yn-.475*um),4),'olho':[0,round(float(parts['olhos']['P'][:,1].mean()),4),round(float(parts['olhos']['P'][:,2].mean()),4)],'nariz':np.round(nt,4).tolist(),'queixo':round(float(ch),4),'niveis':[]}
def pack(a):
    global blob
    while len(blob)%4:blob+=b'\0'
    o=len(blob);blob+=a.tobytes();return [o,int(a.size)]
for lod in(0,1):
    nv={}
    for g,ns in GR.items():
        acc=[[] for _ in range(8)];off=0
        for n in ns:
            if n not in G or (lod and n in('borla','eyebrows','olhos','eyelashes','mechas','fios_barba')):continue
            V,nn,uv,wx,pa,ix=malha(n,lod)
            if lod and n=='hair' and C.get('veu'):k_=ix[0];V,nn,uv,wx,pa,ix=V[k_]*0+B['head'],nn[k_],uv[k_],wx[k_],pa[k_],np.array([[0,1,2]])  # de longe o véu cobre tudo
            if not len(ix):continue
            nn=nn/np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);acc[0].append(V);acc[1].append(nn);acc[2].append(uv);acc[3].append(np.c_[np.maximum(ao(V,nn),.78 if n in('mechas','fios_barba') else .62 if n=='hair' else 0).clip(0,.84 if n=='hair' else 1) if n not in('olhos','eyelashes') else np.full(len(V),.92),np.full(len(V),PART.get(n,9)/10)]);acc[4].append(wx);acc[5].append(ix+off);acc[6].append(pa);acc[7].append(exprs(V,n));off+=len(V)
        V,nn,uv,col,Wt=[np.concatenate(x) for x in acc[:5]];ix=np.concatenate(acc[5]);pa=np.concatenate(acc[6]);ex=np.concatenate(acc[7])
        o4=np.argsort(-Wt,1)[:,:4];w4=np.take_along_axis(Wt,o4,1);w4/=np.maximum(w4.sum(1,keepdims=True),1e-9);wi=np.round(w4*255).astype(int);wi[:,0]+=255-wi.sum(1)
        p4=lambda a:np.c_[a,np.zeros(len(a))];nv[g]=dict(v=len(V),pos=pack(np.round(V*16000).astype('<i2')),nor=pack(np.clip(nn*127,-127,127).astype('i1')),uv=pack(np.round(uv*4096).clip(-32767,32767).astype('<i2')),cor=pack((np.clip(col,0,1)*255).astype('u1')),oss=pack(o4.astype('u1')),pes=pack(wi.astype('u1')),idx=pack(ix.ravel().astype('<u2')))
        if g=='roupa':nv[g]['pano']=pack((np.clip(p4(pa),0,1)*255).round().astype('u1'))
        elif not lod:nv[g]['pis']=pack((np.clip(p4(ex[:,:3])/.03,-1,1)*127).round().astype('i1'));nv[g]['boc']=pack((np.clip(p4(ex[:,3:])/.03,-1,1)*127).round().astype('i1'))
    meta['niveis'].append(nv)
h=json.dumps(meta).encode();h+=b' '*(-len(h)%4);import base64;b_=base64.b64encode(struct.pack('<I',len(h))+h+blob).decode();open(OUT+NOME+'.json','w').write('[\n'+',\n'.join(json.dumps(b_[i:i+4000]) for i in range(0,len(b_),4000))+'\n]\n')
print(NOME,'alt',round(ALT,2),[{g:(nv[g]['v'],nv[g]['idx'][1]//3) for g in nv} for nv in meta['niveis']],len(blob)//1024,'KB')
