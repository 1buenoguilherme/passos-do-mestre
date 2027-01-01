// Monta os lugares: o que existe em cada vila, quem trabalha ali e por onde se anda.
import * as THREE from 'three';
import { LUGAR, P, planos, prepararRelevo, criarChao, altura, distEstrada, distAgua, inclinacao, ruido, fbm, X0, X1, Z0, Z1 } from './terreno.js';
import { Obra, materiais, semear, sorte } from './construcoes.js';
import { criarNatureza, vento } from './natureza.js';
import { criarAgua } from './agua.js';
const L = (k, dx, dz) => [LUGAR[k][0] + dx, LUGAR[k][1] + dz];

// Figuras: [modelo, roupas]. Tintas possíveis na época: lã crua, garança, índigo, açafrão, casca de noz.
export const FIGURA = {
  jesus: ['jesus', { tunica: '#ddd2ba', manto: '#6f2d31', faixa: '#6f2d31', tom: '#e9cfb4', cabelo: '#dcd0c8' }], maria: ['senhora', { tunica: '#5b6f8c', veu: '#d6cbb0', faixa: '#39485f', tom: '#eed5bb' }], servo: ['jovem', { tunica: '#a98d63', faixa: '#5d4630', tom: '#dcbd9c' }], mestre: ['velho', { tunica: '#d8cdb4', manto: '#54613f', faixa: '#54613f' }],
  samar: ['mulher', { tunica: '#96583a', veu: '#cdb98f', faixa: '#50301f', tom: '#e3c3a1' }], joao: ['jovem', { tunica: '#8b9a7c', faixa: '#4a5440', tom: '#e6cbad' }], pedro: ['homem', { tunica: '#a08a66', manto: '#3f5064', faixa: '#3f5064', tom: '#dfc0a0' }], jairo: ['velho', { tunica: '#e0d8c4', manto: '#3d4363', faixa: '#3d4363' }],
  vizinha: ['senhora', { tunica: '#7c6a4c', veu: '#9f8c6b', faixa: '#4d3f2c', tom: '#dfc0a0' }], filipe: ['homem', { tunica: '#b9ab8a', manto: '#6b4b33', faixa: '#6b4b33' }], andre: ['homem', { tunica: '#8f7552', manto: '#5c6b50', faixa: '#40492f', tom: '#dcbb99' }], menino: ['menino', { tunica: '#c0a268', faixa: '#7c5b34', tom: '#e6c9a8' }],
  cobrador: ['homem', { tunica: '#d5cbb3', manto: '#5a3a52', faixa: '#5a3a52' }], pescador: ['homem', { tunica: '#7f725c', manto: '#54493a', faixa: '#40382d', tom: '#d2ae8b' }], marta: ['mulher', { tunica: '#6f7f5a', veu: '#c9b88f', faixa: '#454f38' }], irma: ['mulher', { tunica: '#5a5668', veu: '#a9a092', faixa: '#3c394a', tom: '#ecd4bc' }],
  tome: ['homem', { tunica: '#9c8f78', manto: '#7a5230', faixa: '#5a3a20' }], cego: ['velho', { tunica: '#8b8069', manto: '#5c5244', faixa: '#4c4336' }], zaq: ['zaqueu', { tunica: '#3a6460', manto: '#a87b34', faixa: '#c9ac62', tom: '#eccfb0' }], homem: ['homem', { tunica: '#b59c74', manto: '#6a5b48', faixa: '#59452f', tom: '#dabb99' }],
  cleopas: ['homem', { tunica: '#a79677', manto: '#4b5a44', faixa: '#39452f' }], amigo: ['jovem', { tunica: '#8a6f57', faixa: '#4d3827', tom: '#e2c5a5' }], seguidor1: ['homem', { tunica: '#a79a80', manto: '#70543b', faixa: '#70543b', tom: '#e4c6a6' }], seguidor2: ['jovem', { tunica: '#8a8466', faixa: '#544f38', tom: '#e6cbad' }],
  mulher: ['mulher', { tunica: '#8b7a63', veu: '#8d7c65', faixa: '#5c4d3b', tom: '#e6cdb4' }],
};
// Onde cada pessoa dos mistérios fica (metros a partir do centro da vila) e a pose
export const CENA = [
  { l: 'cana', npc: [[-4.2, -1.2, 'pedir'], [1.1, -3.4, 'oferecer'], [6.6, 2.6, 'falar']], alvo: [4.6, -2.4], chegada: [0, 4] },
  { l: 'sicar', npc: [[-4.5, 6.5, 'falar'], [-6.3, -1.4, 'falar'], [-12.5, -4.6, 'cajado']], alvo: [-7.4, 1.9], chegada: [-5, 3] },
  { l: 'cafarnaum', npc: [[-6.5, 2, 'pedir'], [2.8, 4.6, 'falar'], [7.4, -1.6, 'falar']], alvo: [0, 3], chegada: [0, 4] },
  { l: 'betsaida', npc: [[-9, 1.5, 'falar'], [6.5, 3.5, 'falar'], [8.2, 4.6, 'oferecer']], alvo: [0, 2], chegada: [0, 6] },
  { l: 'cafarnaum', npc: [[-4, 7, 'falar'], [-.5, 9, 'falar'], [4.8, 11, 'puxar']], alvo: [1.4, 13.8], chegada: [0, 9] },
  { l: 'betania', npc: [[-9, 4, 'falar'], [-2, 6, 'pedir'], [4.5, 2.5, 'chorar']], alvo: [12.6, -5.6], chegada: [0, 4] },
  { l: 'jerico', npc: [[-8, 1.5, 'falar'], [5.5, 3.8, 'falar'], [-1.5, 8, 'oferecer']], alvo: [0, 5], chegada: [0, 2] },
  { l: 'emaus', npc: [[7.5, 7.5, 'falar'], [9.4, 5.6, 'parado'], [-3.4, -1.4, 'oferecer']], alvo: [3, 3.5], chegada: [0, 4] },
];
export const FIGUEIRAS = [[-26, -12], [3.5, -7.5], [-17.5, 21], [-24, 8]].map(([a, b]) => L('jerico', a, b)); // a de índice 2 é a certa
export const CESTOS = [[-15, 3], [-13, -7], [-7, -10], [1, -11], [9, -9], [15, -3.5], [17, 5], [11, 13], [3, 15], [-6, 14], [-13, 11], [-4, -3]].map(([a, b]) => L('betsaida', a, b));
const centro = k => [0, 2];
// casas: [lugar, dx, dz, largura, fundo, altura, opções, giro (padrão: porta para o centro)]
const CASAS = [
  ['cana', 1, -10.2, 12, 7, 3.6, { escada: 1, potes: 0, janelas: 2 }, 0], ['cana', -14, -4, 7, 5.5, 2.9], ['cana', 15.5, -5, 7, 6, 3, { toldo: '#b9a27a' }], ['cana', -13, -17, 6.5, 5.5, 2.8], ['cana', 14, -19, 7.5, 5.5, 2.9], ['cana', -25, -9, 6, 5, 2.7, { rebocada: 1 }], ['cana', 27, -12, 6.5, 5.5, 2.9], ['cana', 1, -24, 8, 6, 3.1], ['cana', -16, 23, 7, 5.5, 2.9], ['cana', 13, 22, 6.5, 5.5, 2.8, { rebocada: 1 }], ['cana', 27, 19, 7, 5, 2.8],
  ['sicar', 14, -14, 7, 5.5, 2.9], ['sicar', 23, -6, 6.5, 5.5, 2.8, { toldo: '#a8946c' }], ['sicar', 24, -21, 7, 6, 3, { rebocada: 1 }], ['sicar', 13, -27, 7, 5, 2.8], ['sicar', 34, -13, 6.5, 5, 2.8], ['sicar', 33, 2, 6, 5, 2.7],
  ['cafarnaum', -12, -4, 7.5, 6, 2.9, { toldo: '#a08a63' }], ['cafarnaum', -14, 6.5, 7, 5.5, 2.8], ['cafarnaum', -12, -15, 7, 6, 2.9], ['cafarnaum', 11.5, -12, 7.5, 6, 3], ['cafarnaum', 14, 4.5, 6.5, 5, 2.8], ['cafarnaum', 22, -6, 7, 5.5, 2.8], ['cafarnaum', -24, -3, 7, 5.5, 2.8], ['cafarnaum', -23, -14, 6.5, 5.5, 2.9], ['cafarnaum', 23, -18, 7, 6, 2.9], ['cafarnaum', -13, -26, 7, 5.5, 2.8],
  ['betsaida', 34, -8, 6.5, 5.5, 2.8], ['betsaida', 40, 2, 6.5, 5, 2.7], ['betsaida', 43, -16, 7, 5.5, 2.8], ['betsaida', 33, -19, 6, 5, 2.7],
  ['betania', -13, -4, 7, 5.5, 2.9, { toldo: '#a99370' }], ['betania', -3, -10, 8, 6, 3.1, { rebocada: 1 }], ['betania', -15, 13, 7, 5.5, 2.9], ['betania', -2, 18, 7.5, 5.5, 3], ['betania', 12, 17, 7, 5.5, 2.8], ['betania', -24, 6, 6.5, 5, 2.8], ['betania', -15, -15, 6.5, 5.5, 2.8],
  ['jerico', -12, -6, 8, 6, 3.2, { rebocada: 1, toldo: '#b5935f' }], ['jerico', 15, -3, 7.5, 6, 3], ['jerico', -13, 7, 7, 5.5, 3, { rebocada: 1 }], ['jerico', 14, 10, 9, 7, 3.8, { rebocada: 1, escada: 1 }], ['jerico', -9, -18, 7, 5.5, 2.9], ['jerico', 17, -15, 7, 6, 3], ['jerico', 2, 20, 7, 5.5, 2.9, { rebocada: 1 }], ['jerico', 26, 4, 7, 5.5, 2.9],
  ['emaus', -2, -7.5, 9, 6, 3.3, { toldo: '#b49a70' }, 0], ['emaus', -14, -2, 7, 5.5, 2.9], ['emaus', 11.5, -7, 7, 5.5, 2.9], ['emaus', -12, 13, 7, 5.5, 2.8, { rebocada: 1 }], ['emaus', 5, 18, 7, 5.5, 2.9], ['emaus', -24, 6, 6.5, 5, 2.8], ['emaus', 14, -18, 6.5, 5.5, 2.8]];
