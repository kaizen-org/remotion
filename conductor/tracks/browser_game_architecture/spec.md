# Specification: Arquitectura de Juego 2.5D en Navegador con Recursos de Remotion

## Overview
Diseñar e implementar la arquitectura necesaria para ejecutar un **juego interactivo en navegador** reutilizando directamente los recursos gráficos y de animación ya existentes en la aplicación de Remotion:
- **Personajes**: `troglodita` e `informatico` (secuencias PNG transparentes de Blender en `public/blender_renders/` y metadatos de `CHARACTER_CLIPS` / `getClipFootOffset` en `src/cartoon2d/rig/CharacterClipActor.tsx`, más soporte opcional de `TrogloditaRigSVG`).
- **Escenarios**: `office` (`OfficeBackground` y `OFFICE_STAGE_ANCHORS` en `src/cartoon2d/props/OfficeProps.tsx` y `officeLayout.ts`), `coffeeshop` (`CoffeeShopBackground` en `src/cartoon2d/props/CoffeeShopProps.tsx`) y `park` (`ParkWalkwayBackground` en `src/cartoon2d/scenes/DualCharactersScene.tsx`).

El jugador podrá elegir personaje y escenario, desplazarse libremente con las teclas de cursor (y `WASD`) por el suelo navegable, chocar y deslizarse contra los elementos del entorno (escritorios, rack de servidores, máquina de refrescos, mostrador, límites de pared) mediante un motor de física determinista, y percibir una **fluidez idéntica o superior a los vídeos renderizados** gracias a la precarga/decodificación en memoria (`ImageBitmap`) y al renderizado en `<canvas>` a 60Hz con reloj de animación desacoplado.

---

## Architecture Overview

```text
+-----------------------------------------------------------------------+
|                         Browser App Entry (Vite)                      |
|  [Character & Stage Selector UI]  -->  [GameShell + HUD + Debug F1]   |
+-----------------------------------+-----------------------------------+
                                    |
        +---------------------------+---------------------------+
        v                                                       v
+-------------------------------+               +-------------------------------+
|   Asset Preloader & Cache     |               |    Input Controller (DOM)     |
| - Carga clips de CHARACTER_   |               | - ArrowKeys / WASD            |
|   CLIPS desde public/         |               | - Normalización diagonal      |
| - Decodifica ImageBitmap[]    |               | - Prevención scroll navegador |
| - Progreso de carga           |               +---------------+---------------+
+---------------+---------------+                               |
                |                                               v
                |                               +-------------------------------+
                |                               |  Physics & Collision Engine   |
                |                               |  (Pure TS, sin DOM/React)     |
                |                               | - Fixed Timestep (1/60s)      |
                |                               | - Aceleración + Fricción      |
                |                               | - AABB vs WalkableArea        |
                |                               | - AABB vs StageCollider[]     |
                |                               | - Axis-Separated Sliding      |
                |                               | - AnimState & WalkClock       |
                |                               +---------------+---------------+
                |                                               |
                +-----------------------+-----------------------+
                                        v
+-----------------------------------------------------------------------+
|                Hybrid Layered Renderer (1920x1080 Viewport)           |
|  Layer 1 (SVG): StageBackground(frame = elapsed*30, fps=30, 'back')   |
|  Layer 2 (Canvas2D 60Hz): Sombra de contacto + ImageBitmap (footY)    |
|  Layer 3 (SVG): StageBackground(frame = elapsed*30, fps=30, 'front')  |
|  Layer 4 (Canvas2D opcional): Debug Hitboxes / Anchors / Velocidad    |
+-----------------------------------------------------------------------+
```

### Decisiones Clave de Diseño

1. **Separación estricta entre `remotion` y la lógica del juego**:
   - Actualmente `OfficeProps.tsx`, `CoffeeShopProps.tsx`, `officeLayout.ts` y `CharacterClipActor.tsx` **no importan `remotion`** (solo `BlenderSequenceActor.tsx` usa `Img`, `staticFile`, `useCurrentFrame`).
   - El juego consumirá los fondos SVG (`OfficeBackground`, `CoffeeShopBackground`, y `ParkWalkwayBackground` extraído a `src/cartoon2d/props/ParkProps.tsx`) pasando `frame = elapsedSeconds * 30` y `fps = 30`, manteniendo vivas todas las animaciones ambientales (LEDs del rack, brillo de monitores, nubes, etc.) sin ejecutar el runtime de Remotion Studio.
