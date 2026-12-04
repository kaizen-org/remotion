# Specification: <Título claro del cambio>

## Overview
Resumen del problema a resolver, el enfoque elegido y cómo encaja con la arquitectura existente del proyecto.

## Functional Requirements
1. <Requisito funcional 1, concreto y verificable>.
2. <Requisito funcional 2, concreto y verificable>.

## Non-Functional Requirements
- Aislamiento de dependencias externas (red, BD, sistema de archivos, hardware) detrás de interfaces para testabilidad local.
- Cobertura y reglas de calidad definidas en `conductor/workflow.md`.
- Sin secretos ni credenciales hardcodeadas fuera del punto central de configuración.
- Sin romper tests ni funcionalidad existente.

## Acceptance Criteria
- <Criterio medible 1>.
- <Criterio medible 2>.
- La suite completa de tests y los builds/checks de todos los entornos pasan sin errores.

## Out of Scope
- <Elemento explícitamente fuera de alcance 1>.
- <Elemento explícitamente fuera de alcance 2>.
