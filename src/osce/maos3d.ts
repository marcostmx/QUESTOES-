/*
 * Mãos e braços do examinador nas manobras: mão adulta com falanges articuladas, unhas,
 * eminências tenar/hipotenar e antebraço saindo da manga do jaleco (ligado ao ombro por IK de dois ossos).
 * Cada técnica tem a sua pose: mão espalmada (palpação, frêmito), polpas digitais (pulso, Blumberg),
 * percussão dígito-digital (plexímetro + plexor), estetoscópio entre indicador e médio e empunhadura de instrumento.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Estilo, Ferramenta } from './exame3d';
import { MembroReal } from './maosReais';

export type Pose = 'espalmada' | 'pontas' | 'plexi' | 'plexor' | 'pinca' | 'empunhar';
export type Lado = 'D' | 'E';

const UP = new THREE.Vector3(0, 1, 0);

let mats: { pele: THREE.Material; unha: THREE.Material; jaleco: THREE.Material; punho: THREE.Material } | null = null;
function materiais() {
  return (mats ??= {
    pele: new THREE.MeshPhysicalMaterial({ color: 0xe3b18f, roughness: 0.6, sheen: 0.45, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xff9f85) }),
    unha: new THREE.MeshPhysicalMaterial({ color: 0xeebfae, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3 }),
    jaleco: new THREE.MeshStandardMaterial({ color: 0xe4e7e3, roughness: 0.78 }),
    punho: new THREE.MeshStandardMaterial({ color: 0xc9cdc8, roughness: 0.85 }),
  });
}

/* ---------- mão ---------- */
interface Dedo { juntas: THREE.Group[]; ponta: THREE.Object3D; meio: THREE.Object3D; prox: THREE.Object3D }

/** Dedo como cadeia de 3 falanges (cápsulas que se sobrepõem nas articulações). Flexão = rotação −x. */
function dedo(pai: THREE.Object3D, base: [number, number, number], comp: [number, number, number], r: number, abd: number): Dedo {
  const m = materiais();
  const raiz = new THREE.Group();
  raiz.position.set(...base);
  raiz.rotation.z = abd;
  pai.add(raiz);
  const juntas: THREE.Group[] = [];
  let p: THREE.Object3D = raiz;
  comp.forEach((L, i) => {
    const j = new THREE.Group();
    if (i > 0) j.position.y = comp[i - 1];
    p.add(j);
    juntas.push(j);
    const ri = r * (1 - i * 0.08);
    const seg = new THREE.Mesh(new THREE.CapsuleGeometry(ri, L, 4, 12), m.pele);
    seg.position.y = L / 2;
    seg.scale.z = 0.85; // dedos levemente achatados no sentido dorso-palmar
    j.add(seg);
    p = j;
  });
  const rd = r * 0.84;
  const unha = new THREE.Mesh(new RoundedBoxGeometry(rd * 1.3, comp[2] * 0.55, 0.0022, 2, 0.001), m.unha);
  unha.position.set(0, comp[2] * 0.72, rd * 0.8);
  unha.rotation.x = -0.08;
  juntas[2].add(unha);
  const ponta = new THREE.Object3D();
  ponta.position.set(0, comp[2] * 0.9, -rd * 0.7); // polpa digital
  juntas[2].add(ponta);
  const meio = new THREE.Object3D();
  meio.position.set(0, comp[1] * 0.5, -r * 0.82);
  juntas[1].add(meio);
  const prox = new THREE.Object3D();
  prox.position.set(0, comp[0] * 0.5, -r * 0.85);
  juntas[0].add(prox);
  return { juntas, ponta, meio, prox };
}

/** Palma com afilamento no punho e dorso levemente convexo. */
function palma() {
  const g = new RoundedBoxGeometry(0.084, 0.094, 0.026, 5, 0.0125);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const k = (y + 0.047) / 0.094; // 0 no punho, 1 nos nós dos dedos
    pos.setX(i, x * (0.8 + 0.2 * k));
    if (z > 0) pos.setZ(i, z + 0.004 * (1 - (x / 0.042) ** 2));
  }
  g.computeVertexNormals();
  return g;
}

