import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  addLivingIdle,
  getWalkPose,
  isCharacterBlinking,
  POSES,
  springPoseTransition,
} from '../animation/kinematics';
import {DEMO_COFFEE_LINE_LIPSYNC, getMouthShapeFromRhubarb} from '../animation/lipsync';
import {CoffeeShopBackground, IcedCoffeeCupSVG, SmartphoneSVG} from '../props/CoffeeShopProps';
import {HybridCharacter} from '../rig/HybridCharacter';
import {CharacterPose, Expression, MouthShape, RenderBackend} from '../types';

export interface CoffeeShopSceneProps {
  /** Switch between pure SVG ('svg') or Blender 2D fallback ('blender') for the walk beat */
  walkBackend?: RenderBackend;
  /** Show subtle debug HUD with current beat, backend & mouth shape */
  showHud?: boolean;
}

/**
 * 10-second (300 frames @ 30fps, 1920x1080 YouTube HD) interactive 2D cartoon scene:
 * 0-65:    Troglodita walks up to the café counter.
 * 65-115:  Spots his iced coffee and talks ("¡Por fin, mi café helado!") with Rhubarb lip-sync.
 * 115-165: Reaches forward and GRABS the iced coffee cup (transfers from counter -> right hand!).
 * 165-215: Takes a blissful sip of coffee.
 * 215-255: Smartphone in left hand pings with notification -> double-take look!
 * 255-300: Turns & waves enthusiastically to the YouTube audience!
 */
