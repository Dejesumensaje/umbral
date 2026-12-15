// Escena de prueba de partículas y niebla (particulas.html). No toca el cliente principal.
// Pinta un preajuste sobre un suelo plano oscuro con una mancha de luz simulada, a 640×360.
//   window.__particulas.load(piso, semilla, tiempoS, { quality, reduceFlicker })
//   window.__particulas.bench(piso, quality, pasos)
// Con ?anim corre en tiempo real (teclas 1–5 piso, R reducir parpadeo, K calidad).
import { Container, RenderTexture, Sprite, UniformGroup, type WebGLRenderer } from "pixi.js";
import efectosJson from "../../../content/atmosphere/efectos.json";
import lightJson from "../../../content/balance/light.json";
import type { Quality } from "../../Game/Settings.ts";
import { advanceParticles, createParticles, stepParticles, temblorLuz, type ParticleCtx, type ParticleSystem } from "../../Game/Systems/particles.ts";
import { createRenderer } from "../../Render/createRenderer.ts";
import { PARTICULAS_CFG, preajusteDePiso } from "../../Render/efectos.ts";
import { colorEfecto } from "../../Render/paletaEfectos.ts";
import { FogPass } from "../../Render/passes/FogPass.ts";
import { ParticlePass, type Claro, type ParticleFrame } from "../../Render/passes/ParticlePass.ts";
import { quadGeometry, quadMesh } from "../../Render/passes/quad.ts";
import { DrawCallCounter } from "./stats.ts";

interface DemoDef {
  suelo: string;
  ambiente: { color: string; intensidad: number };
  luz: { x: number; y: number; radioPx: number; achatado: number; color: string; intensidad: number };
  jugador: [number, number];
}

const W = 640;
const H = 360;
const HEADROOM = lightJson.lightHeadroom;
const BANDS = lightJson.bands;

const LIGHT_FRAG = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform vec2 uSize;
uniform vec3 uAmb;
uniform vec3 uSpotColor;
uniform vec4 uSpot;
uniform float uSpotK;
uniform float uHead;
void main() {
  vec2 p = vUV * uSize;
  vec2 d = (p - uSpot.xy) / vec2(uSpot.z, uSpot.z * uSpot.w);
  float f = pow(clamp(1.0 - length(d), 0.0, 1.0), 1.4);
  finalColor = vec4((uAmb + uSpotColor * uSpotK * f) / uHead, 1.0);
}`;

const SCENE_FRAG = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uLight;
uniform vec2 uSize;
uniform vec3 uFloor;
uniform vec3 uPlayerColor;
uniform vec4 uPlayer;
uniform float uHead;
uniform float uBands;
uniform float uGamma;
float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  int idx = i.x + i.y * 4;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return (m[idx] + 0.5) / 16.0;
}
void main() {
  vec2 pix = floor(vUV * uSize);
  vec3 L = texture(uLight, vUV).rgb * uHead;
  float lum = dot(L, vec3(0.2126, 0.7152, 0.0722));
  if (lum > 1e-5) {
    float g = pow(min(lum, uHead) / uHead, uGamma);
    float q = clamp(floor(g * uBands + bayer4(pix)) / uBands, 0.0, 1.0);
    L *= pow(q, 1.0 / uGamma) * uHead / lum;
  }
  vec3 albedo = uFloor;
  if (pix.x >= uPlayer.x && pix.x < uPlayer.x + uPlayer.z && pix.y >= uPlayer.y && pix.y < uPlayer.y + uPlayer.w) {
    albedo = uPlayerColor;
    L = max(L, vec3(0.6));
  }
  finalColor = vec4(albedo * L, 1.0);
}`;

class Demo {
  readonly lightRT = RenderTexture.create({ width: W, height: H, resolution: 1, antialias: false, scaleMode: "nearest" });
  readonly sceneRT = RenderTexture.create({ width: W, height: H, resolution: 1, antialias: false, scaleMode: "nearest" });
  private readonly lightRoot = new Container();
  private readonly sceneRoot = new Container();
  private readonly presentRoot = new Container();
  private readonly lightU: UniformGroup;
  private readonly sceneU: UniformGroup;
  private readonly fog: FogPass;
  private readonly particles: ParticlePass;
  readonly counter: DrawCallCounter;
  sys: ParticleSystem | null = null;
  piso = 1;
  quality: Quality = "alta";
  reduceFlicker = false;

