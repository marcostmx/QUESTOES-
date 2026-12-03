/*
 * Desafio "Aponte a estrutura": fases curadas por sistema (básico → avançado) no corpo masculino completo.
 * Cada fase lista estruturas "de livro" com o nome exato do modelo; as do lado direito e esquerdo valem as duas.
 * Rodadas de 10 perguntas, estrelas pela nota, a próxima fase libera com 7, e cada estrutura vira "dominada"
 * depois de 2 acertos sem dica.
 */
import { useSyncExternalStore } from 'react';
import { storage } from '../app/core/store';
import type { AlvoQuiz, Camada, CamadaId } from './catalogo';

export type TrilhaId = 'ossos' | 'musculos' | 'digestorio' | 'respiratorio' | 'cardio' | 'nervoso' | 'urogenital';

export const TRILHAS: { id: TrilhaId; nome: string; resumo: string }[] = [
  { id: 'ossos', nome: 'Ossos', resumo: 'Esqueleto, crânio, mão e pé' },
  { id: 'musculos', nome: 'Músculos', resumo: 'Membros, tronco e pescoço' },
  { id: 'digestorio', nome: 'Digestório', resumo: 'Do esôfago ao reto, fígado e vias biliares' },
  { id: 'respiratorio', nome: 'Respiratório', resumo: 'Vias aéreas, laringe e pulmões' },
  { id: 'cardio', nome: 'Coração e vasos', resumo: 'Grandes vasos, artérias e o coração por dentro' },
  { id: 'nervoso', nome: 'Nervoso e olho', resumo: 'Encéfalo, núcleos da base e o olho' },
  { id: 'urogenital', nome: 'Urinário, genital e endócrino', resumo: 'Rins, vias urinárias, genitais e glândulas' },
];

/**
 * Como achar as peças de uma estrutura: `nomes` exatos (também valem com " esquerdo/esquerda/direito/direita"),
 * `contem` (pedaço do nome, para músculos em partes ou cabeças) ou `grupo` (órgão inteiro, ex.: o fígado em segmentos).
 */
export interface EntradaFase { rotulo: string; nomes?: string[]; contem?: string; grupo?: string }

export interface Fase {
  id: string;
  trilha: TrilhaId;
  nivel: 1 | 2 | 3 | 4;
  titulo: string;
  /** camadas que precisam estar carregadas (as peças delas aparecem normais, a não ser com `palco: 'itens'`) */
  camadas: CamadaId[];
  /** camadas que aparecem só como contorno, para dar referência */
  contexto?: CamadaId[];
  /** 'itens': só as estruturas da fase ficam opacas (bom para estruturas profundas); o resto vira contorno */
  palco?: 'camadas' | 'itens';
  /** grupos que a câmera enquadra (ex.: só a mão direita); sem isso, enquadra todas as estruturas da fase */
  enquadrar?: string[];
  itens: EntradaFase[];
}

const n = (...rotulos: string[]): EntradaFase[] => rotulos.map(rotulo => ({ rotulo }));

