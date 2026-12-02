/*
 * Decoração do saguão do hospital-escola: exterior pela fachada, forro de ripas com faixas de luz, piso com
 * faixa e medalhão, recepção completa, espera com cadeiras e TV, quadros e pôsteres, plantas tropicais,
 * máquina de café, bebedouro, cadeira de rodas, relógio. Tudo estático entra na consolidação por material
 * (vira poucos desenhos); o que muda (TV e relógio) fica marcado como dinâmico.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { TEX, textura } from '../osce/salaOsce';

export interface Caixa { x0: number; x1: number; z0: number; z1: number }

/** materiais iguais são o mesmo objeto (assim a consolidação junta as peças num só desenho) */
const materiais = new Map<string, THREE.MeshStandardMaterial>();
const std = (cor: number, rough = 0.6, metal = 0) => {
  const k = `${cor}|${rough}|${metal}`;
  let m = materiais.get(k);
  if (!m) materiais.set(k, (m = new THREE.MeshStandardMaterial({ color: cor, roughness: rough, metalness: metal })));
  return m;
};

let semente = 11;
const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);

function caixa(cena: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, raio = 0.015, sombra = true) {
  const o = new THREE.Mesh(raio > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(raio, Math.min(w, h, d) / 2.2)) : new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = sombra;
  o.receiveShadow = true;
  cena.add(o);
  return o;
}

function cilindro(cena: THREE.Object3D, r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 20, sombra = true) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m);
  o.position.set(x, y, z);
  o.castShadow = sombra;
  o.receiveShadow = true;
  cena.add(o);
  return o;
}

function plano(cena: THREE.Object3D, w: number, h: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) {
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.position.set(x, y, z);
  o.rotation.y = ry;
  o.receiveShadow = true;
  cena.add(o);
  return o;
}

/* ——————————————— texturas pintadas ——————————————— */