  readonly renderer: WebGLRenderer;

  constructor(renderer: WebGLRenderer) {
    this.renderer = renderer;
    this.lightU = new UniformGroup({
      uSize: { value: new Float32Array([W, H]), type: "vec2<f32>" },
      uAmb: { value: new Float32Array(3), type: "vec3<f32>" },
      uSpotColor: { value: new Float32Array(3), type: "vec3<f32>" },
      uSpot: { value: new Float32Array(4), type: "vec4<f32>" },
      uSpotK: { value: 1, type: "f32" },
      uHead: { value: HEADROOM, type: "f32" },
    });
    this.lightRoot.addChild(quadMesh("demo-luz", LIGHT_FRAG, { demoLight: this.lightU }, quadGeometry(0, 0, W, H)));
    this.sceneU = new UniformGroup({
      uSize: { value: new Float32Array([W, H]), type: "vec2<f32>" },
      uFloor: { value: new Float32Array(3), type: "vec3<f32>" },
      uPlayerColor: { value: new Float32Array(colorEfecto("D2")), type: "vec3<f32>" },
      uPlayer: { value: new Float32Array(4), type: "vec4<f32>" },
      uHead: { value: HEADROOM, type: "f32" },
      uBands: { value: BANDS.count, type: "f32" },
      uGamma: { value: BANDS.gamma, type: "f32" },
    });
    this.sceneRoot.addChild(quadMesh("demo-escena", SCENE_FRAG, { uLight: this.lightRT.source, demoScene: this.sceneU }, quadGeometry(0, 0, W, H)));
    this.presentRoot.addChild(new Sprite(this.sceneRT));
    const r = PARTICULAS_CFG.render;
    const params = { pasosAlfa: r.pasosAlfa, bandasLuz: r.bandasLuz, headroom: HEADROOM };
    const cap = Math.max(PARTICULAS_CFG.presupuesto.alta, PARTICULAS_CFG.presupuesto.baja);
    this.fog = new FogPass(renderer, W, H, this.lightRT, HEADROOM);
    this.particles = new ParticlePass(renderer, W, H, cap, this.lightRT, params);
    this.counter = new DrawCallCounter(renderer.gl as WebGL2RenderingContext);
  }

  private demoDef(): DemoDef {
    const d = (efectosJson.preajustes.find((p) => p.piso === this.piso) as unknown as { demo: DemoDef }).demo;
    return d;
  }

  ctx(): ParticleCtx {
    return { camX: 0, camY: 0, reduceFlicker: this.reduceFlicker };
  }

  load(piso: number, seed: number, timeS: number): void {
    this.piso = piso;
    this.sys = createParticles(PARTICULAS_CFG, preajusteDePiso(piso), seed, this.quality);
    const ctx = this.ctx();
    while (this.sys.steps * this.sys.dt < timeS - 1e-9) stepParticles(this.sys, ctx);
  }

  frame(): ParticleFrame {
    const d = this.demoDef();
    const r = PARTICULAS_CFG.render;
    const [px, py] = d.jugador;
    const claros: Claro[] = [{ x: px, y: py + r.claroJugador.offsetYPx, rx: r.claroJugador.radioXPx, ry: r.claroJugador.radioYPx }];
    return { originX: 0, originY: 0, claros };
  }

  render(): void {
    const sys = this.sys;
    if (!sys) return;
    const d = this.demoDef();
    const lu = this.lightU.uniforms as Record<string, unknown>;
    const amb = colorEfecto(d.ambiente.color);
    const ambMax = Math.max(...amb, 1e-6);
    (lu["uAmb"] as Float32Array).set(amb.map((c) => (c / ambMax) * d.ambiente.intensidad));
    (lu["uSpotColor"] as Float32Array).set(colorEfecto(d.luz.color));
    (lu["uSpot"] as Float32Array).set([d.luz.x, d.luz.y, d.luz.radioPx, d.luz.achatado]);
    lu["uSpotK"] = d.luz.intensidad * temblorLuz(sys);
    this.lightU.update();
    const su = this.sceneU.uniforms as Record<string, unknown>;
    (su["uFloor"] as Float32Array).set(colorEfecto(d.suelo));
    const [px, py] = d.jugador;
    (su["uPlayer"] as Float32Array).set([px - 6, py - 36, 12, 36]);
    this.sceneU.update();
    this.renderer.render({ container: this.lightRoot, target: this.lightRT, clear: true });
    this.renderer.render({ container: this.sceneRoot, target: this.sceneRT, clear: true });
    const f = this.frame();
    this.fog.render(this.sceneRT, sys, f);
    this.particles.render(this.sceneRT, sys, f);
    this.renderer.render({ container: this.presentRoot, clear: true });
  }

