/* Anatomia 3D: o corpo inteiro em camadas (BodyParts3D), com busca, sistemas de estudo e quiz. Tela cheia. */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Crosshair, EyeOff, Info, RotateCcw, Scissors, Search, Target, Trophy, X } from 'lucide-react';
import {
  acertou,
  alternativas,
  buscar,
  itensQuiz,
  CAMADAS,
  CAMADAS_DO_SISTEMA,
  CORPO,
  CREDITO,
  sistemasDe,
  SISTEMAS,
  sortear,
  termoDeBusca,
  type Achado,
  type CamadaId,
  type ItemQuiz,
  type Peca,
  type Sexo,
  type SistemaId,
} from '../../anatomia/catalogo';
import { E, Visor, type Alvo, type Estado } from '../../anatomia/visor';
import { anatomiaHistory } from '../../anatomia/historico';
import { desafios, FASES, liberada, montarRodada, opcoesDaFase, PERGUNTAS, resolverFase, type Fase, type ItemDesafio } from '../../anatomia/desafios';
import { CartaoDesafio, ResultadoDesafio, SeletorFases } from '../components/DesafioAnatomia';
import { XP } from '../core/career';
import { href, useRoute } from '../router';
import { cx, Dialog, toast } from '../ui';

const chave = (a: Alvo) => `${a.camada}:${a.indice}`;
const mb = (b: number) => (b / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB';

type Quiz =
  | { modo: 'onde'; item: ItemQuiz; resposta?: Alvo; certo?: boolean; acertos: number; total: number; recentes: string[]; inicio: number }
  | { modo: 'qual'; item: ItemQuiz; opcoes: string[]; resposta?: string; acertos: number; total: number; recentes: string[]; inicio: number };

/** Rodada do desafio "aponte a estrutura" */
interface Jogo {
  fase: Fase;
  itens: ItemDesafio[];
  /** peças das estruturas da fase (no palco 'itens', só elas ficam opacas) */
  palco: Set<string>;
  /** o que a câmera enquadra nas perguntas "onde fica?" */
  quadro: Alvo[];
  rodada: ItemDesafio[];
  i: number;
  modo?: 'onde' | 'qual';
  opcoes: string[];
  removidas: string[];
  dica: boolean;
  resposta?: { certo: boolean; nome: string; tocado?: Alvo };
  pontos: number;
  erros: { item: ItemDesafio; resposta: string }[];
  inicio: number;
  fim?: { nota: number; recorde: boolean; liberou?: Fase };
}

/** peças da estrutura que a câmera deve mostrar (só as do lado enquadrado, quando a fase escolhe um lado) */
function doQuadro(fase: Fase, alvos: Alvo[]): Alvo[] {
  if (!fase.enquadrar) return alvos;
  const f = alvos.filter(a => fase.enquadrar!.includes(CORPO.M.find(c => c.id === a.camada)?.partes[a.indice]?.g ?? ''));
  return f.length ? f : alvos;
}

export default function AnatomiaPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const visor = useRef<Visor | null>(null);
  const [sexo, setSexo] = useState<Sexo>('M');
  const [ligadas, setLigadas] = useState<Set<CamadaId>>(() => new Set(['esqueleto', 'orgaos']));
  const [progresso, setProgresso] = useState<Partial<Record<string, number>>>({});
  const [prontas, setProntas] = useState<Set<string>>(new Set());
  const [sistema, setSistema] = useState<SistemaId | null>(null);
  const [ocultas, setOcultas] = useState<Set<string>>(new Set());
  const [isolada, setIsolada] = useState<Set<string> | null>(null);
  /** Vindo de uma questão ("Ver no 3D"): o que está sendo mostrado. */
  const [mostrando, setMostrando] = useState<string | null>(null);
  const route = useRoute();
  const [sel, setSel] = useState<Alvo | null>(null);
  const [termo, setTermo] = useState('');
  const [corte, setCorte] = useState<number | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [creditos, setCreditos] = useState(false);
  const [painel, setPainel] = useState(true);
  const [erro3d, setErro3d] = useState<string | null>(null);
  const [jogo, setJogo] = useState<Jogo | null>(null);
  const [fasesAbertas, setFasesAbertas] = useState(false);

  const camadas = CORPO[sexo];
  const ligadasRef = useRef(ligadas);
  ligadasRef.current = ligadas;
  const cartaoQuiz = useRef<HTMLDivElement>(null);
  const defDe = useCallback((id: CamadaId) => camadas.find(c => c.id === id), [camadas]);
  const peca = useCallback((a: Alvo): Peca | undefined => defDe(a.camada)?.partes[a.indice], [defDe]);
  if (import.meta.env.DEV) Object.assign(window, { __nome: (a: Alvo) => peca(a)?.pt });

  // sistemas de cada peça, por camada (do sexo atual)
  const sistemasPorCamada = useMemo(() => {
    const m = new Map<CamadaId, SistemaId[][]>();
    for (const c of camadas) m.set(c.id, c.partes.map(p => sistemasDe(p, c.id)));
    return m;
  }, [camadas]);

  // ——— visor ———
  const quizRef = useRef(quiz);
  quizRef.current = quiz;
  const jogoRef = useRef(jogo);
  jogoRef.current = jogo;
  const aoSelecionar = useRef<(a: Alvo | null) => void>(() => {});
  useEffect(() => {
    if (!canvas.current) return;
    try {
      visor.current = new Visor(canvas.current, { onSelecao: a => aoSelecionar.current(a) });
      if (import.meta.env.DEV) Object.assign(canvas.current, { __visor: visor.current });
    } catch {
      setErro3d('Seu aparelho ou navegador não conseguiu abrir o 3D (WebGL 2).');
    }
    return () => {
      visor.current?.destruir();
      visor.current = null;
    };
  }, []);

  // carrega e mostra as camadas ligadas
  useEffect(() => {
    const v = visor.current;
    if (!v) return;
    v.trocarSexo(sexo);
    for (const c of camadas) {
      const k = sexo + ':' + c.id;
      if (!ligadas.has(c.id)) {
        v.mostrar(c.id, false);
        continue;
      }
      if (v.carregada(c.id, sexo)) {
        v.mostrar(c.id, true);
        continue;
      }
      setProgresso(p => ({ ...p, [k]: p[k] ?? 0 }));
      v.carregar(c, sexo, f => visor.current === v && setProgresso(p => ({ ...p, [k]: f })))
        .then(() => {
          if (visor.current !== v) return;
          v.mostrar(c.id, ligadasRef.current.has(c.id));
          setProntas(s => new Set(s).add(k));
          setProgresso(p => ({ ...p, [k]: undefined }));
        })
        .catch(() => {
          if (visor.current !== v) return;
          toast(`Não foi possível baixar a camada ${c.nome}. Confira a internet.`);
          setProgresso(p => ({ ...p, [k]: undefined }));
          setLigadas(s => {
            const n = new Set(s);
            n.delete(c.id);
            return n;
          });
        });
    }
  }, [ligadas, sexo, camadas]);

  // estado de cada peça
  useEffect(() => {
    const v = visor.current;
    if (!v) return;
    if (jogo) {
      const { fase } = jogo;
      const item = jogo.rodada[jogo.i];
      const marcas = new Map<string, Estado>();
      if (!jogo.fim && item && jogo.modo === 'qual')
        for (const a of item.alvos) marcas.set(chave(a), jogo.resposta ? (jogo.resposta.certo ? E.certo : E.errado) : E.selecionado);
      if (!jogo.fim && item && jogo.modo === 'onde' && jogo.resposta) {
        for (const a of item.alvos) marcas.set(chave(a), E.certo);
        if (jogo.resposta.tocado) marcas.set(chave(jogo.resposta.tocado), jogo.resposta.certo ? E.certo : E.errado);
      }
      const qual = !jogo.fim && jogo.modo === 'qual';
      v.aplicar((camada, i) => {
        const k = camada + ':' + i;
        const m = marcas.get(k);
        if (m !== undefined) return m;
        if (camada === 'pele') return E.oculto;
        const naFase = fase.camadas.includes(camada);
        if (!naFase && !fase.contexto?.includes(camada)) return E.oculto;
        if (qual || !naFase) return E.fantasma;
        // vasos e nervos fora da fase somem (em contorno, viram um emaranhado); órgãos e ossos ficam de referência
        if (fase.palco === 'itens' && !jogo.palco.has(k)) return camada === 'vasos' || camada === 'nervos' ? E.oculto : E.fantasma;
        return E.normal;
      });
      return;
    }
    const marcas = new Map<string, Estado>();
    if (quiz?.modo === 'onde' && quiz.resposta) {
      for (const a of quiz.item.alvos) marcas.set(chave(a), E.certo);
      if (!quiz.certo) marcas.set(chave(quiz.resposta), E.errado);
      else marcas.set(chave(quiz.resposta), E.certo);
    }
    const qual = quiz?.modo === 'qual';
    if (qual) for (const a of quiz.item.alvos) marcas.set(chave(a), quiz.resposta ? (quiz.resposta === quiz.item.rotulo ? E.certo : E.errado) : E.selecionado);
    v.aplicar((camada, i, translucida) => {
      const k = camada + ':' + i;
      const m = marcas.get(k);
      if (m !== undefined) return m;
      if (ocultas.has(k)) return E.oculto;
      if (qual) return camada === 'pele' ? E.oculto : E.fantasma;
      if (isolada) return isolada.has(k) ? (sel && chave(sel) === k ? E.selecionado : E.normal) : camada === 'pele' ? E.oculto : E.fantasma;
      if (translucida) return E.fantasma;
      if (sistema && !sistemasPorCamada.get(camada)?.[i]?.includes(sistema)) return E.fantasma;
      if (sel && chave(sel) === k) return E.selecionado;
      return E.normal;
    });
  }, [prontas, ocultas, isolada, sel, sistema, sistemasPorCamada, quiz, sexo, jogo]);

  // desafio: com as camadas prontas e o palco aplicado (efeito acima), decide como perguntar
  const prontoJogo = !!jogo && sexo === 'M' && [...jogo.fase.camadas, ...(jogo.fase.contexto ?? [])].every(c => prontas.has('M:' + c));
  useEffect(() => {
    const v = visor.current;
    if (!v || !jogo || jogo.fim || jogo.modo || !prontoJogo) return;
    const item = jogo.rodada[jogo.i];
    // "onde fica?" só se dá para ver a estrutura de algum lado; senão, "qual é?" com ela destacada
    const podeOnde = item.alvos.slice(0, 8).some(a => v.alcancavel(a));
    const modo = podeOnde && (jogo.i === 0 || Math.random() < 0.6) ? 'onde' : 'qual';
    setJogo({ ...jogo, modo, opcoes: modo === 'qual' ? opcoesDaFase(item, jogo.itens) : [] });
    if (modo === 'onde') v.focarVarios(jogo.quadro);
    else v.focarVarios(doQuadro(jogo.fase, item.alvos));
  }, [jogo, prontoJogo]);

  // corte
  useEffect(() => visor.current?.cortar(corte), [corte]);

  // "Ver no 3D" (vindo de uma questão): ?n=nomes exatos|…&g=grupos,…&s=F&r=rótulo
  const link = route.query.toString();
  useEffect(() => {
    const q = new URLSearchParams(link);
    const nomes = q.get('n')?.split('|').filter(Boolean) ?? [];
    const grupos = q.get('g')?.split(',').filter(Boolean) ?? [];
    if (!nomes.length && !grupos.length) return;
    const sx: Sexo = q.get('s') === 'F' ? 'F' : 'M';
    const alvos: Achado[] = [];
    for (const c of CORPO[sx])
      c.partes.forEach((p, i) => {
        if (nomes.includes(p.pt) || (grupos.includes(p.g) && !p.pt.startsWith('Gengiva'))) alvos.push({ camada: c.id, indice: i, peca: p });
      });
    if (!alvos.length) return;
    setSexo(sx);
    setQuiz(null);
    setSistema(null);
    setOcultas(new Set());
    setLigadas(new Set<CamadaId>(['esqueleto', ...alvos.map(a => a.camada)]));
    setIsolada(new Set(alvos.map(chave)));
    setSel(alvos.length === 1 ? alvos[0] : null);
    setMostrando(q.get('r') ?? alvos[0].peca.pt);
    let n = 80;
    const tentar = () => {
      const v = visor.current;
      if (v && alvos.every(a => v.carregada(a.camada, sx))) v.focarVarios(alvos);
      else if (n-- > 0) setTimeout(tentar, 300);
    };
    tentar();
  }, [link]);

  // o cartão do quiz cobre o topo da cena: desce o centro da vista
  const cartaoNoTopo = !!quiz || (!!jogo && !jogo.fim);
  useLayoutEffect(() => {
    visor.current?.folgaTopo(cartaoNoTopo && cartaoQuiz.current ? cartaoQuiz.current.offsetHeight + 16 : 0);
  }, [cartaoNoTopo, jogo?.modo, jogo?.resposta]);

  // ——— quiz ———
  const candidatas = useCallback(() => {
    const v = visor.current;
    if (!v) return [];
    const out: (Achado & { raio: number })[] = [];
    for (const c of camadas) {
      if (c.id === 'pele' || !ligadas.has(c.id) || !v.carregada(c.id)) continue;
      c.partes.forEach((p, i) => {
        const k = c.id + ':' + i;
        if (ocultas.has(k)) return;
        if (sistema && !sistemasPorCamada.get(c.id)?.[i]?.includes(sistema)) return;
        const raio = v.raio({ camada: c.id, indice: i });
        if (raio < 0.015) return;
        out.push({ camada: c.id, indice: i, peca: p, raio });
      });
    }
    return out;
  }, [camadas, ligadas, ocultas, sistema, sistemasPorCamada]);

  const novaPergunta = useCallback(
    (modo: 'onde' | 'qual', anterior?: Quiz) => {
      const itens = itensQuiz(candidatas());
      let item = sortear(itens, anterior?.recentes ?? []);
      // "onde fica": só estruturas que dá para ver de algum lado (sem esconder outras)
      if (modo === 'onde' && item) {
        const recentes = [...(anterior?.recentes ?? [])];
        const ve = (it: ItemQuiz) => it.alvos.slice(0, 6).some(a => visor.current?.alcancavel(a));
        for (let t = 0; t < 25 && item && !ve(item); t++) {
          recentes.push(item.id);
          item = sortear(itens, recentes);
        }
      }
      if (!item) {
        toast('Ligue uma camada (e espere carregar) para começar o quiz.');
        setQuiz(null);
        return;
      }
      const base = { acertos: anterior?.acertos ?? 0, total: anterior?.total ?? 0, recentes: [item.id, ...(anterior?.recentes ?? [])].slice(0, 15), inicio: anterior?.inicio ?? Date.now() };
      setSel(null);
      setIsolada(null);
      if (modo === 'onde') {
        setQuiz({ modo, item, ...base });
        visor.current?.enquadrarCorpo();
      } else {
        setQuiz({ modo, item, opcoes: alternativas(item, itens), ...base });
        visor.current?.focarVarios(item.alvos);
      }
    },
    [candidatas],
  );

  aoSelecionar.current = a => {
    const j = jogoRef.current;
    if (j) {
      // só valem peças das camadas da fase (as outras estão escondidas ou em contorno)
      if (j.modo === 'onde' && !j.resposta && !j.fim && a && j.fase.camadas.includes(a.camada)) {
        const item = j.rodada[j.i];
        responderJogo(j, item.alvos.some(x => x.camada === a.camada && x.indice === a.indice), peca(a)?.pt ?? '', a);
      }
      return;
    }
    const q = quizRef.current;
    if (q?.modo === 'onde') {
      if (q.resposta || !a) return;
      const certo = acertou(q.item, a, peca(a)?.pt ?? '');
      anatomiaHistory.registrar(q.inicio, certo);
      setQuiz({ ...q, resposta: a, certo, acertos: q.acertos + (certo ? 1 : 0), total: q.total + 1 });
      if (!certo) visor.current?.focarVarios(q.item.alvos);
      return;
    }
    if (q) return;
    setSel(a);
  };

  const responderQual = (rotulo: string) => {
    if (quiz?.modo !== 'qual' || quiz.resposta) return;
    anatomiaHistory.registrar(quiz.inicio, rotulo === quiz.item.rotulo);
    setQuiz({ ...quiz, resposta: rotulo, acertos: quiz.acertos + (rotulo === quiz.item.rotulo ? 1 : 0), total: quiz.total + 1 });
  };

  // ——— desafio ———
  const comecarFase = (fase: Fase) => {
    const itens = resolverFase(fase, CORPO.M);
    setFasesAbertas(false);
    setQuiz(null);
    setSexo('M');
    setSel(null);
    setIsolada(null);
    setOcultas(new Set());
    setSistema(null);
    setCorte(null);
    setMostrando(null);
    setTermo('');
    setLigadas(new Set<CamadaId>([...fase.camadas, ...(fase.contexto ?? [])]));
    const todos = itens.flatMap(i => i.alvos);
    setJogo({
      fase, itens, palco: new Set(todos.map(chave)), quadro: doQuadro(fase, todos), rodada: montarRodada(itens, desafios.get().dominio),
      i: 0, opcoes: [], removidas: [], dica: false, pontos: 0, erros: [], inicio: Date.now(),
    });
  };

  function responderJogo(j: Jogo, certo: boolean, nome: string, tocado?: Alvo) {
    const item = j.rodada[j.i];
    anatomiaHistory.registrar(j.inicio, certo);
    if (certo && !j.dica) desafios.acertou(item.id);
    setJogo({
      ...j, resposta: { certo, nome, tocado }, pontos: j.pontos + (certo ? (j.dica ? 0.5 : 1) : 0),
      erros: certo ? j.erros : [...j.erros, { item, resposta: nome || '—' }],
    });
    if (!certo && j.modo === 'onde') visor.current?.focarVarios(doQuadro(j.fase, item.alvos));
  }

  const dicaJogo = () => {
    if (!jogo || jogo.resposta || jogo.dica) return;
    const item = jogo.rodada[jogo.i];
    if (jogo.modo === 'onde') {
      visor.current?.aproximarDe(doQuadro(jogo.fase, item.alvos).slice(0, 1));
      setJogo({ ...jogo, dica: true });
    } else {
      const erradas = jogo.opcoes.filter(o => o !== item.rotulo).sort(() => Math.random() - 0.5).slice(0, 2);
      setJogo({ ...jogo, dica: true, removidas: erradas });
    }
  };

  const proximaJogo = () => {
    if (!jogo?.resposta) return;
    if (jogo.i + 1 < jogo.rodada.length) {
      setJogo({ ...jogo, i: jogo.i + 1, modo: undefined, opcoes: [], removidas: [], dica: false, resposta: undefined });
      return;
    }
    const nota = Math.round((jogo.pontos * 10 * 2) / Math.max(PERGUNTAS, jogo.rodada.length)) / 2;
    const antes = desafios.get().melhor;
    const recorde = desafios.terminar(jogo.fase.id, nota);
    const depois = desafios.get().melhor;
    const liberou = FASES.find(f => f.trilha === jogo.fase.trilha && f.nivel === jogo.fase.nivel + 1 && !liberada(f, antes) && liberada(f, depois));
    setJogo({ ...jogo, fim: { nota, recorde, liberou } });
    visor.current?.focarVarios(jogo.quadro);
  };

  const sairJogo = () => {
    setJogo(null);
    visor.current?.enquadrarCorpo();
  };

  const revisarErro = (item: ItemDesafio) => {
    const fase = jogo?.fase;
    setJogo(null);
    setIsolada(new Set(item.alvos.map(chave)));
    setSel(item.alvos.length === 1 ? item.alvos[0] : null);
    setMostrando(item.rotulo);
    visor.current?.focarVarios(fase ? doQuadro(fase, item.alvos) : item.alvos);
  };

  // ——— ações ———
  const alternarCamada = (id: CamadaId) =>
    setLigadas(s => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const escolherSistema = (s: SistemaId | null) => {
    setSistema(s);
    setIsolada(null);
    if (s) setLigadas(new Set(CAMADAS_DO_SISTEMA[s]));
  };

  const irPara = (a: Achado) => {
    setTermo('');
    if (!ligadas.has(a.camada)) setLigadas(s => new Set(s).add(a.camada));
    setOcultas(o => {
      const n = new Set(o);
      n.delete(chave(a));
      return n;
    });
    if (sistema && !sistemasPorCamada.get(a.camada)?.[a.indice]?.includes(sistema)) setSistema(null);
    setSel({ camada: a.camada, indice: a.indice });
    setIsolada(new Set([chave(a)]));
    setMostrando(null);
    const tentar = (n: number) => {
      if (visor.current?.carregada(a.camada)) visor.current.focar(a);
      else if (n > 0) setTimeout(() => tentar(n - 1), 400);
    };
    tentar(60);
  };

  const mostrarTudo = () => {
    setOcultas(new Set());
    setIsolada(null);
    setMostrando(null);
    setSistema(null);
    setCorte(null);
  };

  const resultados = useMemo(() => (termo.trim().length >= 2 ? buscar(camadas, termo, 25) : []), [termo, camadas]);
  const pecaSel = sel ? peca(sel) : undefined;
  const sisSel = sel ? sistemasPorCamada.get(sel.camada)?.[sel.indice] ?? [] : [];
  const carregandoAlgo = Object.values(progresso).some(v => v !== undefined);
  const alterado = ocultas.size > 0 || isolada !== null || sistema !== null || corte !== null || mostrando !== null;

  return (
    <div className="fixed inset-0 flex flex-col bg-bg text-ink">
      {/* topo */}
      <header className="safe-top z-20 flex items-center gap-2 border-b border-line bg-bg/90 px-3 py-2 backdrop-blur-lg">
        <a href={href('')} aria-label="Voltar" className="flex size-10 items-center justify-center rounded-xl text-ink-2 hover:bg-surface-2">
          <ArrowLeft className="size-5" />
        </a>
        <h1 className="min-w-0 flex-1 truncate font-display text-[19px]">Anatomia<span className="hidden min-[400px]:inline"> 3D</span></h1>
        <div className="flex rounded-xl bg-surface-2 p-0.5 text-[13px] font-semibold" role="group" aria-label="Corpo">
          {(['M', 'F'] as Sexo[]).map(s => (
            <button key={s} type="button" onClick={() => { setSexo(s); setSel(null); setIsolada(null); setOcultas(new Set()); setQuiz(null); setJogo(null); }}
              className={cx('h-10 rounded-[10px] px-3', sexo === s ? 'bg-surface text-ink shadow-sm' : 'text-ink-3')} aria-pressed={sexo === s}>
              {s === 'M' ? <>Masc<span className="hidden sm:inline">ulino</span></> : <>Fem<span className="hidden sm:inline">inino</span></>}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setFasesAbertas(true)} aria-haspopup="dialog"
          className={cx('flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13.5px] font-semibold', quiz || jogo ? 'bg-accent text-white' : 'bg-accent-soft text-accent')}>
          <Trophy className="size-4" /> Desafio
        </button>
      </header>

      <div className="relative min-h-0 flex-1">
        {/* cena */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,var(--surface)_0%,var(--bg)_70%)]">
          <canvas ref={canvas} className="block size-full touch-none outline-none" aria-label="Corpo humano em 3D: arraste para girar, pince para aproximar, toque numa estrutura para ver o nome" />
        </div>
        {erro3d && <p className="absolute inset-x-4 top-4 rounded-xl border border-bad/30 bg-bad-soft p-3 text-[14px]">{erro3d}</p>}

        {/* busca */}
        {!quiz && !jogo && (
          <div className="absolute inset-x-3 top-3 z-10 sm:right-auto sm:w-[360px]">
            <label className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface/95 px-3 shadow-sm backdrop-blur">
              <Search className="size-4 shrink-0 text-ink-3" />
              <input value={termo} onChange={e => setTermo(e.target.value)} placeholder="Buscar estrutura (ex.: pâncreas, fêmur)"
                className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3" aria-label="Buscar estrutura" />
              {termo && <button type="button" onClick={() => setTermo('')} aria-label="Limpar"><X className="size-4 text-ink-3" /></button>}
            </label>
            {termo.trim().length >= 2 && (
              <ul className="mt-1 max-h-[46dvh] overflow-y-auto rounded-xl border border-line bg-surface shadow-lg">
                {resultados.map(r => (
                  <li key={chave(r)}>
                    <button type="button" onClick={() => irPara(r)} className="flex w-full items-baseline gap-2 px-3 py-2.5 text-left hover:bg-surface-2">
                      <span className="min-w-0 flex-1 text-[14px]">{r.peca.pt}</span>
                      <span className="shrink-0 text-[11.5px] text-ink-3">{CAMADAS.find(c => c.id === r.camada)?.nome}</span>
                    </button>
                  </li>
                ))}
                {!resultados.length && <li className="px-3 py-3 text-[13.5px] text-ink-3">Nada encontrado {sexo === 'F' ? 'no corpo feminino (simplificado)' : ''}.</li>}
              </ul>
            )}
          </div>
        )}

        {mostrando && !quiz && !jogo && !termo && (
          <div className="absolute inset-x-3 top-[60px] z-10 flex justify-center sm:right-auto sm:w-[360px]">
            <span className="flex items-center gap-2 rounded-full border border-line bg-surface/95 py-1 pl-3 pr-1 text-[13px] shadow-sm">
              Mostrando: <b>{mostrando}</b>
              <button type="button" onClick={mostrarTudo} className="rounded-full bg-surface-2 px-2.5 py-1 text-[12px] font-semibold text-ink-2">Ver tudo</button>
            </span>
          </div>
        )}

        {/* vistas */}
        <div className={cx('absolute right-3 top-3 z-10 hidden flex-col gap-1.5', !jogo && 'sm:flex')}>
          {(['frente', 'costas', 'direita', 'esquerda'] as const).map(l => (
            <button key={l} type="button" onClick={() => visor.current?.vista(l)} className="rounded-lg border border-line bg-surface/90 px-2.5 py-1.5 text-[12px] font-semibold capitalize text-ink-2 hover:text-ink">{l}</button>
          ))}
          <button type="button" onClick={() => visor.current?.enquadrarCorpo()} className="flex items-center justify-center rounded-lg border border-line bg-surface/90 py-1.5 text-ink-2" aria-label="Recentralizar"><Crosshair className="size-4" /></button>
        </div>

        {/* desafio */}
        {jogo && !jogo.fim && (
          <div ref={cartaoQuiz} className="absolute inset-x-3 top-3 z-10 mx-auto max-w-md rounded-2xl border border-line bg-surface/95 p-3.5 shadow-lg backdrop-blur">
            <CartaoDesafio
              p={{ ...jogo, item: jogo.rodada[jogo.i], ultima: jogo.i + 1 >= jogo.rodada.length }}
              onDica={dicaJogo}
              onOpcao={o => jogo.modo === 'qual' && !jogo.resposta && responderJogo(jogo, o === jogo.rodada[jogo.i].rotulo, o)}
              onProxima={proximaJogo}
              onSair={sairJogo}
            />
            {!prontoJogo && <p className="mt-1.5 text-[12px] text-ink-3">Baixando o modelo… {Object.values(progresso).filter(v => v !== undefined).map(v => Math.round((v ?? 0) * 100) + '%').join(' · ')}</p>}
          </div>
        )}
        {jogo?.fim && (
          <div className="absolute inset-x-3 bottom-3 z-10 mx-auto max-h-[calc(100%-24px)] max-w-md overflow-y-auto rounded-2xl border border-line bg-surface/95 p-4 shadow-lg backdrop-blur">
            <ResultadoDesafio fase={jogo.fase} nota={jogo.fim.nota} recorde={jogo.fim.recorde} liberou={jogo.fim.liberou} erros={jogo.erros}
              onRevisar={revisarErro} onDeNovo={() => comecarFase(jogo.fase)} onFase={comecarFase} onFases={() => setFasesAbertas(true)} onSair={sairJogo} />
          </div>
        )}

        {/* vistas no celular (embaixo, à direita, sem cobrir a busca) */}
        {!quiz && !jogo && !sel && !erro3d && (
          <div className="absolute bottom-3 right-3 z-10 flex gap-1 sm:hidden">
            {(['frente', 'costas', 'direita'] as const).map(l => (
              <button key={l} type="button" onClick={() => visor.current?.vista(l)} className="rounded-lg border border-line bg-surface/90 px-2.5 py-1.5 text-[12px] font-semibold text-ink-2">
                {l === 'direita' ? 'Lado' : l === 'frente' ? 'Frente' : 'Costas'}
              </button>
            ))}
            <button type="button" onClick={() => visor.current?.enquadrarCorpo()} className="flex items-center justify-center rounded-lg border border-line bg-surface/90 px-2 text-ink-2" aria-label="Recentralizar"><Crosshair className="size-4" /></button>
          </div>
        )}

        {/* quiz */}
        {quiz && (
          <div ref={cartaoQuiz} className="absolute inset-x-3 top-3 z-10 mx-auto max-w-md rounded-2xl border border-line bg-surface/95 p-3.5 shadow-lg backdrop-blur">
            <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-ink-3">
              <div className="flex rounded-lg bg-surface-2 p-0.5">
                {(['onde', 'qual'] as const).map(m => (
                  <button key={m} type="button" onClick={() => novaPergunta(m, quiz)} className={cx('rounded-md px-2 py-1', quiz.modo === m ? 'bg-surface text-ink shadow-sm' : '')}>
                    {m === 'onde' ? 'Onde fica?' : 'Qual é?'}
                  </button>
                ))}
              </div>
              <span className="ml-auto tabular">{quiz.acertos}/{quiz.total}</span>
              <button type="button" onClick={() => setQuiz(null)} aria-label="Sair do quiz" className="rounded-md p-1 hover:bg-surface-2"><X className="size-4" /></button>
            </div>
            {quiz.modo === 'onde' ? (
              <>
                <p className="text-[15px]">Toque em: <b>{quiz.item.rotulo}</b></p>
                {!quiz.resposta && <p className="mt-1 text-[12px] text-ink-3">Gire e aproxime à vontade; o toque rápido responde.</p>}
                {quiz.resposta && (
                  <p className={cx('mt-1.5 text-[13.5px]', quiz.certo ? 'text-good' : 'text-bad')}>
                    {quiz.certo ? <>Certo! +{XP.anatomiaAcerto} XP {peca(quiz.resposta)?.pt !== quiz.item.rotulo && <span className="text-ink-3">({peca(quiz.resposta)?.pt})</span>}</> : <>Você tocou em <b>{peca(quiz.resposta)?.pt}</b>. A resposta está em verde.</>}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="mb-2 text-[15px]">Qual é a estrutura destacada?</p>
                <div className="grid gap-1.5">
                  {quiz.opcoes.map(o => {
                    const certa = o === quiz.item.rotulo;
                    const marcada = quiz.resposta === o;
                    return (
                      <button key={o} type="button" onClick={() => responderQual(o)} disabled={!!quiz.resposta}
                        className={cx('rounded-xl border px-3 py-2 text-left text-[14px]',
                          quiz.resposta && certa ? 'border-good bg-good-soft' : quiz.resposta && marcada ? 'border-bad bg-bad-soft' : 'border-line bg-surface-2 hover:border-accent')}>
                        {o}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {quiz.resposta && (
              <button type="button" onClick={() => novaPergunta(quiz.modo, quiz)} className="mt-2.5 w-full rounded-xl bg-accent py-2.5 text-[14px] font-semibold text-white">Próxima</button>
            )}
          </div>
        )}

        {/* peça selecionada */}
        {pecaSel && sel && !quiz && !jogo && (
          <div className="absolute inset-x-3 bottom-3 z-10 mx-auto max-w-md rounded-2xl border border-line bg-surface/95 p-3.5 shadow-lg backdrop-blur sm:left-auto sm:right-3 sm:mx-0 sm:w-[360px]">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-semibold leading-snug">{pecaSel.pt}</p>
                <p className="text-[12.5px] text-ink-3">{pecaSel.en} · {CAMADAS.find(c => c.id === sel.camada)?.nome}{sisSel.length ? ' · ' + sisSel.map(s => SISTEMAS.find(x => x.id === s)?.nome).join(', ') : ''}</p>
              </div>
              <button type="button" onClick={() => setSel(null)} aria-label="Fechar" className="rounded-lg p-1.5 text-ink-3 hover:bg-surface-2"><X className="size-4" /></button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Acao onClick={() => visor.current?.focar(sel)} icone={<Crosshair className="size-3.5" />}>Aproximar</Acao>
              <Acao onClick={() => { setIsolada(isolada?.has(chave(sel)) ? null : new Set([chave(sel)])); setMostrando(null); visor.current?.focar(sel); }} icone={<Target className="size-3.5" />}>{isolada?.has(chave(sel)) ? 'Ver tudo' : 'Isolar'}</Acao>
              <Acao onClick={() => { setOcultas(o => new Set(o).add(chave(sel))); setSel(null); }} icone={<EyeOff className="size-3.5" />}>Esconder</Acao>
              <a href={href('busca') + '?q=' + encodeURIComponent(termoDeBusca(pecaSel.pt))} className="flex items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-1.5 text-[12.5px] font-semibold text-ink-2 hover:text-ink">
                <Search className="size-3.5" /> Questões
              </a>
            </div>
          </div>
        )}
      </div>

      {/* painel de baixo */}
      <section className={cx('safe-bottom z-20 border-t border-line bg-bg/95 backdrop-blur-lg', jogo && 'hidden')} aria-label="Camadas e sistemas">
        <button type="button" onClick={() => setPainel(p => !p)} className="mx-auto block w-full py-1.5" aria-label={painel ? 'Recolher painel' : 'Abrir painel'}>
          <span className="mx-auto block h-1 w-10 rounded-full bg-line" />
        </button>
        {painel && (
          <div className="space-y-2 px-3 pb-3">
            <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
              {camadas.map(c => {
                const k = sexo + ':' + c.id;
                const on = ligadas.has(c.id);
                const prog = progresso[k];
                const cor = CAMADAS.find(x => x.id === c.id)!.cor;
                return (
                  <button key={c.id} type="button" onClick={() => alternarCamada(c.id)} aria-pressed={on}
                    className={cx('relative flex shrink-0 items-center gap-1.5 overflow-hidden rounded-full border px-3 py-1.5 text-[13px] font-semibold', on ? 'border-ink/20 bg-surface text-ink' : 'border-line text-ink-3')}>
                    {prog !== undefined && <span className="absolute inset-y-0 left-0 bg-accent/15" style={{ width: `${Math.round(prog * 100)}%` }} />}
                    <span className="relative size-2.5 rounded-full" style={{ background: on ? cor : 'var(--line)' }} />
                    <span className="relative">{c.nome}</span>
                    {!prontas.has(k) && prog === undefined && <span className="relative text-[11px] font-normal text-ink-3">{mb(c.bytes)}</span>}
                    {prog !== undefined && <span className="relative tabular text-[11px] font-normal text-ink-3">{Math.round(prog * 100)}%</span>}
                  </button>
                );
              })}
            </div>
            <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-0.5">
              <button type="button" onClick={() => escolherSistema(null)} className={cx('shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold', !sistema ? 'bg-ink text-bg' : 'bg-surface-2 text-ink-2')}>Corpo todo</button>
              {SISTEMAS.map(s => (
                <button key={s.id} type="button" onClick={() => escolherSistema(sistema === s.id ? null : s.id)}
                  className={cx('shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold', sistema === s.id ? 'bg-ink text-bg' : 'bg-surface-2 text-ink-2')}>
                  {s.nome}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px]">
              <label className="flex min-w-0 flex-1 items-center gap-2 text-ink-2">
                <button type="button" onClick={() => setCorte(c => (c === null ? 1.3 : null))} className={cx('flex items-center gap-1 rounded-lg px-2 py-1 font-semibold', corte !== null ? 'bg-accent-soft text-accent' : 'bg-surface-2')}>
                  <Scissors className="size-3.5" /> Corte
                </button>
                {corte !== null && (
                  <input type="range" min={0.05} max={1.8} step={0.005} value={corte} onChange={e => setCorte(Number(e.target.value))} className="min-w-0 flex-1 accent-[var(--accent)]" aria-label="Altura do corte" />
                )}
              </label>
              {alterado && (
                <button type="button" onClick={mostrarTudo} className="flex items-center gap-1 rounded-lg bg-surface-2 px-2 py-1 font-semibold text-ink-2"><RotateCcw className="size-3.5" /> Mostrar tudo</button>
              )}
              <button type="button" onClick={() => setCreditos(true)} className="flex items-center gap-1 text-ink-3"><Info className="size-3.5" /> Créditos</button>
              {carregandoAlgo && <span className="text-ink-3">Baixando…</span>}
            </div>
            {!quiz && !sel && <p className="text-[11.5px] text-ink-3">Arraste para girar · pince ou role para aproximar · toque numa estrutura para ver o nome.{sexo === 'F' ? ' Corpo feminino simplificado (147 estruturas).' : ''}</p>}
          </div>
        )}
      </section>

      <Dialog open={fasesAbertas} onClose={() => setFasesAbertas(false)} title="Desafio: aponte a estrutura">
        <SeletorFases onFase={comecarFase} onLivre={() => { setFasesAbertas(false); setJogo(null); novaPergunta('onde'); }} />
      </Dialog>

      <Dialog open={creditos} onClose={() => setCreditos(false)} title="Créditos dos modelos">
        <p className="text-[14px] leading-relaxed text-ink-2">{CREDITO}</p>
        <p className="mt-3 text-[13px] text-ink-3">
          Licença: <a className="underline" href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noreferrer">CC BY 4.0</a>. O BodyParts3D é um corpo masculino de referência e não traz todas as estruturas (por exemplo, os nervos dos membros) nem as variações anatômicas. A tireoide e as paratireoides são esquemáticas: estão no lugar certo, mas a forma é simplificada. Os nomes em português seguem a Terminologia Anatômica e podem ter ajustes.
        </p>
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-ink-3"><Check className="size-4" /> Mitsuhashi N. et al. BodyParts3D: 3D structure database for anatomical concepts. Nucleic Acids Res. 2009.</p>
      </Dialog>
    </div>
  );
}

function Acao({ onClick, icone, children }: { onClick: () => void; icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex items-center gap-1 rounded-lg bg-surface-2 px-2.5 py-1.5 text-[12.5px] font-semibold text-ink-2 hover:text-ink">
      {icone} {children}
    </button>
  );
}
