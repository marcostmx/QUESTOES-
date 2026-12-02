/*
 * Saguão 3D do hospital-escola: o avatar anda entre portas que levam às áreas do app.
 * Visual "estilizado": materiais com reflexo, luz do dia pelas janelas, sombras suaves e oclusão de
 * ambiente (na qualidade alta), mas com placas luminosas, faixas coloridas no chão e portais de jogo.
 * Three.js puro, sem React.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { estilizado } from '../osce/estilizado';
import type { Boneco } from '../osce/scene';
import { TEX, repetida, textura } from '../osce/salaOsce';
import { abaixo, config, Medidor, nivelInicial, type Nivel } from '../osce/qualidade';

export interface Destino {
  id: string;
  nome: string;
  sub: string;
  rota: string;
  cor: string;
  /** posição da porta (centro do vão, no chão) e para onde ela "olha" (normal para dentro do saguão) */
  x: number;
  z: number;
  nx: number;
  nz: number;
}

const L = 11; // meia-largura (x)
const P = 8; // meia-profundidade (z)
const ALT = 4.2;

export const DESTINOS: Destino[] = [
  { id: 'osce', nome: 'Simulador OSCE', sub: 'Estações em 3D', rota: 'osce', cor: '#3b82f6', x: -6, z: -P, nx: 0, nz: 1 },
  { id: 'questoes', nome: 'Questões', sub: 'Provas e inéditas', rota: 'praticar', cor: '#8b5cf6', x: 0, z: -P, nx: 0, nz: 1 },
  { id: 'casos', nome: 'Emergência', sub: 'Casos clínicos vivos', rota: 'casos', cor: '#ef4444', x: 6, z: -P, nx: 0, nz: 1 },
  { id: 'anatomia', nome: 'Anatomia 3D', sub: 'O corpo inteiro', rota: 'anatomia', cor: '#14b8a6', x: -L, z: -2.5, nx: 1, nz: 0 },
  { id: 'jornada', nome: 'Jornada', sub: 'Alas e chefes', rota: 'jornada', cor: '#f59e0b', x: -L, z: 3, nx: 1, nz: 0 },
  { id: 'carreira', nome: 'Carreira', sub: 'Nível e conquistas', rota: 'carreira', cor: '#22c55e', x: L, z: -2.5, nx: -1, nz: 0 },
  { id: 'biblioteca', nome: 'Biblioteca', sub: 'Materiais e resumos', rota: 'biblioteca', cor: '#a16207', x: L, z: 3, nx: -1, nz: 0 },
];

interface Caixa { x0: number; x1: number; z0: number; z1: number }
interface Npc { b: Boneco; rota?: THREE.Vector3[]; alvo: number; fase: number; vel: number; sentado?: boolean }

export interface MundoOpts {
  aparencia: { jaleco: number; esteto: number; pele: number; cabelo: number; longo: boolean };
  onPerto: (d: Destino | null) => void;
}

const S = 0.88;
const EM_PE = 0.92 * S + 0.03;

function animarAndar(b: Boneco, fase: number, v: number) {
  const a = Math.sin(fase) * 0.62 * v;
  b.hipL.rotation.x = a;
  b.hipR.rotation.x = -a;
  b.kneeL.rotation.x = Math.max(0, -Math.sin(fase)) * 0.9 * v;
  b.kneeR.rotation.x = Math.max(0, Math.sin(fase)) * 0.9 * v;
  b.armL.rotation.x = -a * 0.75;
  b.armR.rotation.x = a * 0.75;
  b.frame.position.y = Math.abs(Math.cos(fase)) * 0.025 * v;
}

function sentar(b: Boneco) {
  b.hipL.rotation.x = b.hipR.rotation.x = -Math.PI / 2;
  b.kneeL.rotation.x = b.kneeR.rotation.x = Math.PI / 2;
  b.armL.rotation.x = b.armR.rotation.x = -0.45;
}

function placa(d: Destino) {
  return textura(1024, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1d2433');
    gr.addColorStop(1, '#121826');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = d.cor;
    g.fillRect(0, 0, 26, h);
    g.beginPath();
    g.arc(118, h / 2, 62, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = 'bold 74px system-ui, "Segoe UI", Roboto, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(d.nome.slice(0, 1), 118, h / 2 + 4);
    g.textAlign = 'left';
    g.font = 'bold 82px system-ui, "Segoe UI", Roboto, sans-serif';
    g.fillText(d.nome, 206, h / 2 - 26);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.font = '500 46px system-ui, "Segoe UI", Roboto, sans-serif';
    g.fillText(d.sub, 208, h / 2 + 50);
  });
}

