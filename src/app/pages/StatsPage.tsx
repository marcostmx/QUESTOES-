import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { Question, QuestionKind } from '../../data/schema';
import { topicsOf, useBank } from '../core/bank';
import { addDays } from '../core/srs';
import { isAnswered, isOpenError, streak, type QuestionState } from '../core/study';
import { today, useStudy } from '../core/store';
import { KIND_LABEL, activeSubjects } from '../subjects';
import { plural } from '../core/text';
import { Bar, Card, cx, Empty, Loading, PageHeader, Section } from '../ui';

interface Agg {
  total: number;
  answered: number;
  attempts: number;
  correct: number;
  errors: number;
}

function aggregate(qs: Question[], states: Record<string, QuestionState>): Agg {
  const a: Agg = { total: qs.length, answered: 0, attempts: 0, correct: 0, errors: 0 };
  for (const q of qs) {
    const s = states[q.id];
    if (!s) continue;
    if (isAnswered(s)) a.answered++;
    a.attempts += s.attempts;
    a.correct += s.correctCount;
    if (isOpenError(s)) a.errors++;
  }
  return a;
}

const pct = (a: Agg) => (a.attempts ? Math.round((a.correct / a.attempts) * 100) : null);
const toneFor = (p: number | null) => (p === null ? 'text-ink-3' : p >= 70 ? 'text-good' : p >= 50 ? 'text-warn' : 'text-bad');

export default function StatsPage() {
  const bank = useBank();
  const data = useStudy();
  const [range, setRange] = useState<14 | 30 | 90>(30);
  const t = today();

  const s = useMemo(() => {
    const overall = aggregate(bank.all, data.questions);
    const bySubject = activeSubjects(bank).map(m => ({ m, a: aggregate(bank.bySubject[m.id], data.questions) }));
    const kinds = [...new Set(bank.all.map(q => q.kind))] as QuestionKind[];
    const byKind = kinds.map(k => ({ k, a: aggregate(bank.all.filter(q => q.kind === k), data.questions) }));
    const byTopic = activeSubjects(bank).flatMap(m =>
      topicsOf(bank.bySubject[m.id]).map(tp => ({ tp, m, a: aggregate(bank.bySubject[m.id].filter(q => q.topic === tp), data.questions) })),
    );
    const days = Array.from({ length: range }, (_, i) => {
      const k = addDays(t, i - range + 1);
      const d = data.days[k];
      return { key: k, label: k.slice(8) + '/' + k.slice(5, 7), certas: d?.correct ?? 0, erradas: (d?.answered ?? 0) - (d?.correct ?? 0) };
    });
    const activeDays = Object.values(data.days).filter(d => d.answered).length;
    return { overall, bySubject, byKind, byTopic, days, activeDays, streak: streak(data.days, t, addDays) };
  }, [bank, data, range, t]);

  if (!bank.ready) return <Loading />;
  if (!s.overall.attempts)
    return (
      <>
        <PageHeader eyebrow={`Estatísticas · ${bank.exam}`} title="Seu desempenho" />
        <Empty icon={<BarChart3 className="size-5" />} title="Ainda sem dados">
          Responda algumas questões para ver seu desempenho por disciplina, estilo e tema.
        </Empty>
      </>
    );

  const p = pct(s.overall);

  return (
    <>
      <PageHeader eyebrow={`Estatísticas · ${bank.exam}`} title="Seu desempenho" />

      <div className="mb-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Taxa de acerto" value={p === null ? '—' : `${p}%`} tone={toneFor(p)} sub={`${s.overall.correct} de ${s.overall.attempts} respostas`} />
        <Kpi label="Questões feitas" value={s.overall.answered} sub={`de ${s.overall.total} no banco`} />
        <Kpi label="Erros pendentes" value={s.overall.errors} sub="no caderno de erros" />
        <Kpi label="Sequência" value={`${s.streak}d`} sub={`${plural(s.activeDays, 'dia', 'dias')} de estudo no total`} />
      </div>

      <Section
        title="Respostas por dia"
        action={
          <div className="flex gap-1 rounded-lg bg-surface-2 p-0.5">
            {([14, 30, 90] as const).map(r => (
              <button key={r} type="button" onClick={() => setRange(r)} className={cx('tabular h-7 rounded-md px-2.5 text-[12px] font-medium', range === r ? 'bg-surface text-ink shadow-card' : 'text-ink-2')}>
                {r}d
              </button>
            ))}
          </div>
        }
      >
        <Card className="p-4 pt-6">
          <BarrasPorDia dias={s.days} />
        </Card>
      </Section>

      <Section title="Por disciplina">
        <Card className="divide-y divide-line">
          {s.bySubject.map(({ m, a }) => {
            const pp = pct(a);
            return (
              <div key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-4 py-4 sm:grid-cols-[200px_1fr_80px_80px] sm:px-5">
                <span className="flex items-center gap-2.5 font-medium">
                  <span className="size-2.5 rounded-full" style={{ background: m.color }} />
                  {m.name}
                </span>
                <span className={cx('tabular text-right text-[15px] font-semibold sm:order-3', toneFor(pp))}>{pp === null ? '—' : `${pp}%`}</span>
                <span className="col-span-2 sm:order-2 sm:col-span-1">
                  <Bar value={a.total ? a.answered / a.total : 0} color={m.color} />
                  <span className="tabular mt-1 block text-[12px] text-ink-3">
                    {a.answered}/{a.total} feitas
                  </span>
                </span>
                <span className="tabular hidden text-right text-[13px] text-ink-3 sm:order-4 sm:block">{plural(a.errors, 'erro', 'erros')}</span>
              </div>
            );
          })}
        </Card>
      </Section>

      <Calibracao states={bank.all.map(q => data.questions[q.id]).filter((x): x is QuestionState => !!x?.lastResult)} />

      <div className="grid gap-x-6 lg:grid-cols-2">
        <Section title="Por estilo de questão">
          <RateList rows={s.byKind.map(({ k, a }) => ({ key: k, label: KIND_LABEL[k], a }))} />
        </Section>
        {s.byTopic.length > 0 && (
          <Section title="Por tema">
            <RateList rows={s.byTopic.map(({ tp, m, a }) => ({ key: m.id + tp, label: tp, color: m.color, a }))} />
          </Section>
        )}
      </div>
    </>
  );
}

