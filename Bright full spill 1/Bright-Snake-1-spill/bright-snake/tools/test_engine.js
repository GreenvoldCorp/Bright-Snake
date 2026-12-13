// Enhetstest av snake-motoren (kjøres med: node tools/test_engine.js)
global.window = global; require('../js/config.js'); const SnakeGame = require('../js/game.js'); const C = BS.CFG;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; } else { fail++; console.log('FEIL:', m); } };
const mk = () => { const g = new SnakeGame(C, Math.random); g.start(); return g; };
// 1) vegg
let g = mk(); let r; for (let i = 0; i < 60 && g.state === 'playing'; i++) r = g.step(); ok(g.state === 'over' && g.deathReason === 'wall', 'vegg gir game over');
// 2) 180-vending avvises
g = mk(); ok(!g.setDirection('left'), 'kan ikke snu 180°'); ok(g.setDirection('up'), 'opp tillatt'); ok(!g.setDirection('down') , 'ned rett etter opp avvist (kø)');
// 3) kø-regler: opp, deretter venstre i samme tick tillatt (kø), ikke direkte reversering
g = mk(); g.setDirection('up'); ok(g.setDirection('left'), 'opp->venstre i kø'); g.step(); g.step(); ok(g.dir.x === -1, 'svinger venstre etter to steg');
// 4) selvkollisjon
g = mk(); g.items = []; g.growth = 6; for (let i = 0; i < 6; i++) g.step(); g.setDirection('up'); g.step(); g.setDirection('left'); g.step(); g.setDirection('down'); g.step(); ok(g.state === 'over' && g.deathReason === 'self', 'egen kropp gir game over (' + g.deathReason + ')');
// 5) positiv gjenstand: poeng + lengre
g = mk(); g.items = [{ id: 99, x: g.head.x + 1, y: g.head.y, good: true, kind: 'pill', born: 0, ttl: Infinity }]; const len0 = g.snake.length; let got = null; g.on('good', d => got = d); g.step();
ok(got && g.score >= 100 && g.snake.length === len0 + 1, 'positiv: poeng og +1 lengde (len ' + g.snake.length + ')');
// 6) negativ gjenstand: feil, ingen forlengelse
g = mk(); g.items = [{ id: 99, x: g.head.x + 1, y: g.head.y, good: false, kind: 'salad', born: 0, ttl: 99 }, { id: 100, x: 0, y: 0, good: true, kind: 'pill', born: 0, ttl: Infinity }]; g.score = 50; const l1 = g.snake.length; g.step();
ok(g.mistakes === 1 && g.snake.length === l1 && g.score === 25, 'negativ: 1 feil, ingen forlengelse, -25 poeng');
// 7) tre negative = game over
g = mk(); for (let i = 0; i < 3; i++) { g.items = g.items.filter(x => x.good); g.items.push({ id: 200 + i, x: g.head.x + g.dir.x, y: g.head.y + g.dir.y, good: false, kind: 'water', born: 0, ttl: 99 }); g.step(); }
ok(g.state === 'over' && g.deathReason === 'mistakes' && g.mistakes === 3, 'tre negative gir game over');
// 8) minst en positiv alltid, også etter mange steg
g = mk(); let minGood = 99; for (let i = 0; i < 400; i++) { g.items = g.items.filter(it => !(it.x === g.head.x + g.dir.x && it.y === g.head.y + g.dir.y && !it.good)); if (g.state !== 'playing') { g.reset(); g.start(); } // sving mot vegg
  const h = g.head; if (h.x + g.dir.x >= C.COLS - 1 || h.x + g.dir.x <= 0) g.setDirection(h.y > C.ROWS / 2 ? 'up' : 'down'); else if (h.y + g.dir.y >= C.ROWS - 1 || h.y + g.dir.y <= 0) g.setDirection(h.x > C.COLS / 2 ? 'left' : 'right');
  g.step(); minGood = Math.min(minGood, g.items.filter(i => i.good).length); }
ok(minGood >= 1, 'alltid minst en positiv gjenstand (min=' + minGood + ')');
// 9) gjenstander overlapper aldri slange / hverandre
g = mk(); let bad = 0; for (let i = 0; i < 300; i++) { if (g.state !== 'playing') { g.reset(); g.start(); } const h = g.head; if (h.x + g.dir.x >= C.COLS || h.x + g.dir.x < 0 || h.y + g.dir.y >= C.ROWS || h.y + g.dir.y < 0) g.setDirection(h.y > 8 ? 'up' : 'down'); g.step(); const seen = new Set(); g.items.forEach(it => { const k = it.x + ',' + it.y; if (seen.has(k) || g.snake.some(s => s.x === it.x && s.y === it.y)) bad++; seen.add(k); }); }
ok(bad === 0, 'ingen overlappende gjenstander (' + bad + ')');
// 10) halen flytter seg: å gå inn i rutedn hvor halen var er lov uten vekst
g = mk(); g.items = []; g.snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }]; g.dir = { x: 0, y: -1 }; g.queue = []; g.setDirection('left'); g.step(); ok(g.state === 'playing', 'hale-rute er lov når slangen ikke vokser');
// 11) highscore
g = mk(); g.items = [{ id: 1, x: g.head.x + 1, y: g.head.y, good: true, kind: 'knife', born: 0, ttl: Infinity }]; g.step(); ok(g.high === g.score && g.high >= 100, 'highscore oppdateres');
// 12) hastighet øker, men har bunn
g = mk(); for (let i = 0; i < 100; i++) { g.items = [{ id: i, x: g.head.x + g.dir.x, y: g.head.y + g.dir.y, good: true, kind: 'pill', born: 0, ttl: Infinity }]; if (g.head.x + g.dir.x >= C.COLS - 1) { g.setDirection('down'); } g.step(); if (g.state !== 'playing') break; }
ok(g.tickMs >= C.MIN_TICK && g.tickMs < C.START_TICK, 'hastighet øker med bunn (' + g.tickMs.toFixed(1) + ')');
console.log(`Motor-test: ${pass} bestått, ${fail} feilet`); process.exit(fail ? 1 : 0);
