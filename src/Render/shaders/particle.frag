#version 300 es
precision highp float;
// Partículas (una llamada por capa). Formas: 0 punto, 1 trazo (DDA de 1 px), 2 onda (anillo
// achatado de 1 px), 3 mancha (disco con tramado Bayer anclado al mundo).
// Capa iluminada: muestrea la luz; se oculta bajo umbral (vLightP.x) y se tiñe con la luz
// cuantizada en bandas, con suelo vLightP.y. Capa emisiva: color plano.
// Alfa cuantizado en pasos; claros elípticos (Daniel y marcas) sin partículas.
in vec2 vRt;
in vec2 vLocal;
in vec4 vTint;
in vec4 vParam;
in vec2 vLightP;
out vec4 finalColor;
uniform sampler2D uLight;
uniform vec2 uRtSize;
uniform vec2 uLightSize;
uniform vec2 uCam;
uniform float uLit;
uniform float uHeadroom;
uniform float uAlphaSteps;
uniform float uLightBands;
uniform vec4 uClaro0;
uniform vec4 uClaro1;
uniform vec4 uClaro2;
uniform vec4 uClaro3;

const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float bayer4(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  int idx = i.x + i.y * 4;
  float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  return (m[idx] + 0.5) / 16.0;
}

bool inClaro(vec2 w, vec4 c) {
  if (c.z <= 0.0) return false;
  vec2 d = (w - c.xy) / c.zw;
  return dot(d, d) < 1.0;
}

void main() {
  vec2 pix = floor(vRt);
  vec2 world = pix + uCam;
  if (inClaro(world, uClaro0) || inClaro(world, uClaro1) || inClaro(world, uClaro2) || inClaro(world, uClaro3)) discard;

  int forma = int(vParam.x + 0.5);
  vec2 p = floor(vLocal);
  if (forma == 1) {
    vec2 e = vParam.yz;
    float n = max(abs(e.x), abs(e.y));
    if (n < 0.5) {
      if (p != vec2(0.0)) discard;
    } else if (abs(e.x) >= abs(e.y)) {
      float k = p.x * sign(e.x);
      if (k < 0.0 || k > n || floor(k * e.y / n + 0.5) != p.y) discard;
    } else {
      float k = p.y * sign(e.y);
      if (k < 0.0 || k > n || floor(k * e.x / n + 0.5) != p.x) discard;
    }
  } else if (forma == 2) {
    float r = vParam.y;
    float d = length(vec2(p.x, p.y / max(vParam.z, 0.1)));
    if (abs(d - r) > 0.5) discard;
  } else if (forma == 3) {
    float r = max(vParam.y, 0.5);
    float d = length(vec2(p.x, p.y / max(vParam.z, 0.1))) / (r + 0.5);
    float cover = clamp((1.0 - d) * 2.0, 0.0, 1.0);
    if (cover <= bayer4(world)) discard;
  }

  float a = floor(vTint.a * uAlphaSteps + 0.5) / uAlphaSteps;
  if (a <= 0.0) discard;
  vec3 rgb = vTint.rgb;
  if (uLit > 0.5) {
    vec3 L = texture(uLight, (pix + 0.5) / uLightSize).rgb * uHeadroom;
    float lum = dot(L, LUMA);
    if (lum < vLightP.x) discard;
    if (lum > 1e-5 && uLightBands > 0.5) {
      float q = ceil(lum * uLightBands) / uLightBands;
      L *= q / lum;
    }
    rgb *= max(L, vec3(vLightP.y));
  }
  finalColor = vec4(clamp(rgb, 0.0, 1.0) * a, a);
}
