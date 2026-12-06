/*
 * Visor 3D da anatomia (three.js puro, sem React).
 * Cada camada (esqueleto, músculos, órgãos…) vira UMA malha com o atributo `parte` (índice da peça);
 * a cor e o estado de cada peça ficam numa textura 1×N lida no shader. Assim mudar o estado de uma
 * peça (esconder, destacar, deixar transparente) é só atualizar a textura, sem refazer geometria.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { PASTA, type Camada, type CamadaId, type Sexo } from './catalogo';

/** Estado de cada peça (no canal alfa da textura). */
export const E = { oculto: 0, normal: 1, fantasma: 2, selecionado: 3, certo: 4, errado: 5 } as const;
export type Estado = (typeof E)[keyof typeof E];

export interface Alvo { camada: CamadaId; indice: number }

interface CamadaVis {
  def: Camada;
  malha: THREE.Mesh;
  fantasma: THREE.Mesh;
  tex: THREE.DataTexture;
  estados: Uint8Array;
  /** x, y, z, raio de cada peça (calculado da geometria). */
  esferas: Float32Array;
  /** As peças desta camada ficam transparentes por padrão (a pele). */
  translucida: boolean;
  ligada: boolean;
  opacas: number;
  fantasmas: number;
}

const COR_PADRAO: Record<CamadaId, string> = {
  pele: '#e0ac8a',
  esqueleto: '#e8dfc8',
  musculos: '#b8473f',
  orgaos: '#d48a75',
  vasos: '#c23b3b',
  nervos: '#e6c84a',
  ligamentos: '#c9d2d8',
};

function material(tex: THREE.DataTexture, fantasma: boolean, opacidade: number) {
  const m = new THREE.MeshStandardMaterial({
    roughness: 0.6,
    metalness: 0,
    transparent: fantasma,
    opacity: fantasma ? opacidade : 1,
    depthWrite: !fantasma,
  });
  m.onBeforeCompile = sh => {
    sh.uniforms.estadoTex = { value: tex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float parte;\nflat varying float vParte;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvParte = parte;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D estadoTex;\nflat varying float vParte;')
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `vec4 est = texelFetch(estadoTex, ivec2(int(vParte + 0.5), 0), 0);
        int e = int(est.a * 255.0 + 0.5);
        ${fantasma ? 'if (e != 2) discard;' : 'if (e == 0 || e == 2) discard;'}
        vec3 base = est.rgb;
        if (e == 3) base = mix(base, vec3(1.0, 0.78, 0.2), 0.5);
        if (e == 4) base = vec3(0.16, 0.72, 0.36);
        if (e == 5) base = vec3(0.88, 0.24, 0.2);
        vec4 diffuseColor = vec4( base, opacity );`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (e >= 3) totalEmissiveRadiance += base * 0.25;');
  };
  m.customProgramCacheKey = () => (fantasma ? 'anatomia-fantasma' : 'anatomia');
  return m;
}

/**
 * Monta a MeshBVH num worker (no celular levava ~0,5 s travando a tela por camada). Como na montagem local, a
 * árvore reordena os triângulos só na cópia da CPU (a da GPU não muda). Sem worker, monta aqui mesmo.
 */
function arvoreDeBusca(geo: THREE.BufferGeometry) {
  const local = () => void (geo.boundsTree ??= new MeshBVH(geo));
  const idx = geo.index!;
  let w: Worker;
  try {
    w = new Worker(new URL('./bvh.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return void setTimeout(local, 50);
  }
  w.onmessage = ({ data }: MessageEvent<ReturnType<typeof MeshBVH.serialize>>) => {
    w.terminate();
    if (geo.boundsTree) return;
    (idx.array as Uint32Array).set(data.index as Uint32Array);
    geo.boundsTree = MeshBVH.deserialize(data, geo, { setIndex: false });
  };
  w.onerror = () => {
    w.terminate();
    local();
  };
  const position = (geo.getAttribute('position').array as Float32Array).slice();
  const index = (idx.array as Uint32Array).slice();
  w.postMessage({ position, index }, [position.buffer, index.buffer]);
}

/** Junta as malhas de um glTF numa geometria só, em coordenadas do mundo, com o atributo `parte`. */
function achatar(gltf: GLTF, indice: (nome: string) => number, deslocamento: number): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const json = gltf.parser.json as { nodes?: { name?: string }[] };
  gltf.scene.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  gltf.scene.traverse(o => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry;
    const pos = g.getAttribute('position');
    let nor = g.getAttribute('normal');
    if (!nor) {
      g.computeVertexNormals();
      nor = g.getAttribute('normal');
    }
    const parte = g.getAttribute('_part');
    let fixo = -1;
    if (!parte) {
      const no = gltf.parser.associations.get(m)?.nodes;
      fixo = indice((no !== undefined && json.nodes?.[no]?.name) || m.name);
      if (fixo < 0) return;
    }
    const n = pos.count;
    const P = new Float32Array(n * 3);
    const N = new Float32Array(n * 3);
    const A = new Float32Array(n);
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      P[i * 3] = v.x;
      P[i * 3 + 1] = v.y;
      P[i * 3 + 2] = v.z;
      v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      N[i * 3] = v.x;
      N[i * 3 + 1] = v.y;
      N[i * 3 + 2] = v.z;
      A[i] = parte ? deslocamento + parte.getX(i) : fixo;
    }
    const ng = new THREE.BufferGeometry();
    ng.setAttribute('position', new THREE.BufferAttribute(P, 3));
    ng.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    ng.setAttribute('parte', new THREE.BufferAttribute(A, 1));
    ng.userData.temParte = !!parte;
    if (g.index) ng.setIndex(new THREE.BufferAttribute(new Uint32Array(g.index.array), 1));
    else ng.setIndex([...Array(n).keys()]);
    out.push(ng);
    g.dispose();
  });
  return out;
}