/** Ângulos [MCF, IFP, IFD] por dedo (indicador, médio, anelar, mínimo) e do polegar, em rad (positivo = flexão). */
const POSES: Record<Pose, { dedos: [number, number, number][]; polegar: [number, number, number]; abd: number }> = {
  espalmada: { dedos: [[0.06, 0.08, 0.04], [0.05, 0.07, 0.04], [0.06, 0.08, 0.04], [0.08, 0.1, 0.05]], polegar: [0.05, 0.1, 0.1], abd: 0.55 },
  pontas: { dedos: [[0.16, 0.26, 0.12], [0.14, 0.28, 0.12], [0.18, 0.28, 0.12], [0.4, 0.6, 0.3]], polegar: [0.25, 0.25, 0.15], abd: 0.65 },
  plexi: { dedos: [[-0.22, 0.25, 0.12], [-0.02, 0.0, -0.05], [-0.22, 0.25, 0.12], [-0.15, 0.3, 0.15]], polegar: [0.0, 0.1, 0.1], abd: 0.9 },
  plexor: { dedos: [[0.95, 1.15, 0.55], [0.35, 0.95, 0.3], [1.05, 1.25, 0.6], [1.2, 1.3, 0.7]], polegar: [0.4, 0.45, 0.3], abd: 0.7 },
  pinca: { dedos: [[0.12, 0.16, 0.08], [0.1, 0.16, 0.08], [0.95, 1.15, 0.6], [1.15, 1.25, 0.7]], polegar: [0.35, 0.25, 0.15], abd: 0.85 },
  empunhar: { dedos: [[1.3, 1.45, 0.75], [1.3, 1.5, 0.8], [1.3, 1.5, 0.8], [1.35, 1.5, 0.8]], polegar: [0.7, 0.5, 0.35], abd: 1.0 },
};

export class Mao {
  readonly root = new THREE.Group();
  private malha = new THREE.Group();
  private dedos: Dedo[] = [];
  private polegar: Dedo;
  private polegarRaiz: THREE.Group;
  private palmaPt = new THREE.Object3D();
  /** ponto do punho (onde chega o antebraço), no referencial da mão */
  readonly punho = new THREE.Object3D();
  pose: Pose = 'espalmada';
  /** braço e mão do modelo realista (quando carregado, a mão desenhada some e os contatos vêm dele) */
  real: MembroReal | null = null;

