// Regras, câmera, toque e telas.
{
const $ = i => document.getElementById(i), tela = $('tela'), cx = tela.getContext('2d');
const calmo = matchMedia('(prefers-reduced-motion:reduce)');
const LIBERA = 6, RECARGA = 25, CHAVE = 'achareis1';

/* ---------- estado salvo ---------- */
let S = { som: true, c: {} };
const ficha = id => S.c[id] ||= { semente: 1 + Math.random() * 1e6 | 0, f: [], l: [], t: 0, d: 0, melhor: 0, viu: 0 };
const salva = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch {} };
const aberta = i => i === 0 || S.c[CENAS[i].id]?.livre || (S.c[CENAS[i - 1].id]?.f.length >= LIBERA);

/* ---------- desenhos guardados como imagem, por escala ---------- */
const NIVEL = [.5, .75, 1, 1.5, 2, 3, 4, 6], guarda = new Map();
function figura(i, escala) {
  const n = NIVEL.find(v => v >= escala * .9) || 6, k = (i.k ||= i.n + JSON.stringify(i.o)) + (i.aberto ? '*' : '') + '@' + n;
  let q = guarda.get(k); if (q) return q;
  if (guarda.size > 1400) guarda.clear();
  const [x0, y0, x1, y1] = D[i.n].b, m = 5, c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0 + m * 2) * n); c.height = Math.ceil((y1 - y0 + m * 2) * n);
  const volta = g; g = c.getContext('2d'); g.scale(n, n); g.translate(m - x0, m - y0); g.lineJoin = g.lineCap = 'round'; D[i.n].d(i.aberto ? { ...i.o, aberto: 1 } : i.o); g = volta;
  q = { c, x: x0 - m, y: y0 - m, w: c.width / n, h: c.height / n }; guarda.set(k, q); return q;
}
function miniatura(c, n, o = {}) {
  const q = figura({ n, o }, 2), x = c.getContext('2d'), b = D[n].b, s = Math.min(c.width / (b[2] - b[0] + 14), c.height / (b[3] - b[1] + 14), 4);
  x.clearRect(0, 0, c.width, c.height); x.drawImage(q.c, c.width / 2 - ((b[0] + b[2]) / 2 - q.x) * s, c.height / 2 - ((b[1] + b[3]) / 2 - q.y) * s, q.w * s, q.h * s);
}
const tela2 = (n, o, l = 132) => { const c = document.createElement('canvas'); c.width = c.height = l; miniatura(c, n, o); return c; };

/* ---------- câmera ---------- */
let L = 0, A = 0, dpr = 1, base = 0, cena = null, def = null, F = null, modo = 'capa', idx = 0;
const cam = { x: 1200, y: 750, z: 1 }; let alvoCam = null, inerc = null;
const alturaUtil = () => A - base;
const zMin = () => Math.max(L / W, alturaUtil() / H), zMax = () => Math.max(2.6, zMin() * 2);
function prende() { cam.z = Math.min(zMax(), Math.max(zMin(), cam.z)); const a = L / 2 / cam.z, b = alturaUtil() / 2 / cam.z; cam.x = Math.min(W - a, Math.max(a, cam.x)); cam.y = Math.min(H - b, Math.max(b, cam.y)); }
const mundo = (x, y) => [(x - L / 2) / cam.z + cam.x, (y - alturaUtil() / 2) / cam.z + cam.y];
const naTela = (x, y) => [(x - cam.x) * cam.z + L / 2, (y - cam.y) * cam.z + alturaUtil() / 2];
function aproxima(k, x = L / 2, y = alturaUtil() / 2) { const [a, b] = mundo(x, y); cam.z *= k; cam.z = Math.min(zMax(), Math.max(zMin(), cam.z)); cam.x = a - (x - L / 2) / cam.z; cam.y = b - (y - alturaUtil() / 2) / cam.z; prende(); }
function mede() { L = innerWidth; A = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2.5); tela.width = L * dpr; tela.height = A * dpr; base = modo === 'jogo' ? $('barra').offsetHeight - 2 : 0; prende(); }

