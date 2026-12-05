import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateSchemaLite } from '../../scripts/lib/jsonSchemaLite';

/** Datos de content/ contra su esquema, y coherencia entre archivos de configuración (spec R-01). */
const read = (path: string): string => readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf8');
const readJson = (path: string): unknown => JSON.parse(read(path));

describe('content/ cumple sus esquemas', () => {
  it.each([
    ['content/balance/display.json', 'content/balance/display.schema.json'],
    ['content/text/ui.json', 'content/text/ui.schema.json'],
  ])('%s', (data, schema) => {
    expect(validateSchemaLite(readJson(data), readJson(schema))).toEqual([]);
  });

  it('el validador rechaza claves que faltan, sobran o tienen otro tipo', () => {
    const schema = readJson('content/text/ui.schema.json');
    expect(validateSchemaLite({ title: 'Umbral', extra: 1 }, schema)).toEqual([
      "$: falta la clave obligatoria 'rotateNotice'",
      "$: clave no permitida 'extra'",
    ]);
    expect(validateSchemaLite({ title: '', rotateNotice: 3 }, schema)).toEqual([
      '$.title: longitud menor que 1',
      '$.rotateNotice: se esperaba string y es integer',
    ]);
  });
});

describe('coherencia de la publicación', () => {
  const ui = readJson('content/text/ui.json') as { title: string };

  it('el manifest web usa el título de ui.json y display standalone', () => {
    const manifest = readJson('public/manifest.webmanifest') as { name: string; display: string };
    expect(manifest.name).toBe(ui.title);
    expect(manifest.display).toBe('standalone');
  });

  it('netlify.toml, engines y el lockfile usan la versión de Node de .nvmrc', () => {
    const nvmrc = read('.nvmrc').trim();
    expect(nvmrc).toMatch(/^\d+\.\d+\.\d+$/);
    expect(read('netlify.toml')).toContain(`NODE_VERSION = "${nvmrc}"`);

    const pkg = readJson('package.json') as { engines: { node: string } };
    const lock = readJson('package-lock.json') as { packages: Record<string, { engines?: { node: string } }> };
    expect(lock.packages['']?.engines?.node).toBe(pkg.engines.node);

    // engines tiene la forma ">=X.Y.Z <M": .nvmrc debe caer dentro.
    const match = /^>=(\d+)\.(\d+)\.(\d+) <(\d+)$/.exec(pkg.engines.node);
    expect(match, `engines.node con forma inesperada: ${pkg.engines.node}`).not.toBeNull();
    const [, minMajor = 0, minMinor = 0, minPatch = 0, maxMajor = 0] = match!.map(Number);
    const [major = 0, minor = 0, patch = 0] = nvmrc.split('.').map(Number);
    const order = (a: number, b: number, c: number): number => (a * 1000 + b) * 1000 + c;
    expect(order(major, minor, patch)).toBeGreaterThanOrEqual(order(minMajor, minMinor, minPatch));
    expect(major).toBeLessThan(maxMajor);
  });

  it('el título antiguo no aparece en el código ni en los datos publicados', () => {
    const banned = /donde\s+mueren/i;
    for (const path of ['index.html', 'public/manifest.webmanifest', 'content/text/ui.json']) {
      expect(read(path), path).not.toMatch(banned);
    }
  });
});
