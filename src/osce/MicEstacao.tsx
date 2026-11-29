/* Microfone contínuo da estação: o aluno fala e o jogo executa (com legenda e confirmação). */
import { useEffect, useRef, useState } from 'react';
import { HelpCircle, Mic, MicOff, X } from 'lucide-react';
import { cx } from '../app/ui';
import { Ctor, type Rec } from './Microfone';

export interface Retorno { ok: string[]; aviso?: string }

const EXEMPLOS = [
  ['Abertura', '"Vou higienizar as mãos." · "Boa tarde, meu nome é Ana, sou estudante de medicina, vou examinar o seu abdome, tudo bem?" · "Vou fechar a cortina." · "O senhor sente alguma dor?"'],
  ['Posição', '"Por favor, deite de barriga para cima." · "Vire para o lado esquerdo." · "Pode sentar na beira da maca."'],
  ['Manobras', '"Vou fazer a inspeção estática." · "Agora a palpação superficial." · "Vou pesquisar o sinal de Murphy."'],
  ['Anamnese', '"O que traz o senhor aqui hoje?" · "Toma algum remédio?"'],
  ['Respostas', '"O Murphy é positivo, sugere colecistite." Para escolher o comando: "Comando dois: …"'],
  ['Encerramento', '"Muito obrigado, terminamos o exame." · "Vou higienizar as mãos."'],
] as const;

/** Escuta contínua (Web Speech API): reinicia sozinha após silêncio e ignora a voz do paciente no alto-falante. */
export function useEscuta({ ativo, ligado, setLigado, onFinal }: { ativo: boolean; ligado: boolean; setLigado: (v: boolean) => void; onFinal: (texto: string) => void }) {
  const [parcial, setParcial] = useState('');
  const [erro, setErro] = useState('');
  const rec = useRef<Rec | null>(null);
  const cb = useRef(onFinal);
  cb.current = onFinal;
  const quer = useRef(false);
  const fimFala = useRef(0);
  const C = Ctor();
  useEffect(() => {
    quer.current = ativo && ligado;
    if (!C) return;
    if (!quer.current) {
      rec.current?.abort();
      rec.current = null;
      setParcial('');
      return;
    }
    const inicia = () => {
      if (!quer.current || rec.current) return;
      const r = new C();
      r.lang = 'pt-BR';
      r.continuous = true;
      r.interimResults = true;
      r.onresult = ev => {
        const falando = typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking;
        if (falando) fimFala.current = Date.now();
        if (falando || Date.now() - fimFala.current < 700) return setParcial('');
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const res = ev.results[i];
          if (res.isFinal) {
            const texto = res[0].transcript.trim();
            if (texto) cb.current(texto);
          } else interim += res[0].transcript;
        }
        setParcial(interim);
      };
      r.onerror = ev => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setErro('Permita o uso do microfone para falar com o paciente.');
          quer.current = false;
          setLigado(false);
        }
      };
      r.onend = () => {
        rec.current = null;
        setParcial('');
        if (quer.current) setTimeout(inicia, 250); // o navegador encerra após silêncio: volta a ouvir
      };
      rec.current = r;
      try {
        r.start();
      } catch {
        rec.current = null;
      }
    };
    setErro('');
    inicia();
    return () => {
      quer.current = false;
      rec.current?.abort();
      rec.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ativo, ligado]);
  return { parcial, erro, suportado: !!C };
}

