# Guía de estilo visual — Umbral

> **v0 (2026-12-05) · Dueño: William (Visual) · Pendiente de validación técnica de Mario**
> Fija las medidas que desbloquean R-02 y el marco del lenguaje visual. La paleta y las reglas de material se cierran en la ronda 1, cuando haya referencias fijadas.
> Base medida: [research/laminas-analisis.md](research/laminas-analisis.md). Las láminas de `references/` son guía de lectura, no assets; son imágenes generadas sin rejilla de píxel real, así que las medidas de este documento son decisiones, no transcripciones.

## 1. La lectura en una frase

Interiores cotidianos casi a oscuras, donde islas de luz ámbar de sodio dejan ver materiales gastados con mucho detalle, y todo lo demás se hunde en un negro azulado.

Cuatro reglas que se derivan de las láminas:

1. **La luz es local y cálida; la sombra es fría.** No hay luz general.
2. **Contorno oscuro en todo lo que importa.** Personajes, props e interactuables se recortan con `#060507`.
3. **Materialidad antes que limpieza.** Juntas, manchas, desgaste y óxido; nada es liso.
4. **Lo raro es pequeño.** Una silla girada, una puerta entreabierta, una mancha: la inquietud sale de objetos corrientes fuera de sitio, no de sangre ni de monstruos en primer plano.

## 2. Medidas (desbloquean R-02)

| Dato | Valor | Nota |
|---|---|---|
| Resolución de diseño | 1280×720 (16:9) | GDD §1 |
| Resolución interna de render | **640×360** | Se escala ×2 a 1280×720 y a múltiplos enteros cuando el viewport físico lo permita. En móvil lo normal es una escala fraccionaria (≈ 2,6): ahí se usa un escalado *sharp-bilinear* que conserva el borde del píxel ([notas técnicas §3](research/render-notas-tecnicas.md)) |
| **Tamaño de tile** | **32×32 px** | Coincide con las láminas |
| Tiles visibles | 20 × 11,25 | Cámara por sala; un piso de las láminas mide unos 27–33 × 15–17 tiles |
| Un píxel de arte | 1 píxel interno | Sin rotación libre ni escalado fraccionario de sprites del mundo |
| Subcuadrícula de props | 16 px | Los props ocupan múltiplos de 16 px |

**Por qué 640×360 y no 1280×720 nativo:** con tiles de 32 px a resolución nativa se verían 40 × 22,5 tiles; en un móvil cada tile mediría unos 3 mm y Daniel sería ilegible. A ×2 el tile ronda los 6,5 mm.

### Celdas de sprite

| Sprite | Celda (px) | Ancla | Lectura |
|---|---|---|---|
| Daniel | 32×48 | Pies, centro-abajo (16, 44) | Algo más alto que un tile; cabeza y hombros sobresalen del tile que pisa |
| Vigía | 32×64 | Pies (16, 60) | Vertical y estrecho, más alto que Daniel |
| Sombra | 48×32 | Centro-abajo (24, 28) | Baja y ancha, pegada al suelo |
| Ana | 32×56 | Pies (16, 52) | Silueta quieta; nunca en pose de amenaza |
| Objetos recogibles | 16×16 | Centro | Sobre el suelo o sobre un mueble |
| Marca de palabra en pared | 64×32 | Centro | Sólo sobre cara de muro |

**Caja de colisión de Daniel (propuesta para `content/balance/player.json`, que es de Mario):** 14×10 px centrada en los pies. Cabe por un pasillo de 1 tile con holgura y permite que la cabeza tape parte del muro inferior.

### Muros en vista ¾

| Muro | Dibujo | Colisión |
|---|---|---|
| Norte (al fondo) | Cara frontal de 32 px + remate superior de 16 px | El tile de la cara |
| Laterales y sur | Sólo remate, 16 px de grosor visual | Tile completo |

Los sprites se ordenan por la Y de su ancla. El remate de un muro sur se dibuja por encima de Daniel cuando él está detrás. A validar en la ronda 1 con la primera sala en motor.

