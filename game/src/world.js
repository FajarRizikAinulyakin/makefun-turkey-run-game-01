// GOBBLE DASH — the rules. One clear job: the whole simulation — the turkey,
// the farmer chasing it, the scrolling farm, the obstacles and the scoring.
// It knows nothing about drawing or sound; it returns event flags and the
// caller turns those into feedback.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, FIELD, PLAYER, FARMER, START_LIVES,
  WIN_DISTANCE, PX_PER_METRE, SCORE, SPAWN, scrollSpeedAt, stageAt, STAGES,
} from './config.js';
import { makeRandom, randomInt, randomPick } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_PICKUP = 2;
export const EVENT_FEATHER = 4;
export const EVENT_STAGE = 8;
export const EVENT_OVER = 16;
export const EVENT_DASH = 32;
export const EVENT_CAUGHT = 64;

/** Build a fresh run from a seed. */
export function createWorld(seed) {
  return {
    random: makeRandom(seed),
    time: 0,
    distance: 0,
    score: 0,
    lives: START_LIVES,
    over: null,
    lastHit: null,
    stageIndex: 0,
    scroll: 0,
    spawnTimer: 0.6,
    shake: 0,
    banner: { text: STAGES[0].banner, t: 2.6 },
    player: {
      x: PLAYER.startX, y: PLAYER.startY,
      dashTime: 0, dashCooldown: 0, invulnerable: 0,
      facing: -1, bob: 0, moving: false,
    },
    farmer: {
      x: CANVAS_WIDTH / 2, y: FARMER.startY,
      cycle: 0, state: 'chase', stateTime: 0, panting: false,
      searchX: CANVAS_WIDTH / 2,
    },
    entities: [],
    particles: [],
    floaters: [],
  };
}

/** Reset a world in place to a fresh run from a seed. */
export function resetWorld(world, seed) {
  const fresh = createWorld(seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}

function addFloater(world, x, y, text, color = '#fff6e0') {
  world.floaters.push({ x, y, text, color, t: 0, life: 1.1 });
}

function burstFeathers(world, x, y, count, color = '#c89b6a') {
  for (let i = 0; i < count; i += 1) {
    const angle = world.random() * Math.PI * 2;
    const speed = 60 + world.random() * 140;
    world.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      t: 0, life: 0.7 + world.random() * 0.4, size: 3 + world.random() * 4, color,
    });
  }
}

function spawnRow(world) {
  const stage = STAGES[world.stageIndex];
  const kind = randomPick(world.random, stage.spawn);
  const x = FIELD.left + 40 + world.random() * (FIELD.right - FIELD.left - 80);
  const y = -60;
  if (kind === 'fence') {
    const gapW = 170 + world.random() * 60;
    const gapX = FIELD.left + 60 + world.random() * (FIELD.right - FIELD.left - 120 - gapW);
    world.entities.push({ kind: 'fence', x: gapX, y, w: gapW, h: 26, gapX, gapW });
  } else if (kind === 'hay') {
    const count = world.random() < 0.45 ? 2 : 1;
    for (let i = 0; i < count; i += 1) {
      world.entities.push({
        kind: 'hay',
        x: FIELD.left + 50 + world.random() * (FIELD.right - FIELD.left - 100),
        y: y - i * 46, w: 56, h: 44,
      });
    }
  } else if (kind === 'pumpkin') {
    world.entities.push({ kind: 'pumpkin', x, y, w: 52, h: 44 });
  } else if (kind === 'tree') {
    world.entities.push({ kind: 'tree', x, y, w: 64, h: 72 });
  } else if (kind === 'oven') {
    world.entities.push({ kind: 'oven', x, y, w: 120, h: 84, flame: world.random() * 10 });
  } else if (kind === 'knife') {
    world.entities.push({
      kind: 'knife', x, y, w: 78, h: 20,
      anchorX: x, sweep: 120 + world.random() * 90, phase: world.random() * Math.PI * 2,
    });
  } else if (kind === 'corn') {
    const count = 3 + randomInt(world.random, 0, 2);
    const startX = FIELD.left + 60 + world.random() * (FIELD.right - FIELD.left - 120);
    for (let i = 0; i < count; i += 1) {
      world.entities.push({
        kind: 'corn',
        x: Math.min(FIELD.right - 20, Math.max(FIELD.left + 20, startX + (i - count / 2) * 44)),
        y: y - i * 40, w: 26, h: 34,
      });
    }
  }
  // Rare treats, on top of whatever the row holds.
  const treat = world.random();
  if (treat < 0.02) {
    world.entities.push({ kind: 'feather', x, y: y - 30, w: 26, h: 26 });
  } else if (treat < 0.035) {
    world.entities.push({ kind: 'pie', x, y: y - 30, w: 30, h: 26 });
  }
  // Harmless scenery drifting down with the world.
  if (world.random() < 0.5) {
    world.entities.push({
      kind: 'decor',
      x: FIELD.left + world.random() * (FIELD.right - FIELD.left),
      y: y - 20, w: 14, h: 14,
      variant: randomInt(world.random, 0, 2),
    });
  }
}