/** Vista externa pela fachada: céu, prédios ao longe, árvores, calçada e rua. */
function texExterior() {
  return textura(2048, 768, (g, w, h) => {
    const ceu = g.createLinearGradient(0, 0, 0, h * 0.62);
    ceu.addColorStop(0, '#7fb2e5');
    ceu.addColorStop(1, '#d9ecf7');
    g.fillStyle = ceu;
    g.fillRect(0, 0, w, h);
    // nuvens
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 14; i++) {
      const x = rnd() * w, y = 40 + rnd() * 160, s = 40 + rnd() * 90;
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.ellipse(x + k * s * 0.5, y + Math.sin(k) * 10, s * 0.6, s * 0.28, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // prédios ao fundo
    for (let i = 0; i < 26; i++) {
      const bw = 60 + rnd() * 120, bh = 120 + rnd() * 220, x = rnd() * w;
      const tom = 170 + rnd() * 40;
      g.fillStyle = `rgb(${tom - 20},${tom - 10},${tom + 5})`;
      g.fillRect(x, h * 0.6 - bh, bw, bh);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (let yy = h * 0.6 - bh + 10; yy < h * 0.6 - 10; yy += 18) for (let xx = x + 6; xx < x + bw - 8; xx += 14) g.fillRect(xx, yy, 7, 9);
    }
    // gramado e árvores
    g.fillStyle = '#6e9a55';
    g.fillRect(0, h * 0.58, w, h * 0.12);
    for (let i = 0; i < 40; i++) {
      const x = rnd() * w, y = h * 0.6, r = 30 + rnd() * 45;
      g.fillStyle = '#5a3e2b';
      g.fillRect(x - 4, y - r * 0.6, 8, r * 0.9);
      g.fillStyle = ['#3f6f3a', '#4c7f43', '#355f32', '#5b8a48'][i % 4];
      g.beginPath();
      g.arc(x, y - r * 1.1, r, 0, Math.PI * 2);
      g.arc(x - r * 0.6, y - r * 0.8, r * 0.7, 0, Math.PI * 2);
      g.arc(x + r * 0.6, y - r * 0.8, r * 0.7, 0, Math.PI * 2);
      g.fill();
    }
    // calçada e rua
    g.fillStyle = '#c9c3b8';
    g.fillRect(0, h * 0.7, w, h * 0.1);
    g.fillStyle = '#4a4d52';
    g.fillRect(0, h * 0.8, w, h * 0.2);
    g.fillStyle = '#f2f2f2';
    for (let x = 0; x < w; x += 120) g.fillRect(x, h * 0.9, 60, 6);
    // carros
    for (let i = 0; i < 6; i++) {
      const x = rnd() * w, y = h * 0.82;
      g.fillStyle = ['#b33a3a', '#2f5f9a', '#e8e8e8', '#2b2b2b', '#8a8f96', '#d8b44a'][i];
      g.beginPath();
      g.roundRect(x, y, 150, 40, 12);
      g.fill();
      g.fillRect(x + 30, y - 24, 80, 30);
      g.fillStyle = '#9fc4dd';
      g.fillRect(x + 36, y - 20, 68, 20);
      g.fillStyle = '#151515';
      g.beginPath();
      g.arc(x + 32, y + 42, 13, 0, Math.PI * 2);
      g.arc(x + 118, y + 42, 13, 0, Math.PI * 2);
      g.fill();
    }
  });
}

/** Mármore claro em placas grandes (1,2 m), com veios suaves e juntas finas. */
function texMarmore() {
  const t = textura(1024, 1024, (g, w, h) => {
    const base = g.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#ecebe7');
    base.addColorStop(0.5, '#e4e2dd');
    base.addColorStop(1, '#ebe9e4');
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    // nuvens de tom
    for (let i = 0; i < 40; i++) {
      const x = rnd() * w, y = rnd() * h, r = 60 + rnd() * 160;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, rnd() > 0.5 ? 'rgba(214,209,200,0.14)' : 'rgba(248,247,244,0.2)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    // veios
    for (let i = 0; i < 14; i++) {
      g.strokeStyle = `rgba(${130 + rnd() * 40},${128 + rnd() * 30},${125 + rnd() * 30},${0.12 + rnd() * 0.22})`;
      g.lineWidth = 0.6 + rnd() * 1.8;
      g.beginPath();
      let x = rnd() * w, y = rnd() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 8; k++) {
        const nx = x + (rnd() - 0.3) * 180, ny = y + (rnd() - 0.5) * 120;
        g.quadraticCurveTo(x + (rnd() - 0.5) * 90, y + (rnd() - 0.5) * 90, nx, ny);
        x = nx;
        y = ny;
      }
      g.stroke();
    }
    // juntas finas (4 placas por textura)
    g.fillStyle = 'rgba(120,112,100,0.28)';
    for (const p of [0, 512]) {
      g.fillRect(p, 0, 1.5, h);
      g.fillRect(0, p, w, 1.5);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Folhagem densa do jardim vertical (com transparência nas bordas). */
function texJardim() {
  return textura(512, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const verdes = ['#1f4a26', '#2b5e2f', '#3c7a3a', '#4f8f43', '#2f6b3d', '#5e9a4c', '#244f33'];
    for (let i = 0; i < 520; i++) {
      const x = rnd() * w, y = rnd() * h, s = 14 + rnd() * 30, a = rnd() * Math.PI * 2;
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = verdes[i % verdes.length];
      g.beginPath();
      g.ellipse(0, 0, s, s * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(210,235,190,0.25)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-s, 0);
      g.lineTo(s, 0);
      g.stroke();
      g.restore();
    }
  });
}

/** Folha tropical (fundo transparente) para as plantas grandes. */
function texFolha() {
  return textura(256, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#24512b');
    gr.addColorStop(0.5, '#3f7a3c');
    gr.addColorStop(1, '#24512b');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(w / 2, h);
    g.bezierCurveTo(w * 1.05, h * 0.62, w * 0.85, h * 0.12, w / 2, 0);
    g.bezierCurveTo(w * 0.15, h * 0.12, -w * 0.05, h * 0.62, w / 2, h);
    g.fill();
    g.strokeStyle = 'rgba(200,230,170,0.55)';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(w / 2, h);
    g.lineTo(w / 2, 10);
    g.stroke();
    g.lineWidth = 1.5;
    for (let y = 40; y < h - 30; y += 26) {
      g.beginPath();
      g.moveTo(w / 2, y + 20);
      g.lineTo(w * 0.12, y);
      g.moveTo(w / 2, y + 20);
      g.lineTo(w * 0.88, y);
      g.stroke();
    }
  });
}

/** Quadro abstrato (tons suaves, estilo galeria). */
function texQuadro(i: number) {
  const paletas = [
    ['#e9d8c4', '#c77d5a', '#2f4858', '#86a8a0'],
    ['#f1ece2', '#3b6e8f', '#d9a441', '#9cb6c8'],
    ['#efe8df', '#5e7f5b', '#c7a27c', '#2d3a3a'],
    ['#ece6dc', '#a5584a', '#e2c08d', '#4a5a6a'],
  ][i % 4];
  return textura(512, 640, (g, w, h) => {
    g.fillStyle = paletas[0];
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 7; k++) {
      g.fillStyle = paletas[1 + (k % 3)];
      g.globalAlpha = 0.65 + rnd() * 0.35;
      g.beginPath();
      if (k % 2) g.arc(rnd() * w, rnd() * h, 40 + rnd() * 150, 0, Math.PI * 2);
      else g.rect(rnd() * w * 0.7, rnd() * h * 0.7, 60 + rnd() * 200, 20 + rnd() * 160);
      g.fill();
    }
    g.globalAlpha = 1;
  });
}

/* ——————————————— peças ——————————————— */

function plantaTropical(cena: THREE.Object3D, x: number, z: number, escala = 1, folha: THREE.Material, vaso: THREE.Material, terra: THREE.Material) {
  cilindro(cena, 0.34 * escala, 0.28 * escala, 0.62 * escala, vaso, x, 0.31 * escala, z, 24);
  cilindro(cena, 0.31 * escala, 0.31 * escala, 0.02, terra, x, 0.62 * escala, z, 20, false);
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.4;
    const comp = (0.75 + rnd() * 0.55) * escala;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.32 * escala, comp, 1, 4), folha);
    // curva a folha para fora (vértices de cima caem)
    const p = f.geometry.getAttribute('position');
    for (let k = 0; k < p.count; k++) {
      const yy = p.getY(k) / comp + 0.5;
      p.setZ(k, -yy * yy * 0.45 * escala);
    }
    f.geometry.computeVertexNormals();
    f.geometry.translate(0, comp / 2, 0);
    f.position.set(x, 0.62 * escala, z);
    f.rotation.set(-0.35 - rnd() * 0.35, a, 0, 'YXZ');
    f.castShadow = true;
    cena.add(f);
  }
}