const PEDRA = { cana: 'pedra_calcaria', sicar: 'pedra_calcaria', cafarnaum: 'basalto', betsaida: 'basalto', betania: 'pedra_calcaria', jerico: 'pedra_amarela', emaus: 'pedra_amarela' };
const TOM = { basalto: ['#f2ece6', '#dcd6d0'], pedra_calcaria: ['#fff3dd', '#f0e2c8'], pedra_amarela: ['#fff0d6', '#f3e0bd'] };

export async function criarMundo(tex, leve) {
  const grupo = new THREE.Group(), mats = materiais(tex), solidos = [], obras = {};
  // Jerusalém: o templo ao centro, casas em volta
  const JT = L('jerusalem', -14, -2), cidade = [];
  semear(99); for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 33 + (i % 23) * 1.0 + sorte() * 5; let x = JT[0] + Math.cos(a) * r * 1.02, z = JT[1] + Math.sin(a) * r * .98; if (Math.abs(x - JT[0]) < 34 && Math.abs(z - JT[1]) < 28.5 || distEstrada(x, z) < 9 || Math.hypot(x - LUGAR.emaus[0], z - LUGAR.emaus[1]) < 42 || x > JT[0] + 31 || cidade.some(c => Math.hypot(c[0] - x, c[1] - z) < 7.6)) continue; cidade.push([x, z, 6 + sorte() * 2.5, 5.5 + sorte() * 2, 3 + sorte() * 3, sorte() * 4 | 0]); }
  planos.push([...JT, 37, 17]); for (const c of cidade) planos.push([c[0], c[1], 5]);
  const SIN = L('cafarnaum', -3, -33), TUM = L('betania', 16, -11); planos.push([...SIN, 11]); planos.push([...TUM, 8]);
  for (const [k, dx, dz, w, d] of CASAS) planos.push([...L(k, dx, dz), Math.hypot(w, d) / 2 + .6]);
  planos.push([...L('sicar', -9, 0), 4]); planos.push([...L('cana', 1, 0), 11]);
  // cômodos anexos: só onde não atrapalham caminho, pessoas, praça ou vizinhos
  const ocupado = []; CENA.forEach(c => { for (const q of [...c.npc, c.alvo, c.chegada]) ocupado.push([...L(c.l, q[0], q[1]), 1.6]); }); for (const q of [...CESTOS, ...FIGUEIRAS, ...PONTOS.map(q => [q[1], q[2]])]) ocupado.push([q[0], q[1], 2.2]); for (const [k, r] of [['cana', 10], ['cafarnaum', 9], ['jerico', 9], ['betania', 9], ['emaus', 8]]) ocupado.push([...L(k, 0, 2), r]);
  for (const [l, lista] of Object.entries(MULTIDAO)) for (const q of lista) ocupado.push([...L(l, q[0], q[1]), 1.2]); for (const [k, a, b] of [['cana', -17.5, 4.4], ['cana', 10, 9], ['cafarnaum', -9, 1.2], ['cafarnaum', -22.5, 7], ['cafarnaum', -12, 15], ['betania', -8.2, 7.6], ['jerico', 7.5, -4.5], ['jerico', -6.5, 10.5], ['emaus', -19, 15]]) ocupado.push([...L(k, a, b), 2.6]); ocupado.push([...SIN, 9], [...TUM, 8.5]);
  const casas3 = CASAS.map(([k, dx, dz, w, d, h, op = {}, rot], i) => { semear(1000 + i * 31); const [x, z] = L(k, dx, dz), r = rot ?? Math.atan2(-dx, 2 - dz) + (sorte() - .5) * .3; return { k, x, z, w, d, h, op, r, anexo: 0, alto: w > 6.8 && i % 3 == 0 ? (i % 2 ? 1 : -1) : 0 }; });
  casas3.forEach((q, i) => { if (q.op.escada || i % 5 == 4) return; for (const s of i % 2 ? [1, -1] : [-1, 1]) { const C = Math.cos(q.r), S = Math.sin(q.r), xs = [q.w / 2 + .6, q.w * .8, q.w * 1.1 + .6], zs = [-q.d / 2, 0, q.d / 2 + 1.2]; if (xs.every(a => zs.every(b => { const x = q.x + C * s * a + S * b, z = q.z - S * s * a + C * b; return distEstrada(x, z) > 3.4 && distAgua(x, z) > 3 && ocupado.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2]) && casas3.every((c, j) => j == i || Math.hypot(c.x - x, c.z - z) > Math.hypot(c.w, c.d) / 2 + 1 + (c.anexo ? c.w * .45 : 0)); }))) { q.anexo = s; planos.push([q.x + C * s * q.w * .8, q.z - S * s * q.w * .8, q.w * .5]); break; } } });
  prepararRelevo();
  const pracas = [[...L('cana', 1, 0), 9], [...L('cafarnaum', 0, 2), 9], [...L('sicar', -8, 0), 5], [...L('jerico', 0, 2), 8], [...L('betania', -2, 3), 8], [...L('emaus', 2, 2), 8], [...L('betania', 12.6, -5), 3.5], ...CASAS.map(([k, dx, dz, w]) => [...L(k, dx, dz), w / 2 + 1.2])];
  const chao = criarChao(tex, pracas, leve); grupo.add(chao.grupo); await pausa();
  const agua = criarAgua(tex, leve); grupo.add(agua.grupo); await pausa();

  // cada lugar é montado duas vezes: completo para perto, simples para longe
  const obra = (k, f, centro = LUGAR[k]) => { const par = [0, 1].map(l => { if (l && !centro) return null; const o = new Obra(l, leve); f(o); const g = o.terminar(mats); grupo.add(g); if (!l) solidos.push(...o.solidos); return g; }); obras[k] = { par, centro }; };
  const casas = (o, k) => { semear(k.length * 977 + 13); for (const c of casas3) if (c.k == k) o.em(c.x, c.z, c.r).casa(c.w, c.d, c.h, PEDRA[k], { cor: TOM[PEDRA[k]][sorte() * 2 | 0], anexo: c.anexo, alto: c.alto, ...(c.alto ? { beiral: false } : {}), ...(c.anexo ? { escada: 0 } : {}), ...c.op }); };
  const em = (o, k, dx, dz, r = 0) => o.em(...L(k, dx, dz), r);

  obra('cana', o => { casas(o, 'cana');
    for (let i = 0; i < 6; i++) em(o, 'cana', 3.3 + i * .88, -5.6 + (i % 2) * .5).talha(0, 0);
    for (const [x, z, r] of [[-5.5, 3.6, .1], [5.6, 6, -.15], [-9, 9, .5]]) { em(o, 'cana', x, z, r).mesa(0, 0, 3.2, 1, .38); for (let i = 0; i < 5; i++) o.pao(-1.3 + i * .6, .42, (i % 2 - .5) * .4); o.pote(.3, 0, .11, '#a8653f', .42); o.pote(-.6, .15, .09, '#c08a5c', .42); o.tapete(0, 1.15, 3.4, 1, '#7a3b36'); o.tapete(0, -1.15, 3.4, 1, '#4d5a46'); }
    em(o, 'cana', -4, -4.4).pano('linho', [-2.6, 2.9, -2], [2.6, 2.9, -2], [2.6, 2.3, 2.3], [-2.6, 2.3, 2.3], { cor: '#8e3b3e', barriga: .3 }); for (const s of [-1, 1]) o.vara('madeira', [s * 2.6, 0, 2.3], [s * 2.6, 2.3, 2.3], .05, '#9b7d5a');
    em(o, 'cana', -17.5, 4.4).moinho(0, 0); em(o, 'cana', 0, 0).cerca('pedra_calcaria', [[19, 13], [20, 20], [30, 26]], 1, '#f2e6cc'); o.cerca('pedra_calcaria', [[-20, 15], [-24, 24], [-20, 29]], 1, '#f2e6cc'); em(o, 'cana', 10, 9).cesto(0, 0, .35, 0, 1);
  }); await pausa();
  obra('sicar', o => { casas(o, 'sicar'); em(o, 'sicar', -9, 0).poco(0, 0); o.pote(1.9, -.9, .27, '#b0693f'); em(o, 'sicar', -14, 5).cerca('pedra_calcaria', [[0, 3], [-3, 0], [-3, -6], [0, -9]], .9, '#f2e6cc'); for (const [x, z] of [[21, 15], [24, 18], [18, 19], [26, 13.5]]) em(o, 'sicar', x, z).feixe(0, 0); });
  obra('cafarnaum', o => { casas(o, 'cafarnaum'); o.em(...SIN, 0).sinagoga(); const s = -Math.PI / 2;
    o.redes(...L('cafarnaum', -12, 15), -.12); em(o, 'cafarnaum', -6.5, 15.5).rede(0, 0); o.barco(...L('cafarnaum', 1, 20.5), s + .25, { y: .02, terra: 1 }); o.barco(...L('cafarnaum', -6.5, 22.5), s - .1, { y: -.05, vela: 0, terra: 1 });
    em(o, 'cafarnaum', 6, 8.6).cesto(0, 0, .36); o.cesto(.8, .2, .3); em(o, 'cafarnaum', -22.5, 7).prensa(0, 0); em(o, 'cafarnaum', -9, 1.2).tenda(0, 0, '#9c7d52'); o.cesto(-.6, 0, .22, .8, 1); o.cesto(.3, .1, .2, .8); });
  obra('betsaida', o => { casas(o, 'betsaida'); o.barco(...L('betsaida', -18, 30), .9, { y: -.15, terra: 1 }); o.redes(...L('betsaida', 27, 21), .3, 2); });
  await pausa();
  obra('betania', o => { casas(o, 'betania'); o.em(...TUM, -.55).tumulo(); em(o, 'betania', -8.2, 7.6, .4).tear(0, 0); em(o, 'betania', 6, 9.5).cesto(0, 0, .32); em(o, 'betania', 0, 0).cerca('pedra_calcaria', [[19, 2], [24, 8], [22, 15]], 1, '#f2e6cc'); });
  obra('jerico', o => { casas(o, 'jerico'); em(o, 'jerico', 7.5, -4.5, .3).tenda(0, 0, '#a8843f'); o.cesto(-.6, 0, .24, .8); o.cesto(.1, .1, .22, .8, 1); o.cesto(.8, 0, .2, .8); em(o, 'jerico', -6.5, 10.5, -.4).tenda(0, 0, '#7f4a3a'); o.pote(-.5, 0, .2, '#b5744a', .8); o.pote(.1, .1, .16, '#9a5b38', .8); o.pote(.7, 0, .22, '#c08a5c', .8); });
  obra('emaus', o => { casas(o, 'emaus'); em(o, 'emaus', -2, -2.4).mesa(0, 0, 2.6, .9, .4); for (const x of [-.8, 0, .8]) o.pao(x, .44, 0, .15); o.pote(.4, .2, .1, '#a8653f', .44); o.tapete(0, 1, 2.6, .8, '#5d4a63'); em(o, 'emaus', 0, 0).cerca('pedra_amarela', [[13, 1], [19, 6], [26, 7]], 1, '#f2e2c0'); em(o, 'emaus', -19, 15).prensa(0, 0); });
  await pausa();
  obra('templo', o => o.em(...JT, 0, 17).templo(), null);
  obra('jerusalem', o => { const simples = o.longe; for (const [x, z, w, d, h, q] of cidade) { o.longe = simples || distEstrada(x, z) > 42 ? 1 : 0; o.em(x, z, q * 1.5708 + (sorte() - .5) * .2).casa(w, d, h, 'pedra_calcaria', { cor: TOM.pedra_calcaria[sorte() * 2 | 0], rebocada: sorte() < .4, escada: 0, potes: 0, janelas: 2, alto: sorte() < .4 ? (sorte() < .5 ? -1 : 1) : 0 }); } });
  obra('caminho', o => { const ap = P(960, 1560); o.em(...ap).aprisco(6.5, 'pedra_calcaria', '#efe2c8'); o.em(...P(990, 1905), .3).prensa(0, 0); semear(5); // muros de terraço nas encostas
    for (const [a, b, c, d] of [[700, 480, 770, 500], [960, 640, 1030, 690], [1040, 1300, 1060, 1180], [840, 1480, 830, 1390], [640, 2235, 730, 2240], [1090, 2030, 1150, 2020]]) { const A = P(a, b), B = P(c, d); o.em(...A).cerca('pedra_calcaria', [[0, 0], [B[0] - A[0], B[1] - A[1]]], .8, '#cdbf9f'); } });
  await pausa();

  // barcos que balançam, espelhos do poço e das talhas (estas só aparecem cheias depois do mistério de Caná)
  agua.barco(mats, ...L('cafarnaum', 27, 24), .5); agua.barco(mats, ...P(1640, 760), 2.2); agua.barco(mats, ...P(1830, 900), .7); agua.barco(mats, ...L('betsaida', 20, 31), 2);
  { const [x, z] = L('sicar', -9, 0); agua.espelho(x, altura(x, z) + .3, z, .59); }
  const talhas = []; for (let i = 0; i < 6; i++) { const [x, z] = L('cana', 3.3 + i * .88, -5.6 + (i % 2) * .5); talhas.push(agua.espelho(x, altura(x, z) + .78, z, .28)); }

  // ---- vegetação ----
  const nat = criarNatureza(tex, leve); semear(2024);
  const copas = [], ocup = []; for (const [id, x, z] of PONTOS) { ocup.push([x, z, 3]); if (id == 'templo') for (let i = 1; i < 6; i++) ocup.push([x - i * 5, z + i * 2, 4.5]); }
  for (const [x, z] of FIGUEIRAS) copas.push([x, altura(x, z) + 4.6, z, 3.3]);
  for (const s of solidos) ocup.push([s.x, s.z, (s.r || Math.hypot(s.w, s.d)) + .8]);
  for (const c of CENA) for (const q of [...c.npc, c.alvo, c.chegada]) ocup.push([...L(c.l, q[0], q[1]), 2.4]); for (const q of CESTOS) ocup.push([...q, 1.5]); for (const q of FIGUEIRAS) ocup.push([...q, 6]);
  const livre = (x, z, r, est = 2.6) => distEstrada(x, z) > est + r * .5 && distAgua(x, z) > 2 + r * .3 && ocup.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2] + r);
  const praca = (x, z, r) => pracas.slice(0, 7).every(p => Math.hypot(p[0] - x, p[1] - z) > p[2] + r - 1);
  const tronco = (x, z, r, h) => solidos.push({ x, z, r, topo: altura(x, z) + h });
  const planta = (k, x, z, s, r, folga) => { if (!livre(x, z, folga) || !praca(x, z, folga) || inclinacao(x, z) > .7) return false; nat.por(k, x, z, s); if (k == 'oliveira') copas.push([x, altura(x, z) + 3.1 * s, z, 2.1 * s]); if (k == 'sicomoro') copas.push([x, altura(x, z) + 4.6 * s, z, 3.6 * s]); tronco(x, z, r * s, 2); ocup.push([x, z, folga * .9]); return true; };
  for (const [x, z] of FIGUEIRAS) { nat.por('sicomoro', x, z, 1); tronco(x, z, .95, 2); }
  const bosque = (k, px, py, rx, rz, n, passo, r, folga) => { const [cx, cz] = P(px, py); let f = 0; for (let t = 0; t < n * 6 && f < n; t++) { const x = cx + (sorte() * 2 - 1) * rx, z = cz + (sorte() * 2 - 1) * rz; if (planta(k, x, z, .85 + sorte() * .45, r, folga)) f++; } };
  for (const [px, py, rx, rz, n] of [[520, 300, 30, 10, 16], [400, 620, 22, 14, 12], [690, 610, 20, 12, 12], [960, 1000, 18, 26, 14], [760, 1420, 20, 18, 12], [1000, 1350, 12, 20, 9], [1180, 1930, 20, 14, 20], [1040, 1840, 12, 16, 16], [1200, 2210, 26, 12, 14], [860, 2260, 30, 10, 16], [600, 2060, 22, 12, 12], [360, 1900, 20, 16, 13], [480, 2180, 22, 10, 12], [980, 480, 22, 16, 12], [1180, 400, 12, 14, 7], [1180, 850, 12, 22, 9], [330, 440, 14, 18, 8]]) bosque('oliveira', px, py, rx, rz, n, 4, .42, 1.9);
  bosque('palmeira', 1400, 1840, 34, 32, 34, 4, .3, 1.1); bosque('palmeira', 1500, 1700, 16, 20, 9, 4, .3, 1.1); bosque('palmeira', 1420, 560, 30, 12, 10, 4, .3, 1.1); bosque('palmeira', 1150, 900, 10, 26, 7, 4, .3, 1.1); bosque('palmeira', 1800, 330, 40, 14, 8, 4, .3, 1.1);
  for (const [px, py, n] of [[900, 2120, 7], [660, 1800, 8], [1000, 1770, 6], [560, 1960, 6], [640, 380, 4], [960, 1180, 4]]) bosque('cipreste', px, py, 14, 14, n, 3, .25, 1.1);
  bosque('sicomoro', 1330, 1700, 20, 16, 3, 8, .95, 4); bosque('sicomoro', 1120, 760, 14, 14, 2, 8, .95, 4);
  for (let i = 0; i < (leve ? 900 : 1300); i++) { const x = X0 + 10 + sorte() * (X1 - X0 - 20), z = Z0 + 10 + sorte() * (Z1 - Z0 - 20), d = distEstrada(x, z); if (d > 75) continue; if (fbm(x * .04 + 9, z * .04, 2) < .34) continue; if (livre(x, z, .6) && praca(x, z, .5)) nat.por('moita', x, z, .6 + sorte() * .9); }
  for (let i = 0; i < 900; i++) { const x = X0 + 10 + sorte() * (X1 - X0 - 20), z = Z0 + 10 + sorte() * (Z1 - Z0 - 20); if (!livre(x, z, .4) || !praca(x, z, .4)) continue; const g = sorte() ** 4, s = .16 + g * 1.5, ba = Math.hypot(x - 95, z + 110) < 130; nat.por('pedra', x, z, s, altura(x, z) + s * .1, ba ? '#aaa298' : '#d3c7ac'); if (s > .55) tronco(x, z, s * .85, s); }
  for (let i = 0; i < 2600; i++) { const x = P(1000, 0)[0] + sorte() * 210, z = P(0, 250)[1] + sorte() * 330, a = distAgua(x, z); if (a > .2 && a < 2.2 && ruido(x * .1, z * .1) > .52 && ocup.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2] + 1)) nat.por('junco', x, z, .7 + sorte() * .6); }
  const trigal = L('sicar', 22, 24); for (let j = 0; j < 34; j++) for (let i = 0; i < 46; i++) { const x = trigal[0] - 12 + i * .52 + sorte() * .3, z = trigal[1] - 7 + j * .52 + sorte() * .3; if (distEstrada(x, z) > 2.4) nat.por('trigo', x, z, .8 + sorte() * .35); }
  const rebanho = P(905, 1500), redil = P(960, 1560); for (let i = 0; i < 17; i++) { const a = sorte() * 6.28, r = 2 + sorte() * 7, x = rebanho[0] - 5 + Math.cos(a) * r, z = rebanho[1] + Math.sin(a) * r; if (distEstrada(x, z) > 1.5) nat.por(i % 3 ? 'pasta' : 'ovelha', x, z, .9 + sorte() * .2); } for (let i = 0; i < 6; i++) nat.por(i % 2 ? 'pasta' : 'ovelha', redil[0] + sorte() * 6 - 3, redil[1] + sorte() * 6 - 3, .95);
  // mato rente às paredes e muros
  for (const s of solidos) { if (s.r || s.topo - altura(s.x, s.z) > 9) continue; const per = (s.w + s.d) * 4; for (let i = 0; i < per * .55; i++) { const f = sorte() < s.w / (s.w + s.d), u = f ? (sorte() * 2 - 1) * s.w : (sorte() < .5 ? -1 : 1) * (s.w + .12 + sorte() * .2), v = f ? (sorte() < .5 ? -1 : 1) * (s.d + .12 + sorte() * .2) : (sorte() * 2 - 1) * s.d, x = s.x + s.c * u + s.s * v, z = s.z - s.s * u + s.c * v; if (ruido(x * .5 + 7, z * .5) < .47 || distEstrada(x, z) < 1.8 || distAgua(x, z) < 1) continue; nat.por('mato', x, z, .45 + sorte() * .75); } }
  nat.fechar(); grupo.add(nat.grupo); await pausa();
  chao.cobrir({ livre: (x, z, r) => livre(x, z, r) && praca(x, z, r), solidos, leve, vento }); await pausa();

  // ---- por onde se anda ----
  const TC = 8, mapa = new Map(), ch = (x, z) => Math.floor(x / TC) * 1000 + Math.floor(z / TC);
  for (const s of solidos) { const r = (s.r || Math.hypot(s.w, s.d)) + .6; for (let a = Math.floor((s.x - r) / TC); a <= Math.floor((s.x + r) / TC); a++) for (let b = Math.floor((s.z - r) / TC); b <= Math.floor((s.z + r) / TC); b++) { const k = a * 1000 + b; mapa.has(k) ? mapa.get(k).push(s) : mapa.set(k, [s]); } }
  const aqui = (x, z) => mapa.get(ch(x, z)) || [];
  const dentro = (s, x, z, r) => { if (s.r) return Math.hypot(x - s.x, z - s.z) < s.r + r; const a = x - s.x, b = z - s.z, u = s.c * a - s.s * b, v = s.s * a + s.c * b; return Math.abs(u) < s.w + r && Math.abs(v) < s.d + r; };
  const chaoBom = (x, z) => x > X0 + 46 && x < X1 - 30 && z > Z0 + 30 && z < Z1 - 34 && distAgua(x, z) > .5 && inclinacao(x, z) < .95;
  const bloqueado = (x, z, r = .32) => !chaoBom(x, z) || aqui(x, z).some(s => dentro(s, x, z, r));
  const sobe = (x, z, y) => copas.some(c => Math.abs(c[0] - x) < c[3] && Math.hypot(c[0] - x, (c[1] - y) * 1.25, c[2] - z) < c[3]) || aqui(x, z).some(s => y < s.topo && dentro(s, x, z, s.r ? .45 : .22));
  // ponto livre mais perto: o progresso salvo pode cair onde hoje há uma parede
  const vaga = (x, z) => { for (let r = 0; r < 45; r += .8) for (let i = 0, n = r ? Math.ceil(r * 5) : 1; i < n; i++) { const a = i / n * 6.2832, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; if (!bloqueado(X, Z, .5)) return [X, Z]; } return null; };
  // empurra para fora dos obstáculos, o que faz deslizar ao longo das paredes
  function mover(p, dx, dz) { const R = .34; let x = p.x + dx, z = p.z + dz;
    for (let k = 0; k < 2; k++) for (const s of aqui(x, z)) { if (!dentro(s, x, z, R)) continue; if (s.r) { const a = x - s.x, b = z - s.z, d = Math.hypot(a, b) || .01, f = (s.r + R) / d; x = s.x + a * f; z = s.z + b * f; } else { const a = x - s.x, b = z - s.z; let u = s.c * a - s.s * b, v = s.s * a + s.c * b; const eu = s.w + R - Math.abs(u), ev = s.d + R - Math.abs(v); eu < ev ? u += Math.sign(u) * eu : v += Math.sign(v) * ev; x = s.x + s.c * u + s.s * v; z = s.z - s.s * u + s.c * v; } }
    if (bloqueado(x, z, .28)) { if (!bloqueado(x, p.z, .28)) z = p.z; else if (!bloqueado(p.x, z, .28)) x = p.x; else return false; } const m = Math.hypot(x - p.x, z - p.z); p.x = x; p.z = z; return m > 1e-4; }
  // caminho curto até um ponto (busca em largura numa grade de 1 m)
  function rota(x0, z0, x1, z1, alcance = 1.6) { const R = 48, N = R * 2 + 1, ox = Math.round(x0) - R, oz = Math.round(z0) - R, de = new Int32Array(N * N).fill(-1), fila = [R * N + R]; de[fila[0]] = fila[0]; let fim = -1;
    for (let q = 0; q < fila.length; q++) { const k = fila[q], i = k % N, j = k / N | 0; if (Math.hypot(i + ox - x1, j + oz - z1) < alcance) { fim = k; break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= N || v >= N) continue; const n = v * N + u; if (de[n] >= 0 || bloqueado(u + ox, v + oz, .42)) continue; if (a && b && (bloqueado(i + a + ox, j + oz, .42) || bloqueado(i + ox, j + b + oz, .42))) continue; de[n] = k; fila.push(n); } }
    if (fim < 0) return null; const r = []; for (let k = fim; de[k] != k; k = de[k]) r.push([k % N + ox, (k / N | 0) + oz]); return r.reverse(); }
  // mapa de distâncias até o objetivo, preferindo a estrada: orienta a seta. Casas da grade tocadas por parede ficam caras,
  // e a diagonal não corta quina: era isso que mandava a seta contra o muro e parava a caminhada
  const G = 1.5, GX = Math.ceil((X1 - X0) / G), GZ = Math.ceil((Z1 - Z0) / G), custo = new Float32Array(GX * GZ), DURO = 60;
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const x = X0 + (i + .5) * G, z = Z0 + (j + .5) * G, n = !chaoBom(x, z) ? 9 : [[0, 0], [-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].filter(([a, b]) => bloqueado(x + a, z + b, .36)).length; custo[j * GX + i] = n > 5 ? 400 : n ? DURO + n * 20 : distEstrada(x, z) < 3 ? 1 : 2.2; }
  function rumo(tx, tz) { const D = new Float32Array(GX * GZ).fill(1e9), cel = (x, z) => Math.max(0, Math.min(GZ - 1, Math.floor((z - Z0) / G))) * GX + Math.max(0, Math.min(GX - 1, Math.floor((x - X0) / G))), baldes = [[cel(tx, tz)]]; D[baldes[0][0]] = 0;
    const livre = (i, j, a, c) => !a || !c || custo[j * GX + i + a] < DURO && custo[(j + c) * GX + i] < DURO;
    for (let b = 0; b < baldes.length; b++) for (const k of baldes[b] || []) { if (D[k] < b - .5) continue; const i = k % GX, j = k / GX | 0; for (const [a, c, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]]) { const u = i + a, v = j + c; if (u < 0 || v < 0 || u >= GX || v >= GZ || !livre(i, j, a, c)) continue; const n = v * GX + u, d = D[k] + custo[n] * w; if (d < D[n] - .01) { D[n] = d; (baldes[Math.max(b, Math.round(d))] ??= []).push(n); } } }
    const passo = k => { const i = k % GX, j = k / GX | 0; let m = k; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) { const u = i + a, v = j + c; if (u >= 0 && v >= 0 && u < GX && v < GZ && livre(i, j, a, c) && D[v * GX + u] < D[m]) m = v * GX + u; } return m; }, meio = k => [X0 + (k % GX + .5) * G, Z0 + ((k / GX | 0) + .5) * G];
    const reto = (x, z, [a, b]) => { const n = Math.ceil(Math.hypot(a - x, b - z) / .5); for (let q = 1; q <= n; q++) if (bloqueado(x + (a - x) * q / n, z + (b - z) * q / n, .36)) return false; return true; };
    // mira alguns passos à frente, mas só enquanto a linha até lá estiver livre
    return (x, z) => { let k = cel(x, z), alvo = null; for (let s = 0; s < 4; s++) { const m = passo(k); if (m == k) return alvo && !reto(x, z, [tx, tz]) ? alvo : [tx, tz]; k = m; const q = meio(k); if (alvo && !reto(x, z, q)) break; alvo = q; } return alvo; }; }

  const perto = { jerusalem: 105, betsaida: 90, cafarnaum: 80 };
  return { grupo, talhas, solidos, bloqueado, vaga, mover, rota, rumo, sobe, rebanho, TUM, trigal,
    assar: r => chao.assar(r),
    atualizar(t, x, z) { agua.atualizar(t, x, z); chao.relevo(x, z); nat.atualizar(x, z); for (const k in obras) { const { par: [a, b], centro: c } = obras[k]; if (k == 'templo') { a.visible = Math.hypot(JT[0] - x, JT[1] - z) < 230; continue; } if (!c) continue; const d = Math.hypot(c[0] - x, c[1] - z), q = d < (perto[k] || 70) * (leve ? .8 : 1); a.visible = q; b.visible = !q && d < 320; } } };
}
export const pausa = () => new Promise(r => setTimeout(r, 0));

