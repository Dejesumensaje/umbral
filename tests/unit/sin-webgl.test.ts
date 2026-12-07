// AC-11: sin WebGL el jugador ve un aviso legible, no un canvas vacío.
import { describe, expect, it, vi } from "vitest";
import sistema from "../../content/text/sistema.json";
import { bootRenderer } from "../../src/Client/boot.ts";
import { showNoWebglNotice } from "../../src/Client/noWebglNotice.ts";

/** DOM mínimo: sólo lo que usa el aviso. */
class FakeEl {
  children: FakeEl[] = [];
  attrs: Record<string, string> = {};
  style: { cssText: string; display: string } = { cssText: "", display: "" };
  textContent = "";
  id = "";
  readonly tag: string;
  readonly ownerDocument: { createElement(tag: string): FakeEl };
  constructor(tag: string, ownerDocument: { createElement(tag: string): FakeEl }) {
    this.tag = tag;
    this.ownerDocument = ownerDocument;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...els: FakeEl[]): void {
    this.children.push(...els);
  }
  appendChild(el: FakeEl): FakeEl {
    this.children.push(el);
    return el;
  }
  get text(): string {
    return this.textContent + this.children.map((c) => c.text).join(" ");
  }
}
function dom(): { stage: FakeEl; canvas: FakeEl } {
  const doc = { createElement: (tag: string): FakeEl => new FakeEl(tag, doc) };
  return { stage: doc.createElement("div"), canvas: doc.createElement("canvas") };
}
const asEl = (e: FakeEl): HTMLElement => e as unknown as HTMLElement;

describe("aviso sin WebGL (AC-11)", () => {
  it("muestra título y cuerpo de content/text, con rol de alerta, y oculta el canvas", () => {
    const { stage, canvas } = dom();
    const box = showNoWebglNotice(asEl(stage), asEl(canvas)) as unknown as FakeEl;
    expect(stage.children).toEqual([box]);
    expect(box.attrs["role"]).toBe("alert");
    expect(box.text).toContain(sistema.noWebgl.titulo);
    expect(box.text).toContain(sistema.noWebgl.cuerpo);
    expect(canvas.style.display).toBe("none");
    // A pantalla completa y con fondo opaco: no queda un canvas negro a la vista.
    expect(box.style.cssText).toContain("inset:0");
    expect(box.style.cssText).toMatch(/background:#[0-9a-f]{6}/);
  });

  it("forzado con ?debug&sinwebgl=1: aviso y ni se intenta crear el renderer", async () => {
    const { stage, canvas } = dom();
    const create = vi.fn(async () => "renderer");
    const r = await bootRenderer({ forceNoWebgl: true, detectWebgl: () => true, createRenderer: create, stage: asEl(stage), canvas: asEl(canvas) });
    expect(r).toMatchObject({ kind: "sin-webgl", motivo: "forzado" });
    expect(create).not.toHaveBeenCalled();
    expect(stage.children.length).toBe(1);
    expect(canvas.style.display).toBe("none");
  });

  it("navegador sin WebGL: aviso", async () => {
    const { stage, canvas } = dom();
    const create = vi.fn(async () => "renderer");
    const r = await bootRenderer({ forceNoWebgl: false, detectWebgl: () => false, createRenderer: create, stage: asEl(stage), canvas: asEl(canvas) });
    expect(r).toMatchObject({ kind: "sin-webgl", motivo: "sin-soporte" });
    expect(create).not.toHaveBeenCalled();
    expect(stage.children[0]?.text).toContain(sistema.noWebgl.titulo);
  });

  it("WebGL detectado pero el renderer falla al crearse: aviso y el error no se pierde", async () => {
    const { stage, canvas } = dom();
    const onError = vi.fn();
    const r = await bootRenderer({
      forceNoWebgl: false,
      detectWebgl: () => true,
      createRenderer: async () => {
        throw new Error("contexto denegado");
      },
      stage: asEl(stage),
      canvas: asEl(canvas),
      onError,
    });
    expect(r).toMatchObject({ kind: "sin-webgl", motivo: "error-al-crear" });
    expect(onError).toHaveBeenCalledOnce();
    expect(stage.children.length).toBe(1);
    expect(canvas.style.display).toBe("none");
  });

  it("con WebGL: devuelve el renderer, no toca el DOM", async () => {
    const { stage, canvas } = dom();
    const r = await bootRenderer({ forceNoWebgl: false, detectWebgl: () => true, createRenderer: async () => "renderer", stage: asEl(stage), canvas: asEl(canvas) });
    expect(r).toEqual({ kind: "ok", renderer: "renderer" });
    expect(stage.children.length).toBe(0);
    expect(canvas.style.display).toBe("");
  });
});
