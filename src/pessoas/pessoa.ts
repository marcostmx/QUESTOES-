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
export const PASTA_PESSOAS = '/pessoas/v1/';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<NomePessoa, Promise<THREE.Group>>();

function carregarModelo(nome: NomePessoa) {
  let p = cache.get(nome);
  if (!p) {
    p = loader.loadAsync(PASTA_PESSOAS + nome + '.glb').then(g => g.scene);
    cache.set(nome, p);
  }
  return p;
}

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

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

export class Pessoa {
  readonly raiz = new THREE.Group();
  private ossos = {} as Record<Osso, THREE.Bone>;
  private repouso = new Map<THREE.Bone, THREE.Quaternion>();
  /** Rotações (no espaço do corpo) aplicadas sobre o repouso a cada quadro. */
  private giros = new Map<Osso, THREE.Quaternion>();
  /** Movimentos de "vida" (respiração, cabeça), refeitos a cada quadro por cima da pose. */
  private vivo = new Map<Osso, THREE.Quaternion>();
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
        m.castShadow = true;
        m.receiveShadow = true;
        m.frustumCulled = false;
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
        for (const k of ORDEM) if (!this.ossos[k] && PADROES[k].test(b.name)) this.ossos[k] = b;
        this.repouso.set(b, b.quaternion.clone());
      }
    });
    this.raiz.updateMatrixWorld(true);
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
    this.giros.set('bracoE', this.baixarBraco.E.clone());
    this.giros.set('bracoD', this.baixarBraco.D.clone());
    this.aplicar();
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
  static async criar(nome: NomePessoa, opts: { jaleco?: number } = {}) {
    const base = await carregarModelo(nome);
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
    const q = new THREE.Quaternion().setFromAxisAngle(eixo, ang);
    const atual = this.giros.get(osso);
    this.giros.set(osso, atual ? q.multiply(atual) : q);
  }

  /** Volta à pose de pé, braços ao lado do corpo. */
  pose() {
    this.giros.clear();
    this.giros.set('bracoE', this.baixarBraco.E.clone());
    this.giros.set('bracoD', this.baixarBraco.D.clone());
    this.giros.set('antebracoE', this.alinharAntebraco.E.clone());
    this.giros.set('antebracoD', this.alinharAntebraco.D.clone());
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
    const conj = (a: THREE.Quaternion, b: THREE.Quaternion) => a.clone().multiply(b).multiply(a.clone().invert());
    this.giros.clear();
    const T = q.tronco;
    this.giros.set('coluna', T.clone());
    this.giros.set('cabeca', conj(T, q.cabeca));
    for (const lado of ['E', 'D'] as const) {
      const braco = lado === 'E' ? q.bracoE : q.bracoD;
      const R = T.clone().multiply(braco);
      // braço: tronco · rotação do boneco · baixar (tudo no corpo), descontado o tronco que o osso já herda
      this.giros.set(lado === 'E' ? 'bracoE' : 'bracoD', R.clone().multiply(this.baixarBraco[lado]).multiply(T.clone().invert()));
      this.giros.set(lado === 'E' ? 'antebracoE' : 'antebracoD', conj(R, this.alinharAntebraco[lado]));
      const coxa = lado === 'E' ? q.coxaE : q.coxaD;
      this.giros.set(lado === 'E' ? 'coxaE' : 'coxaD', coxa.clone());
      this.giros.set(lado === 'E' ? 'pernaE' : 'pernaD', conj(coxa, lado === 'E' ? q.joelhoE : q.joelhoD));
    }
    this.vivo.clear();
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

  /** Posição no mundo de um osso. */
  ponto(nome: Parameters<Pessoa['osso']>[0]) {
    this.raiz.updateMatrixWorld(true);
    return this.ossos[nome]?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3();
  }

  /** Primeiro ponto da pele/roupa atingido por um raio (ignora cabelo, cílios e sobrancelhas). */
  superficie(origem: THREE.Vector3, dir: THREE.Vector3) {
    const ray = new THREE.Raycaster(origem, dir.clone().normalize(), 0, 2);
    const alvos: THREE.Object3D[] = [];
    this.raiz.updateMatrixWorld(true);
    this.raiz.traverse(o => {
      if ((o as THREE.Mesh).isMesh && !/^(hair|eyelashes|eyebrows|eyes)-/.test(o.name)) {
        const sk = o as THREE.SkinnedMesh;
        if (sk.isSkinnedMesh) {
          sk.skeleton.update(); // matrizes dos ossos antes do primeiro quadro
          sk.computeBoundingSphere();
        }
        alvos.push(o);
      }
    });
    return ray.intersectObjects(alvos, false)[0]?.point ?? null;
  }

  /** Altura do quadril em pé (para sentar numa superfície). */
  get alturaQuadril() {
    return this.ossos.quadril?.getWorldPosition(new THREE.Vector3()).y ?? 0.95;
  }

  /** Respiração, piscar e leve balanço; chame a cada quadro. */
  vida(dt: number, parado = true) {
    this.tempo += dt;
    const t = this.tempo;
    this.vivo.clear();
    if (parado) {
      this.vivo.set('coluna2', new THREE.Quaternion().setFromAxisAngle(X, Math.sin(t * 1.6) * 0.015));
      this.vivo.set('cabeca', new THREE.Quaternion().setFromAxisAngle(Y, Math.sin(t * 0.35) * 0.08));
    }
    const piscando = t % 4.1 < 0.13 ? 1 : 0;
    this.expressao({ eyeBlinkLeft: piscando, eyeBlinkRight: piscando });
    this.aplicar();
  }

  /** Expressões do rosto (0–1): eyeBlinkLeft/Right, jawOpen, browDownLeft/Right, browInnerUp, mouthSmileLeft/Right. */
  expressao(pesos: Record<string, number>) {
    for (const m of this.malhasRosto) {
      const d = m.morphTargetDictionary!;
      for (const [k, w] of Object.entries(pesos)) if (k in d) m.morphTargetInfluences![d[k]] = w;
    }
  }

  /** Aplica repouso + giros, de pai para filho, convertendo o eixo do corpo para o espaço de cada osso. */
  private aplicar() {
    const qCorpo = this.raiz.getWorldQuaternion(new THREE.Quaternion());
    for (const k of ORDEM) {
      const b = this.ossos[k];
      if (!b) continue;
      b.quaternion.copy(this.repouso.get(b)!);
      const g0 = this.giros.get(k);
      const v = this.vivo.get(k);
      if (!g0 && !v) continue;
      const g = v ? (g0 ? v.clone().multiply(g0) : v) : g0!;
      b.updateWorldMatrix(true, false);
      const pai = b.parent!.getWorldQuaternion(new THREE.Quaternion());
      // giro no espaço do mundo = qCorpo * g * qCorpo⁻¹ ; no espaço do pai: pai⁻¹ * mundo * pai
      const mundo = qCorpo.clone().multiply(g).multiply(qCorpo.clone().invert());
      const local = pai.clone().invert().multiply(mundo).multiply(pai);
      b.quaternion.premultiply(local);
      b.updateMatrixWorld(true);
    }
  }
}

/** Baixa os modelos antes de precisar (ex.: ao abrir a tela). */
export function preCarregar(nomes: NomePessoa[]) {
  return Promise.all(nomes.map(carregarModelo));
}

export { Z };
