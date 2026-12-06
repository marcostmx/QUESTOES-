/*
 * Corpo realista no OSCE: a pessoa (MakeHuman, CC0) copia, a cada quadro, a pose do boneco do simulador.
 * O boneco continua na cena, invisível: guarda as regiões clicáveis, as âncoras de exame, as posturas e as
 * animações (respiração, marcha, Romberg, dor). Se a pessoa não carregar, o boneco segue visível.
 */
import * as THREE from 'three';
import { Pessoa, type NomePessoa } from '../pessoas/pessoa';
import type { Boneco } from './scene';
import type { Achado3d } from './visual';
import { ANCORAS } from './exame3d';
import { mostrarAchados, olhos } from './achadosReais';

const S = 0.88; // escala do boneco

/** Achados de cor da pele (tingem o material inteiro); os demais são pintados ou moldados em achadosReais. */
const TINTA: Partial<Record<Achado3d['tipo'], number>> = { ictericia: 0xf2e08e, palidez: 0xf4ece6 };

/**
 * Ponto do boneco (grupo e coordenadas locais, em repouso) no corpo da pessoa, por proporção entre articulações.
 * Devolve o ponto (ainda fora da pele) e o osso que o carrega.
 */
export function noCorpo(p: Pessoa, g: string, [px, py, pz]: readonly [number, number, number]) {
  const med = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().add(b).multiplyScalar(0.5);
  const quadril = med(p.ponto('coxaE'), p.ponto('coxaD'));
  const ombroE = p.ponto('bracoE'), ombroD = p.ponto('bracoD');
  const ombroY = (ombroE.y + ombroD.y) / 2;
  const meiaLargura = (Math.abs(ombroE.x) + Math.abs(ombroD.x)) / 2;
  const pescoco = p.ponto('pescoco');
  const topo = new THREE.Box3().setFromObject(p.raiz).max.y;
  // boneco (unidades do frame; repouso): quadril −0,06; ombro 0,59 (x ±0,27); pescoço 0,64; topo ≈ 0,98
  const lin = (v: number, a0: number, a1: number, b0: number, b1: number) => b0 + ((v - a0) / (a1 - a0)) * (b1 - b0);
  let alvo: THREE.Vector3;
  let osso: Parameters<Pessoa['osso']>[0];
  const lado = g === 'armL' || g === 'kneeL' || g === 'hipL' ? 'E' : 'D';
  if (g === 'torso' || g === 'frame') {
    const yF = (g === 'torso' ? 0.09 : 0) + py;
    alvo = new THREE.Vector3(px * S * (meiaLargura / (0.27 * S)), lin(yF, -0.06, 0.59, quadril.y, ombroY), quadril.z + pz * S);
    osso = 'coluna';
  } else if (g === 'head') {
    // altura pelos olhos de verdade (boneco: olhos 0,23, boca 0,14); sem eles, por proporção pescoço → topo
    const o = olhos(p);
    const y = o ? (o.D.c.y + o.E.c.y) / 2 + (py - 0.23) * 0.78 : lin(0.64 + py, 0.64, 0.98, pescoco.y, topo);
    alvo = new THREE.Vector3(px * S * 0.8, y, pescoco.z + pz * S * 0.85);
    osso = 'cabeca';
  } else if (g === 'armR' || g === 'armL') {
    const ombro = lado === 'E' ? ombroE : ombroD;
    const cotovelo = p.ponto(lado === 'E' ? 'antebracoE' : 'antebracoD');
    const punho = p.ponto(lado === 'E' ? 'maoE' : 'maoD');
    const t = Math.max(0, Math.min(1, -py / 0.6));
    alvo = t < 0.55 ? ombro.clone().lerp(cotovelo, t / 0.55) : cotovelo.clone().lerp(punho, (t - 0.55) / 0.45);
    alvo.x += px * S * 0.8;
    alvo.z += pz * S * 0.8;
    osso = t < 0.55 ? (lado === 'E' ? 'bracoE' : 'bracoD') : lado === 'E' ? 'antebracoE' : 'antebracoD';
  } else {
    // perna: quadril → joelho (0,42) → tornozelo (0,84)
    const coxa = p.ponto(lado === 'E' ? 'coxaE' : 'coxaD'), joelho = p.ponto(lado === 'E' ? 'pernaE' : 'pernaD');
    const tornozelo = joelho.clone().add(joelho.clone().sub(coxa).multiplyScalar(0.95));
    const ao = (g === 'kneeR' || g === 'kneeL' ? 0.42 : 0) - py;
    const t = Math.max(0, Math.min(1, ao / 0.84));
    alvo = t < 0.5 ? coxa.clone().lerp(joelho, t / 0.5) : joelho.clone().lerp(tornozelo, (t - 0.5) / 0.5);
    alvo.x += px * S * 0.8;
    alvo.z += pz * S * 0.8;
    osso = t < 0.5 ? (lado === 'E' ? 'coxaE' : 'coxaD') : lado === 'E' ? 'pernaE' : 'pernaD';
  }
  return { alvo, osso };
}

