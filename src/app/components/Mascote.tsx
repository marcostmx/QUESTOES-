/*
 * Mascotes do Bulha: Tum (B1) e Tá (B2) são as duas barras do logo, acordadas. Tum é a barra alta índigo;
 * Tá é a barra baixa coral, com um topete em forma de pico de pulso. Estilo plano e geométrico: até os olhos
 * são barrinhas. Sem braços: o humor está nos olhos, na boca e no corpo (pula, murcha, estica, inclina).
 * 9 humores; batem "tum-tá" de leve e piscam (sem animação para quem prefere menos movimento).
 */
import type { ReactNode } from 'react';

/** junta classes (local, para o componente não depender do resto da interface) */
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export type Humor = 'feliz' | 'comemorando' | 'pensando' | 'triste' | 'surpreso' | 'acenando' | 'estudando' | 'dormindo' | 'focado';

const TINTA = '#1e1b4b';
const CHAO = 102;
/** detalhes que precisam aparecer no claro e no escuro (z do sono, traços do aceno) */
const DETALHE = '#818cf8';
const TUM = { x: 17, y: 14, w: 32, h: 88, cor: '#4f46e5', tinta: '#110e33' };
const TA = { x: 75, y: 44, w: 32, h: 58, cor: '#fb8b7c', tinta: TINTA, pulso: '#e2604c' };

/** olhos: barrinhas (ou arcos, quando fechados), com deslocamento do olhar e altura por humor */
function Olhos({ x, y, humor, tinta, piscadela, olhar }: { x: number; y: number; humor: Humor; tinta: string; piscadela?: boolean; olhar?: [number, number] }) {
  const E = 6;
  const arco = (xx: number, cima: boolean) => <path key={xx} d={`M${xx - 3.4} ${y + (cima ? 1.2 : -0.6)}q3.4 ${cima ? -4.4 : 3.6} 6.8 0`} fill="none" stroke={tinta} strokeWidth="2.3" strokeLinecap="round" />;
  if (humor === 'comemorando') return <>{[x - E, x + E].map(xx => arco(xx, true))}</>;
  if (humor === 'dormindo') return <>{[x - E, x + E].map(xx => arco(xx, false))}</>;
  const alt = humor === 'surpreso' ? 11.5 : humor === 'triste' ? 6.4 : humor === 'focado' ? 7.6 : humor === 'estudando' ? 7 : 9.5;
  const [dx, dy] = olhar ?? (humor === 'pensando' ? [-1.4, -2.4] : humor === 'triste' ? [0, 1.6] : humor === 'estudando' ? [0, 2.6] : [0, 0]);
  return (
    <g className="mascote-olhos">
      {[x - E, x + E].map((xx, i) =>
        piscadela && i === 1 ? arco(xx, true) : <rect key={xx} x={xx + dx - 2.3} y={y + dy - alt / 2} width="4.6" height={alt} rx="2.3" fill={tinta} />,
      )}
    </g>
  );
}

function Sobrancelhas({ x, y, humor, tinta }: { x: number; y: number; humor: Humor; tinta: string }) {
  const E = 6;
  // triste: ponta de dentro mais alta; focado: ponta de dentro mais baixa; surpreso: retas e altas
  const linhas: Partial<Record<Humor, [number, number]>> = { triste: [-6.4, -9.2], focado: [-8.8, -7.8], surpreso: [-11.4, -11.4] };
  const l = linhas[humor];
  if (!l) return null;
  return (
    <g stroke={tinta} strokeWidth="2" strokeLinecap="round">
      <path d={`M${x - E - 3.6} ${y + l[0]}L${x - E + 2.8} ${y + l[1]}`} />
      <path d={`M${x + E + 3.6} ${y + l[0]}L${x + E - 2.8} ${y + l[1]}`} />
    </g>
  );
}

function Boca({ x, y, humor, tinta }: { x: number; y: number; humor: Humor; tinta: string }) {
  const linha = (d: string) => <path d={d} fill="none" stroke={tinta} strokeWidth="2.2" strokeLinecap="round" />;
  switch (humor) {
    case 'comemorando':
      return (
        <g>
          <path d={`M${x - 5.5} ${y - 1}q5.5 9 11 0z`} fill={tinta} />
          <path d={`M${x - 2.8} ${y + 2.6}q2.8 -2.2 5.6 0q-2.8 2.2 -5.6 0z`} fill="#f87171" />
        </g>
      );
    case 'acenando': return <path d={`M${x - 4.5} ${y - 0.5}q4.5 6.5 9 0z`} fill={tinta} />;
    case 'pensando': return linha(`M${x - 3.2} ${y + 1.2}q2 -1.4 3.4 0t3.4 -.5`);
    case 'triste': return linha(`M${x - 4} ${y + 2.6}q4 -4 8 0`);
    case 'surpreso': return <ellipse cx={x} cy={y + 1.6} rx="2.5" ry="3.3" fill={tinta} />;
    case 'dormindo': return <ellipse cx={x} cy={y + 1.6} rx="1.7" ry="2.1" fill={tinta} />;
    case 'estudando': return linha(`M${x - 3} ${y + 0.6}q3 3 6 0`);
    case 'focado': return linha(`M${x - 3.6} ${y + 1.4}h7.2`);
    default: return linha(`M${x - 4.5} ${y}q4.5 5 9 0`);
  }
}

