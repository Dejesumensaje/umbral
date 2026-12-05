import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";

export type Perfil = "gpu" | "ci";

export interface RendererInfo {
  vendor: string | null;
  renderer: string | null;
  version: string | null;
  webgl2: boolean;
}

export interface Launched {
  browser: Browser;
  perfil: Perfil;
  /** Cómo se resolvió el navegador. */
  via: string;
  intentos: string[];
}

const SOFTWARE_RE = /SwiftShader|llvmpipe|Software/i;

export function isSoftwareRenderer(info: RendererInfo): boolean {
  return SOFTWARE_RE.test(`${info.renderer ?? ""} ${info.vendor ?? ""}`);
}

function cacheDir(): string {
  return process.env["PLAYWRIGHT_BROWSERS_PATH"] ?? join(homedir(), "Library", "Caches", "ms-playwright");
}

function revisions(prefix: string): string[] {
  const dir = cacheDir();
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((d) => d.startsWith(`${prefix}-`))
    .sort((a, b) => Number(b.split("-").pop()) - Number(a.split("-").pop()))
    .map((d) => join(dir, d));
}

/** Busca un ejecutable ya instalado (no descarga nada). */
export function findInstalled(kind: "chromium" | "headless_shell"): string[] {
  const out: string[] = [];
  for (const base of revisions(kind === "chromium" ? "chromium" : "chromium_headless_shell")) {
    const cands =
      kind === "chromium"
        ? [
            join(base, "chrome-mac-arm64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
            join(base, "chrome-mac-x64", "Google Chrome for Testing.app", "Contents", "MacOS", "Google Chrome for Testing"),
            join(base, "chrome-mac", "Chromium.app", "Contents", "MacOS", "Chromium"),
            join(base, "chrome-linux", "chrome"),
          ]
        : [join(base, "chrome-headless-shell-mac-arm64", "chrome-headless-shell"), join(base, "chrome-headless-shell-mac-x64", "chrome-headless-shell"), join(base, "chrome-headless-shell-linux", "chrome-headless-shell")];
    for (const c of cands) if (existsSync(c)) out.push(c);
  }
  return out;
}

const GPU_ARGS = ["--use-angle=metal", "--ignore-gpu-blocklist", "--enable-gpu-rasterization"];

/**
 * Lanza Chromium según el perfil. Nunca descarga navegadores: si la revisión que pide
 * Playwright falta, prueba otras instaladas y, como último recurso, `channel: 'msedge'`.
 */
export async function launch(perfil: Perfil): Promise<Launched> {
  const intentos: string[] = [];
  const headless = perfil === "ci";
  const args = perfil === "gpu" ? GPU_ARGS : [];
  const attempts: { via: string; opts: Parameters<typeof chromium.launch>[0] }[] = [{ via: "playwright-por-defecto", opts: { headless, args } }];
  for (const p of findInstalled(headless ? "headless_shell" : "chromium")) attempts.push({ via: `executablePath:${p}`, opts: { headless, args, executablePath: p } });
  if (headless) for (const p of findInstalled("chromium")) attempts.push({ via: `executablePath:${p}`, opts: { headless: true, args, executablePath: p } });
  attempts.push({ via: "channel:msedge", opts: { headless, args, channel: "msedge" } });
  for (const a of attempts) {
    try {
      const browser = await chromium.launch(a.opts);
      return { browser, perfil, via: a.via, intentos };
    } catch (e) {
      intentos.push(`${a.via}: ${(e instanceof Error ? e.message : String(e)).split("\n")[0]}`);
    }
  }
  throw new Error(`no se pudo lanzar ningún Chromium:\n${intentos.join("\n")}`);
}

/** Lee `WEBGL_debug_renderer_info` en la propia página (contexto GPU real del navegador). */
export async function readRendererInfo(page: Page): Promise<RendererInfo> {
  return page.evaluate(() => {
    const c = document.createElement("canvas");
    const gl2 = c.getContext("webgl2");
    const gl = gl2 ?? (c.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return { vendor: null, renderer: null, version: null, webgl2: false };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      vendor: ext ? String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)) : String(gl.getParameter(gl.VENDOR)),
      renderer: ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER)),
      version: String(gl.getParameter(gl.VERSION)),
      webgl2: gl2 !== null,
    };
  });
}

/** En el perfil GPU un renderer por software aborta la captura. */
export function assertHardware(perfil: Perfil, info: RendererInfo): void {
  if (perfil === "gpu" && isSoftwareRenderer(info)) {
    throw new Error(`perfil gpu abortado: el renderer es por software (${info.renderer}). Evidencia de rendimiento no válida.`);
  }
}
