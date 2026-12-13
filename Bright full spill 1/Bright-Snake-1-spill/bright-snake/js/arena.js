/* ===== Festivalarenaen: scene, lys, høyttalere, spillefelt, lydreaktive effekter ===== */
(function () {
  const B = window.BS, U = B.U, C = B.CFG, W = C.W, H = C.H;
  const FONT = '"Bahnschrift", "Segoe UI Black", "Arial Black", Impact, sans-serif';
  const FIELD = { x: C.FX, y: C.FY, w: C.FW, h: C.FH };
  const TOWERS = [{ x: 8, side: 1 }, { x: W - 8 - 92, side: -1 }];       // venstre/høyre høyttalertårn
  const TOWER = { w: 92, y: 214, h: 424 };
  const PARS = []; for (let i = 0; i < 9; i++) PARS.push({ x: 150 + i * 162.5, ph: i * 1.3, sp: .5 + (i % 4) * .17, col: i % 3 });
  const BEAM_COLS = ['170,110,255', '255,201,74', '90,130,255', '190,120,255'];

  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

  const Arena = {
    FIELD, waves: [], bokeh: [], static: null, vignette: null, disco: { x: 1352, y: 98, r: 34 },

    init() {
      this.static = B.Assets.canvas(W, H); this.buildStatic(this.static.getContext('2d'));
      // forhåndstegnede glødesprites (billigere enn gradienter hver frame)
      this.glow = {}; for (const col of BEAM_COLS.concat(['155,92,255', '255,201,74', '90,140,255', '255,120,200'])) { const c = B.Assets.canvas(128, 128), q = c.getContext('2d'), gr = q.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(.35, `rgba(${col},.45)`); gr.addColorStop(1, `rgba(${col},0)`); q.fillStyle = gr; q.fillRect(0, 0, 128, 128); this.glow[col] = c; }
      this.frameGlow = this.buildFrameGlow();
      for (let i = 0; i < 34; i++) this.bokeh.push({ x: Math.random() * W, y: Math.random() * H, r: U.rand(5, 18), sp: U.rand(4, 14), ph: Math.random() * 6, col: BEAM_COLS[i % 4] });
      B.Audio.onKick((s) => { TOWERS.forEach(t => { this.waves.push({ x: t.side > 0 ? t.x + TOWER.w : t.x, y: TOWER.y + 330, dir: t.side, life: 0 }); }); if (this.waves.length > 24) this.waves.splice(0, 6); });
    },

    /* ---------- statisk bakgrunn ---------- */
    buildStatic(g) {
      // helhetlig bakgrunn
      let bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0a0628'); bg.addColorStop(.22, '#241058'); bg.addColorStop(.5, '#170b3c'); bg.addColorStop(1, '#0a0522'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // scenevegg: LED-paneler
      const sg = g.createLinearGradient(0, 0, 0, 190); sg.addColorStop(0, '#120a38'); sg.addColorStop(1, '#3a1a80'); g.fillStyle = sg; g.fillRect(0, 0, W, 190);
      g.strokeStyle = 'rgba(155,92,255,.16)'; g.lineWidth = 1; for (let x = 0; x < W; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 190); g.stroke(); }
      for (let y = 0; y < 190; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      for (let x = 0; x < W; x += 40) for (let y = 0; y < 190; y += 40) { const a = .05 + .12 * Math.abs(Math.sin(x * .013 + y * .02)); g.fillStyle = `rgba(190,150,255,${a})`; g.fillRect(x + 2, y + 2, 36, 36); }
      // sceneramme i gull
      g.fillStyle = '#c58a1a'; g.fillRect(0, 186, W, 4); g.fillStyle = '#ffc94a'; g.fillRect(0, 186, W, 1.6);
      // gulv (publikumsområdet)
      const fg = g.createLinearGradient(0, 190, 0, H); fg.addColorStop(0, '#1b0d44'); fg.addColorStop(1, '#0c0626'); g.fillStyle = fg; g.fillRect(0, 190, W, H - 190);
      g.strokeStyle = 'rgba(120,80,220,.10)'; g.lineWidth = 1;  // perspektivlinjer i gulvet
      for (let i = -10; i <= 26; i++) { g.beginPath(); g.moveTo(W / 2 + i * 70, 190); g.lineTo(W / 2 + i * 190, H); g.stroke(); }
      for (let y = 200, d = 18; y < H; y += d, d *= 1.18) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      // truss
      g.fillStyle = '#1a1030'; g.fillRect(0, 4, W, 16); g.strokeStyle = '#8f6fd8'; g.lineWidth = 2; g.strokeRect(0, 4, W, 16);
      g.beginPath(); for (let x = 0; x < W; x += 26) { g.moveTo(x, 4); g.lineTo(x + 13, 20); g.lineTo(x + 26, 4); } g.strokeStyle = 'rgba(190,160,255,.7)'; g.lineWidth = 1.4; g.stroke();
      g.fillStyle = '#ffc94a'; g.fillRect(0, 3, W, 2);
      // logo
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 58px ${FONT}`; g.lineJoin = 'round';
      g.lineWidth = 12; g.strokeStyle = '#12062b'; g.strokeText('BRIGHT SNAKE', W / 2, 68);
      g.shadowColor = '#9b5cff'; g.shadowBlur = 28; const lg = g.createLinearGradient(0, 42, 0, 94); lg.addColorStop(0, '#fff3c4'); lg.addColorStop(.45, '#ffc94a'); lg.addColorStop(1, '#c47a10');
      g.fillStyle = lg; g.fillText('BRIGHT SNAKE', W / 2, 68); g.shadowBlur = 0;
      g.lineWidth = 2; g.strokeStyle = '#7a3fd0'; g.strokeText('BRIGHT SNAKE', W / 2, 68);
      g.restore();
      // par-lampehus
      PARS.forEach(p => { g.fillStyle = '#0f0a22'; rr(g, p.x - 11, 20, 22, 16, 4); g.fill(); g.strokeStyle = '#8f6fd8'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#2a1a55'; g.beginPath(); g.arc(p.x, 31, 5.5, 0, 7); g.fill(); });
      // høyttalertårn (statisk kropp)
      TOWERS.forEach(t => this.drawTowerBody(g, t.x));
      // spillefelt: base + ramme
      this.drawFieldStatic(g);
      { const vg = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, H * .98); vg.addColorStop(0, 'rgba(5,2,20,0)'); vg.addColorStop(1, 'rgba(5,2,20,.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H); }
      // scenekant nederst
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, FIELD.y + FIELD.h + 6, W, H);
    },
    drawTowerBody(g, x) {
      const y = TOWER.y, w = TOWER.w, h = TOWER.h;
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 20; g.shadowOffsetY = 8;
      const bg = g.createLinearGradient(x, 0, x + w, 0); bg.addColorStop(0, '#2b1560'); bg.addColorStop(.5, '#3a1d80'); bg.addColorStop(1, '#241150'); g.fillStyle = bg; rr(g, x, y, w, h, 10); g.fill(); g.restore();
      g.strokeStyle = '#ffc94a'; g.lineWidth = 3; rr(g, x + 1.5, y + 1.5, w - 3, h - 3, 9); g.stroke();
      g.strokeStyle = '#150832'; g.lineWidth = 2; rr(g, x + 6, y + 6, w - 12, h - 12, 6); g.stroke();
      g.fillStyle = '#ffc94a'; [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]].forEach(([dx, dy]) => { g.beginPath(); g.arc(x + dx, y + dy, 2.4, 0, 7); g.fill(); });
      // stativ
      g.fillStyle = '#150832'; g.fillRect(x + 20, y + h, w - 40, 22); g.fillStyle = '#3a1d80'; g.fillRect(x + 8, y + h + 18, w - 16, 8);
    },
    drawFieldStatic(g) {
      const f = FIELD, c = C.CELL;
      g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 30; g.fillStyle = '#0a0a24'; g.fillRect(f.x - 8, f.y - 8, f.w + 16, f.h + 16); g.restore();
      for (let y = 0; y < C.ROWS; y++) for (let x = 0; x < C.COLS; x++) { g.fillStyle = (x + y) % 2 ? '#13143a' : '#10112f'; g.fillRect(f.x + x * c, f.y + y * c, c, c); }
      g.strokeStyle = 'rgba(120,100,230,.16)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= C.COLS; x++) { g.moveTo(f.x + x * c + .5, f.y); g.lineTo(f.x + x * c + .5, f.y + f.h); } for (let y = 0; y <= C.ROWS; y++) { g.moveTo(f.x, f.y + y * c + .5); g.lineTo(f.x + f.w, f.y + y * c + .5); } g.stroke();
      // ramme
      g.lineWidth = 6; g.strokeStyle = '#2b1560'; g.strokeRect(f.x - 7, f.y - 7, f.w + 14, f.h + 14);
    },

    /* ---------- dynamisk bakgrunn (før publikum) ---------- */
    drawBack(g, L, time, dt) {
      g.drawImage(this.static, 0, 0);
      g.save();
      // klipp bort spillefeltet slik at lys aldri ligger over banen
      g.beginPath(); g.rect(0, 0, W, H); g.rect(FIELD.x - 8, FIELD.y - 8, FIELD.w + 16, FIELD.h + 16); g.clip('evenodd');
      g.globalCompositeOperation = 'lighter';
      // lysstråler
      PARS.forEach((p, i) => {
        const ang = Math.PI / 2 + Math.sin(time * p.sp + p.ph) * (.55 + L.mid * .35) + Math.sin(time * p.sp * 2.3 + i) * .12, len = 640;
        const col = BEAM_COLS[(p.col + Math.floor(time / 6)) % 4], a = .045 + L.mid * .07 + L.beat * .04, spread = .06 + L.bass * .03;
        const x0 = p.x, y0 = 32, x1 = x0 + Math.cos(ang - spread) * len, y1 = y0 + Math.sin(ang - spread) * len, x2 = x0 + Math.cos(ang + spread) * len, y2 = y0 + Math.sin(ang + spread) * len;
        const gr = g.createLinearGradient(x0, y0, x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len); gr.addColorStop(0, `rgba(${col},${a * 1.7})`); gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.closePath(); g.fill();
        // lampeglød
        const gs = 46 + L.bass * 18; g.globalAlpha = .85 + L.beat * .15; g.drawImage(this.glow[col], p.x - gs, 32 - gs, gs * 2, gs * 2); g.globalAlpha = 1;
      });
      // bokeh
      this.bokeh.forEach(b => { b.y -= b.sp * dt * (.4 + L.energy); if (b.y < -20) b.y = H + 20; g.globalAlpha = Math.min(1, .35 + .5 * Math.sin(time * 1.3 + b.ph) + L.high * .5) * .35; g.drawImage(this.glow[b.col], b.x - b.r * 1.6, b.y - b.r * 1.6, b.r * 3.2, b.r * 3.2); }); g.globalAlpha = 1;
      // lydbølger fra høyttalerne
      for (let i = this.waves.length - 1; i >= 0; i--) {
        const w = this.waves[i]; w.life += dt; if (w.life > .9) { this.waves.splice(i, 1); continue; }
        const k = w.life / .9, r = 20 + k * 190; g.strokeStyle = `rgba(215,168,255,${(1 - k) * .5})`; g.lineWidth = 3 * (1 - k) + 1;
        g.beginPath(); g.arc(w.x, w.y, r, w.dir > 0 ? -1.05 : Math.PI - 1.05, w.dir > 0 ? 1.05 : Math.PI + 1.05); g.stroke();
        g.strokeStyle = `rgba(255,201,74,${(1 - k) * .3})`; g.beginPath(); g.arc(w.x, w.y, r * .72, w.dir > 0 ? -.95 : Math.PI - .95, w.dir > 0 ? .95 : Math.PI + .95); g.stroke();
      }
      g.restore();
      TOWERS.forEach(t => this.drawTowerCones(g, t.x, L, time));
      this.drawDisco(g, L, time);
      this.drawEQ(g, L, time);
    },
    drawTowerCones(g, x, L, time) {
      const cx = x + TOWER.w / 2, y0 = TOWER.y;
      const cone = (cy, r, lvl, col) => {
        const k = 1 + lvl * .1; g.save(); g.translate(cx, cy);
        g.fillStyle = '#0a0518'; g.beginPath(); g.arc(0, 0, r + 3, 0, 7); g.fill(); g.strokeStyle = '#9c6cff'; g.lineWidth = 2; g.stroke();
        const gr = g.createRadialGradient(-r * .2, -r * .2, 1, 0, 0, r * k); gr.addColorStop(0, col[0]); gr.addColorStop(.6, col[1]); gr.addColorStop(1, '#120a2a'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * (.9 + lvl * .06), 0, 7); g.fill();
        g.strokeStyle = 'rgba(210,170,255,.28)'; g.lineWidth = 1.4; for (let i = 1; i < 3; i++) { g.beginPath(); g.arc(0, 0, r * (.28 + i * .25) * k, 0, 7); g.stroke(); }
        const dc = g.createRadialGradient(0, 0, 0, 0, 0, r * .3 * k); dc.addColorStop(0, `rgba(255,${201 + lvl * 50 | 0},${120 + lvl * 120 | 0},${.7 + lvl * .3})`); dc.addColorStop(1, 'rgba(255,201,74,0)'); g.fillStyle = dc; g.beginPath(); g.arc(0, 0, r * .42 * k, 0, 7); g.fill();
        g.restore();
      };
      // horn/tweeter
      const hy = y0 + 46, hl = L.high; g.save(); g.translate(cx, hy); g.fillStyle = '#0a0518'; g.beginPath(); g.moveTo(-30, -16); g.lineTo(30, -16); g.lineTo(22, 20); g.lineTo(-22, 20); g.closePath(); g.fill(); g.strokeStyle = '#ffc94a'; g.lineWidth = 2; g.stroke();
      const hg = g.createRadialGradient(0, 2, 1, 0, 2, 20); hg.addColorStop(0, `rgba(255,230,160,${.5 + hl * .5})`); hg.addColorStop(1, 'rgba(155,92,255,.1)'); g.fillStyle = hg; g.fillRect(-20, -12, 40, 28); g.restore();
      cone(y0 + 122, 30, L.mid, ['#b98bff', '#5a2fb5']); cone(y0 + 192, 30, L.mid * .9 + L.beat * .1, ['#b98bff', '#5a2fb5']);
      cone(y0 + 310, 36, L.bass + L.beat * .25, ['#d1a8ff', '#6a33d0']);
      // LED-nivåindikator
      const segs = 14, lit = Math.round(L.energy * segs * 1.3); for (let i = 0; i < segs; i++) { const on = i < lit; g.fillStyle = on ? (i > segs * .75 ? '#ff456b' : i > segs * .5 ? '#ffc94a' : '#35ef83') : 'rgba(255,255,255,.07)'; g.fillRect(x + 12 + i * 5.2, y0 + TOWER.h - 30, 3.6, 10); }
    },
    drawDisco(g, L, time) {
      const d = this.disco; g.save();
      g.strokeStyle = '#8f6fd8'; g.lineWidth = 2; g.beginPath(); g.moveTo(d.x, 20); g.lineTo(d.x, d.y - d.r); g.stroke();
      g.shadowColor = '#c9a0ff'; g.shadowBlur = 24 + L.beat * 20;
      const bg = g.createRadialGradient(d.x - 10, d.y - 10, 3, d.x, d.y, d.r); bg.addColorStop(0, '#f1e6ff'); bg.addColorStop(.6, '#8d6cd8'); bg.addColorStop(1, '#3a2275'); g.fillStyle = bg; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); g.shadowBlur = 0;
      g.save(); g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.clip();
      const rot = time * .6; for (let la = -4; la <= 4; la++) for (let lo = 0; lo < 14; lo++) {
        const lat = la / 5 * Math.PI / 2, lon = lo / 14 * Math.PI * 2 + rot; const z = Math.cos(lat) * Math.cos(lon); if (z < 0) continue;
        const px = d.x + Math.cos(lat) * Math.sin(lon) * d.r, py = d.y + Math.sin(lat) * d.r, sz = 5.5 * z + 1;
        const br = .25 + .75 * Math.abs(Math.sin(lo * 1.7 + la * 2.3 + time * 3)); g.fillStyle = `rgba(${br > .8 ? '255,240,200' : '200,170,255'},${br * .85})`; g.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
      g.restore();
      g.strokeStyle = 'rgba(20,8,50,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.stroke();
      // refleksprikker rundt i rommet
      g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = rot * 1.7 + i * .52, rr_ = 120 + (i * 53) % 220; const px = d.x + Math.cos(a) * rr_, py = d.y + 20 + Math.sin(a) * rr_ * .7; if (px > FIELD.x - 8 && px < FIELD.x + FIELD.w + 8 && py > FIELD.y - 8 && py < FIELD.y + FIELD.h + 8) continue; g.fillStyle = `rgba(255,${220 - i * 8},255,${.12 + L.high * .25})`; g.beginPath(); g.arc(px, py, 3 + (i % 3), 0, 7); g.fill(); }
      g.restore();
    },
    drawEQ(g, L, time) {
      const x0 = FIELD.x, y0 = FIELD.y + FIELD.h + 12, n = 32, bw = FIELD.w / n;
      g.save();
      for (let i = 0; i < n; i++) {
        const v = Math.max(.04, B.Audio.bars[i]), h = 4 + v * 26, x = x0 + i * bw + 2;
        const gr = g.createLinearGradient(0, y0 + 30, 0, y0 + 30 - h); gr.addColorStop(0, '#5a24ad'); gr.addColorStop(.7, '#9b5cff'); gr.addColorStop(1, '#ffc94a');
        g.fillStyle = gr; g.fillRect(x, y0 + 30 - h, bw - 4, h);
        g.fillStyle = 'rgba(155,92,255,.18)'; g.fillRect(x, y0 + 32, bw - 4, h * .35);   // refleks
      }
      g.restore();
    },

    /* ---------- spillefeltet (dynamisk lag) ---------- */
    drawField(g, L, time, mood) {
      const f = FIELD, c = C.CELL;
      // dansegulv-puls
      g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip();
      const cols = [[155, 92, 255], [90, 130, 255], [155, 92, 255], [255, 201, 74]];
      for (let y = 0; y < C.ROWS; y++) {
        const gr = g.createLinearGradient(f.x, 0, f.x + f.w, 0);
        for (let i = 0; i <= 14; i++) { const x = i * 2, w = Math.sin(time * 1.6 + x * .45 + y * .38) * .5 + .5, a = .012 + w * .03 + L.bass * .02 * (w + .2) + L.beat * .012, c = cols[(i + y) % 7 === 0 ? 3 : (i + y) % 3 === 0 ? 1 : 0]; gr.addColorStop(i / 14, `rgba(${c[0]},${c[1]},${c[2]},${a})`); }
        g.fillStyle = gr; g.fillRect(f.x, f.y + y * c, f.w, c);
      }
      if (mood === 'danger') { g.fillStyle = `rgba(255,40,90,${.05 + .05 * Math.sin(time * 9)})`; g.fillRect(f.x, f.y, f.w, f.h); }
      g.restore();
    },
    buildFrameGlow() {
      const f = FIELD, m = 60, c = B.Assets.canvas(f.w + m * 2, f.h + m * 2), g = c.getContext('2d');
      g.shadowColor = 'rgba(155,92,255,1)'; g.shadowBlur = 26; g.strokeStyle = 'rgba(190,140,255,.95)'; g.lineWidth = 3; g.strokeRect(m - 4, m - 4, f.w + 8, f.h + 8);
      g.shadowColor = 'rgba(255,201,74,1)'; g.shadowBlur = 12; g.strokeStyle = '#ffc94a'; g.lineWidth = 2; g.strokeRect(m - 9, m - 9, f.w + 18, f.h + 18);
      return c;
    },
    drawFieldFrame(g, L, time) {
      const f = FIELD; g.save();
      g.globalAlpha = .55 + L.bass * .35 + L.beat * .1; g.drawImage(this.frameGlow, f.x - 60, f.y - 60); g.globalAlpha = 1;
      g.fillStyle = '#ffc94a';
      [[-9, -9], [f.w + 9, -9], [-9, f.h + 9], [f.w + 9, f.h + 9]].forEach(([dx, dy]) => { g.beginPath(); g.arc(f.x + dx, f.y + dy, 6, 0, 7); g.fill(); g.strokeStyle = '#150832'; g.lineWidth = 2; g.stroke(); });
      const per = 2 * (f.w + f.h + 36), n = 64; for (let i = 0; i < n; i++) { const p = ((i / n) * per + time * 90) % per; const lit = (i + Math.floor(time * 6)) % 4 === 0; let x, y, w = f.w + 18, h = f.h + 18; if (p < w) { x = f.x - 9 + p; y = f.y - 9; } else if (p < w + h) { x = f.x + f.w + 9; y = f.y - 9 + (p - w); } else if (p < 2 * w + h) { x = f.x + f.w + 9 - (p - w - h); y = f.y + f.h + 9; } else { x = f.x - 9; y = f.y + f.h + 9 - (p - 2 * w - h); } g.fillStyle = lit ? 'rgba(255,240,190,.95)' : 'rgba(255,201,74,.25)'; g.beginPath(); g.arc(x, y, lit ? 2.6 : 1.8, 0, 7); g.fill(); }
      g.restore();
    },
    cellCenter(cx, cy) { return { x: FIELD.x + (cx + .5) * C.CELL, y: FIELD.y + (cy + .5) * C.CELL }; }
  };
  B.Arena = Arena;
})();
