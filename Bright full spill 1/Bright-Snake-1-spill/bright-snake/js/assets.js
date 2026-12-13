/* ===== Grafikkressurser: laster og forbehandler sprites ===== */
(function () {
  const B = window.BS;
  const pending = [];
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img); img.onerror = () => reject(new Error('Kunne ikke laste ' + src));
      img.src = src;
    });
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

  /* Bake et lag: mørk kontur + lysfarge (lilla ambient lys) + valgfri bunn-fade.
     opt: scale, outline (px), tintTop/tintBottom (rgba), yOffset/totalH (for felles lysgradient på tvers av lag),
          cutOutlineTop / cutOutlineBottom (px i bildet uten kontur), fadeFrom/fadeTo (kropp: fades bort mot bunnen), dim (0..1 mørkere bakover) */
  function bake(img, o) {
    const s = o.scale, pad = Math.ceil((o.outline || 0) + 2);
    const w = Math.round(img.width * s), h = Math.round(img.height * s);
    const c = canvas(w + pad * 2, h + pad * 2), g = c.getContext('2d');
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (o.outline) {
      const t = canvas(c.width, c.height), tg = t.getContext('2d'); tg.imageSmoothingQuality = 'high';
      const r = o.outline, n = 16;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; tg.drawImage(img, pad + Math.cos(a) * r, pad + Math.sin(a) * r, w, h); }
      tg.globalCompositeOperation = 'source-in'; tg.fillStyle = o.outlineColor || '#150832'; tg.fillRect(0, 0, t.width, t.height);
      tg.globalCompositeOperation = 'destination-out';
      if (o.cutOutlineTop) tg.fillRect(0, 0, t.width, pad + o.cutOutlineTop * s);
      if (o.cutOutlineBottom) tg.fillRect(0, pad + h - o.cutOutlineBottom * s, t.width, t.height);
      g.drawImage(t, 0, 0);
    }
    g.drawImage(img, pad, pad, w, h);
    // ambient lilla lys (gradient på tvers av hele figuren)
    g.globalCompositeOperation = 'source-atop';
    const y0 = (o.yOffset || 0) * s, tot = (o.totalH || img.height) * s;
    const gr = g.createLinearGradient(0, pad - y0, 0, pad - y0 + tot);
    gr.addColorStop(0, o.tintTop || 'rgba(120,70,230,.16)'); gr.addColorStop(1, o.tintBottom || 'rgba(15,8,50,.50)');
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    // varm/lilla kantlys fra sidene
    const side = g.createLinearGradient(0, 0, c.width, 0);
    side.addColorStop(0, 'rgba(255,170,90,.10)'); side.addColorStop(.25, 'rgba(0,0,0,0)'); side.addColorStop(.75, 'rgba(0,0,0,0)'); side.addColorStop(1, 'rgba(160,90,255,.14)');
    g.fillStyle = side; g.fillRect(0, 0, c.width, c.height);
    if (o.dim) { g.fillStyle = 'rgba(10,4,40,' + o.dim + ')'; g.fillRect(0, 0, c.width, c.height); }
    g.globalCompositeOperation = 'destination-out';
    if (o.fadeFrom != null) {
      const fy0 = pad + o.fadeFrom * s, fy1 = pad + o.fadeTo * s;
      const fg = g.createLinearGradient(0, fy0, 0, fy1); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = fg; g.fillRect(0, fy0, c.width, c.height - fy0);
    }
    g.globalCompositeOperation = 'source-over';
    return { canvas: c, pad, scale: s, w, h };
  }

  B.Assets = {
    crowd: {}, bright: null, ready: false,
    async load(onProgress) {
      const ids = B.CROWD.map(p => p.id);
      let done = 0, total = ids.length * 2 + 1;
      const tick = () => { done++; if (onProgress) onProgress(done / total); };
      const loads = [];
      for (const p of B.CROWD) {
        const m = B.SPRITES[p.id];
        loads.push(Promise.all([loadImage(`assets/crowd/${p.id}_head.png`), loadImage(`assets/crowd/${p.id}_body.png`)]).then(([hd, bd]) => {
          tick(); tick();
          const sc = (p.w * 2.2) / m.w;                                  // bakes i ca. 2.2× visningsstørrelse
          const dim = Math.max(0, .34 - p.depth * .34);                  // figurer bak er litt mørkere
          const showH = p.show * m.h;                                    // synlig del av figuren
          const head = bake(hd, { scale: sc, outline: 3.2, cutOutlineBottom: m.fade + 4, yOffset: 0, totalH: m.h, dim });
          const body = bake(bd, { scale: sc, outline: 3.2, cutOutlineTop: 10, yOffset: m.neckY, totalH: m.h, fadeFrom: Math.max(0, showH - m.neckY - m.h * .16), fadeTo: Math.max(6, showH - m.neckY), dim });
          B.Assets.crowd[p.id] = { head, body, meta: m, cfg: p, sc };
        }));
      }
      loads.push(loadImage('assets/characters/bright_head.png').then(img => {
        tick();
        const k = img.width / 876;
        // Bright: kontur + lett lilla lys. Skjæres i to deler langs munnlinjen for å kunne åpne munnen (spise / overrasket).
        const baked = bake(img, { scale: 1, outline: 5, outlineColor: '#1a0840', tintTop: 'rgba(130,80,255,.05)', tintBottom: 'rgba(20,10,60,.10)' });
        B.Assets.bright = { img, baked, k };
      }));
      await Promise.all(loads);
      this.ready = true;
    },
    loadImage, canvas
  };
})();