/** How dangerous a point is for the turkey right now: 0 is safe, higher is
 * worse. Obstacles are projected forward by `lookahead` seconds, since they
 * scroll down toward the turkey. The screenshot autopilot steers by this;
 * the game itself never calls it. */
export function dangerAt(world, x, y, lookahead = 0.3) {
  let danger = 0;
  const player = world.player;
  const farmer = world.farmer;
  const farmerGap = Math.hypot(farmer.x - x, farmer.y - y);
  if (farmerGap < 170) danger += (170 - farmerGap) / 8;
  const scroll = scrollSpeedAt(world.distance);
  for (const entity of world.entities) {
    if (entity.kind === 'decor' || entity.kind === 'corn' || entity.kind === 'feather' || entity.kind === 'pie') continue;
    // Where the obstacle will be when the turkey gets there.
    const ey = entity.y + scroll * lookahead;
    const ex = entity.kind === 'knife'
      ? entity.anchorX + Math.sin(entity.phase + 2.4 * lookahead) * entity.sweep
      : entity.x;
    if (ey > y + 190 || ey < y - 260) continue;
    if (entity.kind === 'fence') {
      const inGap = x > entity.gapX - 6 && x < entity.gapX + entity.gapW + 6;
      // The fence line the turkey must cross during the lookahead window:
      // it starts above the turkey and will reach it before the window ends.
      const crosses = entity.y <= y + PLAYER.radius && ey >= y - PLAYER.radius;
      const inBand = y + PLAYER.radius > ey && y - PLAYER.radius < ey + entity.h;
      if ((inBand || crosses) && !inGap) danger += 40;
      else if (ey > y - 220 && ey < y && !inGap) danger += 26;
    } else {
      // An obstacle that passes through the turkey's height during the
      // window is as dangerous as one sitting on it: check the crossing.
      const dyCurrent = entity.y - y;
      const dyProjected = ey - y;
      const crossedY = (dyCurrent < 0 && dyProjected > 0) || (dyCurrent > 0 && dyProjected < 0);
      const dy = crossedY ? 0 : Math.min(Math.abs(dyCurrent), Math.abs(dyProjected));
      const dx = Math.abs(ex - x);
      if (entity.kind === 'knife') {
        if (dy < 70 && dx < 130) danger += (130 - dx) / 4 + (70 - dy) / 3;
      } else {
        const reachX = entity.w / 2 + PLAYER.radius + 6;
        const reachY = entity.h / 2 + PLAYER.radius + 6;
        if (dx < reachX + 40 && dy < reachY + 90) danger += 18 - Math.min(18, (dx + dy) / 8);
      }
    }
  }
  // The top edge is a trap: obstacles pour in from there, with no room to
  // dodge upward, so staying near it is dangerous.
  if (y < 230) danger += (230 - y) / 1.2;
  return danger;
}

