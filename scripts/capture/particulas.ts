// Uso: node scripts/capture/particulas.ts [--perfil ci|gpu] [--salida artifacts/ronda-2/particulas]
// Sirve dist/ con vite preview (antes: npm run build), abre particulas.html y captura
// 3 instantes por piso (alta), uno con reduceFlicker y uno en baja; mide el coste.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { launch, readRendererInfo, type Perfil } from "./launch.ts";

const args = process.argv.slice(2);
const flag = (n: string, d: string): string => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 && args[i + 1] ? (args[i + 1] as string) : d;
};
const perfil = flag("perfil", "ci") as Perfil;
const out = resolve(flag("salida", "artifacts/ronda-2/particulas"));
const INSTANTES = [2.5, 6, 11];
const SEMILLA = 1;

async function freePort(): Promise<number> {
  return new Promise((res, rej) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const p = (s.address() as { port: number }).port;
      s.close(() => res(p));
    });
    s.on("error", rej);
  });
}

const port = await freePort();
const child = spawn(process.execPath, [resolve("node_modules/vite/bin/vite.js"), "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"], { stdio: "ignore" });
const url = `http://127.0.0.1:${port}/particulas.html`;
try {
  for (let i = 0; ; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* aún no */
    }
    if (i > 100) throw new Error("vite preview no respondió (¿npm run build?)");
    await new Promise((r) => setTimeout(r, 150));
  }
  mkdirSync(out, { recursive: true });
  const { browser, via } = await launch(perfil);
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errores.push(`${m.type()}: ${m.text()}`);
  });
  await page.goto(url);
  await page.waitForFunction(() => (window as unknown as { __particulas?: { ready: boolean } }).__particulas?.ready === true, undefined, { timeout: 20000 });
  const canvas = page.locator("#fx");
  type Api = { load: (p: number, s: number, t: number, o?: object) => unknown; bench: (p: number, q: string, n: number) => unknown };
  const res: Record<string, unknown> = { perfil, via, renderer: await readRendererInfo(page), capturas: [] as unknown[], coste: [] as unknown[] };
  for (let piso = 1; piso <= 5; piso++) {
    const variantes: { tag: string; t: number; o: object }[] = [
      ...INSTANTES.map((t) => ({ tag: `t${t}`, t, o: { quality: "alta", reduceFlicker: false } })),
      { tag: `t${INSTANTES[1]}-reducir`, t: INSTANTES[1] as number, o: { quality: "alta", reduceFlicker: true } },
      { tag: `t${INSTANTES[1]}-baja`, t: INSTANTES[1] as number, o: { quality: "baja", reduceFlicker: false } },
    ];
    for (const v of variantes) {
      const stats = await page.evaluate(({ piso, t, o, s }) => (window as unknown as { __particulas: Api }).__particulas.load(piso, s, t, o), { piso, t: v.t, o: v.o, s: SEMILLA });
      const file = join(out, `piso-${piso}.${v.tag}.png`);
      await canvas.screenshot({ path: file });
      (res["capturas"] as unknown[]).push({ archivo: file, stats });
    }
    for (const q of ["alta", "baja"]) {
      const b = await page.evaluate(({ piso, q }) => (window as unknown as { __particulas: Api }).__particulas.bench(piso, q, 600), { piso, q });
      (res["coste"] as unknown[]).push(b);
    }
  }
  res["errores"] = errores;
  writeFileSync(join(out, "resultado.json"), JSON.stringify(res, null, 2));
  console.log(JSON.stringify({ via, renderer: res["renderer"], coste: res["coste"], errores }, null, 1));
  await browser.close();
} finally {
  child.kill();
}
