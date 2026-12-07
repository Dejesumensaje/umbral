// Ronda 3, ES-7: la cara de `columna` pasa a tener N5 como color dominante (volumen, tapa y contornos de la ronda 2 intactos).
// Parte de la columna de la ronda 2 (dibujada por r2-kit-props.mjs) y recolorea sólo las filas de la cara (26-62), con ids de paleta:
//   C1 (base) -> N5,  N5 (banda en sombra, junta, desgaste) -> N4,  N4 (vuelo de la tapa, zócalo) -> N3.  N6 (arista a la luz) y N0 (contorno) no cambian.
// Uso (desde un árbol con node_modules): KIT=<kit> node assets/source/tools/r3-columna.mjs --src <columna-ronda-2.png> --out <columna.png>
import { leer } from './r2-lib.mjs';
const arg = (k) => process.argv[process.argv.indexOf(k) + 1];
const l = await leer(arg('--src'));
if (l.w !== 32 || l.h !== 64) throw new Error('se esperaba la columna de 32×64');
const MAPA = { C1: 'N5', N5: 'N4', N4: 'N3' };
for (let y = 26; y < 64; y++) for (let x = 0; x < 32; x++) { const v = l.get(x, y); if (v && MAPA[v]) l.set(x, y, MAPA[v]); }
await l.guardar(arg('--out'));
console.log(JSON.stringify(l.cuenta()));