export class CorpoRealista {
  private base = new THREE.Vector3();

  private constructor(
    private b: Boneco,
    readonly p: Pessoa,
    ancoras?: Map<string, THREE.Object3D>,
  ) {
    // pontos de exame: do boneco para a anatomia da pessoa (antes de ela entrar na cena, em repouso)
    if (ancoras) p.comPoseFixa(() => ancoras.forEach((o3, nome) => this.reposicionar(nome, o3)));
    // esconde o boneco (continua clicável: o raio ignora material.visible)
    b.root.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh) for (const mat of ([] as THREE.Material[]).concat(m.material)) mat.visible = false;
    });
    // alinha a articulação do quadril da pessoa com a do boneco
    const q = p.articulacaoQuadril;
    this.base.set(0, -0.06 * S - q.y, -q.z);
    p.raiz.position.copy(this.base);
    b.root.add(p.raiz);
    this.sincronizar();
  }

  static async criar(b: Boneco, nome: NomePessoa, achados: Achado3d[] = [], ancoras?: Map<string, THREE.Object3D>, leve = false) {
    const p = await Pessoa.criar(nome, { leve });
    for (const a of achados) {
      const c = TINTA[a.tipo];
      if (c) p.tingirPele(c);
    }
    mostrarAchados(p, achados);
    return new CorpoRealista(b, p, ancoras);
  }

  /**
   * Leva um ponto de exame do boneco para o corpo real: mapeia por proporção entre articulações (quadril,
   * ombro, pescoço, topo da cabeça, cotovelo, punho, joelho), cola na pele com um raio na direção da normal
   * e prende no osso correspondente, para acompanhar as posturas.
   */
  private reposicionar(nome: string, o3: THREE.Object3D) {
    const def = ANCORAS[nome];
    if (!def) return;
    const p = this.p;
    const n = new THREE.Vector3(...def.n).normalize();
    let { alvo, osso } = noCorpo(p, def.g, def.p);
    // cola na pele (ou na roupa) vindo de fora, na direção da normal
    const pele = p.superficie(alvo.clone().addScaledVector(n, 0.4), n.clone().negate());
    if (pele) alvo = pele.addScaledVector(n, 0.004);
    const b = p.osso(osso);
    if (!b) return;
    b.updateMatrixWorld(true);
    const qOsso = b.getWorldQuaternion(new THREE.Quaternion());
    o3.removeFromParent();
    b.add(o3);
    o3.position.copy(b.worldToLocal(alvo.clone()));
    o3.quaternion.identity();
    o3.userData.n = n.clone().applyQuaternion(qOsso.invert());
  }

  private fase = Math.random() * 4;
  private piscar() {
    return (performance.now() / 1000 + this.fase) % 4.1 < 0.13 ? 1 : 0;
  }

  /** Copia a pose do boneco (chamar a cada quadro, depois das animações do boneco). */
  sincronizar() {
    const b = this.b;
    this.p.raiz.position.set(this.base.x + b.frame.position.x, this.base.y + b.frame.position.y, this.base.z + b.frame.position.z);
    this.p.espelhar({
      tronco: b.torso.quaternion,
      cabeca: b.head.quaternion,
      bracoE: b.armL.quaternion,
      bracoD: b.armR.quaternion,
      coxaE: b.hipL.quaternion,
      coxaD: b.hipR.quaternion,
      joelhoE: b.kneeL.quaternion,
      joelhoD: b.kneeR.quaternion,
    });
    // respiração: o boneco escala o tórax (x pouco, z mais)
    this.p.respirar(1 + (b.chest.scale.x - 1) * 0.8, 1 + (b.chest.scale.z - 1) * 0.6);
    // dor: o boneco abre a boca e aperta os olhos
    const dor = Math.max(0, Math.min(1, (b.boca.scale.y - 1) / 2.5));
    const fechado = 1 - Math.min(1, b.olhos[0]?.scale.y ?? 1);
    this.p.expressao({
      jawOpen: dor * 0.45,
      browDownLeft: dor,
      browDownRight: dor,
      browInnerUp: dor * 0.6,
      eyeBlinkLeft: Math.max(fechado, dor * 0.55, this.piscar()),
      eyeBlinkRight: Math.max(fechado, dor * 0.55, this.piscar()),
    });
  }
}
