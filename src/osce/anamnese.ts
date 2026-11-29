/**
 * Estações de anamnese dirigida (comunicação): o aluno escolhe perguntas de um banco comum, o paciente
 * responde pelo roteiro do caso, e no fim o aluno dá a hipótese, os diferenciais e a conduta inicial.
 * O banco de perguntas é público; os casos (respostas, checklist e gabarito) vêm do servidor.
 */
export type Categoria = 'Comunicação' | 'Queixa e história' | 'Sintomas associados' | 'Antecedentes e hábitos';
export interface PerguntaBanco { id: string; cat: Categoria; texto: string; padrao?: string }

export const BANCO: PerguntaBanco[] = [
  // comunicação (atitudes; o paciente reage)
  { id: 'c-apresentar', cat: 'Comunicação', texto: 'Apresentar-se (nome e função)', padrao: 'Prazer.' },
  { id: 'c-nome', cat: 'Comunicação', texto: 'Confirmar o nome e a idade do paciente' },
  { id: 'c-aberta', cat: 'Comunicação', texto: 'Pergunta aberta: "O que traz o(a) senhor(a) aqui hoje?"' },
  { id: 'c-empatia', cat: 'Comunicação', texto: 'Acolher: "Imagino que esteja preocupado(a), vou ajudar."', padrao: 'Obrigado(a), doutor(a).' },
  { id: 'c-ideias', cat: 'Comunicação', texto: 'Perguntar o que o paciente acha que é e o que mais o preocupa' },
  { id: 'c-resumo', cat: 'Comunicação', texto: 'Resumir o que entendeu e confirmar com o paciente', padrao: 'Isso mesmo.' },
  { id: 'c-duvidas', cat: 'Comunicação', texto: 'Perguntar se ficou alguma dúvida', padrao: 'Não, está claro.' },
  { id: 'c-proximos', cat: 'Comunicação', texto: 'Explicar os próximos passos (exame físico e exames)', padrao: 'Tudo bem, pode fazer.' },
  // queixa e história da doença atual
  { id: 'h-inicio', cat: 'Queixa e história', texto: 'Quando começou?' },
  { id: 'h-modo', cat: 'Queixa e história', texto: 'Começou de repente ou aos poucos? O que estava fazendo?' },
  { id: 'h-local', cat: 'Queixa e história', texto: 'Onde exatamente dói? Mostre com o dedo.' },
  { id: 'h-irradia', cat: 'Queixa e história', texto: 'A dor vai para algum outro lugar?', padrao: 'Não, fica só ali.' },
  { id: 'h-carater', cat: 'Queixa e história', texto: 'Como é a dor? (aperto, pontada, queimação, cólica…)' },
  { id: 'h-intensidade', cat: 'Queixa e história', texto: 'De 0 a 10, qual a intensidade?' },
  { id: 'h-piora', cat: 'Queixa e história', texto: 'O que piora?', padrao: 'Nada em especial.' },
  { id: 'h-melhora', cat: 'Queixa e história', texto: 'O que melhora? Tomou algum remédio?', padrao: 'Nada melhorou.' },
  { id: 'h-evolucao', cat: 'Queixa e história', texto: 'Desde que começou, melhorou, piorou ou está igual?' },
  { id: 'h-previos', cat: 'Queixa e história', texto: 'Já teve isso antes?', padrao: 'Não, nunca.' },
  { id: 'h-sinc-circ', cat: 'Queixa e história', texto: 'O que estava fazendo quando desmaiou? Estava em pé, sentado, fazendo esforço?', padrao: 'Não desmaiei.' },
  { id: 'h-sinc-prodromo', cat: 'Queixa e história', texto: 'Antes de apagar sentiu algo? (calor, enjoo, vista escurecendo, coração disparado)', padrao: 'Não desmaiei.' },
  { id: 'h-sinc-recup', cat: 'Queixa e história', texto: 'Como acordou? Ficou confuso, mordeu a língua ou perdeu urina?', padrao: 'Não desmaiei.' },
  { id: 'h-sinc-testemunha', cat: 'Queixa e história', texto: 'Alguém viu? Quanto tempo ficou desacordado? Teve abalos?', padrao: 'Não desmaiei.' },
  // sintomas associados
  { id: 's-febre', cat: 'Sintomas associados', texto: 'Teve febre ou calafrios?', padrao: 'Não.' },
  { id: 's-nausea', cat: 'Sintomas associados', texto: 'Náuseas ou vômitos?', padrao: 'Não.' },
  { id: 's-dispneia', cat: 'Sintomas associados', texto: 'Falta de ar?', padrao: 'Não.' },
  { id: 's-ortopneia', cat: 'Sintomas associados', texto: 'Consegue dormir deitado reto? Acorda à noite sem ar?', padrao: 'Durmo bem, deitado.' },
  { id: 's-edema', cat: 'Sintomas associados', texto: 'As pernas ou os pés estão inchados?', padrao: 'Não.' },
  { id: 's-peso', cat: 'Sintomas associados', texto: 'Ganhou ou perdeu peso nos últimos dias?', padrao: 'Não reparei mudança.' },
  { id: 's-dortoracica', cat: 'Sintomas associados', texto: 'Sentiu dor ou aperto no peito?', padrao: 'Não.' },
  { id: 's-sudorese', cat: 'Sintomas associados', texto: 'Suou frio?', padrao: 'Não.' },
  { id: 's-sincope', cat: 'Sintomas associados', texto: 'Desmaiou, sentiu palpitação ou tontura?', padrao: 'Não.' },
  { id: 's-intestino', cat: 'Sintomas associados', texto: 'Como está o intestino? Diarreia, sangue nas fezes, gases?', padrao: 'Normal.' },
  { id: 's-urina', cat: 'Sintomas associados', texto: 'Dor ou ardor para urinar? Sangue na urina?', padrao: 'Não.' },
  { id: 's-apetite', cat: 'Sintomas associados', texto: 'Como está o apetite?', padrao: 'Normal.' },
  { id: 's-gineco', cat: 'Sintomas associados', texto: 'Data da última menstruação? Corrimento ou sangramento?', padrao: 'Não se aplica.' },
  { id: 's-neuro', cat: 'Sintomas associados', texto: 'Fraqueza, formigamento, dificuldade para falar ou alteração na visão?', padrao: 'Não.' },
  { id: 's-meningeo', cat: 'Sintomas associados', texto: 'O pescoço está duro? A luz incomoda?', padrao: 'Não.' },
  { id: 's-tosse', cat: 'Sintomas associados', texto: 'Tosse ou catarro?', padrao: 'Não.' },
  { id: 's-dorso', cat: 'Sintomas associados', texto: 'A dor passa para as costas, como se rasgasse?', padrao: 'Não.' },
  { id: 's-perna', cat: 'Sintomas associados', texto: 'Inchaço ou dor na panturrilha? Viagem longa ou cirurgia recente?', padrao: 'Não.' },
  // antecedentes e hábitos
  { id: 'a-doencas', cat: 'Antecedentes e hábitos', texto: 'Tem alguma doença? (pressão, diabetes, colesterol…)', padrao: 'Não que eu saiba.' },
  { id: 'a-cirurgias', cat: 'Antecedentes e hábitos', texto: 'Já fez alguma cirurgia ou internação?', padrao: 'Não.' },
  { id: 'a-meds', cat: 'Antecedentes e hábitos', texto: 'Usa algum remédio?', padrao: 'Não uso nada.' },
  { id: 'a-alergias', cat: 'Antecedentes e hábitos', texto: 'Tem alergia a algum medicamento?', padrao: 'Não.' },
  { id: 'a-familia', cat: 'Antecedentes e hábitos', texto: 'Alguém da família tem ou teve doença do coração, derrame ou câncer?', padrao: 'Não que eu saiba.' },
  { id: 'a-tabaco', cat: 'Antecedentes e hábitos', texto: 'Fuma ou já fumou?', padrao: 'Não.' },
  { id: 'a-alcool', cat: 'Antecedentes e hábitos', texto: 'Bebe? Quanto?', padrao: 'Socialmente, pouco.' },
  { id: 'a-drogas', cat: 'Antecedentes e hábitos', texto: 'Usa alguma droga (cocaína, outras)?', padrao: 'Não.' },
  { id: 'a-sexual', cat: 'Antecedentes e hábitos', texto: 'Vida sexual: tem parceria? Usa preservativo ou anticoncepcional?', padrao: 'Prefiro não falar disso agora.' },
  { id: 'a-trabalho', cat: 'Antecedentes e hábitos', texto: 'Com o que trabalha? Mora com quem?' },
];
export const CATEGORIAS: Categoria[] = ['Comunicação', 'Queixa e história', 'Sintomas associados', 'Antecedentes e hábitos'];
const POR_ID = new Map(BANCO.map(p => [p.id, p]));
export const pergunta = (id: string) => POR_ID.get(id);

