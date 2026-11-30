/* Comemora quando a maestria de uma matéria sobe de nível (Jornada). */
import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useBank } from '../core/bank';
import { maestria } from '../core/rpg';
import { somRpg } from '../core/somRpg';
import { storage, usePrefs, useStudy } from '../core/store';
import { activeSubjects } from '../subjects';

const KEY = 'pr.v2.rpg.maestria';

export function MaestriaWatcher() {
  const bank = useBank();
  const data = useStudy();
  const { modoFoco } = usePrefs();
  const [aviso, setAviso] = useState<{ nome: string; nivel: number } | null>(null);
  const ultimo = useRef<Record<string, number> | null>(null);
  useEffect(() => {
    if (!bank.ready) return;
    const niveis: Record<string, number> = {};
    for (const m of activeSubjects(bank)) niveis[`${bank.exam}:${m.id}`] = maestria(bank.bySubject[m.id], data.questions).nivel;
    const ant = ultimo.current ?? storage.read<Record<string, number>>(KEY);
    if (ant) {
      for (const [k, n] of Object.entries(niveis)) {
        if (ant[k] != null && n > ant[k]) {
          const m = activeSubjects(bank).find(x => k.endsWith(`:${x.id}`));
          setAviso({ nome: m?.name ?? 'matéria', nivel: n });
          somRpg.vitoria();
        }
      }
    }
    ultimo.current = { ...(ant ?? {}), ...niveis };
    storage.write(KEY, ultimo.current);
  }, [bank, data.questions]);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3800);
    return () => clearTimeout(t);
  }, [aviso]);
  if (!aviso || modoFoco) return null;
  return (
    <div role="status" className="goal-burst pointer-events-none fixed top-20 left-1/2 z-[70] flex items-center gap-3 rounded-2xl bg-ink px-5 py-3 text-bg shadow-pop">
      <Sparkles className="size-5 text-warn" />
      <span className="text-[15px] font-semibold">Maestria em {aviso.nome}: nível {aviso.nivel}!</span>
    </div>
  );
}
