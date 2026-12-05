import {
  GLB_ACTION_NAMES,
  GlbActionName,
  GlbClipSegment,
  GlbEvaluatedPose,
  GlbTransitionState,
} from './types';

function createZeroRecord(): Record<GlbActionName, number> {
  return {
    front_idle: 0,
    front_talk: 0,
    walk_right: 0,
    walk_left: 0,
  };
}

export function createTransitionState(
  initialAction: GlbActionName = 'front_idle',
  crossFadeSec = 0.2,
): GlbTransitionState {
  return {
    currentAction: initialAction,
    previousAction: null,
    transitionProgress: 1,
    crossFadeSec: Math.max(0, crossFadeSec),
    actionTimes: createZeroRecord(),
  };
}

export function setTransitionTarget(
  state: GlbTransitionState,
  targetAction: GlbActionName,
  crossFadeSec = state.crossFadeSec,
): GlbTransitionState {
  if (targetAction === state.currentAction) {
    return state;
  }

  const clampedFade = Math.max(0, crossFadeSec);
  if (clampedFade === 0) {
    return {
      ...state,
      currentAction: targetAction,
      previousAction: null,
      transitionProgress: 1,
      crossFadeSec: 0,
    };
  }

  return {
    ...state,
    currentAction: targetAction,
    previousAction: state.currentAction,
    transitionProgress: 0,
    crossFadeSec: clampedFade,
    actionTimes: {
      ...state.actionTimes,
      [targetAction]: 0,
    },
  };
}

export function stepTransitionState(
  state: GlbTransitionState,
  dt: number,
  speedMultiplier = 1,
): GlbTransitionState {
  const safeDt = Math.max(0, dt);
  const safeSpeed = Math.max(0, speedMultiplier);

  const nextActionTimes = {
    ...state.actionTimes,
    [state.currentAction]: state.actionTimes[state.currentAction] + safeDt * safeSpeed,
  };

  if (state.previousAction && state.transitionProgress < 1) {
    nextActionTimes[state.previousAction] =
      state.actionTimes[state.previousAction] + safeDt * safeSpeed;
  }

  let nextProgress = state.transitionProgress;
  let nextPrevious = state.previousAction;

  if (nextPrevious !== null && nextProgress < 1) {
    if (state.crossFadeSec <= 0) {
      nextProgress = 1;
      nextPrevious = null;
    } else {
      nextProgress = Math.min(1, state.transitionProgress + safeDt / state.crossFadeSec);
      if (nextProgress >= 1) {
        nextPrevious = null;
      }
    }
  }

  return {
    ...state,
    previousAction: nextPrevious,
    transitionProgress: nextProgress,
    actionTimes: nextActionTimes,
  };
}

export function evaluateTransitionWeights(state: GlbTransitionState): GlbEvaluatedPose {
  const weights = createZeroRecord();
  const t = Math.min(1, Math.max(0, state.transitionProgress));

  if (state.previousAction && t < 1) {
    weights[state.currentAction] = t;
    weights[state.previousAction] = 1 - t;
  } else {
    weights[state.currentAction] = 1;
  }

  return {
    weights,
    times: {...state.actionTimes},
    activeAction: state.currentAction,
    previousAction: state.previousAction && t < 1 ? state.previousAction : null,
    transitionProgress: t,
  };
}

/**
 * Deterministic timeline evaluator for Remotion rendering.
 * Given any frame, fps, and ordered clip segments, returns exact action weights and local times.
 */
export function evaluateClipTimeline(
  frame: number,
  fps: number,
  segments: readonly GlbClipSegment[],
  defaultCrossFadeSec = 0.2,
): GlbEvaluatedPose {
  if (segments.length === 0) {
    return evaluateTransitionWeights(createTransitionState('front_idle', defaultCrossFadeSec));
  }

  const safeFps = Math.max(1, fps);
  let activeIndex = segments.findIndex((seg) => frame >= seg.startFrame && frame < seg.endFrame);

  if (activeIndex === -1) {
    activeIndex = frame < segments[0].startFrame ? 0 : segments.length - 1;
  }

  const activeSeg = segments[activeIndex];
  const prevSeg = activeIndex > 0 ? segments[activeIndex - 1] : null;
  const elapsedInSegSec = Math.max(0, (frame - activeSeg.startFrame) / safeFps);
  const crossFadeSec = Math.max(0, activeSeg.crossFadeSec ?? defaultCrossFadeSec);

  const weights = createZeroRecord();
  const times = createZeroRecord();

  const activeSpeed = activeSeg.speedMultiplier ?? 1;
  times[activeSeg.action] = elapsedInSegSec * activeSpeed;

  let previousAction: GlbActionName | null = null;
  let transitionProgress = 1;

  if (prevSeg && prevSeg.action !== activeSeg.action && crossFadeSec > 0 && elapsedInSegSec < crossFadeSec) {
    previousAction = prevSeg.action;
    transitionProgress = Math.min(1, Math.max(0, elapsedInSegSec / crossFadeSec));
    weights[activeSeg.action] = transitionProgress;
    weights[prevSeg.action] = 1 - transitionProgress;

    const prevSpeed = prevSeg.speedMultiplier ?? 1;
    times[prevSeg.action] = Math.max(0, (frame - prevSeg.startFrame) / safeFps) * prevSpeed;
  } else {
    weights[activeSeg.action] = 1;
  }

  // Ensure all keys exist cleanly
  for (const name of GLB_ACTION_NAMES) {
    weights[name] = weights[name] ?? 0;
    times[name] = times[name] ?? 0;
  }

  return {
    weights,
    times,
    activeAction: activeSeg.action,
    previousAction,
    transitionProgress,
  };
}
