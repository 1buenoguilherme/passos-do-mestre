{
const CHAVE='biblia-em-um-ano',$=s=>document.querySelector(s),tela=$('#tela');
// parou: {'tudo-10-biblia':{'0':12}} = no dia 0, leu os 12 primeiros versículos.
// cfg: escolha em uso; cfg.inicio é a data do dia 1, e cada leitura cai num dia do calendário. lidos: {'tudo-10-biblia':{'0':'2027-01-02'}} guarda cada plano à parte
let S={cfg:null,lidos:{},parou:{},letra:20},IND,dias=[],rasc={obra:'tudo',min:10,ordem:'biblia'};
try{const v=JSON.parse(localStorage.getItem(CHAVE));if(v)S={...S,...v}}catch{}
for(const k in S.parou){const x=S.parou[k];if('dia' in x)S.parou[k]={[x.dia]:x.n}} // formato antigo
const salva=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(S))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const daqui=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d};
const data=d=>d.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'});
const chave=c=>`${c.obra}-${c.min}-${c.obra==='tudo'?c.ordem:'biblia'}`;
const lidos=()=>S.lidos[chave(S.cfg)]||={};
const minutos=d=>Math.max(1,Math.round(d.palavras/PPM))+' min';
const nomes=d=>d.trechos.map(t=>nomeTrecho(IND,t)).join(' · ');
const prazo=n=>n<60?`${n} dias`:n===365?'1 ano':n>700?'2 anos':`${Math.round(n/30.4)} meses`;
const leuHoje=()=>Object.values(lidos()).includes(iso(new Date()));
function seguidos(){const s=new Set(Object.values(lidos()));let n=0,d=leuHoje()?0:-1;while(s.has(iso(daqui(d)))){n++;d--}return n}
// Versículos de um dia, em ordem, com as palavras somadas até cada um
function versosDia(d){
  const l=[];let soma=0;
  for(const t of d.trechos)for(let c=t.c1;c<=t.c2;c++)for(let v=c===t.c1?t.v1:1,z=c===t.c2?t.v2:IND[t.b].caps[c-1].length;v<=z;v++)l.push({b:t.b,c,v,soma:soma+=Math.abs(IND[t.b].caps[c-1][v-1])});
  return l;
}
const parou=i=>S.parou[chave(S.cfg)]?.[i]||0; // quantos versículos do dia já leu
const ref=x=>`${IND[x.b].nome} ${x.c}:${x.v}`;
const num=n=>n.toLocaleString('pt-BR');
const falta=(l,n)=>({v:l.length-n,min:Math.max(1,Math.round((l.at(-1).soma-(n?l[n-1].soma:0))/PPM))});
const txtFalta=f=>`${f.v===1?'Falta 1 versículo':`Faltam ${f.v} versículos`}, cerca de ${f.min} min`;
const conclui=i=>{lidos()[i]=iso(new Date());if(parou(i))delete S.parou[chave(S.cfg)][i];salva()};
const deIso=s=>{const [a,m,d]=s.split('-').map(Number);return new Date(a,m-1,d,12)};
const mais=(s,n)=>{const d=deIso(s);d.setDate(d.getDate()+n);return d};
const distancia=(s,t)=>Math.round((deIso(t)-deIso(s))/864e5);
const diaHoje=()=>distancia(S.cfg.inicio,iso(new Date())); // posição de hoje no plano, a partir de 0
const curta=d=>d.toLocaleDateString('pt-BR',{day:'numeric',month:'long'});
// Em janeiro, o plano de um ano acompanha o ano desde o dia 1. Nos outros casos, começa hoje.
const inicioPadrao=n=>{const h=new Date();return n===365&&h.getMonth()===0?`${h.getFullYear()}-01-01`:iso(h)};

