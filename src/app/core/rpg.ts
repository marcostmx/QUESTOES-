/**
 * Jornada do Residente: camada de RPG sobre o estudo.
 *  - Maestria: cada matéria é um atributo (nível 1–10) que sobe com questões acertadas.
 *  - Chefes: uma batalha por matéria, em 3 níveis. Acertos tiram vida do chefe (3 seguidos = golpe crítico);
 *    erros custam um coração. As respostas contam no estudo normal (revisão, estatísticas, erros).
 *  - Créditos: ganhos em missões diárias e vitórias; compram itens de batalha (dica e café).
 * Estado guardado neste aparelho (pr.v2.rpg).
 */
import { useSyncExternalStore } from 'react';
import type { Question, SubjectId } from '../../data/schema';
import type { QuestionState, Result, StudyData } from './study';
import { storage } from './store';

/* ---------- chefes ---------- */
export interface Chefe { nome: string; titulo: string; fala: string; derrota: string }
export const CHEFES: Record<SubjectId, Chefe> = {
  propedeutica: { nome: 'O Sopro Silencioso', titulo: 'Guardião da Ala de Semiologia', fala: 'Você nunca vai me ouvir no foco certo…', derrota: 'Fui auscultado. Bem no foco.' },
  fisiopatologia: { nome: 'A Tempestade Inflamatória', titulo: 'Senhora da Ala de Fisiopatologia', fala: 'Citocinas, liberem-se!', derrota: 'A cascata… foi interrompida.' },
  farmacologia: { nome: 'O Alquimista das Interações', titulo: 'Mestre da Ala de Farmacologia', fala: 'Duas doses, um citocromo, infinitas interações.', derrota: 'Meia-vida… chegando ao fim.' },
  'bases-cirurgicas': { nome: 'O Senhor do Choque', titulo: 'Guardião do Centro Cirúrgico', fala: 'Sua volemia é minha!', derrota: 'Reposto e estabilizado. Vencido.' },
  gis2: { nome: 'O Viés Oculto', titulo: 'Guardião da Ala de Epidemiologia', fala: 'Seu estudo está confundido desde o início.', derrota: 'Ajustado pelo fator de confusão…' },
  'iesc-iv': { nome: 'A Fila Interminável', titulo: 'Senhora da Unidade Básica', fala: 'Hoje tem 40 pacientes e nenhum prontuário.', derrota: 'Atendimento organizado. Fila zerada.' },
  'hmp-iv': { nome: 'O Paciente Evasivo', titulo: 'Guardião da Ala de Comunicação', fala: 'Não vou contar nada… a menos que você pergunte direito.', derrota: 'Você me escutou. Eu conto tudo.' },
  sop3: { nome: 'O Labirinto do Néfron', titulo: 'Guardião da Ala de SOI III', fala: 'Filtre-me se for capaz.', derrota: 'Reabsorvido com sucesso.' },
};

