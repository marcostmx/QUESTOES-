/**
 * Caso vivo: AVC isquêmico agudo com oclusão de grande vaso (diretrizes AHA/ASA 2019 e
 * Sociedade Brasileira de AVC). Hora do último momento visto bem, glicemia capilar, NIHSS,
 * TC de crânio sem contraste em até 25 min da chegada, PA < 185/110 antes da trombólise,
 * trombólise IV (alteplase 0,9 mg/kg ou tenecteplase 0,25 mg/kg) até 4,5 h do ictus com
 * porta-agulha ≤ 60 min, angio-TC e trombectomia mecânica na oclusão proximal.
 * Erros clássicos: baixar demais a PA, AAS ou heparina nas primeiras 24 h após a trombólise,
 * trombolisar sem TC ou com PA alta.
 */
import { aproxima, type Caso, type Estado } from './motor';

const MIN = 60;
const ICTUS = 80 * MIN; // o paciente chega 80 min depois do último momento visto bem
const JANELA = 4.5 * 3600 - ICTUS; // trombólise até 4,5 h do ictus (em tempo de jogo desde a chegada)
const feito = (e: Estado, id: string) => e.feito[id] !== undefined;
const ate = (e: Estado, id: string, s: number) => feito(e, id) && e.feito[id] <= s;
const reperfundiu = (e: Estado) => feito(e, 'trombolise') || feito(e, 'trombectomia');

