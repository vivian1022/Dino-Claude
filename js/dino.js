/* Dino Land — a single dinosaur: lifecycle, needs, movement and play activities */
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

const STAGES = {
  egg: { scale: 0.5, label: 'Egg', icon: '🥚' },
  baby: { scale: 0.55, label: 'Baby', icon: '🐣', next: 'kid', meals: 2, speed: 0.75 },
  kid: { scale: 0.78, label: 'Kid', icon: '🦖', next: 'adult', meals: 5, speed: 0.9 },
  adult: { scale: 1, label: 'Grown-up', icon: '🦕', speed: 1 },
  dead: { scale: 0.9, label: 'Fossil', icon: '🦴' },
};
const BASE_W = 160;

// a simple timeline of phases for activities
function timeline(phases, onCancel) {
  let i = 0, t = 0, started = false;
  return {
    update(d, dt) {
      if (!started) { started = true; phases[0].enter && phases[0].enter(d); }
      t += dt;
      const ph = phases[i], p = Math.min(1, t / ph.dur);
      ph.tick && ph.tick(d, p, dt, t);
      if (p >= 1) {
        ph.exit && ph.exit(d);
        i++; t = 0;
        if (i >= phases.length) return true;
        phases[i].enter && phases[i].enter(d);
      }
      return false;
    },
    cancel(d) { onCancel && onCancel(d); },
  };
}
const hop = (d, x0, y0, x1, y1, h, p) => { d.x = lerp(x0, x1, p); d.y = lerp(y0, y1, p) - h * 4 * p * (1 - p); };

function landY(x, y) {
  if (x > POOL.x1 - 45 && x < POOL.x2 + 45) return clamp(y, WORLD.GROUND_TOP - 6, POOL.rim - 6);
  return clamp(y, WORLD.GROUND_TOP, WORLD.GROUND_BOTTOM);
}

let DINO_UID = 1;
class Dino {
  constructor(sp, x, y, stage = 'egg', opts = {}) {
    this.id = DINO_UID++;
    this.sp = sp;
    this.name = opts.name || Game.petName(sp);
    this.x = x; this.y = y; this.dir = Math.random() < 0.5 ? 1 : -1;
    this.rot = 0; this.t = rand(0, 10);
    this.hunger = opts.hunger ?? 85; this.happy = 75;
    this.meals = opts.meals ?? 0;
    this.state = 'idle'; this.stateT = rand(0.5, 2);
    this.starveT = 0; this.eggT = 0; this.hatchAt = rand(2.6, 4.2);
    this.layCooldown = rand(50, 90);
    this.path = []; this.onArrive = null; this.act = null;
    this.res = new Set(); this.inPool = false; this.elevated = false; this.vy = 0;
    this.emoteT = 0; this.warned = 0;
    this.fly = sp.move === 'fly';
    this.buildEl();
    this.setStage(stage, true);
  }

  /* ---------- DOM ---------- */
  buildEl() {
    const el = document.createElement('div');
    el.className = 'dino';
    el.dataset.id = this.id;
    el.innerHTML = `<div class="d-shadow"></div><div class="d-body"><div class="d-flip"><div class="d-anim"></div></div></div>
      <div class="d-bubble"></div><div class="d-label">${this.sp.name}</div>`;
    this.el = el;
    this.bodyEl = el.querySelector('.d-body');
    this.flipEl = el.querySelector('.d-flip');
    this.artEl = el.querySelector('.d-anim');
    this.bubbleEl = el.querySelector('.d-bubble');
    this.shadowEl = el.querySelector('.d-shadow');
    document.getElementById('dinos').appendChild(el);
  }

  setStage(stage, silent) {
    this.stage = stage;
    const st = STAGES[stage];
    if (stage === 'egg') { this.w = 58; this.h = 70; this.artEl.innerHTML = Art.egg(this.sp); }
    else if (stage === 'dead') { this.w = BASE_W * this.sp.scale * st.scale; this.h = this.w * 0.8; this.artEl.innerHTML = Art.bones(); }
    else { this.w = BASE_W * this.sp.scale * st.scale; this.h = this.w * 0.8; this.artEl.innerHTML = Art.dino(this.sp); }
    this.el.style.width = this.w + 'px';
    this.el.style.height = this.h + 'px';
    this.el.classList.toggle('egg', stage === 'egg');
    this.el.classList.toggle('dead', stage === 'dead');
    this.el.classList.toggle('flyer', this.fly && stage !== 'egg' && stage !== 'dead');
    if (!silent) Game.refreshPanel(this);
  }

