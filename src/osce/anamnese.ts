/**
 * Estações de anamnese dirigida (comunicação): o aluno escolhe perguntas de um banco comum, o paciente
 * responde pelo roteiro do caso, e no fim o aluno dá a hipótese, os diferenciais e a conduta inicial.
 * O banco de perguntas é público; os casos (respostas, checklist e gabarito) vêm do servidor.
 */
export type Categoria = 'Comunicação' | 'Queixa e história' | 'Sintomas associados' | 'Antecedentes e hábitos' | 'Notícia difícil' | 'Orientação de alta';
/** rx: como a fala costuma ser dita (texto sem acentos), para falas próprias de um caso */
export interface PerguntaBanco { id: string; cat: Categoria; texto: string; padrao?: string; rx?: string }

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
  { id: 's-sela', cat: 'Sintomas associados', texto: 'Sente dormência entre as pernas, na região onde se senta?', padrao: 'Não.' },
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

export type Bloco = 'comunicacao' | 'historia' | 'alarme' | 'antecedentes' | 'spikes' | 'alta';
/** evitar: pontua quando o aluno NÃO faz a ação (ex.: falsa promessa) */
export interface ItemAnamnese { texto: string; bloco: Bloco; qualquer: string[]; pts: number; antesDe?: string; evitar?: boolean }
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
  /** falas próprias do caso e grupos de perguntas exibidos (padrão: todos os do banco comum) */
  extras?: PerguntaBanco[];
  categorias?: Categoria[];
  /** títulos das três perguntas finais (padrão: hipótese, diferenciais e conduta) */
  rotulos?: [string, string, string];
}
export interface IndiceAnamnese { id: string; titulo: string; sistema: string; minutos: number; porta: string; paciente: CasoAnamnese['paciente'] }

/** resposta do paciente: a do roteiro, ou a padrão da pergunta, ou "não sei" */
export const bancoDoCaso = (c: Pick<CasoAnamnese, 'extras' | 'categorias'>): PerguntaBanco[] => {
  const todas = [...BANCO, ...(c.extras ?? [])];
  return c.categorias ? todas.filter(p => c.categorias!.includes(p.cat)) : todas;
};
export const perguntaDoCaso = (c: Pick<CasoAnamnese, 'extras'>, id: string) => pergunta(id) ?? c.extras?.find(p => p.id === id);
export const responder = (c: CasoAnamnese, id: string) => c.respostas[id] ?? perguntaDoCaso(c, id)?.padrao ?? 'Não sei dizer, doutor(a).';

export interface Correcao {
  itens: { texto: string; bloco: Bloco; pts: number; feito: boolean; detalhe?: string }[];
  escolhas: { titulo: string; pts: number; obtido: number; marcadas: number[]; e: Escolha }[];
  nota: number;
  comp: { comunicacao?: number; anamnese?: number; raciocinio?: number };
}

const NOMES_BLOCO: Record<Bloco, string> = { comunicacao: 'Comunicação', spikes: 'Protocolo SPIKES', alta: 'Orientações de alta', historia: 'Caracterização da queixa', alarme: 'Sinais de alarme', antecedentes: 'Antecedentes e hábitos' };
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
    if (it.evitar) return { texto: it.texto, bloco: it.bloco, pts: it.pts, feito: !Number.isFinite(i), detalhe: Number.isFinite(i) ? 'Você fez o que devia evitar.' : undefined };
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
    { titulo: c.rotulos?.[0] ?? 'Hipótese principal', pts: 2, e: c.hipotese, marcadas: marcas.hipotese },
    { titulo: c.rotulos?.[1] ?? 'Diagnósticos diferenciais', pts: 1, e: c.diferenciais, marcadas: marcas.diferenciais },
    { titulo: c.rotulos?.[2] ?? 'Conduta inicial', pts: 1, e: c.conduta, marcadas: marcas.conduta },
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
      comunicacao: pct(itens.filter(i => i.bloco === 'comunicacao' || i.bloco === 'spikes' || i.bloco === 'alta').map(i => ({ pts: i.pts, v: i.feito ? i.pts : 0 }))),
      anamnese: pct(itens.filter(i => i.bloco !== 'comunicacao' && i.bloco !== 'spikes' && i.bloco !== 'alta').map(i => ({ pts: i.pts, v: i.feito ? i.pts : 0 }))),
      raciocinio: pct(escolhas.map(x => ({ pts: x.pts, v: x.obtido }))),
    },
  };
}

