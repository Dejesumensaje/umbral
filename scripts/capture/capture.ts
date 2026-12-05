// Uso: node scripts/capture/capture.ts [--url URL | (usa vite preview sobre dist/)] --ronda N [--perfil ci|gpu]
//   [--modos fotos,hojas,legibilidad,parpadeo,rendimiento] [--escenarios a,b] [--ref ref.png --ref-rect x,y,w,h]
//   [--out artifacts] [--parpadeo-s 20]
//   Modo «rendimiento» (sonda de coste → rendimiento.json + metricas.json › rendimiento; valores por
//   defecto en content/capture/medicion.json): [--pisos 1,2,3,4,5] [--calidades alta,baja] [--coste-s 60] [--coste-n 600]
//   Modo «raf» (sólo si se pide; intervalos de rAF con limitación de CPU, NO es coste):
//   [--perf-dur 20] [--perf-warm 3] [--throttle 1,4,6] [--perf-escenario id] [--script entrada.json]
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import type { Page } from "playwright";
import { flagNum, flagStr, parseArgs, type Args } from "../lib/args.ts";
import { loadPaletteFile, paletteFromFile } from "../assets/lib/palette.ts";
import { computeMetrics, gridIntegrity } from "../assets/lib/metrics.ts";
import { decodePng, readImage, writePng } from "../assets/lib/png.ts";
import { composeSheet } from "../assets/lib/sheet.ts";
import { crop, getPx, newImg, setPx, type Img } from "../assets/lib/types.ts";
import { analyzeFlicker, judgeFlicker, type FlickerSample } from "./flickerAnalysis.ts";
import { call, NoDisponible, readPixels, waitReady } from "./hook.ts";
import { launch, readRendererInfo, assertHardware, type Perfil } from "./launch.ts";
import { contrastOfRect, contrastOfSilhouette, toRect, type Rect } from "./legibility.ts";
import { summarizeFrameTimes } from "./lib/stats.ts";
import { aggregateLevel, buildReport, parseMedicionConfig, rubricSummary, type Medida, type PerfRaw } from "../../src/Client/debug/perfReport.ts";

/** Por defecto, todos los escenarios de content/capture/escenarios.json salvo los marcados `"foto": false`. */
function defaultEscenarios(): string[] {
  const all = (JSON.parse(readFileSync(resolve("content/capture/escenarios.json"), "utf8")) as { escenarios: Record<string, { foto?: boolean }> }).escenarios;
  return Object.keys(all).filter((k) => all[k]?.foto !== false);
}
const VIEWPORTS: { w: number; h: number; dpr: number }[] = [
  { w: 1280, h: 720, dpr: 1 },
  { w: 844, h: 390, dpr: 3 },
  { w: 915, h: 412, dpr: 2.625 },
];
/** Modos por defecto. «raf» sólo corre si se pide; «coste» es el nombre antiguo de «rendimiento». */
const ALL_MODES = ["fotos", "hojas", "legibilidad", "parpadeo", "rendimiento"];

type Json = Record<string, unknown>;

function scaleNearest(img: Img, k: number): Img {
  const out = newImg(img.w * k, img.h * k);
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) {
    const [r, g, b, a] = getPx(img, Math.floor(x / k), Math.floor(y / k));
    setPx(out, x, y, r, g, b, a);
  }
  return out;
}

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
  const viteBin = resolve("node_modules/vite/bin/vite.js");
  const child = spawn(process.execPath, [viteBin, "preview", "--port", String(port), "--strictPort", "--host", "127.0.0.1"], { stdio: ["ignore", "pipe", "pipe"] });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return { url, child };
    } catch {
      /* aún no */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  child.kill();
  throw new Error("vite preview no respondió (¿existe dist/? ejecuta npm run build)");
}