  get alive() { return this.stage !== 'dead'; }
  get starving() { return this.alive && this.stage !== 'egg' && this.hunger <= 0; }
  likes(food) { return this.sp.diet.includes(food); }

  /* ---------- lifecycle ---------- */
  hatch() {
    this.setStage('baby');
    this.hunger = 80;
    Sound.play('hatch');
    setTimeout(() => Sound.dinoVoice(this.sp, true), 450);
    Game.burst(this.x, this.y - 30, ['✨', '⭐', '🎉'], 7);
    Game.announce(`A baby ${this.sp.name}!`, 0, `A baby ${this.sp.say}!`);
    this.setIdle(0.6);
    if (this.fly) this.goTo(this.x + rand(-150, 150), rand(WORLD.SKY_TOP + 60, WORLD.SKY_BOTTOM));
  }

  addMeal(amount) {
    this.hunger = clamp(this.hunger + amount, 0, 100);
    this.happy = clamp(this.happy + 12, 0, 100);
    this.meals++;
    this.starveT = 0; this.warned = 0;
    const st = STAGES[this.stage];
    if (st.next && this.meals >= st.meals) {
      setTimeout(() => {
        if (!this.alive) return;
        this.setStage(st.next);
        Sound.play('grow');
        Game.burst(this.x, this.y - this.h / 2, ['🌟', '✨', '💚'], 8);
        if (Game.isSelected(this)) Game.announce(`Wow! ${this.name} grew bigger!`);
        this.el.classList.add('grow-pop');
        setTimeout(() => this.el.classList.remove('grow-pop'), 700);
      }, 900);
    }
    Game.refreshPanel(this);
  }

  die() {
    if (!this.alive) return;
    this.cancelAct();
    if (this.fly && this.y < WORLD.GROUND_TOP - 20) { this.state = 'fall'; this.vy = 0; this.dieOnLand = true; this.fallTo = landY(this.x, rand(600, 640)); return; }
    this.setStage('dead');
    this.state = 'dead'; this.rot = 0;
    Sound.play('sad');
    Game.burst(this.x, this.y - 40, ['⭐'], 1, 'fx-rise');
    Game.announce(`Oh no! ${this.name} was too hungry. Tap the bones for a new egg.`);
    Game.refreshPanel(this);
  }

  reviveAsEgg() {
    Sound.play('magic');
    Game.burst(this.x, this.y - 30, ['✨', '🌈', '⭐'], 8);
    this.meals = 0; this.hunger = 85; this.starveT = 0; this.eggT = 0; this.warned = 0;
    this.y = landY(this.x, this.y);
    this.setStage('egg');
    this.state = 'idle';
    Game.announce('A new egg! Keep your dinos fed!');
  }

  /* ---------- emotes & feeding ---------- */
  emote(content, secs = 1.6) { this.bubbleEl.textContent = content; this.emoteT = secs; }

  tapped() {
    if (this.stage === 'dead') return this.reviveAsEgg();
    if (this.stage === 'egg') { this.eggT = Math.max(this.eggT, this.hatchAt - 0.6); Sound.play('pop'); return; }
    Sound.dinoVoice(this.sp, this.stage === 'baby');
    this.happy = clamp(this.happy + 6, 0, 100);
    this.emote(this.starving ? '😢' : pick(['❤️', '😄', '💕', '🎵']));
    Game.burst(this.x, this.y - this.h * 0.8, ['❤️', '💛', '💜'], 3);
    this.el.classList.remove('jump'); void this.el.offsetWidth; this.el.classList.add('jump');
  }

  eatNow(food) {
    if (!this.alive || this.stage === 'egg') return false;
    if (!this.likes(food)) { this.yuck(food); return false; }
    if (this.hunger > 96) { this.emote('😋'); Sound.play('tap'); Game.announce(`${this.name} is full!`); return false; }
    this.cancelAct(true);
    this.state = 'eat'; this.stateT = 1.3;
    this.mealValue = 40;
    this.emote(FOODS[food].emoji, 1.3);
    Sound.play('munch');
    return true;
  }

