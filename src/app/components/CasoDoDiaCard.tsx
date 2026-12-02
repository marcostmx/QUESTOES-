/* Cartão da tela Hoje: chama para o Caso do Dia ou mostra o resultado de hoje. */
import { ArrowRight, Stethoscope } from 'lucide-react';
import { dataBrasilia, MAX_PALPITES, numeroDoDia, placar, type Partida } from '../core/casoDoDia';
import { storage } from '../core/store';
import { href } from '../router';

export function CasoDoDiaCard() {
  const hoje = dataBrasilia();
  const partidas = storage.read<Record<string, Partida>>('pr.v2.casoDoDia') ?? {};
  const p = partidas[hoje];
  const seq = placar(partidas, hoje).sequencia;
  const status = p?.fim === 'ganhou' ? `Resolvido em ${p.palpites.length}/${MAX_PALPITES}` : p?.fim ? 'Veja a resposta e compartilhe' : p ? `${p.palpites.length} palpite(s) · continue` : 'Adivinhe o diagnóstico com o mínimo de pistas';
  return (
    <a href={href('caso-do-dia')} className="group mb-6 flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-strong">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent"><Stethoscope className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ink">Caso do Dia #{numeroDoDia(hoje)}{seq > 1 && <span className="ml-2 text-[13px] font-medium text-warn">🔥 {seq} dias</span>}</span>
        <span className="block text-[13px] text-ink-3">{status}</span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-ink-3 transition group-hover:translate-x-1" />
    </a>
  );
}
