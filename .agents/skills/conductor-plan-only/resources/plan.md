# Implementation Plan

## Phase 1: Configuración, contratos y lógica base
- [ ] Task: <Definir configuración / modelos / parser base>
    - [ ] Escribir test que falla describiendo el comportamiento esperado
    - [ ] Implementar lo mínimo para que pase
    - [ ] Verificar que la suite de tests pasa
- [ ] Task: Conductor - User Manual Verification 'Phase 1' (Protocol in workflow.md)

## Phase 2: Lógica core desacoplada
- [ ] Task: <Definir interfaces de infraestructura y controlador/servicio core>
    - [ ] Escribir tests con fakes que fallen cubriendo flujo normal, reintentos, errores y timeouts
    - [ ] Implementar la lógica pura sin dependencias directas de infraestructura
    - [ ] Verificar que la suite de tests pasa
- [ ] Task: Conductor - User Manual Verification 'Phase 2' (Protocol in workflow.md)

## Phase 3: Adaptadores, integración y validación final
- [ ] Task: <Implementar adaptadores reales e integrar en el punto de entrada>
    - [ ] Conectar adaptadores con la lógica core preservando la funcionalidad existente
    - [ ] Añadir logs/diagnóstico con control de frecuencia si aplica
- [ ] Task: Validar tests, builds y quality gates
    - [ ] Ejecutar la suite completa de tests
    - [ ] Compilar/verificar todos los entornos y targets configurados
    - [ ] Comprobar cumplimiento de `conductor/workflow.md` (sin secretos fuera de config, sin llamadas bloqueantes prohibidas)
- [ ] Task: Conductor - User Manual Verification 'Phase 3' (Protocol in workflow.md)
