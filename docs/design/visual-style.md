# Estilo visual — Umbral

> **Estado:** v0.6 (2026-12-06; §6.1 fija como norma la lectura en oscuridad y el método de medida de la ronda 3). Base v0.5 (2026-12-05; corrige el muro norte de §3: remate de 8 px + cara de 56 px en `N6`, medido en la ronda 1). Base v0.4: añade rampas de albedo §5.1 ter y muro norte de 48 px (corregido en v0.5). Base v0.3: Fusiona la v0.2 de Mario con el análisis medido de las láminas ([research/laminas-analisis.md](research/laminas-analisis.md)). **Cambia la escala: tile de 32 px y 640 × 360 lógicos** (antes 16 px y 320 × 180); el motivo y lo que se pierde están en [§1](#1-escala-del-mundo-v03-tile-de-32-px-confirmado-por-visual) y la decisión queda abierta como VS-16 hasta que la confirmen los dos. Paleta base, contraste y áreas seguras de la v0.2 se conservan.
> **Dueño:** William (Visual). **Revisa:** Mario (viabilidad técnica: escalado, coste de render, que las medidas sirvan a R-01 y R-02).
> **Fuente de verdad:** este documento manda sobre medidas visuales. El GDD manda sobre reglas de juego; si chocan, va a [§10](#10-preguntas-abiertas). Las imágenes de `references/` son contexto de lectura, no reglas ni assets.
> Los valores de luz (intensidades, radios, tiempos de parpadeo) no van aquí: van en `content/balance/light.json` (M1.4). Aquí sólo la intención y los mínimos de legibilidad que esos valores deben cumplir.

## 1. Escala del mundo (v0.3; tile de 32 px confirmado por Visual)

| Parámetro | Valor | Nota |
|---|---|---|
| Tamaño de tile | **32 × 32 px** | Unidad de mapa, colisión y diseño de salas. Los props se alinean a una subcuadrícula de 16 px |
| Resolución lógica base | **640 × 360 px** | 20 × 11,25 tiles visibles; 16:9. El campo de visión es el mismo que en la v0.2 |
| Resolución de diseño | 1280 × 720 | = resolución lógica × 2 (1 px lógico = 2 u de diseño; 1 tile = 64 u, igual que en la v0.2) |
| Escalado | **Entero cuando pierde ≤ 8 % de pantalla; si no, fraccionario con *sharp-bilinear*** | El escalado fraccionario ingenuo deforma los píxeles; el *sharp-bilinear* mantiene el borde nítido y reparte el error en una franja de menos de 1 px físico ([notas técnicas §3](research/render-notas-tecnicas.md)) |
| Filtro de textura | Nearest neighbour | Sin suavizado en sprites ni tiles |
| Posición en pantalla | Redondeada a píxel lógico al dibujar | La simulación puede usar decimales; el render no |

**Por qué 32 px y no 16.** El encargo pide píxel art detallado y expresivo y nombra las láminas de `references/` como referencia principal de resolución y tratamiento del píxel; las láminas declaran tile de 32 × 32. A 16 px, Daniel mide 16 × 24: no caben la barba, la mochila ni la lámpara que lo hacen reconocible, y los materiales (junta, óxido, desgaste) se quedan en dos o tres píxeles. El campo de visión no cambia: son los mismos 20 × 11,25 tiles.

**Lo que se pierde respecto a la v0.2** (argumentos de Mario, que siguen siendo ciertos):

- **Coste de arte.** Cada asset tiene cuatro veces más píxeles. Se asume porque el kit se produce generando y ajustando a rejilla, no pintando a mano; si esa vía falla en la ronda 1, se vuelve a 16 px.
- **Escalado entero.** Con 180 px de alto los saltos enteros son finos y casi no se desperdicia pantalla; con 360 px, un móvil con la barra del navegador visible queda en ×2,5. Por eso esta versión admite escala fraccionaria con *sharp-bilinear*.
- **Contorno en móvil.** A ×2,6 un píxel lógico mide algo menos de 1 px CSS en un móvil de DPR 3; el contorno de 1 px es más fino que en la v0.2. Se compensa con la capa de legibilidad ([§6](#6-luz-y-legibilidad-intención)) y se comprueba en el móvil real.

## 2. Pantallas anchas y área segura

- La **altura lógica es fija (360 px)**.
- **Escala máxima** `K = min(alto / 360, ancho / 640)`, con `alto` y `ancho` = viewport visible × `devicePixelRatio` (no la pantalla entera: la barra del navegador resta alto). Si `⌊K⌋` pierde como mucho un 8 % frente a `K`, se usa `⌊K⌋`; si no, se usa `K` con *sharp-bilinear*.
- El **ancho lógico es variable, entre 640 y 800 px** (propuesta heredada de la v0.2, ver VS-01): `ancho lógico = min(800, ⌊ancho / escala⌋)`. En pantallas más anchas que 16:9 (20:9 es habitual en Android), el jugador ve más sala hacia los lados; no se recorta arriba ni abajo.
- **Área segura de juego:** los 640 × 360 centrales. Todo lo crítico (puertas, interactuables obligatorios, salidas de un encuentro) debe caber en un encuadre de 640 px de ancho alrededor de Daniel.
- El sobrante se rellena con barras negras (`N0`), que forman parte de la atmósfera.
- **Muesca (notch) y esquinas redondeadas:** el mundo puede quedar bajo la muesca porque esa franja es la parte variable (más allá de los 640 centrales). La UI, en cambio, respeta siempre `env(safe-area-inset-*)` ([§8](#8-áreas-seguras-de-ui)). Comprobación: en el iPhone de la tabla, los 640 centrales empiezan a 306 px físicos del borde y la muesca ocupa unos 141.

Ejemplos (área disponible en horizontal, px físicos → escala → ancho lógico visible):

| Área disponible | Escala | Ancho lógico | Sobrante |
|---|---|---|---|
| 1280 × 720 | ×2 | 640 | — |
| 1920 × 1080 | ×3 | 640 | — |
| 2400 × 1080 (Android 20:9, pantalla completa) | ×3 | 800 | — |
| 2532 × 1170 (iPhone 6,1″, pantalla completa) | ×3 (K = 3,25; pierde 7,7 %) | 800 | 90 px de alto; 132 px de ancho (66 por lado) |
| 2400 × 900 (Android 20:9 con barra de Chrome visible) | ×2,5 fraccionario (×2 perdería 20 %) | 800 | 400 px de ancho (200 por lado) |
| 1334 × 750 (iPhone SE, pantalla completa) | ×2 (K = 2,08) | 667 | 30 px de alto |
| 1366 × 768 (portátil, sin barra) | ×2 (K = 2,13) | 683 | 48 px de alto |
| 2732 × 2048 (iPad 12,9″, 4:3) | ×4 (K = 4,27) | 683 | 608 px de alto |

## 3. Personajes y objetos

| Elemento | Sprite | Hitbox de colisión | Nota |
|---|---|---|---|
| Daniel | 32 × 48 px | 20 × 12 px en los pies | La hitbox baja y estrecha permite deslizarse por esquinas (CU-02) y pasar por pasillos de 1 tile con 6 px de holgura por lado. Ancla en los pies (16, 44) |
| Vigía | 32 × 64 px | 24 × 16 px en los pies | Más alto que Daniel: silueta vertical |
| Sombra | 48 × 32 px | 24 × 20 px | Baja y ancha, pegada al suelo; bordes difusos; nunca invisible del todo (pilar 4) |
| Ana (propuesta v0.2) | 32 × 48 px | Ninguna hostil | Escala humana, igual que Daniel; sin forma de amenaza |
| Objetos recogibles | 32 × 32 px máx. (lo habitual, 16 × 16) | Rango de interacción, no colisión | Contorno o brillo que destaque con luz mínima |
| Mobiliario | Múltiplos de 16 px | Ajustada a la base visible | La parte alta (respaldo, estantería) no colisiona: profundidad 3⁄4 |

- **Orden de dibujo:** por la Y de la base de cada entidad (los pies), para que Daniel pase por delante y por detrás del mobiliario.
- **Contorno:** 1 px oscuro (`N0`) en personajes e interactuables.
- **Velocidades, rangos y radios:** se definen en tiles en `content/balance/`, no aquí. La hitbox de Daniel (20 × 12, pendiente de VS-12 y VS-01) es la propuesta de Visual para `content/balance/player.json` (archivo del rol Desarrollo, PLAN §2).

### Reglas de silueta

Cada figura se reconoce por su forma en negro sobre gris, sin color.

| Figura | Forma que la identifica | Prohibido |
|---|---|---|
| Daniel | Bloque medio, cabeza descubierta, bulto de mochila pequeña a la espalda (visible de lado y de espaldas), punto claro de la lámpara en la mano | Casco, chaleco táctico, armas, hombreras: es civil |
| Vigía | Vertical y estrecho, 16 px más alto que Daniel, visor emisivo `R2` | Mochila, lámpara cálida. Tampoco casco, chaleco ni arma: la historia lo describe como un eco, no como un guardia, aunque las láminas lo dibujen como personal de seguridad |
| Sombra | Baja y ancha, borde irregular, contorno `S2` visible dentro del halo de Daniel | Forma erguida; desaparecer del todo |
| Ana | Humana, quieta o lenta, pelo largo, luz propia fría `A1` | Rojo `R2`, cono de visión, acercamiento rápido, postura de ataque, aparecer junto a una amenaza con la misma paleta |

- **Oclusión:** si un objeto tapa más de un tercio de Daniel, se dibuja su contorno de 1 px en `N7` por encima del objeto. Daniel nunca desaparece detrás del decorado.

### Muros en vista 3⁄4 (v0.3, a validar en la ronda 1)

| Muro | Dibujo | Colisión |
|---|---|---|
| Norte (al fondo) | **Remate de 8 px** (filas 0–6 de remate claro `C3`/`C4`/`N6` + fila 7 de contacto oscuro) + **cara frontal de 56 px** (`N6`, como en la referencia de albedo): 64 px, dos tiles. Puertas y ventanas de 32 × 48 dentro de la cara | Las dos filas de tile que ocupa |
| Laterales y sur | Sólo tapa (`muro_tapa`), 16 px de grosor visual. El remate del muro norte continúa por estas tapas: la sala se cierra con la misma pieza | Tile completo |

La tapa de un muro sur se dibuja por encima de Daniel cuando él está detrás; entonces aplica la regla de oclusión de arriba.

**Origen de la medida (v0.5).** El crítico de Estilo midió las referencias fijadas en la ronda 1: [docs/qa/rondas/ronda-1/estilo.md](../qa/rondas/ronda-1/estilo.md), «Pregunta 3: remate del muro norte (8 + 56 frente a 16 + 48)» y hallazgo ES-8. Ninguna referencia llega a un remate de 16 px. La guía se corrige al kit, no al revés. Antes decía cara de 48 px en `N3` y tapa de 16 px en `N6`.

**Sin alinear todavía con esta corrección:** los roles de `N3` y `N6` en [§5.1](#51-paleta-base-25-colores), la fila de colisiones de [§6](#6-luz-y-legibilidad-intención), el par `N6` sobre `N3` de [§7.2](#72-pares-medidos) y el texto de [VS-19](#10-preguntas-abiertas) siguen describiendo 48 + 16 con cara `N3`.

### Reglas de píxel (v0.3)

- Un píxel de arte es un píxel lógico. Sin rotación libre ni escalado fraccionario de sprites del mundo.
- Máximo 4–5 tonos por material, de una sola rampa. Sin suavizado en el borde exterior ni degradados suaves dentro de un asset.
- Tramado sólo en superficies grandes (agua, humo, cielo), nunca en personajes.
- **El asset se pinta con luz plana.** La luz cálida y las sombras proyectadas las pone el motor; un asset con brillo ámbar pintado se rechaza, salvo que sea una fuente de luz. Las láminas llevan la luz pintada: es su atmósfera, no su método.
- Las fuentes de luz (lámpara, pantalla, llama, señal de salida) llevan una capa emisiva aparte.

## 4. Capas de render

1. **Mundo** (tiles, entidades, luz): se dibuja a 640 × 360 lógicos y se escala según [§2](#2-pantallas-anchas-y-área-segura).
2. **Interfaz** (HUD, botones táctiles, bitácora, textos, terminales): se dibuja a **resolución nativa del dispositivo**, no a la lógica.
   - Motivo: a resolución lógica un texto legible ocupa demasiado y no cumple "Texto con tamaño aumentado" (GDD §7).
   - El encargo pide que todo lo que se ve en el juego pase por WebGL. Queda por decidir si la interfaz nativa se dibuja también en WebGL o como capa HTML (VS-15).
   - Los botones táctiles miden al menos 48 × 48 px CSS.
3. **Luz:** la máscara de oscuridad se calcula a resolución lógica, para que los bordes de luz también sean pixelados y coherentes con el arte.

**Marcas emisivas.** Tres cosas se dibujan sin oscurecer, por encima de la máscara de luz: la marca del interactuable seleccionado, la señal de salida y el visor del Vigía. Así su contraste no depende de la luz ambiente ni del parpadeo.

## 5. Paleta

### 5.1 Paleta base (25 colores)

Los colores de material del mundo (`N2`–`N7`, `W1`–`W3`) se pintan a su valor pleno; la capa de luz los oscurece. Los contrastes de [§7](#7-contraste-mínimo) se calculan sobre estos valores plenos.

| ID | Hex | Rol |
|---|---|---|
| `N0` | `#0B0D12` | Oscuridad total, vacío fuera de la sala, barras, contorno de 1 px |
| `N1` | `#161921` | Sombra profunda; fondo de paneles y botones de UI |
| `N2` | `#22252D` | Sombra media, juntas |
| `N3` | `#2E2F36` | Cara frontal de muro |
| `N4` | `#45444A` | Suelo oscuro, variación |
| `N5` | `#62605A` | Suelo base (valor medio) |
| `N6` | `#8C877C` | Tapa de muro, suelo claro; texto terciario |
| `N7` | `#B9B2A4` | Brillos de material; texto secundario; contorno de oclusión |
| `N8` | `#E6E2D8` | Texto principal e iconos de UI (nunca `#FFFFFF`) |
| `W1` | `#6B4A2E` | Madera, mochila |
| `W2` | `#A8652F` | Ámbar profundo, latón |
| `W3` | `#E0A24A` | Luz cálida: apliques, lente de la lámpara; franjas de riesgo (con `N0`) |
| `W4` | `#F2D58A` | **Reservado:** interactuable (anillo de selección, brillo de aproximación) y verbo resaltado del prompt |
| `R1` | `#5A1A22` | Rojo oscuro: manchas, fondo de icono de peligro |
| `R2` | `#C8323C` | **Reservado:** peligro (visor y cono del Vigía, icono de peligro) |
| `G1` | `#1F5E3F` | Carcasa de la señal de salida |
| `G2` | `#3FBF7F` | **Reservado:** salida y escalera habilitada (pictograma) |
| `D1` | `#4A4A30` | Chaqueta de Daniel, sombra |
| `D2` | `#6E6B42` | Chaqueta de Daniel, oliva gastado |
| `D3` | `#C08A64` | Piel |
| `D4` | `#2B2018` | Pelo y barba |
| `S1` | `#2A1E33` | **Reservado:** cuerpo de la Sombra |
| `S2` | `#6B5A86` | **Reservado:** contorno visible de la Sombra |
| `A1` | `#A9C7D9` | **Reservado:** luz propia de Ana |
| — | — | La lámpara de Daniel usa `N6` (cuerpo) y `W3` (lente) |

**Colores reservados.** `W4`, `R2`, `G2`, `S1`, `S2` y `A1` sólo se usan para su rol. El decorado no los usa nunca. Así «amarillo pálido» significa siempre «se puede usar», «rojo vivo» siempre «peligro» y «verde» siempre «salida». Aun así, cada uno va acompañado de una forma ([§7.3](#73-nunca-sólo-color)).

### 5.1 bis Rampas de material medidas (v0.3)

El análisis de las láminas midió 55 colores en ocho rampas (hormigón, marrones, ámbar de luz, azul marino, agua, fuego, rojo y violeta, Daniel): [research/laminas-analisis.md §3](research/laminas-analisis.md). Sirven para pintar materiales con el detalle de las láminas; la tabla de arriba sigue mandando en significado (reservados, texto, contraste).

| Dato medido | Valor | Relación con la base |
|---|---|---|
| Negro más profundo de las láminas | `#060507` | Más oscuro que `N0` (`#0B0D12`). Se mantiene `N0` como contorno: los pares de [§7.2](#72-pares-medidos) están calculados con él |
| Lámpara | `#f3a11c`, núcleo `#fadf9e`, halo `#dc701d` | Más saturada que `W3` (`#E0A24A`). Se usa como color de luz del motor, no como color de asset |
| Madera y suelo cálido | `#5b2d16`, `#794223`, `#8c4823` | Amplían `W1`–`W2` |
| Agua | `#09303d`, `#08576c`, `#1e6778` | Coinciden con los acentos del piso 3 |
| Fuego | `#a33909`, `#d75e0b`, `#ea7b10` | Coinciden con los acentos del piso 4 |
| Rojo y violeta de Ana en la lámina del piso 5 | `#c24e4d`, `#89536c` | **No se adoptan** (VS-07): Ana usa `A1` |

En la ronda 1 las dos fuentes se reconcilian en un único `assets/palette.json` (base + rampas, con ID). Desde entonces el verificador exige que el 100 % de los píxeles opacos de cada asset pertenezca a él (spec R-03, AC-08). La conformidad se mide en los assets, no en la imagen final: la luz del motor mezcla colores a propósito.


### 5.1 ter Rampas de albedo (v0.4)

La paleta base no alcanza para pintar materiales con luz plana: al cuantizar, la tapicería roja caía en ámbar y las juntas de baldosa en naranja. Estas rampas se midieron (k-medias en OKLab) sobre las hojas de luz plana del kit del piso 1 y entran en `assets/palette.json` como colores de asset. No son semánticas: ninguna sustituye a un color reservado.

| ID | Hex | Uso |
|---|---|---|
| `T1`–`T4` | `#41222A` `#5A3035` `#794447` `#8E5753` | Tapicería (sofás y sillones) |
| `P1`–`P2` | `#555830` `#818542` | Hojas de planta |
| `C1`–`C4` | `#726F67` `#A19786` `#ADA498` `#D6CBB7` | Hormigón medio, baldosa clara, remate, papel |
| `M4`–`M5` | `#916544` `#A07947` | Madera clara, cartón |
| `B1`–`B2` | `#4F3E32` `#7F624F` | Ladrillo |
| `K1` | `#3C4650` | Moqueta y cristal fríos |
| `D5`–`D6` | `#DF9362` `#68553F` | Piel en luz; mochila y cuero |

Los assets normales se cuantizan contra la paleta **sin** los reservados (`W4`, `R2`, `G2`, `S1`, `S2`, `A1`), para que un prop no pueda caer por accidente en un color semántico.

### 5.2 Acento por piso (borrador)

Cada piso añade 3–4 colores propios a la base y puede teñir la rampa de neutros, sin pasar de **24 colores de entorno por piso** más los colores comunes (Daniel, reservados y UI). La paleta completa de cada piso se cierra con su receipt (R-06, R-07, R-08); los pares de [§7.2](#72-pares-medidos) deben seguir cumpliendo tras el tinte.

| Piso | Lectura | Luz dominante | Acentos propios | Apoyo en referencias |
|---|---|---|---|---|
| 1. Lobby | Oficina cálida y gastada; emergencia | Apliques ámbar (`W3`) y luz de emergencia | `#2F8A8C` monitores de seguridad · `#7A2E2A` burdeos de tapicería · `#A37B52` mostrador de recepción | «Piso 1»: ámbar, madera, monitores turquesa |
| 2. Apartamentos | Doméstico y frío; pasillo largo | Luz de televisor; la lámpara revela marcas | `#6F8FB0` luz de TV · `#8A7A62` papel pintado desvaído · `#D9D2BE` tiza de las marcas | Sin referencia: borrador sin apoyo visual |
| 3. Servicio | Industrial y húmedo | Apliques ámbar sobre agua fría | `#B0663A` cobre de tuberías · `#2E7F86` agua · `#8FD0CF` reflejo del agua · `#C9D3D6` vapor | «Industrial Service Floor»: cobre, agua turquesa, franjas de riesgo |
| 4. Planta quemada | Casi monocromo: hollín y naranja | El fuego es la luz principal | `#E8692C` fuego · `#F2A53A` brasa · `#1A1414` hollín · `#4F4747` humo y ceniza | «Planta quemada»: negro y naranja |
| 5. Azotea | Exterior abierto, noche, lluvia; único piso sin techo | Cielo frío; luz de baliza lejana | `#1C2740` cielo · `#3E5A7A` lluvia y charcos · `#6C8CA8` reflejo frío | «Rooftop»: azul nocturno y lluvia. Se descarta su rojo para Ana ([§10](#10-preguntas-abiertas)) |

**Lo que distingue a cada piso sin el color** (spec R-03, AC-10):

| Piso | Partículas | Material firma | Diferencia de forma o de luz |
|---|---|---|---|
| 1. Lobby | Polvo lento | Baldosa pequeña, madera de recepción, sofás | Espacio amplio y simétrico; la luz más abundante (10 % del cuadro en la lámina) |
| 2. Apartamentos | Estática; polvo en el haz de la lámpara | Moqueta, papel pintado, puertas entreabiertas | Pasillo largo y repetido; luz que sale por debajo de las puertas |
| 3. Servicio | Vapor, goteo | Tubería, rejilla, agua | Suelo que refleja; ruta partida por el agua |
| 4. Planta quemada | Brasas que suben, humo | Escombro, viga caída, pared calcinada | Geometría rota; la luz se mueve |
| 5. Azotea | Lluvia, viento | Asfalto mojado, antena, parapeto | Único exterior: horizonte y cielo |

Reglas para los acentos:
- El fuego del piso 4 se distingue de la luz cálida por **forma y animación** (llama sobre baldosa quemada, colisión visible), no sólo por el naranja.
- El vapor del piso 3 nunca tapa a Daniel: se dibuja semitransparente o por debajo de él, y su contorno sigue visible.
- La tiza del piso 2 no es un interactuable: no lleva anillo `W4`.

## 6. Luz y legibilidad (intención)

Oscuro pero legible. Lo que sigue son **requisitos que deben cumplir los valores de `light.json`**, no los valores.

| Siempre distinguible | Cómo se garantiza |
|---|---|
| Daniel | El halo deja a plena luz el suelo bajo sus pies, así su contorno `N0` destaca sobre `N5` (3,1:1). Además lleva tres puntos claros: cara `D3`, manos y lente de la lámpara `W3`. Contorno `N7` cuando algo lo tapa ([§3](#reglas-de-silueta)) |
| Colisiones a ≤ 3 tiles (96 px lógicos, R-03 AC-01) | Por sus **bordes**, no por luz en el suelo: contorno `N0` frente al suelo y canto claro dentro del objeto en el lado que mira a Daniel. Norma y método en [§6.1](#61-norma-de-lectura-en-oscuridad-fijada-tras-la-ronda-3). Ver muro en [§7.2](#72-pares-medidos) |
| Interactuable seleccionado | Marca emisiva por encima de la luz: anillo `W4` de 1 px pegado al contorno `N0` y una marca de selección (corchetes en las esquinas) |
| Salida (escalera, puerta de piso) | Señal emisiva `G2` con pictograma: flecha si está abierta, barras o candado si no. Se distingue por la forma, no por verde frente a rojo |
| Peligro inmediato | Vigía: visor emisivo `R2` y cono con borde discontinuo. Sombra: contorno `S2` dentro del halo. Fuego: llama animada y su propio resplandor |

- **Luz ambiente mínima** (GDD §4.4): fuera del halo, las tapas de muro siguen visibles como forma tenue; la sala nunca es negro plano donde el jugador camina.
- **El parpadeo no toca lo crítico:** los episodios de parpadeo afectan sólo a la luz de emergencia y al ambiente. El halo de Daniel y las marcas emisivas no parpadean nunca.
- **Contraste reforzado** (ajuste `highContrastInteractables`, R-03 AC-05): el anillo de selección pasa a triple, `N0`–`W4`–`N0`; los corchetes se ven siempre en el seleccionado; los interactuables no seleccionados dentro de rango reciben su anillo `W4` de 1 px; y el seleccionado pulsa despacio (periodo ≥ 1,5 s; el valor exacto va a `content/balance/ui.json`). Con `Reducir parpadeo`, el pulso se sustituye por anillo fijo: la información ya la llevan forma y contorno.
- **Cono de la lámpara:** tinte `W3`. Revela marcas, no cambia los colores reservados.

**Objetivos medidos en las láminas (v0.3).** Orientan los valores de `light.json`; no sustituyen a los mínimos de arriba. Donde choquen con [§6.1](#61-norma-de-lectura-en-oscuridad-fijada-tras-la-ronda-3), manda §6.1.

| Dato | Valor medido |
|---|---|
| Parte del cuadro con luminancia < 12 % | 33–40 % |
| Luminancia media del cuadro | 21–26 % |
| Parte del cuadro con luz cálida | 10 % (piso 1), 5–7 % (pisos 3–5) |
| Sombra | Nunca negro neutro: tiende al azul (`#0f1019`) |

La caída de la luz se resuelve en 4–5 bandas con tramado ordenado, no en degradado continuo, para que el borde de la luz sea coherente con el arte.

### 6.1 Norma de lectura en oscuridad (fijada tras la ronda 3)

Decisión de Mario tras la [ronda 3](../qa/rondas/ronda-3/diagnostico.md): el planteamiento y el método de medida de esa ronda quedan **fijados como norma**. Las rondas siguientes sólo ajustan parámetros de `content/balance/light.json`; no cambian el planteamiento ni el método.

| Norma | Qué exige | Cómo se mide |
|---|---|---|
| **Obstáculos legibles por bordes** | El suelo no se ilumina para leer los obstáculos. Cada muro o prop con huella se separa del suelo por su contorno `N0` y, en el lado que mira a Daniel, por un canto claro de 1 px **dentro** del objeto, en el tono más claro de la rampa de su material (`C3`/`C4` hormigón, `M5` madera, `T4` tapicería; en el muro norte, la fila inferior de su cara). Nunca sobre el suelo ni en `N8`: el contorno claro por fuera queda reservado al anillo `W4` del seleccionado (ES-201) | En gris, ningún píxel de suelo junto a un obstáculo sube por efecto del borde; el canto más claro se separa de `W4` |
| **Contraste ≥ 3:1 a ≤ 3 tiles** | El peor obstáculo a ≤ 3 tiles (96 px lógicos) de los pies de Daniel da ≥ 3:1 frente al suelo, después de aplicar la luz | Franja interior del obstáculo frente a franja de suelo contigua, **por lado**; cuenta el peor lado. A brillo pleno. El dato al 50 % se informa como luminancia lineal × 0,5 (la prueba perceptiva de AC-01 sigue siendo en el móvil, [§7.4](#74-cómo-se-mide-qa)) |
| **Charco de luz alrededor de Daniel** | Luz de lectura limitada: meseta junto a Daniel y caída en 4–5 bandas tramadas; no inunda la sala. El suelo pegado a Daniel queda lo bastante claro para su silueta (§6, fila Daniel) | Radios en `light.json` (`playerBeacon`, `playerCoreBeacon`). Valores de la ronda 3: meseta 48 px y borde a 100 px; núcleo de 40 px |
| **≈ 90 % del cuadro en oscuridad** | En la escena más oscura, la mayor parte del cuadro es oscuridad con focos, no sala iluminada | M4 de la [rúbrica](../qa/rondas/RUBRICA.md): % de píxeles del cuadro completo con luminancia relativa < 0,05 en `worst-case-dark-piso-1`. Objetivo 90 %, margen ±5 pt. Se informa junto a la parte del cuadro con L > 0,1 (ronda 3: 89,9 % y 6,6 %) |

Los contrastes se miden con el método de los críticos de la ronda 3: silueta segmentada frente a una banda de 2–6 px para Daniel; anillo y señal de salida como líneas frente a sus píxeles contiguos.

## 7. Contraste mínimo

### 7.1 Umbrales

| Qué | Mínimo | Objetivo |
|---|---|---|
| Texto y prompts (UI) | **4,5:1** contra su fondo inmediato | ≥ 7:1 en prompts y notas |
| Elementos gráficos críticos (contorno de Daniel, muro próximo, anillo del interactuable, señal de salida, figura de amenaza) | **3:1** contra lo que tienen al lado, medido **después** de aplicar la luz | — |
| Texto sobre el mundo | No existe: todo texto va sobre un fondo `N1` opaco o casi opaco (α ≥ 0,9; α = 1 con «fondo opaco») | — |

### 7.2 Pares medidos

Ratios WCAG calculados sobre los hex de [§5.1](#51-paleta-base-25-colores), redondeados a la décima.

| Par | Ratio | Uso | Mínimo |
|---|---|---|---|
| `N8` sobre `N1` | 13,6:1 | Texto principal en panel | 4,5 |
| `N7` sobre `N1` | 8,3:1 | Texto secundario | 4,5 |
| `N6` sobre `N1` | 4,9:1 | Texto terciario (nunca información crítica) | 4,5 |
| `W4` sobre `N1` | 12,3:1 | Verbo resaltado en prompt | 4,5 |
| `N8` sobre `N0` | 15,0:1 | Texto sobre barras | 4,5 |
| `N0` sobre `N5` | 3,1:1 | Contorno de Daniel y línea de contacto del muro sobre suelo a plena luz | 3 |
| `N6` sobre `N3` | 3,7:1 | Tapa frente a cara de muro | 3 |
| `W4` sobre `N5` | 4,4:1 | Anillo del interactuable sobre suelo a plena luz | 3 |
| `W4` sobre `N0` | 13,6:1 | Anillo del interactuable en oscuridad | 3 |
| `G2` sobre `N0` | 8,3:1 | Señal de salida | 3 |
| `R2` sobre `N0` | 3,7:1 | Visor del Vigía | 3 |
| `S2` sobre `N0` | 3,2:1 | Contorno de la Sombra | 3 |
| `A1` sobre `N0` | 11,0:1 | Ana | 3 |
| `D3` sobre `N0` | 6,5:1 | Cara de Daniel | 3 |

**Margen ajustado:** `N0`/`N5` (3,1:1) y `S2`/`N0` (3,2:1) apenas pasan. Si un piso oscurece su suelo base o la Sombra, hay que volver a medirlos. El suelo bajo el halo debe tener luminancia relativa ≥ 0,112 para que el contorno `N0` llegue a 3:1.

**Doble anillo.** El interactuable siempre combina una línea oscura (`N0`) y una clara (`W4`). Contra cualquier fondo, una de las dos cumple 3:1.

### 7.3 Nunca sólo color

| Información | Color | Además |
|---|---|---|
| Se puede usar / seleccionado | `W4` | Anillo, corchetes, pulso lento; prompt con icono + verbo |
| Peligro | `R2` | Visor, cono con borde discontinuo, audio de alerta |
| Salida abierta / cerrada | `G2` | Pictograma: flecha frente a barras o candado |
| Sombra cerca | `S2` | Contorno irregular bajo, audio |
| Ana | `A1` | Silueta humana quieta, sin cono |
| Muro / suelo | Valor (claro/oscuro) | Tapa + cara + línea de contacto: tres franjas |

Rojo `R2` y verde `G2` también se separan por luminancia (0,15 frente a 0,40; 2,3:1 entre sí) y por forma, lo que cubre a jugadores con daltonismo rojo-verde.

### 7.4 Cómo se mide (QA)

1. Captura de pantalla en el dispositivo Primario ([docs/qa/dispositivos.md](../qa/dispositivos.md)) en la sala más oscura, con y sin contraste reforzado, con y sin `Reducir parpadeo`.
2. Se toman los píxeles de cada par crítico (contorno de Daniel y suelo contiguo, muro a 3 tiles, anillo y su fondo, señal de salida) y se calcula el ratio WCAG.
3. La prueba perceptiva de R-03 AC-01 (brillo al 50 %) se hace además en el propio móvil: una captura no reproduce el brillo de la pantalla.

## 8. Áreas seguras de UI

La UI va a resolución nativa, así que sus medidas están en **px CSS**, ancladas a las esquinas del **área segura del viewport** (viewport menos `env(safe-area-inset-*)`), no al rectángulo del mundo. En pantallas anchas los controles caen sobre las barras laterales y tapan menos escena.

### 8.1 Zona central protegida

Rectángulo de **288 × 184 px lógicos (9 × 5,75 tiles)** centrado en los 640 × 360 centrales; px lógicos x 176–464, y 88–272; en coordenadas de diseño 1280×720, x 352–928, y 176–544. Con la cámara centrada en Daniel cubre 4,5 tiles a cada lado y unos 2,9 arriba y abajo. **Ningún elemento persistente de UI entra en ella.** Sólo pueden cruzarla elementos transitorios de ≤ 2 s (p. ej., la palabra recogida, 1,5 s según GDD §4.6), y nunca sobre el rectángulo de Daniel.

### 8.2 Medidas (táctil, horizontal)

| Elemento | Posición (desde el borde del área segura) | Tamaño |
|---|---|---|
| Stick: zona de activación | Mitad izquierda del área segura, menos la franja superior de 72 px | — |
| Stick: base | Flotante: aparece donde se apoya el pulgar. Se desplaza lo justo para quedar entera dentro del área segura | Radio 56 px (Ø 112); mando radio 24 px |
| Stick: indicador en reposo | Centro a 88 px del borde izquierdo y 88 del inferior | Igual que la base, a baja opacidad |
| Botón `Interactuar` (principal) | Centro a 84 px del borde derecho y 100 del inferior | Ø 72 px |
| Botón de defensa / empuje (secundario) | Centro a 168 px del borde derecho y 44 del inferior | Ø 52 px |
| Botón de lámpara (contextual) | Centro a 72 px del borde derecho y 196 del inferior | Ø 60 px |
| Iconos superiores derechos: pausa, bitácora, configuración | Margen 16 px arriba y a la derecha; separación 8 px | Área táctil 48 × 48 cada uno; icono visible 28 px |
| Objetivo y palabra reciente (superior izquierda) | Margen 16 px arriba y a la izquierda | Ancho máx. 240 px; objetivo en 1 línea; palabra debajo, sólo 1,5 s |

- **Área táctil mínima:** 48 × 48 px CSS; separación mínima entre áreas: 8 px. Los tres botones de la tabla están separados entre 30 y 39 px.
- **Radio del stick:** 56 px CSS, valor adoptado (decisión de Mario, 2026-12-05; se retira el 60 de D-01). El valor vive sólo en `content/balance/input.json` (`stickRadiusCssPx`, `stickDeadZoneRatio`; archivo del rol Desarrollo) y este documento lo cita.
- **Comprobación:** con estas medidas, en un viewport 16:9 de 533 × 300 px CSS sin barras (escala ×2,5, DPR 3: el caso más justo), ningún control persistente entra en la zona central; la holgura más corta es de 2–3 px (botón de empuje y stick en reposo). En viewports más anchos o más altos la holgura crece. Por debajo de ese tamaño, ver [§10](#10-preguntas-abiertas).
- **El stick flotante sí puede entrar en la zona central** si el jugador apoya el pulgar ahí. En ese caso la base se dibuja sólo como anillo, sin relleno y a ≤ 50 % de opacidad.
- **Daniel bajo un control:** cuando la cámara se detiene en el borde de la sala, Daniel puede llegar a una esquina. Si el rectángulo de Daniel o del interactuable seleccionado cruza un control, ese control baja a opacidad reducida y sigue respondiendo al toque.
- **Escritorio:** sin pantalla táctil, el stick y los botones no se dibujan; los iconos superiores siguen, clicables con ratón.

### 8.3 Texto y botones

- **Fuente:** sans legible, nítida, renderizada a resolución nativa. Nada de fuentes «de horror» ni texto pixelado escalado desde la resolución lógica. Las letras pintadas en el mundo (rótulos, palabras en paredes) son arte, no texto de UI.
- **Tamaños mínimos (px CSS):** texto de cuerpo (notas, bitácora) 16, interlineado 1,4; objetivo 16; verbo del prompt 18; glifo o icono del prompt 24; alto de la placa del prompt 32; etiqueta de botón táctil 14 en negrita. Con «Texto con tamaño aumentado» (GDD §7), todo +25 %.
- **Botones táctiles:** icono + verbo, nunca sólo icono (GDD §7). El verbo va sobre una placa `N1` opaca, `N8` (13,6:1). En reposo: anillo `N6` y fondo `N1` translúcido. Pulsado: anillo más grueso y el botón encoge un poco; el estado no se marca sólo con color.
- **Prompt contextual:** formato `[glifo] Verbo`, enlazado a un ID de acción (`action.interact`), nunca con la tecla escrita. En táctil, el verbo lo lleva el propio botón. Ubicación y comportamiento exactos en `docs/design/ui.md` (M2.1).
- **Foco de teclado** en menús: borde `W4` de 2 px **y** cambio de forma (marcador lateral), no sólo color.

## 9. Pendiente (rol Visual)

- [x] Paleta base y acentos de interacción comunes ([§5.1](#51-paleta-base-25-colores)).
- [ ] Paleta completa por piso (máx. 24 colores de entorno por piso + comunes). Borrador en [§5.2](#52-acento-por-piso-borrador); se cierra con R-06, R-07 y R-08.
- [x] Contraste mínimo de interactuables con la luz ambiental mínima ([§6](#6-luz-y-legibilidad-intención), [§7](#7-contraste-mínimo)).
- [x] Áreas seguras de UI ([§8](#8-áreas-seguras-de-ui)).
- [ ] Velocidad de animación (fps de sprite) y número de frames por ciclo.
- [ ] Estilo de parpadeo y su versión con `Reducir parpadeo` (los límites de legibilidad de §6 ya aplican).
- [ ] Hoja de tiles temporal de 32 px para el lobby (insumo de R-02 y R-03).
- [ ] `assets/palette.json`: reconciliar base y rampas medidas (ronda 1).
- [ ] Validar en motor los muros 3⁄4 y las celdas de sprite (ronda 1).

## 10. Preguntas abiertas

| ID | Pregunta | Quién decide | Antes de |
|---|---|---|---|
| VS-01 | **Canvas de R-01.** La spec de R-01 (AC-03, AC-04) pide un canvas 16:9 escalado por letterbox; este documento fija alto lógico 360 y ancho variable 640–800. Hay que alinear la spec de R-01 y `content/balance/display.json` (¿añadir `logicalHeight: 360`, `minLogicalWidth: 640`, `maxLogicalWidth: 800`?). El ancho variable cambia las líneas de visión: decidir si se acepta o se queda en 16:9 fijo. Mientras tanto, el render de R-03 trabaja a 640 × 360 fijos y lee el tamaño de datos. | William + Mario | R-01 |
| VS-02 | **Viewport mínimo soportado.** Con la barra del navegador visible, un viewport 16:9 de menos de 533 × 300 px CSS hace que los controles toquen la zona central. ¿Se fija ese mínimo con un aviso por debajo? ¿Se pide pantalla completa al pulsar `Jugar` en Android (Safari en iPhone no la permite)? | William + Mario | R-01 / R-02 |
| VS-03 | **Salas más pequeñas que la vista.** Si una sala mide menos de 20 × 12 tiles (o del ancho lógico activo), la cámara no puede llenar la pantalla. Propuesta: centrar la sala y rellenar con `N0`, sin mostrar tiles de otras salas. ¿Cumple eso R-03 AC-02? | William + QA | R-03 |
| VS-04 | **Número de botones a la derecha.** GDD §7 dice «uno o dos botones contextuales», pero GDD §3 da botón propio a `Interactuar`, a la lámpara y a la defensa. Con lámpara obtenida y amenaza cerca pueden ser tres. El layout reserva tres huecos; confirmar el máximo simultáneo. | Mario + William | R-04 |
| VS-05 | **Iconos superiores.** GDD §3 sólo da icono a bitácora y pausa; GDD §7 añade configuración. ¿Tres iconos o configuración dentro de pausa? (La skill `anti-slop-game` prefiere menos chrome.) El layout reserva tres. | Mario | R-04 |
| VS-06 | **Objetivo siempre visible.** GDD §7 pone el objetivo arriba a la izquierda; `anti-slop-game` pide HUD vacío por defecto. Propuesta: mostrarlo al cambiar y desvanecerlo; siempre disponible en la bitácora. Se decide en `ui.md`. | Mario | M2.1 |
| VS-07 | **Color de Ana.** La referencia del piso 5 pinta a Ana en rojo y magenta, como el peligro. Este documento la saca del rojo (`A1`, frío y pálido) para que nunca se lea como enemiga. Confirmar. | Mario | R-08 |
| VS-08 | **Referencia del piso 4.** Muestra al Vigía patrullando con fuego; el GDD §5 dice Fuego + Sombra. Gana el GDD; la referencia no se sigue en ese punto. | — (GDD) | R-07 |
| VS-09 | **Ascensor en las referencias.** Las referencias conectan pisos con ascensor; GDD y narrativa usan escaleras. ¿El ascensor es decorado fuera de servicio? Se fija en cada layout de piso. | Mario | M1.2 |
| VS-10 | **Palabras pintadas en rojo.** Las referencias pintan `NO` y `CERRAR` en rojo en la pared, cerca del rojo de peligro. ¿Qué color usa la pintura de las palabras? Mientras tanto, nunca `R2`. | Mario | M2.4 |
| VS-11 | **Animaciones continuas y parpadeo.** Fuego, estática de TV y baliza de la azotea cambian de brillo de forma continua. ¿Les aplica el límite de episodios ≤ 2 s? Propuesta: sí al límite de ≤ 3 destellos por segundo (WCAG 2.3.1) siempre; sin destellos bruscos; con `Reducir parpadeo`, variación lenta. | Mario | Estilo de parpadeo (§9) |
| VS-12 | **Hitbox de Daniel en `player.json`.** Depende de VS-01: con 320 × 180 y tile 16, 10 × 6 px en los pies; con 640 × 360 y tile 32 (Daniel 32 × 48), por recalcular (este documento proponía 20 × 12). Visual propone el valor; el archivo es del rol Desarrollo ([PLAN §2](../PLAN.md)). | William (valor) · Mario (archivo) | VS-01, R-02 |
| VS-13 | **Resuelta (2026-12-05).** Zona de activación del stick: la de §8.2 (mitad izquierda menos la franja superior de 72 px). La spec de R-02 ya la cita en lugar de «mitad inferior izquierda». | William + Mario | Cerrada |
| VS-14 | **Fuente de UI.** Falta elegirla y registrar su licencia en `assets/manifest.json` (candidata: una sans de licencia OFL, o la del sistema). | Mario | R-04 |
| VS-15 | **Interfaz en WebGL o en HTML.** [§4](#4-capas-de-render) pide interfaz a resolución nativa. El encargo pide todo en WebGL; la skill `anti-slop-game` recomienda HTML sobre el canvas por nitidez y accesibilidad. ¿Interfaz nativa en WebGL (fuente de mapa de bits propia con á é í ó ú ñ ü ¿ ¡) o capa HTML? | William + Mario | R-04 |
| VS-16 | **Resuelta (2026-12-05): tile de 32 px, 640 × 360 lógicos.** Lo decide William como responsable de Visual. Queda la validación técnica de Mario (escalado y coste de render) en la [PR #2](https://github.com/Dejesumensaje/umbral/pull/2); si su medición en el dispositivo Primario no llega a 55 fps, se reabre. | William (decidido) · Mario (valida) | R-03 |
| VS-17 | **Escala fraccionaria.** La v0.2 prohibía escalar el mundo por un factor no entero. La v0.3 lo permite con *sharp-bilinear* cuando el entero pierde más de un 8 %. Validar en el móvil real que no se percibe temblor ni píxeles desiguales. | Mario | R-01 / R-03 |
| VS-18 | **Umbral de «pierde ≤ 8 %».** Es una propuesta; va a `content/balance/display.json`. | Mario | R-01 |
| VS-19 | **Resuelta (2026-12-05): cara del muro norte de 48 px + tapa de 16 px (dos tiles).** Antes 32 px: con Daniel en celda de 32 × 48 las puertas quedaban más bajas que él. Cuesta una fila de suelo por cada muro norte. Los dos valores van en `content/balance/display.json`. | William (decidido) | R-03 (ronda 1) |

> Los nombres de la columna «Quién decide» en VS-01…VS-14 son los de la v0.2, escritos con la asignación anterior. Con el plan v2 ([PR #1](https://github.com/Dejesumensaje/umbral/pull/1)), lo visual lo decide William y lo técnico Mario.

## 11. Cambios

### v0.6 respecto a v0.5

- **§6.1, nueva:** norma de lectura en oscuridad, fijada por Mario tras la ronda 3. Obstáculos por bordes (contorno `N0` y canto claro dentro del objeto), ≥ 3:1 a ≤ 3 tiles por lado, charco de luz alrededor de Daniel y ≈ 90 % del cuadro en oscuridad (M4). Las rondas siguientes sólo ajustan parámetros.
- **§6, fila «Colisiones a ≤ 3 tiles»:** deja de pedir que el halo ilumine 3 tiles de suelo; remite a §6.1. Los objetivos de las láminas ceden ante §6.1 donde choquen.

### v0.5 respecto a v0.4

- **§3, muro norte:** remate de 8 px (filas 0–6 de remate claro `C3`/`C4`/`N6` + fila 7 de contacto oscuro) y cara de 56 px en `N6`. Antes: cara de 48 px en `N3` y tapa de 16 px en `N6`. Medido por el crítico de Estilo en las referencias fijadas ([ronda 1](../qa/rondas/ronda-1/estilo.md), pregunta 3); la guía se corrige al kit.
- **§3, laterales y sur:** el remate continúa por `muro_tapa` para cerrar la sala con la misma pieza (ES-8).
- **Sin cambios:** escala, paleta, contraste y preguntas abiertas. §5.1, §6, §7.2 y VS-19 quedan por alinear con la medida nueva.

### v0.3 respecto a v0.2

- **Escala:** tile 32 px y 640 × 360 lógicos (antes 16 px y 320 × 180). Mismo campo de visión y mismas medidas en diseño. Escala fraccionaria permitida con *sharp-bilinear*. Tile de 32 px confirmado por Visual (VS-16); la escala fraccionaria sigue pendiente (VS-17).
- **Sprites:** medidas duplicadas; la Sombra pasa de cuadrada a 48 × 32 para leerse baja y ancha; Ana conserva la escala de Daniel.
- **Nuevo:** muros en vista 3⁄4, reglas de píxel (assets con luz plana), rampas de material medidas (§5.1 bis), lo que distingue a cada piso sin color, objetivos de luz medidos (§6).
- **Sin cambios:** paleta base de 25 colores y colores reservados, pares de contraste, reglas de silueta, áreas seguras de UI en px CSS, preguntas VS-01…VS-14 (VS-01 y VS-12 actualizadas a la escala nueva).

### v0.2 respecto a v0.1

- Título: *Umbral* (el título anterior está retirado; AGENTS.md).
- §2: la escala también se limita por el ancho, `min(⌊alto/180⌋, ⌊ancho/320⌋)`. La regla de v0.1 sólo miraba el alto y desbordaba en pantallas más estrechas que 16:9: en un iPad 2732 × 2048 daba ×11 y 320 × 11 = 3520 px, más que el ancho. Se precisa que se mide el viewport visible × DPR, no la pantalla física. Se añaden filas a la tabla de ejemplos y la columna «Sobrante»; las cuatro filas originales eran correctas.
- §2: regla de muesca (el mundo puede quedar debajo; la UI no).
- §3: fila de Ana (propuesta), holgura en pasillos de 1 tile y reglas de silueta y oclusión. Las medidas de v0.1 no cambian.
- §4: marcas emisivas por encima de la luz.
- Nuevas: §5 paleta, §6 luz y legibilidad, §7 contraste, §8 áreas seguras de UI, §10 preguntas abiertas.
- §9 (antes §5): se marcan como hechos paleta base, contraste y áreas seguras; el resto sigue pendiente.
