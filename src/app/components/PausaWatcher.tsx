/* Bem-estar: depois de um tempo seguido respondendo questões, sugere uma pausa (ajustável na Conta). */
import { useEffect, useRef, useState } from 'react';
import { Coffee, X } from 'lucide-react';
import { today, usePrefs, useStudy } from '../core/store';

const OCIOSO = 15 * 60_000; // 15 min sem responder = nova sessão de estudo

export function PausaWatcher() {
  const { pausaMin = 50 } = usePrefs();
  const data = useStudy();
  const n = data.days[today()]?.answered ?? 0;
  const ant = useRef(n);
  const inicio = useRef<number | null>(null);
  const ultimo = useRef(0);
  const [aviso, setAviso] = useState(false);

  useEffect(() => {
    if (n === ant.current) return;
    ant.current = n;
    const agora = Date.now();
    if (!inicio.current || agora - ultimo.current > OCIOSO) inicio.current = agora;
    ultimo.current = agora;
    if (pausaMin > 0 && agora - inicio.current >= pausaMin * 60_000) setAviso(true);
  }, [n, pausaMin]);

  if (!aviso) return null;
  const fechar = () => {
    setAviso(false);
    inicio.current = Date.now();
  };
  return (
    <div role="status" className="fixed inset-x-3 bottom-24 z-[60] mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-ink shadow-pop sm:bottom-6">
      <Coffee className="mt-0.5 size-5 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold">Hora de uma pausa?</p>
        <p className="text-[13px] text-ink-2">Você está respondendo há {pausaMin} minutos. Uma pausa de 5 a 10 minutos (água, alongar, olhar longe) ajuda a fixar o que estudou.</p>
        <div className="mt-2.5 flex gap-2">
          <button type="button" onClick={fechar} className="h-8 rounded-lg bg-accent px-3 text-[13px] font-semibold text-accent-ink">Vou pausar</button>
          <button type="button" onClick={fechar} className="h-8 rounded-lg border border-line px-3 text-[13px] font-semibold">Continuar</button>
        </div>
      </div>
      <button type="button" aria-label="Fechar" onClick={fechar} className="rounded-lg p-1 text-ink-3 hover:bg-surface-2"><X className="size-4" /></button>
    </div>
  );
}
