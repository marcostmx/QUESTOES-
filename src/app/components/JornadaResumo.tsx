/* Cartão da Jornada na tela Hoje: missões do dia e créditos. */
import { ArrowRight, Coins, Swords } from 'lucide-react';
import { useBank } from '../core/bank';
import { creditos, missoesDoDia, progressoMissao, useRpg } from '../core/rpg';
import { today, useStudy } from '../core/store';
import { useOsceHistory } from '../../osce/history';
import { activeSubjects } from '../subjects';
import { href } from '../router';

export function JornadaResumo() {
  const bank = useBank();
  const data = useStudy();
  const r = useRpg();
  const osce = useOsceHistory();
  if (!bank.ready) return null;
  const dia = today();
  const inicioDia = new Date(dia + 'T00:00:00').getTime();
  const ms = missoesDoDia(dia, activeSubjects(bank).map(m => ({ id: m.id, nome: m.name })));
  const ctx = { dados: data, dia, inicioDia, materiaDe: (id: string) => bank.byId.get(id)?.subject, osceHoje: osce.filter(o => o.date >= inicioDia).length, vitoriasHoje: r.vitorias.filter(v => v.data >= inicioDia).length };
  const feitas = ms.filter(m => progressoMissao(m, ctx) >= m.alvo).length;
  const aResgatar = ms.filter(m => progressoMissao(m, ctx) >= m.alvo && !r.resgatadas.includes(m.id)).length;
  return (
    <a href={href('jornada')} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-strong hover:shadow-card active:scale-[0.99]">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-bad-soft text-bad"><Swords className="size-6" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-semibold tracking-wide text-ink-3 uppercase">Jornada do Residente</span>
        <span className="block text-[14.5px] font-semibold">Missões de hoje: {feitas}/{ms.length}{aResgatar ? ` · ${aResgatar} para resgatar` : ''}</span>
        <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-2"><Coins className="size-3.5 text-warn" />{creditos(r)} créditos · derrote os chefes de cada ala</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-ink-3" />
    </a>
  );
}