  constructor(readonly lado: Lado) {
    const m = materiais();
    this.root.add(this.malha);
    if (lado === 'E') this.malha.scale.x = -1; // espelho: polegar do outro lado
    const pm = new THREE.Mesh(palma(), m.pele);
    this.malha.add(pm);
    // eminências tenar (polegar, −x na mão direita) e hipotenar
    const tenar = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m.pele);
    tenar.scale.set(0.02, 0.033, 0.012);
    tenar.position.set(-0.024, -0.014, -0.009);
    tenar.rotation.z = 0.35;
    this.malha.add(tenar);
    const hipo = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), m.pele);
    hipo.scale.set(0.015, 0.032, 0.01);
    hipo.position.set(0.027, -0.012, -0.008);
    this.malha.add(hipo);
    // punho: transição para o antebraço
    const pu = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), m.pele);
    pu.scale.set(0.03, 0.022, 0.019);
    pu.position.set(0, -0.05, 0.001);
    this.malha.add(pu);
    this.punho.position.set(0, -0.058, 0.002);
    this.malha.add(this.punho);
    this.palmaPt.position.set(0, 0.008, -0.014);
    this.malha.add(this.palmaPt);
    const bases: [number, number, number][] = [[-0.028, 0.045, 0.0], [-0.0095, 0.048, 0.0], [0.0095, 0.046, 0.0], [0.027, 0.04, 0.0]];
    const comps: [number, number, number][] = [[0.04, 0.024, 0.019], [0.045, 0.028, 0.02], [0.042, 0.026, 0.019], [0.033, 0.019, 0.017]];
    const raios = [0.0101, 0.0105, 0.0099, 0.0088];
    const abd = [0.07, 0.0, -0.05, -0.12];
    for (let i = 0; i < 4; i++) this.dedos.push(dedo(this.malha, bases[i], comps[i], raios[i], abd[i]));
    this.polegarRaiz = new THREE.Group();
    this.polegarRaiz.position.set(-0.03, -0.024, -0.006);
    this.malha.add(this.polegarRaiz);
    this.polegar = dedo(this.polegarRaiz, [0, 0, 0], [0.04, 0.031, 0.026], 0.0112, 0);
    this.root.traverse(o => o instanceof THREE.Mesh && (o.castShadow = true));
    this.posar('espalmada');
  }

  anexar(r: MembroReal) {
    this.real = r;
    this.malha.traverse(o => (o as THREE.Mesh).isMesh && (o.visible = false));
    r.posar(POSES[this.pose]);
  }

  posar(p: Pose) {
    this.pose = p;
    const P = POSES[p];
    this.real?.posar(P);
    this.dedos.forEach((d, i) => d.juntas.forEach((j, k) => (j.rotation.x = -P.dedos[i][k])));
    // polegar: abdução (afasta da palma) e rotação para a face palmar
    this.polegarRaiz.rotation.set(-0.35 - P.abd * 0.35, 0.5, P.abd, 'ZYX');
    this.polegar.juntas.forEach((j, k) => (j.rotation.x = -P.polegar[k]));
  }

  /** Ponto de contato da pose, no referencial da mão (root). */
  contato(qual: 'palma' | 'pontas' | 'medio-meio' | 'medio-ponta' | 'pinca' | 'empunhadura' | 'ulnar'): THREE.Vector3 {
    if (this.real) return this.real.contato(qual);
    const salvaP = this.root.position.clone();
    const salvaQ = this.root.quaternion.clone();
    const pai = this.root.parent;
    pai?.remove(this.root);
    this.root.position.set(0, 0, 0);
    this.root.quaternion.identity();
    this.root.updateMatrixWorld(true);
    const w = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
    const [ind, med, ane] = this.dedos;
    let v: THREE.Vector3;
    switch (qual) {
      case 'palma': v = w(this.palmaPt); break;
      case 'pontas': v = w(ind.ponta).add(w(med.ponta)).add(w(ane.ponta)).multiplyScalar(1 / 3); break;
      case 'medio-meio': v = w(med.meio); break;
      case 'medio-ponta': v = w(med.ponta); break;
      case 'pinca': v = w(ind.prox).add(w(med.prox)).multiplyScalar(0.5); break;
      case 'empunhadura': v = w(this.palmaPt).add(w(med.meio)).multiplyScalar(0.5).add(new THREE.Vector3(0, 0.012, 0)); break;
      case 'ulnar': v = w(this.dedos[3].prox).add(new THREE.Vector3(this.lado === 'D' ? 0.012 : -0.012, -0.012, 0)); break;
    }
    pai?.add(this.root);
    this.root.position.copy(salvaP);
    this.root.quaternion.copy(salvaQ);
    return v;
  }
}

/* ---------- braço ---------- */
const L_BRACO = 0.31;
const L_ANTE = 0.28;

function cilindroEntre(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  const d = b.clone().sub(a);
  const len = d.length();
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(UP, d.multiplyScalar(1 / Math.max(len, 1e-6)));
  m.scale.set(1, Math.max(len, 1e-4), 1);
}

export class Braco {
  readonly root = new THREE.Group();
  private braco: THREE.Mesh;
  private ante: THREE.Mesh;
  private pele: THREE.Mesh;
  private punho: THREE.Mesh;
  private cotovelo: THREE.Mesh;
  private ombro: THREE.Mesh;