export interface NivelChefe { questoes: number; acertosParaVencer: number; coracoes: number; creditos: number; xp: number }
/** masmorra de um tema (8 questões) e chefe da semana (15 questões de todas as matérias) */
export const NIVEL_MASMORRA: NivelChefe = { questoes: 8, acertosParaVencer: 6, coracoes: 3, creditos: 25, xp: 60 };
export const NIVEL_SEMANA: NivelChefe = { questoes: 15, acertosParaVencer: 10, coracoes: 4, creditos: 200, xp: 220 };
export const CHEFE_SEMANA: Chefe = { nome: 'O Plantão de 36 Horas', titulo: 'Chefe da semana: todas as alas', fala: 'Sem dormir, sem comer, sem fim. Vamos ver quanto você aguenta.', derrota: 'Plantão passado. Pode ir descansar, residente.' };
/** chave da semana (segunda-feira da semana, AAAA-MM-DD) */
/* ---------- chefes de OSCE: estações dos materiais; a nota de cada estação vira dano ---------- */
export type SistemaChefe = 'abdome' | 'cardiovascular' | 'respiratorio' | 'neurologico' | 'pressao';
export const CHEFES_OSCE: Record<SistemaChefe, Chefe> = {
  abdome: { nome: 'O Avaliador do Abdome', titulo: 'Chefe de OSCE · abdome', fala: 'Inspeção, ausculta, percussão, palpação. Nessa ordem. Mostre.', derrota: 'Abdome examinado como manda o checklist. Aprovado.' },
  cardiovascular: { nome: 'A Banca do Precórdio', titulo: 'Chefe de OSCE · cardiovascular', fala: 'Focos, bulhas, sopros e pulsos. Sem pular etapa.', derrota: 'Ritmo regular, bulhas normofonéticas, candidato aprovado.' },
  respiratorio: { nome: 'O Examinador do Tórax', titulo: 'Chefe de OSCE · respiratório', fala: 'Expansibilidade, frêmito, percussão e ausculta comparativa. Os dois lados.', derrota: 'Murmúrio presente e simétrico. Você passou.' },
  neurologico: { nome: 'O Guardião dos Reflexos', titulo: 'Chefe de OSCE · neurológico', fala: 'Força, reflexos, sensibilidade, coordenação, marcha. Quero ver tudo.', derrota: 'Exame neurológico completo. Pode seguir.' },
  pressao: { nome: 'A Senhora do Manguito', titulo: 'Chefe de OSCE · aferição da PA', fala: 'Repouso, manguito certo, palpatório antes. Errou o preparo, errou a medida.', derrota: 'Duas medidas, média correta. Bem aferido.' },
};
export const SISTEMAS_CHEFE = Object.keys(CHEFES_OSCE) as SistemaChefe[];
/** cada estação vale até 100 de dano; para vencer, média de 70 */
export const NOTA_CHEFE_OSCE = 70;
export const NIVEL_OSCE: NivelChefe = { questoes: 3, acertosParaVencer: 3 * NOTA_CHEFE_OSCE, coracoes: 0, creditos: 150, xp: 120 };
export interface BatalhaOsce { sistema: SistemaChefe; inicio: number; ids: string[] }

/** sorteia as estações do chefe (prefere as ainda não feitas) */
export function escolherEstacoes(disponiveis: string[], feitas: Set<string>, n = 3, rnd = Math.random): string[] {
  const emb = [...disponiveis].map(id => ({ id, k: (feitas.has(id) ? 1 : 0) + rnd() * 0.9 })).sort((a, b) => a.k - b.k);
  return emb.slice(0, n).map(x => x.id);
}

/**
 * Estado da batalha a partir do histórico do OSCE: vale a PRIMEIRA tentativa de cada estação feita depois
 * do início (como na prova, sem refazer). Itens verbais não autoavaliados contam como não feitos. Vida = 70 × nº de estações.
 */
export function estadoBatalhaOsce(b: BatalhaOsce, hist: { id: string; date: number; nota: number; pendentes: number }[]) {
  const vidaMax = b.ids.length * NOTA_CHEFE_OSCE;
  const golpes = b.ids.map(id => {
    const t = hist.filter(r => r.id === id && r.date >= b.inicio).sort((x, y) => x.date - y.date)[0];
    return { id, nota: t ? t.nota : null, pendente: !!t && t.pendentes > 0 };
  });
  const dano = golpes.reduce((a, g) => a + (g.nota ?? 0), 0);
  const fechadas = golpes.filter(g => g.nota != null).length;
  const vida = Math.max(0, vidaMax - dano);
  const fim: null | 'vitoria' | 'derrota' = fechadas < b.ids.length ? null : vida === 0 ? 'vitoria' : 'derrota';
  return { golpes, dano, vida, vidaMax, fim };
}

