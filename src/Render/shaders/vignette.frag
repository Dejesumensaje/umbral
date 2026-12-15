#version 300 es
precision highp float;
// Viñeta con oscurecimiento limitado (x = interior, y = exterior, z = máximo). Se dibuja con
// mezcla multiplicativa sobre sceneRT, después de niebla y partículas y antes de la capa
// emisiva (marcas y señal de salida no se oscurecen).
in vec2 vUV;
out vec4 finalColor;
uniform vec2 uRtSize;
uniform vec3 uVignette;
uniform float uAspectGain;
void main() {
  vec2 v = (vUV - 0.5) * vec2(uRtSize.x / uRtSize.y, 1.0);
  float k = 1.0 - uVignette.z * smoothstep(uVignette.x, uVignette.y, length(v) * uAspectGain);
  finalColor = vec4(vec3(k), 1.0);
}
