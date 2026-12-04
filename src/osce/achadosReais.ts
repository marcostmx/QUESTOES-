/*
 * Achados clínicos na pessoa realista (MakeHuman): lesões pintadas numa cópia da textura da pele, volumes
 * moldados na malha (com as normais corrigidas) e alterações do rosto (ptose, olho desviado, paralisia facial).
 * Feito uma vez, com a pessoa em repouso e antes de entrar na cena; as posições seguem o texto de cada caso.
 */
import * as THREE from 'three';
import type { Pessoa } from '../pessoas/pessoa';
import type { Achado3d, Lado } from './visual';
import { noCorpo } from './realista';

type V3 = THREE.Vector3;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const CIMA = v(0, 1, 0);
const FRENTE = v(0, 0, 1);

/** Sorteio repetível (as lesões ficam iguais a cada abertura da estação). */
function sorteio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lado do paciente em x (a pessoa olha para +z: a direita dela fica em −x). */
const sx = (l: Lado) => (l === 'D' ? -1 : 1);

// ——— malha própria (as clonagens compartilham a geometria do modelo carregado) ———
function propria(m: THREE.Mesh) {
  if (!m.userData.geoPropria) {
    m.geometry = m.geometry.clone();
    m.userData.geoPropria = true;
  }
  return m.geometry;
}

/**
 * Percorre os vértices de uma malha no espaço do mundo, com o esqueleto na pose atual. Os modelos vêm comprimidos
 * (gltfpack): a escala real só aparece depois do esqueleto, então cada vértice é convertido pela própria mistura de
 * ossos. Se `fn` mexer no ponto ou na normal e devolver true, o vértice volta para a geometria (que vira própria).
 */
function editar(m: THREE.SkinnedMesh, fn: (pw: V3, nw: V3, i: number) => boolean | void, soLer = false) {
  m.updateMatrixWorld(true);
  const geo = soLer ? m.geometry : propria(m);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const nor = geo.attributes.normal as THREE.BufferAttribute | undefined;
  const si = geo.attributes.skinIndex as THREE.BufferAttribute | undefined;
  const sw = geo.attributes.skinWeight as THREE.BufferAttribute | undefined;
  const pele = m.isSkinnedMesh && si && sw;
  if (pele) m.skeleton.update();
  const base = pele ? m.matrixWorld.clone().multiply(m.bindMatrixInverse) : m.matrixWorld.clone();
  const bm = pele ? m.skeleton.boneMatrices : null;
  const M = new THREE.Matrix4(), B = new THREE.Matrix4(), T = new THREE.Matrix4(), Ti = new THREE.Matrix4();
  const pw = v(), nw = v();
  let mexeu = false;
  for (let i = 0; i < pos.count; i++) {
    if (pele) {
      M.elements.fill(0);
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (!w) continue;
        B.fromArray(bm!, si.getComponent(i, k) * 16);
        for (let e = 0; e < 16; e++) M.elements[e] += w * B.elements[e];
      }
      T.copy(base).multiply(M).multiply(m.bindMatrix);
    } else T.copy(base);
    pw.fromBufferAttribute(pos, i).applyMatrix4(T);
    if (nor) nw.fromBufferAttribute(nor, i).transformDirection(T);
    if (fn(pw, nw, i) && !soLer) {
      Ti.copy(T).invert();
      pw.applyMatrix4(Ti);
      pos.setXYZ(i, pw.x, pw.y, pw.z);
      if (nor) {
        nw.transformDirection(Ti);
        nor.setXYZ(i, nw.x, nw.y, nw.z);
      }
      mexeu = true;
    }
  }
  if (mexeu) {
    pos.needsUpdate = true;
    if (nor) nor.needsUpdate = true;
    geo.computeBoundingSphere();
  }
}

// ——— pintura na textura da pele ———
class Pintura {
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private W: number;
  private H: number;
  /** Cópia estática do corpo (pose de repouso) para achar o UV de cada ponto da pele. */
  private sonda: THREE.Mesh;

  private constructor(corpo: THREE.SkinnedMesh, img: CanvasImageSource & { width: number; height: number }, mapa: THREE.Texture) {
    const c = document.createElement('canvas');
    this.W = c.width = img.width;
    this.H = c.height = img.height;
    this.ctx = c.getContext('2d')!;
    this.ctx.drawImage(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.flipY = mapa.flipY;
    t.colorSpace = mapa.colorSpace;
    t.wrapS = mapa.wrapS;
    t.wrapT = mapa.wrapT;
    t.channel = mapa.channel;
    t.anisotropy = mapa.anisotropy;
    this.tex = t;
    const mat = (corpo.material as THREE.MeshStandardMaterial).clone();
    mat.map = t;
    corpo.material = mat;
    // cópia estática em coordenadas do mundo (pose de repouso), com os mesmos UVs
    const mundo = new Float32Array(corpo.geometry.attributes.position.count * 3);
    editar(corpo, (pw, _n, i) => void pw.toArray(mundo, i * 3), true);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(mundo, 3));
    geo.setAttribute('uv', corpo.geometry.attributes.uv);
    geo.setIndex(corpo.geometry.index);
    this.sonda = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  }

