# Specification: Escenario de Despacho Informático para Troglodita

## Overview
Crear un escenario 2D cartoon reutilizable en `src/cartoon2d/` (`1920x1080` @ `30fps`) que represente el despacho de trabajo de **Troglodita**, preparado como *stage* base para futuras animaciones, diálogos e interacciones. El escenario sigue la estética existente del proyecto (`INK = '#1e1612'`, trazos cartoon, paleta cálida/tecnológica) y se estructura por capas y puntos de anclaje (*anchors*) para que Troglodita y otros personajes puedan pasear libremente sin solaparse de forma antinatural con el mobiliario.

## Functional Requirements
1. **Resolución y formato estándar**: El escenario debe renderizarse en lienzo `1920x1080` (`viewBox="0 0 1920 1080"`), compatible con `30fps` y animaciones deterministas basadas en `frame` y `fps` (sin estado mutable ni timers).
2. **Tres (3) puestos de trabajo de informático**:
   - **Dos (2) puestos de frente**: orientados hacia el espectador/cámara, reutilizando un mismo componente parametrizable (escritorio, monitor dual o panorámico con pantalla animable/brillo sutil, teclado/ratón, torre o docking, silla ergonómica).
   - **Un (1) puesto de lado**: orientado de perfil (izquierda o derecha), con escritorio lateral, monitor de perfil, teclado, silla vista de lado y detalle de cableado/taza.
3. **Máquina de refrescos**: Máquina expendedora estilo cartoon ubicada en zona accesible del despacho, con vitrina iluminada, latas/botellas visibles, panel de selección con LEDs/display y bandeja dispensadora.
4. **Rack de servidores**: Armario rack 19" con puerta/rejilla o bahías visibles, múltiples servidores/switches apilados, ventilación y LEDs de estado animados de forma determinista por `frame`/`fps` (parpadeo sutil de actividad).
5. **Espacio amplio para pasear (Walkway & Depth Layers)**:
   - Zona de suelo continua y despejada (pasillo principal en primer plano/plano medio) que permita caminar de extremo a extremo y detenerse frente a cada punto de interés (puestos, máquina de refrescos, rack).
   - Exportar un mapa de coordenadas/anchors (`OFFICE_STAGE_ANCHORS`) con posiciones `x`, línea de suelo `walkBaselineY` y rango caminable (`walkXRange`), además de soportar separación de capas (fondo/mobiliario detrás del personaje y opcionalmente elementos de primer plano) para facilitar futuras escenas.
6. **Composición de escenario en Remotion**: Registrar una composición de vista previa del escenario en `src/Root.tsx` (p. ej. `TrogloditaOfficeStage`) con soporte opcional para mostrar a Troglodita paseando o en *idle* de prueba y un modo opcional de guías/anchors (`showGuides`) para coreografiar animaciones futuras.

## Non-Functional Requirements
- **Modularidad y cero duplicación**: Los props del despacho deben vivir en `src/cartoon2d/props/` como componentes SVG puros y parametrizables (los 2 puestos de frente comparten componente).
- **Coherencia visual**: Usar el estilo de ilustración 2D tipo novela gráfica / *cel-shaded* (`INK = '#1a120e'`, sombreado cel y degradados sutiles) y proporciones compatibles con `CharacterClipActor` (tanto `troglodita` como `informatico`).
- **Determinismo**: Toda animación ambiental (LEDs del rack, brillo de monitores, luz de la máquina de refrescos) debe derivarse únicamente de `frame` y `fps`.
- **No regresión**: No romper ninguna composición ni archivo existente en `src/Root.tsx` o `src/cartoon2d/`.

## Acceptance Criteria
- Existen los componentes de props del despacho (`OfficeProps.tsx` o equivalente modular en `src/cartoon2d/props/`) con:
  - 2 puestos informáticos de frente.
  - 1 puesto informático de lado.
  - 1 máquina de refrescos.
  - 1 rack de servidores con actividad LED determinista.
  - Fondo de despacho con suelo despejado y espacio suficiente para paseo.
- Se exportan las coordenadas/anchors del escenario (`walkBaselineY`, `walkXRange`, puntos de parada frente a puestos, máquina de refrescos y rack).
- Existe la escena `OfficeStageScene` (o equivalente en `src/cartoon2d/scenes/`) registrada en `src/Root.tsx`.
- `npx tsc --noEmit` finaliza sin errores y `npm run build` (`remotion bundle`) compila correctamente.
- Renderizado de prueba (`npx remotion still` o frame de verificación) muestra todos los elementos solicitados bien encuadrados y sin solapamientos indeseados en la zona de paseo.

## Out of Scope
- Coreografía completa de diálogos, guion o audio (`voz.wav` / lip-sync específico de una historia).
- Nuevos renders o rigs en `blender_pipeline/` (se reutilizarán los existentes en futuras animaciones).
- Escenarios 3D en Three.js.
- Interactividad en tiempo real fuera de Remotion.
