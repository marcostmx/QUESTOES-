import type React from 'react';
import { B1, B2, CORES, PALAVRA, PALAVRA_CAIXA, SLOGAN } from '../core/marca';

const caixa = `${PALAVRA_CAIXA.x} ${PALAVRA_CAIXA.y} ${PALAVRA_CAIXA.w} ${PALAVRA_CAIXA.h}`;

/** só o símbolo; `cor1`/`cor2` trocam as cores das bulhas */
export function Simbolo({ className, cor1, cor2 }: { className?: string; cor1?: string; cor2?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x={B1.x} y={B1.y} width={B1.w} height={B1.h} rx={B1.w / 2} fill={cor1 ?? 'var(--bulha-1)'} />
      <rect x={B2.x} y={B2.y} width={B2.w} height={B2.h} rx={B2.w / 2} fill={cor2 ?? 'var(--bulha-2)'} />
    </svg>
  );
}

/** ícone do app: quadrado arredondado em índigo com as bulhas */
export function IconeApp({ className, estilo }: { className?: string; estilo?: React.CSSProperties }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-[28%] ${className ?? ''}`} style={{ background: `linear-gradient(160deg, ${CORES.iconeDe}, ${CORES.iconeAte})`, ...estilo }}>
      <Simbolo className="size-[70%]" cor1="#fff" cor2={CORES.b2Escuro} />
    </span>
  );
}

/** o nome “bulha” em vetor; herda a cor do texto ou usa a cor da marca */
export function Palavra({ className, cor, estilo }: { className?: string; cor?: string; estilo?: React.CSSProperties }) {
  return (
    <svg viewBox={caixa} className={className} style={estilo} role="img" aria-label="Bulha">
      <path d={PALAVRA} fill={cor ?? 'var(--bulha-palavra)'} />
    </svg>
  );
}

/** logo completo: ícone + nome (+ slogan opcional); `tamanho` é a altura do ícone em px */
export function Logo({ tamanho = 36, slogan = false, className }: { tamanho?: number; slogan?: boolean; className?: string }) {
  const altPalavra = Math.round(tamanho * (slogan ? 0.52 : 0.6));
  return (
    <span className={`inline-flex items-center ${className ?? ''}`} style={{ gap: tamanho * 0.3 }}>
      <IconeApp className="" estilo={{ width: tamanho, height: tamanho }} />
      <span className="flex flex-col items-start" style={{ gap: tamanho * 0.12 }}>
        <Palavra estilo={{ height: altPalavra, width: (altPalavra * PALAVRA_CAIXA.w) / PALAVRA_CAIXA.h }} />
        {slogan && <span className="block text-[11.5px] leading-none font-semibold text-[var(--bulha-1)]">{SLOGAN}</span>}
      </span>
    </span>
  );
}
