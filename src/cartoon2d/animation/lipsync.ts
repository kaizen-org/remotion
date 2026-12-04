import {MouthShape, RhubarbLipSyncData} from '../types';

/**
 * Evaluates a Rhubarb Lip Sync JSON object at the current frame.
 * Compatible with `rhubarb -f json voice.wav -o lipsync.json`.
 */
export function getMouthShapeFromRhubarb(
  data: RhubarbLipSyncData,
  frame: number,
  fps: number,
  startOffsetSec = 0,
): MouthShape {
  const timeSec = frame / fps - startOffsetSec;
  if (timeSec < 0) return 'X';

  for (const cue of data.mouthCues) {
    if (timeSec >= cue.start && timeSec < cue.end) {
      return cue.value;
    }
  }
  return 'X';
}

/**
 * Built-in demo lip-sync script for "¡Por fin, mi café helado!"
 * Formatted in exact Rhubarb Lip Sync JSON structure so it can be replaced
 * 1:1 with real `rhubarb` CLI output when you add voice audio.
 */
export const DEMO_COFFEE_LINE_LIPSYNC: RhubarbLipSyncData = {
  mouthCues: [
    {start: 0.0, end: 0.1, value: 'A'},  // P
    {start: 0.1, end: 0.24, value: 'E'}, // or
    {start: 0.24, end: 0.34, value: 'F'}, // f
    {start: 0.34, end: 0.5, value: 'C'},  // in
    {start: 0.5, end: 0.62, value: 'X'},  // pause
    {start: 0.62, end: 0.72, value: 'A'}, // m
    {start: 0.72, end: 0.84, value: 'B'}, // i
    {start: 0.84, end: 0.98, value: 'D'}, // ca
    {start: 0.98, end: 1.08, value: 'F'}, // f
    {start: 1.08, end: 1.24, value: 'C'}, // é
    {start: 1.24, end: 1.38, value: 'C'}, // he
    {start: 1.38, end: 1.54, value: 'D'}, // la
    {start: 1.54, end: 1.72, value: 'E'}, // do
    {start: 1.72, end: 1.9, value: 'X'},  // rest
  ],
};
