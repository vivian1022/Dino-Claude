/* Dino Land — game state, foods, world input and the main loop */
const Game = (() => {
  const MAX = 16;
  const HUNGER = {
    slow: { rate: 100 / 420, starve: 60, icon: '🐢', label: 'Slow' },
    normal: { rate: 100 / 170, starve: 30, icon: '🐇', label: 'Normal' },
    fast: { rate: 100 / 55, starve: 14, icon: '⚡', label: 'Fast' },
  };
  const dinos = [], foods = [], occ = {};
  let selected = null, scale = 1, mode = 'normal', running = false, foodUid = 1;
  let dragging = null, lastPtr = null;
  const $ = (s) => document.querySelector(s);
  let viewport, worldWrap, worldEl;

  /* ---------- layout & coordinates ---------- */
  function layout() {
    const vh = viewport.clientHeight;
    // on short screens (phones sideways) crop some sky so the dinos stay big enough
    const crop = vh < 330 ? 150 : vh < 450 ? 100 : 0;
    scale = vh / (WORLD.H - crop);
    worldWrap.style.width = WORLD.W * scale + 'px';
    worldWrap.style.height = vh + 'px';
    worldEl.style.transform = `translateY(${-crop * scale}px) scale(${scale})`;
  }
  function toWorld(cx, cy) {
    const r = worldEl.getBoundingClientRect();
    return { x: (cx - r.left) / scale, y: (cy - r.top) / scale };
  }
  const viewCenterX = () => (viewport.scrollLeft + viewport.clientWidth / 2) / scale;
  function scrollToX(x, smooth = true) {
    viewport.scrollTo({ left: x * scale - viewport.clientWidth / 2, behavior: smooth ? 'smooth' : 'auto' });
  }

  /* ---------- dinos ---------- */
  function petName(sp) {
    const used = new Set(dinos.map((d) => d.name));
    const free = sp.pets.filter((n) => !used.has(n));
    if (free.length) return free[0];
    let i = 2; while (used.has(sp.pets[0] + ' ' + i)) i++;
    return sp.pets[0] + ' ' + i;
  }
  const aliveCount = () => dinos.filter((d) => d.alive).length;
  const canAdd = () => aliveCount() < MAX;

  function addDino(sp, x, y, stage = 'egg', opts) {
    const d = new Dino(sp, x, y, stage, opts);
    dinos.push(d);
    UI.updateCount();
    return d;
  }
  function dropEgg(sp, x, groundY) {
    if (!canAdd()) { UI.toast('The park is full! 🦕'); Sound.play('yuck'); return null; }
    const d = addDino(sp, x, -60, 'egg');
    d.state = 'fall'; d.vy = 0; d.fallTo = landY(x, groundY ?? rand(608, 652));
    Sound.play('pop');
    return d;
  }
  function findDino(id) { return dinos.find((d) => d.id === +id); }

  /* ---------- reservations for playground equipment ---------- */
  function reserve(key, d) {
    if (occ[key] && occ[key] !== d.id && findDino(occ[key])?.res.has(key)) return false;
    occ[key] = d.id; d.res.add(key); return true;
  }
  function release(key, d) { if (occ[key] === d.id) delete occ[key]; }
  const poolCount = () => dinos.filter((d) => d.inPool || d.res.has('pool')).length;

  /* ---------- foods ---------- */
  function addFood(type, x, y, vx = 0, vy = 0) {
    if (foods.length >= 24) removeFood(foods[0]);
    const el = document.createElement('div');
    el.className = 'food'; el.textContent = FOODS[type].emoji;
    document.getElementById('foods').appendChild(el);
    const gy = landY(x, y > WORLD.GROUND_TOP ? y : rand(606, 650));
    const f = { id: foodUid++, type, x, y: Math.min(y, gy), gy, vx, vy, age: 0, landed: false, claimed: null, el };
    foods.push(f);
    renderFood(f);
    return f;
  }
  function renderFood(f) {
    f.el.style.transform = `translate3d(${f.x - 22}px, ${f.y - 44}px, 0)`;
    f.el.style.zIndex = Math.round(f.y);
  }
  function removeFood(f) {
    const i = foods.indexOf(f); if (i >= 0) foods.splice(i, 1);
    f.el.remove();
    for (const d of dinos) if (d.food === f) d.food = null;
  }
  const foodExists = (f) => foods.includes(f);
  function findFood(d) {
    let best = null, bd = 1e9;
    for (const f of foods) {
      if (!f.landed || (f.claimed && f.claimed !== d.id) || !d.likes(f.type)) continue;
      const dist = Math.abs(f.x - d.x) + Math.abs(f.y - d.y);
      if (dist < bd && dist < 1400) { bd = dist; best = f; }
    }
    return best;
  }
  function foodLanded(f) {
    // the nearest hungry dino who likes this food comes running
    let best = null, bd = 1e9;
    for (const d of dinos) {
      if (!d.alive || d.stage === 'egg' || !d.likes(f.type) || d.hunger > 92) continue;
      if (!['idle', 'walk'].includes(d.state) || d.food) continue;
      const dist = Math.abs(d.x - f.x);
      if (dist < bd) { bd = dist; best = d; }
    }
    if (best) { best.cancelAct(true); best.goEat(f); }
  }
  function updateFoods(dt) {
    for (const f of [...foods]) {
      f.age += dt;
      if (!f.landed) {
        f.vy += 1500 * dt; f.y += f.vy * dt; f.x += f.vx * dt;
        if (f.y >= f.gy && f.vy > 0) { f.y = f.gy; f.landed = true; f.vx = 0; f.el.classList.add('landed'); foodLanded(f); }
        renderFood(f);
      }
      if (f.age > 50 && !f.claimed) { f.el.classList.add('fade'); if (f.age > 51) removeFood(f); }
    }
  }

  /* ---------- feeding helpers ---------- */
  function feed(d, type) {
    if (!d) return;
    if (d.stage === 'dead') { d.reviveAsEgg(); return; }
    if (d.stage === 'egg') { UI.toast('Eggs don\'t eat yet! 🥚'); return; }
    if (d.eatNow(type)) Game.burst(d.x + d.dir * d.w * 0.4, d.y - d.h * 0.6, [FOODS[type].emoji], 1, 'fx-drop');
  }
  function dropFoodAt(type, cx, cy) {
    const hit = document.elementsFromPoint(cx, cy).find((e) => e.classList && e.classList.contains('dino'));
    if (hit) { const d = findDino(hit.dataset.id); if (d) { feed(d, type); select(d); return; } }
    const p = toWorld(cx, cy);
    addFood(type, clamp(p.x, 40, WORLD.W - 40), p.y);
    Sound.play('tap');
  }
  function quickFood(type) {
    if (selected && selected.alive && selected.stage !== 'egg') return feed(selected, type);
    const x = viewCenterX() + rand(-200, 200);
    addFood(type, x, 120);
    Sound.play('tap');
  }

  /* ---------- effects ---------- */
  function burst(x, y, emojis, n = 4, cls = 'fx-pop') {
    const layer = document.getElementById('fx');
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'fx ' + cls;
      s.textContent = pick(emojis);
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', rand(-60, 60) + 'px');
      s.style.setProperty('--dy', rand(-110, -40) + 'px');
      s.style.setProperty('--r', rand(-40, 40) + 'deg');
      layer.appendChild(s);
      setTimeout(() => s.remove(), cls === 'fx-rise' ? 3200 : cls === 'fx-rain' ? 1400 : 1200);
    }
  }
  let lastSaid = '', lastSaidAt = 0;
  // show text on screen and say it out loud (spoken text can use easier pronunciations)
  function announce(text, delay = 0, spoken = text) {
    const now = performance.now();
    if (text === lastSaid && now - lastSaidAt < 3000) return;
    lastSaid = text; lastSaidAt = now;
    UI.toast(text);
    Sound.speak(spoken, delay);
  }

  /* ---------- scenery taps ---------- */
  let hotCool = {};
  function hot(name, el, p) {
    const now = performance.now();
    if (hotCool[name] && now - hotCool[name] < 700) return;
    hotCool[name] = now;
    const kick = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
    switch (name) {
      case 'tree': {
        kick(document.querySelector('.tree-crown'), 'shake-tree');
        Sound.play('leaves');
        for (let i = 0; i < 3; i++) addFood('leaf', rand(560, 760), rand(300, 420), rand(-40, 40), -100);
        break;
      }
      case 'pool': {
        Sound.play('fish');
        const x0 = clamp(p.x, POOL.x1 + 40, POOL.x2 - 40);
        const left = x0 < (POOL.x1 + POOL.x2) / 2;
        const tx = left ? POOL.x1 - rand(40, 140) : POOL.x2 + rand(40, 140);
        const T = 0.85;
        addFood('fish', x0, POOL.waterTop, (tx - x0) / T, -640);
        burst(x0, POOL.waterTop, ['💦', '💦', '🫧'], 5);
        break;
      }
      case 'volcano': {
        Sound.play('volcano');
        kick(worldEl.parentElement, 'quake');
        for (let i = 0; i < 14; i++) setTimeout(() => burst(rand(3170, 3230), 260, ['🔥', '✨', '🟠', '💥'], 1, 'fx-lava'), i * 60);
        for (const d of dinos) if (d.alive && d.stage !== 'egg') { d.emote('😮', 1.5); d.el.classList.remove('jump'); void d.el.offsetWidth; d.el.classList.add('jump'); }
        break;
      }
      case 'cloud': {
        Sound.play('rain');
        kick(el, 'cloud-bump');
        const r = el.getBoundingClientRect(); const c = toWorld(r.left + r.width / 2, r.bottom);
        for (let i = 0; i < 14; i++) setTimeout(() => burst(c.x + rand(-70, 70), c.y - 10, ['💧'], 1, 'fx-rain'), i * 90);
        break;
      }
      case 'butterfly': Sound.play('giggle'); kick(el, 'flee'); burst(p.x, p.y, ['✨', '🌸'], 4); break;
      case 'sun': Sound.play('giggle'); kick(el, 'spin'); break;
    }
  }

  /* ---------- pointer input on the world ---------- */
  function bindWorld() {
    let down = null;
    viewport.addEventListener('pointerdown', (e) => {
      const dEl = e.target.closest('.dino');
      if (dEl) {
        const d = findDino(dEl.dataset.id); if (!d) return;
        e.preventDefault();
        dEl.setPointerCapture(e.pointerId);
        down = { kind: 'dino', d, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
        return;
      }
      down = { kind: 'bg', x: e.clientX, y: e.clientY, sl: viewport.scrollLeft, id: e.pointerId, moved: false, mouse: e.pointerType === 'mouse', target: e.target };
      if (down.mouse) viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 9) down.moved = true;
      if (down.kind === 'dino' && down.moved) {
        const d = down.d;
        if (dragging !== d) startDrag(d);
        lastPtr = { x: e.clientX, y: e.clientY };
        const p = toWorld(e.clientX, e.clientY);
        d.x = clamp(p.x, 40, WORLD.W - 40); d.y = clamp(p.y + d.h * 0.45, 60, WORLD.H - 20);
      } else if (down.kind === 'bg' && down.mouse && down.moved) {
        viewport.scrollLeft = down.sl - dx;
      }
    });
    const end = (e, cancelled) => {
      if (!down || e.pointerId !== down.id) return;
      const dn = down; down = null;
      if (dn.kind === 'dino') {
        if (dragging === dn.d) endDrag(dn.d);
        else if (!dn.moved && !cancelled) { dn.d.tapped(); select(dn.d, true); }
      } else if (!dn.moved && !cancelled) {
        const h = dn.target.closest && dn.target.closest('[data-hot]');
        if (h) hot(h.dataset.hot, h, toWorld(e.clientX, e.clientY));
      }
    };
    viewport.addEventListener('pointerup', (e) => end(e, false));
    viewport.addEventListener('pointercancel', (e) => end(e, true));
    viewport.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { viewport.scrollLeft += e.deltaY; e.preventDefault(); }
    }, { passive: false });
  }

  function startDrag(d) {
    dragging = d;
    d.cancelAct(true);
    d.state = 'drag';
    if (d.alive && d.stage !== 'egg') { Sound.play('boing'); d.emote('😲', 0.8); }
    select(d);
  }
  function endDrag(d) {
    dragging = null; lastPtr = null;
    d.state = 'idle'; d.stateT = 0.8;
    const zone = World.zoneAt(d.x, d.y);
    const lively = d.alive && d.stage !== 'egg';
    if (lively && zone === 'pool' && d.y > POOL.rim - 40) {
      d.res.add('pool'); d.beginAct(d.fly ? 'dive' : 'pool');
      if (!d.fly) { d.x = clamp(d.x, POOL.x1 + 60, POOL.x2 - 60); d.inPool = true; d.y = swimY(d); d.act = timeline(swimPhases(d, rand(5, 8))); Sound.play('splash'); burst(d.x, POOL.waterTop, ['💦', '💦'], 4); }
      return;
    }
    if (lively) {
      const map = { slide: 'slide', swings: 'swing', tramp: 'tramp', tree: 'tree', water: d.x < POOL.x1 ? 'wslide' : null, nest: d.stage === 'adult' && canAdd() ? 'lay' : null };
      const act = map[zone];
      if (act && d.goAct(act)) { d.emote('😃'); return; }
    }
    if (d.fly && lively && d.y < WORLD.GROUND_TOP - 40) { d.setIdle(1); return; }
    d.state = 'fall'; d.vy = 0; d.fallTo = landY(d.x, d.y);
    if (d.fallTo < d.y) d.y = d.fallTo;
  }

  /* ---------- selection ---------- */
  function select(d, fromTap) {
    if (selected && selected !== d) selected.el.classList.remove('selected');
    selected = d;
    if (d) {
      d.el.classList.add('selected');
      if (fromTap && d.alive && d.stage !== 'egg') announce(d.sp.name, 900, d.sp.say);
    }
    UI.renderPanel(selected);
    if (d && fromTap) UI.openPanel();
  }
  const isSelected = (d) => selected === d;
  function refreshPanel(d) { if (d === selected) UI.renderPanel(selected); UI.updateCount(); }

  /* ---------- main loop ---------- */
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (running) {
      for (const d of dinos) d.update(dt);
      updateFoods(dt);
      if (dragging && lastPtr) {
        const r = viewport.getBoundingClientRect();
        if (lastPtr.x < r.left + 70) viewport.scrollLeft -= 700 * dt;
        else if (lastPtr.x > r.right - 70) viewport.scrollLeft += 700 * dt;
      }
      UI.tick();
    }
    requestAnimationFrame(loop);
  }

  function init() {
    viewport = $('#viewport'); worldWrap = $('#world-wrap'); worldEl = $('#world');
    World.build(worldEl);
    layout();
    window.addEventListener('resize', layout);
    bindWorld();
    UI.init();
    scrollToX(ZONES.nest.cx + 300, false);
    requestAnimationFrame(loop);
  }

  function start() {
    running = true;
    if (!UI.restore()) {
      ['trex', 'tri', 'ptera'].forEach((id, i) => {
        const d = addDino(SPECIES_BY_ID[id], ZONES.nest.cx - 70 + i * 70, 616, 'egg');
        d.hatchAt = 1.6 + i * 1.1;
      });
    }
  }

  return {
    init, start, layout, scrollToX, viewCenterX, toWorld,
    get dinos() { return dinos; }, get selected() { return selected; },
    hungerSpeed: () => HUNGER[mode], get mode() { return mode; }, set mode(m) { mode = m; }, HUNGER,
    petName, canAdd, addDino, dropEgg, findDino, reserve, release, poolCount,
    addFood, removeFood, foodExists, findFood, feed, dropFoodAt, quickFood,
    burst, announce, select, isSelected, refreshPanel, MAX,
  };
})();
