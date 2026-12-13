/* ===== Brukergrensesnitt (DOM) ===== */
(function () {
  const B = window.BS, U = B.U, $ = (id) => document.getElementById(id);
  const fmt = (s) => { if (!isFinite(s)) return '0:00'; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const NAMES = { syringe: 'Sprøyte', pill: 'Pille', knife: 'Kniv', salad: 'Salat', book: 'Bok', water: 'Vann' };

  const UI = {
    el: {}, handlers: {}, cur: null, lastScore: 0, lastMist: 0,
    init() {
      ['score', 'high', 'length', 'speed', 'speedBar', 'pips', 'portrait', 'stage', 'viewport', 'game', 'countdown', 'toast', 'playlist', 'trackTitle', 'trackArtist', 'progBar', 'prog', 'playBtn', 'playIcon', 'shuffleBtn', 'volume', 'listBtn', 'prevBtn', 'nextBtn',
        'pauseBtn', 'restartBtn', 'startBtn', 'resumeBtn', 'pauseRestartBtn', 'retryBtn', 'loadBar', 'loadMsg', 'legGood', 'legBad', 'overScore', 'overLength', 'overHigh', 'overReason', 'newRec'].forEach(id => this.el[id] = $(id));
      this.screens = { loading: $('scrLoading'), start: $('scrStart'), pause: $('scrPause'), over: $('scrOver') };
      this.pips = [...this.el.pips.children];
      window.addEventListener('resize', () => this.resize()); this.resize();
      // knapper
      const on = (id, fn) => this.el[id].addEventListener('click', (e) => { fn(e); e.currentTarget.blur(); B.Audio.sfx('click'); });
      on('startBtn', () => this.handlers.start && this.handlers.start()); on('resumeBtn', () => this.handlers.resume && this.handlers.resume());
      on('pauseRestartBtn', () => this.handlers.restart && this.handlers.restart()); on('retryBtn', () => this.handlers.restart && this.handlers.restart());
      on('pauseBtn', () => this.handlers.pause && this.handlers.pause()); on('restartBtn', () => this.handlers.restart && this.handlers.restart());
      // musikk
      const A = B.Audio;
      on('playBtn', () => A.toggle()); on('nextBtn', () => A.next()); on('prevBtn', () => A.prev());
      on('shuffleBtn', () => { A.setShuffle(!A.shuffle); this.syncPlayer(); });
      this.el.volume.value = A.volume; this.el.volume.addEventListener('input', (e) => A.setVolume(+e.target.value));
      this.el.prog.addEventListener('click', (e) => { const r = this.el.prog.getBoundingClientRect(); A.seek((e.clientX - r.left) / r.width); });
      this.el.listBtn.addEventListener('click', () => { this.el.playlist.hidden = !this.el.playlist.hidden; this.el.listBtn.blur(); });
      document.addEventListener('mousedown', (e) => { if (!this.el.playlist.hidden && !e.target.closest('#playlist') && !e.target.closest('#listBtn')) this.el.playlist.hidden = true; });
      this.buildPlaylist(); A.onchange = () => this.syncPlayer(); this.syncPlayer();
      // forklaring med ekte spillgrafikk
      ['syringe', 'pill', 'knife'].forEach(k => this.legend(this.el.legGood, k, true)); ['salad', 'book', 'water'].forEach(k => this.legend(this.el.legBad, k, false));
    },
    legend(host, kind, good) { const f = document.createElement('figure'); f.appendChild(B.Items.icon(kind, 54, good)); const c = document.createElement('figcaption'); c.textContent = NAMES[kind]; f.appendChild(c); host.appendChild(f); },
    resize() {
      const s = Math.min(window.innerWidth / B.CFG.W, window.innerHeight / B.CFG.H); this.scale = s;
      this.el.stage.style.transform = `scale(${s})`;
      const q = U.clamp(s * (window.devicePixelRatio || 1), .75, 1.75), cv = this.el.game; const w = Math.round(B.CFG.W * q), h = Math.round(B.CFG.H * q);
      if (cv.width !== w) { cv.width = w; cv.height = h; } this.q = q;
    },
    progress(f, msg) { this.el.loadBar.style.width = Math.round(f * 100) + '%'; if (msg) this.el.loadMsg.textContent = msg; },
    show(name) { Object.entries(this.screens).forEach(([k, el]) => el.classList.toggle('show', k === name)); this.cur = name; },
    hideAll() { this.show(null); },
    buildPlaylist() {
      const pl = this.el.playlist; pl.innerHTML = '';
      B.TRACKS.forEach((t, i) => { const b = document.createElement('button'); b.dataset.i = i; b.innerHTML = `<b>${i + 1}</b><span>${t.title}</span><small>${t.artist}</small>`; b.addEventListener('click', () => { B.Audio.setTrack(i, true); pl.hidden = true; b.blur(); B.Audio.sfx('click'); }); pl.appendChild(b); });
    },
    syncPlayer() {
      const A = B.Audio, t = A.track; this.el.trackTitle.textContent = A.error || t.title; this.el.trackArtist.textContent = A.error ? '' : t.artist;
      this.el.playIcon.innerHTML = A.playing ? '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>' : '<path d="M8 5v14l11-7z"/>';
      this.el.playBtn.setAttribute('aria-label', A.playing ? 'Stopp musikk' : 'Spill musikk'); this.el.shuffleBtn.setAttribute('aria-pressed', A.shuffle);
      const d = A.el.duration; this.el.progBar.style.width = isFinite(d) && d > 0 ? (A.el.currentTime / d * 100) + '%' : '0%';
      [...this.el.playlist.children].forEach((b, i) => b.classList.toggle('cur', i === A.index));
    },
    toast(msg, ms) { const t = this.el.toast; t.textContent = msg; t.hidden = false; clearTimeout(this._tt); this._tt = setTimeout(() => t.hidden = true, ms || 2500); },
    countdown(txt) { const c = this.el.countdown; if (txt == null) { c.hidden = true; return; } c.hidden = false; c.textContent = txt; c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick'); },
    /* HUD */
    hud(game) {
      const e = this.el;
      if (this.lastScore !== game.score) { const up = game.score > this.lastScore; e.score.textContent = game.score; e.score.classList.remove('bump', 'drop'); void e.score.offsetWidth; e.score.classList.add(up ? 'bump' : 'drop'); this.lastScore = game.score; }
      e.high.textContent = game.high; e.length.textContent = game.snake.length; e.speed.textContent = game.speedFactor.toFixed(1) + '×';
      e.speedBar.style.width = U.clamp((game.speedFactor - 1) / (B.CFG.START_TICK / B.CFG.MIN_TICK - 1), 0, 1) * 100 + '%';
      this.pips.forEach((p, i) => p.classList.toggle('on', i < game.mistakes));
    },
    over(game, isRecord) {
      const e = this.el, why = { wall: 'Bright traff veggen!', self: 'Bright traff seg selv!', mistakes: 'Tre feil – Bright har fått nok!' }[game.deathReason];
      e.overReason.textContent = why; e.overScore.textContent = game.score; e.overLength.textContent = game.snake.length; e.overHigh.textContent = game.high; e.newRec.hidden = !isRecord;
      this.show('over');
    }
  };
  B.UI = UI;
})();