export const indiceAnamnese = (cs: CasoAnamnese[]): IndiceAnamnese[] => cs.map(c => ({ id: c.id, titulo: c.titulo, sistema: c.sistema, minutos: c.minutos, porta: c.porta, paciente: c.paciente }));

/* ---------- perguntas ditas em voz alta ---------- */
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const SINC = /desmai|apag/;
/** como cada pergunta do banco costuma ser dita (texto já sem acentos) */
const FALAS: Record<string, RegExp> = {
  'c-apresentar': /\b(meu nome e|me chamo|sou (o|a) (doutor|doutora|estudante|academic|interno|interna|medic)|sou estudante|sou academic)/,
  'c-nome': /\b(seu nome|como (o senhor|a senhora|voce) se chama|sua idade|quantos anos)/,
  'c-aberta': /\b(o que (te |lhe |o |a )?traz|em que posso (te |lhe )?ajudar|o que aconteceu|qual (e )?(a )?(sua )?queixa|o que (o senhor|a senhora|voce) (esta )?sentindo|me conte o que)/,
  'c-empatia': /\b(imagino|entendo (que|sua|a sua)|sinto muito|fique tranquil|vou (te |lhe )?ajudar|deve estar (preocupad|assustad|com medo))/,
  'c-ideias': /\b(o que (o senhor|a senhora|voce) acha|o que (mais )?(te |lhe )?preocupa|tem (algum )?medo|alguma preocupacao|acha que (e|seja))/,
  'c-resumo': /\b(resumindo|deixa eu ver se entendi|se eu entendi|vou resumir|recapitulando)/,
  'c-duvidas': /\b(alguma duvida|ficou (com )?(alguma )?duvida|quer perguntar alguma)/,
  'c-proximos': /\b(proximos passos|agora vou (te |lhe |o |a )?examinar|vamos fazer (alguns )?exames|vou (pedir|solicitar) (alguns )?exames|vou examinar)/,
  'h-inicio': /\b(quando comecou|desde quando|ha quanto tempo|quanto tempo faz)/,
  'h-modo': /\b(de repente|aos poucos|como comecou|o que (o senhor|a senhora|voce) estava fazendo quando comecou)/,
  'h-local': /\b(onde (e|exatamente|doi|fica|esta)|mostr\w* (com o dedo|onde)|qual (o )?lugar|local da dor)/,
  'h-irradia': /\b(irradia|vai para (algum|outro)|espalha|corre para|passa para outro)/,
  'h-carater': /\b(como e (a|essa) dor|tipo de dor|e (em )?aperto|pontada|queimacao|colica|como (o senhor|a senhora|voce) descreve)/,
  'h-intensidade': /\b(de (0|zero) a (10|dez)|intensidade|nota (para|de) (0|zero)|quanto doi|qual a forca)/,
  'h-piora': /\b(o que piora|piora (com|quando)|alguma coisa piora|algo piora)/,
  'h-melhora': /\b(o que melhora|melhora (com|quando)|alguma coisa melhora|alivia|tomou algum (remedio|medicamento) para)/,
  'h-evolucao': /\b(melhorou|piorou|esta igual|como evoluiu|ficou mais forte)/,
  'h-previos': /\b(ja teve (isso|isto|algo parecido|antes|essa dor)|primeira vez|outras vezes|ja aconteceu antes)/,
  'h-sinc-circ': /\b(o que (o senhor|a senhora|voce)? ?estava fazendo|estava (em pe|sentad|deitad)|fazendo (algum )?esforco)/,
  'h-sinc-prodromo': /\b(antes de (desmaiar|apagar)|sentiu (algo|alguma coisa) antes|deu (algum )?aviso)/,
  'h-sinc-recup': /\b(como acordou|quando acordou|mordeu a lingua|perdeu urina|fez xixi|ficou confus)/,
  'h-sinc-testemunha': /\b(alguem viu|testemunha|quanto tempo (ficou )?(desacordad|apagad|desmaiad)|se debateu|abalos|tremedeira)/,
  's-febre': /\b(febre|calafrio)/,
  's-nausea': /\b(enjoo|enjoad|nausea|vomit)/,
  's-dispneia': /\b(falta de ar|dificuldade (para|de) respirar|cansaco para respirar|sem folego)/,
  's-ortopneia': /\b(dormir deitad|deitar reto|travesseiro|acorda (a noite|de madrugada)|consegue deitar)/,
  's-edema': /\b(inchad|inchaco|incham?)\b(?!.*panturrilha)/,
  's-peso': /\b(peso|engordou|emagreceu)/,
  's-dortoracica': /\b(dor no peito|aperto no peito|dor toracica|desconforto no peito)/,
  's-sudorese': /\b(suou|suor|sudorese|suando)/,
  's-sincope': /\b(desmaiou|palpitac|coracao (disparado|acelerado|batendo forte)|tontura|tonto)/,
  's-intestino': /\b(intestino|evacua|fezes|diarreia|coco|prisao de ventre|constipa|gases)/,
  's-urina': /\b(urin|xixi|ardor|disuria)/,
  's-apetite': /\b(apetite|fome|conseguiu comer)/,
  's-gineco': /\b(menstrua|corrimento|sangramento vaginal|gravid)/,
  's-neuro': /\b(fraqueza|formigamento|dormencia|dificuldade (para|de) falar|visao|enxerg)/,
  's-sela': /\b(sela|entre as pernas|regiao (do |da )?(bumbum|virilha|perineo)|perineo|dormencia (na |no )?(bumbum|virilha|nadega))/,
  's-meningeo': /\b(pescoco (esta )?(duro|rigido)|rigidez|luz incomoda|claridade)/,
  's-tosse': /\b(tosse|catarro|escarro)/,
  's-dorso': /\b(costas|rasga|rasgando)/,
  's-perna': /\b(panturrilha|batata da perna|viajou|viagem longa|cirurgia recente)/,
  'a-doencas': /\b(tem (alguma )?doenca|problema de saude|pressao alta|hipertens|diabet|colesterol|doenca cronica)/,
  'a-cirurgias': /\b(cirurgia|operou|operad|internad|internacao)/,
  'a-meds': /\b(remedio|medicament|medicacao|toma (algum|alguma)|usa (algum|alguma))/,
  'a-alergias': /\b(alergi)/,
  'a-familia': /\b(familia|seu pai|sua mae|irmao|irma|parente)/,
  'a-tabaco': /\b(fuma|fumou|cigarro|tabag)/,
  'a-alcool': /\b(bebe|bebida|alcool|cerveja)/,
  'a-drogas': /\b(droga|cocaina|maconha|crack)/,
  'a-sexual': /\b(vida sexual|parceir|preservativo|camisinha|anticoncepcional|relacao sexual|namorad)/,
  'a-trabalho': /\b(trabalh|profissao|mora com|com quem (o senhor |a senhora |voce )?mora)/,
};

