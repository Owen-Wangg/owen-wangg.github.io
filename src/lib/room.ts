/**
 * Runs the room on the About page (art: room-art.ts, markup: Room.astro).
 *
 * - The window shows Vancouver's real time of day and weather (Open-Meteo,
 *   no key; if it can't be reached the sky just follows the clock).
 * - The wall clock shows Vancouver time.
 * - Coco walks in the first time the room scrolls into view (from the end of
 *   "The story so far") and settles in his bed: lounging by day, asleep late
 *   at night or after a while left alone. Click him to pet him; click the
 *   tennis ball and he fetches it.
 * - The soccer ball can be kicked around.
 * - Devices, the map and the globe open a dialog with their panel.
 *
 * Reduced motion: Coco is already in bed, nothing moves, and fetch and the
 * kick are skipped (clicking still does something you can see: he's petted,
 * or the ball hops to its new spot).
 */
import { ballGrid, drawGrid } from './coco-sprites';
import { cocoAge, isCocoBirthday } from './coco';
import { treat } from './coco-stock';
import { announce } from './keys';
import { BED, DUMBBELL_BOX, FETCH_TO, ROOM_H, ROOM_W, SOCCER_BALL, TENNIS_BALL, drawRoom, isDumbbell, drawSoccerBall, type TimeOfDay, type Weather } from './room-art';
import { createPlayer, reducedMotion } from './sprite-player';

const TZ = 'America/Vancouver';
const BOX: [number, number] = [32, 34]; // Coco's canvas, in room pixels
const NAP_AFTER = 25_000;
const WALK = 45; // room px per second
const RUN = 95;

interface Sky {
  code: number;
  temp: number;
  sunrise: number; // minutes after midnight, Vancouver time
  sunset: number;
}

/** Hours and minutes right now in Vancouver. */
function vancouverClock(now = new Date()): { h: number; m: number; label: string } {
  const parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric', hourCycle: 'h23', timeZone: TZ }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const label = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ }).format(now);
  return { h: get('hour') % 24, m: get('minute'), label };
}

function timeOfDay(mins: number, sky?: Sky): TimeOfDay {
  const rise = sky?.sunrise ?? 7 * 60;
  const set = sky?.sunset ?? 18 * 60;
  if (mins >= set - 50 && mins <= set + 25) return 'sunset';
  if (mins >= rise - 20 && mins <= rise + 30) return 'sunset';
  return mins > rise && mins < set ? 'day' : 'night';
}

function weatherOf(code: number): { kind: Weather; words: string } {
  if (code <= 1) return { kind: 'clear', words: code === 0 ? 'clear' : 'mostly clear' };
  if (code <= 3) return { kind: 'cloudy', words: code === 2 ? 'partly cloudy' : 'overcast' };
  if (code === 45 || code === 48) return { kind: 'fog', words: 'foggy' };
  if (code >= 71 && code <= 77) return { kind: 'snow', words: 'snowing' };
  if (code === 85 || code === 86) return { kind: 'snow', words: 'snow showers' };
  if (code >= 51 && code <= 57) return { kind: 'rain', words: 'drizzle' };
  if (code >= 80 && code <= 82) return { kind: 'rain', words: 'showers' };
  if (code >= 95) return { kind: 'rain', words: 'thunderstorms' };
  return { kind: 'rain', words: 'raining' };
}

/** Vancouver's weather, cached for half an hour per tab. */
async function fetchSky(): Promise<Sky | undefined> {
  const KEY = 'room-sky';
  try {
    const cached = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as { at: number; sky: Sky } | null;
    if (cached && Date.now() - cached.at < 30 * 60_000) return cached.sky;
  } catch {
    /* no storage: just fetch */
  }
  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=49.26&longitude=-123.14&current=temperature_2m,weather_code' +
      '&daily=sunrise,sunset&timezone=America%2FVancouver&forecast_days=1';
    const res = await fetch(url);
    if (!res.ok) return undefined;
    const d = (await res.json()) as {
      current: { temperature_2m: number; weather_code: number };
      daily: { sunrise: string[]; sunset: string[] };
    };
    const mins = (iso?: string) => {
      const [h, m] = (iso?.split('T')[1] ?? '').split(':').map(Number);
      return (h ?? 0) * 60 + (m ?? 0);
    };
    const sky: Sky = { code: d.current.weather_code, temp: Math.round(d.current.temperature_2m), sunrise: mins(d.daily.sunrise[0]), sunset: mins(d.daily.sunset[0]) };
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), sky }));
    } catch {
      /* fine */
    }
    return sky;
  } catch {
    return undefined;
  }
}

