// Prueba de humo de medicion.html con Playwright: la abre a viewport de móvil, pulsa «Iniciar»,
// espera el resultado y falla si hay errores de consola o si faltan las cifras o la exportación.
// RD-110: comprueba también que la tabla queda arriba y visible, que lo medido se recupera tras
// recargar (terminado y cortado a mitad) y que sin localStorage la página sigue midiendo.
// RD-204: «Repetir» con medidas guardadas pide confirmación y no borra hasta confirmar; una medida
// cortada se sigue con «Seguir» (visible sin desplazar) y acaba con todas las medidas.
// No mide nada válido (duraciones cortas): sólo comprueba que la página funciona.
// Uso: node scripts/capture/medicion-check.ts [--url URL_BASE | (usa vite preview sobre dist/)] [--perfil ci|gpu]
//   [--s 3] [--n 30] [--pisos 1,5] [--calidades alta,baja] [--viewport 844x390@3] [--out artifacts/medicion-check]
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve } from "node:path";
import { flagNum, flagStr, parseArgs } from "../lib/args.ts";
import { launch, type Perfil } from "./launch.ts";
import { fitViewport, type DisplayConfig } from "../../src/Client/viewport.ts";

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

interface MedidaVista {
  piso: number;
  calidad: string;
  fotogramas: number;
  cpuMs: { p50: number };
  gpuMs: { p50?: number };
  sinVsyncMs: { porFotograma: { p50: number }; loteMsPorFotograma: number; tamanoLote: number };
  largos: { pct: number; perdidos: number; medianaMs: number };
  escena: { cuadrosDeParticula: { mediana: number } | null; niebla: boolean };
  llamadasDeDibujo: { mediana: number };
  memoria: { canvasFisico: { ancho: number; alto: number } };
  ablacion: { elementos: unknown[]; sumaAhorrosMs: number; baseP50Ms: number } | null;
}
interface Estado {
  estado: string;
  error: string | null;
  guardadas: number;
  recuperado: { medidas: number; total: number; terminado: boolean } | null;
  continuable: { hechas: number; total: number } | null;
  continuada: boolean;
  pantallaCompleta: boolean | null;
  puedeGuardar: boolean;
  resultado: { medidas: MedidaVista[]; renderer: { cadena: string }; validez: { decideAC06: boolean }; avisos: string[] } | null;
}
type Win = { __medicion: Estado };

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const perfil = flagStr(args, "perfil", "ci") as Perfil;
  const s = flagNum(args, "s", 3);
  const n = flagNum(args, "n", 30);
  const pisos = flagStr(args, "pisos", "1,5") as string;
  const calidades = flagStr(args, "calidades", "alta,baja") as string;
  const vp = /^(\d+)x(\d+)@([\d.]+)$/.exec(flagStr(args, "viewport", "844x390@3") as string);
  if (!vp) throw new Error("--viewport debe ser ANCHOxALTO@DPR");
  // La página ajusta el canvas con la regla de escala de R-01 (src/Client/layout.ts): mide el búfer,
  // no el viewport entero.
  const display = JSON.parse(readFileSync(resolve("content/balance/display.json"), "utf8")) as DisplayConfig;
  const anchoBufer = fitViewport({ cssWidth: Number(vp[1]), cssHeight: Number(vp[2]), devicePixelRatio: Number(vp[3]) }, display).bufferWidth;
  // Cada medida añade la ablación de RD-201 (bloques de fotogramas a ~60 fps): se suma a los plazos.
  const ab = (JSON.parse(readFileSync(resolve("content/capture/medicion.json"), "utf8")) as { ablacion: { fotogramasPorBloque: number; alternancias: number; elementos: string[] } }).ablacion;
  const ablS = (ab.elementos.length * 2 * ab.alternancias * ab.fotogramasPorBloque) / 60;
  /** Plazo por medida: s registrados + calentamiento y margen + ablación (con holgura). */
  const porMedida = s + 15 + 2 * ablS;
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
    const pageUrl = `${base.replace(/\/$/, "")}/medicion.html?s=${s}&n=${n}&pisos=${pisos}&calidades=${calidades}`;
    const waitListo = (): Promise<unknown> => page.waitForFunction(() => (window as unknown as { __medicion?: { estado: string } }).__medicion?.estado === "listo", undefined, { timeout: 20000 });
    const estado = (): Promise<Estado> => page.evaluate(() => (window as unknown as Win).__medicion);
    /** La tabla tiene que verse sin desplazar: su cabecera y su primera fila, dentro del viewport. */
    const tablaArriba = async (tag: string, filas: number): Promise<void> => {
      const n = await page.locator("#panel table tr").count();
      if (n !== filas + 1) problemas.push(`${tag}: tabla con ${n} filas, se esperaban ${filas + 1}`);
      const box = await page.locator("#panel table tr").nth(1).boundingBox();
      if (!box || box.y < 0 || box.y + box.height > Number(vp[2])) problemas.push(`${tag}: la primera fila de la tabla no se ve sin desplazar (${box ? `y = ${Math.round(box.y)}, alto ${Math.round(box.height)}` : "sin caja"})`);
      const scroll = await page.evaluate(() => (document.getElementById("panel") as HTMLElement).scrollTop);
      if (scroll !== 0) problemas.push(`${tag}: el panel no está arriba (scrollTop ${scroll})`);
    };
    // Sin restos de otra ejecución en este contexto.
    await page.goto(pageUrl);
    await waitListo();
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await waitListo();
    await page.screenshot({ path: join(outDir, "1-listo.png") });
    await page.fill("#dispositivo", "prueba de humo (no es un dispositivo real)");
    await page.tap("#go");
    await page.waitForTimeout(1500);
    await page.screenshot({ path: join(outDir, "2-midiendo.png") });
    await page.waitForFunction(() => ["terminado", "error"].includes((window as unknown as { __medicion: { estado: string } }).__medicion.estado), undefined, { timeout: (expectedRuns * porMedida + 30) * 1000 });
    const st = await estado();
    await page.screenshot({ path: join(outDir, "3-resultado.png") });
    console.log(`pantalla completa al pulsar «Iniciar»: ${String(st.pantallaCompleta)} · medidas guardadas: ${st.guardadas}`);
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
        if (m.memoria.canvasFisico.ancho !== anchoBufer) problemas.push(`${tag}: canvas físico ${m.memoria.canvasFisico.ancho} px de ancho, se esperaba ${anchoBufer} (búfer de la regla de R-01)`);
        if (!Number.isFinite(m.sinVsyncMs.loteMsPorFotograma) || m.sinVsyncMs.tamanoLote !== n) problemas.push(`${tag}: lote sin vsync sin cifra o con tamaño ${m.sinVsyncMs.tamanoLote} (se pidió ${n})`);
        if (!Number.isFinite(m.largos.medianaMs) || !Number.isInteger(m.largos.perdidos)) problemas.push(`${tag}: sin fotogramas largos / perdidos`);
        if (!m.escena || typeof m.escena.niebla !== "boolean") problemas.push(`${tag}: sin escena (partículas y niebla)`);
        // RD-201: con consultas de tiempo hay reparto por ablación y no suma más que la base.
        if (m.gpuMs.p50 !== undefined) {
          if (!m.ablacion || m.ablacion.elementos.length !== ab.elementos.length) problemas.push(`${tag}: sin reparto por ablación`);
          else if (m.ablacion.sumaAhorrosMs > m.ablacion.baseP50Ms) problemas.push(`${tag}: la ablación suma más que el fotograma`);
        }
      }
      if (r.validez.decideAC06 !== false) problemas.push("validez.decideAC06 debe ser false");
      if (r.avisos.some((a) => /partículas/.test(a))) problemas.push("sigue el aviso de «sin partículas» (RD-105)");
      if (st.puedeGuardar && st.guardadas !== expectedRuns) problemas.push(`guardadas ${st.guardadas} medidas, se esperaban ${expectedRuns}`);
      await tablaArriba("resultado", expectedRuns);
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

      // Recarga tras terminar: la tabla vuelve, arriba, con el JSON exportable.
      await page.reload();
      await waitListo();
      const rec = await estado();
      await page.screenshot({ path: join(outDir, "4-recuperado.png") });
      if (!rec.recuperado || rec.recuperado.medidas !== expectedRuns || !rec.recuperado.terminado) problemas.push(`recarga tras terminar: recuperado = ${JSON.stringify(rec.recuperado)}`);
      else {
        await tablaArriba("recuperado", expectedRuns);
        const href2 = await page.getAttribute("#download", "href");
        const json2 = href2 ? await page.evaluate(async (u) => (await fetch(u)).text(), href2) : "";
        if (!json2.includes('"medidas"') || !json2.includes("Recuperada")) problemas.push("recuperado: la descarga no trae el JSON con el aviso de recuperada");
        console.log(`recarga tras terminar: recuperadas ${rec.recuperado.medidas} de ${rec.recuperado.total}`);
      }

      const clave = (JSON.parse(readFileSync(resolve("content/capture/medicion.json"), "utf8")) as { claveGuardado: string }).claveGuardado;
      // RD-204: «Repetir» con medidas guardadas no borra nada hasta confirmar; «Cancelar» lo deja igual.
      await page.tap("#go");
      await page.waitForTimeout(200);
      if ((await page.locator("#go-confirmar").count()) !== 1) problemas.push("«Repetir» con medidas guardadas no pidió confirmación");
      const trasRepetir = await page.evaluate((k) => localStorage.getItem(k), clave);
      if (!trasRepetir?.includes('"medidas"') || (await estado()).estado !== "listo") problemas.push("«Repetir» borró o empezó a medir sin confirmar");
      await page.screenshot({ path: join(outDir, "4b-confirmar-repetir.png") });
      await page.tap("#go-cancelar");
      if ((await page.locator("#go-confirmar").count()) !== 0 || (await page.locator("#go").count()) !== 1) problemas.push("«Cancelar» no devolvió el botón «Repetir»");

      // Recarga a mitad: lo medido hasta entonces se recupera como incompleto.
      if (expectedRuns > 1) {
        await page.tap("#go");
        await page.tap("#go-confirmar");
        await page.waitForFunction(() => (window as unknown as Win).__medicion.estado === "midiendo" && (window as unknown as Win).__medicion.guardadas >= 1, undefined, { timeout: (porMedida + 15) * 1000 });
        await page.reload();
        await waitListo();
        const mid = await estado();
        await page.screenshot({ path: join(outDir, "5-incompleto.png") });
        if (!mid.recuperado || mid.recuperado.terminado || mid.recuperado.medidas < 1 || mid.recuperado.medidas >= expectedRuns) problemas.push(`recarga a mitad: recuperado = ${JSON.stringify(mid.recuperado)}`);
        else {
          await tablaArriba("incompleto", mid.recuperado.medidas);
          if (!mid.resultado?.avisos.some((a) => a.includes(`${mid.recuperado?.medidas} de ${expectedRuns}`))) problemas.push("recarga a mitad: falta el aviso de incompleta");
          console.log(`recarga a mitad: recuperadas ${mid.recuperado.medidas} de ${mid.recuperado.total} (incompleta)`);
        }
        // RD-204: «Seguir» se ve sin desplazar, mide sólo lo que falta y deja la medida completa.
        if (!mid.continuable || mid.continuable.hechas !== mid.recuperado?.medidas) problemas.push(`recarga a mitad: continuable = ${JSON.stringify(mid.continuable)}`);
        const sb = await page.locator("#seguir").boundingBox();
        if (!sb || sb.y < 0 || sb.y + sb.height > Number(vp[2])) problemas.push(`«Seguir» no se ve sin desplazar (${sb ? `y = ${Math.round(sb.y)}` : "sin botón"})`);
        else {
          const hechas = mid.recuperado?.medidas ?? 0;
          const inicio = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), clave)) ?? "{}").inicio as string | undefined;
          await page.tap("#seguir");
          await page.waitForFunction(() => ["terminado", "error"].includes((window as unknown as Win).__medicion.estado), undefined, { timeout: ((expectedRuns - hechas) * porMedida + 30) * 1000 });
          const fin = await estado();
          await page.screenshot({ path: join(outDir, "5b-seguida.png") });
          const g = JSON.parse((await page.evaluate((k) => localStorage.getItem(k), clave)) ?? "{}") as { inicio?: string; terminado?: boolean; medidas?: { piso: number; calidad: string }[] };
          if (fin.estado !== "terminado" || !fin.continuada || fin.resultado?.medidas.length !== expectedRuns) problemas.push(`«Seguir»: estado ${fin.estado}, continuada ${String(fin.continuada)}, medidas ${fin.resultado?.medidas.length}`);
          else if (!fin.resultado.avisos.some((a) => a.startsWith("Continuada"))) problemas.push("«Seguir»: falta el aviso de continuada");
          if (g.inicio !== inicio || !g.terminado || g.medidas?.length !== expectedRuns || new Set(g.medidas?.map((m) => `${m.piso}|${m.calidad}`)).size !== expectedRuns) problemas.push(`«Seguir»: el guardado no es el mismo completado (${JSON.stringify({ inicio: g.inicio, terminado: g.terminado, medidas: g.medidas?.length })})`);
          else console.log(`«Seguir»: ${hechas} recuperadas + ${expectedRuns - hechas} nuevas en el mismo guardado`);
          await tablaArriba("seguida", expectedRuns);
        }
        // «Borrar lo guardado» vacía el almacenamiento.
        await page.tap("#borrar");
        const left = await page.evaluate((k) => localStorage.getItem(k), clave);
        if (left !== null) problemas.push("«Borrar lo guardado» no borró");
      }
    }
    await ctx.close();

    // Sin localStorage (bloqueado o privado): la página mide igual y lo dice.
    const ctx2 = await launched.browser.newContext({ viewport: { width: Number(vp[1]), height: Number(vp[2]) }, deviceScaleFactor: Number(vp[3]), isMobile: true, hasTouch: true });
    await ctx2.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("bloqueado en la prueba", "SecurityError");
        },
      });
    });
    const p2 = await ctx2.newPage();
    p2.on("pageerror", (e) => problemas.push(`sin storage, pageerror: ${e.message}`));
    await p2.goto(`${base.replace(/\/$/, "")}/medicion.html?s=${s}&n=${n}&pisos=${pisos.split(",")[0]}&calidades=${calidades.split(",")[0]}`);
    await p2.waitForFunction(() => (window as unknown as { __medicion?: { estado: string } }).__medicion?.estado === "listo", undefined, { timeout: 20000 });
    await p2.tap("#go");
    await p2.waitForFunction(() => ["terminado", "error"].includes((window as unknown as Win).__medicion.estado), undefined, { timeout: (porMedida + 30) * 1000 });
    const st2 = await p2.evaluate(() => (window as unknown as Win).__medicion);
    await p2.screenshot({ path: join(outDir, "6-sin-storage.png") });
    if (st2.estado !== "terminado" || st2.puedeGuardar || st2.guardadas !== 0) problemas.push(`sin storage: estado ${st2.estado}, puedeGuardar ${String(st2.puedeGuardar)}, guardadas ${st2.guardadas}`);
    else console.log("sin localStorage: mide y enseña la tabla; avisa de que no guarda");
    await ctx2.close();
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
