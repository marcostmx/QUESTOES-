/**
 * Servidor do app: em desenvolvimento usa o Vite como middleware;
 * em produção serve os arquivos estáticos de dist/.
 */
import compression from 'compression';
import express from 'express';
import path from 'path';
import { rotasAssinatura } from './server/assinatura';
import { rotasConteudo } from './server/conteudo';
import { rotasSala } from './server/sala';
import { rotasMedias } from './server/medias';
import { rotasReportes } from './server/reportes';
import { rotasRespostas } from './server/respostas';
import { rotasRanking } from './server/ranking';
import { rotasCasoDoDia } from './server/casoDoDia';
import { rotasVoz } from './server/voz';
import { configurarProxy } from './server/proxy';
import { cabecalhosSeguranca } from './server/http';

// Uma promessa rejeitada sem tratamento (ex.: a biblioteca do Firestore abre a conexão em segundo plano e
// rejeita quando falta credencial) derrubaria a instância inteira no Node 22. Registra e segue: a própria
// requisição já recebe o erro e responde 502.
process.on('unhandledRejection', motivo => {
  console.error('promessa rejeitada sem tratamento:', motivo instanceof Error ? motivo.message : motivo);
});

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  configurarProxy(app);
  // em produção, CSP completa com o hash do script inline do build
  cabecalhosSeguranca(app, { indexHtml: process.env.NODE_ENV === 'production' ? path.join(process.cwd(), 'dist/index.html') : undefined });
  // gzip/brotli não vêm do Cloud Run: comprime JSON (questões), JS e CSS aqui (≈ 5× menos dados)
  app.use(compression({ threshold: 1024 }));
  app.use(rotasAssinatura());
  app.use(rotasConteudo());
  app.use(rotasSala());
  app.use(rotasMedias());
  app.use(rotasReportes());
  app.use(rotasRespostas());
  app.use(rotasRanking());
  app.use(rotasCasoDoDia());
  app.use(rotasVoz());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, { maxAge: '1y', index: false }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor em http://localhost:${PORT}`);
  });
}

startServer();