## 3. Reglas de píxel

- Contorno exterior de 1 px en `#060507` para personajes, props e interactuables. Los tiles de suelo no llevan contorno; llevan junta.
- Máximo 4–5 tonos por material, tomados de una sola rampa de la paleta.
- Sin suavizado en el borde exterior. Sin degradados suaves dentro de un asset.
- Tramado sólo en superficies grandes (agua, humo, cielo), nunca en personajes.
- El volumen se pinta con luz neutra desde arriba. **La luz cálida no se pinta en el asset:** la pone el motor. Un asset con brillo ámbar pintado se rechaza, salvo que sea una fuente de luz.
- Las fuentes de luz (lámpara, pantalla, llama, señal de salida) llevan una capa emisiva aparte que el motor no oscurece.

## 4. Paleta maestra v0

Cincuenta y cinco colores medidos en las láminas, en ocho rampas. Tabla completa con hex y rol en [research/laminas-analisis.md §3](research/laminas-analisis.md).

| Rampa | Colores | Uso |
|---|---|---|
| Neutros / hormigón | 10 | Estructura, muros, baldosa; incluye el negro de contorno `#060507` |
| Marrones cálidos | 9 | Madera, suelo cálido, cuero, cartón |
| Ámbar de luz | 8 | Sólo capas emisivas y color de luces del motor |
| Azul marino | 6 | Sombra, noche, hormigón frío |
| Verde azulado | 6 | Agua, pantallas, vapor |
| Fuego | 5 | Llama y brasa |
| Rojo y violeta | 6 | Señal, alerta, Ana |
| Daniel | 5 | Piel, pelo, chaqueta |

Añadidos de la v0, no medidos en las láminas, a confirmar en la ronda 1:

| Hex | Rol | Motivo |
|---|---|---|
| `#E6E2D8` | Blanco roto de interfaz y contorno de selección | Legibilidad sobre oscuro sin deslumbrar (skill `anti-slop-game`) |
| `#1f2a17`, `#3a5223`, `#6b8a34` | Plantas | Las láminas tienen plantas en todos los pisos y la medición no aisló sus verdes |
| `#3b3a22`, `#5a5630` | Chaqueta oliva de Daniel | En las láminas la chaqueta se lee oliva, no marrón; el cuantizado la mezcló con el brillo naranja |

La paleta se congela como `assets/palette.json` en la ronda 1. Desde entonces el verificador exige que el 100 % de los píxeles opacos de cada asset pertenezca a ella (spec R-03, AC-08). La conformidad se mide en los assets, no en la imagen final: la luz del motor mezcla colores a propósito.

## 5. Lectura por piso (borrador)

Cada piso se distingue por algo más que el color (spec R-03, AC-10).

| Piso | Dominante | Luz | Partículas | Material firma | Diferencia que no es color |
|---|---|---|---|---|---|
| 1. Lobby | Marrón cálido y hormigón | Ámbar abundante (10 % del cuadro); una luz de emergencia que parpadea | Polvo lento | Baldosa pequeña, madera de recepción, sofás | Espacio amplio y simétrico; muebles de espera |
| 2. Apartamentos | Azul marino y gris | Casi sin ámbar; luz fría de televisor por debajo de las puertas | Estática; polvo en el haz de la lámpara | Moqueta, papel pintado, puertas entreabiertas | Pasillo largo y repetido; marcas que sólo aparecen con la lámpara |
| 3. Servicio | Óxido y verde azulado | Poca (5 %); reflejos en el agua | Vapor, goteo | Tubería, rejilla, agua | Suelo que refleja; ruta partida por el agua |
| 4. Planta quemada | Hollín y naranja de fuego | La llama es la única luz; contraste máximo | Brasas que suben, humo | Escombro, viga caída, pared calcinada | Geometría rota; la luz se mueve |
| 5. Azotea | Azul de noche | Lámparas puntuales, baliza roja, luna | Lluvia, viento | Asfalto mojado, antena, parapeto | Único exterior; horizonte y cielo |

