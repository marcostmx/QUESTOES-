/* Pontos do corpo (âncoras) e instrumentos usados nas animações de exame. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Regiao } from './maneuvers';

export type Ferramenta = 'mao' | 'esteto' | 'martelo' | 'diapasao' | 'lanterna' | 'manguito' | 'abaixador' | 'olhar';
type Grupo = 'torso' | 'head' | 'armR' | 'armL' | 'hipR' | 'kneeR' | 'frame';

/** Coordenadas locais no grupo do corpo (paciente em pé, +z = frente, −x = lado direito do paciente). */
export const ANCORAS: Record<string, { g: Grupo; p: [number, number, number]; n: [number, number, number] }> = {
  umbigo: { g: 'torso', p: [0, 0.12, 0.105], n: [0, 0, 1] },
  epigastrio: { g: 'torso', p: [0, 0.24, 0.105], n: [0, 0, 1] },
  'hipocondrio-d': { g: 'torso', p: [-0.12, 0.23, 0.105], n: [0, 0, 1] },
  'hipocondrio-e': { g: 'torso', p: [0.12, 0.23, 0.105], n: [0, 0, 1] },
  fid: { g: 'torso', p: [-0.11, 0.02, 0.105], n: [0, 0, 1] },
  fie: { g: 'torso', p: [0.11, 0.02, 0.105], n: [0, 0, 1] },
  hipogastrio: { g: 'torso', p: [0, -0.02, 0.105], n: [0, 0, 1] },
  torax: { g: 'torso', p: [0, 0.4, 0.115], n: [0, 0, 1] },
  aortico: { g: 'torso', p: [-0.06, 0.5, 0.115], n: [0, 0, 1] },
  pulmonar: { g: 'torso', p: [0.06, 0.5, 0.115], n: [0, 0, 1] },
  tricuspide: { g: 'torso', p: [0.03, 0.36, 0.115], n: [0, 0, 1] },
  mitral: { g: 'torso', p: [0.11, 0.33, 0.115], n: [0, 0, 1] },
  erb: { g: 'torso', p: [0.04, 0.44, 0.115], n: [0, 0, 1] },
  'axila-e': { g: 'torso', p: [0.205, 0.38, 0.0], n: [1, 0, 0] },
  'dorso-sd': { g: 'torso', p: [-0.09, 0.44, -0.115], n: [0, 0, -1] },
  'dorso-se': { g: 'torso', p: [0.09, 0.44, -0.115], n: [0, 0, -1] },
  'dorso-md': { g: 'torso', p: [-0.09, 0.32, -0.115], n: [0, 0, -1] },
  'dorso-me': { g: 'torso', p: [0.09, 0.32, -0.115], n: [0, 0, -1] },
  'dorso-id': { g: 'torso', p: [-0.09, 0.2, -0.105], n: [0, 0, -1] },
  'dorso-ie': { g: 'torso', p: [0.09, 0.2, -0.105], n: [0, 0, -1] },
  'torax-sd': { g: 'torso', p: [-0.09, 0.46, 0.115], n: [0, 0, 1] },
  'torax-se': { g: 'torso', p: [0.09, 0.46, 0.115], n: [0, 0, 1] },
  dorso: { g: 'torso', p: [-0.05, 0.32, -0.115], n: [0, 0, -1] },
  lombar: { g: 'torso', p: [-0.1, 0.15, -0.105], n: [0, 0, -1] },
  pescoco: { g: 'head', p: [0, 0.03, 0.065], n: [0, 0, 1] },
  carotida: { g: 'head', p: [-0.055, 0.04, 0.06], n: [-0.4, 0, 1] },
  face: { g: 'head', p: [0, 0.2, 0.135], n: [0, 0, 1] },
  olhos: { g: 'head', p: [0, 0.23, 0.135], n: [0, 0, 1] },
  boca: { g: 'head', p: [0, 0.14, 0.135], n: [0, 0, 1] },
  orelha: { g: 'head', p: [-0.145, 0.21, 0], n: [-1, 0, 0] },
  'braco-d': { g: 'armR', p: [0, -0.18, 0.07], n: [0, 0, 1] },
  'punho-d': { g: 'armR', p: [0, -0.5, 0.065], n: [0, 0, 1] },
  'mao-d': { g: 'armR', p: [0, -0.56, 0.06], n: [0, 0, 1] },
  'coxa-d': { g: 'hipR', p: [0, -0.2, 0.09], n: [0, 0, 1] },
  'joelho-d': { g: 'kneeR', p: [0, 0.01, 0.085], n: [0, 0, 1] },
  'canela-d': { g: 'kneeR', p: [0, -0.2, 0.08], n: [0, 0, 1] },
  'tornozelo-d': { g: 'kneeR', p: [0, -0.37, -0.08], n: [0, 0, -1] },
  'planta-d': { g: 'kneeR', p: [0, -0.47, 0.06], n: [0, -1, 0] },
};

