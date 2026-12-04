export const OFFICE_INK = '#1e1612';

export const OFFICE_STROKE = {
  heavy: 6,
  medium: 4.5,
  thin: 3,
} as const;

export const OFFICE_PALETTE = {
  wallTop: '#eef2f5',
  wallLower: '#dde4ea',
  baseboard: '#9aa8b6',
  floorBase: '#d6c1a3',
  floorPlank: '#c3ab89',
  deskWood: '#c98e5b',
  deskWoodDark: '#a87042',
  deskFrame: '#36414d',
  chairFabric: '#43586b',
  chairDark: '#2c3a47',
  monitorCase: '#232830',
  monitorScreen: '#1a2d3d',
  monitorGlow: '#6be5ff',
  monitorAccent: '#ff8c42',
  rackBody: '#242b33',
  rackInner: '#171c22',
  rackBay: '#323c47',
  vendingBody: '#d9483b',
  vendingBodyDark: '#b33429',
  vendingGlass: '#bfe8ff',
  vendingTrim: '#f4ead5',
} as const;

export type OfficeStopId =
  | 'serverRack'
  | 'deskFront1'
  | 'deskFront2'
  | 'deskSide'
  | 'vendingMachine';

export interface OfficeAnchorPoint {
  id: OfficeStopId;
  label: string;
  /** X coordinate where the prop is centered */
  propX: number;
  /** Y coordinate of the prop's floor contact baseline */
  propBaseY: number;
  /** Recommended character X coordinate when standing in front of this prop */
  standX: number;
  /** Recommended character Y baseline (feet) */
  standY: number;
  /** Recommended facing direction (-1 = right, 1 = left/camera) */
  recommendedFacing: 1 | -1;
}

export interface OfficeStageAnchors {
  width: number;
  height: number;
  /** Floor horizon / wall-floor boundary Y */
  floorTopY: number;
  /** Y coordinate of the character's feet when walking along the main corridor */
  walkBaselineY: number;
  /** Horizontal walkable range [minX, maxX] for character center */
  walkXRange: readonly [number, number];
  /** Named interaction stops in the office */
  stops: Record<OfficeStopId, OfficeAnchorPoint>;
}

/**
 * Canonical spatial anchors for the 1920x1080 office stage.
 * Furniture sits along y ≈ 795..810 against the back wall, leaving a wide
 * unobstructed foreground corridor around walkBaselineY = 945.
 */
export const OFFICE_STAGE_ANCHORS: OfficeStageAnchors = {
  width: 1920,
  height: 1080,
  floorTopY: 770,
  walkBaselineY: 945,
  walkXRange: [150, 1770] as const,
  stops: {
    serverRack: {
      id: 'serverRack',
      label: 'Rack de Servidores',
      propX: 175,
      propBaseY: 800,
      standX: 210,
      standY: 945,
      recommendedFacing: 1,
    },
    deskFront1: {
      id: 'deskFront1',
      label: 'Puesto Frente 1',
      propX: 500,
      propBaseY: 805,
      standX: 500,
      standY: 945,
      recommendedFacing: 1,
    },
    deskFront2: {
      id: 'deskFront2',
      label: 'Puesto Frente 2',
      propX: 870,
      propBaseY: 805,
      standX: 870,
      standY: 945,
      recommendedFacing: 1,
    },
    deskSide: {
      id: 'deskSide',
      label: 'Puesto Lateral',
      propX: 1280,
      propBaseY: 810,
      standX: 1280,
      standY: 945,
      recommendedFacing: -1,
    },
    vendingMachine: {
      id: 'vendingMachine',
      label: 'Máquina de Refrescos',
      propX: 1700,
      propBaseY: 805,
      standX: 1650,
      standY: 945,
      recommendedFacing: -1,
    },
  },
};
