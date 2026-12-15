import type { Page } from "playwright";
import type { Img } from "../assets/lib/types.ts";
import { decodePng } from "../assets/lib/png.ts";

/** Método ausente o fallido: se registra, no rompe. */
export class NoDisponible extends Error {}

export type Capa = "scene" | "albedo" | "light" | "final" | "base";

export async function waitReady(page: Page, timeoutMs = 20000): Promise<void> {
  await page.evaluate(
    async (timeout) => {
      const w = window as unknown as { __capture?: { ready?: unknown } };
      const t0 = Date.now();
      const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
      while (!w.__capture) {
        if (Date.now() - t0 > timeout) throw new Error("window.__capture no apareció");
        await sleep(50);
      }
      const r = w.__capture.ready;
      if (r && typeof (r as Promise<unknown>).then === "function") await r;
      else while (!w.__capture.ready) {
        if (Date.now() - t0 > timeout) throw new Error("window.__capture.ready no llegó a ser verdadero");
        await sleep(50);
      }
    },
    timeoutMs,
  );
}

export async function hasMethod(page: Page, name: string): Promise<boolean> {
  return page.evaluate((n) => typeof (window as unknown as { __capture?: Record<string, unknown> }).__capture?.[n] === "function", name);
}

/** Llama a `window.__capture[name](...args)` y devuelve JSON; lanza NoDisponible si falta. */
export async function call<T = unknown>(page: Page, name: string, ...args: unknown[]): Promise<T> {
  if (!(await hasMethod(page, name))) throw new NoDisponible(`__capture.${name} no disponible`);
  return page.evaluate(
    async ({ n, a }) => {
      const c = (window as unknown as { __capture: Record<string, (...x: unknown[]) => unknown> }).__capture;
      const fn = c[n] as (...x: unknown[]) => unknown;
      return (await fn.apply(c, a)) as unknown;
    },
    { n: name, a: args },
  ) as Promise<T>;
}

/**
 * Lee una capa. Formas admitidas del gancho: cadena PNG (data URL o base64) o un objeto
 * `{width,height,data}` con `data` como Uint8Array/Uint8ClampedArray/ArrayBuffer/array/base64 RGBA.
 */
export async function readPixels(page: Page, capa: Capa): Promise<Img> {
  if (!(await hasMethod(page, "pixels"))) throw new NoDisponible("__capture.pixels no disponible");
  const raw = await page.evaluate(async (layer) => {
    const c = (window as unknown as { __capture: { pixels: (l: string) => unknown } }).__capture;
    const r = (await c.pixels(layer)) as unknown;
    const b64 = (u8: Uint8Array): string => {
      let s = "";
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
      return btoa(s);
    };
    if (typeof r === "string") return { png: r };
    const o = r as { width?: number; height?: number; w?: number; h?: number; data?: unknown; pixels?: unknown };
    const d = o.data ?? o.pixels;
    const width = (o.width ?? o.w) as number;
    const height = (o.height ?? o.h) as number;
    if (typeof d === "string") return { width, height, b64: d };
    if (d instanceof ArrayBuffer) return { width, height, b64: b64(new Uint8Array(d)) };
    if (ArrayBuffer.isView(d)) return { width, height, b64: b64(new Uint8Array((d as Uint8Array).buffer, (d as Uint8Array).byteOffset, (d as Uint8Array).byteLength)) };
    if (Array.isArray(d)) return { width, height, b64: b64(Uint8Array.from(d as number[])) };
    return { error: "formato de pixels() no reconocido" };
  }, capa);
  if ("error" in raw) throw new NoDisponible(String(raw.error));
  if ("png" in raw) {
    const s = String(raw.png);
    return decodePng(Buffer.from(s.replace(/^data:image\/png;base64,/, ""), "base64"));
  }
  const data = Buffer.from(raw.b64 as string, "base64");
  const w = raw.width as number;
  const h = raw.height as number;
  if (data.length !== w * h * 4) throw new NoDisponible(`pixels(): ${data.length} bytes para ${w}x${h}`);
  return { w, h, data: new Uint8Array(data.buffer, data.byteOffset, data.byteLength) };
}
