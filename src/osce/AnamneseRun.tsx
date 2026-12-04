/* Estação de anamnese dirigida: entrevista por perguntas, raciocínio no fim e correção item a item. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, MessageCircle, Mic, MicOff, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { storage } from '../app/core/store';
import { useEscuta } from './MicEstacao';
import { href } from '../app/router';
import { obter } from '../app/core/conteudo';
import { Badge, Button, cx, Ring } from '../app/ui';
import { ReportarErro } from '../app/components/ReportarErro';
import { bancoDoCaso, CATEGORIAS, corrigirAnamnese, perguntaDoCaso, perguntasDaFala, nomeBloco, responder, type Bloco, type CasoAnamnese, type Categoria, type Correcao, type Escolha } from './anamnese';
import { osceHistory } from './history';
import { voz } from './voz';

const n = (v: number) => v.toLocaleString('pt-BR');
type Fase = 'porta' | 'entrevista' | 'raciocinio' | 'resultado';
interface Fala { quem: 'eu' | 'paciente'; texto: string }

export default function AnamneseRun({ id }: { id: string }) {
  const [caso, setCaso] = useState<CasoAnamnese | null>(null);
  const [erro, setErro] = useState(false);
  useEffect(() => {
    obter<CasoAnamnese>(`/api/conteudo/anamnese/${encodeURIComponent(id)}`).then(setCaso, () => setErro(true));
  }, [id]);
  if (!caso) return <div className="flex min-h-dvh items-center justify-center p-8 text-center text-ink-2">{erro ? <span>Não foi possível abrir o caso. <a className="text-accent underline" href={href('osce')}>Voltar</a></span> : 'Chamando o paciente…'}</div>;
  return <Run key={caso.id} c={caso} />;
}

function Run({ c }: { c: CasoAnamnese }) {
  const [fase, setFase] = useState<Fase>('porta');
  const [prova, setProva] = useState(true);
  const [feitas, setFeitas] = useState<string[]>([]);
  const [falas, setFalas] = useState<Fala[]>([]);
  const banco = useMemo(() => bancoDoCaso(c), [c]);
  const tipoEstacao = c.categorias ? 'Comunicação' : 'Anamnese dirigida';
  const permitidas = useMemo(() => new Set(banco.map(p => p.id)), [banco]);
  const cats = useMemo(() => (c.categorias ?? CATEGORIAS).filter(k => banco.some(p => p.cat === k)), [c, banco]);
  const [cat, setCat] = useState<Categoria>('Comunicação');
  const [inicio, setInicio] = useState(0);
  const [agora, setAgora] = useState(Date.now());
  const [som, setSom] = useState(voz.ligada);
  const [marcas, setMarcas] = useState<{ hipotese: number[]; diferenciais: number[]; conduta: number[] }>({ hipotese: [], diferenciais: [], conduta: [] });
  const [res, setRes] = useState<Correcao | null>(null);
  const fim = useRef<HTMLDivElement>(null);

  const resta = prova && fase === 'entrevista' ? Math.ceil(c.minutos * 60 - (agora - inicio) / 1000) : null;
  useEffect(() => {
    if (fase !== 'entrevista') return;
    const t = setInterval(() => setAgora(Date.now()), 500);
    return () => clearInterval(t);
  }, [fase]);
  useEffect(() => {
    if (resta != null && resta <= 0) setFase('raciocinio');
  }, [resta]);
  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [falas.length]);
  useEffect(() => () => voz.parar(), []);
  useEffect(() => {
    if (fase === 'entrevista') voz.preparar(banco.filter(p => p.cat === 'Comunicação' || p.cat === 'Queixa e história').map(p => responder(c, p.id)).slice(0, 10), c.paciente.sexo, c.paciente.idade, c.id);
  }, [fase, banco, c]);

  // entrevista falada: o que o aluno diz vira pergunta ao paciente
  const [falaOn, setFalaOnState] = useState<boolean>(() => storage.read<boolean>('pr.v2.osce.fala') ?? true);
  const setFalaOn = (v: boolean) => {
    setFalaOnState(v);
    storage.write('pr.v2.osce.fala', v);
  };
  const [aviso, setAviso] = useState('');
  const feitasRef = useRef(feitas);
  feitasRef.current = feitas;
  const escuta = useEscuta({
    ativo: fase === 'entrevista',
    ligado: falaOn,
    setLigado: setFalaOn,
    onFinal: texto => {
      const ids = perguntasDaFala(texto, feitasRef.current, c.extras, permitidas);
      if (!ids.length) {
        const repetida = perguntasDaFala(texto, [], c.extras, permitidas).length > 0;
        setAviso(repetida ? `“${texto}” — você já fez essa pergunta.` : `“${texto}” — não reconheci a pergunta. Tente de outro jeito ou toque numa da lista.`);
        return;
      }
      setAviso('');
      ids.forEach(perguntar);
    },
  });

  const perguntar = (pid: string) => {
    if (feitas.includes(pid)) return;
    const r = responder(c, pid);
    setFeitas(f => [...f, pid]);
    setFalas(f => [...f, { quem: 'eu', texto: perguntaDoCaso(c, pid)?.texto ?? '' }, { quem: 'paciente', texto: r }]);
    voz.falar(r, c.paciente.sexo, c.paciente.idade, c.id);
  };
  const corrigir = () => {
    const r = corrigirAnamnese(c, feitas, marcas);
    setRes(r);
    setFase('resultado');
    osceHistory.save({ key: `anam-${c.id}-${inicio}`, id: c.id, date: Date.now(), nota: r.nota, pendentes: 0, modo: prova ? 'prova' : 'treino', comp: r.comp });
  };
  const refazer = () => {
    setFeitas([]);
    setFalas([]);
    setMarcas({ hipotese: [], diferenciais: [], conduta: [] });
    setRes(null);
    setFase('porta');
  };

  if (fase === 'porta') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-bg p-4">
        <div className="w-full max-w-lg rounded-3xl border border-line bg-surface p-6 shadow-pop">
          <a href={href('osce')} className="mb-4 inline-flex items-center gap-1 text-[13px] font-semibold text-ink-2"><ArrowLeft className="size-4" /> Simulador OSCE</a>
          <p className="text-[12px] font-semibold tracking-wide text-accent uppercase">{tipoEstacao} · {c.titulo}</p>
          <h1 className="mt-1 font-display text-[26px] font-semibold">{c.paciente.nome}, {c.paciente.idade} anos</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-2">{c.porta}</p>
          <div role="radiogroup" className="mt-5 grid grid-cols-2 gap-2">
            {([[true, 'Prova', `${c.minutos} min, sem dicas`], [false, 'Treino', 'Sem limite de tempo']] as const).map(([v, nome, d]) => (
              <button key={nome} type="button" role="radio" aria-checked={prova === v} onClick={() => setProva(v)}
                className={cx('rounded-xl border p-3 text-left', prova === v ? 'border-accent bg-accent-soft' : 'border-line')}>
                <span className={cx('block text-[15px] font-semibold', prova === v && 'text-accent')}>{nome}</span>
                <span className="block text-[12.5px] text-ink-2">{d}</span>
              </button>
            ))}
          </div>
          <Button variant="primary" size="lg" className="mt-5 w-full" onClick={() => { setInicio(Date.now()); setAgora(Date.now()); setFase('entrevista'); }}>Entrar e começar</Button>
          <p className="mt-3 text-center text-[12px] text-ink-3">Faça a entrevista falando, como na prova: o microfone liga ao entrar e o paciente responde. Também dá para tocar nas perguntas. A ordem conta: apresente-se e comece com uma pergunta aberta.</p>
        </div>
      </div>
    );
  }

  if (fase === 'entrevista') {
    const lista = banco.filter(p => p.cat === cat);
    return (
      <div className="fixed inset-0 flex flex-col bg-bg">
        <header className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] text-ink-3">{tipoEstacao} · {c.titulo}</p>
            <p className="truncate text-[15px] font-semibold">{c.paciente.nome}, {c.paciente.idade} anos</p>
          </div>
          {resta != null && <span className={cx('tabular rounded-xl px-3 py-1.5 font-mono text-[18px] font-semibold', resta <= 60 ? 'bg-bad text-white' : 'bg-surface-2')}>{Math.floor(Math.max(0, resta) / 60)}:{String(Math.max(0, resta) % 60).padStart(2, '0')}</span>}
          {voz.suportada() && <button type="button" aria-label={som ? 'Desligar a voz' : 'Ligar a voz'} onClick={() => setSom(voz.alternar())} className="rounded-lg p-2 text-ink-2 hover:bg-surface-2">{som ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}</button>}
          <Button size="sm" variant="primary" onClick={() => setFase('raciocinio')}>Encerrar</Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <div className="mx-auto flex max-w-2xl flex-col gap-2">
            {!falas.length && <p className="py-8 text-center text-[14px] text-ink-3"><MessageCircle className="mx-auto mb-2 size-6" />O paciente está esperando. Escolha a primeira pergunta abaixo.</p>}
            {falas.map((f, i) => (
              <div key={i} className={cx('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[14.5px] leading-snug', f.quem === 'eu' ? 'self-end bg-accent text-accent-ink' : 'self-start bg-surface shadow-card')}>
                {f.quem === 'paciente' && <span className="mb-0.5 block text-[11px] font-semibold text-ink-3">{c.paciente.nome}</span>}
                {f.texto}
              </div>
            ))}
            <div ref={fim} />
          </div>
        </div>
        <div className="border-t border-line bg-surface">
          <div className="mx-auto max-w-2xl">
            {escuta.suportado && (
              <div className="flex items-center gap-2.5 px-3 pt-2.5">
                <button type="button" onClick={() => setFalaOn(!falaOn)} aria-pressed={falaOn} aria-label={falaOn ? 'Pausar o microfone' : 'Ligar o microfone'}
                  className={cx('relative flex size-11 shrink-0 items-center justify-center rounded-full transition active:scale-95', falaOn ? 'bg-bad text-white' : 'bg-surface-2 text-ink')}>
                  {falaOn && <span className="absolute inset-0 animate-ping rounded-full bg-bad/30" />}
                  {falaOn ? <Mic className="relative size-5" /> : <MicOff className="size-5" />}
                </button>
                <p className={cx('min-w-0 flex-1 text-[13px]', escuta.erro ? 'text-bad' : escuta.parcial ? 'text-ink-2 italic' : aviso ? 'text-warn' : 'text-ink-3')}>
                  {escuta.erro || (escuta.parcial ? `${escuta.parcial}…` : aviso || (falaOn ? 'Pergunte em voz alta, como na prova. Ou toque numa pergunta.' : 'Microfone pausado. Toque nas perguntas ou ligue o microfone.'))}
                </p>
              </div>
            )}
            <div className="flex gap-1.5 overflow-x-auto px-3 pt-2.5 pb-1.5">
              {cats.map(k => (
                <button key={k} type="button" onClick={() => setCat(k)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold', cat === k ? 'bg-ink text-bg' : 'bg-surface-2 text-ink-2')}>{k}</button>
              ))}
            </div>
            <div className="grid max-h-[38vh] gap-1.5 overflow-y-auto px-3 pt-1 pb-3 sm:grid-cols-2">
              {lista.map(p => {
                const ja = feitas.includes(p.id);
                return (
                  <button key={p.id} type="button" disabled={ja} onClick={() => perguntar(p.id)}
                    className={cx('flex items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-[13.5px] transition', ja ? 'border-line bg-surface-2/60 text-ink-3' : 'border-line hover:border-accent active:scale-[0.99]')}>
                    {ja && <Check className="mt-0.5 size-3.5 shrink-0 text-good" />}
                    <span>{p.texto}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (fase === 'raciocinio') {
    const pronto = marcas.hipotese.length > 0 && marcas.conduta.length > 0;
    return (
      <div className="min-h-dvh bg-bg px-4 py-6">
        <div className="mx-auto max-w-2xl">
          <p className="text-[12px] font-semibold tracking-wide text-accent uppercase">Raciocínio clínico</p>
          <h1 className="mb-4 font-display text-[24px] font-semibold">O que você pensa do caso de {c.paciente.nome}?</h1>
          <EscolhaView e={c.hipotese} multipla={false} marcadas={marcas.hipotese} set={v => setMarcas(m => ({ ...m, hipotese: v }))} />
          <EscolhaView e={c.diferenciais} multipla marcadas={marcas.diferenciais} set={v => setMarcas(m => ({ ...m, diferenciais: v }))} />
          <EscolhaView e={c.conduta} multipla={false} marcadas={marcas.conduta} set={v => setMarcas(m => ({ ...m, conduta: v }))} />
          <Button variant="primary" size="lg" className="w-full" disabled={!pronto} onClick={corrigir}>Ver a correção</Button>
        </div>
      </div>
    );
  }

  // resultado
  const r = res!;
  const blocos = [...new Set(r.itens.map(i => i.bloco))] as Bloco[];
  return (
    <div className="min-h-dvh bg-bg px-4 py-6">
      <div className="mx-auto max-w-2xl">
        <div className="mb-5 flex items-center gap-4">
          <Ring value={r.nota / 100} size={72} stroke={6} color={r.nota >= 70 ? 'var(--good)' : 'var(--warn)'}><span className="text-[18px] font-semibold">{r.nota}</span></Ring>
          <div>
            <p className="text-[12px] font-semibold tracking-wide text-accent uppercase">{tipoEstacao} · {c.titulo}</p>
            <h1 className="font-display text-[24px] font-semibold">Nota {r.nota}%</h1>
            <p className="text-[13px] text-ink-3">{[`${feitas.length} perguntas`, ...(['comunicacao', 'anamnese', 'raciocinio'] as const).filter(k => r.comp[k] != null).map(k => `${k === 'comunicacao' ? 'comunicação' : k === 'raciocinio' ? 'raciocínio' : 'anamnese'} ${r.comp[k]}%`)].join(' · ')}</p>
          </div>
        </div>
        <div className="mb-5 flex flex-wrap gap-2">
          <Button variant="primary" icon={<RotateCcw className="size-4" />} onClick={refazer}>Refazer</Button>
          <Button to="osce">Voltar ao OSCE</Button>
          <ReportarErro tipo="anamnese" alvo={c.id} className="h-10" />
        </div>
        {blocos.map(b => (
          <section key={b} className="mb-4 overflow-hidden rounded-2xl border border-line bg-surface">
            <p className="bg-surface-2 px-4 py-2 text-[13px] font-semibold">{nomeBloco(b)}</p>
            {r.itens.filter(i => i.bloco === b).map((i, k) => (
              <div key={k} className="flex items-start gap-2.5 border-t border-line px-4 py-2.5 text-[14px]">
                {i.feito ? <Check className="mt-0.5 size-4 shrink-0 text-good" /> : <X className="mt-0.5 size-4 shrink-0 text-bad" />}
                <span className="min-w-0 flex-1">{i.texto}{i.detalhe && <span className="block text-[12px] text-ink-3">{i.detalhe}</span>}</span>
                <span className="tabular shrink-0 text-[12px] text-ink-3">{n(i.feito ? i.pts : 0)}/{n(i.pts)}</span>
              </div>
            ))}
          </section>
        ))}
        {r.escolhas.map(x => (
          <section key={x.titulo} className="mb-4 rounded-2xl border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[14px] font-semibold">{x.titulo}</p>
              <Badge tone={x.obtido === x.pts ? 'good' : x.obtido > 0 ? 'warn' : 'bad'}>{n(x.obtido)}/{n(x.pts)}</Badge>
            </div>
            <ul className="mb-2 space-y-1 text-[13.5px]">
              {x.e.opcoes.map((o, k) => {
                const certa = x.e.certas.includes(k), marcada = x.marcadas.includes(k);
                return (
                  <li key={k} className={cx('flex gap-2', certa ? 'font-semibold text-good' : marcada ? 'text-bad line-through' : 'text-ink-3')}>
                    {certa ? <Check className="mt-0.5 size-3.5 shrink-0" /> : marcada ? <X className="mt-0.5 size-3.5 shrink-0" /> : <span className="w-3.5 shrink-0" />}{o}
                  </li>
                );
              })}
            </ul>
            <p className="text-[13px] text-ink-2">{x.e.explicacao}</p>
          </section>
        ))}
        <div className="mb-8 rounded-2xl bg-accent-soft p-4 text-[13.5px]"><b>Ponto-chave:</b> {c.pontoChave}</div>
      </div>
    </div>
  );
}

function EscolhaView({ e, multipla, marcadas, set }: { e: Escolha; multipla: boolean; marcadas: number[]; set: (v: number[]) => void }) {
  // ordem embaralhada a cada tentativa (no arquivo a resposta certa costuma vir primeiro)
  const ordem = useMemo(() => {
    const o = e.opcoes.map((_, i) => i);
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  }, [e]);
  return (
    <fieldset className="mb-5">
      <legend className="mb-2 text-[15px] font-semibold">{e.pergunta}</legend>
      <div className="grid gap-1.5">
        {ordem.map(k => {
          const on = marcadas.includes(k);
          return (
            <button key={k} type="button" role={multipla ? 'checkbox' : 'radio'} aria-checked={on}
              onClick={() => set(multipla ? (on ? marcadas.filter(x => x !== k) : [...marcadas, k]) : [k])}
              className={cx('flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-[14px] transition', on ? 'border-accent bg-accent-soft font-semibold' : 'border-line bg-surface hover:border-line-strong')}>
              <span className={cx('flex size-5 shrink-0 items-center justify-center border-2', multipla ? 'rounded-md' : 'rounded-full', on ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong')}>{on && <Check className="size-3" />}</span>
              {e.opcoes[k]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
