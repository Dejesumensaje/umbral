// Intensidad que se dibuja para una luz de sala en un frame (AC-101). Pura: sin Pixi. La
// usa LightPass (las dos calidades) y la prueban los tests: une el ajuste `Reducir
// parpadeo`, el veto (transiciones e inputs críticos, GDD §4.4) y el interruptor de la luz.
import type { LightDef } from "../Game/Content/room.ts";
import { vetoedFlickerIntensity, type FlickerParams, type FlickerVeto } from "../Game/Systems/flicker.ts";

export interface LightIntensityFrame {
  timeS: number;
  lightsOff: Readonly<Record<string, boolean>>;
  settings: { reduceFlicker: boolean };
  flickerVeto: Readonly<FlickerVeto>;
}

export function roomLightIntensity(def: Pick<LightDef, "id" | "kind" | "intensity" | "flickerSeed">, frame: LightIntensityFrame, flicker: FlickerParams): number {
  if (frame.lightsOff[def.id]) return 0;
  if (def.kind !== "emergency") return def.intensity;
  return def.intensity * vetoedFlickerIntensity(frame.timeS, def.flickerSeed ?? 0, flicker, frame.settings.reduceFlicker, frame.flickerVeto);
}
