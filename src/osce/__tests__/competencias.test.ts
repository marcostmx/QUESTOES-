import { describe, expect, it } from 'vitest';
import data from '../../data/osce/stations.json';
import { corrigir, novaTentativa, type Estacao, type Item } from '../engine';
import { competenciaDoItem, porCompetencia, relatorio } from '../competencias';
import type { OsceRecord } from '../history';

const E = data as unknown as Estacao[];

describe('relatório por competência', () => {
  it('classifica os itens da correção', () => {
    expect(competenciaDoItem({ grupo: 'Abertura', auto: true })).toBe('comunicacao');
    expect(competenciaDoItem({ grupo: 'Encerramento', auto: true })).toBe('comunicacao');
    expect(competenciaDoItem({ grupo: 'Técnica', auto: true })).toBe('tecnica');
    expect(competenciaDoItem({ grupo: 'Comandos', auto: true })).toBe('exame');
    expect(competenciaDoItem({ grupo: 'Comandos', chave: 2 })).toBe('raciocinio');
  });
  it('tentativa vazia: zero onde há itens automáticos; respostas pendentes ficam de fora', () => {
    for (const e of E.filter(x => x.tipo !== 'discussao').slice(0, 40)) {
      const r = corrigir(e, novaTentativa(e), {});
      const c = porCompetencia(r.itens);
      expect(c.comunicacao).toBe(0);
      expect(c.raciocinio).toBeUndefined();
    }
  });
  it('pondera por peso e meio ponto no parcial', () => {
    const it = (grupo: Item['grupo'], status: Item['status'], peso: number, chave?: number): Item => ({ grupo, label: '', status, peso, auto: chave == null, chave });
    expect(porCompetencia([it('Comandos', 'fez', 2), it('Comandos', 'parcial', 2), it('Comandos', 'fez', 1, 0), it('Abertura', 'nao', 1)])).toEqual({ exame: 75, raciocinio: 100, comunicacao: 0 });
  });
  it('média, tendência e pior competência', () => {
    const hist: OsceRecord[] = Array.from({ length: 10 }, (_, i) => ({ key: String(i), id: 'ABD-01', date: i, nota: 50, pendentes: 0, comp: { exame: i < 5 ? 40 : 80, comunicacao: 90 } }));
    const r = relatorio(hist);
    const ex = r.linhas.find(l => l.id === 'exame')!;
    expect(ex.media).toBe(60);
    expect(ex.recente).toBe(80); // as mais recentes têm data maior
    expect(ex.anterior).toBe(40);
    expect(r.pior?.id).toBe('exame');
    expect(r.linhas.find(l => l.id === 'tecnica')!.media).toBeNull();
  });
});
