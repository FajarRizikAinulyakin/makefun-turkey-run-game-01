// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by the autopilot, so the frame is what a short game really looks
// like and the same seed always gives the same frame.

import { STEP, WIN_DISTANCE } from './config.js';
import { createWorld, stepWorld, EVENT_OVER } from './world.js';
import { autopilotMove } from './autopilot.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title over a live farmyard. play: mid-run in the farmyard.
 * kitchen: mid-run deep in the kitchen stage, ovens and knives in frame.
 * end: a clumsy run that ends caught. Any other name is start.
 */
export function stageShot(name, world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];

  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < 5 / STEP; i += 1) stepWorld(world, STEP, autopilotMove(world, 1));
    return { screen: SCREEN_TITLE, world };
  }

  if (name === 'kitchen') {
    // The kitchen is 560 m in, further than the screenshot pilot usually
    // survives — so this scene runs it sturdy (a hit costs nothing) until
    // it gets there, then hands back a normal 3-life turkey for the frame.
    // Everything on screen is still the real game at 560 m: the kitchen
    // stage, its ovens and knives, the farmer, the HUD.
    world.lives = 999;
    const target = 560;
    for (let i = 0; i < 600 / STEP; i += 1) {
      if (world.distance >= target) break;
      if (stepWorld(world, STEP, autopilotMove(world, 1)) & EVENT_OVER) break;
    }
    for (let i = 0; i < 4 / STEP; i += 1) {
      if (stepWorld(world, STEP, autopilotMove(world, 1)) & EVENT_OVER) break;
    }
    // Wait until a carving knife AND an oven are both clearly in frame —
    // the oven and the knife are the kitchen's signature dangers, and the
    // shot should show them both, not clipped under the HUD.
    for (let i = 0; i < 20 / STEP; i += 1) {
      const knifeInFrame = world.entities.some((entity) => entity.kind === 'knife' && entity.y > 200 && entity.y < 500);
      const ovenInFrame = world.entities.some((entity) => entity.kind === 'oven' && entity.y > 150 && entity.y < 550);
      if (knifeInFrame && ovenInFrame) break;
      if (stepWorld(world, STEP, autopilotMove(world, 1)) & EVENT_OVER) break;
    }
    world.lives = 3;
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, world };
  }

  if (name === 'end') {
    const skill = 0.35;
    for (let i = 0; i < 600 / STEP; i += 1) {
      if (stepWorld(world, STEP, autopilotMove(world, skill)) & EVENT_OVER) break;
    }
    if (!world.over) {
      // The clumsy pilot survived: the farmer still gets his dinner in the
      // end shot — a caught screen is what this scene promises.
      world.lives = 0;
      world.over = 'caught';
    }
    return { screen: SCREEN_OVER, world };
  }

  // play: a solid mid-run in the farmyard, farmer in pursuit.
  for (let i = 0; i < 26 / STEP; i += 1) {
    if (stepWorld(world, STEP, autopilotMove(world, 1)) & EVENT_OVER) break;
  }
  return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, world };
}