/** corpo: pula (comemorando), murcha (triste), estica (surpreso), inclina (pensando, dormindo, acenando) */
function pose(humor: Humor, c: number, lado: 1 | -1) {
  const em = (sx: number, sy: number) => `translate(${c} ${CHAO}) scale(${sx} ${sy}) translate(${-c} ${-CHAO})`;
  switch (humor) {
    case 'comemorando': return `translate(0 ${lado === 1 ? -9 : -12})`;
    case 'triste': return em(1.03, 0.93);
    case 'surpreso': return em(0.96, 1.05);
    case 'pensando': return `rotate(${-6 * lado} ${c} ${CHAO})`;
    case 'dormindo': return `rotate(${5 * lado} ${c} ${CHAO})`;
    case 'acenando': return `rotate(${4 * lado} ${c} ${CHAO})`;
    default: return undefined;
  }
}

function Sombra({ c, w, humor }: { c: number; w: number; humor: Humor }) {
  return <ellipse cx={c} cy={CHAO + 1} rx={humor === 'comemorando' ? w * 0.32 : w * 0.48} ry="2.8" fill="#000" opacity=".13" />;
}

/** `so` desenha só um dos dois (para animar separado, figurinhas etc.); a caixa acompanha o personagem */
export function Mascotes({ humor = 'feliz', tamanho = 96, parado = false, so, className }: { humor?: Humor; tamanho?: number; parado?: boolean; so?: 'tum' | 'ta'; className?: string }) {
  const mini = tamanho < 60;
  const tc = TUM.x + TUM.w / 2, ac = TA.x + TA.w / 2;
  const ty = TUM.y + 30, ay = TA.y + 24;
  return (
    <svg viewBox={so === 'tum' ? '6 0 54 120' : so === 'ta' ? '64 0 54 120' : '0 0 120 120'} width={so ? (tamanho * 54) / 120 : tamanho} height={tamanho} className={cx('shrink-0 overflow-visible', !parado && 'mascote-vivo', className)} role="img" aria-label="Tum e Tá, os mascotes do Bulha">
      {humor === 'comemorando' && !so && (
        <g className="mascote-confete">
          <rect x="4" y="12" width="4" height="4" rx="1" fill="#facc15" transform="rotate(20 6 14)" />
          <rect x="58" y="10" width="4" height="4" rx="1" fill="#34d399" transform="rotate(-15 60 12)" />
          <rect x="110" y="26" width="4" height="4" rx="1" fill="#60a5fa" transform="rotate(30 112 28)" />
          <circle cx="64" cy="36" r="2" fill="#f472b6" />
          <circle cx="114" cy="12" r="2" fill="#facc15" />
        </g>
      )}

      {/* Tum */}
      {so !== 'ta' && (
        <g className="mascote-tum">
          <Sombra c={tc} w={TUM.w} humor={humor} />
          <g transform={pose(humor, tc, 1)}>
            <rect className="mascote-corpo" x={TUM.x} y={TUM.y} width={TUM.w} height={TUM.h} rx={TUM.w / 2} fill={TUM.cor} />
            <Olhos x={tc} y={ty} humor={humor} tinta={TUM.tinta} piscadela={humor === 'acenando'} olhar={humor === 'estudando' && !so ? [1.6, 2.6] : undefined} />
            <Sobrancelhas x={tc} y={ty} humor={humor} tinta={TUM.tinta} />
            <Boca x={tc} y={ty + 13} humor={humor} tinta={TUM.tinta} />
          </g>
          {humor === 'acenando' && <path d="M55 22q4 4 3 10M60 18q6 6 4 15" fill="none" stroke={DETALHE} strokeWidth="1.8" strokeLinecap="round" />}
          {humor === 'dormindo' && (
            <g fill={DETALHE} fontFamily="system-ui, sans-serif" fontWeight="800">
              <text x="50" y="14" fontSize="11">z</text>
              <text x="58" y="5" fontSize="8">z</text>
            </g>
          )}
        </g>
      )}

      {/* Tá */}
      {so !== 'tum' && (
        <g className="mascote-ta">
          <Sombra c={ac} w={TA.w} humor={humor} />
          <g transform={pose(humor, ac, -1)}>
            {/* topete: um pico de pulso saindo do alto */}
            <path d={`M${ac - 7} ${TA.y + 1}l4 -2.5l3 -8l3 11l2.5 -3.5`} fill="none" stroke={TA.pulso} strokeWidth={mini ? 3.2 : 2.6} strokeLinecap="round" strokeLinejoin="round" />
            <rect className="mascote-corpo" x={TA.x} y={TA.y} width={TA.w} height={TA.h} rx={TA.w / 2} fill={TA.cor} />
            <Olhos x={ac} y={ay} humor={humor} tinta={TA.tinta} olhar={humor === 'estudando' && !so ? [-2, 2.2] : undefined} />
            <Sobrancelhas x={ac} y={ay} humor={humor} tinta={TA.tinta} />
            <Boca x={ac} y={ay + 12} humor={humor === 'estudando' ? 'feliz' : humor} tinta={TA.tinta} />
          </g>
          {humor === 'pensando' && <text x="110" y="40" fontSize="15" fontWeight="800" fill={TA.pulso} fontFamily="system-ui, sans-serif">?</text>}
        </g>
      )}
      {humor === 'estudando' && !so && (
        // livro aberto no chão, entre os dois; os dois olham para ele
        <g stroke={TINTA} strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
          <path d="M50 100.6L62 103.2L74 100.6L74 102.4L62 105L50 102.4Z" fill={TUM.cor} />
          <path d="M62 101.6Q56.5 98.4 50.6 99.6L50.6 94.6Q56.5 93.4 62 96.6Z" fill="#fff" />
          <path d="M62 101.6Q67.5 98.4 73.4 99.6L73.4 94.6Q67.5 93.4 62 96.6Z" fill="#fff" />
          <path d="M53 96.4Q56 95.8 59.6 97.2M53 98.4Q56 97.8 59.6 99.2M64.4 97.2Q68 95.8 71 96.4M64.4 99.2Q68 97.8 71 98.4" fill="none" strokeWidth=".9" opacity=".45" />
        </g>
      )}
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
