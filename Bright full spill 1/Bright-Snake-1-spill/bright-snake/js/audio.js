/* ===== Lyd: musikkspiller + analyse (Web Audio) + synthlydeffekter =====
   - Over http(s): live-analyse med AnalyserNode (ekte frekvensdata).
   - Åpnet direkte fra fil (file://): nettleseren stenger Web Audio-analyse av lokale filer (CORS) og ville
     i tillegg gjort lyden stum – derfor brukes da den forhåndsberegnede analysen (js/analysis-data.js)
     synkronisert mot avspillingstiden. Lyden spilles uansett vanlig via <audio>. */
(function () {
  const B = window.BS, U = B.U;
  const live = /^https?:$/.test(location.protocol);
  const decode = (b64) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
  const timelines = {};
  function timeline(id) {
    if (timelines[id]) return timelines[id];
    const a = B.ANALYSIS && B.ANALYSIS[id]; if (!a) return null;
    return timelines[id] = { fps: a.fps, bass: decode(a.bass), mid: decode(a.mid), high: decode(a.high), kicks: a.kicks };
  }

  const Audio_ = {
    el: null, ctx: null, analyser: null, freq: null, sfxGain: null, mode: live ? 'live' : 'timeline',
    index: 0, shuffle: false, volume: .5, wantMusic: true, userPaused: false, sfxOn: true,
    levels: { bass: 0, mid: 0, high: 0, beat: 0, energy: 0 }, bars: new Float32Array(32), kickListeners: [], onchange: null, error: '',
    kickCount: 0, _kickPtr: 0, _lastBass: 0, _lastKick: -9, _t: 0,

    init() {
      const s = U.load(B.CFG.STORAGE.settings, {});
      this.volume = s.volume != null ? s.volume : .5; this.shuffle = !!s.shuffle; this.index = Math.min(s.track || 0, B.TRACKS.length - 1); this.wantMusic = s.music !== false; this.sfxOn = s.sfx !== false;
      const el = this.el = new Audio(); el.preload = 'auto'; el.volume = this.volume;
      el.addEventListener('ended', () => this.next(true));
      el.addEventListener('play', () => this._changed()); el.addEventListener('pause', () => this._changed());
      el.addEventListener('error', () => { this.error = 'Kunne ikke spille ' + B.TRACKS[this.index].title; this._changed(); setTimeout(() => { if (this.error) this.next(true); }, 1200); });
      el.addEventListener('timeupdate', () => { if (this.onchange) this.onchange('time'); });
      this.setTrack(this.index, false);
    },
    saveSettings() { U.save(B.CFG.STORAGE.settings, { volume: this.volume, shuffle: this.shuffle, track: this.index, music: this.wantMusic, sfx: this.sfxOn }); },
    _changed() { if (this.onchange) this.onchange('state'); },
    get playing() { return !!this.el && !this.el.paused && !this.el.ended; },
    get track() { return B.TRACKS[this.index]; },

    /* AudioContext opprettes først etter brukerhandling (nettleserens autoplay-regler) */
    ensureContext() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext; this.ctx = new AC();
          this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = .55; this.sfxGain.connect(this.ctx.destination);
          if (live) {
            const src = this.ctx.createMediaElementSource(this.el); this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 1024; this.analyser.smoothingTimeConstant = .6;
            src.connect(this.analyser); this.analyser.connect(this.ctx.destination); this.freq = new Uint8Array(this.analyser.frequencyBinCount);
          }
        } catch (e) { this.mode = 'timeline'; }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },

    setTrack(i, play) {
      this.index = (i + B.TRACKS.length) % B.TRACKS.length; this.error = ''; this._kickPtr = 0; this.kickCount = 0;
      this.el.src = B.TRACKS[this.index].file; this.el.load(); this.saveSettings(); this._changed();
      if (play) this.play();
    },
    play() {
      this.ensureContext(); this.userPaused = false; this.wantMusic = true; this.saveSettings();
      const p = this.el.play(); if (p && p.catch) p.catch(() => { /* blokkert av nettleser – brukeren må trykke */ this._changed(); });
    },
    pause(byUser) { this.el.pause(); if (byUser) { this.userPaused = true; this.wantMusic = false; this.saveSettings(); } },
    toggle() { if (this.playing) this.pause(true); else this.play(); },
    next(auto) {
      let i = this.index + 1;
      if (this.shuffle && B.TRACKS.length > 1) { do { i = Math.floor(Math.random() * B.TRACKS.length); } while (i === this.index); }
      this.setTrack(i, true);
    },
    prev() { if (this.el.currentTime > 4) { this.el.currentTime = 0; return; } this.setTrack(this.index - 1, true); },
    setVolume(v) { this.volume = U.clamp(v, 0, 1); this.el.volume = this.volume; this.saveSettings(); },
    setShuffle(b) { this.shuffle = !!b; this.saveSettings(); },
    seek(f) { if (isFinite(this.el.duration)) this.el.currentTime = U.clamp(f, 0, 1) * this.el.duration; },
    onKick(fn) { this.kickListeners.push(fn); },
    _kick(strength) { this.kickCount++; this.levels.beat = 1; this.kickListeners.forEach(fn => fn(strength)); },

    /* hver frame: oppdater nivåer */
    update(dt) {
      this._t += dt; const L = this.levels; let b = 0, m = 0, h = 0;
      const isPlaying = this.playing && !this.el.seeking;
      if (isPlaying && this.mode === 'live' && this.analyser) {
        this.analyser.getByteFrequencyData(this.freq); const n = this.freq.length, sr = this.ctx.sampleRate, bin = sr / 2 / n;
        const avg = (lo, hi) => { let s = 0, c = 0; for (let i = Math.max(1, Math.floor(lo / bin)); i <= Math.min(n - 1, Math.floor(hi / bin)); i++) { s += this.freq[i]; c++; } return c ? s / c / 255 : 0; };
        b = U.clamp((avg(30, 160) - .35) * 2.4, 0, 1); m = U.clamp((avg(160, 2000) - .2) * 2.2, 0, 1); h = U.clamp((avg(2000, 9000) - .1) * 3, 0, 1);
        for (let i = 0; i < 32; i++) { const lo = 40 * Math.pow(9000 / 40, i / 32), hi = 40 * Math.pow(9000 / 40, (i + 1) / 32); this.bars[i] = U.lerp(this.bars[i], U.clamp(avg(lo, hi) * 1.15, 0, 1), .5); }
        // kick-deteksjon på bassflux
        const flux = b - this._lastBass; if (flux > .12 && b > .35 && this._t - this._lastKick > .2) { this._lastKick = this._t; this._kick(b); }
        this._lastBass = b;
      } else if (isPlaying) {
        const tl = timeline(this.track.id);
        if (tl) {
          const ct = this.el.currentTime, f = ct * tl.fps, i0 = Math.min(tl.bass.length - 2, Math.floor(f)), fr = f - i0;
          if (i0 >= 0) {
            b = U.lerp(tl.bass[i0], tl.bass[i0 + 1], fr) / 255; m = U.lerp(tl.mid[i0], tl.mid[i0 + 1], fr) / 255; h = U.lerp(tl.high[i0], tl.high[i0 + 1], fr) / 255;
            // kicks (forhåndsberegnet) – hent pekeren etter hopp i sangen
            while (this._kickPtr > 0 && tl.kicks[this._kickPtr - 1] > ct) this._kickPtr--;
            while (this._kickPtr < tl.kicks.length && tl.kicks[this._kickPtr] <= ct) { if (ct - tl.kicks[this._kickPtr] < .15) this._kick(b); this._kickPtr++; }
          }
          for (let i = 0; i < 32; i++) { const x = i / 31, base = x < .35 ? b : (x < .7 ? m : h), mix = x < .35 ? U.lerp(b, m, x / .35 * .4) : base; const wob = .75 + .25 * Math.sin(this._t * (3 + i * .7) + i * 1.9); this.bars[i] = U.lerp(this.bars[i], U.clamp(mix * wob * (1.05 - x * .25), 0, 1), .45); }
        }
      } else {
        // ingen musikk: rolig «tomgang»
        b = .08 + .04 * Math.sin(this._t * 1.7); m = .06; h = .04;
        for (let i = 0; i < 32; i++) this.bars[i] = U.lerp(this.bars[i], .05 + .04 * Math.sin(this._t * 2 + i * .5), .1);
      }
      const att = 1 - Math.pow(.0005, dt), rel = 1 - Math.pow(.06, dt);
      L.bass += (b - L.bass) * (b > L.bass ? att : rel); L.mid += (m - L.mid) * (m > L.mid ? att : rel); L.high += (h - L.high) * (h > L.high ? att : rel);
      L.beat *= Math.pow(.015, dt); L.energy = (L.bass * 1.3 + L.mid + L.high * .6) / 2.9;
    },

    /* ---- synthlydeffekter ---- */
    _env(g, t0, a, d, peak) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); },
    _tone(type, f0, f1, t0, dur, peak, dest) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 != null) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      this._env(g, t0, .01, dur, peak); o.connect(g); g.connect(dest || this.sfxGain); o.start(t0); o.stop(t0 + dur + .05);
    },
    _noise(t0, dur, peak, type, f0, f1) {
      const c = this.ctx, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1);
      const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.setValueAtTime(f0 || 1000, t0); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur); f.Q.value = 1.2;
      const g = c.createGain(); this._env(g, t0, dur * .25, dur * .75, peak); s.connect(f); f.connect(g); g.connect(this.sfxGain); s.start(t0);
    },
    sfx(name, arg) {
      if (!this.sfxOn) return; this.ensureContext(); if (!this.ctx) return; const t = this.ctx.currentTime + .005;
      try {
        if (name === 'good') { const k = Math.pow(2, Math.min(arg || 1, 8) / 12 * 1.5), f = 523 * k; this._tone('triangle', f, null, t, .16, .32); this._tone('sine', f * 1.5, null, t + .07, .2, .25); this._tone('triangle', f * 2, null, t + .14, .26, .22); }
        else if (name === 'bad') { this._tone('sawtooth', 240, 70, t, .34, .26); this._tone('square', 120, 55, t, .3, .16); this._noise(t, .18, .22, 'lowpass', 900, 200); }
        else if (name === 'over') { [392, 330, 262, 196].forEach((f, i) => this._tone('square', f, f * .96, t + i * .2, .3, .18)); this._tone('sawtooth', 110, 40, t + .8, .7, .22); }
        else if (name === 'start') { this._tone('triangle', 330, 660, t, .25, .25); this._tone('sine', 495, 990, t + .1, .25, .2); }
        else if (name === 'count') { this._tone('square', arg ? 880 : 440, null, t, .12, .15); }
        else if (name === 'cheer') { this._noise(t, .7, .16, 'bandpass', 700, 1900); this._noise(t + .05, .5, .1, 'bandpass', 1300, 2600); }
        else if (name === 'gasp') { this._noise(t, .45, .2, 'highpass', 1200, 4000); }
        else if (name === 'click') { this._tone('triangle', 700, 900, t, .06, .14); }
        else if (name === 'pause') { this._tone('triangle', 520, 380, t, .12, .2); }
      } catch (e) { /* ignorer lydfeil */ }
    }
  };
  B.Audio = Audio_;
})();
