/**
 * Estado de la partida: explícito, inmutable y serializable (harness §7).
 * R-01 sólo fija la forma del núcleo; las entidades llegan con R-02 en adelante.
 */
export interface GameState {
  /** Número de actualizaciones aplicadas. */
  readonly tick: number;
  /** Tiempo de simulación acumulado, en segundos. */
  readonly time: number;
}

export function createInitialState(): GameState {
  return { tick: 0, time: 0 };
}