/* ---------- pintura ---------- */
let T = 0; const marcas = []; // efeitos: círculos, faíscas, balões de fala
const mostra = i => !i.fora && (!i.em || i.em.aberto);
function peca(i, t, z) {
  const q = figura(i, z * dpr * (i.esc || 1)); let { x, y } = i, r = 0, sx = i.flip * (i.esc || 1), sy = i.esc || 1, inc = 0;
  if (!calmo.matches) {
    if (i.anda) sy *= 1 + Math.sin(t * 2.4 + i.fase) * .014;
    if (i.balanca) inc = Math.sin(t * 1.1 + i.fase) * .022;
    if (i.boia) { y += Math.sin(t * 1.2 + i.fase) * 4; r = Math.sin(t * .9 + i.fase) * .02; }
    if (i.nada) { const a = t * .25 + i.fase; x += Math.sin(a) * 34; y += Math.sin(t * 1.6 + i.fase) * 4; sx = Math.cos(a) * i.flip > 0 ? Math.abs(sx) : -Math.abs(sx); }
    if (i.pulo != null) { const a = (t - i.pulo) / .45; if (a < 1) { y -= Math.sin(a * Math.PI) * 15; sy *= 1 + Math.sin(a * 6.28) * .1; } else i.pulo = null; }
    if (i.nasce != null) { const a = Math.min(1, (t - i.nasce) / .35); if (a < 1) { const k = a < .6 ? a / .6 * 1.15 : 1.15 - (a - .6) / .4 * .15; sx *= k; sy *= k; } else i.nasce = null; }
  }
  cx.save(); cx.translate(x, y); if (r) cx.rotate(r); cx.transform(sx, 0, inc * (sx < 0 ? 1 : -1), sy, 0, 0); cx.drawImage(q.c, q.x, q.y, q.w, q.h); cx.restore();
}
const clarao = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#ffb84dcc'); q.addColorStop(.45, '#ff9a3c55'); q.addColorStop(1, '#ff9a3c00'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); return c; })();
function pinta(t, c = cena, d = def, x0, y0, x1, y1, z = cam.z) {
  g = cx; g.lineJoin = g.lineCap = 'round'; d.fundo(t);
  const vis = c.itens.filter(i => { if (!mostra(i)) return 0; const b = D[i.n].b; return i.x + 130 + b[2] > x0 && i.x - 130 - b[2] < x1 && i.y + 30 + b[3] > y0 && i.y - 30 + b[1] < y1; });
  for (const i of vis) peca(i, t, z); d.frente?.(t);
  if (d.noite) {
    cx.globalCompositeOperation = 'multiply'; cx.fillStyle = '#8d8fe0'; cx.fillRect(x0, y0, x1 - x0, y1 - y0); cx.globalCompositeOperation = 'lighter'; g = cx; d.brilho?.();
    for (const i of c.itens) { const u = i.lume || (i.n === 'candeia' && mostra(i) ? [8, -24, 46] : 0); if (!u) continue; const [a, b, r0] = u, r1 = r0 * (1 + (calmo.matches ? 0 : Math.sin(t * 5 + i.fase) * .03)); if (i.x + r1 > x0 && i.x - r1 < x1 && i.y + r1 > y0 && i.y - r1 < y1) cx.drawImage(clarao, i.x + a - r1, i.y + b - r1, r1 * 2, r1 * 2); }
    cx.globalCompositeOperation = 'source-over';
  }
}
function lente(t) { // capa: a lupa passeia e mostra tudo em cores
  const r = Math.min(L * .3, A * .2, 200), auto = !ponteiro.capa || t - ponteiro.t > 4, cx0 = L / 2 + Math.sin(t * .37) * L * .33, cy0 = A * .47 + Math.sin(t * .61) * A * .1;
  const ax = auto ? cx0 : ponteiro.x, ay = auto ? cy0 : ponteiro.y; lupa.x += (ax - lupa.x) * .09; lupa.y += (ay - lupa.y) * .09; const { x, y } = lupa, [mx, my] = mundo(x, y), z = cam.z * 1.9;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#4a1f5ca6'; cx.fillRect(0, 0, L, A);
  cx.lineCap = 'round'; const k = r * .74; for (const [w, c] of [[r * .3, K], [r * .3 - 9, '#f2553d']]) { cx.beginPath(); cx.moveTo(x + k * 1.06, y + k * 1.06); cx.lineTo(x + k * 1.95, y + k * 1.95); cx.lineWidth = w; cx.strokeStyle = c; cx.stroke(); }
  cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.clip(); cx.setTransform(z * dpr, 0, 0, z * dpr, (x - mx * z) * dpr, (y - my * z) * dpr); pinta(t, cena, def, mx - r / z, my - r / z, mx + r / z, my + r / z, z); cx.restore();
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); for (const [w, c, q] of [[r * .17, K, 0], [r * .17 - 9, '#ffcb3d', 0]]) { cx.beginPath(); cx.arc(x, y, r + 4, 0, 7); cx.lineWidth = w; cx.strokeStyle = c; cx.stroke(); }
  cx.beginPath(); cx.arc(x, y, r * .8, 3.5, 4.5); cx.lineWidth = r * .06; cx.strokeStyle = '#ffffffb0'; cx.stroke();
}
const lupa = { x: innerWidth / 2, y: innerHeight / 2 }, ponteiro = {};
function efeitos(t) {
  for (let n = marcas.length - 1; n >= 0; n--) {
    const m = marcas[n], a = (t - m.t) / m.dura; if (a >= 1 || a < 0) { marcas.splice(n, 1); continue; }
    if (m.tipo === 'nada') { cx.globalAlpha = 1 - a; cx.beginPath(); cx.arc(m.x, m.y, (8 + a * 16) / cam.z, 0, 7); cx.lineWidth = 4 / cam.z; cx.strokeStyle = '#fff'; cx.stroke(); }
    if (m.tipo === 'achou') { for (let i = 0; i < 14; i++) { const r = i * .449, d = (20 + a * (60 + i % 3 * 24)) / cam.z; cx.globalAlpha = 1 - a * a; cx.save(); cx.translate(m.x + Math.cos(r) * d, m.y + Math.sin(r) * d); cx.rotate(r + a * 4); cx.fillStyle = ['#ffcb3d', '#f2553d', '#fff', '#35b5c0'][i % 4]; const k = 11 * (1 - a * .6) / cam.z; cx.fillRect(-k / 2, -k / 2, k, k); cx.restore(); } }
    if (m.tipo === 'dica') { const pul = 1 + Math.sin(t * 5) * .04, r = m.r * pul, f = Math.min(1, a * 8, (1 - a) * 5); const [x0, y0] = mundo(0, 0), [x1, y1] = mundo(L, A); cx.globalAlpha = f * .55; cx.fillStyle = K; cx.beginPath(); cx.rect(x0, y0, x1 - x0, y1 - y0); cx.arc(m.x, m.y, r, 0, 7, true); cx.fill(); cx.globalAlpha = f; cx.beginPath(); cx.arc(m.x, m.y, r, 0, 7); cx.lineWidth = 7 / cam.z; cx.strokeStyle = '#ffcb3d'; cx.stroke(); }
    if (m.tipo === 'fala') {
      const k = 1 / cam.z; cx.save(); cx.translate(m.x, m.y); cx.scale(k, k); cx.globalAlpha = Math.min(1, a * 14, (1 - a) * 8); cx.font = '800 16px Nunito, sans-serif'; cx.textAlign = 'center';
      const ps = m.txt.split(' '), ls = ['']; for (const w of ps) { const u = (ls.at(-1) + ' ' + w).trim(); if (cx.measureText(u).width > 200) ls.push(w); else ls[ls.length - 1] = u; }
      const w = Math.max(...ls.map(q => cx.measureText(q).width)) + 30, h = ls.length * 20 + 18, [sx, sy] = naTela(m.x, m.y), ox = Math.max(w / 2 + 8 - sx, Math.min(0, L - w / 2 - 8 - sx)), ac = sy - h - 14 > 66 + 0 ? 0 : h + 120 * cam.z + 30;
      cx.translate(0, ac); cx.lineWidth = 3; cx.strokeStyle = K; cx.fillStyle = '#fff8ea'; cx.beginPath(); cx.roundRect(ox - w / 2, -h - 12, w, h, 14); cx.fill(); cx.stroke(); cx.beginPath(); if (!ac) { cx.moveTo(-8, -13.5); cx.lineTo(0, 0); cx.lineTo(9, -13.5); } cx.fill(); cx.stroke();
      cx.fillStyle = K; ls.forEach((q, i) => cx.fillText(q, ox, -h + 8 + i * 20)); cx.restore();
    }
    cx.globalAlpha = 1;
  }
}
let antes = 0, ultimo = 0;
function quadro(ms) {
  requestAnimationFrame(quadro); if (!cena || document.hidden) return;
  const mexe = alvoCam || inerc || dedos.size || marcas.length || modo === 'capa'; if (!mexe && ms - ultimo < 30) return; ultimo = ms;
  const t = T = ms / 1000, dt = Math.min(.1, t - antes); antes = t;
  if (modo === 'jogo' && $('veu').hidden && F.f.length < def.alvos.length) F.t += dt;
  if (alvoCam) { const k = calmo.matches ? 1 : 1 - Math.pow(.002, dt); cam.x += (alvoCam.x - cam.x) * k; cam.y += (alvoCam.y - cam.y) * k; cam.z += (alvoCam.z - cam.z) * k; const q = { ...cam }; prende(); if (Math.hypot(alvoCam.x - q.x, alvoCam.y - q.y) < 2 && Math.abs(alvoCam.z - q.z) < .01 || t > alvoCam.ate) alvoCam = null; }
  if (inerc) { cam.x -= inerc.x * dt / cam.z; cam.y -= inerc.y * dt / cam.z; const k = Math.pow(.02, dt); inerc.x *= k; inerc.y *= k; if (Math.hypot(inerc.x, inerc.y) < 12) inerc = null; prende(); }
  if (modo === 'capa') { cam.z = Math.max(zMin(), .62); cam.x = W / 2 + (calmo.matches ? 0 : Math.sin(t * .05) * 500); cam.y = 820 + (calmo.matches ? 0 : Math.cos(t * .07) * 260); prende(); }
  const z = cam.z, [x0, y0] = mundo(0, 0), [x1, y1] = mundo(L, A);
  cx.setTransform(z * dpr, 0, 0, z * dpr, (L / 2 - cam.x * z) * dpr, (alturaUtil() / 2 - cam.y * z) * dpr);
  pinta(t, cena, def, x0, y0, x1, y1);
  if (modo === 'capa') lente(t); else efeitos(t);
  if (modo === 'jogo') { const f = Math.max(0, 1 - (t - dicaEm) / RECARGA); $('bDica').style.setProperty('--f', f * 100 + '%'); }
}

