// Fixture de AC-07: archivo limpio. Comentarios y cadenas con window, document o 'pixi.js' no cuentan,
// ni una propiedad llamada document.
const nota = { document: 'window' };

export function helper(): number {
  return nota.document.length;
}
