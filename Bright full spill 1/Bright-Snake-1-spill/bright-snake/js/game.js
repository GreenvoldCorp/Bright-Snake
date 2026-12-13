/* ===== Snake-motor (ren logikk, ingen tegning, ingen DOM) =====
   Rutenett-basert og deterministisk: kollisjon skjer alltid på rutenivå,
   uavhengig av hvordan hodet/kroppen tegnes. */
(function () {
  window.BS = window.BS || {};
  const POSITIVE = ['syringe', 'pill', 'knife'];     // 💉 💊 🔪  – samles (grønn)
  const NEGATIVE = ['salad', 'book', 'water'];       // 🥗 📚 💧  – unngås (rød)
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

  class SnakeGame {
    constructor(cfg, rng) {
      this.cfg = cfg; this.rng = rng || Math.random; this.listeners = {};
      this.high = 0; this.reset();
    }
    on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); return this; }
    emit(ev, data) { (this.listeners[ev] || []).forEach(fn => fn(data)); }

    reset() {
      const c = this.cfg, cy = Math.floor(c.ROWS / 2);
      this.snake = []; for (let i = 0; i < 4; i++) this.snake.push({ x: 8 - i, y: cy });
      this.prev = this.snake.map(s => ({ ...s }));      // forrige posisjoner (til interpolasjon)
      this.dir = { ...DIRS.right }; this.queue = [];
      this.items = []; this.score = 0; this.mistakes = 0; this.tickMs = c.START_TICK;
      this.growth = 0; this.streak = 0; this.alive = true; this.state = 'ready';   // ready | playing | paused | over
      this.ate = 0; this.nextId = 1; this.stepCount = 0; this.timeInGame = 0; this.deathReason = '';
      this.ensureItems(true);
    }
    start() { if (this.state === 'over') this.reset(); this.state = 'playing'; this.emit('start'); }
    pause() { if (this.state === 'playing') { this.state = 'paused'; this.emit('pause'); } }
    resume() { if (this.state === 'paused') { this.state = 'playing'; this.emit('resume'); } }
    get head() { return this.snake[0]; }
    get speedFactor() { return this.cfg.START_TICK / this.tickMs; }

    /* Retningsinput: legges i en liten kø (maks 2) slik at raske svinger ikke går tapt.
       Direkte 180°-vending mot forrige (kø-)retning avvises. */
    setDirection(name) {
      const d = DIRS[name]; if (!d || this.state === 'over') return false;
      const ref = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
      if (d.x === ref.x && d.y === ref.y) return false;
      if (d.x === -ref.x && d.y === -ref.y) return false;
      if (this.queue.length >= 2) return false;
      this.queue.push({ ...d }); return true;
    }

    isFree(x, y, ignoreTail) {
      const n = ignoreTail ? this.snake.length - 1 : this.snake.length;
      for (let i = 0; i < n; i++) if (this.snake[i].x === x && this.snake[i].y === y) return false;
      return true;
    }
    itemAt(x, y) { return this.items.find(i => i.x === x && i.y === y); }

    /* Ett steg i spillet. Returnerer 'ok' | 'over'. */
    step() {
      if (this.state !== 'playing') return 'idle';
      const c = this.cfg;
      if (this.queue.length) this.dir = this.queue.shift();
      const nx = this.snake[0].x + this.dir.x, ny = this.snake[0].y + this.dir.y;
      this.prev = this.snake.map(s => ({ ...s }));
      // vegg
      if (nx < 0 || ny < 0 || nx >= c.COLS || ny >= c.ROWS) return this.die('wall', { x: nx, y: ny });
      const item = this.itemAt(nx, ny);
      const willGrow = this.growth > 0 || (item && item.good);
      // egen kropp (halen flytter seg bort i samme steg, så den regnes ikke med når slangen ikke vokser)
      if (!this.isFree(nx, ny, !willGrow)) return this.die('self', { x: nx, y: ny });
      this.snake.unshift({ x: nx, y: ny });
      this.stepCount++;
      let grew = false;
      if (item) {
        this.items.splice(this.items.indexOf(item), 1);
        if (item.good) {
          this.streak++; const bonus = Math.min(this.streak - 1, 5) * 10; const pts = c.POINTS + bonus;
          this.score += pts; this.growth += 1; this.tickMs = Math.max(c.MIN_TICK, this.tickMs - c.TICK_STEP); this.ate++;
          this.emit('good', { item, points: pts, streak: this.streak, x: nx, y: ny });
        } else {
          this.streak = 0; this.mistakes++; const lost = Math.min(this.score, c.PENALTY); this.score -= lost;
          this.emit('bad', { item, mistakes: this.mistakes, penalty: lost, x: nx, y: ny });
          if (this.mistakes >= c.MAX_MISTAKES) { this.snake.pop(); return this.die('mistakes', { x: nx, y: ny }); }
        }
      }
      if (this.growth > 0) { this.growth--; grew = true; } else this.snake.pop();
      if (!grew) { /* prev har samme lengde */ }
      if (this.score > this.high) { this.high = this.score; this.emit('highscore', this.high); }
      this.ensureItems(false);
      this.emit('step', { grew });
      return 'ok';
    }

    die(reason, at) {
      this.alive = false; this.state = 'over'; this.deathReason = reason; this.queue = [];
      this.emit('over', { reason, at, score: this.score, length: this.snake.length });
      return 'over';
    }

    /* Gjenstander: alltid minst 2 positive; negative øker langsomt med poeng. */
    ensureItems(initial) {
      const goodWanted = 3, badWanted = Math.min(4, 1 + Math.floor(this.score / 600));
      let good = this.items.filter(i => i.good).length, bad = this.items.filter(i => !i.good).length;
      while (good < goodWanted) { if (!this.spawn(true)) break; good++; }
      while (bad < badWanted && !initial) { if (!this.spawn(false)) break; bad++; }
      if (initial && bad < 1) this.spawn(false);
      if (!this.items.some(i => i.good)) this.spawn(true);     // garanti
    }
    spawn(good) {
      const c = this.cfg, free = [];
      const h = this.snake[0];
      for (let y = 0; y < c.ROWS; y++) for (let x = 0; x < c.COLS; x++) {
        if (this.snake.some(s => s.x === x && s.y === y)) continue;
        if (this.items.some(i => i.x === x && i.y === y)) continue;
        const d = Math.abs(x - h.x) + Math.abs(y - h.y);
        if (!good && d < 5) continue;      // negative dukker aldri opp rett foran nesa
        free.push({ x, y });
      }
      if (!free.length) return null;
      const p = free[Math.floor(this.rng() * free.length)];
      const pool = good ? POSITIVE : NEGATIVE;
      const it = { id: this.nextId++, x: p.x, y: p.y, good, kind: pool[Math.floor(this.rng() * pool.length)], born: this.timeInGame, ttl: good ? Infinity : 14 + this.rng() * 8 };
      this.items.push(it); this.emit('spawn', it); return it;
    }
    /* kalles med dt (sekunder) mens spillet går – negative gjenstander forsvinner etter en stund */
    tickTimers(dt) {
      if (this.state !== 'playing') return;
      this.timeInGame += dt;
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        if (!it.good && this.timeInGame - it.born > it.ttl) { this.items.splice(i, 1); this.emit('expire', it); this.ensureItems(false); }
      }
    }
  }
  SnakeGame.POSITIVE = POSITIVE; SnakeGame.NEGATIVE = NEGATIVE; SnakeGame.DIRS = DIRS;
  BS.SnakeGame = SnakeGame;
  if (typeof module !== 'undefined') module.exports = SnakeGame;
})();
