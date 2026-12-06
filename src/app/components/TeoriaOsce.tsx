/* Ponte OSCE ↔ teoria: no resultado da estação, questões e resumo do mesmo tema; na questão, as estações do sistema. */
import { useMemo } from 'react';
import { BookOpen, Gamepad2 } from 'lucide-react';
import { MATERIA_OSCE, sistemaDoTema, TEMA_DO_SISTEMA } from '../../osce/teoria';
import { nomeSistema } from '../../osce/sistemas';
import type { Sistema } from '../../osce/maneuvers';
import { useBank } from '../core/bank';
import { useStudy } from '../core/store';
import { shuffle } from '../core/session';
import { startSession } from '../core/iniciarSessao';
import { href } from '../router';
import { Button, cx } from '../ui';
import { TopicSummaryButton } from './TopicSummary';

export function TeoriaDaEstacao({ sistema, className }: { sistema: Sistema; className?: string }) {
  const bank = useBank();
  const data = useStudy();
  const tema = TEMA_DO_SISTEMA[sistema];
  const qs = useMemo(() => (tema ? bank.all.filter(q => q.subject === MATERIA_OSCE && q.topic === tema) : []), [bank.all, tema]);
  if (!tema || !qs.length) return null;
  const feitas = qs.filter(q => data.questions[q.id]?.attempts).length;
  const praticar = () => {
    // primeiro as nunca feitas e as erradas, depois o resto
    const peso = (id: string) => (!data.questions[id]?.attempts ? 0 : data.questions[id]?.lastResult !== 'correct' ? 1 : 2);
    const ids = shuffle(qs.map(q => q.id)).sort((a, b) => peso(a) - peso(b)).slice(0, 10);
    startSession('avulsa', `Teoria · ${tema}`, ids);
  };
  return (
    <div className={cx('rounded-2xl border border-line bg-surface p-4', className)}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"><BookOpen className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">Teoria da estação: {tema}</p>
          <p className="text-[12.5px] text-ink-2">{qs.length} questões de Propedêutica sobre o tema · {feitas} feitas. A prova teórica cobra o mesmo exame que o OSCE.</p>
          <div className="mt-2 -ml-2 flex flex-wrap items-center gap-1">
            <Button size="sm" variant="ghost" className="text-accent" onClick={praticar}>Praticar 10 questões</Button>
            <TopicSummaryButton exam={bank.exam} subject={MATERIA_OSCE} topic={tema} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Na questão de Propedêutica: atalho para treinar o mesmo exame no Simulador OSCE. */
export function OsceDoTema({ subject, topic }: { subject: string; topic?: string }) {
  const sis = subject === MATERIA_OSCE ? sistemaDoTema(topic) : undefined;
  if (!sis) return null;
  return (
    <Button size="sm" variant="ghost" className="text-accent" icon={<Gamepad2 className="size-4" />} to={`osce?sistema=${sis}`}>
      Treinar no OSCE · {nomeSistema(sis)}
    </Button>
  );
}

export const linkOsceSistema = (s: Sistema) => href(`osce?sistema=${s}`);
