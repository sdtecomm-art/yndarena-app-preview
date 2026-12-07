import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, /api/* runs the same handlers Vercel runs in production (the api folder).
const devApi = () => ({
  name: 'dev-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const m = req.url.match(/^\/api\/(chat|transcribe)(\?.*)?$/);
      if (!m) return next();
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const buf = Buffer.concat(chunks);
      const json = String(req.headers['content-type'] || '').includes('json');
      const { default: handler } = await server.ssrLoadModule(`/api/${m[1]}.js`);
      const out = { status(c) { res.statusCode = c; return out; }, json(o) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); } };
      await handler({ method: req.method, headers: req.headers, body: json ? buf.toString('utf8') : buf }, out);
    });
  },
});

// Relative base so the build also works from a sub-path or as a static preview.
export default defineConfig({ base: './', plugins: [react(), devApi()] });
