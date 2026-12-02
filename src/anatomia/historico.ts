/* Histórico do quiz de anatomia 3D (leve: entra na Carreira sem carregar o 3D). Uma linha por rodada. */
import { useSyncExternalStore } from 'react';
import { storage } from '../app/core/store';

export interface AnatomiaRecord { date: number; acertos: number; total: number }
const KEY = 'pr.v2.anatomia';
let lista: AnatomiaRecord[] = storage.read<AnatomiaRecord[]>(KEY) ?? [];
const ouvintes = new Set<() => void>();

export const anatomiaHistory = {
  get: () => lista,
  subscribe(l: () => void) {
    ouvintes.add(l);
    return () => ouvintes.delete(l);
  },
  /** Soma uma resposta à rodada que começou em `inicio` (cria a rodada na primeira resposta). */
  registrar(inicio: number, certo: boolean) {
    const i = lista.findIndex(r => r.date === inicio);
    const r = i >= 0 ? lista[i] : { date: inicio, acertos: 0, total: 0 };
    const novo = { date: inicio, acertos: r.acertos + (certo ? 1 : 0), total: r.total + 1 };
    lista = i >= 0 ? lista.map((x, j) => (j === i ? novo : x)) : [novo, ...lista].slice(0, 300);
    storage.write(KEY, lista);
    ouvintes.forEach(l => l());
  },
};
export const useAnatomiaHistory = () => useSyncExternalStore(anatomiaHistory.subscribe, anatomiaHistory.get, anatomiaHistory.get);
