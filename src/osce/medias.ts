/** Médias anônimas dos alunos por competência: envio da contribuição e leitura das médias. */
import { useEffect, useState } from 'react';
import indice from '../data/osce/indice.json';
import { idToken } from '../app/core/sync';
import type { OsceRecord } from './history';
import type { EstacaoIndice } from './indice';

const SIS = new Map((indice as unknown as EstacaoIndice[]).map(e => [e.id, e.sistema]));

/** envia só sistema + notas por competência (sem id da estação, sem data); só para quem está logado */
export async function enviarNotaAnonima(r: OsceRecord) {
  if (!r.comp || !SIS.has(r.id)) return;
  const tok = await idToken();
  if (!tok) return;
  try {
    await fetch('/api/osce/nota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` }, body: JSON.stringify({ sistema: SIS.get(r.id), comp: r.comp }) });
  } catch { /* offline: sem contribuição */ }
}

export type Medias = Record<string, Partial<Record<'exame' | 'comunicacao' | 'raciocinio' | 'tecnica', { media: number; n: number }>>>;
let pedido: Promise<Medias> | null = null;
export function useMediasOsce(): Medias | null {
  const [m, setM] = useState<Medias | null>(null);
  useEffect(() => {
    pedido ??= fetch('/api/osce/medias')
      .then(r => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? (r.json() as Promise<Medias>) : {}))
      .catch(() => ({}));
    let vivo = true;
    void pedido.then(x => vivo && setM(x));
    return () => {
      vivo = false;
    };
  }, []);
  return m;
}
