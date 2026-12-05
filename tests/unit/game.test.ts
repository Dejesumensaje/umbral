import { expect, it } from "vitest";
import { clamp, GAME_TITLE } from "../../src/Game/index.ts";

it("núcleo puro", () => {
  expect(GAME_TITLE).toBe("Umbral");
  expect(clamp(5, 0, 3)).toBe(3);
});
