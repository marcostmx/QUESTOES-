/**
 * App instalável e lembrete diário de estudo.
 *  - Instalação: guarda o evento beforeinstallprompt (Android/Chrome/Edge); no iPhone mostra o passo a passo.
 *  - Lembrete por notificação: onde há Periodic Background Sync (Chrome no Android, app instalado), o service
 *    worker lê um resumo salvo pelo app e avisa no horário escolhido, só se o aluno ainda não estudou no dia.
 *  - Lembrete no calendário (.ics, repete todo dia): funciona em qualquer aparelho, inclusive iPhone.
 */
import { useSyncExternalStore } from 'react';
import { storage } from './store';

export interface PrefLembrete { ativo: boolean; hora: number }
const CHAVE = 'pr.v2.lembrete';
const CACHE = 'estudo-pr-lembrete';
const RESUMO = '/__lembrete.json';
export const TAG_SYNC = 'lembrete-estudo';

export const lerLembrete = (): PrefLembrete => storage.read<PrefLembrete>(CHAVE) ?? { ativo: false, hora: 19 };

/* ---------- instalação ---------- */
interface EventoInstalar extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let evento: EventoInstalar | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(f => f());

export function capturarInstalacao() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    evento = e as EventoInstalar;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    evento = null;
    avisar();
  });
}

export const instalado = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const ehIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** 'pronto' = dá para abrir o instalador; 'ios' = mostrar o passo a passo; 'instalado'; 'indisponivel' */
export function useInstalacao(): 'pronto' | 'ios' | 'instalado' | 'indisponivel' {
  const tem = useSyncExternalStore(f => (ouvintes.add(f), () => ouvintes.delete(f)), () => !!evento);
  if (instalado()) return 'instalado';
  if (tem) return 'pronto';
  return ehIOS() ? 'ios' : 'indisponivel';
}

export async function instalar() {
  if (!evento) return false;
  await evento.prompt();
  const r = await evento.userChoice;
  evento = null;
  avisar();
  return r.outcome === 'accepted';
}

/* ---------- lembrete por notificação ---------- */
export const notificacaoSuportada = () => 'Notification' in window && 'serviceWorker' in navigator;

/** salva o resumo que o service worker lê para decidir se avisa */
export async function salvarResumo(r: { revisoes: number; estudouEm: string | null }) {
  if (!('caches' in window)) return;
  try {
    const p = lerLembrete();
    const c = await caches.open(CACHE);
    await c.put(RESUMO, new Response(JSON.stringify({ ...p, ...r, fuso: -new Date().getTimezoneOffset() }), { headers: { 'Content-Type': 'application/json' } }));
  } catch {
    /* sem Cache Storage: segue sem lembrete por notificação */
  }
}

/** pede permissão, registra a sincronização periódica e devolve o que ficou ativo */
export async function ativarNotificacoes(hora: number): Promise<'ok' | 'sem-periodico' | 'negado' | 'sem-suporte'> {
  storage.write(CHAVE, { ativo: true, hora });
  if (!notificacaoSuportada()) return 'sem-suporte';
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    storage.write(CHAVE, { ativo: false, hora });
    return 'negado';
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    const ps = (reg as unknown as { periodicSync?: { register: (t: string, o: { minInterval: number }) => Promise<void> } }).periodicSync;
    if (!ps) return 'sem-periodico';
    await ps.register(TAG_SYNC, { minInterval: 6 * 3600_000 });
    return 'ok';
  } catch {
    return 'sem-periodico';
  }
}

export async function desativarNotificacoes() {
  const p = lerLembrete();
  storage.write(CHAVE, { ...p, ativo: false });
  try {
    const reg = await navigator.serviceWorker?.ready;
    const ps = (reg as unknown as { periodicSync?: { unregister: (t: string) => Promise<void> } } | undefined)?.periodicSync;
    await ps?.unregister(TAG_SYNC);
  } catch {
    /* nada a desfazer */
  }
}

/* ---------- lembrete no calendário ---------- */
const dois = (n: number) => String(n).padStart(2, '0');

/** evento diário (horário local, sem fuso fixo) com alarme na hora; abre o site pelo link */
export function calendarioIcs(hora: number, url: string, agora = new Date()) {
  const d = `${agora.getFullYear()}${dois(agora.getMonth() + 1)}${dois(agora.getDate())}`;
  const carimbo = agora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Estudo PR//Lembrete//PT-BR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:lembrete-${d}-${hora}@estudo-pr`,
    `DTSTAMP:${carimbo}`,
    `DTSTART:${d}T${dois(hora)}0000`,
    `DTEND:${d}T${dois(hora)}2000`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:Estudo PR: revisão do dia e Caso do Dia',
    `DESCRIPTION:20 minutos: revisões vencidas\\, Caso do Dia e uma estação de OSCE. ${url}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Hora de estudar no Estudo PR',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function baixarCalendario(hora: number) {
  const url = `${location.origin}/#/revisao`;
  const blob = new Blob([calendarioIcs(hora, url)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'lembrete-estudo-pr.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
