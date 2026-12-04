---
name: conductor-implement
description: >-
  Stack-agnostic Conductor methodology focused strictly on implementing an
  existing track definition already created in conductor/tracks/<track_id>/.
  Handles branch setup from main, phase-by-phase TDD execution, atomic commits,
  plan/metadata/tracks.md progress updates, final validation, push, and PR
  creation.
license: Apache-2.0
metadata:
  version: "1.0"
---

# Conductor Implement Methodology

Runbook agnóstico para implementar, verificar y entregar un *track* ya definido previamente en `conductor/tracks/<track_id>/` (por ejemplo, generado con `conductor-plan-only`), siguiendo TDD estricto, commits atómicos y entrega mediante Pull Request.

## When to Use

- Implementar un track existente en `conductor/tracks/<track_id>/` que ya cuenta con `spec.md`, `plan.md` y `metadata.json`.
- Ejecutar una fase concreta (`Phase N`) o completar todas las fases pendientes de un track definido en `conductor/`.
- Validar, subir la rama y abrir Pull Request contra `main` tras completar la implementación de un track.

## Precondición Obligatoria

- **El track debe existir previamente en `conductor/`**: antes de empezar, verificar que existen `conductor/tracks/<track_id>/spec.md`, `plan.md`, `metadata.json` e `index.md`, y que el track figura en `conductor/tracks.md`.
- Si el track **no existe**, no improvisar la especificación aquí: indicar al usuario que primero se debe definir el track con `conductor-plan-only`.

## Decision Tree

| Situación | Acción |
|-----------|--------|
| El usuario no indica `<track_id>` o hay ambigüedad | Listar los tracks pendientes (`[ ]` o `[~]`) de `conductor/tracks.md` y preguntar al usuario cuál implementar antes de continuar |
| No existe `conductor/tracks/<track_id>/` | Detenerse y pedir crear primero la definición con `conductor-plan-only` |
| Inicio de implementación en `main` (o rama ajena) | Crear una rama nueva desde `main` (`git checkout -b <tipo>/<track_id> main`) |
| El usuario pide implementar la Fase N | Ejecutar **Ejecución por Fases** (TDD por tarea, commit por tarea, checkpoint de fase, marcar `[x]` en `plan.md`) |
| Se completan todas las fases | Marcar `status: "completed"` en `metadata.json` y `[x]` en `conductor/tracks.md` |
| Al finalizar el desarrollo | Confirmar `git status` limpio, `git push -u origin <rama>`, crear PR contra `main` (o rama base), esperar a que terminen las GitHub Actions, revisar fallos o comentarios de revisión, corregirlos si aplican y mostrar la URL |

## Critical Patterns

1. **Rama dedicada desde `main` al inicio**: antes de modificar archivos, verificar `git branch --show-current`. Si se está en `main`, crear una rama nueva desde `main` (`git checkout -b <tipo>/<track_id> main`). Si ya se está en otra rama, confirmar con `git merge-base main HEAD` que parte de `main` para este track; si no, volver a `main` y crear una rama nueva.
2. **Leer la definición completa antes de codificar**: leer `conductor/workflow.md`, `conductor/tech-stack.md`, `conductor/tracks.md`, y del track objetivo `spec.md`, `plan.md` y `metadata.json`. Respetar el alcance (`Out of Scope`) y los criterios de aceptación (`Acceptance Criteria`).
3. **TDD obligatorio**: escribir primero un test que falle, ejecutarlo para confirmar el fallo (Rojo), implementar lo mínimo (Verde), refactorizar y ejecutar la suite completa.
4. **Aislamiento de infraestructura**: desacoplar lógica pura (parsers, validaciones, máquinas de estado, reglas de negocio) detrás de interfaces para testear en local con *fakes*; mantener adaptadores de I/O, red, BD o hardware separados.
5. **Validar todos los targets**: al cerrar una fase, ejecutar tanto la suite de tests como la compilación/lint/typecheck de todos los entornos del proyecto (no solo el entorno de test).
6. **Commits atómicos, push, PR y seguimiento de CI/review**: un commit por tarea con mensaje convencional en imperativo y cuerpo explicativo; un commit para la actualización de `plan.md`/`metadata.json`/`tracks.md` al cerrar fase. Al finalizar, hacer `git push` de la rama, abrir un Pull Request contra la rama base, esperar a que finalicen todas las GitHub Actions lanzadas y revisar tanto posibles fallos de CI como comentarios de revisión (CodeQL, Copilot o revisores) antes de dar por cerrada la entrega.
7. **Sin secretos fuera de configuración**: verificar al cierre de cada fase que no haya credenciales hardcodeadas fuera del archivo de configuración autorizado por el proyecto.

## Step-by-Step Workflow

### 0. Verificar Track y Preparar Rama
1. Identificar el `<track_id>` objetivo indicado por el usuario (por ID, ruta `@conductor/tracks/<track_id>` o nombre). Si no se especificó y hay varios tracks pendientes en `conductor/tracks.md`, listarlos y preguntar cuál implementar antes de continuar.
2. Verificar que existen `conductor/tracks/<track_id>/spec.md`, `plan.md`, `metadata.json` e `index.md`.
3. Leer `conductor/workflow.md`, `conductor/tech-stack.md`, `conductor/tracks.md` y los ficheros del track.
4. Comprobar la rama actual (`git branch --show-current`) y el estado (`git status`).
5. Si se está en `main` o en una rama de otro desarrollo, crear una rama nueva desde `main`: `git checkout -b <tipo>/<track_id> main`.

