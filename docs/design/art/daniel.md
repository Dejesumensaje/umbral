# Arte: Daniel

> **Estado:** v0, ronda 1. **Dueño:** William (Visual).
> **Referencias fijadas que usa:** `assets/source/refs/daniel/daniel-vistas.jpg` (diseño y proporción), `assets/source/refs/identidad/lobby-luz.jpg` (tamaño frente al tile).
> **Base:** [visual-style.md](../visual-style.md) §3 (medidas, silueta), §5.1 (paleta), §6 (legibilidad). No se repite aquí.
> **Defectos conocidos de la referencia:** vista frontal a la altura de los ojos y forma de la lámpara por decidir: ver [LOCK.md](../../../assets/source/refs/LOCK.md), «No vale para» y «Por decidir».

## 1. Celda y proporciones

| Parámetro | Valor |
|---|---|
| Celda | 32 × 48 px, fondo transparente |
| Ancla | (16, 44): centro de los pies |
| Hitbox propuesta | 20 × 12 px, base sobre el ancla: x 6–26, y 32–44 |
| Proporción | ~2,5 cabezas. Cabeza 14 × 14 px; torso 14–16 px de alto; piernas 12–14 px |
| Margen de celda | 4 px bajo el ancla para botas y contorno; ninguna pieza toca el borde de la celda en reposo |
| Contorno | 1 px `N0`, exterior, en todas las piezas |
| Tonos | 4–5 por material, una sola rampa. Sin tramado en el personaje |

## 2. Orientaciones

Cuatro: sur (frente), norte (espalda), este y oeste. Oeste = este espejado en el motor.

| Vista | Qué debe leerse | Rasgo que la identifica |
|---|---|---|
| Sur | Cara `D3`, barba `D4`, correas de mochila sobre el pecho | Cabeza descubierta; lente `W3` en la mano si lleva lámpara |
| Norte | Mochila `W1` centrada en la espalda, nuca `D4` | La mochila ocupa ~ la mitad del ancho del torso |
| Este / oeste | Bulto de mochila detrás, barba y nariz delante, brazo adelantado | Mochila pequeña: sobresale ≤ 4 px del torso |

- La mochila no se oculta nunca en las vistas norte y laterales (silueta, §3 de visual-style).
- Las diagonales usan la vista lateral más cercana a la componente horizontal; sur o norte si empata.
- Daniel no cambia de silueta al girar: el ancho máximo varía ≤ 4 px entre vistas.

## 3. Piezas y orden de dibujo (de atrás hacia delante)

Piezas: cabeza, torso (con chaqueta), mochila, brazo A (cercano a la cámara o al lado de la lámpara), brazo B, pierna A, pierna B, lámpara. Cada pieza es un sprite propio con su pivote, para animación procedural.

| Orientación | Orden |
|---|---|
| Sur | pierna B, pierna A, mochila (asoma 2 px por los lados), torso, brazo B, brazo A, lámpara, cabeza |
| Norte | lámpara (si el brazo va atrás), pierna B, pierna A, torso, brazo B, brazo A, mochila, cabeza |
| Este | brazo lejano, pierna lejana, mochila, torso, pierna cercana, brazo cercano, lámpara, cabeza |
| Oeste | espejo de este |

- La lámpara va en la mano del brazo que mira al cono: en este y oeste, el brazo cercano; en sur y norte, el brazo A.
- La lámpara se dibuja siempre sobre el brazo y bajo el contorno de la cabeza.

## 4. Animaciones del kit

Número de frames y fps: pendientes ([visual-style.md §9](../visual-style.md)). Lo de la tabla es lo que cada animación debe poder leerse **en una tira de fotogramas**.

| Animación | Variante | Qué debe leerse | Movimiento procedural |
|---|---|---|---|
| Reposo | sin lámpara y con lámpara | Daniel quieto y vivo: no es una imagen congelada | Respiración de torso ≤ 1 px; cabeza fija |
| Caminar | sin lámpara y con lámpara | Dos apoyos alternados, balanceo de brazos contrario a las piernas, mochila que rebota | Subida del cuerpo ≤ 2 px; los pies cambian de pie de apoyo |
| Interactuar | sin lámpara y con lámpara | Brazo adelantado hacia el objeto, cuerpo orientado a él | Inclinación del torso hacia el objeto; dura menos que un paso |
| Empuje | con y sin lámpara | Ambos brazos adelante; no es un golpe | Una pose y retorno; no hay arma ni herida |

