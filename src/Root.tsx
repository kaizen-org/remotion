import {TrogloditaNobg} from './TrogloditaNobg';
import React from 'react';
import {AbsoluteFill, Composition} from 'remotion';
import {TrogloditaThree} from './TrogloditaThree';
import {TrogloditaThreeWalk} from './TrogloditaThreeWalk';
import {TrogloditaAnimated} from './TrogloditaAnimated';
import {CoffeeShopInteractionScene} from './cartoon2d/scenes/CoffeeShopInteractionScene';
import {TPoseCalibrationScene} from './cartoon2d/scenes/TPoseCalibrationScene';
import {WalkAndTalkScene} from './cartoon2d/scenes/WalkAndTalkScene';
import {CharacterShowcaseScene} from './cartoon2d/scenes/CharacterShowcaseScene';
import {DualCharactersScene} from './cartoon2d/scenes/DualCharactersScene';
import {OfficeStageScene} from './cartoon2d/scenes/OfficeStageScene';
import {GlbTransitionShowcaseScene} from './cartoon2d/scenes/GlbTransitionShowcaseScene';

const ThreeSceneWrapper: React.FC<{mode?: 'waveAndJump' | 'walk'}> = ({mode = 'waveAndJump'}) => (
  <AbsoluteFill style={{backgroundColor: '#f5efe6', alignItems: 'center', justifyContent: 'center'}}>
    <TrogloditaThree mode={mode} />
  </AbsoluteFill>
);

const SvgSceneWrapper: React.FC<{mode?: 'waveAndJump' | 'walk'; isTalking?: boolean}> = ({
  mode = 'waveAndJump',
  isTalking = true,
}) => (
  <AbsoluteFill style={{backgroundColor: '#f5efe6', alignItems: 'center', justifyContent: 'center'}}>
    <TrogloditaAnimated mode={mode} isTalking={isTalking} />
  </AbsoluteFill>
);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GlbTransitionShowcase"
        component={GlbTransitionShowcaseScene}
        durationInFrames={270}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{character: 'troglodita'}}
      />
      <Composition
        id="TrogloditaOfficeStage"
        component={OfficeStageScene}
        durationInFrames={240}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{character: 'both', previewWalk: true, showGuides: false}}
      />
      <Composition
        id="DualCharactersShowcase"
        component={DualCharactersScene}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TrogloditaFullShowcase"
        component={CharacterShowcaseScene}
        durationInFrames={450}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TrogloditaWalkAndTalk"
        component={WalkAndTalkScene}
        durationInFrames={590}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{backend: 'blender'}}
      />
      <Composition
        id="TrogloditaWalkAndTalkSVG"
        component={WalkAndTalkScene}
        durationInFrames={590}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{backend: 'svg'}}
      />
      <Composition
        id="CoffeeShopCartoon2D"
        component={CoffeeShopInteractionScene}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{walkBackend: 'svg', showHud: false}}
      />
      <Composition
        id="CoffeeShopCartoon2DBlenderWalk"
        component={CoffeeShopInteractionScene}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{walkBackend: 'blender', showHud: true}}
      />
      <Composition
        id="TPoseCalibration"
        component={TPoseCalibrationScene}
        durationInFrames={30}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="TrogloditaWaveAndJump"
        component={ThreeSceneWrapper}
        durationInFrames={150}
        fps={30}
        width={896}
        height={1200}
        defaultProps={{mode: 'waveAndJump'}}
      />
      <Composition
        id="TrogloditaWalk"
        component={ThreeSceneWrapper}
        durationInFrames={150}
        fps={30}
        width={896}
        height={1200}
        defaultProps={{mode: 'walk'}}
      />
      <Composition
        id="TrogloditaSvgWaveAndJump"
        component={SvgSceneWrapper}
        durationInFrames={150}
        fps={30}
        width={896}
        height={1200}
        defaultProps={{mode: 'waveAndJump', isTalking: true}}
      />
      <Composition
        id="TrogloditaThreeWalk"
        component={TrogloditaThreeWalk}
        durationInFrames={210}
        fps={30}
        width={1280}
        height={720}
        defaultProps={{walkOnly: false}}
      />
      <Composition
        id="TrogloditaNobg"
        component={TrogloditaNobg}
        durationInFrames={90}
        fps={30}
        width={896}
        height={1200}
      />
    </>
  );
};
