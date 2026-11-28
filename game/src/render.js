// GOBBLE DASH — everything the player sees. One clear job: draw the world,
// the turkey, the farmer, the HUD and the screens on the canvas. All art is
// drawn in code (no image files), so the game ships nothing but scripts.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, FIELD, PLAYER, WIN_DISTANCE,
  stageAt, STAGES, PALETTE,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function text(ctx, string, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(string, x, y);
}

function outlinedText(ctx, string, x, y, size, color, outline = '#2b2118', align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = outline;
  ctx.strokeText(string, x, y);
  ctx.fillStyle = color;
  ctx.fillText(string, x, y);
}

/** The farm ground, scrolling with the run, in the current stage's colours. */
export function drawBackground(ctx, world) {
  const stage = STAGES[world.stageIndex];
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Mown stripes scrolling past.
  const offset = world.scroll % 96;
  ctx.fillStyle = stage.groundDark;
  for (let y = -96 + offset; y < CANVAS_HEIGHT; y += 96) {
    ctx.fillRect(0, y, CANVAS_WIDTH, 44);
  }
  // Kitchen stage: a chequered farmhouse floor instead of grass.
  if (world.stageIndex === 2) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let row = 0; row < 8; row += 1) {
      for (let col = (row % 2); col < 12; col += 2) {
        ctx.fillRect(col * 80, row * 80, 80, 80);
      }
    }
  }
  // Rough fence posts down both edges of the run.
  ctx.fillStyle = PALETTE.fence;
  const postOffset = world.scroll % 72;
  for (let y = -72 + postOffset; y < CANVAS_HEIGHT + 72; y += 72) {
    ctx.fillRect(8, y, 10, 26);
    ctx.fillRect(CANVAS_WIDTH - 18, y, 10, 26);
  }
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -9, 0, -4);
  ctx.bezierCurveTo(5, -9, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? PALETTE.heart : 'rgba(0,0,0,0.25)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#7f1d1d';
  ctx.stroke();
  ctx.restore();
}

