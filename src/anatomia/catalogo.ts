/* Catálogo da Anatomia 3D: camadas, peças, sistemas de estudo e as regras do quiz (puro, sem three.js). */
import dados from '../data/anatomia/catalogo.json';

export type Sexo = 'M' | 'F';
export type CamadaId = 'pele' | 'esqueleto' | 'musculos' | 'orgaos' | 'vasos' | 'nervos' | 'ligamentos';
export type SistemaId =
  | 'locomotor'
  | 'digestorio'
  | 'respiratorio'
  | 'cardiovascular'
  | 'urinario'
  | 'reprodutor'
  | 'endocrino'
  | 'nervoso'
  | 'linfatico';

export interface Peca {
  /** Chave estável (fma123 ou a chave do corpo de 147 estruturas). */
  k: string;
  pt: string;
  en: string;
  /** Tipo: bone, muscle, organ, artery, vein, nerve, ligament, tooth, disk, cartilage, brain, skin. */
  t: string;
  /** Estrutura do corpo simplificado a que a peça pertence (liver, kidney_l…). */
  g: string;
  /** Cor da peça (hex). */
  cor?: string;
}

export interface Camada {
  id: CamadaId;
  nome: string;
  arquivos: string[];
  bytes: number;
  partes: Peca[];
}

export const PASTA: string = dados.pasta;

export const CAMADAS: { id: CamadaId; nome: string; cor: string }[] = [
  { id: 'pele', nome: 'Pele', cor: '#e8b896' },
  { id: 'esqueleto', nome: 'Esqueleto', cor: '#e6dcc4' },
  { id: 'musculos', nome: 'Músculos', cor: '#c0504d' },
  { id: 'orgaos', nome: 'Órgãos', cor: '#d98b74' },
  { id: 'vasos', nome: 'Vasos', cor: '#c62828' },
  { id: 'nervos', nome: 'Nervos', cor: '#e8c547' },
  { id: 'ligamentos', nome: 'Ligamentos', cor: '#b8c4cc' },
];

export const SISTEMAS: { id: SistemaId; nome: string }[] = [
  { id: 'digestorio', nome: 'Digestório' },
  { id: 'endocrino', nome: 'Endócrino' },
  { id: 'urinario', nome: 'Urinário' },
  { id: 'reprodutor', nome: 'Reprodutor' },
  { id: 'respiratorio', nome: 'Respiratório' },
  { id: 'cardiovascular', nome: 'Cardiovascular' },
  { id: 'nervoso', nome: 'Nervoso e sentidos' },
  { id: 'locomotor', nome: 'Locomotor' },
  { id: 'linfatico', nome: 'Linfático' },
];

