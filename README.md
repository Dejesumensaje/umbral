# Umbral

Survival horror 2D de exploración y puzles ambientales para navegador. Móvil en horizontal primero, teclado en escritorio. Partida completa de 25–35 minutos.

TypeScript · Vite · PixiJS · Vitest · Netlify. Construido con Claude Fable 5.2 siguiendo Spec-Driven Development.

Siete años después de un apagón, Daniel Reyes regresa a Umbral, el complejo de apartamentos donde desapareció su hermana Ana. Cinco pisos, cinco palabras, una puerta.

## Documentación

| Documento | Contenido |
|---|---|
| [docs/harness.md](docs/harness.md) | Proceso SDD, roles, arquitectura, gates y backlog |
| [docs/design/gdd.md](docs/design/gdd.md) | Diseño jugable (fuente de verdad) |
| [docs/design/narrative.md](docs/design/narrative.md) | Historia, personajes y finales |
| [docs/PLAN.md](docs/PLAN.md) | Plan de trabajo de Mario y William: asignación, ramas y orden |
| [docs/STATUS.md](docs/STATUS.md) | Estado de cada receipt |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Ramas, commits, PR y receipts |
| [AGENTS.md](AGENTS.md) | Instrucciones para agentes de IA |

## Ejecutar

Requisitos: **Node 24.17.0** (el de [`.nvmrc`](.nvmrc); con nvm, `nvm use`) y npm 11. Versiones fijadas en [ADR-001](docs/adr/ADR-001-stack-y-renderer.md).

```sh
npm ci              # instala exactamente lo del package-lock.json
npm run dev         # servidor de desarrollo de Vite (http://localhost:5173)
npm run build       # build de producción en dist/
npm run preview     # sirve dist/ (http://localhost:4173)
npm test            # Vitest: núcleo, regla de escala, frontera del núcleo y datos de content/
npm run typecheck   # tsc: src/Game sin DOM, la app y la parte Node (tests, scripts, vite.config)
```

Modo depuración: añade `?debug` a la URL (por ejemplo `http://localhost:4173/?debug`). Muestra el sha del build, el viewport CSS, el `devicePixelRatio`, la escala (entera o fraccionaria), el ancho lógico, el búfer y el user agent. El sha corto se escribe siempre en la consola (`[umbral] build <sha>`).

CI (`.github/workflows/ci.yml`) ejecuta `npm ci`, `typecheck`, `test` y `build` en cada PR y en `main`. Netlify publica `dist/` con el mismo comando ([`netlify.toml`](netlify.toml)) y una deploy preview por PR.

Herramientas del render (R-03): `npm run assets:check`, `assets:pixelize`, `assets:pack`, `assets:metrics`, `capture`, `video:frames` y `video:medir`. Se ejecutan con Node directamente (`node scripts/…/x.ts`); qué hace cada una, en [`scripts/README.md`](scripts/README.md). Páginas de depuración del build: `particulas.html` (partículas y niebla) y `medicion.html` (medición de rendimiento en el dispositivo).
