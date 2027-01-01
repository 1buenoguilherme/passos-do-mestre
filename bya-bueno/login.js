// Login e banco de dados. Só libera as vendas depois que a pessoa entra.
{
const tela=document.getElementById('login'),f=document.getElementById('fl'),erro=document.getElementById('le'),bt=document.getElementById('entrar');
const email=document.getElementById('lm'),senha=document.getElementById('ls');
let libera;const dentro=new Promise(r=>libera=r);
const internet=()=>{if(!navigator.onLine)throw Object.assign(new Error('offline'),{code:'sem internet'})};
const colecao=c=>({
  doc(id){const d=id?c.doc(id):c.doc();return{id:d.id,set:async x=>{internet();await d.set(x)},delete:async()=>{internet();await d.delete()}}},
  onSnapshot:(ok,ruim)=>c.onSnapshot({includeMetadataChanges:true},ok,ruim)
});
window.claude={use:async n=>n=='db'?dentro:null};
if(!window.FIREBASE?.apiKey){erro.textContent='Falta ligar o banco de dados: preencha o arquivo config.js.';bt.disabled=true}
else{
  firebase.initializeApp(window.FIREBASE);
  const auth=firebase.auth(),db=firebase.firestore();
  if(window.FIREBASE.emulador){auth.useEmulator('http://127.0.0.1:9099');db.useEmulator('127.0.0.1',8080)}
  let entrou=false;
  auth.onAuthStateChanged(u=>{
    if(!u&&entrou)return location.reload();
    tela.hidden=!!u;document.getElementById('sair').hidden=!u;
    if(u){entrou=true;senha.value='';libera({collection:n=>colecao(db.collection(n))})}else email.focus();
  });
  document.getElementById('sair').onclick=()=>auth.signOut();
  f.onsubmit=async e=>{e.preventDefault();bt.disabled=true;erro.textContent='Entrando…';
    try{await auth.signInWithEmailAndPassword(email.value.trim(),senha.value);erro.textContent=''}
    catch(x){erro.textContent=x.code=='auth/network-request-failed'?'Sem conexão. Confira a internet.':x.code=='auth/too-many-requests'?'Muitas tentativas. Espere alguns minutos.':/credential|password|user-not|invalid-email/.test(x.code)?'E-mail ou senha incorretos.':'Não consegui entrar ('+x.code+').'}
    bt.disabled=false};
}}
