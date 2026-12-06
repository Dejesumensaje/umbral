#version 300 es
precision highp float;
// Composición (pasada 3): albedo × luz. Los objetos altos (caras de muro norte, props,
// Daniel) leen la luz del suelo delante de su base (capa de bases), así una cara vertical
// recibe toda la luz que llega a su pie y un sprite no se sombrea a sí mismo.
// Después: suelo de legibilidad, bandas Bayer ancladas al mundo, gradación y grano. La
// viñeta va en su propia pasada (vignette.frag), después de niebla y partículas.
// uSimple (calidad baja): una sola lectura de luz por objeto alto (sin oclusión no hay
// sombras propias que evitar); el tramado y el grano llegan a cero por sus uniformes.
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
uniform float uHighSaturation;
uniform vec3 uHighlightCap;
uniform float uGradeHighLuma;
uniform float uGrainAmount;
uniform float uGrainSeed;
uniform float uHeadroom;
uniform float uFlat;
uniform float uSimple;
uniform vec4 uBeaconInner;
uniform vec4 uBeaconExp;
uniform vec3 uBeaconColor;
uniform vec4 uContact;
// Línea de contacto clara (DL-101): x razón objetivo, y brillo simulado, z luminancia máxima,
// w luminancia del suelo desde la que separa más una línea N0 (por encima la línea es oscura).
uniform vec4 uLineLight;
// xy pies de Daniel (mundo), z radio con la línea plena, w ancho del borde tramado (px).
uniform vec4 uLineGate;
// Tono de la línea clara en lineal, normalizado a luminancia 1.
uniform vec3 uLineTint;
// Celdas de muro de la sala (R = 1): tapas laterales y sur, que no están en la capa de bases.
uniform sampler2D uWalls;
uniform vec3 uWallsInfo; // xy celdas de la sala, z tamaño de tile
// Viñeta (misma fórmula que vignette.frag, que multiplica después): la línea clara la
// compensa para quedar en su luminancia sobre la imagen final.
uniform vec3 uVignette;
uniform float uVignetteGain;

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

// ¿Obstáculo (objeto alto con huella sólida, bit 5 de R) en este píxel de la capa de bases?
bool obstacleAt(vec2 uv) {
  vec4 b = texture(uBase, uv);
  return b.a > 0.5 && mod(floor(b.r * 255.0 + 0.5), 64.0) >= 32.0;
}

// ¿Celda de muro en este punto del mundo? Fuera de la sala no cuenta (borde del encuadre).
bool wallAt(vec2 w) {
  vec2 c = floor(w / uWallsInfo.z);
  if (any(lessThan(c, vec2(0.0))) || any(greaterThanEqual(c, uWallsInfo.xy))) return false;
  return texture(uWalls, (c + 0.5) / uWallsInfo.xy).r > 0.5;
}

vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

// Luminancia mínima de luz que piden las balizas en este punto. Meseta hasta inner·radio;
// caída (1 − t)^exp hasta el radio, cuantizada en bandas con tramado si `bands`.
float beaconMin(vec2 world, bool bands) {
  float m = 0.0;
  vec4 beacons[4] = vec4[4](uBeacon0, uBeacon1, uBeacon2, uBeacon3);
  for (int i = 0; i < 4; i++) {
    vec4 bc = beacons[i];
    if (bc.z <= 0.0) continue;
    float d = length(world + 0.5 - bc.xy);
    float t = clamp((d - bc.z * uBeaconInner[i]) / max(bc.z * (1.0 - uBeaconInner[i]), 1e-3), 0.0, 1.0);
    float k = uBeaconExp[i] > 0.0 ? pow(1.0 - t, uBeaconExp[i]) : 1.0 - smoothstep(0.0, 1.0, t);
    if (bands && uBandCount > 0.5) k = clamp(floor(k * uBandCount + mix(0.5, bayer4(world), uDither)) / uBandCount, 0.0, 1.0);
    m = max(m, bc.w * k);
  }
  return m;
}

