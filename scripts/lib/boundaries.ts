/**
 * Frontera del núcleo, capa 2 (spec R-01, AC-07; render-notas §6).
 *
 * Revisa el código de `src/Game/` y devuelve una violación por cada:
 * - import de `pixi.js` (o `@pixi/*`);
 * - import de un módulo de fuera de `src/Game/` (paquete, `node:*`, ruta absoluta o relativa que sale);
 * - uso de los globales del navegador `window` o `document`.
 *
 * La capa 1 es tsconfig.game.json (sin tipos del DOM). Este detector es léxico: ignora comentarios y
 * cadenas. Límites conocidos, que para la capa 1: expresiones dentro de `${…}` en plantillas, literales
 * de expresión regular que contienen comillas o acentos graves, y desestructurar el objeto global
 * (`const { document: d } = globalThis`).
 */

export interface SourceFile {
  /** Ruta relativa a la raíz del repo, con `/`. */
  readonly path: string;
  readonly source: string;
}

export type BoundaryRule = 'pixi' | 'outside-game' | 'browser-global';

export interface BoundaryViolation {
  readonly file: string;
  readonly line: number;
  readonly rule: BoundaryRule;
  readonly detail: string;
}

export const CODE_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'] as const;

const BROWSER_GLOBALS = ['window', 'document'] as const;

/**
 * Devuelve el código con comentarios sustituidos por espacios (`code`) y, además, con el contenido
 * de las cadenas sustituido por espacios (`bare`). Se conservan los saltos de línea para poder
 * informar del número de línea.
 */
export function maskSource(source: string): { code: string; bare: string } {
  let code = '';
  let bare = '';
  let i = 0;
  const blank = (ch: string): string => (ch === '\n' ? '\n' : ' ');
  while (i < source.length) {
    const ch = source[i]!;
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') {
        code += ' ';
        bare += ' ';
        i++;
      }
    } else if (ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      const stop = end === -1 ? source.length : end + 2;
      for (; i < stop; i++) {
        code += blank(source[i]!);
        bare += blank(source[i]!);
      }
    } else if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      code += ch;
      bare += ch;
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\\' && i + 1 < source.length) {
          code += source[i]! + source[i + 1]!;
          bare += '  ';
          i += 2;
          continue;
        }
        if (quote !== '`' && source[i] === '\n') break; // cadena sin cerrar: no arrastrar el error
        code += source[i]!;
        bare += blank(source[i]!);
        i++;
      }
      if (i < source.length && source[i] === quote) {
        code += quote;
        bare += quote;
        i++;
      }
    } else {
      code += ch;
      bare += ch;
      i++;
    }
  }
  return { code, bare };
}

function lineAt(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) if (text[i] === '\n') line++;
  return line;
}

function dirname(path: string): string {
  const cut = path.lastIndexOf('/');
  return cut === -1 ? '' : path.slice(0, cut);
}

/** Resuelve `specifier` relativo al archivo `from` (rutas con `/`, sin tocar el disco). */
export function resolveRelative(from: string, specifier: string): string {
  const parts = dirname(from).split('/').filter(Boolean);
  for (const segment of specifier.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (parts.length === 0) return `../${specifier}`; // sale de la raíz del repo
      parts.pop();
    } else {
      parts.push(segment);
    }
  }
  return parts.join('/');
}

const IMPORT_PATTERN = /(?<![.\w$])(?:from|import|require)\s*\(?\s*(['"`])([^'"`\n]+)\1/g;

export function findBoundaryViolations(files: readonly SourceFile[], gameRoot: string): BoundaryViolation[] {
  const root = gameRoot.replace(/\/+$/, '');
  const violations: BoundaryViolation[] = [];

  for (const file of files) {
    const { code, bare } = maskSource(file.source);

    for (const match of code.matchAll(IMPORT_PATTERN)) {
      const specifier = match[2]!;
      const line = lineAt(code, match.index);
      if (specifier === 'pixi.js' || specifier.startsWith('pixi.js/') || specifier.startsWith('@pixi/')) {
        violations.push({
          file: file.path,
          line,
          rule: 'pixi',
          detail: `importa '${specifier}': PixiJS no puede entrar en el núcleo`,
        });
      } else if (specifier.startsWith('./') || specifier.startsWith('../')) {
        const target = resolveRelative(file.path, specifier);
        if (target !== root && !target.startsWith(`${root}/`)) {
          violations.push({
            file: file.path,
            line,
            rule: 'outside-game',
            detail: `importa '${specifier}' (→ ${target}), fuera de ${root}/`,
          });
        }
      } else {
        violations.push({
          file: file.path,
          line,
          rule: 'outside-game',
          detail: `importa '${specifier}', un módulo de fuera de ${root}/`,
        });
      }
    }

    for (const name of BROWSER_GLOBALS) {
      const report = (index: number): void => {
        violations.push({
          file: file.path,
          line: lineAt(bare, index),
          rule: 'browser-global',
          detail: `usa '${name}': el núcleo no puede depender del navegador`,
        });
      };
      // Uso directo: `window`, `[...document.x]`, `a ? window : b`. No cuenta como acceso a una
      // propiedad (`nota.document`) ni como clave de objeto o miembro de tipo (`{ document: … }`).
      const direct = new RegExp(`(?<![\\w$])(?<!(?<!\\.)\\.\\s*)${name}\\b`, 'g');
      for (const match of bare.matchAll(direct)) {
        const before = bare.slice(0, match.index);
        const after = bare.slice(match.index + name.length);
        const isKey = /[{,;]\s*$/.test(before) && /^\s*\??\s*:/.test(after);
        if (!isKey) report(match.index);
      }
      // A través del objeto global: `globalThis.window`, `self.document`, `globalThis['window']`.
      const viaGlobal = new RegExp(
        `\\b(?:globalThis|self)\\s*(?:\\.\\s*${name}\\b|\\[\\s*(['"\`])${name}\\1)`,
        'g',
      );
      for (const match of code.matchAll(viaGlobal)) report(match.index);
    }
  }

  return violations.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}

export function formatViolation(v: BoundaryViolation): string {
  return `${v.file}:${v.line} [${v.rule}] ${v.detail}`;
}
