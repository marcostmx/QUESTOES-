/* Barra de status estilo jogo: nível, progresso de XP, sequência de dias e créditos da Jornada. */
import { Coins, Flame } from 'lucide-react';
import { creditos, useRpg } from '../core/rpg';
import { usePrefs } from '../core/store';
import { href } from '../router';
import { cx } from '../ui';
import { Selo, useCarreira } from './carreira';

const fmt = (n: number) => n.toLocaleString('pt-BR');
const CAIXA = 'rounded-xl border border-line bg-surface shadow-[0_1px_0_var(--lip)] transition active:translate-y-px active:shadow-none';

/** `vertical`: nível numa linha e sequência/créditos embaixo (barra lateral estreita). */
export function BarraStatus({ className, vertical }: { className?: string; vertical?: boolean }) {
  const { modoFoco } = usePrefs();
  const k = useCarreira();
  const rpg = useRpg();
  if (modoFoco) return null;
  const { atual, prox, progresso, indice } = k.rank;
  const pilula = cx(CAIXA, 'flex h-11 items-center justify-center gap-1 px-2.5 text-[13.5px] font-bold tabular', vertical && 'flex-1');
  return (
    <div className={cx('flex items-center gap-1.5', vertical && 'flex-wrap', className)}>
      <a href={href('carreira')} className={cx(CAIXA, 'flex min-w-0 items-center gap-2 px-2 py-1.5', vertical ? 'w-full' : 'flex-1')} aria-label={`Nível ${atual.nome}, ${fmt(k.xp)} XP. Abrir a Carreira`}>
        <Selo sigla={atual.sigla} indice={indice} size={26} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2 text-[11.5px] leading-none">
            <b className="truncate font-display text-[12.5px]">{atual.nome}</b>
            <span className="tabular shrink-0 text-ink-3">{k.xpHoje > 0 ? `+${fmt(k.xpHoje)} hoje` : `${fmt(k.xp)} XP`}</span>
          </span>
          <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progresso * 100)} aria-label={prox ? `Progresso até ${prox.nome}` : 'Nível máximo'}>
            <span className="block h-full rounded-full bg-accent" style={{ width: `${Math.max(4, Math.round(progresso * 100))}%` }} />
          </span>
        </span>
      </a>
      <a href={href('carreira')} title="Dias seguidos de estudo" aria-label={`${k.totais.sequencia} dias seguidos de estudo`} className={cx(pilula, k.totais.sequencia > 0 ? 'text-[color:var(--fire)]' : 'text-ink-3')}>
        <Flame className="size-4" /> {k.totais.sequencia}
      </a>
      <a href={href('jornada')} title="Créditos da Jornada" aria-label={`${fmt(creditos(rpg))} créditos da Jornada`} className={cx(pilula, 'text-warn')}>
        <Coins className="size-4" /> {fmt(creditos(rpg))}
      </a>
    </div>
  );
}
