# Piso 2 — Apartamentos familiares: atmósfera

> **Estado:** v0 (atmósfera), ronda 1. **Dueño:** William (Visual).
> **Referencias fijadas:** [`piso-2-pasillo.jpg`](../../../assets/source/refs/pisos/piso-2-pasillo.jpg) y [`piso-2-interior.jpg`](../../../assets/source/refs/pisos/piso-2-interior.jpg). No hay lámina de este piso en `docs/design/references/`; las medidas de [laminas-analisis.md](../research/laminas-analisis.md) no lo cubren.
> **Marco:** [visual-style.md](../visual-style.md) §5.2 (acentos sin apoyo medido) y §6. GDD §5 (piso 2).

## 1. Qué debe sentir y leer el jugador

- Un pasillo largo que invita a seguir; cada puerta es una casa que alguien dejó en marcha.
- La luz normal no enseña el camino: lo enseña la lámpara. Las marcas aparecen sólo dentro del cono.
- Función de juego: seguir marcas reveladas; la Sombra enseña que luz y ruido tienen coste.

## 2. Paleta del piso

| Id / hex | Uso | Papel |
|---|---|---|
| `#1d2231`, `#272b39` | Sombra del pasillo | **Dominante** |
| `#29415e`, `#366484` (azul medido) | Luz de TV sobre suelo y muro | Frío |
| `#6F8FB0` | Luz de televisor | **Luz** |
| `#8A7A62` | Papel pintado desvaído, a rayas | Material |
| `N4` / `N5` | Baldosa y moqueta | Base |
| `W1`, `N7` | Puertas, felpudos, cartón | Apoyo |
| `W3` | Cono de la lámpara de Daniel | Cálida |
| `#D9D2BE` | Tiza (no interactuable, sin anillo `W4`) | **Acento** |

## 3. Luz

- **Fuentes:** televisor que se cuela por una puerta entreabierta; rendijas de luz bajo otras puertas; cono ámbar de Daniel.
- **Oscuridad:** alta. Es el piso más frío; el cálido es sólo el cono.
- **Temperatura:** azul frío casi monocromo; la lámpara aporta la única mancha cálida y es la que revela la tiza.
- **Siempre legible:** Daniel, muros próximos, puertas de desvío, la siguiente marca ya revelada, la salida.

## 4. Materiales y props firma

- **Materiales:** papel pintado a rayas desconchado; moqueta larga con borde roído sobre baldosa pequeña; madera de puertas con marco oscuro; marcas de tiza.
- **Props (mini-kit):** puerta entreabierta con televisor de nieve; triciclo; felpudo con zapatos.

## 5. Efectos en movimiento

- Nieve de televisor: temblor suave del tinte de la luz fría, sin destellos bruscos (VS-11: ≤ 3 por segundo siempre).
- Polvo en el haz de la lámpara.
- Límite: con `Reducir parpadeo` la nieve pasa a variación lenta y el halo de Daniel no cambia.

## 6. Cómo se distingue sin color (AC-10)

| Eje | Piso 2 |
|---|---|
| Forma | Pasillo largo y estrecho; puertas repetidas en una pared |
| Textura | Rayas verticales del papel + alfombra larga; nada de baldosa grande |
| Luz | Cuñas de luz que salen por las puertas; el resto casi negro |
| Movimiento | Temblor fino de la cuña de TV; polvo en el cono |

En gris es el único con **franjas verticales y cuñas de luz horizontales**.

## 7. Parámetros que necesita el motor

`gradeTint`, `ambientLevel`, `ambientColor`, `fogDensity` (mínima), `fogColor`, `tvLightColor`, `tvLightJitter`, `tvLightJitterReduced`, `revealMarksInCone` (capa de marcas), `particleType` (polvo), `particleDensity`, `shadowTint`.

## 8. Sala de muestra

Tramo de pasillo de 22×7 tiles con cuatro puertas al norte. La segunda está entreabierta y deja caer una cuña fría; en el suelo hay felpudos, zapatos y un triciclo. Una marca de tiza sólo se ve dentro del cono de Daniel. Se captura con y sin cono para demostrar la revelación.

```
######################
#....................#
#.D...D...D...D......#
#....................#
#........K...........#
#@...................#
######################
```

`K` = marca de tiza (se revela con el cono; sin anillo). Puerta `D` del medio = TV. Leyenda: `#` muro, `.` suelo, `D` puerta, `K` interactuable, `@` Daniel.

## 9. Layout del nivel

Pendiente; se escribe en la receipt del piso.

## 10. Comprobación para críticos

- [ ] Fuera del cono no se ve ninguna marca de tiza.
- [ ] Dentro del cono la tiza se lee con ≥ 3:1 contra la pared.
- [ ] La luz fría de TV es visible pero no tapa a Daniel.
- [ ] La tiza no lleva anillo `W4`.
- [ ] No hay `R2` ni `S1`/`S2` (no hay Sombra en la sala de muestra).
- [ ] La nieve de TV no supera 3 variaciones por segundo.
- [ ] La silueta del pasillo se reconoce en gris (rayas + cuñas).

## 11. Preguntas abiertas

- La paleta de acentos es borrador sin medida (§5.2). ¿`#8A7A62` y `#D9D2BE` aguantan 3:1 tras la luz fría?
- ¿La tiza es del color de las palabras pintadas (VS-10)? Mientras tanto, nunca `R2`.
- Falta lámina medida del piso 2; las cifras de luz (% oscuridad) son estimaciones.
