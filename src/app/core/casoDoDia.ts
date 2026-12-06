/**
 * Caso do Dia: um caso por dia, igual para todos, montado só com estações de OSCE dos materiais.
 * Cada palpite errado revela uma pista nova; o resultado vira quadradinhos para compartilhar.
 * Este módulo é puro (sem DOM): o servidor usa para montar o caso e o app para o placar e o texto.
 */

export const MAX_PALPITES = 6;
/** dia 1 do Caso do Dia (horário de Brasília) */
export const INICIO = '2026-12-01';

export interface EstacaoBase {
  id: string;
  sistema: string;
  caso: string;
  achados: string;
  pontoChave?: string;
  comandos: { texto: string; gabarito: string[] }[];
}
export interface GrupoDiag { diag: string; ids: string[] }

export interface CasoDoDia {
  numero: number;
  data: string;
  estacao: string;
  sistema: string;
  pistas: string[];
  resposta: string;
  /** frase do gabarito da estação que sustenta o diagnóstico */
  justificativa: string;
  pontoChave: string;
  /** todos os diagnósticos possíveis, com o sistema (para a dica "mesmo sistema") */
  opcoes: { diag: string; sistema: string }[];
}

export const NOME_SISTEMA: Record<string, string> = {
  abdome: 'Abdome',
  cardiovascular: 'Cardiovascular',
  respiratorio: 'Respiratório',
  neurologico: 'Neurológico',
  pele: 'Pele',
  'cabeca-pescoco': 'Cabeça e pescoço',
  'dor-toracica': 'Dor torácica',
  'abdome-agudo': 'Abdome agudo',
  urinario: 'Urinário',
  pressao: 'Pressão arterial',
};

const DIA = 86_400_000;
/** data AAAA-MM-DD em Brasília (UTC−3, sem horário de verão) */
export const dataBrasilia = (t = Date.now()) => new Date(t - 3 * 3600_000).toISOString().slice(0, 10);
export const numeroDoDia = (data: string) => Math.round((Date.parse(data + 'T00:00:00Z') - Date.parse(INICIO + 'T00:00:00Z')) / DIA) + 1;
export const dataDoNumero = (n: number) => new Date(Date.parse(INICIO + 'T00:00:00Z') + (n - 1) * DIA).toISOString().slice(0, 10);

/** frases do enunciado que são instruções ao aluno, não dados do paciente */
const INSTRUCAO = /\b(voc[eê]|sua tarefa|o objetivo|objetivo [eé]|demonstr|ser[aá] demonstrado|examinadora? (informa|solicita|prop[oõ]e)|avaliadora? solicita|a esta[cç][aã]o (exige|busca)|a equipe deseja|colega que representa)/i;

/** trecho dos achados que traz a causa suspeita ("contexto de ..."), não um achado do exame */
const CONTEXTO = /^contexto\b/i;

/** quebra em frases sem separar "Sr. Fulano", "Dra. Fulana" */
const frases = (t: string) =>
  t.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])(?<!\b(?:Sra?|Srta|Dra?)\.)\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ“"])/).map(s => s.trim()).filter(Boolean);

const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** pistas em ordem: história (até 3 blocos), achados do exame (até 2) e, por último, o sistema */
export function pistasDe(e: EstacaoBase): string[] {
  const historia = frases(e.caso).filter(f => !INSTRUCAO.test(f));
  const blocos: string[] = [];
  const alvo = Math.min(3, historia.length);
  for (let i = 0; i < alvo; i++) {
    const de = Math.floor((i * historia.length) / alvo), ate = Math.floor(((i + 1) * historia.length) / alvo);
    blocos.push(historia.slice(de, ate).join(' '));
  }
  // "contexto de possível deficiência de B12" é a hipótese causal da estação, não achado do exame: entregaria a resposta
  const ach = e.achados.split(/;\s*|\.\s+(?=[A-ZÁÉÍÓÚ])/).map(s => s.trim().replace(/\.$/, '')).filter(s => s && !CONTEXTO.test(s));
  if (ach.length) {
    const meio = Math.ceil(ach.length / 2);
    blocos.push('Exame: ' + maiuscula(ach.slice(0, meio).join('; ')) + '.');
    if (ach.length > 1) blocos.push('Exame: ' + maiuscula(ach.slice(meio).join('; ')) + '.');
  }
  blocos.push(`Sistema: ${NOME_SISTEMA[e.sistema] ?? e.sistema}.`);
  return blocos.slice(0, MAX_PALPITES);
}