  constructor(readonly lado: Lado) {
    const m = materiais();
    this.braco = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.054, 1, 18), m.jaleco);
    this.ante = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1, 18), m.jaleco);
    this.pele = new THREE.Mesh(new THREE.CylinderGeometry(0.0245, 0.031, 1, 14), m.pele);
    // barra da manga: anel escuro que marca a abertura (sem ele a ponta da manga parece uma bola branca)
    this.punho = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 8, 20), m.punho);
    this.cotovelo = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), m.jaleco);
    this.ombro = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), m.jaleco);
    for (const x of [this.braco, this.ante, this.pele, this.punho, this.cotovelo, this.ombro]) {
      x.castShadow = true;
      this.root.add(x);
    }
  }

  /** IK de dois ossos: ombro → cotovelo → punho, cotovelo caindo para baixo e para fora. */
  ajustar(ombro: THREE.Vector3, punho: THREE.Vector3, fora: THREE.Vector3) {
    const S = ombro.clone();
    const W = punho;
    const max = L_BRACO + L_ANTE - 0.015;
    let d = S.distanceTo(W);
    if (d > max) {
      // o examinador se inclina: o ombro chega mais perto
      S.sub(W).setLength(max).add(W);
      d = max;
    }
    const dir = W.clone().sub(S).normalize();
    const a = (L_BRACO * L_BRACO - L_ANTE * L_ANTE + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L_BRACO * L_BRACO - a * a));
    const polo = new THREE.Vector3(0, -1, 0).addScaledVector(fora, 0.7);
    polo.addScaledVector(dir, -polo.dot(dir));
    if (polo.lengthSq() < 1e-6) polo.set(0, -1, 0);
    polo.normalize();
    const E = S.clone().addScaledVector(dir, a).addScaledVector(polo, h);
    cilindroEntre(this.braco, S, E);
    const manga = E.clone().lerp(W, 0.74);
    cilindroEntre(this.ante, E, manga);
    this.punho.position.copy(manga);
    this.punho.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), W.clone().sub(E).normalize());
    cilindroEntre(this.pele, E.clone().lerp(W, 0.55), W);
    this.cotovelo.position.copy(E);
    this.ombro.position.copy(S);
  }
}

/* ---------- orientação ---------- */
const _m1 = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();

/** Rotação que leva os eixos locais (a, b) às direções do mundo (A, B) (b e B são ortogonalizados). */
export function rotacaoDe(a: THREE.Vector3, b: THREE.Vector3, A: THREE.Vector3, B: THREE.Vector3): THREE.Quaternion {
  const a1 = a.clone().normalize();
  const b1 = b.clone().addScaledVector(a1, -b.dot(a1)).normalize();
  const A1 = A.clone().normalize();
  const B1 = B.clone().addScaledVector(A1, -B.dot(A1));
  if (B1.lengthSq() < 1e-8) B1.copy(Math.abs(A1.y) < 0.9 ? UP : new THREE.Vector3(1, 0, 0)).addScaledVector(A1, -(Math.abs(A1.y) < 0.9 ? A1.y : A1.x));
  B1.normalize();
  _m1.makeBasis(a1, b1, a1.clone().cross(b1));
  _m2.makeBasis(A1, B1, A1.clone().cross(B1));
  return new THREE.Quaternion().setFromRotationMatrix(_m2.multiply(_m1.transpose()));
}

/** Coloca a mão: o ponto local `c` vai para `P`, o eixo local `a` aponta para `A` e `b` para `B`. */
export function colocar(m: Mao, c: THREE.Vector3, P: THREE.Vector3, a: THREE.Vector3, A: THREE.Vector3, b: THREE.Vector3, B: THREE.Vector3) {
  m.root.quaternion.copy(rotacaoDe(a, b, A, B));
  m.root.position.copy(P).sub(c.clone().applyQuaternion(m.root.quaternion));
}

/** Gira a mão em torno de um ponto do mundo (ex.: flexão do punho na percussão). */
export function girarEmTorno(o: THREE.Object3D, pivo: THREE.Vector3, eixo: THREE.Vector3, ang: number) {
  const q = new THREE.Quaternion().setFromAxisAngle(eixo.clone().normalize(), ang);
  o.position.sub(pivo).applyQuaternion(q).add(pivo);
  o.quaternion.premultiply(q);
}

/* ---------- o examinador em cena: escolhe a técnica e posiciona mãos, braços e instrumento ---------- */

type Tecnica = 'espalmada' | 'pontas' | 'percussao' | 'punho' | 'expansibilidade' | 'esteto' | 'instrumento' | 'nenhuma';

