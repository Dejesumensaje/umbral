#version 300 es
precision highp float;
// Luz puntual o cono sobre su polígono de visibilidad. Se suma (blend add) al lightRT.
in vec2 vWorld;
out vec4 finalColor;
uniform vec2 uCenter;
uniform float uRadius;
uniform vec3 uLightColor;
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
  float dist = length(d);
  float f = pow(clamp(1.0 - dist / uRadius, 0.0, 1.0), uFalloffExp);
  if (uCone > 0.5) {
    float c = dot(d / max(dist, 1e-3), uDir);
    f *= smoothstep(uCosOuter, uCosInner, c) * smoothstep(0.0, uNearFade, dist);
  }
  finalColor = vec4(uLightColor * (uIntensity * f / uHeadroom), 1.0);
}