export type Bloco = 'comunicacao' | 'historia' | 'alarme' | 'antecedentes';
export interface ItemAnamnese { texto: string; bloco: Bloco; qualquer: string[]; pts: number; antesDe?: string }
export interface Escolha { pergunta: string; opcoes: string[]; certas: number[]; explicacao: string }
export interface CasoAnamnese {
  id: string;
  titulo: string;
  sistema: string;
  minutos: number;
  porta: string;
  paciente: { nome: string; idade: number; sexo: 'M' | 'F' };
  respostas: Record<string, string>;
  itens: ItemAnamnese[];
  hipotese: Escolha;
  diferenciais: Escolha;
  conduta: Escolha;
  pontoChave: string;
}
export interface IndiceAnamnese { id: string; titulo: string; sistema: string; minutos: number; porta: string; paciente: CasoAnamnese['paciente'] }

/** resposta do paciente: a do roteiro, ou a padrão da pergunta, ou "não sei" */
export const responder = (c: CasoAnamnese, id: string) => c.respostas[id] ?? pergunta(id)?.padrao ?? 'Não sei dizer, doutor(a).';

export interface Correcao {
  itens: { texto: string; bloco: Bloco; pts: number; feito: boolean; detalhe?: string }[];
  escolhas: { titulo: string; pts: number; obtido: number; marcadas: number[]; e: Escolha }[];
  nota: number;
  comp: { comunicacao?: number; anamnese?: number; raciocinio?: number };
}