export const CoffeeShopInteractionScene: React.FC<CoffeeShopSceneProps> = ({
  walkBackend = 'svg',
  showHud = false,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // ---- 1. Character horizontal position (walk in 0..65) ----
  const walkProgress = interpolate(frame, [0, 65], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  // Ease out the last 10 frames of walking for natural deceleration
  const walkEase = 1 - Math.pow(1 - walkProgress, 2.2);
  const charX = interpolate(walkEase, [0, 1], [140, 820]);

  // ---- 2. Determine active pose, expression, mouth shape, and backend ----
  let pose: CharacterPose = POSES.idle;
  let expression: Expression = 'happy';
  let mouthShape: MouthShape = 'X';
  let activeBackend: RenderBackend = 'svg';
  let beatLabel = 'Walk In';

  if (frame < 62) {
    pose = getWalkPose(frame, fps, 1.9);
    activeBackend = walkBackend;
    beatLabel = walkBackend === 'blender' ? 'Walk In (Blender 2D)' : 'Walk In (SVG)';
  } else if (frame < 75) {
    // Settle from walk into spotting coffee
    pose = springPoseTransition(getWalkPose(62, fps, 1.9), POSES.spotCoffee, frame, 62, fps);
    expression = 'excited';
    beatLabel = 'Spot Coffee';
  } else if (frame < 120) {
    // Talking to coffee / camera with Rhubarb-format lip sync!
    pose = addLivingIdle(POSES.spotCoffee, frame, fps);
    // Add expressive hand bounce while speaking
    const talkBounce = Math.sin((frame - 75) * 0.45) * 8;
    pose = {
      ...pose,
      rightForearm: pose.rightForearm + talkBounce,
      headAngle: pose.headAngle + Math.sin((frame - 75) * 0.3) * 3,
    };
    expression = 'excited';
    mouthShape = getMouthShapeFromRhubarb(DEMO_COFFEE_LINE_LIPSYNC, frame, fps, 75 / fps);
    beatLabel = 'Talk + Lip-Sync';
  } else if (frame < 142) {
    // Reach out toward the cup on the counter
    pose = springPoseTransition(POSES.spotCoffee, POSES.reachForCup, frame, 120, fps, {
      damping: 14,
      stiffness: 140,
      mass: 0.85,
    });
    expression = 'happy';
    beatLabel = 'Reach for Cup';
  } else if (frame < 168) {
    // Pull cup back into holding pose!
    pose = springPoseTransition(POSES.reachForCup, POSES.holdCupHappy, frame, 142, fps, {
      damping: 12,
      stiffness: 130,
      mass: 0.9,
    });
    expression = 'happy';
    beatLabel = 'Grab Cup';
  } else if (frame < 212) {
    // Lift cup and sip blissfully
    pose = springPoseTransition(POSES.holdCupHappy, POSES.sipCoffee, frame, 168, fps, {
      damping: 14,
      stiffness: 110,
      mass: 1,
    });
    expression = frame > 178 ? 'bliss' : 'happy';
    mouthShape = frame > 180 && frame < 206 ? 'E' : 'X';
    beatLabel = 'Sip Coffee';
  } else if (frame < 252) {
    // Phone pings! Check phone in left hand
    pose = springPoseTransition(POSES.sipCoffee, POSES.checkPhone, frame, 212, fps, {
      damping: 11,
      stiffness: 160,
      mass: 0.8,
    });
    expression = frame < 230 ? 'surprised' : 'excited';
    beatLabel = 'Phone Notification';
  } else {
    // Wave to YouTube audience!
    const baseWave = springPoseTransition(POSES.checkPhone, POSES.waveCamera, frame, 252, fps, {
      damping: 11,
      stiffness: 140,
      mass: 0.85,
    });
    const waveOsc = Math.sin((frame - 260) * 0.48) * 26;
    pose = addLivingIdle(
      {
        ...baseWave,
        leftForearm: baseWave.leftForearm + (frame > 260 ? waveOsc : 0),
      },
      frame,
      fps,
    );
    expression = 'excited';
    beatLabel = 'Wave to Audience';
  }

  // ---- 3. Interactive Prop State ----
  // At frame 140, the iced coffee transfers from the counter into the character's right hand!
  const cupPickedUp = frame >= 140;
  const grabPopScale =
    frame >= 140 && frame < 155
      ? 1 + Math.sin(((frame - 140) / 15) * Math.PI) * 0.22
      : 1;

  const phoneRinging = frame >= 208 && frame < 248;

  // ---- 4. Subtle YouTube Camera Framing (slow zoom-in during interaction) ----
  const cameraScale = interpolate(frame, [0, 65, 250, 300], [1.0, 1.04, 1.08, 1.12], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const cameraX = interpolate(frame, [0, 65, 250, 300], [0, -30, -55, -65], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Speech bubble pop-in (frames 75..122)
  const bubbleScale =
    frame >= 75 && frame <= 125
      ? spring({frame: frame - 75, fps, config: {damping: 12, stiffness: 180}}) *
        interpolate(frame, [118, 125], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      : 0;

  // Phone notification toast pop-in (frames 210..260)
  const notifScale =
    frame >= 210 && frame <= 262
      ? spring({frame: frame - 210, fps, config: {damping: 11, stiffness: 190}}) *
        interpolate(frame, [252, 262], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
      : 0;

  return (
    <AbsoluteFill style={{backgroundColor: '#1e1612', overflow: 'hidden'}}>
      {/* Camera container */}
      <div
        style={{
          width: 1920,
          height: 1080,
          position: 'relative',
          transform: `translate(${cameraX}px, 0px) scale(${cameraScale})`,
          transformOrigin: '60% 55%',
        }}
      >
        {/* Background Café */}
        <CoffeeShopBackground frame={frame} fps={fps} />

        {/* Coffee cup sitting on the counter BEFORE being grabbed */}
        {!cupPickedUp && (
          <svg
            width={1920}
            height={1080}
            viewBox="0 0 1920 1080"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            <g transform="translate(1235, 514)">
              <IcedCoffeeCupSVG scale={1.15} />
            </g>
          </svg>
        )}

        {/* Grab Sparkle VFX when cup is picked up! */}
        {frame >= 140 && frame < 156 && (
          <svg
            width={1920}
            height={1080}
            viewBox="0 0 1920 1080"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
          >
            <g
              transform={`translate(1235, 500) scale(${interpolate(frame, [140, 156], [0.4, 1.5])})`}
              opacity={interpolate(frame, [140, 156], [1, 0])}
            >
              <path
                d="M 0 -40 L 8 -10 L 38 0 L 8 10 L 0 40 L -8 10 L -38 0 L -8 -10 Z"
                fill="#ffcf40"
                stroke="#1e1612"
                strokeWidth={3}
              />
            </g>
          </svg>
        )}

        {/* Main 2D Hybrid Character (faces right = -1 when reaching right toward counter, or 1 facing camera) */}
        <div
          style={{
            position: 'absolute',
            left: charX,
            top: 320,
          }}
        >
          <HybridCharacter
            backend={activeBackend}
            blenderAction="walk"
            blenderFrameCount={24}
            pose={pose}
            expression={expression}
            mouthShape={mouthShape}
            isBlinking={isCharacterBlinking(frame, fps)}
            facing={-1} // Facing toward the right counter (right arm reaches toward counter!)
            scale={1.05}
            rightHandProp={
              cupPickedUp ? (
                <IcedCoffeeCupSVG
                  scale={0.95 * grabPopScale}
                  rotation={frame >= 168 && frame < 212 ? 32 : 12}
                  strawBend={frame >= 180 && frame < 206 ? -12 : 0}
                />
              ) : undefined
            }
            leftHandProp={
              <SmartphoneSVG
                scale={0.85}
                rotation={-18}
                isRinging={phoneRinging}
                ringPhase={frame / fps}
              />
            }
          />
        </div>

        {/* Speech Bubble ("¡Por fin, mi café helado!") */}
        {bubbleScale > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: charX + 340,
              top: 190,
              transform: `scale(${bubbleScale})`,
              transformOrigin: 'left bottom',
              background: '#ffffff',
              border: '6px solid #1e1612',
              borderRadius: 32,
              padding: '20px 32px',
              boxShadow: '8px 8px 0px rgba(30, 22, 18, 0.2)',
              fontFamily: 'sans-serif',
              fontSize: 36,
              fontWeight: 900,
              color: '#1e1612',
            }}
          >
            ¡Por fin, mi café helado! ☕️
          </div>
        )}

        {/* Phone Notification Pop-up */}
        {notifScale > 0.01 && (
          <div
            style={{
              position: 'absolute',
              left: charX - 90,
              top: 410,
              transform: `scale(${notifScale})`,
              transformOrigin: 'right bottom',
              background: '#1e1612',
              border: '5px solid #ff6b35',
              borderRadius: 24,
              padding: '16px 26px',
              color: '#ffffff',
              fontFamily: 'sans-serif',
              fontSize: 28,
              fontWeight: 800,
              boxShadow: '0 10px 24px rgba(0,0,0,0.35)',
            }}
          >
            🔔 ¡Nuevo vídeo listo!
          </div>
        )}
      </div>

      {/* Optional Debug HUD */}
      {showHud && (
        <div
          style={{
            position: 'absolute',
            left: 28,
            top: 24,
            background: 'rgba(30, 22, 18, 0.82)',
            color: '#f7eedc',
            padding: '10px 18px',
            borderRadius: 12,
            fontFamily: 'monospace',
            fontSize: 20,
          }}
        >
          Frame {frame}/300 · Beat: {beatLabel} · Mouth: {mouthShape}
        </div>
      )}
    </AbsoluteFill>
  );
};
