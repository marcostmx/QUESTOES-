/* Histórico das rodadas de ECG (leve: entra na Carreira sem carregar a tela de ECG). */
import { useSyncExternalStore } from 'react';
import { storage } from '../app/core/store';

export interface EcgRecord { date: number; acertos: number; total: number }
const KEY = 'pr.v2.ecg';
let lista: EcgRecord[] = storage.read<EcgRecord[]>(KEY) ?? [];
const ouvintes = new Set<() => void>();
export const ecgHistory = {
  get: () => lista,
  subscribe(l: () => void) {
    ouvintes.add(l);
    return () => ouvintes.delete(l);
  },
  save(r: EcgRecord) {
    lista = [r, ...lista].slice(0, 200);
    storage.write(KEY, lista);
    ouvintes.forEach(l => l());
  },
};
export const useEcgHistory = () => useSyncExternalStore(ecgHistory.subscribe, ecgHistory.get, ecgHistory.get);
