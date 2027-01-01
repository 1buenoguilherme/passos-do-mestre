# Lê a malha-base do MakeHuman (CC0), na forma binária do projeto HumanGenWeb, e devolve um corpo já posado.
import json, struct, numpy as np, os
D=os.environ.get('HUMANGEN','hg/data')+'/'
J=lambda p:json.load(open(D+p))
mi=J('mesh.json');b=open(D+'mesh.bin','rb').read();o=0
def take(t,n):
    global o
    a=np.frombuffer(b,t,n,o);o+=a.nbytes;return a
NV=mi['vertexCount'];BASE=take('<f4',NV*3).reshape(-1,3);RV=take('<u4',mi['renderCount']);UV=take('<f4',mi['renderCount']*2).reshape(-1,2);QUADS=take('<u4',mi['quadCornerCount']).reshape(-1,4)
META=J('targets.json');DET={i['name']:i for s in META['sections'].values() for i in s}
def target(n):
    r=open(D+'targets/'+n+'.bin','rb').read();k=struct.unpack('<I',r[:4])[0]
    return np.frombuffer(r,'<u2',k,4),np.frombuffer(r,'<i2',k*3,4+2*k).reshape(-1,3)
def interp(m,v):
    out=[]
    for p in META['macro'][m]['parts']:
        if p['lowest']<v<p['highest']:
            t=(v-p['lowest'])/(p['highest']-p['lowest'])
            if p.get('low'):out.append((p['low'],1-t))
            if p.get('high'):out.append((p['high'],t))
    return out
def stack(m,det):
    c={k:interp(k,m[k]) for k in('gender','age','muscle','weight','height','proportions','cupsize','firmness')}
    R=[(r,m.get(r,0)) for r in('african','asian','caucasian')];s=sum(w for _,w in R);R=[(r,w/s) for r,w in R];S=[]
    for r,rw in R:
        for a,aw in c['age']:
            for g,gw in c['gender']:S.append((f'macrodetails/{r}-{g}-{a}',rw*gw*aw))
    for g,gw in c['gender']:
        for a,aw in c['age']:
            for mu,mw in c['muscle']:
                for w,ww in c['weight']:
                    bn=f'{g}-{a}-{mu}-{w}';bw=gw*aw*mw*ww;S.append((f'macrodetails/universal-{bn}',bw))
                    for h,hw in c['height']:S.append((f'macrodetails/height/{bn}-{h}',bw*hw))
                    if a!='baby':
                        for p,pw in c['proportions']:S.append((f'macrodetails/proportions/{bn}-{p}',bw*pw))
    for n,v in det.items():
        it=DET[n]
        for t in(it['pos'] if v>0 else it['neg']):S.append((t,abs(v)))
    return [(n,w) for n,w in S if w>.001]
def fit(data,P):
    s=np.ones(3)
    for ax,(a,bb,ref) in data['scale'].items():
        k='xyz'.index(ax);s[k]=abs(P[a][k]-P[bb][k])/ref
    F=np.array(data['fit']);i=F[:,:3].astype(int);w=F[:,3:6]
    return (P[i]*w[:,:,None]).sum(1)+F[:,6:9]*s,i,w
def rot(ax,a):
    a=np.radians(a);c,s=np.cos(a),np.sin(a)
    return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def alinhar(a,b):  # menor rotação que leva a direção a até b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+a@b)
RIG=J('rigs/game_engine.json')['bones'];NM=[x['name'] for x in RIG];rw=np.frombuffer(open(D+'rigs/game_engine.bin','rb').read(),'u1').reshape(-1,8)
WI=rw[:,:4].astype(int);WW=rw[:,4:]/255.
KEEP=NM[:23]
EXPR=[('mouth-corner-puller',.3),('eyebrows-left-inner-up',.35),('eyebrows-right-inner-up',.35)]  # semblante sereno
def human(m,det,arm=27,assets=()):
    P=BASE.copy().astype(float)
    for n,w in stack(m,det):
        i,d=target(n);P[i]+=d*(w*.001)
    for n,w in EXPR:
        i,d=target('expression/units/caucasian/'+n);P[i]+=d*(w*.001)
    P*=.1
    parts={'corpo':dict(P=P,src=None)}
    for kind,name in assets:
        d=J('eye.json') if kind=='olhos' else J(f'proxies/{kind}/{name}.json')
        f,i,w=fit(d,P*10);f*=.1;parts[kind]=dict(d=d,P=f,i=i,w=w)
    head={}
    for x in RIG:head[x['name']]=P[x['head']].mean(0) if x['head'] else head[x['parent']].copy()
    # pesos densos
    W=np.zeros((NV,len(NM)));
    for k in range(4):np.add.at(W,(np.arange(NV),WI[:,k]),WW[:,k])
    W/=np.maximum(W.sum(1,keepdims=True),1e-6)
    # pose de descanso: braços quase verticais, dedos relaxados
    loc={}
    for s,g in(('l',1),('r',-1)):
        ab=np.radians(arm);d1=np.array([g*np.sin(ab),-np.cos(ab),.0]);d2=np.array([g*.05,-1,.2])
        R1=alinhar(head['lowerarm_'+s]-head['upperarm_'+s],d1);R2=alinhar(head['hand_'+s]-head['lowerarm_'+s],d2)
        loc['upperarm_'+s]=R1;loc['lowerarm_'+s]=R1.T@R2
        v=head['foot_'+s]-head['thigh_'+s];loc['thigh_'+s]=rot('z',-g*np.degrees(np.arctan2(abs(v[0]),-v[1]))*.85);loc['foot_'+s]=loc['thigh_'+s].T
        for f in('index','middle','ring','pinky'):
            # eixo de flexão: perpendicular ao dedo e ao plano da palma, no espaço do mundo
            a=head[f'{f}_02_{s}']-head[f'{f}_01_{s}'];a/=np.linalg.norm(a);ac=head[f'pinky_01_{s}']-head[f'index_01_{s}'];ac/=np.linalg.norm(ac)
            for k,ang in((1,16),(2,24),(3,16)):
                t=np.radians(ang)*g*1.0;K=np.array([[0,-ac[2],ac[1]],[ac[2],0,-ac[0]],[-ac[1],ac[0],0]]);loc[f'{f}_0{k}_{s}']=np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
    G={};
    for x in RIG:
        n=x['name'];L=loc.get(n,np.eye(3));h=head[n]
        if x['parent']:
            R0,t0=G[x['parent']];G[n]=(R0@L,t0+R0@h-R0@L@h)
        else:G[n]=(L,h-L@h)
    Rs=np.array([G[n][0] for n in NM]);ts=np.array([G[n][1] for n in NM])
    def pose(V,w):return np.einsum('vb,bij,vj->vi',w,Rs,V)+w@ts
    nh={n:G[n][0]@head[n]+G[n][1] for n in NM}
    for k,p in parts.items():
        w=W if k=='corpo' else (W[p['i']]*p['w'][:,:,None]).sum(1);w=np.maximum(w,0);w/=np.maximum(w.sum(1,keepdims=True),1e-6)
        p['P']=pose(p['P'],w);r=np.zeros((len(w),23));
        for j,n in enumerate(NM):
            q=n
            while q not in KEEP:q=RIG[NM.index(q)]['parent']
            r[:,KEEP.index(q)]+=w[:,j]
        p['W']=r
    y0=parts['corpo']['P'][np.unique(RV)][:,1].min()
    for p in parts.values():p['P'][:,1]-=y0
    return parts,{n:nh[n]-[0,y0,0] for n in KEEP},[(x['name'],x['parent']) for x in RIG[:23]]
