# Implementation Plan

## Phase 1: Contratos de escenario, anchors y props atómicos
- [x] Task: Definir tipos y constantes espaciales del despacho (`src/cartoon2d/props/OfficeProps.tsx` o `officeLayout.ts`)
    - [x] Definir `OFFICE_STAGE_ANCHORS` con `walkBaselineY`, `walkXRange`, y puntos de parada (`deskFront1`, `deskFront2`, `deskSide`, `vendingMachine`, `serverRack`)
    - [x] Definir constantes de estilo compartidas (`INK = '#1e1612'`, paleta del despacho, grosores de trazo)
- [x] Task: Implementar props SVG atómicos y reutilizables
    - [x] Crear componente `FrontWorkstationSVG` parametrizable (posición, variante de pantalla/taza/silla) para instanciar los 2 puestos de frente sin duplicar código
    - [x] Crear componente `SideWorkstationSVG` (puesto informático de perfil con escritorio, monitor lateral, teclado y silla lateral)
    - [x] Crear componente `SodaVendingMachineSVG` (máquina de refrescos cartoon con vitrina, latas, botones y brillo animable)
    - [x] Crear componente `ServerRackSVG` (rack de servidores con unidades, rejilla y LEDs animados determinísticamente con `frame` y `fps`)
- [x] Task: Verificar tipos con `npx tsc --noEmit`
- [x] Task: Conductor - User Manual Verification 'Phase 1' (Protocol in workflow.md)

## Phase 2: Composición del fondo y capas del despacho
- [x] Task: Implementar `OfficeBackground` (`src/cartoon2d/props/OfficeProps.tsx`)
    - [x] Diseñar arquitectura de pared, ventanal/iluminación ambiental, zócalo y suelo continuo con perspectiva 2D limpia
    - [x] Distribuir espacialmente los 2 puestos de frente, el puesto de lado, el rack de servidores y la máquina de refrescos dejando un pasillo amplio y continuo en la zona de paseo
    - [x] Soportar renderizado por capas (fondo + mobiliario tras el personaje, y capa opcional de primer plano si aplica) para que Troglodita y otros personajes puedan pasear sin obstrucciones
- [x] Task: Verificar tipos con `npx tsc --noEmit`
- [x] Task: Conductor - User Manual Verification 'Phase 2' (Protocol in workflow.md)

## Phase 3: Escena de Remotion, registro y validación final
- [x] Task: Crear escena `OfficeStageScene.tsx` en `src/cartoon2d/scenes/`
    - [x] Integrar `OfficeBackground` en lienzo `1920x1080`
    - [x] Añadir props opcionales de vista previa (`previewWalk?: boolean`, `showGuides?: boolean`) para visualizar a Troglodita paseando por el pasillo y validar proporciones respecto al mobiliario y anchors
- [x] Task: Registrar la composición en `src/Root.tsx`
    - [x] Añadir `<Composition id="TrogloditaOfficeStage" ... />` (`1920x1080`, `30fps`) preservando todas las composiciones existentes
- [x] Task: Validar builds y verificación visual
    - [x] Ejecutar `npx tsc --noEmit`
    - [x] Ejecutar `npm run build` (`remotion bundle`)
    - [x] Generar still/frame de comprobación (`npx remotion still TrogloditaOfficeStage`) para validar encuadre, los 3 puestos (2 de frente, 1 de lado), máquina de refrescos, rack de servidores y zona libre de paseo
- [x] Task: Conductor - User Manual Verification 'Phase 3' (Protocol in workflow.md)