function withParams(url: string): string {
  if (url.includes("capture=1")) return url;
  return url + (url.includes("?") ? "&" : "?") + "debug&capture=1";
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

interface Ctx {
  page: Page;
  outDir: string;
  args: Args;
  noDisp: string[];
  dt: number;
}

async function safe<T>(c: Ctx, etiqueta: string, fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch (e) {
    const m = e instanceof NoDisponible ? e.message : e instanceof Error ? e.message.split("\n")[0] : String(e);
    c.noDisp.push(`${etiqueta}: ${m}`);
    console.warn(`no disponible — ${etiqueta}: ${m}`);
    return undefined;
  }
}

async function loadScenario(c: Ctx, esc: string, warm = 30): Promise<void> {
  await call(c.page, "load", esc);
  await call(c.page, "step", warm);
}

// ---------- fotos ----------
async function modoFotos(c: Ctx, escenarios: string[], url: string, browser: import("playwright").Browser, res: Json, palette: ReturnType<typeof paletteFromFile> | undefined, ref: Img | undefined): Promise<void> {
  const dir = join(c.outDir, "fotos");
  mkdirSync(dir, { recursive: true });
  const porEsc: Json = {};
  let oscuridadWorst: number | undefined;
  for (const esc of escenarios) {
    const r: Json = {};
    await safe(c, `fotos/${esc}`, async () => {
      await loadScenario(c, esc);
      const fin = await readPixels(c.page, "final");
      await writePng(join(dir, `${esc}.interno.png`), fin);
      await writePng(join(dir, `${esc}.x4.png`), scaleNearest(fin, 4));
      const shot = await c.page.screenshot({ path: join(dir, `${esc}.1280x720@1.png`) });
      const m = computeMetrics(fin, { ref });
      r["interno"] = { tamano: m.tamano, oscuridad: m.oscuridad, luminanciaMedia: m.luminanciaMedia, histogramaLuminancia: m.histogramaLuminancia, coloresUnicos: m.coloresUnicos, distanciaHistograma: m.distanciaHistograma };
      if (esc === "worst-case-dark") oscuridadWorst = m.oscuridad;
      const k = Math.round(1280 / fin.w);
      if (k >= 1) {
        const sImg = await decodePng(shot);
        if (sImg.w === 1280) r["rejilla"] = { k, ...gridIntegrity(sImg, k) };
      }
      if (palette) {
        const alb = await safe(c, `fotos/${esc}/albedo`, () => readPixels(c.page, "albedo"));
        if (alb) r["paletaAlbedo"] = computeMetrics(alb, { palette }).paleta;
      }
    });
    porEsc[esc] = r;
  }
  // Vistas DPR: un contexto por viewport.
  for (const vp of VIEWPORTS.slice(1)) {
    const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.dpr });
    const page = await ctx.newPage();
    try {
      await page.goto(withParams(url));
      await waitReady(page);
      const c2: Ctx = { ...c, page };
      for (const esc of escenarios) {
        await safe(c2, `fotos/${esc}@${vp.w}x${vp.h}`, async () => {
          await loadScenario(c2, esc);
          await page.screenshot({ path: join(dir, `${esc}.${vp.w}x${vp.h}@${vp.dpr}.png`) });
        });
      }
    } finally {
      await ctx.close();
    }
  }
  res["fotos"] = porEsc;
  const first = Object.values(porEsc).map((v) => v as Json);
  const rej = first.map((v) => v["rejilla"] as { porcentaje: number } | undefined).filter(Boolean) as { porcentaje: number }[];
  const hist = first.map((v) => (v["interno"] as Json | undefined)?.["distanciaHistograma"]).filter((x): x is number => typeof x === "number");
  const pal = first.map((v) => (v["paletaAlbedo"] as { conformidad: number } | undefined)?.conformidad).filter((x): x is number => typeof x === "number");
  res["estilo"] = {
    paleta: pal.length ? Math.min(...pal) : null,
    rejilla: rej.length ? Math.min(...rej.map((x) => x.porcentaje)) : null,
    histograma: hist.length ? Math.max(...hist) : null,
  };
  res["luz"] = { oscuridad: oscuridadWorst ?? null };
}

// ---------- hojas ----------
async function modoHojas(c: Ctx, res: Json): Promise<void> {
  const esc = flagStr(c.args, "hoja-escenario", "ambient-only") as string;
  const n = flagNum(c.args, "hoja-n", 12);
  const k = flagNum(c.args, "hoja-k", 5);
  const dir = join(c.outDir, "hojas");
  mkdirSync(dir, { recursive: true });
  await safe(c, "hojas", async () => {
    await call(c.page, "load", esc);
    const items = [];
    for (let i = 0; i < n; i++) {
      if (i > 0) await call(c.page, "step", k);
      const fin = await readPixels(c.page, "final");
      const d = await call<Record<string, unknown>>(c.page, "describe").catch((): Record<string, unknown> => ({}));
      const pr = toRect(d["player"] ?? d["jugador"]) ?? ([fin.w / 2 - 16, fin.h / 2 - 24, 32, 48] as Rect);
      const cx = Math.round(pr[0] + pr[2] / 2);
      const cy = Math.round(pr[1] + pr[3] / 2);
      items.push({ label: `F${i} ${Math.round(i * k * c.dt * 1000)}MS`, img: crop(fin, cx - 48, cy - 48, 96, 96) });
    }
    const sheet = composeSheet(items, { columnas: 6, celda: [192, 192] });
    await writePng(join(dir, `${esc}.png`), sheet);
    res["hojas"] = { escenario: esc, fotogramas: n, pasosPorFotograma: k, archivo: `hojas/${esc}.png` };
  });
}

