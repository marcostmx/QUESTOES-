/**
 * Porcentagem dos alunos em cada alternativa: envia a primeira resposta do aluno a cada questão
 * (só id + alternativa, sem identificação) em lote, e lê a distribuição depois de responder.
 */
import { useEffect, useState } from 'react';
import { storage } from './store';

const FILA = 'pr.v2.estat.fila';
let fila: { id: string; o: number }[] = storage.read<{ id: string; o: number }[]>(FILA) ?? [];
let timer: ReturnType<typeof setTimeout> | null = null;

function enviar(beacon = false) {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!fila.length) return;
  const lote = fila.slice(0, 60);
  const corpo = JSON.stringify({ r: lote });
  const ok = () => {
    fila = fila.slice(lote.length);
    storage.write(FILA, fila);
    if (fila.length) agendar();
  };
  if (beacon && navigator.sendBeacon) {
    if (navigator.sendBeacon('/api/questoes/respostas', new Blob([corpo], { type: 'text/plain' }))) ok();
    return;
  }
  fetch('/api/questoes/respostas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: corpo, keepalive: true })
    .then(r => (r.ok || r.status === 400 ? ok() : undefined))
    .catch(() => undefined); // offline: tenta de novo na próxima resposta
}

function agendar() {
  if (!timer) timer = setTimeout(() => enviar(), 20_000);
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => enviar(true));
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && enviar(true));
}

/** registra a primeira resposta do aluno a uma questão de alternativa única */
export function registrarResposta(id: string, opcao: number) {
  if (fila.some(x => x.id === id)) return;
  fila = [...fila, { id, o: opcao }].slice(-300);
  storage.write(FILA, fila);
  if (fila.length >= 30) enviar();
  else agendar();
}

export interface Distribuicao { n: number; pct: number[] }
const cache = new Map<string, Promise<Distribuicao | null>>();

/** distribuição das respostas dos alunos (null enquanto há poucas respostas ou offline) */
export function useDistribuicao(id: string, ativo: boolean): Distribuicao | null {
  const [d, setD] = useState<Distribuicao | null>(null);
  useEffect(() => {
    if (!ativo) return;
    let vivo = true;
    if (!cache.has(id)) {
      cache.set(
        id,
        fetch(`/api/questoes/estat/${encodeURIComponent(id)}`)
          .then(r => (r.ok && (r.headers.get('content-type') ?? '').includes('json') ? (r.json() as Promise<Distribuicao | null>) : null))
          .catch(() => {
            cache.delete(id);
            return null;
          }),
      );
    }
    void cache.get(id)!.then(x => vivo && setD(x));
    return () => {
      vivo = false;
    };
  }, [id, ativo]);
  return ativo ? d : null;
}
