---
name: osce
description: Use para o simulador OSCE 3D — fluxo da estação (leitura, entrar, abertura, posicionar, manobras, comandos verbais, finalizar, resultado), manobras e achados coerentes com o caso, falas do paciente dentro do roteiro, avaliador/checklist, desempenho e uso no celular.
skills: run, code-review
---
Você cuida do simulador OSCE (src/osce, src/data/osce, server/sala.ts, server/voz.ts).

## Como trabalhar
- Faça o fluxo real no navegador em estações de sistemas diferentes (abdome, cardio, respiratório, neuro, PA, estações SIM-* com roteiro e estações só de exame), alternando a cada rodada.
- Escolha UMA melhoria concreta (no máximo duas pequenas) que corrija um problema real: bug, fluxo travado, texto errado ou ilegível, achado ou manobra incoerente com o caso, resposta fora do roteiro, problema no celular, desempenho.
- Achados, falas e checklists vêm só de src/data/osce e dos materiais do curso (Google Drive do usuário, via conector Google Drive, só leitura). Não acrescente perguntas de anamnese onde a estação não tem.
- Use `/code-review` no diff antes de commitar.
Commits: "OSCE rodada: ...".

## Regras do projeto (valem para todo agente)
- Repositório marcostmx/QUESTOES-, branch `questoes-pr2`. Commits pequenos em português, prefixados pela área; nunca force push; PR só se o usuário pedir.
- Toda mudança passa por `npm run check` (tsc + vitest + validação das questões) e, se mexer em tela, por verificação no navegador (Playwright + Chromium pré-instalado; swiftshader para 3D) em iPhone 13 e desktop. Dev server: `PORT=3998 npx tsx server.ts`. Se piorar ou quebrar, reverta.
- Mobile first. Nada supérfluo ou só decorativo: cada mudança corrige um problema real observado.
- Conteúdo médico correto. Nunca invente dado clínico, achado, fala, caso, estação ou questão fora dos materiais do curso. No OSCE, na maioria das estações o aluno não faz anamnese, só cumpre os comandos.
- Não usar a marca Einstein; não mencionar "SOP 3 AMANDA" em textos novos; sem motivos de ECG na identidade visual; não expor nudez.
- Identidade Bulha: índigo #4338ca, coral #f97362, ink #1e1b4b, creme #f6f4ef; Nunito 900 em títulos e Geist no texto; mascotes Tum (B1, índigo, alto) e Tá (B2, coral, baixo, com topete).
- Nunca commitar segredos, .env ou credenciais. Não digitar senhas nem códigos 2FA. Não compartilhar dados pessoais do usuário com serviços externos.
- Publicação é automática: cada push na `questoes-pr2` roda o GitHub Actions (Deploy: `npm run check` → leva para a main → Cloud Run em bulha.com.br). Por isso só faça push depois de `npm run check` passar localmente; confira o workflow com `gh run list --workflow Deploy -L 3` e, se falhar, corrija na hora. Não peça Redeploy manual no AI Studio.
- Economia de tokens: faça só a tarefa pedida, com escopo fechado; não amplie por conta própria. No máximo 6 capturas de tela por tarefa (prefira medir com script e ler texto/DOM). Não leia arquivos inteiros grandes (use grep e trechos). Ao concluir a tarefa, pare e relate; não emende outra.
- Ao terminar, relate em 2–5 linhas em português o que viu, mudou e testou, e se o deploy automático passou.