// ---------- parpadeo ----------
async function runFlicker(c: Ctx, esc: string, reduce: boolean, segundos: number): Promise<FlickerSample[]> {
  await call(c.page, "set", { reduceFlicker: reduce });
  await call(c.page, "load", esc);
  await call(c.page, "set", { reduceFlicker: reduce });
  const n = Math.round(segundos / c.dt);
  const raw = await c.page.evaluate(async (steps) => {
    const cap = (window as unknown as { __capture: { step: (n: number) => unknown; luma: () => unknown } }).__capture;
    const out: unknown[] = [];
    for (let i = 0; i < steps; i++) {
      await cap.step(1);
      out.push(await cap.luma());
    }
    return out;
  }, n);
  return raw.map((v, i) => {
    if (typeof v === "number") return { t: (i + 1) * c.dt, global: v };
    const o = v as Record<string, unknown>;
    const g = (o["global"] ?? o["frame"] ?? o["mean"] ?? o["media"]) as number;
    const b = (o["bloques"] ?? o["blocks"]) as number[] | undefined;
    return { t: (i + 1) * c.dt, global: g, bloques: b };
  });
}

async function modoParpadeo(c: Ctx, res: Json): Promise<void> {
  const secs = flagNum(c.args, "parpadeo-s", 20);
  const delta = flagNum(c.args, "delta", 0.02);
  const out: Json = {};
  const casos: { clave: string; esc: string; reduce: boolean }[] = [
    { clave: "emergency-flicker", esc: "emergency-flicker", reduce: false },
    { clave: "emergency-flicker+reduceFlicker", esc: "emergency-flicker", reduce: true },
    { clave: "emergency-flicker-reduced", esc: "emergency-flicker-reduced", reduce: true },
  ];
  const extra = flagStr(c.args, "parpadeo-extra");
  if (extra) for (const e of extra.split(",")) casos.push({ clave: e, esc: e, reduce: false }, { clave: `${e}+reduceFlicker`, esc: e, reduce: true });
  let peorEpisodio = 0;
  let peorDestellos = 0;
  for (const cs of casos) {
    await safe(c, `parpadeo/${cs.clave}`, async () => {
      const s = await runFlicker(c, cs.esc, cs.reduce, secs);
      const estricto = analyzeFlicker(s, { delta });
      const wcag = analyzeFlicker(s, { delta: 0.1 });
      const brusco = analyzeFlicker(s, { delta, duracionMaxTransicion: 0.2 });
      const veredicto = judgeFlicker(cs.reduce ? brusco : estricto, { reducido: cs.reduce });
      out[cs.clave] = { deltaEstricto: delta, estricto: { ...estricto, transiciones: estricto.transiciones.length }, wcag: { destellosPorSegundoMax: wcag.destellosPorSegundoMax, paresWcagPorSegundoMax: wcag.paresWcagPorSegundoMax, episodioMaxS: wcag.episodioMaxS }, transicionesBruscas: brusco.transiciones.length, veredicto };
      if (!cs.reduce) {
        peorEpisodio = Math.max(peorEpisodio, estricto.episodioMaxS, estricto.peorBloque?.episodioMaxS ?? 0);
        peorDestellos = Math.max(peorDestellos, estricto.destellosPorSegundoMax, estricto.peorBloque?.destellosPorSegundoMax ?? 0);
      }
    });
  }
  res["parpadeo"] = { ...out, episodio_max: peorEpisodio, destellos_s: peorDestellos };
}