  static criar(corpo: THREE.SkinnedMesh) {
    const mapa = (corpo.material as THREE.MeshStandardMaterial).map;
    const img = mapa?.image as (CanvasImageSource & { width: number; height: number }) | undefined;
    if (!mapa || !img?.width) return null;
    return new Pintura(corpo, img, mapa);
  }

  /** Primeiro encontro do raio com a pele (só o corpo: braços em repouso e roupas não atrapalham). */
  private uv(origem: V3, dir: V3, deFora: boolean) {
    // de fora só vale a face externa da pele; de dentro, o avesso dela (ignora superfícies internas da órbita e da boca)
    (this.sonda.material as THREE.Material).side = deFora ? THREE.FrontSide : THREE.BackSide;
    const r = new THREE.Raycaster(origem, dir, 0, 0.6);
    const h = r.intersectObject(this.sonda, false)[0];
    return h?.uv ? { uv: h.uv.clone(), p: h.point.clone() } : null;
  }

  /** Cor da textura (e ponto da pele) onde o raio de dentro para fora encontra a pele. */
  amostra(origem: V3, dir: V3) {
    const h = this.uv(origem, dir.clone().normalize(), true);
    if (!h) return null;
    const px = this.ctx.getImageData(Math.floor(h.uv.x * this.W), Math.floor(h.uv.y * this.H), 1, 1).data;
    return { cor: [px[0], px[1], px[2]] as const, p: h.p };
  }

  /**
   * Pinta em volta do ponto da pele atingido pelo raio. No tronco e nas pernas o raio sai de dentro do corpo
   * (assim o braço não fica na frente); no rosto vem de fora (de dentro, bateria na órbita ou na boca).
   * O desenho é feito em metros: x de lado, y para cima.
   */
  pintar(origem: V3, dir: V3, desenho: (g: CanvasRenderingContext2D) => void, deFora = false) {
    const d = dir.clone().normalize();
    const base = this.uv(origem, d, deFora);
    if (!base) return null;
    // eixos tangentes; a escala metro → pixel sai de dois raios vizinhos
    let x = CIMA.clone().cross(d);
    if (x.lengthSq() < 1e-4) x = v(1, 0, 0).cross(d);
    x.normalize();
    const y = d.clone().cross(x).normalize();
    const h = 0.006;
    const viz = (e: V3) => {
      for (const s of [1, -1]) {
        const o = this.uv(origem.clone().addScaledVector(e, h * s), d, deFora);
        if (o && o.uv.distanceTo(base.uv) < 0.03) return o.uv.sub(base.uv).multiplyScalar(s / h);
      }
      return null;
    };
    const ux = viz(x), uy = viz(y);
    if (!ux || !uy) return null;
    const g = this.ctx;
    g.save();
    g.setTransform(ux.x * this.W, ux.y * this.H, uy.x * this.W, uy.y * this.H, base.uv.x * this.W, base.uv.y * this.H);
    desenho(g);
    g.restore();
    this.tex.needsUpdate = true;
    return base.p;
  }
}