/** Nomes em português das estruturas do corpo simplificado (147 estruturas, usado no corpo feminino). */
export const NOMES_BASE: Record<string, string> = {
  skin: 'Pele',
  abdominal_muscles: 'Músculos da parede abdominal', back_muscles_l: 'Músculos do dorso esquerdos', back_muscles_r: 'Músculos do dorso direitos',
  calf_l: 'Músculos da panturrilha esquerdos', calf_r: 'Músculos da panturrilha direitos', chest_muscles_l: 'Músculo peitoral maior esquerdo',
  chest_muscles_r: 'Músculo peitoral maior direito', deltoid_l: 'Músculo deltoide esquerdo', deltoid_r: 'Músculo deltoide direito', diaphragm: 'Diafragma',
  foot_muscles_l: 'Músculos do pé esquerdo', foot_muscles_r: 'Músculos do pé direito', forearm_muscles_l: 'Músculos do antebraço esquerdo',
  forearm_muscles_r: 'Músculos do antebraço direito', gluteal_l: 'Músculos glúteos esquerdos', gluteal_r: 'Músculos glúteos direitos',
  hamstrings_l: 'Músculos isquiotibiais esquerdos', hamstrings_r: 'Músculos isquiotibiais direitos', hand_muscles_l: 'Músculos da mão esquerda',
  hand_muscles_r: 'Músculos da mão direita', iliopsoas_l: 'Músculo iliopsoas esquerdo', iliopsoas_r: 'Músculo iliopsoas direito',
  adductors_l: 'Músculos adutores da coxa esquerdos', adductors_r: 'Músculos adutores da coxa direitos', intercostals_l: 'Músculos intercostais esquerdos',
  intercostals_r: 'Músculos intercostais direitos', neck_muscles_l: 'Músculos do pescoço esquerdos', neck_muscles_r: 'Músculos do pescoço direitos',
  pelvic_floor: 'Músculos do assoalho pélvico', quadriceps_l: 'Músculo quadríceps femoral esquerdo', quadriceps_r: 'Músculo quadríceps femoral direito',
  rotator_cuff_l: 'Manguito rotador esquerdo', rotator_cuff_r: 'Manguito rotador direito', shin_muscles_l: 'Músculos anteriores da perna esquerdos',
  shin_muscles_r: 'Músculos anteriores da perna direitos', shoulder_muscles_l: 'Músculos do cíngulo do membro superior esquerdos',
  shoulder_muscles_r: 'Músculos do cíngulo do membro superior direitos', trapezius_l: 'Músculo trapézio esquerdo', trapezius_r: 'Músculo trapézio direito',
  upper_arm_muscles_l: 'Músculos do braço esquerdo', upper_arm_muscles_r: 'Músculos do braço direito',
  cranial_nerves: 'Nervos cranianos e do olho', spinal_cord: 'Medula espinal',
  adrenal_l: 'Glândula suprarrenal esquerda', adrenal_r: 'Glândula suprarrenal direita', appendix: 'Apêndice vermiforme', brain: 'Encéfalo (cérebro)',
  brainstem: 'Tronco encefálico', breast_l: 'Mama esquerda', breast_r: 'Mama direita', bronchi: 'Brônquios', cerebellum: 'Cerebelo', esophagus: 'Esôfago',
  eye_l: 'Olho esquerdo', eye_r: 'Olho direito', fallopian_tubes: 'Tubas uterinas', gallbladder: 'Vesícula biliar e vias biliares', heart: 'Coração',
  kidney_l: 'Rim esquerdo', kidney_r: 'Rim direito', colon: 'Intestino grosso (colo)', larynx: 'Laringe', liver: 'Fígado', lung_l: 'Pulmão esquerdo',
  lung_r: 'Pulmão direito', reproductive: 'Órgãos genitais masculinos', ovary_l: 'Ovário esquerdo', ovary_r: 'Ovário direito', pancreas: 'Pâncreas',
  pharynx: 'Faringe', pituitary: 'Hipófise', prostate: 'Próstata', salivary_glands: 'Glândulas salivares', small_intestine: 'Intestino delgado',
  spleen: 'Baço', stomach: 'Estômago', thymus: 'Timo', tongue: 'Língua', trachea: 'Traqueia', ureter_l: 'Ureter esquerdo', ureter_r: 'Ureter direito',
  bladder: 'Bexiga urinária', uterus: 'Útero', vagina: 'Vagina', thyroid: 'Tireoide (esquemática)', parathyroid: 'Paratireoides (esquemáticas)',
  spine_cervical: 'Coluna cervical', clavicle_l: 'Clavícula esquerda', clavicle_r: 'Clavícula direita', foot_l: 'Ossos do pé esquerdo', foot_r: 'Ossos do pé direito',
  forearm_l: 'Rádio e ulna esquerdos', forearm_r: 'Rádio e ulna direitos', hand_l: 'Ossos da mão esquerda', hand_r: 'Ossos da mão direita', mandible: 'Mandíbula',
  patella_l: 'Patela esquerda', patella_r: 'Patela direita', spine_lumbar: 'Coluna lombar', pelvis: 'Pelve (ossos do quadril e sacro)', ribs_l: 'Costelas esquerdas',
  ribs_r: 'Costelas direitas', lower_leg_l: 'Tíbia e fíbula esquerdas', lower_leg_r: 'Tíbia e fíbula direitas', scapula_l: 'Escápula esquerda',
  scapula_r: 'Escápula direita', skull: 'Crânio', sternum: 'Esterno', teeth: 'Dentes e gengivas', femur_l: 'Fêmur esquerdo', femur_r: 'Fêmur direito',
  spine_thoracic: 'Coluna torácica', humerus_l: 'Úmero esquerdo', humerus_r: 'Úmero direito',
  aorta: 'Aorta', arteries_abdomen: 'Artérias do abdome', arteries_thorax: 'Artérias do tórax', arteries_head: 'Artérias da cabeça e do pescoço',
  arteries_arm_l: 'Artérias do membro superior esquerdo', arteries_leg_l: 'Artérias do membro inferior esquerdo', arteries_pelvis: 'Artérias da pelve',
  arteries_arm_r: 'Artérias do membro superior direito', arteries_leg_r: 'Artérias do membro inferior direito', carotid_l: 'Artéria carótida esquerda',
  carotid_r: 'Artéria carótida direita', coronary_arteries: 'Artérias coronárias', vena_cava_inferior: 'Veia cava inferior', pulmonary_vessels: 'Vasos pulmonares',
  vena_cava_superior: 'Veia cava superior', veins_abdomen: 'Veias do abdome', veins_thorax: 'Veias do tórax', veins_arm_l: 'Veias do membro superior esquerdo',
  veins_leg_l: 'Veias do membro inferior esquerdo', veins_pelvis: 'Veias da pelve', veins_arm_r: 'Veias do membro superior direito', veins_leg_r: 'Veias do membro inferior direito',
};

