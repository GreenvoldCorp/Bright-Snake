/* ===== Publikum: sju personer med egne lag (hode / kropp / armer), egne rytmer og dansestiler ===== */
(function () {
  const B = window.BS, U = B.U;
  const GLOWS = ['155,92,255', '255,201,74', '90,140,255', '255,120,200'];

  class Person {
    constructor(cfg, i) {
      this.cfg = cfg; this.i = i; this.A = B.Assets.crowd[cfg.id]; this.m = this.A.meta;
      this.ds = cfg.w / this.m.w; this.t = Math.random() * 10; this.ph = cfg.phase;
      this.hop = 0; this.hopV = 0; this.nod = 0; this.nodV = 0; this.lean = 0; this.leanV = 0; this.pump = 0; this.pumpV = 0;
      this.turn = 0; this.turnTarget = 0; this.turnT = U.rand(1, 4); this.cheer = 0; this.gasp = 0; this.boo = 0; this.cheerDelay = 0;
      this.divisor = [1, 2, 1, 1, 2, 1, 2][i % 7]; this.side = (i % 2 ? 1 : -1); this.skankDir = 1; this.glow = GLOWS[i % GLOWS.length];
      this.armSide = cfg.id === 'pernille' ? 1 : (cfg.id === 'tuva' ? -1 : (cfg.id === 'download' ? 1 : 1));
    }
    onKick(strength, kickCount) {
      const c = this.cfg; if ((kickCount + this.i) % this.divisor !== 0) return; if (Math.random() > .55 + c.bassSens * .35) return;
      const s = (.5 + strength * .7) * c.bassSens;
      this.hopV -= c.hop * 38 * s * (c.style === 'bounce' ? 1.2 : 1) * (.7 + Math.random() * .5);
      const nodAmp = { nod: .16, headbang: .34, sway: .07, bounce: .1, skank: .1 }[c.style] || .1; this.nodV += nodAmp * 28 * s;
      this.pumpV -= 30 * s;
      if (c.style === 'skank') { this.skankDir *= -1; this.leanV += this.skankDir * 3 * s; }
      if (c.style === 'sway') this.leanV += (Math.random() - .5) * 2 * s;
    }
    update(dt, L) {
      const c = this.cfg, sp = c.speed; this.t += dt * sp;
      // fjærer
      const spring = (x, v, k, d, force) => { v += (-k * x - d * v + (force || 0)) * dt; x += v * dt; return [x, v]; };
      [this.hop, this.hopV] = spring(this.hop, this.hopV, 220, 15); if (this.hop > 0) { this.hop = 0; this.hopV = Math.min(0, this.hopV); }
      [this.nod, this.nodV] = spring(this.nod, this.nodV, 150, 10);
      [this.lean, this.leanV] = spring(this.lean, this.leanV, 40, 5);
      [this.pump, this.pumpV] = spring(this.pump, this.pumpV, 130, 9);
      // hodedreiing: nytt mål med jevne mellomrom
      this.turnT -= dt; if (this.turnT <= 0) { this.turnT = U.rand(1.8, 5.2) / (.6 + L.energy); this.turnTarget = Math.random() < .3 ? 0 : U.rand(-1, 1); }
      this.turn += (this.turnTarget - this.turn) * (1 - Math.pow(.15, dt));
      // reaksjoner
      if (this.cheerDelay > 0) { this.cheerDelay -= dt; if (this.cheerDelay <= 0) { this.cheer = 1; this.hopV -= c.hop * 46 + 90; this.nodV -= 4; this.pumpV -= 60; } }
      this.cheer = Math.max(0, this.cheer - dt * .9); this.gasp = Math.max(0, this.gasp - dt * .8); this.boo = Math.max(0, this.boo - dt * 1.1);
    }
    draw(g, L, time) {
      const c = this.cfg, m = this.m, A = this.A, ds = this.ds, W = m.w * ds, Hh = m.h * ds, t = this.t, e = L.energy;
      const breath = Math.sin(time * 1.6 + this.ph) * .004;
      const swayAmp = (c.style === 'sway' ? .045 : c.style === 'skank' ? .035 : .018) * (.35 + e * 1.3);
      const sway = Math.sin(t * 1.7 + this.ph) * swayAmp + this.lean * .02 - this.gasp * .05 + Math.sin(time * 14) * this.boo * .01;
      const skew = Math.sin(t * 2.3 + this.ph * 1.3) * .028 * c.shoulder * (.4 + e) ;
      const bob = this.hop + Math.sin(t * 2.4 + this.ph) * (.8 + e * 2.2) * (c.style === 'bounce' ? 1.6 : 1) - this.cheer * 4;
      // glød bak personen
      const gx = c.x, gy = c.y - Hh * .55, gr = Math.max(W, Hh) * .75;
      { const a = (.08 + L.bass * .13 + this.cheer * .12) * (.6 + c.depth * .5) * 4; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, a); g.drawImage(B.Arena.glow[this.glow], gx - gr, gy - gr, gr * 2, gr * 2); g.restore(); }

      g.save(); g.translate(c.x, c.y + bob); g.rotate(sway); g.scale(1, 1 + breath);
      const lx = (sx) => (sx - m.w / 2) * ds, ly = (sy) => (sy - m.h) * ds;      // kilde → lokale koordinater
      // armer (bak kroppen)
      if (c.arms !== 'none') this.drawArms(g, L, time, lx, ly, W);
      // kropp med skulderbevegelse
      g.save(); const nyL = ly(m.neckY); g.translate(0, nyL); g.transform(1, 0, skew, 1, -skew * 0, 0); g.translate(0, -nyL);
      const bk = A.body, pk = ds / A.sc, bp = bk.pad;
      g.drawImage(bk.canvas, lx(0) - bp * pk, ly(m.neckY) - bp * pk, bk.canvas.width * pk, bk.canvas.height * pk);
      g.restore();
      // hode: pivot i halsen
      const px = lx(m.neckX), py = ly(m.neckY);
      const nodAng = this.nod + (c.style === 'headbang' ? Math.sin(t * 3.1 + this.ph) * .04 * (.3 + e) : 0) - this.gasp * .1 - this.cheer * .06;
      const rollAng = this.turn * .07 + Math.sin(t * 1.3 + this.ph * 2) * .03 * (.4 + e) + Math.sin(time * 16) * this.boo * .06;
      g.save(); g.translate(px, py); g.rotate(nodAng * .8 + rollAng); g.translate(this.turn * 4 * (W / 150) + Math.sin(time * 16) * this.boo * 3, Math.abs(nodAng) * 8 * (W / 150) * (nodAng > 0 ? 1 : .3) ); g.translate(-px, -py);
      const hk = A.head, hp = hk.pad;
      g.drawImage(hk.canvas, lx(0) - hp * pk, ly(0) - hp * pk, hk.canvas.width * pk, hk.canvas.height * pk);
      g.restore();
      g.restore();
    }
    drawArms(g, L, time, lx, ly, W) {
      const c = this.cfg, m = this.m, t = this.t, e = L.energy, dk = (1 - c.depth) * .38;
      const sy = ly(m.neckY + m.bodyH * .30);
      const mix = (hex, to, f) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, gg = n >> 8 & 255, b = n & 255, tr = to >> 16, tg = to >> 8 & 255, tb = to & 255; return `rgb(${r + (tr - r) * f | 0},${gg + (tg - gg) * f | 0},${b + (tb - b) * f | 0})`; };
      const col = (hex, lighten) => mix(mix2(hex, dk), lighten ? 0xffffff : 0x10082a, lighten ? .3 : .45);
      function mix2(hex, f) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) * (1 - f) | 0, gg = (n >> 8 & 255) * (1 - f) | 0, b = (n & 255) * (1 - f) | 0; return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1); }
      const limb = (x0, y0, x1, y1, w0, w1, hex) => {
        const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
        const draw = (grow, fill) => { g.beginPath(); g.moveTo(x0 + nx * (w0 / 2 + grow), y0 + ny * (w0 / 2 + grow)); g.lineTo(x1 + nx * (w1 / 2 + grow), y1 + ny * (w1 / 2 + grow)); g.arc(x1, y1, w1 / 2 + grow, Math.atan2(ny, nx), Math.atan2(ny, nx) + Math.PI, true); g.lineTo(x0 - nx * (w0 / 2 + grow), y0 - ny * (w0 / 2 + grow)); g.arc(x0, y0, w0 / 2 + grow, Math.atan2(ny, nx) + Math.PI, Math.atan2(ny, nx), true); g.closePath(); g.fillStyle = fill; g.fill(); };
        draw(2.6, '#150832');
        const gr = g.createLinearGradient(x0 + nx * w0 / 2, y0 + ny * w0 / 2, x0 - nx * w0 / 2, y0 - ny * w0 / 2); gr.addColorStop(0, col(hex, true)); gr.addColorStop(.45, mix2(hex, dk)); gr.addColorStop(1, col(hex, false));
        draw(0, gr);
      };
      const hand = (x, y, ang, r, fist) => {
        const skin = mix2(c.skin, dk), dark = '#150832'; g.save(); g.translate(x, y); g.rotate(ang);
        if (fist) { g.fillStyle = dark; g.beginPath(); g.roundRect(-r - 2.4, -r * 1.35 - 2.4, r * 2 + 4.8, r * 1.9 + 4.8, r * .6); g.fill(); g.fillStyle = skin; g.beginPath(); g.roundRect(-r, -r * 1.35, r * 2, r * 1.9, r * .55); g.fill(); g.strokeStyle = 'rgba(21,8,50,.55)'; g.lineWidth = 1.3; g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(i * r * .5 + r * .25, -r * 1.3); g.lineTo(i * r * .5 + r * .25, -r * .55); } g.stroke(); }
        else {
          const fing = [[-.75, .55], [-.3, .85], [.18, .9], [.62, .74]]; for (const pass of [0, 1]) { g.strokeStyle = pass ? skin : dark; g.lineCap = 'round'; for (const [fx, fl] of fing) { g.lineWidth = r * .46 + (pass ? 0 : 4.6); g.beginPath(); g.moveTo(fx * r * .9, -r * .3); g.lineTo(fx * r * 1.25 + Math.sin(t * 6 + fx * 3) * r * .08, -r * (.5 + fl * 1.5)); g.stroke(); } if (!pass) { g.lineWidth = r * .5 + 4.6; g.beginPath(); g.moveTo(-r * .8, r * .15); g.lineTo(-r * 1.45, -r * .45); g.stroke(); } }
          g.strokeStyle = skin; g.lineWidth = r * .5; g.beginPath(); g.moveTo(-r * .8, r * .15); g.lineTo(-r * 1.45, -r * .45); g.stroke();
          g.fillStyle = dark; g.beginPath(); g.ellipse(0, r * .1, r * 1.05 + 2.4, r * .95 + 2.4, 0, 0, 7); g.fill(); g.fillStyle = skin; g.beginPath(); g.ellipse(0, r * .1, r * 1.05, r * .95, 0, 0, 7); g.fill();
        }
        g.restore();
      };
      const arm = (side, mode, phase) => {
        const sxp = side * W * .33, rise = Math.min(1, .55 + e * .35 + this.cheer * .5);
        let a1, a2;
        if (mode === 'wave') { a1 = (32 + 10 * Math.sin(t * 1.4 + phase)) * Math.PI / 180 * side; a2 = a1 + (Math.sin(t * 5.2 * (.7 + e) + phase) * .5 * rise + .2) * side; }
        else { a1 = (68 - this.cheer * 30) * Math.PI / 180 * side; a2 = (8 * side) * Math.PI / 180 + this.pump * .014 * -side + Math.sin(t * 4 + phase) * .08 * side; }
        const La = W * .36, Lf = W * .34, ex = sxp + Math.sin(a1) * La, ey = sy - Math.cos(a1) * La * (mode === 'pump' ? .55 : 1) - (mode === 'wave' ? this.cheer * 10 : 0);
        const hx = ex + Math.sin(a2) * Lf, hy = ey - Math.cos(a2) * Lf;
        const sleeve = c.sleeve === c.skin ? c.skin : c.sleeve;
        limb(sxp, sy, ex, ey, W * .17, W * .14, sleeve);
        limb(ex, ey, hx, hy, W * .14, W * .1, sleeve);
        if (c.sleeve !== c.skin) { // hvit mansjett
          const dx = hx - ex, dy = hy - ey, len = Math.hypot(dx, dy) || 1; g.strokeStyle = mix2('#f4f0ff', dk); g.lineWidth = W * .028; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx - dx / len * W * .07 - dy / len * W * .052, hy - dy / len * W * .07 + dx / len * W * .052); g.lineTo(hx - dx / len * W * .07 + dy / len * W * .052, hy - dy / len * W * .07 - dx / len * W * .052); g.stroke();
        }
        hand(hx, hy, a2, W * .062, c.hand === 'fist');
      };
      g.save();
      const out = c.x < B.CFG.W / 2 ? -1 : 1;
      if (c.arms === 'wave') arm(out, 'wave', this.ph);
      else if (c.arms === 'pump') { arm(-1, 'pump', this.ph); arm(1, 'pump', this.ph + 1.7); }
      g.restore();
    }
  }

  const Crowd = {
    people: [], init() {
      this.people = B.CROWD.map((c, i) => new Person(c, i));
      this.order = this.people.slice().sort((a, b) => a.cfg.depth - b.cfg.depth);
      B.Audio.onKick((s) => { this.people.forEach(p => p.onKick(s, B.Audio.kickCount)); });
    },
    update(dt, L) { this.people.forEach(p => p.update(dt, L)); },
    draw(g, L, time) { for (const p of this.order) p.draw(g, L, time); },
    cheer(strength) { this.people.forEach(p => { if (Math.random() < .5 + strength * .5) p.cheerDelay = Math.random() * .35 + .02; }); },
    gasp() { this.people.forEach(p => { p.gasp = 1; p.hopV -= 40; p.nodV -= 6; }); },
    boo() { this.people.forEach(p => { if (Math.random() < .7) p.boo = 1; }); }
  };
  B.Crowd = Crowd;
})();
