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
// Hombro de luces altas (ES-202): x rodilla, y ancho (0 = sin hombro).
uniform vec2 uShoulder;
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
// Canto de contacto (DL-101, ES-201/DL-201): x razón objetivo, y brillo simulado, z luminancia
// máxima, w suelo en que canto y contorno N0 separan igual (decide las esquinas de escalón).
uniform vec4 uLineLight;
// xy pies de Daniel (mundo), z radio con el canto pleno, w ancho del borde tramado (px).
uniform vec4 uLineGate;
// x luminancia máxima de un píxel de contorno del arte (N0, X-negro); y píxeles hacia dentro
// en los que se busca el tono claro del material; z 1 = sólo los lados que miran a Daniel;
// w saturación del tono del material en el canto (0 = neutro, 1 = la del albedo).
uniform vec4 uCanto;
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

// ¿Celda de muro en este punto del mundo? Fuera de la sala no cuenta (borde del encuadre).
bool wallAt(vec2 w) {
  vec2 c = floor(w / uWallsInfo.z);
  if (any(lessThan(c, vec2(0.0))) || any(greaterThanEqual(c, uWallsInfo.xy))) return false;
  return texture(uWalls, (c + 0.5) / uWallsInfo.xy).r > 0.5;
}

// ¿Sólido en el píxel `o` (px de pantalla) respecto a `uv`/`w`? Obstáculo (objeto alto con huella
// sólida, bit 5 de R en la capa de bases), o celda de muro sin objeto alto encima (tapas
// laterales y sur).
bool solidAt(vec2 uv, vec2 w, vec2 o) {
  vec4 b = texture(uBase, uv + o / uRtSize);
  if (b.a > 0.5) return mod(floor(b.r * 255.0 + 0.5), 64.0) >= 32.0;
  return wallAt(w + o);
}

// ¿Suelo (ni objeto alto ni muro) en el píxel `o`?
bool floorAt(vec2 uv, vec2 w, vec2 o) {
  return texture(uBase, uv + o / uRtSize).a < 0.5 && !wallAt(w + o);
}

// ¿Línea N0 de contacto bajo la base en el píxel `o`? (suelo con un objeto alto, no Daniel, encima)
bool contactDarkAt(vec2 uv, vec2 w, vec2 o) {
  if (uContact.a <= 0.0 || !floorAt(uv, w, o)) return false;
  vec4 up = texture(uBase, uv + (o - vec2(0.0, 1.0)) / uRtSize);
  return up.a > 0.5 && mod(floor(up.r * 255.0 + 0.5), 128.0) < 64.0;
}

vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
vec3 toSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

