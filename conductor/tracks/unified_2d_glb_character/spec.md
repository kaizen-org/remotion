# Specification: Personaje 2D Unificado en GLB para Vídeo y Juego

## Overview
Actualmente, los personajes 2D (`troglodita`, `informatico`) se renderizan desde Blender (`blender_pipeline/rig_2d_tpose.py` y `layered_side_rig.py`) como cientos de PNGs por clip en `public/blender_renders/` y se reproducen mediante `BlenderSequenceActor` en Remotion y `Canvas2D` en `src/game/`. Debido a que las vistas frontal (`*_tpose.png`) y laterales (`*_side_torso.png`, `*_side_limbs.png`, `*_side_left_*`) usan esqueletos e imágenes separadas, no existen transiciones suaves entre caminar lateralmente (`walk_right` / `walk_left`) y ponerse de frente (`front_idle` / `front_talk`) sin generar nuevos sprites.

Este track define un **pipeline de personaje 2D recortado en piezas y exportado a un único archivo `.glb` por personaje** desde Blender, reutilizando exclusivamente las texturas ya existentes en `public/characters/` y overlays faciales ya presentes en el proyecto, sin que ningún agente ni script genere nuevas imágenes JPG/PNG por pose o frame. El `.glb` contendrá las mallas planas 2D por capas, un armature unificado, los clips de animación (`front_idle`, `front_talk`, `walk_right`, `walk_left`) y la lógica de visibilidad/orientación para el cambio de vista.

Un controlador de animación compartido basado en Three.js (`THREE.AnimationMixer`) permitirá ejecutar el mismo `.glb` con **transiciones suaves (cross-fade y deceleración)** tanto de forma **determinista por frame en Remotion** (`@remotion/three`) como en **tiempo real en el juego de navegador** (`src/game/`).

## Functional Requirements
1. **Exportador Blender 2D → GLB sin renderizado de frames PNG**:
   - Construir un script en `blender_pipeline/` capaz de ensamblar un personaje 2D multicapa (`troglodita` y `informatico`) a partir de los assets ya existentes en `public/characters/` (sin crear ni solicitar nuevos JPG/PNG).
   - Unificar las vistas (`front`, `side_right`, `side_left`) bajo un único `Armature` raíz y grupos/colecciones de piezas por orientación con materiales unlit transparentes (`Alpha Clip` / `Alpha Blend` compatible con glTF 2.0).
   - Hornear (`bake`) y exportar en un único archivo `public/models/<character>_2d.glb` las acciones NLA independientes: `front_idle`, `front_talk`, `walk_right`, `walk_left` (y curvas de cruce de orientación si se definen por escala/visibilidad en el rig).
   - Incluir los planos/nodos de boca (`mouth_A`..`mouth_F`, `mouth_X`) y parpadeo (`blink`) dentro del `.glb` para poder controlarlos por programa en vídeo y juego.
2. **Núcleo compartido de estado y blending (`AnimationMixer` dual)**:
   - Crear un módulo agnóstico de runtime (puro/desacoplado de React DOM y de Remotion) que gestione la máquina de estados del personaje: estado actual, estado objetivo, progreso de transición (`crossFadeDuration`), velocidad de reproducción modulada por desplazamiento (evitando patinaje de pies) y selección de visema/parpadeo.
   - Soportar **dos modos de evaluación** sobre el mismo modelo de estado:
     - **Modo determinista (`evaluateAtTime` / `setTime`)**: dado un `frame` y `fps` (o timeline de keyframes), calcula los pesos exactos de cada acción y el tiempo de ciclo sin depender de `requestAnimationFrame` ni estado mutable entre renders (requisito de Remotion).
     - **Modo tiempo real (`step(dt)`)**: avanza el `THREE.AnimationMixer` de forma incremental con `dt` fijo (`FIXED_DT = 1/60`) y ejecuta `crossFadeTo` al cambiar entre `walk_left`, `walk_right`, `front_idle` y `front_talk`.
