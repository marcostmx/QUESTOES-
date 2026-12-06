import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { acertou, alternativas, buscar, CORPO, itensQuiz, NOMES_BASE, PASTA, sistemasDe, sortear, termoDeBusca, type Camada, type CamadaId } from '../catalogo';

const camada = (id: CamadaId) => CORPO.M.find(c => c.id === id)!;
const partes = (c: Camada) => c.partes.map((peca, indice) => ({ camada: c.id, indice, peca }));

describe('catálogo da anatomia 3D', () => {
  it('tem o corpo masculino detalhado e o feminino, com os arquivos no lugar e do tamanho certo', () => {
    expect(CORPO.M.map(c => c.id)).toEqual(['pele', 'esqueleto', 'musculos', 'orgaos', 'vasos', 'nervos', 'ligamentos']);
    expect(CORPO.F.map(c => c.id)).toEqual(['pele', 'esqueleto', 'musculos', 'orgaos', 'vasos', 'nervos']);
    const total = CORPO.M.reduce((a, c) => a + c.partes.length, 0);
    expect(total).toBeGreaterThan(1600);
    for (const c of [...CORPO.M, ...CORPO.F]) {
      let bytes = 0;
      for (const a of c.arquivos) {
        const f = 'public' + PASTA + a;
        expect(existsSync(f), f).toBe(true);
        bytes += statSync(f).size;
      }
      expect(bytes, c.id).toBe(c.bytes);
    }
  });

  it('todas as peças têm nome em português e chave única por camada', () => {
    for (const c of [...CORPO.M, ...CORPO.F]) {
      expect(new Set(c.partes.map(p => p.k)).size, c.id).toBe(c.partes.length);
      for (const p of c.partes) expect(p.pt, p.k).toMatch(/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/);
    }
    // o corpo feminino usa os nomes do corpo simplificado
    for (const c of CORPO.F) for (const p of c.partes) expect(NOMES_BASE[p.k], p.k).toBeDefined();
    expect(CORPO.F.find(c => c.id === 'orgaos')!.partes.map(p => p.pt)).toEqual(expect.arrayContaining(['Útero', 'Ovário direito', 'Tubas uterinas', 'Vagina']));
  });

  it('classifica as peças nos sistemas de estudo', () => {
    const org = camada('orgaos');
    const sis = (nome: string) => {
      const p = org.partes.find(x => x.pt === nome)!;
      expect(p, nome).toBeDefined();
      return sistemasDe(p, 'orgaos');
    };
    expect(sis('Pâncreas')).toEqual(expect.arrayContaining(['digestorio', 'endocrino']));
    expect(sis('Rim direito')).toEqual(['urinario']);
    expect(sis('Testículo direito')).toEqual(expect.arrayContaining(['reprodutor', 'endocrino']));
    expect(sis('Hipófise')).toEqual(['endocrino']);
    expect(sis('Traqueia')).toEqual(['respiratorio']);
    expect(sis('Estômago')).toEqual(['digestorio']);
    expect(sistemasDe(camada('esqueleto').partes[0], 'esqueleto')).toContain('locomotor');
    expect(sistemasDe(camada('vasos').partes[0], 'vasos')).toContain('cardiovascular');
  });

  it('busca sem acento e põe primeiro quem começa com o termo', () => {
    const r = buscar(CORPO.M, 'pancreas');
    expect(r[0].peca.pt).toBe('Pâncreas');
    expect(buscar(CORPO.M, 'femur direito')[0].peca.pt).toBe('Fêmur direito');
    expect(buscar(CORPO.M, 'x')).toEqual([]);
  });

  it('termo para procurar questões tira lado e detalhes', () => {
    expect(termoDeBusca('Rim direito')).toBe('Rim');
    expect(termoDeBusca('Áxis (C2)')).toBe('Áxis');
    expect(termoDeBusca('Segmento II do fígado')).toBe('fígado');
    expect(termoDeBusca('Glândula suprarrenal esquerda')).toBe('Glândula suprarrenal');
  });

  it('quiz: órgãos inteiros valem por qualquer parte, ligamentos ficam de fora', () => {
    const itens = itensQuiz(partes(camada('orgaos')));
    const figado = itens.find(i => i.rotulo === 'Fígado')!;
    expect(figado.alvos.length).toBeGreaterThan(5);
    const segmento = figado.alvos[2];
    expect(acertou(figado, segmento, 'Segmento V do fígado')).toBe(true);
    expect(acertou(figado, { camada: 'orgaos', indice: 0 }, 'Giro pós-central direito')).toBe(false);
    expect(itens.some(i => i.tipo === 'ligament')).toBe(false);
    // o mesmo nome em outra peça também vale (ex.: peça repetida)
    const est = itens.find(i => i.rotulo === 'Estômago')!;
    expect(acertou(est, { camada: 'orgaos', indice: 999 }, 'Estômago')).toBe(true);
  });

  it('quiz: sorteio pelo peso, sem repetir os recentes, e quatro opções distintas com a certa', () => {
    const itens = itensQuiz(partes(camada('orgaos')));
    let seq = 0;
    const rnd = () => ((seq = (seq * 9301 + 49297) % 233280) / 233280);
    const vistos = new Map<string, number>();
    for (let i = 0; i < 400; i++) {
      const it = sortear(itens, [], rnd)!;
      vistos.set(it.tipo, (vistos.get(it.tipo) ?? 0) + 1);
    }
    expect(vistos.size).toBeGreaterThan(1);
    const um = itens[5];
    expect(sortear([um, itens[6]], [um.id], rnd)).toBe(itens[6]);
    const ops = alternativas(um, itens, rnd);
    expect(ops).toHaveLength(4);
    expect(new Set(ops).size).toBe(4);
    expect(ops).toContain(um.rotulo);
  });

  it('o catálogo gerado registra a origem fixa dos modelos', () => {
    const j = JSON.parse(readFileSync('src/data/anatomia/catalogo.json', 'utf8'));
    expect(j.origem).toBe('abussola-med-models@1.2.0');
    expect(existsSync('public/anatomia/v2/ATTRIBUTION.md')).toBe(true);
  });
});
