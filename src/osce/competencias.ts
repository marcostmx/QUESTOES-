/**
 * Relatório do OSCE por competência. Cada item da correção cai numa competência:
 *  - comunicação: abertura (higiene, apresentação, consentimento, privacidade, dor) e encerramento;
 *  - exame físico: execução das manobras pedidas nos comandos;
 *  - raciocínio: respostas faladas (interpretação, hipótese, conduta);
 *  - técnica: posição do paciente, lado do examinador, sequência e técnica da PA;
 *  - anamnese: coleta da história nas estações de anamnese dirigida.
 */
import type { Item } from './engine';
import type { OsceRecord } from './history';
import type { Sistema } from './maneuvers';

export type Competencia = 'exame' | 'anamnese' | 'comunicacao' | 'raciocinio' | 'tecnica';
export const COMPETENCIAS: { id: Competencia; nome: string; dica: string }[] = [
  { id: 'exame', nome: 'Exame físico', dica: 'Faça todas as manobras que o comando pede, na ordem, e só então fale o achado.' },
  { id: 'anamnese', nome: 'Anamnese', dica: 'Caracterize a queixa por completo (início, localização, irradiação, caráter, intensidade, piora e melhora, evolução) e pergunte os sinais de alarme do caso.' },
  { id: 'comunicacao', nome: 'Comunicação', dica: 'Abertura completa antes de tocar o paciente (mãos, nome, explicação, consentimento, privacidade, dor) e fechamento com agradecimento.' },
  { id: 'raciocinio', nome: 'Raciocínio', dica: 'Diga o achado em voz alta, com a limitação, e ligue-o à hipótese diagnóstica.' },
  { id: 'tecnica', nome: 'Técnica', dica: 'Posicione o paciente antes de cada manobra, examine pela direita e respeite a sequência do exame.' },
];

export function competenciaDoItem(it: Pick<Item, 'grupo' | 'auto' | 'chave'>): Competencia {
  if (it.grupo === 'Abertura' || it.grupo === 'Encerramento') return 'comunicacao';
  if (it.grupo === 'Técnica') return 'tecnica';
  return it.chave != null || !it.auto ? 'raciocinio' : 'exame';
}

const pts = (s: Item['status']) => (s === 'fez' ? 1 : s === 'parcial' ? 0.5 : 0);

/** nota 0–100 por competência numa tentativa (itens pendentes de autoavaliação ficam de fora) */
export function porCompetencia(itens: Item[]): Partial<Record<Competencia, number>> {
  const acc: Partial<Record<Competencia, { got: number; tot: number }>> = {};
  for (const it of itens) {
    if (it.status === null || !it.peso) continue;
    const c = competenciaDoItem(it);
    const a = (acc[c] ??= { got: 0, tot: 0 });
    a.got += it.peso * pts(it.status);
    a.tot += it.peso;
  }
  return Object.fromEntries(Object.entries(acc).map(([c, a]) => [c, Math.round((a!.got / a!.tot) * 100)]));
}

export interface LinhaRelatorio { id: Competencia; nome: string; dica: string; media: number | null; n: number; recente: number | null; anterior: number | null }

const media = (l: number[]) => (l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null);

/** média por competência, e a variação das últimas 5 tentativas em relação às 5 anteriores */
export function relatorio(hist: OsceRecord[], sistemaDe?: (id: string) => Sistema | undefined, sistema?: Sistema): { linhas: LinhaRelatorio[]; tentativas: number; pior: LinhaRelatorio | null } {
  const com = [...hist].filter(r => r.comp && (!sistema || sistemaDe?.(r.id) === sistema)).sort((a, b) => b.date - a.date);
  const linhas = COMPETENCIAS.map(c => {
    const vals = com.map(r => r.comp![c.id]).filter((v): v is number => v != null);
    return { ...c, media: media(vals), n: vals.length, recente: vals.length >= 6 ? media(vals.slice(0, 5)) : null, anterior: vals.length >= 6 ? media(vals.slice(5, 10)) : null };
  });
  const comDados = linhas.filter(l => l.media != null && l.n >= 2);
  const pior = comDados.length ? comDados.reduce((a, b) => (b.media! < a.media! ? b : a)) : null;
  return { linhas, tentativas: com.length, pior };
}

/**
 * Calibração da autoavaliação: diferença média entre a nota estimada e a nota real
 * (positiva = superestima). Usa as tentativas mais recentes com palpite e nota fechada.
 */
export function calibracao(hist: OsceRecord[], max = 20): { n: number; vies: number; erro: number } | null {
  const com = [...hist].filter(r => r.palpite != null && r.pendentes === 0).sort((a, b) => b.date - a.date).slice(0, max);
  if (com.length < 3) return null;
  const d = com.map(r => r.palpite! - r.nota);
  return { n: com.length, vies: Math.round(d.reduce((a, b) => a + b, 0) / d.length), erro: Math.round(d.reduce((a, b) => a + Math.abs(b), 0) / d.length) };
}