// Estrada: linha central com largura que diminui ao longe
const eixo=t=>({x:640+62*t+Math.sin(t*9.2+.4)*(120*(1-t)**.8+6),y:704-322*(1-(1-t)**1.7),l:46*(1-t)**1.5+2.5});
function cena(p){
  const esq=[],dir=[],meio=[];
  for(let i=0;i<=60;i++){const e=eixo(i/60);esq.push(`${e.x-e.l} ${e.y}`);dir.unshift(`${e.x+e.l} ${e.y}`);meio.unshift(`${e.x+e.l*.6} ${e.y}`)}
  $('#via').setAttribute('d','M'+esq.concat(dir).join('L')+'z');
  $('#via2').setAttribute('d','M'+dir.slice().reverse().concat(meio).join('L')+'z');
  const t=.1+.86*p,e=eixo(t);let h='';
  for(let k=0,a=.02;a<t-.02;a+=.02,k++){const q=eixo(a);h+=`<ellipse cx="${q.x+(k%2?1:-1)*q.l*.2}" cy="${q.y}" rx="${q.l*.1+.8}" ry="${q.l*.06+.6}"/>`}
  $('#passos').innerHTML=h;$('#eu').setAttribute('transform',`translate(${e.x} ${e.y}) scale(${.34+1.1*(1-t)**1.3})`);
}
const topo=(h)=>`<section id="topo">${$('#cena').innerHTML}<div class="band">${h}</div></section>`;

function escolha(){
  const c=S.cfg?{...S.cfg}:rasc,op=(nome,v,t,s)=>`<label><input type="radio" id="${nome}-${v}" name="${nome}" value="${v}" ${String(c[nome])===String(v)?'checked':''}><b>${t}</b>${s?`<span id="s-${nome}-${v}">${s}</span>`:''}</label>`;
  return `<section class="band" id="plano"><form id="fplano"><h2>${S.cfg?'Mudar o plano':'Monte do seu jeito'}</h2>
  <fieldset><legend>O que ler</legend><div class="ops">${Object.entries(OBRAS).map(([k,o])=>op('obra',k,o.nome,o.sub)).join('')}</div></fieldset>
  <fieldset><legend>Tempo por dia</legend><div class="ops min">${[5,10,15,20,30].map(m=>op('min',m,m+' min',' ')).join('')}</div></fieldset>
  <fieldset id="ford"><legend>Em que ordem</legend><div class="ops">${op('ordem','biblia','Do começo ao fim','De Gênesis a Apocalipse')}${op('ordem','junto','Antigo e Novo juntos','Todo dia um trecho de cada Testamento')}</div></fieldset>
  <fieldset><legend><label for="inicio">Data do dia 1</label></legend><input type="date" id="inicio" style="max-width:240px"></fieldset>
  <p class="res" id="res" aria-live="polite"></p><div class="row"><button id="bplano">${S.cfg?'Usar este plano':'Começar'}</button>${S.cfg?'<button type="button" class="alt" id="zera">Zerar o progresso</button>':''}</div></form></section>`;
}
function ligaEscolha(){
  const f=$('#fplano'),di=$('#inicio'),le=()=>({obra:f.elements.obra.value,min:+f.elements.min.value,ordem:f.elements.ordem.value});let mexeu=false;
  const mostra=()=>{const c=le();if(!S.cfg)rasc=c;$('#ford').hidden=c.obra!=='tudo';
    for(const m of[5,10,15,20,30])$('#s-min-'+m).textContent=prazo(fazPlano(IND,{...c,min:m}).length);
    const d=fazPlano(IND,c),n=Object.keys(S.lidos[chave(c)]||{}).length;
    if(!mexeu||!di.value)di.value=S.cfg&&chave(c)===chave(S.cfg)?S.cfg.inicio:inicioPadrao(d.length);
    $('#res').textContent=`${d.length} dias de leitura, de ${data(deIso(di.value))} a ${data(mais(di.value,d.length-1))}.${n?` Você já leu ${n} neste plano.`:''}`};
  f.addEventListener('change',e=>{if(e.target===di)mexeu=true;mostra()});mostra();
  f.addEventListener('submit',e=>{e.preventDefault();usa({...le(),inicio:di.value})});
  const z=$('#zera');if(z)z.onclick=()=>{if(z.dataset.ok){S.lidos[chave(S.cfg)]={};delete S.parou[chave(S.cfg)];salva();mostraTela();return}z.dataset.ok=1;z.textContent='Toque de novo para apagar o progresso'};
}
function usa(c){S.cfg=c;dias=fazPlano(IND,c);salva();mostraTela()}

