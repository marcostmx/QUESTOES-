/*
 * Pessoas realistas (MakeHuman/MPFB2, CC0, montadas com o humanforge e otimizadas em scripts/pessoas-otimizar.ts).
 * Cada .glb traz um esqueleto no padrão Mixamo; aqui as poses e a caminhada são feitas girando os ossos
 * no espaço do corpo (independe dos eixos locais de cada osso), a partir da pose de repouso em "A".
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as clonarEsqueleto } from 'three/examples/jsm/utils/SkeletonUtils.js';

export type NomePessoa = 'aluno' | 'aluna' | 'paciente-m' | 'paciente-f' | 'paciente-m-exposto' | 'paciente-f-exposto' | 'avaliador' | 'recepcionista';
export const PASTA_PESSOAS = '/pessoas/v2/';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<THREE.Group>>();

/** `leve`: versão com ~35% dos triângulos e texturas de 512 px, para quem aparece de longe. */
function carregarModelo(nome: NomePessoa, leve = false) {
  const arq = nome + (leve ? '-leve' : '');
  let p = cache.get(arq);
  if (!p) {
    p = loader.loadAsync(PASTA_PESSOAS + arq + '.glb').then(g => g.scene);
    cache.set(arq, p);
  }
  return p;
}

const ESFERA = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.35);
const SEM_SOMBRA = /^(eyes|eyebrows|eyelashes|teeth|tongue)-/;
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _c = new THREE.Quaternion();

type Osso = 'quadril' | 'coluna' | 'coluna2' | 'pescoco' | 'cabeca' | 'bracoE' | 'bracoD' | 'antebracoE' | 'antebracoD' | 'maoE' | 'maoD' | 'coxaE' | 'coxaD' | 'pernaE' | 'pernaD';
const PADROES: Record<Osso, RegExp> = {
  quadril: /Hips$/,
  coluna: /Spine$/,
  coluna2: /Spine2$/,
  pescoco: /Neck$/,
  cabeca: /Head$/,
  bracoE: /LeftArm$/,
  bracoD: /RightArm$/,
  antebracoE: /LeftForeArm$/,
  antebracoD: /RightForeArm$/,
  maoE: /LeftHand$/,
  maoD: /RightHand$/,
  coxaE: /LeftUpLeg$/,
  coxaD: /RightUpLeg$/,
  pernaE: /LeftLeg$/,
  pernaD: /RightLeg$/,
};
const ORDEM: Osso[] = ['quadril', 'coluna', 'coluna2', 'pescoco', 'cabeca', 'bracoE', 'bracoD', 'antebracoE', 'antebracoD', 'maoE', 'maoD', 'coxaE', 'coxaD', 'pernaE', 'pernaD'];

