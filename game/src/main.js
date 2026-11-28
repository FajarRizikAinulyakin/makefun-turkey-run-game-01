// GOBBLE DASH — boot and the game loop. One clear job: own the screens
// (title, play, pause, over), run the fixed-step simulation, wire input and
// sound to the world's events, and stage the deterministic screenshot scenes
// behind ?shot=start|play|kitchen|end&seed=N.

import { CANVAS_WIDTH, CANVAS_HEIGHT, STEP } from './config.js';
import { createWorld, resetWorld, stepWorld, EVENT_HIT, EVENT_PICKUP, EVENT_FEATHER, EVENT_STAGE, EVENT_OVER, EVENT_DASH, EVENT_CAUGHT } from './world.js';
import { autopilotMove } from './autopilot.js';
import { stageShot, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_OVER } from './shots.js';
import { drawPlay, drawTitle, drawPause, drawOver } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';

const BEST_KEY = 'gobble-dash-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(score)));
  } catch {
    /* best score is a nicety, never a failure */
  }
}

function pointInButton(point, button) {
  return point && point.x >= button.x && point.x <= button.x + button.w
    && point.y >= button.y && point.y <= button.y + button.h;
}

export function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = new Input(canvas);
  const sound = new SoundBank();
  const ui = { buttons: [] };
  const params = new URLSearchParams(window.location.search);
  const shotName = params.get('shot');
  const seed = Number(params.get('seed') || '1') >>> 0 || 1;

  let world = createWorld((seed * 2654435761) >>> 0);
  let screen = SCREEN_TITLE;
  let best = loadBest();
  let lastAlarm = 0;

  function playEventSounds(events) {
    if (events & EVENT_PICKUP) sound.pickup();
    if (events & EVENT_FEATHER) sound.featherFanfare();
    if (events & EVENT_DASH) sound.dash();
    if (events & EVENT_STAGE) sound.stageClear();
    if (events & EVENT_CAUGHT) sound.alarm();
    if (events & EVENT_HIT) {
      sound.thud();
      sound.gobble();
    }
    if (events & EVENT_OVER) {
      sound.stopMusic();
      if (world.over === 'escaped') sound.winJingle();
      else sound.loseJingle();
      best = Math.max(best, Math.floor(world.score));
      saveBest(best);
    }
  }

  function startRun() {
    resetWorld(world, (Date.now() % 2147483647) >>> 0);
    screen = SCREEN_PLAY;
    sound.unlock();
    sound.gobble();
    sound.startMusic();
  }

  function handleClick(point) {
    for (const button of ui.buttons) {
      if (!pointInButton(point, button)) continue;
      if (button.id === 'start' && screen === SCREEN_TITLE) {
        startRun();
        return true;
      }
      if (button.id === 'restart' && screen === SCREEN_OVER) {
        startRun();
        return true;
      }
      if (button.id === 'resume' && screen === SCREEN_PAUSE) {
        screen = SCREEN_PLAY;
        return true;
      }
      if (button.id === 'mute') {
        sound.unlock();
        sound.toggleMute();
        return true;
      }
    }
    return false;
  }

  function stepGame() {
    // One-shot keys, by screen.
    if (input.wasPressed('KeyM')) {
      sound.unlock();
      sound.toggleMute();
    }
    if (screen === SCREEN_TITLE) {
      if (input.wasPressed('Enter') || input.wasPressed('Space')) startRun();
      if (input.clicked) handleClick(input.pointer);
      // Attract mode: the farm plays itself behind the title.
      stepWorld(world, STEP, autopilotMove(world, 1));
      if (world.over) resetWorld(world, (Date.now() % 2147483647) >>> 0);
    } else if (screen === SCREEN_PLAY) {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
        screen = SCREEN_PAUSE;
      } else {
        const direction = input.moveDirection();
        const events = stepWorld(world, STEP, {
          x: direction.x,
          y: direction.y,
          dash: input.wasPressed('Space') || input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight'),
          steer: input.steeringWithMouse ? input.pointer : null,
        });
        playEventSounds(events);
        // The farmer's warning cry, at most once every two seconds.
        const farmerGap = world.farmer.y - world.player.y;
        if (farmerGap < 180 && world.time - lastAlarm > 2) {
          sound.alarm();
          lastAlarm = world.time;
        }
        if (input.clicked) handleClick(input.pointer);
        if (events & EVENT_OVER) screen = SCREEN_OVER;
      }
    } else if (screen === SCREEN_PAUSE) {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) {
        screen = SCREEN_PLAY;
      }
      if (input.clicked) handleClick(input.pointer);
    } else if (screen === SCREEN_OVER) {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space')) startRun();
      if (input.clicked) handleClick(input.pointer);
    }
    input.endStep();
  }

  function draw() {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (screen === SCREEN_TITLE) drawTitle(ctx, world, best, ui);
    else if (screen === SCREEN_PAUSE) drawPause(ctx, world, ui);
    else if (screen === SCREEN_OVER) drawOver(ctx, world, best, ui);
    else drawPlay(ctx, world, best, sound.muted, ui);
  }

  // Deterministic screenshot mode: stage one scene and hold it still. The
  // seed is derived the same way as the live world's, so a staged scene
  // plays out exactly as the headless simulation of that seed does.
  if (shotName) {
    const staged = stageShot(shotName, world, (seed * 2654435761) >>> 0);
    screen = staged.screen;
    best = 0;
    draw();
    window.GOBBLE = { world, screen: () => screen };
    return;
  }

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    while (accumulator >= STEP) {
      stepGame();
      accumulator -= STEP;
    }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // For playtests and debugging: the live world, from the console.
  window.GOBBLE = { world, screen: () => screen, startRun };
}
