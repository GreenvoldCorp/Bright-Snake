/* ===== Bright Snake – konfigurasjon ===== */
window.BS = window.BS || {};
BS.CFG = {
  W: 1600, H: 900,                         // logisk tegneflate (skaleres til vinduet)
  CELL: 36, COLS: 28, ROWS: 17,            // spillefelt
  FX: 296, FY: 190,                        // spillefeltets øvre venstre hjørne
  START_TICK: 150, MIN_TICK: 72, TICK_STEP: 3.2,   // ms per rute
  MAX_MISTAKES: 3, POINTS: 100, PENALTY: 25,
  COLORS: { purple: '#9b5cff', purpleDeep: '#4b1f8f', purpleDark: '#1d0f3d', navy: '#0b1030', navy2: '#141a4a', gold: '#ffc94a', goldDeep: '#c58a1a', green: '#35ef83', red: '#ff456b', white: '#f7f1ff' },
  STORAGE: { high: 'brightSnake.high', settings: 'brightSnake.settings' }
};
BS.CFG.FW = BS.CFG.COLS * BS.CFG.CELL;     // 1008
BS.CFG.FH = BS.CFG.ROWS * BS.CFG.CELL;     // 612

/* Sanger – rekkefølgen fra den opprinnelige spillelisten */
BS.TRACKS = [
  { id: 'karl-johan', file: 'assets/music/01-karl-johan.mp3', title: 'Karl Johan', artist: '990Bright' },
  { id: 'fjes',       file: 'assets/music/02-fjes.mp3',       title: 'Fjes',       artist: '990Bright, Liquid' },
  { id: 'ben0',       file: 'assets/music/03-ben0.mp3',       title: 'BEN!0',      artist: '990Bright' },
  { id: 'bluetooth',  file: 'assets/music/04-bluetooth.mp3',  title: 'Bluetooth',  artist: '990Bright, 4igner, Strygil' },
  { id: 'maskin',     file: 'assets/music/05-maskin.mp3',     title: 'Maskin',     artist: '990Bright, Strygil' },
  { id: 'evian',      file: 'assets/music/06-evian.mp3',      title: 'Evian',      artist: '990Bright' },
  { id: 'asap',       file: 'assets/music/07-asap.mp3',       title: 'ASAP',       artist: 'Liquid, 990Bright' },
  { id: 'nevada',     file: 'assets/music/08-nevada.mp3',     title: 'Nevada',     artist: '990Bright, Liquid' }
];

/* Publikum: sju personer. Hver har egen plassering, dybde, rytme og dansestil.
   x,y = midt/bunn av figuren, w = visningsbredde, depth 0 (bak) – 1 (foran),
   show = andel av figuren som er synlig (resten fades bort), style = dansestil. */
BS.CROWD = [
  { id: 'julian',   name: 'Julian',   x: 238,  y: 196, w: 118, depth: .15, show: .74, style: 'nod',      speed: 1.00, phase: 0.3, bassSens: .9,  hop: 5,  shoulder: .7, arms: 'pump',  skin: '#e9b48e', sleeve: '#16193a', hand: 'fist' },
  { id: 'hanna',    name: 'Hanna',    x: 192,  y: 408, w: 150, depth: .40, show: .96, style: 'sway',     speed: .82,  phase: 2.1, bassSens: .7,  hop: 4,  shoulder: 0,  arms: 'none',  skin: '#e7b695', sleeve: '#5a3b2c', hand: 'open' },
  { id: 'download', name: 'Download', x: 196,  y: 610, w: 206, depth: .65, show: .92, style: 'headbang', speed: .62,  phase: 4.4, bassSens: 1.1, hop: 3,  shoulder: .5, arms: 'wave',  skin: '#d99a74', sleeve: '#1c2550', hand: 'open' },
  { id: 'selfie',   name: 'Selfie',   x: 168,  y: 908, w: 186, depth: .95, show: .84, style: 'bounce',   speed: 1.18, phase: 1.2, bassSens: 1.0, hop: 14, shoulder: .9, arms: 'none',  skin: '#c98d6d', sleeve: '#c98d6d', hand: 'open' },
  { id: 'pernille', name: 'Pernille', x: 1414, y: 398, w: 148, depth: .35, show: .98, style: 'bounce',   speed: 1.05, phase: 5.2, bassSens: .8,  hop: 9,  shoulder: .8, arms: 'wave',  skin: '#e4ac85', sleeve: '#e4ac85', hand: 'open' },
  { id: 'tuva',     name: 'Tuva',     x: 1426, y: 618, w: 162, depth: .70, show: .84, style: 'skank',    speed: .92,  phase: 3.3, bassSens: 1.0, hop: 7,  shoulder: 1,  arms: 'wave',  skin: '#e8b998', sleeve: '#e8b998', hand: 'open' },
  { id: 'mathias',  name: 'Mathias',  x: 1440, y: 912, w: 198, depth: .98, show: .90, style: 'headbang', speed: .75,  phase: .7,  bassSens: 1.2, hop: 6,  shoulder: .4, arms: 'pump',  skin: '#d6a07a', sleeve: '#14162e', hand: 'fist' }
];
