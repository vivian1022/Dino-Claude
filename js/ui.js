/* Dino Land — info panel, dino tray, food tray, top bar, saving */
const UI = (() => {
  const $ = (s) => document.querySelector(s);
  let panelEl, countEl, toastEl, toastTimer, panelFor = null, panelStage = null;
  const SAVE_KEY = 'dinoland-v1';

  function init() {
    panelEl = $('#panel-body'); countEl = $('#count'); toastEl = $('#toast');
    buildTray();
    bindTop();
    renderPanel(null);
    setInterval(save, 4000);
    window.addEventListener('pagehide', save);
  }

  /* ---------- tray: foods + dinos (tap to add, or drag into the park) ---------- */
  function buildTray() {
    const foods = $('#food-tray');
    foods.innerHTML = Object.entries(FOODS).map(([k, f]) => `<button class="food-btn" data-food="${k}" aria-label="${f.name}"><span>${f.emoji}</span><small>${f.name}</small></button>`).join('');
    const list = $('#dino-tray');
    list.innerHTML = SPECIES.map((sp) => `<button class="card" data-sp="${sp.id}" style="--c:${sp.colors[0]};--c2:${sp.colors[1]}">
      <span class="card-art">${Art.dino(sp)}</span><span class="card-name">${sp.name}</span>
      <span class="card-tag">${sp.move === 'fly' ? '🪽' : '🦶'}${FOODS[sp.diet[0]].emoji}</span></button>`).join('');

    draggable(foods, '.food-btn', (b) => FOODS[b.dataset.food].emoji,
      (b) => { Sound.play('tap'); Game.quickFood(b.dataset.food); bounce(b); },
      (b, x, y) => Game.dropFoodAt(b.dataset.food, x, y));
    draggable(list, '.card', (b) => `<div class="ghost-dino">${Art.egg(SPECIES_BY_ID[b.dataset.sp])}</div>`,
      (b) => { bounce(b); addSpecies(b.dataset.sp); },
      (b, x, y) => { const p = Game.toWorld(x, y); Game.dropEgg(SPECIES_BY_ID[b.dataset.sp], clamp(p.x, 60, WORLD.W - 60), p.y); });
  }

  function addSpecies(id) {
    const sp = SPECIES_BY_ID[id];
    const d = Game.dropEgg(sp, Game.viewCenterX() + rand(-180, 180));
    if (d) Game.announce(`A ${sp.name} egg!`, 0, `A ${sp.say} egg!`);
  }

  function bounce(el) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }

  // tap = onTap; drag upward out of the tray = ghost follows finger, drop into park = onDrop
  function draggable(container, sel, ghostHtml, onTap, onDrop) {
    let st = null;
    container.addEventListener('pointerdown', (e) => {
      const b = e.target.closest(sel); if (!b) return;
      st = { b, x: e.clientX, y: e.clientY, id: e.pointerId, ghost: null };
    });
    window.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return;
      const dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.ghost && dy < -18 && Math.abs(dy) > Math.abs(dx)) {
        st.ghost = document.createElement('div');
        st.ghost.className = 'ghost';
        st.ghost.innerHTML = ghostHtml(st.b);
        document.body.appendChild(st.ghost);
        try { st.b.setPointerCapture(e.pointerId); } catch (_) {}
      }
      if (st.ghost) st.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    });
    const end = (e, cancel) => {
      if (!st || e.pointerId !== st.id) return;
      const s = st; st = null;
      if (s.ghost) {
        s.ghost.remove();
        const vp = $('#viewport').getBoundingClientRect();
        if (!cancel && e.clientX > vp.left && e.clientX < vp.right && e.clientY > vp.top && e.clientY < vp.bottom) onDrop(s.b, e.clientX, e.clientY);
      } else if (!cancel && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 12) onTap(s.b);
    };
    window.addEventListener('pointerup', (e) => end(e, false));
    window.addEventListener('pointercancel', (e) => end(e, true));
  }

  /* ---------- top bar ---------- */
  function bindTop() {
    $('#zones').innerHTML = Object.entries(ZONES).map(([k, z]) => `<button class="zone-btn" data-zone="${k}" title="${z.label}"><span>${z.icon}</span><small>${z.label}</small></button>`).join('');
    $('#zones').addEventListener('click', (e) => {
      const b = e.target.closest('.zone-btn'); if (!b) return;
      Sound.play('tap'); Game.scrollToX(ZONES[b.dataset.zone].cx);
    });
    $('#btn-music').addEventListener('click', () => { Sound.setMusic(!Sound.musicOn); syncToggles(); });
    $('#btn-voice').addEventListener('click', () => { Sound.setVoice(!Sound.voiceOn); syncToggles(); if (Sound.voiceOn) Sound.speak('Hello!'); });
    $('#btn-speed').addEventListener('click', () => {
      const order = ['slow', 'normal', 'fast'];
      Game.mode = order[(order.indexOf(Game.mode) + 1) % 3];
      syncToggles(); toast(`Hunger speed: ${Game.HUNGER[Game.mode].label} ${Game.HUNGER[Game.mode].icon}`);
    });
    $('#btn-book').addEventListener('click', () => { document.body.classList.toggle('panel-open'); });
    $('#panel-close').addEventListener('click', () => document.body.classList.remove('panel-open'));
    $('#arrow-left').addEventListener('click', () => { const v = $('#viewport'); v.scrollBy({ left: -v.clientWidth * 0.6, behavior: 'smooth' }); });
    $('#arrow-right').addEventListener('click', () => { const v = $('#viewport'); v.scrollBy({ left: v.clientWidth * 0.6, behavior: 'smooth' }); });
    $('#sun').addEventListener('click', (e) => { Sound.play('giggle'); const s = e.currentTarget; s.classList.remove('spin'); void s.offsetWidth; s.classList.add('spin'); });
    panelEl.addEventListener('click', onPanelClick);
    syncToggles();
  }
  function syncToggles() {
    $('#btn-music').classList.toggle('off', !Sound.musicOn);
    $('#btn-voice').classList.toggle('off', !Sound.voiceOn);
    const h = Game.HUNGER[Game.mode];
    $('#btn-speed').innerHTML = `<span>${h.icon}</span><small>Hunger: ${h.label}</small>`;
  }
  function openPanel() { if (window.innerWidth < 900) document.body.classList.add('panel-open'); }

  /* ---------- info panel ---------- */
  function renderPanel(d) {
    panelFor = d; panelStage = d && d.stage;
    if (!d) {
      panelEl.innerHTML = `<div class="welcome">
        <div class="welcome-art">${Art.dino(SPECIES_BY_ID.para)}</div>
        <h2>Dino Book 📖</h2>
        <p class="lead">Tap a dinosaur to meet it!</p>
        <ul class="how">
          <li><b>🥚</b> Tap a dino at the bottom to add an egg</li>
          <li><b>👆</b> Tap a dino to hear it roar</li>
          <li><b>✋</b> Drag dinos to the slide, swings, pool or trampoline</li>
          <li><b>🍖</b> Feed them, or they get hungry and sad</li>
          <li><b>🌳</b> Tap the tree, pool, clouds and volcano!</li>
        </ul></div>`;
      return;
    }
    const sp = d.sp, st = STAGES[d.stage];
    const art = d.stage === 'egg' ? Art.egg(sp) : d.stage === 'dead' ? Art.bones() : Art.dino(sp);
    const steps = ['egg', 'baby', 'kid', 'adult'];
    const si = steps.indexOf(d.stage);
    let status = '';
    if (d.stage === 'dead') status = `<div class="status sad-box">😢 Oh no! ${d.name} was too hungry and became a fossil.<br><button class="big-btn" data-act="revive">🥚 Get a new egg</button><br><small>Remember: hungry dinos need food!</small></div>`;
    else if (d.stage === 'egg') status = `<div class="status">🥚 This egg is about to hatch! <button class="big-btn" data-act="hatch">👆 Help it hatch</button></div>`;
    panelEl.innerHTML = `
      <div class="p-hero" style="--c:${sp.colors[0]};--c2:${sp.colors[1]}"><div class="p-art ${d.stage}">${art}</div></div>
      <div class="p-title"><div><h2>${d.name}</h2><div class="p-species">the ${sp.name}</div></div>
        <button class="round-btn" data-act="say" aria-label="Hear about me">🔊</button></div>
      <div class="badges"><span>${sp.move === 'fly' ? '🪽 Flyer' : '🦶 Walker'}</span><span>${FOODS[sp.diet[0]].emoji} ${sp.dietLabel}</span><span>${st.icon} ${st.label}</span></div>
      ${status}
      ${d.alive && d.stage !== 'egg' ? `
      <div class="meters">
        <div class="meter"><span class="m-ico">🍽️</span><div class="bar"><i id="m-hunger"></i></div><span class="m-txt" id="m-hunger-txt"></span></div>
        <div class="meter"><span class="m-ico">😊</span><div class="bar happy"><i id="m-happy"></i></div><span class="m-txt" id="m-happy-txt"></span></div>
        <div class="growth">${steps.map((s, i) => `<span class="${i <= si ? 'on' : ''}">${STAGES[s].icon}</span>`).join('<b>›</b>')}</div>
      </div>
      <div class="feed"><div class="feed-title">Feed ${d.name}:</div>
        ${Object.entries(FOODS).map(([k, f]) => `<button class="feed-btn ${d.likes(k) ? 'yes' : ''}" data-feed="${k}"><span>${f.emoji}</span><small>${f.name}</small></button>`).join('')}
      </div>` : ''}
      <div class="facts">
        <div class="fact"><b>🤔 What am I?</b><p>${sp.what}</p></div>
        <div class="fact"><b>🏃 What do I do?</b><p>${sp.does}</p></div>
        <div class="fact"><b>🍽️ What do I eat?</b><p>${sp.eats}</p></div>
        <div class="fact"><b>📏 How big am I?</b><p>${sp.size}</p></div>
        <div class="fact star"><b>⭐ Fun fact</b><p>${sp.fact}</p></div>
      </div>`;
    tick(true);
  }

  function onPanelClick(e) {
    const d = panelFor; if (!d) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.feed) { Game.feed(d, b.dataset.feed); bounce(b); return; }
    switch (b.dataset.act) {
      case 'say': Sound.speak(`Hi! I'm ${d.name}, the ${d.sp.say}. ${d.sp.what} ${d.sp.eats}`); break;
      case 'revive': d.reviveAsEgg(); break;
      case 'hatch': d.tapped(); break;
    }
  }

  function tick(force) {
    const d = panelFor;
    if (!d) return;
    if (d.stage !== panelStage) return renderPanel(d);
    if (!force && (tick.n = (tick.n || 0) + 1) % 6) return;
    const h = document.getElementById('m-hunger');
    if (!h) return;
    h.style.width = d.hunger + '%';
    h.className = d.hunger < 20 ? 'low' : d.hunger < 45 ? 'mid' : '';
    document.getElementById('m-hunger-txt').textContent = d.hunger <= 0 ? 'Starving!' : d.hunger < 35 ? 'Hungry!' : d.hunger > 90 ? 'Full' : 'OK';
    document.getElementById('m-happy').style.width = d.happy + '%';
    document.getElementById('m-happy-txt').textContent = d.happy > 70 ? 'Happy' : d.happy > 35 ? 'OK' : 'Sad';
  }

  function updateCount() { if (countEl) countEl.textContent = `${Game.dinos.filter((d) => d.alive).length}/${Game.MAX}`; }

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  /* ---------- save & restore (this browser only) ---------- */
  function save() {
    try {
      const data = {
        mode: Game.mode, music: Sound.musicOn, voice: Sound.voiceOn,
        dinos: Game.dinos.map((d) => ({ sp: d.sp.id, stage: d.stage, meals: d.meals, hunger: Math.round(d.hunger), name: d.name, x: Math.round(d.x) })),
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (_) { /* storage not available */ }
  }
  function restore() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (_) { return false; }
    if (!data || !Array.isArray(data.dinos) || !data.dinos.length) return false;
    if (data.mode && Game.HUNGER[data.mode]) Game.mode = data.mode;
    if (data.voice === false) Sound.setVoice(false);
    if (data.music === false) Sound.setMusic(false);
    data.dinos.slice(0, Game.MAX + 4).forEach((s) => {
      const sp = SPECIES_BY_ID[s.sp]; if (!sp || !STAGES[s.stage]) return;
      const fly = sp.move === 'fly' && s.stage !== 'egg' && s.stage !== 'dead';
      const x = clamp(s.x || 400, 80, WORLD.W - 80);
      Game.addDino(sp, x, fly ? rand(WORLD.SKY_TOP, WORLD.SKY_BOTTOM) : landY(x, rand(605, 650)), s.stage, { name: s.name, meals: s.meals, hunger: Math.max(45, s.hunger || 0) });
    });
    syncToggles();
    toast('Welcome back! 🦕');
    return true;
  }
  function reset() { try { localStorage.removeItem(SAVE_KEY); } catch (_) {} location.reload(); }

  return { init, renderPanel, openPanel, tick, toast, updateCount, restore, reset, save };
})();
