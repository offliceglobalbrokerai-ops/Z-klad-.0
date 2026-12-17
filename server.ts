import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { initDatabase } from './src/database/db.ts';
import { seedDatabaseIfEmpty } from './src/database/seed.ts';
import { WorldCoreRepository } from './src/database/repository.ts';
import { SecurityFoundationService } from './src/backend/securityFoundation.ts';
import { createApiRouter } from './src/backend/apiRouter.ts';

export interface AppServerContext {
  app: express.Express;
  repo: WorldCoreRepository;
  security: SecurityFoundationService;
}

export function createWorldCoreApp(dbPath?: string): AppServerContext {
  const db = initDatabase(dbPath);
  seedDatabaseIfEmpty(db);

  const repo = new WorldCoreRepository(db);
  const security = new SecurityFoundationService(db);

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createApiRouter(repo, security));

  return { app, repo, security };
}

async function startServer() {
  const { app } = createWorldCoreApp();
  const port = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[WORLD CORE X] GLOBAL BROKER AI listening on http://0.0.0.0:${port}`);
  });
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('[WORLD CORE X] Fatal startup error:', err);
    process.exit(1);
  });
}
