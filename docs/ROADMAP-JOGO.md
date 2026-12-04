# Roteiro do jogo de medicina (Estudo PR)

Objetivo: transformar o Estudo PR num jogo de medicina completo, com o OSCE 3D em primeira
pessoa como núcleo, somando mecânicas de gêneros que já existem na web: gestão de plantão,
simulação fisiológica em tempo real, diagnóstico por pistas, procedimentos em minijogos e
carreira com progressão. Só se aproveitam **ideias de mecânica**. Nada de nomes, personagens,
arte, sons ou fases de jogos existentes.

Este arquivo é a fila de trabalho das sessões automáticas. Cada sessão:

1. lê este arquivo e pega o **primeiro item `[ ]`** da fila (ou continua um `[~]`);
2. implementa uma fatia que funcione de ponta a ponta, mesmo que pequena;
3. roda `npm run check` (tsc, testes e validação), que precisa passar;
4. confere no navegador com o Playwright (Chromium já instalado), em desktop e em celular;
5. marca o item (`[x]` pronto, `[~]` em andamento, com uma nota do que falta) e registra no histórico;
6. faz commit e push na branch `questoes-pr2`. O workflow leva para a `main` e publica.

Regras fixas:
- Não quebrar o que existe: banco de questões, revisão espaçada, OSCE, estações e testes.
- Código em TypeScript e React, com Three.js puro no 3D. Textos da interface em português do Brasil.
- Mídia externa só com licença livre (CC0, CC BY, CC BY-SA ou domínio público), com crédito em `public/sons/CREDITOS.md` ou num arquivo equivalente.
- Não usar o emblema da Cruz Vermelha. Usar "H" ou cruz verde.
- O conteúdo médico precisa estar correto e de acordo com diretrizes atuais (AHA/ACLS, Manchester, SBC). Na dúvida, deixar mais simples, sem inventar.
- Celular é prioridade: tudo jogável por toque.
- Nunca commitar segredos. Nunca forçar push nem reescrever histórico.
- Depois de alterar questões ou estações, rode `npm run datas-revisao` para atualizar a data de revisão mostrada ao aluno.
- **Geração de casos pausada (30/11)**: não criar casos vivos nem pacientes de plantão novos. Itens marcados `[-]` estão pausados e devem ser pulados até o dono liberar.
- **OSCE só com conteúdo dos materiais do curso** (cadernos da monitoria, material de estudo, simulado de 100 estações). Não criar estações nem casos novos de OSCE. As 14 estações "JOGO-" e os 9 casos de anamnese e comunicação criados antes ficam apenas como "treino extra (fora do material)", desligado por padrão e fora da trilha, sorteio, circuitos, prova completa, dupla e sugestões.

## Prioridade atual: plataforma de OSCE + 4º período (produto por assinatura)

O foco do produto é a **prova de OSCE** e as **7 matérias do 4º período** (Propedêutica, Fisiopatologia,
Farmacologia, Bases Cirúrgicas, GIS2, HMP-IV e SOP3), vendido por **assinatura mensal no Mercado Pago**.
Os itens desta seção vêm antes dos sistemas do jogo abaixo. Configuração de vendas: `docs/VENDAS.md`.

