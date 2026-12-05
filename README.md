# Techno Cave — Remotion 2D/GLB & Juego 2.5D

Proyecto de animación **2D cartoon** y **juego 2.5D en navegador** que comparte personajes (`troglodita` e `informatico`) y escenarios (`office`, `coffeeshop`, `park`) entre **Remotion** (renderizado determinista de vídeo) y **Vite + Three.js** (tiempo real a 60 Hz).

## Características principales

- **Personajes 2D unificados en GLB (`public/models/*_2d.glb`)**: exportados desde Blender a partir de las piezas e ilustraciones de `public/characters/` con materiales *unlit* transparentes, un único `Armature`, acciones (`front_idle`, `front_talk`, `walk_right`, `walk_left`), nodos faciales (`mouth_A..F`, `mouth_X`, `blink`) y transiciones suaves (*cross-fade*).
- **Escenas de vídeo con Remotion (`src/cartoon2d/`)**: composiciones `1920x1080 @ 30fps` con lip-sync compatible con Rhubarb (`voz_lipsync.json`) y actores tanto en secuencia PNG (`CharacterClipActor`) como en GLB (`GlbCharacterActor` con `@remotion/three`).
- **Juego 2.5D en navegador (`src/game/`)**: selector de personaje y escenario, física con aceleración/fricción, colisiones AABB, alineación de sombra al suelo y modo depuración de hitboxes.

## Requisitos previos

- **Node.js** 18+ y **npm**
- **Blender** (solo necesario si quieres regenerar los archivos `.glb` o secuencias de `blender_pipeline/`)

## Instalación

```bash
npm install
```

## Cómo arrancar la aplicación

### 1. Juego en navegador (Vite)

```bash
npm run game
```

Abre la URL local que muestre Vite (por defecto `http://localhost:5173`).

- **Controles**: `Cursores` o `WASD` para moverte, `F1` para mostrar/ocultar hitboxes y área caminable.

### 2. Remotion Studio (vídeo)

```bash
npm run dev
```

Abre Remotion Studio para previsualizar y editar todas las composiciones registradas en `src/Root.tsx` (por ejemplo `GlbTransitionShowcase`, `TrogloditaOfficeStage`, `DualCharactersShowcase`, `CoffeeShopCartoon2D`).

### 3. Renderizar vídeos o fotogramas

```bash
# Vídeos preconfigurados
npm run render
npm run render:showcase
npm run render:dual
npm run render:cafe

# Fotograma suelto de la escena GLB
npx remotion still GlbTransitionShowcase out/glb_showcase.png --frame 100
```

### 4. Regenerar los personajes `.glb` desde Blender (opcional)

```bash
npm run blender:glb
```

Genera `public/models/troglodita_2d.glb` e `public/models/informatico_2d.glb` usando `blender_pipeline/build_unified_2d_glb.py`.

## Tests y builds de verificación

```bash
npx vitest run       # Tests unitarios
npx tsc --noEmit     # Typecheck estricto de TypeScript
npm run build        # Bundle de Remotion
npm run build:game   # Build de producción del juego (Vite)
```

## Estructura del proyecto

- `src/cartoon2d/` — Escenas, props SVG, animación, lip-sync y runtime compartido GLB (`src/cartoon2d/glb/`).
- `src/game/` — Motor del juego 2.5D, catálogo de personajes/escenarios, cargadores y viewport WebGL/Canvas2D.
- `blender_pipeline/` — Scripts de Blender para rigging 2D y exportación unificada a `.glb`.
- `public/models/` — Modelos `.glb` unificados de `troglodita` e `informatico`.
- `public/characters/` — Ilustraciones base de los personajes.
- `conductor/` — Especificaciones, planes de implementación y estado de tracks.
