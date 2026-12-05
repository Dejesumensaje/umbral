#version 300 es
precision highp float;
// Composición (pasada 3): suelo de legibilidad, bandas Bayer ancladas al mundo,
// albedo × luz, gradación por piso, viñeta y grano.
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uAlbedo;
uniform sampler2D uLight;
uniform vec2 uRtSize;
uniform vec2 uCamInt;
uniform float uAmbientMin;
uniform vec3 uAmbientTint;
uniform vec4 uBeacon0;
uniform vec4 uBeacon1;
uniform vec4 uBeacon2;
uniform vec4 uBeacon3;
uniform float uBandCount;
uniform float uBandGamma;
uniform float uDither;
uniform vec3 uLift;
uniform vec3 uGain;
uniform vec3 uShadowTint;
uniform vec3 uHighTint;
uniform float uSaturation;
uniform vec3 uVignette;
uniform float uGrainAmount;
uniform float uGrainSeed;
uniform float uHeadroom;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  int idx = i.x + i.y * 4;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return (m[idx] + 0.5) / 16.0;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 pix = floor(vUV * uRtSize);
  vec2 world = pix + uCamInt;
  vec3 albedo = texture(uAlbedo, vUV).rgb;
  vec3 L = texture(uLight, vUV).rgb * uHeadroom;

  // Bandas: cuantiza la luminancia de la luz en espacio gamma con tramado Bayer 4×4 anclado al mundo.
  float lum = dot(L, LUMA);
  if (uBandCount > 0.5 && lum > 1e-5) {
    float g = pow(min(lum, uHeadroom) / uHeadroom, uBandGamma);
    float b = mix(0.5, bayer4(world), uDither);
    float q = clamp(floor(g * uBandCount + b) / uBandCount, 0.0, 1.0);
    float lq = pow(q, 1.0 / uBandGamma) * uHeadroom;
    L *= lq / lum;
  }

  // Suelo de legibilidad: ambiente mínimo y balizas (jugador, interactuable, salida).
  vec3 floorL = uAmbientTint * uAmbientMin;
  vec4 beacons[4] = vec4[4](uBeacon0, uBeacon1, uBeacon2, uBeacon3);
  for (int i = 0; i < 4; i++) {
    vec4 bc = beacons[i];
    if (bc.z <= 0.0) continue;
    float d = length(world + 0.5 - bc.xy);
    float k = 1.0 - smoothstep(bc.z * 0.6, bc.z, d);
    floorL = max(floorL, vec3(bc.w * k));
  }
  L = max(L, floorL);

  vec3 c = albedo * L;

  // Gradación por piso.
  float l = dot(c, LUMA);
  c *= mix(uShadowTint, uHighTint, smoothstep(0.0, 0.5, l));
  c = uLift + c * (uGain - uLift);
  c = mix(vec3(dot(c, LUMA)), c, uSaturation);

  // Viñeta con oscurecimiento limitado (x = interior, y = exterior, z = máximo).
  vec2 v = (vUV - 0.5) * vec2(uRtSize.x / uRtSize.y, 1.0);
  c *= 1.0 - uVignette.z * smoothstep(uVignette.x, uVignette.y, length(v) * 1.1);

  // Grano en espacio de pantalla.
  c += (hash12(pix + uGrainSeed * 17.0) - 0.5) * uGrainAmount;

  finalColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