export function semanaDe(t: number) {
  const d = new Date(t);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export const NIVEIS: NivelChefe[] = [
  { questoes: 10, acertosParaVencer: 6, coracoes: 3, creditos: 40, xp: 60 },
  { questoes: 12, acertosParaVencer: 8, coracoes: 3, creditos: 80, xp: 120 },
  { questoes: 15, acertosParaVencer: 11, coracoes: 3, creditos: 150, xp: 220 },
];

/* ---------- maestria ---------- */
const LIMIARES = [0, 5, 15, 30, 50, 80, 120, 170, 230, 300];
/** questões distintas da matéria acertadas ao menos uma vez → nível 1–10 */
export function maestria(questoes: Question[], estado: Record<string, QuestionState>) {
  const acertadas = questoes.filter(q => (estado[q.id]?.correctCount ?? 0) > 0).length;
  let nivel = 1;
  while (nivel < LIMIARES.length && acertadas >= LIMIARES[nivel]) nivel++;
  const atual = LIMIARES[nivel - 1];
  const prox = LIMIARES[nivel] ?? null;
  return { nivel, acertadas, prox, progresso: prox ? (acertadas - atual) / (prox - atual) : 1 };
}

/* ---------- batalha (puro) ---------- */
export interface Batalha { vida: number; vidaMax: number; coracoes: number; combo: number; respondidas: number; acertos: number; total: number; fim: null | 'vitoria' | 'derrota'; ultimo?: { dano: number; critico: boolean; perdeu: boolean } }
export const novaBatalha = (n: NivelChefe, disponiveis: number): Batalha => {
  const total = Math.min(n.questoes, disponiveis);
  const vidaMax = Math.min(n.acertosParaVencer, total) * 10;
  return { vida: vidaMax, vidaMax, coracoes: n.coracoes, combo: 0, respondidas: 0, acertos: 0, total, fim: null };
};
/** aplica o resultado de uma resposta: acerto tira 10 de vida (20 no 3º acerto seguido); parcial tira 5; erro custa 1 coração */
export function golpe(b: Batalha, r: Result): Batalha {
  if (b.fim) return b;
  const combo = r === 'correct' ? b.combo + 1 : 0;
  const critico = r === 'correct' && combo > 0 && combo % 3 === 0;
  const dano = r === 'correct' ? (critico ? 20 : 10) : r === 'partial' ? 5 : 0;
  const perdeu = r === 'wrong';
  const n: Batalha = {
    ...b,
    vida: Math.max(0, b.vida - dano),
    coracoes: b.coracoes - (perdeu ? 1 : 0),
    combo,
    respondidas: b.respondidas + 1,
    acertos: b.acertos + (r === 'correct' ? 1 : 0),
    ultimo: { dano, critico, perdeu },
  };
  n.fim = n.vida <= 0 ? 'vitoria' : n.coracoes <= 0 || n.respondidas >= n.total ? 'derrota' : null;
  return n;
}

/** sorteia as questões da batalha: objetivas, priorizando erros e não feitas */
export function escolherQuestoes(pool: Question[], estado: Record<string, QuestionState>, n: number, rnd = Math.random): Question[] {
  const obj = pool.filter(q => q.format !== 'open');
  const peso = (q: Question) => {
    const s = estado[q.id];
    if (!s || !s.attempts) return 2; // nunca feita
    if (s.lastResult === 'wrong' || s.lastResult === 'partial') return 3; // errada
    return 1;
  };
  return obj
    .map(q => ({ q, k: peso(q) + rnd() * 1.5 }))
    .sort((a, b) => b.k - a.k)
    .slice(0, n)
    .map(x => x.q)
    .sort(() => rnd() - 0.5);
}

/* ---------- missões diárias ---------- */
export interface Missao { id: string; texto: string; alvo: number; creditos: number; tipo: 'responder' | 'acertar-materia' | 'osce' | 'chefe'; materia?: SubjectId }
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
export function missoesDoDia(dia: string, materias: { id: SubjectId; nome: string }[]): Missao[] {
  const m = materias[hash(dia) % Math.max(1, materias.length)];
  const extra: Missao = hash(dia + 'x') % 2
    ? { id: `${dia}:osce`, texto: 'Faça 1 estação de OSCE', alvo: 1, creditos: 30, tipo: 'osce' }
    : { id: `${dia}:chefe`, texto: 'Vença uma batalha contra um chefe', alvo: 1, creditos: 40, tipo: 'chefe' };
  return [
    { id: `${dia}:responder`, texto: 'Responda 15 questões', alvo: 15, creditos: 20, tipo: 'responder' },
    ...(m ? [{ id: `${dia}:acertar`, texto: `Acerte 5 questões de ${m.nome}`, alvo: 5, creditos: 30, tipo: 'acertar-materia' as const, materia: m.id }] : []),
    extra,
  ];
}

export function progressoMissao(mi: Missao, ctx: { dados: StudyData; dia: string; inicioDia: number; materiaDe: (id: string) => SubjectId | undefined; osceHoje: number; vitoriasHoje: number }) {
  if (mi.tipo === 'responder') return Math.min(mi.alvo, ctx.dados.days[ctx.dia]?.answered ?? 0);
  if (mi.tipo === 'osce') return Math.min(mi.alvo, ctx.osceHoje);
  if (mi.tipo === 'chefe') return Math.min(mi.alvo, ctx.vitoriasHoje);
  const n = Object.entries(ctx.dados.questions).filter(([id, s]) => (s.lastAt ?? 0) >= ctx.inicioDia && s.lastResult === 'correct' && ctx.materiaDe(id) === mi.materia).length;
  return Math.min(mi.alvo, n);
}

/* ---------- estado salvo (sincronizado com a conta) ---------- */
export type Item = 'dica' | 'cafe' | 'escudo';
export const LOJA: Record<Item, { nome: string; desc: string; preco: number }> = {
  dica: { nome: 'Dica do preceptor', desc: 'Elimina duas alternativas erradas da questão.', preco: 30 },
  cafe: { nome: 'Café da madrugada', desc: 'Recupera um coração durante a batalha.', preco: 40 },
  escudo: { nome: 'Escudo de plantão', desc: 'Protege sua sequência de estudo se você passar um dia sem estudar (usado sozinho).', preco: 60 },
};
export interface Vitoria { materia: SubjectId | 'todas'; nivel: number; data: number; acertos: number; total: number; tipo?: 'chefe' | 'masmorra' | 'semana' | 'osce'; tema?: string }
/** listas com data: mesclam entre aparelhos sem conflito (união por chave) */
export interface RpgEstado {
  ganhos: { motivo: string; v: number; data: number }[];
  compras: { item: Item | 'legado'; v: number; data: number }[];
  usos: { item: Item; data: number }[];
  vitorias: Vitoria[];
  resgatadas: string[];
  batalhas: number;
  /** dias sem estudo cobertos por escudo (AAAA-MM-DD) e baús semanais abertos (segunda-feira da semana) */
  cobertos: string[];
  baus: string[];
  /** visual escolhido para o avatar (o mais recente vence na mescla) */
  visual?: Visual;
}

/* ---------- baú da semana ---------- */
export const DIAS_PARA_BAU = 5;
/** prêmio fixo para a semana (mesmo em qualquer aparelho) */
export function premioBau(semana: string): { creditos: number; item?: Item } {
  const h = hash('bau:' + semana);
  const itens: (Item | undefined)[] = ['escudo', 'cafe', 'dica', undefined, undefined];
  return { creditos: 50 + (h % 8) * 10, item: itens[(h >>> 4) % itens.length] };
}
/** dias da semana (de segunda até hoje) em que houve estudo */
export function diasAtivosNaSemana(hoje: string, ativo: (dia: string) => boolean): number {
  const seg = semanaDe(new Date(hoje + 'T12:00:00').getTime());
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(seg + 'T12:00:00');
    d.setDate(d.getDate() + i);
    const k = d.toISOString().slice(0, 10);
    if (k > hoje) break;
    if (ativo(k)) n++;
  }
  return n;
}

