/* Caso do Dia: um caso por dia, igual para todos; cada erro revela uma pista. */
import { MascoteFala } from '../components/Mascote';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lightbulb, Share2, SkipForward, Stethoscope, X } from 'lucide-react';
import {
  dataBrasilia, jogar, MAX_PALPITES, NOME_SISTEMA, placar, quadrados, sugerir, textoCompartilhar,
  type CasoDoDia, type Palpite, type Partida,
} from '../core/casoDoDia';
import { storage } from '../core/store';
import { BotaoCompartilhar } from '../components/BotaoCompartilhar';
import { href } from '../router';
import { Badge, Button, Card, cx, Empty, Loading, PageHeader, toast } from '../ui';

const CHAVE = 'pr.v2.casoDoDia';
const CHAVE_CASO = 'pr.v2.casoDoDia.caso';
type Partidas = Record<string, Partida>;

export const lerPartidas = () => storage.read<Partidas>(CHAVE) ?? {};

async function buscarCaso(data: string): Promise<CasoDoDia> {
  try {
    const r = await fetch(`/api/caso-do-dia?d=${data}`);
    if (!r.ok) throw new Error(String(r.status));
    const c = (await r.json()) as CasoDoDia;
    storage.write(CHAVE_CASO, c);
    return c;
  } catch (e) {
    // sem rede: usa o último caso guardado, se for do mesmo dia
    const c = storage.read<CasoDoDia>(CHAVE_CASO);
    if (c && c.data === data) return c;
    throw e;
  }
}