// Trabalhadores e viajantes do caminho: [figura, x, z, pose, olhar para (x, z), objeto]
export function gente(mundo) {
  const t = mundo.trigal, r = mundo.rebanho, p = (k, a, b) => L(k, a, b);
  return [
    ['mulher', ...p('cana', -17.5, 5.1), 'moer', p('cana', -17.5, 4.4)], ['servo', ...p('cana', 9.4, -3.6), 'parado', p('cana', 5, -5)],
    ['homem', t[0] - 12.8, t[1] - 2, 'ceifar', [t[0], t[1] - 2]], ['servo', t[0] - 12.9, t[1] + 2.4, 'ceifar', [t[0], t[1] + 2]], ['vizinha', t[0] - 8, t[1] - 8.2, 'ceifar', [t[0] - 8, t[1]]],
    ['pescador', ...p('cafarnaum', -6.5, 14), 'remendar', p('cafarnaum', -6.5, 17)], ['servo', ...p('cafarnaum', 2.6, 15.8), 'puxar', p('cafarnaum', 1.4, 20)], ['cego', r[0] + 1.5, r[1] + 4, 'cajado', r],
    ['samar', ...p('betania', -7.8, 8.7), 'tecer', p('betania', -8.2, 7.6)], ['amigo', P(990, 1905)[0] + 2.1, P(990, 1905)[1] + .9, 'puxar', P(990, 1905)], ['marta', ...p('jerico', 7.2, -5.9), 'falar', p('jerico', 7.6, -3)], ['mestre', ...p('jerico', -6.9, 11.7), 'parado', p('jerico', -6, 8)], ['vizinha', ...p('cafarnaum', -9.2, 0), 'falar', p('cafarnaum', -8.5, 4)]];
}
// pontos opcionais de contexto: [id, x, z]
export const PONTOS = [['talhas', ...L('cana', 8.6, -3.9)], ['moinho', ...L('cana', -16, 5.2)], ['ceifa', ...L('sicar', 7.4, 21)], ['gerizim', ...L('sicar', -16.5, 7.5)], ['redes', ...L('cafarnaum', -8.3, 13.4)], ['barco', ...L('cafarnaum', -1.6, 17)], ['sinagoga', ...L('cafarnaum', -1.5, -21)], ['rebanho', P(905, 1500)[0] + 3, P(905, 1500)[1] + 5.5], ['tear', ...L('betania', -6.6, 9)], ['jordao', ...P(1455, 1470)], ['sicomoro', ...L('jerico', 1, -10.5)], ['templo', ...P(1000, 1842)], ['azeite', P(990, 1905)[0] + 1.2, P(990, 1905)[1] - 2], ['tumulo', ...L('betania', 9.5, -3)]];
// quem só compõe a cena: [lugar, dx, dz, sentado?, mistérios em que aparece (vazio = sempre)]
export const MULTIDAO = { cana: [], cafarnaum: [], betsaida: [], jerico: [], betania: [] };
{
  for (const [x, z, r] of [[-5.5, 3.6, .1], [5.6, 6, -.15], [-9, 9, .5]]) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const u = -1.1 + i * 1.1, v = s * 1.15; MULTIDAO.cana.push([x + Math.cos(r) * u + Math.sin(r) * v, z - Math.sin(r) * u + Math.cos(r) * v, r + (s > 0 ? Math.PI : 0), 1]); }
  for (let i = 0; i < 15; i++) { const a = i * 2.4, q = 3.4 + (i % 5) * .75; if (Math.sin(a) * q > 2 && Math.abs(Math.cos(a) * q) < 1.8) continue; MULTIDAO.cafarnaum.push([Math.cos(a) * q, 1 + Math.sin(a) * q, Math.atan2(-Math.cos(a), -Math.sin(a)), 0]); }
  for (let g = 0; g < 9; g++) { const a = g / 9 * 6.28 + .3, R = 12 + (g % 3) * 4.5, cx = Math.cos(a) * R, cz = Math.sin(a) * R * .8 - 1; for (let i = 0; i < 6; i++) { const b = i * 1.05 + g; MULTIDAO.betsaida.push([cx + Math.cos(b) * 1.5, cz + Math.sin(b) * 1.5, Math.atan2(-Math.cos(b), -Math.sin(b)), 1]); } }
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + 1, q = 3 + (i % 4) * .9; MULTIDAO.jerico.push([2 + Math.cos(a) * q, -6.5 + Math.sin(a) * q + (Math.hypot(Math.cos(a) * q - 1.5, Math.sin(a) * q - 1) < 1.6 ? 2 : 0), Math.atan2(-2 - Math.cos(a) * q, 8 - Math.sin(a) * q), 0]); }
  for (const [x, z] of [[7, 5.5], [8.3, 5], [6, 7]]) MULTIDAO.betania.push([x, z, 2.2, 0]);
}
