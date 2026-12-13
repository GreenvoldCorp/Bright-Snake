/* ===== Gjenstander: vektortegnet grafikk (ingen emoji) =====
   Positive (grønn markering): sprøyte, pille, kniv.   Negative (rød markering): salat, bok, vann. */
(function () {
  const B = window.BS;
  const OUT = '#170a33';

  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }

  const DRAW = {
    syringe(g) {
      g.rotate(-Math.PI / 4.2); g.lineJoin = 'round'; g.lineWidth = 1.8; g.strokeStyle = OUT;
      // nål
      g.fillStyle = '#dfe6f5'; g.fillRect(-23, -.9, 11, 1.8); g.strokeRect(-23, -.9, 11, 1.8);
      // feste (gull)
      g.fillStyle = '#ffc94a'; rr(g, -14, -3.4, 4.5, 6.8, 1.5); g.fill(); g.stroke();
      // sylinder
      const gr = g.createLinearGradient(0, -5, 0, 5); gr.addColorStop(0, '#f6fbff'); gr.addColorStop(.5, '#c8dcf7'); gr.addColorStop(1, '#8fb0e0');
      g.fillStyle = gr; rr(g, -10, -5, 20, 10, 2.2); g.fill(); g.stroke();
      // væske
      g.fillStyle = '#b45cff'; rr(g, -8.6, -2.6, 12, 5.2, 1.3); g.fill();
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-8, -2.4, 11, 1.2);
      // skala
      g.strokeStyle = 'rgba(23,10,51,.7)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(-4 + i * 4, -5); g.lineTo(-4 + i * 4, -3.2); } g.stroke();
      g.strokeStyle = OUT; g.lineWidth = 1.8;
      // flens + stempel
      g.fillStyle = '#e8eefc'; rr(g, 9.5, -7.2, 3.4, 14.4, 1.4); g.fill(); g.stroke();
      g.fillStyle = '#cfd8ee'; g.fillRect(12.9, -1.6, 7, 3.2); g.strokeRect(12.9, -1.6, 7, 3.2);
      g.fillStyle = '#ffc94a'; rr(g, 19.5, -5, 3.2, 10, 1.4); g.fill(); g.stroke();
    },
    pill(g) {
      g.rotate(-Math.PI / 5); g.lineJoin = 'round'; g.lineWidth = 1.9; g.strokeStyle = OUT;
      const w = 27, h = 13, r = h / 2;
      // venstre (gull)
      g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.clip();
      let gl = g.createLinearGradient(0, -h / 2, 0, h / 2); gl.addColorStop(0, '#ffe28a'); gl.addColorStop(1, '#d99a1c'); g.fillStyle = gl; g.fillRect(-w / 2, -h / 2, w / 2, h);
      let gp = g.createLinearGradient(0, -h / 2, 0, h / 2); gp.addColorStop(0, '#c59bff'); gp.addColorStop(1, '#6a2fc9'); g.fillStyle = gp; g.fillRect(0, -h / 2, w / 2, h);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-w / 2 + 3, -h / 2 + 1.6, w - 6, 2.2);
      g.fillStyle = 'rgba(20,6,50,.25)'; g.fillRect(-w / 2, h / 2 - 3, w, 3);
      g.restore();
      g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, r); g.stroke();
      g.beginPath(); g.moveTo(0, -h / 2); g.lineTo(0, h / 2); g.lineWidth = 1.3; g.stroke();
    },
    knife(g) {
      g.rotate(-Math.PI / 4); g.lineJoin = 'round'; g.lineWidth = 1.8; g.strokeStyle = OUT;
      // blad
      const bl = g.createLinearGradient(0, -6, 0, 6); bl.addColorStop(0, '#ffffff'); bl.addColorStop(.5, '#d3dcef'); bl.addColorStop(1, '#8c9cc0');
      g.fillStyle = bl; g.beginPath(); g.moveTo(-4, -5.5); g.lineTo(13, -5.5); g.quadraticCurveTo(22, -4.5, 24, 3.5); g.lineTo(-4, 3.5); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(23,10,51,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-2, 0); g.lineTo(18, 0); g.stroke();
      // tvinge (gull)
      g.strokeStyle = OUT; g.lineWidth = 1.8; g.fillStyle = '#ffc94a'; g.fillRect(-7, -6.4, 3.4, 10.8); g.strokeRect(-7, -6.4, 3.4, 10.8);
      // skaft
      const hg = g.createLinearGradient(0, -5, 0, 5); hg.addColorStop(0, '#9b5cff'); hg.addColorStop(1, '#4b1f8f');
      g.fillStyle = hg; rr(g, -21, -5.2, 14.5, 9.6, 3); g.fill(); g.stroke();
      g.fillStyle = '#ffc94a'; for (const x of [-17.5, -13, -8.8]) { g.beginPath(); g.arc(x, -.3, 1.2, 0, 7); g.fill(); }
    },
    salad(g) {
      g.lineJoin = 'round'; g.lineWidth = 1.8; g.strokeStyle = OUT;
      // blader
      const leaf = (x, y, r, c1, c2, a) => { g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r, r * .62, 0, 0, 7); g.fill(); g.stroke(); g.strokeStyle = 'rgba(23,60,30,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r * .7, 0); g.lineTo(r * .7, 0); g.stroke(); g.restore(); g.strokeStyle = OUT; g.lineWidth = 1.8; };
      leaf(-6, -6, 7, '#9dec6b', '#3da94a', -.6); leaf(6, -7, 7, '#b6f27a', '#43b24f', .7); leaf(0, -9, 6.5, '#7fe063', '#2f9a45', 0);
      // tomat + agurk
      g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(-8, -1.5, 3.8, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-9.8, -3.6, 2, 1.2);
      g.fillStyle = '#c6f0a0'; g.beginPath(); g.arc(7.5, -1.5, 3.6, 0, 7); g.fill(); g.stroke();
      // bolle
      const bg = g.createLinearGradient(0, 0, 0, 12); bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#cdb8f5');
      g.fillStyle = bg; g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-13, 12, 0, 12); g.quadraticCurveTo(13, 12, 14, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#ffc94a'; g.fillRect(-13.4, -1.4, 26.8, 2.6); g.strokeRect(-13.4, -1.4, 26.8, 2.6);
    },
    book(g) {
      g.lineJoin = 'round'; g.lineWidth = 1.8; g.strokeStyle = OUT; g.translate(0, 1);
      // nederste bok
      g.fillStyle = '#4b1f8f'; rr(g, -13, 3, 26, 7, 1.5); g.fill(); g.stroke(); g.fillStyle = '#ffc94a'; g.fillRect(-9, 5.6, 18, 1.6);
      g.fillStyle = '#f4ead2'; g.fillRect(-12, 3.6, 2, 5.8);
      // øverste bok (skrå)
      g.save(); g.rotate(-.09); const cg = g.createLinearGradient(0, -12, 0, 2); cg.addColorStop(0, '#4f7cff'); cg.addColorStop(1, '#2f3fb5');
      g.fillStyle = cg; rr(g, -12, -11, 24, 14, 2); g.fill(); g.stroke();
      g.fillStyle = '#1d2a80'; g.fillRect(-12, -11, 4.5, 14);
      g.fillStyle = '#ffc94a'; g.fillRect(-4.2, -8, 13, 2.2); g.fillRect(-4.2, -3.8, 9, 1.8);
      g.fillStyle = '#f4ead2'; g.fillRect(-9, 3, 21, 1.6); g.restore();
    },
    water(g) {
      g.lineJoin = 'round'; g.lineWidth = 1.9; g.strokeStyle = OUT; g.translate(0, 1);
      const gr = g.createLinearGradient(-9, -12, 9, 11); gr.addColorStop(0, '#a8ecff'); gr.addColorStop(.55, '#39b4ff'); gr.addColorStop(1, '#1a63d6');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -14); g.bezierCurveTo(4, -7, 11, -2, 11, 4); g.bezierCurveTo(11, 10, 6, 13, 0, 13); g.bezierCurveTo(-6, 13, -11, 10, -11, 4); g.bezierCurveTo(-11, -2, -4, -7, 0, -14); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-4.6, 3, 2.2, 4.4, .25, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(4, 8, 1.6, 0, 7); g.fill();
    }
  };

  /* Marker (ring/skilt) rundt en gjenstand. Positiv = rund grønn ring med «+», negativ = rødt diamantskilt med «×». */
  function marker(g, good, t, s, alpha) {
    const pulse = .5 + .5 * Math.sin(t * 4);
    g.save();
    const col = good ? '53,239,131' : '255,69,107';
    // glød
    const gr = g.createRadialGradient(0, 0, 4, 0, 0, 22 * s); gr.addColorStop(0, `rgba(${col},${.28 + .12 * pulse})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 22 * s, 0, 7); g.fill();
    g.lineWidth = 2.6 + pulse * .8; g.strokeStyle = `rgba(${col},${.95 * alpha})`;
    if (good) { g.beginPath(); g.arc(0, 0, 15.5 * s, 0, 7); g.stroke(); }
    else { g.beginPath(); const r = 16.5 * s; g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); g.stroke(); }
    // merke øverst til høyre
    g.translate(11.5 * s, -11.5 * s);
    g.fillStyle = good ? '#1fd470' : '#ee2f58'; g.strokeStyle = '#0b0420'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 5.4, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 1.9; g.lineCap = 'round'; g.beginPath();
    if (good) { g.moveTo(-2.6, 0); g.lineTo(2.6, 0); g.moveTo(0, -2.6); g.lineTo(0, 2.6); } else { g.moveTo(-2.2, -2.2); g.lineTo(2.2, 2.2); g.moveTo(2.2, -2.2); g.lineTo(-2.2, 2.2); }
    g.stroke();
    g.restore();
  }

  B.Items = {
    /* it: {kind, good, born...}; x,y = midtpunkt i px; t = tid i sekunder; life = 0..1 «pop» ved spawn; blink = true når negativ er i ferd med å forsvinne */
    draw(g, it, x, y, t, o) {
      o = o || {}; const s = (o.size || 36) / 36, pop = o.pop == null ? 1 : o.pop, blink = o.blink && Math.floor(t * 8) % 2 === 0;
      if (blink) return;
      g.save(); g.translate(x, y);
      const bob = Math.sin(t * 3 + it.id * 1.7) * 1.6;
      const sc = (pop < 1 ? B.U.easeOutBack(pop) : 1) * s * 1.12;
      g.scale(sc, sc);
      marker(g, it.good, t + it.id, 1, 1);
      g.translate(0, bob); g.rotate(Math.sin(t * 2 + it.id) * .06);
      DRAW[it.kind](g);
      g.restore();
    },
    /* ikon til menyer */
    icon(kind, size, good) {
      const c = B.Assets.canvas(size * 2, size * 2), g = c.getContext('2d'); g.scale(2, 2); g.translate(size / 2, size / 2);
      const sc = size / 40; g.scale(sc, sc); marker(g, good, 0, 1, 1); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 3; DRAW[kind](g); c.style.width = size + 'px'; c.style.height = size + 'px'; return c;
    },
    DRAW
  };
})();
