# Arte: luz y efectos

> **Estado:** v0, ronda 1. **Dueño:** William (Visual).
> **Referencias fijadas que usa:** `assets/source/refs/identidad/lobby-luz.jpg` (ámbar contra azul marino), `assets/source/refs/pisos/piso-2-pasillo.jpg` y `piso-2-interior.jpg` (televisor, marcas con lámpara), `piso-3-servicio.jpg` (vapor, agua), `piso-4-quemada.jpg` (fuego, pavesas), `piso-5-azotea.jpg` (lluvia, luna, baliza).
> **Base:** [visual-style.md](../visual-style.md) §3 (assets con luz plana), §4 (capas y marcas emisivas), §6 (legibilidad, bandas), §7 (contraste); GDD §4.4.
> **Sin números.** Intensidad, radio y tiempo van en `content/balance/light.json`. Aquí: intención y mínimos de lectura. Defectos de las referencias (haz blanco de linterna, cono que atraviesa muros, baliza roja grande): [LOCK.md](../../../assets/source/refs/LOCK.md).

## 1. Reglas comunes

- La luz se aplica en el motor sobre arte plano. Los bordes de toda luz son **4–5 bandas con tramado ordenado**, nunca degradado suave ni alfa continuo.
- La oscuridad tiende al azul (`N0`/`N1`), nunca negro neutro.
- Lo emisivo (marca de selección `W4`, señal de salida `G2`, visor del Vigía `R2`) se dibuja encima de la máscara y no parpadea.
- El halo de Daniel y el cono de su lámpara no parpadean nunca.
- Ninguna luz oculta a Daniel, colisiones próximas, el interactuable seleccionado ni la salida (AGENTS.md).
- `W4`, `R2`, `G2`, `S1`/`S2`, `A1` no se usan como color de luz de decorado.

## 2. Tipos de luz

| Tipo | Color | Forma | Borde | Sombra de muro | Parpadea |
|---|---|---|---|---|---|
| Ambiente | `N0`/`N1` azulado, con `N6` en tapas de muro | Cubre la sala | — | No | No |
| Lámpara fija (aplique, mesa) | `W3` (núcleo) y `W2` (bandas externas) | Charco circular bajo la fuente, aplastado en vertical (¾) | Bandas con tramado | Sí | No |
| Emergencia | `W3` sobre `N0`; carcasa enrejada | Charco menor y más duro que el de la lámpara fija | Bandas | Sí | Sí, ≤ 2 s por episodio |
| Halo de Daniel | `W3` tenue, sobre `N7` en el centro | Disco bajo los pies | Bandas | No (siempre completo) | No |
| Cono de la lámpara | `W3` | Cuña delante de Daniel, dirigida | Bandas; borde con tramado | Sí: se corta en muros y mobiliario | No |
| Televisor (piso 2) | `#6F8FB0` | Rectángulo de luz fría delante de la pantalla, con ruido | Bandas | Sí | Temblor lento; nunca destellos |
| Fuego (piso 4) | `#E8692C` (llama) y `#F2A53A` (núcleo) | Charco irregular, alto en el centro | Bandas | Sí | Variación de forma, no de encendido |
| Luna (piso 5) | `#6C8CA8` | Luz difusa sobre losa; sin charco bajo fuente | Bandas amplias | Mínima, sólo bajo caseta y parapeto | No |
| Baliza (piso 5) | `R2` pequeña | Punto lejano, ≤ 4 px | Sin banda | No | Pulso lento |

- El halo de Daniel: el suelo bajo los pies queda a plena luz para el contraste 3,1:1.
- El cono sólo **revela** las marcas del piso 2 y la marca de palabra; no cambia colores reservados. Tiza `#D9D2BE`.
- Los apliques ámbar no deben superar la parte del cuadro medida (10 % en piso 1, 5–7 % en pisos 3–5; visual-style §6).
- La luz del fuego y de la emergencia se distingue de la lámpara por **forma y movimiento**, no sólo por el color.