  stats(): Record<string, unknown> {
    const s = this.sys;
    return {
      piso: this.piso,
      preajuste: s?.preset.id,
      calidad: this.quality,
      reduceFlicker: this.reduceFlicker,
      activas: s?.count ?? 0,
      limite: s?.limit ?? 0,
      quads: this.particles.stats,
      niebla: this.fog.drawn,
    };
  }

  /** Coste medio: paso de simulación y frame de efectos (con gl.finish para sincronizar). */
  bench(piso: number, quality: Quality, steps: number): Record<string, unknown> {
    this.quality = quality;
    this.load(piso, 1234, preajusteDePiso(piso).precalentarS);
    const sys = this.sys as ParticleSystem;
    const ctx = this.ctx();
    const gl = this.renderer.gl;
    let simMs = 0;
    let fxMs = 0;
    let calls = 0;
    let maxActive = 0;
    const f = this.frame();
    this.render();
    gl.finish();
    for (let i = 0; i < steps; i++) {
      const t0 = performance.now();
      stepParticles(sys, ctx);
      const t1 = performance.now();
      this.counter.calls = 0;
      this.fog.render(this.sceneRT, sys, f);
      this.particles.render(this.sceneRT, sys, f);
      gl.finish();
      const t2 = performance.now();
      calls += this.counter.calls;
      simMs += t1 - t0;
      fxMs += t2 - t1;
      maxActive = Math.max(maxActive, sys.count);
    }
    this.render();
    return { piso, calidad: quality, activasMax: maxActive, activasFin: sys.count, limite: sys.limit, simMsPaso: simMs / steps, efectosMsFrame: fxMs / steps, llamadasPorFrame: calls / steps };
  }
}

async function start(): Promise<void> {
  const canvas = document.getElementById("fx") as HTMLCanvasElement;
  const renderer = await createRenderer(canvas, W, H);
  const demo = new Demo(renderer);
  const api = {
    ready: true,
    load(piso: number, semilla: number, tiempoS: number, opts?: { quality?: Quality; reduceFlicker?: boolean }) {
      if (opts?.quality) demo.quality = opts.quality;
      if (opts?.reduceFlicker !== undefined) demo.reduceFlicker = opts.reduceFlicker;
      demo.load(piso, semilla, tiempoS);
      demo.render();
      return demo.stats();
    },
    bench: (piso: number, quality: Quality, pasos = 600) => demo.bench(piso, quality, pasos),
    stats: () => demo.stats(),
  };
  (window as unknown as { __particulas: typeof api }).__particulas = api;

  const params = new URLSearchParams(location.search);
  if (!params.has("anim")) {
    api.load(Number(params.get("piso") ?? 1), 1, 6);
    return;
  }
  const info = document.getElementById("info") as HTMLElement;
  info.hidden = false;
  demo.load(Number(params.get("piso") ?? 1), 1, 0);
  window.addEventListener("keydown", (e) => {
    if (/^Digit[1-5]$/.test(e.code)) demo.load(Number(e.code.slice(5)), 1, preajusteDePiso(Number(e.code.slice(5))).precalentarS);
    if (e.code === "KeyR") demo.reduceFlicker = !demo.reduceFlicker;
    if (e.code === "KeyK" && demo.sys) {
      demo.quality = demo.quality === "alta" ? "baja" : "alta";
      demo.load(demo.piso, 1, demo.sys.steps * demo.sys.dt);
    }
  });
  let t0 = performance.now();
  let carry = 0;
  const tick = (now: number): void => {
    const sys = demo.sys;
    if (sys) {
      const target = sys.steps * sys.dt + carry + Math.min(0.25, (now - t0) / 1000);
      advanceParticles(sys, target, demo.ctx());
      carry = target - sys.steps * sys.dt;
      demo.render();
      info.textContent = JSON.stringify(demo.stats());
    }
    t0 = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

void start();
