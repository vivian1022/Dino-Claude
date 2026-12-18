/* Dino Land — playground activities (slide, swings, water slide, pool, trampoline, tree, nest) */
const swimY = (d) => Math.min(POOL.bottom - 8, POOL.waterTop + d.h * 0.42);
const DEG = 180 / Math.PI;

function swimPhases(d, dur) {
  return [
    {
      dur,
      enter: (d) => { d.inPool = true; d.elevated = false; d.rot = 0; d.el.classList.add('swim', 'perched'); d.swimTx = rand(POOL.x1 + 60, POOL.x2 - 60); },
      tick: (d, p, dt, t) => {
        const dx = d.swimTx - d.x;
        if (Math.abs(dx) < 6) d.swimTx = rand(POOL.x1 + 60, POOL.x2 - 60);
        d.dir = dx > 0 ? 1 : -1;
        d.x += Math.sign(dx) * 45 * dt;
        d.y = swimY(d) + Math.sin(t * 3) * 3;
        if (Math.random() < dt * 0.7) Game.burst(d.x + rand(-30, 30), POOL.waterTop + 4, ['💦', '🫧'], 1);
      },
    },
    {
      dur: 0.65,
      enter: (d) => {
        d._x0 = d.x; d._y0 = d.y;
        d._ex = d.x < (POOL.x1 + POOL.x2) / 2 ? POOL.x1 - 45 : POOL.x2 + 45;
        d.dir = d._ex > d.x ? 1 : -1;
        Sound.play('splash');
        Game.burst(d.x, POOL.waterTop, ['💦', '💦', '🫧'], 4);
      },
      tick: (d, p) => {
        hop(d, d._x0, d._y0, d._ex, POOL.rim - 8, 80, p);
        if (p > 0.3 && d.inPool) { d.inPool = false; d.el.classList.remove('swim'); }
      },
      exit: (d) => { d.happy = clamp(d.happy + 15, 0, 100); d.emote('😄'); },
    },
  ];
}

