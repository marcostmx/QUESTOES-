/* Desempenho no OSCE por competência: barras (0–100), variação recente e o foco sugerido. */
import { useMemo, useState } from 'react';
import { Gauge, Minus, Target, TrendingDown, TrendingUp } from 'lucide-react';
import indice from '../../data/osce/indice.json';
import anamneseIndice from '../../data/osce/anamnese-indice.json';
import type { IndiceAnamnese } from '../../osce/anamnese';
import { calibracao, relatorio } from '../../osce/competencias';
import { nomeSistema } from '../../osce/sistemas';
import { useOsceHistory } from '../../osce/history';
import { useMediasOsce } from '../../osce/medias';
import type { EstacaoIndice } from '../../osce/indice';
import type { Sistema } from '../../osce/maneuvers';
import { href } from '../router';
import { Card, Chip } from '../ui';

const SIS = new Map<string, Sistema>([
  ...(indice as unknown as EstacaoIndice[]).map(e => [e.id, e.sistema] as [string, Sistema]),
  ...(anamneseIndice as unknown as IndiceAnamnese[]).map(e => [e.id, e.sistema as Sistema] as [string, Sistema]),
]);
const FILTROS: (Sistema | 'todos')[] = ['todos', 'abdome', 'cardiovascular', 'respiratorio', 'neurologico', 'pressao'];

export function CompetenciasOsce() {
  const hist = useOsceHistory();
  const [sis, setSis] = useState<Sistema | 'todos'>('todos');
  const r = useMemo(() => relatorio(hist, id => SIS.get(id), sis === 'todos' ? undefined : sis), [hist, sis]);
  const total = useMemo(() => relatorio(hist).tentativas, [hist]);
  const medias = useMediasOsce();
  const daTurma = medias?.[sis === 'todos' ? 'geral' : sis] ?? {};
  const temMedia = Object.keys(daTurma).length > 0;
  const cal = useMemo(() => calibracao(hist), [hist]);
  if (!total) return null;

  return (
    <Card className="mb-6 p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-semibold">Desempenho por competência</h2>
        <p className="text-[12px] text-ink-3">{r.tentativas} {r.tentativas === 1 ? 'tentativa' : 'tentativas'}{sis !== 'todos' && ` em ${nomeSistema(sis)}`}</p>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTROS.map(f => <Chip key={f} active={sis === f} onClick={() => setSis(f)}>{f === 'todos' ? 'Todos' : nomeSistema(f)}</Chip>)}
      </div>
      {!r.tentativas ? (
        <p className="text-[13.5px] text-ink-3">Nenhuma tentativa neste sistema ainda.</p>
      ) : (
        <>
        {temMedia && (
          <p className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-2">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full bg-accent" />Sua média</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-3.5 w-[3px] rounded-full bg-ink" />Média dos alunos</span>
          </p>
        )}
        <ul className="space-y-3.5" aria-label="Média por competência, de 0 a 100">
          {r.linhas.filter(l => l.media != null).map(l => {
            const d = l.recente != null && l.anterior != null ? l.recente - l.anterior : null;
            const I = d == null || d === 0 ? Minus : d > 0 ? TrendingUp : TrendingDown;
            const turma = daTurma[l.id]?.media;
            return (
              <li key={l.id}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-[13.5px]">
                  <span className="font-medium">{l.nome}</span>
                  <span className="tabular font-semibold">
                    {l.media ?? '—'}{l.media != null && <span className="font-normal text-ink-3">/100</span>}
                    {turma != null && l.media != null && <span className="ml-2 text-[12px] font-normal text-ink-3">alunos {turma} ({l.media - turma >= 0 ? '+' : ''}{l.media - turma})</span>}
                  </span>
                </div>
                <div className="relative h-2.5 rounded-full bg-surface-2" title={[l.media != null ? `${l.nome}: sua média ${l.media} em ${l.n} tentativas` : `${l.nome}: sem dados`, turma != null ? `média dos alunos ${turma} (${daTurma[l.id]!.n} tentativas)` : ''].filter(Boolean).join(' · ')}>
                  {l.media != null && <div className="h-full rounded-full bg-accent" style={{ width: `${Math.max(2, l.media)}%` }} />}
                  {turma != null && <span aria-hidden className="absolute -top-1 -bottom-1 w-[3px] -translate-x-1/2 rounded-full bg-ink ring-2 ring-surface" style={{ left: `${turma}%` }} />}
                </div>
                {d != null && (
                  <p className="mt-1 flex items-center gap-1 text-[12px] text-ink-2">
                    <I className="size-3.5" aria-hidden />
                    {d === 0 ? 'Estável' : `${d > 0 ? '+' : ''}${d} pontos`} nas últimas 5 tentativas, comparadas às 5 anteriores
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        </>
      )}
      {r.pior && r.pior.media! < 85 && (
        <div className="mt-5 flex gap-3 rounded-2xl bg-accent-soft p-4">
          <Target className="mt-0.5 size-5 shrink-0 text-accent" />
          <div className="text-[13.5px]">
            <p className="font-semibold">Foco sugerido: {r.pior.nome}</p>
            <p className="mt-0.5 text-ink-2">{r.pior.dica}</p>
            <a href={href('flashcards')} className="mt-1.5 inline-block font-semibold text-accent">Revisar os erros do OSCE nos flashcards</a>
          </div>
        </div>
      )}
      {cal && (
        <div className="mt-3 flex gap-3 rounded-2xl bg-surface-2 p-4">
          <Gauge className="mt-0.5 size-5 shrink-0 text-ink-2" />
          <div className="text-[13.5px]">
            <p className="font-semibold">Autoavaliação: {Math.abs(cal.vies) <= 5 ? 'bem calibrada' : cal.vies > 0 ? `você se superestima em ${cal.vies} pontos` : `você se subestima em ${-cal.vies} pontos`}</p>
            <p className="mt-0.5 text-ink-2">Erro médio de {cal.erro} pontos entre a nota estimada e a real nas últimas {cal.n} estações.{cal.vies > 5 ? ' Antes de encerrar, repasse mentalmente o checklist: o que costuma faltar?' : ''}</p>
          </div>
        </div>
      )}
      <p className="mt-4 text-[11.5px] text-ink-3">{temMedia ? 'A média dos alunos é anônima (só somas, sem identificar ninguém). ' : ''}Conta as tentativas feitas a partir desta versão. Tentativas em dupla entram na trilha, mas não aqui (o checklist do colega não separa competências).</p>
    </Card>
  );
}
