# Piso 5 — Azotea y antenas: atmósfera

> **Estado:** v0 (atmósfera), ronda 1. **Dueño:** William (Visual).
> **Referencia fijada:** [`assets/source/refs/pisos/piso-5-azotea.jpg`](../../../assets/source/refs/pisos/piso-5-azotea.jpg); Ana: `assets/source/refs/amenazas/ana-silueta.jpg` (ver [LOCK.md](../../../assets/source/refs/LOCK.md)).
> **Marco:** [visual-style.md](../visual-style.md) §5.2 y §6; datos en [laminas-analisis.md](../research/laminas-analisis.md) §1. GDD §5 (piso 5).
> **Contradicciones conocidas:** el rojo de Ana en la referencia no se adopta (VS-07, LOCK «Por decidir» 3); la baliza roja de la antena va pequeña; sin ascensor (VS-09).

## 1. Qué debe sentir y leer el jugador

- Por primera vez hay cielo: el espacio se abre y la calma pesa más que el peligro.
- Ana está ahí como presencia quieta y fría; nunca es amenaza.
- Función de juego: armar el mensaje (`LA PUERTA`) y decidir en la antena; sin enemigos.

## 2. Paleta del piso

| Id / hex | Uso | Papel |
|---|---|---|
| `#1C2740` | Cielo nocturno, ciudad lejana | **Dominante** |
| `#3E5A7A` | Lluvia y charcos | Frío |
| `#6C8CA8` | Reflejo frío en charcos | Frío |
| `N4` / `N5` | Losa mojada, parapeto | Base |
| `W1`, `W3` | Caseta de escalera, lámpara de la puerta | **Luz** |
| `A1` | Halo de Ana (reservado) | **Acento** |
| `N7` | Barandilla, antena | Apoyo |
| `G1` / `G2` | Señal de la puerta de salida | Salida |

Nada de `#c24e4d` ni `#89536c` (no adoptados). La baliza de la antena usa `R1`, pequeña y tenue; no `R2`.

## 3. Luz

- **Fuentes:** luna y cielo (frío, ambiente); una lámpara de puerta cálida en la caseta; halo propio de Ana; cono de Daniel.
- **Oscuridad:** media. Es el piso más abierto, con ambiente frío más alto que en los interiores.
- **Temperatura:** azul nocturno dominante; un solo punto cálido en la caseta; Ana en blanco-azul pálido.
- **Siempre legible:** Daniel, el parapeto y el borde del terrado, la antena (interactuable), el tablero, la puerta de la caseta, Ana.

## 4. Materiales y props firma

- **Materiales:** losa mojada con juntas; ladrillo del parapeto; barandilla metálica; cableado por el suelo; charcos reflectantes.
- **Props (mini-kit):** antena con baliza; caseta de escalera con lámpara; unidad de aire acondicionado oxidada.

## 5. Efectos en movimiento

- Lluvia en diagonal ligera, sobre el mundo; sin cubrir Daniel, Ana ni la antena.
- Ondas en los charcos.
- Baliza de la antena: pulso lento, ≤ 1 por segundo; con `Reducir parpadeo`, brillo fijo tenue.
- Límite: la lluvia no baja el contraste de ningún par crítico bajo 3:1.

## 6. Cómo se distingue sin color (AC-10)

| Eje | Piso 5 |
|---|---|
| Forma | Abierto, con horizonte y perfil de ciudad; sin techo |
| Textura | Losa lisa con charcos oscuros brillantes; cables |
| Luz | Un halo pálido (Ana) y una lámpara pequeña; cielo uniforme |
| Movimiento | Rayas de lluvia y ondas circulares |

En gris es el único con **un cielo con siluetas arriba y rayas diagonales por todo el cuadro**.

## 7. Parámetros que necesita el motor

`gradeTint`, `ambientLevel`, `ambientColor`, `skyLayer`, `fogDensity` (bruma lejana), `fogColor`, `rainDensity`, `rainAngle`, `rainLayer`, `puddleRippleRate`, `puddleReflectionEnabled`, `beaconPulsePeriod`, `beaconPulseReduced`, `anaHaloColor`, `shadowTint`.

## 8. Sala de muestra

Terrado de 22×13 sin techo. La caseta de escalera al oeste, con puerta y lámpara cálida. Al norte, el parapeto con barandilla. Ana `A` está de espaldas junto a la barandilla; la antena `K` queda al este. Se captura la lluvia, los charcos y el halo de Ana sin cono hostil.

```
######################
#....................#
#....................#
#.......A............#
#...~~...............#
#####..........~~...K#
#L.D.........~~~.....#
#S.#.................#
#####......@.........#
#....................#
#.........~~.........#
#....................#
#....................#
######################
```

`#` aquí es parapeto/caseta. `A` = Ana (sin colisión hostil). Leyenda: `#` muro, `.` suelo, `D` puerta, `L` lámpara, `S` salida, `K` antena, `~` charco, `@` Daniel.

## 9. Layout del nivel

Pendiente; se escribe en la receipt del piso.

## 10. Comprobación para críticos

- [ ] Ana usa `A1`, nunca rojo; sin cono de visión ni postura de ataque.
- [ ] No aparece ningún `R2`; la baliza es pequeña.
- [ ] El halo de Ana no se confunde con el cono de Daniel (forma y color).
- [ ] Daniel se distingue sobre la losa con lluvia activa.
- [ ] La antena lleva anillo y corchetes `W4`.
- [ ] La salida lleva `G2` con pictograma de escalera, no ascensor.
- [ ] En gris hay horizonte y rayas de lluvia visibles.

## 11. Preguntas abiertas

- `#1C2740`, `#3E5A7A` y `#6C8CA8` son acentos de borrador; no están en `palette.json`.
- ¿Baliza en `R1` o en un ámbar para evitar toda lectura de peligro?
- ¿Los charcos reflejan a Daniel? Decisión de coste de render; no la tomo yo.
- La referencia coloca a Ana junto a la barandilla; ¿una pista sonora precede a la aparición (narrativa: se oye antes de verse)?