function Kpi({ label, value, sub, tone }: { label: string; value: string | number; sub?: string; tone?: string }) {
  return (
    <Card className="p-5">
      <p className="text-[12.5px] text-ink-3">{label}</p>
      <p className={cx('font-display tabular mt-1 text-[2rem] leading-tight font-semibold', tone)}>{value}</p>
      {sub && <p className="mt-0.5 text-[12px] text-ink-3">{sub}</p>}
    </Card>
  );
}

function RateList({ rows }: { rows: { key: string; label: string; color?: string; a: Agg }[] }) {
  return (
    <Card className="divide-y divide-line">
      {rows.map(({ key, label, color, a }) => {
        const p = pct(a);
        return (
          <div key={key} className="flex items-center gap-4 px-4 py-3 sm:px-5">
            {color && <span className="size-2 shrink-0 rounded-full" style={{ background: color }} />}
            <span className="min-w-0 flex-1 truncate text-[14px]">{label}</span>
            <span className="tabular text-[12px] text-ink-3">{a.attempts} resp.</span>
            <span className={cx('tabular w-12 text-right text-[14px] font-semibold', toneFor(p))}>{p === null ? '—' : `${p}%`}</span>
          </div>
        );
      })}
    </Card>
  );
}

/** Barras empilhadas leves (certas + erradas por dia), sem biblioteca de gráficos. */
function BarrasPorDia({ dias }: { dias: { key: string; label: string; certas: number; erradas: number }[] }) {
  const [foco, setFoco] = useState<number | null>(null);
  const max = Math.max(1, ...dias.map(d => d.certas + d.erradas));
  const passo = max <= 4 ? 1 : Math.ceil(max / 4 / 5) * 5;
  const topo = Math.ceil(max / passo) * passo;
  const marcas = Array.from({ length: topo / passo + 1 }, (_, i) => i * passo);
  const cada = Math.max(1, Math.ceil(dias.length / 7)); // rótulos do eixo x sem colisão
  const f = foco != null ? dias[foco] : null;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-2">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-good" />Certas</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-bad" />Erradas</span>
        <span className="tabular ml-auto text-ink-3" aria-live="polite">{f ? `${f.label}: ${f.certas} certas, ${f.erradas} erradas` : 'Toque numa barra para ver o dia'}</span>
      </div>
      <div className="flex h-52 gap-2">
        <div className="tabular flex flex-col-reverse justify-between pb-5 text-right text-[11px] text-ink-3">{marcas.map(m => <span key={m} className="leading-none">{m}</span>)}</div>
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-5 flex flex-col-reverse justify-between">
            {marcas.map(m => <span key={m} className="border-t border-line" />)}
          </div>
          <div className="absolute inset-x-0 top-0 bottom-5 flex items-end gap-[2px]" onMouseLeave={() => setFoco(null)}>
            {dias.map((d, i) => {
              const tot = d.certas + d.erradas;
              return (
                <button key={d.key} type="button" aria-label={`${d.label}: ${d.certas} certas, ${d.erradas} erradas`}
                  onMouseEnter={() => setFoco(i)} onFocus={() => setFoco(i)} onClick={() => setFoco(i)}
                  className={cx('flex h-full min-w-0 flex-1 flex-col justify-end rounded-t-[4px]', foco === i && 'bg-surface-2')}>
                  {tot > 0 && (
                    <span className="flex flex-col gap-[2px] overflow-hidden rounded-t-[4px]" style={{ height: `${(tot / topo) * 100}%` }}>
                      {d.erradas > 0 && <span className="w-full bg-bad" style={{ flex: d.erradas }} />}
                      {d.certas > 0 && <span className="w-full bg-good" style={{ flex: d.certas }} />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex gap-[2px]">
            {dias.map((d, i) => <span key={d.key} className="tabular min-w-0 flex-1 overflow-visible text-center text-[11px] whitespace-nowrap text-ink-3">{i % cada === 0 || i === dias.length - 1 ? d.label : ''}</span>)}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Acerto conforme a confiança declarada na última resposta: mostra se a certeza do aluno é confiável. */
function Calibracao({ states }: { states: QuestionState[] }) {
  const grupos = [
    { rot: 'Com certeza', f: (x: QuestionState) => !!x.sure },
    { rot: 'Com dúvida', f: (x: QuestionState) => !x.sure && !x.guessed },
    { rot: 'No chute', f: (x: QuestionState) => !!x.guessed },
  ].map(g => {
    const l = states.filter(g.f);
    return { ...g, n: l.length, pct: l.length ? Math.round((l.filter(x => x.lastResult === 'correct').length / l.length) * 100) : null };
  });
  const certeza = grupos[0];
  if (certeza.n < 5) return null;
  const erradas = certeza.n - Math.round(((certeza.pct ?? 0) * certeza.n) / 100);
  return (
    <Section title="Sua confiança">
      <Card className="p-5">
        <div className="grid grid-cols-3 gap-3">
          {grupos.map(g => (
            <div key={g.rot}>
              <p className="text-[12.5px] text-ink-3">{g.rot}</p>
              <p className={cx('font-display tabular text-[26px] font-semibold', toneFor(g.pct))}>{g.pct == null ? '—' : `${g.pct}%`}</p>
              <p className="tabular text-[12px] text-ink-3">{plural(g.n, 'questão', 'questões')}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 border-t border-line pt-3 text-[13px] text-ink-2">
          {certeza.pct! >= 90
            ? 'Quando você tem certeza, quase sempre acerta: boa calibração.'
            : `Você errou ${plural(erradas, 'questão', 'questões')} em que tinha certeza. Esses são os erros mais perigosos na prova — revise em Caderno de erros › Errei com certeza.`}{' '}
          Marque a confiança antes de responder (Chute, Dúvida ou Certeza) para este painel ficar preciso.
        </p>
      </Card>
    </Section>
  );
}