## 3. Efectos de ambiente

| Efecto | Piso | Color | Forma | Regla |
|---|---|---|---|---|
| Polvo | 1, 2 | `N7` | Motas de 1 px, deriva lenta, sólo en haces de luz | No cruza a Daniel; ≤ 1 px |
| Vapor | 3 | `#C9D3D6` | Nube con tramado, semitransparente | Dibujado bajo Daniel; su contorno sigue visible (visual-style §5.2) |
| Pavesas | 4 | `#F2A53A` | Puntos de 1–2 px que suben | Sin parpadeo; desaparecen por desvanecimiento |
| Humo | 4 | `#4F4747` | Masa con tramado, sube despacio | No tapa colisiones próximas |
| Lluvia | 5 | `#3E5A7A` | Trazos diagonales cortos de 1 px | Capa superior sólo en exterior; no cubre la UI |
| Ondas | 5 | `#6C8CA8` | Anillos de 1 px en charcos | Una onda cada vez; nunca sobre la marca emisiva |
| Nieve de televisor | 2 | `#6F8FB0`, `N7` | Ruido de 1 px en la pantalla y su charco | Sin destellos; con `Reducir parpadeo`, ruido fijo |
| Goteo | 3 | `#8FD0CF` | Gota de 1 px y onda | Aislado |

## 4. Accesibilidad

| Límite | Regla |
|---|---|
| Parpadeo de luz de emergencia | Episodio ≤ 2 s; ≤ 3 destellos por segundo; nunca durante un input crítico ni una transición (GDD §4.4) |
| `Reducir parpadeo` | El parpadeo se sustituye por una variación lenta; el fuego y la estática de televisor pasan a ruido fijo o muy lento |
| Efectos continuos | Sin destellos bruscos (VS-11) |
| Color | Nada crítico se lee sólo por color: selección = anillo + corchetes; salida = pictograma; peligro = forma del cono o contorno |
| Contraste | Los pares de visual-style §7.2 se miden **después** de aplicar luz y efectos |
| Contraste reforzado | `highContrastInteractables` no cambia las luces; sólo el anillo (visual-style §6) |

## Lista de comprobación para críticos

1. Todo borde de luz es una banda con tramado, no un degradado suave.
2. El halo de Daniel y el cono no parpadean en ninguna captura de una tira.
3. Daniel, el muro a 3 tiles, el seleccionado y la salida son visibles en la sala más oscura.
4. El cono se corta en muros y mobiliario; no hay haz que atraviese paredes.
5. Cada luz usa sólo los colores de la tabla; ningún reservado en decorado.
6. Con `Reducir parpadeo` activo, ninguna luz cambia a destellos.
7. Ningún efecto cubre una marca emisiva ni la UI.
8. Fuego, emergencia y lámpara se distinguen en escala de grises.
9. El vapor no oculta el contorno de Daniel.
10. La baliza del piso 5 es un punto de ≤ 4 px.

## Preguntas abiertas

| ID | Pregunta |
|---|---|
| ART-L1 | Luz de emergencia en `W3`: la lámina la pinta ámbar; `R2` no se puede usar. ¿Se acepta ámbar enrejado? |
| ART-L2 | El cono de la lámpara frente a las láminas (haz blanco): manda el GDD; hay que fijar el tono en `light.json`. |
| ART-L3 | El halo de Daniel no proyecta sombra de muro: ¿se acepta que se vea tras un muro cercano? |
| ART-L4 | Los colores `#6F8FB0`, `#E8692C`, etc. son acentos de §5.2 «borrador»; se cierran con R-06 a R-08. |
| ART-L5 | La baliza roja `R2` pequeña: chocan con «reservado para peligro» (LOCK.md). ¿Otro color? |
| ART-L6 | Fotogramas por segundo de efectos: pendientes (visual-style §9). |
