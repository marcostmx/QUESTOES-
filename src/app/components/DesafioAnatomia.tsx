/* Interface do desafio "Aponte a estrutura" da Anatomia 3D: escolha de fase, cartão da pergunta e resultado. */
import { Lightbulb, Lock, RotateCcw, Shuffle, Star, X } from 'lucide-react';
import { dominioDaTrilha, FASES, liberada, NOTA_PARA_PASSAR, PERGUNTAS, TRILHAS, useDesafios, type Fase, type ItemDesafio } from '../../anatomia/desafios';
import { XP } from '../core/career';
import { cx } from '../ui';
import { BotaoCompartilhar } from './BotaoCompartilhar';
import { Comemoracao } from './Comemoracao';
import { MascoteFala, Mascotes, type Humor } from './Mascote';

export const fmtNota = (n: number) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

function Estrelinhas({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cx('flex gap-0.5', className)} aria-label={`${n} de 3 estrelas`}>
      {[0, 1, 2].map(i => <Star key={i} className={cx('size-3.5', i < n ? 'fill-[#d4a72c] text-[#b08410]' : 'fill-surface-3 text-line-strong')} strokeWidth={1.5} />)}
    </span>
  );
}

const estrelasDe = (nota: number | undefined) => (nota === undefined ? 0 : nota >= 9 ? 3 : nota >= NOTA_PARA_PASSAR ? 2 : nota >= 5 ? 1 : 0);

