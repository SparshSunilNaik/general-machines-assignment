import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import type { Connect, Plugin } from 'vite';

/** Mirror Vercel's `cleanUrls` for the static submission page in `vite dev` / `vite preview` (and e2e tests). */
function cleanSubmissionUrl(): Plugin {
  const mw: Connect.NextHandleFunction = (req, _res, next) => {
    if (req.url && /^\/submission\/?(\?.*)?$/.test(req.url)) req.url = '/submission.html' + (req.url.split('?')[1] ? '?' + req.url.split('?')[1] : '');
    next();
  };
  return {
    name: 'clean-submission-url',
    configureServer: (s) => void s.middlewares.use(mw),
    configurePreviewServer: (s) => void s.middlewares.use(mw),
  };
}

export default defineConfig({
  plugins: [react(), cleanSubmissionUrl()],
  worker: { format: 'es' },
  build: { target: 'es2022', sourcemap: true, chunkSizeWarningLimit: 2000 },
  test: {
    include: ['src/**/*.test.ts', 'tests/acceptance/**/*.test.ts'],
    environment: 'node',
    // Files run one at a time so the timing budgets measure the engine, not CPU contention between files.
    fileParallelism: false,
  },
});