- La variante con lámpara no cambia la cadencia: sólo cambia el brazo con la lámpara.
- Con la lámpara apagada, la lente pasa de `W3` a `N6`; sigue visible por forma.
- Orden de la lámpara en el kit: linterna de mano (propuesta de LOCK.md).

## 5. Color por pieza (sólo de la paleta base)

| Pieza | Colores |
|---|---|
| Cabeza | piel `D3`, pelo y barba `D4`, ojos `N0` |
| Torso | chaqueta `D2` con sombra `D1`; camiseta `N3` |
| Mochila | `W1` con costuras `N2` y hebilla `N7` |
| Brazos | manga `D2`/`D1`; manos `D3` |
| Piernas | pantalón `N4` con sombra `N3` |
| Botas | `W1` con suela `N2` |
| Lámpara | cuerpo `N6`, lente `W3`, contorno `N0` |

Prohibido: `W4` (reservado), `R1`/`R2`, `A1`, `S1`/`S2`. Casco, chaleco, arma, hombrera.

## 6. Legibilidad en la oscuridad (GDD §4.4)

- El halo deja a plena luz el suelo bajo los pies; el contorno `N0` contra `N5` da 3,1:1 (visual-style §7.2).
- Tres puntos claros siempre presentes: cara `D3`, manos `D3`, lente de la lámpara `W3`.
- La luz de la lámpara y el halo no parpadean nunca; no hay animación de parpadeo en Daniel.
- Si algo tapa más de un tercio de la figura, contorno `N7` por encima del objeto.
- Ana y Daniel se distinguen: Daniel lleva `D2`/`W1`, Ana no.

## Lista de comprobación para críticos

1. La celda es 32 × 48 y el ancla está en (16, 44).
2. La silueta en negro sobre gris dice «civil con mochila pequeña»; no hay casco, chaleco ni arma.
3. Las cuatro orientaciones se distinguen sin color; la mochila se ve en norte y laterales.
4. Oeste es el espejo exacto de este (la lámpara cambia de lado, no el diseño).
5. Cada pieza lleva contorno `N0` de 1 px y no hay tonos fuera de la paleta.
6. Cara, manos y lente se ven en la sala más oscura (3:1 medido).
7. Con la lámpara se lee el brazo extendido en las cuatro vistas.
8. Ninguna pieza usa colores reservados.
9. Una tira de caminar muestra apoyos alternados.
10. La lámpara apagada se distingue de la encendida por la lente.

## Preguntas abiertas

| ID | Pregunta |
|---|---|
| ART-D1 | Frames y fps por animación (visual-style §9). |
| ART-D2 | Hitbox con la base sobre el ancla (y 32–44): confirmar con `content/balance/player.json` (VS-12). |
| ART-D3 | La cámara es ¾ elevada: la vista sur de la referencia está a la altura de los ojos y hay que redibujarla con la cabeza algo más hacia abajo. |
| ART-D4 | Lámpara: linterna (referencia) frente a farol (hoja de interactuables). Ver LOCK.md, «Por decidir» 1. |
| ART-D5 | La camiseta `N3` apenas se distingue de la sombra; ¿hace falta un tono propio? |

## Medidas de movimiento (clips V1, 2026-12-05)

Medidas con `scripts/video/medir-ciclo.ts` sobre clips de referencia generados desde el diseño fijado. Los clips no son assets; los fotogramas clave sí pasaron por el pipeline y están en `assets/sprites/daniel/`.

| Medida | Perfil | Frente |
|---|---|---|
| Fotogramas por paso (24 fps) | 18,6 (0,77 s) | 12,1 (0,50 s) |
| Zancada (apertura máxima / altura) | 0,51 | — |
| Balanceo vertical de la cabeza | 12 px de 433 (≈ 1 px en la celda de 48) | ≈ 1 px |
| Fotogramas clave extraídos | 8 por ciclo (`daniel_caminar_e_0…7`) | 8 por ciclo (`daniel_caminar_s_0…7`) |

Regla para el motor: la fase del ciclo sale de la **distancia recorrida**, no del tiempo, para que los pies no patinen. Un ciclo (dos pasos) equivale a 2 × 0,51 × 46 px ≈ 47 px de avance. El valor va en `content/balance/animacion-daniel.json`. El perfil oeste es el espejo del este. La vista de espaldas sale del clip V2 (0,50 s por paso, zancada 0,53): `daniel_caminar_n_0…7`.