  yuck(food) {
    Sound.play('yuck');
    this.emote('🤢');
    this.el.classList.remove('shake'); void this.el.offsetWidth; this.el.classList.add('shake');
    const likes = this.sp.diet.map((f) => FOODS[f].word).join(' and ');
    Game.announce(`Yuck! ${this.sp.name} doesn't eat ${FOODS[food].word}. I like ${likes}!`, 0, `Yuck! ${this.sp.say} doesn't eat ${FOODS[food].word}. I like ${likes}!`);
  }

  /* ---------- movement ---------- */
  goTo(x, y, cb) {
    x = clamp(x, 60, WORLD.W - 60);
    const ground = !this.fly || y > WORLD.GROUND_TOP - 30;
    if (ground) y = landY(x, y); else y = clamp(y, WORLD.SKY_TOP, WORLD.GROUND_TOP);
    this.path = [];
    // walk around the pool instead of through it
    if (!this.fly && !this.inPool) {
      const crossL = Math.min(this.x, x) < POOL.x1 + 20 && Math.max(this.x, x) > POOL.x1 - 20;
      const crossR = Math.min(this.x, x) < POOL.x2 + 20 && Math.max(this.x, x) > POOL.x2 - 20;
      if ((crossL || crossR) && (this.y > POOL.rim - 6 || y > POOL.rim - 6)) {
        const goingRight = x > this.x;
        const a = { x: goingRight ? POOL.x1 - 50 : POOL.x2 + 50, y: POOL.rim - 10 };
        const b = { x: goingRight ? POOL.x2 + 50 : POOL.x1 - 50, y: POOL.rim - 10 };
        if (crossL && crossR) this.path.push(a, b);
        else this.path.push(crossL === goingRight ? a : b);
      }
    }
    this.path.push({ x, y });
    this.onArrive = cb || null;
    this.state = 'walk';
  }

  speed() {
    const st = STAGES[this.stage];
    let s = this.sp.speed * (st.speed || 1);
    if (this.starving) s *= 0.35; else if (this.hunger < 25) s *= 0.7;
    return s;
  }

  stepWalk(dt) {
    const tgt = this.path[0];
    if (!tgt) return this.arrive();
    const dx = tgt.x - this.x, dy = tgt.y - this.y, dist = Math.hypot(dx, dy);
    const step = this.speed() * dt;
    if (Math.abs(dx) > 3) this.dir = dx > 0 ? 1 : -1;
    if (dist <= step) { this.x = tgt.x; this.y = tgt.y; this.path.shift(); if (!this.path.length) this.arrive(); }
    else { this.x += (dx / dist) * step; this.y += (dy / dist) * step; }
  }

  arrive() {
    const cb = this.onArrive; this.onArrive = null;
    if (cb) cb(); else this.setIdle(rand(1, 3));
  }

  /* ---------- state helpers ---------- */
  setIdle(t = rand(1, 3)) {
    this.release();
    this.act = null; this.state = 'idle'; this.stateT = t;
    this.rot = 0; this.elevated = false; this.inPool = false;
    this.el.classList.remove('perched', 'swim', 'climb');
  }
  release() { for (const k of this.res) Game.release(k, this); this.res.clear(); }
  cancelAct(keepPos) {
    if (this.act) this.act.cancel(this);
    if (this.food) { this.food.claimed = null; this.food = null; }
    this.path = []; this.onArrive = null;
    this.setIdle(0.5);
    if (!keepPos && !this.fly) this.y = landY(this.x, this.y);
  }

