# Workflow

## Principios de Desarrollo
1. **Planificación antes de implementación**: Todo cambio relevante se especifica en `conductor/tracks/<track_id>/` con `spec.md`, `plan.md`, `metadata.json` e `index.md`.
2. **Desacoplamiento por capas**:
   - **Phase 1**: Contratos, constantes de diseño, coordenadas de escenario (anchors/walkway) y props atómicos puros.
   - **Phase 2**: Composición del escenario/fondo modular con capas separadas (fondo, mobiliario, props interactivos/animables) y validación de layout.
   - **Phase 3**: Escena/composición de Remotion en `src/cartoon2d/scenes/`, registro en `src/Root.tsx` y validación de compilación/render.
3. **Verificación**:
   - Typecheck estricto con `npx tsc --noEmit` sin errores.
   - Verificación visual en Remotion Studio (`npm run dev`) o render de prueba (`npx remotion still` / `remotion render`) tras completar cada fase de implementación.
4. **Calidad**:
   - No duplicar constantes de estilo o geometría reutilizable; parametrizar props repetidos (p. ej. puestos de trabajo de frente).
   - Mantener compatibilidad con `HybridCharacter` (`svg` y `blender`) y las composiciones existentes.
