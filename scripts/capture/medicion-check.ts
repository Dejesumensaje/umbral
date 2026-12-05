// Prueba de humo de medicion.html con Playwright: la abre a viewport de móvil, pulsa «Iniciar»,
// espera el resultado y falla si hay errores de consola o si faltan las cifras o la exportación.
// No mide nada válido (duraciones cortas): sólo comprueba que la página funciona.
// Uso: node scripts/capture/medicion-check.ts [--url URL_BASE | (usa vite preview sobre dist/)] [--perfil ci|gpu]
//   [--s 3] [--n 30] [--pisos 1,5] [--calidades alta,baja] [--viewport 844x390@3] [--out artifacts/medicion-check]
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { flagNum, flagStr, parseArgs } from "../lib/args.ts";
import { launch, type Perfil } from "./launch.ts";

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
      if ((await fetch(url + "medicion.html")).ok) return { url, child };
    } catch {
      /* aún no */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  child.kill();
  throw new Error("vite preview no sirvió medicion.html (¿existe dist/? ejecuta npm run build)");
}

interface Estado {
  estado: string;
  error: string | null;
  resultado: { medidas: { piso: number; calidad: string; fotogramas: number; cpuMs: { p50: number }; gpuMs: { p50?: number }; sinVsyncMs: { porFotograma: { p50: number } }; llamadasDeDibujo: { mediana: number }; memoria: { canvasFisico: { ancho: number; alto: number } } }[]; renderer: { cadena: string }; validez: { decideAC06: boolean } } | null;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const perfil = flagStr(args, "perfil", "ci") as Perfil;
  const s = flagNum(args, "s", 3);
  const n = flagNum(args, "n", 30);
  const pisos = flagStr(args, "pisos", "1,5") as string;
  const calidades = flagStr(args, "calidades", "alta,baja") as string;
  const vp = /^(\d+)x(\d+)@([\d.]+)$/.exec(flagStr(args, "viewport", "844x390@3") as string);
  if (!vp) throw new Error("--viewport debe ser ANCHOxALTO@DPR");
  const outDir = resolve(flagStr(args, "out", "artifacts/medicion-check") as string);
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
  try {
    const ctx = await launched.browser.newContext({ viewport: { width: Number(vp[1]), height: Number(vp[2]) }, deviceScaleFactor: Number(vp[3]), isMobile: true, hasTouch: true });
    await ctx.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => problemas.push(`pageerror: ${e.message}`));
    // La sonda sincroniza la GPU a propósito con una lectura de 1 px: ese aviso del driver es esperado.
    let avisosEsperados = 0;
    page.on("console", (m) => {
      if (m.type() !== "error" && m.type() !== "warning") return;
      if (m.type() === "warning" && /GPU stall due to ReadPixels/.test(m.text())) avisosEsperados++;
      else problemas.push(`console.${m.type()}: ${m.text()}`);
    });
    page.on("requestfailed", (r) => problemas.push(`petición fallida: ${r.url()}`));
    const expectedRuns = pisos.split(",").length * calidades.split(",").length;
    await page.goto(`${base.replace(/\/$/, "")}/medicion.html?s=${s}&n=${n}&pisos=${pisos}&calidades=${calidades}`);
    await page.waitForFunction(() => (window as unknown as { __medicion?: { estado: string } }).__medicion?.estado === "listo", undefined, { timeout: 20000 });
    await page.screenshot({ path: join(outDir, "1-listo.png") });
    await page.fill("#dispositivo", "prueba de humo (no es un dispositivo real)");
    await page.tap("#go");
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(outDir, "2-midiendo.png") });
    await page.waitForFunction(() => ["terminado", "error"].includes((window as unknown as { __medicion: { estado: string } }).__medicion.estado), undefined, { timeout: (expectedRuns * (s + 15) + 30) * 1000 });
    const st = await page.evaluate(() => (window as unknown as { __medicion: unknown }).__medicion as Estado);
    await page.screenshot({ path: join(outDir, "3-resultado.png") });
    if (st.estado !== "terminado" || !st.resultado) problemas.push(`estado final: ${st.estado} (${st.error ?? "sin mensaje"})`);
    else {
      const r = st.resultado;
      writeFileSync(join(outDir, "medicion.json"), JSON.stringify(r, null, 2) + "\n");
      if (r.medidas.length !== expectedRuns) problemas.push(`medidas: ${r.medidas.length}, se esperaban ${expectedRuns}`);
      for (const m of r.medidas) {
        const tag = `piso ${m.piso} ${m.calidad}`;
        if (!(m.fotogramas > 0)) problemas.push(`${tag}: sin fotogramas`);
        if (!Number.isFinite(m.cpuMs.p50)) problemas.push(`${tag}: cpuMs sin cifra`);
        if (!Number.isFinite(m.sinVsyncMs.porFotograma.p50)) problemas.push(`${tag}: sinVsyncMs sin cifra`);
        if (!(m.llamadasDeDibujo.mediana > 0)) problemas.push(`${tag}: sin llamadas de dibujo`);
        if (m.memoria.canvasFisico.ancho !== Math.round(Number(vp[1]) * Number(vp[3]))) problemas.push(`${tag}: canvas físico ${m.memoria.canvasFisico.ancho} px de ancho, se esperaba ${Math.round(Number(vp[1]) * Number(vp[3]))}`);
      }
      if (r.validez.decideAC06 !== false) problemas.push("validez.decideAC06 debe ser false");
      const filas = await page.locator("#panel table tr").count();
      if (filas !== expectedRuns + 1) problemas.push(`tabla: ${filas} filas, se esperaban ${expectedRuns + 1}`);
      const href = await page.getAttribute("#download", "href");
      const descargado = href ? await page.evaluate(async (u) => (await fetch(u)).text(), href) : "";
      if (!descargado.includes('"medidas"')) problemas.push("el enlace de descarga no contiene el JSON");
      await page.tap("#copy");
      await page.waitForTimeout(300);
      const copiado = await page.evaluate(() => navigator.clipboard.readText()).catch(() => null);
      if (copiado === null) console.warn("portapapeles no legible en este navegador: copia no comprobada");
      else if (!copiado.includes('"medidas"')) problemas.push("«Copiar JSON» no dejó el JSON en el portapapeles");
      const g = r.medidas[0]?.gpuMs.p50;
      console.log(`renderer: ${r.renderer.cadena}`);
      console.log(`avisos del driver esperados (lectura de sincronización): ${avisosEsperados}`);
      console.log(`medidas: ${r.medidas.length} · gpuMs ${g === undefined ? "no disponible" : "disponible"} · canvas físico ${r.medidas[0]?.memoria.canvasFisico.ancho}x${r.medidas[0]?.memoria.canvasFisico.alto}`);
    }
    await ctx.close();
  } finally {
    await launched.browser.close();
    preview?.kill();
  }
  if (problemas.length) {
    console.error(`medicion.html: ${problemas.length} problema(s)\n- ${problemas.join("\n- ")}`);
    process.exit(1);
  }
  console.log(`medicion.html correcta (capturas y JSON en ${outDir})`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
