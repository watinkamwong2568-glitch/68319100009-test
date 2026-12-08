import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { inventoryStore } from './server/store.ts';
import type { ActiveStaff, WsServerMessage } from './src/types/inventory.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  await inventoryStore.initializeFromSupabaseIfConfigured();

  const app = express();
  app.use(express.json());

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const clients = new Map<WebSocket, ActiveStaff>();

  const getActiveStaffList = (): ActiveStaff[] => Array.from(clients.values());

  const broadcast = (message: WsServerMessage) => {
    const serialized = JSON.stringify(message);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  };

  wss.on('connection', (ws) => {
    const clientId = crypto.randomUUID().slice(0, 8);
    const staff: ActiveStaff = {
      clientId,
      staffName: `พนักงาน #${clientId.slice(0, 4)}`,
      connectedAt: new Date().toISOString(),
    };
    clients.set(ws, staff);

    const { products, movements } = inventoryStore.getAll();
    const initPayload: WsServerMessage = {
      type: 'init',
      payload: {
        products,
        movements,
        activeStaff: getActiveStaffList(),
        storageMode: inventoryStore.storageMode,
      },
    };
    ws.send(JSON.stringify(initPayload));

    broadcast({
      type: 'presence:update',
      payload: { activeStaff: getActiveStaffList() },
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type: string; staffName?: string };
        if (msg.type === 'presence:identify' && typeof msg.staffName === 'string') {
          const cleanName = msg.staffName.trim().slice(0, 40);
          if (cleanName) {
            const existing = clients.get(ws);
            if (existing) {
              existing.staffName = cleanName;
              broadcast({
                type: 'presence:update',
                payload: { activeStaff: getActiveStaffList() },
              });
            }
          }
        }
      } catch {
        // Ignore malformed ws messages
      }
    });

    ws.on('close', () => {
      clients.delete(ws);
      broadcast({
        type: 'presence:update',
        payload: { activeStaff: getActiveStaffList() },
      });
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, storageMode: inventoryStore.storageMode });
  });

  app.get('/api/inventory', (_req, res) => {
    const data = inventoryStore.getAll();
    res.json({ ...data, storageMode: inventoryStore.storageMode });
  });

  app.get('/api/products/lookup', (req, res) => {
    const code = String(req.query.code || '');
    const product = inventoryStore.lookupByCode(code);
    if (!product) {
      return res.status(404).json({ error: `ไม่พบสินค้าที่มีรหัส "${code}"` });
    }
    return res.json({ product });
  });

  app.post('/api/products', async (req, res) => {
    try {
      const result = await inventoryStore.createProduct(req.body);
      broadcast({
        type: 'product:created',
        payload: result,
      });
      return res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'ไม่สามารถเพิ่มสินค้าได้';
      return res.status(400).json({ error: message });
    }
  });

  app.patch('/api/products/:id', async (req, res) => {
    try {
      const product = await inventoryStore.updateProduct(req.params.id, req.body);
      broadcast({
        type: 'product:updated',
        payload: { product },
      });
      return res.json({ product });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'ไม่สามารถแก้ไขสินค้าได้';
      return res.status(400).json({ error: message });
    }
  });

  app.delete('/api/products/:id', async (req, res) => {
    const deleted = await inventoryStore.deleteProduct(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'ไม่พบสินค้าที่ต้องการลบ' });
    }
    broadcast({
      type: 'product:deleted',
      payload: { id: req.params.id },
    });
    return res.json({ ok: true });
  });

  app.post('/api/movements', async (req, res) => {
    try {
      const result = await inventoryStore.recordMovement(req.body);
      broadcast({
        type: 'stock:moved',
        payload: result,
      });
      return res.status(201).json(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'ไม่สามารถบันทึกรายการได้';
      return res.status(400).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`KlangSync server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
