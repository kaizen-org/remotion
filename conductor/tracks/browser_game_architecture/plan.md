# Implementation Plan

## Phase 1: Contratos del Juego, Catálogo y Desacoplamiento de Escenarios
- [x] Task: Definir contratos y tipos base del motor de juego (`src/game/types.ts`)
    - [x] Definir `Vec2`, `AABB`, `CharacterId` (`'troglodita' | 'informatico'`), `StageId` (`'office' | 'coffeeshop' | 'park'`)
    - [x] Definir `CharacterConfig` (clips, dimensiones, `footOffset`, hitbox de pies, parámetros físicos de velocidad/aceleración/fricción)
    - [x] Definir `StageCollider`, `StageManifest`, `PlayerState`, `AnimationState` y `CollisionEvent`
- [x] Task: Construir catálogo de personajes y manifiestos de escenarios (`src/game/catalog/`)
    - [x] Crear `characters.ts` consumiendo `CHARACTER_CLIPS` y `getClipFootOffset` de `src/cartoon2d/rig/CharacterClipActor.tsx` (sin duplicar offsets)
    - [x] Crear `stages.ts` con los manifiestos de `office` (derivado de `OFFICE_STAGE_ANCHORS` en `officeLayout.ts` con colliders para `serverRack`, `deskFront1`, `deskFront2`, `deskSide`, `vendingMachine`), `coffeeshop` y `park`
    - [x] Extraer `ParkWalkwayBackground` desde `src/cartoon2d/scenes/DualCharactersScene.tsx` a `src/cartoon2d/props/ParkProps.tsx` manteniendo compatibilidad 100% con la escena de Remotion
    - [x] Escribir tests unitarios validando integridad de catálogos (anchors dentro de bounds, colliders válidos, clips existentes)
- [x] Task: Verificar tipos y no-regresión de Remotion (`npx tsc --noEmit`)
- [x] Task: Conductor - User Manual Verification 'Phase 1' (Protocol in workflow.md)

## Phase 2: Motor de Física, Colisiones AABB y Máquina de Animación (Core Puro)
- [x] Task: Implementar resolvedor de física y colisiones 2.5D (`src/game/engine/physics.ts`)
    - [x] Escribir tests unitarios que fallen cubriendo: aceleración por input, normalización diagonal, desaceleración por fricción, clamping al `walkableArea`, colisión frontal AABB, deslizamiento por eje X/Y al rozar esquinas y emisión de `CollisionEvent`
    - [x] Implementar `stepPhysics(state, input, stage, charConfig, dt)` con física pura sin dependencias de DOM/React
    - [x] Verificar que todos los tests de física pasan
- [x] Task: Implementar bucle de timestep fijo y controlador de animación (`src/game/engine/gameLoop.ts`, `src/game/engine/animationController.ts`)
    - [x] Escribir tests unitarios que fallen cubriendo: acumulador `FIXED_DT = 1/60`, clamping de `frameDelta` para evitar *tunneling*, transiciones `front_idle` <-> `walk_left` / `walk_right`, y cálculo de índice de frame modulado por velocidad (evitando patinaje de pies)
    - [x] Implementar acumulador de timestep fijo y controlador de animación determinista
    - [x] Verificar que toda la suite de tests del core pasa
- [x] Task: Conductor - User Manual Verification 'Phase 2' (Protocol in workflow.md)

## Phase 3: Preloader de Assets, Renderer Híbrido Fluido y Controles
- [x] Task: Implementar precargador y caché de `ImageBitmap` (`src/game/assets/clipLoader.ts`)
    - [x] Cargar secuencias PNG desde `public/blender_renders/<action>/frame_XXXX.png` respetando `frameCount` y `frameStep` de `CHARACTER_CLIPS`
    - [x] Decodificar frames con `createImageBitmap` (con fallback a `HTMLImageElement` si el entorno no soporta `createImageBitmap`), reportando progreso `(loaded / total)` y cacheando por personaje
    - [x] Escribir tests con mocks de `fetch`/`createImageBitmap` validando rutas generadas, manejo de errores y caché
- [x] Task: Implementar adaptador de entrada de teclado (`src/game/input/keyboardInput.ts`)
    - [x] Capturar `ArrowUp/Down/Left/Right` y `WASD` previniendo scroll de página, manejando `blur` de ventana para limpiar teclas atascadas y exponiendo vector de entrada normalizado
- [x] Task: Implementar Renderer Híbrido SVG + Canvas2D (`src/game/renderer/GameViewport.tsx`)
    - [x] Renderizar el escenario SVG (`OfficeBackground`, `CoffeeShopBackground`, `ParkWalkwayBackground`) en capas `background` y `foreground` dentro de un contenedor responsivo `1920x1080` alimentado con `frame = elapsedTime * 30`
    - [x] Renderizar al jugador en `<canvas width={1920} height={1080}>` a 60Hz dibujando sombra dinámica en `(x, y)` y el `ImageBitmap` del frame actual alineado exactamente con `getClipFootOffset`
    - [x] Implementar capa de depuración (`showDebug`) dibujando `walkableArea`, `StageCollider[]`, hitbox de pies del jugador y vector de velocidad

## Phase 4: UI de Selección, Entry Point de Navegador y Validación Final
- [x] Task: Crear interfaz de selección y shell del juego (`src/game/ui/GameApp.tsx`, `src/game/ui/SelectorOverlay.tsx`)
    - [x] Selector de personaje (`Troglodita`, `Informático`) con tarjeta de vista previa y selector de escenario (`Oficina IT`, `Cafetería`, `Parque`)
    - [x] Barra de carga durante la precarga de `ImageBitmap` del personaje seleccionado
    - [x] HUD minimalista con controles (`Cursores/WASD: Mover`, `F1: Hitboxes`, botón cambiar personaje/escenario)
- [x] Task: Configurar punto de entrada web con Vite (`index.html`, `src/game/main.tsx`, script `npm run game` en `package.json`) sin interferir con `remotion.config.ts` ni `src/Root.tsx`
- [x] Task: Validación integral y quality gates
    - [x] Ejecutar suite completa de tests unitarios
    - [x] Ejecutar `npx tsc --noEmit` y build del juego + `npm run build` (`remotion bundle`)
    - [x] Verificar en navegador real (con Vite dev server) fluidez de animación, selección de personaje/escenario, movimiento con cursores y colisiones contra mobiliario en `office`, `coffeeshop` y `park`
- [x] Task: Conductor - User Manual Verification 'Phase 4' (Protocol in workflow.md)