export const FASES: Fase[] = [
  // ——— ossos ———
  {
    id: 'ossos-1', trilha: 'ossos', nivel: 1, titulo: 'Os grandes ossos', camadas: ['esqueleto'],
    itens: [...n('Clavícula', 'Escápula', 'Úmero', 'Rádio', 'Ulna', 'Fêmur', 'Patela', 'Tíbia', 'Fíbula', 'Mandíbula', 'Sacro', 'Osso do quadril'), { rotulo: 'Esterno', grupo: 'sternum' }],
  },
  {
    id: 'ossos-2', trilha: 'ossos', nivel: 2, titulo: 'Crânio, coluna e tórax', camadas: ['esqueleto'],
    itens: n('Osso frontal', 'Osso parietal', 'Osso temporal', 'Osso occipital', 'Osso zigomático', 'Maxila', 'Atlas (C1)', 'Áxis (C2)', 'Sétima vértebra cervical (C7)', 'Quinta vértebra lombar (L5)', 'Primeira costela', 'Manúbrio do esterno', 'Processo xifoide', 'Osso hioide'),
  },
  {
    id: 'ossos-3', trilha: 'ossos', nivel: 3, titulo: 'Punho e mão', camadas: ['esqueleto'], palco: 'itens', enquadrar: ['hand_r'],
    itens: n('Escafoide', 'Semilunar', 'Piramidal', 'Pisiforme', 'Trapézio', 'Trapezoide', 'Capitato', 'Hamato', 'Primeiro osso metacarpal', 'Quinto osso metacarpal', 'Falange proximal do polegar', 'Falange distal do polegar', 'Falange média do dedo médio'),
  },
  {
    id: 'ossos-4', trilha: 'ossos', nivel: 4, titulo: 'Tornozelo e pé', camadas: ['esqueleto'], palco: 'itens', enquadrar: ['foot_r'],
    itens: n('Calcâneo', 'Tálus', 'Navicular do pé', 'Cuboide', 'Cuneiforme medial', 'Cuneiforme intermédio', 'Cuneiforme lateral', 'Primeiro osso metatarsal', 'Quinto osso metatarsal', 'Falange proximal do hálux', 'Falange distal do hálux'),
  },
  // ——— músculos ———
  {
    id: 'musculos-1', trilha: 'musculos', nivel: 1, titulo: 'Músculos de superfície', camadas: ['musculos'], contexto: ['esqueleto'],
    itens: [
      { rotulo: 'Músculo deltoide', contem: 'do músculo deltoide' },
      { rotulo: 'Músculo peitoral maior', contem: 'do músculo peitoral maior' },
      { rotulo: 'Músculo trapézio', contem: 'do músculo trapézio' },
      { rotulo: 'Músculo bíceps braquial', contem: 'do músculo bíceps braquial' },
      { rotulo: 'Músculo tríceps braquial', contem: 'do músculo tríceps braquial' },
      { rotulo: 'Músculo gastrocnêmio', contem: 'do músculo gastrocnêmio' },
      ...n('Músculo esternocleidomastóideo', 'Músculo glúteo máximo', 'Músculo sartório', 'Músculo reto femoral', 'Músculo tibial anterior', 'Músculo oblíquo externo do abdome', 'Músculo serrátil anterior'),
    ],
  },
  {
    id: 'musculos-2', trilha: 'musculos', nivel: 2, titulo: 'Coxa, perna e antebraço', camadas: ['musculos'], contexto: ['esqueleto'],
    itens: [
      { rotulo: 'Músculo bíceps femoral', contem: 'do músculo bíceps femoral' },
      ...n('Músculo vasto lateral', 'Músculo vasto medial', 'Músculo grácil', 'Músculo adutor longo', 'Músculo semitendíneo', 'Músculo sóleo', 'Músculo fibular longo', 'Músculo tensor da fáscia lata', 'Músculo glúteo médio', 'Músculo braquiorradial', 'Músculo flexor radial do carpo', 'Músculo extensor dos dedos', 'Músculo semimembranáceo'),
    ],
  },
  {
    id: 'musculos-3', trilha: 'musculos', nivel: 3, titulo: 'Ombro, quadril e pescoço', camadas: ['musculos'], contexto: ['esqueleto'],
    itens: n('Músculo supraespinal', 'Músculo infraespinal', 'Músculo redondo menor', 'Músculo redondo maior', 'Músculo subescapular', 'Músculo romboide maior', 'Músculo levantador da escápula', 'Músculo peitoral menor', 'Músculo piriforme', 'Músculo psoas maior', 'Músculo ilíaco', 'Músculo pectíneo', 'Músculo escaleno anterior', 'Músculo omo-hióideo', 'Diafragma'),
  },
  // ——— digestório ———
  {
    id: 'digestorio-1', trilha: 'digestorio', nivel: 1, titulo: 'Os órgãos do abdome', camadas: ['orgaos'], contexto: ['esqueleto'],
    itens: [
      { rotulo: 'Fígado', grupo: 'liver' },
      { rotulo: 'Pâncreas', grupo: 'pancreas' },
      ...n('Esôfago', 'Estômago', 'Vesícula biliar', 'Duodeno', 'Colo transverso', 'Colo ascendente', 'Colo descendente', 'Reto', 'Apêndice vermiforme', 'Baço', 'Língua'),
    ],
  },
  {
    id: 'digestorio-2', trilha: 'digestorio', nivel: 2, titulo: 'Intestino e vias biliares', camadas: ['orgaos'], contexto: ['esqueleto'], palco: 'itens',
    itens: [
      { rotulo: 'Jejuno', contem: 'do jejuno' },
      { rotulo: 'Íleo', contem: 'do íleo' },
      ...n('Duodeno', 'Junção ileocecal', 'Vesícula biliar', 'Ducto cístico', 'Ducto hepático comum', 'Ducto hepático direito', 'Ducto hepático esquerdo', 'Ducto pancreático', 'Glândula submandibular', 'Glândula sublingual', 'Mesentério do intestino delgado', 'Tênia livre'),
    ],
  },
  {
    id: 'digestorio-3', trilha: 'digestorio', nivel: 3, titulo: 'Segmentos do fígado', camadas: ['orgaos'], contexto: ['esqueleto'], palco: 'itens',
    itens: [
      { rotulo: 'Lobo caudado (segmento I)', nomes: ['Lobo caudado do fígado'] },
      ...['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].map(s => ({ rotulo: `Segmento ${s} do fígado` })),
      ...n('Vesícula biliar', 'Ducto hepático comum'),
    ],
  },
  // ——— respiratório ———
  {
    id: 'respiratorio-1', trilha: 'respiratorio', nivel: 1, titulo: 'Vias aéreas e pulmões', camadas: ['orgaos'], contexto: ['esqueleto'],
    itens: [
      { rotulo: 'Brônquio principal direito', nomes: ['Brônquio principal direito (parte própria)'] },
      ...n('Traqueia', 'Pulmão direito', 'Pulmão esquerdo', 'Brônquio principal esquerdo', 'Esôfago', 'Epiglote', 'Cartilagem tireóidea', 'Cartilagem cricóidea', 'Língua'),
    ],
  },
  {
    id: 'respiratorio-2', trilha: 'respiratorio', nivel: 2, titulo: 'A laringe', camadas: ['orgaos'], palco: 'itens',
    itens: n('Epiglote', 'Cartilagem tireóidea', 'Cartilagem cricóidea', 'Cartilagem aritenóidea', 'Cartilagem corniculada', 'Cartilagem cuneiforme', 'Ligamento vocal', 'Músculo vocal', 'Músculo cricoaritenóideo posterior', 'Músculo cricoaritenóideo lateral', 'Ligamento cricotireóideo mediano', 'Traqueia'),
  },
  {
    id: 'respiratorio-3', trilha: 'respiratorio', nivel: 3, titulo: 'Árvore brônquica segmentar', camadas: ['orgaos'], palco: 'itens',
    itens: [
      { rotulo: 'Brônquio principal direito', nomes: ['Brônquio principal direito (parte própria)'] },
      ...n('Brônquio principal esquerdo', 'Traqueia', 'Árvore bronquial segmentar apical direita', 'Árvore bronquial segmentar apical esquerda', 'Árvore bronquial segmentar medial', 'Árvore bronquial segmentar lateral', 'Árvore bronquial lingular superior', 'Árvore bronquial lingular inferior', 'Árvore bronquial segmentar basilar posterior direita', 'Árvore bronquial segmentar basilar posterior esquerda', 'Árvore bronquial segmentar superior direita'),
    ],
  },
  // ——— coração e vasos ———
  {
    id: 'cardio-1', trilha: 'cardio', nivel: 1, titulo: 'Coração e grandes vasos', camadas: ['orgaos', 'vasos'], contexto: ['esqueleto'],
    itens: [
      { rotulo: 'Coração', grupo: 'heart' },
      ...n('Arco da aorta', 'Parte ascendente da aorta', 'Parte abdominal da aorta', 'Veia cava superior', 'Veia cava inferior', 'Tronco pulmonar', 'Tronco braquiocefálico', 'Artéria carótida comum', 'Artéria subclávia', 'Veia jugular interna', 'Artéria femoral', 'Artéria ilíaca comum'),
    ],
  },
  {
    id: 'cardio-2', trilha: 'cardio', nivel: 2, titulo: 'Artérias e veias do corpo', camadas: ['vasos'], contexto: ['esqueleto'],
    itens: n('Artéria axilar', 'Artéria braquial', 'Artéria radial', 'Artéria ulnar', 'Artéria poplítea', 'Artéria tibial anterior', 'Artéria dorsal do pé', 'Artéria ilíaca externa', 'Artéria renal', 'Artéria vertebral', 'Veia safena magna', 'Veia femoral', 'Veia cefálica', 'Veia basílica', 'Veia porta do fígado'),
  },
  {
    id: 'cardio-3', trilha: 'cardio', nivel: 3, titulo: 'O coração por dentro', camadas: ['orgaos', 'vasos'], palco: 'itens',
    itens: [
      { rotulo: 'Valva mitral', contem: 'da valva mitral' },
      { rotulo: 'Valva tricúspide', contem: 'da valva tricúspide' },
      { rotulo: 'Valva da aorta', contem: 'da valva da aorta' },
      { rotulo: 'Valva do tronco pulmonar', contem: 'da valva do tronco pulmonar' },
      { rotulo: 'Artéria coronária direita', nomes: ['Tronco da artéria coronária direita'] },
      { rotulo: 'Tronco da coronária esquerda', nomes: ['Tronco da artéria coronária esquerda'] },
      { rotulo: 'Ramo interventricular anterior', nomes: ['Tronco do ramo interventricular anterior da artéria coronária esquerda'] },
      { rotulo: 'Ramo circunflexo', nomes: ['Ramo circunflexo da artéria coronária esquerda'] },
      ...n('Cavidade do átrio direito', 'Cavidade do átrio esquerdo', 'Cavidade do ventrículo direito', 'Cavidade do ventrículo esquerdo', 'Seio coronário', 'Veia cardíaca magna'),
    ],
  },
  // ——— nervoso e olho ———
  {
    id: 'nervoso-1', trilha: 'nervoso', nivel: 1, titulo: 'O encéfalo por fora', camadas: ['orgaos', 'nervos'], palco: 'itens',
    itens: n('Cerebelo', 'Ponte', 'Mesencéfalo', 'Medula oblonga', 'Giro pré-central', 'Giro pós-central', 'Giro frontal superior', 'Giro temporal médio', 'Lobo occipital', 'Hipófise', 'Quiasma óptico', 'Nervo óptico'),
  },
  {
    id: 'nervoso-2', trilha: 'nervoso', nivel: 2, titulo: 'O encéfalo por dentro', camadas: ['orgaos'], palco: 'itens',
    itens: n('Corpo caloso', 'Tálamo', 'Hipotálamo', 'Hipocampo', 'Núcleo caudado', 'Putame', 'Globo pálido', 'Cápsula interna', 'Ventrículo lateral', 'Terceiro ventrículo', 'Quarto ventrículo', 'Glândula pineal', 'Corpo amigdaloide', 'Ínsula', 'Fórnice'),
  },
  {
    id: 'nervoso-3', trilha: 'nervoso', nivel: 3, titulo: 'O olho e a órbita', camadas: ['orgaos', 'nervos'], palco: 'itens',
    itens: n('Córnea', 'Íris', 'Lente', 'Esclera', 'Corpo vítreo', 'Parte óptica da retina', 'Músculo reto superior', 'Músculo reto inferior', 'Músculo reto lateral', 'Músculo reto medial', 'Músculo oblíquo superior', 'Glândula lacrimal', 'Saco lacrimal', 'Nervo óptico'),
  },
  // ——— urinário, genital e endócrino ———
  {
    id: 'urogenital-1', trilha: 'urogenital', nivel: 1, titulo: 'Rins, bexiga e glândulas', camadas: ['orgaos'], contexto: ['esqueleto'],
    itens: [
      { rotulo: 'Tireoide (esquemática)', grupo: 'thyroid' },
      { rotulo: 'Timo', grupo: 'thymus' },
      ...n('Rim', 'Ureter', 'Bexiga urinária', 'Próstata', 'Testículo', 'Glândula suprarrenal', 'Hipófise', 'Pâncreas', 'Baço'),
    ],
  },
  {
    id: 'urogenital-2', trilha: 'urogenital', nivel: 2, titulo: 'Genitais masculinos', camadas: ['orgaos'], contexto: ['esqueleto'], palco: 'itens',
    itens: n('Testículo', 'Epidídimo', 'Ducto deferente', 'Glândula seminal', 'Próstata', 'Uretra', 'Bexiga urinária', 'Corpo cavernoso do pênis', 'Corpo esponjoso do pênis', 'Glande do pênis', 'Ureter'),
  },
];

const LADOS = [' esquerdo', ' esquerda', ' direito', ' direita'];

export interface ItemDesafio { id: string; rotulo: string; alvos: AlvoQuiz[] }

/** As peças de cada estrutura da fase, no corpo dado (camadas sem carregar também contam: só usa os nomes). */
export function resolverFase(fase: Fase, corpo: Camada[]): ItemDesafio[] {
  return fase.itens.map(e => {
    const nomes = new Set((e.nomes ?? (e.contem || e.grupo ? [] : [e.rotulo])).flatMap(x => [x, ...LADOS.map(l => x + l)]));
    const alvos: AlvoQuiz[] = [];
    for (const c of corpo) {
      if (!fase.camadas.includes(c.id)) continue;
      c.partes.forEach((p, indice) => {
        const ok = nomes.has(p.pt) || (e.contem && p.pt.includes(e.contem)) || (e.grupo && p.g === e.grupo && !p.pt.startsWith('Gengiva'));
        if (ok) alvos.push({ camada: c.id, indice });
      });
    }
    return { id: fase.id + ':' + e.rotulo, rotulo: e.rotulo, alvos };
  });
}

// ——— rodada ———
export const PERGUNTAS = 10;
export const NOTA_PARA_PASSAR = 7;

/** nota (0–10, meio ponto com dica) → estrelas */
export const estrelas = (nota: number) => (nota >= 9 ? 3 : nota >= NOTA_PARA_PASSAR ? 2 : nota >= 5 ? 1 : 0);

/** Sorteia as perguntas da rodada, sem repetir: primeiro o que ainda não foi dominado, depois o resto. */
export function montarRodada(itens: ItemDesafio[], dominio: Record<string, number>, rnd = Math.random, qtd = PERGUNTAS): ItemDesafio[] {
  return itens
    .filter(i => i.alvos.length)
    .map(i => ({ i, k: (dominado(dominio, i.id) ? 1 : 0) + rnd() * 0.999 }))
    .sort((a, b) => a.k - b.k)
    .slice(0, qtd)
    .map(x => x.i);
}

/** Quatro opções da fase (a certa e três outras da mesma fase), embaralhadas. */
export function opcoesDaFase(certo: ItemDesafio, itens: ItemDesafio[], rnd = Math.random): string[] {
  const outras = itens.filter(i => i.rotulo !== certo.rotulo && i.alvos.length).map(i => ({ r: i.rotulo, k: rnd() })).sort((a, b) => a.k - b.k).slice(0, 3).map(x => x.r);
  const out = [certo.rotulo, ...outras];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ——— progresso salvo ———
export interface ProgressoDesafios {
  /** melhor nota de cada fase */
  melhor: Record<string, number>;
  /** acertos sem dica de cada estrutura (id da fase + rótulo) */
  dominio: Record<string, number>;
}

const KEY = 'pr.v2.anatomia.fases';
let prog: ProgressoDesafios = { melhor: {}, dominio: {}, ...(storage.read<ProgressoDesafios>(KEY) ?? {}) };
const ouvintes = new Set<() => void>();

export const ACERTOS_PARA_DOMINAR = 2;
export const dominado = (dominio: Record<string, number>, id: string) => (dominio[id] ?? 0) >= ACERTOS_PARA_DOMINAR;

/** A fase está liberada? (a primeira de cada trilha sempre; as outras depois de tirar 7 na anterior) */
export function liberada(fase: Fase, melhor: Record<string, number>): boolean {
  if (fase.nivel === 1) return true;
  const anterior = FASES.find(f => f.trilha === fase.trilha && f.nivel === fase.nivel - 1);
  return !anterior || (melhor[anterior.id] ?? 0) >= NOTA_PARA_PASSAR;
}

/** % das estruturas da trilha já dominadas */
export function dominioDaTrilha(trilha: TrilhaId, dominio: Record<string, number>): number {
  const ids = FASES.filter(f => f.trilha === trilha).flatMap(f => f.itens.map(e => f.id + ':' + e.rotulo));
  return ids.length ? ids.filter(id => dominado(dominio, id)).length / ids.length : 0;
}

export const desafios = {
  get: () => prog,
  subscribe(l: () => void) {
    ouvintes.add(l);
    return () => ouvintes.delete(l);
  },
  /** um acerto sem dica numa estrutura */
  acertou(id: string) {
    prog = { ...prog, dominio: { ...prog.dominio, [id]: (prog.dominio[id] ?? 0) + 1 } };
    salvar();
  },
  /** fim de rodada: guarda a melhor nota; devolve se foi recorde */
  terminar(faseId: string, nota: number): boolean {
    const recorde = nota > (prog.melhor[faseId] ?? -1);
    if (recorde) prog = { ...prog, melhor: { ...prog.melhor, [faseId]: nota } };
    salvar();
    return recorde;
  },
};

function salvar() {
  storage.write(KEY, prog);
  ouvintes.forEach(l => l());
}

export const useDesafios = () => useSyncExternalStore(desafios.subscribe, desafios.get, desafios.get);
