// Datos de partículas y niebla (content/balance/particulas.json, content/atmosphere/efectos.json)
// con sus tipos. El núcleo (src/Game/Systems/particles.ts) los recibe ya cargados.
import efectosJson from "../../content/atmosphere/efectos.json";
import particulasJson from "../../content/balance/particulas.json";
import type { ParticulasConfig, PreajusteDef } from "../Game/Systems/particles.ts";

export interface ParticulasRenderConfig {
  pasosAlfa: number;
  bandasLuz: number;
  claroJugador: { offsetYPx: number; radioXPx: number; radioYPx: number };
  claroMarca: { radioXPx: number; radioYPx: number };
}

export const PARTICULAS_CFG = particulasJson as unknown as ParticulasConfig & { render: ParticulasRenderConfig };

export const PREAJUSTES = efectosJson.preajustes as unknown as PreajusteDef[];

/**
 * Preajuste del piso para las salas del juego: sólo los emisores de zona `vista` y la
 * niebla. Los de zona `mundo` son fuentes de la escena de prueba (particulas.html) hasta
 * que las salas declaren las suyas (fuga, fuego, charcos, televisor).
 */
export function preajusteDeSala(piso: number): PreajusteDef {
  const p = preajusteDePiso(piso);
  return { ...p, emisores: p.emisores.filter((e) => e.zona.espacio === "vista") };
}

export function preajusteDePiso(piso: number): PreajusteDef {
  const p = PREAJUSTES.find((x) => x.piso === piso);
  if (!p) throw new Error(`efectos.json: no hay preajuste para el piso ${piso}`);
  return p;
}
