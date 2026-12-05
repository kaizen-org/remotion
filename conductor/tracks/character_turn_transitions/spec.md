# Specification: Transiciones de Giro con Vistas 3/4 para Vídeo y Juego

## Overview
Actualmente los personajes (`troglodita`, `informatico`) cambian de forma instantánea entre caminar lateralmente (`walk_right` / `walk_left`) y ponerse de frente (`front_idle` / `front_talk`), tanto en las escenas de Remotion (`CharacterClipActor`) como en el juego de navegador (`src/game/engine/animationController.ts` y `GameViewport.tsx`).

Este track añade **vistas intermedias de 3/4** (`<character>_3q_right.png` y `<character>_3q_left.png` en `public/characters/`) y **clips cortos de giro no cíclicos** (`turn_right_to_front`, `turn_left_to_front`, `turn_front_to_right`, `turn_front_to_left`, de 4 a 8 frames cada uno) generados mediante `blender_pipeline/`, integrándolos de forma compatible en el vídeo (Remotion) y en el juego (navegador).

## Functional Requirements
1. **Assets base de vista 3/4**:
   - Incorporar las imágenes `<character>_3q_right.png` y `<character>_3q_left.png` en `public/characters/` para `troglodita` e `informatico` manteniendo la misma altura de pies, proporciones y estilo cartoon que `*_tpose.png` y `*_side_torso.png`.
2. **Generación de clips de giro en `blender_pipeline/`**:
   - Extender `blender_pipeline/` (`rig_2d_tpose.py` / `routines.py`) para soportar acciones cortas de giro (`turn_right_to_front`, `turn_left_to_front`, `turn_front_to_right`, `turn_front_to_left`) que encadenen perfil → 3/4 → frente (y viceversa) con un ligero *squash & stretch*, rotación de cabeza/torso y asentamiento de pies.
   - Renderizar las secuencias PNG en `public/blender_renders/` (p. ej. `turn_right_to_front/frame_0001.png` ... y `informatico_turn_right_to_front/...`) y añadir scripts npm en `package.json` para regenerarlas.
3. **Registro de clips en `CharacterClipActor` y catálogo**:
   - Registrar los 4 clips de giro (`loop: false`, `frameCount`, `width`, `height`, `footY`) en `CHARACTER_CLIPS` y `CHARACTER_CLIP_FOOT_Y_OVERRIDES` dentro de `src/cartoon2d/rig/CharacterClipActor.tsx` (y en `ReusableClipName`).
   - Actualizar `src/game/types.ts` (`GameClipName`) y `src/game/catalog/characters.ts` para incluir los clips de giro con fallback seguro en caso de ausencia parcial.
4. **Integración en Vídeo (Remotion)**:
   - Actualizar `CharacterShowcaseScene.tsx` (y/o añadir una composición o secuencia dedicada en `src/Root.tsx`) para intercalar los clips de giro entre `walk_right` → `front_idle` y `front_talk` → `walk_left` con alineación continua en `groundY`.
5. **Integración en Juego (Navegador)**:
   - Precargar los clips de giro en `src/game/assets/clipLoader.ts` (`GAME_CLIPS`).
   - Extender la máquina de estados en `src/game/engine/animationController.ts` y `PlayerState` (`src/game/types.ts`) con estados transitorios de giro (`turnElapsed` / `turnDuration` o estados `turn_right_to_front`, `turn_left_to_front`, `turn_front_to_right`, `turn_front_to_left`) que reproduzcan el clip completo una sola vez (~0.15–0.22 s) antes de pasar a `front_idle` o `walk_left`/`walk_right`, permitiendo interrupción limpia si el jugador cambia de dirección a mitad del giro.
   - Mantener alineado el sprite en `GameViewport.tsx` mediante `footY` sin alterar las colisiones AABB ni la física (`stepPhysics`).

## Non-Functional Requirements
- **Compatibilidad hacia atrás**: las composiciones existentes de Remotion (`TrogloditaOfficeStage`, `DualCharactersShowcase`, `CoffeeShopCartoon2D`, etc.) y el comportamiento físico del juego deben seguir funcionando sin regresiones.
- **Testabilidad**: la máquina de estados de giro en `animationController.ts`, la indexación de frames no cíclicos (`loop: false`) y el cargador de clips en `clipLoader.ts` deben cubrirse con tests unitarios en Vitest.
- **Peso de assets**: los clips de giro deben ser cortos (4–8 frames) para mantener mínimo el impacto en tiempo de carga del juego.
- **Calidad**: cumplir `npx tsc --noEmit`, tests unitarios, `npm run build` y `npm run build:game`.

## Acceptance Criteria
- Existen las imágenes 3/4 en `public/characters/` y las secuencias renderizadas de los 4 giros en `public/blender_renders/` para `troglodita` e `informatico`.
- `CharacterClipActor` soporta `turn_right_to_front`, `turn_left_to_front`, `turn_front_to_right` y `turn_front_to_left` con `footY` calibrado (sin saltos verticales en `groundY`).
- **Validación visual de assets**: los PNGs generados presentan transparencia limpia (sin halo blanco), proporción coherente entre `side` → `3/4` → `front` y pies alineados en `groundY`.
- **Validación visual en vídeo (Remotion)**: capturas (`npx remotion still`) en inicio, punto medio 3/4 y final del giro confirman transición fluida entre caminar y hablar de frente para ambos personajes.
- **Validación visual en juego (`npm run game`)**: verificación real en navegador con capturas durante la pulsación y soltado de cursores (`ArrowRight` / `ArrowLeft`) y con `showDebug` activo, confirmando pies, sombra y collider alineados durante el giro.
- Todos los tests unitarios, `npx tsc --noEmit`, `npm run build` y `npm run build:game` pasan sin errores.

## Out of Scope
- Exportación a `.glb` / WebGL (`Three.js`) — cubierta por el track `unified_2d_glb_character`.
- Animaciones de giro hacia atrás (`back`) o vistas traseras caminando.
- Cambios en las mecánicas de física, hitbox o escenarios.
