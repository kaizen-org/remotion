import {OFFICE_STAGE_ANCHORS} from '../../cartoon2d/props/officeLayout';
import {StageCollider, StageId, StageManifest} from '../types';

export const STAGE_IDS: readonly StageId[] = ['office', 'coffeeshop', 'park'];

const OFFICE_COLLIDER_WIDTHS = {
  serverRack: 190,
  deskFront1: 330,
  deskFront2: 330,
  deskSide: 310,
  vendingMachine: 180,
} as const;

const officeColliders: StageCollider[] = (
  Object.keys(OFFICE_COLLIDER_WIDTHS) as Array<keyof typeof OFFICE_COLLIDER_WIDTHS>
).map((id) => {
  const stop = OFFICE_STAGE_ANCHORS.stops[id];
  const width = OFFICE_COLLIDER_WIDTHS[id];

  return {
    id,
    label: stop.label,
    x: stop.propX - width / 2,
    y: stop.propBaseY - 34,
    width,
    height: 68,
    zBaselineY: stop.propBaseY,
  };
});

export const STAGE_CATALOG: Record<StageId, StageManifest> = {
  office: {
    id: 'office',
    displayName: 'Oficina IT',
    subtitle: 'Despachos, racks y café de emergencia',
    width: OFFICE_STAGE_ANCHORS.width,
    height: OFFICE_STAGE_ANCHORS.height,
    walkableArea: {
      x: 60,
      y: OFFICE_STAGE_ANCHORS.floorTopY,
      width: 1800,
      height: 235,
    },
    spawnPoint: {x: 960, y: OFFICE_STAGE_ANCHORS.walkBaselineY},
    colliders: officeColliders,
  },
  coffeeshop: {
    id: 'coffeeshop',
    displayName: 'Cafetería',
    subtitle: 'Latte frío, vapor y conversaciones técnicas',
    width: 1920,
    height: 1080,
    walkableArea: {x: 40, y: 870, width: 1840, height: 185},
    spawnPoint: {x: 820, y: 980},
    colliders: [
      {
        id: 'coffeeCounter',
        label: 'Mostrador de la cafetería',
        x: 1160,
        y: 850,
        width: 700,
        height: 52,
        zBaselineY: 894,
      },
      {
        id: 'windowPlant',
        label: 'Planta de la ventana',
        x: 440,
        y: 850,
        width: 75,
        height: 44,
        zBaselineY: 880,
      },
    ],
  },
  park: {
    id: 'park',
    displayName: 'Parque',
    subtitle: 'Un paseo entre edificios, nubes y árboles',
    width: 1920,
    height: 1080,
    walkableArea: {x: 35, y: 807, width: 1850, height: 245},
    spawnPoint: {x: 670, y: 965},
    colliders: [
      {
        id: 'cornerCafe',
        label: 'Fachada de la cafetería',
        x: 90,
        y: 770,
        width: 330,
        height: 36,
        zBaselineY: 790,
      },
      {
        id: 'parkTree',
        label: 'Árbol del parque',
        x: 922,
        y: 765,
        width: 76,
        height: 42,
        zBaselineY: 795,
      },
      {
        id: 'techOffice',
        label: 'Fachada de la oficina tecnológica',
        x: 1430,
        y: 765,
        width: 390,
        height: 42,
        zBaselineY: 790,
      },
    ],
  },
};
