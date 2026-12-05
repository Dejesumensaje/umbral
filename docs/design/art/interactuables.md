# Arte: interactuables

> **Estado:** v0, ronda 1. **Dueño:** William (Visual).
> **Referencias fijadas que usa:** `assets/source/refs/interactuables/hoja.jpg`; para la tiza, `assets/source/refs/pisos/piso-2-pasillo.jpg`; para el contexto de uso, `assets/source/refs/arquitectura/lobby-albedo-plano.jpg`.
> **Base:** [visual-style.md](../visual-style.md) §3 (objetos), §4 (marcas emisivas), §6 (contraste reforzado), §7.3 (nunca sólo color), §8.3 (prompt). GDD §3, §4.2, §4.3.
> Defectos de la hoja (punto seguro isométrico, lámpara tipo farol): [LOCK.md](../../../assets/source/refs/LOCK.md), «No vale para».
> **Prompts:** `[glifo] Verbo`, enlazados al ID de acción (`action.interact`, `action.lamp`, `action.use`, `action.push`). Nunca se escribe la tecla.

## 1. Estados comunes

| Estado | Dibujo | Detalle |
|---|---|---|
| Reposo | El objeto, con luz plana y contorno `N0` de 1 px | Sin anillo; filo `N7` (que se vea con luz mínima) |
| Dentro de rango | Anillo `W4` de 1 px pegado al contorno | Sólo con contraste reforzado activado para los no seleccionados |
| Seleccionado | Anillo `W4` + `N0` (doble) + **corchetes en las 4 esquinas** | Emisivo, por encima de la luz; pulso lento (≥ 1,5 s) o fijo con `Reducir parpadeo` |
| Usado | Versión apagada del mismo sprite (ver tabla) | Sin anillo; no vuelve a ser seleccionable salvo que sea reutilizable |

- Un interactuable es **un único tamaño de contorno por celda**: el anillo rodea la celda visible del objeto, no la de colisión.
- Corchetes: 4 px de brazo en cada esquina, `W4`, con borde `N0`. Es la señal de forma; el color sólo refuerza.
- `W4` no se usa en ningún prop decorativo.

## 2. Objetos

| ID | Celda | Silueta | Reposo → usado | Notas |
|---|---|---|---|---|
| `key` | 16 × 16 | Aro y paleta con dientes | Sobre el suelo → desaparece | Latón `W2`/`W3`. Filo `N7` |
| `lamp` (recogible) | 16 × 16 | Linterna: cilindro con lente | En suelo → sin sprite | Cuerpo `N6`, lente `W3` (igual que la de Daniel) |
| `note` | 16 × 16 | Hoja rectangular con esquina doblada | Hoja → hoja en el suelo, plegada | `N8`/`N7`; líneas `N5` |
| `plank` (tabla) | 32 × 16 | Dos o tres listones inclinados | Suelo → colocada sobre el hueco (cubre 1 tile) | `W1`/`W2` |
| `extinguisher` | 16 × 32 | Cilindro con cuello y manguera | En pared → vacío en suelo | **Rojo:** ver preguntas |
| `radio` | 16 × 16 | Caja con antena y rejilla | Apagada → con luz de pantalla `W3` | Mensaje breve al usarla |
| `board` (tablón) | 48 × 32 | Marco `W1` con papeles | Entero → leído (papeles con esquina doblada) | En la cara del muro |
| `word_mark` (palabra en pared) | 32 × 16 | Letras de tiza o pintura sobre muro | Oculta → revelada por la lámpara → recogida | Visible **sólo en el cono**. No `R2` (VS-10). Sin anillo hasta estar revelada |
| `safe_point` | 32 × 32 | Marca en el suelo con un apliqué al lado | Apagado → encendido (la luz es la marca) | Dibujo en cenital, no isométrico. Pictograma y forma propias |
| `door` | 32 × 48 | Panel `W1`/`W2` con pomo | Cerrada → abierta (hueco) | Con bloqueo, pomo con marca de requisito |
| `stairs` / exit | 64 × 48 | Hueco enmarcado con peldaños | Cerrada (barras) → abierta | Señal `G2` encima |

- Las marcas de tiza del piso 2 son pista del suelo, no interactuables: no llevan anillo (visual-style §5.2).
- Los objetos recogibles son de 16 × 16 a 32 × 32 (visual-style §3).

## 3. Marca de salida

| Elemento | Dibujo |
|---|---|
| Señal | Placa de 32 × 16: carcasa `G1`, borde `N6`, pictograma `G2` |
| Salida habilitada | Pictograma de figura y **flecha** |
| Salida cerrada | Barras o candado en lugar de la flecha |
| Emisión | Por encima de la máscara de luz; no parpadea |

- Contraste `G2` sobre `N0` = 8,3:1 (visual-style §7.2).
- Con la salida cerrada la señal sigue visible: el jugador debe saber dónde está.

## 4. Cómo se distinguen de los props decorativos

| Rasgo | Interactuable | Decorativo |
|---|---|---|
| Filo `N7` de 1 px | Sí, siempre | No |
| Contorno `N0` | Sí | Sí |
| Corchetes y `W4` | Sólo seleccionado | Nunca |
| Altura | Sobresale del suelo o la pared con volumen propio | Plano contra pared o suelo |
| Marca de forma | Brillo o filo en la silueta (sin depender del color) | Sin filo |
| Prompt | Icono + verbo en la placa | Nada |

- Prioridad del seleccionado (GDD §4.2): salida/puerta requerida, objeto de misión, palabra, nota, decoración. Sólo hay una acción visible.
- Si dos objetos están en rango, sólo el primero lleva corchetes.

## Lista de comprobación para críticos

1. Cada interactuable tiene filo `N7` y contorno `N0`.
2. El seleccionado muestra anillo `W4` y corchetes, no sólo uno de los dos.
3. Ningún decorativo usa `W4` ni lleva anillo.
4. La salida habilitada se lee por la flecha; la cerrada, por barras o candado.
5. La marca de palabra no se ve fuera del cono de la lámpara.
6. Ningún prompt escribe una tecla; todos usan un ID de acción.
7. La lámpara recogible coincide con la lente de la de Daniel.
8. El punto seguro está dibujado en cenital y no en isométrico.
9. La tiza del piso 2 no lleva anillo.
10. El estado «usado» es distinto del de reposo sin depender del color.

## Preguntas abiertas

| ID | Pregunta |
|---|---|
| ART-I1 | El extintor es rojo en la hoja, y `R2` está reservado para peligro. ¿Rojo apagado `R1` con detalle `N7`, o excepción documentada? |
| ART-I2 | El pictograma de punto seguro y el icono de recoger no existen; falta fijarlos (UI, `docs/design/ui.md`). |
| ART-I3 | La pintura de las palabras: color y tiza o pintura (VS-10). |
| ART-I4 | La lámpara: linterna o farol (LOCK.md, «Por decidir» 1). Se asume linterna. |
| ART-I5 | La radio: ¿reutilizable? El GDD no lo dice. |
| ART-I6 | Límite de elementos en rango a la vez (contraste reforzado): sin medir. |