const Activities = {
  slide(d) {
    const Z = ZONES.slide;
    return timeline([
      {
        dur: 1.6,
        enter: (d) => { d.el.classList.add('climb', 'perched'); d.dir = 1; d.elevated = true; d.x = Z.ladderX; },
        tick: (d, p) => { d.y = lerp(614, Z.topY + 2, p); },
      },
      {
        dur: 0.35,
        enter: (d) => d.el.classList.remove('climb'),
        tick: (d, p) => { const s = World.pathPoint('slide', 0); d.x = lerp(Z.ladderX, s.x, p); d.y = Z.topY + 2 - 10 * Math.sin(Math.PI * p); },
        exit: () => Sound.play('whee'),
      },
      {
        dur: 1.3,
        tick: (d, p) => { const q = World.pathPoint('slide', Math.pow(p, 1.5)); d.x = q.x; d.y = q.y - 11; d.rot = q.angle * DEG * 0.7; },
      },
      {
        dur: 0.45,
        enter: (d) => { d._x0 = d.x; d._y0 = d.y; },
        tick: (d, p) => { hop(d, d._x0, d._y0, d._x0 + 50, 624, 30, p); d.rot = lerp(d.rot, 0, p); },
        exit: (d) => { d.rot = 0; d.happy = clamp(d.happy + 18, 0, 100); d.emote('🤩'); Game.burst(d.x, d.y - d.h * 0.7, ['⭐', '✨'], 4); },
      },
    ]);
  },

  swing(d) {
    const i = d.swingIdx, Z = ZONES.swings;
    const px = Z.pivots[i], py = Z.pivotY, L = Z.len - 4;
    const DUR = 7.5;
    return timeline([
      {
        dur: 0.5,
        enter: (d) => { d._x0 = d.x; d._y0 = d.y; d.el.classList.add('perched'); d.elevated = true; d.dir = 1; },
        tick: (d, p) => hop(d, d._x0, d._y0, px, py + L, 45, p),
      },
      {
        dur: DUR,
        enter: (d) => { d._note = 0; },
        tick: (d, p, dt, t) => {
          const A = 0.62 * Math.min(1, t / 2.2) * Math.min(1, (DUR - t) / 1.6);
          const th = A * Math.sin(t * 2.5);
          d.x = px + L * Math.sin(th); d.y = py + L * Math.cos(th); d.rot = -th * DEG;
          World.setSwing(i, th);
          d._note -= dt;
          if (d._note <= 0 && A > 0.3) { d._note = 1.25; Sound.play('swing'); Game.burst(d.x, d.y - d.h, ['🎵', '🎶'], 1); }
        },
        exit: () => World.setSwing(i, 0),
      },
      {
        dur: 0.5,
        tick: (d, p) => { hop(d, px, py + L, px + 75, 624, 45, p); d.rot = 0; },
        exit: (d) => { d.happy = clamp(d.happy + 18, 0, 100); d.emote('😆'); },
      },
    ], () => World.setSwing(i, 0));
  },

  wslide(d) {
    const T = ZONES.water;
    return timeline([
      {
        dur: 2.0,
        enter: (d) => { d.el.classList.add('climb', 'perched'); d.dir = 1; d.elevated = true; d.x = T.towerX; },
        tick: (d, p) => { d.y = lerp(614, T.towerTop - 8, p); },
      },
      {
        dur: 0.35,
        enter: (d) => d.el.classList.remove('climb'),
        tick: (d, p) => { const s = World.pathPoint('water', 0); d.x = lerp(T.towerX, s.x, p); d.y = T.towerTop - 8 - 10 * Math.sin(Math.PI * p); },
        exit: () => Sound.play('whee'),
      },
      {
        dur: 1.7,
        tick: (d, p) => { const q = World.pathPoint('water', Math.pow(p, 1.3)); d.x = q.x; d.y = q.y - 14; d.dir = Math.cos(q.angle) >= 0 ? 1 : -1;
          let a = q.angle * DEG; if (d.dir < 0) { a -= 180; if (a < -180) a += 360; }
          d.rot = a * 0.6; },
      },
      {
        dur: 0.35,
        enter: (d) => {
          d._x0 = d.x; d._y0 = d.y; d.rot = 0; d.dir = 1;
          Sound.play('splash'); Game.burst(d.x + 20, POOL.waterTop, ['💦', '💦', '💦', '🫧'], 6);
          Game.release('wslide', d); d.res.delete('wslide'); d.res.add('pool');
        },
        tick: (d, p) => { d.x = lerp(d._x0, d._x0 + 40, p); d.y = lerp(d._y0, swimY(d), p); if (p > 0.3) d.inPool = true; },
      },
      ...swimPhases(d, rand(5, 8)),
    ]);
  },

  pool(d) {
    return timeline([
      {
        dur: 0.7,
        enter: (d) => {
          d._x0 = d.x; d._y0 = d.y;
          const left = d.x < (POOL.x1 + POOL.x2) / 2;
          d._tx = left ? POOL.x1 + rand(90, 200) : POOL.x2 - rand(90, 200);
          d.dir = left ? 1 : -1; d.elevated = true;
          Sound.play('whee');
        },
        tick: (d, p) => { hop(d, d._x0, d._y0, d._tx, swimY(d), 110, p); if (p > 0.75) d.inPool = true; },
        exit: (d) => { Sound.play('splash'); Game.burst(d.x, POOL.waterTop, ['💦', '💦', '💦'], 5); },
      },
      ...swimPhases(d, rand(6, 9)),
    ]);
  },

  dive(d) {
    return timeline([
      {
        dur: 0.8,
        enter: (d) => { d._x0 = d.x; d._y0 = d.y; d._tx = clamp(d.x + d.dir * 70, POOL.x1 + 60, POOL.x2 - 60); },
        tick: (d, p) => { d.x = lerp(d._x0, d._tx, p); d.y = lerp(d._y0, swimY(d), p * p); d.rot = 35 * p * d.dir; if (p > 0.8) d.inPool = true; },
        exit: (d) => { d.rot = 0; Sound.play('splash'); Game.burst(d.x, POOL.waterTop, ['💦', '💦', '🫧'], 5); },
      },
      {
        dur: rand(2.5, 4),
        enter: (d) => { d.el.classList.add('swim', 'perched'); },
        tick: (d, p, dt, t) => { d.y = swimY(d) + Math.sin(t * 3) * 3; d.x += Math.sin(t) * 15 * dt; },
      },
      {
        dur: 1.0,
        enter: (d) => {
          d.el.classList.remove('swim', 'perched'); d._y0 = d.y; d._ty = rand(WORLD.SKY_TOP + 40, 280);
          Sound.play('splash'); Game.burst(d.x, POOL.waterTop, ['💦', '💦'], 4);
          d._caught = d.likes('fish') && d.hunger < 85;
          if (d._caught) d.emote('🐟', 1.5);
        },
        tick: (d, p, dt) => { d.y = lerp(d._y0, d._ty, ease(p)); d.x += d.dir * 70 * dt; if (p > 0.2) d.inPool = false; },
        exit: (d) => { if (d._caught) { d.addMeal(30); Sound.play('munch'); } d.happy = clamp(d.happy + 15, 0, 100); },
      },
    ]);
  },

  tramp(d) {
    const T = ZONES.tramp, ty = T.y + 2, period = 0.78, n = 5;
    const H = 120 + 60 * STAGES[d.stage].scale;
    const mat = document.querySelector('.tramp-mat');
    return timeline([
      {
        dur: 0.5,
        enter: (d) => { d._x0 = d.x; d._y0 = d.y; d.elevated = true; d.dir = 1; d.el.classList.add('perched'); d._b = -1; },
        tick: (d, p) => hop(d, d._x0, d._y0, T.cx, ty, 60, p),
      },
      {
        dur: n * period,
        tick: (d, p, dt, t) => {
          const k = Math.floor(t / period), ph = (t % period) / period;
          d.y = ty - H * Math.sin(Math.PI * ph);
          d.x = T.cx + Math.sin(t * 1.4) * 22;
          d.rot = k === 2 || k === 4 ? 360 * ease(ph) * d.dir : 0;
          if (k !== d._b && k < n) {
            d._b = k; Sound.play('boing');
            if (mat) { mat.classList.remove('squash'); void mat.getBBox(); mat.classList.add('squash'); }
            if (k === 2) Game.burst(d.x, d.y - d.h, ['⭐', '🌟'], 2);
          }
        },
      },
      {
        dur: 0.55,
        enter: (d) => { d._x0 = d.x; d.rot = 0; },
        tick: (d, p) => hop(d, d._x0, ty, T.cx + 150, 628, 90, p),
        exit: (d) => { d.happy = clamp(d.happy + 18, 0, 100); d.emote('🥳'); },
      },
    ]);
  },

  tree(d) {
    const herb = d.likes('leaf');
    return timeline([
      {
        dur: herb ? 2.6 : 1.6,
        enter: (d) => {
          d.dir = d.x < ZONES.tree.cx ? 1 : -1;
          if (!herb) { d.yuck('leaf'); return; }
          d.munching = true; d.emote('🌿', 2.4); Sound.play('munch');
        },
        tick: (d, p, dt) => { if (herb && Math.random() < dt * 2) Game.burst(d.x + d.dir * d.w * 0.4, d.y - d.h * 0.8, ['🍃'], 1); },
        exit: (d) => {
          d.munching = false;
          if (herb) { if (d.hunger < 97) d.addMeal(35); Sound.play('happy'); d.emote('😋'); }
        },
      },
    ], (d) => { d.munching = false; });
  },

  lay(d) {
    return timeline([
      {
        dur: 1.5,
        enter: (d) => { d.emote('💕', 1.5); d.el.classList.add('wiggle'); },
        exit: (d) => {
          d.el.classList.remove('wiggle');
          if (!Game.canAdd()) return;
          Game.addDino(d.sp, d.x - d.dir * d.w * 0.45, clamp(d.y + 6, WORLD.GROUND_TOP, WORLD.GROUND_BOTTOM), 'egg');
          Sound.play('pop');
          Game.burst(d.x, d.y - d.h * 0.6, ['💕', '🥚', '✨'], 5);
          Game.announce(`${d.name} laid an egg!`);
        },
      },
    ], (d) => d.el.classList.remove('wiggle'));
  },
};
