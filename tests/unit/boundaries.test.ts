import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CODE_EXTENSIONS,
  findBoundaryViolations,
  formatViolation,
  type SourceFile,
} from '../../scripts/lib/boundaries';

/**
 * Frontera del núcleo, capa 2 (spec R-01, AC-07). La capa 1 es `tsc -p tsconfig.game.json`.
 * Si este test falla, el mensaje lista `archivo:línea [regla] detalle` de cada violación.
 */
const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url));

function readCodeFiles(relativeDir: string): SourceFile[] {
  const absolute = join(REPO_ROOT, relativeDir);
  return readdirSync(absolute, { recursive: true, encoding: 'utf8' })
    .filter((name) => CODE_EXTENSIONS.some((ext) => name.endsWith(ext)))
    .sort()
    .map((name) => {
      const full = join(absolute, name);
      return { path: relative(REPO_ROOT, full).split(sep).join('/'), source: readFileSync(full, 'utf8') };
    });
}

describe('frontera del núcleo (AC-07)', () => {
  it('src/Game no importa pixi.js ni módulos de fuera, ni usa window/document', () => {
    const files = readCodeFiles('src/Game');
    expect(files.length).toBeGreaterThan(0);
    const messages = findBoundaryViolations(files, 'src/Game').map(formatViolation);
    expect(messages, `Violaciones de la frontera del núcleo:\n${messages.join('\n')}`).toEqual([]);
  });

  it('el detector nombra el archivo del fixture que viola la frontera', () => {
    const root = 'tests/fixtures/boundaries/src/Game';
    const messages = findBoundaryViolations(readCodeFiles(root), root).map(formatViolation);
    const file = `${root}/violacion.ts`;
    expect(messages).toEqual([
      `${file}:4 [pixi] importa 'pixi.js': PixiJS no puede entrar en el núcleo`,
      `${file}:5 [outside-game] importa '../../../../../src/Client/viewport' (→ src/Client/viewport), fuera de ${root}/`,
      `${file}:9 [browser-global] usa 'window': el núcleo no puede depender del navegador`,
      `${file}:10 [browser-global] usa 'document': el núcleo no puede depender del navegador`,
    ]);
  });

  it('detecta las otras formas de salir del núcleo', () => {
    const source = [
      "import type { Texture } from 'pixi.js';",
      "export * from '@pixi/core';",
      "const fs = await import('node:fs');",
      "const r = require('lodash');",
      "import data from '/content/x.json';",
      'const a = globalThis.window;',
      'if (typeof document !== "undefined") {}',
      'function f() { return window; }',
      "const links = [...document.querySelectorAll('a')];",
      'const w = ok ? window : undefined;',
      "const g = globalThis['document'];",
    ].join('\n');
    const rules = findBoundaryViolations([{ path: 'src/Game/a.ts', source }], 'src/Game').map(
      (v) => `${v.line}:${v.rule}`,
    );
    expect(rules).toEqual([
      '1:pixi',
      '2:pixi',
      '3:outside-game',
      '4:outside-game',
      '5:outside-game',
      '6:browser-global',
      '7:browser-global',
      '8:browser-global',
      '9:browser-global',
      '10:browser-global',
      '11:browser-global',
    ]);
  });

  it('no confunde con imports ni globales lo que no lo es', () => {
    const source = [
      "const letras = Array.from('abc');",
      'interface Nota {',
      '  document?: string;',
      '  window: number;',
      '}',
      'const n = { titulo: 1, document: 2 };',
      'const m = nota.document + spread(...lista);',
      "const texto = 'window y document';",
    ].join('\n');
    expect(findBoundaryViolations([{ path: 'src/Game/b.ts', source }], 'src/Game')).toEqual([]);
  });
});
