// Cena 3D: luz, câmera, personagens e movimento. Não conhece as regras do jogo; recebe e devolve dados simples.
import * as THREE from 'three';
import { leve as LEVE } from './modo.js';
import { M, CURIOSIDADES } from './dados.js';
import { altura, linhas, LUGAR, P, NEBLINA } from './terreno.js';
import { criarMundo, gente, pausa, FIGURA, CENA, FIGUEIRAS, CESTOS, PONTOS, MULTIDAO } from './mundo.js';
import { carregarModelo, definirTecido, assar, Pessoa } from './pessoas.js';
import { Obra, materiais } from './construcoes.js';
import { vento } from './natureza.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
// o sol da imagem do céu está na coluna 220,6°; a luz vem do mesmo lado (sudoeste), mais alta para iluminar o caminho
const GIRO = 1.9, azs = 220.6 / 360 * 2 * Math.PI - Math.PI, dirSol = V(Math.cos(azs), 0, Math.sin(azs)).applyAxisAngle(V(0, 1, 0), GIRO).normalize();
// névoa do ar: cresce com a distância, mais rala no alto e dourada na direção do sol
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogDir;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogDir=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogDir;uniform float fogNear;uniform float fogFar;\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float fogL=length(vFogDir); vec3 fogD=vFogDir/max(fogL,.001); float fogS=pow(max(0.,dot(normalize(vec3(fogD.x,0.,fogD.z)),vec3(${dirSol.x.toFixed(4)},0.,${dirSol.z.toFixed(4)}))),4.);
  float fogF=(1.-exp(-max(0.,fogL-fogNear)/fogFar))*exp(-max(0.,fogD.y)*2.2); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,vec3(.90,.80,.66),fogS*.7),min(.92,fogF));
#endif`;

