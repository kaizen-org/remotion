import {InputVector} from '../types';

const MOVEMENT_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
]);

export class KeyboardInput {
  private readonly pressedKeys = new Set<string>();

  constructor(private readonly target: Window = window) {
    this.target.addEventListener('keydown', this.handleKeyDown);
    this.target.addEventListener('keyup', this.handleKeyUp);
    this.target.addEventListener('blur', this.clear);
  }

  public getVector = (): InputVector => {
    const x =
      Number(this.has('ArrowRight', 'KeyD')) -
      Number(this.has('ArrowLeft', 'KeyA'));
    const y =
      Number(this.has('ArrowDown', 'KeyS')) -
      Number(this.has('ArrowUp', 'KeyW'));
    const magnitude = Math.hypot(x, y);

    return magnitude > 1 ? {x: x / magnitude, y: y / magnitude} : {x, y};
  };

  public clear = (): void => {
    this.pressedKeys.clear();
  };

  public destroy(): void {
    this.target.removeEventListener('keydown', this.handleKeyDown);
    this.target.removeEventListener('keyup', this.handleKeyUp);
    this.target.removeEventListener('blur', this.clear);
    this.clear();
  }

  private has(...codes: string[]): boolean {
    return codes.some((code) => this.pressedKeys.has(code));
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!MOVEMENT_KEYS.has(event.code)) {
      return;
    }

    event.preventDefault();
    this.pressedKeys.add(event.code);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (!MOVEMENT_KEYS.has(event.code)) {
      return;
    }

    event.preventDefault();
    this.pressedKeys.delete(event.code);
  };
}
