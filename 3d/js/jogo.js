// Regras do jogo, janelas e controles. Os textos e a sequência dos mistérios são os mesmos da versão em 2D.
import { M, crowd, Q, CURIOSIDADES } from './dados.js';

const $ = i => document.getElementById(i), rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mix = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEY = 'passos-do-mestre-3d-1', fresh = () => ({ m: 0, clues: [], step: 0, err: 0, bask: [], lamps: [], pos: null, seen: -1, best: 0, snd: true, lidos: [] });
let S = fresh(), E = null, play = false, open = false, near = null, fishRun = 0, FIG = [], rumoDe = '', rumo = null;
const save = () => { if (E && play) S.pos = [E.pos.x, E.pos.z, E.C.yaw]; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
const cur = () => M[S.m], step = () => S.clues.length > 2 ? cur()?.steps[S.step] : null;
let ac; const beep = (...f) => { if (!S.snd) return; try { ac ??= new AudioContext(); ac.resume(); f.forEach((q, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .11; o.type = 'triangle'; o.frequency.value = q; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.13, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .55); }); } catch { } };
const good = () => beep(392, 494, 587), bad = () => beep(220, 196), win = () => beep(392, 494, 587, 784, 988);

/* ---------- janelas ---------- */
const retrato = f => `<img src="recursos/retratos/${f}.webp" alt="" width="84" height="84">`;
// foco: pessoa ou ponto que a câmera enquadra; 'cheio' escurece a cena
function show(html, foco) {
  open = true; keys.clear(); solta(); fishRun = 0; E?.parar(); $('act').hidden = $('tip').hidden = $('nome').hidden = joy.hidden = true; $('veil').hidden = false; $('veil').className = foco && play ? '' : 'cheio';
  if (play && foco) E.focar(foco === true ? null : foco.p, foco === true ? {} : foco); const b = $('box'); b.innerHTML = html; b.scrollTop = 0; setTimeout(() => b.focus({ preventScroll: true }), 0); return b;
}
const shut = () => { open = false; fishRun = 0; $('veil').hidden = true; joy.hidden = !play || !E?.toque; E?.soltarFoco(); hud(); };
const head = (t, r = '', f = '') => `<div class="who">${f ? retrato(f) : ''}<div><h2>${t}</h2>${r ? `<p class="ref">${r}</p>` : ''}</div></div>`;
const lamp = on => `<svg viewBox="0 0 34 26" aria-hidden="true"><path fill="${on ? '#f59a23' : 'none'}" d="M28 1q6 7 0 11-6-4 0-11z"/><path fill="${on ? '#a5532c' : '#dccbd8'}" d="M2 14q2-4 6-2 6-3 13 0l9 0q-1 8-9 11H10Q4 22 2 14z"/></svg>`;
const lamps = n => `<span class="lamps" role="img" aria-label="${n} de 3 lâmpadas">${[1, 2, 3].map(i => lamp(i <= n)).join('')}</span>`;
let tipT; const tip = t => { const e = $('tip'); e.textContent = t; e.hidden = false; clearTimeout(tipT); tipT = setTimeout(() => e.hidden = true, 4200); };
function hud() {
  const m = cur(), s = m && step(); let g;
  if (!m) g = 'Todos os mistérios resolvidos. Fale com quem quiser ou faça o quiz pelo Diário.';
  else if (!s) g = `Ouça as pessoas: ${S.clues.length} de 3 pistas`;
  else if (s.t == 'collect') g = `Recolha os cestos: ${S.bask.length} de 12`;
  else if (s.t == 'trees') g = 'Procure Zaqueu nas figueiras à beira do caminho';
  else g = m.heart[2];
  const d = E && play && m ? dist() : 0, h = `<b>${m ? m.title : 'Caminhada completa'}</b><span>${m ? m.place + (d > 40 ? `, a ${Math.round(d / 10) * 10} passos` : '') + '. ' : ''}${g}</span>`; if ($('goal').innerHTML != h) $('goal').innerHTML = h;
}
const dist = () => { const [x, z] = E.lugarDe(S.m); return Math.hypot(x - E.pos.x, z - E.pos.z); };
function intro() {
  const m = cur(); if (!m) return ending();
  show(head(m.title, m.place) + `<p>${m.intro}</p>${S.m == 0 && !S.clues.length ? `<p class="say">${E.toque ? 'Arraste o dedo no lado esquerdo para andar e solte para parar. Arraste no lado direito para olhar em volta.' : 'Ande com WASD ou as setas e arraste o mouse para olhar em volta.'} Perto de uma pessoa, use o botão verde${E.toque ? '' : ' ou a tecla E'} para conversar. A seta verde no chão aponta o caminho. Losangos dourados contam algo sobre a época.</p>` : ''}<div class="row"><button data-x>Investigar</button></div>`, true).querySelector('[data-x]').onclick = () => { S.seen = S.m; save(); shut(); };
}
function use(e) {
  if (e.tipo == 'heart') return doStep();
  if (e.tipo == 'ponto') { const [id, t, x, f] = e.c, novo = !S.lidos.includes(id); if (novo) { S.lidos.push(id); save(); beep(523, 659); } return void (show(`<h2>${t}</h2><p>${x}</p><p class="ref">${f}</p>${novo ? `<p class="say">Anotado no diário: ${S.lidos.length} de ${CURIOSIDADES.length} histórias do caminho.</p>` : ''}<div class="row"><button data-x>Seguir</button></div>`, true).querySelector('[data-x]').onclick = shut); }
  if (e.tipo == 'tree') {
    if (SY[e.j][1]) { good(); S.step++; save(); show(head('Zaqueu!', 'Lucas 19:4–5') + '<p>Entre as folhas largas da figueira brava, à frente da multidão e à beira do caminho, um homem bem vestido se segura num galho e prende a respiração.</p><div class="row"><button data-x>Olhar para ele</button></div>', { p: E.zaq, dist: 2.6, alto: -.9, corte: 1.9 }).querySelector('[data-x]').onclick = doStep; return; }
    bad(); show(head('Ninguém nesta figueira') + `<p>${SY[e.j][0]}</p><div class="row"><button data-x>Continuar procurando</button></div>`, true).querySelector('[data-x]').onclick = shut; return;
  }
  const n = e.n, here = e.i == S.m, isNew = here && !S.clues.includes(e.j);
  if (e.i > S.m) { show(head(n[1]) + `<p>A paz seja com você, Mestre. ${cur().place.startsWith('Caminho') ? 'O caminho de Emaús' : cur().place} espera por você primeiro.</p><div class="row"><button data-x>Seguir</button></div>`, { p: e }).querySelector('[data-x]').onclick = shut; return; }
  if (isNew) { S.clues.push(e.j); save(); beep(523, 659); }
  show(head(n[1], n[5]) + `<p>${n[4]}</p>${isNew ? `<p class="say"><b>Pista guardada.</b> ${S.clues.length < 3 ? `Falta${S.clues.length < 2 ? 'm 2' : ' 1'}.` : 'Você já tem as três.'}</p>` : ''}<div class="row"><button data-x>Continuar</button></div>`, { p: e }).querySelector('[data-x]').onclick = () => { shut(); if (isNew && S.clues.length > 2) tip(step().t == 'trees' ? 'Agora procure nas figueiras' : 'Pistas completas. Vá até o círculo verde'); };
}
const SY = [['Só pássaros. Esta árvore fica atrás das casas, longe do caminho.'], ['Ninguém aqui. Esta árvore está no meio da multidão, não adiante dela.'], ['', 1], ['Só folhas balançando ao vento. O caminho não passa por aqui.']];
const notes = () => `<details><summary>Rever as pistas</summary>${cur().npc.map(n => `<p><b>${n[1]}:</b> ${n[4]}</p>`).join('')}</details>`;
function miss() { S.err++; save(); bad(); }
function next() { S.step++; save(); if (S.step >= cur().steps.length) finish(); else doStep(); }
function ask(b, ops, done, wrong) { const el = b.querySelector('.opts'); mix(ops.map((t, i) => [t, i])).forEach(([t, i]) => { const x = document.createElement('button'); x.textContent = t; x.onclick = () => { if (i) { x.className = 'no'; x.disabled = true; wrong(el, x); } else { x.className = 'ok'; el.querySelectorAll('button').forEach(q => q.disabled = true); good(); done(); } }; el.append(x); }); }
// com quem é a conversa em cada mistério, para a câmera enquadrar
const PAR = [1, 1, null, null, 1, 1, 'zaq', 0];
const parceiro = () => { const q = PAR[S.m]; return q == null ? true : q == 'zaq' ? { p: E.zaq, dist: 2.6, alto: -.9, corte: 1.9 } : { p: E.npcs.find(n => n.i == S.m && n.j == q) }; };
function doStep() {
  const s = step(), m = cur(); if (!s) return shut();
  if (s.t == 'collect' || s.t == 'trees') { shut(); if (s.t == 'collect') tip('Todos comeram. Ande e recolha os doze cestos'); return; }
  if (s.t == 'q') {
    const b = show(head(m.title, m.place) + `<p>${s.q}</p><div class="opts"></div><p class="say" hidden aria-live="polite"></p>${notes()}<div class="row" hidden><button data-n>Continuar</button></div>`, parceiro());
    const say = b.querySelector('.say'), r = b.querySelector('.row'); b.querySelector('[data-n]').onclick = next;
    ask(b, s.o, () => { say.hidden = true; b.querySelector('details').remove(); r.hidden = false; b.querySelector('[data-n]').focus(); }, () => { miss(); say.textContent = s.why; say.hidden = false; });
  }
  if (s.t == 'order') {
    const b = show(head(m.title, m.place) + `<p>${s.q} Toque na ordem certa.</p><div class="opts"></div><p class="say" aria-live="polite">Comece pelo primeiro.</p>`, true), el = b.querySelector('.opts'); let n = 0;
    mix(s.i.map((t, i) => [t, i])).forEach(([t, i]) => { const x = document.createElement('button'); x.textContent = t; x.onclick = () => { if (i != n) { miss(); b.querySelector('.say').textContent = 'Ainda não. O que precisa acontecer antes disso?'; return; } n++; x.className = 'ok'; x.disabled = true; x.textContent = n + '. ' + t; beep(392 + n * 60); b.querySelector('.say').textContent = 'Isso. E depois?'; if (n == s.i.length) setTimeout(next, 900); }; el.append(x); });
  }
  if (s.t == 'fill') {
    const b = show(head('Encham as talhas', 'João 2:7') + '<p>Toque em cada talha até a água chegar à borda.</p><div class="jars"></div>', { p: E.npcs.find(n => !n.i && n.j == 1) }), f = [0, 0, 0, 0, 0, 0], el = b.querySelector('.jars');
    f.forEach((_, i) => { const x = document.createElement('button'); const dr = () => { x.setAttribute('aria-label', `Talha ${i + 1}: ${['vazia', 'pela metade', 'cheia'][f[i]]}`); x.innerHTML = `<svg viewBox="0 0 80 110"><defs><clipPath id="j${i}"><path d="M24 10h32l-3 14q28 28 8 78H19q-20-50 8-78z"/></clipPath></defs><g clip-path="url(#j${i})"><path fill="#d8c6aa" d="M0 0h80v110H0z"/><path fill="#2d8aa8" d="M0 ${[110, 60, 14][f[i]]}h80v110H0z"/><path fill="#2b102626" d="M50 0h30v110H56q14-50-6-110z"/></g><path fill="#a58a6d" d="M20 6h40v7H20z"/></svg>`; }; dr(); x.onclick = () => { if (f[i] > 1) return; f[i]++; beep(300 + f[i] * 90 + i * 20); dr(); if (f.every(v => v > 1)) setTimeout(next, 800); }; el.append(x); });
  }
  if (s.t == 'crowd') {
    const b = show(head('Quem tocou em mim?', 'Marcos 5:30–32') + `<p>Junte as três pistas e encontre a pessoa na multidão.</p><div class="crowd"></div><p class="say" hidden aria-live="polite"></p>${notes()}`, true), el = b.querySelector('.crowd');
    mix(crowd).forEach(([l, t, ok]) => { const x = document.createElement('button'); x.innerHTML = retrato(l) + '<span></span>'; x.lastChild.textContent = t; x.onclick = () => { if (ok) { good(); next(); } else { miss(); x.disabled = true; x.className = 'no'; const p = b.querySelector('.say'); p.hidden = false; p.textContent = 'Não foi essa pessoa. Quem tocou veio por trás, não tem nada de valor e treme.'; } }; el.append(x); });
  }
  if (s.t == 'fish') {
    const b = show(head('Lance o anzol', 'Mateus 17:27') + '<p>Puxe a linha quando o peixe passar pela faixa clara.</p><div id="sea"><i></i><svg viewBox="0 0 76 48"><path fill="#9fb0a6" d="M4 24Q26 0 54 22L74 8v32L54 28Q26 48 4 24z"/><path fill="#6f8580" d="M4 24Q26 0 54 22l20-14-4 10Q40 12 4 24z"/><circle cx="18" cy="20" r="3.2" fill="#2b1026"/><circle cx="4" cy="25" r="3" fill="#fff"/></svg></div><p class="say" aria-live="polite">Espere o momento certo.</p><div class="row"><button id="pull">Puxar a linha</button></div>', true);
    const sv = b.querySelector('#sea svg'), id = fishRun = Math.random(), t0 = performance.now(); let p = 0; const run = n => { if (fishRun != id) return; p = 50 + 44 * Math.cos((n - t0) / (rm ? 1700 : 950)); sv.style.left = p + '%'; requestAnimationFrame(run); }; requestAnimationFrame(run);
    b.querySelector('#pull').onclick = () => { if (fishRun != id) return; if (p > 38 && p < 62) { fishRun = 0; good(); b.querySelector('.say').textContent = 'Peguei! Há algo brilhando na boca dele.'; setTimeout(next, 1100); } else { bad(); b.querySelector('.say').textContent = 'Escapou. Tente de novo.'; } };
  }
}
function finish() {
  const m = cur(), n = Math.max(1, 3 - S.err), par = parceiro(); S.lamps.push(n); S.m++; S.step = 0; S.err = 0; S.clues = []; S.bask = []; save(); win();
  const nx = cur(); show(head(m.title, m.ref) + `<p>${m.end}</p><p>${lamps(n)}</p><p class="say">Abra a sua Bíblia em <b>${m.ref}</b> e leia o relato completo.</p><div class="row"><button data-x>${nx ? 'Seguir para ' + nx.place : 'Concluir a caminhada'}</button></div>`, par).querySelector('[data-x]').onclick = intro;
}
const sum = () => S.lamps.reduce((a, b) => a + b, 0);
function ending() { S.seen = 8; save(); const b = show(head('A caminhada está completa', 'Mateus 28:20') + `<p class="big">${sum()} de 24</p><p>lâmpadas acesas em oito mistérios. “Eis que estou com vocês todos os dias, até o fim dos tempos.”</p><div class="row"><button data-q>Fazer o quiz final</button><button class="alt" data-x>Continuar andando</button></div>`, true); b.querySelector('[data-q]').onclick = () => quiz(shut); b.querySelector('[data-x]').onclick = shut; }
function log() {
  const lidos = CURIOSIDADES.filter(c => S.lidos.includes(c[0])), longe = cur() && dist() > 30;
  const b = show(`<h2>Diário da caminhada</h2>${S.lamps.length ? `<ul class="log">${S.lamps.map((n, i) => `<li><h3>${M[i].title}</h3>${lamps(n)}<p><span class="ref">${M[i].ref}</span>, em ${M[i].place}</p></li>`).join('')}</ul>` : '<p>Os mistérios resolvidos aparecem aqui, com a passagem para você ler.</p>'}${cur() ? `<div class="say"><b>Agora: ${cur().title}</b><p>${cur().intro}</p>${S.clues.map(j => `<p><b>${cur().npc[j][1]}:</b> ${cur().npc[j][4]}</p>`).join('')}</div>` : ''}<details><summary>Histórias do caminho: ${lidos.length} de ${CURIOSIDADES.length}</summary>${lidos.map(c => `<p><b>${c[1]}.</b> ${c[2]} <span class="ref">${c[3]}</span></p>`).join('') || '<p>Procure os losangos dourados perto do caminho.</p>'}</details><div class="row"><button data-x>Voltar ao caminho</button>${longe ? '<button class="alt" data-v>Ir direto ao lugar</button>' : ''}<button class="alt" data-q>Quiz</button><button class="alt" data-c>Tela inicial</button></div>`);
  b.querySelector('[data-x]').onclick = shut; b.querySelector('[data-q]').onclick = () => quiz(shut); b.querySelector('[data-c]').onclick = () => { shut(); cover(); };
  if (longe) b.querySelector('[data-v]').onclick = () => { const [x, z] = E.lugarDe(S.m), [a, c] = E.alvoDe(S.m); E.por(x, z, Math.atan2(x - a, z - c) || 0); save(); shut(); };
}
function quiz(back) {
  const qs = mix(Q).slice(0, 10); let i = 0, pt = 0; const one = () => {
    if (i > 9) { if (pt > S.best) { S.best = pt; save(); } win(); const b = show(`<h2>Resultado do quiz</h2><p class="big">${pt} de 10</p><p>${pt > 8 ? 'Você conhece bem o Novo Testamento.' : pt > 5 ? 'Muito bom. As passagens que faltaram valem uma leitura.' : 'Um bom começo. Leia as passagens e tente outra vez.'} Seu melhor resultado: ${S.best}.</p><div class="row"><button data-r>Jogar outra vez</button><button class="alt" data-x>Sair do quiz</button></div>`); b.querySelector('[data-r]').onclick = () => quiz(back); b.querySelector('[data-x]').onclick = back; return; }
    const q = qs[i], b = show(`<div class="bar"><i style="width:${i * 10}%"></i></div><p>Pergunta ${i + 1} de 10, ${pt} ${pt == 1 ? 'acerto' : 'acertos'}</p><h2>${q[0]}</h2><div class="opts"></div><p class="say" hidden aria-live="polite"></p><div class="row"><button data-n hidden>Próxima</button><button class="alt" data-x>Sair do quiz</button></div>`), s = b.querySelector('.say'), n = b.querySelector('[data-n]');
    const end = t => { s.hidden = n.hidden = false; s.textContent = t + ' Leia em ' + q[4] + '.'; i++; n.focus(); }; n.onclick = one; b.querySelector('[data-x]').onclick = back;
    ask(b, q.slice(1, 4), () => { pt++; end('Certo!'); }, el => { bad(); el.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.textContent == q[1]) x.className = 'ok'; }); end('A resposta é: ' + q[1] + '.'); });
  }; one();
}