/* ---------- guarda-roupa do avatar ---------- */
export type Slot = 'jaleco' | 'esteto' | 'extra';
export interface Visual { jaleco: string; esteto: string; extra: string; data: number }
export interface ItemVisual { id: string; slot: Slot; nome: string; cor: string; como: string; libera: (c: { e: RpgEstado; maxMaestria: number }) => boolean }
const chefesVencidos = (e: RpgEstado, nivel = 1) => new Set(e.vitorias.filter(v => (v.tipo ?? 'chefe') === 'chefe' && v.nivel >= nivel).map(v => v.materia)).size;
const masmorras = (e: RpgEstado) => new Set(e.vitorias.filter(v => v.tipo === 'masmorra').map(v => `${v.materia}|${v.tema}`)).size;
export const GUARDA_ROUPA: ItemVisual[] = [
  { id: 'jaleco-branco', slot: 'jaleco', nome: 'Jaleco branco', cor: '#f7f7f5', como: 'Padrão', libera: () => true },
  { id: 'jaleco-azul', slot: 'jaleco', nome: 'Jaleco azul', cor: '#93c5fd', como: 'Vença o primeiro chefe', libera: ({ e }) => chefesVencidos(e) >= 1 },
  { id: 'jaleco-verde', slot: 'jaleco', nome: 'Pijama cirúrgico', cor: '#5eaaa8', como: 'Vença O Senhor do Choque', libera: ({ e }) => e.vitorias.some(v => v.materia === 'bases-cirurgicas' && (v.tipo ?? 'chefe') === 'chefe') },
  { id: 'jaleco-grafite', slot: 'jaleco', nome: 'Jaleco grafite', cor: '#4b5563', como: 'Vença o chefe da semana', libera: ({ e }) => e.vitorias.some(v => v.tipo === 'semana') },
  { id: 'jaleco-dourado', slot: 'jaleco', nome: 'Jaleco dourado', cor: '#e8c35a', como: 'Domine 3 alas no nível III', libera: ({ e }) => chefesVencidos(e, 3) >= 3 },
  { id: 'esteto-preto', slot: 'esteto', nome: 'Estetoscópio clássico', cor: '#263238', como: 'Padrão', libera: () => true },
  { id: 'esteto-vermelho', slot: 'esteto', nome: 'Estetoscópio vermelho', cor: '#dc2626', como: 'Conquiste 5 masmorras', libera: ({ e }) => masmorras(e) >= 5 },
  { id: 'esteto-dourado', slot: 'esteto', nome: 'Estetoscópio dourado', cor: '#d4a017', como: 'Maestria nível 10 em uma matéria', libera: ({ maxMaestria }) => maxMaestria >= 10 },
  { id: 'extra-nenhum', slot: 'extra', nome: 'Sem acessório', cor: 'transparent', como: 'Padrão', libera: () => true },
  { id: 'extra-oculos', slot: 'extra', nome: 'Óculos de estudo', cor: '#1f2937', como: 'Conquiste 10 masmorras', libera: ({ e }) => masmorras(e) >= 10 },
  { id: 'extra-touca', slot: 'extra', nome: 'Touca cirúrgica', cor: '#5eaaa8', como: 'Vença O Senhor do Choque no nível III', libera: ({ e }) => e.vitorias.some(v => v.materia === 'bases-cirurgicas' && v.nivel === 3 && (v.tipo ?? 'chefe') === 'chefe') },
  { id: 'extra-coroa', slot: 'extra', nome: 'Coroa de preceptor', cor: '#e8c35a', como: 'Domine todas as alas no nível III', libera: ({ e }) => chefesVencidos(e, 3) >= 7 },
];
export const VISUAL_PADRAO: Visual = { jaleco: 'jaleco-branco', esteto: 'esteto-preto', extra: 'extra-nenhum', data: 0 };
export const itemVisual = (id: string) => GUARDA_ROUPA.find(i => i.id === id);
const KEY = 'pr.v2.rpg';
const INICIAL: Record<Item, number> = { dica: 1, cafe: 1, escudo: 1 };
export const vazioRpg = (): RpgEstado => ({ ganhos: [], compras: [], usos: [], vitorias: [], resgatadas: [], batalhas: 0, cobertos: [], baus: [] });