export type Estilo = 'apoiar' | 'percutir' | 'palpar' | 'descomprimir' | 'martelar' | 'vibrar' | 'varrer';

/** Manobras que percorrem vários pontos, na ordem do exame. */
const ROTEIROS: [RegExp, string[]][] = [
  [/^cv-focos/, ['aortico', 'pulmonar', 'erb', 'tricuspide', 'mitral']],
  [/^cv-mitral/, ['mitral', 'axila-e']],
  [/^cv-ao$/, ['aortico', 'carotida']],
  [/^(resp-(ausc|perc|ftv|resson)|dt-(ausc-pulm|perc|ftv)|ur-ausc-pulm)/, ['dorso-sd', 'dorso-se', 'dorso-md', 'dorso-me', 'dorso-id', 'dorso-ie']],
  [/^(resp-expans|dt-expans)/, ['dorso-id', 'dorso-ie']],
  [/^(abd-(ausc|perc|palp-sup|palp-prof)|aa-(ausc|perc|palp))/, ['hipocondrio-d', 'hipocondrio-e', 'fie', 'fid']],
  [/^cp-linfonodos/, ['orelha', 'carotida', 'pescoco']],
];

/** Como o instrumento se mexe. */
export function estiloDe(id: string, f: Ferramenta): Estilo {
  if (f === 'martelo') return 'martelar';
  if (f === 'diapasao') return 'vibrar';
  if (f === 'lanterna') return 'varrer';
  if (f !== 'mao') return 'apoiar';
  if (/blumberg/.test(id)) return 'descomprimir';
  if (/perc|giordano|traube|hepatimetria|jobert|torres|piparote|macicez|skoda/.test(id)) return 'percutir';
  return 'palpar';
}

export function roteiro(id: string): string[] | null {
  for (const [rx, r] of ROTEIROS) if (rx.test(id)) return r;
  return null;
}

