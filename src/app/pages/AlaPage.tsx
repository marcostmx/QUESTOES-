/* Ala de uma matéria: masmorras por tema (8 questões cada) e acesso ao chefe. */
import { ArrowLeft, DoorOpen, Lock, Shield, Swords, Trophy } from 'lucide-react';
import type { SubjectId } from '../../data/schema';
import { topicsOf, useBank } from '../core/bank';
import { CHEFES, maestria, melhorNivel, NIVEL_MASMORRA, temasConquistados, useRpg } from '../core/rpg';
import { useStudy } from '../core/store';
import { subjectMeta } from '../subjects';
import { href } from '../router';
import { Bar, Card, cx, Empty, Loading, PageHeader } from '../ui';

const MIN_QUESTOES = 4;

export default function AlaPage({ materia }: { materia: SubjectId }) {
  const bank = useBank();
  const data = useStudy();
  const r = useRpg();
  const meta = subjectMeta(materia);
  if (!meta) return <Empty icon={<Shield className="size-5" />} title="Ala não encontrada" />;
  if (!bank.ready) return <Loading />;
  const qs = bank.bySubject[materia] ?? [];
  const temas = topicsOf(qs)
    .map(t => ({ t, n: qs.filter(q => q.topic === t && q.format !== 'open').length, feitas: qs.filter(q => q.topic === t && (data.questions[q.id]?.correctCount ?? 0) > 0).length }))
    .filter(x => x.n >= MIN_QUESTOES)
    .sort((a, b) => b.n - a.n);
  const conq = temasConquistados(r, materia);
  const ma = maestria(qs, data.questions);
  const ch = CHEFES[materia];

  return (
    <div>
      <a href={href('jornada')} className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-3 hover:text-ink"><ArrowLeft className="size-4" /> Jornada</a>
      <PageHeader eyebrow={`Ala · maestria nível ${ma.nivel}`} title={meta.name}>
        Cada tema é uma masmorra de {NIVEL_MASMORRA.questoes} questões: acerte {NIVEL_MASMORRA.acertosParaVencer} antes de perder os {NIVEL_MASMORRA.coracoes} corações para conquistá-lo.
      </PageHeader>
      <Card className="mb-6 flex items-center gap-3 p-4">
        <Shield className="size-6 shrink-0 text-bad" />
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold">{ch.nome}</p>
          <p className="text-[12.5px] text-ink-3">{ch.titulo} · {melhorNivel(r, materia)}/3 níveis vencidos</p>
        </div>
        <a href={href('jornada')} className="inline-flex h-9 items-center gap-1 rounded-lg bg-accent px-3 text-[13px] font-semibold text-accent-ink"><Swords className="size-3.5" /> Enfrentar</a>
      </Card>
      <p className="mb-3 text-[13px] font-semibold text-ink-2">{conq.size} de {temas.length} masmorras conquistadas</p>
      <Bar value={temas.length ? conq.size / temas.length : 0} color={meta.color} className="mb-5" />
      {temas.length ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {temas.map(x => {
            const ok = conq.has(x.t);
            return (
              <a key={x.t} href={href(`masmorra/${materia}/${encodeURIComponent(x.t)}`)}
                className={cx('flex items-center gap-3 rounded-2xl border bg-surface p-4 transition hover:shadow-card active:scale-[0.99]', ok ? 'border-good/40' : 'border-line hover:border-line-strong')}>
                <span className={cx('flex size-10 shrink-0 items-center justify-center rounded-xl', ok ? 'bg-good-soft text-good' : 'bg-surface-2 text-ink-2')}>{ok ? <Trophy className="size-5" /> : <DoorOpen className="size-5" />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] font-semibold">{x.t}</span>
                  <span className="block text-[12px] text-ink-3">{x.n} questões · {x.feitas} já acertadas{ok ? ' · conquistada' : ''}</span>
                </span>
              </a>
            );
          })}
        </div>
      ) : (
        <Card className="flex items-center gap-2 p-5 text-[13.5px] text-ink-2"><Lock className="size-4" /> Nenhum tema com questões suficientes nesta ala{bank.travadas[materia] ? ' no plano grátis' : ''}.</Card>
      )}
    </div>
  );
}
