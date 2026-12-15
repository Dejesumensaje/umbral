import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../src/Game/Domain/GameState';
import { clamp, GAME_TITLE } from '../../src/Game/index.ts';
import { update } from '../../src/Game/update';

describe('núcleo puro: update(state, commands, dt)', () => {
  it('avanza un tick y acumula dt sin mutar el estado de entrada', () => {
    const initial = createInitialState();
    const next = update(initial, [], 0.5);
    expect(next).toEqual({ tick: 1, time: 0.5 });
    expect(initial).toEqual({ tick: 0, time: 0 });
    expect(next).not.toBe(initial);
  });

  it('es determinista: misma entrada, misma salida', () => {
    const run = () => [0.1, 0.2, 0.3].reduce((s, dt) => update(s, [], dt), createInitialState());
    expect(run()).toEqual(run());
  });

  it('rechaza un dt negativo o no finito', () => {
    expect(() => update(createInitialState(), [], -1)).toThrow(RangeError);
    expect(() => update(createInitialState(), [], Number.NaN)).toThrow(RangeError);
  });
});

describe('núcleo puro: utilidades de R-03', () => {
  it('título y clamp', () => {
    expect(GAME_TITLE).toBe('Umbral');
    expect(clamp(5, 0, 3)).toBe(3);
  });
});
