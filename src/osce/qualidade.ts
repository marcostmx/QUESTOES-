/**
 * Qualidade gráfica do 3D: automática pelo aparelho, com ajuste durante o jogo se o quadro cair.
 *  - alta: resolução até 2×, sombras 2048 e oclusão de ambiente (computadores);
 *  - média: resolução até 1,5×, sombras 1024, sem pós-processamento (celulares bons);
 *  - leve: resolução 1×, sombras 512, sem antisserrilhado (celulares modestos).
 */
import { storage } from '../app/core/store';

export type Nivel = 'alta' | 'media' | 'leve';
export type Preferencia = 'auto' | Nivel;
const KEY = 'pr.v2.graficos';

export const lerPreferencia = (): Preferencia => storage.read<Preferencia>(KEY) ?? 'auto';
export const salvarPreferencia = (p: Preferencia) => storage.write(KEY, p);

export function nivelAutomatico(): Nivel {
  const toque = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const fraco = (nav.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
  if (!toque) return fraco ? 'media' : 'alta';
  return fraco ? 'leve' : 'media';
}

export const nivelInicial = (): Nivel => {
  const p = lerPreferencia();
  return p === 'auto' ? nivelAutomatico() : p;
};

export interface Config { pixelRatio: number; sombra: number; posProcesso: boolean; antialias: boolean }
export function config(n: Nivel): Config {
  const dpr = typeof devicePixelRatio === 'number' ? devicePixelRatio : 1;
  if (n === 'alta') return { pixelRatio: Math.min(dpr, 2), sombra: 2048, posProcesso: true, antialias: true };
  if (n === 'media') return { pixelRatio: Math.min(dpr, 1.5), sombra: 1024, posProcesso: false, antialias: true };
  return { pixelRatio: 1, sombra: 512, posProcesso: false, antialias: false };
}

/** Mede o tempo de quadro; pede para baixar o nível quando a média fica abaixo de ~30 fps (só no automático). */
export class Medidor {
  private soma = 0;
  private n = 0;
  private aquecer = 2; // ignora os primeiros 2 s (carregamento)
  constructor(private automatico = lerPreferencia() === 'auto') {}
  /** devolve true quando convém baixar a qualidade */
  quadro(dt: number): boolean {
    if (!this.automatico || dt <= 0 || dt > 0.5) return false;
    if (this.aquecer > 0) {
      this.aquecer -= dt;
      return false;
    }
    this.soma += dt;
    this.n++;
    if (this.soma < 3) return false;
    const fps = this.n / this.soma;
    this.soma = 0;
    this.n = 0;
    return fps < 30;
  }
}

export const abaixo = (n: Nivel): Nivel | null => (n === 'alta' ? 'media' : n === 'media' ? 'leve' : null);
