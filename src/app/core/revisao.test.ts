import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { revisaoBanco, revisaoOsce } from './revisao';

describe('datas de revisão', () => {
  it('todo banco de questões tem data (rode npm run datas-revisao ao criar um arquivo novo)', () => {
    for (const exam of readdirSync('src/data/questions')) {
      for (const f of readdirSync(`src/data/questions/${exam}`).filter(f => f.endsWith('.json'))) {
        expect(revisaoBanco(exam.toUpperCase(), f.replace(/\.json$/, '')), `${exam}/${f}`).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
      }
    }
    expect(revisaoOsce()).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
  });
});
