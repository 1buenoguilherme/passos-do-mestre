// node teste_plano.js: confere que cada plano cobre todos os versículos, uma vez só e em ordem
const fs=require('fs'),P=require('../plano.js'),raiz=__dirname+'/../';
const ind=JSON.parse(fs.readFileSync(raiz+'indice.json'));let erros=0;
const ok=(c,m)=>{if(!c){erros++;console.log('ERRO',m)}};
ind.forEach(b=>{const t=JSON.parse(fs.readFileSync(`${raiz}livros/${b.id}.json`));
  ok(t.length===b.caps.length&&t.every((c,i)=>c.length===b.caps[i].length&&c.every((v,j)=>(v?v.split(' ').length:0)===Math.abs(b.caps[i][j]))),'índice difere do texto: '+b.id)});
for(const obra in P.OBRAS)for(const min of[5,10,15,20,30])for(const ordem of obra==='tudo'?['biblia','junto']:['biblia']){
  const dias=P.fazPlano(ind,{obra,min,ordem}),vistos=new Map();let antes=new Map();
  dias.forEach((d,i)=>{ok(d.trechos.length,'dia vazio '+i);let soma=0;
    for(const t of d.trechos)for(let c=t.c1;c<=t.c2;c++)for(let v=c===t.c1?t.v1:1,f=c===t.c2?t.v2:ind[t.b].caps[c-1].length;v<=f;v++){
      const k=t.b*1e6+c*1e3+v,lado=ordem==='junto'&&t.b>38?1:0;vistos.set(k,(vistos.get(k)||0)+1);ok(k>(antes.get(lado)||0),'fora de ordem');antes.set(lado,k);soma+=Math.abs(ind[t.b].caps[c-1][v-1])}
    ok(soma===d.palavras,'soma do dia '+i)});
  const total=P.OBRAS[obra].de.reduce((s,[a,b])=>s+ind.slice(a,b).reduce((s,l)=>s+l.caps.reduce((s,c)=>s+c.length,0),0),0);
  ok(vistos.size===total&&[...vistos.values()].every(n=>n===1),`cobertura ${obra} ${min}`);
  const m=dias.map(d=>d.palavras/P.PPM),meio=dias.filter(d=>d.trechos.some(t=>t.v2<ind[t.b].caps[t.c2-1].length)).length;
  console.log(obra,ordem,min+'min',dias.length+' dias',`de ${Math.min(...m).toFixed(1)} a ${Math.max(...m).toFixed(1)} min`,`param no meio de capítulo: ${meio}`);
}
const d=P.fazPlano(ind,{obra:'tudo',min:10,ordem:'biblia'});
[0,1,2,3,180,364].forEach(i=>console.log('dia',i+1,d[i].trechos.map(t=>P.nomeTrecho(ind,t)).join(' · ')));
console.log(erros?erros+' erros':'tudo certo');process.exit(erros?1:0);
