---
name: conductor-plan-only
description: >-
  Stack-agnostic Conductor methodology strictly limited to planning and
  specification inside conductor/. Creates and updates Conductor tracks
  (spec.md, plan.md, metadata.json, index.md, tracks.md) without ever touching
  git branches, writing outside conductor/, or implementing code.
license: Apache-2.0
metadata:
  version: "1.0"
---

# Conductor Plan-Only Methodology

Runbook agnóstico para planificar, especificar y gestionar *tracks* versionados exclusivamente dentro de `conductor/`, **sin tocar ramas de Git, sin escribir fuera de `conductor/` y sin implementar código**.

## Prohibiciones Absolutas (Inviolables)

1. **NUNCA tocar ramas ni estado de Git**: prohibido ejecutar `git checkout`, `git branch`, `git switch`, `git commit`, `git push`, `git merge`, `git rebase` o crear Pull Requests (`gh pr create`).
2. **NUNCA escribir fuera de `conductor/`**: toda creación, edición o movimiento de archivos debe ocurrir estrictamente dentro del directorio `conductor/`. Solo se permite **leer** código o archivos del repositorio para entender el contexto y alinear contratos.
3. **NUNCA implementar código**: prohibido crear o modificar código fuente, tests, scripts o configuraciones de la aplicación. Si el usuario pide implementar una fase o escribir código bajo esta skill, rechazar la escritura de código y limitarse a planificar/actualizar los documentos en `conductor/`.

## When to Use

- Crear un nuevo track con su especificación y plan en `conductor/tracks/<track_id>/`.
- Registrar, actualizar o archivar el estado de tracks en `conductor/tracks.md` y `conductor/archive/`.
- Inicializar la estructura base de `conductor/` en un repositorio nuevo.
- Refinar `spec.md`, `plan.md` o `metadata.json` de un track existente sin modificar código ni ramas Git.

## Decision Tree

| Situación | Acción |
|-----------|--------|
| No existe `conductor/` en el repo | Crear `index.md`, `product.md`, `tech-stack.md`, `workflow.md`, `tracks.md`, `tracks/`, `archive/` dentro de `conductor/` |
| El usuario pide especificar/planificar una tarea | Ejecutar **Crear un Track** (inspección solo lectura + crear 4 ficheros del track + registrar en `conductor/tracks.md`) |
| El usuario pide actualizar estado o notas de un track | Editar únicamente `metadata.json`, `plan.md`, `spec.md` o `conductor/tracks.md` |
| El usuario pide archivar un track cerrado | Mover `conductor/tracks/<track_id>/` a `conductor/archive/<track_id>/` y actualizar el enlace en `conductor/tracks.md` |
| El usuario pide implementar código o crear rama | **No ejecutar**: recordar que esta skill solo planifica en `conductor/`, sin tocar Git ni implementar código |

## Critical Patterns

1. **Solo lectura fuera de `conductor/`**: leer `conductor/workflow.md`, `conductor/tech-stack.md`, `conductor/tracks.md` y el código real relacionado únicamente en modo lectura para redactar `spec.md` y `plan.md` con precisión.
2. **Escritura confinada a `conductor/`**: verificar antes de cada escritura que la ruta destino comienza por `conductor/`.
3. **Cero operaciones de escritura en Git**: no comprobar ni cambiar ramas para ramificar, no hacer commits, no hacer push ni PRs.
4. **4 ficheros obligatorios por track** en `conductor/tracks/<track_id>/`:
   - `index.md` ([template](./resources/index.md))
   - `metadata.json` ([template](./resources/metadata.json))
   - `spec.md` ([template](./resources/spec.md))
   - `plan.md` ([template](./resources/plan.md))
5. **Planificación orientada a TDD y desacoplamiento**: aunque esta skill no implementa código, el `plan.md` debe estructurar las fases de menor a mayor acoplamiento (Phase 1 base/config → Phase 2 lógica core desacoplada → Phase 3 adaptadores/integración/validación) con tareas verificables.

## Step-by-Step Workflow

### 1. Crear un Track (Solo Planificación)
1. Leer `conductor/workflow.md`, `conductor/tech-stack.md` y `conductor/tracks.md` (si existen).
2. Inspeccionar en modo **solo lectura** los módulos existentes afectados para alinear contratos, convenciones y restricciones.
3. Definir `<track_id>` en `snake_case` (p. ej. `<area>_<objetivo>` o `<area>_<objetivo>_<YYYYMMDD>`).
4. Crear `conductor/tracks/<track_id>/` usando las plantillas de [resources/](./resources/):
   - `spec.md`: `Overview`, `Functional Requirements`, `Non-Functional Requirements`, `Acceptance Criteria` y `Out of Scope` explícito.
   - `plan.md`: fases ordenadas de menor a mayor acoplamiento, todas las casillas `[ ]`.
   - `metadata.json`: JSON válido con `status: "new"` y timestamps UTC ISO-8601.
   - `index.md`: enlaces relativos a `spec.md`, `plan.md` y `metadata.json`.
5. Añadir el track al final de `conductor/tracks.md` con estado `- [ ]`.
6. Validar que `metadata.json` es JSON válido.

### 2. Actualizar o Archivar un Track
1. Para actualizar estado o alcance, modificar únicamente los ficheros correspondientes dentro de `conductor/tracks/<track_id>/` y `conductor/tracks.md`.
2. Para archivar, mover `conductor/tracks/<track_id>/` a `conductor/archive/<track_id>/` y actualizar el enlace en `conductor/tracks.md`.
3. No ejecutar comandos de compilación, tests que modifiquen archivos fuera de `conductor/`, ni comandos de Git de escritura.

## Validation Commands

```bash
# Validar JSON de metadatos
python3 -m json.tool conductor/tracks/<track_id>/metadata.json > /dev/null

# Listar archivos del track creado dentro de conductor/
ls -la conductor/tracks/<track_id>/
```

## Resources

- **Guía de referencia**: [conductor_antigravity.md](../../../conductor/conductor_antigravity.md)
- **Plantillas de track**: [resources/index.md](./resources/index.md), [resources/metadata.json](./resources/metadata.json), [resources/spec.md](./resources/spec.md), [resources/plan.md](./resources/plan.md)
