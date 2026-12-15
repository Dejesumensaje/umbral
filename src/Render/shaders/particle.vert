#version 300 es
precision highp float;
// Partículas: quads en px enteros del RT. aLocal = px relativos al origen de la forma.
in vec2 aPosition;
in vec2 aLocal;
in vec4 aTint;
in vec4 aParam;
in vec2 aLightP;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
out vec2 vRt;
out vec2 vLocal;
out vec4 vTint;
out vec4 vParam;
out vec2 vLightP;
void main() {
  vRt = aPosition;
  vLocal = aLocal;
  vTint = aTint;
  vParam = aParam;
  vLightP = aLightP;
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}
