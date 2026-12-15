# Piso 4 — Planta quemada: atmósfera

> **Estado:** v0 (atmósfera), ronda 1. **Dueño:** William (Visual).
> **Referencia fijada:** [`assets/source/refs/pisos/piso-4-quemada.jpg`](../../../assets/source/refs/pisos/piso-4-quemada.jpg) (ver [LOCK.md](../../../assets/source/refs/LOCK.md)).
> **Marco:** [visual-style.md](../visual-style.md) §5.2, §5.1 bis y §6; datos en [laminas-analisis.md](../research/laminas-analisis.md) §1. GDD §5 (piso 4).
> **Contradicción conocida:** la referencia muestra un Vigía con fuego; el GDD manda **Fuego + Sombra** (VS-08). No se dibuja Vigía.

## 1. Qué debe sentir y leer el jugador

- Habitaciones rotas alrededor de un hueco; el fuego marca lo que no se puede cruzar.
- La luz se mueve: lo cálido es peligro de entorno, no refugio.
- Función de juego: apagar el foco con el extintor o rodear por ruta alternativa; la Sombra acecha en los bordes oscuros.

## 2. Paleta del piso

| Id / hex | Uso | Papel |
|---|---|---|
| `#1A1414` | Hollín | **Dominante** |
| `#4F4747` | Humo y ceniza | Apoyo |
| `N2` / `N3` | Pared calcinada, cara de muro | Base |
| `#a33909` | Brasa | Fuego |
| `#d75e0b`, `#ea7b10` | Llama | Fuego |
| `#E8692C` | Fuego (acento de piso) | **Acento** |
| `#F2A53A` | Brasa viva, núcleo | **Luz** |
| `S1` / `S2` | Sombra (reservados) | Amenaza |

El naranja del fuego se distingue del ámbar `W3` por forma y animación (visual-style §5.2).

## 3. Luz

- **Fuentes:** fuego bajo, inestable, con resplandor naranja sobre suelo y muro; cono de Daniel; ninguna luz fija.
- **Oscuridad:** la mayor de los cinco pisos; contraste fuerte entre llama y negro.
- **Temperatura:** naranja local cerca de las llamas, fondo casi monocromo de hollín. Sin azul franco.
- **Siempre legible:** Daniel, el borde del hueco, la baldosa quemada de cada llama (colisión visible), el extintor, la ruta de escape.

## 4. Materiales y props firma

- **Materiales:** hollín sobre pared; ladrillo visto; escombro y viga caída; baldosa quemada bajo la llama; borde roto del forjado.
- **Props (mini-kit):** hueco en el forjado con vigas; extintor en la pared (interactuable); somier y sofá quemados.

## 5. Efectos en movimiento

- Llama animada (3–4 fotogramas) con resplandor que oscila.
- Pavesas que suben; humo bajo en tramado gris.
- Límite: la oscilación del fuego cumple ≤ 3 variaciones por segundo (VS-11); con `Reducir parpadeo` el resplandor pasa a variación lenta y la llama conserva su forma. El humo no oculta a Daniel ni el hueco.

## 6. Cómo se distingue sin color (AC-10)

| Eje | Piso 4 |
|---|---|
| Forma | Muros quebrados, perfil escalonado, hueco oscuro en el suelo |
| Textura | Hollín manchado y ladrillo roto |
| Luz | Una sola fuente, inestable, de borde puntiagudo |
| Movimiento | Llamas y pavesas hacia arriba |

En gris es el único con **un agujero negro central y un resplandor que cambia de forma**.

## 7. Parámetros que necesita el motor

`gradeTint`, `ambientLevel`, `ambientColor`, `fogDensity`, `fogColor` (humo), `fireLightColor`, `fireLightFlicker`, `fireLightFlickerReduced`, `emberParticleRate`, `smokeLayer`, `heatDistortionEnabled`, `shadowTint`, `shadowAmbientBias` (la Sombra usa el borde oscuro).

## 8. Sala de muestra

Habitación de 20×14 con un hueco en el forjado (el bloque `#...#` del centro, con borde roto). En el este arde una fila de llamas `^` sobre escombro. Un extintor `K` cuelga en el muro oeste. Se captura el resplandor sobre el suelo, el borde del hueco legible y la ruta alternativa por el sur.

```
####################
#K.................#
#..................#
#.....#####......^^#
#.....#...#.....^^^#
#.....#...#......^^#
#.....#####.........#
#@.................#
#..................#
#..........#.......#
#..........#.......#
#..................#
#.................S#
####################
```

Leyenda: `#` muro, `.` suelo, `^` fuego, `K` extintor, `S` salida, `@` Daniel.

## 9. Layout del nivel

Pendiente; se escribe en la receipt del piso.

## 10. Comprobación para críticos

- [ ] El borde del hueco se lee con contorno y cambio de valor, no sólo por oscuridad.
- [ ] Cada llama tiene baldosa quemada debajo (colisión visible).
- [ ] El fuego y la lámpara `W3` se distinguen en gris (forma y movimiento).
- [ ] El extintor lleva anillo y corchetes `W4`.
- [ ] No aparece `R2` (el fuego no es peligro `R2`) ni Vigía.
- [ ] Hay al menos una ruta de escape legible.
- [ ] El humo no supera el contorno de Daniel.

## 11. Preguntas abiertas

- ¿El fuego es peligro y debe llevar además icono o patrón de aviso? Hoy se apoya en forma y resplandor.
- `#E8692C` y `#F2A53A` son acentos de borrador; no están en `palette.json`.
- Altura del fuego y su oclusión de Daniel: falta medir en el motor.