### P. Produto e vendas
- [x] P1 · Assinatura mensal (Mercado Pago) com 7 dias grátis na primeira assinatura, plano grátis × Premium, página de planos, cadeados nas listas e bloqueio nas rotas.
- [x] P2 · Conteúdo protegido no servidor (/api/conteudo): questões (Premium recebe tudo; grátis, amostra de ~20% das inéditas; provas anteriores só Premium) e estações de OSCE (índice público em indice.json; caso, achados, comandos e checklist só pela API conforme o plano), com cache offline. Os casos vivos seguem no código (são lógica de jogo).
- [x] P3 · Página de vendas (#/conheca), termos e privacidade prontos para CNPJ (falta preencher razão social, CNPJ e contato em LegalPage.tsx).
- [x] P4 · Painel do administrador (#/admin, só ADMIN_EMAILS): assinantes ativos e em teste, receita mensal, novos e cancelamentos em 30 dias, conversão do grátis e lista das assinaturas.

### O. OSCE (núcleo do produto)
- [x] O1 · Trilha OSCE do 4º período: 10 módulos do básico ao complexo, domínio (duas notas ≥ 70%), revisão espaçada após 14 dias, próxima estação recomendada, data da prova com ritmo diário, cartão na Home.
- [x] O2 · OSCE abdome agudo: 4 estações novas com checklist (J11 apendicite: McBurney, Blumberg, Rovsing, psoas, obturador; J12 colecistite: Murphy, Tóquio, Charcot/Reynolds; J13 obstrução por bridas: inspeção, ausculta antes de palpar, percussão, estrangulamento; J14 pancreatite: Cullen/Grey-Turner, Atlanta, hidratação com metas) e 5 manobras novas no abdome agudo.
- [x] O3 · Neurológico: auditoria das 79 estações (comandos práticos sem manobra, achados que caíam no normal, gabaritos e pontos-chave). Corrigido: 7 pontos-chave que faltavam (parkinsonismos, PSP, AVC de ACM, Brown-Séquard, artéria espinal anterior) e a inspeção neurológica agora revela assimetria, distonia e membro alienígena quando o caso tem. As estações de discussão sem checklist e sem sinais vitais ficaram como estão (formato de caso descrito).
- [x] O6 · Treino em dupla (#/dupla): sala com código de 5 letras no Firestore (salas/{codigo}, só o servidor acessa), dois celulares sincronizados a cada segundo; avaliador escolhe a estação, controla leitura (1 min) e estação (5 min), revela achados e marca o checklist (feito/parcial/não feito); examinando vê enunciado, cronômetro e achados revelados, e no fim a nota e a correção item a item (entra no histórico e na trilha). Troca de papéis entre estações.
- [x] O5 · Relatório por competência no Simulador OSCE: exame físico, comunicação, raciocínio e técnica (cada item da correção classificado), média por sistema, variação das últimas 5 tentativas e foco sugerido. Comparação com a média anônima dos alunos (só somas por sistema e competência, exibida com ≥ 20 tentativas).
- [x] O7 · OSCE pela fala: o aluno conduz a estação falando (Web Speech API, pt-BR, escuta contínua). Interpretador (src/osce/falaAluno.ts) reconhece abertura/encerramento (várias ações numa frase), posição, manobras pelo nome, perguntas de anamnese e respostas aos comandos (achados e hipóteses não repetem a manobra; "comando dois: …" escolhe o comando). Anamnese dirigida também falada (perguntasDaFala). Ignora a voz do paciente no alto-falante; botões continuam como alternativa. Corrigido também: caminhada automática que travava em móveis.
- [x] O4 · Estações de anamnese e comunicação (#/anamnese/:id), conduzidas pela fala ou por toque, com correção item a item: 7 anamneses dirigidas (dor torácica, dor abdominal, cefaleia, dispneia, síncope, febre, lombalgia), notícia difícil (SPIKES) e orientação de alta pós-infarto (teach-back, dupla antiagregação, sinais de alarme, barreiras de adesão). Motor com falas próprias por caso, itens a evitar e competência Anamnese no relatório.

### R. RPG de estudo (Jornada do Residente)
- [x] R1 · Jornada (#/jornada): ficha com avatar, posto e XP; maestria por matéria (nível 1–10 por questões distintas acertadas); missões diárias com créditos; chefes por matéria em 3 níveis (vida, corações, combo e golpe crítico, itens dica e café); loja; sala de troféus; vitórias dão XP e conquistas na Carreira; cartão na tela Hoje.
- [x] R2 · Jornada sincronizada entre aparelhos no mesmo documento do progresso (users/{uid}/sync/study-v2, campo rpg); estado em listas com data (ganhos, compras, usos, vitórias) que se mesclam sem conflito.
- [x] R3 · Masmorras por tema (#/ala/:materia → #/masmorra/:materia/:tema; 8 questões, 6 acertos, tema conquistado) e chefe da semana "O Plantão de 36 Horas" (#/chefe/semana; 15 questões de todas as matérias, 4 corações, 200 créditos na primeira vitória da semana).
- [x] R4 · Efeitos de jogo: chefe treme e o dano flutua (crítico destacado), clarão vermelho e corações tremendo no contra-ataque, sons sintetizados desligáveis, aviso de subida de maestria; respeita movimento reduzido.
- [x] R5 · Guarda-roupa do avatar: jalecos, estetoscópios e acessórios (óculos, touca, coroa) liberados por vitórias, masmorras e maestria; visual sincronizado.
- [x] R6 · Escudo de plantão (item da loja, 1 de presente; usado sozinho ao abrir o app quando ontem ficou sem estudo e havia sequência) e baú da semana (5 dias de estudo na semana; prêmio fixo por semana com créditos e às vezes item). Dias cobertos contam na sequência da Carreira; tudo sincronizado.
- [x] R7 · Ranking semanal opcional na Jornada: entra quem está logado e escolhe um apelido (validado, sem e-mail); pontos = acertos da semana + 10 por estação de OSCE (teto 4.000, só sobem); top 20 e a própria posição; "Sair do ranking" apaga o registro; escondido no modo foco. Ligas ficam para quando houver muitos participantes.
- [x] R8 · Chefes de OSCE (#/chefe-osce/:sistema): 5 chefes (abdome, cardiovascular, respiratório, neurológico, aferição da PA); 3 estações dos materiais sorteadas (prefere as não feitas; no grátis, as liberadas), em modo prova; vale a primeira tentativa de cada estação; a nota vira dano e média 70 derruba o chefe (150 créditos na primeira vitória, XP de nível II). Botão "Voltar à batalha" no resultado da estação.

### E. Experiência do estudante (pesquisas)
Base: docs/PESQUISA-ESTUDANTES.md (o que os estudantes de Medicina usam e pedem, segundo estudos de 2019–2025).
- [x] E1 · Revisão do dia unificada: a tela Revisão mostra também os flashcards vencidos e as estações de OSCE que voltaram para revisão.
- [x] E2 · Bem-estar: lembrete de pausa após 25/50/90 min seguidos (ou desligado), modo foco (sem comemorações, avisos de nível e cartão da Jornada) e contato do CVV (188) na Conta.
- [x] E3 · Reportar erro em questões (no gabarito comentado), estações e anamneses (no resultado): motivo + detalhes, guardado no servidor (Firestore reportes, sem e-mail), com lista no painel do administrador para resolver ou descartar.
- [x] E4 · Data de revisão do conteúdo visível: o gabarito comentado mostra a fonte e "Banco de <matéria> revisado em dd/mm/aaaa"; o resultado do OSCE mostra a data das estações. As datas vêm do git (src/data/revisao.json, `npm run datas-revisao`).
- [x] E5 · Autoavaliação no OSCE: antes da correção o aluno estima a nota (0–100); o resultado compara estimativa × nota e o relatório por competência mostra a calibração (viés e erro médio nas últimas estações). Pode pular ou desligar.
- [x] E6 · Confiança nas questões (Chute · Dúvida · Certeza): erro com certeza vira "Errei com certeza" no caderno de erros (provável conceito aprendido errado) e as Estatísticas mostram o acerto por nível de confiança.
- [x] E7 · Porcentagem dos alunos em cada alternativa: a primeira resposta de cada aluno (só id + alternativa) vai em lote ao servidor, que soma em memória e grava a cada 30 s (Firestore estat_questoes); depois de responder, barras em cada alternativa (com ≥ 10 respostas) e aviso de questão difícil.
- [x] E8 · Acessibilidade de leitura: tamanho do texto das questões (normal, grande, maior) na Conta e "Ouvir questão" (enunciado, tabelas lidas como frases e alternativas, com a voz pt-BR do aparelho).

### M. Matérias do 4º período
- [x] M1 · Cobertura: mapear os temas de cada matéria × questões existentes e completar lacunas (mínimo de 150 por matéria). SOP3: +43 inéditas (rim, reprodutor masculino e feminino, ciclo, embriologia) → 88; +32 (eritropoetina, vitamina D e PTH, contracorrente, diabetes insípido, potássio e diuréticos, angiotensina II, AINE e TFG, anatomia do hilo e do ureter, próstata, Kallmann, prolactina, ocitocina, hCG, puberdade, anticoncepcional, Potter, hipospádia, HAC, Turner) → 120; +30 (13 de cálculo renal geradas por script: clearance, fração de filtração, carga de glicose, pressão efetiva de filtração, fluxo pelo PAH; e 17 conceituais) → 150 ✓. GIS2: +43 inéditas com números calculados por script (S, E, VPP, VPN, RV+, acurácia, prevalência × VPP, RR, risco atribuível, FAE, NNH/NNT, OR, chance de exposição) e conceitos (perdas na coorte, Berkson, escolha do delineamento, Kappa, validade interna/externa, SnNout) → 120; +30 (novos cenários e 12 de validade e precisão: confundimento, IC, erros tipo I/II, p, vieses de aferição, estratificação) → 150 ✓.
- [x] M2 · Resumos por tema nas 7 matérias: Propedêutica, Fisiopatologia, Farmacologia, Bases Cirúrgicas, GIS2, SOP3 (5 temas) e HMP-IV (26 temas: funções psíquicas, delirium, casos integrados, entrevista segundo Borrell Carrió, HEEADSSS e sigilo do adolescente).
- [x] M3 · Integração OSCE ↔ teoria: o resultado da estação mostra o tema de Propedêutica correspondente (praticar 10 questões, priorizando as nunca feitas e as erradas, e o resumo do tema); cada questão desses temas tem "Treinar no OSCE", que abre as estações do mesmo sistema (#/osce?sistema=…).
- [x] M4 · Flashcards do que o aluno errou (questões erradas e falhas do OSCE: manobra, posição, abertura/fechamento, PA, respostas faladas), com caixas de Leitner e filtro Questões/OSCE (#/flashcards).

## Organização do jogo: por sistema

O jogo avança **um sistema de cada vez**. Cada sistema tem as mesmas camadas, nesta ordem:

- **A · Caso vivo:** paciente com sinais vitais que mudam com o tempo e com as condutas (monitor, exames, drogas). No fim, um debriefing com acertos, erros e tempo de cada conduta.
- **B · Exames:** ECG, radiografia, laboratório e gasometria desenhados no próprio app, com laudo para interpretar.
- **C · Procedimento:** minijogo do procedimento típico do sistema.
- **D · Plantão:** os casos do sistema entram na fila do pronto-socorro, com triagem de Manchester.
- **E · OSCE:** completar as lacunas de estações do sistema.

A **base comum** (motor de caso vivo, tela de monitor, debriefing, fila do plantão) nasce junto com o primeiro sistema e é reaproveitada pelos outros.
Cada caso concluído dá XP e entra na Carreira.

Legenda: `[ ]` a fazer · `[~]` em andamento · `[x]` pronto.

### 0. Base (pronto)
- [x] Carreira: XP, níveis, conquistas, desafio do dia e sequência.
- [x] Sala de OSCE 3D em primeira pessoa, em alta fidelidade.

### 1. Cardiovascular (primeiro: mais conteúdo, e o monitor já existe)
- [x] 1A · Caso vivo: **IAM com supra de ST** (MOV, ECG em 10 min, AAS, anticoagulação, reperfusão no tempo, complicação com FV). Cria o motor de caso vivo e o debriefing.
  - Feito: motor (`src/casos/motor.ts`), monitor com traçado em tempo real, ECG de 12 derivações desenhado, 8 metas com prazo, condutas inadequadas, FV se a fibrinólise atrasar, debriefing, XP na Carreira. Tela "Casos clínicos" no menu.
- [x] 1B · Exames: **ECG de 12 derivações** desenhado (supra, infra, BAV, FA, flutter, TV, FV), com quiz de laudo.
  - Feito: gerador por padrão (`src/casos/ecgPadroes.ts`) com 18 padrões (sinusal, taqui/bradi, FA, flutter, TSV, TV, FV, BAV 1º, Mobitz I e II, BAVT, BRD, BRE, IAM anterior e inferior, hipercalemia, pericardite); tela Treino de ECG (quiz de 8 + atlas), XP e conquista "Leitor de ECG".
- [x] 1C · Procedimento: **RCP de alta qualidade** (ritmo 100–120/min, 30:2, troca a cada 2 min) e **desfibrilação**.
  - Feito: minijogo `#/rcp` (lógica em `src/casos/rcp.ts`): compressões por toque/espaço com régua de frequência, 30:2, metrônomo, pausas medidas, análise a cada ciclo, carregar/afastem-se/chocar, adrenalina após o 2º choque, retorno da circulação e debriefing com 5 metas.
- [x] 1A+ · Casos vivos: **Megacode ACLS** (FV/TV, AESP, assistolia), **bradicardia instável**, **taquicardia instável**, **edema agudo de pulmão**, **emergência hipertensiva**.
  - Feito: bradicardia instável (BAV total por betabloqueador; atropina, marca-passo transcutâneo com analgesia, dopamina, causas reversíveis). Taquicardia instável (TV monomórfica com pulso: cardioversão sincronizada 100 J com sedação; choque não sincronizado gera FV; K/Mg; amiodarona pós-reversão). Edema agudo de pulmão hipertensivo (sentar, VNI, nitrato SL/IV, furosemida; rebaixamento e parada se não tratar; penaliza soro, morfina e betabloqueador). Megacode ACLS em tempo real (FV refratária → AESP por hipercalemia → RCE; choques, adrenalina, amiodarona, pausas < 10 s, Hs e Ts, cuidados pós-PCR). Emergência hipertensiva com dissecção de aorta tipo A (betabloqueador antes do nitroprussiato, metas em 20 min, angio-TC, cirurgia; antitrombóticos punidos, fibrinólise leva a tamponamento).
- [x] 1D · Plantão: dor torácica, síncope, palpitação.
  - Feito: `#/plantao` (lógica em `src/casos/plantao.ts`): 10 pacientes chegam ao longo do turno, classificação de Manchester (5 cores), fila por prioridade, tempos-alvo, piora na espera, debriefing por paciente com link para o caso vivo correspondente. A base serve para os plantões dos outros sistemas e para o plantão misto.
- [x] 1E · OSCE: completar as lacunas (pulsos periféricos, sopros, dor torácica).
  - Feito: 5 estações novas (JOGO-CV-01 a 05: DAOP com ITB e Buerger, PVJ e refluxo hepatojugular, TVP, tamponamento com pulso paradoxal, pericardite com atrito) e 10 manobras novas; filtro "Estações do jogo" no lobby. Sopros e dor torácica já estavam cobertos (20 estações SIM-CV e 4 DT).

### 2. Respiratório
- [x] 2A · Casos vivos: **asma grave**, **DPOC exacerbado**, **pneumonia com sepse**, **pneumotórax hipertensivo**, **TEP**.
  - Feito: asma grave (classificação + PFE, O₂ alvo 93–95%, SABA a cada 20 min com intervalo controlado, ipratrópio, corticoide, MgSO₄, gasometria com sinal de fadiga, tórax silencioso → IOT; penaliza sedativo, aminofilina, antibiótico e alta precoce). Pneumotórax hipertensivo no trauma (diagnóstico clínico, descompressão no 4º–5º EIC do lado certo, drenagem, recidiva se o cateter obstruir; penaliza RX antes, lado errado e pressão positiva antes de descomprimir). DPOC exacerbada com acidose respiratória (O₂ controlado por Venturi, alvo 88–92%; O₂ em alto fluxo piora a hipercapnia; broncodilatadores, corticoide, antibiótico; VNI que corrige o pH; narcose e parada se não tratar). Pneumonia com choque séptico (pacote da 1ª hora: lactato, hemoculturas antes do ATB, ceftriaxona + azitromicina em até 1 h, 30 mL/kg, noradrenalina, CURB-65 e UTI; penaliza amido, dopamina e hidrocortisona sem vasopressor). TEP que evolui para alto risco (Wells, heparina antes da imagem, angio-TC se estável ou eco à beira-leito se instável, alteplase em até 15 min da hipotensão, noradrenalina, volume ≤ 500 mL; penaliza D-dímero desnecessário, 2 L de volume, trombólise na estável e tomografia em choque).
- [x] 2B · Exames: **gasometria arterial** (com passo a passo de interpretação) e **radiografia de tórax**.
  - Feito: `#/gasometria` (lógica em `src/casos/gaso.ts`): 9 gasometrias (CAD, diarreia, vômitos, opioide, DPOC crônico, ansiedade, acidose lática, mistos), passos de distúrbio primário, compensação (Winter e regras respiratórias agudas/crônicas), ânion gap, delta-delta e causa, com as contas na explicação. Radiografia de tórax `#/rx` (desenho esquemático em `src/casos/rx.ts`): 9 padrões (normal, pneumotórax, derrame, consolidação, congestão, cardiomegalia, hiperinsuflação, pneumoperitônio, alargamento do mediastino), quiz de 6 e atlas.
- [x] 2C · Procedimentos: **oxigenoterapia** (cateter, máscara, Venturi, reservatório), **sequência rápida de intubação**, **toracocentese de alívio**.
  - Feito: motor de procedimento passo a passo (`src/casos/procedimentos.ts`, rota `#/procedimento/<id>`, reaproveitável nos outros sistemas) com sequência rápida de intubação e drenagem torácica (escolher o próximo passo; erro explica o porquê e custa 8 pontos). Oxigenoterapia: 8 cenários de escolha de dispositivo e fluxo (cateter, Venturi no DPOC, reservatório no CO, sem O₂ no IAM normoxêmico, alto fluxo, VNI no EAP, FiO₂ por litro, fluxo mínimo da máscara).
- [x] 2D · Plantão: dispneia, tosse com febre.
  - Feito: plantão respiratório `#/plantao/respiratorio` (10 pacientes: asma grave e moderada, DPOC, pneumotórax, sepse, TEP, hemoptise, IVAS, tosse crônica, receita), ligado aos casos vivos. O plantão passou a aceitar fichas por sistema.
- [x] 2E · OSCE: completar as lacunas.
  - Feito: 5 estações (JOGO-RP-01 a 05: baqueteamento/Schamroth e estertores em velcro, posição da traqueia, pico de fluxo com plano de ação, inalador com espaçador, oximetria e armadilhas) e 6 manobras novas. O exame físico clássico já tinha 35 estações.

### 3. Abdome e digestivo
- [x] 3A · Casos vivos: **apendicite**, **colecistite e colangite**, **pancreatite**, **hemorragia digestiva alta**, **obstrução intestinal**.
  - Feito: HDA varicosa em cirrótico (2 acessos, terlipressina, ceftriaxona, transfusão restritiva, volume ≤ 2 L, IBP, EDA com ligadura só após estabilizar, Blatchford/Child; ressangramento e choque se não tratar; penaliza betabloqueador agudo, transfusão liberal e excesso de volume). Colangite aguda grave (Tokyo grau III: pêntade de Reynolds, hemoculturas, pip-tazo em até 1 h, volume, noradrenalina, USG, CPRE urgente; só antibiótico sem drenagem volta a piorar; penaliza colecistectomia na fase aguda). Apendicite aguda (anamnese e sinais, Alvarado, analgesia precoce, jejum, USG, antibiótico profilático e apendicectomia antes de perfurar às 4 h; penaliza segurar analgesia, alta com antiespasmódico e TC desnecessária). Relógio passa a mostrar horas. Pancreatite aguda biliar (lipase, BISAP, hidratação moderada × agressiva/WATERFALL, analgesia com opioide, USG, dieta oral precoce, colecistectomia na mesma internação; penaliza antibiótico profilático, TC precoce, jejum prolongado e CPRE sem colangite). Obstrução intestinal por bridas (SNG, hidratação e K, RX e TC com sinais de sofrimento, gastrografina que resolve em 8 h; sem descompressão estrangula às 6 h e exige cirurgia em até 4 h; penaliza procinético, laxante e cirurgia sem sinais de sofrimento).
- [x] 3B · Exames: laboratório (hemograma, amilase e lipase, função hepática) e **radiografia de abdome**.
  - Feito: `#/procedimento/exames-abdome` (10 interpretações: padrão hepatocelular × colestático, álcool, PBE com GASA, Child-Pugh, lipase × amilase, Gilbert, ureia na HDA, pneumoperitônio, volvo de sigmoide). O motor de procedimentos ganhou o tipo 'exame'. Radiografia de abdome desenhada pode entrar depois, como a de tórax.
- [x] 3C · Procedimentos: **sondagem nasogástrica**, **paracentese**.
  - Feito: sondagem nasogástrica (medida NEX, flexão e deglutição, sinais de via aérea, confirmação por RX/pH, fixação) e paracentese (sem corrigir coagulopatia de rotina, QIE guiado por US, técnica em Z, exames do líquido, albumina > 5 L, tratar PBE).
- [x] 3D · Plantão: dor abdominal, vômitos, sangramento.
  - Feito: plantão abdominal `#/plantao/abdome` (10 pacientes: HDA varicosa em choque, colangite grave, gravidez ectópica rota, pancreatite com dor intensa, criança desidratada e letárgica, apendicite, obstrução por bridas, melena estável, gastroenterite leve, dispepsia crônica), ligado aos casos vivos de abdome; cartão na tela de Casos.
- [x] 3E · OSCE: completar as lacunas (abdome agudo). → feito em O2.

### 4. Neurológico
- [-] 4A · Casos vivos: **AVC isquêmico** (janela de trombólise, NIHSS), **estado de mal epiléptico**, **rebaixamento de consciência** (Glasgow), **meningite**. **(pausado pelo dono em 30/11)**
  - Feito: AVC isquêmico com oclusão de M1 (`avc-isquemico`): hora do último momento visto bem, glicemia capilar, NIHSS, TC em até 25 min, labetalol para PA < 185/110, trombólise (alteplase ou tenecteplase) com porta-agulha ≤ 60 min, angio-TC e trombectomia; o déficit piora sem reperfusão; trombolisar sem TC, com PA alta ou fora da janela causa transformação hemorrágica; penaliza nitroprussiato até 130/80, AAS e heparina na fase aguda. Faltam mal epiléptico, rebaixamento de consciência e meningite.
- [ ] 4B · Exames: **TC de crânio** esquemática, líquor.
- [ ] 4C · Procedimentos: **escala de Glasgow e NIHSS** jogáveis, **punção lombar**.
- [-] 4D · Plantão: déficit focal, convulsão, cefaleia. **(pausado pelo dono em 30/11)**
- [x] 4E · OSCE: já é o sistema mais completo (79 estações); revisar e polir. → feito em O3.

### 5. Renal, urinário e metabólico
- [-] 5A · Casos vivos: **cetoacidose diabética**, **hipoglicemia**, **hipercalemia**, **lesão renal aguda**. **(pausado pelo dono em 30/11)**
- [ ] 5B · Exames: eletrólitos e **ECG da hipercalemia** (reaproveita o 1B).
- [ ] 5C · Procedimento: **sondagem vesical**.
- [-] 5D · Plantão: oligúria, alteração de consciência no diabético. **(pausado pelo dono em 30/11)**
- [-] 5E · OSCE: completar as lacunas (urinário). **(fora da regra: OSCE só dos materiais)**

### 6. Trauma, pele, cabeça e pescoço
- [-] 6A · Casos vivos: **trauma pelo ABCDE** (ATLS), **choque hemorrágico**, **anafilaxia**. **(pausado pelo dono em 30/11)**
- [ ] 6C · Procedimentos: **sutura simples**, **acesso venoso periférico**.
- [-] 6E · OSCE: completar as lacunas (cabeça e pescoço, pele). **(fora da regra: OSCE só dos materiais)**

### 7. Transversal (entra ao longo do caminho)
- [-] Plantão completo misturando os sistemas, com placar. **(pausado pelo dono em 30/11)**
- [ ] Prescrição com dose, via, alergias e interações.
- [~] Novos cenários 3D (sala de emergência, enfermaria) e o caso vivo dentro da sala 3D.
  - Feito: sala de emergência 3D (`src/casos/Emergencia3D.ts`) para todos os casos vivos: paciente reage aos vitais (respiração, cianose, palidez, parada), monitor com o ritmo real, bipes e alarmes, estações clicáveis (paciente, monitor, exames, medicações, carrinho de parada, telefone) com marcadores e barra de estações, compressões na RCP e clarão/tranco no choque. Modo 2D continua disponível. Refeito: personagens humanos (tronco contínuo, articulações, rosto com olhos, sobrancelhas, nariz, orelhas e boca) no OSCE e na emergência; enfermeira que caminha até a estação em que o estudante age, contorna a maca e assume as compressões na parada; oclusão de ambiente (desktop); enquadramento próprio no celular. Falta: enfermaria, animações de procedimentos (acesso, IOT) e plantão dentro do 3D.
- [ ] Personagens, narrativa, som ambiente.
- [~] Ranking, modos desafio, qualidade gráfica ajustável, acessibilidade. Feito: qualidade gráfica automática (alta/média/leve) com ajuste em tempo real e escolha manual no Simulador OSCE.

## Histórico

- 2026-11-20 · Sala de OSCE em alta fidelidade (materiais com reflexos, luz dos painéis de LED, oclusão de ambiente, mobiliário detalhado).
- 2026-11-21 · Carreira: tela com XP, níveis (Interno I → Professor titular), conquistas, desafio do dia e sequência; resumo na tela Hoje.
- 2026-11-21 · Carreira: aviso de nível e conquista; XP no resultado do OSCE. Item 1 concluído.
- 2026-11-22 · 1A: caso vivo de IAM com supra de ST (motor de caso vivo, monitor, ECG de 12 derivações, debriefing, XP). Roteiro reorganizado por sistema.
- 2026-11-22 · 1B: Treino de ECG com 18 padrões de 12 derivações (quiz e atlas), XP na Carreira.
- 2026-11-22 · 1C: minijogo de RCP e desfibrilação (frequência, fração de compressão, pausas, choque seguro, adrenalina), XP na Carreira.
- 2026-11-22 · 1A+: caso vivo de bradicardia instável (BAV total), com ritmo de marca-passo no monitor.
- 2026-11-22 · 1A+: caso vivo de taquicardia instável (TV com pulso, cardioversão sincronizada); alarmes de TV e marca-passo no monitor.
- 2026-11-23 · 1A+: caso vivo de edema agudo de pulmão hipertensivo (VNI e vasodilatador).
- 2026-11-23 · 1A+: megacode ACLS (FV → AESP → RCE, Hs e Ts) em tempo real; casos podem definir a velocidade do relógio.
- 2026-11-23 · 1A+: emergência hipertensiva com dissecção de aorta. Casos vivos do Cardiovascular concluídos (6 casos).
- 2026-11-23 · 1D: plantão do pronto-socorro com classificação de risco (Manchester) e fila, ligado aos casos vivos.
- 2026-11-24 · 1E: 5 estações de OSCE cardiovascular novas e 10 manobras. **Sistema 1 (Cardiovascular) concluído.**
- 2026-11-24 · 2A: início do sistema Respiratório com o caso vivo de asma grave.
- 2026-11-24 · 2A: caso vivo de pneumotórax hipertensivo pós-trauma.
- 2026-11-24 · 2A: caso vivo de DPOC exacerbada com acidose respiratória (gasometria calculada pelo pCO₂).
- 2026-11-25 · 2A: caso vivo de pneumonia com choque séptico (pacote da 1ª hora).
- 2026-11-25 · 2A: caso vivo de TEP com evolução para alto risco. Casos vivos do Respiratório concluídos (5 casos).
- 2026-11-25 · 2B: treino de gasometria arterial passo a passo.
- 2026-11-25 · 2B: treino de radiografia de tórax (9 padrões esquemáticos, quiz e atlas).
- 2026-11-26 · 2C: motor de procedimentos passo a passo com SRI e drenagem torácica.
- 2026-11-26 · 2C: oxigenoterapia (dispositivo e fluxo por cenário).
- 2026-11-26 · 2D: plantão do pronto-socorro respiratório.
- 2026-11-26 · 2E: 5 estações de OSCE respiratório novas e 6 manobras. **Sistema 2 (Respiratório) concluído.**
- 2026-11-27 · 3A: início do sistema Abdome com o caso vivo de HDA varicosa.
- 2026-11-27 · 3A: caso vivo de colangite aguda grave (Tokyo 2018).
- 2026-11-27 · 3A: caso vivo de apendicite aguda (relógio de horas para casos longos).
- 2026-11-27 · 3A: caso vivo de pancreatite aguda biliar.
- 2026-11-28 · 3A: caso vivo de obstrução intestinal por bridas. Casos vivos do Abdome concluídos (5 casos).
- 2026-11-28 · 3B: interpretação de exames do abdome (laboratório e radiografia).
- 2026-11-28 · 3C: procedimentos de sondagem nasogástrica e paracentese.
- 2026-11-28 · Jogo 3D: os casos vivos passam a acontecer numa sala de emergência 3D interativa.
- 2026-11-30 · Geração de casos pausada a pedido do dono (casos vivos e plantões marcados [-]).
- 2026-11-30 · Caso vivo de AVC isquêmico (trombólise e trombectomia).
- 2026-11-30 · Plantão do pronto-socorro de abdome e digestivo (10 pacientes).
- 2026-11-30 · Ranking semanal opcional (apelido, sem e-mail).
- 2026-11-30 · Data de revisão de cada banco e das estações visível para o aluno.
- 2026-11-30 · SOP3 chega a 150 questões: todas as matérias da PR2 com pelo menos 150.
- 2026-11-30 · SOP3 com mais 32 inéditas (120 no total).
- 2026-11-30 · GIS2 chega a 150 questões (30 novas, 12 de validade e precisão).
- 2026-11-30 · Tamanho do texto das questões e "Ouvir questão".
- 2026-11-30 · Chefes do OSCE na Jornada: a nota das estações vira dano.
- 2026-11-30 · Resumos de HMP-IV (26 temas): todas as 7 matérias têm resumo por tema.
- 2026-11-30 · Resumos de SOP3 (5 temas) e lembretes de bem-estar por baixo das janelas abertas.
- 2026-11-30 · GIS2 com 43 questões inéditas de cálculo e conceito (números gerados e conferidos por script).
- 2026-11-30 · SOP3 com 43 questões inéditas (antes só questões de prova, nada no plano grátis) e lembrete de sono depois da meia-noite.
- 2026-11-30 · Ponte OSCE ↔ teoria: da estação para as questões e o resumo do tema, e da questão para as estações do sistema.
- 2026-11-30 · Porcentagem dos alunos em cada alternativa, depois de responder.
- 2026-11-30 · Metacognição: autoavaliação antes da nota no OSCE e confiança (chute/dúvida/certeza) nas questões, com "Errei com certeza" no caderno de erros e painel de confiança nas Estatísticas. A média anônima do OSCE passa a receber uma contribuição por tentativa (antes, cada autoavaliação reenviava).
- 2026-11-30 · Reportar erro em questões e estações, com fila no painel do administrador; janelas de diálogo abrem por cima de tudo (antes podiam ficar atrás do rodapé no computador).
- 2026-11-30 · Alinhado às pesquisas com estudantes: revisão do dia unificada (questões, flashcards e OSCE), lembrete de pausa, modo foco e apoio do CVV.
- 2026-11-30 · OSCE restrito aos materiais: estações e casos criados para o jogo viram "treino extra (fora do material)", desligado por padrão.
- 2026-11-30 · Escudo de plantão e baú da semana na Jornada.
- 2026-11-30 · Estação de orientação de alta e adesão (pós-infarto com stent).
- 2026-11-30 · Estação de notícia difícil (SPIKES), com falas próprias por caso e itens a evitar.
- 2026-11-29 · Anamnese dirigida: casos de febre (pielonefrite) e lombalgia (cauda equina); pergunta de anestesia em sela.
- 2026-11-29 · Guarda-roupa do avatar com itens liberados por conquistas.
- 2026-11-29 · Efeitos de batalha, sons e aviso de maestria.
- 2026-11-29 · Masmorras por tema e chefe da semana.
- 2026-11-29 · Jornada sincronizada entre aparelhos.
- 2026-11-29 · Jornada do Residente (RPG de estudo): maestria por matéria, missões diárias, chefes em 3 níveis, créditos, loja e troféus.
- 2026-11-29 · OSCE pela fala: estação e anamnese conduzidas falando, com legenda, confirmação das ações e exemplos; caminhada até o paciente não trava mais.
- 2026-11-29 · OSCE legível no tema escuro: topo, cronômetro, cartão de leitura, balão de fala, barra de ações e dicas passam a usar as cores do tema (antes texto claro em fundo branco fixo); texto sobre a cena 3D com cor própria.
- 2026-11-29 · Anamnese dirigida: casos de dispneia e síncope; banco de perguntas ampliado para 50.
- 2026-11-29 · Neurológico revisado: 7 pontos-chave novos e inspeção neurológica mais fiel ao caso.
- 2026-11-29 · App mais leve: compressão gzip no servidor (banco PR2 de 2,7 MB para 0,7 MB), Firebase só para quem tem conta, gráfico de estatísticas sem biblioteca (−365 KB), pacote principal 87 KB comprimido, download das outras provas só em ociosidade e fora do modo economia, qualidade gráfica automática no 3D.
- 2026-11-29 · Abdome agudo: 4 estações novas (apendicite, colecistite, obstrução, pancreatite); total de 234 estações.
- 2026-11-29 · Estações de anamnese dirigida: dor torácica, dor abdominal e cefaleia.
- 2026-11-28 · Relatório do OSCE por competência, com média anônima dos alunos.
- 2026-11-28 · Treino em dupla com dois celulares e código de sala.
- 2026-11-28 · Flashcards gerados dos erros (questões e OSCE) com repetição espaçada.
- 2026-11-28 · Painel do administrador com assinantes, receita, cancelamentos e conversão.
- 2026-11-28 · Conteúdo protegido: questões e estações de OSCE vêm do servidor conforme o plano; página de vendas, termos e privacidade.
- 2026-11-28 · Trilha OSCE do 4º período (domínio, revisão espaçada, ritmo até a prova) e teste grátis de 7 dias.
- 2026-11-28 · Foco em OSCE + 4º período como produto pago: assinatura Mercado Pago, plano grátis × Premium, página de planos e menu com o OSCE em primeiro.
- 2026-11-28 · 3D refeito: personagens humanos, enfermeira da equipe com rotas e RCP, oclusão de ambiente e câmera para celular.
- 2026-12-01 · SOP 3 AMANDA: +46 questões (fotos das provas do caderno 7 e roteiro MED Impulso de digestório com respostas esperadas); total de 198 questões AMANDA e 348 na aba. Tabelas Markdown com separador `|---|` e de 3+ colunas corrigidas no celular.
- 2026-12-02 · Anatomia 3D (#/anatomia): corpo inteiro do BodyParts3D (CC BY 4.0, via abussola-med-models 1.2.0 fixado por SHA-512) — 1.652 estruturas masculinas em 7 camadas baixadas sob demanda e corpo feminino simplificado; filtro por sistema, busca, isolar/esconder, corte horizontal, quiz "Onde fica?"/"Qual é?" e créditos. Para trocar a versão dos modelos: `npm run anatomia-modelos`.
- 2026-12-02 · Anatomia 3D: XP na Carreira (+4 por acerto no quiz, conquista Anatomista), botão "Ver no 3D" nas questões de SOP 3, Fisiopatologia, Propedêutica e Bases (o órgão citado abre isolado) e tireoide/paratireoides esquemáticas posicionadas pela cricoide e traqueia do modelo.
- 2026-12-02 · Identidade visual "brinquedo": personagens em blocos de plástico no OSCE (padrão; Bonecos e Clínico opcionais), botões que afundam, títulos em Nunito, barra de status (nível, XP, sequência, créditos), resultados com estrelas/confete/som e página de vendas com cena 3D interativa e cartões que entram ao rolar.
- 2026-12-02 · Saguão 3D do hospital-escola (#/saguao): avatar com jaleco/estetoscópio da Jornada anda (joystick, WASD, toque no chão) até 7 portas que abrem e levam às áreas do app; recepção, canteiro com árvore, bancos com pacientes, NPCs circulando, luz do dia com sombras, oclusão de ambiente e brilho nas placas (qualidade alta). Personagem "estilizado" (mais real, ainda de jogo) virou o padrão do OSCE e da página de vendas.
- 2026-12-03 · Realismo: pessoas MakeHuman (CC0) no saguão, na página de vendas e no OSCE (visual padrão "Realista"; boneco invisível guarda cliques, âncoras, posturas e animações), pacientes expostos para exame, pontos de exame levados para a anatomia real, instrumentos remodelados; interface mais sóbria (fonte Geist, bordas finas, sem confete).
- 2026-12-03 · Desempenho do 3D: pessoas em versão completa e leve (até 60% menos triângulos), poses só com quatérnios, culling, peças estáticas do cenário juntadas por material (saguão 235→80 desenhos; OSCE 731→311), mapa de sombras redesenhado poucas vezes por segundo e sombra padrão fora da qualidade alta.
- 2026-12-03 · Saguão premium em primeira pessoa (padrão; botão para terceira pessoa): mármore claro, parede de madeira, jardim vertical, colunas de pedra, forro liso com spots, recepção com tampo de quartzo, poltronas de couro claro, TV de avisos, relógio, quadros, vista externa pela fachada de vidro, 11 pessoas (fila, espera, conversa, circulando) com versão completa quando o jogador chega perto; sempre com antisserrilhado e resolução mínima de 1,25×; listras de sombra corrigidas.
- 2026-12-03 · Primeira leva da análise de concorrentes (Doctordle, UWorld, AMBOSS/Anki, Body Interact): Caso do Dia (#/caso-do-dia; 73 estações dos materiais com diagnóstico no gabarito, src/data/osce/caso-do-dia.json; pistas a cada erro, 🟨 para mesmo sistema, placar e sequência no aparelho, texto e imagem para compartilhar; API /api/caso-do-dia sem dias futuros), cartões de resultado em imagem (OSCE, chefe derrotado, sequência, Caso do Dia), app instalável (manifest, ícones, atalhos, convite na Hoje, passo a passo no iPhone), lembrete diário (calendário .ics em qualquer aparelho; notificação por Periodic Background Sync no Android com o app instalado, só se não estudou no dia), exportação para o Anki (flashcards e caderno de erros) e vídeo de 30 s na página de vendas.
- 2026-12-03 · Nova marca: o app passa a se chamar **Bulha** (B1 e B2, o "tum-tá"). Logo em vetor (src/app/core/marca.ts, nome desenhado com Nunito Black, SIL OFL), ícones do app, favicon, cartões de compartilhar e vídeo da página de vendas atualizados. Chaves internas de dados (pr.v2.*, caches estudo-pr-*) mantidas para não perder o progresso de ninguém.
- 2026-12-03 · Mascotes **Tum** (B1, índigo, de óculos) e **Tá** (B2, coral, com topete), em SVG com 5 humores e animação "tum-tá" (sem animação para quem reduz movimento). Aparecem nas telas vazias, no carregamento, no resultado das questões, do OSCE, do Caso do Dia e das batalhas, e com uma dica na Jornada.
- 2026-12-03 · Tum e Tá na página de vendas (apresentação no topo e chamada final com botão) e no vídeo (abertura, cena das questões comemorando junto com a resposta correta e fechamento), pulando no ritmo da música.
- 2026-12-03 · Caso do Dia com os mascotes: cada pista é uma mensagem da Tá, que reage ao palpite anterior ("Não é esse", "Quase! É do mesmo sistema", "Pulou? Tudo bem"); no fim, o Tum explica o diagnóstico e o ponto-chave.
- 2026-12-03 · Anatomia 3D: desafio **"Aponte a estrutura"** (botão Desafio no topo). 21 fases curadas em 7 trilhas (ossos, músculos, digestório, respiratório, coração e vasos, nervoso e olho, urinário/genital/endócrino), do básico ao avançado, com nomes conferidos contra o modelo por teste (src/anatomia/desafios.ts). Rodadas de 10: "Onde fica?" quando a estrutura dá para ver e tocar, "Qual é?" quando ela é profunda; fases de estruturas profundas mostram só as peças da fase e o resto em contorno; câmera enquadra a região da fase. Dica da Tá (aproxima a câmera ou corta duas opções; acerto vale meio ponto), estrelas, próxima fase com nota 7, domínio por estrutura (2 acertos sem dica) em % por trilha, resultado com mascotes, recorde, compartilhar e "Revise no 3D" (abre a estrutura isolada). Quiz livre continua no mesmo menu. No celular: botões Frente/Costas/Lado/recentralizar e painel de camadas escondido durante o desafio.
- 2026-12-04 · SOP 3 AMANDA removido do site a pedido (banco, disciplina, chefe da Jornada, data de revisão, botão "Ver no 3D" e textos); o banco passa a 2.904 questões. O app ignora progresso antigo de disciplinas que saíram, sem quebrar as telas. A fonte bruta continua em content/pr2/questoes_sop3.json, fora do site.
