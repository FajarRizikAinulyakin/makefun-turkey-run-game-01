// The autopilot that plays GOBBLE DASH for its screenshots. One clear job:
// pick a move each step by scoring where the turkey would end up — safer is
// better, corn is tempting, the farmer is worth fleeing — so a staged scene
// is a real game played well, not a pose. `skill` 1 plays properly; a lower
// skill reacts later and never dashes, so it gets caught for the end shot.

import { FIELD, PLAYER } from './config.js';
import { dangerAt, nearestCorn } from './world.js';

const MOVES = [
  { x: 0, y: -1 }, { x: -1, y: -1 }, { x: 1, y: -1 },
  { x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 },
  { x: -1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 1 },
];

/**
 * Choose the move for this step. Returns {x, y, dash, steer: null}.
 * `skill` 1.0 is a careful player; 0.35 is a hurried one that gets caught.
 */
export function autopilotMove(world, skill = 1) {
  const player = world.player;
  const horizon = skill >= 1 ? 0.4 : 0.16;
  const step = PLAYER.speed * horizon;
  const corn = nearestCorn(world, player.x, player.y);
  let best = { x: 0, y: 0, dash: false, steer: null };
  let bestScore = -Infinity;
  for (const move of MOVES) {
    const nx = Math.min(FIELD.right, Math.max(FIELD.left, player.x + move.x * step));
    const ny = Math.min(FIELD.bottom, Math.max(FIELD.top, player.y + move.y * step));
    const mx = (player.x + nx) / 2;
    const my = (player.y + ny) / 2;
    // Danger along the path, not just at the destination.
    let score = -(dangerAt(world, nx, ny, horizon) + dangerAt(world, mx, my, horizon / 2)) * 3;
    if (corn) {
      const cornDistance = Math.hypot(corn.x - nx, corn.y - ny);
      score -= cornDistance / 40;
    }
    // Prefer the middle of the field and a cruising height with room to
    // dodge in every direction — not the ceiling, where obstacles spawn.
    score -= Math.abs(nx - (FIELD.left + FIELD.right) / 2) / 260;
    score -= Math.abs(ny - 300) / 80;
    // A fence ahead: line up with its gap early, while there is room. The
    // pull is a gradient, not a yes/no, so the turkey homes in on the gap
    // from far away instead of noticing it only when it is too late.
    for (const entity of world.entities) {
      if (entity.kind !== 'fence') continue;
      if (entity.y < player.y - 320 || entity.y > player.y) continue;
      const gapCentre = entity.gapX + entity.gapW / 2;
      score -= Math.abs(nx - gapCentre) / 18;
      if (nx > entity.gapX + 10 && nx < entity.gapX + entity.gapW - 10) score += 16;
    }
    // Keep a little headway from the farmer.
    score += Math.max(0, world.farmer.y - ny - 130) / 40;
    // A careful player keeps climbing whenever it is safe: standing still
    // lets the farmer close in, so upward moves earn their keep.
    if (move.y === -1) score += 2;
    if (skill >= 1 && dangerAt(world, nx, ny, horizon) < 8) score += (player.y - ny) / 25;
    if (score > bestScore) {
      bestScore = score;
      best = { x: move.x, y: move.y, dash: false, steer: null };
    }
  }
  // Dash when the farmer is breathing down the turkey's neck — and whenever
  // he surges, get out of his way before he closes the gap.
  const farmerGap = Math.hypot(world.farmer.x - player.x, world.farmer.y - player.y);
  const surging = world.farmer.state === 'surge' && farmerGap < 230;
  if (skill >= 1 && (farmerGap < 130 || surging) && player.dashCooldown <= 0) {
    best.dash = true;
    best.y = -1;
    best.x = 0;
  }
  return best;
}