/* ---------- toque ---------- */
const dedos = new Map(); let gesto = null;
tela.addEventListener('pointerdown', ev => { Som.liga(); if (modo !== 'jogo') return; tela.setPointerCapture(ev.pointerId); dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); alvoCam = inerc = null; gesto = dedos.size === 1 ? { x: ev.clientX, y: ev.clientY, andou: 0, vx: 0, vy: 0, t: ev.timeStamp } : { ...gesto, andou: 99 }; });
addEventListener('pointermove', ev => {
  if (modo === 'capa') { ponteiro.capa = 1; ponteiro.x = ev.clientX; ponteiro.y = ev.clientY; ponteiro.t = T; return; }
  const a = dedos.get(ev.pointerId); if (!a || !gesto) return; const b = [ev.clientX, ev.clientY];
  if (dedos.size === 1) { const dx = b[0] - a[0], dy = b[1] - a[1]; gesto.andou = Math.max(gesto.andou, Math.hypot(b[0] - gesto.x, b[1] - gesto.y)); if (gesto.andou > 7) { tela.classList.add('puxa'); cam.x -= dx / cam.z; cam.y -= dy / cam.z; prende(); const dt = Math.max(1, ev.timeStamp - gesto.t) / 1000; gesto.vx = gesto.vx * .6 + dx / dt * .4; gesto.vy = gesto.vy * .6 + dy / dt * .4; } gesto.t = ev.timeStamp; }
  else { const o = [...dedos].find(([k]) => k !== ev.pointerId)[1], d0 = Math.hypot(a[0] - o[0], a[1] - o[1]), d1 = Math.hypot(b[0] - o[0], b[1] - o[1]); cam.x -= (b[0] - a[0]) / 2 / cam.z; cam.y -= (b[1] - a[1]) / 2 / cam.z; if (d0 > 5) aproxima(d1 / d0, (b[0] + o[0]) / 2, (b[1] + o[1]) / 2); }
  dedos.set(ev.pointerId, b);
});
const solta = ev => { if (!dedos.delete(ev.pointerId) || dedos.size) return; tela.classList.remove('puxa'); if (ev.type === 'pointerup' && gesto.andou <= 7) toca(ev.clientX, ev.clientY); else if (gesto.andou < 99 && ev.timeStamp - gesto.t < 60 && !calmo.matches) inerc = { x: Math.max(-2600, Math.min(2600, gesto.vx)), y: Math.max(-2600, Math.min(2600, gesto.vy)) }; gesto = null; };
addEventListener('pointerup', solta); addEventListener('pointercancel', solta);
tela.addEventListener('wheel', ev => { ev.preventDefault(); if (modo !== 'jogo') return; alvoCam = inerc = null; aproxima(Math.exp(-Math.max(-120, Math.min(120, ev.deltaY)) * (ev.ctrlKey ? .012 : .0022)), ev.clientX, ev.clientY); }, { passive: false });
addEventListener('keydown', ev => {
  document.body.classList.add('tecla');
  if (ev.key === 'Escape' && modo === 'jogo') { if (!$('veu').hidden) fecha(); else capa(); return; } if (modo !== 'jogo' || !$('veu').hidden) return;
  const p = 90 / cam.z, m = { ArrowLeft: [-p, 0], ArrowRight: [p, 0], ArrowUp: [0, -p], ArrowDown: [0, p] }[ev.key];
  if (m && !ev.target.closest('#bandeja')) { ev.preventDefault(); alvoCam = null; cam.x += m[0]; cam.y += m[1]; prende(); } else if ('+='.includes(ev.key)) aproxima(1.25); else if (ev.key === '-') aproxima(.8);
  else if (document.activeElement === tela && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); toca(L / 2, alturaUtil() / 2); }
});
// caixa do objeto no mundo
const caixa = i => { const b = D[i.n].b, k = i.esc || 1, a = i.flip < 0 ? [-b[2], -b[0]] : [b[0], b[2]]; return [i.x + a[0] * k, i.y + b[1] * k, i.x + a[1] * k, i.y + b[3] * k]; };
function toca(sx, sy) {
  const [x, y] = mundo(sx, sy); let melhor = null, d = 1e9;
  for (const i of [...cena.alvos, ...cena.luzes]) { if (!mostra(i)) continue; const [a, b, c, e1] = caixa(i), mx = Math.max((c - a) / 2, 20 / cam.z), my = Math.max((e1 - b) / 2, 20 / cam.z), q = Math.max(Math.abs(x - (a + c) / 2) / mx, Math.abs(y - (b + e1) / 2) / my); if (q <= 1.08 && q < d) { d = q; melhor = i; } }
  if (melhor) return achou(melhor);
  const pega = cena.itens.filter(i => mostra(i) && !i.alvo && !i.luz).reverse().find(i => { const [a, b, c, e1] = caixa(i), m = i.tampa ? 5 / cam.z : -(c - a) * .1; return x > a - m && x < c + m && y > b - m && y < e1 + m; });
  if (pega?.tampa) { pega.aberto = !pega.aberto; if (!pega.aberto && pega.dentro && !pega.dentro.surpresa && !pega.dentro.fora) pega.aberto = true; pega.pulo = T; if (pega.dentro && pega.aberto) pega.dentro.nasce = T; Som.toca(pega.aberto ? 'abre' : 'fecha'); return; }
  if (pega && (pega.anda || pega.surpresa || pega.nada)) { pega.pulo = T; if (pega.n === 'pessoa' && pega.o.r && Math.random() < .6) { for (let k = marcas.length; k--;) if (marcas[k].tipo === 'fala') marcas.splice(k, 1); marcas.push({ tipo: 'fala', x: pega.x, y: pega.y - (pega.o.k ? 64 : 88), t: T, dura: 3.2, txt: def.falas[(falaN++) % def.falas.length] }); } Som.toca(pega.n === 'pessoa' ? 'oi' : 'bicho'); return; }
  marcas.push({ tipo: 'nada', x, y, t: T, dura: .45 }); Som.toca('nada');
}
let falaN = 0;