export const AVC: Caso = {
  id: 'avc-isquemico',
  sistema: 'neurologico',
  titulo: 'Fraqueza de um lado e fala enrolada: AVC isquêmico',
  subtitulo: 'Tempo é cérebro: TC, trombólise e trombectomia',
  local: 'Sala de emergência',
  paciente: { nome: 'Sr. Valdir', idade: 68, sexo: 'M', peso: 80 },
  chegada: [
    'Homem de 68 anos trazido pelo SAMU: a esposa o viu bem às 8h40 no café da manhã; às 9h, ele derrubou a xícara, ficou com o braço e a perna direitos fracos e passou a falar "embolado". Hipertenso e diabético. Chegou às 10h.',
  ],
  triagem: { fc: 92, pas: 192, pad: 108, spo2: 96, fr: 18, dor: 0 },
  inicial: { fc: 92, pas: 192, pad: 108, fr: 18, spo2: 96, temp: 36.6, dor: 0, ritmo: 'sinusal', pulso: true },
  limite: 3 * 3600,
  velocidade: 12,

  acoes: [
    {
      id: 'hora', rotulo: 'Perguntar a hora do último momento visto bem', grupo: 'Avaliação', dur: 1 * MIN,
      fazer: (_e, c) => c.log('Esposa: "Às 8h40 ele estava normal, tomando café. Às 9h já não conseguia segurar a xícara." Último momento visto bem: 8h40 (80 min antes da chegada).', 'fala'),
    },
    { id: 'abc', rotulo: 'ABC: via aérea, respiração e circulação', grupo: 'Avaliação', dur: 2 * MIN, fazer: (_e, c) => c.log('Via aérea pérvia, sem desconforto respiratório, SpO₂ 96% em ar ambiente (sem indicação de O₂). Pulso regular.', 'resultado') },
    {
      id: 'glicemia', rotulo: 'Glicemia capilar', grupo: 'Avaliação', dur: 1 * MIN,
      fazer: (_e, c) => c.log('Glicemia capilar 142 mg/dL (hipoglicemia excluída como causa do déficit).', 'resultado'),
    },
    {
      id: 'nihss', rotulo: 'Aplicar a escala NIHSS', grupo: 'Avaliação', dur: 5 * MIN,
      fazer: (e, c) => c.log(reperfundiu(e) && !e.fx.hemorragia
        ? 'NIHSS 6: melhora da força e da fala após a reperfusão.'
        : `NIHSS ${e.fx.nihss ?? 14}: afasia de expressão, desvio do olhar para a esquerda, paresia facial central e hemiparesia direita (braço mais que perna). Sugere oclusão da artéria cerebral média esquerda.`, 'resultado'),
    },
    { id: 'monitor', rotulo: 'Monitor, ECG e decúbito a 0–30°', grupo: 'Monitorização', dur: 2 * MIN, fazer: e => { e.monitorado = true; } },
    { id: 'acesso', rotulo: 'Dois acessos venosos e coleta de exames', grupo: 'Monitorização', dur: 3 * MIN, fazer: () => {} },
    {
      id: 'tc', rotulo: 'TC de crânio sem contraste (urgente)', grupo: 'Exames', dur: 10 * MIN,
      fazer: (e, c) => c.resultado({ id: 'tc', titulo: 'TC de crânio', texto: e.fx.hemorragia ? 'Hematoma intraparenquimatoso no território tratado (transformação hemorrágica).' : 'Sem sangramento. ASPECTS 9 (discreto apagamento da ínsula esquerda). Artéria cerebral média esquerda hiperdensa.' }),
    },
    {
      id: 'angiotc', rotulo: 'Angio-TC de crânio e pescoço', grupo: 'Exames', dur: 10 * MIN,
      detalhe: 'Não atrasa a trombólise: pode ser feita logo após a TC',
      bloqueio: e => (feito(e, 'tc') ? null : 'Primeiro a TC sem contraste'),
      fazer: (_e, c) => c.resultado({ id: 'angio', titulo: 'Angio-TC', texto: 'Oclusão do segmento M1 da artéria cerebral média esquerda (oclusão de grande vaso): candidato a trombectomia mecânica.' }),
    },
    {
      id: 'lab', rotulo: 'Hemograma, coagulograma, função renal', grupo: 'Exames', dur: 2 * MIN, detalhe: 'Resultado em ~45 min',
      fazer: (_e, c) => c.resultado({ id: 'lab', titulo: 'Laboratório', texto: 'Plaquetas 220.000; INR 1,0; TTPa normal; creatinina 1,1. (Sem uso de anticoagulante: não era preciso esperar este resultado para trombolisar.)' }, 45 * MIN),
    },
    {
      id: 'labetalol', rotulo: 'Labetalol 10 mg IV (meta < 185/110 antes da trombólise)', grupo: 'Medicações', dur: 5 * MIN, repetivel: true,
      bloqueio: e => (feito(e, 'acesso') ? null : 'Precisa de acesso venoso'),
      fazer: e => { e.fx.pa = 'controlada'; },
    },
    {
      id: 'nitro', rotulo: 'Nitroprussiato para levar a PA a 130/80', grupo: 'Medicações', dur: 5 * MIN,
      bloqueio: e => (feito(e, 'acesso') ? null : 'Precisa de acesso venoso'),
      fazer: (e, c) => {
        e.fx.pa = 'baixa';
        c.penalizar('Redução agressiva da PA no AVC agudo diminui a perfusão da penumbra e piora o déficit. Meta: < 185/110 antes e < 180/105 depois da trombólise.', 15);
      },
    },
    {
      id: 'trombolise', rotulo: 'Trombólise IV (alteplase 0,9 mg/kg ou tenecteplase 0,25 mg/kg)', grupo: 'Medicações', dur: 5 * MIN,
      detalhe: 'Até 4,5 h do último momento visto bem',
      bloqueio: e => (feito(e, 'acesso') ? null : 'Precisa de acesso venoso'),
      fazer: (e, c) => {
        if (!feito(e, 'tc')) { c.penalizar('Trombólise sem TC: é obrigatório excluir hemorragia antes.', 30); e.fx.hemorragia = e.t; }
        if (e.v.pas >= 185 || e.v.pad >= 110) { c.penalizar('Trombólise com PA ≥ 185/110: risco alto de transformação hemorrágica. Controle a PA antes.', 20); e.fx.hemorragia = e.t; }
        if (!feito(e, 'glicemia')) c.penalizar('Trombólise sem glicemia capilar: hipoglicemia pode imitar AVC.', 10);
        if (e.t > JANELA) { c.penalizar('Trombólise fora da janela de 4,5 h: mais risco de sangramento e pouco benefício.', 20); e.fx.hemorragia = e.t; }
      },
    },
    {
      id: 'aas', rotulo: 'AAS 300 mg', grupo: 'Medicações', dur: 2 * MIN,
      fazer: (e, c) => {
        if (feito(e, 'trombolise')) c.penalizar('Antiagregante nas primeiras 24 h após a trombólise aumenta o sangramento: aguarde a TC de controle.', 10);
        else c.penalizar('AAS antes de decidir pela trombólise (paciente elegível): não dê antes; após trombólise, só depois de 24 h.', 5);
      },
    },
    {
      id: 'heparina', rotulo: 'Heparina em dose plena', grupo: 'Medicações', dur: 2 * MIN,
      fazer: (_e, c) => c.penalizar('Anticoagulação plena no AVC isquêmico agudo não é indicada (mais sangramento, sem benefício).', 15),
    },
    {
      id: 'trombectomia', rotulo: 'Acionar a neurorradiologia: trombectomia mecânica', grupo: 'Procedimentos', dur: 20 * MIN,
      bloqueio: e => (feito(e, 'angiotc') ? null : 'Confirme a oclusão de grande vaso na angio-TC'),
      fazer: (e, c) => c.encerrar('transferido', `Levado à hemodinâmica para trombectomia (${feito(e, 'trombolise') ? 'após a trombólise IV, sem esperar resposta a ela' : 'sem trombólise prévia'}). Recanalização TICI 2b.`),
    },
    {
      id: 'uti', rotulo: 'Internar na unidade de AVC após o tratamento', grupo: 'Decisão', dur: 5 * MIN,
      bloqueio: e => (feito(e, 'trombolise') ? null : 'Defina primeiro o tratamento de reperfusão'),
      fazer: (_e, c) => c.encerrar('internado', 'Internado na unidade de AVC: PA < 180/105, monitorização neurológica e TC de controle em 24 h.'),
    },
    { id: 'aguardar', rotulo: 'Observar por 10 minutos', grupo: 'Decisão', dur: 10 * MIN, repetivel: true, fazer: () => {} },
  ],

  tick: (e, dt, c) => {
    const v = e.v;
    const alvoPas = e.fx.pa === 'baixa' ? 128 : e.fx.pa === 'controlada' ? 172 : 192;
    v.pas = aproxima(v.pas, alvoPas, dt, 300);
    v.pad = aproxima(v.pad, e.fx.pa === 'baixa' ? 78 : e.fx.pa === 'controlada' ? 98 : 108, dt, 300);
    v.fc = aproxima(v.fc, 88, dt, 600);
    // penumbra: sem reperfusão, o déficit aumenta com o tempo; perfusão baixa acelera
    const semRep = !reperfundiu(e);
    const base = 14 + (semRep ? Math.min(6, Math.floor((e.t + ICTUS) / 3600) + (e.fx.pa === 'baixa' ? 2 : 0) - 1) : 0);
    const nihss = e.fx.hemorragia ? 22 : reperfundiu(e) ? 6 : Math.max(14, base);
    if (nihss !== e.fx.nihss) {
      if (e.fx.nihss !== undefined && nihss > (e.fx.nihss as number)) c.log(e.fx.hemorragia ? 'Piora súbita do nível de consciência, vômito e cefaleia: suspeita de transformação hemorrágica.' : 'O déficit está aumentando: mais área isquêmica a cada minuto sem reperfusão.', 'alerta');
      e.fx.nihss = nihss;
    }
    e.quadro = e.fx.hemorragia ? 'Sonolento, vomitou; pupilas simétricas.' : reperfundiu(e) ? 'Já mexe o braço direito e fala algumas palavras.' : 'Afásico, olhar desviado para a esquerda, braço direito plégico.';
  },

  metas: [
    { id: 'hora', texto: 'Hora do último momento visto bem', peso: 10, dica: 'Define a janela: trombólise até 4,5 h; trombectomia até 24 h em casos selecionados.', avaliar: e => ({ ok: ate(e, 'hora', 10 * MIN) }) },
    { id: 'glicemia', texto: 'Glicemia capilar antes de qualquer tratamento', peso: 10, dica: 'Hipoglicemia imita AVC.', avaliar: e => ({ ok: feito(e, 'glicemia') && (!feito(e, 'trombolise') || e.feito.glicemia <= e.feito.trombolise) }) },
    { id: 'tc', texto: 'TC de crânio em até 25 min da chegada', peso: 15, dica: 'Porta-TC ≤ 25 min; a TC sem contraste exclui hemorragia.', avaliar: e => ({ ok: ate(e, 'tc', 25 * MIN), nota: feito(e, 'tc') ? `TC aos ${Math.round(e.feito.tc / MIN)} min` : 'sem TC' }) },
    { id: 'pa', texto: 'PA < 185/110 antes da trombólise, sem baixar demais', peso: 10, dica: 'Labetalol ou nicardipino; não leve a 130/80.', avaliar: e => ({ ok: feito(e, 'labetalol') && !feito(e, 'nitro') }) },
    {
      id: 'trombolise', texto: 'Trombólise com porta-agulha ≤ 60 min', peso: 30, dica: 'Alteplase 0,9 mg/kg (10% em bolus) ou tenecteplase 0,25 mg/kg; não espere o coagulograma se não há anticoagulante.',
      avaliar: e => ({ ok: ate(e, 'trombolise', 60 * MIN) && !e.fx.hemorragia, nota: feito(e, 'trombolise') ? `porta-agulha ${Math.round(e.feito.trombolise / MIN)} min` : 'sem trombólise' }),
    },
    { id: 'trombectomia', texto: 'Angio-TC e trombectomia na oclusão de grande vaso', peso: 20, dica: 'Oclusão de M1 com NIHSS ≥ 6: trombectomia, mesmo após a trombólise.', avaliar: e => ({ ok: feito(e, 'angiotc') && feito(e, 'trombectomia') }) },
    { id: 'evitar', texto: 'Sem AAS nem heparina na fase aguda', peso: 5, dica: 'Antiagregante só 24 h após a trombólise; heparina plena não é indicada.', avaliar: e => ({ ok: !feito(e, 'aas') && !feito(e, 'heparina') }) },
  ],

  ensino: [
    'Tempo é cérebro: o relógio começa no último momento em que o paciente foi visto bem (não na descoberta do déficit).',
    'Glicemia capilar antes de tudo: hipoglicemia imita AVC.',
    'TC sem contraste para excluir hemorragia (porta-TC ≤ 25 min); trombólise até 4,5 h do ictus, com porta-agulha ≤ 60 min.',
    'PA < 185/110 para trombolisar e < 180/105 nas 24 h seguintes; não reduza agressivamente (penumbra).',
    'Oclusão de grande vaso (M1, carótida interna): trombectomia mecânica, mesmo depois da trombólise, até 24 h em casos selecionados.',
    'Sem antiagregante nem anticoagulante nas primeiras 24 h após a trombólise; TC de controle antes de iniciar o AAS.',
  ],
};