export function initRoom(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>('[data-room-stage]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-room-canvas]');
  if (!stage || !canvas) return;
  root.querySelectorAll<HTMLElement>('[data-room-only]').forEach((el) => (el.hidden = false));
  // On a phone the room is wider than the screen: start with Coco's bed in view.
  const frameEl = stage.parentElement!;
  frameEl.scrollLeft = (frameEl.scrollWidth - frameEl.clientWidth) * 0.55;
  const still = reducedMotion();
  const ctx = canvas.getContext('2d')!;
  const t0 = performance.now();
  let sky: Sky | undefined;

  // Place an element by its room coordinates (left edge and top, in room px).
  const put = (el: HTMLElement, x: number, y: number, w: number) => {
    el.style.left = `${(x / ROOM_W) * 100}%`;
    el.style.top = `${(y / ROOM_H) * 100}%`;
    el.style.width = `${(w / ROOM_W) * 100}%`;
  };
  const thing = (spot: string) => root.querySelector<HTMLElement>(`[data-spot="${spot}"]`);
  const label = (el: HTMLElement | null, text: string) => {
    if (!el) return;
    el.dataset.label = text;
    el.setAttribute('aria-label', text);
  };

  // --- the room itself ---
  const state = () => {
    const c = vancouverClock();
    const mins = c.h * 60 + c.m;
    const w = sky ? weatherOf(sky.code) : undefined;
    return {
      clock: c,
      words: w?.words,
      s: {
        time: timeOfDay(mins, sky),
        weather: w?.kind ?? 'clear',
        lightsOut: c.h >= 22 || c.h < 6,
        hours: c.h,
        minutes: c.m,
        t: still ? 0 : (performance.now() - t0) / 1000,
        retro: document.documentElement.hasAttribute('data-retro'),
      },
    };
  };
  let lightsOut = state().s.lightsOut;
  // The dumbbell is nearer the front than the balls and Coco: copy its lit pixels to a layer above them.
  const front = document.createElement('canvas');
  front.className = 'front';
  front.width = DUMBBELL_BOX.w;
  front.height = DUMBBELL_BOX.h;
  front.setAttribute('aria-hidden', 'true');
  stage.append(front);
  put(front, DUMBBELL_BOX.x, DUMBBELL_BOX.y, DUMBBELL_BOX.w);
  const paintFront = () => {
    const img = ctx.getImageData(DUMBBELL_BOX.x, DUMBBELL_BOX.y, DUMBBELL_BOX.w, DUMBBELL_BOX.h);
    for (let y = 0; y < DUMBBELL_BOX.h; y++)
      for (let x = 0; x < DUMBBELL_BOX.w; x++) if (!isDumbbell(DUMBBELL_BOX.x + x, DUMBBELL_BOX.y + y)) img.data[(y * DUMBBELL_BOX.w + x) * 4 + 3] = 0;
    front.getContext('2d')!.putImageData(img, 0, 0);
  };

  const paint = () => {
    const { s, clock, words } = state();
    lightsOut = s.lightsOut;
    drawRoom(ctx, s);
    paintFront();
    label(thing('clock'), `Clock: ${clock.label} in Vancouver`);
    label(thing('window'), `The window: Vancouver right now${words ? `, ${words}, ${sky!.temp}°C` : `, ${clock.label}`}`);
  };
  paint();
  fetchSky().then((s) => {
    sky = s;
    paint();
  });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-retro'] });

  // Repaint for the clock every 20 s, and a few times a second while it's
  // raining or snowing and the room is on screen.
  let onScreen = false;
  window.setInterval(() => {
    if (!onScreen) return;
    const weather = state().s.weather;
    if (!still && weather !== 'clear') paint();
  }, 160);
  window.setInterval(paint, 20_000);

  // --- labels that depend on today ---
  const { years, months } = cocoAge();
  const birthday = isCocoBirthday() || new URLSearchParams(location.search).has('birthday');
  label(
    thing('photo'),
    birthday ? 'A photo of Coco: it’s his birthday today!' : `A photo of Coco: born October 7, 2021, ${years} years and ${months} months ago`,
  );

  // Info things show their label for a moment when clicked (handy on touch).
  root.querySelectorAll<HTMLElement>('[data-act="info"]').forEach((el) =>
    el.addEventListener('click', () => {
      el.classList.add('is-told');
      announce(el.dataset.label ?? '');
      window.setTimeout(() => el.classList.remove('is-told'), 2500);
    }),
  );

  // --- the computer: a desktop with $COCO and the game ---
  const computer = root.querySelector<HTMLElement>('[data-panel="computer"]');
  if (computer) {
    computer.hidden = false;
    const desktop = computer.querySelector<HTMLElement>('[data-desktop]')!;
    const stockApp = computer.querySelector<HTMLElement>('[data-app="stock"]')!;
    const showDesktop = (on: boolean) => {
      desktop.hidden = !on;
      stockApp.hidden = on;
      (on ? desktop.querySelector<HTMLElement>('[data-app-open]') : stockApp.querySelector<HTMLElement>('[data-app-back]'))?.focus();
    };
    computer.querySelector('[data-app-open="stock"]')?.addEventListener('click', () => showDesktop(false));
    computer.querySelector('[data-app-back]')?.addEventListener('click', () => showDesktop(true));
    // The game has its own dialog: close this one first.
    computer.querySelector('[data-close-room]')?.addEventListener('click', () => root.querySelector<HTMLDialogElement>('[data-room-dialog]')?.close());
    root.querySelector('[data-room-dialog]')?.addEventListener('close', () => {
      desktop.hidden = false;
      stockApp.hidden = true;
    });
  }

  // --- the dialog ---
  const dialog = root.querySelector<HTMLDialogElement>('[data-room-dialog]')!;
  const body = root.querySelector<HTMLElement>('[data-room-dialog-body]')!;
  const title = root.querySelector<HTMLElement>('[data-room-dialog-title]')!;
  const shelf = root.querySelector<HTMLElement>('[data-room-panels]')!;
  const openPanel = (id: string) => {
    const panel = shelf.querySelector<HTMLElement>(`[data-panel="${id}"]`) ?? body.querySelector<HTMLElement>(`[data-panel="${id}"]`);
    if (!panel || typeof dialog.showModal !== 'function') return;
    body.querySelectorAll('[data-panel]').forEach((p) => shelf.append(p));
    body.append(panel);
    title.textContent = panel.getAttribute('aria-label');
    dialog.showModal();
    body.scrollTop = 0;
  };
  root.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
    const act = el.dataset.act!;
    if (act !== 'info' && act !== 'game') el.addEventListener('click', () => openPanel(act));
  });
  root.querySelector('[data-room-dialog-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });

  // --- the tennis ball ---
  const tball = root.querySelector<HTMLButtonElement>('[data-room-tball]')!;
  const tballCanvas = tball.querySelector('canvas')!;
  tballCanvas.width = 6;
  tballCanvas.height = 6;
  const drawBall = () => {
    const g = tballCanvas.getContext('2d')!;
    g.clearRect(0, 0, 6, 6);
    drawGrid(g, ballGrid(), { scale: 1, x: 1, y: 1 });
  };
  drawBall();
  new MutationObserver(drawBall).observe(document.documentElement, { attributes: true });
  const putBall = (x: number, y: number) => put(tball, x - 3, y - 5, 6);
  putBall(TENNIS_BALL.x, TENNIS_BALL.y);

  // --- the soccer ball ---
  const sball = root.querySelector<HTMLButtonElement>('[data-room-sball]')!;
  const sCanvas = sball.querySelector('canvas')!;
  sCanvas.width = 7;
  sCanvas.height = 7;
  const sctx = sCanvas.getContext('2d')!;
  let soccer = { x: SOCCER_BALL.x, v: 0, hop: 0, spin: 0, last: -1 };
  const putSoccer = () => put(sball, soccer.x - 3.5, SOCCER_BALL.y - 7 - soccer.hop, 7);
  drawSoccerBall(sctx, 0);
  putSoccer();
  sball.addEventListener('click', () => {
    const dir = soccer.x < 50 ? 1 : soccer.x > 150 ? -1 : -soccer.last;
    soccer.last = dir;
    if (still) {
      soccer.x = Math.min(180, Math.max(10, soccer.x + dir * 40));
      putSoccer();
      return;
    }
    soccer.v = dir * 150;
    soccer.hop = 0.01;
  });

  // --- Coco ---
  const cocoBtn = root.querySelector<HTMLButtonElement>('[data-room-coco]')!;
  const player = createPlayer(cocoBtn.querySelector('canvas')!, { scale: 1, box: BOX, hat: birthday, start: 'sleep' });
  type Mode = 'away' | 'walk-in' | 'bed' | 'petted' | 'fetch-out' | 'fetch-back' | 'to-bed';
  let mode: Mode = still ? 'bed' : 'away';
  let x = still ? BED.centre : -24;
  let bottom = still ? BED.rest : BED.floor;
  let lastTouch = performance.now();
  let napping = false;
  let ball: { x: number; y: number; t: number } | null = null;
  const putCoco = () => put(cocoBtn, x - BOX[0] / 2, bottom - BOX[1] + 2, BOX[0]);
  const bedPose = () => {
    player.setFlip(false);
    player.play(lightsOut || napping ? 'sleep' : 'sploot');
  };
  cocoBtn.style.visibility = mode === 'away' ? 'hidden' : '';
  if (mode === 'bed') bedPose();
  putCoco();

  cocoBtn.addEventListener('click', () => {
    lastTouch = performance.now();
    napping = false;
    if (mode !== 'bed') return;
    mode = 'petted';
    player.setFlip(false);
    player.play('petted', { once: true, then: 'sploot' });
    treat('pet');
    announce('Coco loves that.');
    window.setTimeout(() => {
      if (mode !== 'petted') return;
      mode = 'bed';
      bedPose();
    }, 1700);
  });

  tball.addEventListener('click', () => {
    lastTouch = performance.now();
    napping = false;
    if (mode !== 'bed' && mode !== 'petted') return;
    if (still) {
      treat('fetch');
      announce('Coco fetched the ball. Good boy!');
      player.play('petted', { once: true, then: 'sploot' });
      return;
    }
    ball = { x: TENNIS_BALL.x, y: TENNIS_BALL.y, t: 0 };
    mode = 'fetch-out';
    bottom = BED.floor;
    player.setFlip(false);
    player.play('run');
  });

  // Walk in the first time the room comes into view.
  const io = new IntersectionObserver(
    ([en]) => {
      onScreen = !!en?.isIntersecting;
      if (onScreen && mode === 'away' && (en?.intersectionRatio ?? 0) > 0.35) {
        mode = 'walk-in';
        cocoBtn.style.visibility = '';
        player.setFlip(false);
        player.play('walk');
      }
    },
    { threshold: [0, 0.35, 0.6] },
  );
  io.observe(stage);

  // --- one loop for everything that moves ---
  let prev = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (mode === 'walk-in') {
      x = Math.min(BED.centre, x + WALK * dt);
      if (x >= BED.centre) {
        mode = 'bed';
        bottom = BED.rest;
        lastTouch = now;
        bedPose();
      }
    } else if (mode === 'fetch-out') {
      if (ball) {
        // The throw: an arc over to the TV cabinet.
        ball.t = Math.min(1, ball.t + dt / 0.7);
        ball.x = TENNIS_BALL.x + (FETCH_TO.x - TENNIS_BALL.x) * ball.t;
        ball.y = TENNIS_BALL.y + (FETCH_TO.y - TENNIS_BALL.y) * ball.t - Math.sin(ball.t * Math.PI) * 22;
        putBall(ball.x, ball.y);
      }
      x += RUN * dt;
      if (ball && ball.t >= 1 && x >= FETCH_TO.x - 8) {
        x = FETCH_TO.x - 8;
        ball = null;
        tball.style.visibility = 'hidden';
        mode = 'fetch-back';
        player.setFlip(true);
        player.play('fetch');
      } else if (x >= FETCH_TO.x - 8) x = FETCH_TO.x - 8;
    } else if (mode === 'fetch-back') {
      x -= RUN * dt;
      if (x <= TENNIS_BALL.x) {
        putBall(TENNIS_BALL.x, TENNIS_BALL.y);
        tball.style.visibility = '';
        treat('fetch');
        announce('Good boy!');
        mode = 'to-bed';
        player.play('walk');
      }
    } else if (mode === 'to-bed') {
      x -= WALK * dt;
      if (x <= BED.centre) {
        x = BED.centre;
        mode = 'bed';
        bottom = BED.rest;
        lastTouch = now;
        bedPose();
      }
    } else if (mode === 'bed') {
      // Left alone long enough, he dozes off; late at night he's asleep anyway.
      const sleepy = lightsOut || now - lastTouch > NAP_AFTER;
      if (sleepy !== napping) {
        napping = sleepy;
        bedPose();
      }
    }
    if (mode !== 'away') putCoco();

    // The soccer ball rolls, slows down and bounces off the walls.
    if (soccer.v !== 0) {
      const before = soccer.x;
      soccer.x += soccer.v * dt;
      const slow = 130 * dt;
      soccer.v = Math.abs(soccer.v) <= slow ? 0 : soccer.v - Math.sign(soccer.v) * slow;
      if (soccer.x < 5 || soccer.x > 187) {
        soccer.x = Math.min(187, Math.max(5, soccer.x));
        soccer.v = -soccer.v * 0.6;
      }
      if (soccer.hop > 0) {
        soccer.hop += dt;
        if (soccer.hop > 0.35) soccer.hop = 0;
      }
      const spin = Math.floor(soccer.x / 3);
      if (spin !== Math.floor(before / 3)) drawSoccerBall(sctx, (soccer.spin = spin));
      putSoccer();
      if (soccer.hop > 0) sball.style.top = `${((SOCCER_BALL.y - 7 - Math.sin((soccer.hop / 0.35) * Math.PI) * 5) / ROOM_H) * 100}%`;
    }
    // Keep Coco's highlight on him as his pose changes, while it's showing.
    if (cocoBtn.matches(':hover, :focus-visible, .is-told')) fitHighlight(cocoBtn);
    requestAnimationFrame(frame);
  };
  if (!still) requestAnimationFrame(frame);

  // The sprites' highlight boxes and labels hug their visible pixels, not the whole canvas.
  for (const btn of [cocoBtn, tball, sball]) {
    const fit = () => fitHighlight(btn);
    btn.addEventListener('pointerenter', fit);
    btn.addEventListener('focus', fit);
    btn.addEventListener('click', fit);
    fit();
  }
}

/** Set a sprite button's --hl-* (as % of the button) to the bounds of its canvas's visible pixels. */
function fitHighlight(btn: HTMLElement): void {
  const canvas = btn.querySelector('canvas');
  if (!canvas || !canvas.width || !canvas.height) return;
  const { width: w, height: h } = canvas;
  const data = canvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3]! > 0) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return;
  const pc = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  btn.style.setProperty('--hl-x', pc(x0, w));
  btn.style.setProperty('--hl-y', pc(y0, h));
  btn.style.setProperty('--hl-w', pc(x1 + 1 - x0, w));
  btn.style.setProperty('--hl-h', pc(y1 + 1 - y0, h));
}
