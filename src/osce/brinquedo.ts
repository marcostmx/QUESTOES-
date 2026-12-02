/**
 * Personagem "brinquedo" (estilo original de blocos): cabeça cúbica, corpo em blocos de cantos
 * arredondados, plástico brilhante, rosto desenhado e contorno escuro.
 * Usa as MESMAS medidas, pivôs e regiões do boneco em blocos original, para que as âncoras de exame,
 * as posturas e as animações (marcha, Romberg, respiração, dor, piscar) continuem funcionando.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Regiao } from './maneuvers';
import type { Boneco } from './scene';
import type { Aparencia } from './humano';

const S = 0.88;
const CONTORNO = new THREE.MeshBasicMaterial({ color: 0x1f2430, side: THREE.BackSide });

/** Cor mais viva (plástico de brinquedo). */
export const vivo = (c: number) => new THREE.Color(c).offsetHSL(0, 0.1, 0.02);
const plastico = (c: number, brilho = 0.34) => new THREE.MeshStandardMaterial({ color: vivo(c), roughness: brilho, metalness: 0 });

const geos = new Map<string, THREE.BufferGeometry>();
function bloco(w: number, h: number, d: number) {
  const k = [w, h, d].map(x => x.toFixed(3)).join('x');
  let g = geos.get(k);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 2, Math.min(0.03, Math.min(w, h, d) * 0.28));
    geos.set(k, g);
  }
  return g;
}

/** Bloco com contorno (casca invertida um pouco maior, ignorada no clique). */
function peca(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, contorno = true) {
  const o = new THREE.Mesh(bloco(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  if (contorno) {
    const e = 0.012;
    const c = new THREE.Mesh(o.geometry, CONTORNO);
    c.scale.set(1 + (2 * e) / w, 1 + (2 * e) / h, 1 + (2 * e) / d);
    c.raycast = () => {};
    c.userData.contorno = true;
    o.add(c);
  }
  return o;
}

export function brinquedo(o: Aparencia): Boneco {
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
  const pele = plastico(o.pele, 0.42);
  const tronco = plastico(o.jaleco ? 0xf4f6f8 : o.tronco);
  const calca = plastico(o.calca);
  const cabelo = plastico(o.cabelo, 0.3);
  const sapato = plastico(o.sapato, 0.3);

  /* pelve e tronco */
  frame.add(tag('abdome', peca(0.36, 0.18, 0.2, calca)));
  const torso = new THREE.Group();
  torso.position.y = 0.09;
  frame.add(torso);
  torso.add(tag('abdome', peca(0.36, 0.26, 0.2, tronco, 0, 0.125, 0)));
  const chest = tag('torax', peca(0.4, 0.3, 0.22, tronco, 0, 0.4, 0));
  torso.add(chest);
  if (o.longo && !o.jaleco) for (const s of [-1, 1]) torso.add(tag('torax', peca(0.11, 0.09, 0.05, tronco, s * 0.08, 0.39, 0.125)));
  if (o.jaleco) {
    // jaleco: lapelas coloridas da roupa por baixo, bolso e estetoscópio
    const roupa = plastico(o.tronco);
    for (const s of [-1, 1]) torso.add(peca(0.07, 0.2, 0.012, roupa, s * 0.045, 0.47, 0.112, false));
    torso.add(peca(0.09, 0.07, 0.012, plastico(0xdfe6ec), 0.11, 0.33, 0.112, false));
    const esteto = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.009, 8, 24, Math.PI), plastico(0x263238, 0.28));
    esteto.position.set(0, 0.53, 0.05);
    esteto.rotation.set(Math.PI / 2 + 0.5, 0, Math.PI);
    torso.add(esteto);
    const campana = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.012, 16), new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.2, metalness: 0.85 }));
    campana.rotation.x = Math.PI / 2;
    campana.position.set(0.03, 0.34, 0.118);
    torso.add(campana);
  }

  /* cabeça cúbica com rosto desenhado */
  const head = new THREE.Group();
  head.position.y = 0.55;
  torso.add(head);
  head.add(tag('cabeca', peca(0.12, 0.08, 0.12, pele, 0, 0.03, 0, false)));
  head.add(tag('cabeca', peca(0.3, 0.29, 0.28, pele, 0, 0.215, 0)));
  // cabelo: topo, nuca e franja
  head.add(peca(0.32, 0.07, 0.3, cabelo, 0, 0.37, -0.005));
  head.add(peca(0.32, o.longo ? 0.36 : 0.18, 0.07, cabelo, 0, o.longo ? 0.2 : 0.29, -0.135));
  head.add(peca(0.3, 0.04, 0.05, cabelo, 0, 0.33, 0.13, false));
  if (o.longo) for (const s of [-1, 1]) head.add(peca(0.05, 0.26, 0.2, cabelo, s * 0.16, 0.22, -0.04));
  // olhos: branco + pupila + brilho (a escala vertical do branco fecha o olho)
  const olhos: THREE.Mesh[] = [];
  const branco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });
  const pupila = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.15 });
  for (const s of [-1, 1]) {
    const olho = new THREE.Mesh(bloco(0.062, 0.07, 0.012), branco);
    olho.position.set(s * 0.065, 0.235, 0.141);
    const p = new THREE.Mesh(bloco(0.034, 0.044, 0.008), pupila);
    p.position.set(s * -0.004, -0.004, 0.005);
    const brilho = new THREE.Mesh(new THREE.PlaneGeometry(0.011, 0.011), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    brilho.position.set(0.008, 0.01, 0.0045);
    p.add(brilho);
    olho.add(p);
    head.add(olho);
    olhos.push(olho);
    const sobr = new THREE.Mesh(bloco(0.07, 0.014, 0.01), cabelo);
    sobr.position.set(s * 0.065, 0.288, 0.141);
    sobr.rotation.z = s * -0.12;
    head.add(sobr);
    // bochecha corada
    const boch = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), new THREE.MeshBasicMaterial({ color: 0xff8a8a, transparent: true, opacity: 0.45 }));
    boch.position.set(s * 0.1, 0.165, 0.1405);
    head.add(boch);
  }
  // boca: sorriso (arco); a dor abre a boca (escala vertical)
  const boca = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x8a2f35, roughness: 0.4 }));
  boca.rotation.z = Math.PI;
  boca.position.set(0, 0.16, 0.141);
  head.add(boca);

  /* braços: manga + antebraço + mão */
  const braco = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.27, 0.5, 0);
    g.add(tag('mmss', peca(0.13, 0.36, 0.13, tronco, 0, -0.16, 0)));
    g.add(tag('mmss', peca(0.115, 0.16, 0.115, pele, 0, -0.41, 0)));
    g.add(tag('mmss', peca(0.12, 0.1, 0.1, pele, 0, -0.53, 0.005)));
    torso.add(g);
    return g;
  };

  /* pernas: coxa + perna + sapato */
  const perna = (side: number) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.06, 0);
    hip.add(tag('mmii', peca(0.165, 0.42, 0.17, calca, 0, -0.21, 0)));
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    knee.add(tag('mmii', peca(0.15, 0.38, 0.15, o.jaleco ? calca : pele, 0, -0.19, 0)));
    knee.add(tag('mmii', peca(0.16, 0.075, 0.25, sapato, 0, -0.42, 0.04)));
    hip.add(knee);
    frame.add(hip);
    return { hip, knee };
  };
  const l = perna(1);
  const r = perna(-1);
  return { root, frame, torso, chest, head, armL: braco(1), armR: braco(-1), hipL: l.hip, hipR: r.hip, kneeL: l.knee, kneeR: r.knee, parts, boca, olhos };
}
