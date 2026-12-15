import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';

/**
 * Sha del commit que se construye, inyectado en el bundle como `__BUILD_SHA__`.
 * Orden: Netlify (`COMMIT_REF`), GitHub Actions (`GITHUB_SHA`), git local; si nada responde, `dev`.
 */
function resolveBuildSha(): string {
  const fromEnv = process.env['COMMIT_REF'] || process.env['GITHUB_SHA'];
  if (fromEnv) return fromEnv;
  try {
    return execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'dev';
  }
}

const SHORT_SHA_LENGTH = 7;
const buildSha = resolveBuildSha();
const shortSha = buildSha === 'dev' ? buildSha : buildSha.slice(0, SHORT_SHA_LENGTH);

/** El título del documento sale de content/text/ui.json, no de index.html. */
function uiTextInHtml(): Plugin {
  return {
    name: 'umbral-ui-text-in-html',
    transformIndexHtml(html) {
      const ui = JSON.parse(readFileSync(new URL('./content/text/ui.json', import.meta.url), 'utf8')) as {
        title: string;
      };
      const escaped = ui.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
      return html.replaceAll('%UMBRAL_TITLE%', escaped);
    },
  };
}

export default defineConfig({
  define: {
    __BUILD_SHA__: JSON.stringify(shortSha),
  },
  plugins: [uiTextInHtml()],
  build: {
    target: 'es2023',
    // Entradas: el juego, la escena de depuración de partículas y niebla, y la página de medición en
    // dispositivo (herramientas de QA de R-03).
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        particulas: resolve(import.meta.dirname, 'particulas.html'),
        medicion: resolve(import.meta.dirname, 'medicion.html'),
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
