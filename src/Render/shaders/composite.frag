#version 300 es
precision highp float;
// Composición (pasada 3): albedo × luz. Los objetos altos (caras de muro norte, props,
// Daniel) leen la luz del suelo delante de su base (capa de bases), así una cara vertical
// recibe toda la luz que llega a su pie y un sprite no se sombrea a sí mismo.
// Después: suelo de legibilidad, bandas Bayer ancladas al mundo, gradación, viñeta, grano.
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uAlbedo;
uniform sampler2D uLight;
uniform sampler2D uBase;
uniform vec2 uRtSize;
uniform vec2 uLightSize;
uniform vec2 uCamInt;
uniform float uBaseOffset;
uniform float uProbe;
uniform float uAmbientMin;
uniform vec3 uAmbient;
uniform vec3 uAmbientTint;
uniform vec4 uBeacon0;
uniform vec4 uBeacon1;
uniform vec4 uBeacon2;
uniform vec4 uBeacon3;
uniform vec4 uPlayerBox;
uniform vec2 uPlayerBase;
uniform vec3 uSelfLight;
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
uniform float uFlat;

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
  if (uFlat > 0.5) {
    finalColor = vec4(albedo, 1.0);
    return;
  }

  // ¿Objeto alto? Entonces la luz se lee en su base (+ desplazamiento), no en el píxel.
  // Capa de bases (ver RoomView.encodeBase): alfa = objeto alto; G + 4 bits de R = Y de la
  // base; bit 7 de R = X por píxel; bit 6 = sólo sonda sur; B = X de muestreo módulo 256.
  vec4 base = texture(uBase, vUV);
  bool tall = base.a > 0.5;
  bool southOnly = false;
  float baseY = 0.0;
  vec3 L;
  if (tall) {
    float r = floor(base.r * 255.0 + 0.5);
    bool perPixel = r >= 128.0;
    southOnly = mod(r, 128.0) >= 64.0;
    baseY = mod(r, 64.0) * 256.0 + floor(base.g * 255.0 + 0.5);
    // Sonda sur: el suelo delante de la base.
    vec2 s = vec2(pix.x, max(pix.y, baseY + uBaseOffset - uCamInt.y));
    if (perPixel) {
      L = texture(uLight, (clamp(s, vec2(0.0), uLightSize - 1.0) + 0.5) / uLightSize).rgb;
    } else {
      // Objeto aislado: la luz de su punto de muestreo y de tres sondas más (oeste, este,
      // norte de la huella). Se toma la mayor: la huella proyecta sombra sobre el suelo,
      // pero el objeto no se sombrea a sí mismo cuando la luz le llega de lado o de atrás.
      float bx = floor(base.b * 255.0 + 0.5);
      float sx = pix.x + mod(bx - mod(world.x, 256.0) + 128.0, 256.0) - 128.0;
      float by = baseY - uCamInt.y;
      float o = uBaseOffset;
      vec2 p0 = vec2(sx, by + o);
      vec2 p1 = vec2(sx - uProbe - o, by - uProbe);
      vec2 p2 = vec2(sx + uProbe + o, by - uProbe);
      vec2 p3 = vec2(sx, by - 2.0 * uProbe - o);
      vec2 hi = uLightSize - 1.0;
      L = texture(uLight, (clamp(p0, vec2(0.0), hi) + 0.5) / uLightSize).rgb;
      if (!southOnly)
        L = max(max(L, texture(uLight, (clamp(p1, vec2(0.0), hi) + 0.5) / uLightSize).rgb),
                max(texture(uLight, (clamp(p2, vec2(0.0), hi) + 0.5) / uLightSize).rgb,
                    texture(uLight, (clamp(p3, vec2(0.0), hi) + 0.5) / uLightSize).rgb));
    }
  } else {
    L = texture(uLight, vUV * uRtSize / uLightSize).rgb;
  }
  L *= uHeadroom;

  // Daniel no se ilumina con su propio halo ni con su cono (son luz que él emite): se resta
  // lo que aportan en su punto de muestreo. Se lee como silueta oscura sobre el suelo claro.
  bool isDaniel = tall && southOnly && abs(baseY - uPlayerBase.x) < 0.5 && world.x >= uPlayerBox.x && world.y >= uPlayerBox.y &&
                  world.x < uPlayerBox.z && world.y < uPlayerBox.w;
  if (isDaniel) L = max(L - uSelfLight, 0.0);

  // Bandas: cuantiza la luz que SUPERA al ambiente (el ambiente queda liso, sin trama) en
  // espacio gamma, con tramado Bayer 4×4 anclado al mundo en el punto de muestreo.
  vec3 extra = max(L - uAmbient, 0.0);
  float lum = dot(extra, LUMA);
  if (uBandCount > 0.5 && lum > 1e-5) {
    float g = pow(min(lum, uHeadroom) / uHeadroom, uBandGamma);
    float b = mix(0.5, bayer4(world), uDither);
    float q = clamp(floor(g * uBandCount + b) / uBandCount, 0.0, 1.0);
    float lq = pow(q, 1.0 / uBandGamma) * uHeadroom;
    L = min(L, uAmbient) + extra * (lq / lum);
  }

  // Suelo de legibilidad: ambiente mínimo y balizas (suelo bajo Daniel, interactuable,
  // salida). La silueta de Daniel tiene su propio mínimo (más bajo que el suelo que pisa).
  vec3 floorL = uAmbientTint * uAmbientMin;
  if (isDaniel) {
    floorL = max(floorL, vec3(uPlayerBase.y));
  } else {
    vec4 beacons[4] = vec4[4](uBeacon0, uBeacon1, uBeacon2, uBeacon3);
    for (int i = 0; i < 4; i++) {
      vec4 bc = beacons[i];
      if (bc.z <= 0.0) continue;
      float d = length(world + 0.5 - bc.xy);
      float k = 1.0 - smoothstep(bc.z * 0.6, bc.z, d);
      floorL = max(floorL, vec3(bc.w * k));
    }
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
