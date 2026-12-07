// Cámara de presentación: sigue al jugador con un retraso suavizado y entero,
// limitada a la sala. Pura: sin Pixi ni DOM.
//
// cam = jugador + round(retraso). Un seguimiento exponencial sin redondear deja un
// retraso fraccionario que hace temblar 1 px a Daniel; redondeando el retraso, Daniel
// y la cámara comparten la misma fracción. La fracción del total se aplica en la
// pasada de presentación (render-notas-tecnicas §3).

export interface CameraParams {
  /** Constante de decaimiento del retraso (1/s). Mayor = sigue antes. */
  followRatePerS: number;
  /** Retraso máximo por eje (px lógicos). */
  maxLagPx: number;
}

export interface CameraState {
  /** Centro de la cámara (px de mundo). */
  x: number;
  y: number;
  /** Retraso sin redondear respecto al objetivo. */
  lagX: number;
  lagY: number;
}

export interface Size {
  width: number;
  height: number;
}

export function cameraAt(targetX: number, targetY: number, view: Size, room: Size): CameraState {
  return { x: clampAxis(targetX, view.width, room.width), y: clampAxis(targetY, view.height, room.height), lagX: 0, lagY: 0 };
}

function clampAxis(center: number, view: number, room: number): number {
  if (room <= view) return room / 2;
  return Math.min(room - view / 2, Math.max(view / 2, center));
}

/** El retraso bruto (retraso anterior menos lo que avanzó el objetivo) decae exponencialmente. */
function decayLag(rawLag: number, k: number, maxLag: number): number {
  return Math.max(-maxLag, Math.min(maxLag, rawLag * k));
}

/**
 * Avanza la cámara un paso. `prevTarget` y `target` son la posición del jugador en el
 * paso anterior y en el actual.
 */
export function cameraStep(
  s: CameraState,
  prevTarget: { x: number; y: number },
  target: { x: number; y: number },
  dt: number,
  p: CameraParams,
  view: Size,
  room: Size,
): CameraState {
  const k = Math.exp(-p.followRatePerS * dt);
  const lagX = decayLag(s.lagX - (target.x - prevTarget.x), k, p.maxLagPx);
  const lagY = decayLag(s.lagY - (target.y - prevTarget.y), k, p.maxLagPx);
  return {
    x: clampAxis(target.x + Math.round(lagX), view.width, room.width),
    y: clampAxis(target.y + Math.round(lagY), view.height, room.height),
    lagX,
    lagY,
  };
}

export interface CameraSplit {
  /** Esquina superior izquierda entera del encuadre (px de mundo). */
  intX: number;
  intY: number;
  /** Fracción en [-0.5, 0.5) que aplica la pasada de presentación. */
  fracX: number;
  fracY: number;
}

/** Divide la esquina superior izquierda en parte entera y fracción (camInt = floor(cam + 0.5)). */
export function splitCamera(s: CameraState, view: Size): CameraSplit {
  const left = s.x - view.width / 2;
  const top = s.y - view.height / 2;
  const intX = Math.floor(left + 0.5);
  const intY = Math.floor(top + 0.5);
  return { intX, intY, fracX: left - intX, fracY: top - intY };
}

/** Interpola dos estados de cámara (para el render entre pasos fijos). */
export function lerpCamera(a: CameraState, b: CameraState, alpha: number): CameraState {
  return {
    x: a.x + (b.x - a.x) * alpha,
    y: a.y + (b.y - a.y) * alpha,
    lagX: b.lagX,
    lagY: b.lagY,
  };
}
