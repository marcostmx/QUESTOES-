/*
 * Resultado em estilo jogo: 1 a 3 estrelas que aparecem uma a uma, confete (com 2+ estrelas) e um som
 * curto. Some no modo foco; sem confete com "reduzir movimento"; o som tem botão para desligar.
 */
import { useEffect, useRef, useState } from 'react';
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

function confete(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  ctx.scale(dpr, dpr);
  const cores = ['#3b4cca', '#1c7c54', '#e8590c', '#f2b705', '#c2417a', '#0891b2'];
  const ps = Array.from({ length: 130 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120,
    y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 11,
    vy: -6 - Math.random() * 9,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    w: 6 + Math.random() * 6,
    h: 4 + Math.random() * 4,
    c: cores[Math.floor(Math.random() * cores.length)],
  }));
  let raf = 0;
  const inicio = performance.now();
  const passo = (t: number) => {
    const vida = (t - inicio) / 2600;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of ps) {
      p.vy += 0.28;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - vida);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (vida < 1) raf = requestAnimationFrame(passo);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  };
  raf = requestAnimationFrame(passo);
  return () => cancelAnimationFrame(raf);
}

export function Comemoracao({ estrelas, className }: { estrelas: number; className?: string }) {
  const { modoFoco } = usePrefs();
  const [som, setSom] = useState(() => storage.read<boolean>(SOM_KEY) !== false);
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (modoFoco) return;
    if (som) tocar(estrelas);
    const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (estrelas >= 2 && !calmo && cv.current) return confete(cv.current);
    // só na entrada
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (modoFoco) return null;
  return (
    <div className={cx('flex items-center gap-2', className)} role="img" aria-label={`${estrelas} de 3 estrelas`}>
      {[0, 1, 2].map(i => (
        <Star
          key={i}
          className={cx('estrela size-11 drop-shadow-sm sm:size-12', i === 1 && '-translate-y-2', i < estrelas ? 'fill-[#f2b705] text-[#c98f00]' : 'fill-surface-3 text-line-strong')}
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
        className="ml-2 self-start rounded-lg p-1.5 text-ink-3 hover:bg-surface-2 hover:text-ink"
        aria-label={som ? 'Desligar sons de resultado' : 'Ligar sons de resultado'}
        title={som ? 'Desligar sons' : 'Ligar sons'}
      >
        {som ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
      </button>
      <canvas ref={cv} className="pointer-events-none fixed inset-0 z-[60] size-full" aria-hidden />
    </div>
  );
}