const NOMES_BLOCO: Record<Bloco, string> = { comunicacao: 'Comunicação', historia: 'Caracterização da queixa', alarme: 'Sinais de alarme', antecedentes: 'Antecedentes e hábitos' };
export const nomeBloco = (b: Bloco) => NOMES_BLOCO[b];

/** pontuação de uma escolha: única = tudo ou nada; múltipla = proporcional aos acertos, descontando os erros */
export function pontuarEscolha(e: Escolha, marcadas: number[], pts: number) {
  if (e.certas.length === 1) return marcadas.length === 1 && marcadas[0] === e.certas[0] ? pts : 0;
  const certas = marcadas.filter(m => e.certas.includes(m)).length;
  const erradas = marcadas.length - certas;
  return Math.max(0, Math.round(((certas - erradas) / e.certas.length) * pts * 100) / 100);
}

/** corrige: `feitas` = ids na ordem em que o aluno perguntou */
export function corrigirAnamnese(c: CasoAnamnese, feitas: string[], marcas: { hipotese: number[]; diferenciais: number[]; conduta: number[] }): Correcao {
  const pos = (id: string) => feitas.indexOf(id);
  const itens = c.itens.map(it => {
    const i = Math.min(...it.qualquer.map(pos).filter(x => x >= 0));
    let feito = Number.isFinite(i);
    let detalhe: string | undefined;
    if (feito && it.antesDe) {
      const j = pos(it.antesDe);
      if (j >= 0 && j < i) {
        feito = false;
        detalhe = 'Feito, mas fora de hora (deveria vir antes).';
      }
    }
    return { texto: it.texto, bloco: it.bloco, pts: it.pts, feito, detalhe };
  });
  const escolhas = [
    { titulo: 'Hipótese principal', pts: 2, e: c.hipotese, marcadas: marcas.hipotese },
    { titulo: 'Diagnósticos diferenciais', pts: 1, e: c.diferenciais, marcadas: marcas.diferenciais },
    { titulo: 'Conduta inicial', pts: 1, e: c.conduta, marcadas: marcas.conduta },
  ].map(x => ({ ...x, obtido: pontuarEscolha(x.e, x.marcadas, x.pts) }));
  const total = itens.reduce((a, i) => a + i.pts, 0) + escolhas.reduce((a, x) => a + x.pts, 0);
  const got = itens.reduce((a, i) => a + (i.feito ? i.pts : 0), 0) + escolhas.reduce((a, x) => a + x.obtido, 0);
  const pct = (l: { pts: number; v: number }[]) => {
    const t = l.reduce((a, x) => a + x.pts, 0);
    return t ? Math.round((l.reduce((a, x) => a + x.v, 0) / t) * 100) : undefined;
  };
  return {
    itens,
    escolhas,
    nota: Math.round((got / total) * 100),
    comp: {
      comunicacao: pct(itens.filter(i => i.bloco === 'comunicacao').map(i => ({ pts: i.pts, v: i.feito ? i.pts : 0 }))),
      anamnese: pct(itens.filter(i => i.bloco !== 'comunicacao').map(i => ({ pts: i.pts, v: i.feito ? i.pts : 0 }))),
      raciocinio: pct(escolhas.map(x => ({ pts: x.pts, v: x.obtido }))),
    },
  };
}

export const indiceAnamnese = (cs: CasoAnamnese[]): IndiceAnamnese[] => cs.map(c => ({ id: c.id, titulo: c.titulo, sistema: c.sistema, minutos: c.minutos, porta: c.porta, paciente: c.paciente }));
