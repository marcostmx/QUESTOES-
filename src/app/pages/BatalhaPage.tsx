/* Batalha contra o chefe de uma ala: questões da matéria, vida do chefe, corações, combo e itens. */
import { Mascotes } from '../components/Mascote';
import { useEffect, useState } from 'react';
import { ArrowLeft, Coffee, Coins, Crown, Heart, Lightbulb, Shield, Swords, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import { ligarSom, somLigado, somRpg } from '../core/somRpg';
import type { Question, SubjectId } from '../../data/schema';
import { useBank } from '../core/bank';
import { canConfirm, gradeAnswer, type SessionAnswer } from '../core/session';
import { study, useStudy } from '../core/store';
import { CHEFE_SEMANA, CHEFES, escolherQuestoes, inventario, golpe, nivelLiberado, NIVEIS, NIVEL_MASMORRA, NIVEL_SEMANA, novaBatalha, rpg, semanaVencida, useRpg, type Batalha, type Chefe, type NivelChefe, type Vitoria } from '../core/rpg';
import { subjectMeta } from '../subjects';
import { href } from '../router';
import { QuestionView } from '../question/QuestionView';
import { Bar, Button, cx, Loading, toast } from '../ui';
import { BotaoCompartilhar } from '../components/BotaoCompartilhar';

const ROMANO = ['', 'I', 'II', 'III'];

export type ModoBatalha = { tipo: 'chefe'; materia: SubjectId; nivel: number } | { tipo: 'masmorra'; materia: SubjectId; tema: string } | { tipo: 'semana' };

export default function BatalhaPage({ modo }: { modo: ModoBatalha }) {
  const bank = useBank();
  const r = useRpg();
  const materia = modo.tipo === 'semana' ? null : modo.materia;
  const nivel = modo.tipo === 'chefe' ? modo.nivel : modo.tipo === 'semana' ? 3 : 1;
  const meta = materia ? subjectMeta(materia) : { name: 'Todas as alas' };
  const ch: Chefe | undefined = modo.tipo === 'semana' ? CHEFE_SEMANA : modo.tipo === 'masmorra' ? { nome: `Sentinela de ${modo.tema}`, titulo: `Masmorra · ${subjectMeta(modo.materia)?.name ?? ''}`, fala: `Ninguém passa por ${modo.tema} sem saber o essencial.`, derrota: 'O tema é seu. Pode seguir.' } : CHEFES[modo.materia];
  const n: NivelChefe | undefined = modo.tipo === 'semana' ? NIVEL_SEMANA : modo.tipo === 'masmorra' ? NIVEL_MASMORRA : NIVEIS[modo.nivel - 1];
  const rotulo = modo.tipo === 'chefe' ? `nível ${ROMANO[modo.nivel]}` : modo.tipo === 'semana' ? 'chefe da semana' : 'masmorra';
  const [questoes, setQuestoes] = useState<Question[] | null>(null);
  const [b, setB] = useState<Batalha | null>(null);
  const [i, setI] = useState(0);
  const [a, setA] = useState<SessionAnswer>({});
  const [premio, setPremio] = useState<number | null>(null);
  const data = useStudy();
  const [som, setSom] = useState(somLigado);
  const [efeito, setEfeito] = useState<{ k: number; dano: number; critico: boolean; perdeu: boolean } | null>(null);

  useEffect(() => {
    if (!bank.ready || questoes || !n) return;
    const pool = modo.tipo === 'semana' ? bank.all : modo.tipo === 'masmorra' ? (bank.bySubject[modo.materia] ?? []).filter(q => q.topic === modo.tema) : bank.bySubject[modo.materia] ?? [];
    const qs = escolherQuestoes(pool, data.questions, n.questoes);
    setQuestoes(qs);
    setB(novaBatalha(n, qs.length));
    rpg.iniciarBatalha();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank.ready]);

  if (!ch || !n || !meta) return <div className="p-10 text-center">Chefe não encontrado. <a className="text-accent underline" href={href('jornada')}>Voltar</a></div>;
  if (modo.tipo === 'chefe' && !nivelLiberado(r, modo.materia, modo.nivel)) return <div className="p-10 text-center">Vença o nível {ROMANO[nivel - 1]} primeiro. <a className="text-accent underline" href={href('jornada')}>Voltar</a></div>;
  if (!bank.ready || !questoes || !b) return <Loading label="O chefe está chegando…" />;

  const q = questoes[i];
  const patch = (p: Partial<SessionAnswer>) => setA(prev => ({ ...prev, ...p }));
  const total = q?.statements?.length ?? 0;

  const responder = () => {
    if (!q || a.result || !canConfirm(q, a)) return;
    const result = gradeAnswer(q, a);
    study.answer(q.id, result, { selected: q.format === 'mcq' ? a.selected : undefined, guessed: a.guessed, sure: a.sure });
    patch({ result, revealed: true });
    const nb = golpe(b, result);
    setB(nb);
    if (nb.ultimo) {
      setEfeito({ k: Date.now(), ...nb.ultimo });
      if (nb.fim === 'vitoria') somRpg.vitoria();
      else if (nb.fim === 'derrota') somRpg.derrota();
      else if (nb.ultimo.perdeu) somRpg.dano();
      else if (nb.ultimo.critico) somRpg.critico();
      else if (nb.ultimo.dano) somRpg.acerto();
    }
    if (nb.fim === 'vitoria') {
      const v: Vitoria = modo.tipo === 'semana'
        ? { tipo: 'semana', materia: 'todas', nivel: 3, data: Date.now(), acertos: nb.acertos, total: nb.respondidas }
        : modo.tipo === 'masmorra'
          ? { tipo: 'masmorra', materia: modo.materia, tema: modo.tema, nivel: 1, data: Date.now(), acertos: nb.acertos, total: nb.respondidas }
          : { tipo: 'chefe', materia: modo.materia, nivel: modo.nivel, data: Date.now(), acertos: nb.acertos, total: nb.respondidas };
      const primeira = modo.tipo === 'semana' ? !semanaVencida(r)
        : modo.tipo === 'masmorra' ? !r.vitorias.some(x => x.tipo === 'masmorra' && x.materia === modo.materia && x.tema === modo.tema)
          : !r.vitorias.some(x => (x.tipo ?? 'chefe') === 'chefe' && x.materia === modo.materia && x.nivel === modo.nivel);
      setPremio(rpg.vencer(v, n, primeira));
    }
  };
  const proxima = () => {
    setA({});
    setI(x => x + 1);
  };
  const usarDica = () => {
    if (!q || q.format !== 'mcq' || q.answerIndex == null || a.result) return;
    if (!rpg.usar('dica')) return toast('Sem dicas. Compre na farmácia da Jornada.');
    const erradas = (q.options ?? []).map((_, k) => k).filter(k => k !== q.answerIndex && !(a.eliminated ?? []).includes(k));
    const tirar = erradas.sort(() => Math.random() - 0.5).slice(0, 2);
    patch({ eliminated: [...(a.eliminated ?? []), ...tirar], selected: tirar.includes(a.selected ?? -1) ? undefined : a.selected });
    toast('O preceptor riscou duas alternativas.');
  };
  const usarCafe = () => {
    if (b.fim || b.coracoes >= n.coracoes) return toast('Corações já estão cheios.');
    if (!rpg.usar('cafe')) return toast('Sem café. Compre na farmácia da Jornada.');
    setB({ ...b, coracoes: b.coracoes + 1 });
    toast('Café tomado: +1 coração.');
  };

  const u = b.ultimo;
  const inv = inventario(r);
  const fim = b.fim && a.result;

  return (
    <div className="min-h-dvh bg-bg pb-16">
      {efeito?.perdeu && <div key={efeito.k} aria-hidden className="anim-clarao pointer-events-none fixed inset-0 z-50 bg-bad" />}
      {/* arena */}
      <div className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto max-w-[820px] px-4 py-3">
          <div className="mb-2 flex items-center gap-2">
            <a href={href('jornada')} aria-label="Sair da batalha" className="rounded-lg p-1.5 text-ink-2 hover:bg-surface-2"><ArrowLeft className="size-5" /></a>
            <span key={efeito && !efeito.perdeu ? efeito.k : 'chefe'} className={cx('relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-bad-soft text-bad', efeito && !efeito.perdeu && efeito.dano > 0 && 'anim-treme')}>
              <Shield className="size-5" />
              {efeito && efeito.dano > 0 && (
                <span key={efeito.k} className={cx('anim-flutua pointer-events-none absolute -top-2 left-1/2 rounded-md px-1.5 text-[13px] font-bold whitespace-nowrap', efeito.critico ? 'bg-warn text-white' : 'bg-bad text-white')}>
                  {efeito.critico ? 'CRÍTICO ' : ''}−{efeito.dano}
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">{ch.nome} <span className="text-[12px] font-normal text-ink-3">· {rotulo}</span></p>
              <p className="truncate text-[12px] text-ink-3">{meta.name} · questão {Math.min(i + 1, b.total)} de {b.total}</p>
            </div>
            <span className="tabular text-[13px] font-semibold text-bad">{b.vida}/{b.vidaMax}</span>
            <button type="button" aria-label={som ? 'Desligar sons' : 'Ligar sons'} onClick={() => { ligarSom(!som); setSom(!som); }} className="rounded-lg p-1.5 text-ink-2 hover:bg-surface-2">{som ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}</button>
          </div>
          <Bar value={b.vida / b.vidaMax} color="var(--bad)" className="h-3" />
          <div className="mt-2 flex items-center gap-3">
            <span key={efeito?.perdeu ? efeito.k : 'cor'} className={cx('flex gap-0.5', efeito?.perdeu && 'anim-treme')} aria-label={`${b.coracoes} corações`}>
              {Array.from({ length: Math.max(n.coracoes, b.coracoes) }, (_, k) => <Heart key={k} className={cx('size-5', k < b.coracoes ? 'fill-bad text-bad' : 'text-line-strong')} />)}
            </span>
            {b.combo >= 2 && !b.fim && <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2 py-0.5 text-[12px] font-semibold text-warn"><Zap className="size-3.5" />Combo {b.combo}{b.combo % 3 === 2 ? ' · próximo é crítico!' : ''}</span>}
            <span className="ml-auto flex gap-1.5">
              <button type="button" onClick={usarDica} disabled={!!a.result || q?.format !== 'mcq'} title="Dica do preceptor: elimina 2 alternativas" className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2 text-[12.5px] font-semibold disabled:opacity-40"><Lightbulb className="size-4" />{inv.dica}</button>
              <button type="button" onClick={usarCafe} disabled={!!b.fim} title="Café: +1 coração" className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2 text-[12.5px] font-semibold disabled:opacity-40"><Coffee className="size-4" />{inv.cafe}</button>
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[820px] px-4 pt-5">
        {i === 0 && !a.result && <p className="mb-4 rounded-2xl bg-bad-soft px-4 py-3 text-[14px] text-bad"><b>{ch.nome}:</b> “{ch.fala}”</p>}
        {u && a.result && (
          <p className={cx('mb-4 flex items-center gap-2 rounded-2xl px-4 py-3 text-[14.5px] font-semibold', u.perdeu ? 'bg-bad-soft text-bad' : 'bg-good-soft text-good')}>
            {u.perdeu ? <><Heart className="size-5" /> O chefe contra-atacou: −1 coração.</> : u.critico ? <><Zap className="size-5" /> Golpe crítico! −{u.dano} de vida.</> : <><Swords className="size-5" /> Acerto: −{u.dano} de vida.</>}
          </p>
        )}

        {fim ? (
          <div className="rounded-3xl border border-line bg-surface p-6 text-center shadow-card">
            {b.fim === 'vitoria' ? (
              <>
                {nivel === 3 ? <Crown className="mx-auto mb-2 size-12 text-warn" /> : <Trophy className="mx-auto mb-2 size-12 text-warn" />}
                <h1 className="font-display text-[28px] font-semibold">Vitória!</h1>
                <p className="mt-1 text-[14px] text-ink-2"><b>{ch.nome}:</b> “{ch.derrota}”</p>
                <p className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-warn-soft px-3 py-2 text-[15px] font-semibold text-warn"><Coins className="size-4" /> +{premio ?? 0} créditos · +{n.xp} XP</p>
                <div className="mt-3 flex justify-center"><Mascotes humor="comemorando" tamanho={80} /></div>
                <p className="mt-2 text-[13px] text-ink-3">{b.acertos} acertos em {b.respondidas} questões.{modo.tipo === 'chefe' ? (modo.nivel < 3 ? ` O nível ${ROMANO[modo.nivel + 1]} foi liberado.` : ' Ala dominada!') : modo.tipo === 'masmorra' ? ' Tema conquistado!' : ' Plantão da semana vencido!'}</p>
              </>
            ) : (
              <>
                <div className="mb-2 flex justify-center"><Mascotes humor="triste" tamanho={88} /></div>
                <h1 className="font-display text-[28px] font-semibold">Derrota… por enquanto</h1>
                <p className="mt-1 text-[14px] text-ink-2">{b.acertos} acertos em {b.respondidas} questões. As questões erradas foram para o caderno de erros e para os flashcards.</p>
              </>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button variant="primary" to="jornada">Voltar à Jornada</Button>
              <Button to="flashcards">Revisar nos flashcards</Button>
              {b.fim === 'vitoria' && (
                <BotaoCompartilhar texto={`Derrotei ${ch.nome} no Bulha ⚔️`}
                  dados={{ rotulo: ch.titulo ?? 'Jornada do Residente', destaque: `${b.acertos}/${b.respondidas}`, unidade: 'acertos', titulo: `${ch.nome} derrotado!`, subtitulo: `“${ch.derrota}”`, progresso: b.respondidas ? b.acertos / b.respondidas : 0, cor: '#e0b44c' }} />
              )}
            </div>
          </div>
        ) : q ? (
          <>
            <QuestionView
              key={q.id}
              q={q}
              answer={a}
              state={data.questions[q.id]}
              h={{
                onSelect: k => !a.result && patch({ selected: k, eliminated: (a.eliminated ?? []).filter(x => x !== k) }),
                onTogglePick: k => {
                  if (a.result) return;
                  const s = new Set(a.picked ?? []);
                  s.has(k) ? s.delete(k) : s.add(k);
                  patch({ picked: [...s].sort((x, y) => x - y) });
                },
                onJudge: (k, v) => {
                  if (a.result) return;
                  const j = Array.from({ length: total }, (_, x) => a.judged?.[x] ?? null);
                  j[k] = v;
                  patch({ judged: j });
                },
                onEliminate: k => {
                  if (a.result) return;
                  const s = new Set(a.eliminated ?? []);
                  s.has(k) ? s.delete(k) : s.add(k);
                  patch({ eliminated: [...s], selected: a.selected === k ? undefined : a.selected });
                },
                onConfirm: responder,
                onReveal: () => {
                  if (a.result) return;
                  patch({ selected: undefined });
                  const result = 'wrong' as const;
                  study.answer(q.id, result, {});
                  setA(prev => ({ ...prev, result, revealed: true }));
                  const nb = golpe(b, result);
                  setB(nb);
                  setEfeito({ k: Date.now(), dano: 0, critico: false, perdeu: true });
                  if (nb.fim === 'derrota') somRpg.derrota();
                  else somRpg.dano();
                },
                onSelfGrade: () => {},
                onText: () => {},
                onGuessed: g => patch(g ? { guessed: g, sure: false } : { guessed: g }),
                onSure: v => patch(v ? { sure: v, guessed: false } : { sure: v }),
              }}
            />
            {a.result && !b.fim && (
              <div className="sticky bottom-4 mt-6 flex justify-end">
                <Button variant="primary" size="lg" icon={<Swords className="size-4" />} onClick={proxima}>Próximo ataque</Button>
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
