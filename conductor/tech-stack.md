# Tech Stack

- **Framework de vídeo**: Remotion `^4.0.0` (`@remotion/cli`, `@remotion/three`)
- **UI / Renderizado**: React `^18.3.1`, TypeScript `^5.7.2` (`strict: true`)
- **Escenas 2D Cartoon (`src/cartoon2d/`)**:
  - `src/cartoon2d/rig/HybridCharacter.tsx` (`backend: 'svg' | 'blender'`)
  - `src/cartoon2d/props/` (componentes SVG modulares y fondos animados por `frame` y `fps`)
  - `src/cartoon2d/scenes/` (composiciones `1920x1080` @ `30fps` registradas en `src/Root.tsx`)
  - `src/cartoon2d/animation/` (`kinematics.ts`, `lipsync.ts`, datos Rhubarb JSON)
- **Pipeline 3D / Blender 2D**: Three.js (`three`, `@react-three/fiber`) y `blender_pipeline/`
- **Validación**: `npx tsc --noEmit` y `npm run build` (`remotion bundle`)
