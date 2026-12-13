/* ===== Effekter: partikler, tekst-popups, skjermristing, blits ===== */
(function () {
  const B = window.BS, U = B.U;
  const FX = {
    parts: [], pops: [], rings: [], shakeAmt: 0, flashes: [],
    reset() { this.parts.length = 0; this.pops.length = 0; this.rings.length = 0; this.flashes.length = 0; this.shakeAmt = 0; },
    burst(x, y, o) {
      const n = o.count || 20;
      for (let i = 0; i < n && this.parts.length < 900; i++) {
        const a = o.dir != null ? o.dir + U.rand(-(o.spread || 1), o.spread || 1) : Math.random() * Math.PI * 2, sp = U.rand(o.min || 40, o.max || 220);
        this.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0), g: o.gravity == null ? 260 : o.gravity, drag: o.drag == null ? .9 : o.drag,
          life: 0, max: U.rand(o.life || .5, (o.life || .5) * 1.6), size: U.rand(o.sizeMin || 2, o.sizeMax || 5), color: Array.isArray(o.color) ? U.pick(o.color) : o.color,
          shape: o.shape || 'spark', rot: Math.random() * 6.28, vr: U.rand(-8, 8), glow: o.glow !== false });
      }
    },
    popup(x, y, text, color, size) { this.pops.push({ x, y, text, color: color || '#fff', size: size || 26, life: 0, max: 1.0 }); },
    ring(x, y, color, r1, r2, dur) { this.rings.push({ x, y, color, r1: r1 || 8, r2: r2 || 70, life: 0, max: dur || .5 }); },
    shake(a) { this.shakeAmt = Math.max(this.shakeAmt, a); },
    flash(color, alpha, dur) { this.flashes.push({ color, alpha, life: 0, max: dur || .35 }); },

    /* konkrete reaksjoner */
    collect(x, y, kind, streak) {
      this.burst(x, y, { count: 26, color: ['#35ef83', '#ffc94a', '#ffffff', '#b45cff'], min: 60, max: 260, life: .6, shape: 'star', sizeMin: 3, sizeMax: 6.5, gravity: 120 });
      this.burst(x, y, { count: 10, color: ['#ffc94a', '#fff2b0'], min: 20, max: 110, life: .9, shape: 'confetti', sizeMin: 3, sizeMax: 5, gravity: 220 });
      this.ring(x, y, '#35ef83', 10, 64, .45);
    },
    penalty(x, y) {
      this.burst(x, y, { count: 24, color: ['#ff456b', '#ff9a5a', '#5c1226'], min: 30, max: 170, life: .8, shape: 'smoke', sizeMin: 5, sizeMax: 11, gravity: -30, drag: .93, glow: false });
      this.burst(x, y, { count: 10, color: ['#ff456b', '#ffffff'], min: 80, max: 230, life: .4, shape: 'spark', sizeMin: 2, sizeMax: 4 });
      this.ring(x, y, '#ff456b', 10, 70, .5); this.shake(7); this.flash('#ff1f55', .22, .35);
    },
    death(x, y) {
      this.burst(x, y, { count: 60, color: ['#9b5cff', '#ffc94a', '#ffffff', '#ff456b'], min: 80, max: 420, life: 1.1, shape: 'confetti', sizeMin: 3, sizeMax: 7, gravity: 360 });
      this.burst(x, y, { count: 24, color: ['#ffffff', '#ffc94a'], min: 60, max: 300, life: .7, shape: 'star', sizeMin: 4, sizeMax: 8, gravity: 80 });
      this.ring(x, y, '#ffc94a', 12, 160, .8); this.ring(x, y, '#ff456b', 6, 110, .65); this.shake(16); this.flash('#ff1f55', .2, .5);
    },
    spawnPoof(x, y, good) { this.burst(x, y, { count: 8, color: good ? ['#35ef83', '#c8ffe0'] : ['#ff456b', '#ffc0cc'], min: 20, max: 70, life: .4, shape: 'spark', sizeMin: 1.5, sizeMax: 3, gravity: 0 }); },

    update(dt) {
      for (let i = this.parts.length - 1; i >= 0; i--) {
        const p = this.parts[i]; p.life += dt; if (p.life >= p.max) { this.parts.splice(i, 1); continue; }
        p.vy += p.g * dt; const d = Math.pow(p.drag, dt * 60); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
      for (let i = this.pops.length - 1; i >= 0; i--) { const p = this.pops[i]; p.life += dt; if (p.life >= p.max) this.pops.splice(i, 1); }
      for (let i = this.rings.length - 1; i >= 0; i--) { const p = this.rings[i]; p.life += dt; if (p.life >= p.max) this.rings.splice(i, 1); }
      for (let i = this.flashes.length - 1; i >= 0; i--) { const p = this.flashes[i]; p.life += dt; if (p.life >= p.max) this.flashes.splice(i, 1); }
      this.shakeAmt *= Math.pow(.0025, dt); if (this.shakeAmt < .1) this.shakeAmt = 0;
    },
    shakeOffset() { return this.shakeAmt ? { x: (Math.random() - .5) * this.shakeAmt, y: (Math.random() - .5) * this.shakeAmt } : { x: 0, y: 0 }; },

    draw(g) {
      for (const r of this.rings) { const k = r.life / r.max, e = U.easeOutCubic(k); g.strokeStyle = r.color; g.globalAlpha = (1 - k) * .9; g.lineWidth = 4 * (1 - k) + 1; g.beginPath(); g.arc(r.x, r.y, U.lerp(r.r1, r.r2, e), 0, 7); g.stroke(); }
      g.globalAlpha = 1;
      for (const p of this.parts) {
        const k = p.life / p.max, a = k < .7 ? 1 : 1 - (k - .7) / .3; g.globalAlpha = Math.max(0, a); g.fillStyle = p.color;
        if (p.shape === 'smoke') { const s = p.size * (1 + k * 1.6); g.globalAlpha = Math.max(0, (1 - k) * .55); g.beginPath(); g.arc(p.x, p.y, s, 0, 7); g.fill(); continue; }
        
        if (p.shape === 'star') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; g.lineTo(Math.cos(an) * p.size, Math.sin(an) * p.size); g.lineTo(Math.cos(an + Math.PI / 4) * p.size * .35, Math.sin(an + Math.PI / 4) * p.size * .35); } g.closePath(); g.fill(); g.restore(); }
        else if (p.shape === 'confetti') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.abs(Math.sin(p.rot * 1.3)) * .8 + .2); g.fillRect(-p.size, -p.size * .5, p.size * 2, p.size); g.restore(); }
        else { g.beginPath(); g.arc(p.x, p.y, p.size * (1 - k * .5), 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
      for (const p of this.pops) {
        const k = p.life / p.max, e = U.easeOutCubic(Math.min(1, k * 2.2)), y = p.y - 36 * U.easeOutCubic(k), sc = .6 + .5 * U.easeOutBack(Math.min(1, k * 3));
        g.save(); g.globalAlpha = k < .7 ? 1 : 1 - (k - .7) / .3; g.translate(p.x, y); g.scale(sc, sc);
        g.font = `900 ${p.size}px Bahnschrift, "Segoe UI Black", "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = 6; g.strokeStyle = '#12062b'; g.lineJoin = 'round'; g.strokeText(p.text, 0, 0); g.fillStyle = p.color; g.shadowColor = p.color; g.shadowBlur = 10; g.fillText(p.text, 0, 0); g.restore();
      }
      g.globalAlpha = 1;
    },
    drawFlash(g, W, H) { for (const f of this.flashes) { const k = f.life / f.max; g.globalAlpha = f.alpha * (1 - k); g.fillStyle = f.color; g.fillRect(0, 0, W, H); } g.globalAlpha = 1; }
  };
  B.FX = FX;
})();
