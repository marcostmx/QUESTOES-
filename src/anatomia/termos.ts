/*
 * Termos anatômicos que aparecem nas questões → o que mostrar no 3D. Leve (não carrega o catálogo):
 * a tela de questões só monta o link; a Anatomia 3D resolve os nomes e grupos quando abre.
 */
export interface Destino {
  /** Rótulo do botão. */
  rotulo: string;
  /** Nomes exatos das peças (catálogo) ou grupos do corpo (liver, kidney_l…). */
  nomes?: string[];
  grupos?: string[];
  /** Corpo feminino para os órgãos que só ele tem. */
  sexo?: 'F';
}

type Regra = [RegExp, Destino];

const LR = (n: string) => [`${n} direito`, `${n} esquerdo`];
const LRa = (n: string) => [`${n} direita`, `${n} esquerda`];

/** Em ordem de prioridade: os termos mais específicos primeiro. */
const REGRAS: Regra[] = [
  [/\btronco celiaco\b/, { rotulo: 'Tronco celíaco', nomes: ['Tronco celíaco'] }],
  [/\barteria mesenterica superior\b/, { rotulo: 'Artéria mesentérica superior', nomes: ['Artéria mesentérica superior'] }],
  [/\barteria mesenterica inferior\b/, { rotulo: 'Artéria mesentérica inferior', nomes: ['Artéria mesentérica inferior'] }],
  [/\bveia mesenterica superior\b/, { rotulo: 'Veia mesentérica superior', nomes: ['Veia mesentérica superior'] }],
  [/\bveia porta\b/, { rotulo: 'Veia porta', nomes: ['Veia porta do fígado'] }],
  [/\b(arteria|veia) esplenica\b/, { rotulo: 'Vasos esplênicos', nomes: ['Artéria esplênica', 'Veia esplênica'] }],
  [/\barterias? renais?\b/, { rotulo: 'Artérias renais', nomes: LRa('Artéria renal') }],
  [/\bveias? renais?\b/, { rotulo: 'Veias renais', nomes: LRa('Veia renal') }],
  [/\bveias? cavas?\b/, { rotulo: 'Veias cavas', nomes: ['Veia cava superior', 'Veia cava inferior'] }],
  [/\btronco pulmonar\b/, { rotulo: 'Tronco pulmonar', nomes: ['Tronco pulmonar'] }],
  [/\bcoronaria/, { rotulo: 'Coração', grupos: ['heart', 'coronary_arteries'] }],
  [/\baorta\b/, { rotulo: 'Aorta', grupos: ['aorta'] }],
  [/\bducto cistico\b/, { rotulo: 'Ducto cístico', nomes: ['Ducto cístico'] }],
  [/\b(vias biliares|ducto hepatico|coledoco)\b/, { rotulo: 'Vias biliares', grupos: ['gallbladder'] }],
  [/\bvesicula biliar\b/, { rotulo: 'Vesícula biliar', nomes: ['Vesícula biliar'] }],
  [/\bducto pancreatico\b/, { rotulo: 'Ducto pancreático', nomes: ['Ducto pancreático'] }],
  [/\bpancrea/, { rotulo: 'Pâncreas', nomes: ['Pâncreas'] }],
  [/\b(figado|hepatic[oa]s?)\b/, { rotulo: 'Fígado', grupos: ['liver'] }],
  [/\bduoden/, { rotulo: 'Duodeno', nomes: ['Duodeno'] }],
  [/\b(jejuno|ileo|intestino delgado)\b/, { rotulo: 'Intestino delgado', grupos: ['small_intestine'] }],
  [/\b(intestino grosso|colon|colo (ascendente|transverso|descendente|sigmoide))\b/, { rotulo: 'Intestino grosso', grupos: ['colon'] }],
  [/\bapendice\b/, { rotulo: 'Apêndice vermiforme', nomes: ['Apêndice vermiforme'] }],
  [/\b(estomago|gastric[oa]s?|piloro)\b/, { rotulo: 'Estômago', nomes: ['Estômago'] }],
  [/\besofag/, { rotulo: 'Esôfago', nomes: ['Esôfago'] }],
  [/\bglandulas? (submandibular|sublingual|salivar)/, { rotulo: 'Glândulas salivares', grupos: ['salivary_glands'] }],
  [/\blingua\b/, { rotulo: 'Língua', grupos: ['tongue'] }],
  [/\bbaco\b/, { rotulo: 'Baço', nomes: ['Baço'] }],
  [/\b(suprarrenal|suprarrenais|adrenal|adrenais)\b/, { rotulo: 'Glândulas suprarrenais', grupos: ['adrenal_l', 'adrenal_r'] }],
  [/\b(hipofise|adeno-hipofise|neuro-hipofise)\b/, { rotulo: 'Hipófise', nomes: ['Hipófise'] }],
  [/\btimo\b/, { rotulo: 'Timo', grupos: ['thymus'] }],
  [/\b(tireoide|tireoidian[oa]s?)\b/, { rotulo: 'Tireoide', grupos: ['thyroid'] }],
  [/\bureter/, { rotulo: 'Ureteres', grupos: ['ureter_l', 'ureter_r'] }],
  [/\buretra\b/, { rotulo: 'Uretra', nomes: ['Uretra'] }],
  [/\bbexiga\b/, { rotulo: 'Bexiga urinária', nomes: ['Bexiga urinária'] }],
  [/\b(rim|rins|renal|renais|nefrons?|glomerul[oa]s?|glomerular(es)?)\b/, { rotulo: 'Rins', grupos: ['kidney_l', 'kidney_r'] }],
  [/\bprostata\b/, { rotulo: 'Próstata', nomes: ['Próstata'] }],
  [/\bepididimo/, { rotulo: 'Epidídimo', nomes: LR('Epidídimo') }],
  [/\b(ducto deferente|ductos deferentes)\b/, { rotulo: 'Ductos deferentes', nomes: LR('Ducto deferente') }],
  [/\b(glandulas? seminal|glandulas seminais|vesiculas? seminal|vesiculas seminais)/, { rotulo: 'Glândulas seminais', nomes: LRa('Glândula seminal') }],
  [/\btesticul/, { rotulo: 'Testículos', nomes: LR('Testículo') }],
  [/\bpenis\b/, { rotulo: 'Pênis', nomes: ['Corpo cavernoso do pênis', 'Corpo esponjoso do pênis', 'Glande do pênis'] }],
  [/\b(utero|uterin[oa]s?|endometri)/, { rotulo: 'Útero', grupos: ['uterus', 'fallopian_tubes', 'ovary_l', 'ovary_r'], sexo: 'F' }],
  [/\bovari/, { rotulo: 'Ovários', grupos: ['ovary_l', 'ovary_r'], sexo: 'F' }],
  [/\b(tubas? uterinas?|trompas?)\b/, { rotulo: 'Tubas uterinas', grupos: ['fallopian_tubes'], sexo: 'F' }],
  [/\bvagina\b/, { rotulo: 'Vagina', grupos: ['vagina'], sexo: 'F' }],
  [/\b(mama|mamas|mamari[oa]s?)\b/, { rotulo: 'Mamas', grupos: ['breast_l', 'breast_r'], sexo: 'F' }],
  [/\b(coracao|cardiac[oa]s?|ventricul|atrio|valva mitral|valva tricuspide)/, { rotulo: 'Coração', grupos: ['heart'] }],
  [/\btraqueia\b/, { rotulo: 'Traqueia', nomes: ['Traqueia'] }],
  [/\bbronqu/, { rotulo: 'Brônquios', grupos: ['bronchi'] }],
  [/\blaring/, { rotulo: 'Laringe', grupos: ['larynx'] }],
  [/\bfaring/, { rotulo: 'Faringe', grupos: ['pharynx'] }],
  [/\b(pulmao|pulmoes|pulmonar|pulmonares)\b/, { rotulo: 'Pulmões', nomes: ['Pulmão direito', 'Pulmão esquerdo'] }],
  [/\bdiafragma\b/, { rotulo: 'Diafragma', nomes: ['Diafragma'] }],
  [/\bcerebelo\b/, { rotulo: 'Cerebelo', nomes: ['Cerebelo'] }],
  [/\b(encefalo|cerebr[oa]l?)\b/, { rotulo: 'Encéfalo', grupos: ['brain', 'brainstem', 'cerebellum'] }],
  [/\bfemur\b/, { rotulo: 'Fêmur', nomes: LR('Fêmur') }],
  [/\bumero\b/, { rotulo: 'Úmero', nomes: LR('Úmero') }],
  [/\bescapula\b/, { rotulo: 'Escápula', nomes: LRa('Escápula') }],
  [/\bclavicula\b/, { rotulo: 'Clavícula', nomes: LRa('Clavícula') }],
];

const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Matérias com o botão "Ver no 3D": em SOP 3 vale o texto todo; nas clínicas, só o enunciado. */
export const MATERIAS_3D: Record<string, 'tudo' | 'enunciado'> = { sop3: 'tudo', fisiopatologia: 'enunciado', propedeutica: 'enunciado', 'bases-cirurgicas': 'enunciado' };

/** O primeiro termo anatômico do texto que dá para mostrar no 3D (ou nada). */
export function destinoNoTexto(texto: string): Destino | null {
  const t = normalizar(texto);
  for (const [re, d] of REGRAS) if (re.test(t)) return d;
  return null;
}

/** Caminho (sem #/) que abre a Anatomia 3D mostrando o destino. */
export function caminhoAnatomia(d: Destino): string {
  const q = new URLSearchParams();
  if (d.nomes) q.set('n', d.nomes.join('|'));
  if (d.grupos) q.set('g', d.grupos.join(','));
  if (d.sexo) q.set('s', d.sexo);
  q.set('r', d.rotulo);
  return 'anatomia?' + q.toString();
}

export const TODAS_AS_REGRAS = REGRAS.map(r => r[1]);
