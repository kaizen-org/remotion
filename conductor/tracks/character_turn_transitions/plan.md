# Implementation Plan: Transiciones de Giro con Vistas 3/4 para Vídeo y Juego

## Phase 1: Contratos y lógica pura de estados de giro (TDD)
- [x] Task: Extender los tipos en `src/cartoon2d/rig/CharacterClipActor.tsx` y `src/game/types.ts` añadiendo los nombres de clip de giro (`turn_right_to_front`, `turn_left_to_front`, `turn_front_to_right`, `turn_front_to_left`) y el estado de temporización de giro en `PlayerState`.
- [x] Task: Actualizar `src/game/engine/animationController.ts` para gestionar transiciones con estados de giro no cíclicos (`loop: false`) e interrupción limpia ante cambios bruscos de input.
    - [x] Escribir tests unitarios que fallen en `src/game/engine/__tests__/animationController.test.ts` cubriendo: `front_idle -> turn_front_to_right -> walk_right`, `walk_right -> turn_right_to_front -> front_idle`, equivalentes hacia la izquierda, inversión de dirección en mitad del giro y clamp del último frame en clips `loop: false`.
    - [x] Implementar la máquina de estados de giro y el cálculo de `animationFrameIndex` para clips finitos en `animationController.ts`.
    - [x] Verificar que los tests unitarios pasan.
- [x] Task: Conductor - User Manual Verification 'Phase 1' (Protocol in workflow.md)

## Phase 2: Vistas 3/4 y generación de clips de giro en `blender_pipeline/`
- [ ] Task: Incorporar los assets `<character>_3q_right.png` y `<character>_3q_left.png` en `public/characters/` con fondo blanco/transparente limpio y altura de pies alineada a los sprites existentes.
- [ ] Task: Extender `blender_pipeline/routines.py` y `blender_pipeline/rig_2d_tpose.py` con la rutina de giro (`apply_turn_transition`) que interpole perfil → 3/4 → frente (y viceversa) con *squash & stretch* y rotación suave en 6 frames.
- [ ] Task: Añadir los scripts de renderizado en `package.json` y generar las secuencias en `public/blender_renders/` para `troglodita` e `informatico`.
- [ ] Task: Calibrar `footY` de los 4 clips de giro en `CHARACTER_CLIPS` y `CHARACTER_CLIP_FOOT_Y_OVERRIDES` (`src/cartoon2d/rig/CharacterClipActor.tsx`).
- [ ] Task: Validación visual de sprites y calibración (Phase 2):
    - [ ] Inspeccionar visualmente los PNGs de `turn_right_to_front` / `turn_left_to_front` (para `troglodita` e `informatico`) comprobando transparencia limpia sin halo blanco y continuidad de tamaño/proporción entre `side` → `3/4` → `front`.
    - [ ] Verificar que la línea de pies (`footY`) coincide con `walk_right`/`walk_left` y `front_idle` sin saltos verticales.
- [ ] Task: Conductor - User Manual Verification 'Phase 2' (Protocol in workflow.md)

## Phase 3: Integración en Vídeo (Remotion) y Juego (`src/game/`)
- [ ] Task: Integrar los clips de giro en `src/cartoon2d/scenes/CharacterShowcaseScene.tsx` (y validar en `src/Root.tsx`) entre las fases `walk_right` → `front_idle` y `front_talk` → `walk_left`.
- [ ] Task: Actualizar `src/game/catalog/characters.ts`, `src/game/assets/clipLoader.ts` y sus tests (`catalog.test.ts`, `clipLoader.test.ts`) para precargar y exponer los 4 clips de giro.
    - [ ] Escribir/actualizar tests unitarios de catálogo y `clipLoader` verificando la carga de los nuevos clips.
    - [ ] Verificar que `GameViewport.tsx` renderiza los clips de giro alineados al suelo (`footY`) sin saltos de posición.
- [ ] Task: Validar tests, builds, visualización y quality gates finales:
    - [ ] Ejecutar suite completa de tests (Vitest).
    - [ ] Ejecutar `npx tsc --noEmit`.
    - [ ] Ejecutar `npm run build` (`remotion bundle`).
    - [ ] Validación visual en Vídeo (Remotion): generar e inspeccionar `npx remotion still` sobre `TrogloditaFullShowcase` (y variante con `informatico`) en 3 frames clave — inicio del giro, punto medio 3/4 y asentamiento en `front_idle` — comprobando alineación en `groundY` y fluidez.
    - [ ] Ejecutar `npm run build:game`.
    - [ ] Validación visual en Juego: iniciar `npm run game` y comprobar en navegador real (con capturas de pantalla) el giro al pulsar y soltar `ArrowRight` / `ArrowLeft`, además de verificar con `showDebug` que pies, sombra de contacto y collider AABB permanecen alineados durante la transición.
- [ ] Task: Conductor - User Manual Verification 'Phase 3' (Protocol in workflow.md)
