/*
 * Saguão 3D do hospital-escola: o avatar anda entre portas que levam às áreas do app.
 * Visual "estilizado": materiais com reflexo, luz do dia pelas janelas, sombras suaves e oclusão de
 * ambiente (na qualidade alta), mas com placas luminosas, faixas coloridas no chão e portais de jogo.
 * Three.js puro, sem React.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { consolidar, manterSeparado } from '../osce/consolidar';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pessoa, preCarregar, type NomePessoa } from '../pessoas/pessoa';
import { TEX, repetida, textura } from '../osce/salaOsce';
import { abaixo, config, Medidor, nivelInicial, type Nivel } from '../osce/qualidade';
import { decorar, type Decor } from './decor';
import { storage } from '../app/core/store';

const CHAVE_CAMERA = 'pr.v2.saguao.camera';
const lerCamera = () => storage.read<'1' | '3'>(CHAVE_CAMERA) !== '3';
/** altura dos olhos na primeira pessoa */
const OLHOS = 1.6;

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

/** altura do assento dos bancos de espera */
const ASSENTO = 0.5;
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
interface Figura { root: THREE.Group; p: Pessoa | null }
interface Npc extends Figura {
  rota?: THREE.Vector3[];
  alvo: number;
  fase: number;
  vel: number;
  sentado?: boolean;
  nome?: NomePessoa;
  jaleco?: number;
  /** versão leve (de longe) e completa (carregada quando o jogador chega perto) */
  longe?: Pessoa;
  perto?: Pessoa;
  pedido?: boolean;
}

/** a partir de que distância a pessoa troca para a versão completa */
const PERTO = 4.5;

export interface MundoOpts {
  aparencia: { jaleco: number; esteto: number; pele: number; cabelo: number; longo: boolean };
  onPerto: (d: Destino | null) => void;
}


