// As cinco cenas: fundo, povoamento, esconderijos e alvos. O mundo mede 2400 × 1500.
const W = 2400, H = 1500;
const sorte = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const prova = document.createElement('canvas').getContext('2d');
const dentro = (d, x, y) => prova.isPointInPath(P(d), x, y);
const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
// capim e pedrinhas em um caminho só, para desenhar depressa
const salpico = (d, n, semente, peca) => { const r = sorte(semente); let s = ''; for (let i = 0; i < n; i++) { const x = r() * W | 0, y = r() * H | 0; if (!d || dentro(d, x, y)) s += peca(x, y, r); } return s; };
const capim = (x, y) => `M${x - 5} ${y}l-2-8M${x} ${y}v-11M${x + 5} ${y}l3-8`;
const grao = (x, y, r) => `M${x} ${y}h${4 + r() * 9 | 0}`;

const PELE = ['#f0c096', '#d9a273', '#c98a5c', '#a86a42', '#7d4a30'], CABELO = ['#3b2430', '#5b2f2a', '#6b4230', '#2b2236', '#8a5a3a'];

class Cena {
  constructor(def, semente) { this.def = def; this.r = sorte(semente); this.itens = []; this.vagas = []; this.blocos = []; def.monta(this); this.esconde(); this.itens.sort((a, b) => a.z - b.z); }
  um(v) { return v[this.r() * v.length | 0]; }
  livre(x, y, a = 20, h = 34) { return !this.blocos.some(b => x + a > b[0] && x - a < b[2] && y > b[1] && y - h < b[3]); }
  bloco(x0, y0, x1, y1) { this.blocos.push([x0, y0, x1, y1]); }
  // firme = ocupa o lugar; os enfeites de chão não ocupam
  poe(n, x, y, o = {}, m = {}) {
    const b = D[n].b, i = { n, x, y, o, z: y, flip: 1, fase: this.r() * 7, ...m }; this.itens.push(i);
    if (!m.solto) this.bloco(x + b[0] * .8, y - Math.min(-b[1] * .55, m.fundo ?? 90), x + b[2] * .8, y + 6); return i;
  }
  // um objeto que se abre ao toque; vira esconderijo
  abre(n, x, y, onde, o = {}, m = {}) { const i = this.poe(n, x, y, o, m); i.tampa = 1; this.vagas.push({ x, y, onde, tampa: i }); const a = (D[n].b[2] - D[n].b[0]) * .45; this.bloco(x - a, y - 10, x + a, y + 70); return i; }
  vaga(x, y, onde) { this.vagas.push({ x, y, onde }); this.bloco(x - 24, y - 24, x + 24, y + 74); }
  gente(o = {}) {
    const { roupas, mantos } = this.def, f = this.r() < .45, k = this.r() < .2, c = f ? this.r() < .8 : this.r() < .35;
    return { r: this.um(roupas), m: this.um(mantos), s: this.um(PELE), h: this.um(CABELO), f: f ? 1 : 0, k: k ? 1 : 0, c: c ? this.um(mantos.concat(roupas)) : 0, v: this.r() < .4 ? 1 : 0, b: !f && !k && this.r() < .65 ? this.um(CABELO.concat('#d8d2dc')) : 0, a: this.um(['', '', 'aceno', 'cima']), ...o };
  }
  espalha(d, n, fn, folga = 26) {
    for (let i = 0, t = 0; i < n && t < n * 30; t++) { const x = 30 + this.r() * (W - 60) | 0, y = this.r() * H | 0; if (!dentro(d, x, y)) continue; const [nome, o, m] = fn(this); const a = Math.min((D[nome].b[2] - D[nome].b[0]) * .32, 60); if (!this.livre(x, y, Math.max(a, folga * .7), folga)) continue; this.poe(nome, x, y, o, { flip: this.r() < .5 ? -1 : 1, anda: 1, ...m }); i++; }
  }
  fila(x0, x1, y, fn, vao = 8) { let x = x0; while (x < x1) { const [nome, o, m] = fn(this), b = D[nome].b, a = (b[2] - b[0]) / 2; x += a * .82; if (x + a > x1 + 16) break; const yy = y - (this.r() * 26 | 0); if (this.livre(x, yy, a * .6, 20)) this.poe(nome, x, yy, o, { flip: this.r() < .5 ? -1 : 1, anda: 1, ...m }); x += a * .82 + vao * this.r() * 2; } }
  esconde() {
    const v = this.vagas.slice(); for (let i = v.length - 1; i > 0; i--) { const j = this.r() * (i + 1) | 0; [v[i], v[j]] = [v[j], v[i]]; }
    const guarda = (n, o, vg, mais) => { const t = vg.tampa; const i = { n, o, x: vg.x, y: vg.y, z: (t ? t.z : vg.y) + .1, flip: 1, fase: 0, onde: vg.onde, ...mais }; if (t) { i.em = t; t.dentro = i; const [dx, dy, k] = SOBE[t.n] || [0, -34, 1]; i.x += dx * t.flip; i.y += dy; i.esc = (mais.esc || 1) * k; } this.itens.push(i); return i; };
    this.alvos = this.def.alvos.map(a => { const vg = a.em ? this.um(this.fixos[a.id]) : v.pop(); return guarda(a.n || a.id, a.o || {}, vg, { alvo: a, esc: a.esc || 1 }); });
    this.luzes = []; for (let k = 0; k < 5; k++) this.luzes.push(guarda('candeia', {}, v.pop(), { luz: k + 1, esc: .9 }));
    for (const vg of v) if (vg.tampa && this.r() < .8) guarda(this.um(this.def.surpresas), {}, vg, { surpresa: 1, esc: .8 });
  }
}
// onde o conteúdo aparece quando a tampa abre: dx, dy, escala
const SOBE = { jarro: [0, -44, .9], cesto: [4, -30, 1], bau: [0, -30, 1], barril: [0, -48, .95], saco: [0, -30, .95], feno: [0, -2, 1], tenda: [0, 0, 1], arbusto: [0, 0, 1], juncos: [0, 3, 1], porta: [0, 1, .95], janela: [0, 0, .74], baleia: [130, 40, .62], peixemoeda: [60, 20, 1], gaiola: [0, -4, .9] };

const ponto = (x, y, onde) => ({ x, y, onde });

