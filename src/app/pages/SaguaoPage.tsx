/* Saguão 3D do hospital-escola: ande com o seu avatar até a porta da área que quer abrir. Tela cheia. */
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, DoorOpen, Eye, PersonStanding } from 'lucide-react';
import { Joystick } from '../../osce/Joystick';
import { Saguao, type Destino } from '../../saguao/mundo';
import { itemVisual, useRpg } from '../core/rpg';
import { href, navigate } from '../router';
import { BarraStatus } from '../components/BarraStatus';
import { cx } from '../ui';

const cor = (hex: string | undefined, padrao: number) => (hex ? parseInt(hex.slice(1), 16) : padrao);

export default function SaguaoPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const mundo = useRef<Saguao | null>(null);
  const rpg = useRpg();
  const [perto, setPerto] = useState<Destino | null>(null);
  const [erro, setErro] = useState(false);
  const [toque] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  const [dica, setDica] = useState(true);
  const [primeira, setPrimeira] = useState(true);

  useEffect(() => {
    if (!canvas.current) return;
    try {
      const v = rpg.visual;
      mundo.current = new Saguao(canvas.current, {
        aparencia: {
          jaleco: cor(itemVisual(v?.jaleco ?? '')?.cor, 0xf7f7f5),
          esteto: cor(itemVisual(v?.esteto ?? '')?.cor, 0x263238),
          pele: 0xe0ac69,
          cabelo: 0x3b2a1e,
          longo: false,
        },
        onPerto: setPerto,
      });
      setPrimeira(mundo.current.emPrimeiraPessoa);
      if (import.meta.env.DEV) Object.assign(canvas.current, { __mundo: mundo.current });
    } catch {
      setErro(true);
    }
    const t = setTimeout(() => setDica(false), 7000);
    return () => {
      clearTimeout(t);
      mundo.current?.destruir();
      mundo.current = null;
    };
    // a aparência é lida só ao entrar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entrar = () => perto && mundo.current?.entrar(() => navigate(perto.rota));
  useEffect(() => {
    const k = (e: KeyboardEvent) => (e.key === 'Enter' || e.key.toLowerCase() === 'e') && entrar();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#dfe7ee] text-ink">
      <canvas ref={canvas} className="block size-full touch-none outline-none" aria-label="Saguão do hospital-escola em 3D. Ande até uma porta para entrar." />
      {erro && (
        <div className="absolute inset-x-4 top-24 rounded-2xl border border-line bg-surface p-4 text-[14px]">
          Não foi possível abrir o 3D neste aparelho. <a className="font-semibold text-accent underline" href={href('')}>Voltar ao início</a>
        </div>
      )}

      <header className="safe-top pointer-events-none absolute inset-x-0 top-0 flex items-start gap-2 px-3 py-2">
        <a href={href('')} aria-label="Voltar" className="pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-surface/95 shadow-[0_1px_0_var(--lip)] backdrop-blur">
          <ArrowLeft className="size-5" />
        </a>
        <div className="pointer-events-auto min-w-0 flex-1 sm:max-w-[420px]">
          <BarraStatus />
        </div>
        <button type="button" onClick={() => mundo.current && setPrimeira(mundo.current.alternarCamera())}
          aria-label={primeira ? 'Ver o avatar (terceira pessoa)' : 'Ver pelos olhos do avatar (primeira pessoa)'}
          className="pointer-events-auto ml-auto flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface/95 px-3 text-[13px] font-semibold shadow-[0_1px_0_var(--lip)] backdrop-blur">
          {primeira ? <PersonStanding className="size-5" /> : <Eye className="size-5" />}
          <span className="hidden sm:inline">{primeira ? '3ª pessoa' : '1ª pessoa'}</span>
        </button>
      </header>

      {dica && !perto && (
        <p className="pointer-events-none absolute inset-x-0 top-[72px] mx-auto w-fit max-w-[92%] rounded-full bg-ink/75 px-4 py-2 text-center text-[12.5px] text-white backdrop-blur">
          {toque ? 'Joystick para andar · arraste a tela para olhar em volta · toque no chão para ir até lá' : 'WASD ou setas para andar · Shift corre · arraste para olhar · clique no chão para ir até lá'}
        </p>
      )}

      {perto && (
        <div className="absolute inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-10 mx-auto max-w-sm sm:bottom-6">
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface/95 p-3 shadow-lg backdrop-blur" style={{ borderLeft: `6px solid ${perto.cor}` }}>
            <div className="min-w-0 flex-1">
              <p className="font-display text-[17px] leading-tight">{perto.nome}</p>
              <p className="text-[12.5px] text-ink-3">{perto.sub}</p>
            </div>
            <button type="button" onClick={entrar}
              className="flex h-11 items-center gap-1.5 rounded-xl bg-accent px-4 text-[14.5px] font-semibold text-accent-ink shadow-[0_1px_0_var(--accent-deep)] active:translate-y-px active:shadow-none">
              <DoorOpen className="size-4" /> Entrar{!toque && <kbd className="ml-1 rounded bg-white/20 px-1 font-mono text-[11px]">E</kbd>}
            </button>
          </div>
        </div>
      )}

      {toque && (
        <div className={cx('absolute bottom-[calc(env(safe-area-inset-bottom)+20px)] left-5 transition-opacity', perto && 'bottom-[calc(env(safe-area-inset-bottom)+104px)]')}>
          <Joystick onMove={(x, y) => mundo.current?.joystick(x, y)} />
        </div>
      )}
    </div>
  );
}