/** Pontos em que se palpa com as polpas digitais (pulsos, linfonodos, ictus), não com a mão espalmada. */
const POLPAS = new Set(['punho-d', 'carotida', 'pescoco', 'orelha', 'mitral', 'tricuspide', 'canela-d', 'olhos', 'face']);

export function tecnicaDe(id: string, f: Ferramenta, estilo: Estilo, ancora: string | null): Tecnica {
  if (f === 'olhar' || f === 'manguito') return 'nenhuma';
  if (f === 'esteto') return 'esteto';
  if (f !== 'mao') return 'instrumento';
  if (/giordano/.test(id)) return 'punho';
  if (estilo === 'percutir') return 'percussao';
  if (estilo === 'descomprimir') return 'pontas';
  if (/expans/.test(id)) return 'expansibilidade';
  return ancora && POLPAS.has(ancora) ? 'pontas' : 'espalmada';
}

const proj = (v: THREE.Vector3, n: THREE.Vector3) => v.clone().addScaledVector(n, -v.dot(n));

export interface Quadro { h: THREE.Vector3; direita: THREE.Vector3; ombroD: THREE.Vector3; ombroE: THREE.Vector3; cabeca: THREE.Vector3 }

/** Onde fica o examinador para examinar o ponto P (de frente para a superfície; com o paciente deitado, do lado em que o aluno está). */
export function quadroDe(P: THREE.Vector3, n: THREE.Vector3, aluno: THREE.Vector3): Quadro {
  let h = new THREE.Vector3(n.x, 0, n.z);
  if (h.length() < 0.45) h = new THREE.Vector3(aluno.x - P.x, 0, aluno.z - P.z);
  if (h.lengthSq() < 1e-6) h.set(0, 0, 1);
  h.normalize();
  const direita = new THREE.Vector3().crossVectors(h.clone().negate(), UP).normalize();
  const y = Math.min(1.4, P.y + 0.3);
  const peito = P.clone().addScaledVector(h, 0.38).setY(y);
  return {
    h,
    direita,
    ombroD: peito.clone().addScaledVector(direita, 0.21),
    ombroE: peito.clone().addScaledVector(direita, -0.21),
    // olhos acima das mãos: paciente deitado → um pouco à frente da linha dos ombros (debruçado; ombros e
    // braço de cima ficam fora do quadro); superfície vertical (dorso, tórax sentado) → bem acima da linha dos ombros
    cabeca: Math.abs(n.y) < 0.6 ? P.clone().addScaledVector(h, 0.4).setY(y + 0.4) : P.clone().addScaledVector(h, 0.36).setY(y + 0.3),
  };
}

export class Examinador {
  readonly grupo = new THREE.Group();
  private mD = new Mao('D');
  private mE = new Mao('E');
  private bD = new Braco('D');
  private bE = new Braco('E');
  private tubo: THREE.Mesh | null = null;
  private tuboIdx = -1;
  private tec: Tecnica = 'nenhuma';
  private ferr: THREE.Group | null = null;
  private f: Ferramenta = 'mao';
  private id = '';
  private ant: THREE.Vector3 | null = null;

  constructor() {
    this.grupo.add(this.mD.root, this.mE.root, this.bD.root, this.bE.root);
    this.ocultar();
  }

  get ativo() { return this.tec !== 'nenhuma'; }

  /** Troca mãos e braços desenhados pelos do modelo realista do aluno (MakeHuman, CC0), quando carregarem. */
  usarReais(vivo: () => boolean = () => true) {
    for (const m of [this.mD, this.mE])
      void MembroReal.criar(m.lado, m.punho.position.clone())
        .then(r => {
          if (!vivo()) return;
          this.grupo.add(r.raiz);
          m.anexar(r);
        })
        .catch(() => {});
  }

  /**
   * Câmera do close: nos olhos do examinador, olhando as mãos no ponto examinado.
   */
  camera(P: THREE.Vector3, n: THREE.Vector3, aluno: THREE.Vector3): THREE.Vector3 {
    // visão dos olhos do examinador, atrás das próprias mãos (o ângulo que fica mais natural)
    return quadroDe(P, n, aluno).cabeca;
  }

