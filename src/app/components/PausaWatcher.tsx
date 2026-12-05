/* Bem-estar: depois de um tempo seguido respondendo questões, sugere uma pausa (ajustável na Conta). */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Coffee, Moon, X } from 'lucide-react';
import { storage, today, usePrefs, useStudy } from '../core/store';

const OCIOSO = 15 * 60_000; // 15 min sem responder = nova sessão de estudo
const SONO_KEY = 'pr.v2.aviso-sono';
/** madrugada: entre meia-noite e 5h */
export const ehMadrugada = (d: Date) => d.getHours() < 5;

export function PausaWatcher() {
  const { pausaMin = 50 } = usePrefs();
  const data = useStudy();
  const n = data.days[today()]?.answered ?? 0;
  const ant = useRef(n);
  const inicio = useRef<number | null>(null);
  const ultimo = useRef(0);
  const [aviso, setAviso] = useState<'pausa' | 'sono' | null>(null);

  useEffect(() => {
    if (n === ant.current) return;
    ant.current = n;
    const agora = Date.now();
    if (!inicio.current || agora - ultimo.current > OCIOSO) inicio.current = agora;
    ultimo.current = agora;
    // estudando de madrugada: um lembrete de sono por noite (respeita quem desligou os lembretes)
    const noite = today();
    if (pausaMin > 0 && ehMadrugada(new Date(agora)) && storage.read<string>(SONO_KEY) !== noite) {
      storage.write(SONO_KEY, noite);
      setAviso('sono');
      return;
    }
    if (pausaMin > 0 && agora - inicio.current >= pausaMin * 60_000) setAviso('pausa');
  }, [n, pausaMin]);

  // fica logo acima da barra fixa do rodapé (navegação ou botões da sessão), quando ela existe na tela
  const [rodape, setRodape] = useState(0);
  useLayoutEffect(() => {
    if (!aviso) return;
    const medir = () => setRodape(Math.max(0, ...[...document.querySelectorAll('[data-barra-inferior]')].map(el => el.getBoundingClientRect().height)));
    medir();
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [aviso]);

  if (!aviso) return null;
  const fechar = () => {
    setAviso(null);
    inicio.current = Date.now();
  };
  return (
    <div role="status" style={{ bottom: rodape ? rodape + 12 : 'calc(12px + env(safe-area-inset-bottom))' }} className="fixed inset-x-3 z-[45] mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-ink shadow-pop">
      {aviso === 'sono' ? <Moon className="mt-0.5 size-5 shrink-0 text-accent" /> : <Coffee className="mt-0.5 size-5 shrink-0 text-accent" />}
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold">{aviso === 'sono' ? 'Já passou da meia-noite' : 'Hora de uma pausa?'}</p>
        <p className="text-[13px] text-ink-2">
          {aviso === 'sono'
            ? 'É dormindo que a memória do que você estudou se consolida. Se puder, feche por hoje: suas revisões estarão aqui amanhã.'
            : `Você está respondendo há ${pausaMin} minutos. Uma pausa de 5 a 10 minutos (água, alongar, olhar longe) ajuda a fixar o que estudou.`}
        </p>
        <div className="mt-2.5 flex gap-2">
          <button type="button" onClick={fechar} className="h-11 rounded-xl bg-accent px-4 text-[13px] font-semibold text-accent-ink">{aviso === 'sono' ? 'Vou dormir' : 'Vou pausar'}</button>
          <button type="button" onClick={fechar} className="h-11 rounded-xl border border-line px-4 text-[13px] font-semibold">Continuar</button>
        </div>
      </div>
      <button type="button" aria-label="Fechar" onClick={fechar} className="-mt-2.5 -mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-3 hover:bg-surface-2"><X className="size-4" /></button>
    </div>
  );
}
