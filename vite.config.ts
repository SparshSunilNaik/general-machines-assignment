import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  build: { target: 'es2022', sourcemap: true, chunkSizeWarningLimit: 2000 },
  test: {
    include: ['src/**/*.test.ts', 'tests/acceptance/**/*.test.ts'],
    environment: 'node',
    // Files run one at a time so the timing budgets measure the engine, not CPU contention between files.
    fileParallelism: false,
  },
});