function letreiro() {
  return textura(2048, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.font = '800 150px system-ui, "Segoe UI", Roboto, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('HOSPITAL-ESCOLA', w / 2, h / 2 - 8);
  });
}

export class Saguao {
  private renderer: THREE.WebGLRenderer;
  private cena = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.05, 80);
  private relogio = new THREE.Clock();
  private raf = 0;
  private jogador: Boneco;
  private npcs: Npc[] = [];
  private caixas: Caixa[] = [];
  private teclas = new Set<string>();
  private joy = { x: 0, y: 0 };
  private destinoToque: THREE.Vector3 | null = null;
  private marca: THREE.Mesh;
  private chao: THREE.Mesh;
  private yaw = 0;
  private pitch = 0.24;
  private dist = 5.4;
  private fase = 0;
  private perto: Destino | null = null;
  private portas: { d: Destino; folhas: THREE.Object3D[]; portal: THREE.Mesh; abre: number }[] = [];
  private composer: EffectComposer | null = null;
  private nivel: Nivel = nivelInicial();
  private medidor = new Medidor();
  private ro: ResizeObserver;
  private arrasto: { x: number; y: number; id: number; moveu: boolean } | null = null;
  private entrando: { d: Destino; t: number; fim: () => void } | null = null;
  private tempo = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: MundoOpts,
  ) {
    const c = config(this.nivel);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: c.antialias, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(c.pixelRatio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.cena.environmentIntensity = 0.62;
    this.cena.background = new THREE.Color(0xdfe7ee);
    this.cena.fog = new THREE.Fog(0xdfe7ee, 22, 45);

    this.chao = this.construir(c.sombra);
    this.marca = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 32), new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.8, depthWrite: false }));
    this.marca.rotation.x = -Math.PI / 2;
    this.marca.visible = false;
    this.cena.add(this.marca);

    const a = opts.aparencia;
    this.jogador = estilizado({ pele: a.pele, cabelo: a.cabelo, tronco: 0x7fa7c9, calca: 0x24324a, sapato: 0x222222, jaleco: true, longo: a.longo, jalecoCor: a.jaleco, esteto: a.esteto });
    this.jogador.root.position.set(0, EM_PE, 3.6);
    this.jogador.root.rotation.y = Math.PI;
    this.sombrear(this.jogador.root);
    this.cena.add(this.jogador.root);
    this.yaw = 0;
    this.criarNpcs();

    this.seguirCamera(1); // já começa atrás do avatar
    this.ro = new ResizeObserver(() => this.redimensionar());
    this.ro.observe(canvas);
    this.redimensionar();
    this.ligarEntrada();
    const laco = () => {
      this.raf = requestAnimationFrame(laco);
      this.passo(Math.min(0.05, this.relogio.getDelta()));
    };
    laco();
  }

  // ——— cenário ———
  private sombrear(o: THREE.Object3D) {
    o.traverse(m => {
      if ((m as THREE.Mesh).isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
  }

  private bloco(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, raio = 0.02, colide = false) {
    const geo = raio > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(raio, Math.min(w, h, d) / 2.1)) : new THREE.BoxGeometry(w, h, d);
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    this.cena.add(o);
    if (colide) this.caixas.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
    return o;
  }

  private construir(tamSombra: number): THREE.Mesh {
    const std = (cor: number, rough = 0.6, metal = 0) => new THREE.MeshStandardMaterial({ color: cor, roughness: rough, metalness: metal });
    // piso polido (granilite) que reflete o ambiente
    const piso = repetida(TEX.piso(), 2 * L / 1.2, 2 * P / 1.2);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 2 * P), new THREE.MeshStandardMaterial({ map: piso, roughness: 0.26, metalness: 0.05, color: 0xe2dccf }));
    chao.rotation.x = -Math.PI / 2;
    chao.receiveShadow = true;
    this.cena.add(chao);
    // paredes, rodapé de lambri com corrimão, forro
    const pintura = new THREE.MeshStandardMaterial({ map: repetida(TEX.pintura(), 6, 2), roughness: 0.85, color: 0xf4f1ec });
    const lambri = new THREE.MeshStandardMaterial({ map: repetida(TEX.lambri(), 6, 1), roughness: 0.55 });
    const corrimao = std(0xc9ced4, 0.3, 0.6);
    const parede = (w: number, x: number, z: number, ry: number) => {
      const g = new THREE.Group();
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, ALT), pintura);
      p.position.y = ALT / 2;
      p.receiveShadow = true;
      const lb = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.05), lambri);
      lb.position.set(0, 0.525, 0.005);
      const cr = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.06), corrimao);
      cr.position.set(0, 0.95, 0.04);
      g.add(p, lb, cr);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      this.cena.add(g);
    };
    parede(2 * L, 0, -P, 0);
    parede(2 * P, -L, 0, Math.PI / 2);
    parede(2 * P, L, 0, -Math.PI / 2);
    // fundo (sul): fachada de vidro com caixilhos e luz do dia
    const vidro = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.35, emissive: 0xbfe0ff, emissiveIntensity: 0.9 });
    const fach = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, ALT), vidro);
    fach.position.set(0, ALT / 2, P);
    fach.rotation.y = Math.PI;
    this.cena.add(fach);
    const caix = std(0x5b6673, 0.35, 0.5);
    for (let x = -L; x <= L + 0.01; x += 2.2) this.bloco(0.08, ALT, 0.12, caix, x, ALT / 2, P - 0.04, 0);
    this.bloco(2 * L, 0.08, 0.12, caix, 0, 2.7, P - 0.04, 0);
    this.caixas.push({ x0: -L - 1, x1: L + 1, z0: P - 0.3, z1: P + 1 }, { x0: -L - 1, x1: L + 1, z0: -P - 1, z1: -P + 0.3 }, { x0: -L - 1, x1: -L + 0.3, z0: -P, z1: P }, { x0: L - 0.3, x1: L + 1, z0: -P, z1: P });
    const forro = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 2 * P), new THREE.MeshStandardMaterial({ map: repetida(TEX.forro(), 2 * L / 1.25, 2 * P / 1.25), roughness: 0.9 }));
    forro.rotation.x = Math.PI / 2;
    forro.position.y = ALT;
    this.cena.add(forro);
    // luminárias embutidas e claraboia
    const luz = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e8, emissiveIntensity: 1.6 });
    for (let x = -8; x <= 8; x += 4) for (let z = -5; z <= 5; z += 5) this.bloco(1.2, 0.03, 0.6, luz, x, ALT - 0.02, z, 0);
    const clara = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd8ecff, emissiveIntensity: 1.3 }));
    clara.rotation.x = Math.PI / 2;
    clara.position.set(0, ALT - 0.01, 1);
    this.cena.add(clara);

    // luz: céu + sol entrando pela fachada
    this.cena.add(new THREE.HemisphereLight(0xeef4ff, 0xb9ab9a, 0.5));
    const sol = new THREE.DirectionalLight(0xffe6c4, 2.9);
    sol.position.set(-6, 9, 14);
    sol.target.position.set(0, 0, 0);
    sol.castShadow = true;
    sol.shadow.mapSize.set(tamSombra, tamSombra);
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.02;
    Object.assign(sol.shadow.camera, { left: -14, right: 14, top: 12, bottom: -12, near: 1, far: 40 });
    this.cena.add(sol, sol.target);

    // painel de ripas de madeira atrás do letreiro
    const ripa = new THREE.MeshStandardMaterial({ map: TEX.madeira('#b98a5e', '#8a6038', true), roughness: 0.5 });
    for (let x = -4.4; x <= 4.4; x += 0.22) this.bloco(0.14, 1.05, 0.06, ripa, x, 3.55, -P + 0.05, 0.01);
    // letreiro do hospital
    const let_ = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.8), new THREE.MeshBasicMaterial({ map: letreiro(), transparent: true, color: 0x1f2a44 }));
    let_.position.set(0, 3.55, -P + 0.1);
    this.cena.add(let_);

    // portas, placas, faixas no chão e portais
    const madeira = new THREE.MeshStandardMaterial({ map: TEX.madeira('#c9a378', '#9a7752', true), roughness: 0.45 });
    for (const d of DESTINOS) {
      const g = new THREE.Group();
      g.position.set(d.x + d.nx * 0.01, 0, d.z + d.nz * 0.01);
      g.rotation.y = Math.atan2(d.nx, d.nz);
      const cor = new THREE.Color(d.cor);
      const moldura = std(0xa7afb7, 0.32, 0.75);
      const add = (o: THREE.Mesh) => (g.add(o), (o.castShadow = o.receiveShadow = true), o);
      add(new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.16, 0.2, 2, 0.03), moldura)).position.set(0, 2.42, 0.05);
      for (const s of [-1, 1]) add(new THREE.Mesh(new RoundedBoxGeometry(0.14, 2.5, 0.2, 2, 0.03), moldura)).position.set(s * 1.08, 1.25, 0.05);
      // folhas da porta (deslizam ao chegar perto)
      const folhas: THREE.Object3D[] = [];
      for (const s of [-1, 1]) {
        const f = new THREE.Group();
        const placaPorta = add(new THREE.Mesh(new RoundedBoxGeometry(1.0, 2.32, 0.05, 2, 0.02), madeira));
        placaPorta.position.set(0, 1.17, 0);
        const visor = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.6), new THREE.MeshPhysicalMaterial({ color: 0xbfd2de, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.6 }));
        visor.position.set(0, 1.45, 0.027);
        const pux = add(new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.42, 0.05, 2, 0.012), std(0xcfd5db, 0.25, 0.9)));
        pux.position.set(-s * 0.38, 1.05, 0.05);
        f.add(placaPorta, visor, pux);
        f.position.set(s * 0.5, 0, 0);
        g.add(f);
        folhas.push(f);
      }
      // filete na cor da área, sobre a porta
      const filete = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.04, 0.02), new THREE.MeshStandardMaterial({ color: cor, roughness: 0.5 }));
      filete.position.set(0, 2.52, 0.16);
      g.add(filete);
      // fundo escuro atrás da porta (corredor)
      const fundo = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.35), new THREE.MeshBasicMaterial({ color: 0x0f1626 }));
      fundo.position.set(0, 1.17, -0.06);
      g.add(fundo);
      // placa luminosa
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: placa(d), emissive: 0xffffff, emissiveMap: placa(d), emissiveIntensity: 0.32, roughness: 0.35 }));
      pl.position.set(0, 3.0, 0.12);
      g.add(pl);
      // portal no chão (pulsa quando o avatar chega perto)
      const portal = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 48, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
      portal.rotation.x = -Math.PI / 2;
      portal.rotation.z = Math.PI;
      portal.position.set(0, 0.012, 0.1);
      portal.visible = false;
      g.add(portal);
      this.cena.add(g);
      this.portas.push({ d, folhas, portal, abre: 0 });
      this.tapete(d, cor);
    }

    // recepção (canto sudoeste), com computador e balcão
    const balcao = std(0xf4f6f8, 0.4);
    const tampo = new THREE.MeshStandardMaterial({ map: TEX.madeira('#b98a5e', '#8a6038'), roughness: 0.35 });
    this.bloco(3.2, 1.05, 0.7, balcao, -6.6, 0.525, 4.6, 0.05, true);
    this.bloco(0.7, 1.05, 1.8, balcao, -8.35, 0.525, 3.85, 0.05, true);
    this.bloco(3.4, 0.06, 0.85, tampo, -6.6, 1.08, 4.6, 0.02);
    this.bloco(0.85, 0.06, 1.9, tampo, -8.35, 1.08, 3.85, 0.02);
    this.bloco(0.5, 0.32, 0.03, std(0x1f2937, 0.3), -6.4, 1.3, 4.95, 0.01).rotation.y = Math.PI;
    const faixaRec = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.14), new THREE.MeshStandardMaterial({ color: 0x6b7f93, roughness: 0.4, metalness: 0.3 }));
    faixaRec.position.set(-6.6, 0.8, 4.24);
    faixaRec.rotation.y = Math.PI;
    this.cena.add(faixaRec);

    // canteiro central com árvore
    const pedra = std(0xd9d3c7, 0.7);
    const canteiro = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.3, 0.5, 40), pedra);
    canteiro.position.set(0, 0.25, 0.8);
    canteiro.castShadow = canteiro.receiveShadow = true;
    this.cena.add(canteiro);
    const terra = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.04, 40), std(0x4b3a2a, 0.95));
    terra.position.set(0, 0.5, 0.8);
    this.cena.add(terra);
    this.caixas.push({ x0: -1.35, x1: 1.35, z0: -0.55, z1: 2.15 });
    const tronco = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 2.2, 12), std(0x6b4a2f, 0.9));
    tronco.position.set(0, 1.6, 0.8);
    tronco.castShadow = true;
    this.cena.add(tronco);
    const folhas = [0x2f5e34, 0x3b6e3c, 0x456f35, 0x2c5531].map(c => std(c, 0.92));
    // copa: muitos tufos pequenos, tons variados e superfície irregular
    let semente = 7;
    const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
    const tufo = (r: number) => {
      const ico = new THREE.IcosahedronGeometry(r, 3);
      ico.deleteAttribute('uv');
      ico.deleteAttribute('normal');
      const g = mergeVertices(ico); // vértices compartilhados: superfície lisa, não facetada
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const k = 1 + (rnd() - 0.5) * 0.35;
        p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.85, p.getZ(i) * k);
      }
      g.computeVertexNormals();
      return g;
    };
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd()) * 0.85, y = 2.4 + rnd() * 1.0;
      const b = new THREE.Mesh(tufo(0.22 + rnd() * 0.22), folhas[i % folhas.length]);
      b.position.set(Math.cos(a) * rr, y, 0.8 + Math.sin(a) * rr);
      b.castShadow = true;
      this.cena.add(b);
    }
    for (const [ang, alt] of [[0.6, 2.0], [2.4, 2.2], [4.2, 1.9]]) {
      const galho = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 0.9, 8), std(0x5b402a, 0.9));
      galho.position.set(Math.cos(ang) * 0.25, alt + 0.3, 0.8 + Math.sin(ang) * 0.25);
      galho.rotation.set(Math.sin(ang) * 0.7, 0, -Math.cos(ang) * 0.7);
      this.cena.add(galho);
    }
    // bancos de espera (sudeste) e vasos
    const assento = new THREE.MeshStandardMaterial({ map: TEX.napa('#4a5561'), roughness: 0.55 });
    const ferro = std(0x9aa3ad, 0.35, 0.7);
    for (const z of [4.2, 5.6]) {
      this.bloco(3.0, 0.08, 0.5, assento, 6.6, 0.46, z, 0.03, true);
      this.bloco(3.0, 0.42, 0.07, assento, 6.6, 0.72, z + 0.24, 0.03);
      for (const x of [5.3, 7.9]) this.bloco(0.06, 0.44, 0.44, ferro, x, 0.22, z, 0.01);
    }
    const vaso = std(0xe8e2d6, 0.5);
    for (const [x, z] of [[-9.8, -6.8], [9.8, -6.8], [-3.2, -6.9], [3.2, -6.9], [9.8, 6.9]]) {
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.6, 20), vaso);
      v.position.set(x, 0.3, z);
      v.castShadow = v.receiveShadow = true;
      this.cena.add(v);
      for (let i = 0; i < 7; i++) {
        const f = new THREE.Mesh(tufo(0.16 + rnd() * 0.08), folhas[i % folhas.length]);
        f.position.set(x + Math.cos(i * 1.3) * 0.17, 0.72 + (i % 3) * 0.17 + rnd() * 0.08, z + Math.sin(i * 1.3) * 0.17);
        f.castShadow = true;
        this.cena.add(f);
      }
      this.caixas.push({ x0: x - 0.35, x1: x + 0.35, z0: z - 0.35, z1: z + 0.35 });
    }
    // colunas
    const coluna = std(0xeceae5, 0.55);
    for (const [x, z] of [[-4, -3.6], [4, -3.6], [-4, 4.6], [4, 4.6]]) this.bloco(0.6, ALT, 0.6, coluna, x, ALT / 2, z, 0.08, true);
    return chao;
  }

  /** Capacho na frente de cada porta (sóbrio, como os de hospital). */
  private tapete(d: Destino, _cor: THREE.Color) {
    const g = new THREE.Group();
    g.position.set(d.x + d.nx * 0.95, 0.004, d.z + d.nz * 0.95);
    g.rotation.y = Math.atan2(d.nx, d.nz);
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.008, 1.1, 2, 0.004), new THREE.MeshStandardMaterial({ map: TEX.pisoRug(), color: 0x55595e, roughness: 0.95 }));
    base.receiveShadow = true;
    g.add(base);
    this.cena.add(g);
  }

  private criarNpcs() {
    const P_ = (x: number, z: number) => new THREE.Vector3(x, EM_PE, z);
    const add = (o: Parameters<typeof estilizado>[0], npc: Omit<Npc, 'b'>, pos: THREE.Vector3, ry = 0) => {
      const b = estilizado(o);
      b.root.position.copy(pos);
      b.root.rotation.y = ry;
      this.sombrear(b.root);
      this.cena.add(b.root);
      this.npcs.push({ b, ...npc });
      return b;
    };
    // recepcionista atrás do balcão
    add({ pele: 0xd9a066, cabelo: 0x1f140c, tronco: 0x4f7fa8, calca: 0x2a3446, sapato: 0x222222, longo: true }, { alvo: 0, fase: 0, vel: 0 }, P_(-6.6, 5.25), Math.PI);
    // pacientes esperando nos bancos
    for (const [x, z, pele, tronco, longo] of [[5.9, 4.2, 0xc68642, 0x8c5a4a, false], [7.3, 4.2, 0xe2b48c, 0x5f6e57, true], [6.6, 5.6, 0x8d5524, 0x4f5d78, false]] as const) {
      const b = add({ pele, cabelo: 0x2b1a10, tronco, calca: 0x3d4b5c, sapato: 0x333333, longo }, { alvo: 0, fase: Math.random() * 6, vel: 0, sentado: true }, new THREE.Vector3(x, 0.56, z - 0.05), Math.PI);
      sentar(b);
    }
    // estudantes e enfermeira circulando
    add({ pele: 0xe0ac69, cabelo: 0x5a3d2b, tronco: 0x9ccbe8, calca: 0x24324a, sapato: 0x222222, jaleco: true }, { rota: [P_(-7, -4), P_(-2, -5.5), P_(-2, -2), P_(-7, -1.5)], alvo: 0, fase: 0, vel: 1.1 }, P_(-7, -4));
    add({ pele: 0xc68642, cabelo: 0x111111, tronco: 0xb7c3cf, calca: 0x2a2a2a, sapato: 0x3a3a3a, jaleco: true, longo: true }, { rota: [P_(7, -5), P_(2.5, -5.2), P_(2.5, -1.8), P_(7.5, -1.5)], alvo: 1, fase: 2, vel: 1.0 }, P_(7, -5));
    add({ pele: 0xa66a3f, cabelo: 0x2b1a10, tronco: 0x5eaaa8, calca: 0x5eaaa8, sapato: 0xffffff }, { rota: [P_(-9.2, 1), P_(-9.2, -6.2), P_(-5, -6.6), P_(-5, 2.6)], alvo: 0, fase: 1, vel: 1.25 }, P_(-9.2, 1));
  }

  // ——— entrada (teclado, toque, arrasto) ———
  private ligarEntrada() {
    const down = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA/.test((e.target as HTMLElement)?.tagName ?? '')) return;
      this.teclas.add(e.key.toLowerCase());
    };
    const up = (e: KeyboardEvent) => this.teclas.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    const c = this.canvas;
    c.addEventListener('pointerdown', e => {
      this.arrasto = { x: e.clientX, y: e.clientY, id: e.pointerId, moveu: false };
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', e => {
      const a = this.arrasto;
      if (!a || a.id !== e.pointerId) return;
      const dx = e.clientX - a.x, dy = e.clientY - a.y;
      if (Math.hypot(dx, dy) > 4) a.moveu = true;
      if (!a.moveu) return;
      this.yaw -= dx * 0.006;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.12, 1.05);
      a.x = e.clientX;
      a.y = e.clientY;
    });
    c.addEventListener('pointerup', e => {
      const a = this.arrasto;
      this.arrasto = null;
      if (!a || a.moveu) return;
      // toque rápido no chão: anda até lá
      const r = c.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
      const h = ray.intersectObject(this.chao)[0];
      if (h) {
        this.destinoToque = h.point.clone();
        this.marca.position.set(h.point.x, 0.015, h.point.z);
        this.marca.visible = true;
      }
    });
    c.addEventListener('wheel', e => {
      this.dist = THREE.MathUtils.clamp(this.dist + e.deltaY * 0.004, 3, 10);
      e.preventDefault();
    }, { passive: false });
    this.desligarTeclas = () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }
  private desligarTeclas = () => {};

  /** Só para testes: põe o avatar num ponto. */
  teleportar(x: number, z: number) {
    this.jogador.root.position.set(x, EM_PE, z);
  }

  /** Joystick do celular (x para os lados, y para trás/frente; -1..1). */
  joystick(x: number, y: number) {
    this.joy = { x, y };
    if (x || y) this.destinoToque = null;
  }

  /** Entra pela porta mais próxima (anima a porta e a câmera, depois chama `fim`). */
  entrar(fim: () => void) {
    if (!this.perto || this.entrando) return;
    this.entrando = { d: this.perto, t: 0, fim };
  }

  // ——— laço ———
  private passo(dt: number) {
    this.tempo += dt;
    if (this.medidor.quadro(dt)) {
      const n = abaixo(this.nivel);
      if (n) {
        this.nivel = n;
        this.renderer.setPixelRatio(config(n).pixelRatio);
        if (!config(n).posProcesso) {
          this.composer?.dispose();
          this.composer = null;
        }
        this.redimensionar();
      }
    }
    this.moverJogador(dt);
    this.moverNpcs(dt);
    this.animarPortas(dt);
    this.seguirCamera(dt);
    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.cena, this.camera);
  }

  private moverJogador(dt: number) {
    const b = this.jogador;
    const pos = b.root.position;
    let dir = new THREE.Vector3();
    if (this.entrando) {
      const d = this.entrando.d;
      this.entrando.t += dt;
      dir.set(d.x - pos.x, 0, d.z - pos.z);
      if (this.entrando.t > 1.1) {
        const f = this.entrando.fim;
        this.entrando = null;
        f();
        return;
      }
    } else {
      // teclado/joystick relativos à câmera
      const f = (this.teclas.has('w') || this.teclas.has('arrowup') ? 1 : 0) - (this.teclas.has('s') || this.teclas.has('arrowdown') ? 1 : 0) - this.joy.y;
      const l = (this.teclas.has('d') || this.teclas.has('arrowright') ? 1 : 0) - (this.teclas.has('a') || this.teclas.has('arrowleft') ? 1 : 0) + this.joy.x;
      if (f || l) {
        this.destinoToque = null;
        this.marca.visible = false;
        const fw = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        const rt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        dir.addScaledVector(fw, f).addScaledVector(rt, l);
      } else if (this.destinoToque) {
        dir.set(this.destinoToque.x - pos.x, 0, this.destinoToque.z - pos.z);
        if (dir.length() < 0.15) {
          this.destinoToque = null;
          this.marca.visible = false;
          dir.set(0, 0, 0);
        }
      }
    }
    const correndo = this.teclas.has('shift');
    const v = Math.min(1, dir.length());
    if (v > 0.01) {
      dir.normalize();
      const vel = (correndo ? 4.2 : 2.8) * v * dt;
      const novo = pos.clone().addScaledVector(dir, vel);
      if (!this.colide(novo.x, pos.z)) pos.x = novo.x;
      if (!this.colide(pos.x, novo.z)) pos.z = novo.z;
      const alvoRot = Math.atan2(dir.x, dir.z);
      let dr = alvoRot - b.root.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      b.root.rotation.y += dr * Math.min(1, dt * 12);
      this.fase += dt * (correndo ? 11 : 8.5) * v;
      animarAndar(b, this.fase, v);
    } else {
      animarAndar(b, this.fase, 0);
      b.chest.scale.set(1 + 0.012 * Math.sin(this.tempo * 2), 1, 1 + 0.02 * Math.sin(this.tempo * 2));
    }
    this.piscar(b, 0);
    // porta mais próxima
    let melhor: Destino | null = null;
    let md = 2.6;
    for (const d of DESTINOS) {
      const dd = Math.hypot(pos.x - (d.x + d.nx * 1.0), pos.z - (d.z + d.nz * 1.0));
      if (dd < md) {
        md = dd;
        melhor = d;
      }
    }
    if (melhor !== this.perto) {
      this.perto = melhor;
      this.opts.onPerto(melhor);
    }
  }

  private piscar(b: Boneco, semente: number) {
    const t = (this.tempo + semente) % 3.7;
    for (const o of b.olhos) o.scale.y = t < 0.12 ? 0.15 : 1;
  }

  private colide(x: number, z: number) {
    const r = 0.3;
    return this.caixas.some(c => x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1);
  }

  private moverNpcs(dt: number) {
    this.npcs.forEach((n, i) => {
      this.piscar(n.b, i * 1.3);
      if (n.sentado || !n.rota) {
        n.b.chest.scale.set(1 + 0.012 * Math.sin(this.tempo * 2 + i), 1, 1 + 0.02 * Math.sin(this.tempo * 2 + i));
        return;
      }
      const p = n.b.root.position;
      const alvo = n.rota[n.alvo];
      const d = new THREE.Vector3(alvo.x - p.x, 0, alvo.z - p.z);
      if (d.length() < 0.2) {
        n.alvo = (n.alvo + 1) % n.rota.length;
        return;
      }
      d.normalize();
      // desvia do jogador
      const j = this.jogador.root.position;
      if (Math.hypot(j.x - p.x, j.z - p.z) < 0.9) return animarAndar(n.b, n.fase, 0);
      p.addScaledVector(d, n.vel * dt);
      let dr = Math.atan2(d.x, d.z) - n.b.root.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      n.b.root.rotation.y += dr * Math.min(1, dt * 6);
      n.fase += dt * 7.5 * n.vel;
      animarAndar(n.b, n.fase, 0.85);
    });
  }

  private animarPortas(dt: number) {
    const p = this.jogador.root.position;
    for (const porta of this.portas) {
      const d = porta.d;
      const perto = Math.hypot(p.x - d.x, p.z - d.z) < 2.6 || this.entrando?.d === d;
      porta.abre = THREE.MathUtils.clamp(porta.abre + (perto ? dt * 2.5 : -dt * 2), 0, 1);
      const k = porta.abre * porta.abre * (3 - 2 * porta.abre);
      porta.folhas.forEach((f, i) => (f.position.x = (i === 0 ? -1 : 1) * (0.5 + k * 0.92)));
      const m = porta.portal.material as THREE.MeshBasicMaterial;
      m.opacity = this.perto === d ? 0.45 + 0.3 * Math.sin(this.tempo * 5) : 0.28;
    }
  }

  private seguirCamera(dt: number) {
    const alvo = this.jogador.root.position.clone();
    alvo.y = 1.75;
    const dist = this.entrando ? this.dist * 0.6 : this.dist;
    const pos = new THREE.Vector3(
      alvo.x + Math.sin(this.yaw) * Math.cos(this.pitch) * dist,
      alvo.y + Math.sin(this.pitch) * dist,
      alvo.z + Math.cos(this.yaw) * Math.cos(this.pitch) * dist,
    );
    // não atravessa as paredes
    pos.x = THREE.MathUtils.clamp(pos.x, -L + 0.4, L - 0.4);
    pos.z = THREE.MathUtils.clamp(pos.z, -P + 0.4, P - 0.4);
    pos.y = Math.min(pos.y, ALT - 0.3);
    this.camera.position.lerp(pos, Math.min(1, dt * 6));
    this.camera.lookAt(alvo);
  }

  private redimensionar() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 62 : 50;
    this.camera.updateProjectionMatrix();
    if (config(this.nivel).posProcesso && this.renderer.capabilities.isWebGL2) {
      if (!this.composer) {
        try {
          const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
          const c = new EffectComposer(this.renderer, rt);
          c.addPass(new RenderPass(this.cena, this.camera));
          const ao = new GTAOPass(this.cena, this.camera, w, h);
          ao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.6, thickness: 1.4, scale: 1.1, samples: 16, distanceFallOff: 1 });
          ao.blendIntensity = 0.85;
          c.addPass(ao);
          c.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.5, 0.92));
          c.addPass(new OutputPass());
          this.composer = c;
        } catch {
          this.composer = null;
        }
      }
      this.composer?.setPixelRatio(this.renderer.getPixelRatio());
      this.composer?.setSize(w, h);
    }
  }

  destruir() {
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.desligarTeclas();
    this.composer?.dispose();
    this.cena.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        for (const mat of ([] as THREE.Material[]).concat(m.material)) {
          for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
          mat.dispose();
        }
      }
    });
    this.cena.environment?.dispose();
    this.renderer.dispose();
  }
}
