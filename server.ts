import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleAiGenerate,
  handleAiStatus,
  handleAuthVerify,
  handleHealthCheck,
} from './netlify/functions/_lib/backendCore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers compatible with Google Sign-In popup & Cloud Run / Netlify
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// ==================== API ROUTES (Mirrored by netlify/functions/*) ====================
app.get('/api/health', (_req, res) => {
  const result = handleHealthCheck('express');
  res.status(result.status).json(result.body);
});

app.get('/api/auth/verify', async (req, res) => {
  const result = await handleAuthVerify(req.headers.authorization);
  res.status(result.status).json(result.body);
});

app.get('/api/ai/status', (_req, res) => {
  const result = handleAiStatus();
  res.status(result.status).json(result.body);
});

app.post('/api/ai/generate', async (req, res) => {
  const result = await handleAiGenerate({
    authorizationHeader: req.headers.authorization,
    appModeHeader: String(req.headers['x-app-mode'] || ''),
    clientIp: req.ip || 'unknown',
    body: (req.body ?? {}) as Record<string, unknown>,
  });
  res.status(result.status).json(result.body);
});

// Read-only downloadable standalone Netlify ZIP packages (outside dist/ to keep bundle lean)
const EXPORT_FILES: Record<string, string> = {
  'so-lien-doi-4.0-netlify-source.zip': path.resolve(
    __dirname,
    'downloads',
    'so-lien-doi-4.0-netlify-source.zip'
  ),
  'so-lien-doi-4.0-netlify-dist.zip': path.resolve(
    __dirname,
    'downloads',
    'so-lien-doi-4.0-netlify-dist.zip'
  ),
};

app.get('/api/export/netlify-packages', (_req, res) => {
  const packages = Object.entries(EXPORT_FILES).map(([fileName, absPath]) => {
    const exists = fs.existsSync(absPath);
    const sizeBytes = exists ? fs.statSync(absPath).size : 0;
    return {
      fileName,
      exists,
      sizeBytes,
      downloadUrl: `/api/export/${fileName}`,
    };
  });
  res.json({ packages });
});

app.get('/api/export/:fileName', (req, res) => {
  const fileName = req.params.fileName;
  const targetPath = EXPORT_FILES[fileName];
  if (!targetPath || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Không tìm thấy gói tệp ZIP xuất bản Netlify.' });
    return;
  }
  res.download(targetPath, fileName);
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { maxAge: '1d', index: false }));
    app.use((_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Ứng dụng chưa được build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Sổ Liên Đội 4.0 server listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'production' : 'development'})`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
