/**
 * Personagem "estilizado": mais próximo do real, mas ainda com cara de jogo (proporções humanas,
 * tecido com brilho de fibra, pele com luz suave, mãos com dedos, olhos com íris e brilho, cabelo com volume).
 * Mantém exatamente os pivôs, grupos e regiões do boneco original (ombros, quadris, joelhos, cabeça e o
 * tronco torneado), para que âncoras de exame, posturas e animações continuem funcionando.
 */
import * as THREE from 'three';
import type { Regiao } from './maneuvers';
import type { Boneco } from './scene';
import type { Aparencia } from './humano';

const S = 0.88;
const PROF = 0.68;

const pele = (c: number) =>
  new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).offsetHSL(0, -0.12, -0.03), roughness: 0.58, sheen: 0.2, sheenRoughness: 0.7, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xff9e80), 0.35) });
const tecido = (c: number, sheen = 0.7) =>
  new THREE.MeshPhysicalMaterial({ color: new THREE.Color(c).offsetHSL(0, -0.1, 0), roughness: 0.88, sheen: sheen * 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.25) });
const liso = (c: number, rough = 0.35, metal = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });

function malha(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}
const cap = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 8, 20);
const esf = (r: number, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
const torno = (perfil: [number, number][], seg = 40) => new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), seg);

