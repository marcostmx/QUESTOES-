/*
 * Mascotes do Bulha: Tum (B1, alto, índigo, de óculos e estetoscópio, o estudioso) e Tá (B2, baixinha, coral,
 * com topete e um coração no peito, a animada). Desenhados em SVG, com 9 humores; batem "tum-tá" de leve e
 * piscam (sem animação para quem prefere menos movimento). Abaixo de 60 px entra a versão simplificada:
 * olhos maiores, óculos mais finos, sem bochechas, estetoscópio e coração (que viram ruído pequenos).
 */
import { useId, type ReactNode } from 'react';

/** junta classes (local, para o componente não depender do resto da interface) */
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export type Humor = 'feliz' | 'comemorando' | 'pensando' | 'triste' | 'surpreso' | 'acenando' | 'estudando' | 'dormindo' | 'focado';

const TINTA = '#1e1b4b';
/** detalhes que precisam aparecer no claro e no escuro (z do sono, traços do aceno) */
const DETALHE = '#818cf8';
const TUM = { corpo: '#5b51e8', braco: '#4338ca', mao: '#4f46e5', pe: '#312e81', bochecha: '#c4b5fd' };
const TA = { corpo: '#fb8370', sombra: '#ef6a55', braco: '#e65c47', mao: '#f0705b', pe: '#c2412f', bochecha: '#fda4af' };

type Olhar = [number, number];
const OLHAR: Partial<Record<Humor, Olhar>> = { pensando: [-1.6, -2], triste: [0, 1.6], estudando: [0, 1.8] };