export interface VisorOpts {
  onSelecao?: (alvo: Alvo | null) => void;
}

export class Visor {
  readonly renderer: THREE.WebGLRenderer;
  readonly cena = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly controles: OrbitControls;
  private camadas = new Map<string, CamadaVis>();
  private carregando = new Map<string, Promise<void>>();
  private sexo: Sexo = 'M';
  private sujo = true;
  private raf = 0;
  private voo: { de: THREE.Vector3; para: THREE.Vector3; alvoDe: THREE.Vector3; alvoPara: THREE.Vector3; inicio: number } | null = null;
  private observador: ResizeObserver;
  private loader: GLTFLoader;
  private corte: THREE.Plane | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: VisorOpts = {},
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.localClippingEnabled = true;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.cena.environmentIntensity = 0.55;
    const sol = new THREE.DirectionalLight(0xffffff, 1.6);
    sol.position.set(1.5, 3, 2.5);
    const contra = new THREE.DirectionalLight(0xdfe8ff, 0.7);
    contra.position.set(-2, 1.5, -2.5);
    this.cena.add(sol, contra, new THREE.HemisphereLight(0xffffff, 0x8a7a70, 0.5));

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.01, 30);
    this.controles = new OrbitControls(this.camera, canvas);
    this.controles.enableDamping = true;
    this.controles.dampingFactor = 0.12;
    this.controles.minDistance = 0.12;
    this.controles.maxDistance = 6;
    this.controles.zoomToCursor = true;
    this.controles.addEventListener('change', () => (this.sujo = true));
    this.enquadrarCorpo(false);

    this.loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    this.observador = new ResizeObserver(() => this.redimensionar());
    this.observador.observe(canvas.parentElement ?? canvas);
    this.redimensionar();
    this.ligarToque();
    const laco = () => {
      this.raf = requestAnimationFrame(laco);
      this.passo();
    };
    laco();
  }

  // ——— câmera ———
  enquadrarCorpo(animado = true) {
    const alvo = new THREE.Vector3(0, 0.95, 0);
    const pos = new THREE.Vector3(0, 1.05, 3.7);
    if (animado) this.voar(pos, alvo);
    else {
      this.camera.position.copy(pos);
      this.controles.target.copy(alvo);
      this.sujo = true;
    }
  }

  /** Gira a câmera para uma vista padrão mantendo a distância. */
  vista(lado: 'frente' | 'costas' | 'direita' | 'esquerda') {
    const t = this.controles.target.clone();
    const d = this.camera.position.distanceTo(t);
    const dir = { frente: [0, 0, 1], costas: [0, 0, -1], direita: [-1, 0, 0], esquerda: [1, 0, 0] }[lado];
    this.voar(new THREE.Vector3(t.x + dir[0] * d, t.y + 0.05 * d, t.z + dir[2] * d), t);
  }

  focar(alvo: Alvo) {
    const c = this.camadas.get(this.chave(alvo.camada));
    if (!c) return;
    const i = alvo.indice * 4;
    const centro = new THREE.Vector3(c.esferas[i], c.esferas[i + 1], c.esferas[i + 2]);
    const raio = Math.max(c.esferas[i + 3], 0.03);
    const dir = this.camera.position.clone().sub(this.controles.target).normalize();
    this.voar(centro.clone().addScaledVector(dir, this.distanciaPara(raio)), centro);
  }

  /** Distância para a esfera caber na tela, nos dois sentidos (no celular em pé, a largura é que limita). */
  private distanciaPara(raio: number) {
    const v = THREE.MathUtils.degToRad(this.camera.fov);
    const h = 2 * Math.atan(Math.tan(v / 2) * this.camera.aspect);
    return THREE.MathUtils.clamp((raio / Math.sin(Math.min(v, h) / 2)) * 1.15, 0.2, 4.5);
  }

  /** Enquadra várias peças juntas (um órgão inteiro). `folga` > 1 afasta a câmera (mostra a região em volta). */
  focarVarios(alvos: Alvo[], folga = 1) {
    const caixa = new THREE.Box3();
    for (const a of alvos) {
      const c = this.camadas.get(this.chave(a.camada));
      if (!c) continue;
      const i = a.indice * 4;
      const r = c.esferas[i + 3];
      caixa.expandByPoint(new THREE.Vector3(c.esferas[i] - r, c.esferas[i + 1] - r, c.esferas[i + 2] - r));
      caixa.expandByPoint(new THREE.Vector3(c.esferas[i] + r, c.esferas[i + 1] + r, c.esferas[i + 2] + r));
    }
    if (caixa.isEmpty()) return;
    const centro = caixa.getCenter(new THREE.Vector3());
    const raio = Math.max(caixa.getSize(new THREE.Vector3()).length() / 2 / Math.sqrt(3), 0.03);
    const dir = this.camera.position.clone().sub(this.controles.target).normalize();
    this.voar(centro.clone().addScaledVector(dir, Math.min(4.5, this.distanciaPara(raio) * folga)), centro);
  }

  /** Dica: leva a câmera para perto da região das peças (sempre mais perto do que está agora). */
  aproximarDe(alvos: Alvo[]) {
    const caixa = new THREE.Box3();
    for (const a of alvos) {
      const c = this.camadas.get(this.chave(a.camada));
      if (!c) continue;
      const i = a.indice * 4;
      caixa.expandByPoint(new THREE.Vector3(c.esferas[i], c.esferas[i + 1], c.esferas[i + 2]));
    }
    if (caixa.isEmpty()) return;
    const centro = caixa.getCenter(new THREE.Vector3());
    const atual = this.camera.position.distanceTo(this.controles.target);
    const raio = Math.max(caixa.getSize(new THREE.Vector3()).length() / 2, 0.03);
    const d = Math.max(0.2, Math.min(this.distanciaPara(raio) * 3, atual * 0.7));
    const dir = this.camera.position.clone().sub(this.controles.target).normalize();
    this.voar(centro.clone().addScaledVector(dir, d), centro);
  }

  private voar(para: THREE.Vector3, alvoPara: THREE.Vector3) {
    this.voo = { de: this.camera.position.clone(), para, alvoDe: this.controles.target.clone(), alvoPara, inicio: performance.now() };
  }

  private passo() {
    if (this.voo) {
      const v = this.voo;
      const t = Math.min(1, (performance.now() - v.inicio) / 600); // 0,6 s em qualquer aparelho
      const k = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(v.de, v.para, k);
      this.controles.target.lerpVectors(v.alvoDe, v.alvoPara, k);
      if (t >= 1) this.voo = null;
      this.sujo = true;
    }
    if (this.controles.update()) this.sujo = true;
    if (!this.sujo) return;
    this.sujo = false;
    this.renderer.render(this.cena, this.camera);
  }

  private folgaPx = 0;
  private redimensionar() {
    const el = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, el.clientWidth);
    const h = Math.max(1, el.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // folga no topo (um cartão cobrindo a cena): o centro da vista desce metade da folga
    if (this.folgaPx > 0) this.camera.setViewOffset(w, h + this.folgaPx, 0, 0, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.sujo = true;
  }

  /** Reserva espaço no topo da cena (px) para um cartão, descendo o centro da vista. */
  folgaTopo(px: number) {
    if (px === this.folgaPx) return;
    this.folgaPx = px;
    this.redimensionar();
  }

  // ——— camadas ———
  private chave(id: CamadaId, sexo = this.sexo) {
    return sexo + ':' + id;
  }

  carregada(id: CamadaId, sexo = this.sexo) {
    return this.camadas.has(this.chave(id, sexo));
  }

  carregar(def: Camada, sexo: Sexo, progresso?: (fracao: number) => void): Promise<void> {
    const k = this.chave(def.id, sexo);
    if (this.camadas.has(k)) return Promise.resolve();
    const emCurso = this.carregando.get(k);
    if (emCurso) return emCurso;
    const p = (async () => {
      const porChave = new Map(def.partes.map((p, i) => [p.k, i]));
      const recebidos = def.arquivos.map(() => 0);
      const geos: THREE.BufferGeometry[] = [];
      let desloc = 0;
      for (const [j, arq] of def.arquivos.entries()) {
        const gltf = await this.loader.loadAsync(PASTA + arq, ev => {
          recebidos[j] = ev.loaded;
          progresso?.(Math.min(0.99, recebidos.reduce((a, b) => a + b, 0) / def.bytes));
        });
        const doArquivo = achatar(gltf, nome => porChave.get(nome) ?? -1, desloc);
        geos.push(...doArquivo);
        // nos arquivos de malha única, as peças do próximo arquivo vêm depois das deste
        if (doArquivo.length === 1 && doArquivo[0].userData.temParte) {
          const a = doArquivo[0].getAttribute('parte');
          let max = -1;
          for (let i = 0; i < a.count; i++) max = Math.max(max, a.getX(i));
          desloc = max + 1;
        }
      }
      const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (!geo) throw new Error('camada vazia');
      geos.forEach(g => g !== geo && g.dispose());
      geo.computeBoundingSphere();
      this.montarCamada(def, sexo, geo);
      progresso?.(1);
    })();
    this.carregando.set(k, p);
    p.catch(() => this.carregando.delete(k));
    return p;
  }

  private montarCamada(def: Camada, sexo: Sexo, geo: THREE.BufferGeometry) {
    const n = def.partes.length;
    const dados = new Uint8Array(n * 4);
    const cor = new THREE.Color();
    def.partes.forEach((p, i) => {
      cor.set(p.cor ?? COR_PADRAO[def.id]);
      dados[i * 4] = Math.round(cor.r * 255);
      dados[i * 4 + 1] = Math.round(cor.g * 255);
      dados[i * 4 + 2] = Math.round(cor.b * 255);
    });
    const tex = new THREE.DataTexture(dados, n, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.NearestFilter;
    const translucida = def.id === 'pele';
    const estados = new Uint8Array(n).fill(translucida ? E.fantasma : E.normal);
    // esferas envolventes por peça
    const pos = geo.getAttribute('position');
    const par = geo.getAttribute('parte');
    const min = new Float32Array(n * 3).fill(Infinity);
    const max = new Float32Array(n * 3).fill(-Infinity);
    for (let i = 0; i < pos.count; i++) {
      const j = par.getX(i) * 3;
      for (let e = 0; e < 3; e++) {
        const x = pos.getComponent(i, e);
        if (x < min[j + e]) min[j + e] = x;
        if (x > max[j + e]) max[j + e] = x;
      }
    }
    const esferas = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const a = i * 3;
      if (!isFinite(min[a])) continue;
      esferas[i * 4] = (min[a] + max[a]) / 2;
      esferas[i * 4 + 1] = (min[a + 1] + max[a + 1]) / 2;
      esferas[i * 4 + 2] = (min[a + 2] + max[a + 2]) / 2;
      esferas[i * 4 + 3] = Math.hypot(max[a] - min[a], max[a + 1] - min[a + 1], max[a + 2] - min[a + 2]) / 2;
    }
    const malha = new THREE.Mesh(geo, material(tex, false, 1));
    const fantasma = new THREE.Mesh(geo, material(tex, true, translucida ? 0.2 : 0.12));
    fantasma.renderOrder = translucida ? 3 : 2;
    this.cena.add(malha, fantasma);
    const c: CamadaVis = { def, malha, fantasma, tex, estados, esferas, translucida, ligada: sexo === this.sexo, opacas: 0, fantasmas: 0 };
    this.camadas.set(this.chave(def.id, sexo), c);
    this.enviar(c);
    this.aplicarCorte();
    // árvore de busca para o toque ser rápido mesmo com centenas de milhares de triângulos
    malha.raycast = acceleratedRaycast;
    arvoreDeBusca(geo);
  }

  private enviar(c: CamadaVis) {
    const d = c.tex.image.data as Uint8Array;
    let opacas = 0;
    let fantasmas = 0;
    for (let i = 0; i < c.estados.length; i++) {
      const e = c.estados[i];
      d[i * 4 + 3] = e;
      if (e === E.fantasma) fantasmas++;
      else if (e !== E.oculto) opacas++;
    }
    c.opacas = opacas;
    c.fantasmas = fantasmas;
    this.visibilidade(c);
    c.tex.needsUpdate = true;
    this.sujo = true;
  }

  /** Só desenha a passada que tem alguma peça (a transparente custa caro com muitos triângulos). */
  private visibilidade(c: CamadaVis) {
    c.malha.visible = c.ligada && c.opacas > 0;
    c.fantasma.visible = c.ligada && c.fantasmas > 0;
  }

  /** Liga/desliga uma camada já carregada. */
  mostrar(id: CamadaId, ligada: boolean) {
    const c = this.camadas.get(this.chave(id));
    if (!c) return;
    c.ligada = ligada;
    this.visibilidade(c);
    this.sujo = true;
  }

  visivel(id: CamadaId) {
    return !!this.camadas.get(this.chave(id))?.ligada;
  }

  trocarSexo(sexo: Sexo) {
    this.sexo = sexo;
    for (const [k, c] of this.camadas)
      if (!k.startsWith(sexo + ':')) {
        c.ligada = false;
        this.visibilidade(c);
      }
    this.sujo = true;
  }

  /** Define o estado de todas as peças carregadas do sexo atual. */
  aplicar(fn: (camada: CamadaId, indice: number, translucida: boolean) => Estado) {
    for (const [k, c] of this.camadas) {
      if (!k.startsWith(this.sexo + ':')) continue;
      for (let i = 0; i < c.estados.length; i++) c.estados[i] = fn(c.def.id, i, c.translucida);
      this.enviar(c);
    }
  }

  /** Raio (m) da esfera que envolve a peça; 0 se a camada não está carregada. */
  raio(alvo: Alvo): number {
    return this.camadas.get(this.chave(alvo.camada))?.esferas[alvo.indice * 4 + 3] ?? 0;
  }

  estado(alvo: Alvo): Estado | undefined {
    return this.camadas.get(this.chave(alvo.camada))?.estados[alvo.indice] as Estado | undefined;
  }

  /** Plano de corte horizontal (altura em metros) ou null para tirar. */
  cortar(altura: number | null, lado: 'acima' | 'abaixo' = 'acima') {
    this.corte = altura === null ? null : new THREE.Plane(new THREE.Vector3(0, lado === 'acima' ? -1 : 1, 0), lado === 'acima' ? altura : -altura);
    this.aplicarCorte();
  }

  private aplicarCorte() {
    for (const c of this.camadas.values())
      for (const m of [c.malha.material, c.fantasma.material] as THREE.Material[]) {
        m.clippingPlanes = this.corte ? [this.corte] : null;
        m.side = this.corte ? THREE.DoubleSide : THREE.FrontSide;
        m.needsUpdate = true;
      }
    this.sujo = true;
  }

  // ——— toque ———
  private ligarToque() {
    let ini: { x: number; y: number; t: number } | null = null;
    this.canvas.addEventListener('pointerdown', e => (ini = { x: e.clientX, y: e.clientY, t: performance.now() }));
    this.canvas.addEventListener('pointerup', e => {
      if (!ini) return;
      const longe = Math.hypot(e.clientX - ini.x, e.clientY - ini.y) > 7;
      const lento = performance.now() - ini.t > 450;
      ini = null;
      if (longe || lento) return;
      this.opts.onSelecao?.(this.tocar(e.clientX, e.clientY));
    });
  }

  private ray = new THREE.Raycaster();
  tocar(x: number, y: number): Alvo | null {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
    return this.primeiraPeca();
  }

  /** A peça pode ser vista (não está escondida atrás de outra) de pelo menos um lado? */
  alcancavel(alvo: Alvo): boolean {
    const c = this.camadas.get(this.chave(alvo.camada));
    if (!c) return false;
    const i = alvo.indice * 4;
    const centro = new THREE.Vector3(c.esferas[i], c.esferas[i + 1], c.esferas[i + 2]);
    for (const d of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 0.6, 0.8], [0, -0.6, 0.8]]) {
      const dir = new THREE.Vector3(...d).normalize();
      this.ray.set(centro.clone().addScaledVector(dir, 2.5), dir.negate());
      const a = this.primeiraPeca();
      if (a && a.camada === alvo.camada && a.indice === alvo.indice) return true;
    }
    return false;
  }

  private primeiraPeca(): Alvo | null {
    const porMalha = new Map<THREE.Object3D, CamadaVis>();
    for (const c of this.camadas.values()) if (c.malha.visible) porMalha.set(c.malha, c); // só as que têm peça opaca
    const hits = this.ray.intersectObjects([...porMalha.keys()], false);
    for (const h of hits) {
      if (this.corte && this.corte.distanceToPoint(h.point) < 0) continue;
      const c = porMalha.get(h.object)!;
      const i = c.malha.geometry.getAttribute('parte').getX(h.face!.a);
      const e = c.estados[i];
      if (e === E.oculto || e === E.fantasma) continue;
      return { camada: c.def.id, indice: i };
    }
    return null;
  }

  /** Posição na tela (px, relativa ao canvas) do centro de uma peça, para rótulos. */
  naTela(alvo: Alvo): { x: number; y: number } | null {
    const c = this.camadas.get(this.chave(alvo.camada));
    if (!c) return null;
    const i = alvo.indice * 4;
    const v = new THREE.Vector3(c.esferas[i], c.esferas[i + 1], c.esferas[i + 2]).project(this.camera);
    if (v.z > 1) return null;
    const r = this.canvas.getBoundingClientRect();
    return { x: ((v.x + 1) / 2) * r.width, y: ((1 - v.y) / 2) * r.height };
  }

  /** Foto da tela atual (para testes e compartilhar). */
  foto(): string {
    this.renderer.render(this.cena, this.camera);
    return this.canvas.toDataURL('image/png');
  }

  destruir() {
    cancelAnimationFrame(this.raf);
    this.observador.disconnect();
    this.controles.dispose();
    for (const c of this.camadas.values()) {
      c.malha.geometry.dispose();
      (c.malha.material as THREE.Material).dispose();
      (c.fantasma.material as THREE.Material).dispose();
      c.tex.dispose();
    }
    this.cena.environment?.dispose();
    this.renderer.dispose();
  }
}
