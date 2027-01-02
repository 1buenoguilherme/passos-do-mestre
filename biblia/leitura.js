{
const CHAVE='biblia-em-um-ano',$=s=>document.querySelector(s),tela=$('#tela');
// cfg: escolha em uso. lidos: {'tudo-10-biblia':{'0':'2027-01-02'}} guarda cada plano à parte
let S={cfg:null,lidos:{},letra:20},IND,dias=[],rasc={obra:'tudo',min:10,ordem:'biblia'};
try{const v=JSON.parse(localStorage.getItem(CHAVE));if(v)S={...S,...v}}catch{}
const salva=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(S))}catch{}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const daqui=n=>{const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return d};
const data=d=>d.toLocaleDateString('pt-BR',{day:'numeric',month:'long',year:'numeric'});
const chave=c=>`${c.obra}-${c.min}-${c.obra==='tudo'?c.ordem:'biblia'}`;
const lidos=()=>S.lidos[chave(S.cfg)]||={};
const minutos=d=>Math.max(1,Math.round(d.palavras/PPM))+' min';
const nomes=d=>d.trechos.map(t=>nomeTrecho(IND,t)).join(' · ');
const proximo=()=>dias.findIndex((_,i)=>!lidos()[i]);
const prazo=n=>n<60?`${n} dias`:n===365?'1 ano':n>700?'2 anos':`${Math.round(n/30.4)} meses`;
const leuHoje=()=>Object.values(lidos()).includes(iso(new Date()));
function seguidos(){const s=new Set(Object.values(lidos()));let n=0,d=leuHoje()?0:-1;while(s.has(iso(daqui(d)))){n++;d--}return n}
const termina=n=>data(daqui(n-1));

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
  <p class="res" id="res" aria-live="polite"></p><div class="row"><button id="bplano">${S.cfg?'Usar este plano':'Começar hoje'}</button>${S.cfg?'<button type="button" class="alt" id="zera">Zerar o progresso</button>':''}</div></form></section>`;
}
function ligaEscolha(){
  const f=$('#fplano'),le=()=>({obra:f.elements.obra.value,min:+f.elements.min.value,ordem:f.elements.ordem.value});
  const mostra=()=>{const c=le();if(!S.cfg)rasc=c;$('#ford').hidden=c.obra!=='tudo';
    for(const m of[5,10,15,20,30])$('#s-min-'+m).textContent=prazo(fazPlano(IND,{...c,min:m}).length);
    const d=fazPlano(IND,c),n=Object.keys(S.lidos[chave(c)]||{}).length;
    $('#res').textContent=`${d.length} dias de leitura. ${n?`Você já leu ${n} neste plano.`:`Começando hoje, termina em ${termina(d.length)}.`} O primeiro dia é ${nomes(d[0])}.`};
  f.addEventListener('change',mostra);mostra();
  f.addEventListener('submit',e=>{e.preventDefault();usa(le())});
  const z=$('#zera');if(z)z.onclick=()=>{if(z.dataset.ok){S.lidos[chave(S.cfg)]={};salva();mostraTela();return}z.dataset.ok=1;z.textContent='Toque de novo para apagar o progresso'};
}
function usa(c){S.cfg=c;dias=fazPlano(IND,c);salva();mostraTela()}

function hoje(){
  if(!S.cfg){
    tela.innerHTML=topo(`<h1>A Bíblia inteira em 10 minutos por dia</h1><p>São 365 leituras, com o texto completo aqui mesmo. Você lê, marca e segue a estrada.</p><button class="b" id="ja">Começar hoje</button>`)+escolha();
    $('#ja').onclick=()=>usa({obra:'tudo',min:10,ordem:'biblia'});cena(0);ligaEscolha();return;
  }
  const i=proximo(),n=Object.keys(lidos()).length,d=dias[i],feito=leuHoje(),seg=seguidos(),resta=dias.length-n;
  tela.innerHTML=topo(i<0?`<h1>Você chegou ao fim da estrada</h1><p>${OBRAS[S.cfg.obra].nome}: ${dias.length} leituras concluídas.</p><a class="b" href="#biblia">Abrir a Bíblia</a>`
    :`<p>${feito?'A leitura de hoje está feita. A próxima é o dia':'Dia'} ${i+1} de ${dias.length}</p><h1>${esc(nomes(d))}</h1><p>Cerca de ${minutos(d)} de leitura</p><a class="b" href="#dia-${i+1}">${feito?'Adiantar a leitura':'Ler agora'}</a>`)
   +`<section class="band num"><p><b>${Math.floor(n/dias.length*100)}%</b>do caminho</p><p><b>${seg}</b>${seg===1?'dia seguido':'dias seguidos'}</p><p><b>${resta}</b>${resta===1?'leitura restante':'leituras restantes'}</p></section>`
   +(i<0?'':`<section class="band" style="padding-bottom:0"><p class="res">Lendo um por dia, você termina em ${termina(resta+(feito?1:0))}. Se pular um dia, é só continuar de onde parou.</p></section>`)+escolha();
  cena(n/dias.length);ligaEscolha();
}
function lista(){
  if(!S.cfg){location.hash='hoje';return}
  const p=proximo(),L=lidos();let h='';
  for(let a=0;a<dias.length;a+=30){const z=Math.min(a+30,dias.length),f=dias.slice(a,z).filter((_,k)=>L[a+k]).length;
    h+=`<details ${p>=a&&p<z?'open':''}><summary>Dias ${a+1} a ${z}<span>${f} de ${z-a} lidos</span></summary><ol>${dias.slice(a,z).map((d,k)=>{const i=a+k;return `<li><a href="#dia-${i+1}" class="${L[i]?'ok':''} ${i===p?'hj':''}" aria-label="Dia ${i+1}, ${esc(nomes(d))}${L[i]?', lido':''}"><i></i><span>Dia ${i+1}</span><span>${esc(nomes(d))}</span><small>${minutos(d)}</small></a></li>`}).join('')}</ol></details>`}
  tela.innerHTML=`<section class="band"><h1 style="font-size:36px;margin-bottom:8px">Todos os dias</h1><p class="sub" style="margin-bottom:20px">${OBRAS[S.cfg.obra].nome}, ${S.cfg.min} minutos por dia</p>${h}</section>`;
}
const cache={};
const livro=id=>cache[id]||=fetch(`livros/${id}.json`).then(r=>{if(!r.ok)throw r.status;return r.json()}).catch(e=>{delete cache[id];throw e});
async function texto(ts){
  const ls=await Promise.all(ts.map(t=>livro(IND[t.b].id)));let h='';
  ts.forEach((t,k)=>{for(let c=t.c1;c<=t.c2;c++){const vs=ls[k][c-1];h+=`<h2>${esc(IND[t.b].nome)}${vs&&ls[k].length>1?' '+c:''}</h2>`;
    for(let v=c===t.c1?t.v1:1,z=c===t.c2?t.v2:vs.length;v<=z;v++)h+=vs[v-1]?`<p><sup>${v}</sup>${esc(vs[v-1])}</p>`:`<p class="falta"><sup>${v}</sup>Este versículo não está nos manuscritos que a tradução segue.</p>`}});
  return h;
}
let vez=0;
async function poe(ts){
  const m=++vez,a=$('#txt');
  try{const h=await texto(ts);if(m===vez){a.innerHTML=h;const f=$('.fim');if(f)f.hidden=false}}
  catch{if(m===vez){a.innerHTML='<p>Não deu para carregar o texto. Confira a internet.</p><button id="denovo">Tentar de novo</button>';$('#denovo').onclick=()=>poe(ts)}}
}
function dia(i){
  if(!S.cfg||!dias[i]){location.hash='hoje';return}
  const d=dias[i],ok=lidos()[i];
  tela.innerHTML=`<article class="ler"><header><p class="sub">Dia ${i+1} de ${dias.length}, cerca de ${minutos(d)}</p><h1>${esc(nomes(d))}</h1></header><div class="txt" id="txt"><p class="falta">Abrindo o texto…</p></div>
  <div class="fim" hidden>${ok?`<p>Você já marcou este dia como lido.</p><div class="row">${dias[i+1]?`<a class="b" href="#dia-${i+2}">Ir para o dia ${i+2}</a>`:''}<button class="alt" id="marca">Desmarcar</button></div>`:`<button id="marca">Concluir o dia ${i+1}</button>`}</div></article>`;
  $('#marca').onclick=()=>{if(ok){delete lidos()[i];salva();dia(i)}else{lidos()[i]=iso(new Date());salva();location.hash='hoje'}};
  poe(d.trechos);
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
  vez++;
  const h=location.hash.slice(1),[a,n]=h.split('-'),b=IND.findIndex(l=>l.id===a);
  const aba=b>=0||a==='biblia'?'biblia':a==='dias'||a==='dia'?'dias':'hoje';
  document.querySelectorAll('nav a').forEach(x=>x.hash==='#'+aba?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));
  $('.tam').style.visibility=a==='dia'||b>=0?'':'hidden';
  if(b>=0)capitulo(b,+n||0);else if(a==='biblia')biblia();else if(a==='dias')lista();else if(a==='dia')dia(n-1);else hoje();
  scrollTo(0,0);
}
const letra=x=>{S.letra=Math.min(30,Math.max(16,S.letra+x));document.documentElement.style.setProperty('--f',S.letra+'px');salva()};
$('#menor').onclick=()=>letra(-2);$('#maior').onclick=()=>letra(2);letra(0);
function abre(){
  fetch('indice.json').then(r=>{if(!r.ok)throw r.status;return r.json()}).then(j=>{
    IND=j;if(S.cfg&&OBRAS[S.cfg.obra])dias=fazPlano(IND,S.cfg);else S.cfg=null;
    addEventListener('hashchange',()=>{mostraTela();tela.focus({preventScroll:true})});mostraTela();
  }).catch(()=>{tela.innerHTML='<div class="band"><p>Não deu para abrir a Bíblia. Confira a internet.</p><p><button id="denovo">Tentar de novo</button></p></div>';$('#denovo').onclick=abre});
}
abre();
}