/** gerador determinístico (mulberry32) */
function aleatorio(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** ordem dos casos num ciclo: embaralhada e sem o mesmo diagnóstico dois dias seguidos */
export function ordemDoCiclo(grupos: GrupoDiag[], ciclo: number) {
  const itens = grupos.flatMap(g => g.ids.map(id => ({ id, diag: g.diag })));
  const r = aleatorio(20261201 + ciclo * 7919);
  for (let i = itens.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [itens[i], itens[j]] = [itens[j], itens[i]];
  }
  for (let i = 1; i < itens.length; i++) {
    if (itens[i].diag !== itens[i - 1].diag) continue;
    const k = itens.findIndex((x, j) => j > i && x.diag !== itens[i - 1].diag && (j + 1 >= itens.length || itens[j + 1].diag !== itens[i].diag));
    if (k > 0) [itens[i], itens[k]] = [itens[k], itens[i]];
  }
  return itens;
}

export function casoDoNumero(numero: number, grupos: GrupoDiag[], estacoes: Map<string, EstacaoBase>): CasoDoDia | null {
  const total = grupos.reduce((s, g) => s + g.ids.length, 0);
  if (!total || numero < 1) return null;
  const ciclo = Math.floor((numero - 1) / total);
  const escolhido = ordemDoCiclo(grupos, ciclo)[(numero - 1) % total];
  const e = estacoes.get(escolhido.id);
  if (!e) return null;
  const opcoes = grupos
    .map(g => ({ diag: g.diag, sistema: estacoes.get(g.ids[0])?.sistema ?? '' }))
    .sort((a, b) => a.diag.localeCompare(b.diag, 'pt-BR'));
  const cmd = e.comandos.find(c => /hip[oó]tese|diagn[oó]stic|s[ií]ndrome|valvopatia|lesão valvar|mais prov[aá]vel/i.test(c.texto));
  return {
    numero,
    data: dataDoNumero(numero),
    estacao: e.id,
    sistema: e.sistema,
    pistas: pistasDe(e),
    resposta: escolhido.diag,
    // itens do gabarito sem ponto final viravam uma frase emendada na outra
    justificativa: cmd?.gabarito.map(g => g.trim().replace(/([^.!?])$/, '$1.')).join(' ') ?? '',
    pontoChave: e.pontoChave ?? '',
    opcoes,
  };
}

/* ---------- placar (no aparelho) ---------- */

export type Palpite = { diag: string } | { pulou: true };
export interface Partida { palpites: Palpite[]; fim?: 'ganhou' | 'perdeu' }

export const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

/** filtra as opções pelo que foi digitado (todas as palavras, em qualquer ordem) */
export function sugerir<T extends { diag: string }>(texto: string, opcoes: T[], ja: string[] = []): T[] {
  const p = normalizar(texto).split(' ').filter(Boolean);
  if (!p.length) return [];
  return opcoes.filter(o => !ja.includes(o.diag) && p.every(w => normalizar(o.diag).split(' ').some(x => x.startsWith(w)))).slice(0, 6);
}

export function jogar(p: Partida, palpite: Palpite, resposta: string): Partida {
  if (p.fim) return p;
  const palpites = [...p.palpites, palpite];
  const acertou = 'diag' in palpite && palpite.diag === resposta;
  return { palpites, fim: acertou ? 'ganhou' : palpites.length >= MAX_PALPITES ? 'perdeu' : undefined };
}

/** quadradinhos: verde acerto, amarelo mesmo sistema, vermelho erro, preto pulou */
export function quadrados(p: Partida, caso: Pick<CasoDoDia, 'resposta' | 'sistema' | 'opcoes'>) {
  const sis = new Map(caso.opcoes.map(o => [o.diag, o.sistema]));
  return p.palpites.map(x => ('pulou' in x ? '⬛' : x.diag === caso.resposta ? '🟩' : sis.get(x.diag) === caso.sistema ? '🟨' : '🟥')).join('');
}

export function textoCompartilhar(p: Partida, caso: Pick<CasoDoDia, 'numero' | 'resposta' | 'sistema' | 'opcoes'>, url: string) {
  const nota = p.fim === 'ganhou' ? `${p.palpites.length}/${MAX_PALPITES}` : `X/${MAX_PALPITES}`;
  return `Caso do Dia #${caso.numero} · Bulha\n🩺 ${quadrados(p, caso)} ${nota}\n${url}`;
}

export interface Placar { jogos: number; vitorias: number; sequencia: number; melhor: number; distribuicao: number[] }

/** estatísticas a partir das partidas por data; a sequência conta dias seguidos com vitória até hoje (ou ontem) */
export function placar(partidas: Record<string, Partida>, hoje: string): Placar {
  const datas = Object.keys(partidas).filter(d => partidas[d].fim).sort();
  const distribuicao = Array(MAX_PALPITES).fill(0) as number[];
  let vitorias = 0, melhor = 0, corrida = 0, anterior = '';
  for (const d of datas) {
    const p = partidas[d];
    const seguido = anterior && numeroDoDia(d) - numeroDoDia(anterior) === 1;
    if (p.fim === 'ganhou') {
      vitorias++;
      distribuicao[Math.min(MAX_PALPITES, p.palpites.length) - 1]++;
      corrida = seguido ? corrida + 1 : 1;
    } else corrida = 0;
    melhor = Math.max(melhor, corrida);
    anterior = d;
  }
  const ultima = datas[datas.length - 1];
  const viva = ultima && partidas[ultima].fim === 'ganhou' && numeroDoDia(hoje) - numeroDoDia(ultima) <= 1;
  return { jogos: datas.length, vitorias, sequencia: viva ? corrida : 0, melhor, distribuicao };
}