2. **Fluidez equivalente al vídeo (`ImageBitmap` + Canvas2D + Fixed Timestep)**:
   - Usar `<img src="...">` cambiando el `src` en cada frame provoca parpadeos (*flicker*) y micro-tirones por decodificación de PNG en el hilo principal.
   - El módulo `AssetPreloader` descargará y decodificará con `createImageBitmap` todos los PNGs de los clips activos (`walk_side`/`walk_left`/`front_idle`, 24–48 frames por clip) antes de iniciar la partida.
   - El loop de renderizado correrá a `requestAnimationFrame` (60–120Hz) interpolando posición entre ticks de física (`1/60s`), mientras el índice del sprite avanza al ritmo exacto de los vídeos (`30fps`, modulado suavemente por la velocidad real de desplazamiento para evitar efecto *moonwalk* o patinaje al acelerar/frenar o chocar).
3. **Sistema de Coordenadas 2.5D y Colisiones con Deslizamiento**:
   - Todas las coordenadas del mundo operan en el espacio canónico `1920x1080` (escalado CSS/transform responsivo al tamaño de la ventana).
   - La posición `(x, y)` del jugador representa el **punto de contacto de sus pies** (`walkBaselineY` en escenas de vídeo, ahora generalizado a un área caminable 2D en profundidad `Y` y anchura `X`).
   - Cada obstáculo del escenario define un `StageCollider` (AABB a nivel del suelo con `x, y, width, height`) y una línea de profundidad `zBaselineY` para ordenamiento visual (*Y-sorting*) cuando proceda.
   - La resolución de colisiones se ejecuta de forma separada por ejes (**X primero, luego Y**), de modo que si el jugador camina en diagonal contra un escritorio o la máquina de refrescos, se desliza suavemente a lo largo del borde sin quedarse enganchado.

---

## Functional Requirements

1. **Catálogo de Personajes Seleccionables**:
   - Soportar al menos `troglodita` e `informatico` mediante un registro declarativo (`CHARACTER_CATALOG`) basado en `CHARACTER_CLIPS` y `getClipFootOffset`.
   - Definir por personaje: clips disponibles (`walk_right`, `walk_left`, `front_idle`), fallback seguro si un clip no existe (p. ej. `informatico` carece de `front_talk` en `public/blender_renders/`), hitbox de pies (`colliderWidth`, `colliderHeight`), escala base (`0.88` para `troglodita`, `0.86` para `informatico`) y parámetros de movimiento (`maxSpeedX`, `maxSpeedY`, `acceleration`, `friction`).
2. **Catálogo de Escenarios Jugables con Mapa de Colisiones**:
   - **`office` (Despacho Informático)**: reutiliza `OfficeBackground` y `OFFICE_STAGE_ANCHORS`. Área caminable en el suelo (`y` aprox. `825..1055`, `x` `60..1860`) con colliders sólidos en la base de: `serverRack`, `deskFront1`, `deskFront2`, `deskSide`, `vendingMachine` y paredes laterales.
   - **`coffeeshop` (Cafetería)**: reutiliza `CoffeeShopBackground` con área caminable y colliders para el mostrador y mobiliario.
   - **`park` (Parque / Paseo)**: reutiliza `ParkWalkwayBackground` (extraído como componente puro reutilizable) con área caminable y colliders de edificios/bancos/límites.
3. **Control por Cursores y Física 2.5D**:
   - Mover al personaje con las teclas de cursor (`ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`) y opcionalmente `WASD`, con vector normalizado en diagonales.
   - Simulación en timestep fijo (`60Hz`) con aceleración progresiva, fricción al soltar teclas y respuesta inmediata al cambiar de dirección.
   - Al chocar con un elemento sólido, detener el avance en el eje bloqueado permitiendo deslizamiento en el eje libre y emitiendo un evento de colisión (`onCollision`) utilizable para feedback visual/sonoro.
