/* Lista das estações de anamnese dirigida (no Simulador OSCE). */
import { ArrowRight, MessagesSquare } from 'lucide-react';
import indice from '../../data/osce/anamnese-indice.json';
import type { IndiceAnamnese } from '../../osce/anamnese';
import { melhores, useOsceHistory } from '../../osce/history';
import { href } from '../router';
import { Badge, Section } from '../ui';
import { Cadeado } from './Premium';

const CASOS = indice as unknown as IndiceAnamnese[];

export function AnamneseLista() {
  const best = melhores(useOsceHistory());
  return (
    <Section title="Anamnese e comunicação">
      <div className="mb-6 grid gap-2.5 sm:grid-cols-3">
        {CASOS.map(c => {
          const b = best.get(c.id);
          return (
            <a key={c.id} href={href(`anamnese/${c.id}`)} className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-strong hover:shadow-card active:scale-[0.99]">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><MessagesSquare className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{c.titulo}</span>
                <span className="block text-[12.5px] text-ink-2">{c.paciente.nome}, {c.paciente.idade} anos · {c.minutos} min</span>
                <span className="mt-1 flex flex-wrap gap-1.5"><Cadeado recurso={{ tipo: 'anamnese', id: c.id }} />{b != null && <Badge tone={b >= 70 ? 'good' : b >= 50 ? 'warn' : 'bad'}>{b}%</Badge>}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-ink-3" />
            </a>
          );
        })}
      </div>
    </Section>
  );
}
