// Niebla / humo a pantalla completa (después de la composición, antes de las partículas):
// un quad con ruido de valor anclado al mundo, cuantizado en bandas con tramado Bayer.
// Lee la niebla del preajuste y sus fases del ParticleSystem (src/Game): el desplazamiento
// del viento y la evolución avanzan a paso fijo y, con reduceFlicker, despacio.
import { Container, UniformGroup, type Renderer, type RenderTexture, type Texture } from "pixi.js";
import type { ParticleSystem } from "../../Game/Systems/particles.ts";
import { colorEfecto } from "../paletaEfectos.ts";
import fogFrag from "../shaders/fog.frag?raw";
import type { ParticleFrame } from "./ParticlePass.ts";
import { quadGeometry, quadMesh } from "./quad.ts";

export class FogPass {
  private readonly root = new Container();
  private readonly uniforms: UniformGroup;
  private readonly mesh;
  private readonly renderer: Renderer;
  drawn = false;

  constructor(renderer: Renderer, rtW: number, rtH: number, light: Texture, headroom: number, lightH: number = rtH) {
    this.renderer = renderer;
    this.uniforms = new UniformGroup({
      uRtSize: { value: new Float32Array([rtW, rtH]), type: "vec2<f32>" },
      // Tamaño de la textura de luz en px del RT de escena (puede llevar margen inferior).
      uLightSize: { value: new Float32Array([rtW, lightH]), type: "vec2<f32>" },
      uCam: { value: new Float32Array(2), type: "vec2<f32>" },
      uOffset: { value: new Float32Array(2), type: "vec2<f32>" },
      uPhase: { value: 0, type: "f32" },
      uScale: { value: 1, type: "f32" },
      uOctaves: { value: 1, type: "f32" },
      uDensity: { value: 0, type: "f32" },
      uAlphaMax: { value: 0, type: "f32" },
      uBands: { value: 1, type: "f32" },
      uDither: { value: 1, type: "f32" },
      uFogColor: { value: new Float32Array(3), type: "vec3<f32>" },
      uLitMix: { value: 0, type: "f32" },
      uHeadroom: { value: headroom, type: "f32" },
      uRamp: { value: new Float32Array([0, 1]), type: "vec2<f32>" },
      uRampOn: { value: 0, type: "f32" },
      uSeed: { value: 0, type: "f32" },
      uClaro0: { value: new Float32Array(4), type: "vec4<f32>" },
      uClaro1: { value: new Float32Array(4), type: "vec4<f32>" },
      uClaro2: { value: new Float32Array(4), type: "vec4<f32>" },
      uClaro3: { value: new Float32Array(4), type: "vec4<f32>" },
    });
    this.mesh = quadMesh("umbral-fog", fogFrag, { uLight: light.source, fogUniforms: this.uniforms }, quadGeometry(0, 0, rtW, rtH));
    this.root.addChild(this.mesh);
  }

  setLightSource(light: Texture): void {
    this.mesh.shader!.resources["uLight"] = light.source;
  }

  /** Dibuja la niebla del preajuste sobre `target` (sin limpiar). No hace nada si no hay. */
  render(target: RenderTexture, sys: ParticleSystem, f: ParticleFrame): void {
    const n = sys.preset.niebla;
    this.drawn = false;
    if (!n || n.densidad <= 0 || n.alfaMax <= 0) return;
    const u = this.uniforms.uniforms as Record<string, unknown>;
    (u["uCam"] as Float32Array).set([f.originX, f.originY]);
    (u["uOffset"] as Float32Array).set([sys.fogOffX, sys.fogOffY]);
    u["uPhase"] = sys.fogPhase;
    u["uScale"] = n.escalaPx;
    u["uOctaves"] = n.octavas;
    u["uDensity"] = n.densidad;
    u["uAlphaMax"] = n.alfaMax;
    u["uBands"] = n.bandas;
    u["uDither"] = n.tramado;
    (u["uFogColor"] as Float32Array).set(colorEfecto(n.color));
    u["uLitMix"] = n.iluminada;
    if (n.rampaVertical) {
      (u["uRamp"] as Float32Array).set(n.rampaVertical);
      u["uRampOn"] = 1;
    } else u["uRampOn"] = 0;
    u["uSeed"] = (sys.seed % 997) * 3.1;
    for (let k = 0; k < 4; k++) {
      const cl = f.claros[k];
      (u[`uClaro${k}`] as Float32Array).set(cl ? [cl.x, cl.y, cl.rx, cl.ry] : [0, 0, 0, 0]);
    }
    this.uniforms.update();
    this.renderer.render({ container: this.root, target, clear: false });
    this.drawn = true;
  }
}