// ---------- raf (intervalos de rAF con limitación de CPU; no mide coste: RD-1) ----------
async function modoRaf(c: Ctx, res: Json, cdpPage: Page): Promise<void> {
  const dur = flagNum(c.args, "perf-dur", 20);
  const warm = flagNum(c.args, "perf-warm", 3);
  const rates = (flagStr(c.args, "throttle", "1,4,6") as string).split(",").map(Number);
  const esc = flagStr(c.args, "perf-escenario", "lamp-cone-E") as string;
  const scriptPath = flagStr(c.args, "script");
  const script = scriptPath ? (JSON.parse(readFileSync(scriptPath, "utf8")) as { t: number; cmds: unknown[] }[]) : [];
  const out: Json = {};
  const cdp = await cdpPage.context().newCDPSession(cdpPage);
  for (const rate of rates) {
    await safe(c, `raf/x${rate}`, async () => {
      await cdp.send("Emulation.setCPUThrottlingRate", { rate });
      await call(c.page, "load", esc).catch(() => undefined);
      await call(c.page, "startPerf").catch((e: unknown) => {
        if (!(e instanceof NoDisponible)) throw e;
      });
      await sleep(warm * 1000);
      await c.page.evaluate(() => {
        const w = window as unknown as { __rafT?: number[]; __rafOn?: boolean };
        w.__rafT = [];
        w.__rafOn = true;
        let last = performance.now();
        const loop = (n: number): void => {
          if (!w.__rafOn) return;
          (w.__rafT as number[]).push(n - last);
          last = n;
          requestAnimationFrame(loop);
        };
        requestAnimationFrame(loop);
      });
      const t0 = Date.now();
      let si = 0;
      while (Date.now() - t0 < dur * 1000) {
        await sleep(100);
        const el = (Date.now() - t0) / 1000;
        while (script.length && si < script.length && (script[si] as { t: number }).t <= el) {
          await call(c.page, "input", (script[si] as { cmds: unknown[] }).cmds).catch(() => undefined);
          si++;
        }
      }
      const raf = await c.page.evaluate(() => {
        const w = window as unknown as { __rafT?: number[]; __rafOn?: boolean };
        w.__rafOn = false;
        return w.__rafT ?? [];
      });
      const perf = await call<unknown>(c.page, "stopPerf").catch(() => undefined);
      let hookTimes: number[] | undefined;
      const extras: Json = {};
      if (Array.isArray(perf) && perf.every((x) => typeof x === "number")) hookTimes = perf as number[];
      else if (perf && typeof perf === "object") {
        const o = perf as Record<string, unknown>;
        for (const k of ["frameTimes", "frames", "ms", "dt"]) if (Array.isArray(o[k])) hookTimes = o[k] as number[];
        for (const k of Object.keys(o)) if (!Array.isArray(o[k])) extras[k] = o[k];
      }
      out[`x${rate}`] = { fuente: hookTimes ? "stopPerf" : "requestAnimationFrame", ...summarizeFrameTimes(hookTimes ?? raf), rAF: summarizeFrameTimes(raf), extras };
    });
  }
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 }).catch(() => undefined);
  res["rafConLimiteCpu"] = { ...out, aviso: "Intervalos de requestAnimationFrame: a 60 Hz el p50 es el periodo del vsync, no el coste. No es M12 ni M13 y no vale para AC-06." };
}