/** aceita o formato antigo (saldo de gastos e inventário) */
export function normalizarRpg(x: unknown): RpgEstado {
  const o = (x ?? {}) as Partial<RpgEstado> & { gastos?: number };
  const e: RpgEstado = { ...vazioRpg(), ...o, compras: [...(o.compras ?? [])], usos: [...(o.usos ?? [])], cobertos: [...(o.cobertos ?? [])], baus: [...(o.baus ?? [])] };
  if (o.gastos && !o.compras?.length) e.compras.push({ item: 'legado', v: o.gastos, data: 0 });
  delete (e as Partial<RpgEstado> & { gastos?: number; inventario?: unknown }).gastos;
  delete (e as Partial<RpgEstado> & { inventario?: unknown }).inventario;
  return e;
}

const unir = <T,>(a: T[], b: T[], chave: (x: T) => string, max: number) => {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) m.set(chave(x), x);
  return [...m.values()].sort((x, y) => ((x as { data?: number }).data ?? 0) - ((y as { data?: number }).data ?? 0)).slice(-max);
};
export function mesclarRpg(a: RpgEstado, b: RpgEstado): RpgEstado {
  return {
    ganhos: unir(a.ganhos, b.ganhos, g => `${g.data}|${g.motivo}`, 800),
    compras: unir(a.compras, b.compras, c => `${c.data}|${c.item}`, 800),
    usos: unir(a.usos, b.usos, u => `${u.data}|${u.item}`, 800),
    vitorias: unir(a.vitorias, b.vitorias, v => `${v.data}|${v.materia}|${v.nivel}`, 400),
    resgatadas: [...new Set([...a.resgatadas, ...b.resgatadas])].slice(-90),
    batalhas: Math.max(a.batalhas, b.batalhas),
    cobertos: [...new Set([...a.cobertos, ...b.cobertos])].sort().slice(-120),
    baus: [...new Set([...a.baus, ...b.baus])].sort().slice(-60),
    ...((a.visual?.data ?? -1) >= (b.visual?.data ?? -1) ? (a.visual ? { visual: a.visual } : {}) : b.visual ? { visual: b.visual } : {}),
  };
}