/* ---------- controles ---------- */
const tela = $('tela'), joy = $('joy'), nub = joy.firstElementChild, stick = { id: null, x: 0, y: 0, cx: 0, cy: 0 }, olhar = { id: null, x: 0, y: 0, t: 0, soma: 0 }, keys = new Set();
const repouso = () => { const b = innerWidth < innerHeight ? 118 : 96; stick.cx = 98; stick.cy = innerHeight - b; };
function mostra() { joy.style.transform = `translate(${stick.cx}px,${stick.cy}px)`; nub.style.transform = `translate(${stick.x * 42}px,${stick.y * 42}px)`; joy.classList.toggle('on', stick.id != null); }
function solta() { stick.id = null; stick.x = stick.y = 0; repouso(); mostra(); } // soltar = parar na hora
function empurra(e) { let x = (e.clientX - stick.cx) / 46, y = (e.clientY - stick.cy) / 46; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } stick.x = x; stick.y = y; mostra(); }
tela.addEventListener('pointerdown', e => {
  if (!play || open) return; try { tela.setPointerCapture(e.pointerId); } catch { }
  if (e.pointerType != 'mouse') { joy.hidden = false; const perto = Math.hypot(e.clientX - stick.cx, e.clientY - stick.cy) < 80; if (stick.id == null && (perto || e.clientX < innerWidth * .45 && e.clientY > innerHeight * .4)) { stick.id = e.pointerId; if (!perto) { stick.cx = Math.max(70, e.clientX); stick.cy = Math.min(innerHeight - 70, e.clientY); } stick.t = performance.now(); stick.px = e.clientX; stick.py = e.clientY; empurra(e); return; } }
  if (olhar.id == null) Object.assign(olhar, { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), soma: 0 });
});
tela.addEventListener('pointermove', e => { if (e.pointerId === stick.id) return empurra(e); if (e.pointerId !== olhar.id) return; const dx = e.clientX - olhar.x, dy = e.clientY - olhar.y; olhar.x = e.clientX; olhar.y = e.clientY; olhar.soma += Math.hypot(dx, dy); if (olhar.soma > 8) { const k = e.pointerType == 'mouse' ? .0045 : .0062; E.girar(dx * k, dy * k * .7); } });
const fim = e => {
  if (e.pointerId === stick.id) { const rapido = e.type == 'pointerup' && performance.now() - stick.t < 260 && Math.hypot(e.clientX - stick.px, e.clientY - stick.py) < 9; solta(); if (rapido) toca(e); }
  else if (e.pointerId === olhar.id) { olhar.id = null; if (e.type == 'pointerup' && olhar.soma < 9 && performance.now() - olhar.t < 500) toca(e); }
};
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) tela.addEventListener(t, fim);
function toca(e) { const n = E.tocar(e.clientX, e.clientY); if (!n) return; if (Math.hypot(n.x - E.pos.x, n.z - E.pos.z) < 2.2) return use(n); if (!E.ir(n.x, n.z, 1.7, () => use(n))) tip('Chegue um pouco mais perto'); }
tela.addEventListener('wheel', e => { e.preventDefault(); E?.aproximar(e.deltaY > 0 ? 1.08 : .93); }, { passive: false });
const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
addEventListener('keydown', e => { if (!play || open || e.ctrlKey || e.metaKey) return; if (DIR[e.code]) { keys.add(e.code); e.preventDefault(); } else if (!e.repeat && (e.code == 'KeyE' || (e.code == 'Enter' || e.code == 'Space') && document.activeElement.tagName != 'BUTTON') && near) { e.preventDefault(); use(near); } });
addEventListener('keyup', e => keys.delete(e.code));
const larga = () => { keys.clear(); solta(); olhar.id = null; }; addEventListener('blur', larga); document.addEventListener('visibilitychange', () => { if (document.hidden) { larga(); save(); } });
addEventListener('contextmenu', e => e.target == tela && e.preventDefault()); for (const t of ['gesturestart', 'gesturechange']) addEventListener(t, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (e.target == tela) e.preventDefault(); }, { passive: false });
$('act').onclick = () => near && use(near);

