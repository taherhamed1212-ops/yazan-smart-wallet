import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { processGeminiRequest } from './api/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/gemini', async (req, res) => {
    const result = await processGeminiRequest(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/advisor/tips', async (req, res) => {
    const result = await processGeminiRequest({
      ...(req.body && typeof req.body === 'object' ? req.body : {}),
      action: 'advisor',
    });
    res.status(result.status).json(result.body);
  });

  app.post('/api/transactions/quick-parse', async (req, res) => {
    const result = await processGeminiRequest({
      ...(req.body && typeof req.body === 'object' ? req.body : {}),
      action: 'quick-parse',
    });
    res.status(result.status).json(result.body);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Yazan AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