let marcados=null; // dias marcados de uma vez, para poder desfazer
function hoje(){
  if(!S.cfg){
    const pl=fazPlano(IND,{obra:'tudo',min:10,ordem:'biblia'}),ini=inicioPadrao(pl.length),k=distancia(ini,iso(new Date()));
    tela.innerHTML=topo(`<h1>A Bíblia inteira em 10 minutos por dia</h1><p>Hoje, ${curta(new Date())}, é o dia ${k+1} de ${pl.length}: ${esc(nomes(pl[k]))}.</p><button class="b" id="ja">Começar</button>`)+escolha();
    $('#ja').onclick=()=>usa({obra:'tudo',min:10,ordem:'biblia',inicio:ini});cena(0);ligaEscolha();return;
  }
  const L=lidos(),n=Object.keys(L).length,N=dias.length,c=diaHoje(),fim=data(mais(S.cfg.inicio,N-1));
  const atras=dias.map((_,k)=>k).filter(k=>k<c&&!L[k]),livre=dias.findIndex((_,k)=>!L[k]);
  // leitura em destaque: a de hoje; se já foi feita, uma atrasada; se não há, a próxima
  const deHoje=c>=0&&c<N&&!L[c],i=deHoje?c:atras.length?atras[0]:livre,d=dias[i],l=d&&versosDia(d),np=d?parou(i):0;
  const faltam=Math.max(0,Math.min(N,N-c-(L[c]?1:0))),versos=dias.reduce((s,x,k)=>s+(L[k]?0:versosDia(x).length-parou(k)),0),seg=seguidos();
  const rotulo=()=>deHoje?`Hoje, ${curta(new Date())}: dia ${i+1} de ${N}`:`${L[c]?'A leitura de hoje está feita. ':c<0?`O plano começa em ${curta(deIso(S.cfg.inicio))}. `:c>=N?'O prazo do plano terminou. ':''}${i<c?'Atrasada':'A próxima'}: dia ${i+1}, ${curta(mais(S.cfg.inicio,i))}`;
  tela.innerHTML=topo(!d?`<h1>Você chegou ao fim da estrada</h1><p>${OBRAS[S.cfg.obra].nome}: ${N} leituras concluídas.</p><a class="b" href="#biblia">Abrir a Bíblia</a>`
    :`<p>${rotulo()}</p><h1>${esc(nomes(d))}</h1><p>${np?`Você parou em ${esc(ref(l[np-1]))}. ${txtFalta(falta(l,np))}.`:`${l.length} versículos, cerca de ${minutos(d)}`}</p><a class="b" href="#dia-${i+1}">${np?'Continuar de onde parei':deHoje?'Ler agora':i<c?'Pôr em dia':'Adiantar a leitura'}</a>`)
   +`<section class="band num"><p><b>${Math.floor(n/N*100)}%</b>do caminho</p><p><b>${num(faltam)}</b>${faltam===1?'dia que falta':'dias que faltam'}</p><p><b>${num(versos)}</b>${versos===1?'versículo que falta':'versículos que faltam'}</p><p><b>${seg}</b>${seg===1?'dia seguido':'dias seguidos'}</p></section>`
   +(!d?'':`<section class="band" style="padding-bottom:0">${marcados?`<p class="res" role="status">${marcados.length===1?'Marquei 1 dia como lido.':`Marquei ${marcados.length} dias como lidos.`} <button class="alt" id="desfaz">Desfazer</button></p>`:''}${pendentes(atras,N)}${parada(i)}<p class="res" style="margin-top:28px">O plano termina em ${fim}.</p>${ultimo(L)}</section>`)+escolha();
  cena(n/N);ligaEscolha();if(!d)return;
  ligaParada(i);
  const t=$('#jali'),e=$('#deslocar'),z=$('#desfaz');
  if(t)t.onclick=()=>{for(const k of atras)L[k]=iso(mais(S.cfg.inicio,k));marcados=atras;salva();mostraTela()};
  if(z)z.onclick=()=>{for(const k of marcados)delete L[k];marcados=null;salva();mostraTela()};
  if(e)e.onclick=()=>{S.cfg.inicio=iso(daqui(-atras[0]));salva();mostraTela()};
}
function pendentes(at,N){
  if(!at.length)return '';
  const novo=data(mais(iso(daqui(-at[0])),N-1)),cinco=at.slice(0,5);
  return `<div class="atras"><h2>${at.length===1?'1 leitura atrasada':`${at.length} leituras atrasadas`}</h2><ul>${cinco.map(k=>{const p=parou(k),l=versosDia(dias[k]);return `<li><a class="lk" href="#dia-${k+1}">Dia ${k+1}, ${curta(mais(S.cfg.inicio,k))}: ${esc(nomes(dias[k]))}</a><span>${p?txtFalta(falta(l,p)):`${l.length} versículos, ${minutos(dias[k])}`}</span></li>`}).join('')}</ul>${at.length>5?`<p>E mais ${at.length-5}.</p>`:''}
  <div class="row"><button id="jali">${at.length===1?'Já li essa':'Já li todas'}</button><button class="alt" id="deslocar">Continuar sem atraso</button></div><p class="sub">"Continuar sem atraso" traz o dia ${at[0]+1} para hoje, e o plano passa a terminar em ${novo}.</p></div>`;
}
function ultimo(L){
  const k=Math.max(-1,...Object.keys(L).map(Number));
  return k<0?'':`<p style="margin-top:10px"><a class="lk" href="#dia-${k+1}">Rever o dia ${k+1}</a></p>`;
}
// "Não conseguiu ler tudo?": a pessoa diz os minutos ou o versículo, e o site calcula o que falta
function parada(i){
  const n=parou(i);
  return `<form id="fpar" class="par"><h2>Não conseguiu ler tudo?</h2><p>Diga quantos minutos leu e o site calcula onde você parou. Se souber o versículo certo, é só ajustar.</p>
  <div class="campos"><label>Minutos que leu<input id="pmin" type="number" inputmode="numeric" min="0" max="600"></label><label>Parou no capítulo<select id="pcap"></select></label><label>Versículo<select id="pver"></select></label></div>
  <p class="res" id="pres" aria-live="polite"></p><div class="row"><button id="psalva">Salvar onde parei</button>${n?'<button type="button" class="alt" id="papaga">Apagar a marcação</button>':''}</div></form>`;
}
function ligaParada(i){
  const l=versosDia(dias[i]),cap=$('#pcap'),ver=$('#pver'),caps=[...new Set(l.map(x=>x.b+'-'+x.c))];let n=parou(i);
  cap.innerHTML=caps.map(k=>{const [b,c]=k.split('-');return `<option value="${k}">${esc(IND[b].nome)} ${c}</option>`}).join('');
  const enche=()=>{ver.innerHTML=l.map((x,j)=>x.b+'-'+x.c===cap.value?`<option value="${j+1}">${x.v}</option>`:'').join('')};
  const conta=()=>{$('#psalva').disabled=!n;$('#pres').textContent=!n?`A leitura do dia tem ${l.length} versículos.`:n===l.length?'Você leu tudo. Ao salvar, o dia fica concluído.':`Você parou em ${ref(l[n-1])}. ${txtFalta(falta(l,n))} para fechar o dia.`};
  const mostra=()=>{const x=l[Math.max(n,1)-1];cap.value=x.b+'-'+x.c;enche();ver.value=Math.max(n,1);conta()};
  $('#pmin').oninput=e=>{const w=(+e.target.value||0)*PPM;n=w>=l.at(-1).soma?l.length:l.filter(x=>x.soma<=w).length;if(w>0)n=Math.max(1,n);mostra()};
  cap.onchange=()=>{enche();n=+ver.value;conta()};ver.onchange=()=>{n=+ver.value;conta()};
  $('#fpar').onsubmit=e=>{e.preventDefault();if(!n)return;if(n===l.length)conclui(i);else{(S.parou[chave(S.cfg)]||={})[i]=n;salva()}
    if(location.hash&&location.hash!=='#hoje')location.hash='hoje';else mostraTela()};
  const a=$('#papaga');if(a)a.onclick=()=>{delete S.parou[chave(S.cfg)][i];salva();mostraTela()};
  mostra();
}
const cache={};
const livro=id=>cache[id]||=fetch(`livros/${id}.json`).then(r=>{if(!r.ok)throw r.status;return r.json()}).catch(e=>{delete cache[id];throw e});
async function texto(ts){
  const ls=await Promise.all(ts.map(t=>livro(IND[t.b].id)));let h='';
  ts.forEach((t,k)=>{for(let c=t.c1;c<=t.c2;c++){const vs=ls[k][c-1];h+=`<h2>${esc(IND[t.b].nome)}${vs&&ls[k].length>1?' '+c:''}</h2>`;
    for(let v=c===t.c1?t.v1:1,z=c===t.c2?t.v2:vs.length;v<=z;v++)h+=vs[v-1]?`<p data-v><sup>${v}</sup>${esc(vs[v-1])}</p>`:`<p class="falta" data-v><sup>${v}</sup>Este versículo não está nos manuscritos que a tradução segue.</p>`}});
  return h;
}
let vez=0,dataTela='';
async function poe(ts){
  const m=++vez,a=$('#txt');
  try{const h=await texto(ts);if(m===vez){a.innerHTML=h;const f=$('.fim');if(f)f.hidden=false}}
  catch{if(m===vez){a.innerHTML='<p>Não deu para carregar o texto. Confira a internet.</p><button id="denovo">Tentar de novo</button>';$('#denovo').onclick=()=>poe(ts)}}
}
function dia(i){
  if(!S.cfg||!dias[i]){location.hash='hoje';return}
  const d=dias[i],ok=lidos()[i],l=versosDia(d),np=ok?0:parou(i);
  tela.innerHTML=`<article class="ler"><header><p class="sub">Dia ${i+1} de ${dias.length}, ${curta(mais(S.cfg.inicio,i))}. São ${l.length} versículos, cerca de ${minutos(d)}</p><h1>${esc(nomes(d))}</h1></header><div class="txt" id="txt"><p class="falta">Abrindo o texto…</p></div>
  <div class="fim" hidden>${ok?`<p>Você já marcou este dia como lido.</p><div class="row">${dias[i+1]?`<a class="b" href="#dia-${i+2}">Ir para o dia ${i+2}</a>`:''}<button class="alt" id="marca">Desmarcar</button></div>`:`<button id="marca">Concluir o dia ${i+1}</button>${parada(i)}`}</div></article>`;
  if(!ok)ligaParada(i);
  $('#marca').onclick=()=>{if(ok){delete lidos()[i];salva();dia(i)}else{conclui(i);location.hash='hoje'}};
  poe(d.trechos).then(()=>{ // quem parou no meio volta direto ao próximo versículo
    const ps=document.querySelectorAll('#txt p[data-v]');if(!np||ps.length!==l.length)return;
    for(let k=0;k<np;k++)ps[k].classList.add('ja');
    ps[np].insertAdjacentHTML('beforebegin',`<p class="aqui" id="aqui">Continue daqui. ${txtFalta(falta(l,np))}.</p>`);$('#aqui').scrollIntoView();
  });
}
function biblia(){
  const g=(a,b)=>IND.slice(a,b).map(l=>`<a class="b alt" href="#${l.id}">${esc(l.nome)}</a>`).join('');
  tela.innerHTML=`<section class="band"><h1 style="font-size:36px;margin-bottom:24px">Abrir um livro</h1><h2>Antigo Testamento</h2><div class="livros">${g(0,39)}</div><h2>Novo Testamento</h2><div class="livros">${g(39,66)}</div></section>`;
}
function capitulo(b,c){
  const l=IND[b],n=l.caps.length;
  if(!c&&n>1){tela.innerHTML=`<section class="band"><h1 style="font-size:36px">${esc(l.nome)}</h1><div class="caps">${l.caps.map((_,i)=>`<a class="b alt" href="#${l.id}-${i+1}">${i+1}</a>`).join('')}</div></section>`;return}
  c=c||1;if(c>n){location.hash=l.id;return}
  const ir=(x,y,t)=>`<a class="b alt" href="#${IND[x].id}-${y}">${t} ${esc(IND[x].nome)} ${y}</a>`;
  tela.innerHTML=`<article class="ler"><div class="txt" id="txt"><p class="falta">Abrindo o texto…</p></div><div class="fim" hidden><div class="row">${c>1?ir(b,c-1,'Voltar a'):b?ir(b-1,IND[b-1].caps.length,'Voltar a'):''}${c<n?ir(b,c+1,'Seguir para'):IND[b+1]?ir(b+1,1,'Seguir para'):''}</div></div></article>`;
  poe([{b,c1:c,v1:1,c2:c,v2:l.caps[c-1].length}]);
}
function mostraTela(){
  dataTela=iso(new Date());
  vez++;
  const h=location.hash.slice(1),[a,n]=h.split('-'),b=IND.findIndex(l=>l.id===a);
  const aba=b>=0||a==='biblia'?'biblia':'hoje';
  document.querySelectorAll('nav a').forEach(x=>x.hash==='#'+aba?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
  $('.tam').style.visibility=a==='dia'||b>=0?'':'hidden';
  if(b>=0)capitulo(b,+n||0);else if(a==='biblia')biblia();else if(a==='dia')dia(n-1);else hoje();
  if(a==='dia'||b>=0||a==='biblia')marcados=null;
  scrollTo(0,0);
}
// Aberta de um dia para o outro, a tela Hoje se atualiza
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&IND&&dataTela!==iso(new Date())&&/^(#hoje)?$/.test(location.hash))mostraTela()});
const letra=x=>{S.letra=Math.min(30,Math.max(16,S.letra+x));document.documentElement.style.setProperty('--f',S.letra+'px');salva()};
$('#menor').onclick=()=>letra(-2);$('#maior').onclick=()=>letra(2);letra(0);
function abre(){
  fetch('indice.json').then(r=>{if(!r.ok)throw r.status;return r.json()}).then(j=>{
    IND=j;if(S.cfg&&OBRAS[S.cfg.obra]){
      dias=fazPlano(IND,S.cfg);
      if(!S.cfg.inicio){ // plano salvo antes de existir a data: deduz pela primeira leitura
        const p=inicioPadrao(dias.length),ls=Object.entries(lidos()).map(([k,d])=>iso(mais(d,-k))).sort();
        S.cfg.inicio=ls[0]&&ls[0]<p?ls[0]:p;salva();
      }
    }else S.cfg=null;
    addEventListener('hashchange',()=>{mostraTela();tela.focus({preventScroll:true})});mostraTela();
  }).catch(()=>{tela.innerHTML='<div class="band"><p>Não deu para abrir a Bíblia. Confira a internet.</p><p><button id="denovo">Tentar de novo</button></p></div>';$('#denovo').onclick=abre});
}
abre();
}