### 1. Implementar una Fase
1. Si es la primera fase del track, actualizar `metadata.json` (`"status": "in_progress"`) y `conductor/tracks.md` (`- [~]`).
2. Para cada tarea de la fase definida en `plan.md`:
   - **Red**: escribir test que falle y verificar fallo con el runner de tests del proyecto.
   - **Green**: implementar lo mínimo para pasar el test.
   - **Refactor**: limpiar código y comprobar *quality gates* de `conductor/workflow.md`.
   - **Verify**: ejecutar la suite completa de tests.
   - **Commit**: `git add <archivos>` y `git commit -m "<tipo>(<scope>): <imperativo>" -m "<qué cambió y por qué>"`.
3. **Checkpoint de fase**:
   - Ejecutar suite completa de tests + builds/lint/typecheck de todos los targets configurados.
   - Verificar que no hay secretos hardcodeados fuera del fichero de configuración ni incumplimientos de `conductor/workflow.md`.
   - Marcar tareas completadas con `[x]` en `plan.md` y actualizar `updated_at` en `metadata.json`.
   - Si era la última fase, cambiar `metadata.json` a `"status": "completed"` y `conductor/tracks.md` a `- [x]`.
   - Commitear el avance del track (`chore(conductor): mark Phase N complete for <track_id>`).

### 2. Validación y Entrega
1. Asegurar que no quedan cambios sin commitear, confirmar `git status` limpio y revisar `git log` de la rama.
2. Si existe entorno real de prueba y el usuario lo solicita, validar end-to-end inspeccionando logs.
3. Hacer `git push -u origin <rama>`.
4. Crear un Pull Request contra `main` (o la rama base configurada en el repo, p. ej. `develop`) con `gh pr create --base <base> --fill` o con título/cuerpo del track.
5. **Esperar a las GitHub Actions del PR**: monitorizar los checks lanzados (`gh pr checks <pr_number> --watch` o `gh run list --branch <rama>` + `gh run watch`) hasta que todos los workflows terminen.
6. **Revisar fallos de CI y comentarios del PR**:
   - Si algún workflow/check falla: inspeccionar los logs con `gh run view <run_id> --log-failed`, diagnosticar la causa raíz, corregirla, verificar los tests en local, hacer commit y `git push`.
   - Consultar comentarios y revisiones del PR (`gh pr view <pr_number> --json comments,reviews` y `gh api repos/<owner>/<repo>/pulls/<pr_number>/comments`): evaluar si tienen sentido; si aplican, implementar las correcciones, pasar los tests, hacer commit + `git push` y marcar los hilos atendidos como resueltos (`resolveReviewThread` vía `gh api graphql`). Si alguno no aplica o requiere decisión del usuario, explicarlo claramente.
   - Repetir la espera de checks tras cada nuevo push hasta que todas las GitHub Actions pasen en verde y no queden comentarios accionables abiertos.
7. **Mostrar la URL del Pull Request** y el estado final de los checks al usuario.

## Validation Commands

```bash
# Verificar existencia del track en conductor/
ls -la conductor/tracks/<track_id>/

# Verificar rama actual y base respecto a main
git branch --show-current
git merge-base main HEAD

# Validar JSON de metadatos tras actualizar estado
python3 -m json.tool conductor/tracks/<track_id>/metadata.json > /dev/null

# Revisar estado e historial de commits atómicos
git status
git log -n 10 --oneline

# Subir rama, crear Pull Request y esperar a las GitHub Actions
git push -u origin <rama>
gh pr create --base main --fill
gh pr checks <pr_number> --watch

# Si falla un workflow: ver logs del job fallido
gh run list --branch <rama> --limit 5
gh run view <run_id> --log-failed

# Revisar comentarios y revisiones del PR
gh pr view <pr_number> --json comments,reviews
gh api repos/<owner>/<repo>/pulls/<pr_number>/comments --jq '.[] | {id: .id, user: .user.login, path: .path, line: .line, body: .body}'

# Consultar y resolver hilos de revisión (GraphQL)
gh api graphql -f query='query { repository(owner: "<owner>", name: "<repo>") { pullRequest(number: <pr_number>) { reviewThreads(first: 20) { nodes { id isResolved } } } } }'
gh api graphql -f query='mutation { resolveReviewThread(input: {threadId: "<thread_id>"}) { thread { id isResolved } } }'
```

## Resources

- **Skill de planificación previa**: [conductor-plan-only](../conductor-plan-only/SKILL.md)
- **Reglas del flujo**: [conductor/workflow.md](../../../conductor/workflow.md)
- **Stack técnico**: [conductor/tech-stack.md](../../../conductor/tech-stack.md)
- **Índice de tracks**: [conductor/tracks.md](../../../conductor/tracks.md)
