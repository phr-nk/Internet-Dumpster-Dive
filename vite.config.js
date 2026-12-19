import { defineConfig, loadEnv } from 'vite';
import { feedMiddleware } from './server/feeds.js';
import { imageMiddleware } from './server/listing-images.js';
import { locationMiddleware } from './server/locations.js';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const middleware = feedMiddleware(env);
  const basePath = env.VITE_BASE_PATH || '/';
  return {
    base: '/' + basePath.replace(/^\/+|\/+$/g, '') + (basePath.replace(/\//g, '') ? '/' : ''),
    plugins: [{
      name: 'marketplace-feeds',
      configureServer(server) { server.middlewares.use(locationMiddleware(env)); server.middlewares.use(imageMiddleware); server.middlewares.use(middleware); },
      configurePreviewServer(server) { server.middlewares.use(locationMiddleware(env)); server.middlewares.use(imageMiddleware); server.middlewares.use(middleware); },
    }],
  };
});