  /* ---------- decisions ---------- */
  decide() {
    if (this.hunger < 50) {
      const f = Game.findFood(this);
      if (f) return this.goEat(f);
    }
    if (this.starving) {
      if (Math.random() < 0.5) return this.setIdle(rand(2, 4));
      return this.goTo(this.x + rand(-120, 120), this.y + rand(-20, 20));
    }
    if (this.stage === 'adult' && this.hunger > 55 && this.happy > 45 && this.layCooldown <= 0 && Game.canAdd() && Math.random() < 0.25) {
      this.layCooldown = rand(90, 160);
      return this.goAct('lay');
    }
    if (Math.random() < 0.55) {
      const acts = ['slide', 'swing', 'pool', 'wslide', 'tramp'];
      if (this.sp.diet.includes('leaf') && this.hunger < 85) acts.push('tree', 'tree');
      const near = acts.sort((a, b) => Math.abs(this.actX(a) - this.x) - Math.abs(this.actX(b) - this.x));
      const choice = Math.random() < 0.6 ? near[0] : pick(acts);
      if (this.goAct(choice)) return;
    }
    if (this.fly && Math.random() < 0.8) return this.goTo(this.x + rand(-600, 600), rand(WORLD.SKY_TOP, WORLD.SKY_BOTTOM));
    this.goTo(this.x + rand(-450, 450), rand(WORLD.GROUND_TOP, WORLD.GROUND_BOTTOM));
  }

  actX(a) {
    return { slide: ZONES.slide.ladderX, swing: ZONES.swings.cx, pool: (POOL.x1 + POOL.x2) / 2, wslide: ZONES.water.towerX, tramp: ZONES.tramp.cx, tree: ZONES.tree.cx, lay: ZONES.nest.cx }[a];
  }

  goEat(food) {
    food.claimed = this.id; this.food = food;
    const side = this.x < food.x ? -1 : 1;
    this.goTo(food.x + side * this.w * 0.35, food.y, () => {
      if (!Game.foodExists(food)) { this.food = null; return this.setIdle(0.5); }
      this.dir = food.x > this.x ? 1 : -1;
      Game.removeFood(food); this.food = null;
      this.state = 'eat'; this.stateT = 1.3; this.mealValue = 40;
      this.emote(FOODS[food.type].emoji, 1.3);
      Sound.play('munch');
    });
  }

  goAct(name) {
    const Z = ZONES;
    switch (name) {
      case 'slide':
        if (!Game.reserve('slide', this)) return false;
        this.goTo(Z.slide.ladderX - 2, 614, () => this.beginAct('slide')); return true;
      case 'swing': {
        const i = [0, 1].find((k) => Game.reserve('swing' + k, this));
        if (i === undefined) return false;
        this.swingIdx = i;
        this.goTo(Z.swings.pivots[i] - 40, 612, () => this.beginAct('swing')); return true;
      }
      case 'wslide':
        if (!Game.reserve('wslide', this)) return false;
        this.goTo(Z.water.towerX - 2, 614, () => this.beginAct('wslide')); return true;
      case 'tramp':
        if (!Game.reserve('tramp', this)) return false;
        this.goTo(Z.tramp.cx - 120, 616, () => this.beginAct('tramp')); return true;
      case 'pool': {
        if (Game.poolCount() >= 6) return false;
        this.res.add('pool');
        if (this.fly) { this.goTo(rand(POOL.x1 + 80, POOL.x2 - 80), rand(260, 360), () => this.beginAct('dive')); return true; }
        const left = this.x < (POOL.x1 + POOL.x2) / 2;
        this.goTo(left ? POOL.x1 - 40 : POOL.x2 + 40, POOL.rim - 8, () => this.beginAct('pool')); return true;
      }
      case 'tree':
        this.goTo(Z.tree.cx + (this.x < Z.tree.cx ? -75 : 75), 606, () => this.beginAct('tree')); return true;
      case 'lay':
        this.goTo(Z.nest.cx + rand(-70, 70), 640, () => this.beginAct('lay')); return true;
    }
    return false;
  }

  beginAct(name) {
    this.state = 'act';
    this.act = Activities[name](this);
  }

