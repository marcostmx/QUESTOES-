/* Sons curtos da Jornada (sintetizados, sem arquivos). Desligáveis; preferência salva no aparelho. */
import { audioCtx } from '../../osce/sfx';
import { storage } from './store';

const KEY = 'pr.v2.rpg.som';
export const somLigado = () => storage.read<boolean>(KEY) ?? true;
export const ligarSom = (v: boolean) => storage.write(KEY, v);

function nota(freq: number, ini: number, dur: number, tipo: OscillatorType = 'triangle', vol = 0.08) {
  const ctx = audioCtx();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = tipo;
  o.frequency.value = freq;
  const t = ctx.currentTime + ini;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}
const toca = (f: () => void) => {
  if (!somLigado()) return;
  try {
    f();
  } catch { /* sem áudio */ }
};
export const somRpg = {
  acerto: () => toca(() => { nota(523, 0, 0.12); nota(784, 0.08, 0.16); }),
  critico: () => toca(() => { nota(523, 0, 0.1, 'square', 0.06); nota(784, 0.07, 0.1, 'square', 0.06); nota(1047, 0.14, 0.22, 'square', 0.06); }),
  dano: () => toca(() => { nota(196, 0, 0.22, 'sawtooth', 0.07); nota(147, 0.12, 0.28, 'sawtooth', 0.06); }),
  vitoria: () => toca(() => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.11, 0.3))),
  derrota: () => toca(() => [392, 330, 262].forEach((f, i) => nota(f, i * 0.16, 0.35, 'sine'))),
};