export function estilizado(o: Aparencia & { esteto?: number; jalecoCor?: number }): Boneco {
  const root = new THREE.Group();
  const frame = new THREE.Group();
  frame.scale.setScalar(S);
  root.add(frame);
  const parts = new Map<Regiao, THREE.Mesh[]>();
  const tag = (r: Regiao, m: THREE.Mesh) => {
    m.material = (m.material as THREE.Material).clone(); // material próprio: realce só da região
    m.userData.regiao = r;
    (parts.get(r) ?? parts.set(r, []).get(r)!).push(m);
    return m;
  };
  const mPele = pele(o.pele);
  const mTronco = tecido(o.tronco);
  const mCalca = tecido(o.calca, 0.5);
  const mCabelo = new THREE.MeshPhysicalMaterial({ color: o.cabelo, roughness: 0.45, sheen: 0.8, sheenRoughness: 0.35, sheenColor: new THREE.Color(o.cabelo).lerp(new THREE.Color(0xffffff), 0.3) });
  const feminino = !!o.longo;

  /* ---------- pelve, cinto e tronco (mesmos perfis do boneco original) ---------- */
  frame.add(tag('abdome', malha(torno([[0, -0.15], [0.09, -0.145], [0.14, -0.12], [0.162, -0.07], [0.165, 0.0], [0.158, 0.06], [0, 0.06]]), mCalca, 0, 0, 0, 1, 1, PROF + 0.04)));
  if (!o.jaleco) frame.add(malha(new THREE.CylinderGeometry(0.163, 0.165, 0.035, 40, 1, true), liso(0x3a2c22, 0.5), 0, 0.045, 0, 1, 1, PROF + 0.05));
  const torso = new THREE.Group();
  torso.position.y = 0.09;
  frame.add(torso);
  torso.add(tag('abdome', malha(torno([[0, -0.07], [0.157, -0.07], [0.152, 0.02], [0.148, 0.12], [0.155, 0.21], [0.165, 0.27], [0, 0.27]]), mTronco, 0, 0, 0, 1, 1, PROF)));
  const chest = tag('torax', malha(torno([[0, 0.26], [0.165, 0.26], [0.178, 0.32], [0.188, 0.4], [0.19, 0.46], [0.18, 0.51], [0.14, 0.555], [0.07, 0.585], [0, 0.59]]), mTronco, 0, 0, 0, 1, 1, PROF));
  torso.add(chest);
  const ombros = tag('torax', malha(cap(0.068, 0.34), mTronco, 0, 0.49, -0.005, 1, 1, 0.9));
  ombros.rotation.z = Math.PI / 2;
  torso.add(ombros);
  // gola da camisa
  const gola = malha(new THREE.TorusGeometry(0.06, 0.014, 8, 24), mTronco, 0, 0.575, 0.005, 1, 0.7, 1);
  gola.rotation.x = Math.PI / 2;
  torso.add(gola);
  if (o.jaleco) {
    // jaleco aberto na frente: aba longa, lapelas, bolsos, crachá e estetoscópio
    const branco = tecido(o.jalecoCor ?? 0xf7f7f5, 0.55);
    // aba e corpo abertos na frente (ângulo 0 = frente em Lathe/Cylinder)
    const aba = malha(new THREE.CylinderGeometry(0.205, 0.245, 0.46, 36, 1, true, 0.42, Math.PI * 2 - 0.84), branco, 0, -0.13, 0, 1, 1, 0.78);
    (aba.material as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide;
    frame.add(aba);
    const perfil = ([[0.163, -0.07], [0.159, 0.12], [0.169, 0.27], [0.184, 0.32], [0.195, 0.46], [0.185, 0.51], [0.146, 0.556]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y));
    const corpo = malha(new THREE.LatheGeometry(perfil, 40, 0.32, Math.PI * 2 - 0.64), branco, 0, 0, 0, 1, 1, PROF + 0.03);
    (corpo.material as THREE.MeshPhysicalMaterial).side = THREE.DoubleSide;
    torso.add(corpo);
    for (const s of [-1, 1]) {
      const lapela = malha(new THREE.BoxGeometry(0.055, 0.2, 0.012), branco, s * 0.065, 0.46, 0.133);
      lapela.rotation.z = s * 0.32;
      torso.add(lapela);
      torso.add(malha(new THREE.BoxGeometry(0.075, 0.07, 0.01), branco, s * 0.095, 0.08, 0.125));
    }
    torso.add(malha(new THREE.BoxGeometry(0.05, 0.03, 0.006), liso(0x2563eb, 0.4), -0.1, 0.4, 0.132)); // crachá
    const corEsteto = o.esteto ?? 0x263238;
    const esteto = malha(new THREE.TorusGeometry(0.085, 0.0075, 8, 28, Math.PI), liso(corEsteto, 0.3), 0, 0.53, 0.04);
    esteto.rotation.set(Math.PI / 2 + 0.5, 0, Math.PI);
    torso.add(esteto);
    torso.add(malha(cap(0.005, 0.18), liso(corEsteto, 0.3), 0.035, 0.42, 0.122));
    torso.add(malha(new THREE.CylinderGeometry(0.019, 0.019, 0.012, 18), liso(0xc9ced2, 0.18, 0.9), 0.035, 0.32, 0.124).rotateX(Math.PI / 2));
  }

  /* ---------- cabeça ---------- */
  const head = new THREE.Group();
  head.position.y = 0.55;
  torso.add(head);
  head.add(tag('cabeca', malha(new THREE.CylinderGeometry(0.045, 0.054, 0.1, 18), mPele, 0, 0.03, 0)));
  // cabeça em forma de ovo (afina no queixo), sem emendas
  head.add(tag('cabeca', malha(torno([[0, 0.088], [0.035, 0.09], [0.07, 0.108], [0.094, 0.14], [0.109, 0.18], [0.115, 0.215], [0.112, 0.255], [0.098, 0.295], [0.068, 0.325], [0, 0.338]], 36), mPele, 0, 0, 0.005, 1, 1, 0.94)));
  for (const s of [-1, 1]) {
    const orelha = tag('cabeca', malha(esf(0.03, 14, 10), mPele, s * 0.113, 0.2, -0.005, 0.45, 1, 0.8));
    head.add(orelha);
  }
  const nariz = tag('cabeca', malha(cap(0.015, 0.028), mPele, 0, 0.188, 0.11));
  nariz.rotation.x = -0.4;
  head.add(nariz);
  head.add(malha(esf(0.015, 12, 8), mPele, 0, 0.172, 0.117, 1.25, 0.8, 0.9)); // ponta do nariz
  // olhos: branco + íris + pupila + brilho; pálpebra superior (a escala vertical do branco fecha o olho)
  const olhos: THREE.Mesh[] = [];
  const corIris = feminino ? 0x5b3a1e : 0x3d2a17;
  for (const s of [-1, 1]) {
    const branco = malha(esf(0.0175, 20, 14), liso(0xf1ede6, 0.22), s * 0.041, 0.214, 0.099, 1.15, 0.72, 0.6);
    const iris = malha(esf(0.0092, 18, 12), new THREE.MeshPhysicalMaterial({ color: corIris, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 }), 0, 0, 0.0142, 0.87, 1.3, 0.5);
    iris.add(malha(esf(0.0042, 12, 8), liso(0x0b0b0e, 0.1), 0, 0, 0.004, 1, 1, 0.6));
    const brilho = new THREE.Mesh(esf(0.0013, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    brilho.position.set(0.003, 0.003, 0.008);
    iris.add(brilho);
    branco.add(iris);
    head.add(branco);
    olhos.push(branco);
    const palpebra = malha(new THREE.SphereGeometry(0.019, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.36), mPele, s * 0.041, 0.217, 0.098, 1.2, 0.8, 0.64);
    palpebra.rotation.x = 0.35;
    head.add(palpebra);
    const sobr = malha(cap(0.0038, 0.036), mCabelo, s * 0.044, 0.243, 0.104);
    sobr.rotation.z = Math.PI / 2 - s * 0.08;
    head.add(sobr);
  }
  // boca: lábios superior e inferior (a dor abre a boca pela escala vertical)
  const labio = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(o.pele).lerp(new THREE.Color(0xb5525a), 0.55), roughness: 0.38, clearcoat: 0.3 });
  const boca = malha(cap(0.0072, 0.036), labio, 0, 0.142, 0.094);
  boca.rotation.z = Math.PI / 2;
  head.add(boca);
  const inf = malha(cap(0.0065, 0.026), labio, 0, 0.133, 0.09);
  inf.rotation.z = Math.PI / 2;
  head.add(inf);
  // cabelo: calota, volume no topo e franja; longo: massa de trás e mechas laterais
  const calota = malha(new THREE.SphereGeometry(0.133, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), mCabelo, 0, 0.222, -0.012, 0.95, 1.1, 1.04);
  calota.rotation.x = -0.42;
  head.add(calota);
  head.add(malha(esf(0.09, 20, 14), mCabelo, 0.012, 0.322, -0.01, 1.22, 0.55, 1.15));
  const franja = malha(cap(0.024, 0.1), mCabelo, -0.012, 0.298, 0.088);
  franja.rotation.set(0.35, 0, Math.PI / 2 + 0.22);
  head.add(franja);
  if (feminino) {
    head.add(malha(cap(0.1, 0.16), mCabelo, 0, 0.12, -0.072, 1.08, 1, 0.48));
    for (const s of [-1, 1]) head.add(malha(cap(0.035, 0.16), mCabelo, s * 0.1, 0.15, 0.0, 1, 1, 0.9));
  }

  /* ---------- braços com mãos ---------- */
  const braco = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.27, 0.5, 0);
    const manga = o.jaleco ? tecido(o.jalecoCor ?? 0xf7f7f5, 0.55) : mTronco;
    g.add(tag('mmss', malha(cap(0.058, 0.2), manga, 0, -0.15, 0)));
    g.add(tag('mmss', malha(esf(0.047), o.jaleco ? manga : mPele, 0, -0.33, 0)));
    g.add(tag('mmss', malha(cap(0.045, 0.15), o.jaleco ? manga : mPele, 0, -0.44, 0.005)));
    if (o.jaleco) g.add(malha(new THREE.CylinderGeometry(0.049, 0.049, 0.03, 18), manga, 0, -0.505, 0.005)); // punho
    // mão: palma, dedos juntos e polegar
    const mao = new THREE.Group();
    mao.position.set(0, -0.565, 0.01);
    mao.add(tag('mmss', malha(cap(0.034, 0.035), mPele, 0, 0, 0, 1.1, 1, 0.62)));
    mao.add(tag('mmss', malha(cap(0.028, 0.04), mPele, 0, -0.055, 0.004, 1.15, 1, 0.55)));
    const pol = tag('mmss', malha(cap(0.012, 0.03), mPele, -side * 0.036, -0.01, 0.012));
    pol.rotation.z = side * 0.5;
    mao.add(pol);
    g.add(mao);
    torso.add(g);
    return g;
  };

  /* ---------- pernas com sapatos ---------- */
  const perna = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.06, 0);
    hip.add(tag('mmii', malha(cap(0.08, 0.26), mCalca, 0, -0.21, 0)));
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    knee.add(tag('mmii', malha(esf(0.06), mCalca, 0, 0, 0)));
    knee.add(tag('mmii', malha(cap(0.058, 0.27), mCalca, 0, -0.2, 0)));
    const sapato = liso(o.sapato, 0.4);
    const pe = new THREE.Mesh(cap(0.047, 0.13), sapato);
    pe.rotation.x = Math.PI / 2;
    pe.position.set(0, -0.415, 0.045);
    pe.scale.set(1.1, 1, 0.78);
    pe.castShadow = true;
    knee.add(tag('mmii', pe));
    const sola = malha(new THREE.BoxGeometry(0.1, 0.018, 0.22), liso(0x2b2b2b, 0.8), 0, -0.452, 0.045);
    knee.add(sola);
    hip.add(knee);
    frame.add(hip);
    return { hip, knee };
  };
  const l = perna(1);
  const r = perna(-1);
  return { root, frame, torso, chest, head, armL: braco(1), armR: braco(-1), hipL: l.hip, hipR: r.hip, kneeL: l.knee, kneeR: r.knee, parts, boca, olhos };
}