/** Lista de trilhas e fases (vai dentro de um Dialog). */
export function SeletorFases({ onFase, onLivre }: { onFase: (f: Fase) => void; onLivre: () => void }) {
  const { melhor, dominio } = useDesafios();
  return (
    <div className="space-y-4">
      <MascoteFala humor="feliz" tamanho={64}>
        Eu digo o nome, você <b>toca na estrutura</b> no 3D (ou escolhe o nome da que estiver destacada). São {PERGUNTAS} por fase; tire {NOTA_PARA_PASSAR} para liberar a próxima.
      </MascoteFala>
      {TRILHAS.map(t => {
        const fases = FASES.filter(f => f.trilha === t.id);
        const pct = Math.round(dominioDaTrilha(t.id, dominio) * 100);
        return (
          <section key={t.id}>
            <div className="mb-1.5 flex items-baseline gap-2">
              <h3 className="min-w-0 flex-1 text-[15px] font-semibold">{t.nome}</h3>
              <span className="shrink-0 text-[12px] text-ink-3" title="Estruturas que você já acertou 2 vezes sem dica">{pct}% dominado</span>
            </div>
            <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
            <ul className="grid gap-1.5">
              {fases.map(f => {
                const livre = liberada(f, melhor);
                const nota = melhor[f.id];
                return (
                  <li key={f.id}>
                    <button type="button" disabled={!livre} onClick={() => onFase(f)}
                      className={cx('flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left', livre ? 'border-line bg-surface-2 hover:border-accent' : 'border-dashed border-line text-ink-3')}>
                      <span className={cx('flex size-7 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold', livre ? 'bg-accent text-white' : 'bg-surface-2')}>
                        {livre ? f.nivel : <Lock className="size-3.5" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-semibold leading-tight">{f.titulo}</span>
                        <span className="block text-[11.5px] text-ink-3">{livre ? (nota !== undefined ? `Melhor nota: ${fmtNota(nota)}` : `${f.itens.length} estruturas`) : `Tire ${NOTA_PARA_PASSAR} na fase ${f.nivel - 1}`}</span>
                      </span>
                      {livre && <Estrelinhas n={estrelasDe(nota)} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <button type="button" onClick={onLivre} className="flex w-full items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-[13.5px] font-semibold text-ink-2 hover:bg-surface-2">
        <Shuffle className="size-4" /> Quiz livre (sorteio no corpo todo)
      </button>
      <p className="text-[11.5px] text-ink-3">As fases usam o corpo masculino completo. Estruturas dos dois lados valem qualquer um deles.</p>
    </div>
  );
}

export interface PerguntaDesafio {
  fase: Fase;
  i: number;
  modo?: 'onde' | 'qual';
  item: ItemDesafio;
  opcoes: string[];
  removidas: string[];
  dica: boolean;
  resposta?: { certo: boolean; nome: string };
  pontos: number;
  ultima: boolean;
}

/** Cartão da pergunta, no topo da cena. */
export function CartaoDesafio({ p, onDica, onOpcao, onProxima, onSair }: {
  p: PerguntaDesafio; onDica: () => void; onOpcao: (o: string) => void; onProxima: () => void; onSair: () => void;
}) {
  const humor: Humor = p.resposta ? (p.resposta.certo ? 'comemorando' : 'triste') : p.dica ? 'surpreso' : p.modo ? 'feliz' : 'pensando';
  return (
    <>
      <div className="mb-2 flex items-center gap-2 text-[12px] font-semibold text-ink-3">
        <span className="min-w-0 truncate">{p.fase.titulo}</span>
        <span className="ml-auto flex shrink-0 gap-1" aria-label={`Pergunta ${p.i + 1} de ${PERGUNTAS}`}>
          {Array.from({ length: PERGUNTAS }, (_, k) => (
            <span key={k} className={cx('h-1.5 w-2.5 rounded-full', k < p.i || (k === p.i && p.resposta) ? 'bg-accent' : k === p.i ? 'bg-accent/40' : 'bg-surface-3')} />
          ))}
        </span>
        <span className="tabular shrink-0">{fmtNota(p.pontos)}</span>
        <button type="button" onClick={onSair} aria-label="Sair do desafio" className="shrink-0 rounded-md p-1 hover:bg-surface-2"><X className="size-4" /></button>
      </div>
      <div className="flex items-start gap-2.5">
        <Mascotes key={humor} so="ta" humor={humor} tamanho={44} className="-mt-1" />
        <div className="min-w-0 flex-1">
          {!p.modo ? (
            <p className="text-[14px] text-ink-3">Preparando a pergunta…</p>
          ) : p.modo === 'onde' ? (
            <>
              <p className="text-[15px] leading-snug">Toque em: <b>{p.item.rotulo}</b></p>
              {!p.resposta && <p className="mt-0.5 text-[12px] text-ink-3">{p.dica ? 'Tá aproximou a câmera da região. Acertando agora, vale meio ponto.' : 'Gire e aproxime à vontade; o toque rápido responde.'}</p>}
            </>
          ) : (
            <p className="text-[15px] leading-snug">Qual é a estrutura <b>destacada</b>?</p>
          )}
        </div>
      </div>
      {p.modo === 'qual' && (
        <div className="mt-2 grid gap-1.5">
          {p.opcoes.map(o => {
            const certa = o === p.item.rotulo;
            const marcada = p.resposta?.nome === o;
            const fora = p.removidas.includes(o);
            return (
              <button key={o} type="button" onClick={() => onOpcao(o)} disabled={!!p.resposta || fora}
                className={cx('rounded-xl border px-3 py-2 text-left text-[13.5px] leading-snug',
                  p.resposta && certa ? 'border-good bg-good-soft' : p.resposta && marcada ? 'border-bad bg-bad-soft' : fora ? 'border-transparent text-ink-3 line-through opacity-50' : 'border-line bg-surface-2 hover:border-accent')}>
                {o}
              </button>
            );
          })}
        </div>
      )}
      {p.modo && !p.resposta && !p.dica && (
        <button type="button" onClick={onDica} className="mt-2 flex items-center gap-1.5 rounded-lg px-1 py-0.5 text-[12.5px] font-semibold text-[var(--bulha-2-texto)]">
          <Lightbulb className="size-3.5" /> Dica da Tá <span className="font-normal text-ink-3">(acerto vale meio ponto)</span>
        </button>
      )}
      {p.resposta && (
        <p className={cx('mt-2 text-[13.5px] leading-snug', p.resposta.certo ? 'text-good' : 'text-bad')}>
          {p.resposta.certo
            ? <>Isso! {p.dica ? '+½ ponto' : '+1 ponto'} · +{XP.anatomiaAcerto} XP{p.modo === 'onde' && p.resposta.nome !== p.item.rotulo && <span className="text-ink-3"> ({p.resposta.nome})</span>}</>
            : p.modo === 'onde'
              ? <>Você tocou em <b>{p.resposta.nome}</b>. <span className="text-ink-2">{p.item.rotulo}</span> está em verde.</>
              : <>Era <b>{p.item.rotulo}</b>.</>}
        </p>
      )}
      {p.resposta && (
        <button type="button" onClick={onProxima} className="mt-2.5 w-full rounded-xl bg-accent py-2.5 text-[14px] font-semibold text-white">
          {p.ultima ? 'Ver resultado' : 'Próxima'}
        </button>
      )}
    </>
  );
}

/** Resultado da fase: nota, estrelas, o que liberou e os erros para revisar no 3D. */
export function ResultadoDesafio({ fase, nota, recorde, liberou, erros, onRevisar, onDeNovo, onFase, onFases, onSair }: {
  fase: Fase; nota: number; recorde: boolean; liberou?: Fase; erros: { item: ItemDesafio; resposta: string }[];
  onRevisar: (i: ItemDesafio) => void; onDeNovo: () => void; onFase: (f: Fase) => void; onFases: () => void; onSair: () => void;
}) {
  const est = estrelasDe(nota);
  const passou = nota >= NOTA_PARA_PASSAR;
  const proxima = FASES.find(f => f.trilha === fase.trilha && f.nivel === fase.nivel + 1);
  const humor: Humor = nota >= 9 ? 'comemorando' : passou ? 'feliz' : nota >= 5 ? 'pensando' : 'triste';
  const fala = nota === 10 ? 'Gabaritou! O Tum ficou sem nada para corrigir.'
    : nota >= 9 ? 'Quase perfeito. Mais uma e vira gabarito!'
      : passou ? `Passou! ${liberou ? `Liberou “${liberou.titulo}”.` : 'Bora para a próxima?'}`
        : nota >= 5 ? `Faltou pouco: tire ${NOTA_PARA_PASSAR} para liberar a próxima. Revise os erros abaixo.`
          : 'Esta foi difícil. Revise as estruturas abaixo no 3D e tente de novo.';
  return (
    <div className="relative">
      <button type="button" onClick={onSair} aria-label="Fechar" className="absolute right-0 top-0 rounded-md p-1 text-ink-3 hover:bg-surface-2"><X className="size-4" /></button>
      <p className="text-[12px] font-semibold uppercase tracking-wide text-ink-3">{fase.titulo}</p>
      <p className="mt-1 font-display text-[34px] leading-none">{fmtNota(nota)}<span className="text-[17px] text-ink-3">/10</span>{recorde && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 align-middle font-sans text-[11.5px] font-bold text-accent">Recorde</span>}</p>
      <Comemoracao estrelas={est} className="mt-2" />
      <MascoteFala humor={humor} tamanho={64} className="mt-2">{fala}</MascoteFala>
      {erros.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 text-[13px] font-semibold">Revise no 3D</p>
          <ul className="grid gap-1">
            {erros.map(e => (
              <li key={e.item.id}>
                <button type="button" onClick={() => onRevisar(e.item)} className="flex w-full items-baseline gap-2 rounded-lg bg-surface-2 px-3 py-2 text-left hover:bg-surface-3">
                  <span className="min-w-0 flex-1 text-[13.5px] font-semibold">{e.item.rotulo}</span>
                  <span className="shrink-0 truncate text-[11.5px] text-ink-3">você: {e.resposta}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        {passou && proxima && (
          <button type="button" onClick={() => onFase(proxima)} className="col-span-2 rounded-xl bg-accent py-2.5 text-[14px] font-semibold text-white">Próxima fase: {proxima.titulo}</button>
        )}
        <button type="button" onClick={onDeNovo} className={cx('flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[14px] font-semibold', passou && proxima ? 'bg-surface-2 text-ink' : 'col-span-2 bg-accent text-white')}>
          <RotateCcw className="size-4" /> Jogar de novo
        </button>
        <button type="button" onClick={onFases} className="rounded-xl bg-surface-2 py-2.5 text-[14px] font-semibold text-ink">Fases</button>
        <BotaoCompartilhar className={cx(passou && proxima && 'col-span-2')} rotulo="Compartilhar"
          texto={`Tirei ${fmtNota(nota)} em “${fase.titulo}” no desafio de anatomia 3D do Bulha 🦴`}
          dados={{ rotulo: 'Anatomia 3D', destaque: fmtNota(nota), unidade: 'de 10', titulo: fase.titulo, subtitulo: 'Desafio “aponte a estrutura”', progresso: nota / 10 }} />
      </div>
    </div>
  );
}