export const creditos = (e: RpgEstado) => e.ganhos.reduce((a, g) => a + g.v, 0) - e.compras.reduce((a, c) => a + c.v, 0);
export const inventario = (e: RpgEstado): Record<Item, number> => {
  const conta = (it: Item) => INICIAL[it] + e.compras.filter(c => c.item === it).length - e.usos.filter(u => u.item === it).length;
  return { dica: conta('dica'), cafe: conta('cafe'), escudo: conta('escudo') };
};
const ehChefe = (v: Vitoria) => (v.tipo ?? 'chefe') === 'chefe';
export const nivelLiberado = (e: RpgEstado, materia: SubjectId, nivel: number) => nivel === 1 || e.vitorias.some(v => ehChefe(v) && v.materia === materia && v.nivel === nivel - 1);
export const melhorNivel = (e: RpgEstado, materia: SubjectId) => Math.max(0, ...e.vitorias.filter(v => ehChefe(v) && v.materia === materia).map(v => v.nivel));
export const temasConquistados = (e: RpgEstado, materia: SubjectId) => new Set(e.vitorias.filter(v => v.tipo === 'masmorra' && v.materia === materia && v.tema).map(v => v.tema!));
export const semanaVencida = (e: RpgEstado, agora = Date.now()) => e.vitorias.some(v => v.tipo === 'semana' && semanaDe(v.data) === semanaDe(agora));