/** Nearest corn to a point, for the autopilot's appetite. Corn that already
 * scrolled past the turkey is not worth diving back for. */
export function nearestCorn(world, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const entity of world.entities) {
    if (entity.kind !== 'corn' && entity.kind !== 'feather') continue;
    if (entity.y > y + 30) continue;
    const distance = Math.hypot(entity.x - x, entity.y - y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = entity;
    }
  }
  return best;
}

function hurtPlayer(world, events, cause) {
  const player = world.player;
  if (player.invulnerable > 0) return events;
  world.lives -= 1;
  world.lastHit = cause;
  world.shake = 10;
  player.invulnerable = PLAYER.invulnerableTime;
  burstFeathers(world, player.x, player.y, 16);
  addFloater(world, player.x, player.y - 30, cause === 'farmer' ? 'CAUGHT!' : 'OUCH!', '#ff6b6b');
  // Knocked upward, away from the farmer, never toward him — and the farmer
  // hesitates a moment after a hit, so one hit does not spiral into the next.
  player.y = Math.max(FIELD.top, player.y - 40);
  world.farmer.y = Math.min(CANVAS_HEIGHT + 60, world.farmer.y + 120);
  if (world.lives <= 0) {
    world.over = 'caught';
    return events | EVENT_OVER | (cause === 'farmer' ? EVENT_CAUGHT : 0);
  }
  return events | EVENT_HIT | (cause === 'farmer' ? EVENT_CAUGHT : 0);
}