// ¿Contorno del arte (N0, X-negro) en el píxel `o`? Por la luminancia de su albedo.
bool contourAt(vec2 uv, vec2 o) {
  return dot(toLinear(texture(uAlbedo, uv + o / uRtSize).rgb), LUMA) <= uCanto.x;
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

// Bandas: cuantiza la luz que SUPERA al ambiente (el ambiente queda liso, sin trama) en
// espacio gamma, con tramado Bayer 4×4 anclado al mundo en el punto de muestreo.
vec3 bandLight(vec3 L, vec2 world) {
  vec3 extra = max(L - uAmbient, 0.0);
  float lum = dot(extra, LUMA);
  if (uBandCount > 0.5 && lum > 1e-5) {
    float g = pow(min(lum, uHeadroom) / uHeadroom, uBandGamma);
    float b = mix(0.5, bayer4(world), uDither);
    float q = clamp(floor(g * uBandCount + b) / uBandCount, 0.0, 1.0);
    float lq = pow(q, 1.0 / uBandGamma) * uHeadroom;
    L = min(L, uAmbient) + extra * (lq / lum);
  }
  return L;
}

// Albedo × luz con tope de luces altas y gradación del piso (sin grano).
vec3 shade(vec3 albedo, vec3 L) {
  // Tope de luces altas antes de la gradación (ES-15): ningún canal de una superficie
  // iluminada pasa del de núcleo de lámpara (light.json › highlightCap). Se reduce el
  // color entero por el canal que más se excede, no canal a canal: así el ámbar no vira a
  // limón ni a blanco al saturar, y una luz fría no vira a verde al recortarle sólo el azul.
  vec3 c = albedo * L;
  // Hombro suave por canal (ES-202): por encima de la rodilla cada canal se comprime hacia
  // rodilla + ancho en vez de llegar al tope; los albedos claros bajo el cono conservan su
  // diferencia (si no, todos acaban en el mismo color del tope y el material se borra).
  if (uShoulder.y > 0.0) {
    vec3 sh = uShoulder.x + uShoulder.y * (1.0 - exp(-(c - uShoulder.x) / uShoulder.y));
    c = mix(c, sh, step(uShoulder.x, c));
  }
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

// Luminancia final estimada del suelo de delante en el lado n, cuyo primer píxel de suelo está
// en `F` (px respecto a este): albedo medio a 3–5 px de F (evita juntas), con la luz de F sin
// bandas ni tramado y el mismo suelo de legibilidad, gradación y viñeta.
float floorAhead(vec2 uv, vec2 p, vec2 w, vec2 F, vec2 n, float vig) {
  vec2 st = n / uRtSize;
  vec2 uvF = uv + F / uRtSize;
  vec3 far = (texture(uAlbedo, uvF + 3.0 * st).rgb + texture(uAlbedo, uvF + 4.0 * st).rgb + texture(uAlbedo, uvF + 5.0 * st).rgb) / 3.0;
  vec3 Le = texture(uLight, (p + F + 0.5) / uLightSize).rgb * uHeadroom;
  Le = max(Le, uAmbientTint * uAmbientMin);
  Le += uBeaconColor * max(beaconMin(w + F, false) - dot(Le, LUMA), 0.0);
  return dot(toLinear(clamp(shade(far, Le) * vig, 0.0, 1.0)), LUMA);
}

// Luminancia final (sin grano) del píxel de suelo en `o` (px respecto a este), con las mismas
// bandas, suelo de legibilidad, gradación y viñeta que main: la usan las esquinas de escalón.
float floorFinal(vec2 uv, vec2 p, vec2 w, vec2 o, float vig) {
  vec3 L = texture(uLight, (p + o + 0.5) / uLightSize).rgb * uHeadroom;
  L = bandLight(L, w + o);
  L = max(L, uAmbientTint * uAmbientMin);
  L += uBeaconColor * max(beaconMin(w + o, true) - dot(L, LUMA), 0.0);
  return dot(toLinear(clamp(shade(texture(uAlbedo, uv + o / uRtSize).rgb, L) * vig, 0.0, 1.0)), LUMA);
}

// Suelo medio de la franja de 3–8 px delante del tramo recto de contorno (hasta 64 px a cada
// lado) al que pertenece este píxel en el lado n: la lectura de un lado se juzga por su franja
// de suelo, no por el suelo de un solo píxel.
float runFloor(vec2 uv, vec2 p, vec2 w, vec2 n, float vig) {
  vec2 tg = vec2(n.y, n.x);
  float sum = 0.0;
  float cnt = 0.0;
  for (int sd = 0; sd < 2; sd++) {
    float sg = sd == 0 ? 1.0 : -1.0;
    for (int i = sd; i <= 64; i++) {
      vec2 o = tg * (float(i) * sg);
      if (i > 0 && !(solidAt(uv, w, o) && floorAt(uv, w, o + n) && !(n.y > 0.5 && contactDarkAt(uv, w, o + n)))) break;
      // Franja a 3, 5 y 7 px (muestreo de la de 3–8 px).
      for (int j = 3; j <= 7; j += 2) {
        vec2 q = o + n * float(j);
        if (!floorAt(uv, w, q)) break;
        sum += floorFinal(uv, p, w, q, vig);
        cnt += 1.0;
      }
    }
  }
  return cnt > 0.0 ? sum / cnt : 1.0;
}

// ¿Canto en el lado n (hacia fuera) de un píxel sólido que no es borde? k = distancia al
// primer píxel de suelo. El canto va siempre a 1 px por dentro del contorno exterior, así forma
// una fila continua en cada lado: o el contorno es la línea N0 bajo la base (sólo hacia el sur,
// k = 1) y el canto es la última fila del objeto, o el contorno es el píxel de borde y el canto
// el siguiente (k = 2).
bool cantoSide(vec2 uv, vec2 w, vec2 n, out float k) {
  k = 0.0;
  if (floorAt(uv, w, n)) {
    k = 1.0;
    return n.y > 0.5 && contactDarkAt(uv, w, n);
  }
  k = 2.0;
  return solidAt(uv, w, n) && floorAt(uv, w, 2.0 * n) && !(n.y > 0.5 && contactDarkAt(uv, w, 2.0 * n));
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

  // Canto de contacto (DL-101; ES-201/DL-201, ronda 3). La lectura de un obstáculo cercano
  // sale de su propio borde y nunca del suelo. En cada lado con suelo delante: el contorno
  // exterior (el píxel de borde del objeto, o la línea N0 bajo la base) pasa a N0 sin iluminar,
  // y el píxel justo por dentro se aclara en el tono de su material (luz de canto). El suelo no
  // se aclara nunca. Sólo cerca de Daniel (lectura a ≤ 3 tiles, uLineGate) y, con uCanto.z,
  // sólo en los lados que miran a sus pies. La luminancia del canto se calcula al final.
  // 0 nada; 1 canto; 2 contorno (→ N0 sin iluminar); 3 esquina de escalón (se decide al final).
  int canto = 0;
  vec2 cantoN[4] = vec2[4](vec2(0.0), vec2(0.0), vec2(0.0), vec2(0.0));
  float cantoK[4] = float[4](0.0, 0.0, 0.0, 0.0);
  vec2 edgeN[4] = vec2[4](vec2(0.0), vec2(0.0), vec2(0.0), vec2(0.0));
  if (uLineLight.x > 0.0 && (contactDark || solidAt(vUV, world, vec2(0.0)))) {
    vec2 toD = uLineGate.xy - (world + 0.5);
    float gate = 1.0 - clamp((length(toD) - uLineGate.z) / max(uLineGate.w, 1.0), 0.0, 1.0);
    if (gate > bayer4(world + 2.0)) {
      vec2 dirs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
      if (contactDark) {
        // Línea N0 bajo la base: contorno del lado sur del objeto de encima.
        if (uCanto.z < 0.5 || toD.y > 0.0) canto = 2;
      } else {
        // Píxel de borde (suelo delante que no es la línea bajo la base): es contorno. Si además
        // queda a 1 px por dentro del contorno de otro lado (esquina de un escalón de la silueta),
        // es candidato a canto: así la fila del canto no se corta en cada escalón.
        bool edge = false;
        bool edgeFacing = false;
        bool side = false;
        for (int i = 0; i < 4; i++) {
          bool facing = uCanto.z < 0.5 || dot(dirs[i], toD) > 0.0;
          // La línea N0 bajo la base sólo hace de contorno hacia el sur.
          if (floorAt(vUV, world, dirs[i]) && !(dirs[i].y > 0.5 && contactDarkAt(vUV, world, dirs[i]))) {
            edge = true;
            edgeN[i] = dirs[i];
            if (facing) edgeFacing = true;
            continue;
          }
          float k;
          if (facing && cantoSide(vUV, world, dirs[i], k)) {
            side = true;
            cantoN[i] = dirs[i];
            cantoK[i] = k;
          }
        }
        if (side) canto = edge ? 3 : 1;
        else if (edgeFacing) canto = 2;
      }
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

  L = bandLight(L, world);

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

  vec2 vv = (vUV - 0.5) * vec2(uRtSize.x / uRtSize.y, 1.0);
  float vig = max(1.0 - uVignette.z * smoothstep(uVignette.x, uVignette.y, length(vv) * uVignetteGain), 1e-3);
  if (canto == 3) {
    // Esquina de escalón: canto sólo si el lado del que es borde tiene la franja de suelo oscura
    // (ahí el contorno N0 no separa y la lectura la da la fila del canto); si no, contorno N0,
    // porque un píxel claro en la fila del contorno le quita más separación de la que da al
    // canto. La franja se mide a lo largo de su tramo recto de contorno.
    float fe = 0.0;
    for (int i = 0; i < 4; i++) {
      if (edgeN[i] != vec2(0.0)) fe = max(fe, runFloor(vUV, pix, world, edgeN[i], vig));
    }
    canto = fe < uLineLight.w ? 1 : 2;
  }
  if (canto == 2) {
    // Contorno exterior: N0 sin iluminar (separa el canto del suelo con la misma luminancia en
    // cualquier luz; el del arte, iluminado por el cono, se aclaraba).
    c = uContact.rgb;
  } else if (canto == 1) {
    // Luminancia del canto: la que da la razón objetivo frente al suelo de delante con el brillo
    // simulado (WCAG: (b·t + 0,05) / (b·f + 0,05) = R), con tope. No se apaga sobre suelo claro
    // (cono, lámparas): ahí separa el contorno N0, y el canto sigue siendo luz del objeto; como
    // los dos están siempre, no hay umbral que el tramado de la luz pueda hacer alternar.
    float t = 0.0;
    vec2 inward = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      vec2 n = cantoN[i];
      if (n == vec2(0.0)) continue;
      if (inward == vec2(0.0)) inward = -n;
      float f = floorAhead(vUV, pix, world, n * cantoK[i], n, vig);
      float b = uLineLight.y;
      t = max(t, min(uLineLight.z, (uLineLight.x * (b * f + 0.05) - 0.05) / b));
    }
    if (t > 0.0) {
      // Tono del material: el albedo más claro (sin contorno) de este píxel y de los uCanto.y
      // siguientes hacia dentro. Se conserva su tono (con la saturación uCanto.w, como la luz que
      // aclara un canto) y se lleva a la luminancia t; si un canal pasa de 1, se reduce entero.
      vec3 mat = vec3(0.0);
      float ml = -1.0;
      for (int j = 0; j <= 8; j++) {
        if (float(j) > uCanto.y) break;
        vec2 o = inward * float(j);
        if (!solidAt(vUV, world, o)) break;
        if (contourAt(vUV, o)) continue;
        vec3 a = texture(uAlbedo, vUV + o / uRtSize).rgb;
        float al = dot(toLinear(a), LUMA);
        if (al > ml) {
          mat = a;
          ml = al;
        }
      }
      vec3 tl = toLinear(mat);
      float tlum = dot(tl, LUMA);
      vec3 tint = ml >= 0.0 && tlum > 1e-5 ? tl / tlum : vec3(1.0);
      vec3 lin = mix(vec3(1.0), tint, uCanto.w) * t;
      lin /= max(1.0, max(lin.r, max(lin.g, lin.b)));
      // El tope vale también en gris (Rec. 601): un tono saturado se ve más claro en gris que su
      // luminancia, y en gris el canto no debe acercarse al anillo de selección.
      float gy = toLinear(vec3(dot(toSrgb(lin), vec3(0.299, 0.587, 0.114)))).r;
      lin *= min(1.0, uLineLight.z / max(gy, 1e-5));
      float cur = dot(toLinear(clamp(c * vig, 0.0, 1.0)), LUMA);
      if (dot(lin, LUMA) > cur) c = min(toSrgb(lin) / vig, vec3(1.0));
    }
  }

  finalColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}
