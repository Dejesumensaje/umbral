# Referentes: principios transferibles (R-03)

Estado: v0.1. Herramientas web disponibles (WebSearch/WebFetch); varias páginas dieron 403 o sólo titular, así que lo no leído completo va en «No verificado». Marca **[propio]** = criterio nuestro sin fuente externa; **[GDD]** = regla ya fijada en `gdd.md`.

**Alcance.** Se extraen principios, no personajes, planos, nombres ni assets. El referente del brief, «Don't Look Outside», es con toda probabilidad **Look Outside** (Francis Coulombe, Devolver Digital, PC, 21-mar-2025; RPG Maker MZ + Aseprite; exploración cenital de un solo edificio con combates por turnos). El título del brief difiere y la identificación no está confirmada por fuente primaria (ver «No verificado»). Juegos con contenido de diseño realmente leído: Darkwood, Faith, Lone Survivor, Clock Tower (SNES), World of Horror, Teleglitch, Look Outside (parcial). Signalis sólo se tocó de refilón.

## 1. Atmósfera, narrativa ambiental, inspección, espacios familiares

| Principio | De dónde sale | Regla comprobable aquí |
|---|---|---|
| Mostrar el efecto, ocultar la causa: un objeto se mueve y no se ve qué lo movió | Darkwood: [visibilidad](https://gamedeveloper.com/design/how-i-darkwood-i-s-visibility-mechanics-create-a-new-kind-of-horror) | Cada piso tiene >= 1 evento «efecto sin causa» (puerta, luz, objeto) definido como dato en `content/`, sin sprite de amenaza en cuadro |
| Lo cotidiano se dibuja liso; un único detalle erróneo carga la inquietud | Look Outside (ya extraído; [entrevista](https://medium.com/@MaksonLima/look-outside-or-do-not-since-the-consequences-will-be-post-apocalyptic-one-way-or-another-f84a1c2a8570), no releída) | En una captura de sala, <= 1 elemento «fuera de lugar» y el resto con la paleta/trazo normal del kit |
| Simplificar el sprite hasta hacerlo más ambiguo, no más detallado | Faith: [diseño de visuales](https://www.gamedeveloper.com/design/faith-the-unholy-trinity) («re-doing a sprite to make it less detailed and more ambiguous») | Sprites de criatura con el mínimo de colores de la guía de estilo (Faith usa 2 colores por monstruo); si un crítico puede nombrar la criatura sin ver su animación, sobra detalle |
| El pixel art deja espacio a la imaginación del jugador | Lone Survivor: [entrevista](https://bloody-disgusting.com/interviews/3708704/excusive-lone-survivor-interview-part-one/) | Ninguna sala usa texto para describir lo que el arte ya sugiere; la nota breve completa, no explica |
| Sin explicación: el jugador saca sus conclusiones | Lone Survivor: [análisis](https://gamedeveloper.com/design/-em-lone-survivor-em-is-full-of-horror-game-tropes-but-that-s-the-beauty-of-it) | Textos de inspección <= 2 líneas, sin adjetivos de horror (skill `anti-slop-game`) |
| El detalle se gasta en la inspección, no en el ambiente general | Look Outside (ya extraído) | Primer plano de inspección con más resolución/detalle que el tile de sala; el resto de la sala no lo iguala |
| Cambios pequeños de estado entre visitas desorientan sin añadir monstruos | Look Outside (ya extraído), Darkwood (ciclo día/noche, [PS Blog](https://blog.playstation.com/archive/2019/05/01/darkwood-is-a-ps4-survival-horror-that-favours-creepy-atmosphere-over-cheap-jump-scares/)) | Al volver a una sala, >= 1 objeto cambia de estado según flag en `content/`; diff visible comparando dos capturas |

## 2. Exploración por salas, entornos interconectados

| Principio | De dónde sale | Regla comprobable aquí |
|---|---|---|
| Un edificio confinado como único mundo: la variedad viene de estado y rutas, no de más mapa | Lone Survivor ([análisis](https://gamedeveloper.com/design/-em-lone-survivor-em-is-full-of-horror-game-tropes-but-that-s-the-beauty-of-it): «trapped in an apartment building»); Look Outside | Un piso = un set de salas conectadas; el grafo de salas está en datos y cada piso introduce una decisión nueva [GDD §5] |
| El guardado/descanso es diegético y fijo | Lone Survivor (guardado con espejos, mismo análisis) | El punto seguro tiene objeto propio en el mapa y es el destino del reinicio [GDD §4.5]; lámpara de luz estable, sin parpadeo |
| Backtracking sin aburrimiento: el regreso cambia (estado, luz, ruta) | Look Outside, Darkwood (ciclo día/noche) | Todo regreso obligado a una sala ofrece un cambio o un atajo nuevo; no hay trayecto de vuelta idéntico dos veces sin atajo |
| Atajos que se abren desde el otro lado | [propio], patrón genérico del género | Cada llave/atajo abierto acorta >= 1 trayecto medible en pasos de grafo (test sobre `content/`) |
| El umbral es interacción: mirilla, rendija, golpes | Look Outside (ya extraído) | >= 1 puerta por piso con interacción de umbral distinta de «abrir» |
| Antes de cada encuentro hay una ruta de escape legible | [GDD §4.5] | En la captura de entrada a sala con amenaza se ve una salida sin pasar por el cono/zona de la amenaza |

## 3. Terror psicológico: sonido, luz, composición, cambio ambiental

| Principio | De dónde sale | Regla comprobable aquí |
|---|---|---|
| La luz oculta tanto como revela; incluso de día queda turbia | Darkwood ([visibilidad](https://gamedeveloper.com/design/how-i-darkwood-i-s-visibility-mechanics-create-a-new-kind-of-horror)) | La penumbra tapa fondo y amenazas lejanas, nunca a Daniel, colisiones próximas, interactuable seleccionado ni salida [GDD §4.4] |
| El sonido es un canal paralelo a la vista, no un sustituto | Darkwood (mismo artículo); Lone Survivor: [entrevista](https://bloody-disgusting.com/interviews/3708704/excusive-lone-survivor-interview-part-one/) | Cada señal sonora de amenaza tiene par visual (icono, sombra, vibración de cámara) en el mismo dato de evento; modo silencio jugable |
| Dosificar el miedo con otros tonos (cómico, sentimental) | Lone Survivor (análisis) | Un piso no encadena más de dos salas seguidas de máxima tensión sin una sala de respiro [propio] |
| Lo quieto asusta: la quietud antes que el susto | Clock Tower: [making of](https://gamesradar.com/the-making-of-clock-tower-1995-snes) (sólo titular leído: «the stillness») | Entre eventos hay tramos sin animación ambiental de amenaza; en la secuencia de fotogramas hay >= 1 pantalla sin movimiento de peligro |
| Grano, aberración y post-proceso como señal de peligro, sin parpadeo | Lone Survivor (reseñas en [búsqueda](https://bloody-disgusting.com/interviews/3708704/excusive-lone-survivor-interview-part-one/)) | Efectos de peligro con transición > 0,5 s y bajo `Reducir parpadeo` sustituidos por fundido lento [GDD §4.4] |
| Escalar la intensidad visual por capítulos | Faith (capítulo III «más loco») | La paleta/distorsión del piso N+1 se desvía de la del N en datos, de forma gradual (no salto) |

## 4. Pixel art y luz dinámica en 2D

| Principio | De dónde sale | Regla comprobable aquí |
|---|---|---|
| Paleta restringida con significado de color estable (rojo oscuro = carne, gris oscuro = fantasma) | Faith: [diseño visual](https://www.gamedeveloper.com/design/faith-the-unholy-trinity) | Cada criatura/estado usa sólo los colores asignados en `visual-style.md`; ningún color de amenaza se reutiliza en decorado |
| Mantener colores vivos junto a lo perturbador crea tensión | Faith (mismo artículo) | La oscuridad se logra con luz/máscara, no con desaturar toda la paleta; el interactuable conserva su color de realce |
| Dos o cuatro tonos + dither dan lectura clara a baja resolución | World of Horror: [PC Gamer](https://pcgamer.com/world-of-horror-a-creepy-1-bit-style-horror-rpg-will-release-next-month) (1-2 bits, paletas conmutables) | Gradientes de luz hechos con dither de patrón fijo del kit, no alfa continuo; contable en una captura ampliada |
| Cono de visión como forma de luz-sombra; las formas deben leerse como luz, no como geometría negra | Teleglitch: [Simon Schreibt](https://simonschreibt.de/?p=66) (cono pseudo-3D que parece muro negro) | El cono/lámpara tiene borde suave y se corta en muros sin «paredes negras» extruidas encima del suelo |
| Elementos estáticos siempre visibles fuera del cono; sólo lo móvil/peligroso depende de él | Darkwood ([PS Blog](https://blog.playstation.com/archive/2019/05/01/darkwood-is-a-ps4-survival-horror-that-favours-creepy-atmosphere-over-cheap-jump-scares/) y reseña de [Epic](https://store.epicgames.com/news/darkwood-is-a-horror-masterpiece-viewed-from-an-atypical-perspective)) | Muros, puertas y mobiliario se ven con luz ambiental mínima; sólo marcas reveladas y amenazas requieren lámpara |
| Resolución baja y píxel entero en todo el render | Faith (192x160, [GDC](https://gdcvault.com/play/1026045/The-Art-of-FAITH-Horror)); nuestras notas `render-notas-tecnicas.md` | Captura a 640x360 con escala entera; la luz no desplaza sprites a medio píxel |

## 5. Animación, percepción enemiga y navegación sin combate

| Principio | De dónde sale | Regla comprobable aquí |
|---|---|---|
| Sin combate: sólo huir u ocultarse mediante objetos | Clock Tower: [Wikipedia](https://en.wikipedia.org/wiki/Scissorman), [Den of Geek](https://www.denofgeek.com/games/clock-tower-horror-game-dario-argento-phenomena/) | No existe comando de ataque en el dominio; empujar sólo desplaza [GDD §4.5] |
| La aparición aleatoria no se puede anticipar: injusta si no hay escapatoria | Clock Tower (Den of Geek: ataques aleatorios) | Nuestra amenaza sigue ruta/regla en datos (reproducible con semilla fija); ningún encuentro se genera sin ruta de escape |
| Un límite de huida (estrés) tensa la carrera | Clock Tower ([Kotaku](https://kotaku.com/the-helplessness-of-clock-tower-1785833879)) | No copiamos medidor en HUD; si la carrera tiene coste, se muestra en el sprite/sombra de Daniel [propio] |
| El jugador lee el estado del enemigo por señales en el mundo: dirección del cono, pose, sonido con par visual | [propio]; Darkwood no documenta cómo se lee (ver «No verificado») | Por criatura >= 3 estados (patrulla, alerta, investiga) con pose y cono distintos en fotogramas; tabla de estados en `content/` |
| Patrulla con ruta visible y tiempos de espera legibles | [propio], [GDD §4.5] | La ruta del Vigía repite en ciclo con pausa declarada en `content/balance/`; crítico puede contarla en una secuencia de fotogramas |
| Tras el reinicio, mismo mapa, mismo estado de puertas/objetos recogidos, amenaza en su ruta inicial, sin derrota encadenada | [GDD §4.5], [propio] | Test de integración: reinicio no reaparece a Daniel dentro del cono/contacto de una amenaza; invulnerabilidad corta o spawn fuera de alcance |
| Caminar y empujar con animación procedural reconocible (squash, paso) a bajo coste | Faith (animación mínima, rotoscopia sólo en cinemáticas) | Animaciones de ciclo corto (frames en manifest); la rotoscopia/animación fluida se reserva a hitos |

## 6. Puzles ambientales e interacción contextual

| Principio | De dónde sale | Regla comprobable aquí |
|---|---|---|
| Interacción vía objetos del mundo: esconderse, mirar, usar | Clock Tower (esconderse «con ciertos objetos»); Lone Survivor | Cada acción contextual es un objeto con ID en `content/`, no lógica suelta |
| Recursos con compromiso explícito (p. ej. algo da aguante a cambio de otra cosa) | Lone Survivor ([análisis](https://gamedeveloper.com/design/-em-lone-survivor-em-is-full-of-horror-game-tropes-but-that-s-the-beauty-of-it)) | Si un objeto es de un solo uso, la UI lo marca y el dato declara `usos: 1` |
| Un bloqueo se lee como bloqueo: forma, color y marca propios | [propio], [GDD CU-04] | El bloqueo comparte un único lenguaje visual (kit) y su prompt nombra el objeto requerido |
| El prompt está enlazado a acción, no a tecla | AGENTS.md (regla de diseño) | Ningún texto de prompt contiene «Pulsa [E]» en duro; usa ID de acción |
| El mismo problema admite ruta alternativa si falla el objeto | [GDD §4.5] (Fuego: extintor o ruta alternativa) | Cada bloqueo crítico tiene ruta alternativa o objeto recuperable tras reinicio |
| Pista sutil para evitar ensayo y error sin fin | [GDD §4.6] | El puzle final declara su pista en datos; sin penalización por intento fallido |

## Lo que NO copiamos

- **Combate por turnos, armas, munición y vida** (Look Outside, Teleglitch, Darkwood): rompe «sin combate»; sólo empujar, que gana distancia [GDD §4.5, §8].
- **Muerte permanente o derrota encadenada** (aleatoriedad letal de Clock Tower): rompe «contacto = reinicio en punto seguro».
- **Sólo audio como aviso** (Darkwood, tensión sonora): ninguna información crítica depende sólo del audio.
- **Medidores en HUD** (estrés de Clock Tower, cordura de World of Horror): estado en el mundo y en Daniel, no barras.
- **Cono cegador total** (Darkwood oculta lo periférico): la oscuridad nunca oculta a Daniel, colisiones próximas, interactuable ni salida.
- **Aleatoriedad procedural de salas o misterios** (World of Horror): fuera de alcance MVP [GDD §8]; niveles son datos fijos.
- **Gore y shock visual** (Faith, «omg wtf is that»): tono contenido y sin adjetivos de horror; la ambigüedad sustituye al impacto.
- **Parpadeo y grano agresivos** (estética de Lone Survivor): máx. 1-2 s y desactivable con `Reducir parpadeo`.

## Lista de comprobación para críticos

1. ¿Daniel, las colisiones próximas, el interactuable seleccionado y la salida son legibles en la zona más oscura de la captura?
2. ¿Los muros, puertas y mobiliario se ven sin lámpara, y sólo lo móvil/peligroso depende de ella?
3. ¿El cono o la lámpara se lee como luz (borde suave, dither del kit) y no como paredes negras?
4. ¿Hay como máximo un elemento «fuera de lugar» en la sala, y el resto sigue la paleta normal?
5. ¿Cada color de amenaza se usa sólo para esa amenaza?
6. ¿La captura respeta escala entera y 640x360 sin medios píxeles?
7. ¿Cada señal sonora de peligro tiene equivalente visual en el mismo evento de datos?
8. ¿Los efectos de peligro cumplen <= 2 s y tienen alternativa bajo `Reducir parpadeo`?
9. ¿Cada criatura muestra >= 3 estados distinguibles (patrulla, alerta, investiga) en una secuencia de fotogramas?
10. ¿Hay una ruta de escape visible antes del encuentro, y el reinicio deja a Daniel fuera de contacto?
11. ¿Todo valor numérico (ruta, pausa, radio, uso) vive en `content/balance/` y no en código?
12. ¿Los prompts usan ID de acción, y los textos de inspección <= 2 líneas sin adjetivos de horror?
13. ¿Cada bloqueo comparte lenguaje visual y nombra el objeto requerido, con ruta alternativa?
14. ¿Volver a una sala ofrece un cambio de estado o un atajo, y hay respiro entre salas de tensión máxima?

## No verificado

- Identificación de **Look Outside** como el referente del brief: coherente con fecha y descripción, pero sin confirmación de que el brief lo quisiera decir; la entrevista de Medium dio 403 al leerla (sólo el resumen de búsqueda).
- Look Outside: mirilla/rendija/golpes y «cambios de estado entre visitas» vienen de la extracción previa, no releída aquí.
- Signalis: no se obtuvo fuente de iluminación o resolución; no se usa en las tablas.
- Darkwood: cómo se lee el estado del enemigo y la equidad no los trata el artículo; reglas de la sección 5 sobre eso son [propio].
- Clock Tower: sólo titular («the stillness») y resúmenes secundarios; mecánicas de escondites sin detalle.
- Faith: «2 colores por monstruo» y significado de color vienen de una sola entrevista; resolución 192x160 sólo del título de la charla GDC.
- Teleglitch: sólo una entrada de blog sobre el cono de visión; no se verificó cómo se renderiza.
- Yume Nikki, Ib, Mad Father, Home (2012): no investigados.
- Cualquier cifra de contraste, radio de cono o duración de pausa: pendiente de calibración propia en `content/balance/`.