// ---------- rendimiento (sonda de coste → rendimiento.json) ----------
async function modoRendimiento(c: Ctx, perfil: Perfil, res: Json, info: Json, renderer: Json, navegador: Json): Promise<void> {
  const cfg = parseMedicionConfig(JSON.parse(readFileSync(resolve("content/capture/medicion.json"), "utf8")));
  const ci = perfil === "ci";
  const segundos = flagNum(c.args, "coste-s", cfg.segundos);
  const n = flagNum(c.args, "coste-n", ci ? cfg.fotogramasSinVsyncSoftware : cfg.fotogramasSinVsync);
  const calidades = (flagStr(c.args, "calidades", cfg.calidades.join(",")) as string).split(",");
  const pisos = (flagStr(c.args, "pisos", cfg.pisos.join(",")) as string).split(",").map(Number);
  const medidas: Medida[] = [];
  for (const piso of pisos) {
    for (const calidad of calidades) {
      await safe(c, `rendimiento/piso-${piso}/${calidad}`, async () => {
        await call(c.page, "load", cfg.escenario);
        await call(c.page, "set", { floorGrade: piso });
        const d = await call<Record<string, unknown>>(c.page, "describe");
        if (d["floorGrade"] !== piso) throw new Error(`el piso ${piso} no se aplicó (describe().floorGrade = ${String(d["floorGrade"])})`);
        const raw = await c.page.evaluate(async (o) => (window as unknown as { __capture: { perf: (x: unknown) => Promise<unknown> } }).__capture.perf(o), { calidad, segundos, calentamientoS: cfg.calentamientoS, fotogramasSinVsync: n });
        const m: Medida = { piso, ...aggregateLevel(raw as PerfRaw, cfg) };
        medidas.push(m);
        const g = "p50" in m.gpuMs ? `${m.gpuMs.p50.toFixed(2)}/${m.gpuMs.p95.toFixed(2)}` : "n. d.";
        console.log(`rendimiento piso ${piso} ${calidad}: cpu ${m.cpuMs.p50.toFixed(2)}/${m.cpuMs.p95.toFixed(2)} ms · gpu ${g} ms · sin vsync ${m.sinVsyncMs.porFotograma.p50.toFixed(2)} ms · dibujos ${m.llamadasDeDibujo.mediana}/${m.llamadasDeDibujo.maximo}`);
      });
    }
  }
  if (!medidas.length) {
    res["rendimiento"] = { noDisponible: "la sonda de coste no devolvió ninguna medida (ver noDisponible)" };
    return;
  }
  const cadena = String((info["gpu"] as string | undefined) ?? (renderer["renderer"] as string | null) ?? "desconocido");
  const report = buildReport(
    cfg,
    {
      fecha: new Date().toISOString(),
      perfil,
      build: (info["sha"] as string | undefined) ?? null,
      ronda: flagNum(c.args, "ronda", 0),
      segundosPedidos: segundos,
      renderer: { cadena, vendor: info["vendor"] ?? renderer["vendor"] ?? null, pixi: info["pixiVersion"] ?? null, webgl: info["webglVersion"] ?? null, navegador },
      pantalla: { canvasFisico: info["buffer"] ?? null },
      declaradoPrimario: false,
    },
    medidas,
  );
  writeFileSync(join(c.outDir, "rendimiento.json"), JSON.stringify(report, null, 2) + "\n");
  res["rendimiento"] = rubricSummary(report);
  console.log(`rendimiento.json escrito en ${c.outDir}`);
}