/* ---------- jogo ---------- */
let sel = null, dicaEm = -99, some = 0;
const faltam = () => cena.alvos.filter(i => !i.fora);
function conta() { const q = def.alvos.length - F.f.length; $('tConta').textContent = q ? `${q === 1 ? 'Falta 1' : 'Faltam ' + q} de ${def.alvos.length}` : F.l.length < 5 ? 'Agora, as candeias' : 'Tudo achado'; }
function avisa(t, p1, p2, achou, dura = 7) { const a = $('aviso'); a.className = achou ? 'achou' : ''; a.replaceChildren(...[['h3', t], ['p', p1], ['p', p2]].filter(q => q[1]).map(([n, x]) => { const q = document.createElement(n); q.textContent = x; return q; })); a.hidden = true; a.offsetWidth; a.hidden = false; clearTimeout(some); some = setTimeout(() => a.hidden = true, dura * 1000); }
function escolhe(id) {
  sel = id; document.querySelectorAll('.alvo').forEach(b => b.classList.toggle('sel', b.dataset.id === id));
  if (id === 'luz') return avisa('Candeias', 'Cinco luzinhas escondidas pela cena. Ninguém acende uma candeia para pôr debaixo de um cesto!', 'Mateus 5:15');
  const i = cena.alvos.find(q => q.alvo.id === id), a = i.alvo; if (i.fora) avisa(a.nome, a.fato, a.r, 1); else avisa(a.nome, a.pista, `Está ${i.onde}.`);
}
function bandeja() {
  const b = $('bandeja'); b.replaceChildren();
  for (const i of cena.alvos) { const q = document.createElement('button'); q.className = 'alvo' + (i.fora ? ' ok' : ''); q.dataset.id = i.alvo.id; q.setAttribute('aria-label', i.alvo.nome + (i.fora ? ', achado' : '')); q.append(tela2(i.n, i.o)); q.onclick = () => escolhe(i.alvo.id); b.append(q); }
  const q = document.createElement('button'); q.className = 'alvo luz' + (F.l.length > 4 ? ' ok' : ''); q.dataset.id = 'luz'; q.dataset.n = F.l.length + ' de 5'; q.setAttribute('aria-label', 'Candeias'); q.append(tela2('candeia')); q.onclick = () => escolhe('luz'); b.append(q);
}
function achou(i) {
  i.fora = 1; const id = i.luz ? 'luz' : i.alvo.id, bt = document.querySelector(`.alvo[data-id="${id}"]`); const [a, b, c, e1] = caixa(i), mx = (a + c) / 2, my = (b + e1) / 2;
  marcas.push({ tipo: 'achou', x: mx, y: my, t: T, dura: .8 }); for (let k = marcas.length; k--;) if (marcas[k].tipo === 'dica') marcas.splice(k, 1);
  const abriuAntes = F.f.length >= LIBERA;
  if (i.luz) F.l.push(i.luz); else F.f.push(id); salva(); conta(); Som.toca(i.luz ? 'luz' : 'achou');
  bt.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calmo.matches ? 'auto' : 'smooth' });
  const chega = () => { bt.classList.add('pula'); setTimeout(() => bt.classList.remove('pula'), 500); if (i.luz) { bt.dataset.n = F.l.length + ' de 5'; if (F.l.length > 4) bt.classList.add('ok'); } else { bt.classList.add('ok'); bt.setAttribute('aria-label', i.alvo.nome + ', achado'); } };
  if (calmo.matches) chega(); else {
    const v = tela2(i.n, i.o, 160), [sx, sy] = naTela(mx, my); v.className = 'voa'; v.style.cssText = 'width:80px;height:80px'; document.body.append(v);
    setTimeout(() => { const r = bt.getBoundingClientRect(), ex = Math.max(0, Math.min(L - 70, r.left)) - 4, ey = r.top - 4; v.animate([{ transform: `translate(${sx - 40}px,${sy - 40}px) scale(${Math.max(.5, cam.z)})` }, { transform: `translate(${sx - 40}px,${sy - 100}px) scale(1.9)`, offset: .4, easing: 'ease-in' }, { transform: `translate(${ex}px,${ey}px) scale(.8)` }], { duration: 950, easing: 'ease-out' }).onfinish = () => { v.remove(); chega(); }; }, 0);
  }
  if (sel === id) sel = null; document.querySelectorAll('.alvo.sel').forEach(q => q.classList.remove('sel'));
  if (i.luz) { avisa(F.l.length < 5 ? `Candeia ${F.l.length} de 5` : 'As cinco candeias!', F.l.length < 5 ? 'Essa estava bem escondida.' : 'Nenhuma luz ficou escondida.', '', 1, 3); }
  else avisa(i.alvo.nome + '!', i.alvo.fato, i.alvo.r, 1);
  if (!i.luz && !faltam().length) { if (!F.melhor || F.t < F.melhor) F.melhor = F.t; F.viu = 1; for (const n of [idx, idx + 1]) if (CENAS[n]) ficha(CENAS[n].id).livre = 1; salva(); const de = def; setTimeout(() => modo === 'jogo' && def === de && fim(), 1900); }
  else if (!i.luz && !abriuAntes && F.f.length >= LIBERA && CENAS[idx + 1] && !S.c[CENAS[idx + 1].id]?.livre) { ficha(CENAS[idx + 1].id).livre = 1; salva(); const n = CENAS[idx + 1].nome; setTimeout(() => modo === 'jogo' && avisa('Cena nova aberta', `"${n}" já pode ser jogada. Aqui ainda faltam ${faltam().length}.`, '', 1, 5), 3600); }
}
$('bDica').onclick = () => {
  const fl = faltam(), i = sel === 'luz' ? cena.luzes.find(q => !q.fora) : fl.find(q => q.alvo.id === sel) || fl[0] || cena.luzes.find(q => !q.fora); if (!i) return;
  const resta = Math.ceil(RECARGA - (T - dicaEm)); if (resta > 0) return avisa('A dica está recarregando', `Pronta em ${resta} segundo${resta > 1 ? 's' : ''}.`, '', 0, 2.5);
  dicaEm = T; F.d++; salva(); const [a, b, c, e1] = caixa(i.em || i), mx = (a + c) / 2, my = (b + e1) / 2, r = Math.max(120, (c - a) * .62); const q = Math.random() * 6.28;
  marcas.push({ tipo: 'dica', x: mx + Math.cos(q) * r * .3, y: my + Math.sin(q) * r * .3, r, t: T, dura: 6 }); inerc = null;
  const z = Math.max(cam.z, Math.min(1.1, L / r / 2.5)); alvoCam = { x: mx, y: my, z, ate: T + 3 }; Som.toca('luz');
  if (i.luz) avisa('Candeia', i.em ? 'Abra para ver o que tem dentro.' : 'Está por aqui, bem à vista.', '', 0, 6); else avisa(i.alvo.nome, i.em && !i.em.aberto ? 'Está dentro do círculo. Tente abrir alguma coisa.' : 'Está dentro do círculo.', '', 0, 6);
};
const tempo = s => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
const acende = (q, no) => { const l = document.createElement('li'); if (!q) l.className = 'nao'; l.append(tela2('candeia', {}, 108), no); return l; };
function caixaFala(h, nos, bts) { const q = $('quadro'), t = document.createElement('h2'); t.id = 'qT'; t.textContent = h; const ln = document.createElement('div'); ln.className = 'linha'; bts.forEach(([x, fn, c]) => { const b = document.createElement('button'); b.textContent = x; if (c) b.className = c; b.onclick = fn; ln.append(b); }); q.replaceChildren(t, ...nos, ln); $('veu').hidden = false; q.focus(); }
const par = (t, c) => { const p1 = document.createElement('p'); p1.textContent = t; if (c) p1.className = c; return p1; };
const fecha = () => { $('veu').hidden = true; tela.focus({ preventScroll: true }); };
function fim() {
  $('aviso').hidden = true; Som.toca('fim'); const ul = document.createElement('ul');
  ul.append(acende(1, `Os ${def.alvos.length} achados em ${tempo(F.t)}`), acende(F.l.length > 4, F.l.length > 4 ? 'As cinco candeias' : `${F.l.length} de 5 candeias`), acende(!F.d, F.d ? `${F.d} dica${F.d > 1 ? 's' : ''} usada${F.d > 1 ? 's' : ''}` : 'Sem usar nenhuma dica'));
  const b = []; if (CENAS[idx + 1]) b.push(['Próxima cena', () => { fecha(); entra(idx + 1); }]); if (F.l.length < 5) b.push(['Procurar as candeias', fecha, 'claro']); b.push(['Esconder tudo de novo', () => { fecha(); entra(idx, 1); }, 'claro']); if (!CENAS[idx + 1]) b.push(['Ver as cenas', () => { fecha(); capa(); }]);
  caixaFala('Achou tudo!', [ul, par(def.fim), par(def.fimRef, 'ref')], b);
}
function entra(n, novo) {
  idx = n; def = CENAS[n]; F = ficha(def.id);
  if (novo) Object.assign(F, { semente: 1 + Math.random() * 1e6 | 0, f: [], l: [], t: 0, d: 0 });
  salva(); guarda.clear(); marcas.length = 0; inerc = null; sel = null; dicaEm = -99; cena = new Cena(def, F.semente);
  for (const i of cena.alvos) if (F.f.includes(i.alvo.id)) { i.fora = 1; if (i.em) i.em.aberto = 1; } for (const i of cena.luzes) if (F.l.includes(i.luz)) { i.fora = 1; if (i.em) i.em.aberto = 1; }
  modo = 'jogo'; $('capa').hidden = true; $('jogo').hidden = false; $('aviso').hidden = true; $('tNome').textContent = def.nome; conta(); bandeja(); $('bandeja').scrollLeft = 0; mede();
  [cam.x, cam.y] = def.casa; cam.z = zMin(); prende(); alvoCam = { x: def.casa[0], y: def.casa[1], z: Math.max(zMin() * 1.25, .72), ate: T + 3 }; tela.focus({ preventScroll: true });
  if (!S.ajuda) { S.ajuda = 1; salva(); caixaFala('Como jogar', [par('Ache na cena tudo que está na barra de baixo. Toque num alvo da barra para ler a pista.'), par('Arraste para andar e aproxime para ver de perto. Portas, cestos, baús, tendas e arbustos abrem com um toque.')], [['Começar', fecha]]); }
  else if (!faltam().length) fim();
}
function capa() {
  salva(); modo = 'capa'; $('jogo').hidden = true; $('veu').hidden = true; $('capa').hidden = false; def = CENAS[4]; cena = cenaCapa ||= new Cena(def, 77); guarda.clear(); marcas.length = 0; mede(); cartoes();
}
let cenaCapa = null; const fotos = {};
function cartoes() {
  const nav = $('cartoes'), novos = CENAS.map((d, n) => {
    const q = S.c[d.id], ab = aberta(n), ach = q?.f.length || 0, b = document.createElement('button'); b.className = 'cartao'; b.disabled = !ab; b.style.setProperty('--c', d.cor); b.dataset.id = d.id;
    const c = document.createElement('canvas'); c.width = 480; c.height = 320; const s = document.createElement('span'), t = document.createElement('b'), m = document.createElement('small'), i = document.createElement('i'); t.textContent = d.nome;
    m.textContent = !ab ? `Ache ${LIBERA} em "${CENAS[n - 1].nome}"` : ach === 10 ? `Completa em ${tempo(q.melhor || q.t)}` : ach ? `${ach} de 10 achados` : d.ref; i.style.setProperty('--p', ach * 10 + '%'); s.append(t, m); if (ab) s.append(i); b.append(c, s); b.onclick = () => { Som.liga(); entra(n); }; if (fotos[d.id]) c.getContext('2d').drawImage(fotos[d.id], 0, 0); return b;
  }); nav.replaceChildren(...novos);
  const pend = CENAS.filter(d => !fotos[d.id]); const um = () => { const d = pend.shift(); if (!d) return; if (modo === 'capa') { fotografa(d); const c = nav.querySelector(`[data-id="${d.id}"] canvas`); c?.getContext('2d').drawImage(fotos[d.id], 0, 0); } setTimeout(um, 60); }; setTimeout(um, 200);
}
function fotografa(d) { const c = fotos[d.id] = document.createElement('canvas'); c.width = 480; c.height = 320; const x = c.getContext('2d'), ce = new Cena(d, 77), z = .5, ox = d.casa[0] - 480, oy = Math.max(0, d.casa[1] - 420); x.setTransform(z, 0, 0, z, -ox * z, -oy * z); g = x; g.lineJoin = g.lineCap = 'round'; d.fundo(0); for (const i of ce.itens) { if (!mostra(i) || i.x < ox - 200 || i.x > ox + 1160 || i.y < oy - 50 || i.y > oy + 860) continue; const q = figura(i, .5); x.save(); x.translate(i.x, i.y); const k = i.esc || 1; x.scale(i.flip * k, k); x.drawImage(q.c, q.x, q.y, q.w, q.h); x.restore(); } d.frente?.(0); if (d.noite) { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#8d8fe0'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; d.brilho?.(); for (const i of ce.itens) if (i.lume) x.drawImage(clarao, i.x + i.lume[0] - i.lume[2], i.y + i.lume[1] - i.lume[2], i.lume[2] * 2, i.lume[2] * 2); } }

/* ---------- som: efeitos e uma lira que toca sozinha ---------- */
const Som = {
  liga() { if (!S.som) return; try { this.c ||= new AudioContext(); if (this.c.state === 'suspended') this.c.resume(); if (!this.v) { this.v = this.c.createGain(); this.v.connect(this.c.destination); this.lira(); } this.v.gain.value = 1; } catch {} },
  nota(f0, q, d, v, tipo = 'triangle', f1) { const c = this.c; if (!c || !S.som) return; const t = c.currentTime + q, o = c.createOscillator(), a = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(this.v); o.start(t); o.stop(t + d + .02); },
  toca(n) { const N = (...a) => this.nota(...a); ({ achou: () => [523, 659, 784, 1047].forEach((f0, i) => N(f0, i * .075, .5, .16)), luz: () => [880, 1319, 1760].forEach((f0, i) => N(f0, i * .06, .6, .09, 'sine')), abre: () => N(240, 0, .16, .18, 'triangle', 520), fecha: () => N(420, 0, .14, .14, 'triangle', 210), nada: () => N(170, 0, .08, .08, 'sine'), oi: () => { const b = 260 + Math.random() * 260; N(b, 0, .1, .1, 'triangle', b * 1.4); N(b * 1.3, .11, .13, .1, 'triangle', b * .95); }, bicho: () => N(480, 0, .18, .09, 'sine', 260), fim: () => [392, 523, 659, 784, 659, 784, 1047].forEach((f0, i) => N(f0, i * .13, .7, .15)) })[n]?.(); },
  lira() { const E = [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3]; let n = 3, k = 0; const bate = () => { if (S.som && !document.hidden && this.c.state === 'running') { if (k % 8 === 0) this.nota(E[[0, 2, 1, 0][k / 8 % 4]] / 2, 0, 2.6, .07, 'sine'); if (k % 2 === 0 || Math.random() < .35) { n = Math.max(0, Math.min(8, n + [-2, -1, -1, 1, 1, 2][Math.random() * 6 | 0])); this.nota(E[n], 0, 1.5, .045); } k++; } setTimeout(bate, 330); }; bate(); }
};
$('bSom').onclick = () => { S.som = !S.som; $('bSom').setAttribute('aria-pressed', S.som); if (Som.v) Som.v.gain.value = S.som ? 1 : 0; Som.liga(); salva(); };
$('bVoltar').onclick = capa; $('bMais').onclick = () => { alvoCam = null; aproxima(1.35); }; $('bMenos').onclick = () => { alvoCam = null; aproxima(1 / 1.35); };
addEventListener('resize', mede); addEventListener('pagehide', salva); document.addEventListener('visibilitychange', () => document.hidden && salva()); setInterval(() => modo === 'jogo' && salva(), 10000);

const abre = d => {
  let o = d?.S; if (!o) try { o = JSON.parse(localStorage.getItem(CHAVE)); } catch {} if (o?.c) S = { ...S, ...o }; $('bSom').setAttribute('aria-pressed', S.som);
  miniatura($('bDica').firstElementChild, 'candeia'); capa(); if (d?.onde >= 0) entra(d.onde); requestAnimationFrame(quadro);
};
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S, onde: modo === 'jogo' ? idx : -1 })); hot?.ready ? hot.ready(abre) : abre(hot?.data ?? {});
window.__jogo = { entra, cam, prende, aproxima, figura, mostra, Cena, CENAS, D, caixa, naTela, get cena() { return cena; }, get S() { return S; }, get F() { return F; }, get modo() { return modo; }, get base() { return base; } };
}
