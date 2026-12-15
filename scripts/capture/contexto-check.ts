// Prueba real de pérdida y recuperación del contexto WebGL (ronda 2, Accesibilidad y código):
// abre el juego en Chromium (sin cabeza por defecto), dibuja varios escenarios, fuerza
// `WEBGL_lose_context.loseContext()` y `restoreContext()`, y vuelve a dibujarlos. Falla si el
// contexto no se pierde o no vuelve, si hay errores de página, o si algún escenario no sale
// idéntico al de antes (señal de que `app.rebuildResources()` no rehízo el suelo horneado, los
// gradientes de la calidad baja o las texturas de silueta).
// Uso: node scripts/capture/contexto-check.ts [--url URL_BASE | (usa vite preview sobre dist/)] [--perfil ci|gpu]
//   [--escenarios a,b] [--calidades alta,baja] [--ciclos 2] [--out artifacts/contexto-check]
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { flagNum, flagStr, parseArgs } from "../lib/args.ts";
import { call, readPixels, waitReady } from "./hook.ts";
import { launch, type Perfil } from "./launch.ts";
import type { Img } from "../assets/lib/types.ts";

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

async function startPreview(): Promise<{ url: string; child: ChildProcess }> {
  const port = await freePort();
  const child = spawn(process.execPath, [resolve("node_modules/vite/bin/vite.js"), "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"], { stdio: ["ignore", "pipe", "pipe"] });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(url)).ok) return { url, child };
    } catch {
      /* aún no */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  child.kill();
  throw new Error("vite preview no respondió (¿existe dist/? ejecuta npm run build)");
}

/** Píxeles distintos y diferencia máxima por canal entre dos capturas del mismo tamaño. */
function diff(a: Img, b: Img): { distintos: number; maxCanal: number } {
  if (a.w !== b.w || a.h !== b.h) return { distintos: a.w * a.h, maxCanal: 255 };
  let distintos = 0;
  let maxCanal = 0;
  for (let i = 0; i < a.w * a.h; i++) {
    let d = 0;
    for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs((a.data[i * 4 + c] ?? 0) - (b.data[i * 4 + c] ?? 0)));
    if (d > 0) distintos++;
    maxCanal = Math.max(maxCanal, d);
  }
  return { distintos, maxCanal };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const perfil = flagStr(args, "perfil", "ci") as Perfil;
  const escenarios = (flagStr(args, "escenarios", "worst-case-dark-piso-1,lamp-cone-S,grade-piso-5,high-contrast") as string).split(",");
  const calidades = (flagStr(args, "calidades", "alta,baja") as string).split(",");
  const ciclos = flagNum(args, "ciclos", 2);
  const outDir = resolve(flagStr(args, "out", "artifacts/contexto-check") as string);
  mkdirSync(outDir, { recursive: true });

  let base = flagStr(args, "url");
  let preview: ChildProcess | undefined;
  if (!base) {
    const p = await startPreview();
    base = p.url;
    preview = p.child;
  }
  const launched = await launch(perfil);
  const problemas: string[] = [];
  const informe: Record<string, unknown> = { perfil, via: launched.via, escenarios, calidades, ciclos };
  try {
    const page = await (await launched.browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    page.on("pageerror", (e) => problemas.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") problemas.push(`console.error: ${m.text()}`);
    });
    await page.goto(base + (base.includes("?") ? "&" : "?") + "debug&capture=1");
    await waitReady(page);

    const fotos = async (): Promise<Map<string, Img>> => {
      const out = new Map<string, Img>();
      for (const q of calidades)
        for (const e of escenarios) {
          await call(page, "set", { quality: q });
          await call(page, "load", e);
          await call(page, "step", 30);
          out.set(`${e}@${q}`, await readPixels(page, "final"));
        }
      return out;
    };

    const antes = await fotos();
    const resultados: Record<string, unknown>[] = [];
    for (let ciclo = 1; ciclo <= ciclos; ciclo++) {
      const ev = await page.evaluate(async () => {
        const canvas = document.getElementById("world") as HTMLCanvasElement;
        const gl = (canvas.getContext("webgl2") ?? canvas.getContext("webgl")) as WebGLRenderingContext | null;
        const ext = gl?.getExtension("WEBGL_lose_context");
        if (!gl || !ext) return { ok: false, motivo: "sin WEBGL_lose_context" };
        const wait = (type: string, ms: number): Promise<boolean> =>
          new Promise((res) => {
            const t = setTimeout(() => res(false), ms);
            canvas.addEventListener(type, () => { clearTimeout(t); res(true); }, { once: true });
          });
        const lost = wait("webglcontextlost", 3000);
        ext.loseContext();
        const perdido = (await lost) && gl.isContextLost();
        // restoreContext() dentro del mismo despacho del evento no surte efecto en Chromium:
        // se deja terminar la tarea (como haría un móvil que recupera la GPU más tarde).
        await new Promise((r) => setTimeout(r, 100));
        const restored = wait("webglcontextrestored", 5000);
        ext.restoreContext();
        const recuperado = (await restored) && !gl.isContextLost();
        // Un fotograma para que los oyentes (Pixi y main.ts) terminen de rehacer.
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        return { ok: perdido && recuperado, perdido, recuperado };
      });
      if (!ev.ok) problemas.push(`ciclo ${ciclo}: el contexto no se perdió o no volvió (${JSON.stringify(ev)})`);
      const despues = await fotos();
      for (const [k, a] of antes) {
        const b = despues.get(k);
        const d = b ? diff(a, b) : { distintos: -1, maxCanal: -1 };
        resultados.push({ ciclo, escena: k, ...d });
        if (d.distintos !== 0) problemas.push(`ciclo ${ciclo}, ${k}: ${d.distintos} píxeles distintos (máx. ${d.maxCanal} por canal) tras recuperar el contexto`);
      }
    }
    informe["resultados"] = resultados;
  } finally {
    await launched.browser.close();
    preview?.kill();
  }
  informe["problemas"] = problemas;
  writeFileSync(join(outDir, "contexto-check.json"), JSON.stringify(informe, null, 2));
  if (problemas.length) {
    console.error(`contexto-check FALLA:\n- ${problemas.join("\n- ")}`);
    process.exitCode = 1;
  } else console.log(`contexto-check OK: ${(informe["resultados"] as unknown[]).length} comparaciones idénticas tras perder y recuperar el contexto (${outDir})`);
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
