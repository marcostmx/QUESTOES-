/*
 * Resultado: 1 a 3 estrelas discretas e um som curto opcional (desligado por padrão). Some no modo foco.
 */
import { useEffect, useState } from 'react';
import { Star, Volume2, VolumeX } from 'lucide-react';
import { storage, usePrefs } from '../core/store';
import { cx } from '../ui';

const SOM_KEY = 'pr.v2.sons';

/** Estrelas por fração de acerto (0–1). */
export const estrelasDe = (fracao: number) => (fracao >= 0.85 ? 3 : fracao >= 0.65 ? 2 : fracao >= 0.4 ? 1 : 0);

function tocar(estrelas: number) {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ac = new Ctx();
    // arpejo curto: uma nota por estrela, a última mais longa
    const notas = [523.25, 659.25, 783.99, 1046.5].slice(0, Math.max(1, estrelas) + 1);
    notas.forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      const t = ac.currentTime + 0.35 + i * 0.32;
      const dur = i === notas.length - 1 ? 0.5 : 0.18;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
    setTimeout(() => void ac.close(), 3000);
  } catch {
    /* sem áudio: segue sem som */
  }
}

export function Comemoracao({ estrelas, className }: { estrelas: number; className?: string }) {
  const { modoFoco } = usePrefs();
  const [som, setSom] = useState(() => storage.read<boolean>(SOM_KEY) === true);
    useEffect(() => {
    if (modoFoco) return;
    if (som) tocar(estrelas);
    // só na entrada
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (modoFoco) return null;
  return (
    <div className={cx('flex items-center gap-2', className)} role="img" aria-label={`${estrelas} de 3 estrelas`}>
      {[0, 1, 2].map(i => (
        <Star
          key={i}
          className={cx('estrela size-7', i < estrelas ? 'fill-[#d4a72c] text-[#b08410]' : 'fill-surface-3 text-line-strong')}
          style={{ animationDelay: `${0.25 + i * 0.32}s` }}
          strokeWidth={1.5}
        />
      ))}
      <button
        type="button"
        onClick={() => {
          storage.write(SOM_KEY, !som);
          setSom(!som);
        }}
        className="ml-2 flex size-11 shrink-0 items-center justify-center self-start rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink"
        aria-label={som ? 'Desligar sons de resultado' : 'Ligar sons de resultado'}
        title={som ? 'Desligar sons' : 'Ligar sons'}
      >
        {som ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
      </button>
    </div>
  );
}