No hay lámina del piso 2 ni diseño de la Sombra: esta fila sale del GDD §5 y de la historia, y se valida con las referencias que se generen.

## 6. Lenguaje de luz

| Regla | Valor | Fuente |
|---|---|---|
| Oscuridad del cuadro (luminancia < 12 %) | 33–40 % | Medido en las láminas |
| Luminancia media | 21–26 % | Medido |
| Color de lámpara | `#f3a11c`, núcleo `#fadf9e`, halo `#dc701d` | Medido |
| Sombra | Nunca negro neutro: tiende a `#0f1019` | Medido |
| Caída de la luz | 4–5 bandas con tramado ordenado, no degradado continuo | Decisión de estilo |
| Parpadeo | Episodios ≤ 2 s, ≤ 3 destellos por segundo, nunca en una transición | GDD §4.4, spec R-03 |
| `Reducir parpadeo` | Sustituye los saltos por una variación lenta | GDD §4.4 |

**Capa de legibilidad.** Va por encima de la oscuridad y no se atenúa:

- Daniel: filo de luz propio que mantiene su silueta en la escena más oscura.
- Colisiones a 3 tiles o menos: el halo de Daniel las alcanza siempre.
- Interactuable seleccionado: contorno `#E6E2D8` más un marcador con forma (rombo sobre el objeto). Nunca sólo color.
- Salida: rótulo emisivo con forma de flecha.

Los valores numéricos (radios, intensidades, tiempos) viven en `content/balance/light.json`, no aquí.

## 7. Contraste mínimo

| Elemento | Mínimo | Estado |
|---|---|---|
| Texto y prompts | 4,5:1 | Fijado (`.claude/agents/visual.md`, skill `anti-slop-game`) |
| Silueta de Daniel contra su fondo, escena más oscura | 3:1 | Propuesto |
| Interactuable seleccionado | 3:1; con contraste reforzado 4,5:1 | Propuesto |

## 8. Áreas seguras de interfaz (sobre 1280×720)

| Zona | Caja | Contenido |
|---|---|---|
| Centro libre | 640×400 centrada | Nada de interfaz fija; aquí está Daniel |
| Inferior izquierda | 320×320, margen 24 px + área segura del dispositivo | Stick virtual |
| Inferior derecha | 320×240, margen 24 px + área segura | Uno o dos botones contextuales, ≥ 96 px, icono + verbo |
| Superior izquierda | 480×72 | Objetivo corto y última palabra, sólo cuando cambian |
| Superior derecha | 240×72 | Pausa, bitácora, configuración; ≥ 64 px |

Propuesta para `content/balance/ui.json`. Se valida en el móvil real al cerrar R-03.

## 9. Reglas de silueta

- **Daniel** es un civil: chaqueta gastada, mochila pequeña, lámpara reconocible en la mano. Nada táctico.
- **El Vigía** es una figura alta, estrecha y lenta. No es un guardia ni un soldado: sin casco, sin chaleco, sin arma. Las láminas lo dibujan como personal de seguridad; la historia manda.
- **La Sombra** es baja, ancha y rápida, sin rasgos. Se confunde con la oscuridad salvo por su borde.
- **Ana** nunca se lee como enemiga: quieta, de espaldas o de perfil, sin cono de visión ni rojo de alerta sobre ella.

## 10. Pendiente

| Qué | Quién | Cuándo |
|---|---|---|
| Validar que 640×360 y tile 32 cuadran con el escalado de R-01 | Mario | En la PR |
| Aceptar o cambiar la caja de colisión 14×10 | Mario | Antes de R-02 |
| Congelar la paleta y los añadidos | William | Ronda 1 |
| Validar muros ¾ y celdas en motor | William | Ronda 1 |
| Decidir si Daniel necesita 8 orientaciones dibujadas | William | Tras la ronda 1 |
| Áreas seguras en móvil real | Los dos | Cierre de R-03 |
