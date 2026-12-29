import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTION_TOKENS,
  clamp,
  computeBoundedTiltDeg,
  computeHeroScrollProgress,
  computeParallaxOffsetPx,
} from './motion';

test('motion tokens match editorial spatial specification', () => {
  assert.equal(MOTION_TOKENS.perspectivePx, 1200);
  assert.equal(MOTION_TOKENS.maxTiltDeg, 4);
  assert.equal(MOTION_TOKENS.entranceTranslateYPx, 16);
  assert.equal(MOTION_TOKENS.entranceDurationMs, 250);
  assert.equal(MOTION_TOKENS.tabDurationMs, 200);
  assert.equal(MOTION_TOKENS.pressDurationMs, 150);
});

test('clamp keeps values strictly inside bounds and handles NaN', () => {
  assert.equal(clamp(0.5, 0, 1), 0.5);
  assert.equal(clamp(-2, 0, 1), 0);
  assert.equal(clamp(3.4, 0, 1), 1);
  assert.equal(clamp(Number.NaN, 0, 1), 0);
});

test('hero scroll progress normalizes smoothly from 0 to 1', () => {
  assert.equal(computeHeroScrollProgress(0, 600, 900), 0);
  assert.equal(computeHeroScrollProgress(40, 600, 900), 0);
  const mid = computeHeroScrollProgress(-292.5, 600, 900);
  assert.ok(mid > 0.4 && mid < 0.6);
  assert.equal(computeHeroScrollProgress(-1200, 600, 900), 1);
});

test('parallax offset interpolates safely across [0, 1]', () => {
  assert.equal(computeParallaxOffsetPx(0, 0, 28), 0);
  assert.equal(computeParallaxOffsetPx(0.5, 0, 28), 14);
  assert.equal(computeParallaxOffsetPx(1, 0, -24), -24);
  assert.equal(computeParallaxOffsetPx(2, 0, 24), 24);
});

test('pointer tilt never exceeds 4 degrees and zeros out when disabled', () => {
  const active = computeBoundedTiltDeg(1.5, -2, 4, false);
  assert.equal(active.rotateY, 4);
  assert.equal(active.rotateX, 4);

  const disabled = computeBoundedTiltDeg(0.8, 0.8, 4, true);
  assert.deepEqual(disabled, { rotateX: 0, rotateY: 0 });
});
