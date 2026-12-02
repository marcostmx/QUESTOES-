/*
 * Corpo realista no OSCE: a pessoa (MakeHuman, CC0) copia, a cada quadro, a pose do boneco do simulador.
 * O boneco continua na cena, invisível: guarda as regiões clicáveis, as âncoras de exame, as posturas e as
 * animações (respiração, marcha, Romberg, dor). Se a pessoa não carregar, o boneco segue visível.
 */
import * as THREE from 'three';
import { Pessoa, type NomePessoa } from '../pessoas/pessoa';
import type { Boneco } from './scene';
import type { Achado3d } from './visual';

const S = 0.88; // escala do boneco

/** Achados que a pessoa realista consegue mostrar (cor da pele); os demais usam o boneco desenhado. */
const TINTA: Partial<Record<Achado3d['tipo'], number>> = { ictericia: 0xf2e08e, palidez: 0xf4ece6 };

export function podeRealista(achados: Achado3d[]) {
  return achados.every(a => a.tipo in TINTA);
}

export class CorpoRealista {
  private base = new THREE.Vector3();

  private constructor(
    private b: Boneco,
    readonly p: Pessoa,
  ) {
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

  static async criar(b: Boneco, nome: NomePessoa, achados: Achado3d[] = []) {
    const p = await Pessoa.criar(nome);
    for (const a of achados) {
      const c = TINTA[a.tipo];
      if (c) p.tingirPele(c);
    }
    return new CorpoRealista(b, p);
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