4. **Animación Fluida Sincronizada**:
   - Máquina de estados (`idle`, `walk_left`, `walk_right`) determinada por la velocidad y dirección del cuerpo físico.
   - Precarga completa de frames en memoria (`ImageBitmap`) con barra de progreso antes de mostrar el escenario activo, garantizando **0 parpadeos** y **0 frames perdidos** al cambiar entre `idle` y `walk`.
   - Alineación precisa de pies al suelo mediante `getClipFootOffset(clip, character)` y sombra elíptica dinámica bajo `(x, y)`.
5. **Interfaz de Selección y Depuración**:
   - Pantalla/panel inicial para elegir **Personaje** (con vista previa animada) y **Escenario**, más botón/atajo para cambiar de personaje o escenario en cualquier momento.
   - Modo de depuración visual (`F1` o toggle en HUD) que dibuja los límites de `walkableArea`, los rectángulos `StageCollider`, el hitbox de pies del jugador y su vector de velocidad.

---

## Non-Functional Requirements

- **Desacoplamiento total del motor de física**: El paquete `src/game/engine/` debe ser TypeScript puro sin imports de `react`, `remotion`, `window` o DOM, permitiendo tests unitarios rápidos y deterministas.
- **No regresión en Remotion**: Todas las composiciones existentes en `src/Root.tsx` (`TrogloditaOfficeStage`, `DualCharactersShowcase`, `CoffeeShopCartoon2D`, etc.), `npx tsc --noEmit` y `npm run build` (`remotion bundle`) deben seguir funcionando sin cambios de comportamiento.
- **Rendimiento en Navegador**:
  - Loop de renderizado estable a `60fps` sin asignaciones innecesarias de memoria por frame en el hot-path de `<canvas>`.
  - Tamaño de textura y decodificación controlada: precargar bajo demanda los clips del personaje seleccionado (y cachearlos en sesión si el usuario cambia de personaje).
- **Calidad de Código**: Cumplir `conductor/workflow.md` (`strict: true`, cero duplicación de lógica de colisión o constantes espaciales entre `officeLayout.ts` y el manifiesto del juego).

---

## Acceptance Criteria

- Existe un catálogo tipado de personajes (`troglodita`, `informatico`) y escenarios (`office`, `coffeeshop`, `park`) con sus áreas caminables y colliders derivados de las coordenadas reales del proyecto.
- El motor de física y colisiones pasa una suite completa de tests unitarios (movimiento, normalización diagonal, fricción, colisión AABB contra bordes y obstáculos, deslizamiento por ejes, máquina de estados de animación).
- El cargador de assets precarga y decodifica en `ImageBitmap` las secuencias de `public/blender_renders/` sin errores 404 y con manejo de fallbacks.
- El juego se ejecuta en el navegador (mediante script `npm run game` / Vite) permitiendo:
  1. Seleccionar personaje (`troglodita` o `informatico`) y escenario (`office`, `coffeeshop`, `park`).
  2. Caminar en 8 direcciones con los cursores.
  3. Chocar y deslizarse limpiamente contra el mobiliario/elementos del escenario (verificable con overlay `F1`).
  4. Visualizar animaciones de caminata e idle tan fluidas como en los vídeos de Remotion.
- `npx tsc --noEmit` y `npm run build` (`remotion bundle`) pasan sin errores tras la integración.

---

## Out of Scope

- Generación de nuevos renders en `blender_pipeline/` (se usan exclusivamente los clips ya existentes en `public/blender_renders/`).
- Multijugador en red, persistencia en servidor o backend.
- Sistema complejo de diálogos/misiones RPG o física rígida rotacional (Box2D/Matter.js); el movimiento 2.5D se resuelve con AABB + deslizamiento por ejes.
- Audio/lip-sync interactivo en tiempo real con `voz.wav` (puede añadirse en un track futuro usando `front_talk` donde exista).