/** perguntas do banco reconhecidas numa fala (na ordem em que aparecem; até 3) */
export function perguntasDaFala(texto: string, jaFeitas: string[] = [], extras: PerguntaBanco[] = [], permitidas?: Set<string>): string[] {
  const n = norm(texto);
  const achou: { id: string; i: number }[] = [];
  for (const p of extras) {
    if (!p.rx) continue;
    const m = new RegExp(p.rx).exec(n);
    if (m) achou.push({ id: p.id, i: m.index });
  }
  for (const [id, rx] of Object.entries(FALAS)) {
    if (permitidas && !permitidas.has(id)) continue;
    if (id.startsWith('h-sinc') && !SINC.test(n) && id !== 'h-sinc-recup' && id !== 'h-sinc-testemunha') continue;
    const m = rx.exec(n);
    if (m) achou.push({ id, i: m.index });
  }
  // remédio "para a dor" é a pergunta de melhora, não a lista de medicações
  const ids = new Set(achou.map(a => a.id));
  if (ids.has('h-melhora') && ids.has('a-meds') && /para (a )?(dor|isso)/.test(n)) achou.splice(achou.findIndex(a => a.id === 'a-meds'), 1);
  if (ids.has('h-sinc-circ') && ids.has('h-modo')) achou.splice(achou.findIndex(a => a.id === 'h-modo'), 1);
  if (ids.has('s-sincope') && achou.some(a => a.id.startsWith('h-sinc'))) achou.splice(achou.findIndex(a => a.id === 's-sincope'), 1);
  if (ids.has('s-sela') && ids.has('s-neuro') && !/fraqueza|formig|falar|visao|enxerg/.test(n)) achou.splice(achou.findIndex(a => a.id === 's-neuro'), 1);
  return achou.sort((a, b) => a.i - b.i).map(a => a.id).filter(id => !jaFeitas.includes(id)).slice(0, 3);
}
