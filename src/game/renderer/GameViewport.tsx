import React, {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import {evaluateFaceState} from '../../cartoon2d/glb/faceController';
import {GlbMixerController} from '../../cartoon2d/glb/GlbMixerRunner';
import {LoadedCharacterAssets} from '../assets/clipLoader';
import {LoadedGlbAsset} from '../assets/glbLoader';
import {CHARACTER_CATALOG} from '../catalog/characters';
import {STAGE_CATALOG} from '../catalog/stages';
import {animationFrameIndex, stepAnimation} from '../engine/animationController';
import {consumeFixedSteps, FIXED_DT} from '../engine/gameLoop';
import {stepPhysics} from '../engine/physics';
import {KeyboardInput} from '../input/keyboardInput';
import {
  CharacterId,
  CollisionEvent,
  PlayerState,
  StageId,
  Vec2,
} from '../types';
import {OfficeBackground} from '../../cartoon2d/props/OfficeProps';
import {CoffeeShopBackground} from '../../cartoon2d/props/CoffeeShopProps';
import {ParkWalkwayBackground} from '../../cartoon2d/props/ParkProps';

const WORLD_WIDTH = 1920;
const WORLD_HEIGHT = 1080;
const STAGE_FPS = 30;
const GLB_WORLD_ZOOM = 335;
const GLB_FOOT_WORLD_Y = 0.04;
const GLB_CROSS_FADE_SEC = 0.18;

export interface GameViewportProps {
  characterId: CharacterId;
  stageId: StageId;
  assets?: LoadedCharacterAssets | null;
  glbAsset?: LoadedGlbAsset | null;
  showDebug: boolean;
  onCollision?: (event: CollisionEvent) => void;
}

const initialPlayer = (stageId: StageId): PlayerState => ({
  position: {...STAGE_CATALOG[stageId].spawnPoint},
  velocity: {x: 0, y: 0},
  facing: 'right',
  animation: 'front_idle',
  walkCycleTime: 0,
});

const drawDebug = (
  context: CanvasRenderingContext2D,
  stageId: StageId,
  characterId: CharacterId,
  position: Vec2,
  velocity: Vec2,
): void => {
  const stage = STAGE_CATALOG[stageId];
  const character = CHARACTER_CATALOG[characterId];

  context.save();
  context.lineWidth = 4;
  context.font = '22px monospace';
  context.strokeStyle = '#00e5ff';
  context.setLineDash([12, 8]);
  context.strokeRect(
    stage.walkableArea.x,
    stage.walkableArea.y,
    stage.walkableArea.width,
    stage.walkableArea.height,
  );
  context.setLineDash([]);
  context.strokeStyle = '#ff3b30';
  for (const collider of stage.colliders) {
    context.strokeRect(collider.x, collider.y, collider.width, collider.height);
    context.fillStyle = '#ff3b30';
    context.fillText(collider.id, collider.x + 6, collider.y + 25);
  }

  context.strokeStyle = '#ffe66d';
  context.strokeRect(
    position.x - character.colliderWidth / 2,
    position.y - character.colliderHeight,
    character.colliderWidth,
    character.colliderHeight,
  );
  context.beginPath();
  context.moveTo(position.x, position.y);
  context.lineTo(position.x + velocity.x * 0.12, position.y + velocity.y * 0.12);
  context.stroke();
  context.restore();
};

export const GameViewport: React.FC<GameViewportProps> = ({
  characterId,
  stageId,
  assets,
  glbAsset,
  showDebug,
  onCollision,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const webglCanvasRef = useRef<HTMLCanvasElement>(null);
  const debugCanvasRef = useRef<HTMLCanvasElement>(null);
  const [backgroundFrame, setBackgroundFrame] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas2D is unavailable in this browser');
    }
    const debugContext = debugCanvasRef.current?.getContext('2d') ?? null;

    let renderer: THREE.WebGLRenderer | null = null;
    let scene: THREE.Scene | null = null;
    let camera: THREE.OrthographicCamera | null = null;
    let glbGroup: THREE.Group | null = null;
    let glbController: GlbMixerController | null = null;

    const character = CHARACTER_CATALOG[characterId];
    const worldScale = GLB_WORLD_ZOOM * character.scale;

    if (glbAsset && webglCanvasRef.current) {
      renderer = new THREE.WebGLRenderer({
        canvas: webglCanvasRef.current,
        alpha: true,
        antialias: true,
      });
      renderer.setSize(WORLD_WIDTH, WORLD_HEIGHT, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      scene = new THREE.Scene();
      camera = new THREE.OrthographicCamera(0, WORLD_WIDTH, WORLD_HEIGHT, 0, -100, 100);
      camera.position.z = 10;

      const cloned = SkeletonUtils.clone(glbAsset.gltf.scene);
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.frustumCulled = false;
        }
      });

      glbGroup = new THREE.Group();
      glbGroup.scale.set(worldScale, worldScale, worldScale);
      glbGroup.add(cloned);
      scene.add(glbGroup);

      glbController = new GlbMixerController(
        cloned,
        glbAsset.gltf.animations,
        'front_idle',
        GLB_CROSS_FADE_SEC,
      );
    }

    const keyboard = new KeyboardInput();
    const stage = STAGE_CATALOG[stageId];
    let player = initialPlayer(stageId);
    let previousPosition = {...player.position};
    let lastAnimation = player.animation;
    let accumulator = 0;
    let previousTime = performance.now();
    let elapsedSeconds = 0;
    let animationFrame = 0;
    let requestId = 0;

    const draw = (time: number): void => {
      const fixed = consumeFixedSteps((time - previousTime) / 1000, accumulator);
      previousTime = time;
      accumulator = fixed.accumulator;
      elapsedSeconds += fixed.frameDelta;

      for (let step = 0; step < fixed.steps; step += 1) {
        previousPosition = {...player.position};
        const physics = stepPhysics(
          player,
          keyboard.getVector(),
          stage,
          character,
          FIXED_DT,
        );
        player = stepAnimation(physics.state, character, FIXED_DT);
        for (const event of physics.collisions) {
          onCollision?.(event);
        }

        if (glbController) {
          if (player.animation !== lastAnimation) {
            glbController.setTarget(player.animation, GLB_CROSS_FADE_SEC);
            lastAnimation = player.animation;
          }
          const speed = Math.hypot(player.velocity.x, player.velocity.y);
          const speedMult =
            player.animation === 'front_idle'
              ? 1
              : Math.max(0.35, Math.min(1.4, speed / Math.max(1, character.physics.maxSpeedX)));
          const face = evaluateFaceState(Math.floor(elapsedSeconds * STAGE_FPS), STAGE_FPS);
          glbController.step(FIXED_DT, speedMult, face);
        }
      }

      const renderedPosition = {
        x:
          previousPosition.x +
          (player.position.x - previousPosition.x) * fixed.alpha,
        y:
          previousPosition.y +
          (player.position.y - previousPosition.y) * fixed.alpha,
      };
      const nextAnimationFrame = Math.floor(elapsedSeconds * STAGE_FPS);

      context.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
      context.save();
      context.globalAlpha = 0.28;
      context.fillStyle = '#1e1612';
      context.beginPath();
      context.ellipse(
        renderedPosition.x,
        renderedPosition.y + 7,
        character.colliderWidth * 0.62,
        character.colliderHeight * 0.58,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
      context.restore();

      if (glbGroup && renderer && scene && camera) {
        glbGroup.position.set(
          renderedPosition.x,
          WORLD_HEIGHT - renderedPosition.y - GLB_FOOT_WORLD_Y * worldScale,
          0,
        );
        renderer.render(scene, camera);
      } else if (assets) {
        const meta = character.clips[player.animation];
        const frameIndex = animationFrameIndex(player, character);
        const sprite = assets.clips[player.animation].frames[frameIndex];
        if (sprite) {
          context.drawImage(
            sprite,
            renderedPosition.x - (meta.width * character.scale) / 2,
            renderedPosition.y - meta.footY * character.scale,
            meta.width * character.scale,
            meta.height * character.scale,
          );
        }
      }

      if (debugContext) {
        debugContext.clearRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
        if (showDebug) {
          drawDebug(
            debugContext,
            stageId,
            characterId,
            renderedPosition,
            player.velocity,
          );
        }
      }

      if (nextAnimationFrame !== animationFrame) {
        animationFrame = nextAnimationFrame;
        setBackgroundFrame(animationFrame);
      }
      requestId = requestAnimationFrame(draw);
    };

    requestId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(requestId);
      keyboard.destroy();
      glbController?.dispose();
      renderer?.dispose();
    };
  }, [assets, characterId, glbAsset, onCollision, showDebug, stageId]);

  return (
    <div
      data-game-viewport
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '16 / 9',
        overflow: 'hidden',
        background: '#111',
      }}
    >
      <div style={{position: 'absolute', inset: 0, zIndex: 1}}>
        {stageId === 'office' && (
          <OfficeBackground frame={backgroundFrame} fps={STAGE_FPS} layer="background" />
        )}
        {stageId === 'coffeeshop' && (
          <CoffeeShopBackground frame={backgroundFrame} fps={STAGE_FPS} />
        )}
        {stageId === 'park' && (
          <ParkWalkwayBackground frame={backgroundFrame} fps={STAGE_FPS} />
        )}
      </div>
      <canvas
        ref={canvasRef}
        width={WORLD_WIDTH}
        height={WORLD_HEIGHT}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 2,
          pointerEvents: 'none',
        }}
      />
      {glbAsset && (
        <canvas
          ref={webglCanvasRef}
          width={WORLD_WIDTH}
          height={WORLD_HEIGHT}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            zIndex: 3,
            pointerEvents: 'none',
          }}
        />
      )}
      {stageId === 'office' && (
        <div style={{position: 'absolute', inset: 0, zIndex: 4}}>
          <OfficeBackground frame={backgroundFrame} fps={STAGE_FPS} layer="foreground" />
        </div>
      )}
      <canvas
        ref={debugCanvasRef}
        width={WORLD_WIDTH}
        height={WORLD_HEIGHT}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
