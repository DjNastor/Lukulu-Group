import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import healthHandler from './api/health.js';
import newsHandler from './api/news.js';
import enquiriesHandler from './api/enquiries.js';
import checkoutHandler from './api/checkout.js';
import billingPortalHandler from './api/billing-portal.js';
import stripeWebhookHandler from './api/stripe-webhook.js';
import applicationsHandler from './api/applications.js';
import accountHandler from './api/account.js';
import academyDashboardHandler from './api/academy-dashboard.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Stripe webhook needs raw body for signature verification via Web Request interface
  app.post(
    '/api/stripe-webhook',
    express.raw({ type: '*/*', limit: '1048576' }),
    async (req, res) => {
      try {
        const protocol = req.protocol || 'http';
        const host = req.get('host') || `localhost:${PORT}`;
        const url = `${protocol}://${host}${req.originalUrl}`;
        const headers = new Headers();
        for (const [key, value] of Object.entries(req.headers)) {
          if (typeof value === 'string') headers.set(key, value);
          else if (Array.isArray(value)) headers.set(key, value.join(', '));
        }
        const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
        const webRequest = new Request(url, {
          method: 'POST',
          headers,
          body: new Uint8Array(rawBody),
        });
        const webResponse = await stripeWebhookHandler.fetch(webRequest);
        res.status(webResponse.status);
        webResponse.headers.forEach((value, key) => res.setHeader(key, value));
        const text = await webResponse.text();
        res.send(text);
      } catch (error) {
        console.error('Stripe webhook adapter error:', error);
        res.status(500).json({ error: 'Webhook processing failed.' });
      }
    },
  );

  // JSON body parser for standard API routes
  app.use('/api', express.json({ limit: '64kb' }));

  app.all('/api/health', (req, res) => void healthHandler(req, res));
  app.all('/api/news', (req, res) => void newsHandler(req, res));
  app.all('/api/enquiries', (req, res) => void enquiriesHandler(req, res));
  app.all('/api/checkout', (req, res) => void checkoutHandler(req, res));
  app.all('/api/billing-portal', (req, res) => void billingPortalHandler(req, res));
  app.all('/api/applications', (req, res) => void applicationsHandler(req, res));
  app.all('/api/account', (req, res) => void accountHandler(req, res));
  app.all('/api/academy-dashboard', (req, res) => void academyDashboardHandler(req, res));

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lukulu Academy & Recordings server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