/** Onde e com que instrumento cada manobra é feita (o restante cai na região). */
const MAPA: [RegExp, string | null, Ferramenta][] = [
  [/^abd-murphy|^abd-(hepatimetria|jobert|torres|lemos|mathieu)|^aa-jobert/, 'hipocondrio-d', 'mao'],
  [/^abd-(traube|perc-espl|baco|schuster)/, 'hipocondrio-e', 'mao'],
  [/^abd-(mcburney|blumberg)|^aa-blumberg/, 'fid', 'mao'],
  [/^abd-rovsing/, 'fie', 'mao'],
  [/^abd-ausc|^aa-ausc/, 'umbigo', 'esteto'],
  [/^abd-(psoas|obturador)/, 'coxa-d', 'mao'],
  [/giordano/, 'lombar', 'mao'],
  [/^ur-globo/, 'hipogastrio', 'mao'],
  [/^(abd|aa)-insp|^pele-|^neu-insp/, null, 'olhar'],
  [/^cv-(focos|ao|frente)/, 'aortico', 'esteto'],
  [/^cv-pulm/, 'pulmonar', 'esteto'],
  [/^cv-(tric|rivero)/, 'tricuspide', 'esteto'],
  [/^cv-(mitral|pachon|handgrip)|^ur-ausc-card|^dt-ausc-precordio/, 'mitral', 'esteto'],
  [/^cv-ictus/, 'mitral', 'mao'],
  [/^cv-fremito/, 'aortico', 'mao'],
  [/^cv-paraesternal/, 'tricuspide', 'mao'],
  [/^cv-epigastrio/, 'epigastrio', 'mao'],
  [/^cv-carotida/, 'carotida', 'mao'],
  [/jugular/, 'pescoco', 'olhar'],
  [/^cv-(radial|quincke)|^pa-(radial|palpatoria)|^dt-pulsos|^resp-fr/, 'punho-d', 'mao'],
  [/^resp-(ausc|resson|egofonia|tosse)|^dt-ausc-pulm|^ur-ausc-pulm/, 'dorso', 'esteto'],
  [/^resp-(expans|ftv|perc)|^dt-(expans|ftv|perc)/, 'dorso', 'mao'],
  [/^resp-insp|^ur-resp/, 'torax', 'olhar'],
  [/^resp-louis/, 'aortico', 'mao'],
  [/^neu-(bicipital|tricipital|estilo)/, 'braco-d', 'martelo'],
  [/^neu-patelar/, 'joelho-d', 'martelo'],
  [/^neu-aquileu/, 'tornozelo-d', 'martelo'],
  [/^neu-plantar/, 'planta-d', 'martelo'],
  [/^neu-vibra/, 'planta-d', 'diapasao'],
  [/^neu-(dor|temp|proprio)/, 'canela-d', 'mao'],
  [/^neu-(pupilas|oculo)|^cp-(pupilas|moe)/, 'olhos', 'lanterna'],
  [/^cp-palpebras/, 'olhos', 'olhar'],
  [/^neu-(vii|glasgow|linguagem|cognicao)/, 'face', 'olhar'],
  [/^neu-(ix-x|xii)|^cp-orofaringe/, 'boca', 'abaixador'],
  [/^neu-(nuca|brudzinski)/, 'pescoco', 'mao'],
  [/^neu-(kernig|lasegue|mingazzini|calc-joelho)/, 'coxa-d', 'mao'],
  [/^neu-(forca|barre|tonus|ativacao|index|diado|bradi|tremor|praxia|fasc|asterixis|cortical|hoffmann)|^ur-asterixis/, 'mao-d', 'mao'],
  [/^neu-(marcha|calcanhares|romberg|pull)|^cp-(romberg|marcha)/, null, 'olhar'],
  [/^cp-(linfonodos|tireoide)/, 'pescoco', 'mao'],
  [/^cp-ausc-pescoco/, 'carotida', 'esteto'],
  [/^cp-(otoscopia|weber|rinne)/, 'orelha', 'diapasao'],
  [/^pa-(braco|circunferencia|manguito|outro-braco)/, 'braco-d', 'manguito'],
  [/^pa-(esteto|insuflar|ausculta|ortostatica)/, 'braco-d', 'esteto'],
  [/^pa-panturrilha|^ur-(edema|panturrilha)/, 'canela-d', 'mao'],
  [/^ur-(hidratacao)/, 'boca', 'olhar'],
  [/^ur-jugulares|^dt-traqueia/, 'pescoco', 'olhar'],
  [/^ur-macicez|^abd-(perc|palp|smith|piparote|macicez|skoda)|^aa-(perc|palp)/, 'umbigo', 'mao'],
];

const PADRAO: Record<Regiao, string | null> = {
  cabeca: 'face', torax: 'torax', dorso: 'dorso', abdome: 'umbigo', mmss: 'punho-d', mmii: 'joelho-d', geral: null,
};

export function ondeExaminar(id: string, regiao: Regiao): { ancora: string | null; ferramenta: Ferramenta } {
  for (const [rx, a, f] of MAPA) if (rx.test(id)) return { ancora: a, ferramenta: f };
  return { ancora: PADRAO[regiao], ferramenta: regiao === 'geral' ? 'olhar' : 'mao' };
}

/* ---------- Instrumentos (formas reais, leves) ---------- */
const mat = (c: number, emissive = 0) => new THREE.MeshStandardMaterial({ color: c, emissive, roughness: 0.45, metalness: c === 0xb8c4cc || c === 0xc9d1d6 ? 0.9 : 0 });
const metal = () => new THREE.MeshStandardMaterial({ color: 0xc9d0d6, roughness: 0.22, metalness: 0.95 });
const pele = () => new THREE.MeshPhysicalMaterial({ color: 0xd9a77e, roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color(0xffb090) });
const cil = (r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, eixo: 'x' | 'y' | 'z' = 'z', seg = 20) => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  if (eixo === 'z') o.rotation.x = Math.PI / 2;
  if (eixo === 'x') o.rotation.z = Math.PI / 2;
  o.position.set(x, y, z);
  return o;
};
const capsula = (r: number, len: number, m: THREE.Material, x: number, y: number, z: number, rx = Math.PI / 2, rz = 0) => {
  const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 12), m);
  o.rotation.set(rx, 0, rz);
  o.position.set(x, y, z);
  return o;
};

