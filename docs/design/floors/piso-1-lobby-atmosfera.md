# Piso 1 — Lobby y administración: atmósfera

> **Estado:** v0 (atmósfera), ronda 1. **Dueño:** William (Visual).
> **Referencia fijada:** [`assets/source/refs/pisos/piso-1-lobby.jpg`](../../../assets/source/refs/pisos/piso-1-lobby.jpg) (vale/no vale en [LOCK.md](../../../assets/source/refs/LOCK.md)). Albedo sin luz: `assets/source/refs/arquitectura/lobby-albedo-plano.jpg`.
> **Marco:** [visual-style.md](../visual-style.md) §5, §5.1 bis y §6. GDD §5 (piso 1) y §4.4.

## 1. Qué debe sentir y leer el jugador

- Es el piso que enseña: moverse, mirar e interactuar. La sala se lee entera de un vistazo.
- Un charco de luz cálida marca dónde está lo útil (recepción); lo demás es penumbra azul.
- Hay un edificio vacío que alguien dejó a medias. Función de juego: abrir el acceso a la escalera (llave + `NO`).

## 2. Paleta del piso

| Id / hex | Uso | Papel |
|---|---|---|
| `#1d2231`, `#272b39` (azul marino medido) | Sombra de suelo y muros fuera de la luz | **Dominante** |
| `N4` / `N5` | Baldosa de 16 px (2 × 2 por tile), junta `N2` | Base |
| `N3` / `N6` | Cara y tapa de muro | Base |
| `W1` + `#794223` | Madera de recepción, puertas | Calidez |
| `#A37B52` | Mostrador | Calidez |
| `W3` (luz del motor `#f3a11c`) | Lámpara de mesa | **Luz** |
| `#2F8A8C` | Monitores de seguridad | **Acento** |
| `#7A2E2A` | Tapicería burdeos (nunca `R2`) | Apoyo |

## 3. Luz

- **Fuentes:** una lámpara de mesa fija (ámbar); luz de emergencia que parpadea; cono de Daniel; monitores (turquesa, tenues).
- **Oscuridad:** media-alta. Es el piso con más luz de los cinco: la zona cálida es la mayor del conjunto (medida: 10 % del cuadro).
- **Temperatura:** cálida en la recepción, fría azul en el resto. Sombra tirando a azul, nunca negro neutro.
- **Siempre legible:** Daniel, tapas de muro a ≤ 3 tiles, puerta de la escalera con señal `G2`, llave con anillo `W4`.

## 4. Materiales y props firma

- **Materiales:** baldosa pequeña de 16 px con junta oscura; ladrillo marrón visto en el muro norte; madera curva del mostrador; remate de bloques claros en los muros.
- **Props (mini-kit):** mostrador curvo con lámpara; sofá de espera; carrito de fregona.

## 5. Efectos en movimiento

- Polvo lento dentro del haz de la lámpara y del cono. Pocas motas, sin tapar a Daniel.
- Emergencia: variación de ambiente de ≤ 2 s. Con `Reducir parpadeo` pasa a fundido lento; no toca el halo ni las marcas emisivas.

## 6. Cómo se distingue sin color (AC-10)

| Eje | Piso 1 |
|---|---|
| Forma | Sala central amplia y simétrica, cuartos laterales |
| Textura | Baldosa pequeña en rejilla regular; mostrador curvo |
| Luz | Un solo charco cálido con caída en bandas |
| Movimiento | Motas de polvo lentas, sin viento |

En gris es el único con **una sola mancha clara grande sobre rejilla uniforme**.

## 7. Parámetros que necesita el motor

`gradeTint`, `ambientLevel`, `ambientColor`, `fogDensity` (cero o mínima), `fogColor`, `lightWarmth`, `emergencyFlickerEnabled`, `emergencyFlickerPeriod`, `particleType` (polvo), `particleDensity`, `particleLayer`, `shadowTint`.

## 8. Sala de muestra

Recepción de 18×10 tiles: mostrador curvo a la izquierda con lámpara; en el centro suelo libre con carrito de fregona; al norte, escalera cerrada y luz de emergencia. Daniel entra por la puerta sur con la lámpara apagada. Se captura el contraste entre el charco cálido y la penumbra, y el cono encendido.

```
####################
#S.......E.........#
#........K.........#
#L.................#
#L.................#
#..................#
#..................#
#..................#
#.......@..........#
########D###########
```

`K` = llave sobre el mostrador. Leyenda: `#` muro, `.` suelo, `D` puerta, `L` lámpara fija, `E` emergencia, `S` escalera/salida, `K` interactuable, `@` Daniel.

## 9. Layout del nivel

En [piso-1-lobby.md](piso-1-lobby.md) (propuesta v0.1, 29 × 22 tiles). La sala de muestra de §8 sólo sirve para las capturas del render; no es el nivel.
Pendiente allí: P1-18, la altura del muro norte de VS-19 no cabe en muros de 1 tile.

## 10. Comprobación para críticos

- [ ] Daniel se distingue del suelo en la zona oscura (contorno `N0`, chaqueta `D2`).
- [ ] La lámpara fija es la mayor área clara de la captura.
- [ ] La escalera lleva señal `G2` con pictograma, no sólo color.
- [ ] La llave lleva anillo y corchetes `W4`.
- [ ] No hay rojo `R2` ni ascensor en la sala.
- [ ] El cono de Daniel es ámbar, no blanco.
- [ ] Con `Reducir parpadeo` la emergencia no produce saltos de brillo.

## 11. Preguntas abiertas

- El ascensor de la referencia no se dibuja (LOCK «Por decidir» 2, VS-09). ¿Hueco de ascensor fuera de servicio como decorado?
- `#2F8A8C` y `#A37B52` son acentos de borrador: faltan en `palette.json` hasta reconciliarlo.
- Forma de la lámpara de Daniel (linterna o farol), LOCK «Por decidir» 1.
