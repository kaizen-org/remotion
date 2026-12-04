export const OFFICE_INK = '#1a120e';

export const OFFICE_STROKE = {
  heavy: 4.5,
  medium: 3.2,
  fine: 1.8,
} as const;

export const OFFICE_PALETTE = {
  wallTop: '#e8edf2',
  wallMid: '#d8e0e8',
  wallLower: '#c7d1dc',
  baseboard: '#7f8c99',
  floorLight: '#d8be98',
  floorDark: '#b9976c',
  floorSeam: '#9c7b52',
  deskWood: '#c88750',
  deskWoodHighlight: '#dfa46f',
  deskWoodShade: '#9e6334',
  deskFrame: '#2d3640',
  deskFrameHighlight: '#455261',
  chairFabric: '#394b5c',
  chairShade: '#263340',
  chairHighlight: '#51687d',
  monitorCase: '#20262e',
  monitorBezel: '#323b47',
  monitorScreen: '#142433',
  monitorGlow: '#5ce1ff',
  rackBody: '#222933',
  rackShade: '#151a21',
  rackBay: '#2e3845',
  vendingBody: '#c93b32',
  vendingHighlight: '#e3554b',
  vendingShade: '#962720',
  vendingTrim: '#f2e8d5',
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
  /** Recommended facing direction (-1 = left, 1 = right) */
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
 * Canonical spatial anchors for the 1920x1080 office stage, calibrated to
 * the illustrated Blender 2D CharacterClipActor proportions (troglodita & informatico).
 */
export const OFFICE_STAGE_ANCHORS: OfficeStageAnchors = {
  width: 1920,
  height: 1080,
  floorTopY: 820,
  walkBaselineY: 945,
  walkXRange: [180, 1740] as const,
  stops: {
    serverRack: {
      id: 'serverRack',
      label: 'Rack de Servidores',
      propX: 165,
      propBaseY: 845,
      standX: 220,
      standY: 945,
      recommendedFacing: -1,
    },
    deskFront1: {
      id: 'deskFront1',
      label: 'Puesto Frente 1',
      propX: 495,
      propBaseY: 845,
      standX: 495,
      standY: 945,
      recommendedFacing: 1,
    },
    deskFront2: {
      id: 'deskFront2',
      label: 'Puesto Frente 2',
      propX: 885,
      propBaseY: 845,
      standX: 885,
      standY: 945,
      recommendedFacing: 1,
    },
    deskSide: {
      id: 'deskSide',
      label: 'Puesto Lateral',
      propX: 1295,
      propBaseY: 845,
      standX: 1280,
      standY: 945,
      recommendedFacing: 1,
    },
    vendingMachine: {
      id: 'vendingMachine',
      label: 'Máquina de Refrescos',
      propX: 1715,
      propBaseY: 845,
      standX: 1640,
      standY: 945,
      recommendedFacing: 1,
    },
  },
};
