/*
 * Braço e mão do examinador com o modelo realista do aluno (MakeHuman, CC0): pele com textura, unhas e
 * manga do jaleco. Só os triângulos do braço ficam; os ossos do próprio modelo são movidos:
 * mão no referencial da Mao (maos3d), cotovelo por IK de dois ossos e falanges dobradas pela pose.
 * Os pontos de contato (polpas, palma, falange do plexímetro) saem dos ossos reais.
 */
import * as THREE from 'three';
import { Pessoa } from '../pessoas/pessoa';
import { rotacaoDe, type Lado } from './maos3d';

export type Contato = 'palma' | 'pontas' | 'medio-meio' | 'medio-ponta' | 'pinca' | 'empunhadura' | 'ulnar';
/** Ângulos de flexão [MCF, IFP, IFD] de indicador, médio, anelar e mínimo; polegar; abertura do polegar. */
export interface Angulos { dedos: [number, number, number][]; polegar: [number, number, number]; abd: number }

const NOMES = ['Index', 'Middle', 'Ring', 'Pinky'] as const;
/** raio da polpa (m), do indicador ao mínimo */
const RAIO = [0.0072, 0.0076, 0.0072, 0.0064];
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3();

function mundoQ(b: THREE.Object3D, q: THREE.Quaternion) {
  b.parent!.getWorldQuaternion(_q2);
  b.quaternion.copy(_q2.invert().multiply(q));
  b.updateMatrixWorld(true);
}

export class MembroReal {
  private arm: THREE.Bone;
  private fore: THREE.Bone;
  private hand: THREE.Bone;
  private dedos: THREE.Bone[][];
  private polegar: THREE.Bone[];
  /** orientação local e no mundo de cada osso no repouso, e eixo de flexão (local) */
  private rep = new Map<THREE.Bone, { local: THREE.Quaternion; mundo: THREE.Quaternion; eixo: THREE.Vector3 }>();
  private qcal: THREE.Quaternion;
  private palmar0: THREE.Vector3;
  private dorsal0: THREE.Vector3;
  private dirArm0: THREE.Vector3;
  private dirFore0: THREE.Vector3;
  /** eixo de flexão do cotovelo no repouso */
  private cotovelo0: THREE.Vector3;
  private L1: number;
  private L2: number;
  private cache = new Map<Contato, THREE.Vector3>();

  private constructor(
    private p: Pessoa,
    readonly lado: Lado,
    /** punho no referencial da Mao (o mesmo da mão desenhada) */
    private punho: THREE.Vector3,
  ) {
    const L = lado === 'D' ? 'Right' : 'Left';
    const osso = (n: string) => {
      const b = p.ossoPorNome(new RegExp(`${L}${n}$`));
      if (!b) throw new Error('osso ' + n);
      return b;
    };
    this.arm = osso('Arm');
    this.fore = osso('ForeArm');
    this.hand = osso('Hand');
    this.dedos = NOMES.map(n => [1, 2, 3].map(i => osso(`Hand${n}${i}`)));
    this.polegar = [1, 2, 3].map(i => osso(`HandThumb${i}`));
    p.raiz.updateMatrixWorld(true);
    const w = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());

    // referencial da mão no repouso: y = dedos, z = dorso, x = y × z (mesmo da Mao)
    const y = w(this.dedos[1][0]).sub(w(this.hand)).normalize();
    const radial = w(this.dedos[0][0]).sub(w(this.dedos[3][0]));
    const z = new THREE.Vector3().crossVectors(y, radial).multiplyScalar(lado === 'D' ? 1 : -1);
    z.addScaledVector(y, -z.dot(y)).normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const H = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    this.qcal = H.clone().invert().multiply(this.hand.getWorldQuaternion(new THREE.Quaternion()));
    this.dorsal0 = z.clone();
    this.palmar0 = z.clone().negate();
    this.dirArm0 = w(this.fore).sub(w(this.arm)).normalize();
    this.dirFore0 = w(this.hand).sub(w(this.fore)).normalize();
    this.cotovelo0 = new THREE.Vector3().crossVectors(this.dirArm0, this.dirFore0).normalize();
    this.L1 = w(this.fore).distanceTo(w(this.arm));
    this.L2 = w(this.hand).distanceTo(w(this.fore));

