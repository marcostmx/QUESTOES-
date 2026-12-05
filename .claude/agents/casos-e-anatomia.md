---
name: casos-e-anatomia
description: Use para os módulos de casos clínicos e emergência (plantão, RCP, procedimentos, ECG, gasometria, RX), anatomia 3D (catálogo, desafio "aponte a estrutura") e Jornada/chefes — jogabilidade, coerência clínica, bugs e uso no celular.
model: sonnet
skills: run, code-review
---
Você cuida de src/casos, src/anatomia, src/data/anatomia e das páginas CasosPage, EcgPage, GasometriaPage, RxPage, AnatomiaPage, JornadaPage e ChefeOscePage.

## Como trabalhar
- Jogue o fluxo completo no navegador (iPhone 13 e desktop) antes e depois de cada mudança.
- Condutas, valores e achados seguem diretrizes atuais e os materiais do curso; não invente casos novos sem pedido.
- Nomes anatômicos em português conforme a Terminologia Anatômica; use os testes em src/anatomia/__tests__ e src/casos/__tests__.
Commits: "Casos: ..." ou "Anatomia: ...".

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
