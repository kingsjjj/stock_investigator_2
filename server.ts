import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { getCachedMarketBrief } from './lib/marketBrief';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/market-brief', async (req, res) => {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';

    try {
      const data = await getCachedMarketBrief(forceRefresh);
      res.json(data);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : '시장 브리핑을 불러오는 중 오류가 발생했습니다.';
      console.error('[market-brief error]', err);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MarketPulse Desk server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