/** Poltrona de couro claro com braços estofados e pés de madeira (sala de espera de hospital premium). */
function cadeira(cena: THREE.Object3D, x: number, z: number, ry: number, estofado: THREE.Material, pes: THREE.Material) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  caixa(g, 0.48, 0.12, 0.5, estofado, 0, 0.44, 0.01, 0.05);
  const enc = caixa(g, 0.5, 0.46, 0.12, estofado, 0, 0.72, -0.22, 0.05);
  enc.rotation.x = -0.14;
  caixa(g, 0.56, 0.16, 0.56, estofado, 0, 0.32, -0.01, 0.04);
  for (const s of [-1, 1]) {
    caixa(g, 0.05, 0.26, 0.5, estofado, s * 0.27, 0.5, -0.01, 0.024, false);
    for (const t of [-1, 1]) caixa(g, 0.035, 0.24, 0.035, pes, s * 0.24, 0.12, t * 0.22, 0.008, false);
  }
  cena.add(g);
}

function cadeiraDeRodas(cena: THREE.Object3D, x: number, z: number, ry: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  const metal = std(0xb8c0c8, 0.25, 0.9);
  const preto = std(0x1f2226, 0.6);
  for (const s of [-1, 1]) {
    const roda = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 10, 32), preto);
    roda.rotation.y = Math.PI / 2;
    roda.position.set(s * 0.3, 0.32, -0.05);
    roda.castShadow = true;
    g.add(roda);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.008, 6, 28), metal);
    aro.rotation.y = Math.PI / 2;
    aro.position.set(s * 0.33, 0.32, -0.05);
    g.add(aro);
    const rodinha = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 14), preto);
    rodinha.rotation.z = Math.PI / 2;
    rodinha.position.set(s * 0.22, 0.06, 0.33);
    g.add(rodinha);
    caixa(g, 0.025, 0.55, 0.025, metal, s * 0.24, 0.7, -0.28, 0.006, false);
    caixa(g, 0.025, 0.025, 0.5, metal, s * 0.24, 0.62, 0.02, 0.006, false);
  }
  caixa(g, 0.46, 0.04, 0.44, std(0x2b2f35, 0.7), 0, 0.5, 0.02, 0.01);
  caixa(g, 0.46, 0.4, 0.03, std(0x2b2f35, 0.7), 0, 0.78, -0.27, 0.01);
  cena.add(g);
}

