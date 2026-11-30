/* Escudo de plantão: se ontem passou sem estudo e havia sequência, usa um escudo e avisa. */
import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { addDays } from '../core/srs';
import { inventario, rpg } from '../core/rpg';
import { study, today } from '../core/store';
import { osceHistory } from '../../osce/history';
import { toDateKey } from '../core/srs';

export function EscudoWatcher() {
  const [aviso, setAviso] = useState(false);
  useEffect(() => {
    // espera a sincronização trazer o estudo de outros aparelhos antes de decidir
    const t = setTimeout(() => {
      const hoje = today();
      const ontem = addDays(hoje, -1);
      const antes = addDays(hoje, -2);
      const e = rpg.get();
      const dias = study.get().days;
      const osce = new Set(osceHistory.get().map(r => toDateKey(new Date(r.date))));
      const ativo = (k: string) => (dias[k]?.answered ?? 0) > 0 || osce.has(k) || e.cobertos.includes(k);
      if (!ativo(ontem) && ativo(antes) && inventario(e).escudo > 0 && rpg.cobrir(ontem)) setAviso(true);
    }, 8000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(false), 5000);
    return () => clearTimeout(t);
  }, [aviso]);
  if (!aviso) return null;
  return (
    <div role="status" className="goal-burst pointer-events-none fixed top-20 left-1/2 z-[70] flex items-center gap-3 rounded-2xl bg-ink px-5 py-3 text-bg shadow-pop">
      <ShieldCheck className="size-5 text-good" />
      <span className="text-[15px] font-semibold">Escudo de plantão usado: sua sequência foi protegida.</span>
    </div>
  );
}
