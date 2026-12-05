// Varredura única: abre cada rota em iPhone 13 e grava resumo em texto (sem capturas).
// Uso: PORT=3998 npx tsx server.ts &  ;  node scripts/varredura-rotas.mjs [saida.txt]
import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)('playwright');
import { writeFileSync } from 'node:fs';
const BASE = `http://localhost:${process.env.PORT ?? 3998}`;
const rotas = ['', 'praticar', 'simulado', 'planos', 'admin', 'flashcards', 'caso-do-dia', 'dupla', 'jornada', 'chefe-osce/cardio', 'ala/cardiologia', 'termos', 'privacidade', 'osce', 'carreira', 'casos', 'ecg', 'gasometria', 'rx', 'revisao', 'erros', 'favoritos', 'biblioteca', 'estatisticas', 'busca', 'conta', 'questao/x', 'conheca', 'chefe/semana', 'plantao', 'rcp', 'anatomia', 'sessao', 'rota-inexistente'];
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--no-sandbox'] });
const ctx = await browser.newContext({ ...devices['iPhone 13'] });
const linhas = [];
for (const r of rotas) {
  const p = await ctx.newPage();
  const erros = [], falhas = [];
  p.on('console', m => { if (m.type() === 'error') erros.push(m.text().slice(0, 120)); });
  p.on('pageerror', e => erros.push('pageerror: ' + e.message.slice(0, 120)));
  p.on('requestfailed', q => falhas.push(q.url().slice(0, 90)));
  p.on('response', q => { if (q.status() >= 400) falhas.push(q.status() + ' ' + q.url().slice(0, 90)); });
  const t0 = Date.now();
  await p.goto(`${BASE}/#/${r}`, { waitUntil: 'load' }).catch(e => erros.push('goto: ' + e.message.slice(0, 80)));
  await p.waitForTimeout(2500);
  const txt = await p.evaluate(() => (document.querySelector('main') ?? document.body).innerText.trim().length).catch(() => -1);
  const vazio = txt < 20;
  if (erros.length || falhas.length || vazio)
    linhas.push(`#/${r} [${Date.now() - t0}ms] ${vazio ? 'VAZIA(' + txt + ') ' : ''}erros=${[...new Set(erros)].join(' | ')} falhas=${[...new Set(falhas)].join(' | ')}`);
  await p.close();
}
await browser.close();
const out = `Rotas: ${rotas.length}; com problema: ${linhas.length}\n` + linhas.join('\n') + '\n';
writeFileSync(process.argv[2] ?? 'varredura.txt', out);
console.log(out);
