/* ===== Bright: hode (ekte portrett med tilstander) + rund, lilla slangekropp med gullspor ===== */
(function () {
  const B = window.BS, U = B.U, C = B.CFG;
  const HEAD_H = 94;                   // høyde på hodet i px (hår → hals)
  const BODY_R = 15.8;                 // kroppsradius
  // Ansiktsgeometri i kildebildets koordinater (876 × 1181)
  const G = { seamY: 768, mouthX: 438, mouthHalfW: 84, eyeL: [307, 530], eyeR: [558, 527], eyeR_: 44, chinY: 950, neckY: 1120, w: 876, h: 1181, cx: 438 };

  /* Munn-/kjeveåpning: øvre del (til munnlinjen) står i ro, nedre del senkes. Gapet fylles med ett strukket pikselrad
     fra bildet (bevarer kontur/hudfarge) + mørk munnhule, tenner og tunge. */
  function drawFace(g, A, open, o) {
    const k = A.k, pad = A.baked.pad, img = A.baked.canvas, sy = G.seamY * k + pad;
    const W = img.width, Hh = img.height, d = open * k;        // d i bildepiksler
    g.save();
    // øvre del
    g.drawImage(img, 0, 0, W, sy, 0, 0, W, sy);
    if (d > .5) {
      // gap: strukket rad
      g.drawImage(img, 0, sy - 1, W, 1, 0, sy - 1, W, d + 1.5);
      // munnhule
      const mx = G.mouthX * k + pad, hw = G.mouthHalfW * k * (1 + open / 160), top = sy - 1.5 * k, h = d + 5 * k;
      g.fillStyle = '#2a0a1c'; g.beginPath(); g.ellipse(mx, sy + d / 2 - .5 * k, hw, Math.max(1, d / 2 + 4 * k), 0, 0, 7); g.fill();
      // tenner øverst
      if (o.teeth !== false) { g.save(); g.beginPath(); g.ellipse(mx, sy + d / 2 - .5 * k, hw, Math.max(1, d / 2 + 4 * k), 0, 0, 7); g.clip(); g.fillStyle = '#fbf7ef'; g.fillRect(mx - hw, sy - 3 * k, hw * 2, Math.min(d * .42 + 6 * k, 30 * k)); g.fillStyle = 'rgba(40,10,30,.4)'; g.fillRect(mx - hw, sy + Math.min(d * .42 + 3 * k, 27 * k), hw * 2, 2 * k); g.restore(); }
      // tunge nederst
      if (open > 26) { g.save(); g.beginPath(); g.ellipse(mx, sy + d / 2 - .5 * k, hw, Math.max(1, d / 2 + 4 * k), 0, 0, 7); g.clip(); g.fillStyle = '#e0607a'; g.beginPath(); g.ellipse(mx, sy + d + 2 * k, hw * .55, d * .38, 0, 0, 7); g.fill(); g.restore(); }
    }
    // nedre del (kjeve) – forskjøvet nedover
    g.drawImage(img, 0, sy, W, Hh - sy, 0, sy + d, W, Hh - sy);
    g.restore();
  }

  const MOODS = { normal: 1, happy: 1, surprised: 1, eating: 1, dead: 1 };

  B.Bright = {
    HEAD_H, BODY_R,
    /* Tegner hodet. st: {mood, moodT, dir, t, bass, dead} – posisjon x,y = hodets rutesenter. */
    drawHead(g, x, y, st, size) {
      const A = B.Assets.bright; if (!A) return;
      const H = size || HEAD_H, f = H / G.h, k = A.k, pad = A.baked.pad;
      const t = st.t || 0, mood = st.mood || 'normal', mt = st.moodT || 0, dir = st.dir || { x: 1, y: 0 };
      // retning: ansiktet vris litt mot kjøreretningen (skråstilling, forskyvning, lett kompresjon) – portrettet forblir gjenkjennelig
      let ox = dir.x * 2.6, oy = dir.y * 2.2, rot = dir.x * .09, sx = dir.x ? .95 : 1, sy = dir.y < 0 ? .965 : 1;
      oy += Math.sin(t * 5.2) * .6; const pulse = 1 + (st.bass || 0) * .035;
      let open = 0, eyeX = false, stars = false, wow = false, teeth = true;
      if (mood === 'happy') { const e = Math.max(0, 1 - mt / .9); open = 22 * e + 16; oy -= Math.abs(Math.sin(mt * 14)) * 3 * e; rot += Math.sin(mt * 18) * .05 * e; }
      else if (mood === 'eating') { const ph = mt / .16, w = Math.max(0, Math.sin(ph * Math.PI)); open = 18 + 46 * w; sx *= 1 - .03 * w; sy *= 1 + .03 * w; }
      else if (mood === 'surprised') { const e = U.easeOutBack(Math.min(1, mt / .18)); open = 96 * e; sx *= 1 + .07 * e; sy *= 1 + .09 * e; oy -= 3 * e; teeth = false; wow = true; }
      else if (mood === 'dead') { open = 70; eyeX = true; stars = true; rot += .2 + Math.sin(t * 6) * .05; teeth = false; }
      // glød bak hodet
      g.save(); g.translate(x + ox, y + oy);
      const gcol = mood === 'dead' ? '120,120,150' : (mood === 'surprised' ? '255,201,74' : '155,92,255');
      const gl = g.createRadialGradient(0, 0, 8, 0, 0, 58); gl.addColorStop(0, `rgba(${gcol},.38)`); gl.addColorStop(1, `rgba(${gcol},0)`); g.fillStyle = gl; g.fillRect(-60, -60, 120, 120);
      g.rotate(rot); g.scale(sx * pulse, sy * pulse);
      g.scale(f / k, f / k); g.translate(-(G.cx * k + pad), -(640 * k + pad));    // origo = ansiktets midtpunkt
      if (mood === 'dead') g.filter = 'grayscale(.75) brightness(.9)';
      drawFace(g, A, open, { teeth });
      g.filter = 'none';
      if (eyeX) {
        g.strokeStyle = '#150832'; g.lineWidth = 12 * k; g.lineCap = 'round';
        for (const e of [G.eyeL, G.eyeR]) { const ex = e[0] * k + pad, ey = e[1] * k + pad, r = 30 * k; g.beginPath(); g.moveTo(ex - r, ey - r); g.lineTo(ex + r, ey + r); g.moveTo(ex + r, ey - r); g.lineTo(ex - r, ey + r); g.stroke(); }
      }
      // krage: lilla sylinder med gullkanter som dekker halssnittet og binder hodet til slangekroppen
      const cx = G.cx * k + pad, top = 1062 * k + pad, bot = 1150 * k + pad, hw = 258 * k, ry = 40 * k, dead = mood === 'dead';
      const O = 11 * k;
      g.fillStyle = '#150832'; g.beginPath(); g.rect(cx - hw - O, top, hw * 2 + O * 2, bot - top); g.fill(); g.beginPath(); g.ellipse(cx, bot, hw + O, ry + O, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, top, hw + O, ry + O, 0, Math.PI, 0, true); g.fill();
      const cg = g.createLinearGradient(cx - hw, 0, cx + hw, 0); cg.addColorStop(0, dead ? '#4a4660' : '#4a1d96'); cg.addColorStop(.3, dead ? '#9a96aa' : '#b98bff'); cg.addColorStop(.7, dead ? '#6d6a80' : '#8a4de0'); cg.addColorStop(1, dead ? '#3a364e' : '#3a1580');
      g.fillStyle = cg; g.fillRect(cx - hw, top, hw * 2, bot - top); g.beginPath(); g.ellipse(cx, bot, hw, ry, 0, 0, 7); g.fill();
      g.strokeStyle = dead ? '#b4aaa0' : '#ffc94a'; g.lineWidth = 13 * k; g.lineCap = 'round';
      g.beginPath(); g.ellipse(cx, top, hw, ry, 0, 0, Math.PI); g.stroke();
      g.lineWidth = 8 * k; g.beginPath(); g.ellipse(cx, (top + bot) / 2 + 6 * k, hw, ry, 0, .1, Math.PI - .1); g.stroke();
      g.restore();
      if (wow && mt < 1.1) { g.save(); g.translate(x + 28, y - 36 - Math.min(10, mt * 40)); g.globalAlpha = Math.max(0, 1 - mt / 1.1); g.font = '900 26px Bahnschrift, "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#150832'; g.strokeText('!', 0, 0); g.fillStyle = '#ffc94a'; g.fillText('!', 0, 0); g.restore(); }
      if (stars) for (let i = 0; i < 4; i++) { const a = t * 4 + i * Math.PI / 2; star(g, x + Math.cos(a) * 32, y - 44 + Math.sin(a) * 8, 5.5, '#ffc94a'); }
      if (mood === 'happy' && mt < .9) for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.28 + mt * 6; star(g, x + Math.cos(a) * (30 + mt * 14), y - 8 + Math.sin(a) * (28 + mt * 12), Math.max(1, 4 - mt * 2.5), '#fff2b0'); }
    },
    /* Slangekroppen. pts = [{x,y}] fra hode til hale (piksler, interpolert). dead = 0..1 */
    drawBody(g, pts, st) {
      if (pts.length < 2) return;
      const t = st.t || 0, bass = st.bass || 0, dead = st.dead || 0;
      // 1) glatt polylinje (Chaikin) og jevn resampling
      let P = pts.map(p => ({ x: p.x, y: p.y }));
      for (let it = 0; it < 2; it++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; Q.push({ x: a.x * .75 + b.x * .25, y: a.y * .75 + b.y * .25 }, { x: a.x * .25 + b.x * .75, y: a.y * .25 + b.y * .75 }); } Q.push(P[P.length - 1]); P = Q; }
      const step = 4.5, S = []; let carry = 0, dist = 0; S.push({ x: P[0].x, y: P[0].y, d: 0 });
      for (let i = 0; i < P.length - 1; i++) {
        let a = P[i], b = P[i + 1], seg = Math.hypot(b.x - a.x, b.y - a.y); if (seg < 1e-6) continue;
        let pos = step - carry; while (pos <= seg) { const f = pos / seg; S.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, d: dist + pos }); pos += step; }
        carry = seg - (pos - step); dist += seg;
      }
      const total = dist; const last = P[P.length - 1]; S.push({ x: last.x, y: last.y, d: total });
      const n = S.length, tailLen = Math.min(78, total * .42);
      const rad = (s) => { const fromTail = total - s.d; let r = BODY_R; if (fromTail < tailLen) r = BODY_R * (.34 + .66 * Math.pow(fromTail / tailLen, .6)); return r; };
      // farger (blekner ved Game Over)
      const mix = (c1, c2, f) => c1.map((v, i) => Math.round(v + (c2[i] - v) * f));
      const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
      const cOut = rgb(mix([21, 8, 50], [28, 24, 40], dead)), cDark = rgb(mix([88, 36, 168], [92, 88, 112], dead)), cMid = rgb(mix([128, 66, 226], [128, 122, 150], dead)), cLite = mix([190, 140, 255], [190, 186, 205], dead);
      // 2) lag
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      const circles = (fn, off, scl) => { g.beginPath(); for (let i = n - 1; i >= 0; i--) { const s = S[i], r = rad(s) * scl + (off.r || 0); const px = s.x + (off.x || 0), py = s.y + (off.y || 0); g.moveTo(px + r, py); g.arc(px, py, r, 0, 6.2832); } fn(); };
      g.fillStyle = cOut; circles(() => g.fill(), { r: 2.8 }, 1);
      g.fillStyle = cDark; circles(() => g.fill(), {}, 1);
      g.fillStyle = cMid; circles(() => g.fill(), { x: -1.2, y: -2.2 }, .82);
      g.fillStyle = `rgba(${cLite[0]},${cLite[1]},${cLite[2]},${.45 + bass * .25})`; circles(() => g.fill(), { x: -3, y: -5 }, .42);
      // 3) gullspor (tverrgående bånd) – lysere ved bass
      const bandGap = 27; g.lineWidth = 3.2; const gold = dead > .5 ? 'rgba(170,160,150,.9)' : `rgba(255,${201 + bass * 40 | 0},${74 + bass * 80 | 0},.95)`; g.strokeStyle = gold;
      g.beginPath();
      const phase = (st.scroll || 0);
      for (let i = 2; i < n - 2; i++) {
        const s = S[i]; const m = (s.d - phase) % bandGap; if (m > step || m < 0) continue; if (total - s.d < 14) continue;
        const nx = S[i + 1].x - S[i - 1].x, ny = S[i + 1].y - S[i - 1].y, ln = Math.hypot(nx, ny) || 1, px = -ny / ln, py = nx / ln, r = rad(s) * .86;
        g.moveTo(s.x + px * r, s.y + py * r); g.quadraticCurveTo(s.x + nx / ln * 3.6, s.y + ny / ln * 3.6, s.x - px * r, s.y - py * r);
      }
      if (!dead && bass > .25) { g.save(); g.globalAlpha = bass * .35; g.lineWidth = 7; g.stroke(); g.restore(); }
      g.stroke();
      // små gullprikker på ryggen
      g.fillStyle = dead > .5 ? 'rgba(190,180,170,.9)' : '#fff0b8';
      g.beginPath(); for (let i = 3; i < n - 3; i++) { const s = S[i]; const m = (s.d - phase - bandGap / 2) % bandGap; if (m > step || m < 0 || total - s.d < 20) continue; g.moveTo(s.x - 1 + 2.2, s.y - 1); g.arc(s.x - 1, s.y - 1, 2.2, 0, 7); } g.fill();
      // 4) halespiss (gull)
      const tl = S[n - 1]; g.fillStyle = '#150832'; g.beginPath(); g.arc(tl.x, tl.y, 5.2, 0, 7); g.fill(); g.fillStyle = dead > .5 ? '#9a9aa6' : '#ffc94a'; g.beginPath(); g.arc(tl.x, tl.y, 3.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(tl.x - 1, tl.y - 1.2, 1.1, 0, 7); g.fill();
      g.restore();
      return total;
    }
  };

  function star(g, x, y, r, col) { g.save(); g.translate(x, y); g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 6; g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + Math.PI / 4) * r * .35, Math.sin(a + Math.PI / 4) * r * .35); } g.closePath(); g.fill(); g.restore(); }
  B.Bright.G = G;
})();
