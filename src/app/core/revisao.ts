/** Data da última revisão de cada banco (gerada do git por `npm run datas-revisao`), para mostrar ao aluno. */
import datas from '../../data/revisao.json';

const D = datas as Record<string, Record<string, string>>;
const br = (iso?: string) => (iso ? iso.split('-').reverse().join('/') : null);

export const revisaoBanco = (exam: string, subject: string) => br(D[exam.toLowerCase()]?.[subject]);
export const revisaoOsce = (tipo: 'estacoes' | 'anamnese' = 'estacoes') => br(D.osce?.[tipo]);
