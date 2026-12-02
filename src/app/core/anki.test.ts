import { describe, expect, it } from 'vitest';
import type { Question } from '../../data/schema';
import { arquivoAnki, notaDeCartao, notaDeQuestao } from './anki';

const q = {
  id: 'pr2-fisio-001', subject: 'fisiopatologia', topic: 'Doença inflamatória intestinal', format: 'mcq',
  stem: 'Assinale a **INCORRETA** sobre a RCU <b>(0,5)</b>:\nleia com atenção', options: ['A < B', 'Transmural', 'Contínua'], answerIndex: 1,
  explanation: 'Transmural é da doença de Crohn; a RCU é "mucosa".',
} as unknown as Question;

describe('exportação para o Anki', () => {
  it('monta frente com alternativas e verso com gabarito e explicação, escapando HTML', () => {
    const n = notaDeQuestao(q, 'Fisiopatologia', 'https://x/#/questao/pr2-fisio-001');
    expect(n.frente).toContain('<b>INCORRETA</b>');
    expect(n.frente).toContain('A) A &lt; B<br>B) Transmural');
    expect(n.frente).not.toContain('<b>(0,5)</b>');
    expect(n.frente).toContain('<br>leia com atenção');
    expect(n.verso).toContain('<b>B) Transmural</b>');
    expect(n.etiquetas).toEqual(['EstudoPR', 'questao', 'Fisiopatologia', 'Doenca_inflamatoria_intestinal']);
  });
  it('cartão do OSCE vira nota com etiqueta de origem', () => {
    const n = notaDeCartao({ id: 'o:ab:x', origem: 'osce', titulo: 'OSCE · abertura e fechamento', frente: 'Que etapa?', verso: 'Higienizar as mãos', extra: 'Sequência…' });
    expect(n.etiquetas).toEqual(['EstudoPR', 'osce', 'OSCE']);
    expect(n.verso).toBe('<p><b>Higienizar as mãos</b></p><p>Sequência…</p>');
  });
  it('arquivo: cabeçalho do Anki, uma linha por nota, aspas dobradas quando preciso', () => {
    const txt = arquivoAnki([{ frente: 'F\tum', verso: 'diz "oi"', etiquetas: ['a', 'b'] }], 'Estudo PR::Teste');
    const linhas = txt.trimEnd().split('\n');
    expect(linhas.slice(0, 5)).toEqual(['#separator:tab', '#html:true', '#notetype:Basic', '#deck:Estudo PR::Teste', '#tags column:3']);
    expect(linhas[5]).toBe('F um\t"diz ""oi"""\ta b');
    expect(linhas).toHaveLength(6);
  });
});