/** Mão do examinador: palma, quatro dedos levemente fletidos e o polegar; pontas dos dedos na origem. */
function mao(m: THREE.Material, escala = 1) {
  const g = new THREE.Group();
  const palma = new THREE.Mesh(new RoundedBoxGeometry(0.084, 0.026, 0.09, 3, 0.012), m);
  palma.position.set(0, 0.004, 0.1);
  g.add(palma);
  [-0.03, -0.01, 0.01, 0.03].forEach((x, i) => {
    const comp = [0.05, 0.058, 0.055, 0.044][i];
    const base = capsula(0.0085, comp * 0.55, m, x, 0.002, 0.055 - comp * 0.1);
    base.rotation.x = Math.PI / 2 + 0.12;
    g.add(base);
    const ponta = capsula(0.0078, comp * 0.35, m, x, -0.002, 0.012 + (0.058 - comp) * 0.5);
    ponta.rotation.x = Math.PI / 2 + 0.35;
    g.add(ponta);
  });
  g.add(capsula(0.0095, 0.04, m, 0.05, 0.002, 0.085, Math.PI / 2, -0.6));
  g.scale.setScalar(escala);
  return g;
}

/** Instrumento com a ponta na origem, apontando para −z (é orientado para a superfície do corpo). */
export function ferramenta3d(f: Ferramenta): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(1.15);
  switch (f) {
    case 'mao': {
      // mão espalmada sobre a pele (palpação): a palma fica no plano da superfície
      const h = mao(pele());
      h.rotation.x = -Math.PI / 2;
      h.position.set(0, -0.07, 0.018);
      g.add(h);
      break;
    }
    case 'esteto': {
      // diafragma metálico com membrana, haste e tubo curvo, segurado pelos dedos
      g.add(cil(0.022, 0.012, metal(), 0, 0, 0.007, 'z', 32));
      g.add(cil(0.0215, 0.002, new THREE.MeshStandardMaterial({ color: 0x1e2124, roughness: 0.6 }), 0, 0, 0.0005, 'z', 32));
      g.add(cil(0.006, 0.03, metal(), 0, 0.0, 0.027, 'z'));
      const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0.04), new THREE.Vector3(0.01, 0.03, 0.09), new THREE.Vector3(-0.02, 0.07, 0.16), new THREE.Vector3(-0.05, 0.08, 0.25)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 24, 0.0045, 8), new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: 0.4 })));
      const dedos = mao(pele(), 0.75);
      dedos.position.set(0, 0.02, -0.005);
      g.add(dedos);
      break;
    }
    case 'martelo': {
      // martelo de Taylor: borracha triangular vermelha e cabo metálico
      const tri = new THREE.Shape();
      tri.moveTo(-0.035, 0);
      tri.quadraticCurveTo(0, -0.012, 0.035, 0);
      tri.lineTo(0, 0.03);
      tri.closePath();
      const borracha = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.02, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: 0xa8322d, roughness: 0.6 }));
      borracha.rotation.x = Math.PI / 2;
      borracha.position.set(0, 0.01, 0.004);
      g.add(borracha);
      g.add(cil(0.005, 0.2, metal(), 0, 0, 0.13));
      break;
    }
    case 'diapasao':
      g.add(cil(0.004, 0.05, metal(), 0, 0, 0.025));
      g.add(cil(0.0045, 0.1, metal(), -0.017, 0, 0.11));
      g.add(cil(0.0045, 0.1, metal(), 0.017, 0, 0.11));
      g.add(cil(0.005, 0.034, metal(), 0, 0, 0.058, 'x'));
      break;
    case 'lanterna':
      g.add(cil(0.011, 0.13, new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.35, metalness: 0.6 }), 0, 0, 0.09));
      g.add(cil(0.012, 0.012, metal(), 0, 0, 0.02));
      g.add(cil(0.009, 0.002, new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xfff3c0, emissiveIntensity: 2 }), 0, 0, 0.013));
      break;
    case 'abaixador': {
      const a = new THREE.Mesh(new RoundedBoxGeometry(0.018, 0.003, 0.15, 2, 0.0015), new THREE.MeshStandardMaterial({ color: 0xd9c19a, roughness: 0.8 }));
      a.position.z = 0.075;
      g.add(a);
      break;
    }
    case 'manguito': {
      const c = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.13, 0.022, 3, 0.008), new THREE.MeshStandardMaterial({ color: 0x2c4f73, roughness: 0.85 }));
      g.add(c);
      const curva = new THREE.CatmullRomCurve3([new THREE.Vector3(0.04, -0.06, 0.01), new THREE.Vector3(0.05, -0.1, 0.06), new THREE.Vector3(0.02, -0.12, 0.2)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 16, 0.004, 8), new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: 0.4 })));
      break;
    }
    case 'olhar':
      break;
  }
  g.traverse(o => o instanceof THREE.Mesh && (o.castShadow = true));
  return g;
}

/** Anel que pulsa no ponto examinado. */
export function marcador(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 20), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, depthTest: false }));
  m.renderOrder = 10;
  return m;
}