function drawCorn(ctx, x, y, bob) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bob) * 2);
  ctx.rotate(0.12);
  ctx.fillStyle = PALETTE.cornHusk;
  ctx.beginPath();
  ctx.moveTo(-9, 6);
  ctx.quadraticCurveTo(-16, -8, -6, -14);
  ctx.quadraticCurveTo(-2, -6, -2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(9, 6);
  ctx.quadraticCurveTo(16, -8, 6, -14);
  ctx.quadraticCurveTo(2, -6, 2, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, -2, 8, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8a91c';
  for (let row = -1; row <= 1; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(col * 4, row * 6 - 2, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFeather(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 2) * 0.2);
  ctx.fillStyle = PALETTE.feather;
  ctx.beginPath();
  ctx.ellipse(0, -4, 7, 12, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(2, -14);
  ctx.stroke();
  ctx.restore();
}

function drawPie(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#d9a05b';
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(14, 8);
  ctx.lineTo(0, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.pie;
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(10, 6);
  ctx.lineTo(0, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.arc(0, -4, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFence(ctx, entity) {
  ctx.save();
  ctx.fillStyle = PALETTE.fence;
  ctx.fillRect(FIELD.left - 8, entity.y, entity.gapX - FIELD.left + 8, 7);
  ctx.fillRect(FIELD.left - 8, entity.y + entity.h - 7, entity.gapX - FIELD.left + 8, 7);
  ctx.fillRect(entity.gapX + entity.gapW, entity.y, FIELD.right - entity.gapX - entity.gapW + 8, 7);
  ctx.fillRect(entity.gapX + entity.gapW, entity.y + entity.h - 7, FIELD.right - entity.gapX - entity.gapW + 8, 7);
  ctx.fillStyle = '#6b4423';
  for (const px of [FIELD.left - 4, entity.gapX - 8, entity.gapX + entity.gapW - 2, FIELD.right - 4]) {
    ctx.fillRect(px, entity.y - 4, 8, entity.h + 8);
  }
  // A little "GAP" arrow so the way through reads at a glance.
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.moveTo(entity.gapX + entity.gapW / 2, entity.y + entity.h + 16);
  ctx.lineTo(entity.gapX + entity.gapW / 2 - 8, entity.y + entity.h + 6);
  ctx.lineTo(entity.gapX + entity.gapW / 2 + 8, entity.y + entity.h + 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHay(ctx, entity) {
  ctx.save();
  ctx.translate(entity.x, entity.y);
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.arc(0, 0, 10 + Math.abs(i) * 4, 0.3 + i * 0.5, 2.6 + i * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPumpkin(ctx, entity) {
  ctx.save();
  ctx.translate(entity.x, entity.y);
  ctx.fillStyle = PALETTE.pumpkin;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b85c1e';
  ctx.lineWidth = 2;
  for (const offset of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.ellipse(offset, 0, 7, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#2e5d34';
  ctx.fillRect(-2, -26, 5, 8);
  ctx.restore();
}

function drawTree(ctx, entity) {
  ctx.save();
  ctx.translate(entity.x, entity.y);
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-5, 6, 10, 28);
  ctx.fillStyle = PALETTE.tree;
  ctx.beginPath();
  ctx.arc(-12, -6, 18, 0, Math.PI * 2);
  ctx.arc(12, -6, 18, 0, Math.PI * 2);
  ctx.arc(0, -20, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a7d44';
  ctx.beginPath();
  ctx.arc(-8, -14, 9, 0, Math.PI * 2);
  ctx.arc(10, -18, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOven(ctx, entity) {
  ctx.save();
  ctx.translate(entity.x, entity.y);
  // Heat shimmer above the oven.
  ctx.strokeStyle = 'rgba(255,123,36,0.55)';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    const wave = Math.sin(entity.flame + i * 2) * 4;
    ctx.moveTo(i * 26 - 6, -entity.h / 2 - 4);
    ctx.quadraticCurveTo(i * 26 + wave, -entity.h / 2 - 16, i * 26 - 4, -entity.h / 2 - 26);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.oven;
  roundRect(ctx, -entity.w / 2, -entity.h / 2, entity.w, entity.h, 8);
  ctx.fill();
  ctx.fillStyle = '#3d3d46';
  roundRect(ctx, -entity.w / 2 + 10, -entity.h / 2 + 12, entity.w - 20, entity.h - 24, 5);
  ctx.fill();
  // The fire inside the door.
  const flicker = 0.7 + 0.3 * Math.sin(entity.flame * 2.2);
  ctx.fillStyle = PALETTE.ovenFire;
  ctx.beginPath();
  ctx.ellipse(0, 8, 26 * flicker, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(0, 10, 14 * flicker, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  text(ctx, 'OVEN', 0, -entity.h / 2 - 12, 11, '#fff6e0');
  ctx.restore();
}

function drawKnife(ctx, entity) {
  ctx.save();
  ctx.translate(entity.x, entity.y);
  ctx.rotate(Math.sin(entity.phase) * 0.25);
  ctx.fillStyle = PALETTE.knifeHandle;
  roundRect(ctx, -entity.w / 2, -7, 22, 14, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.knifeBlade;
  ctx.beginPath();
  ctx.moveTo(-entity.w / 2 + 20, -8);
  ctx.lineTo(entity.w / 2, -2);
  ctx.lineTo(entity.w / 2, 6);
  ctx.lineTo(-entity.w / 2 + 20, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-entity.w / 2 + 26, -4);
  ctx.lineTo(entity.w / 2 - 8, 1);
  ctx.stroke();
  ctx.restore();
}

function drawDecor(ctx, entity, scroll) {
  ctx.save();
  ctx.translate(entity.x, entity.y);
  if (entity.variant === 0) {
    ctx.fillStyle = '#e8b4d9';
    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * 5, Math.sin(angle) * 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (entity.variant === 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#3f6b42';
    ctx.lineWidth = 2;
    for (const offset of [-4, 0, 4]) {
      ctx.beginPath();
      ctx.moveTo(offset, 4);
      ctx.quadraticCurveTo(offset + 2, -4, offset + 4, -8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The turkey, drawn running upward: tail fan behind, head on top. */
export function drawTurkey(ctx, player, time) {
  ctx.save();
  ctx.translate(player.x, player.y);
  if (player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  const runSwing = player.moving ? Math.sin(player.bob) * 6 : 0;
  const facing = player.facing;
  // Tail fan.
  ctx.fillStyle = PALETTE.turkeyTail;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(0, 22, 7, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.turkeyFeather;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.32);
    ctx.beginPath();
    ctx.ellipse(0, 16, 4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Legs, mid-stride.
  ctx.strokeStyle = '#e9a13b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, 12);
  ctx.lineTo(-6 + runSwing, 22);
  ctx.moveTo(6, 12);
  ctx.lineTo(6 - runSwing, 22);
  ctx.stroke();
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, 2, 17, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBelly;
  ctx.beginPath();
  ctx.ellipse(0, 7, 10, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.turkeyFeather;
  ctx.beginPath();
  ctx.ellipse(-facing * 8, 0, 8, 11, -facing * 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.ellipse(facing * 3, -16, 6, 9, facing * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(facing * 5, -24, 8, 0, Math.PI * 2);
  ctx.fill();
  // Beak.
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(facing * 9, -26);
  ctx.lineTo(facing * 18, -22);
  ctx.lineTo(facing * 9, -19);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(facing * 8, -17, 2.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(facing * 7, -26, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Farmer Bram, pitchfork in hand, closing in from below. */
export function drawFarmer(ctx, farmer, time) {
  ctx.save();
  ctx.translate(farmer.x, farmer.y);
  const pant = farmer.panting ? Math.sin(time * 10) * 2 : 0;
  // Pitchfork.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(20, 10);
  ctx.lineTo(26, -34);
  ctx.stroke();
  ctx.strokeStyle = '#dfe3e8';
  ctx.lineWidth = 2;
  for (const offset of [-4, 0, 4]) {
    ctx.beginPath();
    ctx.moveTo(26 + offset, -34);
    ctx.lineTo(26 + offset, -44);
    ctx.stroke();
  }
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 6;
  const stride = Math.sin(time * 9) * 7;
  ctx.beginPath();
  ctx.moveTo(-7, 8);
  ctx.lineTo(-7 + stride, 24);
  ctx.moveTo(7, 8);
  ctx.lineTo(7 - stride, 24);
  ctx.stroke();
  // Body: overalls over a checked shirt.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.ellipse(0, -2 + pant, 16, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  roundRect(ctx, -11, -8 + pant, 22, 18, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(-8, -2 + pant, 3, 3);
  ctx.fillRect(5, -2 + pant, 3, 3);
  // Arms reaching forward.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-13, -6 + pant);
  ctx.lineTo(-19, -18 + pant);
  ctx.moveTo(13, -6 + pant);
  ctx.lineTo(19, -12 + pant);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(0, -22 + pant, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(0, -28 + pant, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -31 + pant, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Moustache and angry eyes.
  ctx.fillStyle = '#5b4636';
  ctx.fillRect(-6, -19 + pant, 12, 2.5);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(-4, -25 + pant, 1.6, 0, Math.PI * 2);
  ctx.arc(4, -25 + pant, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEntity(ctx, entity, world) {
  switch (entity.kind) {
    case 'fence': drawFence(ctx, entity); break;
    case 'hay': drawHay(ctx, entity); break;
    case 'pumpkin': drawPumpkin(ctx, entity); break;
    case 'tree': drawTree(ctx, entity); break;
    case 'oven': drawOven(ctx, entity); break;
    case 'knife': drawKnife(ctx, entity); break;
    case 'corn': drawCorn(ctx, entity.x, entity.y, world.time * 3 + entity.x); break;
    case 'feather': drawFeather(ctx, entity.x, entity.y, world.time); break;
    case 'pie': drawPie(ctx, entity.x, entity.y); break;
    case 'decor': drawDecor(ctx, entity, world.scroll); break;
    default: break;
  }
}

/** The live game: background, entities, farmer, turkey, particles, HUD. */
export function drawPlay(ctx, world, best, muted, ui) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  for (const entity of world.entities) drawEntity(ctx, entity, world);
  // Farmer first so the turkey reads on top when they overlap.
  drawFarmer(ctx, world.farmer, world.time);
  // Dash trail.
  if (world.player.dashTime > 0) {
    ctx.fillStyle = 'rgba(255,246,224,0.35)';
    ctx.beginPath();
    ctx.ellipse(world.player.x, world.player.y + 14, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTurkey(ctx, world.player, world.time);
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.t / particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - floater.t / floater.life);
    outlinedText(ctx, floater.text, floater.x, floater.y, 16, floater.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawHud(ctx, world, best, muted, ui);
  // Stage banner.
  if (world.banner.t > 0) {
    ctx.globalAlpha = Math.min(1, world.banner.t);
    outlinedText(ctx, STAGES[world.stageIndex].name.toUpperCase(), CANVAS_WIDTH / 2, 150, 30, '#fff6e0');
    outlinedText(ctx, world.banner.text, CANVAS_WIDTH / 2, 182, 17, '#ffd23f');
    ctx.globalAlpha = 1;
  }
  // Farmer closing in: the warning the player cannot miss.
  const farmerGap = world.farmer.y - world.player.y;
  if (!world.over && farmerGap < 230) {
    const blink = Math.floor(world.time * 6) % 2 === 0;
    if (blink) outlinedText(ctx, '⚠ FARMER BRAM IS CLOSE! ⚠', CANVAS_WIDTH / 2, CANVAS_HEIGHT - 14, 17, '#ff6b6b');
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.moveTo(world.farmer.x, CANVAS_HEIGHT - 34);
    ctx.lineTo(world.farmer.x - 9, CANVAS_HEIGHT - 46);
    ctx.lineTo(world.farmer.x + 9, CANVAS_HEIGHT - 46);
    ctx.closePath();
    ctx.fill();
  }
}

function drawHud(ctx, world, best, muted, ui) {
  const stage = stageAt(world.distance);
  ctx.fillStyle = 'rgba(43,33,24,0.82)';
  roundRect(ctx, 0, 0, CANVAS_WIDTH, 92, 0);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, 92, CANVAS_WIDTH, 3);
  // Score, left.
  text(ctx, 'SCORE', 24, 20, 12, '#e9c46a', 'left');
  text(ctx, String(Math.floor(world.score)), 24, 48, 30, '#fff6e0', 'left');
  text(ctx, `BEST ${Math.floor(best)}`, 24, 76, 12, '#c9b18c', 'left');
  // Distance bar, centre.
  const barX = 250;
  const barW = CANVAS_WIDTH - 500;
  text(ctx, `${Math.floor(world.distance)} m  /  ${WIN_DISTANCE} m  —  ${stage.name}`, CANVAS_WIDTH / 2, 20, 13, '#fff6e0');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, barX, 34, barW, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#a7c957';
  roundRect(ctx, barX, 34, Math.max(16, (barW * world.distance) / WIN_DISTANCE), 16, 8);
  ctx.fill();
  for (const mark of STAGES) {
    const x = barX + (barW * mark.from) / WIN_DISTANCE;
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(x - 1, 34, 2, 16);
  }
  // A tiny turkey rides the progress bar.
  const turkeyX = barX + (barW * world.distance) / WIN_DISTANCE;
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.arc(turkeyX, 42, 9, 0, Math.PI * 2);
  ctx.fill();
  // Lives and dash, right.
  text(ctx, 'LIVES', CANVAS_WIDTH - 200, 20, 12, '#e9c46a', 'left');
  for (let i = 0; i < 3; i += 1) {
    drawHeart(ctx, CANVAS_WIDTH - 178 + i * 26, 48, 15, i < world.lives);
  }
  text(ctx, 'DASH [SPACE]', CANVAS_WIDTH - 200, 76, 11, world.player.dashCooldown <= 0 ? '#a7c957' : '#c9b18c', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, CANVAS_WIDTH - 96, 68, 72, 10, 5);
  ctx.fill();
  if (world.player.dashCooldown <= 0) {
    ctx.fillStyle = '#a7c957';
    roundRect(ctx, CANVAS_WIDTH - 96, 68, 72, 10, 5);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd23f';
    roundRect(ctx, CANVAS_WIDTH - 96, 68, 72 * (1 - world.player.dashCooldown / 2.4), 10, 5);
    ctx.fill();
  }
  // Mute button, top-right corner.
  const muteButton = { id: 'mute', x: CANVAS_WIDTH - 44, y: 8, w: 34, h: 34 };
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, muteButton.x, muteButton.y, muteButton.w, muteButton.h, 6);
  ctx.fill();
  text(ctx, muted ? '✕' : '♪', muteButton.x + 17, muteButton.y + 18, 17, '#fff6e0');
  ui.buttons = [muteButton];
}

/** Title screen: the turkey, the farmer, and the promise of dinner. */
export function drawTitle(ctx, world, best, ui) {
  drawBackground(ctx, world);
  for (const entity of world.entities) drawEntity(ctx, entity, world);
  drawFarmer(ctx, world.farmer, world.time);
  drawTurkey(ctx, world.player, world.time);
  ctx.fillStyle = 'rgba(43,33,24,0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sun and falling leaves for the autumn mood.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(830, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e07b39';
  for (let i = 0; i < 6; i += 1) {
    const leafX = 90 + i * 140 + Math.sin(world.time + i) * 12;
    const leafY = 60 + ((world.time * 24 + i * 70) % 480);
    ctx.save();
    ctx.translate(leafX, leafY);
    ctx.rotate(world.time + i);
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  outlinedText(ctx, 'GOBBLE DASH', CANVAS_WIDTH / 2, 108, 74, '#ffd23f');
  outlinedText(ctx, 'The Great Thanksgiving Escape', CANVAS_WIDTH / 2, 168, 26, '#fff6e0');
  text(ctx, 'Thanksgiving is coming. Farmer Bram has the oven lit and the carving', CANVAS_WIDTH / 2, 216, 17, '#fff6e0');
  text(ctx, 'knife sharpened. Run 1000 m through the farm to the forest — and don\'t get caught.', CANVAS_WIDTH / 2, 240, 17, '#fff6e0');
  const startButton = { id: 'start', x: CANVAS_WIDTH / 2 - 150, y: 300, w: 300, h: 58 };
  const pulse = 1 + Math.sin(world.time * 4) * 0.04;
  ctx.save();
  ctx.translate(CANVAS_WIDTH / 2, 329);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e76f51';
  roundRect(ctx, -150, -29, 300, 58, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 3;
  roundRect(ctx, -150, -29, 300, 58, 12);
  ctx.stroke();
  ctx.restore();
  text(ctx, '▶  START THE ESCAPE', CANVAS_WIDTH / 2, 330, 22, '#fff6e0');
  text(ctx, 'WASD / arrows to run  •  mouse: hold to steer  •  SPACE to dash', CANVAS_WIDTH / 2, 392, 15, '#fff6e0');
  text(ctx, 'Grab corn for points, dodge fences, ovens and knives — P pauses, M mutes', CANVAS_WIDTH / 2, 416, 15, '#fff6e0');
  text(ctx, '3 lives. Reach the forest at 1000 m to escape. If Bram catches you, it\'s dinner.', CANVAS_WIDTH / 2, 440, 15, '#ffd23f');
  if (best > 0) text(ctx, `Best escape so far: ${Math.floor(best)} points`, CANVAS_WIDTH / 2, 486, 16, '#fff6e0');
  text(ctx, 'An original game — art, sounds and code drawn and written for this bounty.', CANVAS_WIDTH / 2, 560, 12, '#c9b18c');
  ui.buttons = [startButton];
}

/** Pause overlay. */
export function drawPause(ctx, world, ui) {
  drawPlay(ctx, world, 0, false, ui);
  ctx.fillStyle = 'rgba(43,33,24,0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  outlinedText(ctx, 'PAUSED', CANVAS_WIDTH / 2, 250, 56, '#fff6e0');
  text(ctx, 'Gobbles is catching his breath.', CANVAS_WIDTH / 2, 306, 18, '#ffd23f');
  text(ctx, 'Press P or click to keep running', CANVAS_WIDTH / 2, 346, 16, '#fff6e0');
  ui.buttons = [{ id: 'resume', x: 0, y: 0, w: CANVAS_WIDTH, h: CANVAS_HEIGHT }];
}

/** End screen: caught (dinner) or escaped (free). */
export function drawOver(ctx, world, best, ui) {
  drawPlay(ctx, world, best, false, ui);
  const escaped = world.over === 'escaped';
  ctx.fillStyle = escaped ? 'rgba(46,93,52,0.72)' : 'rgba(90,20,20,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (escaped) {
    outlinedText(ctx, 'ESCAPED!', CANVAS_WIDTH / 2, 150, 72, '#ffd23f');
    text(ctx, 'Gobbles reached the forest — free at last!', CANVAS_WIDTH / 2, 210, 22, '#fff6e0');
    text(ctx, 'Farmer Bram is still looking under the hay bales.', CANVAS_WIDTH / 2, 240, 17, '#fff6e0');
  } else {
    outlinedText(ctx, 'CAUGHT!', CANVAS_WIDTH / 2, 150, 72, '#ff6b6b');
    text(ctx, 'Farmer Bram got his Thanksgiving dinner...', CANVAS_WIDTH / 2, 210, 22, '#fff6e0');
    text(ctx, 'Gobbles ran a good race. The oven, however, was patient.', CANVAS_WIDTH / 2, 240, 17, '#fff6e0');
  }
  const score = Math.floor(world.score);
  text(ctx, `SCORE  ${score}`, CANVAS_WIDTH / 2, 300, 30, '#fff6e0');
  text(ctx, `Distance  ${Math.floor(Math.min(world.distance, WIN_DISTANCE))} m  •  Best  ${Math.floor(Math.max(best, score))}`, CANVAS_WIDTH / 2, 336, 17, '#ffd23f');
  const restartButton = { id: 'restart', x: CANVAS_WIDTH / 2 - 150, y: 380, w: 300, h: 58 };
  ctx.fillStyle = '#e76f51';
  roundRect(ctx, restartButton.x, restartButton.y, restartButton.w, restartButton.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 3;
  roundRect(ctx, restartButton.x, restartButton.y, restartButton.w, restartButton.h, 12);
  ctx.stroke();
  text(ctx, '↻  RUN AGAIN', CANVAS_WIDTH / 2, 410, 22, '#fff6e0');
  text(ctx, 'Press R or Enter, or click the button', CANVAS_WIDTH / 2, 468, 15, '#fff6e0');
  ui.buttons = [restartButton];
}
