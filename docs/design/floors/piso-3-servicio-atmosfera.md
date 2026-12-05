# Piso 3 — Lavandería y servicio: atmósfera

> **Estado:** v0 (atmósfera), ronda 1. **Dueño:** William (Visual).
> **Referencia fijada:** [`assets/source/refs/pisos/piso-3-servicio.jpg`](../../../assets/source/refs/pisos/piso-3-servicio.jpg) (ver [LOCK.md](../../../assets/source/refs/LOCK.md)).
> **Marco:** [visual-style.md](../visual-style.md) §5.2, §5.1 bis y §6; datos medidos en [laminas-analisis.md](../research/laminas-analisis.md) §1. GDD §5 (piso 3).

## 1. Qué debe sentir y leer el jugador

- Una sala industrial partida por agua: hay que decidir por dónde cruzar.
- Calor de aplique contra frío de agua; el vapor avisa de dónde pasa una tubería.
- Función de juego: cruzar la zona inundada (tabla sobre el hueco, atajo) con un Vigía en el corredor estrecho.

## 2. Paleta del piso

| Id / hex | Uso | Papel |
|---|---|---|
| `#502f1e`, `#794223` | Ladrillo y madera oscura | **Dominante** |
| `#B0663A` | Cobre de tuberías, óxido | **Acento** |
| `#09303d`, `#08576c`, `#1e6778` | Agua, de honda a iluminada | Fría |
| `#8FD0CF` | Reflejo del agua | Fría |
| `#C9D3D6` | Vapor | Efecto |
| `W3` / `N0` | Franja de riesgo amarilla y negra | Señal |
| `W3` (luz del motor `#f3a11c`) | Apliques enrejados | **Luz** |
| `N4` / `N6` | Rejilla metálica, acera de hormigón | Base |

## 3. Luz

- **Fuentes:** dos o tres apliques enrejados ámbar en el muro; reflejos móviles del agua; cono de Daniel.
- **Oscuridad:** alta (la más alta de los pisos de interior; la luz cálida es de las más pequeñas, 5-7 %).
- **Temperatura:** cálida arriba (pared), fría abajo (agua). Dos mitades de color en una sola sala.
- **Siempre legible:** Daniel sobre la rejilla, el borde del agua con la franja de riesgo, el hueco, la tabla, la salida.

## 4. Materiales y props firma

- **Materiales:** ladrillo marrón; rejilla metálica en suelo; tubería de cobre con óxido; agua con reflejo tramado; hormigón con franja amarilla y negra.
- **Props (mini-kit):** caldera remachada; tubería con válvula roja de volante; tabla de madera (interactuable).

La válvula usa `R1` (rojo oscuro de manchas), nunca `R2`; ver Preguntas abiertas.

## 5. Efectos en movimiento

- Vapor que sube de una fuga, semitransparente y **por debajo** de Daniel; su contorno `N0` sigue visible.
- Ondas y destellos suaves en el agua, tramado en bandas.
- Goteo ocasional.
- Límite: con `Reducir parpadeo` el reflejo del agua se congela en un fotograma lento; el vapor nunca oculta la señal de salida.

## 6. Cómo se distingue sin color (AC-10)

| Eje | Piso 3 |
|---|---|
| Forma | Sala partida: una banda de agua lisa y un corredor estrecho |
| Textura | Rejilla fina repetida y tuberías gruesas en diagonal |
| Luz | Apliques en pared; reflejos sobre superficie lisa |
| Movimiento | Columna de vapor vertical y ondas |

En gris es el único con **una gran zona lisa junto a otra de rejilla fina**, más rayas diagonales de riesgo.

## 7. Parámetros que necesita el motor

`gradeTint`, `ambientLevel`, `ambientColor`, `fogDensity`, `fogColor` (vapor), `steamEmitters`, `steamLayer` (bajo Daniel), `waterReflectionEnabled`, `waterReflectionSpeed`, `waterTint`, `particleType` (goteo), `warmLightCount`, `shadowTint`.

## 8. Sala de muestra

Sala de 22×13 con una banda de agua al sur y un corredor de rejilla al norte con una caldera y una válvula con fuga de vapor. Dos apliques en el muro norte. La tabla `K` yace junto al hueco oeste. Se captura el reparto entre la pared cálida y el agua fría, y el vapor pasando por detrás de Daniel.

```
######################
#L......L............#
#....................#
#....................#
#K...................#
#.......@............#
#...~~~~~~~~~~~~~~~~~#
#...~~~~~~~~~~~~~~~~~#
#...~~~~~~~~~~~~~~~~~#
#...~~~~~~~~~~~~~~~~~#
#...~~~~~~~~~~~~~~~~~#
#...~~~~~~~~~~~~~~~~S#
#...~~~~~~~~~~~~~~~~~#
######################
```

`K` = tabla. Leyenda: `#` muro, `.` suelo, `L` aplique, `~` agua, `S` salida, `@` Daniel.

## 9. Layout del nivel

Pendiente; se escribe en la receipt del piso.

## 10. Comprobación para críticos

- [ ] El borde del agua se lee con franja de riesgo y no sólo por color.
- [ ] El vapor está por debajo de Daniel y su contorno sigue visible.
- [ ] La tabla lleva anillo y corchetes `W4`.
- [ ] La mitad cálida (pared) y la fría (agua) caben en una sola captura.
- [ ] No hay `R2` ni `S1`/`S2` en la sala de muestra.
- [ ] El agua sin movimiento sigue distinguible del suelo (tramado, borde).
- [ ] En gris, rejilla y agua se separan por textura.

## 11. Preguntas abiertas

- ¿Se admite la válvula de volante en rojo `R1`? La referencia la pinta con un rojo vivo, cercano a `R2`.
- ¿La franja amarilla y negra usa `W3` o necesita un amarillo propio? Hoy: `W3` + `N0` (visual-style §5.1).
- Hueco y tabla: ¿en la sala de muestra se dibuja el hueco o basta la tabla? Se decide con el layout.