/** Cópia estática da malha na pose do momento (posições já com esqueleto e expressões), só para raios. */
function congelar(sk: THREE.SkinnedMesh) {
  const pos = sk.geometry.attributes.position;
  const arr = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) sk.getVertexPosition(i, v).toArray(arr, i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  if (sk.geometry.attributes.uv) g.setAttribute('uv', sk.geometry.attributes.uv);
  g.setIndex(sk.geometry.index);
  g.groups = sk.geometry.groups;
  const m = new THREE.Mesh(g, sk.material);
  m.matrixWorld.copy(sk.matrixWorld);
  m.layers.mask = sk.layers.mask;
  m.userData.original = sk;
  return m;
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

export class Pessoa {
  readonly raiz = new THREE.Group();
  private ossos = {} as Record<Osso, THREE.Bone>;
  private repouso = new Map<THREE.Bone, THREE.Quaternion>();
  /** Rotações (no espaço do corpo) aplicadas sobre o repouso a cada quadro (pré-alocadas). */
  private gq = Object.fromEntries(ORDEM.map(k => [k, new THREE.Quaternion()])) as Record<Osso, THREE.Quaternion>;
  private gTem = new Set<Osso>();
  /** Movimentos de "vida" (respiração, cabeça), refeitos a cada quadro por cima da pose. */
  private vq = Object.fromEntries(ORDEM.map(k => [k, new THREE.Quaternion()])) as Record<Osso, THREE.Quaternion>;
  private vTem = new Set<Osso>();
  /** Todos os ossos, de pai para filho, com o apelido (se tiver) e a orientação no corpo (recalculada a cada quadro). */
  private cadeia: { b: THREE.Bone; k?: Osso; pai: number; corpo: THREE.Quaternion }[] = [];
  /** Orientação, no corpo, do pai do osso raiz (constante). */
  private baseRaiz = new THREE.Quaternion();
  private malhasRosto: THREE.Mesh[] = [];
  private tempo = Math.random() * 10;
  /** Ajuste para os braços descerem da pose em "A" (calculado uma vez). */
  private baixarBraco = { E: new THREE.Quaternion(), D: new THREE.Quaternion() };
  private alinharAntebraco = { E: new THREE.Quaternion(), D: new THREE.Quaternion() };
  readonly altura: number;

  constructor(modelo: THREE.Object3D) {
    this.raiz.add(modelo);
    modelo.traverse(o => {
      const m = o as THREE.SkinnedMesh;
      if (m.isMesh) {
        m.castShadow = !SEM_SOMBRA.test(m.name);
        m.receiveShadow = true;
        // fora da câmera não desenha (esfera folgada: cobre deitado, sentado e braços abertos)
        m.frustumCulled = true;
        if ((m as THREE.SkinnedMesh).isSkinnedMesh) (m as THREE.SkinnedMesh).boundingSphere = ESFERA.clone();
        if (m.morphTargetDictionary && 'eyeBlinkLeft' in m.morphTargetDictionary) this.malhasRosto.push(m);
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat && 'envMapIntensity' in mat) mat.envMapIntensity = 0.9;
        // cabelo: recorte por alfa (sem a ordenação de transparência, que deixa manchas)
        if (/^hair-/.test(m.name) && mat) {
          mat.transparent = false;
          mat.alphaTest = 0.45;
          mat.depthWrite = true;
          mat.side = THREE.DoubleSide;
        }
      }
      const b = o as THREE.Bone;
      if (b.isBone) {
        let apelido: Osso | undefined;
        for (const k of ORDEM) if (!this.ossos[k] && PADROES[k].test(b.name)) (this.ossos[k] = b), (apelido = k);
        this.repouso.set(b, b.quaternion.clone());
        const pai = this.cadeia.findIndex(c => c.b === b.parent);
        this.cadeia.push({ b, k: apelido, pai, corpo: new THREE.Quaternion() });
      }
    });
    this.raiz.updateMatrixWorld(true);
    const ossoRaiz = this.cadeia.find(c => c.pai < 0)?.b;
    if (ossoRaiz?.parent) ossoRaiz.parent.getWorldQuaternion(this.baseRaiz);
    const caixa = new THREE.Box3().setFromObject(modelo);
    this.altura = caixa.max.y - caixa.min.y;
    // braços: do "A" para junto do corpo (eixo e ângulo medidos no próprio modelo)
    for (const lado of ['E', 'D'] as const) {
      const braco = this.ossos[lado === 'E' ? 'bracoE' : 'bracoD'];
      const ante = this.ossos[lado === 'E' ? 'antebracoE' : 'antebracoD'];
      if (!braco || !ante) continue;
      const a = braco.getWorldPosition(new THREE.Vector3());
      const b = ante.getWorldPosition(new THREE.Vector3());
      const dir = b.sub(a).normalize();
      const baixo = new THREE.Vector3(Math.sign(dir.x) * 0.16, -1, 0.04).normalize(); // um pouco afastado do corpo
      this.baixarBraco[lado].setFromUnitVectors(dir, baixo);
    }
    // com o braço já baixado, alinha o antebraço (a pose em "A" traz o cotovelo dobrado para a frente)
    this.definir('bracoE', this.baixarBraco.E);
    this.definir('bracoD', this.baixarBraco.D);
    this.aplicar();
    this.raiz.updateMatrixWorld(true);
    for (const lado of ['E', 'D'] as const) {
      const ante = this.ossos[lado === 'E' ? 'antebracoE' : 'antebracoD'];
      const mao = this.ossos[lado === 'E' ? 'maoE' : 'maoD'];
      if (!ante || !mao) continue;
      const dir = mao.getWorldPosition(new THREE.Vector3()).sub(ante.getWorldPosition(new THREE.Vector3())).normalize();
      const alvo = new THREE.Vector3(Math.sign(dir.x) * 0.06, -1, 0.2).normalize();
      this.alinharAntebraco[lado].setFromUnitVectors(dir, alvo);
    }
    this.pose();
    this.aplicar();
  }

  /** Cria uma pessoa (o modelo é baixado uma vez e clonado a cada uso). */
  static async criar(nome: NomePessoa, opts: { jaleco?: number; leve?: boolean } = {}) {
    const base = await carregarModelo(nome, opts.leve);
    const p = new Pessoa(clonarEsqueleto(base));
    if (opts.jaleco !== undefined) p.tingirJaleco(opts.jaleco);
    return p;
  }

  tingirJaleco(cor: number) {
    this.raiz.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh && /jaleco/.test(m.name)) {
        m.material = (m.material as THREE.MeshStandardMaterial).clone();
        (m.material as THREE.MeshStandardMaterial).color.set(cor);
      }
    });
  }

  // ——— poses ———
  private girar(osso: Osso, eixo: THREE.Vector3, ang: number) {
    _a.setFromAxisAngle(eixo, ang);
    if (this.gTem.has(osso)) this.gq[osso].premultiply(_a);
    else {
      this.gq[osso].copy(_a);
      this.gTem.add(osso);
    }
  }

  private definir(osso: Osso, q: THREE.Quaternion) {
    this.gq[osso].copy(q);
    this.gTem.add(osso);
  }

  /** Volta à pose de pé, braços ao lado do corpo. */
  pose() {
    this.gTem.clear();
    this.definir('bracoE', this.baixarBraco.E);
    this.definir('bracoD', this.baixarBraco.D);
    this.definir('antebracoE', this.alinharAntebraco.E);
    this.definir('antebracoD', this.alinharAntebraco.D);
  }

  /** Caminhada: fase em radianos, v de 0 (parado) a 1. */
  andar(fase: number, v: number) {
    this.pose();
    const a = Math.sin(fase) * 0.5 * v;
    this.girar('coxaE', X, -a);
    this.girar('coxaD', X, a);
    this.girar('pernaE', X, Math.max(0, Math.sin(fase + 0.6)) * 0.75 * v);
    this.girar('pernaD', X, Math.max(0, -Math.sin(fase + 0.6)) * 0.75 * v);
    this.girar('bracoE', X, a * 0.6);
    this.girar('bracoD', X, -a * 0.6);
    this.girar('antebracoE', X, -0.15 * v);
    this.girar('antebracoD', X, -0.15 * v);
    this.girar('coluna', Y, Math.sin(fase) * 0.06 * v);
    this.girar('quadril', Y, -Math.sin(fase) * 0.05 * v);
    this.raiz.children[0].position.y = -Math.abs(Math.sin(fase)) * 0.02 * v + 0.01 * v;
  }

  sentar() {
    this.pose();
    this.girar('coxaE', X, -Math.PI / 2 + 0.05);
    this.girar('coxaD', X, -Math.PI / 2 + 0.05);
    this.girar('pernaE', X, Math.PI / 2 - 0.05);
    this.girar('pernaD', X, Math.PI / 2 - 0.05);
    this.girar('bracoE', X, -0.5);
    this.girar('bracoD', X, -0.5);
    this.girar('antebracoE', X, -0.6);
    this.girar('antebracoD', X, -0.6);
  }

  /**
   * Copia a pose de um esqueleto simples (o boneco do OSCE): rotações locais do tronco, cabeça, braços,
   * quadris e joelhos, todas com repouso "em pé, braços ao lado do corpo".
   */
  espelhar(q: { tronco: THREE.Quaternion; cabeca: THREE.Quaternion; bracoE: THREE.Quaternion; bracoD: THREE.Quaternion; coxaE: THREE.Quaternion; coxaD: THREE.Quaternion; joelhoE: THREE.Quaternion; joelhoD: THREE.Quaternion }) {
    // conj(a, b) = a · b · a⁻¹, escrito direto no giro do osso
    const conj = (osso: Osso, a: THREE.Quaternion, b: THREE.Quaternion) => {
      _c.copy(a).invert();
      this.gq[osso].copy(a).multiply(b).multiply(_c);
      this.gTem.add(osso);
    };
    this.gTem.clear();
    const T = q.tronco;
    this.definir('coluna', T);
    conj('cabeca', T, q.cabeca);
    for (const lado of ['E', 'D'] as const) {
      const E = lado === 'E';
      _b.copy(T).multiply(E ? q.bracoE : q.bracoD); // R = tronco · braço do boneco
      // braço: R · baixar · tronco⁻¹ (o osso já herda o tronco)
      _c.copy(T).invert();
      this.gq[E ? 'bracoE' : 'bracoD'].copy(_b).multiply(this.baixarBraco[lado]).multiply(_c);
      this.gTem.add(E ? 'bracoE' : 'bracoD');
      conj(E ? 'antebracoE' : 'antebracoD', _b, this.alinharAntebraco[lado]);
      const coxa = E ? q.coxaE : q.coxaD;
      this.definir(E ? 'coxaE' : 'coxaD', coxa);
      conj(E ? 'pernaE' : 'pernaD', coxa, E ? q.joelhoE : q.joelhoD);
    }
    this.vTem.clear();
    this.aplicar();
  }

  /** Respiração visível: escala do tórax (1 = repouso) aplicada ao osso do peito, sem deformar pescoço e braços. */
  respirar(sx: number, sz: number) {
    const b = this.ossos.coluna2;
    if (!b) return;
    b.scale.set(sx, 1, sz);
    for (const f of b.children) if ((f as THREE.Bone).isBone) f.scale.set(1 / sx, 1, 1 / sz);
  }

  /** Posição do osso da coxa em repouso (para alinhar com outro esqueleto). */
  get articulacaoQuadril() {
    return this.ossos.coxaE?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(0.09, 0.9, 0);
  }

  /** Multiplica a cor da pele (icterícia, palidez). */
  tingirPele(cor: number) {
    this.raiz.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.name === 'body') {
        m.material = (m.material as THREE.MeshStandardMaterial).clone();
        (m.material as THREE.MeshStandardMaterial).color.set(cor);
      }
    });
  }

  /** Osso pelo apelido (para prender pontos de exame). */
  osso(nome: 'coluna' | 'cabeca' | 'bracoD' | 'antebracoD' | 'maoD' | 'bracoE' | 'antebracoE' | 'maoE' | 'coxaD' | 'pernaD' | 'coxaE' | 'pernaE' | 'pescoco') {
    return this.ossos[nome];
  }

  /** Osso qualquer do esqueleto pelo fim do nome (ex.: /RightFoot$/). */
  ossoPorNome(rx: RegExp) {
    return this.cadeia.find(c => rx.test(c.b.name))?.b;
  }

  /** Posição no mundo de um osso. */
  ponto(nome: Parameters<Pessoa['osso']>[0]) {
    this.raiz.updateMatrixWorld(true);
    return this.ossos[nome]?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3();
  }

  /** Primeiro ponto da pele/roupa atingido por um raio (ignora cabelo, cílios e sobrancelhas). */
  superficie(origem: THREE.Vector3, dir: THREE.Vector3) {
    return this.tocar(origem, dir, this.malhas())?.point ?? null;
  }

  /** Altura do quadril em pé (para sentar numa superfície). */
  get alturaQuadril() {
    return this.ossos.quadril?.getWorldPosition(new THREE.Vector3()).y ?? 0.95;
  }

  /** Respiração, piscar e leve balanço; chame a cada quadro. */
  vida(dt: number, parado = true) {
    this.tempo += dt;
    const t = this.tempo;
    this.vTem.clear();
    if (parado) {
      this.vq.coluna2.setFromAxisAngle(X, Math.sin(t * 1.6) * 0.015);
      this.vq.cabeca.setFromAxisAngle(Y, Math.sin(t * 0.35) * 0.08);
      this.vTem.add('coluna2').add('cabeca');
    }
    const piscando = t % 4.1 < 0.13 ? 1 : 0;
    this.expressao({ eyeBlinkLeft: piscando, eyeBlinkRight: piscando });
    this.aplicar();
  }

  /** Expressões do rosto (0–1): eyeBlinkLeft/Right, jawOpen, browDownLeft/Right, browInnerUp, mouthSmileLeft/Right. */
  expressao(pesos: Record<string, number>) {
    for (const m of this.malhasRosto) {
      const d = m.morphTargetDictionary!;
      for (const k in pesos) {
        const i = d[k];
        if (i !== undefined) m.morphTargetInfluences![i] = pesos[k];
      }
    }
  }

  /** Malhas do corpo e da roupa (sem olhos, cílios, sobrancelhas e cabelo). */
  malhas() {
    const out: THREE.SkinnedMesh[] = [];
    this.raiz.traverse(o => {
      if ((o as THREE.Mesh).isMesh && !/^(hair|eyelashes|eyebrows|eyes)-/.test(o.name)) out.push(o as THREE.SkinnedMesh);
    });
    return out;
  }

  /** Malha pelo nome (body, eyes-…, calca, top…). */
  malha(rx: RegExp) {
    let m: THREE.SkinnedMesh | undefined;
    this.raiz.traverse(o => {
      if (!m && (o as THREE.Mesh).isMesh && rx.test(o.name)) m = o as THREE.SkinnedMesh;
    });
    return m;
  }

  /** Raio contra malhas escolhidas; devolve a interseção completa (ponto, uv, malha). */
  tocar(origem: THREE.Vector3, dir: THREE.Vector3, alvos: THREE.Object3D[]) {
    this.raiz.updateMatrixWorld(true);
    const fixas = this.poseFixa;
    for (const o of alvos) {
      const sk = o as THREE.SkinnedMesh;
      if (sk.isSkinnedMesh && !fixas?.has(sk)) {
        sk.skeleton.update();
        if (fixas) fixas.set(sk, congelar(sk));
        else sk.computeBoundingSphere();
      }
    }
    const raio = new THREE.Raycaster(origem, dir.clone().normalize(), 0, 2);
    if (!fixas) return raio.intersectObjects(alvos, false)[0] ?? null;
    const hit = raio.intersectObjects(alvos.map(o => fixas.get(o) ?? o), false)[0];
    if (hit?.object.userData.original) hit.object = hit.object.userData.original;
    return hit ?? null;
  }

  /** malhas com a pose congelada, enquanto roda comPoseFixa */
  private poseFixa: Map<THREE.Object3D, THREE.Mesh> | null = null;

  /**
   * Roda fn com a pose atual congelada: cada malha com esqueleto vira geometria estática uma vez só, e os raios
   * de fn não refazem o skinning de todos os vértices a cada chamada. A pose não pode mudar dentro de fn.
   */
  comPoseFixa<T>(fn: () => T): T {
    this.poseFixa = new Map();
    try {
      return fn();
    } finally {
      this.poseFixa = null;
    }
  }

  /**
   * Aplica repouso + giros numa passada pelo esqueleto, só com quatérnios (sem recalcular matrizes osso a osso):
   * orientação no corpo = pai · local; com giro G (no corpo): local = pai⁻¹ · G · pai · repouso.
   */
  private aplicar() {
    for (const c of this.cadeia) {
      const pai = c.pai < 0 ? this.baseRaiz : this.cadeia[c.pai].corpo;
      const rep = this.repouso.get(c.b)!;
      const k = c.k;
      const temG = k !== undefined && this.gTem.has(k);
      const temV = k !== undefined && this.vTem.has(k);
      if (temG || temV) {
        if (temG && temV) _a.copy(this.vq[k!]).multiply(this.gq[k!]);
        else _a.copy(temG ? this.gq[k!] : this.vq[k!]);
        _b.copy(pai).invert();
        c.b.quaternion.copy(_b).multiply(_a).multiply(pai).multiply(rep);
      } else if (k !== undefined) c.b.quaternion.copy(rep);
      c.corpo.copy(pai).multiply(c.b.quaternion);
    }
  }
}

/** Baixa os modelos antes de precisar (ex.: ao abrir a tela). */
export function preCarregar(nomes: NomePessoa[], leve = false) {
  return Promise.all(nomes.map(n => carregarModelo(n, leve)));
}

export { Z };
