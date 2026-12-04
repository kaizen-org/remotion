# Pipeline Híbrido 2D Cartoon (Remotion SVG + Fallback Blender 2D)

Este proyecto arranca con **SVG puro en Remotion** para iterar rápido y permite cambiar cualquier acción o plano a un **rig 2D en Blender** (con deformación orgánica de malla + huesos) cuando un movimiento necesite mayor fluidez.

## 1. Motor Principal: SVG Puro en Remotion
- Rig articulado en T-Pose: `src/cartoon2d/rig/TrogloditaRigSVG.tsx`
- Poses, `spring()` con *overlapping*, ciclo de caminar y parpadeo: `src/cartoon2d/animation/kinematics.ts`
- Lip-sync compatible con **Rhubarb Lip Sync**: `src/cartoon2d/animation/lipsync.ts`
- Escena interactiva completa (1080p, 30fps): `src/cartoon2d/scenes/CoffeeShopInteractionScene.tsx`

## 2. Fallback 2D en Blender (Headless por CLI / IA)
Usa la hoja de personaje en T-Pose (`public/characters/troglodita_tpose.png`) para crear un rig 2D en Blender con deformación suave y exportar una secuencia PNG transparente en `public/blender_renders/<accion>/`:

```bash
npm run blender:walk
# o manualmente:
blender -b --python blender_pipeline/rig_2d_tpose.py -- --action walk --frames 24
```

Luego en Remotion basta con usar `<HybridCharacter backend="blender" blenderAction="walk" blenderFrameCount={24} ... />` o abrir la composición **`CoffeeShopCartoon2DBlenderWalk`**.

## 3. Lip-Sync Automático Real (Opcional, 100% gratis)
Instala [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync/releases) y genera el JSON desde cualquier voz `.wav`:

```bash
rhubarb -f json public/audio/dialogo.wav -o src/cartoon2d/animation/dialogo_lipsync.json
```

Pasa ese JSON directamente a `getMouthShapeFromRhubarb(data, frame, fps)`.
