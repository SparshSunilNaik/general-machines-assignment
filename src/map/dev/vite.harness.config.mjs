import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const root = '/Users/sparshsunilnaik/Documents/assi/general-machines-assignment/.claude/worktrees/agent-a5bc9a24308597912';
export default defineConfig({
  root,
  plugins: [react()],
  build: {
    outDir: '/private/tmp/claude-501/-Users-sparshsunilnaik-Documents-assi/7f19daab-f215-4451-adb9-7be580647799/scratchpad/dist-harness',
    emptyOutDir: true,
    target: 'es2022',
    rollupOptions: { input: root + '/src/map/dev/harness.html' },
  },
});