// Albedo × luz con tope de luces altas y gradación del piso (sin grano).
vec3 shade(vec3 albedo, vec3 L) {
  // Tope de luces altas antes de la gradación (ES-15): ningún canal de una superficie
  // iluminada pasa del de núcleo de lámpara (light.json › highlightCap). Se reduce el
  // color entero por el canal que más se excede, no canal a canal: así el ámbar no vira a
  // limón ni a blanco al saturar, y una luz fría no vira a verde al recortarle sólo el azul.
  vec3 c = albedo * L;
  vec3 over = c / uHighlightCap;
  c /= max(1.0, max(over.r, max(over.g, over.b)));

  // Gradación por piso. El tinte y la saturación de las luces altas van aparte de los de
  // la sombra: la identidad del piso vive en la penumbra y la luz de la lámpara sigue ámbar.
  float l = dot(c, LUMA);
  float hl = smoothstep(0.0, uGradeHighLuma, l);
  c *= mix(uShadowTint, uHighTint, hl);
  c = uLift + c * (uGain - uLift);
  return mix(vec3(dot(c, LUMA)), c, mix(uSaturation, uHighSaturation, hl));
}

void main() {
  vec2 pix = floor(vUV * uRtSize);
  vec2 world = pix + uCamInt;
  vec3 albedo = texture(uAlbedo, vUV).rgb;
  if (uFlat > 0.5) {
    finalColor = vec4(albedo, 1.0);
    return;
  }
  vec4 base = texture(uBase, vUV);
  bool tall = base.a > 0.5;

  // Línea de contacto (lectura de colisiones, DL-1): el píxel de suelo justo bajo la base
  // de un objeto alto (muro norte, prop) toma el color de contorno. Separa el obstáculo del
  // suelo por valor aunque el arte no traiga la línea. Daniel no la proyecta.
  bool contactDark = false;
  if (!tall && uContact.a > 0.0) {
    vec4 up = texture(uBase, vUV - vec2(0.0, 1.0 / uRtSize.y));
    if (up.a > 0.5 && mod(floor(up.r * 255.0 + 0.5), 128.0) < 64.0) {
      albedo = mix(albedo, uContact.rgb, uContact.a);
      contactDark = true;
    }
  }

  // Línea de contacto clara (DL-101): 1 px de suelo pegado a un obstáculo (muro o prop con
  // huella), por fuera del contorno oscuro: bajo la línea N0 de la base, o junto al contorno
  // del arte en los demás lados. Sólo cerca de Daniel (lectura a ≤ 3 tiles, uLineGate) y sólo
  // si el suelo iluminado no basta para que la línea oscura dé la razón objetivo. Su
  // luminancia se calcula al final, sobre el color ya graduado.
  bool lineLight = false;
  vec2 lineOut = vec2(0.0);
  if (!tall && !contactDark && uLineLight.x > 0.0 && !wallAt(world)) {
    float dg = length(world + 0.5 - uLineGate.xy);
    float gate = 1.0 - clamp((dg - uLineGate.z) / max(uLineGate.w, 1.0), 0.0, 1.0);
    if (gate > bayer4(world + 2.0)) {
      vec2 px1 = vec2(1.0 / uRtSize.x, 0.0);
      vec2 py1 = vec2(0.0, 1.0 / uRtSize.y);
      // Dirección hacia fuera del obstáculo (para leer el suelo de delante, no la junta).
      if (!obstacleAt(vUV - py1) && obstacleAt(vUV - 2.0 * py1) && texture(uBase, vUV - py1).a < 0.5) lineOut = vec2(0.0, 1.0);
      else if (obstacleAt(vUV - px1) || wallAt(world + vec2(-1.0, 0.0))) lineOut = vec2(1.0, 0.0);
      else if (obstacleAt(vUV + px1) || wallAt(world + vec2(1.0, 0.0))) lineOut = vec2(-1.0, 0.0);
      else if (obstacleAt(vUV + py1) || wallAt(world + vec2(0.0, 1.0))) lineOut = vec2(0.0, -1.0);
      else if (wallAt(world + vec2(0.0, -1.0))) lineOut = vec2(0.0, 1.0);
      lineLight = lineOut != vec2(0.0);
    }
  }

  // ¿Objeto alto? Entonces la luz se lee en su base (+ desplazamiento), no en el píxel.
  // Capa de bases (ver RoomView.encodeBase): alfa = objeto alto; G + 4 bits de R = Y de la
  // base; bit 7 de R = X por píxel; bit 6 = sólo sonda sur; bit 5 = obstáculo; B = X de
  // muestreo módulo 256.
  bool southOnly = false;
  float baseY = 0.0;
  vec3 L;
  if (tall) {
    float r = floor(base.r * 255.0 + 0.5);
    bool perPixel = r >= 128.0;
    southOnly = mod(r, 128.0) >= 64.0;
    baseY = mod(r, 16.0) * 256.0 + floor(base.g * 255.0 + 0.5);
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
      if (!southOnly && uSimple < 0.5)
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

  // Luz sin bandas ni tramado: la línea clara estima con ella el suelo medio de delante.
  vec3 Lraw = L;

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

  // Suelo de legibilidad. Ambiente mínimo: máximo por canal. Silueta de Daniel: su propio
  // mínimo. Balizas (luz de lectura alrededor de Daniel, interactuable, salida): garantizan
  // una LUMINANCIA mínima; sólo añaden lo que falta, en el color de baliza (neutro-frío), así
  // no lavan el ámbar del cono ni cuentan como foco cálido. El borde se cuantiza con el
  // mismo tramado que las bandas.
  L = max(L, uAmbientTint * uAmbientMin);
  if (isDaniel) {
    L = max(L, vec3(uPlayerBase.y));
  } else {
    L += uBeaconColor * max(beaconMin(world, true) - dot(L, LUMA), 0.0);
  }

  vec3 c = shade(albedo, L);

  // Grano en espacio de pantalla.
  c += (hash12(pix + uGrainSeed * 17.0) - 0.5) * uGrainAmount;

  // Línea clara: luminancia que da la razón objetivo frente a este mismo suelo con el brillo
  // simulado (WCAG: (b·t + 0,05) / (b·f + 0,05) = R), con tope.
  if (lineLight) {
    vec2 vv = (vUV - 0.5) * vec2(uRtSize.x / uRtSize.y, 1.0);
    float vig = max(1.0 - uVignette.z * smoothstep(uVignette.x, uVignette.y, length(vv) * uVignetteGain), 1e-3);
    // Suelo de delante: albedo medio a 3–5 px hacia fuera (evita juntas) con la luz de aquí
    // sin bandas ni tramado (si no, el tramado alternaría línea clara y oscura en un borde).
    vec2 st = lineOut / uRtSize;
    vec3 far = (texture(uAlbedo, vUV + 3.0 * st).rgb + texture(uAlbedo, vUV + 4.0 * st).rgb + texture(uAlbedo, vUV + 5.0 * st).rgb) / 3.0;
    vec3 Le = max(Lraw, uAmbientTint * uAmbientMin);
    Le += uBeaconColor * max(beaconMin(world, false) - dot(Le, LUMA), 0.0);
    float f = dot(toLinear(clamp(shade(far, Le) * vig, 0.0, 1.0)), LUMA);
    if (f < uLineLight.w) {
      float b = uLineLight.y;
      float t = min(uLineLight.z, (uLineLight.x * (b * f + 0.05) - 0.05) / b);
      if (t > f) c = min(toSrgb(clamp(uLineTint * t, 0.0, 1.0)) / vig, vec3(1.0));
    } else if (lineOut.y < 0.5 || lineOut.x != 0.0) {
      // Suelo claro (cono, lámparas): la línea pasa a ser oscura (N0 sin iluminar), así el
      // borde separa aunque el contorno del arte quede iluminado. Bajo la base ya está la N0.
      c = uContact.rgb;
    }
  }

  finalColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
