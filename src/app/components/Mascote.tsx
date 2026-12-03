/*
 * Mascotes do Bulha: Tum (B1, alto, índigo, de óculos, o estudioso) e Tá (B2, baixinha, coral, com topete, a
 * animada). Desenhados em SVG, com 5 humores; batem "tum-tá" de leve (sem animação para quem prefere menos movimento).
 */
import { useId, type ReactNode } from 'react';

/** junta classes (local, para o componente não depender do resto da interface) */
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export type Humor = 'feliz' | 'comemorando' | 'pensando' | 'triste' | 'surpreso';

const TINTA = '#1e1b4b';
const TUM = { corpo: '#5b51e8', sombra: '#3f37c9', braco: '#4338ca', pe: '#312e81' };
const TA = { corpo: '#fb8370', sombra: '#ef6a55', braco: '#e65c47', pe: '#c2412f' };

function Olho({ x, y, humor, branco = 5 }: { x: number; y: number; humor: Humor; branco?: number }) {
  if (humor === 'comemorando') return <path d={`M${x - 4} ${y + 1.5}q4 -5.5 8 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
  const [dx, dy] = humor === 'pensando' ? [-1.6, -2] : humor === 'triste' ? [0, 1.6] : [0.4, 0.4];
  const r = humor === 'surpreso' ? 1.9 : 2.6;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={branco} ry={branco + (humor === 'surpreso' ? 1.4 : 0.8)} fill="#fff" />
      <circle cx={x + dx} cy={y + dy} r={r} fill={TINTA} />
      <circle cx={x + dx + 0.9} cy={y + dy - 1} r={0.8} fill="#fff" />
    </g>
  );
}

function Sobrancelha({ x, y, lado }: { x: number; y: number; lado: 1 | -1 }) {
  // triste: ponta de dentro mais alta
  return <path d={`M${x - 4.5 * lado} ${y - 8}L${x + 3.5 * lado} ${y - 11}`} stroke={TINTA} strokeWidth="2" strokeLinecap="round" />;
}

function Boca({ x, y, humor }: { x: number; y: number; humor: Humor }) {
  switch (humor) {
    case 'comemorando':
      return (
        <g>
          <path d={`M${x - 6} ${y - 1}q6 10 12 0z`} fill={TINTA} />
          <path d={`M${x - 3} ${y + 3.2}q3 -2.4 6 0q-3 2.4 -6 0z`} fill="#f87171" />
        </g>
      );
    case 'pensando':
      return <path d={`M${x - 3} ${y + 1.5}q2 -1.5 3.5 0t3.5 -0.5`} fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />;
    case 'triste':
      return <path d={`M${x - 4.5} ${y + 3}q4.5 -4.5 9 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
    case 'surpreso':
      return <ellipse cx={x} cy={y + 1.5} rx="2.6" ry="3.4" fill={TINTA} />;
    default:
      return <path d={`M${x - 5} ${y}q5 5.5 10 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
  }
}

/** braço que passa na frente do corpo (mão no queixo / coçando a cabeça) */
const FRENTE_TUM: Partial<Record<Humor, string>> = { pensando: 'M50 78Q44 72 37 64' };
const FRENTE_TA: Partial<Record<Humor, string>> = { pensando: 'M108 90Q114 74 104 58' };

/** braços: [ombro esquerdo → mão, ombro direito → mão] por humor */
const BRACOS_TUM: Record<Humor, string> = {
  feliz: 'M9 72L2 84M53 72L60 84',
  comemorando: 'M9 70L1 55M53 70L61 55',
  pensando: 'M9 74L5 88',
  triste: 'M9 74L7 90M53 74L55 90',
  surpreso: 'M9 70L0 66M53 70L62 66',
};
const BRACOS_TA: Record<Humor, string> = {
  feliz: 'M69 88L63 98M111 88L117 98',
  comemorando: 'M69 86L62 72M111 86L118 72',
  pensando: 'M69 90L66 102',
  triste: 'M69 90L67 104M111 90L113 104',
  surpreso: 'M69 86L61 82M111 86L119 82',
};

/** `so` desenha só um dos dois (para animar separado, figurinhas etc.); a caixa acompanha o personagem */
export function Mascotes({ humor = 'feliz', tamanho = 96, parado = false, so, className }: { humor?: Humor; tamanho?: number; parado?: boolean; so?: 'tum' | 'ta'; className?: string }) {
  const id = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg viewBox={so === 'tum' ? '0 0 64 120' : so === 'ta' ? '56 0 64 120' : '0 0 120 120'} width={so ? (tamanho * 64) / 120 : tamanho} height={tamanho} className={cx('shrink-0 overflow-visible', !parado && 'mascote-vivo', className)} role="img" aria-label="Tum e Tá, os mascotes do Bulha">
      <defs>
        <clipPath id={`${id}-tum`}><rect x="8" y="16" width="46" height="95" rx="23" /></clipPath>
        <clipPath id={`${id}-ta`}><rect x="68" y="46" width="44" height="65" rx="22" /></clipPath>
      </defs>
      {humor === 'comemorando' && !so && (
        <g className="mascote-confete">
          <rect x="2" y="14" width="4" height="4" rx="1" fill="#facc15" transform="rotate(20 4 16)" />
          <rect x="60" y="8" width="4" height="4" rx="1" fill="#34d399" transform="rotate(-15 62 10)" />
          <rect x="112" y="30" width="4" height="4" rx="1" fill="#60a5fa" transform="rotate(30 114 32)" />
          <circle cx="64" cy="30" r="2" fill="#f472b6" />
          <circle cx="116" cy="14" r="2" fill="#facc15" />
        </g>
      )}
      {humor === 'pensando' && so !== 'tum' && <text x="104" y="44" fontSize="16" fontWeight="800" fill={TA.sombra} fontFamily="system-ui, sans-serif">?</text>}

      {/* Tum */}
      {so !== 'ta' && <g className="mascote-tum">
        <ellipse cx="23" cy="112" rx="8" ry="3.6" fill={TUM.pe} />
        <ellipse cx="39" cy="112" rx="8" ry="3.6" fill={TUM.pe} />
        <path d={BRACOS_TUM[humor]} stroke={TUM.braco} strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <rect x="8" y="16" width="46" height="95" rx="23" fill={TUM.corpo} />
        <rect x="8" y="16" width="14" height="95" fill="#fff" opacity=".12" clipPath={`url(#${id}-tum)`} />
        <circle cx="15.5" cy="54" r="4" fill="#f9a8d4" opacity=".55" />
        <circle cx="46.5" cy="54" r="4" fill="#f9a8d4" opacity=".55" />
        <Olho x={23} y={42} humor={humor} branco={4.6} />
        <Olho x={39} y={42} humor={humor} branco={4.6} />
        {/* óculos */}
        <circle cx="23" cy="42" r="7.8" fill="none" stroke={TINTA} strokeWidth="1.8" />
        <circle cx="39" cy="42" r="7.8" fill="none" stroke={TINTA} strokeWidth="1.8" />
        <path d="M29.5 40.5q1.5 -1.6 3 0" fill="none" stroke={TINTA} strokeWidth="1.8" />
        {humor === 'triste' && (
          <>
            <Sobrancelha x={23} y={41} lado={1} />
            <Sobrancelha x={39} y={41} lado={-1} />
          </>
        )}
        <Boca x={31} y={57} humor={humor} />
        {FRENTE_TUM[humor] && <path d={FRENTE_TUM[humor]} stroke={TUM.braco} strokeWidth="5.5" strokeLinecap="round" fill="none" />}
        {humor === 'pensando' && <circle cx="37" cy="64" r="3.6" fill={TUM.braco} />}
      </g>}

      {/* Tá */}
      {so !== 'tum' && <g className="mascote-ta">
        <ellipse cx="81" cy="112" rx="7.5" ry="3.4" fill={TA.pe} />
        <ellipse cx="99" cy="112" rx="7.5" ry="3.4" fill={TA.pe} />
        <path d={BRACOS_TA[humor]} stroke={TA.braco} strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M89 50C86 40 93 34 99 38C94 39 93 44 93 50Z" fill={TA.sombra} />
        <rect x="68" y="46" width="44" height="65" rx="22" fill={TA.corpo} />
        <rect x="68" y="46" width="13" height="65" fill="#fff" opacity=".15" clipPath={`url(#${id}-ta)`} />
        <circle cx="75" cy="81" r="3.8" fill="#fda4af" opacity=".7" />
        <circle cx="105" cy="81" r="3.8" fill="#fda4af" opacity=".7" />
        <Olho x={82} y={70} humor={humor} />
        <Olho x={98} y={70} humor={humor} />
        {humor === 'triste' && (
          <>
            <Sobrancelha x={82} y={70} lado={1} />
            <Sobrancelha x={98} y={70} lado={-1} />
          </>
        )}
        <Boca x={90} y={83} humor={humor} />
        {FRENTE_TA[humor] && <path d={FRENTE_TA[humor]} stroke={TA.braco} strokeWidth="5.5" strokeLinecap="round" fill="none" />}
        {humor === 'pensando' && <circle cx="104" cy="58" r="3.6" fill={TA.braco} />}
      </g>}
    </svg>
  );
}

/** mascotes com um balão de fala ao lado */
export function MascoteFala({ humor, children, tamanho = 84, className }: { humor?: Humor; children: ReactNode; tamanho?: number; className?: string }) {
  return (
    <div className={cx('flex items-end gap-3', className)}>
      <Mascotes humor={humor} tamanho={tamanho} />
      <div className="relative mb-3 min-w-0 rounded-2xl rounded-bl-md border border-line bg-surface px-3.5 py-2.5 text-[14px] leading-snug text-ink shadow-[var(--shadow)]">{children}</div>
    </div>
  );
}
