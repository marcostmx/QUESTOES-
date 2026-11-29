import { describe, expect, it } from 'vitest';
import { abaixo, config, Medidor } from '../qualidade';

describe('qualidade gráfica', () => {
  it('níveis do mais pesado ao mais leve', () => {
    expect(config('alta').posProcesso).toBe(true);
    expect(config('media').posProcesso).toBe(false);
    expect(config('leve').pixelRatio).toBe(1);
    expect(config('leve').sombra).toBeLessThan(config('media').sombra);
    expect(abaixo('alta')).toBe('media');
    expect(abaixo('leve')).toBeNull();
  });
  it('pede para baixar só quando o quadro cai abaixo de 30 fps', () => {
    const rapido = new Medidor(true);
    let pediu = false;
    for (let i = 0; i < 400; i++) pediu ||= rapido.quadro(1 / 60);
    expect(pediu).toBe(false);
    const lento = new Medidor(true);
    for (let i = 0; i < 200; i++) pediu ||= lento.quadro(1 / 20);
    expect(pediu).toBe(true);
    const manual = new Medidor(false);
    expect(Array.from({ length: 200 }, () => manual.quadro(1 / 10)).some(Boolean)).toBe(false);
  });
});