const TIPO_BASE: Record<string, string> = { pele: 'skin', esqueleto: 'bone', musculos: 'muscle', orgaos: 'organ', vasos: 'artery', nervos: 'nerve' };

type CamadaBruta = { arquivos: string[]; bytes: number; partes: { k: string; pt?: string; en: string; t?: string; g?: string; cor?: string }[] };

function montar(origem: Record<string, CamadaBruta>, sexo: Sexo): Camada[] {
  return CAMADAS.filter(c => origem[c.id]).map(c => {
    const o = origem[c.id];
    return {
      id: c.id,
      nome: c.nome,
      arquivos: o.arquivos,
      bytes: o.bytes,
      partes: o.partes.map(p => ({
        k: p.k,
        pt: p.pt ?? NOMES_BASE[p.k] ?? p.en,
        en: p.en,
        t: p.t ?? (sexo === 'F' && c.id === 'vasos' && /^vein|vena/.test(p.k) ? 'vein' : TIPO_BASE[c.id] ?? 'organ'),
        g: p.g ?? p.k,
        cor: p.cor,
      })),
    };
  });
}

export const CORPO: Record<Sexo, Camada[]> = {
  M: montar(dados.camadas as unknown as Record<string, CamadaBruta>, 'M'),
  F: montar(dados.feminino as unknown as Record<string, CamadaBruta>, 'F'),
};

// ——— Sistemas de estudo (uma peça pode estar em mais de um) ———
const GRUPOS: Partial<Record<SistemaId, string[]>> = {
  digestorio: ['esophagus', 'stomach', 'liver', 'gallbladder', 'pancreas', 'small_intestine', 'colon', 'appendix', 'tongue', 'pharynx', 'salivary_glands', 'teeth'],
  respiratorio: ['lung_l', 'lung_r', 'bronchi', 'trachea', 'larynx', 'pharynx', 'diaphragm'],
  urinario: ['kidney_l', 'kidney_r', 'ureter_l', 'ureter_r', 'bladder'],
  reprodutor: ['reproductive', 'prostate', 'uterus', 'ovary_l', 'ovary_r', 'fallopian_tubes', 'vagina', 'breast_l', 'breast_r'],
  endocrino: ['adrenal_l', 'adrenal_r', 'pituitary', 'thymus', 'pancreas', 'ovary_l', 'ovary_r', 'thyroid', 'parathyroid'],
  cardiovascular: ['heart'],
  nervoso: ['brain', 'brainstem', 'cerebellum', 'eye_l', 'eye_r', 'cranial_nerves', 'spinal_cord'],
  linfatico: ['spleen', 'thymus'],
};