  iniciar(id: string, f: Ferramenta, estilo: Estilo, ancora: string | null, ferr: THREE.Group | null) {
    this.ocultar();
    this.id = id;
    this.f = f;
    this.ferr = ferr;
    this.tec = tecnicaDe(id, f, estilo, ancora);
    if (this.tec === 'nenhuma') return;
    const duas = this.tec === 'percussao' || this.tec === 'expansibilidade';
    this.mD.root.visible = this.bD.root.visible = true;
    this.mE.root.visible = this.bE.root.visible = duas;
    const poseD: Record<Exclude<Tecnica, 'nenhuma'>, Pose> = {
      espalmada: 'espalmada', pontas: 'pontas', percussao: 'plexor', punho: 'empunhar', expansibilidade: 'espalmada', esteto: 'pinca', instrumento: 'empunhar',
    };
    this.mD.posar(poseD[this.tec]);
    this.mE.posar(this.tec === 'percussao' ? 'plexi' : 'espalmada');
  }

  ocultar() {
    for (const o of [this.mD.root, this.mE.root, this.bD.root, this.bE.root]) o.visible = false;
    for (const m of [this.mD, this.mE]) if (m.real) m.real.raiz.visible = false;
    if (this.tubo) {
      this.grupo.remove(this.tubo);
      this.tubo.geometry.dispose();
      this.tubo = null;
    }
    this.tuboIdx = -1;
    this.tec = 'nenhuma';
    this.ant = null;
  }

  /**
   * Posiciona tudo no ponto atual. `tau` = segundos desde que chegou ao ponto; `estilo` dá o movimento.
   * `pontos2` = segundo ponto (expansibilidade: uma mão em cada base).
   */
  atualizar(P0: THREE.Vector3, n: THREE.Vector3, idx: number, tau: number, estilo: Estilo, aluno: THREE.Vector3, t: number, dor: () => void, outro?: { pos: THREE.Vector3; n: THREE.Vector3 }) {
    if (this.tec === 'nenhuma') return;
    // troca de ponto: a mão levanta e pousa no ponto seguinte
    let P = P0.clone();
    const T = 0.28;
    if (this.ant && tau < T && this.ant.distanceTo(P0) > 0.01) {
      const k = tau / T;
      const s = k * k * (3 - 2 * k);
      P = this.ant.clone().lerp(P0, s).addScaledVector(n, 0.035 * Math.sin(Math.PI * k));
    } else if (tau >= T) this.ant = P0.clone();
    if (!this.ant) this.ant = P0.clone();

    const q = quadroDe(P0, n, aluno);
    const fUp = proj(UP, n);
    const fAlc = proj(P0.clone().sub(q.ombroD), n);
    const vertical = Math.abs(n.y) < 0.6;
    // parede (tórax, dorso): dedos para cima, levemente na direção do alcance; maca (abdome deitado): na direção do alcance
    const dirDedos = (vertical ? fUp.multiplyScalar(0.8).addScaledVector(fAlc.normalize(), 0.35) : fAlc).normalize();
    const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0);
    const lat = proj(q.direita, n).normalize();