export async function criarMotor(tela, progresso) {
  const toque = matchMedia('(pointer:coarse)').matches, leve = LEVE;
  const r = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
  r.shadowMap.enabled = true; r.shadowMap.type = leve ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1;
  let pr = Math.min(devicePixelRatio || 1, leve ? 2 : 1.75), passoSombra = 1; const prMin = Math.min(devicePixelRatio || 1, 1.25);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, 1, .15, 2100); cena.fog = new THREE.Fog(NEBLINA, 25, 560);
  const mgr = new THREE.LoadingManager(), lt = new THREE.TextureLoader(mgr), cache = {}; let feito = 0; const passo = v => progresso(feito = Math.max(feito, v)); mgr.falta = 1; mgr.onProgress = (_, a, b) => { mgr.falta = b - a; passo(.6 * a / Math.max(b, 62)); };
  const tex = (n, cor = true, ext = 'webp') => { if (!cache[n]) { const t = cache[n] = lt.load(`recursos/texturas/${n}.${ext}`); t.wrapS = t.wrapT = n == 'folhas' || n == 'arvores' ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 4; if (cor) t.colorSpace = THREE.SRGBColorSpace; } return cache[n]; };
  const nomes = ['jesus', 'homem', 'velho', 'jovem', 'zaqueu', 'mulher', 'senhora', 'menino'], carga = Promise.all(nomes.map(n => carregarModelo(n, lt)));
  definirTecido(tex('linho_n', false));
  const ceu = await lt.loadAsync('recursos/texturas/ceu_06.jpg'); ceu.colorSpace = THREE.SRGBColorSpace; ceu.mapping = THREE.EquirectangularReflectionMapping; cena.background = ceu; cena.backgroundIntensity = 1;
  const pm = new THREE.PMREMGenerator(r); cena.environment = pm.fromEquirectangular(ceu).texture; pm.dispose(); cena.environmentIntensity = .85;
  cena.backgroundRotation.y = cena.environmentRotation.y = GIRO;
  const sol = new THREE.DirectionalLight(0xffe0b4, 3.2); sol.castShadow = true; const mapa = leve ? 1024 : 2048; sol.shadow.mapSize.set(mapa, mapa); const AL = leve ? 15 : 27; Object.assign(sol.shadow.camera, { left: -AL, right: AL, top: AL, bottom: -AL, near: 1, far: 150 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .035; sol.shadow.radius = 2.5; cena.add(sol, sol.target);
  const rosto = new THREE.DirectionalLight(0xfff0dc, .3); cena.add(rosto, rosto.target); // luz fraca do lado da câmera
  const hemi = new THREE.HemisphereLight(0xcfe0f0, 0x9a7d55, .55); cena.add(hemi);
  await pausa(); const mundo = await criarMundo(tex, leve); cena.add(mundo.grupo); passo(.7);
  const mod = Object.fromEntries((await carga).map((m, i) => [nomes[i], m])); passo(.8); await pausa();

  // ---- pessoas ----
  const novaFig = (f, x, z, acao, olha) => { const [m, roupa] = FIGURA[f], p = new Pessoa(mod[m], roupa); p.grupo.position.set(x, altura(x, z), z); p.acao = acao; p.dir = olha ? Math.atan2(olha[0] - x, olha[1] - z) : 0; p.base = p.dir; p.grupo.rotation.y = p.dir; cena.add(p.grupo); return p; };
  const jesus = novaFig('jesus', 0, 0, 'parado'), pos = jesus.grupo.position;
  const npcs = []; M.forEach((m, i) => m.npc.forEach((n, j) => { const c = CENA[i], q = c.npc[j], x = LUGAR[c.l][0] + q[0], z = LUGAR[c.l][1] + q[1]; npcs.push({ tipo: 'npc', i, j, n, x, z, p: novaFig(n[0], x, z, q[2], [LUGAR[c.l][0] + c.chegada[0], LUGAR[c.l][1] + c.chegada[1]]) }); })); await pausa();
  const ajud = gente(mundo).map(([f, x, z, a, o]) => novaFig(f, x, z, a, o));
  const madeira = new THREE.MeshStandardMaterial({ color: 0x7a5c3d, roughness: .9 }), ferro = new THREE.MeshStandardMaterial({ color: 0x6f6a64, roughness: .5, metalness: .6 });
  for (const p of [...npcs.map(n => n.p), ...ajud]) { if (p.acao == 'cajado') { const g = new THREE.Mesh(new THREE.CylinderGeometry(.017, .021, 1.75, 6), madeira); g.position.set(-.235, .86, .4); g.castShadow = true; p.grupo.add(g); } if (p.acao == 'ceifar') { const g = new THREE.Mesh(new THREE.TorusGeometry(.17, .012, 5, 14, 3.6), ferro); g.scale.z = .4; g.position.set(0, -.2, .06); g.rotation.set(1.57, 0, .6); p.ossos.hand_r.add(g); } }
  const seg = ['seguidor1', 'seguidor2'].map(f => novaFig(f, 0, 0, 'parado')), rastro = [];
  const zaq = novaFig('zaq', FIGUEIRAS[2][0] + .75, FIGUEIRAS[2][1] + .35, 'banco'); zaq.grupo.position.y = altura(...FIGUEIRAS[2]) + 2.55; zaq.grupo.rotation.y = zaq.dir = zaq.base = .7; zaq.fixo = true;
  const via = [[0, 0, 6, 'homem', 'mulher'], [3, 8, 40, 'tome', 'amigo'], [4, 8, 46, 'vizinha', 'menino'], [6, 4, 40, 'mestre', 'servo'], [1, 2, 24, 'andre', 'marta']].map(([l, a, b, f, g], k) => ({ l: linhas[l], a, b: Math.min(b, linhas[l].length - 2), t: a + 3 + k * 5, s: 1, par: [novaFig(f, 0, 0, 'parado'), novaFig(g, 0, 0, 'parado')], v: 1.05 + k * .05 }));
  passo(.86); await pausa();
  // multidões em grupo
  const VAR = [['homem', 'pescador'], ['mulher', 'mulher'], ['velho', 'cego'], ['homem', 'homem'], ['senhora', 'vizinha'], ['jovem', 'servo'], ['mulher', 'marta'], ['menino', 'menino']], multid = {}, mm = new THREE.Matrix4();
  // detalhe das pessoas conforme a distância em metros
  const nivel = (d, k = 1) => d < (leve ? 3.6 : 11) * k ? 0 : d < (leve ? 10 : 28) * k ? 1 : 2;
  const assados = {}; const pegar = (v, s, nv) => assados[[v, s, nv]] ??= assar(mod[VAR[v][0]], FIGURA[VAR[v][1]][1], s ? (v % 2 ? 'comer' : 'sentado') : 'parado', v * 1.7, nv);
  for (const [l, lista] of Object.entries(MULTIDAO)) { const g = new THREE.Group(), vs = {}; lista.forEach(([x, z, rot, s], i) => { const v = (i * 5 + (i / 8 | 0)) % 8, X = LUGAR[l][0] + x, Z = LUGAR[l][1] + z; if (!s && mundo.bloqueado(X, Z)) return; (vs[v + ',' + s] ??= []).push([X, altura(X, Z), Z, rot + Math.sin(i * 7) * .3, .95 + (i * 37 % 10) / 90]); });
    g.userData.v = Object.entries(vs).map(([k, it]) => { const [v, s] = k.split(',').map(Number); return { it, n: [0, 1, 2].map(nv => pegar(v, s, nv).map(([geo, mat], gi) => { const q = new THREE.InstancedMesh(geo, mat, it.length); q.frustumCulled = false; q.castShadow = gi != 1 && (nv == 0 || gi == 2); if (nv < 2) q.userData.magra = () => pegar(v, s, 2)[gi][0]; q.receiveShadow = nv == 0; q.count = 0; g.add(q); return q; })) }; }); cena.add(g); multid[l] = g; await pausa(); }
  const arruma = (g, x, z) => { for (const { it, n } of g.userData.v) { const c = [0, 0, 0]; for (const [X, Y, Z, rot, e] of it) { const d = nivel(Math.hypot(X - x, Z - z), .8); mm.makeRotationY(rot).scale(V(e, e, e)).setPosition(X, Y, Z); for (const q of n[d]) q.setMatrixAt(c[d], mm); c[d]++; } n.forEach((l, d) => l.forEach(q => { q.count = c[d]; q.instanceMatrix.needsUpdate = true; })); } };
  passo(.95);

  // ---- sinais do jogo: losangos, círculo, seta, cestos, pedra do túmulo ----
  // brilho desenhado em canvas: ponto suave, anel e seta de luz, sem contornos duros
  const pintura = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const radial = (paradas) => pintura(128, (g, n) => { const q = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); paradas.forEach(([t, c]) => q.addColorStop(t, c)); g.fillStyle = q; g.fillRect(0, 0, n, n); });
  const ponto = radial([[0, 'rgba(255,252,236,1)'], [.16, 'rgba(255,246,214,1)'], [.24, 'rgba(255,224,150,.55)'], [.5, 'rgba(255,206,120,.16)'], [1, 'rgba(255,200,110,0)']]), anel = radial([[0, 'rgba(255,236,180,0)'], [.62, 'rgba(255,236,180,.05)'], [.84, 'rgba(255,240,196,.75)'], [.9, 'rgba(255,240,196,.7)'], [1, 'rgba(255,236,180,0)']]);
  const ponta = pintura(128, (g, n) => { g.lineCap = g.lineJoin = 'round'; g.shadowColor = 'rgba(60,36,8,.55)'; g.shadowBlur = 9; g.strokeStyle = 'rgba(255,241,204,.95)'; g.lineWidth = 11; g.beginPath(); g.moveTo(n * .24, n * .62); g.lineTo(n * .5, n * .32); g.lineTo(n * .76, n * .62); g.stroke(); });
  const brilho = (cor) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ponto, color: cor, transparent: true, depthWrite: false, fog: false })); m.visible = false; cena.add(m); return m; };
  const acende = (m, d, perto, forca) => { m.scale.setScalar(Math.min(.95, Math.max(.16, d * .034))); m.material.opacity = forca * Math.min(1, Math.max(0, (d - perto) / 2.5)); };
  const sinais = [0, 1, 2].map(() => brilho(0xffffff));
  const livros = PONTOS.map(([id, x, z]) => { const m = brilho(0xffc98a); m.position.set(x, altura(x, z) + 1.35, z); return { tipo: 'ponto', id, x, z, m, c: CURIOSIDADES.find(c => c[0] == id) }; });
  const plano = (t, l) => new THREE.Mesh(new THREE.PlaneGeometry(l, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -24 }));
  const aro = plano(anel, 2.3); aro.visible = false; cena.add(aro); const farol = brilho(0xfff0c0); farol.scale.set(1.1, 5, 1); // coluna tênue, só de longe
  const seta = plano(ponta, .62); seta.visible = false; cena.add(seta);
  const mats = materiais(tex), cestos = CESTOS.map(([x, z]) => { const o = new Obra(); o.em(x, z, x); o.cesto(0, 0, .36, 0, 1); const g = o.terminar(mats); g.visible = false; cena.add(g); return g; });
  const ob = new Obra(); ob.em(0, 0, 0, 0); ob.torno('rocha', 0, 0, -.16, [[0, 0], [.94, 0], [1, .05], [1, .27], [.94, .32], [0, .32]], { n: 26, rx: Math.PI / 2, cor: '#e6d8ba' }); const pedra = new THREE.Group(); pedra.add(ob.terminar(mats)); const ct = Math.cos(-.55), st = Math.sin(-.55), noTum = (x, z) => [mundo.TUM[0] + ct * x + st * z, mundo.TUM[1] - st * x + ct * z]; pedra.rotation.y = -.55; cena.add(pedra); let rola = 0, rolaAlvo = 0;

  // a sombra é desenhada com malhas mais leves, trocadas só durante essa passagem
  const sombrear = r.shadowMap.render; r.shadowMap.render = (...a) => { const l = []; cena.traverseVisible(m => { const f = m.userData.magra; if (f) { l.push(m, m.geometry); m.geometry = f(); } }); sombrear.apply(r.shadowMap, a); for (let i = 0; i < l.length; i += 2) l[i].geometry = l[i + 1]; };
  // ---- estado de câmera e movimento ----
  const C = { yaw: 0, pitch: .2, dist: 4.4, foco: null, mexeu: -9 }, olho = V(0, 2, 0), mira = V(0, 1.5, 0), desl = [0, 0]; let w = 1, h = 1, tempo = 0, vel = 0, frente = 0, primeiro = true, caminho = null, parado = 0, aoChegar = null, falando = null;
  function tamanho() { w = tela.clientWidth || innerWidth; h = tela.clientHeight || innerHeight; r.setPixelRatio(pr); r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 64 : 52; cam.updateProjectionMatrix(); }
  const por = (x, z, yaw) => { pos.set(x, altura(x, z), z); if (yaw != null) { C.yaw = yaw; frente = yaw + Math.PI; jesus.grupo.rotation.y = frente; } rastro.length = 0; seg.forEach((p, i) => { const a = (yaw ?? C.yaw), s = i ? 2.25 : -2.15, f = i ? .2 : -.5; let X = x + Math.sin(a) * f + Math.cos(a) * s, Z = z + Math.cos(a) * f - Math.sin(a) * s; if (mundo.bloqueado(X, Z)) [X, Z] = [x + Math.sin(a) * .8, z + Math.cos(a) * .8]; p.grupo.position.set(X, altura(X, Z), Z); }); primeiro = true; };
  const vis = (p, d) => { p.grupo.visible = d < 95; if (d < 95) p.detalhe(nivel(d)); return d < 95; };
  let quadro = 0;
  // alguém entre a câmera e Jesus, ou colado na lente, some em vez de tapar a vista
  const tapa = (g, perto = 1.3) => { const X = g.x - cam.position.x, Z = g.z - cam.position.z, d = Math.hypot(X, Z); if (d < perto) return true; const a = pos.x - cam.position.x, b = pos.z - cam.position.z, L = Math.hypot(a, b) || 1, t = (X * a + Z * b) / L; return t > 0 && t < L - .5 && Math.abs(X * b - Z * a) / L < .55; };
  const vira = (p, x, z) => Math.max(-50, Math.min(50, volta(Math.atan2(x - p.grupo.position.x, z - p.grupo.position.z) - p.dir) * 57.3)); // giro da cabeça, em graus, para olhar o ponto (x, z)
  function gira(p, alvo, dt, k = 5) { p.dir += volta(alvo - p.dir) * Math.min(1, dt * k); p.grupo.rotation.y = p.dir; }

  // entrada: { x, y } do analógico em [-1, 1]; jogo: { i, pistas, alvo, aro, sinais, arvores, cestos, seguir }
  let redimensionar = false; // só no começo do quadro: mudar o tamanho limpa a tela
  // Andar: a velocidade sobe e desce aos poucos (an), o corpo usa a velocidade suavizada (velA) e a câmera anda junto com ele (ante)
  const an = [0, 0], ante = [0, 0, 0]; let velA = 0, chaoCam = 0; const ate = (dt, k) => 1 - Math.exp(-dt * k);
  function quadroJogo(dt, entrada, jogo) {
    if (redimensionar) { redimensionar = false; tamanho(); }
    tempo += dt; quadro++; vento.value = tempo; let dx = 0, dz = 0, v = 0;
    const m = Math.hypot(entrada.x, entrada.y);
    if (!C.foco && !entrada.parado) {
      if (m > .12) { caminho = null; aoChegar = null; const s = Math.sin(C.yaw), c = Math.cos(C.yaw), k = Math.min(1, m); v = k < .5 ? .7 + 1.4 * k : 1.4 + (k - .5) * 2; dx = (c * entrada.x + s * entrada.y) / m; dz = (-s * entrada.x + c * entrada.y) / m; if (tempo - C.mexeu > 1) C.yaw -= entrada.x * dt * .95 * Math.min(1, velA / 1.8); }
      else if (caminho) { const a = caminho[0]; if (!a) { caminho = null; const f = aoChegar; aoChegar = null; f?.(); } else { const X = a[0] - pos.x, Z = a[1] - pos.z, d = Math.hypot(X, Z); if (d < .35) caminho.shift(); else { dx = X / d; dz = Z / d; v = 2.4; if (tempo - C.mexeu > 1) C.yaw += volta(Math.atan2(-dx, -dz) - C.yaw) * Math.min(1, dt * .9); } } }
    }
    if (primeiro) an[0] = an[1] = velA = 0; { const q = ate(dt, v ? 9 : 20); an[0] += (dx * v - an[0]) * q; an[1] += (dz * v - an[1]) * q; } const ritmo = Math.hypot(...an); vel = 0;
    if (ritmo > .05) { const x0 = pos.x, z0 = pos.z; mundo.mover(pos, an[0] * dt, an[1] * dt); vel = dt ? Math.min(ritmo, Math.hypot(pos.x - x0, pos.z - z0) / dt) : 0; if (v) frente = Math.atan2(an[0], an[1]); if (caminho) { parado = vel < .3 ? parado + dt : 0; if (parado > .8) { caminho = null; aoChegar = null; parado = 0; } } }
    velA += (vel - velA) * ate(dt, 14); pos.y += (altura(pos.x, pos.z) - pos.y) * ate(dt, 18);
    jesus.dir ??= frente; if (falando) frente = Math.atan2(falando.x - pos.x, falando.z - pos.z); gira(jesus, frente, dt, 9); jesus.animar(dt, velA, C.foco ? 'falar' : 'parado', falando ? vira(jesus, falando.x, falando.z) : 0);
    // discípulos seguem o rastro
    const u = rastro[rastro.length - 1]; if (!u || Math.hypot(u[0] - pos.x, u[1] - pos.z) > .4) { rastro.push([pos.x, pos.z]); if (rastro.length > 40) rastro.shift(); }
    seg.forEach((p, i) => { const g = p.grupo.position; p.grupo.visible = jogo.seguir; if (!jogo.seguir) return; const a = rastro[Math.max(0, rastro.length - 2 - i * 2)], q = rastro[Math.max(0, rastro.length - 1 - i * 2)] || a; let nx = q[1] - a[1], nz = -(q[0] - a[0]); const l = Math.hypot(nx, nz) || 1, s = i ? 2.2 : -2.1; let tx = a[0] + nx / l * s, tz = a[1] + nz / l * s; if (mundo.bloqueado(tx, tz)) { tx = a[0]; tz = a[1]; } const A = primeiro || !p.meta ? (p.meta = [tx, tz], p.ve = 0, p.meta) : p.meta; A[0] += (tx - A[0]) * ate(dt, 4); A[1] += (tz - A[1]) * ate(dt, 4); const X = A[0] - g.x, Z = A[1] - g.z, d = Math.hypot(X, Z), dj = Math.hypot(g.x - pos.x, g.z - pos.z); p.segue = dj > 1.3 && d > (p.segue ? .35 : .9); p.ve += ((p.segue ? Math.min(3, d * 1.6) : 0) - p.ve) * ate(dt, 6); const vv = p.ve < .08 ? 0 : p.ve; if (vv && d > .05) { const s = Math.min(vv * dt, d); g.x += X / d * s; g.z += Z / d * s; } if (d > 25) { g.x = a[0]; g.z = a[1]; } g.y = altura(g.x, g.z); gira(p, vv > .3 ? Math.atan2(X, Z) : Math.atan2(pos.x - g.x, pos.z - g.z), dt); p.detalhe(Math.hypot(g.x - cam.position.x, g.z - cam.position.z) < 12 ? 0 : 1); p.animar(dt, vv, 'parado'); if (tapa(g, 2.1) || C.foco) p.grupo.visible = false; });
    // personagens, trabalhadores e viajantes
    for (const n of npcs) { const ativo = !(n.i == 4 && jogo.i < 4 || n.i == 2 && jogo.i >= 4); const d = ativo ? Math.hypot(n.x - pos.x, n.z - pos.z) : 999; n.ativo = ativo; if (!vis(n.p, d)) continue; if (!C.foco && d < 5 && tapa(n.p.grupo.position, 1.9)) n.p.grupo.visible = false; const perto = d < 5 || falando == n; if (n.p.acao != 'puxar' || falando == n) gira(n.p, perto ? Math.atan2(pos.x - n.x, pos.z - n.z) : n.p.base, dt, 3); if (d < 30 || (quadro + n.j) % 4 == 0) n.p.animar(d < 30 ? dt : dt * 4, 0, falando == n && n.p.acao != 'chorar' ? 'falar' : n.p.acao, perto ? vira(n.p, pos.x, pos.z) : 0); }
    for (const p of ajud) { const d = Math.hypot(p.grupo.position.x - pos.x, p.grupo.position.z - pos.z); if (vis(p, d) && (d < 30 || quadro % 4 == 0)) p.animar(d < 30 ? dt : dt * 4, 0, p.acao, d < 4.5 ? vira(p, pos.x, pos.z) * .7 : 0); }
    { const d = Math.hypot(zaq.grupo.position.x - pos.x, zaq.grupo.position.z - pos.z); if (vis(zaq, jogo.i == 6 ? d : 999)) zaq.animar(dt); }
    for (const q of via) { if (!entrada.parado) q.t += q.s * q.v * dt / 5; if (q.t > q.b || q.t < q.a) { q.s *= -1; q.t = Math.max(q.a, Math.min(q.b, q.t)); } const i = Math.min(q.l.length - 2, q.t | 0), f = q.t - i, A = q.l[i], B = q.l[i + 1], x = A[0] + (B[0] - A[0]) * f, z = A[1] + (B[1] - A[1]) * f, L = Math.hypot(B[0] - A[0], B[1] - A[1]); q.par.forEach((p, k) => { const s = (k ? .55 : -.55) + 1.1 * q.s, X = x - (B[1] - A[1]) / L * s, Z = z + (B[0] - A[0]) / L * s, d = Math.hypot(X - pos.x, Z - pos.z); p.grupo.position.set(X, altura(X, Z), Z); if (vis(p, d)) { gira(p, Math.atan2((B[0] - A[0]) * q.s, (B[1] - A[1]) * q.s), dt); p.animar(dt, q.v); } if (d < .7 || tapa(p.grupo.position)) p.grupo.visible = false; }); }
    for (const l in multid) { const g = multid[l], d = Math.hypot(LUGAR[l][0] - pos.x, LUGAR[l][1] - pos.z); g.visible = d < 110 && !(l == 'cafarnaum' && jogo.i != 2) && !(l == 'jerico' && jogo.i != 6) && !(l == 'betania' && jogo.i != 5) && !(l == 'cana' && jogo.i > 1); if (g.visible && (quadro % 15 == 0 || !g.userData.ok)) { g.userData.ok = 1; arruma(g, pos.x, pos.z); } }
    // sinais
    sinais.forEach((s, j) => { const n = npcs.find(n => n.i == jogo.i && n.j == j); s.visible = !!n && !jogo.pistas.includes(j) && !C.foco && Math.hypot(n.x - cam.position.x, n.z - cam.position.z) > 2.6; if (s.visible) { s.position.set(n.x, n.p.grupo.position.y + n.p.altura + .3 + Math.sin(tempo * 2.4 + j) * .05, n.z); acende(s, cam.position.distanceTo(s.position), 2.2, .95); } });
    for (const l of livros) { l.d = Math.hypot(l.x - pos.x, l.z - pos.z); l.m.visible = l.d < 45 && !jogo.lidos.includes(l.id) && !C.foco; if (l.m.visible) acende(l.m, cam.position.distanceTo(l.m.position), 2, .8); }
    aro.visible = !!jogo.aro; if (jogo.aro) { const [x, z] = jogo.aro; aro.position.set(x, altura(x, z) + .07, z); aro.scale.setScalar(1 + .04 * Math.sin(tempo * 2.4)); const d = Math.hypot(x - pos.x, z - pos.z); aro.material.opacity = .75; farol.position.set(x, aro.position.y + 2, z); farol.material.opacity = .32 * Math.min(1, Math.max(0, (d - 7) / 8)); } farol.visible = aro.visible && farol.material.opacity > .01;
    cestos.forEach((c, i) => c.visible = jogo.cestos ? !jogo.cestos.includes(i) : false);
    seta.visible = !!jogo.rumo && !C.foco && !entrada.parado; if (seta.visible) { const [a, b] = jogo.rumo(pos.x, pos.z); const t = Math.atan2(a - pos.x, b - pos.z); seta.userData.a = (seta.userData.a ?? t) + volta(t - (seta.userData.a ?? t)) * Math.min(1, dt * 5); const q = seta.userData.a, D = 1.5 + .06 * Math.sin(tempo * 3), x = pos.x + Math.sin(q) * D, z = pos.z + Math.cos(q) * D, e = .5; seta.position.set(x, altura(x, z) + .13, z); const sy = altura(x + Math.sin(q) * e, z + Math.cos(q) * e) - altura(x - Math.sin(q) * e, z - Math.cos(q) * e); seta.material.opacity = .62; seta.rotation.set(0, q + Math.PI, 0); seta.rotateX(Math.atan2(sy, 2 * e)); }
    for (const m of mundo.talhas) m.visible = jogo.i > 0;
    rolaAlvo = jogo.i > 5 ? 1 : 0; rola += (rolaAlvo - rola) * Math.min(1, dt * .8); { const [x, z] = noTum(rola * 2.1, 3.62); pedra.position.set(x, altura(x, z) + .92, z); pedra.children[0].rotation.z = -rola * 2.1; }

    // luz e câmera
    const tarde = jogo.i == 7 ? 1 : 0, el = tarde ? .36 : .78; sol.color.set(tarde ? 0xffc27e : 0xffe3bd); sol.intensity = tarde ? 3 : 3.3; const tx = 2 * AL / mapa, ax = Math.round(pos.x / tx) * tx, az = Math.round(pos.z / tx) * tx; sol.target.position.set(ax, pos.y, az); sol.position.copy(dirSol).multiplyScalar(Math.cos(el)).setY(Math.sin(el)).multiplyScalar(75).add(sol.target.position);
    const ret = w < h, alvo = V(), onde = V(); let ox = 0, oy = 0;
    if (C.foco) { const f = C.foco, a = f.p ? f.p.grupo.position : pos, hh = f.p ? f.p.altura : jesus.altura; const jr = Math.atan2(pos.x - a.x, pos.z - a.z), an = f.p ? jr + (ret ? .42 : .5) : frente + .55 + Math.sin(tempo * .12) * .1, D = f.dist || (ret ? 2.3 : 2); alvo.set(a.x, a.y + hh * .84, a.z); onde.set(a.x + Math.sin(an) * D, a.y + hh * .9 + (f.alto || 0), a.z + Math.cos(an) * D); if (f.p?.acao == 'sentado') alvo.y -= .6; ret ? oy = .24 : ox = .27; }
    else { const D = C.dist * (ret ? 1.12 : 1), cp = Math.cos(C.pitch); chaoCam = primeiro || Math.abs(pos.y - chaoCam) > 1.5 ? pos.y : chaoCam + (pos.y - chaoCam) * ate(dt, 7); alvo.set(pos.x, chaoCam + 1.52, pos.z); let k = 1; for (let s = .25; s <= 1.001; s += .05) { const x = alvo.x + Math.sin(C.yaw) * cp * D * s, z = alvo.z + Math.cos(C.yaw) * cp * D * s, y = alvo.y + Math.sin(C.pitch) * D * s; if (mundo.sobe(x, z, y) || y < altura(x, z) + .2) { k = s - .07; break; } } C.k = k < (C.k ?? 1) ? k : (C.k ?? 1) + (k - (C.k ?? 1)) * Math.min(1, dt * 3); const d = D * C.k; onde.set(alvo.x + Math.sin(C.yaw) * cp * d, Math.max(alvo.y + Math.sin(C.pitch) * d, altura(alvo.x + Math.sin(C.yaw) * cp * d, alvo.z + Math.cos(C.yaw) * cp * d) + .25), alvo.z + Math.cos(C.yaw) * cp * d); }
    if (!primeiro && !C.foco) { const a = pos.x - ante[0], b = chaoCam - ante[1], c = pos.z - ante[2]; olho.x += a; olho.y += b; olho.z += c; mira.x += a; mira.y += b; mira.z += c; } ante[0] = pos.x; ante[1] = chaoCam; ante[2] = pos.z; // a câmera vai junto, sem correr atrás
    const q = primeiro ? 1 : ate(dt, C.foco ? 3.5 : C.volta > tempo ? 5 : 14); olho.lerp(onde, q); mira.lerp(alvo, q); desl[0] += (ox - desl[0]) * q; desl[1] += (oy - desl[1]) * q; primeiro = false; cam.position.copy(olho); cam.lookAt(mira);
    { const nr = C.foco?.corte ? C.foco.corte : .15; if (cam.near != nr) { cam.near = nr; cam.updateProjectionMatrix(); } }
    if (Math.abs(desl[0]) + Math.abs(desl[1]) > .002) cam.setViewOffset(w, h, desl[0] * w, desl[1] * h, w, h); else if (cam.view?.enabled) cam.clearViewOffset();
    jesus.grupo.visible = !C.foco?.p && Math.hypot(cam.position.x - pos.x, cam.position.z - pos.z) > .55;
    rosto.position.copy(cam.position); rosto.target.position.copy(mira); rosto.intensity += ((C.foco ? 1.1 : .25) - rosto.intensity) * Math.min(1, dt * 4);
    mundo.atualizar(tempo, pos.x, pos.z); if (leve) { r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = primeiro || quadro % passoSombra == 0; } r.render(cena, cam); medir(dt);
  }
  const ret0 = () => w < h;
  // capa: a câmera passeia devagar na beira do lago
  function quadroCapa(dt, tarde) { tempo += dt; quadro++; vento.value = tempo; const [cx, cz] = LUGAR.cafarnaum, a = tempo * .02; pos.set(cx - 3.2, altura(cx - 3.2, cz + 17.5), cz + 17.5); jesus.dir = jesus.grupo.rotation.y = ret0() ? .3 : -.35; jesus.animar(dt, 0); seg.forEach(p => p.grupo.visible = false); cam.clearViewOffset(); const ret = w < h; cam.position.set(pos.x + (ret ? 2.2 : 3) + Math.sin(a) * .5, pos.y + 1.55, pos.z + (ret ? 5 : 3.6)); cam.lookAt(pos.x + (ret ? .2 : -2.1), pos.y + (ret ? 1.5 : 1.35), pos.z - 1);
    for (const n of npcs) vis(n.p, n.i == 4 ? Math.hypot(n.x - pos.x, n.z - pos.z) : 999) && n.p.animar(dt); for (const p of ajud) vis(p, Math.hypot(p.grupo.position.x - pos.x, p.grupo.position.z - pos.z)) && p.animar(dt); for (const q of via) q.par.forEach(p => p.grupo.visible = false); zaq.grupo.visible = false; for (const l in multid) multid[l].visible = false; sinais.forEach(s => s.visible = false); livros.forEach(l => l.m.visible = false); farol.visible = aro.visible = seta.visible = false;
    sol.target.position.copy(pos); sol.position.copy(dirSol).multiplyScalar(Math.cos(.78)).setY(Math.sin(.78)).multiplyScalar(75).add(pos); mundo.atualizar(tempo, pos.x, pos.z); r.render(cena, cam); primeiro = true; }

  // Fluidez: tenta 60 quadros por segundo e, se não der, alivia grama, sombra e um pouco da nitidez. Se nem assim chegar lá
  // (ou se for o Modo Pouca Energia do iPhone, que limita a 30), devolve a qualidade e fixa 30 regulares. Só abaixo de 30 corta mais.
  let soma = 0, cont = 0, pula = 1; const med = { fps: 0, meio: false, degrau: 0 }, rasas = []; cena.traverse(o => { if (o.geometry?.isInstancedBufferGeometry) rasas.push([o.geometry, o.geometry.instanceCount]); });
  const grama = k => { for (const [g, n] of rasas) g.instanceCount = Math.round(n * k); }, nitidez = x => { if (pr != x) { pr = x; redimensionar = true; } }, prMax = pr;
  const degraus = [() => grama(.5), () => nitidez(Math.min(prMax, 1.6)), () => grama(.25)], fundo = [() => grama(.5), () => nitidez(Math.min(prMax, 1.5)), () => { grama(.25); passoSombra = 2; }, () => nitidez(prMin)]; let ruim = 0;
  function medir(dt) { if (!dt) return; soma += dt; if (++cont < 45) return; const t = soma / cont; soma = cont = 0; med.fps = 1 / t; if (pula) { pula--; return; }
    ruim = t > (med.meio ? .0375 : .0195) ? ruim + 1 : 0; if (ruim < 2) return; ruim = 0; pula = 1; // duas medidas ruins seguidas: um engasgo isolado não conta
    if (med.meio) { if (med.degrau < fundo.length) fundo[med.degrau++](); } else if (med.degrau < degraus.length) degraus[med.degrau++](); else { med.meio = true; med.degrau = 0; grama(1); nitidez(prMax); } }
  // Aquecimento: desenha cada lugar uma vez, pequeno, para que materiais e texturas estejam prontos antes de a pessoa andar
  for (let k = 0; k < 400 && mgr.falta; k++) await new Promise(f => setTimeout(f, 50));
  mundo.assar(r); passo(.9); await pausa();
  { r.setPixelRatio(1); r.setSize(48, 64, false); w = 48; h = 64; cam.aspect = .75; cam.updateProjectionMatrix(); const J = { pistas: [], lidos: [], aro: [pos.x, pos.z], cestos: [], seguir: true, rumo: (x, z) => [x + 1, z] }; for (const n in cache) r.initTexture(cache[n]);
    for (let i = 0; i < 8; i++) { const c = CENA[i], x = LUGAR[c.l][0] + c.chegada[0], z = LUGAR[c.l][1] + c.chegada[1]; for (const y of [0, 2.1, 4.2]) { por(x, z, y); quadroJogo(0, { x: 0, y: 0 }, { ...J, i }); } passo(.9 + .1 * (i + 1) / 8); await pausa(); } }
  tamanho(); passo(1);
  const proj = V(), naTela = (x, y, z) => { proj.set(x, y, z).project(cam); return proj.z > 1 ? null : [(proj.x + 1) / 2 * w, (1 - proj.y) / 2 * h]; };
  return {
    tamanho, quadroJogo, quadroCapa, por, npcs, livros, C, med, info: r.info, mundo, cena, cam, r, pos, zaq, naTela, leve, toque, get pr() { return pr; }, jesus, get vel() { return vel; }, get tempo() { return tempo; },
    girar(dx, dy) { C.yaw -= dx; C.pitch = Math.max(-.12, Math.min(1.05, C.pitch + dy)); C.mexeu = tempo; }, aproximar(k) { C.dist = Math.max(2.6, Math.min(7.5, C.dist * k)); },
    focar(p, op = {}) { C.foco = { ...op, p: p?.p || p }; falando = p?.n ? p : null; caminho = null; }, soltarFoco() { if (C.foco) C.volta = tempo + .9; C.foco = null; falando = null; },
    ir(x, z, alcance, fim) { const q = mundo.rota(pos.x, pos.z, x, z, alcance); if (!q) return false; caminho = q; parado = 0; aoChegar = fim; return true; }, parar() { caminho = null; aoChegar = null; }, get indo() { return !!caminho; },
    tocar(px, py) { let m = null, b = 1e9; for (const n of npcs) { if (!n.ativo || !n.p.grupo.visible) continue; const a = naTela(n.x, n.p.grupo.position.y + n.p.altura, n.z), c = naTela(n.x, n.p.grupo.position.y, n.z); if (!a || !c) continue; const H = Math.max(34, c[1] - a[1]), d = Math.hypot((px - a[0]) / Math.max(24, H * .32), (py - (a[1] + c[1]) / 2) / (H * .62)); if (d < 1 && d < b) { b = d; m = n; } } return m; },
    inicio() { const [x, z] = P(330, 545); por(x, z, -Math.PI / 2 - .15); }, lugarDe(i) { const c = CENA[i]; return [LUGAR[c.l][0] + c.chegada[0], LUGAR[c.l][1] + c.chegada[1]]; }, alvoDe(i) { const c = CENA[i]; return [LUGAR[c.l][0] + c.alvo[0], LUGAR[c.l][1] + c.alvo[1]]; }
  };
}
