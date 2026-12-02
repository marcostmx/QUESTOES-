/* Mantém atualizado o resumo que o service worker usa no lembrete diário (revisões vencidas e se já estudou hoje). */
import { useEffect } from 'react';
import { useBank } from '../core/bank';
import { lerLembrete, salvarResumo } from '../core/lembrete';
import { isDue } from '../core/srs';
import { today, useStudy } from '../core/store';
import { useOsceHistory } from '../../osce/history';
import { toDateKey } from '../core/srs';

export function LembreteWatcher() {
  const data = useStudy();
  const bank = useBank();
  const hist = useOsceHistory();
  useEffect(() => {
    if (!lerLembrete().ativo) return;
    const t = setTimeout(() => {
      const hoje = today();
      let revisoes = 0;
      for (const q of bank.all) if (isDue(data.questions[q.id]?.srs, hoje)) revisoes++;
      const estudou = (data.days[hoje]?.answered ?? 0) > 0 || hist.some(r => toDateKey(new Date(r.date)) === hoje);
      const ultimo = Object.keys(data.days).filter(k => (data.days[k]?.answered ?? 0) > 0).sort().pop() ?? null;
      void salvarResumo({ revisoes, estudouEm: estudou ? hoje : ultimo });
    }, 1500);
    return () => clearTimeout(t);
  }, [data, bank, hist]);
  return null;
}
