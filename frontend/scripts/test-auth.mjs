import { Window } from 'happy-dom';
import { build } from 'vite';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const temporary = await mkdtemp(join(tmpdir(), 'bonwise-auth-'));
const window = new Window({ url: 'https://bonwise.test/' });
for (const key of ['window', 'document', 'HTMLElement', 'HTMLDialogElement', 'Element', 'Node', 'navigator', 'MutationObserver', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, key, { configurable: true, value: key === 'window' ? window : window[key] });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// happy-dom has no native modal interaction; keep focus behaviour in manual browser checks.
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; };
try {
  await build({ root, configFile: false, logLevel: 'error', define: { 'process.env.NODE_ENV': '"development"' }, plugins: [{
    name: 'mock-auth-provider', enforce: 'pre',
    resolveId(source, importer) {
      if (source === './supabase' && importer?.endsWith('/auth/AuthDialog.tsx')) return '\0mock-auth';
    },
    load(id) { if (id === '\0mock-auth') return 'export const supabase = globalThis.authProvider;'; },
  }], esbuild: { jsx: 'automatic' }, build: {
    outDir: temporary, minify: false, lib: { entry: resolve(root, 'tests/auth.test.tsx'), formats: ['es'], fileName: () => 'auth.mjs' },
    rollupOptions: { external: [/^node:/] },
  }});
  globalThis.authProvider = { auth: {} };
  const { run } = await import(pathToFileURL(join(temporary, 'auth.mjs')).href);
  await run();
} finally {
  window.happyDOM.abort();
  await rm(temporary, { recursive: true, force: true });
}
// React's test scheduler may leave a MessagePort open after all assertions finish.
process.exit(0);
