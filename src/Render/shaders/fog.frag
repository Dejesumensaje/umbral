#version 300 es
precision highp float;
// Niebla / humo a pantalla completa: ruido de valor (fbm) anclado al mundo, desplazado por
// el viento y evolucionando en una fase acumulada; cuantizado en bandas con Bayer 4×4.
// Sin degradados suaves: el alfa sólo toma uBands niveles.
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uLight;
uniform vec2 uRtSize;
uniform vec2 uLightSize;
uniform vec2 uCam;
uniform vec2 uOffset;
uniform float uPhase;
uniform float uScale;
uniform float uOctaves;
uniform float uDensity;
uniform float uAlphaMax;
uniform float uBands;
uniform float uDither;
uniform vec3 uFogColor;
uniform float uLitMix;
uniform float uHeadroom;
uniform vec2 uRamp;
uniform float uRampOn;
uniform float uSeed;
uniform vec4 uClaro0;
uniform vec4 uClaro1;
uniform vec4 uClaro2;
uniform vec4 uClaro3;

float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  int idx = i.x + i.y * 4;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return (m[idx] + 0.5) / 16.0;
}

float hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), u.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), u.x), u.y);
  float b = mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), u.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), u.x), u.y);
  return mix(a, b, u.z);
}

bool inClaro(vec2 w, vec4 c) {
  if (c.z <= 0.0) return false;
  vec2 d = (w - c.xy) / c.zw;
  return dot(d, d) < 1.0;
}

void main() {
  vec2 pix = floor(vUV * uRtSize);
  vec2 world = pix + uCam;
  if (inClaro(world, uClaro0) || inClaro(world, uClaro1) || inClaro(world, uClaro2) || inClaro(world, uClaro3)) discard;
  vec2 q = (world - uOffset) / uScale;
  float v = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int o = 0; o < 4; o++) {
    if (float(o) >= uOctaves) break;
    v += amp * vnoise(vec3(q, uPhase + uSeed + float(o) * 17.0));
    norm += amp;
    q *= 2.03;
    amp *= 0.5;
  }
  v /= max(norm, 1e-4);
  float thr = 1.0 - uDensity;
  float m = clamp((v - thr) / max(1.0 - thr, 1e-4), 0.0, 1.0);
  if (uRampOn > 0.5) {
    float y = pix.y / uRtSize.y;
    m *= clamp((y - uRamp.x) / (uRamp.y - uRamp.x), 0.0, 1.0);
  }
  float level = floor(m * uBands + mix(0.5, bayer4(world), uDither)) / uBands;
  float a = clamp(level, 0.0, 1.0) * uAlphaMax;
  if (a <= 0.0) discard;
  vec3 L = texture(uLight, vUV * uRtSize / uLightSize).rgb * uHeadroom;
  vec3 rgb = uFogColor * mix(vec3(1.0), L, uLitMix);
  finalColor = vec4(clamp(rgb, 0.0, 1.0) * a, a);
}