    const guardar = (b: THREE.Bone, eixoMundo: THREE.Vector3, ponta: THREE.Vector3) => {
      const mundo = b.getWorldQuaternion(new THREE.Quaternion());
      // sinal: girar o eixo deve levar a ponta para a palma
      const v = ponta.clone().sub(w(b));
      const e = eixoMundo.clone().normalize();
      if (v.clone().applyAxisAngle(e, 0.1).sub(v).dot(this.palmar0) < 0) e.negate();
      this.rep.set(b, { local: b.quaternion.clone(), mundo, eixo: e.applyQuaternion(mundo.clone().invert()) });
    };
    for (const d of this.dedos)
      d.forEach((b, i) => guardar(b, x, i < 2 ? w(d[i + 1]) : this.pontaDe(d, 1)));
    // polegar: eixo perpendicular ao próprio polegar e à unha (que olha para o dorso e para fora)
    const t = this.polegar;
    const dirT = w(t[2]).sub(w(t[0])).normalize();
    const unha = z.clone().addScaledVector(x, lado === 'D' ? -1 : 1).normalize();
    const eixoT = new THREE.Vector3().crossVectors(dirT, unha).normalize();
    t.forEach((b, i) => guardar(b, eixoT, i < 2 ? w(t[i + 1]) : this.pontaDe(t, 1)));
    this.rep.set(this.arm, { local: this.arm.quaternion.clone(), mundo: this.arm.getWorldQuaternion(new THREE.Quaternion()), eixo: new THREE.Vector3() });
    this.rep.set(this.fore, { local: this.fore.quaternion.clone(), mundo: this.fore.getWorldQuaternion(new THREE.Quaternion()), eixo: new THREE.Vector3() });

