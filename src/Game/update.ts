import type { GameState } from './Domain/GameState';

/**
 * Comandos de dominio que emiten teclado y tacto por igual (harness §6).
 * Aún no hay ninguno: `Move`, `Pause`… entran con R-02.
 */
export type Command = never;

/** Paso puro del núcleo: `update(state, commands, dt) => state`. No muta la entrada. */
export function update(state: GameState, commands: readonly Command[], dt: number): GameState {
  if (!Number.isFinite(dt) || dt < 0) {
    throw new RangeError(`update: dt debe ser un número finito >= 0 (es ${dt})`);
  }
  void commands;
  return { tick: state.tick + 1, time: state.time + dt };
}