/* ---------- laço ---------- */
function perto() { // com o que se pode interagir agora
  const s = cur() && step(), l = []; let m = null, b = 1e9;
  for (const n of E.npcs) if (n.ativo) l.push([n, 2.5, `Falar com ${n.n[1]}`]);
  if (s && s.t != 'collect' && s.t != 'trees') { const [x, z] = E.alvoDe(S.m); l.push([{ tipo: 'heart', x, z }, 2, cur().heart[2] || 'Olhar para cima']); }
  if (s?.t == 'trees') FIG.forEach(([x, z], j) => l.push([{ tipo: 'tree', j, x, z }, 3.4, 'Olhar entre os galhos']));
  for (const p of E.livros) l.push([p, 2.1, p.c[1]]);
  for (const [o, r, t] of l) { let d = Math.hypot(o.x - E.pos.x, o.z - E.pos.z); if (d > r) continue; d /= r; if (o.tipo == 'heart' || o.tipo == 'tree') d -= 1; else if (o.i == S.m && !S.clues.includes(o.j)) d -= .8; else if (o.tipo == 'ponto' && S.lidos.includes(o.id)) d += .5; if (d < b) { b = d; m = o; m.rotulo = t; } } return m;
}
let last = 0, conta = 0, ritmo = 1 / 60;
const frame = n => { requestAnimationFrame(frame); if (E?.med.meio && n - last < 25) return; passo(n); };
function passo(n) {
  const real = Math.min(.05, (n - last) / 1000 || 0); last = n; if (!E) return; ritmo += (real - ritmo) * (Math.abs(real - ritmo) > .012 ? .35 : .12); const dt = real && ritmo; // tempo regular: um quadro atrasado não vira tranco no passo
  if (!play) { if (!$('veil').hidden && conta++ % 3) return; return E.quadroCapa(dt); }
  const s = cur() && step(); let x = stick.x, y = stick.y; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; } const q = Math.hypot(x, y); if (q > 1) { x /= q; y /= q; }
  let alvo = null; if (cur()) { if (!s) { let b = 1e9; for (const o of E.npcs) if (o.i == S.m && !S.clues.includes(o.j)) { const d = Math.hypot(o.x - E.pos.x, o.z - E.pos.z); if (d < b) { b = d; alvo = [o.x, o.z]; } } if (b > 45) alvo = E.lugarDe(S.m); } else if (s.t == 'trees') alvo = null; else if (s.t == 'collect') { let b = 1e9; CES.forEach((c, i) => { if (S.bask.includes(i)) return; const d = Math.hypot(c[0] - E.pos.x, c[1] - E.pos.z); if (d < b) { b = d; alvo = c; } }); } else alvo = E.alvoDe(S.m); }
  const id = alvo ? alvo.join() : ''; if (id != rumoDe) { rumoDe = id; rumo = alvo ? E.mundo.rumo(...alvo) : null; }
  E.quadroJogo(Math.min(dt, .05), { x, y, parado: open }, { i: S.m, pistas: S.clues, lidos: S.lidos, aro: s && !open && s.t != 'collect' && s.t != 'trees' ? E.alvoDe(S.m) : null, cestos: s?.t == 'collect' ? S.bask : null, seguir: S.m != 7, rumo: alvo && Math.hypot(alvo[0] - E.pos.x, alvo[1] - E.pos.z) > 2.2 ? rumo : null });
  if (open) return;
  if (s?.t == 'collect') CES.forEach((c, i) => { if (!S.bask.includes(i) && Math.hypot(c[0] - E.pos.x, c[1] - E.pos.z) < 1.5) { S.bask.push(i); beep(440 + S.bask.length * 30); save(); hud(); if (S.bask.length == 12) next(); } }); if (open) return;
  if (conta++ % 5 == 0) { near = perto(); const a = $('act'); a.hidden = !near; if (near && a.textContent != near.rotulo) a.textContent = near.rotulo; if (conta % 30 == 1) hud(); }
  const et = $('nome'); if (near?.p) { const t = E.naTela(near.x, near.p.grupo.position.y + near.p.altura + .2, near.z); et.hidden = !t; if (t) { const nm = near.n[1]; if (et.textContent != nm) et.textContent = nm; et.style.transform = `translate(${Math.round(Math.max(60, Math.min(innerWidth - 60, t[0])))}px,${Math.round(Math.max(70, t[1]))}px) translate(-50%,-100%)`; } } else et.hidden = true;
}
let CES = [];