/** Peças que pertencem a um sistema por nome, além do grupo (ex.: testículos também são glândulas endócrinas). */
const POR_NOME: Partial<Record<SistemaId, RegExp>> = {
  endocrino: /^(Testículo|Parênquima do pâncreas|Pâncreas$)/,
};

export function sistemasDe(p: Peca, camada: CamadaId): SistemaId[] {
  const s = new Set<SistemaId>();
  if (camada === 'esqueleto' || camada === 'ligamentos' || (camada === 'musculos' && p.g !== 'diaphragm')) s.add('locomotor');
  if (camada === 'vasos') s.add('cardiovascular');
  if (camada === 'nervos') s.add('nervoso');
  for (const [id, grupos] of Object.entries(GRUPOS) as [SistemaId, string[]][]) if (grupos.includes(p.g)) s.add(id);
  for (const [id, re] of Object.entries(POR_NOME) as [SistemaId, RegExp][]) if (re.test(p.pt)) s.add(id);
  // dentes: digestório (mastigação) e esqueleto; o diafragma: respiratório e locomotor
  if (p.g === 'diaphragm') s.add('locomotor');
  return [...s];
}

/** Camadas que fazem sentido ligar para estudar um sistema. */
export const CAMADAS_DO_SISTEMA: Record<SistemaId, CamadaId[]> = {
  digestorio: ['esqueleto', 'orgaos'],
  endocrino: ['esqueleto', 'orgaos'],
  urinario: ['esqueleto', 'orgaos'],
  reprodutor: ['esqueleto', 'orgaos'],
  respiratorio: ['esqueleto', 'orgaos', 'musculos'],
  cardiovascular: ['esqueleto', 'orgaos', 'vasos'],
  nervoso: ['esqueleto', 'orgaos', 'nervos'],
  locomotor: ['esqueleto', 'musculos', 'ligamentos'],
  linfatico: ['esqueleto', 'orgaos'],
};

// ——— Busca ———
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

export interface Achado { camada: CamadaId; indice: number; peca: Peca }

export function buscar(camadas: Camada[], termo: string, limite = 30): Achado[] {
  const palavras = normalizar(termo).split(/\s+/).filter(Boolean);
  if (palavras.join('').length < 2) return [];
  const out: (Achado & { nota: number })[] = [];
  for (const c of camadas)
    c.partes.forEach((p, i) => {
      const alvo = normalizar(p.pt) + ' | ' + normalizar(p.en);
      if (!palavras.every(w => alvo.includes(w))) return;
      const nome = normalizar(p.pt);
      out.push({ camada: c.id, indice: i, peca: p, nota: (nome.startsWith(palavras[0]) ? 0 : 1) * 1000 + nome.length });
    });
  return out.sort((a, b) => a.nota - b.nota).slice(0, limite);
}

/** Termo para procurar questões sobre a peça: tira lado, "parte de", número de segmento… */
export function termoDeBusca(pt: string): string {
  return pt
    .replace(/\s+(direit[oa]s?|esquerd[oa]s?)\b/gi, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/^(Parte|Cabeça|Segmento|Ramo|Tributária|Cavidade|Parede)\s+[^ ]*\s*(d[oae]s?\s+)?/i, '')
    .trim();
}

// ——— Quiz ———
export interface AlvoQuiz { camada: CamadaId; indice: number }

/** Uma pergunta do quiz: uma peça ou um órgão inteiro (qualquer parte dele vale). */
export interface ItemQuiz {
  id: string;
  rotulo: string;
  tipo: string;
  grupo: string;
  alvos: AlvoQuiz[];
  /** Peso no sorteio: órgãos inteiros saem mais; dentes e vasos pequenos, menos. */
  peso: number;
}

const PESO: Record<string, number> = { organ: 1.5, brain: 1, bone: 1, muscle: 1, artery: 0.6, vein: 0.6, nerve: 0.6, tooth: 0.2 };

