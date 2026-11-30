/* Bem-estar: depois de um tempo seguido respondendo questões, sugere uma pausa (ajustável na Conta). */
import { useEffect, useRef, useState } from 'react';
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

  if (!aviso) return null;
  const fechar = () => {
    setAviso(null);
    inicio.current = Date.now();
  };
  return (
    <div role="status" className="fixed inset-x-3 bottom-24 z-[60] mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-line bg-surface p-4 text-ink shadow-pop sm:bottom-6">
      {aviso === 'sono' ? <Moon className="mt-0.5 size-5 shrink-0 text-accent" /> : <Coffee className="mt-0.5 size-5 shrink-0 text-accent" />}
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold">{aviso === 'sono' ? 'Já passou da meia-noite' : 'Hora de uma pausa?'}</p>
        <p className="text-[13px] text-ink-2">
          {aviso === 'sono'
            ? 'É dormindo que a memória do que você estudou se consolida. Se puder, feche por hoje: suas revisões estarão aqui amanhã.'
            : `Você está respondendo há ${pausaMin} minutos. Uma pausa de 5 a 10 minutos (água, alongar, olhar longe) ajuda a fixar o que estudou.`}
        </p>
        <div className="mt-2.5 flex gap-2">
          <button type="button" onClick={fechar} className="h-8 rounded-lg bg-accent px-3 text-[13px] font-semibold text-accent-ink">{aviso === 'sono' ? 'Vou dormir' : 'Vou pausar'}</button>
          <button type="button" onClick={fechar} className="h-8 rounded-lg border border-line px-3 text-[13px] font-semibold">Continuar</button>
        </div>
      </div>
      <button type="button" aria-label="Fechar" onClick={fechar} className="rounded-lg p-1 text-ink-3 hover:bg-surface-2"><X className="size-4" /></button>
    </div>
  );
}