function faltaPara(amanha: number) {
  const s = Math.max(0, Math.floor((amanha - Date.now()) / 1000));
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export async function compartilharTexto(texto: string) {
  try {
    if (navigator.share) {
      await navigator.share({ text: texto });
      return;
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(texto);
    toast('Resultado copiado. Cole no WhatsApp ou onde quiser.');
  } catch {
    toast('Não foi possível copiar o resultado.');
  }
}

export default function CasoDoDiaPage() {
  const hoje = dataBrasilia();
  const [caso, setCaso] = useState<CasoDoDia | null>(null);
  const [erro, setErro] = useState(false);
  const [partidas, setPartidas] = useState<Partidas>(lerPartidas);
  const [texto, setTexto] = useState('');
  const [, tic] = useState(0);
  const entrada = useRef<HTMLInputElement>(null);
  const cartao = useRef<HTMLDivElement>(null);

  useEffect(() => {
    buscarCaso(hoje).then(setCaso, () => setErro(true));
  }, [hoje]);
  useEffect(() => {
    const t = setInterval(() => tic(x => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const partida: Partida = (caso && partidas[caso.data]) || { palpites: [] };
  const ja = partida.palpites.flatMap(p => ('diag' in p ? [p.diag] : []));
  const sugestoes = useMemo(() => (caso ? sugerir(texto, caso.opcoes, ja) : []), [texto, caso, ja.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const stats = placar(partidas, hoje);
  const sistemaDe = useMemo(() => new Map(caso?.opcoes.map(o => [o.diag, o.sistema]) ?? []), [caso]);

  if (erro && !caso) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader eyebrow="Jogo diário" title="Caso do Dia" />
        <Empty icon={<Stethoscope className="size-5" />} title="Sem conexão" action={<Button onClick={() => location.reload()}>Tentar de novo</Button>}>
          O caso de hoje precisa de internet na primeira vez. Depois ele fica guardado no aparelho.
        </Empty>
      </div>
    );
  }
  if (!caso) return <Loading label="Chamando o paciente do dia…" />;

  const visiveis = partida.fim ? caso.pistas.length : Math.min(caso.pistas.length, partida.palpites.length + 1);
  const restantes = MAX_PALPITES - partida.palpites.length;

  const enviar = (p: Palpite) => {
    if (partida.fim) return;
    const nova = jogar(partida, p, caso.resposta);
    const todas = { ...partidas, [caso.data]: nova };
    storage.write(CHAVE, todas);
    setPartidas(todas);
    setTexto('');
    if (nova.fim === 'ganhou') toast('Diagnóstico certo!');
    else if (!nova.fim && 'diag' in p) toast(sistemaDe.get(p.diag) === caso.sistema ? 'Quase: mesmo sistema. Nova pista liberada.' : 'Não é esse. Nova pista liberada.');
    entrada.current?.focus();
  };

  const url = `${location.origin}${location.pathname}#/caso-do-dia`;
  const amanha = Date.parse(hoje + 'T03:00:00Z') + 86_400_000;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader eyebrow={`Jogo diário · #${caso.numero}`} title="Caso do Dia">
        Um caso por dia, o mesmo para toda a turma, tirado das estações de OSCE dos materiais. Cada palpite errado libera uma pista nova. Você tem {MAX_PALPITES} chances.
      </PageHeader>

      <ol className="mb-4 space-y-2">
        {caso.pistas.slice(0, visiveis).map((p, i) => (
          <li key={i} className="flex gap-3 rounded-2xl border border-line bg-surface p-4 text-[15px] leading-relaxed text-ink">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-semibold text-accent">{i + 1}</span>
            <span>{p}</span>
          </li>
        ))}
        {!partida.fim && visiveis < caso.pistas.length && (
          <li className="flex items-center gap-2 rounded-2xl border border-dashed border-line p-4 text-[13px] text-ink-3">
            <Lightbulb className="size-4" /> Mais {caso.pistas.length - visiveis} {caso.pistas.length - visiveis === 1 ? 'pista' : 'pistas'} a cada erro
          </li>
        )}
      </ol>

      {partida.palpites.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {partida.palpites.map((p, i) => {
            const certo = 'diag' in p && p.diag === caso.resposta;
            const perto = 'diag' in p && !certo && sistemaDe.get(p.diag) === caso.sistema;
            return (
              <span key={i} className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium',
                certo ? 'bg-good/15 text-good' : perto ? 'bg-warn/15 text-warn' : 'pulou' in p ? 'bg-surface-2 text-ink-3' : 'bg-bad/10 text-bad')}>
                {certo ? <Check className="size-3.5" /> : 'pulou' in p ? <SkipForward className="size-3.5" /> : <X className="size-3.5" />}
                {'diag' in p ? p.diag : 'Pulou'}
              </span>
            );
          })}
        </div>
      )}

      {!partida.fim ? (
        <div ref={cartao} className="scroll-mt-4"><Card className="p-4">
          <label htmlFor="palpite" className="mb-2 block text-[13px] font-medium text-ink-2">
            Qual é o diagnóstico? <span className="text-ink-3">({restantes} {restantes === 1 ? 'chance' : 'chances'})</span>
          </label>
          <input
            id="palpite" ref={entrada} value={texto} onChange={e => setTexto(e.target.value)} autoComplete="off"
            onFocus={() => setTimeout(() => cartao.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250)}
            onKeyDown={e => { if (e.key === 'Enter' && sugestoes[0]) enviar({ diag: sugestoes[0].diag }); }}
            placeholder="Digite: estenose, parkinson, derrame…"
            className="w-full rounded-xl border border-line bg-bg px-4 py-3 text-[16px] text-ink outline-none focus:border-accent"
          />
          {sugestoes.length > 0 && (
            <ul className="mt-2 divide-y divide-line overflow-hidden rounded-xl border border-line">
              {sugestoes.map(s => (
                <li key={s.diag}>
                  <button type="button" onClick={() => enviar({ diag: s.diag })} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[15px] text-ink hover:bg-surface-2">
                    {s.diag} <span className="shrink-0 text-[12px] text-ink-3">{NOME_SISTEMA[s.sistema] ?? s.sistema}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {texto.trim() && !sugestoes.length && <p className="mt-2 text-[13px] text-ink-3">Nenhum diagnóstico da lista com esse nome.</p>}
          <div className="mt-3 flex justify-end">
            <Button size="sm" icon={<SkipForward className="size-4" />} onClick={() => enviar({ pulou: true })}>Pular e ver pista</Button>
          </div>
        </Card></div>
      ) : (
        <Card className="p-5">
          <MascoteFala className="mb-4" humor={partida.fim === 'ganhou' ? (partida.palpites.length <= 2 ? 'comemorando' : 'feliz') : 'triste'}>
            {partida.fim === 'ganhou'
              ? partida.palpites.length === 1 ? 'De primeira! Tum-tá!' : `Acertou com ${partida.palpites.length} pistas. Amanhã tenta com menos?`
              : 'Esse foi difícil. Leia o ponto-chave e volte amanhã.'}
          </MascoteFala>
          <div className="mb-3 flex items-center gap-2">
            <Badge tone={partida.fim === 'ganhou' ? 'good' : 'bad'}>{partida.fim === 'ganhou' ? `Acertou em ${partida.palpites.length}/${MAX_PALPITES}` : 'Não foi desta vez'}</Badge>
            <span className="text-[20px] tracking-wider">{quadrados(partida, caso)}</span>
          </div>
          <p className="text-[13px] font-medium uppercase tracking-wide text-ink-3">Diagnóstico</p>
          <p className="mb-3 text-[19px] font-semibold text-ink">{caso.resposta}</p>
          {caso.justificativa && <p className="mb-2 text-[15px] leading-relaxed text-ink-2">{caso.justificativa}</p>}
          {caso.pontoChave && <p className="mb-4 rounded-xl bg-surface-2 p-3 text-[14px] leading-relaxed text-ink-2"><b className="text-ink">Ponto-chave:</b> {caso.pontoChave}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" icon={<Share2 className="size-4" />} onClick={() => compartilharTexto(textoCompartilhar(partida, caso, url))}>Compartilhar</Button>
            <BotaoCompartilhar rotulo="Imagem" texto={textoCompartilhar(partida, caso, url)}
              dados={{ rotulo: `Caso do Dia #${caso.numero}`, destaque: partida.fim === 'ganhou' ? `${partida.palpites.length}/${MAX_PALPITES}` : `X/${MAX_PALPITES}`, unidade: quadrados(partida, caso), titulo: partida.fim === 'ganhou' ? 'Diagnóstico certo!' : 'Esse foi difícil.', subtitulo: 'Um caso por dia, o mesmo para toda a turma. Consegue em menos pistas?' }} />
            <Button to={`osce/${caso.estacao}`}>Treinar esta estação</Button>
          </div>
          <p className="mt-4 text-[13px] text-ink-3">Próximo caso em <b className="tabular-nums text-ink-2">{faltaPara(amanha)}</b></p>
        </Card>
      )}

      <Card className="mt-4 p-5">
        <p className="mb-3 text-[13px] font-medium uppercase tracking-wide text-ink-3">Seu placar</p>
        <div className="mb-4 grid grid-cols-4 gap-2 text-center">
          {[[stats.jogos, 'Jogos'], [stats.jogos ? Math.round((100 * stats.vitorias) / stats.jogos) : 0, '% acertos'], [stats.sequencia, 'Sequência'], [stats.melhor, 'Melhor']].map(([v, n]) => (
            <div key={n}><p className="text-[22px] font-semibold tabular-nums text-ink">{v}</p><p className="text-[12px] text-ink-3">{n}</p></div>
          ))}
        </div>
        <div className="space-y-1">
          {stats.distribuicao.map((n, i) => {
            const max = Math.max(1, ...stats.distribuicao);
            const agora = partida.fim === 'ganhou' && partida.palpites.length === i + 1;
            return (
              <div key={i} className="flex items-center gap-2 text-[13px]">
                <span className="w-3 text-ink-3">{i + 1}</span>
                <div className={cx('h-5 rounded-md px-2 text-right text-[12px] font-medium leading-5 text-white', agora ? 'bg-good' : 'bg-ink-3')} style={{ width: `${Math.max(8, (100 * n) / max)}%` }}>{n}</div>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-[12px] text-ink-3">🟩 acertou · 🟨 mesmo sistema · 🟥 outro sistema · ⬛ pulou. O placar fica neste aparelho.</p>
      </Card>
      <p className="mt-4 text-center text-[13px]"><a className="text-accent hover:underline" href={href('osce')}>Ver todas as estações de OSCE</a></p>
    </div>
  );
}