/** Mancha de bordas suaves (elipse rx × ry, em metros). */
function mancha(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, cor: string, a: number, rot = 0, nitidez = 0.55) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(rx, ry);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, `rgba(${cor},${a})`);
  gr.addColorStop(nitidez, `rgba(${cor},${a * 0.85})`);
  gr.addColorStop(1, `rgba(${cor},0)`);
  g.fillStyle = gr;
  g.beginPath();
  g.arc(0, 0, 1, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** Contorno irregular fechado (lesões de borda irregular). */
function irregular(g: CanvasRenderingContext2D, r: number, rnd: () => number, n = 14, var_ = 0.35) {
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + (rnd() - 0.5) * 2 * var_ * (i % n === 0 ? 0 : 1);
    const px = Math.cos(a) * r * k, py = Math.sin(a) * r * k * 0.85;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.closePath();
}

// ——— volumes na malha ———
interface Molde {
  centro: V3;
  raio: V3; // semi-eixos (mundo, em repouso)
  amp: number; // metros (negativo afunda)
  /** só vértices cuja normal aponta para este lado */
  lado?: V3;
}

/** Desloca os vértices de todas as malhas (pele e roupa) ao longo da normal, com queda suave, e corrige as normais. */
function moldar(p: Pessoa, ms: Molde[]) {
  const g = v();
  for (const m of p.malhas()) {
    if (!m.visible || m.name === 'pernas') continue;
    editar(m, (pw, nw) => {
      let desl = 0;
      g.set(0, 0, 0);
      for (const k of ms) {
        // só a face voltada para o lado pedido, com transição suave
        const f = k.lado ? Math.max(0, Math.min(1, (nw.dot(k.lado) + 0.15) / 0.45)) : 1;
        if (f === 0) continue;
        const dx = (pw.x - k.centro.x) / k.raio.x, dy = (pw.y - k.centro.y) / k.raio.y, dz = (pw.z - k.centro.z) / k.raio.z;
        const e = dx * dx + dy * dy + dz * dz;
        if (e >= 1) continue;
        desl += k.amp * (1 - e) * (1 - e) * f;
        // gradiente de amp·w (para inclinar a normal na encosta do volume)
        const gr = k.amp * -4 * (1 - e) * f;
        g.x += (gr * dx) / k.raio.x;
        g.y += (gr * dy) / k.raio.y;
        g.z += (gr * dz) / k.raio.z;
      }
      if (desl === 0) return false;
      pw.addScaledVector(nw, desl);
      g.addScaledVector(nw, -g.dot(nw)); // só a parte tangente
      nw.sub(g).normalize();
      return true;
    });
  }
}

/**
 * Pernas à mostra abaixo do joelho. O MakeHuman apaga a pele que a roupa cobre, então a parte da calça abaixo
 * do joelho vira a perna: os triângulos saem da calça para uma malha nova com cor de pele (no mesmo esqueleto),
 * e os vértices são puxados para o contorno de uma perna (panturrilha → tornozelo). Com edema, mais grossa
 * perto do tornozelo. Se o corpo já tem a perna (saia, bermuda), não há o que trocar.
 */
function pernas(p: Pessoa, corDaPele: string, edema: boolean) {
  const jD = p.ponto('pernaD'), jE = p.ponto('pernaE');
  const pe = (L: Lado) => p.ossoPorNome(L === 'D' ? /RightFoot$/ : /LeftFoot$/)?.getWorldPosition(v()) ?? (L === 'D' ? jD : jE).clone().setY(0.08);
  const tD = pe('D'), tE = pe('E');
  const yJ = Math.max(jD.y, jE.y) - 0.02;
  const out: THREE.SkinnedMesh[] = [];
  for (const m of p.malhas()) {
    if (m.name === 'body' || /shoes/.test(m.name) || !m.geometry.index) continue;
    const ys: number[] = [];
    editar(m, (pw, _n, i) => void (ys[i] = pw.y), true);
    const idx = m.geometry.index.array;
    const cima: number[] = [], baixo: number[] = [];
    for (let k = 0; k < idx.length; k += 3) {
      const t = [idx[k], idx[k + 1], idx[k + 2]];
      (t.every(i => ys[i] < yJ) ? baixo : cima).push(...t);
    }
    if (!baixo.length) continue;
    const geo = propria(m);
    geo.setIndex(cima);
    const u = v(), c = v(), rad = v();
    editar(m, (pw, nw) => {
      if (pw.y >= yJ) return false;
      const D = pw.x < 0;
      const K = D ? jD : jE, A = D ? tD : tE;
      u.copy(A).sub(K);
      const len = u.length();
      u.normalize();
      const t = Math.max(0, Math.min(1.08, rad.copy(pw).sub(K).dot(u) / len));
      c.copy(K).addScaledVector(u, t * len);
      rad.copy(pw).sub(c);
      rad.addScaledVector(u, -rad.dot(u));
      const r0 = rad.length();
      if (r0 < 1e-4) return false;
      // contorno: joelho 5 cm, panturrilha 5,6 cm (terço de cima), tornozelo 3,4 cm de raio
      let r = t < 0.3 ? 0.05 + (0.006 * t) / 0.3 : 0.056 - (0.022 * Math.min(1, (t - 0.3) / 0.7));
      if (edema) r += 0.014 * Math.max(0, Math.min(1, (t - 0.15) / 0.6));
      pw.copy(c).addScaledVector(rad, r / r0);
      nw.copy(rad).normalize();
      return true;
    });
    // descarta triângulos compridos demais (lascas da costura que ficariam soltas ao lado da perna)
    const pos: V3[] = [];
    editar(m, (pw, _n, i) => void (pos[i] = pw.clone()), true);
    const bons: number[] = [];
    for (let k = 0; k < baixo.length; k += 3) {
      const [a, b, c] = [pos[baixo[k]], pos[baixo[k + 1]], pos[baixo[k + 2]]];
      if (Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) < 0.2) bons.push(baixo[k], baixo[k + 1], baixo[k + 2]);
    }
    const g = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(bons);
    // pele: cor da própria pessoa com leve variação (a textura nova recebe as lesões depois)
    const tela = document.createElement('canvas');
    tela.width = tela.height = 256;
    const ctx = tela.getContext('2d')!;
    ctx.fillStyle = corDaPele;
    ctx.fillRect(0, 0, 256, 256);
    const rnd = sorteio(7);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(${rnd() < 0.5 ? '120,80,60' : '255,235,220'},0.05)`;
      ctx.fillRect(rnd() * 256, rnd() * 256, 6 + rnd() * 10, 6 + rnd() * 10);
    }
    const tex = new THREE.CanvasTexture(tela);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    const corpo = p.malha(/^body$/);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, color: (corpo?.material as THREE.MeshStandardMaterial | undefined)?.color ?? 0xffffff });
    const perna = new THREE.SkinnedMesh(g, mat);
    perna.name = 'pernas';
    perna.castShadow = perna.receiveShadow = true;
    perna.boundingSphere = m.boundingSphere?.clone() ?? null;
    perna.bind(m.skeleton, m.bindMatrix);
    m.parent?.add(perna);
    out.push(perna);
  }
  return out;
}

/**
 * Cós da calça (e barra da camisa) baixado até `yLimite`: só atrás (escara sacral) ou em volta toda (abdome
 * exposto até abaixo da cicatriz umbilical). O tecido acima do limite encolhe para a linha do cós.
 */
function baixarCos(p: Pessoa, yLimite: number, zCorte = Infinity) {
  for (const m of p.malhas()) {
    if (m.name === 'body' || m.name === 'pernas' || /shoes|^top$/.test(m.name)) continue;
    editar(m, pw => {
      if (pw.z > zCorte || pw.y < yLimite || pw.y > yLimite + 0.3) return false;
      pw.y = yLimite - (pw.y - yLimite) * 0.04;
      return true;
    });
  }
}

// ——— rosto (as expressões do modelo vêm vazias: o rosto é ajustado direto nos vértices) ———
interface Olho {
  c: V3; // centro do globo ocular
  r: number; // raio
}

/** Centro e raio de cada globo ocular (da malha dos olhos). */
export function olhos(p: Pessoa): Record<Lado, Olho> | null {
  const m = p.malha(/^eyes-/);
  if (!m) return null;
  const pts: Record<Lado, V3[]> = { D: [], E: [] };
  editar(m, pw => void pts[pw.x < 0 ? 'D' : 'E'].push(pw.clone()), true);
  // centro da caixa (a média puxaria para a frente, onde a córnea tem mais vértices); raio pela largura
  const um = (ps: V3[]): Olho => {
    const b = new THREE.Box3().setFromPoints(ps);
    return { c: b.getCenter(v()), r: (b.max.x - b.min.x) / 2 };
  };
  if (!pts.D.length || !pts.E.length) return null;
  return { D: um(pts.D), E: um(pts.E) };
}

/** Boca e queixo: varre a linha média do rosto de cima para baixo e acha os lábios pela cor da textura. */
function bocaPelaCor(pintura: Pintura, o: Record<Lado, Olho>) {
  const yO = (o.D.c.y + o.E.c.y) / 2, zO = (o.D.c.z + o.E.c.z) / 2;
  let soma = 0, peso = 0, zMax = -9;
  for (let dy = 0.045; dy <= 0.11; dy += 0.002) {
    const h = pintura.amostra(v(0, yO - dy, zO + 0.15), v(0, 0, -1));
    if (!h) continue;
    const [r, g, b] = h.cor;
    const verm = r - (g + b) / 2;
    if (verm > 45) {
      soma += (yO - dy) * verm;
      peso += verm;
      zMax = Math.max(zMax, h.p.z);
    }
  }
  if (!peso) return null;
  const y = soma / peso;
  return { boca: v(0, y, zMax), queixo: v(0, y - 0.022, zMax) };
}

/**
 * Pálpebra caída: gira a pele da pálpebra (e os cílios) em torno do centro do olho, como no piscar.
 * `sup` mexe a de cima (ptose); a de baixo desce um pouco na paralisia facial periférica.
 */
function palpebra(p: Pessoa, o: Olho, ang: number, sup: boolean) {
  const q = new THREE.Quaternion();
  const rel = v();
  const ms = [p.malha(/^body$/), p.malha(/^eyelashes-/)].filter(Boolean) as THREE.SkinnedMesh[];
  for (const m of ms)
    editar(m, (pw, nw) => {
      rel.copy(pw).sub(o.c);
      if (Math.abs(rel.x) > o.r * 1.8 || rel.z < -0.002) return false;
      // só a pálpebra (à frente do globo e até ~1 raio acima/abaixo do centro), não a sobrancelha
      if (sup ? rel.y < -0.001 || rel.y > o.r * 0.8 : rel.y > 0.001 || rel.y < -o.r * 0.8) return false;
      if (rel.z < o.r * 0.45) return false;
      const d = rel.length();
      const wx = Math.max(0, Math.min(1, (o.r * 1.25 - Math.abs(rel.x)) / (o.r * 0.35)));
      // a borda da pálpebra desce inteira; a pele acima dela estica até parar perto da sobrancelha
      const h = Math.abs(rel.y);
      const w = wx * Math.max(0, Math.min(1, (o.r * 1.8 - d) / (o.r * 0.5))) * Math.max(0, Math.min(1, (o.r * 0.8 - h) / (o.r * 0.4)));
      if (!w) return false;
      q.setFromAxisAngle(v(1, 0, 0), ang * w);
      pw.copy(rel.applyQuaternion(q)).add(o.c);
      nw.applyQuaternion(q);
      return true;
    });
}

/** Sobrancelha caída (paralisia facial periférica: a testa também fica sem força). */
function sobrancelhaCaida(p: Pessoa, o: Olho) {
  const ms = [p.malha(/^body$/), p.malha(/^eyebrows-/)].filter(Boolean) as THREE.SkinnedMesh[];
  for (const m of ms)
    editar(m, pw => {
      const dx = (pw.x - o.c.x) / 0.03, dy = (pw.y - (o.c.y + 0.022)) / 0.02;
      if (pw.z < o.c.z - 0.01) return false;
      const e = dx * dx + dy * dy;
      if (e >= 1) return false;
      pw.y -= 0.004 * (1 - e) * (1 - e);
      return true;
    });
}

/** Gira os vértices de um olho (malha dos olhos) em torno do próprio centro: olhar para baixo e para fora. */
function desviarOlho(p: Pessoa, o: Olho, lado: Lado, baixo: number, fora: number) {
  const m = p.malha(/^eyes-/);
  if (!m) return;
  const alvo = v(sx(lado) * Math.sin(fora), -Math.sin(baixo), 1).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(FRENTE, alvo);
  editar(m, (pw, nw) => {
    if (Math.sign(pw.x) !== sx(lado)) return false;
    pw.sub(o.c).applyQuaternion(q).add(o.c);
    nw.applyQuaternion(q);
    return true;
  });
}

/** Canto da boca caído do lado paralisado (e puxado para o lado são). */
function bocaCaida(p: Pessoa, boca: V3, lado: Lado) {
  const corpo = p.malha(/^body$/);
  if (!corpo) return;
  const canto = v(sx(lado) * 0.024, boca.y, boca.z - 0.008);
  editar(corpo, pw => {
    if (pw.z < boca.z - 0.05) return false;
    // queda maior no canto, sumindo até ~3 cm (bochecha) e sem passar da linha média
    const dx = (pw.x - canto.x) / 0.03, dy = (pw.y - canto.y) / 0.026;
    const e = dx * dx + dy * dy;
    if (e >= 1) return false;
    const lat = Math.max(0, Math.min(1, (pw.x * sx(lado)) / 0.012));
    const w = (1 - e) * (1 - e) * lat;
    if (w === 0) return false;
    pw.y -= 0.007 * w;
    pw.x -= sx(lado) * 0.002 * w; // o lado são puxa a boca
    return true;
  });
}

/** Ponto de dentro do corpo para mirar a pele: eixo do tronco na altura do ponto do boneco. */
function eixoTronco(p: Pessoa, py: number) {
  const a = noCorpo(p, 'torso', [0, py, 0]).alvo;
  return a;
}

/** Mostra na pessoa os achados do caso (pintura, volumes e rosto). Icterícia e palidez são tinta (realista.ts). */
export function mostrarAchados(p: Pessoa, achados: Achado3d[]) {
  if (!achados.length) return;
  p.raiz.updateMatrixWorld(true);
  const corpo = p.malha(/^body$/);
  if (!corpo) return;
  const tipos = new Set(achados.map(a => a.tipo));
  const tem = (...t: Achado3d['tipo'][]) => t.some(x => tipos.has(x));
  // só o que for usar (no celular, cada passada pela malha custa)
  const pintura = tem('cullen', 'grey-turner', 'colateral', 'cianose', 'acromica', 'xantelasma', 'petequias', 'vesiculas', 'pinta', 'escara', 'facial', 'edema') ? Pintura.criar(corpo) : null;
  const olho = tem('ptose', 'facial', 'xantelasma', 'cianose', 'acromica') ? olhos(p) : null;
  const rosto = pintura && olho && tem('cianose', 'acromica', 'facial') ? bocaPelaCor(pintura, olho) : null;
  const moldes: Molde[] = [];
  const quadrilZ = (p.ponto('coxaE').z + p.ponto('coxaD').z) / 2;
  // achados do abdome: cós abaixo da cicatriz umbilical (a calça da paciente sobe até o umbigo)
  if (tem('cullen', 'grey-turner', 'colateral', 'globoso', 'hernia', 'massa'))
    baixarCos(p, noCorpo(p, 'torso', [0, 0.12, 0]).alvo.y - 0.075);
  // pernas à mostra (petéquias e edema): a cor vem da pele do pescoço
  let pinturaPernas: Pintura | null = null;
  if (tem('petequias', 'edema')) {
    const pesc = p.ponto('pescoco');
    const cor = pintura?.amostra(v(0, pesc.y + 0.02, pesc.z + 0.3), v(0, 0, -1))?.cor ?? [224, 180, 150];
    const ms = pernas(p, `rgb(${cor[0]},${cor[1]},${cor[2]})`, tipos.has('edema'));
    pinturaPernas = ms[0] ? Pintura.criar(ms[0]) : null;
    // perna do próprio corpo (saia): o edema incha a pele que já existe
    if (!ms.length && tipos.has('edema'))
      for (const L of ['D', 'E'] as const) {
        const joelho = p.ponto(L === 'D' ? 'pernaD' : 'pernaE');
        const pe = p.ossoPorNome(L === 'D' ? /RightFoot$/ : /LeftFoot$/)?.getWorldPosition(v()) ?? joelho.clone().setY(0.08);
        moldes.push({ centro: joelho.clone().lerp(pe, 0.72), raio: v(0.11, (joelho.y - pe.y) * 0.75, 0.13), amp: 0.012 });
      }
  }
  for (const a of achados) {
    const rnd = sorteio(a.tipo.length * 977 + 13);
    switch (a.tipo) {
      case 'cullen': {
        // equimose arroxeada em volta da cicatriz umbilical
        const o = eixoTronco(p, 0.12);
        pintura?.pintar(o, FRENTE, g => {
          g.globalCompositeOperation = 'multiply';
          for (let i = 0; i < 9; i++) {
            const ang = rnd() * Math.PI * 2, r = 0.012 + rnd() * 0.022;
            mancha(g, Math.cos(ang) * r, Math.sin(ang) * r, 0.016 + rnd() * 0.012, 0.012 + rnd() * 0.01, i % 3 ? '150,100,150' : '120,130,165', 0.55, rnd() * 3);
          }
        });
        break;
      }
      case 'grey-turner': {
        // equimose no flanco (lateral do abdome)
        const o = eixoTronco(p, 0.1);
        pintura?.pintar(o, v(sx(a.lado), 0, 0.15), g => {
          g.globalCompositeOperation = 'multiply';
          for (let i = 0; i < 10; i++) mancha(g, (rnd() - 0.5) * 0.06, (rnd() - 0.5) * 0.08, 0.025 + rnd() * 0.02, 0.03 + rnd() * 0.02, i % 3 ? '150,100,150' : '140,145,110', 0.55, rnd() * 3);
        });
        break;
      }
      case 'colateral': {
        // veias superficiais tortuosas no abdome, saindo da região periumbilical
        for (const [x0, ang] of [[-0.05, 2.0], [0.05, 1.1], [-0.02, 1.7], [0.03, 1.45], [-0.07, 2.4], [0.07, 0.75]] as const) {
          const o = eixoTronco(p, 0.15).setX(noCorpo(p, 'torso', [x0, 0, 0]).alvo.x);
          pintura?.pintar(o, FRENTE, g => {
            g.globalCompositeOperation = 'multiply';
            g.strokeStyle = 'rgba(120,145,190,0.55)';
            g.lineWidth = 0.0028;
            g.lineCap = 'round';
            g.beginPath();
            let x = 0, y = -0.03, d = ang;
            g.moveTo(x, y);
            for (let i = 0; i < 9; i++) {
              d += (rnd() - 0.5) * 0.8;
              x += Math.cos(d) * 0.011;
              y += Math.sin(d) * 0.011;
              g.lineTo(x, y);
            }
            g.stroke();
          });
        }
        break;
      }
      case 'globoso': {
        // abdome globoso e flancos abaulados (a ponta do volume fica à frente, as costas não mexem)
        const o = eixoTronco(p, 0.12);
        moldes.push({ centro: o.clone().add(v(0, 0, 0.08)), raio: v(0.24, 0.17, 0.16), amp: 0.045 });
        // cicatriz umbilical discretamente protrusa
        const u = noCorpo(p, 'torso', [0, 0.12, 0]).alvo;
        const pele = p.superficie(u.clone().setZ(u.z + 0.5), v(0, 0, -1));
        if (pele) moldes.push({ centro: pele, raio: v(0.014, 0.014, 0.03), amp: 0.006, lado: FRENTE });
        break;
      }
      case 'hernia':
      case 'massa': {
        const py = a.tipo === 'hernia' ? 0.2 : 0.12;
        const u = noCorpo(p, 'torso', [0, py, 0]).alvo;
        const pele = p.superficie(u.clone().setZ(u.z + 0.5), v(0, 0, -1));
        if (pele) moldes.push({ centro: pele, raio: a.tipo === 'hernia' ? v(0.04, 0.035, 0.06) : v(0.06, 0.045, 0.07), amp: a.tipo === 'hernia' ? 0.018 : 0.014, lado: FRENTE });
        break;
      }
      case 'pectus': {
        // depressão da metade inferior do esterno, mais funda perto do xifoide (abaixo da faixa da paciente)
        const u = noCorpo(p, 'torso', [0, 0.28, 0]).alvo;
        const pele = p.superficie(u.clone().setZ(u.z + 0.5), v(0, 0, -1));
        if (pele) moldes.push({ centro: pele, raio: v(0.06, 0.085, 0.13), amp: -0.03, lado: FRENTE });
        break;
      }
      case 'bocio':
      case 'linfonodo': {
        // tireoide: frente do pescoço, abaixo da cartilagem; linfonodo: fossa supraclavicular
        const pesc = p.ponto('pescoco');
        const lado = a.tipo === 'linfonodo' ? sx(a.lado) : 0;
        const ombro = p.ponto(lado < 0 ? 'bracoD' : 'bracoE');
        const alvo = a.tipo === 'bocio' ? v(0, pesc.y + 0.015, pesc.z) : v(pesc.x + (ombro.x - pesc.x) * 0.38, pesc.y - 0.012, pesc.z);
        const dir = a.tipo === 'bocio' ? FRENTE : v(lado * 0.25, 0.35, 1).normalize();
        const pele = p.superficie(alvo.clone().addScaledVector(dir, 0.4), dir.clone().negate());
        if (pele) moldes.push(a.tipo === 'bocio'
          ? { centro: pele, raio: v(0.045, 0.03, 0.05), amp: 0.02, lado: FRENTE }
          : { centro: pele, raio: v(0.022, 0.02, 0.03), amp: 0.011, lado: dir });
        break;
      }
      case 'edema':
        // feito em pernas(): mais grossas perto do tornozelo
        break;
      case 'ptose':
        // III par: pálpebra quase fechada e olho para baixo e para fora; Horner: ptose discreta
        if (!olho) break;
        palpebra(p, olho[a.lado], a.olhoFora ? 0.9 : 0.32, true);
        if (a.olhoFora) desviarOlho(p, olho[a.lado], a.lado, 0.22, 0.38);
        break;
      case 'facial':
        if (rosto) bocaCaida(p, rosto.boca, a.lado);
        if (a.testa && olho) {
          // periférica: a testa e a pálpebra de baixo também ficam sem força desse lado
          sobrancelhaCaida(p, olho[a.lado]);
          palpebra(p, olho[a.lado], 0.18, false);
        }
        break;
      case 'cianose':
        if (rosto) pintura?.pintar(rosto.boca.clone().add(v(0, 0, 0.1)), v(0, 0, -1), g => {
          g.globalCompositeOperation = 'multiply';
          mancha(g, 0, 0.002, 0.028, 0.013, '110,120,190', 0.8, 0, 0.7);
        }, true);
        break;
      case 'acromica':
        // mancha branca de ~2 cm no queixo, bordas bem delimitadas
        if (rosto) pintura?.pintar(rosto.queixo.clone().add(v(0, -0.01, 0.1)), v(0, 0.1, -1), g => {
          g.globalCompositeOperation = 'source-over';
          g.fillStyle = 'rgba(244,232,222,0.88)';
          g.translate(0.004, 0);
          irregular(g, 0.0105, rnd, 16, 0.12);
          g.fill();
        }, true);
        break;
      case 'xantelasma':
        // placas amareladas na pálpebra superior, junto ao canto interno, dos dois lados
        for (const L of ['D', 'E'] as const) {
          if (!olho) break;
          // de frente, mirando a pálpebra de cima perto do canto interno (de dentro, o raio bateria na órbita)
          const o = olho[L];
          pintura?.pintar(v(o.c.x - sx(L) * o.r * 0.55, o.c.y + 0.0045, o.c.z + 0.1), v(0, 0, -1), g => {
            g.globalCompositeOperation = 'source-over';
            mancha(g, 0, 0, 0.0065, 0.0035, '226,200,128', 0.75, 0, 0.75);
          }, true);
        }
        break;
      case 'petequias':
        // pontos vermelho-arroxeados nas pernas, sem relevo
        for (const L of ['D', 'E'] as const) {
          const joelho = p.ponto(L === 'D' ? 'pernaD' : 'pernaE');
          const pe = p.ossoPorNome(L === 'D' ? /RightFoot$/ : /LeftFoot$/)?.getWorldPosition(v()) ?? joelho.clone().setY(0.08);
          for (let k = 0; k < 6; k++) {
            const o = joelho.clone().lerp(pe, 0.12 + k * 0.14);
            for (const ang of [0, sx(L) * 0.9]) {
              const pontos = (g: CanvasRenderingContext2D) => {
                g.globalCompositeOperation = 'multiply';
                for (let i = 0; i < 16; i++) {
                  const r = 0.0018 + rnd() * 0.0014;
                  mancha(g, (rnd() - 0.5) * 0.07, (rnd() - 0.5) * 0.06, r, r, '150,30,70', 0.95, 0, 0.8);
                }
              };
              // na pele que existir ali: a perna feita da calça ou a perna do próprio corpo
              pinturaPernas?.pintar(o, v(Math.sin(ang), 0, Math.cos(ang)), pontos);
              pintura?.pintar(o, v(Math.sin(ang), 0, Math.cos(ang)), pontos);
            }
          }
        }
        break;
      case 'vesiculas': {
        // herpes-zóster: faixa no hemitórax, do esterno à linha axilar, com vesículas agrupadas sobre base avermelhada
        const o = eixoTronco(p, 0.36);
        for (let k = 0; k < 5; k++) {
          const ang = (0.25 + k * 0.28) * sx(a.lado);
          pintura?.pintar(o.clone().add(v(0, k * 0.006, 0)), v(Math.sin(ang), 0, Math.cos(ang)), g => {
            g.globalCompositeOperation = 'multiply';
            mancha(g, 0, 0, 0.03, 0.017, '220,120,120', 0.8, 0, 0.6);
            g.globalCompositeOperation = 'source-over';
            for (let i = 0; i < 11; i++) {
              const x = (rnd() - 0.5) * 0.04, y = (rnd() - 0.5) * 0.02, r = 0.0016 + rnd() * 0.0014;
              mancha(g, x, y, r * 1.5, r * 1.5, '200,70,70', 0.55, 0, 0.6);
              mancha(g, x, y, r, r, '252,238,225', 0.95, 0, 0.75);
              mancha(g, x - r * 0.3, y + r * 0.3, r * 0.35, r * 0.35, '255,255,255', 0.9, 0, 0.8);
            }
          });
        }
        break;
      }
      case 'pinta': {
        // lesão pigmentada de ~9 mm nas costas, assimétrica, bordas irregulares, castanho a negro
        const o = eixoTronco(p, 0.35).setX(noCorpo(p, 'torso', [0.05, 0, 0]).alvo.x);
        pintura?.pintar(o, v(0, 0, -1), g => {
          g.globalCompositeOperation = 'source-over';
          g.fillStyle = 'rgba(92,58,36,0.95)';
          irregular(g, 0.0045, rnd, 16, 0.4);
          g.fill();
          g.fillStyle = 'rgba(30,18,12,0.95)';
          g.translate(0.0012, 0.0006);
          irregular(g, 0.0026, rnd, 12, 0.45);
          g.fill();
        });
        break;
      }
      case 'escara': {
        // sacral: necrose escura cercada por pele perdida até a derme (borda avermelhada)
        const o = eixoTronco(p, -0.02);
        o.z = quadrilZ;
        const pele = pintura?.pintar(o, v(0, -0.15, -1), g => {
          g.globalCompositeOperation = 'source-over';
          mancha(g, 0, 0, 0.045, 0.036, '190,90,90', 0.9, 0, 0.75);
          g.fillStyle = 'rgba(28,20,16,0.97)';
          irregular(g, 0.03, rnd, 16, 0.18);
          g.fill();
        });
        if (pele) baixarCos(p, pele.y - 0.06, quadrilZ - 0.02);
        break;
      }
      case 'tonel':
        // diâmetro anteroposterior aumentado (o osso do peito já é escalado pela respiração do boneco)
        break;
    }
  }
  if (moldes.length) moldar(p, moldes);
}