function overlapsCircleRect(cx, cy, radius, rx, ry, rw, rh) {
  const nearestX = Math.max(rx - rw / 2, Math.min(cx, rx + rw / 2));
  const nearestY = Math.max(ry - rh / 2, Math.min(cy, ry + rh / 2));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

/**
 * Advance the run one fixed step. `move` is {x, y} in -1..1 plus `dash`
 * and `steer` (a pointer position to chase). Returns an event bitmask.
 */
export function stepWorld(world, dt, move) {
  if (world.over) return 0;
  let events = 0;
  const player = world.player;
  const farmer = world.farmer;
  world.time += dt;

  // --- the world scrolls and the turkey racks up distance ---
  const scroll = scrollSpeedAt(world.distance);
  const metres = (scroll * dt) / PX_PER_METRE;
  world.distance += metres;
  world.score += metres * SCORE.perMetre;
  world.scroll += scroll * dt;

  // --- stage changes bring a banner and a bonus ---
  const stageIndex = STAGES.findIndex((stage, index) => world.distance >= stage.from && (index === STAGES.length - 1 || world.distance < STAGES[index + 1].from));
  if (stageIndex !== world.stageIndex) {
    world.stageIndex = stageIndex;
    world.score += SCORE.stageBonus;
    world.banner = { text: STAGES[stageIndex].banner, t: 3 };
    addFloater(world, player.x, player.y - 44, `+${SCORE.stageBonus}  ${STAGES[stageIndex].name}`, '#ffd23f');
    events |= EVENT_STAGE;
  }

  // --- the turkey moves: keys, or steering toward the pointer ---
  let dx = move.x;
  let dy = move.y;
  if (move.steer && (dx === 0 && dy === 0)) {
    const toX = move.steer.x - player.x;
    const toY = move.steer.y - player.y;
    const length = Math.hypot(toX, toY);
    if (length > 14) {
      dx = toX / length;
      dy = toY / length;
    }
  }
  const length = Math.hypot(dx, dy);
  if (length > 1) {
    dx /= length;
    dy /= length;
  }
  if (move.dash && player.dashCooldown <= 0 && player.dashTime <= 0) {
    player.dashTime = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    player.invulnerable = Math.max(player.invulnerable, PLAYER.dashTime + 0.25);
    events |= EVENT_DASH;
  }
  const speed = player.dashTime > 0 ? PLAYER.dashSpeed : PLAYER.speed;
  player.x = Math.min(FIELD.right, Math.max(FIELD.left, player.x + dx * speed * dt));
  player.y = Math.min(FIELD.bottom, Math.max(FIELD.top, player.y + dy * speed * dt));
  player.moving = length > 0.1;
  if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
  player.bob += dt * (player.moving ? 11 : 4);
  player.dashTime = Math.max(0, player.dashTime - dt);
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  // --- the farmer chases, surges, tires, then searches — and chases again ---
  farmer.stateTime += dt;
  if (farmer.state === 'chase' && farmer.stateTime > FARMER.surgeEvery - FARMER.surgeTime - FARMER.tiredTime) {
    farmer.state = 'surge';
    farmer.stateTime = 0;
  } else if (farmer.state === 'surge' && farmer.stateTime > FARMER.surgeTime) {
    farmer.state = 'tired';
    farmer.stateTime = 0;
    farmer.panting = true;
  } else if (farmer.state === 'tired' && farmer.stateTime > FARMER.tiredTime) {
    farmer.state = 'search';
    farmer.stateTime = 0;
    farmer.panting = false;
    farmer.searchX = FIELD.left + 60 + world.random() * (FIELD.right - FIELD.left - 120);
  } else if (farmer.state === 'search' && farmer.stateTime > 3) {
    farmer.state = 'chase';
    farmer.stateTime = 0;
  }
  let farmerSpeed = FARMER.baseSpeed + world.distance * FARMER.speedPerMetre;
  // His sprints grow fiercer the further the turkey gets: early on he is
  // more of a shambling threat than a sprinter.
  const surge = FARMER.surgeSpeed * (0.6 + Math.min(0.4, world.distance / 1000));
  if (farmer.state === 'surge') farmerSpeed += surge;
  if (farmer.state === 'tired') farmerSpeed -= FARMER.tiredSlowdown;
  // Rubber band: a farmer left far behind hurries back into the chase.
  const behind = farmer.y - player.y;
  if (behind > 320) farmerSpeed *= 1.3;
  // He never quite matches the turkey's top speed — a clean run outruns him.
  farmerSpeed = Math.min(farmerSpeed, 215);
  if (farmer.state === 'search') {
    // Searching: he wanders sideways, peering under hay bales, and drifts
    // back down the field — the turkey gets a moment to breathe.
    const direction = Math.sign(farmer.searchX - farmer.x) || 1;
    farmer.x += direction * 70 * dt;
    farmer.y += 25 * dt;
  } else {
    const toFarmerX = player.x - farmer.x;
    const toFarmerY = player.y - farmer.y;
    const farmerDistance = Math.hypot(toFarmerX, toFarmerY) || 1;
    farmer.x += (toFarmerX / farmerDistance) * farmerSpeed * dt;
    farmer.y += (toFarmerY / farmerDistance) * farmerSpeed * dt;
  }
  farmer.x = Math.min(FIELD.right + 30, Math.max(FIELD.left - 30, farmer.x));
  farmer.y = Math.min(CANVAS_HEIGHT + 60, farmer.y);
  const farmerDistance = Math.hypot(player.x - farmer.x, player.y - farmer.y);
  if (farmerDistance < FARMER.catchRadius + PLAYER.radius) {
    events = hurtPlayer(world, events, 'farmer');
    if (world.over) return events;
    farmer.y = CANVAS_HEIGHT + 130;
    farmer.x = player.x;
    farmer.state = 'chase';
    farmer.stateTime = 0;
  }

  // --- spawn the next row of the farm ---
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    spawnRow(world);
    const interval = Math.max(SPAWN.minInterval, SPAWN.startInterval - world.distance * SPAWN.intervalPerMetre);
    world.spawnTimer = interval * (0.85 + world.random() * 0.3);
  }

  // --- everything scrolls down with the world ---
  for (let i = world.entities.length - 1; i >= 0; i -= 1) {
    const entity = world.entities[i];
    entity.y += scroll * dt;
    if (entity.kind === 'knife') {
      entity.phase += dt * 2.4;
      entity.x = entity.anchorX + Math.sin(entity.phase) * entity.sweep;
    }
    if (entity.kind === 'oven') entity.flame += dt * 6;
    if (entity.y > CANVAS_HEIGHT + 90) world.entities.splice(i, 1);
  }

  // --- collisions ---
  for (let i = world.entities.length - 1; i >= 0; i -= 1) {
    const entity = world.entities[i];
    if (entity.kind === 'corn' || entity.kind === 'feather' || entity.kind === 'pie') {
      const dxp = entity.x - player.x;
      const dyp = entity.y - player.y;
      if (dxp * dxp + dyp * dyp < (PLAYER.radius + 16) * (PLAYER.radius + 16)) {
        world.entities.splice(i, 1);
        if (entity.kind === 'corn') {
          world.score += SCORE.corn;
          addFloater(world, entity.x, entity.y - 12, `+${SCORE.corn}`, '#ffd23f');
          burstFeathers(world, entity.x, entity.y, 5, '#ffd23f');
          events |= EVENT_PICKUP;
        } else if (entity.kind === 'feather') {
          world.score += SCORE.feather;
          addFloater(world, entity.x, entity.y - 12, `+${SCORE.feather} GOLDEN FEATHER!`, '#ffd23f');
          events |= EVENT_FEATHER;
        } else {
          world.lives = Math.min(START_LIVES, world.lives + 1);
          world.score += SCORE.pie;
          addFloater(world, entity.x, entity.y - 12, `+1 LIFE!`, '#ff8fa3');
          events |= EVENT_FEATHER;
        }
      }
      continue;
    }
    if (entity.kind === 'decor') continue;
    if (entity.kind === 'fence') {
      const inBand = player.y + PLAYER.radius > entity.y && player.y - PLAYER.radius < entity.y + entity.h;
      const inGap = player.x > entity.gapX && player.x < entity.gapX + entity.gapW;
      if (inBand && !inGap) {
        // The turkey flutters over the fence — past it, but it costs a life.
        player.y = entity.y - PLAYER.radius - 2;
        events = hurtPlayer(world, events, 'fence');
        if (world.over) return events;
      }
      continue;
    }
    if (overlapsCircleRect(player.x, player.y, PLAYER.radius - 2, entity.x, entity.y, entity.w, entity.h)) {
      if (entity.kind === 'oven' || entity.kind === 'knife') {
        events = hurtPlayer(world, events, entity.kind);
      } else {
        // Solid things (hay, pumpkin, tree): shove the turkey fully out
        // along the smaller overlap, then it hurts.
        const overlapX = (entity.w / 2 + PLAYER.radius) - Math.abs(player.x - entity.x);
        const overlapY = (entity.h / 2 + PLAYER.radius) - Math.abs(player.y - entity.y);
        if (overlapX < overlapY) player.x += Math.sign(player.x - entity.x || 1) * (overlapX + 2);
        else player.y += Math.sign(player.y - entity.y || 1) * (overlapY + 2);
        events = hurtPlayer(world, events, entity.kind);
      }
      if (world.over) return events;
    }
  }

  // --- particles and floating text age out ---
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const particle = world.particles[i];
    particle.t += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 160 * dt;
    if (particle.t >= particle.life) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const floater = world.floaters[i];
    floater.t += dt;
    floater.y -= 34 * dt;
    if (floater.t >= floater.life) world.floaters.splice(i, 1);
  }
  world.banner.t = Math.max(0, world.banner.t - dt);
  world.shake = Math.max(0, world.shake - dt * 26);

  // --- escaped! ---
  if (world.distance >= WIN_DISTANCE) {
    world.over = 'escaped';
    world.score += 500;
    return events | EVENT_OVER;
  }
  return events;
}
