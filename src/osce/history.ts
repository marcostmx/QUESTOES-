/** Histórico local das estações OSCE treinadas. */
import { useSyncExternalStore } from 'react';
import { storage } from '../app/core/store';

export interface OsceRecord { key: string; id: string; date: number; nota: number; pendentes: number; modo?: 'prova' | 'treino'; circuito?: string; falhas?: string[]; comp?: Partial<Record<'exame' | 'anamnese' | 'comunicacao' | 'raciocinio' | 'tecnica', number>>;
  /** nota que o aluno estimou antes de ver a correção (autoavaliação) */
  palpite?: number;
  /** já contribuiu para a média anônima */
  enviada?: boolean }

const KEY = 'pr.v2.osce';
let list: OsceRecord[] = storage.read<OsceRecord[]>(KEY) ?? [];
const listeners = new Set<() => void>();

export const osceHistory = {
  get: () => list,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  save(novo: OsceRecord) {
    const ant = list.find(x => x.key === novo.key);
    const r: OsceRecord = { ...novo, palpite: novo.palpite ?? ant?.palpite, enviada: ant?.enviada };
    // contribui para a média anônima dos alunos (só quem está logado; uma vez por tentativa, com a nota fechada)
    const enviar = !!r.comp && r.pendentes === 0 && !r.enviada;
    if (enviar) r.enviada = true;
    list = [r, ...list.filter(x => x.key !== r.key)].slice(0, 300);
    storage.write(KEY, list);
    listeners.forEach(l => l());
    if (enviar) void import('./medias').then(m => m.enviarNotaAnonima(r));
  },
  /** guarda a nota estimada pelo aluno, sem mexer no resto da tentativa */
  palpite(key: string, valor: number) {
    const ant = list.find(x => x.key === key);
    if (!ant) return;
    list = list.map(x => (x.key === key ? { ...x, palpite: valor } : x));
    storage.write(KEY, list);
    listeners.forEach(l => l());
  },
};

export const useOsceHistory = () => useSyncExternalStore(osceHistory.subscribe, osceHistory.get, osceHistory.get);

export function melhores(l: OsceRecord[]) {
  const m = new Map<string, number>();
  for (const r of l) m.set(r.id, Math.max(m.get(r.id) ?? 0, r.nota));
  return m;
}