const TIPOS_FORA = new Set(['ligament', 'skin', 'disk', 'cartilage']);

/**
 * Monta os itens do quiz a partir das peças disponíveis: cada peça com nome próprio e, para os órgãos
 * divididos em partes (fígado em segmentos, coração, intestino, encéfalo…), o órgão inteiro.
 */
export function itensQuiz(partes: { camada: CamadaId; indice: number; peca: Peca; raio?: number }[]): ItemQuiz[] {
  const itens: ItemQuiz[] = [];
  const porGrupo = new Map<string, AlvoQuiz[]>();
  for (const { camada, indice, peca, raio } of partes) {
    if (TIPOS_FORA.has(peca.t)) continue;
    // peças grandes e com nome "de livro" saem mais; ramos, tributárias e partes, menos
    const tamanho = raio === undefined ? 1 : Math.min(1.5, Math.max(0.3, raio / 0.05));
    const detalhe = /^(Tributária|Ramo|Ramos|Parte|Primeir|Segund|Terceir)/.test(peca.pt) ? 0.3 : 1;
    itens.push({ id: camada + ':' + peca.k, rotulo: peca.pt, tipo: peca.t, grupo: peca.g, alvos: [{ camada, indice }], peso: (PESO[peca.t] ?? 1) * tamanho * detalhe });
    // a origem põe a gengiva junto das glândulas salivares: não conta como parte do órgão
    if (camada === 'orgaos' && !peca.pt.startsWith('Gengiva')) porGrupo.set(peca.g, [...(porGrupo.get(peca.g) ?? []), { camada, indice }]);
  }
  for (const [g, alvos] of porGrupo) {
    const rotulo = NOMES_BASE[g];
    if (!rotulo || alvos.length < 2 || itens.some(i => i.rotulo === rotulo)) continue;
    itens.push({ id: 'grupo:' + g, rotulo, tipo: 'organ', grupo: g, alvos, peso: 5 });
  }
  return itens;
}

/** Sorteia um item pelo peso, evitando os últimos perguntados. */
export function sortear(itens: ItemQuiz[], recentes: string[], rnd = Math.random): ItemQuiz | null {
  const livres = itens.filter(c => !recentes.includes(c.id));
  const pool = livres.length ? livres : itens;
  const total = pool.reduce((a, c) => a + c.peso, 0);
  let x = rnd() * total;
  for (const c of pool) if ((x -= c.peso) < 0) return c;
  return pool.at(-1) ?? null;
}

/** Quatro opções (a certa e três com nome diferente, de preferência do mesmo grupo e tipo), embaralhadas. */
export function alternativas(certa: ItemQuiz, itens: ItemQuiz[], rnd = Math.random): string[] {
  const out = [certa.rotulo];
  const ordem = [...itens]
    .map(c => ({ c, p: (c.grupo === certa.grupo ? 0 : 2) + (c.tipo === certa.tipo ? 0 : 1) + rnd() }))
    .sort((a, b) => a.p - b.p);
  for (const { c } of ordem) {
    if (out.length === 4) break;
    if (!out.includes(c.rotulo)) out.push(c.rotulo);
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** O toque numa peça responde a pergunta? (vale qualquer parte do órgão ou outra peça com o mesmo nome) */
export const acertou = (item: ItemQuiz, tocada: AlvoQuiz, nomeTocado: string) =>
  item.alvos.some(a => a.camada === tocada.camada && a.indice === tocada.indice) || nomeTocado === item.rotulo;

export const CREDITO =
  'Anatomia: BodyParts3D © The Database Center for Life Science (CC BY 4.0), simplificado pelo human-atlas; corpo feminino: órgãos do Human Reference Atlas (HuBMAP, CC BY 4.0) e corpo do MakeHuman (CC0), adaptados pelo open-anatomy-3d (CC BY 4.0); seleção e nomes em português pelo abussola-med-models (CC BY 4.0). Modificado para o Estudo PR, que acrescentou a tireoide e as paratireoides em forma esquemática (o BodyParts3D não as tem). Para estudo, não para diagnóstico.';
