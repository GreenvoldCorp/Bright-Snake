/* ===== Integrasjon: kobler motor, grafikk, publikum, lyd og UI ===== */
(function () {
  const B = window.BS, C = B.CFG, U = B.U, UI = B.UI, A = B.Audio, FX = B.FX;
  let canvas, g, pg, game, time = 0, acc = 0, lastAlpha = 1, last = 0, started = false;
  let countShown = 3, phase = 'loading';                 // loading | menu | countdown | playing | paused | over
  let countT = 0, goT = 0, overTimer = null, highAtStart = 0, deadT = 0, bumpDir = null, lastHeadPx = { x: 0, y: 0 };
  const head = { mood: 'normal', moodT: 0, afterEat: 'normal' };
  const app = B.app = { get game() { return game; }, get phase() { return phase; }, head, FX };

  function setMood(m) { head.mood = m; head.moodT = 0; }
  function cellPx(c) { return B.Arena.cellCenter(c.x, c.y); }

  function bindGame() {
    game.high = U.load(C.STORAGE.high, 0);
    game.on('good', (d) => {
      const p = cellPx(d); FX.collect(p.x, p.y, d.item.kind, d.streak); FX.popup(p.x, p.y - 22, '+' + d.points, '#ffe28a', 30);
      if (d.streak >= 3) FX.popup(p.x, p.y - 56, 'KOMBO ×' + d.streak, '#35ef83', 20);
      head.afterEat = 'happy'; setMood('eating'); B.Crowd.cheer(Math.min(1, d.streak / 5)); A.sfx('good', d.streak); if (d.streak % 3 === 0) A.sfx('cheer');
      FX.flash('#ffc94a', .06, .25);
    });
    game.on('bad', (d) => {
      const p = cellPx(d); FX.penalty(p.x, p.y); FX.popup(p.x, p.y - 24, d.penalty ? '−' + d.penalty : 'FEIL!', '#ff8aa0', 28);
      FX.popup(p.x, p.y - 54, 'FEIL ' + d.mistakes + '/' + C.MAX_MISTAKES, '#ff456b', 18);
      head.afterEat = 'normal'; setMood('surprised'); B.Crowd.boo(); A.sfx('bad');
    });
    game.on('spawn', (it) => { it.sp = time; const p = cellPx(it); FX.spawnPoof(p.x, p.y, it.good); });
    game.on('expire', (it) => { const p = cellPx(it); FX.spawnPoof(p.x, p.y, false); });
    game.on('highscore', (h) => U.save(C.STORAGE.high, h));
    game.on('over', (d) => {
      phase = 'over'; deadT = 0; setMood('dead'); const h = game.snake[0], p = cellPx(h); lastHeadPx = p;
      bumpDir = d.reason === 'wall' ? { ...game.dir } : null;
      FX.death(p.x, p.y); B.Crowd.gasp(); A.sfx('over'); A.sfx('gasp');
      const record = game.score > 0 && game.score >= game.high && game.score > highAtStart;
      clearTimeout(overTimer); overTimer = setTimeout(() => { if (phase === 'over') UI.over(game, record); }, 1150);
    });
  }

  /* ---------- spillflyt ---------- */
  function newRound() {
    clearTimeout(overTimer); FX.reset(); game.reset(); game.high = Math.max(game.high, U.load(C.STORAGE.high, 0)); highAtStart = game.high;
    acc = 0; lastAlpha = 1; deadT = 0; setMood('normal'); UI.lastScore = -1; UI.hud(game);
  }
  function begin() {            // «Spill nå» / restart → nedtelling → spill
    if (phase === 'loading') return;
    if (phase === 'over' || phase === 'paused' || phase === 'countdown' || phase === 'playing' || game.state !== 'ready') newRound();
    else { highAtStart = game.high; }
    UI.hideAll(); phase = 'countdown'; countT = 0; countShown = 3; UI.countdown('3'); A.sfx('count'); A.sfx('start');
    if (A.wantMusic && !A.playing) A.play(); else A.ensureContext();
    UI.el.pauseBtn.focus && UI.el.pauseBtn.blur();
  }
  function pauseToggle() {
    if (phase === 'playing') { game.pause(); phase = 'paused'; UI.show('pause'); A.sfx('pause'); }
    else if (phase === 'paused') { game.resume(); phase = 'playing'; UI.hideAll(); A.sfx('pause'); }
  }
  UI.handlers = { start: begin, restart: begin, resume: pauseToggle, pause: pauseToggle };

  const KEYMAP = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.target && e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    if (phase === 'loading') return;
    if (KEYMAP[k]) { if (phase === 'playing' || phase === 'countdown') game.setDirection(KEYMAP[k]); return; }
    if (e.repeat) return;
    if (k === 'p' || k === 'escape') { pauseToggle(); return; }
    if (k === 'r') { begin(); return; }
    if (k === ' ' || k === 'enter') { if (phase === 'menu' || phase === 'over') begin(); else if (phase === 'paused') pauseToggle(); }
    if (k === 'm') A.toggle();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && phase === 'playing') pauseToggle(); });

  /* ---------- tegning ---------- */
  function snakePoints(alpha) {
    const pts = [], s = game.snake, pv = game.prev;
    for (let i = 0; i < s.length; i++) {
      const cur = cellPx(s[i]), pr = pv[i] ? cellPx(pv[i]) : cur;
      pts.push({ x: U.lerp(pr.x, cur.x, alpha), y: U.lerp(pr.y, cur.y, alpha) });
    }
    return pts;
  }
  function render(dt) {
    const q = UI.q; g.setTransform(q, 0, 0, q, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const L = A.levels, sh = FX.shakeOffset();
    g.save(); g.translate(sh.x, sh.y);
    B.Arena.drawBack(g, L, time, dt);
    g.save(); g.beginPath(); g.rect(0, 0, C.W, C.H); g.rect(B.Arena.FIELD.x - 12, B.Arena.FIELD.y - 12, B.Arena.FIELD.w + 24, B.Arena.FIELD.h + 24); g.clip('evenodd');
    B.Crowd.draw(g, L, time); g.restore();
    B.Arena.drawField(g, L, time, game.mistakes === C.MAX_MISTAKES - 1 && phase === 'playing' ? 'danger' : '');
    // gjenstander
    for (const it of game.items) {
      if (it.sp === undefined) it.sp = time; const p = cellPx(it), pop = U.clamp((time - it.sp) / .35, 0, 1);
      const remain = it.good ? 99 : it.ttl - (game.timeInGame - it.born);
      B.Items.draw(g, it, p.x, p.y, time, { size: C.CELL, pop, blink: !it.good && remain < 3 });
    }
    // slange
    const alpha = phase === 'playing' ? lastAlpha : (phase === 'paused' ? lastAlpha : 1);
    const pts = snakePoints(alpha); const travel = (game.stepCount + alpha) * C.CELL;
    const dead = phase === 'over' ? U.clamp(deadT / .8, 0, 1) : 0;
    let hp = { ...pts[0] };
    if (phase === 'over' && bumpDir) { const k = U.easeOutCubic(Math.min(1, deadT / .2)); hp.x += bumpDir.x * 9 * k; hp.y += bumpDir.y * 9 * k; pts[0] = hp; }
    if (dead > 0 && dead < 1) { const j = (1 - dead) * 2.2; for (let i = 0; i < pts.length; i++) { pts[i] = { x: pts[i].x + Math.sin(time * 40 + i) * j, y: pts[i].y + Math.cos(time * 37 + i * 1.3) * j }; } hp = pts[0]; }
    B.Bright.drawBody(g, pts, { t: time, bass: L.bass, dead, scroll: travel });
    const hs = { mood: head.mood, moodT: head.moodT, dir: game.dir, t: time, bass: L.bass };
    B.Bright.drawHead(g, hp.x, hp.y, hs);
    FX.draw(g);
    B.Arena.drawFieldFrame(g, L, time);
    g.restore();
    FX.drawFlash(g, C.W, C.H);
    // portrett i HUD
    const pc = UI.el.portrait, pq = pc.width / 66;
    pg.setTransform(1, 0, 0, 1, 0, 0); pg.clearRect(0, 0, pc.width, pc.height);
    const rg = pg.createRadialGradient(pc.width / 2, pc.height / 2, 6, pc.width / 2, pc.height / 2, pc.width / 2); rg.addColorStop(0, '#5a2fb5'); rg.addColorStop(1, '#1a0c40'); pg.fillStyle = rg; pg.fillRect(0, 0, pc.width, pc.height);
    pg.save(); pg.translate(pc.width / 2, pc.height / 2 + 4 * pq); pg.scale(pq, pq); B.Bright.drawHead(pg, 0, 0, { mood: head.mood, moodT: head.moodT, dir: { x: 0, y: 0 }, t: time, bass: L.bass }, 104); pg.restore();
  }

  /* ---------- hovedløkke ---------- */
  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, last ? (ts - last) / 1000 : .016); last = ts; time += dt;
    A.update(dt); B.Crowd.update(dt, A.levels); FX.update(dt);
    head.moodT += dt;
    if (head.mood === 'eating' && head.moodT > .5) setMood(head.afterEat);
    else if ((head.mood === 'happy' && head.moodT > .9) || (head.mood === 'surprised' && head.moodT > .9)) setMood('normal');
    if (phase === 'countdown') {
      countT += dt; const n = 3 - Math.floor(countT / .6);
      if (countT >= 1.8) { UI.countdown('GO!'); goT = .5; phase = 'playing'; game.start(); acc = 0; lastAlpha = 0; A.sfx('count', true); }
      else if (n !== countShown) { countShown = n; UI.countdown(String(n)); A.sfx('count'); }
    }
    if (goT > 0) { goT -= dt; if (goT <= 0) UI.countdown(null); }
    if (phase === 'playing') {
      acc += dt * 1000; game.tickTimers(dt); let n = 0;
      while (acc >= game.tickMs && game.state === 'playing' && n < 3) { acc -= game.tickMs; game.step(); n++; }
      lastAlpha = game.state === 'playing' ? U.clamp(acc / game.tickMs, 0, 1) : 1;
      if (n) UI.hud(game);
    }
    if (phase === 'over') { deadT += dt; UI.hud(game); }
    if (time - (frame.sync || 0) > .25) { frame.sync = time; UI.syncPlayer(); }
    render(dt);
  }

  /* ---------- oppstart ---------- */
  async function boot() {
    canvas = document.getElementById('game'); g = canvas.getContext('2d'); pg = document.getElementById('portrait').getContext('2d');
    A.init(); UI.init();
    UI.progress(.02, 'Laster ansikter og scene …');
    try {
      await B.Assets.load((f) => UI.progress(.05 + f * .9));
      B.Crowd.init(); B.Arena.init();
      game = new B.SnakeGame(C); bindGame(); newRound();
      phase = 'menu'; UI.show('start'); UI.progress(1); requestAnimationFrame(frame);
      document.body.dataset.ready = '1';
    } catch (err) {
      console.error(err); UI.el.loadMsg.textContent = 'Kunne ikke laste grafikk: ' + err.message + '. Sjekk at hele mappen er pakket ut.';
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
