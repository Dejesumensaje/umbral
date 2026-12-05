#version 300 es
precision highp float;
// Presentación (pasada 5): sharp-bilinear de sceneRT (muestreo lineal) con la fracción de cámara.
// Dentro de cada texel se muestrea su centro; sólo en una franja de 1/uScale junto al borde
// se interpola con el vecino. Con uScale entero y fracción 0 equivale a nearest.
in vec2 vUV;
out vec4 finalColor;
uniform sampler2D uScene;
uniform vec2 uViewSize;
uniform vec2 uSrcSize;
uniform vec2 uFrac;
uniform float uMargin;
uniform float uScale;
uniform float uNearest;
void main() {
  vec2 px = vUV * uViewSize + uMargin + uFrac;
  vec2 fl = floor(px);
  // Calidad baja: escala entera, centro del texel (equivale a vecino más cercano).
  if (uNearest > 0.5) {
    finalColor = vec4(texture(uScene, (fl + 0.5) / uSrcSize).rgb, 1.0);
    return;
  }
  vec2 s = px - fl - 0.5;
  float r = 0.5 - 0.5 / uScale;
  vec2 f = (s - clamp(s, -r, r)) * uScale + 0.5;
  finalColor = vec4(texture(uScene, (fl + f) / uSrcSize).rgb, 1.0);
}
