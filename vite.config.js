import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, /api/chat runs the same handler Vercel runs in production (api/chat.js).
const devApi = () => ({
  name: 'dev-api',
  configureServer(server) {
    server.middlewares.use('/api/chat', async (req, res) => {
      let raw = '';
      for await (const c of req) raw += c;
      const { default: handler } = await server.ssrLoadModule('/api/chat.js');
      const out = { status(c) { res.statusCode = c; return out; }, json(o) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); } };
      await handler({ method: req.method, body: raw }, out);
    });
  },
});

// Relative base so the build also works from a sub-path or as a static preview.
export default defineConfig({ base: './', plugins: [react(), devApi()] });