    switch (this.tec) {
      case 'espalmada': {
        // palpação: a mão apoia, aprofunda um pouco e desliza; no frêmito fica parada sentindo a vibração
        const parado = /ftv|fremito|ictus|paraesternal/.test(this.id);
        const press = parado ? 0.0 : 0.004 * (0.5 + 0.5 * Math.cos(tau * 3));
        const desl = parado ? 0 : 0.006 * Math.sin(tau * 2.2);
        colocar(this.mD, this.mD.contato('palma'), P.clone().addScaledVector(n, -0.002 + press).addScaledVector(lat, desl), Z, n, Y, dirDedos);
        break;
      }
      case 'pontas': {
        let lift = 0;
        if (estilo === 'descomprimir') {
          // compressão lenta e profunda; descompressão brusca
          lift = tau < 1.5 ? 0.012 * (1 - Math.min(1, tau / 1.3)) - 0.004 : Math.min(0.13, (tau - 1.5) * 1.1);
          if (tau >= 1.5) dor();
        }
        const dorso = n.clone().multiplyScalar(0.99).addScaledVector(dirDedos, 0.12).normalize();
        colocar(this.mD, this.mD.contato('pontas'), P.clone().addScaledVector(n, lift), Z, dorso, Y, dirDedos);
        break;
      }
      case 'percussao': {
        // plexímetro: falange média do dedo médio esquerdo apoiada (paralela aos espaços intercostais), o resto da mão levantado
        const fE = lat.clone();
        const dorsoE = n.clone().multiplyScalar(Math.cos(0.22)).addScaledVector(fE, Math.sin(0.22));
        colocar(this.mE, this.mE.contato('medio-meio'), P, Z, dorsoE, Y, fE);
        // plexor: a ponta do médio direito bate na falange do plexímetro, movimento só do punho
        // mão direita por cima e pela direita (dorso para o examinador, dedos para baixo e para a esquerda);
        // o médio fletido cai perpendicular sobre a falange do plexímetro
        const fD = vertical ? UP.clone().multiplyScalar(-0.85).addScaledVector(lat, -0.5) : proj(P0.clone().sub(q.ombroD), n);
        fD.copy(proj(fD, n).normalize());
        colocar(this.mD, this.mD.contato('medio-ponta'), P.clone().addScaledVector(n, 0.017), Z, n, Y, fD);
        const golpe = Math.pow(Math.abs(Math.sin(tau * 5.5)), 0.7);
        this.flexaoPunho(this.mD, n, 0.3 * golpe);
        break;
      }
      case 'punho': {
        // punho-percussão (Giordano): face ulnar da mão fechada
        const lift = 0.06 * Math.abs(Math.sin(tau * 4.5));
        colocar(this.mD, this.mD.contato('ulnar'), P.clone().addScaledVector(n, 0.006 + lift), X, n.clone().negate(), Y, fUp.lengthSq() > 0.01 ? fUp : dirDedos);
        break;
      }
      case 'expansibilidade': {
        // uma mão em cada base, polegares junto à coluna; afastam-se com a inspiração
        const B = outro ?? { pos: P0, n };
        const resp = 0.008 * (0.5 + 0.5 * Math.sin(t * 1.6));
        const meio = P0.clone().lerp(B.pos, 0.5);
        for (const [m, pt] of [[this.mD, P0], [this.mE, B.pos]] as const) {
          const fora = proj(pt.clone().sub(meio), n);
          if (fora.lengthSq() < 1e-6) fora.copy(lat);
          fora.normalize();
          const dedos = fora.clone().multiplyScalar(0.55).addScaledVector(proj(UP, n).normalize(), 0.85).normalize();
          colocar(m, m.contato('palma'), pt.clone().addScaledVector(fora, resp).addScaledVector(n, -0.002), Z, n, Y, dedos);
        }
        break;
      }
      case 'esteto': {
        // diafragma no ponto, haste para o punho, indicador e médio por cima
        if (this.ferr) {
          this.ferr.quaternion.copy(rotacaoDe(Z, Y, n, dirDedos.clone().negate()));
          this.ferr.position.copy(P).addScaledVector(n, 0.004);
        }
        colocar(this.mD, this.mD.contato('pinca'), P.clone().addScaledVector(n, 0.019), Z, n, Y, dirDedos);
        if (idx !== this.tuboIdx && this.ferr) this.refazTubo(q, idx);
        break;
      }
      case 'instrumento': {
        if (!this.ferr) break;
        const longe = this.f === 'martelo';
        // martelo inclinado (~45°) em relação à pele; diapasão, lanterna e abaixador perpendiculares
        // lanterna entra pelo lado (temporal), não de frente para o olho
        const eixo = longe
          ? n.clone().add(proj(q.ombroD.clone().sub(P0), n).normalize().multiplyScalar(0.9)).normalize()
          : this.f === 'lanterna' ? n.clone().addScaledVector(lat, 1.1).normalize() : n.clone();
        const pega = { martelo: 0.2, diapasao: 0.03, lanterna: 0.11, abaixador: 0.13 }[this.f as 'martelo'] ?? 0.1;
        let off = longe ? 0.012 : this.f === 'lanterna' ? 0.06 : 0.004;
        let lateral = 0;
        if (estilo === 'varrer') lateral = 0.16 * Math.max(0, 1 - tau / 0.9);
        if (estilo === 'vibrar') off += 0.002 * Math.sin(tau * 90);
        const ponta = P.clone().addScaledVector(n, off).addScaledVector(lat, lateral);
        const sec = proj(UP, eixo).lengthSq() > 0.01 ? proj(UP, eixo).normalize() : lat;
        this.ferr.quaternion.copy(rotacaoDe(Z, Y, eixo, sec));
        this.ferr.position.copy(ponta);
        const grip = ponta.clone().addScaledVector(eixo, pega * 1.15);
        const alcance = grip.clone().sub(q.ombroD);
        colocar(this.mD, this.mD.contato('empunhadura'), grip, X, this.f === 'diapasao' ? eixo.clone().negate() : eixo, Y, alcance);
        if (estilo === 'martelar') {
          // o martelo cai pelo movimento do punho, com o pivô na mão
          const ang = 0.9 * Math.max(0, Math.sin(tau * 5));
          const ax = new THREE.Vector3().crossVectors(eixo, n).normalize();
          const teste = ponta.clone().sub(grip).applyAxisAngle(ax, 0.1).add(grip);
          const sinal = teste.clone().sub(P).dot(n) > ponta.clone().sub(P).dot(n) ? 1 : -1;
          girarEmTorno(this.ferr, grip, ax, sinal * ang);
          girarEmTorno(this.mD.root, grip, ax, sinal * ang);
        }
        break;
      }
    }
    // braços até os ombros do examinador
    for (const [m, b, ombro, fora] of [[this.mD, this.bD, q.ombroD, q.direita], [this.mE, this.bE, q.ombroE, q.direita.clone().negate()]] as const) {
      if (m.real) {
        b.root.visible = false;
        m.real.ajustar(ombro, m.root, fora);
      } else if (m.root.visible) {
        m.root.updateMatrixWorld(true);
        b.ajustar(ombro, m.punho.getWorldPosition(new THREE.Vector3()), fora);
      }
    }
  }

  /** Estende o punho (a ponta dos dedos se afasta da pele) pelo ângulo dado. */
  private flexaoPunho(m: Mao, n: THREE.Vector3, ang: number) {
    m.root.updateMatrixWorld(true);
    const pivo = m.punho.getWorldPosition(new THREE.Vector3());
    const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(m.root.quaternion);
    const ponta = m.contato('medio-ponta').applyQuaternion(m.root.quaternion).add(m.root.position);
    const teste = ponta.clone().sub(pivo).applyAxisAngle(ax, 0.1).add(pivo);
    const sinal = teste.dot(n) > ponta.dot(n) ? 1 : -1;
    girarEmTorno(m.root, pivo, ax, sinal * ang);
  }

  /** Tubo do estetoscópio: da haste, por cima do dorso da mão, em direção aos ouvidos do examinador. */
  private refazTubo(q: Quadro, idx: number) {
    this.tuboIdx = idx;
    if (this.tubo) {
      this.grupo.remove(this.tubo);
      this.tubo.geometry.dispose();
    }
    const f = this.ferr!;
    f.updateMatrixWorld(true);
    const haste = new THREE.Vector3(0, 0.048, 0.01).applyMatrix4(f.matrixWorld);
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(f.quaternion);
    const atras = new THREE.Vector3(0, 1, 0).applyQuaternion(f.quaternion);
    const ouvido = q.cabeca.clone().addScaledVector(q.direita, 0.08);
    const p1 = haste.clone().addScaledVector(atras, 0.05).addScaledVector(n, 0.03);
    const p2 = haste.clone().lerp(ouvido, 0.45).add(new THREE.Vector3(0, -0.12, 0));
    const p3 = haste.clone().lerp(ouvido, 0.8).add(new THREE.Vector3(0, -0.06, 0));
    const curva = new THREE.CatmullRomCurve3([haste, p1, p2, p3]);
    this.tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 40, 0.0048, 8), new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.38 }));
    this.tubo.castShadow = true;
    this.grupo.add(this.tubo);
  }
}