const CENAS = [
/* ================================================= ARCA */
{ id: 'arca', nome: 'A arca de Noé', ref: 'Gênesis 6 a 9', cor: '#2c6676', casa: [1180, 760],
  fim: 'A chuva caiu por quarenta dias e quarenta noites. Noé, a família e os bichos ficaram guardados na arca. Quando a terra secou, Deus pôs o arco nas nuvens como sinal da sua aliança.', fimRef: 'Gênesis 7:12 e 9:13',
  roupas: ['#d9553f', '#3f86a8', '#e8a33c', '#7a5aa8', '#4f9a70'], mantos: ['#fff0d0', '#f6c95a', '#8fd0d8'], surpresas: ['gato', 'coelho', 'galinha', 'pombo', 'coruja'],
  falas: ['Quem trouxe dois pica-paus para um barco de madeira?', 'Ainda está chovendo?', 'Já dei comida para a girafa. Duas vezes.', 'Segura firme que balança!', 'O quarto do gambá é o último, por favor.', 'Faltam quantos dias?'],
  alvos: [
    { id: 'noe', n: 'pessoa', o: { r: '#6f4aa0', m: '#ffd75a', s: '#d9a273', h: '#f4f0f4', b: '#f4f0f4', careca: 1, v: 1, i: 'cajado' }, em: 1, nome: 'Noé', pista: 'Barba branca, roupa roxa e um cajado. Ele construiu tudo isso.', fato: 'Noé fez tudo conforme Deus lhe mandou.', r: 'Gênesis 6:22' },
    { id: 'pomba', em: 1, nome: 'Pomba com o ramo', pista: 'Voltou à tardinha com uma folha nova de oliveira no bico.', fato: 'Pela folha no bico, Noé soube que as águas tinham baixado.', r: 'Gênesis 8:11' },
    { id: 'corvo', nome: 'Corvo', pista: 'Saiu pela janela antes da pomba e ficava indo e voltando.', fato: 'O corvo foi a primeira ave que Noé soltou.', r: 'Gênesis 8:7' },
    { id: 'betume', nome: 'Balde de betume', pista: 'Preto e grudento. Sem ele, a água entrava.', fato: 'A arca foi coberta de betume por dentro e por fora.', r: 'Gênesis 6:14' },
    { id: 'regua', nome: 'Régua de medir', pista: 'Trezentos de comprimento, cinquenta de largura, trinta de altura.', fato: 'As medidas da arca foram dadas em côvados.', r: 'Gênesis 6:15' },
    { id: 'martelo', nome: 'Martelo', pista: 'Toc, toc, toc. Alguém esqueceu de guardar.', fato: 'A arca foi feita de madeira e dividida em compartimentos.', r: 'Gênesis 6:14' },
    { id: 'serrote', nome: 'Serrote', pista: 'Tem dentes, mas não morde.', fato: 'A arca tinha três andares: embaixo, o segundo e o terceiro.', r: 'Gênesis 6:16' },
    { id: 'pao', nome: 'Pão', pista: 'Com tanta boca a bordo, era bom levar bastante.', fato: 'Noé juntou comida para a família e para os bichos.', r: 'Gênesis 6:21' },
    { id: 'uvas', nome: 'Cacho de uvas', pista: 'Docinho e roxo. Noé plantou muitos depois da viagem.', fato: 'Depois do dilúvio, Noé plantou uma vinha.', r: 'Gênesis 9:20' },
    { id: 'tartaruga', nome: 'Tartaruga', pista: 'Foi a última a chegar. Ninguém a apressou.', fato: 'Entraram os bichos que rastejam, cada um segundo a sua espécie.', r: 'Gênesis 6:20' } ],
  CASCO: 'M34 470C90 900 250 1400 600 1446H1810C2140 1400 2310 900 2372 440C2300 560 2250 592 2160 600H240C150 592 90 560 34 470Z',
  VAO: 'M168 640H2238C2190 900 2070 1330 1790 1388H624C340 1330 222 900 168 640Z',
  fundo(t) {
    g.fillStyle = grad(0, 1300, '#274a63', '#4d8694', '#9cc4b4'); g.fillRect(0, 0, W, H);
    for (const [x, y, s, c] of [[260, 150, 2.2, '#3d6a80'], [760, 96, 2.6, '#345f76'], [1500, 130, 2.8, '#3d6a80'], [2120, 170, 2.3, '#345f76'], [1900, 70, 2, '#4a7b8e'], [420, 250, 1.5, '#5a8c99']]) em(x + Math.sin(t * .2 + x) * 14, y, s, () => D.nuvem.d({ c }));
    l(CH.chuva, '#cdebe966', 2.4);
    p('M0 760Q150 700 300 752T600 752T900 752T1200 752T1500 752T1800 752T2100 752T2400 752V1500H0Z', '#4f95a0', 0); p('M0 900Q150 840 300 892T600 892T900 892T1200 892T1500 892T1800 892T2100 892T2400 892V1500H0Z', '#3a8292', 0);
    f(this.CASCO, '#b06a3e', 'M1900 400H2400V1500H1500Q1950 1200 1900 400Z', 4);
    l('M70 620Q100 650 168 652M100 760Q140 790 196 792M140 900Q180 920 236 924M190 1050Q240 1080 290 1080M260 1210Q300 1230 372 1228M2336 620Q2300 650 2240 652M2304 760Q2260 790 2212 792M2266 900Q2220 920 2172 924M2214 1050Q2170 1080 2116 1080M2140 1210Q2100 1230 2036 1228M640 1418H1780', '#2b163355', 3);
    f(this.VAO, '#6d3d33', '', 4); g.save(); g.clip(P(this.VAO)); l(CH.tabuas, '#2b163333', 3);
    for (const y of [880, 1130, 1372]) { g.fillStyle = '#d99a5c'; g.fillRect(100, y - 52, 2200, 56); l(CH.ripas(y), '#8a4f3366', 2.4); f(`M100 ${y}H2300V${y + 20}H100Z`, '#f0bd7c', '', 3); }
    for (const [y0, xs] of [[640, [500, 860, 1220, 1580, 1930]], [900, [560, 930, 1290, 1650, 1960]], [1150, [700, 1060, 1420, 1760]]]) for (const x of xs) { f(`M${x - 8} ${y0}V${y0 + 190}H${x + 8}V${y0}Z`, '#a5623c', `M${x + 2} ${y0}h10v200h-10Z`); f(`M${x - 40} ${y0}H${x + 40}L${x + 8} ${y0 + 30}H${x - 8}Z`, '#a5623c', ''); }
    for (const [x, y] of [[320, 690], [680, 690], [1040, 690], [1400, 690], [1760, 690], [2060, 690], [740, 950], [1110, 950], [1470, 950], [1800, 950], [420, 950], [880, 1200], [1240, 1200], [1590, 1200]]) { g.globalAlpha = .22; e(x, y + 20, 76, 64, '#ffd75a', 0); g.globalAlpha = 1; l(`M${x} ${y - 50}V${y - 8}`, K, 3); f(`M${x - 11} ${y - 8}H${x + 11}L${x + 14} ${y + 16}H${x - 14}Z`, '#ffd75a', ''); } g.restore();
    f('M120 590H2290V640H120Z', '#e0a468', '', 3); l('M150 606H2260', '#8a4f3366', 3);
    // casa do convés
    f('M800 590V392H1600V590Z', '#c98549', 'M1380 380H1610V600H1420Z', 3); l('M800 430H1600M800 470H1600M800 510H1600M800 550H1600', '#2b163333', 3); f('M740 400L850 268H1550L1660 400Z', '#d9553f', 'M1300 260H1560L1670 404H1400Z', 3.4); l('M790 356H1612M825 312H1576', '#2b163344', 3);
    for (const x of [890, 1460]) f(`M${x - 38} 540V470C${x - 38} 430 ${x + 38} 430 ${x + 38} 470V540Z`, '#ffd98a', '', 3);
  },
  frente(t) { const q = Math.sin(t * .8) * 16; g.save(); g.translate(q, 0); p('M-60 1420Q40 1372 140 1416T340 1416T540 1416T740 1416T940 1416T1140 1416T1340 1416T1540 1416T1740 1416T1940 1416T2140 1416T2340 1416T2540 1416V1560H-60Z', '#2c7284', 3.4); l('M-40 1436Q50 1396 140 1432T340 1432T540 1432T740 1432T940 1432T1140 1432T1340 1432T1540 1432T1740 1432T1940 1432T2140 1432T2340 1432', '#bfe6dc', 4); g.restore(); g.save(); g.translate(-q, 0); p('M-60 1476Q40 1436 140 1472T340 1472T540 1472T740 1472T940 1472T1140 1472T1340 1472T1540 1472T1740 1472T1940 1472T2140 1472T2340 1472T2540 1472V1560H-60Z', '#1f5a70', 3.4); g.restore(); },
  monta(c) {
    c.fixos = { noe: [ponto(700, 612, 'no convés, perto da casa'), ponto(1080, 868, 'no andar de cima, entre os bichos'), ponto(1700, 1118, 'no andar do meio, entre os bichos')], pomba: [ponto(980, 268, 'em cima do telhado'), ponto(1500, 268, 'em cima do telhado'), ponto(330, 592, 'na ponta do convés'), ponto(2080, 592, 'na ponta do convés')] };
    for (const q of c.fixos.noe) c.bloco(q.x - 34, q.y - 50, q.x + 34, q.y + 40); for (const q of c.fixos.pomba) c.bloco(q.x - 30, q.y - 30, q.x + 30, q.y + 50);
    c.abre('porta', 1180, 590, 'atrás da porta da casa', { c: '#3f86a8' }, { z: 560 }); c.abre('janela', 1320, 530, 'atrás da janela da casa', { c: '#3f86a8' }, { z: 540 }); c.abre('janela', 1040, 530, 'atrás da janela da casa', { c: '#3f86a8' }, { z: 540 });
    for (const [n, x, y, o] of [['barril', 440, 620, 'num barril no convés'], ['bau', 1720, 618, 'num baú no convés'], ['cesto', 2000, 620, 'num cesto no convés'], ['feno', 590, 874, 'no feno do andar de cima'], ['barril', 1300, 872, 'num barril do andar de cima'], ['saco', 1650, 872, 'num saco do andar de cima'], ['bau', 2050, 870, 'num baú do andar de cima'], ['feno', 1000, 1122, 'no feno do andar do meio'], ['jarro', 640, 1118, 'num jarro do andar do meio'], ['cesto', 1380, 1120, 'num cesto do andar do meio'], ['bau', 1900, 1120, 'num baú do andar do meio'], ['barril', 820, 1364, 'num barril lá no fundo da arca'], ['feno', 1500, 1364, 'no feno lá do fundo da arca'], ['saco', 1150, 1362, 'num saco lá no fundo da arca'], ['bau', 1700, 1362, 'num baú lá no fundo da arca']]) c.abre(n, x, y, o);
    for (const [x, y, o] of [[300, 872, 'solto no andar de cima'], [800, 872, 'solto no andar de cima'], [1480, 872, 'solto no andar de cima'], [420, 1122, 'solto no andar do meio'], [1200, 1122, 'solto no andar do meio'], [620, 1364, 'solto no fundo da arca'], [1330, 1364, 'solto no fundo da arca'], [560, 622, 'solto no convés'], [1860, 622, 'solto no convés']]) c.vaga(x, y, o);
    for (const [x, y] of [[735, 876], [1760, 876], [1130, 1126], [1610, 1126]]) c.poe('escada', x, y, {}, { z: y - 48 });
    const B = ['elefante', 'girafa', 'leao', 'zebra', 'urso', 'vaca', 'camelo', 'jumento', 'ovelha', 'porco', 'macaco', 'raposa', 'hipo', 'galinha', 'coelho', 'gato', 'cao', 'coruja', 'tijolos', 'jarro', 'pessoa', 'pessoa']; B[18] = 'flor';
    let fila = []; const bicho = () => { if (!fila.length) { const n = c.um(B); fila = n === 'pessoa' ? [[n, c.gente()]] : [[n, {}], [n, {}]]; } return fila.pop(); };
    c.fila(130, 790, 600, bicho); c.fila(1620, 2290, 600, bicho); c.fila(150, 1140, 628, bicho, 24); c.fila(1230, 2270, 628, bicho, 24);
    c.fila(200, 2210, 838, bicho); c.fila(215, 2200, 876, bicho, 26); c.fila(290, 2130, 1088, bicho); c.fila(310, 2110, 1126, bicho, 26); c.fila(470, 1960, 1330, bicho); c.fila(500, 1930, 1368, bicho, 26);
    for (let i = 0; i < 9; i++) c.poe('peixe', 120 + i * 260 + c.r() * 80, 1480 - c.r() * 24, { c: c.um(['#ff9b54', '#ffd75a', '#8fd0d8']) }, { z: 2000, nada: 1, solto: 1 });
    for (const [x, y] of [[870, 268], [1240, 268], [1420, 268]]) c.poe('pombo', x, y, {}, { solto: 1, anda: 1 });
  } },
/* ================================================= EGITO */
{ id: 'nilo', nome: 'Às margens do Nilo', ref: 'Êxodo 1 a 32', cor: '#e08a3c', casa: [1000, 800],
  fim: 'O menino tirado das águas cresceu e voltou ao Egito para levar o povo à liberdade. Miriã pegou o pandeiro e as mulheres saíram atrás dela dançando.', fimRef: 'Êxodo 2:10 e 15:20',
  roupas: ['#fff3dc', '#e8503f', '#2f8f9a', '#f2b347', '#a8457f'], mantos: ['#2f8f9a', '#d9553f', '#ffd75a', '#fff3dc'], surpresas: ['gato', 'pombo', 'galinha', 'flor'],
  falas: ['Mais tijolo? De novo?', 'Cuidado com o crocodilo!', 'Ontem tinha uma rã na minha cama.', 'Que sol é esse?', 'Falta muito para a pirâmide?', 'Ouvi um chorinho vindo do rio.'],
  alvos: [
    { id: 'bebe', em: 1, nome: 'Moisés no cesto', pista: 'Dorme num cestinho, escondido entre os juncos do rio.', fato: 'A mãe pôs o menino num cesto de junco, à beira do rio.', r: 'Êxodo 2:3' },
    { id: 'sarca', em: 1, nome: 'Sarça ardente', pista: 'Um arbusto que pega fogo e não se queima.', fato: 'Do meio da sarça, Deus chamou Moisés pelo nome.', r: 'Êxodo 3:2-4' },
    { id: 'sandalias', nome: 'Sandálias', pista: 'Alguém tirou dos pés porque o lugar era santo.', fato: '"Tire as sandálias, porque o lugar onde você está é terra santa."', r: 'Êxodo 3:5' },
    { id: 'cobra', nome: 'Vara que virou cobra', pista: 'Era um pedaço de pau. Agora faz ssss.', fato: 'Moisés jogou a vara no chão e ela virou cobra.', r: 'Êxodo 4:3' },
    { id: 'ra', nome: 'Rã', pista: 'Verde, molhada e de olhos arregalados. Croac!', fato: 'As rãs subiram do rio e cobriram o Egito.', r: 'Êxodo 8:6' },
    { id: 'gafanhoto', nome: 'Gafanhoto', pista: 'Salta, é verde e come tudo que vê.', fato: 'Os gafanhotos comeram tudo que a chuva de pedra tinha deixado.', r: 'Êxodo 10:15' },
    { id: 'pandeiro', nome: 'Pandeiro de Miriã', pista: 'Redondo e barulhento. Bom para festejar.', fato: 'Miriã tomou um pandeiro e as mulheres dançaram com ela.', r: 'Êxodo 15:20' },
    { id: 'mana', nome: 'Vaso de maná', pista: 'Um pote amarelo com bolinhas brancas do céu.', fato: 'Um vaso com maná foi guardado para as gerações seguintes.', r: 'Êxodo 16:33' },
    { id: 'tabuas', nome: 'Tábuas da lei', pista: 'Duas pedras, dez mandamentos.', fato: 'As tábuas eram escritas dos dois lados.', r: 'Êxodo 32:15' },
    { id: 'pao', nome: 'Pão da viagem', pista: 'Assado às pressas, sem tempo de crescer.', fato: 'O povo saiu tão depressa que a massa foi sem fermento.', r: 'Êxodo 12:39' } ],
  RIO: 'M2400 330C1950 360 1650 430 1450 600C1250 770 1200 850 900 930C600 1000 250 960 0 1080V1330C300 1240 700 1270 1050 1190C1450 1100 1500 900 1700 780C1900 660 2150 600 2400 570Z',
  NORTE: 'M30 420H1500C1420 500 1350 590 1180 720C1100 790 1000 830 880 860C600 930 250 890 30 1000Z', SUL: 'M30 1420V1410C320 1320 720 1350 1080 1270C1520 1170 1580 960 1760 850C1940 740 2160 680 2370 650V1480H30Z',
  fundo(t) {
    g.fillStyle = grad(0, 380, '#ffb15c', '#ffe3a3'); g.fillRect(0, 0, W, 420); e(1780, 150, 74, 74, '#fff6d6', 0); g.globalAlpha = .3; e(1780, 150, 110, 110, '#fff6d6', 0); g.globalAlpha = 1;
    p('M0 300Q300 236 620 292T1300 276T2400 300V460H0Z', '#f2bd72', 0);
    for (const [x, y, s] of [[1000, 348, 1], [1290, 356, .74], [730, 352, .6]]) em(x, y, s, () => { f('M0-250L190 0H-190Z', '#f6cf87', 'M0-260H200V6H60Z', 3); l('M-34-205H24M-66-160H44M-100-116H64M-132-72H84M-160-34H100', '#b4683a66', 3); });
    g.fillStyle = grad(330, 1500, '#f4c67c', '#eaa95c'); p('M0 352Q400 330 900 350T2400 330V1500H0Z', g.fillStyle, 0); l(CH.areia, '#c9793d77', 3);
    l(this.RIO, '#8fb84a', 62); l(this.RIO, '#6a9c42', 26); g.fillStyle = grad(330, 1330, '#58b8b4', '#2a8a9c'); p(this.RIO, g.fillStyle, 3);
    g.save(); g.clip(P(this.RIO)); g.translate(Math.sin(t * .5) * 12, 0); l(CH.ondas, '#d3f2e6aa', 3.4); g.restore();
    // palácio
    f('M60 560V250H560V560Z', '#f0b66c', 'M420 240H570V570H450Z', 3); f('M36 250H584V214H36Z', '#2f8f9a', '', 3); for (let x = 60; x < 570; x += 42) f(`M${x} 222h20v20h-20Z`, x % 4 ? '#ffd75a' : '#e8503f', '', 2);
    f('M240 560V380H380V560Z', '#5b2338', '', 3); for (const x of [120, 470]) { e(x + 16, 340, 30, 20, '#fff6e2', 3); e(x + 16, 340, 11, 13, '#2f8f9a', 2.4); l(`M${x - 14} 318Q${x + 16} 300 ${x + 48} 322M${x + 16} 360Q${x + 10} 384 ${x - 8} 390`, K, 4); }
  },
  monta(c) {
    for (const x of [90, 200, 420, 530]) c.poe('coluna', x, 610, {}, { fundo: 110 });
    c.fixos = { bebe: [], sarca: [ponto(1290, 500, 'na areia, perto das pirâmides'), ponto(2270, 1120, 'na areia, longe do rio'), ponto(1130, 1440, 'na beirada da areia, embaixo')] }; for (const q of c.fixos.sarca) c.bloco(q.x - 34, q.y - 50, q.x + 34, q.y + 76);
    for (const [x, y] of [[430, 1010], [1000, 935], [1390, 700], [720, 1275], [1560, 1000], [2080, 660], [180, 1330]]) c.fixos.bebe.push(c.vagas[(c.abre('juncos', x, y, 'entre os juncos da margem', {}, { balanca: 1 }), c.vagas.length - 1)]);
    // o bebê fica num junco; os outros juncos servem para o resto
    const q = c.um(c.fixos.bebe); c.fixos.bebe = [q]; c.vagas.splice(c.vagas.indexOf(q), 1);
    for (const [n, x, y, o, k] of [['tenda', 1960, 960, 'numa tenda à direita do rio', { c: '#e8604c' }], ['tenda', 2240, 880, 'numa tenda à direita do rio', { c: '#2f8f9a' }], ['tenda', 2120, 1290, 'numa tenda embaixo, à direita', { c: '#a8457f' }], ['tenda', 440, 1450, 'numa tenda embaixo, à esquerda', { c: '#f2a33c' }], ['jarro', 700, 640, 'num jarro perto do palácio', { c: '#3f86a8' }], ['cesto', 330, 760, 'num cesto em frente ao palácio'], ['bau', 940, 560, 'num baú diante das pirâmides'], ['jarro', 820, 1420, 'num jarro da margem de baixo'], ['cesto', 1480, 1330, 'num cesto perto dos tijolos'], ['saco', 1760, 1180, 'num saco perto das tendas'], ['feno', 1260, 1400, 'na palha dos tijolos'], ['barril', 2320, 760, 'num barril perto da água'], ['arbusto', 1120, 640, 'num arbusto perto do rio'], ['arbusto', 1880, 1420, 'num arbusto lá embaixo']]) c.abre(n, x, y, o, k || {});
    for (const [x, y, o] of [[620, 800, 'solto na margem de cima'], [180, 860, 'solto em frente ao palácio'], [1050, 480, 'solto na areia das pirâmides'], [1640, 1420, 'solto entre os trabalhadores'], [1820, 1030, 'solto perto das tendas'], [2340, 1400, 'solto no canto de baixo'], [640, 1400, 'solto na margem de baixo']]) c.vaga(x, y, o);
    for (const [x, y] of [[650, 520], [820, 790], [1220, 620], [60, 990], [300, 1400], [960, 1350], [1700, 930], [1830, 800], [2330, 1000], [1560, 1210], [2000, 1470], [2290, 1480]]) c.poe('palmeira', x, y, {}, { balanca: 1, fundo: 40 });
    for (const [x, y] of [[1380, 1290], [1560, 1380], [1420, 1440], [1700, 1330], [1660, 1260]]) c.poe('tijolos', x, y); c.poe('carroca', 1850, 1290); c.poe('fogueira', 2060, 1050, {}, { balanca: 1 });
    for (const [x, y, k] of [[560, 1130, 'barco'], [1330, 950, 'barco'], [1960, 540, 'barco']]) c.poe(k, x, y, { v: c.um(['#fff3dc', '#ffd98a']), c: '#b9633c' }, { boia: 1 });
    for (const [n, x, y] of [['crocodilo', 250, 1180], ['hipo', 830, 1100], ['crocodilo', 1180, 1080], ['hipo', 1610, 690], ['crocodilo', 1750, 560], ['hipo', 2250, 460], ['crocodilo', 2180, 540]]) c.poe(n, x, y, {}, { boia: 1, solto: 1 });
    const povo = s => { const v = s.r(); return v < .6 ? ['pessoa', s.gente({ i: s.um([0, 0, 'jarro', 'cesto', 'tijolo', 'lenha', 'tijolo', 'rolo']) })] : v < .68 ? ['camelo', { manta: s.um(['#c43d57', '#2f8f9a']) }] : v < .74 ? ['jumento', {}] : v < .8 ? ['ovelha', {}] : v < .84 ? ['gato', { c: '#4a3a52' }] : v < .88 ? ['vaca', {}] : v < .92 ? ['rocha', { c: '#dba26a' }, { anda: 0 }] : v < .96 ? ['tijolos', {}, { anda: 0 }] : ['galinha', {}]; };
    c.espalha(this.NORTE, 95, povo); c.espalha(this.SUL, 130, povo);
  } },
/* ================================================= BELÉM */
{ id: 'belem', nome: 'Noite em Belém', ref: 'Lucas 2 e Mateus 2', cor: '#3b3f8f', casa: [1150, 830], noite: 1,
  fim: 'Não havia lugar na hospedaria, e o menino foi deitado numa manjedoura. Os pastores ouviram o anjo no campo e correram para ver. Depois vieram sábios do Oriente, guiados por uma estrela.', fimRef: 'Lucas 2:7-16 e Mateus 2:1-11',
  roupas: ['#d9553f', '#3f78b8', '#e8a33c', '#8a5aa8', '#4f9a70', '#c9a07a'], mantos: ['#fff0d0', '#f6c95a', '#8fc0e0', '#e07a5a'], surpresas: ['gato', 'galinha', 'pombo', 'coelho', 'coruja'],
  falas: ['A hospedaria está cheia!', 'Você também viu aquela luz?', 'Vim para o recenseamento.', 'Contei noventa e nove ovelhas.', 'Shhh, tem um bebê dormindo.', 'De onde vieram esses camelos?'],
  alvos: [
    { id: 'menino', n: 'manjedoura', o: { bebe: 1 }, em: 1, nome: 'O menino na manjedoura', pista: 'Há várias manjedouras na vila. Só numa há um bebê.', fato: 'Maria o enfaixou e o deitou numa manjedoura.', r: 'Lucas 2:7' },
    { id: 'anjo', em: 1, nome: 'O anjo', pista: 'Asas brancas, no campo, onde estão os rebanhos.', fato: '"Não tenham medo. Eu trago boas notícias de grande alegria."', r: 'Lucas 2:10' },
    { id: 'pastor', n: 'pessoa', o: { r: '#4f8a5a', m: '#f6c95a', s: '#c98a5c', h: '#5b2f2a', b: '#5b2f2a', i: 'ovelha' }, em: 1, nome: 'Pastor com a ovelha', pista: 'Vem contente, com a ovelha nos ombros.', fato: 'Ele deixou as noventa e nove e foi atrás da que se perdeu.', r: 'Lucas 15:4-5' },
    { id: 'estrela', nome: 'Estrela', pista: 'Uma delas caiu do céu e foi se esconder.', fato: 'A estrela ia na frente dos sábios até parar onde estava o menino.', r: 'Mateus 2:9' },
    { id: 'ouro', nome: 'Ouro', pista: 'Presente número um, numa caixinha vermelha.', fato: 'Os sábios abriram os seus tesouros diante do menino.', r: 'Mateus 2:11' },
    { id: 'incenso', nome: 'Incenso', pista: 'Presente número dois. Solta uma fumacinha.', fato: 'O incenso era queimado no culto a Deus.', r: 'Êxodo 30:7' },
    { id: 'mirra', nome: 'Mirra', pista: 'Presente número três, num frasco verde.', fato: 'Ouro, incenso e mirra foram os três presentes.', r: 'Mateus 2:11' },
    { id: 'harpa', nome: 'Harpa de Davi', pista: 'De outra história, mas da mesma cidade: um pastor músico.', fato: 'Davi, que era de Belém, tocava harpa para o rei Saul.', r: '1 Samuel 16:23' },
    { id: 'funda', nome: 'Funda e pedras', pista: 'Um menino a levou para enfrentar um gigante.', fato: 'Davi escolheu cinco pedras lisas do ribeiro.', r: '1 Samuel 17:40' },
    { id: 'ovelhanegra', n: 'ovelha', o: { c: '#6a5676', k: '#2b1f36' }, em: 1, nome: 'Ovelha escura', pista: 'Todas são branquinhas, menos ela.', fato: 'Os pastores passavam a noite no campo cuidando do rebanho.', r: 'Lucas 2:8' } ],
  brilho() { for (const q of CH.estrelas) e(q[0], q[1], q[2], q[2], '#fff3c4', 0); },
  CAMPO: 'M30 480C300 430 620 460 800 560C860 760 700 1000 760 1200C780 1320 700 1480 680 1490H30Z', VILA: 'M820 520H1740V1490H760C800 1300 800 1150 790 1000Z', ESTRADA: 'M1700 480H2370V1490H1700Z',
  fundo() {
    g.fillStyle = grad(0, 460, '#3a4aa8', '#8f9ae8'); g.fillRect(0, 0, W, 480);
    p('M0 380Q260 260 560 350T1100 330T1700 340T2400 290V620H0Z', '#7d84c8', 3); p('M0 450Q340 360 700 430T1400 410T2400 400V700H0Z', '#8f9f8c', 3);
    for (let x = 930; x < 1700; x += 96) { const h = 60 + (x * 7 % 50); f(`M${x} 430v-${h}h84v${h}Z`, x % 5 ? '#e8c9a0' : '#d8b08c', `M${x + 56} ${430 - h}h30v${h}h-30Z`, 2.6); e(x + 30, 400, 7, 9, '#ffe066', 2); }
    g.fillStyle = grad(420, 1500, '#9cb878', '#7ea466'); p('M0 476Q400 420 820 500T2400 450V1500H0Z', g.fillStyle, 3);
    p('M2400 560C2100 600 1900 700 1760 820C1500 800 1100 620 900 560C840 800 900 1000 820 1180C800 1300 860 1420 840 1500H1500C1560 1340 1700 1200 1900 1120C2100 1040 2300 1000 2400 980Z', '#e3c08c', 0); l(CH.relva, '#4f7f4a99', 3); l(CH.areia, '#a5743d55', 3);
  },
  monta(c) {
    const E = [[1010, 1060], [1480, 960], [1250, 1410]]; for (const [x, y] of E) { c.poe('estabulo', x, y, {}, { fundo: 120 }); c.itens.at(-1).lume = [0, -60, 190]; }
    const M = E.map(([x, y]) => ponto(x + 6, y + 14, 'dentro de um estábulo da vila')); const qual = c.r() * 3 | 0; c.fixos = { menino: [M[qual]] };
    M.forEach((m, i) => { c.bloco(m.x - 130, m.y - 40, m.x + 130, m.y + 74); if (i !== qual) c.poe('manjedoura', m.x, m.y, {}, { solto: 1 }); });
    for (const [x, y] of [[930, 1068], [1410, 968], [1174, 1418]]) c.poe('pessoa', x, y, { r: '#3f78b8', m: '#fff0d0', c: '#8fc0e0', s: '#d9a273', h: '#3b2430', f: 1 }, { solto: 1, anda: 1 });
    for (const [x, y] of [[1090, 1066], [1560, 966], [1330, 1416]]) c.poe('vaca', x, y, {}, { solto: 1, anda: 1, flip: -1 });
    c.fixos.anjo = [ponto(300, 620, 'no campo, à esquerda'), ponto(560, 860, 'no campo, à esquerda'), ponto(180, 1180, 'no campo, à esquerda')]; c.fixos.pastor = [ponto(90, 760, 'no canto do campo'), ponto(520, 1420, 'na parte de baixo do campo'), ponto(1700, 1340, 'chegando perto da vila')]; c.fixos.ovelhanegra = [ponto(420, 1130, 'no rebanho'), ponto(660, 650, 'no rebanho'), ponto(120, 980, 'no rebanho')];
    for (const k of ['anjo', 'pastor', 'ovelhanegra']) for (const q of c.fixos[k]) c.bloco(q.x - 48, q.y - 50, q.x + 48, q.y + 74);
    const casas = [[960, 660], [1190, 640], [1430, 650], [1660, 690], [1230, 880], [960, 1300], [1560, 1230]], cs = ['#f4cf9c', '#eab98a', '#f0d9b4', '#dfb38c'];
    casas.forEach(([x, y], i) => { const h = [130, 160, 120, 150, 130, 140, 130][i]; c.poe('casa', x, y, { c: cs[i % 4], h, t: i % 2 ? ['#d9553f', '#3f78b8'][i >> 1 & 1] : 0, esc: i % 3 === 0 ? 1 : 0 }, { fundo: 130 }).lume = [40, -16, 92];
      c.abre('porta', x + 40, y + 1, 'atrás de uma porta da vila', { c: ['#3f86a8', '#c0533f', '#4f8a5a'][i % 3] }, { solto: 1 }); if (i % 2) c.abre('janela', x + 46, y - h * .58 - 4, 'atrás de uma janela da vila', { c: '#c0533f' }, { solto: 1, z: y + .5 }); });
    for (const [n, x, y, o, k] of [['cesto', 1110, 760, 'num cesto perto das casas'], ['jarro', 1370, 1080, 'num jarro perto do estábulo'], ['bau', 1940, 860, 'num baú na estrada'], ['bau', 2200, 1180, 'num baú na estrada'], ['tenda', 2120, 820, 'na tenda dos viajantes', { c: '#8a5aa8' }], ['tenda', 2260, 1400, 'na tenda dos viajantes', { c: '#3f78b8' }], ['saco', 1900, 1240, 'num saco na estrada'], ['feno', 300, 820, 'no feno do campo'], ['feno', 420, 1330, 'no feno do campo'], ['arbusto', 640, 1060, 'num arbusto do campo'], ['arbusto', 1930, 1450, 'num arbusto da estrada'], ['barril', 1640, 1080, 'num barril da vila']]) c.abre(n, x, y, o, k || {});
    for (const [x, y, o] of [[200, 560, 'solto no campo, perto do morro'], [560, 1200, 'solto no campo'], [60, 1400, 'solto no canto do campo'], [1900, 600, 'solto no começo da estrada'], [2340, 720, 'solto na estrada'], [2060, 1060, 'solto entre os camelos'], [1100, 1480, 'solto embaixo da vila']]) c.vaga(x, y, o);
    for (const [x, y] of [[500, 700], [250, 1060], [2030, 1310]]) c.poe('fogueira', x, y, {}, { balanca: 1, lume: [0, -20, 260] });
    for (const [n, x, y] of [['oliveira', 420, 560], ['oliveira', 720, 880], ['cipreste', 820, 720], ['cipreste', 865, 740], ['oliveira', 60, 680], ['oliveira', 300, 1480], ['palmeira', 1830, 760], ['palmeira', 2340, 1000], ['palmeira', 1780, 1180], ['palmeira', 2120, 620], ['cipreste', 1800, 560], ['oliveira', 720, 1440], ['palmeira', 1830, 1490]]) c.poe(n, x, y, {}, { balanca: 1, fundo: 40 });
    c.poe('poco', 1330, 800);
    c.espalha(this.CAMPO, 95, s => s.r() < .8 ? ['ovelha', {}] : s.r() < .7 ? ['pessoa', s.gente({ f: 0, c: '#fff0d0', i: s.um(['cajado', 'cajado', 'lanterna']) })] : ['cao', {}], 22);
    c.espalha(this.VILA, 70, s => s.r() < .8 ? ['pessoa', s.gente({ i: s.um([0, 0, 'jarro', 'cesto', 'lanterna', 'paes', 'lenha']) })] : [s.um(['jumento', 'galinha', 'gato', 'cao']), {}]);
    c.espalha(this.ESTRADA, 64, s => s.r() < .36 ? ['camelo', { manta: s.um(['#c43d57', '#8a5aa8', '#3f78b8', '#3fa08a']) }] : s.r() < .8 ? ['pessoa', s.gente({ i: s.um([0, 'lanterna', 'cajado', 'rolo', 'cesto']) })] : [s.um(['rocha', 'flor', 'jumento']), {}]);
    for (const i of c.itens) if (i.o.i === 'lanterna') i.lume = [22 * i.flip, -20, 90];
  } },
/* ================================================= MAR */
{ id: 'mar', nome: 'No mar e debaixo dele', ref: 'Jonas 1 e Mateus 14', cor: '#178a9c', casa: [1200, 860],
  fim: 'No mar da Galileia, Jesus disse a Pedro: "Venha!". E Pedro andou sobre as águas até ter medo do vento. Antes disso, em outro mar, Jonas passou três dias dentro de um grande peixe e orou lá dentro.', fimRef: 'Mateus 14:28-31 e Jonas 1:17',
  roupas: ['#e8503f', '#f2b347', '#a8457f', '#4f9a70', '#d98a4a'], mantos: ['#fff3dc', '#ffd75a', '#8fd0d8', '#3f86a8'], surpresas: ['peixe', 'polvo', 'gato', 'tartaruga'],
  falas: ['Passamos a noite toda e não pegamos nada.', 'Joga a rede do outro lado!', 'Tem alguém andando em cima da água?', 'Quem trouxe o lanche?', 'Parece que vem vento.', 'Esse peixe me olhou estranho.'],
  alvos: [
    { id: 'jonas', em: 1, nome: 'Jonas', pista: 'Procure quem tem a boca grande o bastante e peça para abrir.', fato: 'Jonas ficou no ventre do peixe três dias e três noites.', r: 'Jonas 1:17' },
    { id: 'pedro', em: 1, nome: 'Pedro sobre as águas', pista: 'Roupa azul, fora do barco e sem molhar os joelhos.', fato: 'Pedro desceu do barco e andou sobre as águas.', r: 'Mateus 14:29' },
    { id: 'moeda', em: 1, nome: 'Moeda na boca do peixe', pista: 'Um peixe amarelo, maior que os outros, está de boca cheia.', fato: 'A moeda pagou o imposto de Jesus e de Pedro.', r: 'Mateus 17:27' },
    { id: 'cincopaes', nome: 'Cinco pães', pista: 'O lanche de um menino. Conte: são cinco.', fato: 'Com cinco pães e dois peixinhos, uma multidão comeu.', r: 'João 6:9-11' },
    { id: 'doispeixes', nome: 'Dois peixinhos', pista: 'Acompanham os pães. Estão sempre juntos.', fato: 'Sobraram doze cestos cheios.', r: 'João 6:13' },
    { id: 'ancora', nome: 'Âncora', pista: 'Pesada, de ferro. Segura o barco no lugar.', fato: 'No navio de Paulo, lançaram quatro âncoras e esperaram o dia.', r: 'Atos 27:29' },
    { id: 'perola', nome: 'Pérola', pista: 'Mora numa concha e vale muito.', fato: 'O negociante vendeu tudo o que tinha para comprar uma pérola.', r: 'Mateus 13:45-46' },
    { id: 'travesseiro', nome: 'Travesseiro', pista: 'Azul e macio. No meio da tempestade, alguém dormia nele.', fato: 'Jesus dormia na popa do barco, com a cabeça num travesseiro.', r: 'Marcos 4:38' },
    { id: 'tabuinha', n: 'sandalias', nome: 'Sandálias', pista: 'João Batista disse que não era digno nem de desamarrá-las.', fato: 'Assim João Batista falou daquele que viria depois dele.', r: 'João 1:27' },
    { id: 'pao', nome: 'Pão na brasa', pista: 'Um pão sozinho, para o café da manhã na praia.', fato: 'Na praia havia brasas, com peixe e pão.', r: 'João 21:9' } ],
  PRAIA: 'M30 300C500 270 900 330 1300 300S2100 280 2370 310V560C2000 590 1500 540 1100 580S400 590 30 560Z', FUNDO: 'M40 960H2360V1380H40Z', LEITO: 'M30 1400H2370V1490H30Z',
  fundo(t) {
    g.fillStyle = grad(0, 300, '#7fd3e0', '#e4f6e0'); g.fillRect(0, 0, W, 360); for (const [x, y, s] of [[300, 90, 1.1], [1050, 70, 1.3], [1900, 110, 1.2]]) em(x + Math.sin(t * .15 + x) * 20, y, s, () => D.nuvem.d({}));
    p('M0 210Q260 90 560 190T1160 160T1760 180T2400 130V400H0Z', '#7fb89a', 3); p('M0 262Q400 190 820 250T1620 230T2400 236V640H0Z', '#9fce7c', 3); l(CH.relvamar, '#4f9a5899', 3);
    p('M0 500C400 530 760 470 1100 510S2000 520 2400 480V760H0Z', '#f6d79a', 3); l('M0 560C400 590 760 530 1100 570S2000 580 2400 540', '#dcae6a', 4);
    g.fillStyle = grad(600, 930, '#7fdcd6', '#37aebb'); p('M0 640C300 610 560 660 900 630S1600 610 1900 640S2300 630 2400 620V1000H0Z', g.fillStyle, 0); g.save(); g.translate(Math.sin(t * .7) * 14, 0); l('M-40 636C300 606 560 656 900 626S1600 606 1900 636S2300 626 2460 616', '#fff', 9); l(CH.ondasmar, '#e9fffaaa', 3.6); g.restore();
    g.fillStyle = grad(900, 1500, '#1f93a8', '#146a92', '#123f70'); p('M0 912Q60 890 120 908T240 908T360 908T480 908T600 908T720 908T840 908T960 908T1080 908T1200 908T1320 908T1440 908T1560 908T1680 908T1800 908T1920 908T2040 908T2160 908T2280 908T2400 908V1500H0Z', g.fillStyle, 3); l('M0 922Q60 900 120 918T240 918T360 918T480 918T600 918T720 918T840 918T960 918T1080 918T1200 918T1320 918T1440 918T1560 918T1680 918T1800 918T1920 918T2040 918T2160 918T2280 918T2400 918', '#d3fbf4', 5);
    for (const [x, w] of [[240, 90], [700, 140], [1250, 110], [1760, 150], [2200, 90]]) { const q = x + Math.sin(t * .3 + x) * 24; g.fillStyle = '#ffffff12'; g.beginPath(); g.moveTo(q, 922); g.lineTo(q + w, 922); g.lineTo(q + w * .6 - 130, 1500); g.lineTo(q - w * 1.4 - 130, 1500); g.fill(); }
    p('M0 1400Q200 1350 420 1392T900 1380T1400 1396T1900 1376T2400 1400V1500H0Z', '#d9b27c', 3); p('M0 1360Q50 1240 140 1260T300 1400H0ZM2400 1340Q2330 1210 2230 1250T2080 1396H2400Z', '#2b5b86', 3); l(CH.leito, '#a5743d66', 3);
  },
  monta(c) {
    const B = [[620, 1190, 1], [1750, 1160, -1]], k = c.r() * 2 | 0, bal = B.map(([x, y, s]) => { c.bloco(x - 190, y - 110, x + 200, y + 130); return c.poe('baleia', x, y, {}, { flip: s, tampa: 1, boia: 1, solto: 1 }); });
    c.fixos = { jonas: [{ ...ponto(B[k][0], B[k][1], 'dentro de um peixe enorme'), tampa: bal[k] }] };
    const A = [[1180, 1050, 1], [300, 1060, 1], [2180, 1120, -1]], [ax, ay, as] = c.um(A), pm = c.poe('peixemoeda', ax, ay, {}, { flip: as, tampa: 1, boia: 1 }); c.bloco(ax - 70, ay - 60, ax + 100, ay + 60); c.fixos.moeda = [{ ...ponto(ax, ay, 'no fundo, na boca de um peixe'), tampa: pm }];
    c.fixos.pedro = [ponto(820, 800, 'na superfície, entre os barcos'), ponto(1490, 760, 'na superfície, entre os barcos'), ponto(2030, 850, 'na superfície, entre os barcos')];
    for (const [x, y, o, pe] of [[260, 790, 0], [1120, 830, 1], [1790, 770, 2], [2270, 820, 3], [610, 720, 4], [1380, 870, 5]]) { const b = c.poe('barco', x, y, { v: ['#fff3dc', '#ffd98a', '#f7b7a0', '#fff3dc', '#cfeee0', '#ffd98a'][o], l: ['#3f86a8', '#e8503f', '#fff3dc', '#a8457f', '#2f8f9a', '#e8503f'][o], c: o % 2 ? '#a5563a' : '#c9743f' }, { boia: 1 }); for (const dx of [-66, 46]) c.poe('pessoa', x + dx, y - 8, c.gente({ i: c.um([0, 'peixe']), f: 0 }), { solto: 1, boia: 1, fase: b.fase, z: y - .5 }); }
    for (const [n, x, y, o, k2] of [['bau', 430, 1440, 'num baú no leito do mar'], ['jarro', 860, 1450, 'num jarro no leito do mar'], ['bau', 1330, 1452, 'num baú no leito do mar', { c: '#7a4a6a' }], ['jarro', 1640, 1440, 'num jarro no leito do mar', { c: '#3fa08a' }], ['barril', 2030, 1450, 'num barril no leito do mar'], ['cesto', 360, 480, 'num cesto na praia'], ['cesto', 1010, 450, 'num cesto entre o povo'], ['saco', 1560, 530, 'num saco na praia'], ['barril', 2100, 520, 'num barril na praia'], ['arbusto', 700, 360, 'num arbusto do monte'], ['arbusto', 1420, 350, 'num arbusto do monte'], ['tenda', 1880, 440, 'na tenda da praia', { c: '#e8503f' }], ['tenda', 130, 470, 'na tenda da praia', { c: '#3f86a8' }], ['cesto', 1700, 360, 'num cesto do monte']]) c.abre(n, x, y, o, k2 || {});
    for (const [x, y, o] of [[620, 530, 'solto na areia'], [1260, 500, 'solto na areia'], [2290, 480, 'solto na areia'], [1100, 1456, 'solto no leito do mar'], [200, 1460, 'solto no leito do mar'], [1850, 1460, 'solto no leito do mar'], [2270, 1450, 'solto no leito do mar'], [640, 1460, 'solto no leito do mar'], [860, 340, 'solto no monte']]) c.vaga(x, y, o);
    for (const [x, y] of [[500, 560], [1390, 560], [1980, 570]]) c.poe('rede', x, y); c.poe('fogueira', 1120, 560, {}, { balanca: 1 }); for (const [n, x, y] of [['palmeira', 260, 400], ['palmeira', 2330, 420], ['oliveira', 560, 350], ['oliveira', 1180, 350], ['oliveira', 1560, 350], ['palmeira', 2040, 400], ['cipreste', 960, 330]]) c.poe(n, x, y, {}, { balanca: 1, fundo: 40 });
    for (let i = 0; i < 26; i++) { const x = 40 + i * 92 + c.r() * 40, y = 1420 + c.r() * 60, n = c.um(['alga', 'alga', 'coral', 'rocha']); if (c.livre(x, y, 30, 20)) c.poe(n, x, y, n === 'rocha' ? { c: '#8f8fb8' } : n === 'coral' ? { c: c.um(['#ff7a68', '#ffb04a', '#e06aa8']) } : { c: c.um(['#2f9a7c', '#5a9a4c']) }, { balanca: n === 'alga' ? 1 : 0 }); }
    for (const [x, y] of [[980, 1400], [2150, 1390]]) c.poe('polvo', x, y, {}, { boia: 1 });
    c.espalha(this.FUNDO, 120, s => ['peixe', { c: s.um(['#ff9b54', '#ff7a68', '#8fd0d8', '#b7d86a', '#e58ac0', '#ffe08a']), m: s.um(['#fff3d2', '#3f86a8', '#d9553f']) }, { nada: 1, esc: .7 + s.r() * .6 }], 16);
    c.espalha(this.PRAIA, 105, s => s.r() < .88 ? ['pessoa', s.gente({ i: s.um([0, 0, 0, 'cesto', 'peixe', 'peixe', 'jarro']) })] : [s.um(['galinha', 'cao', 'ovelha', 'jumento']), {}]);
  } },
/* ================================================= JERUSALÉM */
{ id: 'jerusalem', nome: 'Jerusalém em festa', ref: 'A semana da Páscoa', cor: '#c9476a', casa: [1200, 820],
  fim: 'Na Páscoa, a cidade se enchia de gente. Jesus entrou montado num jumentinho, e o povo cortou ramos para recebê-lo. Naquela semana ele lavou os pés dos discípulos e partiu o pão com eles.', fimRef: 'João 12:12-15 e Lucas 22:19',
  roupas: ['#e8503f', '#3f78b8', '#f2b347', '#a8457f', '#3f9a80', '#fff3dc', '#e07a9a'], mantos: ['#fff3dc', '#ffd75a', '#8fd0d8', '#c43d57', '#7a5aa8'], surpresas: ['gato', 'pombo', 'galinha', 'flor'],
  falas: ['Hosana!', 'Romã fresquinha, quem quer?', 'Essa pomba não está à venda.', 'Perdi meu primo de vista.', 'Você viu um homem levando um jarro?', 'Nunca vi a cidade tão cheia.'],
  alvos: [
    { id: 'jumentinho', em: 1, nome: 'Jumentinho', pista: 'Pequeno, marrom, de manta azul. Ninguém montou nele ainda.', fato: '"Vocês vão achar um jumentinho amarrado. Tragam-no aqui."', r: 'Lucas 19:30' },
    { id: 'homemjarro', n: 'pessoa', o: { r: '#3f9a80', m: '#ffd75a', s: '#c98a5c', h: '#3b2430', b: '#3b2430', i: 'jarro' }, em: 1, nome: 'Homem com o cântaro', pista: 'Muitas mulheres levam jarro na cabeça. Só um homem barbudo faz isso.', fato: 'Seguindo esse homem, os discípulos acharam a sala da Páscoa.', r: 'Lucas 22:10' },
    { id: 'ramos', nome: 'Ramo de palmeira', pista: 'Um ramo amarrado com fita vermelha, pronto para acenar.', fato: 'O povo pegou ramos de palmeira e saiu gritando "Hosana!".', r: 'João 12:13' },
    { id: 'duasmoedas', nome: 'Duas moedinhas', pista: 'Valiam pouco, mas eram tudo que uma viúva tinha.', fato: 'Jesus disse que ela deu mais do que todos os ricos.', r: 'Marcos 12:42-43' },
    { id: 'perfume', nome: 'Frasco de perfume', pista: 'Vidro claro, tampa vermelha e um cheiro que enche a casa.', fato: 'Uma mulher derramou o perfume sobre a cabeça de Jesus.', r: 'Marcos 14:3' },
    { id: 'bacia', nome: 'Bacia e toalha', pista: 'Serviu para lavar doze pares de pés.', fato: 'Jesus pôs água na bacia e lavou os pés dos discípulos.', r: 'João 13:5' },
    { id: 'pao', nome: 'Pão da ceia', pista: 'Foi partido e passado de mão em mão.', fato: '"Façam isto em memória de mim."', r: 'Lucas 22:19' },
    { id: 'calice', nome: 'Cálice', pista: 'Dourado, com uma pedra vermelha no meio.', fato: 'Depois da ceia, Jesus tomou o cálice.', r: 'Lucas 22:20' },
    { id: 'bolsa', nome: 'Bolsa de moedas', pista: 'Roxa. Dentro dela havia trinta de prata.', fato: 'Judas recebeu trinta moedas de prata.', r: 'Mateus 26:15' },
    { id: 'galo', em: 1, nome: 'Galo', pista: 'Tem rabo azul e verde. Quando cantou, Pedro chorou.', fato: 'Antes de o galo cantar, Pedro negou Jesus três vezes.', r: 'Mateus 26:75' } ],
  RUA: 'M30 480H2370V1490H30Z',
  fundo() {
    g.fillStyle = grad(0, 320, '#ff9a86', '#ffe0a8'); g.fillRect(0, 0, W, 420); p('M0 250Q300 160 640 220T1300 200T2400 190V420H0Z', '#e58a86', 0);
    // templo
    f('M900 380V150H1500V380Z', '#fff3dc', 'M1340 140H1510V390H1380Z', 3); f('M876 150H1524V118H876Z', '#ffd75a', 'M1340 110H1530V156H1350Z', 3); f('M1040 118V54H1360V118Z', '#fff3dc', 'M1270 50H1370V124H1290Z', 3); f('M1024 54H1376V32H1024Z', '#ffd75a', '', 3); for (let x = 930; x < 1490; x += 66) f(`M${x} 380V176h24V380Z`, '#fffaf0', `M${x + 14} 170h14v220h-14Z`, 2.6); f('M1150 380V236C1150 206 1250 206 1250 236V380Z', '#8a2f4a', '', 3);
    // muralha
    f(CH.muro, '#e8b48c', '', 3.4); l(CH.blocos, '#a5523a44', 3); f('M0 430V404H2400V430Z', '#c98a6c', '', 2.6);
    g.fillStyle = grad(420, 1500, '#f4d0a0', '#eebb86'); g.fillRect(0, 428, W, H); l(CH.lajes, '#c9855a55', 3);
    for (const [x, c] of [[300, '#e8503f'], [640, '#3f78b8'], [1700, '#f2b347'], [2060, '#3f9a80']]) f(`M${x} 290h60v96l-30-20l-30 20Z`, c, `M${x + 36} 286h30v110h-30Z`, 2.6);
  },
  monta(c) {
    for (const x of [70, 800, 1600, 2330]) c.poe('torre', x, 440, {}, { fundo: 30 });
    c.fixos = { jumentinho: [ponto(360, 760, 'à esquerda, na rua de cima'), ponto(2190, 1130, 'à direita, na rua do meio'), ponto(1220, 1440, 'na rua de baixo')], homemjarro: [ponto(1000, 740, 'na rua de cima'), ponto(560, 1120, 'na rua do meio, à esquerda'), ponto(1780, 1440, 'na rua de baixo, à direita')], galo: [] };
    for (const k of ['jumentinho', 'homemjarro']) for (const q of c.fixos[k]) c.bloco(q.x - 42, q.y - 50, q.x + 42, q.y + 76);
    const cs = ['#ffd9a8', '#f6b892', '#fff0d4', '#eaa98a', '#f8cfa0'], X = [[640, [140, 350, 590, 1480, 1740, 1960, 2200], ], [1010, [110, 400, 760, 1400, 1640, 2010, 2290]], [1350, [190, 620, 900, 1500, 1980, 2260]]]; let n = 0;
    for (const [y, xs] of X) for (const x of xs) { const h = [130, 164, 118, 150][n % 4], w = [1, .86, 1.06][n % 3]; c.poe('casa', x, y, { c: cs[n % 5], h, w, t: n % 2 ? ['#e8503f', '#3f78b8', '#3f9a80'][n % 3] : 0, esc: n % 3 === 1 ? 1 : 0 }, { fundo: 130 });
      c.abre('porta', x + 34, y + 1, `atrás de uma porta da ${y < 700 ? 'rua de cima' : y < 1100 ? 'rua do meio' : 'rua de baixo'}`, { c: ['#3f86a8', '#c43d57', '#3f9a80', '#8a5aa8'][n % 4] }, { solto: 1 }); if (n % 3 === 0) c.abre('janela', x - 30, y - h * .62 + (n % 2 ? 50 : 0), 'atrás de uma janela', { c: '#c43d57' }, { solto: 1, z: y + .5 });
      if (n % 3 !== 1 && c.fixos.galo.length < 5 && n % 2) c.fixos.galo.push(ponto(x + 30, y - h - 12, 'em cima de uma casa')); n++; }
    for (const q of c.fixos.galo) c.bloco(q.x - 30, q.y - 50, q.x + 30, q.y + 74);
    [['fruta', 900, 560, '#e8503f'], ['pano', 1130, 570, '#3f78b8'], ['pao', 1330, 800, '#f2b347'], ['vaso', 560, 800, '#3f9a80'], ['peixe', 1840, 800, '#3f86a8'], ['fruta', 1180, 1000, '#a8457f'], ['pano', 240, 1180, '#e8503f'], ['vaso', 1820, 1160, '#c43d57'], ['pao', 1080, 1250, '#3f9a80'], ['fruta', 2130, 820, '#f2b347'], ['peixe', 400, 1440, '#3f78b8'], ['pano', 1620, 1470, '#a8457f']].forEach(([v, x, y, k]) => c.poe('barraca', x, y, { v, c: k }));
    for (const [k, x, y, o] of [['cesto', 720, 700, 'num cesto da rua de cima'], ['jarro', 1230, 690, 'num jarro da rua de cima'], ['gaiola', 1560, 790, 'na gaiola das pombas'], ['gaiola', 930, 1120, 'na gaiola das pombas'], ['cesto', 1480, 1130, 'num cesto da rua do meio'], ['saco', 2060, 1130, 'num saco da rua do meio'], ['bau', 720, 1440, 'num baú da rua de baixo'], ['barril', 1400, 1460, 'num barril da rua de baixo'], ['jarro', 2320, 1450, 'num jarro da rua de baixo'], ['cesto', 90, 1450, 'num cesto da rua de baixo'], ['arbusto', 1620, 520, 'num arbusto perto da muralha']]) c.abre(k, x, y, o, k === 'arbusto' ? { fl: '#ff6b8e' } : {});
    for (const [x, y, o] of [[245, 750, 'solto na rua de cima'], [1060, 860, 'solto na praça'], [1690, 745, 'solto na rua de cima'], [2340, 760, 'solto na rua de cima'], [700, 1180, 'solto na rua do meio'], [1410, 1090, 'solto na rua do meio'], [1100, 1470, 'solto na rua de baixo'], [2120, 1440, 'solto na rua de baixo'], [520, 500, 'solto perto da muralha']]) c.vaga(x, y, o);
    c.poe('poco', 1080, 790); c.poe('figueira', 1290, 1260, {}, { balanca: 1 }); for (const [k, x, y] of [['cipreste', 1240, 520], ['cipreste', 1290, 530], ['palmeira', 1010, 940], ['palmeira', 2110, 1000], ['oliveira', 500, 1000], ['palmeira', 760, 1300], ['cipreste', 1760, 1310], ['palmeira', 2120, 620], ['cipreste', 460, 620]]) c.poe(k, x, y, {}, { balanca: 1, fundo: 40 });
    for (const [x, y] of [[820, 860], [1950, 1480], [300, 1290]]) c.poe('tapete', x, y, { c: c.um(['#c43d57', '#3f78b8', '#7a5aa8']) }); c.poe('carroca', 1560, 1200); c.poe('carroca', 260, 540);
    c.espalha(this.RUA, 250, s => { const v = s.r(); if (v < .88) { const o = s.gente({ i: s.um([0, 0, 0, 'ramo', 'ramo', 'cesto', 'paes', 'rolo', 'jarro', 'lenha']) }); if (o.i === 'jarro') { o.f = 1; o.b = 0; o.c ||= '#fff3dc'; } return ['pessoa', o]; } return v < .91 ? ['jumento', {}] : v < .94 ? ['ovelha', {}] : v < .97 ? ['cao', {}] : ['gato', {}]; }, 24);
  } }
];
// traços de fundo prontos
const CH = {
  chuva: salpico(0, 700, 5, (x, y) => y < 760 ? `M${x} ${y}l-9 30` : ''), tabuas: (() => { let s = ''; for (let y = 660; y < 1390; y += 30) s += `M100 ${y}H2300`; return s; })(),
  ripas: y => { let s = ''; for (let x = 120; x < 2300; x += 46) s += `M${x} ${y}l-14-50`; return s; },
  areia: salpico('M0 420H2400V1500H0Z', 420, 8, grao), ondas: salpico(0, 900, 9, (x, y) => `M${x} ${y}q11-9 22 0t22 0`), relva: salpico('M0 500H780V1500H0ZM1900 1130H2400V1500H1640Z', 620, 11, capim), relvamar: salpico('M0 290H2400V480H0Z', 1500, 12, capim),
  ondasmar: salpico('M0 680H2400V880H0Z', 700, 13, (x, y) => `M${x} ${y}q14-10 28 0t28 0`), leito: salpico('M0 1410H2400V1500H0Z', 1500, 14, grao), estrelas: (() => { const r = sorte(3); return Array.from({ length: 130 }, () => [r() * W, r() * 300, .8 + r() * 2.2]); })(),
  muro: (() => { let s = 'M0 430V300'; for (let x = 0; x < W; x += 48) s += `H${x + 26}V276H${x + 48}V300`; return s + 'V430Z'; })(), blocos: salpico('M0 306H2400V400H0Z', 900, 15, (x, y) => `M${x} ${y}h22`),
  lajes: salpico('M0 440H2400V1500H0Z', 460, 16, (x, y) => `M${x} ${y}h34l6 12h-34Z`)
};