/* ---------- início ---------- */
function cover() { play = false; $('cover').hidden = false; $('hud').hidden = joy.hidden = $('act').hidden = $('nome').hidden = true; const on = S.seen >= 0; if (E) $('bGo').textContent = on ? 'Continuar a caminhada' : 'Começar a caminhada'; $('bNew').hidden = !on || !E; }
function start() { if (!E) return; $('cover').hidden = true; $('hud').hidden = false; joy.hidden = !E.toque; const p = S.pos && E.mundo.vaga(S.pos[0], S.pos[1]); if (p) E.por(...p, S.pos[2]); else E.inicio(); play = true; solta(); hud(); if (S.seen < S.m || S.m == 8 && S.seen < 8) intro(); }
$('bGo').onclick = start; $('bNew').onclick = () => { const b = show('<h2>Recomeçar do zero?</h2><p>As pistas e lâmpadas desta caminhada serão apagadas.</p><div class="row"><button data-y>Recomeçar</button><button class="alt" data-x>Cancelar</button></div>'); b.querySelector('[data-x]').onclick = shut; b.querySelector('[data-y]').onclick = () => { S = { ...fresh(), best: S.best, snd: S.snd }; save(); shut(); start(); }; };
$('bQuiz').onclick = () => quiz(() => { shut(); }); $('bLog').onclick = log;
const snd = () => { $('bSnd').textContent = S.snd ? 'Som' : 'Mudo'; $('bSnd').setAttribute('aria-pressed', S.snd); }; $('bSnd').onclick = () => { S.snd = !S.snd; snd(); save(); good(); };
setInterval(() => play && save(), 4000); addEventListener('resize', () => { E?.tamanho(); if (stick.id == null) solta(); });
const falhou = t => { E = null; play = false; cover(); $('hud').hidden = true; $('carga').hidden = true; $('bGo').hidden = true; $('aviso').textContent = t; };
tela.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); falhou('O aparelho liberou a memória do 3D. O seu progresso está salvo: recarregue a página para continuar.'); });
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, play }));
const boot = async d => {
  let o = d?.S; if (!o) try { o = JSON.parse(localStorage.getItem(KEY)); } catch { } if (o && o.m >= 0 && o.m <= M.length) S = { ...fresh(), ...o }; if (cur() && S.clues.length > 2 && S.step >= cur().steps.length) S.step = 0; snd(); cover();
  try {
    const t = document.createElement('canvas'); if (!t.getContext('webgl2')) throw Error('sem webgl2');
    const [{ criarMotor }, { CESTOS, FIGUEIRAS }] = await Promise.all([import('./motor.js'), import('./mundo.js')]); CES = CESTOS; FIG = FIGUEIRAS;
    E = await criarMotor(tela, v => $('carga').firstElementChild.style.width = v * 100 + '%'); window.jogo = { E, get S() { return S; }, set S(v) { S = v; }, use, hud, passo }; $('carga').hidden = true; $('bGo').disabled = false; cover(); if (d?.play) start();
  } catch (e) { console.error(e); falhou(/webgl/i.test(e.message) ? 'Este navegador não conseguiu abrir gráficos 3D (WebGL 2). Tente atualizar o navegador ou usar outro aparelho. O quiz funciona normalmente.' : 'O mundo 3D não carregou. Verifique a conexão e recarregue a página. O quiz funciona normalmente.'); }
  requestAnimationFrame(frame);
};
hot?.ready ? hot.ready(boot) : boot(hot?.data);
