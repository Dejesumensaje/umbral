import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const GAME_DIR = resolve(import.meta.dirname, "../../src/Game");

/** Devuelve las violaciones de frontera del núcleo en un texto fuente. */
export function findViolations(source: string): string[] {
  const out: string[] = [];
  const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  const specifiers = [...code.matchAll(/(?:from\s*|import\s*\(?\s*|require\s*\(\s*)["']([^"']+)["']/g)].map((m) => m[1] ?? "");
  for (const s of specifiers) {
    if (s === "pixi.js" || s.startsWith("pixi.js/")) out.push(`importa ${s}`);
    else if (/(^|\/)(Render|Client)(\/|$)/.test(s)) out.push(`importa ${s}`);
  }
  if (/\b(document|window)\b/.test(code)) out.push("usa document/window");
  return out;
}

function listTs(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? listTs(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : [],
  );
}

describe("frontera del núcleo (src/Game)", () => {
  it("ningún archivo importa Pixi, Render o Client ni usa document/window", () => {
    for (const file of listTs(GAME_DIR)) {
      expect({ file, v: findViolations(readFileSync(file, "utf8")) }).toEqual({ file, v: [] });
    }
  });

  it("el detector funciona sobre texto de ejemplo", () => {
    expect(findViolations(`import { Sprite } from "pixi.js";`)).toHaveLength(1);
    expect(findViolations(`import x from '../Render/Pipeline.ts';`)).toHaveLength(1);
    expect(findViolations(`import x from "../Client/main.ts";`)).toHaveLength(1);
    expect(findViolations(`const w = window.innerWidth;`)).toHaveLength(1);
    expect(findViolations(`document.body;`)).toHaveLength(1);
    expect(findViolations(`// window y pixi.js en comentario\nimport { a } from "./a.ts";`)).toEqual([]);
  });
});
