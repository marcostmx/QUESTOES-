/* Cálculo da carreira e selo do nível: leves, usados na Home e no aviso de conquistas. */
import { useId, useMemo } from 'react';
import { carreira } from '../core/career';
import { useExamHistory } from '../core/exams';
import { today, useStudy } from '../core/store';
import { useOsceHistory } from '../../osce/history';
import { useCasoHistory } from '../../casos/history';
import { useEcgHistory } from '../../casos/ecgHistory';
import { useAnatomiaHistory } from '../../anatomia/historico';
import { useRpg } from '../core/rpg';

export function useCarreira() {
  const data = useStudy();
  const osce = useOsceHistory();
  const exams = useExamHistory();
  const casos = useCasoHistory();
  const ecg = useEcgHistory();
  const anatomia = useAnatomiaHistory();
  const rp = useRpg();
  const chefes = rp.vitorias;
  const cobertos = rp.cobertos;
  return useMemo(() => carreira({ days: data.days, osce, exams, casos, ecg, anatomia, chefes, cobertos, today: today() }), [data.days, osce, exams, casos, ecg, anatomia, chefes, cobertos]);
}

/** Selo do nível (hexágono com a sigla) */
export function Selo({ sigla, indice, size = 64 }: { sigla: string; indice: number; size?: number }) {
  const cores = ['#64748b', '#0ea5e9', '#14b8a6', '#22c55e', '#84cc16', '#eab308', '#f97316', '#ef4444', '#a855f7'];
  const c = cores[indice % cores.length];
  // id único: com o mesmo id em dois selos, o que está num trecho oculto (display:none) apaga o degradê do outro
  const id = 'selo-' + useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={c} />
          <stop offset="1" stopColor={c} stopOpacity="0.75" />
        </linearGradient>
      </defs>
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29Z" fill={`url(#${id})`} stroke="rgba(0,0,0,.15)" strokeWidth="1.5" />
      <path d="M32 9 52 20.5v23L32 55 12 43.5v-23Z" fill="none" stroke="rgba(255,255,255,.45)" strokeWidth="1.5" />
      <text x="32" y="38" textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff" fontFamily="system-ui, sans-serif">{sigla}</text>
    </svg>
  );
}

