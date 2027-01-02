// Divide a Bíblia em dias de leitura. Sem tela aqui: dá para testar no Node.
const PPM=191; // palavras por minuto, em ritmo calmo
const OBRAS={
  tudo:{nome:'Bíblia inteira',sub:'66 livros, de Gênesis a Apocalipse',de:[[0,66]]},
  nt:{nome:'Novo Testamento',sub:'27 livros, de Mateus a Apocalipse',de:[[39,66]]},
  evan:{nome:'Os quatro Evangelhos',sub:'Mateus, Marcos, Lucas e João',de:[[39,43]]},
  sapi:{nome:'Salmos e Provérbios',sub:'Oração e sabedoria',de:[[18,20]]}
};
// Todos os versículos de um intervalo de livros, com a soma de palavras até cada um
function versos(indice,[a,b]){
  const l=[];let soma=0;
  for(let i=a;i<b;i++)indice[i].caps.forEach((c,ci)=>c.forEach((p,vi)=>{
    soma+=Math.abs(p);l.push({b:i,c:ci+1,v:vi+1,soma,corte:vi===c.length-1?0:p>=0?.45:1});
  }));
  return l;
}
// Corta a lista em n partes perto da mesma duração, de preferência no fim de um capítulo
function corta(l,n,folga){
  const total=l.at(-1).soma,partes=[];let ini=0,j=0;
  for(let d=1;d<n;d++){
    const alvo=total*d/n,max=l.length-1-(n-d);
    while(j<max&&l[j].soma<alvo-folga)j++;
    let fim=Math.max(ini,Math.min(j,max)),menor=Infinity;
    for(let k=Math.max(ini,j-1);k<=max&&l[k].soma<=alvo+folga;k++){
      const custo=Math.abs(l[k].soma-alvo)/folga*.6+l[k].corte;
      if(l[k].soma>=alvo-folga&&custo<menor){menor=custo;fim=k}
    }
    partes.push([ini,fim]);ini=fim+1;
  }
  partes.push([ini,l.length-1]);return partes;
}
// -> [{palavras, trechos:[{b,c1,v1,c2,v2}]}], um item por dia
function fazPlano(indice,{obra,min,ordem}){
  const de=obra==='tudo'&&ordem==='junto'?[[0,39],[39,66]]:OBRAS[obra].de;
  const filas=de.map(f=>versos(indice,f)),total=filas.reduce((s,l)=>s+l.at(-1).soma,0);
  const n=Math.ceil(total/(min*PPM)),dias=Array.from({length:n},()=>({palavras:0,trechos:[]}));
  for(const l of filas){
    const media=l.at(-1).soma/n;
    corta(l,n,Math.min(.12*min*PPM,.3*media)).forEach(([a,z],d)=>{
      dias[d].palavras+=l[z].soma-(a?l[a-1].soma:0);
      for(let k=a;k<=z;k++){
        const x=l[k],t=dias[d].trechos.at(-1);
        if(t&&t.b===x.b){t.c2=x.c;t.v2=x.v}else dias[d].trechos.push({b:x.b,c1:x.c,v1:x.v,c2:x.c,v2:x.v});
      }
    });
  }
  return dias;
}
function nomeTrecho(indice,t){
  const {nome,caps}=indice[t.b],cheio=t.v1===1&&t.v2===caps[t.c2-1].length;
  if(cheio&&caps.length===1)return nome;
  if(cheio)return t.c1===t.c2?`${nome} ${t.c1}`:`${nome} ${t.c1} ${t.c2===t.c1+1?'e':'a'} ${t.c2}`;
  if(t.c1===t.c2)return `${nome} ${t.c1}:${t.v1}${t.v2>t.v1?'-'+t.v2:''}`;
  return `${nome} ${t.c1}:${t.v1} a ${t.c2}:${t.v2}`;
}
if(typeof module!=='undefined')module.exports={PPM,OBRAS,fazPlano,nomeTrecho};