3. **Integración en Vídeo (Remotion)**:
   - Implementar un componente actor (`GlbCharacterActor`) compatible con las composiciones `1920x1080` @ `30fps` de `src/cartoon2d/scenes/` usando `@remotion/three` (`ThreeCanvas` con cámara ortográfica transparente superpuesta al escenario SVG).
   - Soportar transiciones declarativas en escena (p. ej. caminar hacia el centro, frenar y girar suavemente a `front_idle` y `front_talk` sincronizado con `RhubarbLipSyncData` / `voz_lipsync.json`) con alineación exacta de pies sobre `walkBaselineY` / `groundY`.
   - Mantener compatibilidad total con `CharacterClipActor` y las composiciones existentes en `src/Root.tsx`, añadiendo una composición de demostración/validación en `src/Root.tsx`.
4. **Integración en Juego (Navegador / Vite)**:
   - Integrar el cargador de `.glb` (`GLTFLoader`) y el controlador de blending en `src/game/` (`glbLoader` y `GameViewport`), manteniendo la interfaz física (`stepPhysics`), colisiones AABB, selector (`SelectorOverlay`) y escenarios (`office`, `coffeeshop`, `park`) existentes.
   - Asegurar que al soltar las teclas de movimiento el personaje realice una transición suave de `walk_left`/`walk_right` hacia `front_idle` (en lugar de un corte instantáneo de sprite), y que la sombra de contacto y el collider sigan alineados a los pies.
   - Permitir fallback controlado o coexistencia limpia con el backend PNG actual mediante configuración del catálogo (`CHARACTER_CATALOG`).

## Non-Functional Requirements
- **Cero generación de imágenes nuevas**: prohibido generar nuevos archivos `.png` o `.jpg` de pose/vista con IA o scripts; solo se reutilizan las texturas existentes en `public/characters/` y overlays faciales ya presentes en el repo.
- **Determinismo en Remotion**: el renderizado en vídeo debe producir exactamente el mismo frame ante cualquier salto aleatorio en la línea de tiempo (`seek` en Remotion Studio o renderizado paralelo).
- **Rendimiento en navegador**: un único `.glb` ligero por personaje que sustituya la descarga y decodificación de cientos de PNGs por personaje, manteniendo 60 FPS en el juego.
- **Testabilidad**: la lógica de máquina de estados, cálculo de pesos de transición, sincronización de visemas y contrato de catálogo deben tener tests unitarios aislados de WebGL/Blender.
- **Calidad**: cumplir `npx tsc --noEmit`, `npm run build` (`remotion bundle`), `npm run build:game` (`vite build`) y la suite de tests existente.

## Acceptance Criteria
- Existe un script reproducible en `blender_pipeline/` y un comando en `package.json` que genera `public/models/troglodita_2d.glb` (e `informatico_2d.glb`) usando únicamente imágenes existentes.
- El `.glb` contiene las acciones `front_idle`, `front_talk`, `walk_right`, `walk_left` y los nodos de expresión facial (`mouth_*`, `blink`).
- En vídeo (Remotion), una escena de prueba muestra al personaje caminando, frenando con transición suave hacia `front_idle` y pasando a `front_talk` con lip-sync, con renderizado determinista frame a frame.
- En el juego (`npm run game`), el personaje responde a los cursores/WASD con transiciones suaves entre `walk_left` / `walk_right` y `front_idle`, respetando colisiones, hitbox y alineación al suelo en todos los escenarios.
- `npx tsc --noEmit`, los tests unitarios (nuevos y existentes), `npm run build` y `npm run build:game` pasan sin errores.

## Out of Scope
- Redibujar personajes desde cero o generar vistas 3/4 nuevas mediante modelos de generación de imágenes.
- Convertir los escenarios SVG (`OfficeBackground`, `CoffeeShopBackground`, `ParkWalkwayBackground`) a 3D completo.
- Física de ragdoll o iluminación PBR compleja (el estilo visual debe permanecer 2D cartoon unlit).
- Multijugador o audio/lip-sync en tiempo real con micrófono dentro del juego.