  /* ---------- per-frame ---------- */
  update(dt) {
    this.t += dt;
    if (this.emoteT > 0) { this.emoteT -= dt; if (this.emoteT <= 0) this.bubbleEl.textContent = ''; }

    if (this.state === 'drag') return this.render();
    if (this.state === 'fall') {
      this.vy += 1500 * dt; this.y += this.vy * dt;
      if (this.y >= this.fallTo) {
        this.y = this.fallTo; this.vy = 0;
        if (this.dieOnLand) { this.dieOnLand = false; this.state = 'idle'; this.die(); }
        else { this.state = 'idle'; this.stateT = 0.6; this.el.classList.remove('jump'); void this.el.offsetWidth; this.el.classList.add('jump'); }
      }
      return this.render();
    }
    if (this.stage === 'dead') return this.render();
    if (this.stage === 'egg') {
      this.eggT += dt;
      this.el.classList.toggle('hatching', this.eggT > this.hatchAt - 1.2);
      if (this.eggT >= this.hatchAt) this.hatch();
      return this.render();
    }

    // needs
    const hs = Game.hungerSpeed();
    this.hunger -= hs.rate * (this.stage === 'baby' ? 0.85 : 1) * dt;
    this.happy = clamp(this.happy - (this.hunger < 30 ? 1.2 : 0.25) * dt, 0, 100);
    this.layCooldown -= dt;
    if (this.hunger <= 0) {
      this.hunger = 0; this.starveT += dt;
      if (this.warned < 2) { this.warned = 2; Sound.play('sad'); Game.announce(`${this.name} the ${this.sp.name} is very hungry! Please feed me!`, 0, `${this.name} the ${this.sp.say} is very hungry! Please feed me!`); }
      if (this.starveT > hs.starve) { this.die(); return this.render(); }
    } else if (this.hunger < 30 && this.warned < 1) {
      this.warned = 1; Sound.play('rumble');
    }

    switch (this.state) {
      case 'idle':
        this.stateT -= dt;
        if (this.fly && this.y < WORLD.GROUND_TOP - 30) this.y += Math.sin(this.t * 2) * 0.3;
        if (this.stateT <= 0) this.decide();
        break;
      case 'walk': this.stepWalk(dt); break;
      case 'act': if (this.act && this.act.update(this, dt)) this.setIdle(rand(0.5, 1.5)); break;
      case 'eat':
        this.stateT -= dt;
        if (this.stateT <= 0) {
          this.addMeal(this.mealValue || 40);
          Game.burst(this.x + this.dir * this.w * 0.3, this.y - this.h * 0.6, ['✨', '💛'], 4);
          Sound.play('happy');
          this.emote('😋', 1.2);
          this.setIdle(rand(0.8, 1.6));
        }
        break;
    }
    this.render();
  }

  render() {
    const el = this.el, st = this.state;
    const moving = st === 'walk' || (st === 'act' && this.el.classList.contains('climb'));
    const flying = this.fly && this.alive && this.stage !== 'egg';
    const inAir = flying && this.y < WORLD.GROUND_TOP - 30 && st !== 'act';
    el.classList.toggle('walk', moving && !inAir);
    el.classList.toggle('eat', st === 'eat' || !!this.munching);
    el.classList.toggle('sad', this.starving);
    el.classList.toggle('hungry', this.alive && this.stage !== 'egg' && this.hunger < 35);
    el.classList.toggle('in-air', inAir);
    el.classList.toggle('dragging', st === 'drag');

    // hunger bubble when no emote is showing
    if (this.emoteT <= 0) {
      const want = this.alive && this.stage !== 'egg' && this.hunger < 35 && st !== 'eat' ? FOODS[this.sp.diet[0]].emoji : '';
      if (this.bubbleEl.textContent !== want) this.bubbleEl.textContent = want;
    }
    el.classList.toggle('bubble-on', this.bubbleEl.textContent !== '');

    const bob = inAir ? Math.sin(this.t * 3) * 6 : 0;
    const left = this.x - this.w / 2, top = this.y - this.h * 0.95 + bob;
    el.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
    this.flipEl.style.transform = `scaleX(${this.dir})`;
    this.bodyEl.style.transform = this.rot ? `rotate(${this.rot.toFixed(1)}deg)` : '';

    let z = Math.round(this.y);
    if (this.inPool) z = 650;
    else if (st === 'drag') z = 3000;
    else if (inAir || this.y < WORLD.GROUND_TOP - 30) z = 900 + Math.round(this.y / 10);
    else if (this.elevated) z = 700;
    el.style.zIndex = z;
    // shadow sits on the ground under flyers
    const gy = inAir ? (this.shadowY || (this.shadowY = rand(600, 650))) : this.y;
    this.shadowEl.style.transform = `translate(-50%, ${(gy - this.y - bob + 2).toFixed(1)}px) scale(${inAir ? 0.55 : 1})`;
    this.shadowEl.style.opacity = this.inPool || this.elevated ? 0 : inAir ? 0.25 : 0.35;
  }
}