export function MicEstacao({ ativo, ligado, setLigado, onFala }: { ativo: boolean; ligado: boolean; setLigado: (v: boolean) => void; onFala: (texto: string) => Retorno }) {
  const [retorno, setRetorno] = useState<(Retorno & { texto: string; k: number }) | null>(null);
  const [ajuda, setAjuda] = useState(false);
  const { parcial, erro, suportado } = useEscuta({ ativo, ligado, setLigado, onFinal: texto => setRetorno({ ...onFala(texto), texto, k: Date.now() }) });
  const C = suportado;

  useEffect(() => {
    if (!retorno) return;
    const t = setTimeout(() => setRetorno(null), 4500);
    return () => clearTimeout(t);
  }, [retorno]);

  if (!C || !ativo) return null;
  return (
    <>
      {/* legenda e confirmação */}
      {(parcial || retorno || erro) && (
        <div className="pointer-events-none absolute inset-x-3 top-[4.25rem] z-20 mx-auto flex max-w-xl flex-col items-center gap-1.5">
          {parcial && <p className="rounded-2xl bg-surface/95 px-3.5 py-2 text-center text-[14px] text-ink-2 italic shadow-card backdrop-blur">{parcial}…</p>}
          {retorno && !parcial && (
            <div className="rounded-2xl bg-surface/95 px-3.5 py-2 text-center shadow-card backdrop-blur">
              <p className="text-[13px] text-ink-3">“{retorno.texto}”</p>
              {retorno.ok.length > 0 && <p className="mt-0.5 flex flex-wrap justify-center gap-x-2 text-[13.5px] font-semibold text-good">{retorno.ok.map(o => <span key={o}>✓ {o}</span>)}</p>}
              {retorno.aviso && <p className="mt-0.5 text-[13px] font-medium text-warn">{retorno.aviso}</p>}
            </div>
          )}
          {erro && <p className="rounded-2xl bg-bad px-3.5 py-2 text-[13px] font-medium text-white shadow-card">{erro}</p>}
        </div>
      )}
      {/* botão do microfone */}
      <div className="absolute right-3 bottom-[6.75rem] z-20 flex flex-col items-center gap-1.5 sm:bottom-28">
        <button type="button" aria-label="Exemplos do que falar" onClick={() => setAjuda(true)} className="flex size-9 items-center justify-center rounded-full bg-surface/95 text-ink-2 shadow-card backdrop-blur"><HelpCircle className="size-5" /></button>
        <button type="button" onClick={() => setLigado(!ligado)} aria-pressed={ligado} aria-label={ligado ? 'Microfone ligado: toque para pausar' : 'Ligar o microfone'}
          className={cx('relative flex size-16 items-center justify-center rounded-full shadow-pop transition active:scale-95', ligado ? 'bg-bad text-white' : 'bg-surface text-ink')}>
          {ligado && <span className="absolute inset-0 animate-ping rounded-full bg-bad/40" />}
          {ligado ? <Mic className="relative size-7" /> : <MicOff className="size-7" />}
        </button>
        <span className="rounded-full bg-surface/90 px-2 py-0.5 text-[11px] font-semibold text-ink-2 shadow-card">{ligado ? 'Ouvindo' : 'Pausado'}</span>
      </div>
      {ajuda && (
        <div className="absolute inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" onClick={() => setAjuda(false)}>
          <div className="max-h-[80%] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 text-ink shadow-pop sm:rounded-3xl" onClick={ev => ev.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[16px] font-semibold">Conduza a estação falando</p>
              <button type="button" aria-label="Fechar" onClick={() => setAjuda(false)} className="rounded-lg p-1.5 hover:bg-surface-2"><X className="size-5" /></button>
            </div>
            <p className="mb-3 text-[13.5px] text-ink-2">Fale como na prova. Cada ação reconhecida aparece com ✓. Frases que descrevem achados ou hipóteses viram a resposta do comando.</p>
            <dl className="space-y-2.5">
              {EXEMPLOS.map(([t, x]) => (
                <div key={t}><dt className="text-[12px] font-semibold text-accent uppercase">{t}</dt><dd className="text-[13.5px]">{x}</dd></div>
              ))}
            </dl>
            <p className="mt-3 text-[12px] text-ink-3">Os botões continuam disponíveis. O reconhecimento de voz usa o serviço do navegador (Chrome, Edge, Safari).</p>
          </div>
        </div>
      )}
    </>
  );
}