export interface Decor {
  /** atualizar a cada quadro (TV e relógio) */
  passo: (t: number) => void;
  caixas: Caixa[];
  /** piso (para o toque no chão) */
  piso: THREE.Mesh;
}

/**
 * Monta a decoração. L, P e ALT são as meias-dimensões do saguão; `livre` diz se um ponto (x, z) está fora
 * das portas e da área de circulação (para não pôr móveis no caminho).
 */
export function decorar(cena: THREE.Scene, L: number, P: number, ALT: number, maxAniso: number): Decor {
  materiais.clear();
  semente = 11;
  const caixas: Caixa[] = [];
  const bloqueia = (x: number, z: number, w: number, d: number) => caixas.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  const metal = std(0xb8c0c8, 0.28, 0.85);
  const madeira = new THREE.MeshStandardMaterial({ map: TEX.madeira('#b98a5e', '#8a6038'), roughness: 0.45 });
  const madeiraV = new THREE.MeshStandardMaterial({ map: TEX.madeira('#c79a6a', '#94683f', true), roughness: 0.5 });

  // ——— exterior pela fachada (sul) ———
  const ext = new THREE.Mesh(new THREE.PlaneGeometry(70, 26), new THREE.MeshBasicMaterial({ map: texExterior(), fog: false }));
  ext.position.set(0, 7, P + 14);
  ext.rotation.y = Math.PI;
  cena.add(ext);
  const calcada = new THREE.Mesh(new THREE.PlaneGeometry(70, 14), std(0xbdb7ac, 0.9));
  calcada.rotation.x = -Math.PI / 2;
  calcada.position.set(0, -0.01, P + 7);
  cena.add(calcada);
  // marquise e porta automática de vidro no centro da fachada
  caixa(cena, 6, 0.18, 2.4, std(0xe9e6e0, 0.5), 0, 3.2, P + 1.2, 0.02);
  const vidroPorta = new THREE.MeshPhysicalMaterial({ color: 0xcfe2ec, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.25 });
  for (const s of [-1, 1]) {
    plano(cena, 1.2, 2.4, vidroPorta, s * 0.62, 1.2, P - 0.06, Math.PI);
    caixa(cena, 0.05, 2.45, 0.08, metal, s * 1.25, 1.22, P - 0.06, 0.01, false);
  }
  caixa(cena, 2.6, 0.22, 0.14, std(0x3a434c, 0.4), 0, 2.55, P - 0.06, 0.01, false);

  // ——— piso: granilite, faixa escura junto às paredes e medalhão em volta do canteiro ———
  const marmore = texMarmore();
  marmore.anisotropy = maxAniso;
  marmore.repeat.set((2 * L) / 2.4, (2 * P) / 2.4);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(2 * L, 2 * P), new THREE.MeshStandardMaterial({ map: marmore, roughness: 0.2, metalness: 0, envMapIntensity: 0.55 }));
  piso.rotation.x = -Math.PI / 2;
  piso.receiveShadow = true;
  piso.name = 'piso';
  cena.add(piso);
  const faixa = std(0x8f877c, 0.2);
  for (const [w, d, x, z] of [[2 * L, 0.5, 0, -P + 0.25], [2 * L, 0.5, 0, P - 0.25], [0.5, 2 * P, -L + 0.25, 0], [0.5, 2 * P, L - 0.25, 0]]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), faixa);
    f.rotation.x = -Math.PI / 2;
    f.position.set(x, 0.002, z);
    f.receiveShadow = true;
    cena.add(f);
  }
  const anel = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 64), std(0xcbc3b6, 0.18));
  anel.rotation.x = -Math.PI / 2;
  anel.position.set(0, 0.003, 0.8);
  anel.receiveShadow = true;
  cena.add(anel);
  const anelFino = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.26, 64), std(0xc9a35a, 0.25, 0.6));
  anelFino.rotation.x = -Math.PI / 2;
  anelFino.position.set(0, 0.003, 0.8);
  cena.add(anelFino);

  // ——— forro: ripas de madeira na faixa central, faixas de LED e pendentes ———
  for (let x = -L + 0.6; x <= L - 0.6; x += 0.16) caixa(cena, 0.06, 0.12, 5.0, madeiraV, x, ALT - 0.12, -3.9, 0, false);
  const led = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3df, emissiveIntensity: 2.2 });
  for (const z of [-6.6, 3.6, 6.4]) caixa(cena, 2 * L - 2, 0.03, 0.08, led, 0, ALT - 0.03, z, 0, false);
  const cupula = std(0x2b2f35, 0.45, 0.3);
  const lampada = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffd9a0, emissiveIntensity: 2.5 });
  for (const x of [-7.7, -5.5]) {
    caixa(cena, 0.012, 1.2, 0.012, cupula, x, ALT - 0.6, 4.5, 0, false);
    cilindro(cena, 0.1, 0.26, 0.24, cupula, x, ALT - 1.3, 4.5, 24, false);
    cilindro(cena, 0.08, 0.08, 0.04, lampada, x, ALT - 1.42, 4.5, 16, false);
  }

  // ——— recepção: painel de madeira, faixa de luz, monitores, placa e organizador de fila ———
  caixa(cena, 3.25, 0.9, 0.04, madeiraV, -6.6, 0.55, 4.23, 0.005);
  caixa(cena, 3.2, 0.03, 0.04, led, -6.6, 0.12, 4.22, 0, false);
  for (const x of [-7.2, -6.0]) {
    caixa(cena, 0.5, 0.3, 0.02, std(0x15181c, 0.3), x, 1.38, 4.72, 0.005);
    caixa(cena, 0.06, 0.18, 0.06, metal, x, 1.18, 4.75, 0.005, false);
    caixa(cena, 0.42, 0.02, 0.15, std(0x2b2f35, 0.5), x, 1.12, 4.55, 0.004, false);
  }
  const placaRec = textura(512, 128, (g, w, h) => {
    g.fillStyle = '#1f2a37';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.font = '600 58px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Recepção', w / 2, h / 2 + 2);
  });
  plano(cena, 1.6, 0.4, new THREE.MeshStandardMaterial({ map: placaRec, emissive: 0xffffff, emissiveMap: placaRec, emissiveIntensity: 0.3 }), -6.6, 3.35, 4.7, Math.PI);
  caixa(cena, 0.01, 0.65, 0.01, metal, -7.2, 3.87, 4.7, 0, false);
  caixa(cena, 0.01, 0.65, 0.01, metal, -6.0, 3.87, 4.7, 0, false);
  // organizador de fila (forma o corredor de quem chega ao balcão)
  const faixaFila = std(0x1f3a5f, 0.5);
  for (const z of [2.0, 3.0, 4.0]) {
    cilindro(cena, 0.025, 0.025, 0.95, metal, -5.2, 0.48, z, 12);
    cilindro(cena, 0.14, 0.16, 0.03, metal, -5.2, 0.015, z, 20, false);
  }
  caixa(cena, 0.008, 0.06, 2.0, faixaFila, -5.2, 0.88, 3.0, 0, false);
  bloqueia(-5.2, 3.0, 0.2, 2.2);

  // ——— área de espera (leste): cadeiras, mesa de centro com revistas, tapete e TV na parede ———
  const estofado = new THREE.MeshStandardMaterial({ map: TEX.napa('#e7e0d4'), roughness: 0.48 });
  const pes = new THREE.MeshStandardMaterial({ map: TEX.madeira('#7a5536', '#5a3c24'), roughness: 0.5 });
  for (let i = 0; i < 4; i++) {
    cadeira(cena, 5.4 + i * 0.6, 1.3, Math.PI, estofado, pes);
    cadeira(cena, 5.4 + i * 0.6, -0.9, 0, estofado, pes);
  }
  bloqueia(6.3, 1.3, 2.6, 0.6);
  bloqueia(6.3, -0.9, 2.6, 0.6);
  const tapete = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshStandardMaterial({ map: TEX.tecido('#b7ab99'), roughness: 0.95 }));
  tapete.rotation.x = -Math.PI / 2;
  tapete.position.set(6.3, 0.004, 0.2);
  tapete.receiveShadow = true;
  cena.add(tapete);
  caixa(cena, 1.4, 0.05, 0.6, madeira, 6.3, 0.42, 0.2, 0.01);
  for (const s of [-1, 1]) for (const t of [-1, 1]) caixa(cena, 0.05, 0.4, 0.05, pes, 6.3 + s * 0.62, 0.2, 0.2 + t * 0.24, 0.008, false);
  bloqueia(6.3, 0.2, 1.4, 0.6);
  for (let i = 0; i < 3; i++) {
    const rev = caixa(cena, 0.22, 0.01, 0.3, std([0xc0392b, 0x2e86c1, 0xf1c40f][i], 0.6), 5.9 + i * 0.32, 0.45 + i * 0.002, 0.15 + (i % 2) * 0.1, 0, false);
    rev.rotation.y = rnd() - 0.5;
  }

  // ——— paredes: quadros, pôsteres de anatomia, álcool em gel, extintor ———
  const moldura = std(0x2b2621, 0.5);
  const quadros: [number, number, number, number][] = [
    [-L + 0.04, 2.0, -6.0, Math.PI / 2],
    [L - 0.04, 2.0, 5.6, -Math.PI / 2],
    [-9.0, 2.0, -P + 0.08, 0],
    [9.0, 2.0, -P + 0.08, 0],
    [-3.0, 2.0, -P + 0.08, 0],
    [-L + 0.04, 2.0, 5.8, Math.PI / 2],
  ];
  quadros.forEach(([x, y, z, ry], i) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    caixa(g, 1.0, 1.25, 0.04, moldura, 0, 0, 0.02, 0.005, false);
    plano(g, 0.88, 1.12, new THREE.MeshStandardMaterial({ map: texQuadro(i), roughness: 0.8 }), 0, 0, 0.045);
    cena.add(g);
  });
  // álcool em gel e extintor
  for (const [x, z, ry] of [[-4.4, -P + 0.1, 0], [4.4, -P + 0.1, 0], [-L + 0.06, -4.2, Math.PI / 2], [L - 0.06, -0.8, -Math.PI / 2]] as const) {
    const g = new THREE.Group();
    g.position.set(x, 1.35, z);
    g.rotation.y = ry;
    caixa(g, 0.14, 0.24, 0.1, std(0xf2f2f2, 0.4), 0, 0, 0.05, 0.02);
    caixa(g, 0.1, 0.06, 0.02, std(0x2e86c1, 0.4), 0, -0.04, 0.105, 0.005, false);
    cena.add(g);
  }
  cilindro(cena, 0.08, 0.08, 0.5, std(0xc0392b, 0.35), L - 0.2, 0.5, 5.0, 16);
  caixa(cena, 0.12, 0.06, 0.3, std(0x1f1f1f, 0.5), L - 0.2, 0.78, 5.0, 0.01, false);

  // ——— máquina de café, bebedouro, lixeiras e cadeira de rodas ———
  const painelCafe = textura(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3a2418');
    gr.addColorStop(1, '#1b110b');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f5e6d3';
    g.font = 'bold 34px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText('CAFÉ', w / 2, 70);
    g.font = '20px system-ui, sans-serif';
    ['Expresso', 'Cappuccino', 'Chocolate', 'Chá'].forEach((n, i) => g.fillText(n, w / 2, 140 + i * 50));
    g.fillStyle = '#7fd1ff';
    g.fillRect(40, 360, w - 80, 40);
  });
  caixa(cena, 0.7, 1.85, 0.8, std(0x2b2f35, 0.35, 0.4), 10.55, 0.925, -6.0, 0.03);
  plano(cena, 0.66, 1.4, new THREE.MeshStandardMaterial({ map: painelCafe, emissive: 0xffffff, emissiveMap: painelCafe, emissiveIntensity: 0.5 }), 10.19, 1.05, -6.0, -Math.PI / 2);
  bloqueia(10.55, -6.0, 0.8, 0.9);
  // bebedouro
  caixa(cena, 0.36, 1.0, 0.36, std(0xe9ecef, 0.35), 10.6, 0.5, -4.9, 0.03);
  cilindro(cena, 0.15, 0.15, 0.42, new THREE.MeshPhysicalMaterial({ color: 0x9ccde8, roughness: 0.05, transparent: true, opacity: 0.6 }), 10.6, 1.21, -4.9, 20, false);
  bloqueia(10.6, -4.9, 0.4, 0.4);
  // lixeiras (comum e reciclável)
  for (const [x, z, c] of [[-L + 0.35, -4.4, 0x5d6d7e], [-L + 0.35, -4.9, 0x2e86c1], [3.6, 6.9, 0x5d6d7e]] as const) {
    cilindro(cena, 0.2, 0.17, 0.65, std(c, 0.45, 0.2), x, 0.33, z, 20);
    bloqueia(x, z, 0.4, 0.4);
  }
  cadeiraDeRodas(cena, -2.6, 6.9, Math.PI * 0.85);
  bloqueia(-2.6, 6.9, 0.8, 0.9);

  // ——— jardim vertical (parede oeste, entre Anatomia e Jornada) ———
  {
    const z0 = -1.05, z1 = 1.6, y0 = 0.45, y1 = 3.9, x = -L + 0.02;
    const fundo = plano(cena, z1 - z0, y1 - y0, std(0x1d3b22, 0.95), x, (y0 + y1) / 2, (z0 + z1) / 2, Math.PI / 2);
    fundo.receiveShadow = true;
    const tex = texJardim();
    const mats = [0xffffff, 0xd8e8c8, 0xb9d3a8].map(c => new THREE.MeshStandardMaterial({ map: tex, color: c, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }));
    // tufos em camadas, levemente inclinados para fora: dá volume à parede verde
    for (let k = 0; k < 150; k++) {
      const s = 0.3 + rnd() * 0.25, m = s * 0.72;
      const t = new THREE.Mesh(new THREE.PlaneGeometry(s, s), mats[k % 3]);
      t.position.set(x + 0.04 + rnd() * 0.14, y0 + m + rnd() * (y1 - y0 - 2 * m), z0 + m + rnd() * (z1 - z0 - 2 * m));
      t.rotation.set(rnd() * 0.6 - 0.3, Math.PI / 2 + (rnd() - 0.5) * 0.9, rnd() * Math.PI, 'YXZ');
      cena.add(t);
    }
    // moldura de madeira e floreira embaixo
    caixa(cena, 0.18, 0.45, z1 - z0 + 0.2, madeira, x + 0.09, 0.225, (z0 + z1) / 2, 0.01);
    for (const zz of [z0 - 0.05, z1 + 0.05]) caixa(cena, 0.12, y1 - y0 + 0.1, 0.06, madeira, x + 0.06, (y0 + y1) / 2, zz, 0.005, false);
    caixa(cena, 0.12, 0.06, z1 - z0 + 0.16, madeira, x + 0.06, y1 + 0.03, (z0 + z1) / 2, 0.005, false);
    bloqueia(x + 0.15, (z0 + z1) / 2, 0.4, z1 - z0 + 0.2);
  }

  // ——— plantas tropicais grandes ———
  const folha = new THREE.MeshStandardMaterial({ map: texFolha(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });
  const vasoG = std(0xe6e1d8, 0.55);
  const terra = std(0x3a2a1e, 1);
  for (const [x, z, e] of [[-L + 0.7, 7.2, 1.25], [L - 0.7, 7.2, 1.25], [-4.9, -3.6, 1.0], [4.9, -3.6, 1.0], [-4.9, 4.6, 1.0], [4.9, 4.6, 1.0], [L - 0.7, -7.2, 1.15], [-L + 0.7, -7.2, 1.15]] as const) {
    plantaTropical(cena, x, z, e, folha, vasoG, terra);
    bloqueia(x, z, 0.75 * e, 0.75 * e);
  }

  // ——— TV de avisos (atualiza) e relógio de parede (ponteiros andam) ———
  const cvTv = document.createElement('canvas');
  cvTv.width = 640;
  cvTv.height = 360;
  const texTv = new THREE.CanvasTexture(cvTv);
  texTv.colorSpace = THREE.SRGBColorSpace;
  const tv = new THREE.Group();
  tv.position.set(L - 0.06, 2.1, 0.25);
  tv.rotation.y = -Math.PI / 2;
  caixa(tv, 1.5, 0.88, 0.06, std(0x111315, 0.3), 0, 0, 0, 0.01, false);
  const tela = plano(tv, 1.42, 0.8, new THREE.MeshBasicMaterial({ map: texTv }), 0, 0, 0.032);
  tela.userData.dinamico = true;
  cena.add(tv);
  const desenhaTv = (t: number) => {
    const g = cvTv.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 640, 360);
    gr.addColorStop(0, '#0f2a3d');
    gr.addColorStop(1, '#173f4f');
    g.fillStyle = gr;
    g.fillRect(0, 0, 640, 360);
    g.fillStyle = '#ffffff';
    g.font = '600 30px system-ui, sans-serif';
    g.fillText('Hospital-Escola · Avisos', 28, 52);
    const agora = new Date();
    g.font = '700 54px system-ui, sans-serif';
    g.fillText(agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }), 28, 130);
    g.font = '22px system-ui, sans-serif';
    g.fillStyle = '#bfe3ef';
    const avisos = ['Simulador OSCE: estações abertas o dia todo', 'Anatomia 3D: corpo completo no 3º andar', 'Higienize as mãos ao entrar e sair', 'Emergência: casos clínicos vivos', 'Biblioteca: resumos e provas antigas'];
    const k = Math.floor(t / 5) % avisos.length;
    for (let i = 0; i < 3; i++) g.fillText('• ' + avisos[(k + i) % avisos.length], 28, 200 + i * 44);
    g.fillStyle = '#3fb3a8';
    g.fillRect(28, 330, ((t % 5) / 5) * 584, 6);
    texTv.needsUpdate = true;
  };

  const relogio = new THREE.Group();
  relogio.position.set(3.0, 2.3, -P + 0.1);
  const face = textura(256, 256, (g, w) => {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(w / 2, w / 2, w / 2 - 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#222';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.fillRect(w / 2 + Math.sin(a) * 100 - 3, w / 2 - Math.cos(a) * 100 - 3, 6, 6);
    }
  });
  cilindro(relogio, 0.3, 0.3, 0.05, std(0x2b2f35, 0.4, 0.4), 0, 0, 0.0, 32, false).rotation.x = Math.PI / 2;
  plano(relogio, 0.54, 0.54, new THREE.MeshBasicMaterial({ map: face, transparent: true }), 0, 0, 0.03);
  const ponteiro = (comp: number, larg: number, cor: number) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(larg, comp, 0.006), new THREE.MeshBasicMaterial({ color: cor }));
    m.position.y = comp / 2 - 0.02;
    g.add(m);
    g.position.z = 0.036;
    g.userData.dinamico = true;
    m.userData.dinamico = true;
    relogio.add(g);
    return g;
  };
  const ph = ponteiro(0.14, 0.016, 0x1b1b1b), pm = ponteiro(0.21, 0.01, 0x1b1b1b), ps = ponteiro(0.23, 0.004, 0xc0392b);
  cena.add(relogio);

  let ultimo = -1;
  return {
    caixas,
    piso,
    passo: (t: number) => {
      const agora = new Date();
      const s = agora.getSeconds() + agora.getMilliseconds() / 1000;
      ps.rotation.z = -(s / 60) * Math.PI * 2;
      pm.rotation.z = -((agora.getMinutes() + s / 60) / 60) * Math.PI * 2;
      ph.rotation.z = -(((agora.getHours() % 12) + agora.getMinutes() / 60) / 12) * Math.PI * 2;
      const seg = Math.floor(t * 4);
      if (seg !== ultimo) {
        ultimo = seg;
        desenhaTv(t);
      }
    },
  };
}