function Olho({ x, y, humor, branco = 5, olhar }: { x: number; y: number; humor: Humor; branco?: number; olhar?: Olhar }) {
  if (humor === 'comemorando') return <path d={`M${x - 4} ${y + 1.5}q4 -5.5 8 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
  if (humor === 'dormindo') return <path d={`M${x - 4} ${y}q4 3.4 8 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
  const [dx, dy] = olhar ?? OLHAR[humor] ?? [0.4, 0.4];
  const r = humor === 'surpreso' ? 1.9 : humor === 'focado' ? 2.3 : 2.6;
  return (
    <g>
      <ellipse cx={x} cy={y} rx={branco} ry={branco + (humor === 'surpreso' ? 1.4 : humor === 'focado' ? 0.2 : 0.8)} fill="#fff" />
      <circle cx={x + dx} cy={y + dy} r={r} fill={TINTA} />
      <circle cx={x + dx + 0.9} cy={y + dy - 1} r={0.8} fill="#fff" />
    </g>
  );
}

/** triste: ponta de dentro mais alta; focado: ponta de dentro mais baixa */
function Sobrancelha({ x, y, lado, focado }: { x: number; y: number; lado: 1 | -1; focado?: boolean }) {
  const [fora, dentro] = focado ? [-10.8, -9.6] : [-8, -11];
  return <path d={`M${x - 4.5 * lado} ${y + fora}L${x + 3.5 * lado} ${y + dentro}`} stroke={TINTA} strokeWidth="2" strokeLinecap="round" />;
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
    case 'acenando':
      return <path d={`M${x - 5} ${y - 0.5}q5 7 10 0z`} fill={TINTA} />;
    case 'pensando':
      return <path d={`M${x - 3} ${y + 1.5}q2 -1.5 3.5 0t3.5 -0.5`} fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />;
    case 'triste':
      return <path d={`M${x - 4.5} ${y + 3}q4.5 -4.5 9 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
    case 'surpreso':
      return <ellipse cx={x} cy={y + 1.5} rx="2.6" ry="3.4" fill={TINTA} />;
    case 'dormindo':
      return <ellipse cx={x} cy={y + 2} rx="1.7" ry="2.1" fill={TINTA} />;
    case 'estudando':
      return <path d={`M${x - 3.5} ${y + 0.5}q3.5 3.5 7 0`} fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />;
    case 'focado':
      return <path d={`M${x - 4} ${y + 1.2}q4 2.6 8 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
    default:
      return <path d={`M${x - 5} ${y}q5 5.5 10 0`} fill="none" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />;
  }
}

/* ---------- braços: traço do ombro até a mão, com a mão redonda na ponta ---------- */
interface Braco { d: string; mao: [number, number] }
const reto = (x1: number, y1: number, x2: number, y2: number): Braco => ({ d: `M${x1} ${y1}L${x2} ${y2}`, mao: [x2, y2] });
const curvo = (x1: number, y1: number, cx1: number, cy1: number, x2: number, y2: number): Braco => ({ d: `M${x1} ${y1}Q${cx1} ${cy1} ${x2} ${y2}`, mao: [x2, y2] });

/** braços atrás do corpo e na frente dele (mão no queixo, segurando o livro) */
const BRACOS_TUM: Record<Humor, { atras: Braco[]; frente?: Braco[] }> = {
  feliz: { atras: [reto(9, 72, 2, 84), reto(53, 72, 60, 84)] },
  comemorando: { atras: [reto(9, 70, 1, 55), reto(53, 70, 61, 55)] },
  pensando: { atras: [reto(9, 74, 5, 88)], frente: [curvo(50, 80, 46, 72, 37, 65)] },
  triste: { atras: [reto(9, 74, 7, 90), reto(53, 74, 55, 90)] },
  surpreso: { atras: [reto(9, 70, 0, 66), reto(53, 70, 62, 66)] },
  acenando: { atras: [reto(9, 72, 2, 84), reto(53, 70, 62, 53)] },
  estudando: { atras: [], frente: [curvo(11, 72, 10, 86, 18, 86), curvo(51, 72, 52, 86, 44, 86)] },
  dormindo: { atras: [reto(9, 74, 7, 90), reto(53, 74, 55, 90)] },
  focado: { atras: [reto(9, 72, 3, 86), reto(53, 72, 59, 86)] },
};
const BRACOS_TA: Record<Humor, { atras: Braco[]; frente?: Braco[] }> = {
  feliz: { atras: [reto(69, 88, 63, 98), reto(111, 88, 117, 98)] },
  comemorando: { atras: [reto(69, 86, 62, 72), reto(111, 86, 118, 72)] },
  pensando: { atras: [reto(69, 90, 66, 102)], frente: [curvo(110, 94, 110, 86, 101, 88)] },
  triste: { atras: [reto(69, 90, 67, 104), reto(111, 90, 113, 104)] },
  surpreso: { atras: [reto(69, 86, 61, 82), reto(111, 86, 119, 82)] },
  acenando: { atras: [reto(69, 86, 60, 72), reto(111, 88, 117, 98)] },
  estudando: { atras: [reto(69, 88, 63, 98), reto(111, 88, 117, 98)] },
  dormindo: { atras: [reto(69, 90, 67, 104), reto(111, 90, 113, 104)] },
  focado: { atras: [reto(69, 88, 63, 100), reto(111, 88, 117, 100)] },
};

function Bracos({ lista, cor, mao, mini }: { lista: Braco[]; cor: string; mao: string; mini: boolean }) {
  return (
    <>
      {lista.map((b, i) => (
        <g key={i}>
          <path d={b.d} stroke={cor} strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <circle cx={b.mao[0]} cy={b.mao[1]} r={mini ? 3.8 : 3.6} fill={mao} />
        </g>
      ))}
    </>
  );
}

/** `so` desenha só um dos dois (para animar separado, figurinhas etc.); a caixa acompanha o personagem */
export function Mascotes({ humor = 'feliz', tamanho = 96, parado = false, so, className }: { humor?: Humor; tamanho?: number; parado?: boolean; so?: 'tum' | 'ta'; className?: string }) {
  const id = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const mini = tamanho < 60;
  const olhoAberto = humor !== 'comemorando' && humor !== 'dormindo';
  const bt = BRACOS_TUM[humor], ba = BRACOS_TA[humor];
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
        <ellipse className="mascote-corpo" cx="23" cy="112" rx="8" ry="3.6" fill={TUM.pe} />
        <ellipse className="mascote-corpo" cx="39" cy="112" rx="8" ry="3.6" fill={TUM.pe} />
        <Bracos lista={bt.atras} cor={TUM.braco} mao={TUM.mao} mini={mini} />
        <rect className="mascote-corpo" x="8" y="16" width="46" height="95" rx="23" fill={TUM.corpo} />
        <rect x="8" y="16" width="14" height="95" fill="#fff" opacity=".12" clipPath={`url(#${id}-tum)`} />
        {!mini && (
          <>
            <circle cx="15.5" cy="54" r="4" fill={TUM.bochecha} opacity=".6" />
            <circle cx="46.5" cy="54" r="4" fill={TUM.bochecha} opacity=".6" />
            {/* estetoscópio no pescoço */}
            <path d="M12.5 58C14 73 22 80 31 80C40 80 48 73 49.5 58" fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
            <path d="M31 80C31 86 33 90 36.5 92" fill="none" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
            <circle cx="38.5" cy="93.5" r="3.6" fill="#e2e8f0" stroke={TINTA} strokeWidth="1.6" />
          </>
        )}
        <g className={cx(olhoAberto && 'mascote-olhos')}>
          <Olho x={23} y={42} humor={humor} branco={mini ? 5.4 : 4.6} />
          <Olho x={39} y={42} humor={humor} branco={mini ? 5.4 : 4.6} />
        </g>
        {/* óculos */}
        <circle cx="23" cy="42" r={mini ? 8.2 : 7.8} fill="none" stroke={TINTA} strokeWidth={mini ? 1.3 : 1.8} />
        <circle cx="39" cy="42" r={mini ? 8.2 : 7.8} fill="none" stroke={TINTA} strokeWidth={mini ? 1.3 : 1.8} />
        <path d="M29.5 40.5q1.5 -1.6 3 0" fill="none" stroke={TINTA} strokeWidth={mini ? 1.3 : 1.8} />
        {(humor === 'triste' || humor === 'focado') && (
          <>
            <Sobrancelha x={23} y={41} lado={1} focado={humor === 'focado'} />
            <Sobrancelha x={39} y={41} lado={-1} focado={humor === 'focado'} />
          </>
        )}
        <Boca x={31} y={57} humor={humor} />
        {humor === 'estudando' && (
          // livro aberto para ele, a capa para quem vê: um traçado de ECG
          <g>
            <rect x="16" y="73" width="30" height="19" rx="2.5" fill="#fde68a" stroke={TINTA} strokeWidth="1.6" />
            <path d="M31 73v19" stroke={TINTA} strokeWidth="1.2" opacity=".5" />
            <path d="M19 83h4l2 -4l2.5 8l2 -4h11" fill="none" stroke={TINTA} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        )}
        {bt.frente && <Bracos lista={bt.frente} cor={TUM.braco} mao={TUM.mao} mini={mini} />}
        {humor === 'acenando' && <path d="M66 45q4 4 2 10M70 42q5 6 2.5 14" fill="none" stroke={DETALHE} strokeWidth="1.8" strokeLinecap="round" />}
        {humor === 'dormindo' && (
          <g fill={DETALHE} fontFamily="system-ui, sans-serif" fontWeight="800">
            <text x="50" y="16" fontSize="11">z</text>
            <text x="58" y="7" fontSize="8">z</text>
          </g>
        )}
      </g>}

      {/* Tá */}
      {so !== 'tum' && <g className="mascote-ta">
        <ellipse cx="81" cy="112" rx="7.5" ry="3.4" fill={TA.pe} />
        <ellipse cx="99" cy="112" rx="7.5" ry="3.4" fill={TA.pe} />
        <Bracos lista={ba.atras} cor={TA.braco} mao={TA.mao} mini={mini} />
        {/* topete (maior na versão pequena, para não sumir) */}
        <path d={mini ? 'M88 50C84 36 94 30 101 36C95 37 94 43 94 50Z' : 'M89 50C86 40 93 34 99 38C94 39 93 44 93 50Z'} fill={TA.sombra} />
        <rect className="mascote-corpo" x="68" y="46" width="44" height="65" rx="22" fill={TA.corpo} />
        <rect x="68" y="46" width="13" height="65" fill="#fff" opacity=".15" clipPath={`url(#${id}-ta)`} />
        {!mini && (
          <>
            <circle cx="75" cy="81" r="3.8" fill={TA.bochecha} opacity=".7" />
            <circle cx="105" cy="81" r="3.8" fill={TA.bochecha} opacity=".7" />
            {/* coração no peito */}
            <path d="M90 102.5c-4.2 -3 -6.6 -5.1 -6.6 -7.7a3.3 3.3 0 0 1 6.6 -1.1a3.3 3.3 0 0 1 6.6 1.1c0 2.6 -2.4 4.7 -6.6 7.7z" fill="#fff" opacity=".9" />
          </>
        )}
        <g className={cx(olhoAberto && 'mascote-olhos')}>
          <Olho x={82} y={70} humor={humor} branco={mini ? 5.8 : 5} olhar={humor === 'estudando' && !so ? [-1.8, 0.6] : undefined} />
          <Olho x={98} y={70} humor={humor} branco={mini ? 5.8 : 5} olhar={humor === 'estudando' && !so ? [-1.8, 0.6] : undefined} />
        </g>
        {(humor === 'triste' || humor === 'focado') && (
          <>
            <Sobrancelha x={82} y={70} lado={1} focado={humor === 'focado'} />
            <Sobrancelha x={98} y={70} lado={-1} focado={humor === 'focado'} />
          </>
        )}
        <Boca x={90} y={83} humor={humor === 'estudando' ? 'feliz' : humor} />
        {ba.frente && <Bracos lista={ba.frente} cor={TA.braco} mao={TA.mao} mini={mini} />}
        {humor === 'acenando' && so === 'ta' && <path d="M57 64q-4 4 -2 10" fill="none" stroke={DETALHE} strokeWidth="1.8" strokeLinecap="round" />}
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