// ---------- legibilidad ----------
async function modoLegibilidad(c: Ctx, res: Json): Promise<void> {
  // La escena más oscura con el etalonaje con el que se capturó en la ronda 1 y con el del piso 1 (ES-19).
  const escenas: [string, string][] = [["worst-case-dark", ""], ["worst-case-dark-piso-1", "piso1"]];
  const out: Json = {};
  for (const [escena, clave] of escenas) {
    const o: Json = {};
    await safe(c, `legibilidad/${escena}`, async () => {
      for (const reforzado of [false, true]) {
        await call(c.page, "set", { highContrastInteractables: reforzado }).catch(() => undefined);
        await loadScenario(c, escena);
        const fin = await readPixels(c.page, "final");
        const d = await call<Record<string, unknown>>(c.page, "describe");
        const tile = typeof d["tile"] === "number" ? (d["tile"] as number) : 32;
        const anillo = flagNum(c.args, "anillo", 3 * tile);
        const medir = (nombre: string, v: unknown): void => {
          const r = toRect(v);
          const key = reforzado ? `${nombre}Reforzado` : nombre;
          if (!r) {
            c.noDisp.push(`legibilidad/${escena}/${key}: describe() no trae rectángulo`);
            return;
          }
          o[key] = contrastOfRect(fin, r, anillo);
        };
        if (!reforzado) {
          medir("daniel", d["player"] ?? d["jugador"]);
          medir("salida", d["exit"] ?? d["salida"]);
          const pr = toRect(d["player"] ?? d["jugador"]);
          // DL-9: silueta de Daniel (marca en la capa de bases) frente a su anillo contiguo de 2–6 px.
          if (pr) {
            const base = await readPixels(c.page, "base").catch(() => null);
            if (base && base.w === fin.w && base.h === fin.h) {
              const esDaniel = (x: number, y: number): boolean => {
                if (x < 0 || y < 0 || x >= base.w || y >= base.h) return false;
                const i = (y * base.w + x) * 4;
                const r = base.data[i] ?? 0;
                return (base.data[i + 3] ?? 0) > 127 && (r & 64) !== 0 && r < 128;
              };
              o["danielSilueta"] = contrastOfSilhouette(fin, esDaniel, [pr[0] - 2, pr[1] - 2, pr[2] + 4, pr[3] + 4]);
            } else c.noDisp.push(`legibilidad/${escena}/danielSilueta: sin capa de bases`);
          }
          const muros = (d["muros"] ?? d["walls"]) as unknown[] | undefined;
          if (pr && Array.isArray(muros)) {
            const pcx = pr[0] + pr[2] / 2;
            const pcy = pr[1] + pr[3] / 2;
            const res2: number[] = [];
            for (const m of muros) {
              const r = toRect(m);
              if (!r) continue;
              const dx = Math.max(r[0] - pcx, 0, pcx - (r[0] + r[2]));
              const dy = Math.max(r[1] - pcy, 0, pcy - (r[1] + r[3]));
              if (Math.hypot(dx, dy) <= 3 * tile) {
                const cr = contrastOfRect(fin, r, tile);
                if (cr) res2.push(cr.ratio);
              }
            }
            o["murosA3Tiles"] = res2.length ? { minimo: Math.min(...res2), muros: res2.length } : null;
          }
        }
        medir("interactuable", d["interactable"] ?? d["interactuable"]);
      }
      await call(c.page, "set", { highContrastInteractables: false }).catch(() => undefined);
    });
    const g = (k: string): number | null => ((o[k] as { ratio: number } | null | undefined)?.ratio ?? null);
    const fila = { escena, ...o, daniel_ratio: g("daniel"), danielSilueta_ratio: g("danielSilueta"), interactuable_ratio: g("interactuable"), interactuableReforzado_ratio: g("interactuableReforzado"), salida_ratio: g("salida") };
    if (clave) out[clave] = fila;
    else Object.assign(out, fila);
  }
  res["lectura"] = { ...out, umbral: 3, nota: "daniel/salida/interactuable/muros: medias de rectángulo frente a su entorno (aproximación). danielSilueta: silueta frente a anillo contiguo (DL-9)." };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2), ["headful"]);
  const ronda = flagNum(args, "ronda", 0);
  const perfil = flagStr(args, "perfil", "ci") as Perfil;
  const modos = (flagStr(args, "modos") ?? ALL_MODES.join(",")).split(",").map((s) => s.trim());
  const escenarios = flagStr(args, "escenarios")?.split(",") ?? defaultEscenarios();
  const outDir = resolve(flagStr(args, "out", "artifacts") as string, `ronda-${ronda}`);
  mkdirSync(outDir, { recursive: true });

  let url = flagStr(args, "url");
  let preview: ChildProcess | undefined;
  if (!url) {
    const p = await startPreview();
    url = p.url;
    preview = p.child;
  }
  const launched = await launch(perfil);
  const noDisp: string[] = [];
  const res: Json = { ronda, fecha: new Date().toISOString(), url, perfil, navegador: { via: launched.via, version: launched.browser.version(), intentosFallidos: launched.intentos } };
  try {
    const ctx = await launched.browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => noDisp.push(`pageerror: ${e.message}`));
    await page.goto(withParams(url));
    const info = await readRendererInfo(page);
    res["renderer"] = info;
    assertHardware(perfil, info);
    await waitReady(page);
    const hookInfo = await call<Record<string, unknown>>(page, "info").catch(() => undefined);
    res["info"] = hookInfo ?? null;
    const dt = typeof hookInfo?.["dt"] === "number" ? (hookInfo["dt"] as number) : 1 / 60;
    const c: Ctx = { page, outDir, args, noDisp, dt };

    let palette;
    try {
      palette = paletteFromFile(loadPaletteFile(resolve("assets/palette.json")));
    } catch {
      palette = undefined;
    }
    let ref: Img | undefined;
    const refPath = flagStr(args, "ref");
    if (refPath) {
      ref = await readImage(refPath);
      const rr = flagStr(args, "ref-rect");
      if (rr) {
        const [x, y, w, h] = rr.split(",").map(Number) as [number, number, number, number];
        ref = crop(ref, x, y, w, h);
      }
    }
    if (modos.includes("fotos")) await modoFotos(c, escenarios, url, launched.browser, res, palette, ref);
    if (modos.includes("hojas")) await modoHojas(c, res);
    if (modos.includes("legibilidad")) await modoLegibilidad(c, res);
    if (modos.includes("parpadeo")) await modoParpadeo(c, res);
    if (modos.includes("raf")) await modoRaf(c, res, page);
    if (modos.includes("rendimiento") || modos.includes("coste")) await modoRendimiento(c, perfil, res, hookInfo ?? {}, info as unknown as Json, { via: launched.via, version: launched.browser.version() });
    await ctx.close();
  } finally {
    res["noDisponible"] = noDisp;
    writeFileSync(join(outDir, "metricas.json"), JSON.stringify(res, null, 2) + "\n");
    await launched.browser.close();
    preview?.kill();
  }
  console.log(`captura completa -> ${join(outDir, "metricas.json")} (no disponible: ${noDisp.length})`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
