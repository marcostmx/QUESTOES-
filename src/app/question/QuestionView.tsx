import { memo, useEffect, useMemo, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, ChevronDown, CircleHelp, Eye, EyeOff, Minus, PersonStanding, Square as Parar, Volume2, NotebookPen, Square, SquareCheck, Strikethrough, TriangleAlert, X } from 'lucide-react';
import { optionLabel, type Question } from '../../data/schema';
import { canConfirm, tfScore, type SessionAnswer } from '../core/session';
import { ERROR_CAUSES, type QuestionState, type Result } from '../core/study';
import { study } from '../core/store';
import { renderMarkdown } from '../core/text';
import { KIND_LABEL, subjectMeta } from '../subjects';
import { Badge, Button, cx, SubjectTag } from '../ui';
import { TopicSummaryButton } from '../components/TopicSummary';
import { ReportarErro } from '../components/ReportarErro';
import { caminhoAnatomia, destinoNoTexto, MATERIAS_3D } from '../../anatomia/termos';
import { useDistribuicao } from '../core/estatQuestoes';
import { textoFalado } from './textoFalado';
import { revisaoBanco } from '../core/revisao';
import { OsceDoTema } from '../components/TeoriaOsce';

export interface QuestionHandlers {
  onSelect: (i: number) => void;
  onTogglePick: (i: number) => void;
  onJudge: (item: number, value: boolean | null) => void;
  onEliminate: (i: number) => void;
  onConfirm: () => void;
  onReveal: () => void;
  onSelfGrade: (r: Result) => void;
  onText: (t: string) => void;
  onGuessed: (g: boolean) => void;
  onSure?: (v: boolean) => void;
}

const Rich = memo(function Rich({ text, className }: { text: string; className?: string }) {
  const html = useMemo(() => renderMarkdown(text, { allowHtml: true }), [text]);
  return <div className={cx('prose-q', className)} dangerouslySetInnerHTML={{ __html: html }} />;
});

export function QuestionMeta({ q, state, number, hideHistory }: { q: Question; state?: QuestionState; number?: string; hideHistory?: boolean }) {
  const s = subjectMeta(q.subject);
  return (
    <div className="scrollbar-none -mx-1 flex min-w-0 items-center gap-x-3 gap-y-2 overflow-x-auto px-1 whitespace-nowrap sm:flex-wrap sm:whitespace-normal">
      {number && <span className="tabular font-mono text-[12px] font-medium text-ink-3">{number}</span>}
      {s && <SubjectTag name={s.name} color={s.color} />}
      <Badge>{q.format === 'multi' ? 'Mais de uma correta' : KIND_LABEL[q.kind]}</Badge>
      {q.topic && <Badge>{q.topic}</Badge>}
      {state?.attempts && !hideHistory ? (
        <span className="text-[12px] text-ink-3">
          {state.correctCount}/{state.attempts} acertos antes
        </span>
      ) : null}
    </div>
  );
}