let est: RpgEstado = normalizarRpg(storage.read<RpgEstado>(KEY));
const ouvintes = new Set<() => void>();
const ganchos = new Set<() => void>();
const salvar = (n: RpgEstado, local = true) => {
  est = n;
  storage.write(KEY, est);
  ouvintes.forEach(l => l());
  if (local) ganchos.forEach(h => h());
};

export const rpg = {
  get: () => est,
  subscribe(l: () => void) {
    ouvintes.add(l);
    return () => ouvintes.delete(l);
  },
  /** chamado a cada mudança local (sincronização) */
  onLocalChange(h: () => void) {
    ganchos.add(h);
    return () => ganchos.delete(h);
  },
  /** dados vindos da nuvem */
  mergeRemote(remoto: unknown) {
    if (!remoto) return;
    salvar(mesclarRpg(est, normalizarRpg(remoto)), false);
  },
  ganhar(v: number, motivo: string) {
    salvar({ ...est, ganhos: [...est.ganhos, { motivo, v, data: Date.now() }].slice(-800) });
  },
  resgatar(mi: Missao) {
    if (est.resgatadas.includes(mi.id)) return;
    salvar({ ...est, resgatadas: [...est.resgatadas, mi.id].slice(-90), ganhos: [...est.ganhos, { motivo: `Missão: ${mi.texto}`, v: mi.creditos, data: Date.now() }] });
  },
  comprar(item: Item): boolean {
    if (creditos(est) < LOJA[item].preco) return false;
    salvar({ ...est, compras: [...est.compras, { item, v: LOJA[item].preco, data: Date.now() }] });
    return true;
  },
  usar(item: Item): boolean {
    if (inventario(est)[item] <= 0) return false;
    salvar({ ...est, usos: [...est.usos, { item, data: Date.now() }] });
    return true;
  },
  /** usa um escudo para cobrir um dia sem estudo */
  cobrir(dia: string): boolean {
    if (est.cobertos.includes(dia) || inventario(est).escudo <= 0) return false;
    salvar({ ...est, usos: [...est.usos, { item: 'escudo', data: Date.now() }], cobertos: [...est.cobertos, dia].slice(-120) });
    return true;
  },
  abrirBau(semana: string): { creditos: number; item?: Item } | null {
    if (est.baus.includes(semana)) return null;
    const p = premioBau(semana);
    const agora = Date.now();
    salvar({
      ...est,
      baus: [...est.baus, semana].slice(-60),
      ganhos: [...est.ganhos, { motivo: 'Baú da semana', v: p.creditos, data: agora }],
      compras: p.item ? [...est.compras, { item: p.item, v: 0, data: agora + 1 }] : est.compras,
    });
    return p;
  },
  vestir(slot: Slot, id: string) {
    const v = { ...VISUAL_PADRAO, ...(est.visual ?? {}), [slot]: id, data: Date.now() };
    salvar({ ...est, visual: v });
  },
  iniciarBatalha() {
    salvar({ ...est, batalhas: est.batalhas + 1 });
  },
  vencer(v: Vitoria, n: NivelChefe, primeira: boolean) {
    const bonus = primeira ? n.creditos : Math.round(n.creditos / 4);
    const motivo = v.tipo === 'osce' ? `Chefe de OSCE: ${CHEFES_OSCE[v.tema as SistemaChefe]?.nome ?? v.tema}` : v.tipo === 'masmorra' ? `Masmorra: ${v.tema}` : v.tipo === 'semana' ? `Chefe da semana: ${CHEFE_SEMANA.nome}` : `Vitória: ${CHEFES[v.materia as SubjectId].nome} (nível ${v.nivel})`;
    salvar({ ...est, vitorias: [...est.vitorias, v].slice(-400), ganhos: [...est.ganhos, { motivo, v: bonus, data: Date.now() }] });
    return bonus;
  },
};
export const useRpg = () => useSyncExternalStore(rpg.subscribe, rpg.get, rpg.get);