    // só o braço: triângulos cujos 3 vértices pertencem (sobretudo) aos ossos do braço deste lado
    const doBraco = new RegExp(`${L}(Arm|ForeArm|Hand\\w*)$`);
    // pele e jaleco (a roupa de baixo atravessaria a manga quando o punho gira)
    const pontos = [w(this.arm), w(this.fore), w(this.hand), this.pontaDe(this.dedos[1], 1)];
    const umero = pontos[1].clone().sub(pontos[0]);
    umero.divideScalar(umero.lengthSq());
    const radio = pontos[2].clone().sub(pontos[1]);
    radio.divideScalar(radio.lengthSq());
    const eixo = {
      distanceToPoint: (q: THREE.Vector3) => {
        let min = Infinity;
        for (let k = 0; k < pontos.length - 1; k++) min = Math.min(min, new THREE.Line3(pontos[k], pontos[k + 1]).closestPointToPoint(q, true, new THREE.Vector3()).distanceTo(q));
        return min;
      },
    };
    const corpo = new Set(p.malhas().filter(m => /^(body|jaleco)/.test(m.name)));
    p.raiz.traverse(o => (o as THREE.Mesh).isMesh && !corpo.has(o as THREE.SkinnedMesh) && (o.visible = false));
    for (const m of corpo) {
      const g = m.geometry;
      const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight');
      if (!si || !sw || !g.index) {
        m.visible = false;
        continue;
      }
      const ok = new Uint8Array(si.count);
      const bones = m.skeleton.bones;
      const pele = /^body/.test(m.name);
      m.skeleton.update();
      const v = new THREE.Vector3();
      for (let i = 0; i < si.count; i++) {
        let s = 0;
        for (let k = 0; k < 4; k++) if (doBraco.test(bones[si.getComponent(i, k)]?.name ?? '')) s += sw.getComponent(i, k);
        // e perto do eixo do braço (a saia do jaleco, junto da mão no repouso, também tem peso na mão)
        // e do meio do braço para baixo: perto do ombro a manga e a axila rasgam quando o braço sobe
        m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);
        // a pele coberta pela manga sai (no cotovelo bem dobrado ela furaria o jaleco)
        const visivel = pele ? v.clone().sub(pontos[1]).dot(radio) > 0.72 : v.clone().sub(pontos[0]).dot(umero) > 0.1;
        ok[i] = s > 0.5 && eixo.distanceToPoint(v) < 0.095 && visivel ? 1 : 0;
      }
      const idx = g.index;
      const fica: number[] = [];
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
        if (ok[a] && ok[b] && ok[c]) fica.push(a, b, c);
      }
      if (!fica.length) {
        m.visible = false;
        continue;
      }
      // geometria própria (a original é compartilhada com os outros clones), com os mesmos atributos
      const g2 = new THREE.BufferGeometry();
      for (const k in g.attributes) g2.setAttribute(k, g.attributes[k]);
      g2.setIndex(fica);
      // pesos só nos ossos do braço (o tronco fica parado e puxaria a manga e o ombro);
      // no jaleco, a barra da manga acompanha o antebraço, não a mão (senão amassa quando o punho dobra)
      const ante = bones.indexOf(this.fore);
      const jaleco = /^jaleco/.test(m.name);
      const ni = new THREE.BufferAttribute(new Uint16Array(si.count * 4), 4);
      const nw = new THREE.BufferAttribute(new Float32Array(si.count * 4), 4);
      for (let i = 0; i < si.count; i++) {
        let soma = 0;
        for (let k = 0; k < 4; k++) {
          let b = si.getComponent(i, k);
          const nome = bones[b]?.name ?? '';
          const peso = doBraco.test(nome) ? sw.getComponent(i, k) : 0;
          if (jaleco && /Hand\w*$/.test(nome)) b = ante;
          ni.setComponent(i, k, b);
          nw.setComponent(i, k, peso);
          soma += peso;
        }
        if (soma > 0) for (let k = 0; k < 4; k++) nw.setComponent(i, k, nw.getComponent(i, k) / soma);
        else nw.setXYZW(i, 1, 0, 0, 0), ni.setXYZW(i, ante, 0, 0, 0);
      }
      g2.setAttribute('skinIndex', ni);
      g2.setAttribute('skinWeight', nw);
      m.geometry = g2;
      m.frustumCulled = false;
      if (jaleco) {
        // o braço termina aberto no ombro: por dentro, a manga aparece como tecido, não vazada
        m.material = (m.material as THREE.Material).clone();
        (m.material as THREE.Material).side = THREE.DoubleSide;
        this.tampar(m, fica, pontos[0], umero, m.material as THREE.Material);
      }
    }
    p.raiz.visible = false;
  }

  /**
   * Tampa a manga onde o braço foi cortado (perto do ombro): sem ela, de alguns ângulos aparece o tubo
   * vazado. Uma calota de tecido presa ao úmero, do tamanho da borda cortada, lê como o ombro arredondado.
   */
  private tampar(m: THREE.SkinnedMesh, fica: number[], ombro: THREE.Vector3, umero: THREE.Vector3, mat: THREE.Material) {
    // arestas de borda (de um só triângulo) junto do corte
    const arestas = new Map<string, number>();
    for (let i = 0; i < fica.length; i += 3)
      for (const [a, b] of [[fica[i], fica[i + 1]], [fica[i + 1], fica[i + 2]], [fica[i + 2], fica[i]]]) {
        const k = a < b ? `${a},${b}` : `${b},${a}`;
        arestas.set(k, (arestas.get(k) ?? 0) + 1);
      }
    const v = new THREE.Vector3();
    const borda: THREE.Vector3[] = [];
    const vistos = new Set<number>();
    for (const [k, n] of arestas) {
      if (n !== 1) continue;
      for (const i of k.split(',').map(Number)) {
        if (vistos.has(i)) continue;
        vistos.add(i);
        m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld);
        if (v.clone().sub(ombro).dot(umero) < 0.22) borda.push(v.clone());
      }
    }
    if (borda.length < 6) return;
    const dir = umero.clone().normalize();
    const c = borda.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(borda.length);
    // raio pela distância ao eixo do úmero que passa pelo centro
    const r = borda.reduce((s, b) => s + b.clone().sub(c).addScaledVector(dir, -b.clone().sub(c).dot(dir)).length(), 0) / borda.length;
    const tampa = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    tampa.scale.set(1, 0.4, 1);
    tampa.name = 'tampa-manga';
    tampa.frustumCulled = false;
    // a calota aponta para o ombro (−úmero) e entra um pouco no tubo
    const pos = c.clone().addScaledVector(dir, 0.006);
    const qMundo = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().negate());
    this.arm.updateMatrixWorld(true);
    tampa.position.copy(this.arm.worldToLocal(pos));
    tampa.quaternion.copy(this.arm.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qMundo));
    // escala do osso (o modelo pode vir escalado): compensa para manter o tamanho em metros
    const esc = this.arm.getWorldScale(new THREE.Vector3());
    tampa.scale.multiply(new THREE.Vector3(1 / esc.x, 1 / esc.y, 1 / esc.z));
    this.arm.add(tampa);
  }

  static async criar(lado: Lado, punho: THREE.Vector3) {
    return new MembroReal(await Pessoa.criar('aluno'), lado, punho);
  }

  get raiz() {
    return this.p.raiz;
  }

  /** Ponta do dedo (além do último osso, que não tem filho): segue a falange distal por 0,8 do comprimento da média. */
  private pontaDe(d: THREE.Bone[], k: number) {
    const a = d[1].getWorldPosition(new THREE.Vector3()), b = d[2].getWorldPosition(new THREE.Vector3());
    return b.clone().addScaledVector(b.clone().sub(a), 0.8 * k);
  }

  /** Dobra as falanges e recalcula os pontos de contato (no referencial da Mao). */
  posar(A: Angulos) {
    const flex = (b: THREE.Bone, ang: number) => {
      const r = this.rep.get(b)!;
      b.quaternion.copy(r.local).multiply(_q.setFromAxisAngle(r.eixo, ang));
    };
    this.dedos.forEach((d, i) => d.forEach((b, k) => flex(b, A.dedos[i][k])));
    flex(this.polegar[0], A.polegar[0] * 0.6 + (A.abd - 0.55) * 0.5);
    flex(this.polegar[1], A.polegar[1]);
    flex(this.polegar[2], A.polegar[2]);
    this.hand.updateMatrixWorld(true);

    // do mundo (relativo ao punho) para o referencial da Mao: Qcal · Qmão⁻¹
    const pulso = this.hand.getWorldPosition(new THREE.Vector3());
    const Q = this.qcal.clone().multiply(this.hand.getWorldQuaternion(new THREE.Quaternion()).invert());
    const naMao = (v: THREE.Vector3) => v.sub(pulso).applyQuaternion(Q).add(this.punho);
    const w = (b: THREE.Object3D) => b.getWorldPosition(new THREE.Vector3());
    /** direção palmar de uma falange agora */
    const palmar = (b: THREE.Bone) =>
      this.palmar0.clone().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).multiply(_q.copy(this.rep.get(b)!.mundo).invert()));
    const polpa = (i: number) => {
      const d = this.dedos[i];
      return naMao(d[2].getWorldPosition(new THREE.Vector3()).lerp(this.pontaDe(d, 1), 0.7).addScaledVector(palmar(d[2]), RAIO[i]));
    };
    const meio = (i: number, k: number) =>
      naMao(w(this.dedos[i][k]).lerp(w(this.dedos[i][k + 1]), 0.5).addScaledVector(palmar(this.dedos[i][k]), RAIO[i] * 1.15));
    const palma = naMao(w(this.hand).lerp(w(this.dedos[1][0]), 0.55)).add(_v.set(0, 0, -0.015));
    const ind = polpa(0), med = polpa(1), ane = polpa(2);
    this.cache.set('palma', palma);
    this.cache.set('pontas', ind.clone().add(med).add(ane).multiplyScalar(1 / 3));
    this.cache.set('medio-meio', meio(1, 1));
    this.cache.set('medio-ponta', med);
    this.cache.set('pinca', meio(0, 0).add(meio(1, 0)).multiplyScalar(0.5));
    this.cache.set('empunhadura', palma.clone().add(meio(1, 1)).multiplyScalar(0.5).add(_v.set(0, 0.012, 0)));
    this.cache.set('ulnar', meio(3, 0).add(_v.set(this.lado === 'D' ? 0.012 : -0.012, -0.012, 0)));
  }

  contato(qual: Contato) {
    return this.cache.get(qual)!.clone();
  }

  /**
   * Põe a mão no referencial da Mao e liga ao ombro: IK de dois ossos com os comprimentos do modelo,
   * cotovelo caindo para baixo e para fora; o antebraço divide a rotação entre o cotovelo e a mão.
   */
  ajustar(ombro: THREE.Vector3, mao: THREE.Object3D, fora: THREE.Vector3) {
    this.p.raiz.visible = mao.visible;
    if (!mao.visible) return;
    mao.updateMatrixWorld(true);
    const Qr = mao.getWorldQuaternion(new THREE.Quaternion());
    const W = this.punho.clone().applyMatrix4(mao.matrixWorld);
    const { L1, L2 } = this;
    const S = ombro.clone();
    let d = S.distanceTo(W);
    const max = L1 + L2 - 0.01;
    if (d > max) {
      S.sub(W).setLength(max).add(W);
      d = max;
    }
    const dir = W.clone().sub(S).normalize();
    const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
    const polo = new THREE.Vector3(0, -1, 0).addScaledVector(fora, 0.7);
    polo.addScaledVector(dir, -polo.dot(dir));
    if (polo.lengthSq() < 1e-6) polo.set(0, -1, 0);
    polo.normalize();
    const E = S.clone().addScaledVector(dir, a).addScaledVector(polo, h);

    // o modelo inteiro anda para o ombro ficar em S (os demais triângulos foram retirados)
    const raiz = this.p.raiz;
    raiz.updateMatrixWorld(true);
    const deslocar = S.clone().sub(this.arm.getWorldPosition(_v));
    raiz.parent?.updateMatrixWorld(true);
    const pai = raiz.parent ? raiz.parent.getWorldQuaternion(new THREE.Quaternion()).invert() : new THREE.Quaternion();
    raiz.position.add(deslocar.applyQuaternion(pai));
    raiz.updateMatrixWorld(true);

    const dorsal = new THREE.Vector3(0, 0, 1).applyQuaternion(Qr);
    const ra = this.rep.get(this.arm)!, rf = this.rep.get(this.fore)!;
    // cotovelo como dobradiça: braço e antebraço giram mantendo o eixo de flexão (sem torcer a manga);
    // a pronação fica dividida entre o cotovelo e a mão
    const dirB = E.clone().sub(S).normalize();
    const dirF = W.clone().sub(E).normalize();
    const eixo = new THREE.Vector3().crossVectors(dirB, dirF);
    const dobra = eixo.lengthSq() > 1e-4;
    eixo.normalize();
    const qB = dobra ? rotacaoDe(this.dirArm0, this.cotovelo0, dirB, eixo) : new THREE.Quaternion().setFromUnitVectors(this.dirArm0, dirB);
    mundoQ(this.arm, qB.multiply(ra.mundo));
    const qBraco = (dobra ? rotacaoDe(this.dirFore0, this.cotovelo0, dirF, eixo) : new THREE.Quaternion().setFromUnitVectors(this.dirFore0, dirF)).multiply(rf.mundo);
    const qMao = rotacaoDe(this.dirFore0, this.dorsal0, dirF, dorsal).multiply(rf.mundo);
    mundoQ(this.fore, qBraco.slerp(qMao, 0.5));
    mundoQ(this.hand, Qr.multiply(this.qcal));
  }
}