export function FavoriteButton({ id, state }: { id: string; state?: QuestionState }) {
  const fav = !!state?.favorite;
  return (
    <button
      type="button"
      onClick={() => study.toggleFavorite(id)}
      aria-pressed={fav}
      title={fav ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
      className={cx('inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition hover:bg-surface-2 sm:size-9', fav ? 'text-accent' : 'text-ink-3 hover:text-ink')}
    >
      {fav ? <BookmarkCheck className="size-[18px]" /> : <Bookmark className="size-[18px]" />}
    </button>
  );
}

function Explanation({ q }: { q: Question }) {
  return (
    <section className="animate-rise mt-6 rounded-2xl border border-line bg-surface p-5 sm:p-6" aria-label="Gabarito comentado">
      <h3 className="mb-3 text-[12px] font-semibold tracking-wide text-ink-3 uppercase">{q.format === 'open' ? 'Resposta esperada' : 'Gabarito comentado'}</h3>
      <Rich text={q.explanation} className="prose-sm" />
      {(q.source || revisaoBanco(q.exam, q.subject)) && (
        <p className="mt-4 border-t border-line pt-3 text-[12.5px] text-ink-3">
          {q.source && <>Fonte: {q.source}</>}
          {revisaoBanco(q.exam, q.subject) && <span className="block">Banco de {subjectMeta(q.subject)?.name ?? q.subject} revisado em {revisaoBanco(q.exam, q.subject)}.</span>}
        </p>
      )}
      <div className="mt-3 -ml-2 flex flex-wrap items-center gap-1">
        <TopicSummaryButton exam={q.exam} subject={q.subject} topic={q.topic} />
        <OsceDoTema subject={q.subject} topic={q.topic} />
        <VerNo3d q={q} />
        <ReportarErro tipo="questao" alvo={q.id} exame={q.exam} />
      </div>
    </section>
  );
}

/** "Ver no 3D": quando o enunciado cita um órgão que a Anatomia 3D tem. */
function VerNo3d({ q }: { q: Question }) {
  const d = useMemo(() => {
    const modo = MATERIAS_3D[q.subject];
    if (!modo) return null;
    return destinoNoTexto(modo === 'tudo' ? [q.stem, ...(q.options ?? []), ...(q.statements ?? [])].join(' ') : q.stem);
  }, [q]);
  if (!d) return null;
  return (
    <Button size="sm" variant="ghost" className="text-accent" icon={<PersonStanding className="size-4" />} to={caminhoAnatomia(d)}>
      Ver no 3D · {d.rotulo}
    </Button>
  );
}

function CausePicker({ id, state }: { id: string; state?: QuestionState }) {
  const [note, setNote] = useState(state?.note ?? '');
  return (
    <div className="animate-rise mt-4 rounded-2xl bg-surface-2 p-4">
      <p className="mb-2.5 flex items-center gap-2 text-[13px] font-medium text-ink-2">
        <NotebookPen className="size-4" /> Por que errou? Vai para o caderno de erros.
      </p>
      <div className="flex flex-wrap gap-2">
        {ERROR_CAUSES.map(c => (
          <button
            key={c.id}
            type="button"
            onClick={() => study.patch(id, { cause: state?.cause === c.id ? undefined : c.id })}
            className={cx(
              'h-8 rounded-full border px-3 text-[13px] transition',
              state?.cause === c.id ? 'border-ink bg-ink text-bg' : 'border-line-strong bg-surface text-ink-2 hover:text-ink',
            )}
          >
            {c.label}
          </button>
        ))}
      </div>
      <textarea
        value={note}
        onChange={e => setNote(e.target.value)}
        onBlur={() => note !== (state?.note ?? '') && study.patch(id, { note })}
        placeholder="Anotação para revisar depois (opcional)"
        rows={2}
        className="mt-3 w-full resize-y rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none placeholder:text-ink-3 focus:border-accent"
      />
    </div>
  );
}

/** Aviso para questões que não vieram de prova do professor. */
/** "Ouvir": lê o enunciado e as alternativas com a voz do aparelho (pt-BR). */
function OuvirQuestao({ q }: { q: Question }) {
  const [falando, setFalando] = useState(false);
  const ok = typeof window !== 'undefined' && 'speechSynthesis' in window;
  useEffect(() => () => { if (ok) speechSynthesis.cancel(); }, [q.id, ok]);
  if (!ok) return null;
  const alternar = () => {
    speechSynthesis.cancel();
    if (falando) return setFalando(false);
    const u = new SpeechSynthesisUtterance(textoFalado(q));
    u.lang = 'pt-BR';
    const v = speechSynthesis.getVoices().find(x => /pt[-_]BR/i.test(x.lang));
    if (v) u.voice = v;
    u.onend = () => setFalando(false);
    u.onerror = () => setFalando(false);
    setFalando(true);
    speechSynthesis.speak(u);
  };
  return (
    <button type="button" onClick={alternar} aria-pressed={falando} className="-ml-1 inline-flex h-11 items-center gap-1.5 rounded-lg px-2 text-[12.5px] font-semibold text-ink-3 transition hover:bg-surface-2 hover:text-ink">
      {falando ? <Parar className="size-3.5 fill-current" /> : <Volume2 className="size-4" />} {falando ? 'Parar leitura' : 'Ouvir questão'}
    </button>
  );
}

export function OriginNotice({ q }: { q: Question }) {
  if (q.origin === 'prova') return null;
  const where = q.source?.replace(/^Inédita\s*·\s*/i, '');
  const text =
    q.origin === 'inedita'
      ? `Questão não original: elaborada a partir dos materiais da disciplina${where ? ` (${where})` : ''}. Não caiu em prova do professor.`
      : q.origin === 'slide'
        ? `Questão não original: baseada no slide da aula${where ? ` (${where.replace(/^Slide da aula\s*·\s*/i, '')})` : ''}. Não caiu em prova do professor.`
        : 'Origem não confirmada: esta questão pode não ter caído em prova do professor.';
  // compacto: uma linha que abre ao toque, para o enunciado aparecer já na primeira tela
  const titulo = q.origin === 'inedita' || q.origin === 'slide' ? 'Questão não original' : 'Origem não confirmada';
  return (
    <details role="note" className="group text-[13px] open:basis-full leading-snug text-ink-2">
      <summary className="-ml-1 inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg px-1 font-medium marker:hidden hover:text-ink [&::-webkit-details-marker]:hidden">
        <TriangleAlert className="size-4 shrink-0 text-warn" />
        {titulo}
        <ChevronDown className="size-3.5 text-ink-3 transition group-open:rotate-180" aria-hidden />
      </summary>
      <p className="mb-1 rounded-xl border border-warn/35 bg-warn-soft px-3.5 py-2.5">{text}</p>
    </details>
  );
}

export function QuestionView({
  q,
  answer = {},
  state,
  h,
  footerConfirm,
  examMode,
}: {
  q: Question;
  answer?: SessionAnswer;
  state?: QuestionState;
  h: QuestionHandlers;
  /** No celular, o botão "Responder" fica no rodapé fixo da sessão. */
  footerConfirm?: boolean;
  /** Simulado em andamento: só marcar; sem confirmar nem ver gabarito. */
  examMode?: boolean;
}) {
  const done = !!answer.result;

  return (
    <article data-questao>
      <div className="mb-3 flex flex-wrap items-center gap-x-4">
        <OriginNotice q={q} />
        {!examMode && <OuvirQuestao q={q} />}
      </div>
      <div className="text-[1.125rem] leading-[1.72] font-[450] sm:text-[1.1875rem]">
        <Rich text={q.stem} className="text-[inherit] leading-[inherit]" />
      </div>
      {q.image && (
        <figure className="mt-5 overflow-hidden rounded-2xl border border-line bg-white">
          <img src={q.image} alt="Imagem da questão" className="mx-auto max-h-[60vh] w-auto object-contain" loading="lazy" />
        </figure>
      )}
      {q.graphicsHtml && <div className="q-graphics" dangerouslySetInnerHTML={{ __html: q.graphicsHtml }} />}

      {q.format === 'open' ? (
        <OpenAnswer q={q} answer={answer} h={h} examMode={examMode} />
      ) : examMode ? (
        q.format === 'tf' ? <Statements q={q} answer={answer} h={h} /> : <Options q={q} answer={answer} h={h} />
      ) : (
        <>
          {q.format === 'tf' ? <Statements q={q} answer={answer} h={h} /> : <Options q={q} answer={answer} h={h} />}
          {!done ? (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className={footerConfirm ? 'hidden sm:contents' : 'contents'}>
                <Button variant="primary" size="lg" disabled={!canConfirm(q, answer)} onClick={h.onConfirm}>
                  Responder
                </Button>
              </span>
              <Certeza answer={answer} h={h} />
              <Button variant="ghost" className="ml-auto" icon={<Eye className="size-4" />} onClick={h.onReveal}>
                Ver gabarito
              </Button>
            </div>
          ) : (
            <ResultBanner q={q} answer={answer} />
          )}
        </>
      )}

      {answer.blank && (
        <p className="mt-4 rounded-xl bg-surface-2 px-3 py-2 text-[14px] text-ink-2">Você deixou esta questão em branco no simulado.</p>
      )}
      {answer.revealed && <Explanation q={q} />}
      {done && answer.result !== 'correct' && !answer.blank && <CausePicker id={q.id} state={state} key={q.id} />}
    </article>
  );
}

/* ---------- Alternativas (uma ou várias corretas) ---------- */

function Options({ q, answer, h }: { q: Question; answer: SessionAnswer; h: QuestionHandlers }) {
  const done = !!answer.result;
  const multi = q.format === 'multi';
  const eliminated = new Set(answer.eliminated ?? []);
  const correct = new Set(multi ? q.answerIndices : [q.answerIndex]);
  const chosen = new Set(multi ? answer.picked : answer.selected !== undefined ? [answer.selected] : []);
  const dist = useDistribuicao(q.id, done && !multi);

  return (
    <>
      {multi && !done && <p className="mt-6 -mb-3 text-[13px] font-medium text-accent">Marque todas as alternativas corretas.</p>}
      <ol className="mt-7 flex flex-col gap-2.5" aria-label="Alternativas">
        {(q.options ?? []).map((opt, i) => {
          const isSel = chosen.has(i);
          const isAns = correct.has(i);
          const isElim = eliminated.has(i);
          const tone = done ? (isAns ? (isSel || !multi ? 'good' : 'missed') : isSel ? 'bad' : 'dim') : isSel ? 'sel' : isElim ? 'elim' : 'idle';
          return (
            <li key={i} className="group relative flex items-stretch gap-2">
              <button
                type="button"
                disabled={done}
                onClick={() => (multi ? h.onTogglePick(i) : h.onSelect(i))}
                aria-pressed={isSel}
                className={cx(
                  'flex min-h-14 flex-1 items-start gap-3.5 rounded-2xl border px-4 py-3.5 text-left text-[15.5px] leading-relaxed transition disabled:cursor-default',
                  tone === 'idle' && 'border-line bg-surface hover:border-line-strong hover:shadow-card',
                  tone === 'sel' && 'border-accent bg-accent-soft shadow-card ring-1 ring-accent',
                  tone === 'elim' && 'border-line bg-transparent text-ink-3',
                  tone === 'good' && 'border-good bg-good-soft ring-1 ring-good',
                  tone === 'good' && isSel && 'animate-pop',
                  tone === 'missed' && 'border-dashed border-good bg-surface',
                  tone === 'bad' && 'border-bad bg-bad-soft ring-1 ring-bad',
                  tone === 'dim' && 'border-line bg-surface opacity-60',
                )}
              >
                <span
                  className={cx(
                    'mt-px flex size-7 shrink-0 items-center justify-center font-mono text-[13px] font-semibold',
                    multi ? 'rounded-md' : 'rounded-lg',
                    tone === 'sel' ? 'bg-accent text-accent-ink' : tone === 'good' ? 'bg-good text-white' : tone === 'bad' ? 'bg-bad text-white' : tone === 'missed' ? 'border border-good text-good' : 'bg-surface-2 text-ink-2',
                  )}
                >
                  {tone === 'good' ? <Check className="size-4" /> : tone === 'bad' ? <X className="size-4" /> : optionLabel(q, i)}
                </span>
                <span className={cx('min-w-0 flex-1 pt-0.5', isElim && !done && 'line-through decoration-ink-3/70')}>
                  {opt}
                  {tone === 'missed' && <span className="mt-1 block text-[12.5px] font-medium text-good">Também era correta</span>}
                  {dist && (
                    <span className="mt-2 flex items-center gap-2" title={`${dist.pct[i] ?? 0}% dos alunos marcaram esta alternativa`}>
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-3"><span className={cx('block h-full rounded-full', isAns ? 'bg-good' : 'bg-ink-3')} style={{ width: `${dist.pct[i] ?? 0}%` }} /></span>
                      <span className="tabular w-9 text-right text-[12px] font-semibold text-ink-2">{dist.pct[i] ?? 0}%</span>
                    </span>
                  )}
                </span>
              </button>
              {!done && (
                <button
                  type="button"
                  onClick={() => h.onEliminate(i)}
                  aria-pressed={isElim}
                  title={isElim ? 'Restaurar alternativa' : 'Eliminar alternativa'}
                  className={cx(
                    'flex w-11 shrink-0 items-center justify-center rounded-xl transition',
                    isElim ? 'bg-surface-2 text-ink' : 'text-ink-3 opacity-100 hover:bg-surface-2 hover:text-ink sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100',
                  )}
                >
                  <Strikethrough className="size-4" />
                </button>
              )}
            </li>
          );
        })}
      </ol>
      {dist && (
        <p className="mt-2.5 text-[12px] text-ink-3">
          Barras: como {dist.n.toLocaleString('pt-BR')} alunos responderam na primeira tentativa.{' '}
          {(dist.pct[q.answerIndex!] ?? 0) < 50 ? `Só ${dist.pct[q.answerIndex!] ?? 0}% acertaram: é uma questão difícil.` : ''}
        </p>
      )}
    </>
  );
}

/* ---------- Itens V/F ou "marque os corretos" ---------- */

function Statements({ q, answer, h }: { q: Question; answer: SessionAnswer; h: QuestionHandlers }) {
  const done = !!answer.result;
  const check = q.tfStyle === 'check';
  return (
    <>
      <p className="mt-6 -mb-3 text-[13px] font-medium text-accent">{check ? 'Marque os itens corretos.' : 'Julgue cada item como verdadeiro (V) ou falso (F).'}</p>
      <ol className="mt-7 flex flex-col gap-2.5" aria-label="Itens">
        {(q.statements ?? []).map((st, i) => {
          const v = answer.judged?.[i] ?? (check && done ? false : null);
          const truth = q.truth?.[i];
          const right = done && v === truth;
          return (
            <li
              key={i}
              className={cx(
                'flex items-start gap-3 rounded-2xl border px-3.5 py-3 transition sm:items-center sm:px-4 sm:py-3.5',
                !done && 'border-line bg-surface',
                done && (right ? 'border-good/60 bg-good-soft' : 'border-bad/60 bg-bad-soft'),
              )}
            >
              <span className="flex min-w-0 flex-1 gap-2.5 text-[15px] leading-relaxed sm:gap-3 sm:text-[15.5px]">
                <span className="tabular mt-0.5 w-5 shrink-0 font-mono text-[13px] font-semibold text-ink-3">{i + 1}</span>
                <span className="min-w-0">
                  {st}
                  {done && !right && (
                    <span className="mt-1 block text-[12.5px] font-semibold text-bad">
                      {check ? (truth ? 'Este item devia ser marcado.' : 'Este item não devia ser marcado.') : `Gabarito: ${truth ? 'Verdadeiro' : 'Falso'}`}
                    </span>
                  )}
                </span>
              </span>
              {check ? (
                <button
                  type="button"
                  disabled={done}
                  onClick={() => h.onJudge(i, v ? null : true)}
                  aria-pressed={!!v}
                  aria-label={`Marcar item ${i + 1}`}
                  className={cx('flex h-9 shrink-0 items-center gap-2 rounded-xl px-2.5 text-[13px] font-medium transition sm:h-10 sm:px-3', v ? 'bg-accent text-accent-ink' : 'border border-line-strong text-ink-2 hover:text-ink')}
                >
                  {v ? <SquareCheck className="size-4" /> : <Square className="size-4" />}
                  <span className="hidden sm:inline">{v ? 'Marcado' : 'Marcar'}</span>
                </button>
              ) : (
                <div className="flex shrink-0 gap-1 sm:gap-1.5" role="group" aria-label={`Item ${i + 1}`}>
                  {([true, false] as const).map(val => (
                    <button
                      key={String(val)}
                      type="button"
                      disabled={done}
                      onClick={() => h.onJudge(i, v === val ? null : val)}
                      aria-pressed={v === val}
                      className={cx(
                        'h-9 w-9 rounded-lg font-mono text-[14px] font-semibold transition disabled:cursor-default sm:h-10 sm:w-11 sm:rounded-xl',
                        v === val ? (done ? (right ? 'bg-good text-white' : 'bg-bad text-white') : 'bg-accent text-accent-ink') : 'border border-line-strong text-ink-2 hover:text-ink',
                      )}
                    >
                      {val ? 'V' : 'F'}
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

const BANNER = {
  good: { box: 'bg-good-soft text-good', dot: 'bg-good' },
  warn: { box: 'bg-warn-soft text-warn', dot: 'bg-warn' },
  bad: { box: 'bg-bad-soft text-bad', dot: 'bg-bad' },
} as const;

/** Confiança antes de responder: chute, (dúvida = nada marcado) ou certeza. */
function Certeza({ answer, h }: { answer: SessionAnswer; h: QuestionHandlers }) {
  const btn = (ativo: boolean) => cx('h-11 rounded-lg px-3 text-[13px] font-semibold transition sm:h-9', ativo ? 'bg-surface text-ink shadow-card' : 'text-ink-3 hover:text-ink-2');
  if (!h.onSure) {
    return (
      <label className="flex h-12 cursor-pointer items-center gap-2 rounded-xl px-2 text-[14px] text-ink-2 select-none">
        <input type="checkbox" checked={!!answer.guessed} onChange={e => h.onGuessed(e.target.checked)} className="size-4 accent-[var(--accent)]" />
        Estou chutando
      </label>
    );
  }
  return (
    <div className="flex items-center gap-2" role="group" aria-label="Sua confiança na resposta">
      <span className="text-[12.5px] text-ink-3">Confiança</span>
      <div className="flex rounded-xl bg-surface-2 p-1">
        <button type="button" aria-pressed={!!answer.guessed} className={btn(!!answer.guessed)} onClick={() => h.onGuessed(!answer.guessed)}>Chute</button>
        <button type="button" aria-pressed={!answer.guessed && !answer.sure} className={btn(!answer.guessed && !answer.sure)} onClick={() => { if (answer.guessed) h.onGuessed(false); if (answer.sure) h.onSure!(false); }}>Dúvida</button>
        <button type="button" aria-pressed={!!answer.sure} className={btn(!!answer.sure)} onClick={() => h.onSure!(!answer.sure)}>Certeza</button>
      </div>
    </div>
  );
}

function ResultBanner({ q, answer }: { q: Question; answer: SessionAnswer }) {
  const r = answer.result;
  const tone = r === 'correct' ? 'good' : r === 'partial' ? 'warn' : 'bad';
  let text: string;
  if (q.format === 'tf') {
    const { right, total } = tfScore(q, answer);
    const untouched = !answer.judged?.some(v => v !== null && v !== undefined);
    text = untouched ? 'Sem resposta. Veja o gabarito de cada item acima.' : `${right} de ${total} itens certos.`;
  } else if (q.format === 'multi') {
    const letters = (q.answerIndices ?? []).map(i => optionLabel(q, i)).join(', ');
    text = r === 'correct' ? 'Resposta correta.' : r === 'partial' ? `Faltou marcar alguma. Corretas: ${letters}.` : `Incorreta. Corretas: ${letters}.`;
  } else {
    const skipped = answer.selected === undefined;
    const letter = optionLabel(q, q.answerIndex!);
    text = r === 'correct' ? (answer.guessed ? 'Acertou — mas no chute. Ela volta logo para revisão.' : 'Resposta correta.') : skipped ? `Sem resposta. A correta é a ${letter}.` : `Incorreta. A correta é a ${letter}.`;
  }
  const equivoco = r !== 'correct' && !!answer.sure;
  return (
    <div className={cx('animate-rise mt-6 flex items-center gap-3 rounded-2xl px-4 py-3.5', BANNER[tone].box, r === 'correct' && 'animate-glow')} role="status">
      <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-full text-white', BANNER[tone].dot)}>{r === 'correct' ? <Check className="size-4" /> : r === 'partial' ? <Minus className="size-4" /> : <X className="size-4" />}</span>
      <div>
        <p className="text-[15px] font-semibold">{text}</p>
        {equivoco && <p className="mt-0.5 text-[13px] text-ink-2">Você tinha certeza: costuma ser um conceito aprendido errado. Leia o comentário com calma; ela fica em “Errei com certeza” no caderno de erros.</p>}
      </div>
    </div>
  );
}

function OpenAnswer({ q, answer, h, examMode }: { q: Question; answer: SessionAnswer; h: QuestionHandlers; examMode?: boolean }) {
  const done = !!answer.result;
  return (
    <div className="mt-7">
      <label className="mb-2 block text-[13px] font-medium text-ink-2" htmlFor={`ans-${q.id}`}>
        Sua resposta <span className="font-normal text-ink-3">{examMode ? '— a resposta esperada aparece na correção' : '— escreva antes de conferir (opcional)'}</span>
      </label>
      <textarea
        id={`ans-${q.id}`}
        value={answer.text ?? ''}
        onChange={e => h.onText(e.target.value)}
        readOnly={answer.revealed}
        rows={6}
        placeholder="Organize o raciocínio: mecanismo, achados, conclusão…"
        className="w-full resize-y rounded-2xl border border-line bg-surface px-4 py-3 text-[15.5px] leading-relaxed outline-none placeholder:text-ink-3 read-only:bg-surface-2 focus:border-accent"
      />
      {examMode ? null : !answer.revealed ? (
        <div className="mt-4">
          <Button variant="primary" size="lg" icon={<Eye className="size-4" />} onClick={h.onReveal}>
            Ver resposta esperada
          </Button>
        </div>
      ) : !done ? (
        <div className="animate-rise mt-6 rounded-2xl border border-line bg-surface p-4">
          <p className="mb-3 flex items-center gap-2 text-[14px] font-medium">
            <CircleHelp className="size-4 text-ink-3" /> Compare com o gabarito abaixo. Como foi?
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Button variant="danger" onClick={() => h.onSelfGrade('wrong')}>
              Errei
            </Button>
            <Button className="border-transparent! bg-warn-soft! text-warn!" onClick={() => h.onSelfGrade('partial')}>
              Parcial
            </Button>
            <Button variant="good" onClick={() => h.onSelfGrade('correct')}>
              Acertei
            </Button>
          </div>
        </div>
      ) : (
        <div
          className={cx(
            'mt-4 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[14px] font-medium',
            answer.result === 'correct' ? 'bg-good-soft text-good' : answer.result === 'partial' ? 'bg-warn-soft text-warn' : 'bg-bad-soft text-bad',
          )}
        >
          {answer.result === 'correct' ? <Check className="size-4" /> : answer.result === 'partial' ? <EyeOff className="size-4" /> : <X className="size-4" />}
          Você marcou: {answer.result === 'correct' ? 'acertei' : answer.result === 'partial' ? 'parcial' : 'errei'}
        </div>
      )}
    </div>
  );
}
