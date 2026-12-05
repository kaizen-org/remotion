# Implementation Plan: Personaje 2D Unificado en GLB para Vídeo y Juego

## Phase 1: Contratos compartidos, máquina de estados y blending determinista/tiempo real
- [x] Task: Definir contratos de personaje GLB y máquina de estados compartida en `src/cartoon2d/glb/types.ts` (acciones soportadas `front_idle`, `front_talk`, `walk_right`, `walk_left`, configuración de `crossFadeDuration`, visemas `A..F`/`X`, parpadeo y anclaje de pies `footY`).
    - [x] Escribir tests unitarios que fallen en `src/cartoon2d/glb/__tests__/transitionState.test.ts` cubriendo: transiciones `walk_right -> front_idle`, `walk_left -> front_idle`, `front_idle -> front_talk`, interrupción de transición a mitad de progreso y evaluación determinista a partir de timeline (`evaluateClipTimeline(frame, fps, segments)`).
    - [x] Implementar la lógica pura de transición y cálculo de pesos en `src/cartoon2d/glb/transitionState.ts` sin dependencias de DOM, Three.js ni Remotion.
    - [x] Verificar que los tests unitarios pasan.
- [x] Task: Implementar controlador puro de lip-sync y parpadeo para nodos GLB (`src/cartoon2d/glb/faceController.ts`) compatible con `RhubarbLipSyncData` y con el ciclo determinista de parpadeo (`~3.2s`).
    - [x] Escribir tests unitarios cubriendo selección de visema por segundo/frame y fallback a `X` cuando no hay audio.
    - [x] Implementar `faceController.ts` y verificar que los tests pasan.
- [x] Task: Conductor - User Manual Verification 'Phase 1' (Protocol in workflow.md)

## Phase 2: Pipeline Blender 2D → GLB (unificación de rig y acciones exportables)
- [x] Task: Diseñar y construir el ensamblador de rig 2D unificado en `blender_pipeline/build_unified_2d_glb.py` reutilizando `routines.py` y únicamente las texturas existentes en `public/characters/` (`*_tpose.png`, `*_side_torso.png`, `*_side_limbs.png`, `*_side_left_*`, overlays faciales).
    - [x] Configurar materiales unlit transparentes compatibles con exportación glTF 2.0 (`KHR_materials_unlit` / `Alpha`) verificando transparencia limpia en el `.glb`.
    - [x] Unificar bajo un único `Armature` las piezas frontales y laterales (grupos con control de visibilidad/escala de cruce para orientación frontal/izquierda/derecha) y adjuntar los nodos faciales `mouth_*` y `blink`.
    - [x] Hornear (`bake`) en NLA tracks independientes las acciones `front_idle`, `front_talk`, `walk_right` y `walk_left` y exportar `public/models/troglodita_2d.glb` (e `informatico_2d.glb` donde existan sus assets).
- [x] Task: Añadir script de generación en `package.json` (`blender:glb`) y verificar el `.glb` resultante inspeccionando clips, nodos y tamaño de archivo.
- [x] Task: Conductor - User Manual Verification 'Phase 2' (Protocol in workflow.md)

## Phase 3: Adaptador de Vídeo en Remotion (`GlbCharacterActor`)
- [x] Task: Implementar cargador y wrapper de `THREE.AnimationMixer` determinista (`src/cartoon2d/glb/GlbMixerRunner.ts`) que aplique los pesos calculados por `transitionState.ts` y el estado facial de `faceController.ts` sobre la escena GLTF cargada.
    - [x] Escribir tests unitarios con un fake de `AnimationAction` verificando que `setEffectiveWeight`, `time` y `update(0)` dejan el mixer en estado idéntico ante llamadas fuera de orden (seeking).
- [x] Task: Crear `src/cartoon2d/rig/GlbCharacterActor.tsx` usando `@remotion/three` (`ThreeCanvas` ortográfico transparente) con props alineadas a `CharacterClipActor` (`character`, `segments` o `clip`, `scale`, `lipsyncData`, `groundY`).
- [x] Task: Crear escena de demostración en `src/cartoon2d/scenes/GlbTransitionShowcaseScene.tsx` y registrarla en `src/Root.tsx` mostrando: entrada caminando (`walk_right`) → deceleración y giro suave a `front_idle` → habla con lip-sync (`front_talk`) → giro y salida (`walk_left`).
- [x] Task: Conductor - User Manual Verification 'Phase 3' (Protocol in workflow.md)

## Phase 4: Adaptador de Juego (`src/game/`) y Validación Final
- [ ] Task: Extender `src/game/types.ts` y `src/game/catalog/characters.ts` para soportar backend `'glb' | 'png'` por personaje (manteniendo `colliderWidth`, `colliderHeight`, `scale` y física existentes).
- [ ] Task: Implementar cargador de modelo `.glb` en `src/game/assets/glbLoader.ts` (cacheado por `CharacterId`) y adaptador de renderizado WebGL sincronizado con el canvas de escenario/debug en `src/game/renderer/GameViewport.tsx`.
    - [ ] Conectar `stepAnimation` con `GlbMixerRunner` en modo tiempo real (`FIXED_DT`) para realizar `crossFade` suave entre `walk_left` / `walk_right` y `front_idle`.
    - [ ] Verificar que la sombra de contacto, las colisiones AABB y `showDebug` siguen alineados exactamente a los pies del personaje en `office`, `coffeeshop` y `park`.
- [ ] Task: Validar builds, tests y quality gates completos:
    - [ ] Ejecutar suite completa de tests unitarios (Vitest).
    - [ ] Ejecutar `npx tsc --noEmit`.
    - [ ] Ejecutar `npm run build` (`remotion bundle`) y renderizar un still/clip corto de verificación con `npx remotion still`.
    - [ ] Ejecutar `npm run build:game` (`vite build`) y verificar en navegador (`npm run game`) el movimiento fluido y las transiciones.
- [ ] Task: Conductor - User Manual Verification 'Phase 4' (Protocol in workflow.md)
