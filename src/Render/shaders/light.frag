#version 300 es
precision highp float;
// Luz puntual o cono sobre su polígono de visibilidad. Se suma (blend add) al lightRT.
// El charco se aplasta en vertical (vista ¾) y vira de color hacia el borde.
in vec2 vWorld;
out vec4 finalColor;
uniform vec2 uCenter;
uniform float uRadius;
uniform vec3 uLightColor;
uniform vec3 uOuterColor;
uniform float uSquashY;
uniform float uIntensity;
uniform float uFalloffExp;
uniform vec2 uDir;
uniform float uCosInner;
uniform float uCosOuter;
uniform float uCone;
uniform float uHeadroom;
uniform float uNearFade;
void main() {
  vec2 d = vWorld - uCenter;
  float dist = length(vec2(d.x, d.y / uSquashY));
  float r = clamp(1.0 - dist / uRadius, 0.0, 1.0);
  float f = pow(r, uFalloffExp);
  vec3 col = mix(uOuterColor, uLightColor, r);
  if (uCone > 0.5) {
    float c = dot(d / max(length(d), 1e-3), uDir);
    f *= smoothstep(uCosOuter, uCosInner, c) * smoothstep(0.0, uNearFade, length(d));
  }
  finalColor = vec4(col * (uIntensity * f / uHeadroom), 1.0);
}
