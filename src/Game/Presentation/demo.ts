// Estado de la escena de muestra del render: tiempo, Daniel (guionizado o fijo), cámara
// y luces encendidas. update(state, commands, dt) => state, sin Pixi ni DOM.
import { cameraAt, cameraStep, type CameraParams, type CameraState, type Size } from "./camera.ts";
import { samplePath, type Facing, type PathSpec } from "./scriptedPath.ts";

export interface PlayerPose {
  x: number;
  y: number;
  facing: Facing;
  moving: boolean;
  distance: number;
}

export interface DemoState {
  t: number;
  player: PlayerPose;
  camera: CameraState;
  lampOn: boolean;
  halo: boolean;
  /** Luces de la sala apagadas a mano (id → false). Las ausentes están encendidas. */
  lightsOff: Readonly<Record<string, boolean>>;
  floorGrade: number;
  /** Si true, Daniel sigue el recorrido guionizado; si no, queda fijo. */
  followPath: boolean;
}

export type DemoCommand =
  | { type: "lamp.toggle" }
  | { type: "light.toggle"; id: string }
  | { type: "grade.next" }
  | { type: "path.toggle" };

export interface DemoContext {
  path: PathSpec;
  camera: CameraParams;
  view: Size;
  room: Size;
  floors: number;
}

export function initDemo(player: PlayerPose, ctx: DemoContext, followPath: boolean): DemoState {
  return {
    t: 0,
    player,
    camera: cameraAt(player.x, player.y, ctx.view, ctx.room),
    lampOn: false,
    halo: true,
    lightsOff: {},
    floorGrade: 1,
    followPath,
  };
}

export function stepDemo(s: DemoState, commands: readonly DemoCommand[], dt: number, ctx: DemoContext): DemoState {
  let next: DemoState = { ...s };
  for (const c of commands) {
    if (c.type === "lamp.toggle") next.lampOn = !next.lampOn;
    else if (c.type === "light.toggle") next.lightsOff = { ...next.lightsOff, [c.id]: !next.lightsOff[c.id] };
    else if (c.type === "grade.next") next.floorGrade = (next.floorGrade % ctx.floors) + 1;
    else if (c.type === "path.toggle") next.followPath = !next.followPath;
  }
  const t = s.t + dt;
  let player = s.player;
  if (next.followPath) {
    const p = samplePath(ctx.path, t);
    player = { x: p.x, y: p.y, facing: p.facing, moving: p.moving, distance: p.distance };
  } else {
    // Parado: la fase del ciclo vuelve a 0 (MV-5).
    player = { ...player, moving: false, distance: 0 };
  }
  next = { ...next, t, player, camera: cameraStep(s.camera, s.player, player, dt, ctx.camera, ctx.view, ctx.room) };
  return next;
}