/** Sinalização discreta: painel claro, texto grafite e um filete na cor da área. */
function placa(d: Destino) {
  return textura(1024, 256, (g, w, h) => {
    g.fillStyle = '#f5f3ef';
    g.fillRect(0, 0, w, h);
    g.fillStyle = d.cor;
    g.fillRect(0, h - 14, w, 14);
    g.beginPath();
    g.arc(70, h / 2 - 6, 18, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1f2a37';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.font = '600 76px system-ui, "Segoe UI", Roboto, sans-serif';
    g.fillText(d.nome, 116, h / 2 - 34);
    g.fillStyle = '#6b7280';
    g.font = '400 42px system-ui, "Segoe UI", Roboto, sans-serif';
    g.fillText(d.sub, 118, h / 2 + 40);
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
  private jogador: Figura = { root: new THREE.Group(), p: null };
  private npcs: Npc[] = [];
  private caixas: Caixa[] = [];
  private teclas = new Set<string>();
  private joy = { x: 0, y: 0 };
  private destinoToque: THREE.Vector3 | null = null;
  private marca: THREE.Mesh;
  private chao: THREE.Mesh;
  private decor!: Decor;
  /** visão em primeira pessoa (padrão) ou câmera atrás do avatar */
  private primeira = lerCamera();
  private olhar = -0.05;
  private balanco = 0;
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
  private parado = false;
  private quadro = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: MundoOpts,
  ) {
    const c = config(this.nivel);
    // sempre com antisserrilhado e nunca abaixo de 1,25× (abaixo disso o saguão fica "pixelizado")
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.resolucao());
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    // sombra suave só na qualidade alta (no celular a padrão é bem mais barata)
    this.renderer.shadowMap.type = this.nivel === 'alta' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    // sombras redesenhadas ~20 vezes por segundo (as pessoas andam devagar)
    this.renderer.shadowMap.autoUpdate = false;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.cena.environmentIntensity = 0.62;
    this.cena.background = new THREE.Color(0xdfe7ee);
    this.cena.fog = new THREE.Fog(0xdfe7ee, 22, 45);

    this.chao = this.construir(Math.min(2048, Math.max(1024, c.sombra * 2)));
    this.marca = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 32), new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.8, depthWrite: false }));
    this.marca.rotation.x = -Math.PI / 2;
    this.marca.visible = false;
    this.cena.add(this.marca);

    const a = opts.aparencia;
    // entra pela porta de vidro e vê o saguão inteiro, com a árvore à esquerda
    this.jogador.root.position.set(2.4, 0, 6.6);
    this.jogador.root.rotation.y = Math.PI + 0.3;
    this.cena.add(this.jogador.root);
    this.yaw = 0.3;
    this.carregarAvatar();
    void preCarregar(['recepcionista', 'paciente-m', 'paciente-f', 'aluna', 'aluno', 'avaliador'], true);
    this.consolidar();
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

  private resolucao() {
    const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
    return Math.min(dpr, Math.max(1.25, config(this.nivel).pixelRatio));
  }

  /** O corpo do avatar só é carregado quando aparece (terceira pessoa). */
  private avatarPedido = false;
  private carregarAvatar() {
    if (this.primeira || this.avatarPedido) return;
    this.avatarPedido = true;
    const a = this.opts.aparencia;
    void Pessoa.criar(a.longo ? 'aluna' : 'aluno', { jaleco: a.jaleco }).then(p => {
      if (this.parado) return;
      this.jogador.p = p;
      p.raiz.visible = !this.primeira;
      this.jogador.root.add(p.raiz);
    });
  }

  /** Alterna entre primeira e terceira pessoa; devolve true se ficou em primeira. */
  alternarCamera() {
    this.primeira = !this.primeira;
    storage.write(CHAVE_CAMERA, this.primeira ? '1' : '3');
    if (this.primeira) this.yaw = this.jogador.root.rotation.y + Math.PI;
    else this.carregarAvatar();
    if (this.jogador.p) this.jogador.p.raiz.visible = !this.primeira;
    this.redimensionar();
    this.seguirCamera(1);
    return this.primeira;
  }
  get emPrimeiraPessoa() {
    return this.primeira;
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
    const mats = new Map<string, THREE.MeshStandardMaterial>();
    const std = (cor: number, rough = 0.6, metal = 0) => {
      const k = `${cor}|${rough}|${metal}`;
      let m = mats.get(k);
      if (!m) mats.set(k, (m = new THREE.MeshStandardMaterial({ color: cor, roughness: rough, metalness: metal })));
      return m;
    };
    // piso, móveis, quadros, plantas, TV, relógio (ver decor.ts)
    this.decor = decorar(this.cena, L, P, ALT, this.renderer.capabilities.getMaxAnisotropy());
    this.caixas.push(...this.decor.caixas);
    const chao = this.decor.piso;
    // paredes brancas lisas com rodapé de pedra; a parede norte é toda revestida de madeira clara
    const pintura = new THREE.MeshStandardMaterial({ map: repetida(TEX.pintura(), 6, 2), roughness: 0.8, color: 0xfbfaf7 });
    const revest = TEX.madeira('#cfa982', '#a98058', true);
    revest.wrapS = revest.wrapT = THREE.RepeatWrapping;
    revest.repeat.set(2 * L / 0.9, 1);
    const madeiraParede = new THREE.MeshStandardMaterial({ map: revest, roughness: 0.55 });
    const rodape = std(0xbdb6aa, 0.3);
    const parede = (w: number, x: number, z: number, ry: number, mat: THREE.Material = pintura) => {
      const g = new THREE.Group();
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, ALT), mat);
      p.position.y = ALT / 2;
      p.receiveShadow = true;
      const rd = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.02), rodape);
      rd.position.set(0, 0.05, 0.01);
      rd.receiveShadow = true;
      g.add(p, rd);
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      this.cena.add(g);
    };
    parede(2 * L, 0, -P, 0, madeiraParede);
    // juntas verticais do revestimento (sombra fina entre os painéis)
    const junta = std(0x6e5236, 0.8);
    for (let x = -L + 0.9; x < L; x += 0.9) this.bloco(0.012, ALT, 0.004, junta, x, ALT / 2, -P + 0.003, 0);
    parede(2 * P, -L, 0, Math.PI / 2);
    parede(2 * P, L, 0, -Math.PI / 2);
    // fundo (sul): fachada de vidro com caixilhos e luz do dia
    const vidro = new THREE.MeshPhysicalMaterial({ color: 0xdcecf5, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.14, depthWrite: false });
    const fach = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, ALT), vidro);
    fach.position.set(0, ALT / 2, P);
    fach.rotation.y = Math.PI;
    this.cena.add(fach);
    const caix = std(0x5b6673, 0.35, 0.5);
    for (let x = -L; x <= L + 0.01; x += 2.2) if (Math.abs(x) > 1.3) this.bloco(0.08, ALT, 0.12, caix, x, ALT / 2, P - 0.04, 0);
    this.bloco(2 * L, 0.08, 0.12, caix, 0, 2.7, P - 0.04, 0);
    this.caixas.push({ x0: -L - 1, x1: L + 1, z0: P - 0.3, z1: P + 1 }, { x0: -L - 1, x1: L + 1, z0: -P - 1, z1: -P + 0.3 }, { x0: -L - 1, x1: -L + 0.3, z0: -P, z1: P }, { x0: L - 0.3, x1: L + 1, z0: -P, z1: P });
    // forro de gesso liso (sem placas), com spots embutidos
    const forro = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 2 * P), std(0xf6f5f2, 0.92));
    forro.rotation.x = Math.PI / 2;
    forro.position.y = ALT;
    this.cena.add(forro);
    // luminárias embutidas e claraboia
    const luz = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e8, emissiveIntensity: 1.6 });
    // (a faixa norte do forro é de ripas de madeira; as luminárias ficam no resto)
    for (let x = -9; x <= 9.01; x += 2) {
      for (let z = -0.6; z <= 7; z += 1.6) {
        if (Math.hypot(x, z - 1) < 2.6) continue; // claraboia
        const spot = new THREE.Mesh(new THREE.CircleGeometry(0.07, 16), luz);
        spot.rotation.x = Math.PI / 2;
        spot.position.set(x, ALT - 0.005, z);
        this.cena.add(spot);
        const aro = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.095, 16), std(0xd8d6d0, 0.4, 0.5));
        aro.rotation.x = Math.PI / 2;
        aro.position.set(x, ALT - 0.004, z);
        this.cena.add(aro);
      }
    }
    const clara = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd8ecff, emissiveIntensity: 1.3 }));
    clara.rotation.x = Math.PI / 2;
    clara.position.set(0, ALT - 0.01, 1);
    this.cena.add(clara);

    // luz: céu + sol entrando pela fachada
    this.cena.add(new THREE.HemisphereLight(0xfff8ee, 0xd6ccbd, 0.62));
    const sol = new THREE.DirectionalLight(0xffe6c4, 2.9);
    sol.position.set(-6, 9, 14);
    sol.target.position.set(0, 0, 0);
    sol.castShadow = true;
    sol.shadow.mapSize.set(tamSombra, tamSombra);
    sol.shadow.bias = -0.0006;
    sol.shadow.normalBias = 0.05;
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
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: placa(d), emissive: 0xffffff, emissiveMap: placa(d), emissiveIntensity: 0.12, roughness: 0.4 }));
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
      for (const f of folhas) f.traverse(o => (o.userData.dinamico = true));
      this.portas.push({ d, folhas, portal, abre: 0 });
      this.tapete(d, cor);
    }

    // recepção (canto sudoeste), com computador e balcão
    const balcao = std(0xf2f0ec, 0.3);
    const tampo = std(0xfbfbf9, 0.16);
    this.bloco(3.2, 1.05, 0.7, balcao, -6.6, 0.525, 4.6, 0.05, true);
    this.bloco(0.7, 1.05, 1.8, balcao, -8.35, 0.525, 3.85, 0.05, true);
    this.bloco(3.4, 0.06, 0.85, tampo, -6.6, 1.08, 4.6, 0.02);
    this.bloco(0.85, 0.06, 1.9, tampo, -8.35, 1.08, 3.85, 0.02);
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
    // colunas
    // colunas redondas revestidas de pedra clara, com anel de madeira na base
    const coluna = std(0xf1efea, 0.32);
    const anelCol = new THREE.MeshStandardMaterial({ map: TEX.madeira('#b98a5e', '#8a6038'), roughness: 0.45 });
    for (const [x, z] of [[-4, -3.6], [4, -3.6], [-4, 4.6], [4, 4.6]]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, ALT, 32), coluna);
      c.position.set(x, ALT / 2, z);
      c.castShadow = c.receiveShadow = true;
      this.cena.add(c);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 32), anelCol);
      b.position.set(x, 0.25, z);
      b.castShadow = b.receiveShadow = true;
      this.cena.add(b);
      this.caixas.push({ x0: x - 0.36, x1: x + 0.36, z0: z - 0.36, z1: z + 0.36 });
    }
    return chao;
  }

  /** Junta as peças estáticas do cenário (ver osce/consolidar). */
  private consolidar() {
    manterSeparado(this.chao, this.marca);
    consolidar(this.cena);
  }

  /** Capacho na frente de cada porta (sóbrio, como os de hospital). */
  private tapete(d: Destino, _cor: THREE.Color) {
    const g = new THREE.Group();
    g.position.set(d.x + d.nx * 0.95, 0.004, d.z + d.nz * 0.95);
    g.rotation.y = Math.atan2(d.nx, d.nz);
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.008, 1.1, 2, 0.004), new THREE.MeshStandardMaterial({ map: TEX.pisoRug(), color: 0x9a968f, roughness: 0.95 }));
    base.receiveShadow = true;
    g.add(base);
    this.cena.add(g);
  }

  private criarNpcs() {
    const P_ = (x: number, z: number) => new THREE.Vector3(x, 0, z);
    const add = (nome: NomePessoa, npc: Omit<Npc, 'root' | 'p'>, pos: THREE.Vector3, ry = 0, jaleco?: number) => {
      const n: Npc = { root: new THREE.Group(), p: null, nome, jaleco, ...npc };
      n.root.position.copy(pos);
      n.root.rotation.y = ry;
      this.cena.add(n.root);
      this.npcs.push(n);
      void this.carregarNpc(n, true);
    };
    // recepcionista atrás do balcão e duas pessoas na fila
    add('recepcionista', { alvo: 0, fase: 0, vel: 0 }, P_(-6.6, 5.25), Math.PI);
    add('paciente-f', { alvo: 0, fase: 0, vel: 0 }, P_(-6.4, 3.75), 0);
    add('aluno', { alvo: 0, fase: 0, vel: 0 }, P_(-6.2, 2.85), 0.1);
    // esperando nas cadeiras (de frente umas para as outras, com a mesa no meio)
    add('paciente-m', { alvo: 0, fase: 0, vel: 0, sentado: true }, P_(5.4, 1.26), Math.PI);
    add('aluna', { alvo: 0, fase: 0, vel: 0, sentado: true }, P_(6.6, 1.26), Math.PI);
    add('paciente-f', { alvo: 0, fase: 0, vel: 0, sentado: true }, P_(6.0, -0.86), 0);
    // dois conversando perto da biblioteca
    add('avaliador', { alvo: 0, fase: 0, vel: 0 }, P_(8.3, 5.1), -2.3);
    add('aluno', { alvo: 0, fase: 0, vel: 0 }, P_(7.6, 4.5), 0.85, 0xf4f4f2);
    // circulando
    add('aluna', { rota: [P_(7, -5), P_(2.5, -5.2), P_(2.5, -1.8), P_(7.5, -1.6)], alvo: 1, fase: 2, vel: 1.0 }, P_(7, -5), 0, 0xf4f4f2);
    add('avaliador', { rota: [P_(-7, -4), P_(-2, -5.5), P_(-2, -2), P_(-7, -1.5)], alvo: 0, fase: 0, vel: 1.05 }, P_(-7, -4));
    add('aluno', { rota: [P_(-2.6, 5.4), P_(2.7, 5.4), P_(2.7, -1.0), P_(-2.7, -1.0)], alvo: 1, fase: 1, vel: 1.1 }, P_(-2.6, 5.4), 0, 0xf4f4f2);
  }

  private async carregarNpc(n: Npc, leve: boolean) {
    const p = await Pessoa.criar(n.nome!, { leve, ...(n.jaleco === undefined ? {} : { jaleco: n.jaleco }) });
    if (this.parado) return;
    if (n.sentado) {
      const quadril = p.alturaQuadril; // medido de pé, antes de ir para a cena
      p.sentar();
      n.root.position.y = ASSENTO - (quadril - 0.07);
    }
    p.vida(0.01, true);
    if (leve) n.longe = p;
    else n.perto = p;
    p.raiz.visible = false;
    n.root.add(p.raiz);
    this.lodNpc(n);
  }

  /** Mostra a versão completa de quem está perto (de longe, a leve basta). */
  private lodNpc(n: Npc) {
    const j = this.jogador.root.position;
    const d = Math.hypot(n.root.position.x - j.x, n.root.position.z - j.z);
    if (d < PERTO && !n.pedido) {
      n.pedido = true;
      void this.carregarNpc(n, false);
    }
    // histerese para não ficar trocando na fronteira
    const usarPerto = n.perto && (d < PERTO || (n.p === n.perto && d < PERTO + 1.5));
    const alvo = (usarPerto ? n.perto : n.longe) ?? n.longe ?? n.perto ?? null;
    if (alvo === n.p) return;
    if (n.p) n.p.raiz.visible = false;
    if (alvo) alvo.raiz.visible = true;
    n.p = alvo;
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
      if (this.primeira) {
        // olhar em volta: arrastar para a direita vira para a direita; para cima, olha para cima
        this.yaw -= dx * 0.005;
        this.olhar = THREE.MathUtils.clamp(this.olhar - dy * 0.004, -1.1, 1.0);
      } else {
        this.yaw -= dx * 0.006;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, 0.12, 1.05);
      }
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
      if (this.primeira) return;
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
    this.jogador.root.position.set(x, 0, z);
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
        this.renderer.setPixelRatio(this.resolucao());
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
    this.decor.passo(this.tempo);
    if (++this.quadro % 3 === 0) this.renderer.shadowMap.needsUpdate = true;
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
      if (this.primeira && dir.lengthSq() > 0.01) {
        // vira a cabeça para a porta
        let dy = Math.atan2(-dir.x, -dir.z) - this.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        this.yaw += dy * Math.min(1, dt * 5);
        this.olhar += (0 - this.olhar) * Math.min(1, dt * 4);
      }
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
      const alvoRot = this.primeira && !this.destinoToque && !this.entrando ? this.yaw + Math.PI : Math.atan2(dir.x, dir.z);
      let dr = alvoRot - b.root.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      b.root.rotation.y += dr * Math.min(1, dt * 12);
      if (this.primeira && this.destinoToque && !this.entrando) {
        // andando até o ponto tocado: o olhar acompanha o caminho
        let dy = Math.atan2(-dir.x, -dir.z) - this.yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        this.yaw += dy * Math.min(1, dt * 4);
      }
      this.fase += dt * (correndo ? 9.5 : 7.2) * v;
      this.balanco = Math.min(1, this.balanco + dt * 4) * v;
      if (!this.primeira) {
        b.p?.andar(this.fase, v);
        b.p?.vida(dt, false);
      }
    } else {
      this.balanco = Math.max(0, this.balanco - dt * 4);
      if (!this.primeira) {
        b.p?.pose();
        b.p?.vida(dt, true);
      }
    }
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

  private colide(x: number, z: number) {
    const r = 0.3;
    if (this.caixas.some(c => x + r > c.x0 && x - r < c.x1 && z + r > c.z0 && z - r < c.z1)) return true;
    // não atravessa as pessoas
    return this.npcs.some(n => Math.hypot(n.root.position.x - x, n.root.position.z - z) < 0.5);
  }

  private moverNpcs(dt: number) {
    this.npcs.forEach(n => {
      this.lodNpc(n);
      if (!n.p) return;
      if (n.sentado || !n.rota) {
        if (!n.sentado) n.p.pose();
        n.p.vida(dt, true);
        return;
      }
      const p = n.root.position;
      const alvo = n.rota[n.alvo];
      const d = new THREE.Vector3(alvo.x - p.x, 0, alvo.z - p.z);
      if (d.length() < 0.2) {
        n.alvo = (n.alvo + 1) % n.rota.length;
        return;
      }
      d.normalize();
      // desvia do jogador
      const j = this.jogador.root.position;
      if (Math.hypot(j.x - p.x, j.z - p.z) < 0.9) {
        n.p.pose();
        n.p.vida(dt, true);
        return;
      }
      p.addScaledVector(d, n.vel * dt);
      let dr = Math.atan2(d.x, d.z) - n.root.rotation.y;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      n.root.rotation.y += dr * Math.min(1, dt * 6);
      n.fase += dt * 6.6 * n.vel;
      n.p.andar(n.fase, 0.85);
      n.p.vida(dt, false);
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
    if (this.primeira) {
      const p = this.jogador.root.position;
      // balanço leve da cabeça ao andar
      const bob = Math.abs(Math.sin(this.fase)) * 0.035 * this.balanco;
      const lado = Math.sin(this.fase) * 0.012 * this.balanco;
      this.camera.position.set(p.x + Math.cos(this.yaw) * lado, OLHOS + bob, p.z - Math.sin(this.yaw) * lado);
      this.camera.rotation.set(this.olhar, this.yaw, 0, 'YXZ');
      return;
    }
    const alvo = this.jogador.root.position.clone();
    alvo.y = 1.65;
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
    this.camera.fov = this.primeira ? (w < h ? 72 : 62) : w < h ? 62 : 50;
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
    this.parado = true;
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
