(() => {
  'use strict';

  const BUNDLE = 'com.bieren.biebiemaze';

  /* =========================================================
     关卡配置
       - 第 1 关：手工搭建的「超简单」迷宫，只需向右 / 向下，4 岁也能玩。
       - 第 2~10 关：带种子的完美迷宫（随机深度优先 + 少量环路），
         尺寸与最短路径逐步递增，种子固定 → 每次玩到的是同一张图。
     ========================================================= */
  const LEVELS = [
    { w: 5,  h: 5,  seed: 11, braid: 0.10, name: '入门小路' },
    { w: 6,  h: 6,  seed: 23, braid: 0.12, name: '小花园' },
    { w: 8,  h: 8,  seed: 37, braid: 0.12, name: '小迷宫' },
    { w: 9,  h: 9,  seed: 49, braid: 0.12, name: '弯弯绕' },
    { w: 11, h: 11, seed: 61, braid: 0.14, name: '九曲桥' },
    { w: 12, h: 12, seed: 73, braid: 0.14, name: '迷魂阵' },
    { w: 14, h: 14, seed: 6,  braid: 0.12, name: '绕晕了' },
    { w: 16, h: 16, seed: 13, braid: 0.12, name: '脑回路' },
    { w: 18, h: 18, seed: 13, braid: 0.10, name: '迷宫大师' },
    { w: 20, h: 20, seed: 9,  braid: 0.08, name: '别别迷宫' },
  ];

  const DIRS = [
    ['n', 0, -1],
    ['e', 1, 0],
    ['s', 0, 1],
    ['w', -1, 0],
  ];

  /* 缩放：每格像素尺寸（游戏内可变） */
  const CELL_MIN = 28;
  const CELL_MAX = 112;
  const CELL_DEFAULT = 56;

  /* ---------------- 确定性随机 ---------------- */
  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- 生成迷宫 ---------------- */
  function generateMaze(cfg) {
    const w = cfg.w;
    const h = cfg.h;
    const rnd = mulberry32((cfg.seed || 1) >>> 0);
    const cells = [];

    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) {
        row.push({ n: true, e: true, s: true, w: true, v: false });
      }
      cells.push(row);
    }

    const stack = [[0, 0]];
    cells[0][0].v = true;

    while (stack.length) {
      const [x, y] = stack[stack.length - 1];
      const c = cells[y][x];
      const dirs = [];
      if (y > 0 && !cells[y - 1][x].v) dirs.push('n');
      if (x < w - 1 && !cells[y][x + 1].v) dirs.push('e');
      if (y < h - 1 && !cells[y + 1][x].v) dirs.push('s');
      if (x > 0 && !cells[y][x - 1].v) dirs.push('w');

      if (!dirs.length) {
        stack.pop();
        continue;
      }

      const d = dirs[Math.floor(rnd() * dirs.length)];
      let nx = x;
      let ny = y;
      if (d === 'n') { c.n = false; cells[y - 1][x].s = false; ny = y - 1; }
      else if (d === 'e') { c.e = false; cells[y][x + 1].w = false; nx = x + 1; }
      else if (d === 's') { c.s = false; cells[y + 1][x].n = false; ny = y + 1; }
      else { c.w = false; cells[y][x - 1].e = false; nx = x - 1; }

      cells[ny][nx].v = true;
      stack.push([nx, ny]);
    }

    if (cfg.braid > 0) {
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const c = cells[y][x];
          const walls = [];
          let open = 0;
          if (y > 0) { walls.push('n'); if (!c.n) open++; }
          if (x < w - 1) { walls.push('e'); if (!c.e) open++; }
          if (y < h - 1) { walls.push('s'); if (!c.s) open++; }
          if (x > 0) { walls.push('w'); if (!c.w) open++; }
          if (open !== 1 || walls.length <= 1 || rnd() >= cfg.braid) continue;

          const d = walls[Math.floor(rnd() * walls.length)];
          if (d === 'n') { c.n = false; cells[y - 1][x].s = false; }
          else if (d === 'e') { c.e = false; cells[y][x + 1].w = false; }
          else if (d === 's') { c.s = false; cells[y + 1][x].n = false; }
          else { c.w = false; cells[y][x - 1].e = false; }
        }
      }
    }

    return { w, h, cells };
  }

  /* ---------------- 几何 ---------------- */
  function cellCenter(x, y, cell) {
    return [x * cell + cell / 2, y * cell + cell / 2];
  }

  function canMove(maze, x, y, d) {
    if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) return false;
    return !maze.cells[y][x][d];
  }

  const STYLES = `
    .bm-root {
      position: absolute; inset: 0;
      display: flex; flex-direction: column;
      background: var(--wj-bg, #fff);
      padding-top: var(--statusbar-h, 0px);
      overflow: hidden;
      user-select: none; -webkit-user-select: none;
      -webkit-tap-highlight-color: transparent;
      color: var(--wj-text, #1c2536);
    }
    .bm-root * { box-sizing: border-box; }

    /* ---------------- 主页：选关 ---------------- */
    .bm-home {
      flex: 1 1 auto; min-height: 0;
      overflow-y: auto; -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      padding: 28px 22px calc(40px + env(safe-area-inset-bottom, 0px));
      background: var(--wj-bg, #fff);
    }
    .bm-home__inner { max-width: 900px; margin: 0 auto; }
    .bm-hero {
      display: flex; align-items: center; justify-content: center;
      gap: 18px; margin: 6px 0 4px;
    }
    .bm-hero img { width: 88px; height: 88px; border-radius: 20px; display: block; }
    .bm-hero h1 {
      margin: 0; font-size: var(--wj-fs-3xl, 36px);
      font-weight: 700; letter-spacing: .5px;
      color: var(--wj-text, #1c2536);
    }
    .bm-sub {
      text-align: center; font-size: var(--wj-fs-md, 22px);
      color: var(--wj-text-muted, #4a566b);
      margin: 10px 0 26px; line-height: 1.5;
    }
    .bm-levels {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
      gap: 16px;
    }
    .bm-lvl {
      position: relative; border: 0; border-radius: var(--wj-radius, 18px);
      padding: 12px 16px 18px; min-height: 140px;
      background: var(--wj-bg-alt, #f2f5fa);
      color: var(--wj-text, #1c2536);
      font: inherit; text-align: left; cursor: pointer;
      transition: transform .08s, background .12s;
    }
    .bm-lvl:active { transform: scale(.96); background: var(--wj-border-strong, #e3e9f2); }
    .bm-lvl__n {
      font-size: var(--wj-fs-3xl, 36px);
      font-weight: 800; line-height: 1;
      color: var(--wj-primary, #3a6ff0);
    }
    .bm-lvl__name {
      font-size: var(--wj-fs-md, 22px);
      font-weight: 600; margin-top: 12px;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    /* ---------------- 游戏页 ---------------- */
    .bm-game {
      flex: 1 1 auto; min-height: 0;
      display: flex; flex-direction: column; overflow: hidden;
    }
    .bm-top {
      flex: 0 0 auto;
      display: flex; align-items: center; justify-content: center;
      padding: 10px 18px 10px;
    }
    .bm-title {
      flex: 1 1 auto; min-width: 0; text-align: center;
      font-size: var(--wj-fs-lg, 24px);
      font-weight: 700;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .bm-stats {
      flex: 0 0 auto; display: flex; gap: 24px; justify-content: center;
      padding: 0 18px 14px;
      font-size: var(--wj-fs-md, 22px);
      font-weight: 600; color: var(--wj-text-muted, #4a566b);
      font-variant-numeric: tabular-nums;
    }
    .bm-stats b { color: var(--wj-primary, #3a6ff0); font-weight: 800; }

    .bm-stage {
      position: relative; flex: 1 1 auto; min-height: 0;
      margin: 0 14px; border-radius: var(--wj-radius, 18px);
      overflow: hidden; background: var(--wj-bg-alt, #f2f5fa);
    }
    .bm-canvas {
      display: block; width: 100%; height: 100%;
      touch-action: none; cursor: grab;
    }
    .bm-canvas.is-grabbing { cursor: grabbing; }

    /* 缩放按钮 */
    .bm-zoom {
      position: absolute; right: 14px; top: 14px; z-index: 3;
      display: flex; flex-direction: column; gap: 10px;
    }
    .bm-zoom button {
      width: 58px; height: 58px; border: 0;
      border-radius: var(--wj-radius-sm, 14px);
      background: var(--wj-bg, #fff);
      color: var(--wj-primary, #3a6ff0);
      font: inherit; font-size: var(--wj-fs-2xl, 32px);
      font-weight: 700; line-height: 1; cursor: pointer;
      transition: transform .08s, background .12s;
    }
    .bm-zoom button:active { transform: scale(.92); background: var(--wj-bg-alt, #f2f5fa); }
    .bm-zoom button:disabled { opacity: .4; cursor: default; }

    /* 控制区 */
    .bm-controls {
      flex: 0 0 auto;
      height: 108px;
      padding: 16px 18px calc(16px + env(safe-area-inset-bottom, 0px));
      display: flex; flex-direction: row; align-items: stretch;
      gap: 12px;
      max-width: 860px; width: 100%; margin: 0 auto;
    }
    .bm-btn {
      flex: 1 1 0; min-width: 0; height: 100%;
      border: 0; border-radius: var(--wj-radius, 18px);
      background: var(--wj-bg-alt, #f2f5fa);
      color: var(--wj-text, #1c2536);
      font: inherit; font-size: var(--wj-fs-2xl, 32px);
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; touch-action: none;
      transition: transform .08s, background .12s;
    }
    .bm-btn:active, .bm-btn.is-press {
      transform: scale(.94);
      background: var(--wj-border-strong, #e3e9f2);
    }
    .bm-btn--locate {
      flex-grow: 1.6;
      background: var(--wj-primary, #3a6ff0); color: #fff;
      font-size: var(--wj-fs-md, 22px);
      flex-direction: column; gap: 4px;
    }
    .bm-btn--locate:active { background: #2c5ad0; }
    .bm-btn--locate .ic { font-size: var(--wj-fs-xl, 28px); line-height: 1; }

    /* 过关面板 */
    .bm-overlay {
      position: absolute; inset: 0; z-index: 8;
      display: flex; align-items: center; justify-content: center;
      background: rgba(20,30,60,.45);
      opacity: 0; pointer-events: none; transition: opacity .22s;
    }
    .bm-overlay.is-show { opacity: 1; pointer-events: auto; }
    .bm-card {
      width: min(88%, 420px);
      padding: 32px 28px 26px;
      border-radius: var(--wj-radius-lg, 22px);
      background: var(--wj-bg, #fff);
      text-align: center;
      transform: translateY(12px) scale(.96);
      transition: transform .25s;
    }
    .bm-overlay.is-show .bm-card { transform: none; }
    .bm-card__icon { font-size: 72px; line-height: 1; }
    .bm-card h3 {
      margin: 14px 0 10px;
      font-size: var(--wj-fs-2xl, 32px);
      color: var(--wj-text, #1c2536);
    }
    .bm-card p {
      margin: 0; font-size: var(--wj-fs-md, 22px);
      color: var(--wj-text-muted, #4a566b); line-height: 1.55;
    }
    .bm-card__stat {
      font-size: var(--wj-fs-lg, 24px); font-weight: 700;
      color: var(--wj-primary, #3a6ff0);
      margin: 20px 0 24px; font-variant-numeric: tabular-nums;
    }
    .bm-card__btn {
      width: 100%; height: 72px; margin-top: 12px;
      border: 0; border-radius: 1399px;
      background: var(--wj-primary, #3a6ff0); color: #fff;
      font: inherit; font-size: var(--wj-fs-lg, 24px);
      font-weight: 700; cursor: pointer;
      transition: transform .1s;
    }
    .bm-card__btn:active { transform: scale(.97); }
    .bm-card__btn--ghost {
      background: var(--wj-bg-alt, #f2f5fa);
      color: var(--wj-text-muted, #4a566b);
    }
  `;


  /* =========================================================
     主页 HTML
     ========================================================= */
  function homeHtml() {
    const cards = LEVELS.map((lv, i) => `
      <button class="bm-lvl" data-level="${i}" type="button">
        <div class="bm-lvl__n">${i + 1}</div>
        <div class="bm-lvl__name">${lv.name}</div>
      </button>
    `).join('');

    return `
      <div class="bm-root">
        <div class="bm-home">
          <div class="bm-home__inner">
            <div class="bm-hero">
              <img src="../assets/biebiemaze.svg" alt="">
              <h1>别别迷宫</h1>
            </div>
            <div class="bm-sub">10 关迷宫大冒险 · 第 1 关超简单，第 10 关很难</div>
            <div class="bm-levels">${cards}</div>
          </div>
        </div>
      </div>
    `;
  }

  /* =========================================================
     游戏页 HTML
     ========================================================= */
  function gameHtml() {
    return `
      <div class="bm-root">
        <div class="bm-game">
          <div class="bm-top">
            <div class="bm-title" id="bmLevelLabel">第 1 关</div>
          </div>
          <div class="bm-stats">
            <span>步数 <b id="bmStepLabel">0 步</b></span>
            <span>用时 <b id="bmTimeLabel">00:00</b></span>
          </div>

          <div class="bm-stage" id="bmStage">
            <canvas class="bm-canvas" id="bmCanvas"></canvas>
            <div class="bm-zoom">
              <button id="bmZoomIn" type="button" aria-label="放大">+</button>
              <button id="bmZoomOut" type="button" aria-label="缩小">−</button>
            </div>
          </div>

          <div class="bm-controls">
            <button class="bm-btn" data-dir="n" type="button" aria-label="向上">↑</button>
            <button class="bm-btn" data-dir="s" type="button" aria-label="向下">↓</button>
            <button class="bm-btn" data-dir="w" type="button" aria-label="向左">←</button>
            <button class="bm-btn" data-dir="e" type="button" aria-label="向右">→</button>
            <button class="bm-btn bm-btn--locate" id="bmLocate" type="button" aria-label="我的位置">
              <span class="ic">📍</span><span>我的位置</span>
            </button>
          </div>
        </div>

        <div class="bm-overlay" id="bmWinPanel">
          <div class="bm-card">
            <div class="bm-card__icon">🎉</div>
            <h3 id="bmWinTitle">到终点啦！</h3>
            <p id="bmWinSub">继续挑战下一关吧</p>
            <div class="bm-card__stat">用了 <span id="bmWinSteps">0</span> 步 · <span id="bmWinTime">00:00</span></div>
            <button class="bm-card__btn" id="bmWinNext" type="button">下一关 ›</button>
            <button class="bm-card__btn bm-card__btn--ghost" id="bmWinHome" type="button">返回主页</button>
          </div>
        </div>
      </div>
    `;
  }

  /* =========================================================
     游戏实例（闭包内自洽）
     ========================================================= */
  function createGame(root, ctx, startIdx) {
    const els = {
      canvas: root.querySelector('#bmCanvas'),
      levelLabel: root.querySelector('#bmLevelLabel'),
      stepLabel: root.querySelector('#bmStepLabel'),
      timeLabel: root.querySelector('#bmTimeLabel'),
      locateBtn: root.querySelector('#bmLocate'),
      zoomIn: root.querySelector('#bmZoomIn'),
      zoomOut: root.querySelector('#bmZoomOut'),
      winPanel: root.querySelector('#bmWinPanel'),
      winTitle: root.querySelector('#bmWinTitle'),
      winSub: root.querySelector('#bmWinSub'),
      winSteps: root.querySelector('#bmWinSteps'),
      winTime: root.querySelector('#bmWinTime'),
      winNext: root.querySelector('#bmWinNext'),
      winHome: root.querySelector('#bmWinHome'),
      btnMap: {
        n: root.querySelector('[data-dir="n"]'),
        e: root.querySelector('[data-dir="e"]'),
        s: root.querySelector('[data-dir="s"]'),
        w: root.querySelector('[data-dir="w"]'),
      },
    };

    let ctx2d = els.canvas.getContext('2d');
    let cell = CELL_DEFAULT;
    let rafId = 0;
    let winTimer = 0;
    let repeatTimer = null;
    let repeatInterval = null;
    let flashTimers = new Map();   // 按钮 -> 闪烁定时器
    let holdDir = null;            // 当前正在长按的方向（同一时刻只允许一个）
    let bumpAnim = null;
    let audioCtx = null;
    let disposed = false;

    const S = {
      level: Math.max(0, Math.min(LEVELS.length - 1, startIdx)),
      maze: null,
      pos: [0, 0],
      visited: null,
      steps: 0,
      startTime: 0,
      lastSec: -1,
      won: false,
      celebrating: false,
      elapsed: 0,
      offsetX: 0,
      offsetY: 0,
      dragging: false,
      dragMoved: false,
      followPlayer: true,
    };

    const pressed = {};

    const CONFETTI = Array.from({ length: 64 }, (_, i) => ({
      x: (i * 97) % 100 / 100,
      y: (i * 53) % 100 / 100,
      r: 3 + (i % 5),
      speed: 0.035 + (i % 7) * 0.006,
      hue: (i * 47) % 360,
    }));

    /* ---------- 音频 ---------- */
    function getAudio() {
      if (audioCtx && audioCtx.state !== 'closed') return audioCtx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (e) { return null; }
      return audioCtx;
    }

    function systemVolume() {
      try {
        if (window.HardwareUI && typeof HardwareUI.getVolume === 'function') return HardwareUI.getVolume();
        if (window.ZhuziControlCenter && typeof ZhuziControlCenter.getVolume === 'function') return ZhuziControlCenter.getVolume();
        return Store.get('wujios.volume', 60);
      } catch (e) { return 60; }
    }

    function tone(freq, dur, vol, delay) {
      const ac = getAudio();
      if (!ac) return;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      const t0 = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const peak = vol * Math.pow(Math.max(0, Math.min(100, systemVolume())) / 100, 1.5);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    function beep(d) {
      const base = { n: 660, e: 740, s: 620, w: 560 }[d] || 660;
      tone(base, 0.07, 0.055, 0);
    }

    function fanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, 0.09, i * 0.11));
    }

    function vibrate(ms) {
      try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* noop */ }
    }

    /* ---------- 视口 ---------- */
    function viewport() {
      const c = els.canvas;
      return { w: c.clientWidth, h: c.clientHeight };
    }

    function mazeSize() {
      return { w: S.maze.w * cell, h: S.maze.h * cell };
    }

    function clampAxis(value, viewportSize, mazeExtent) {
      const pad = 90;
      if (mazeExtent + pad * 2 <= viewportSize) return (viewportSize - mazeExtent) / 2;
      const min = viewportSize - mazeExtent - pad;
      const max = pad;
      return Math.max(min, Math.min(max, value));
    }

    function clampOffset(x, y) {
      const v = viewport();
      const m = mazeSize();
      return {
        x: clampAxis(x, v.w, m.w),
        y: clampAxis(y, v.h, m.h),
      };
    }

    function centerOnPlayer(immediate) {
      const v = viewport();
      const [cx, cy] = cellCenter(S.pos[0], S.pos[1], cell);
      const t = clampOffset(v.w / 2 - cx, v.h / 2 - cy);
      S.offsetX = t.x;
      S.offsetY = t.y;
      S.followPlayer = true;
      if (immediate) draw();
    }

    function resizeCanvas() {
      const c = els.canvas;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx2d = c.getContext('2d');
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      /* 电脑端（zhuzios）窗口缩放后：跟随玩家时重新居中，
         自由查看时只做边界收敛，保证迷宫不会被拖出可视区。 */
      if (S.followPlayer) {
        centerOnPlayer(false);
      } else {
        const t = clampOffset(S.offsetX, S.offsetY);
        S.offsetX = t.x;
        S.offsetY = t.y;
      }
      draw();
    }

    function updateZoomButtons() {
      els.zoomIn.disabled = cell >= CELL_MAX;
      els.zoomOut.disabled = cell <= CELL_MIN;
    }

    function zoom(factor) {
      const v = viewport();
      // 以当前视口中心对应的迷宫坐标作为缩放锚点
      const anchorX = (v.w / 2 - S.offsetX) / cell;
      const anchorY = (v.h / 2 - S.offsetY) / cell;
      const next = Math.max(CELL_MIN, Math.min(CELL_MAX, cell * factor));
      if (next === cell) return;
      cell = next;
      S.offsetX = v.w / 2 - anchorX * cell;
      S.offsetY = v.h / 2 - anchorY * cell;
      const t = clampOffset(S.offsetX, S.offsetY);
      S.offsetX = t.x;
      S.offsetY = t.y;
      if (S.followPlayer) centerOnPlayer(false);
      updateZoomButtons();
      draw();
    }

    /* ---------- 关卡 ---------- */
    function loadLevel(index) {
      S.level = Math.max(0, Math.min(LEVELS.length - 1, index));
      S.maze = generateMaze(LEVELS[S.level]);
      S.pos = [0, 0];
      S.visited = new Uint8Array(S.maze.w * S.maze.h);
      S.visited[0] = 1;
      S.steps = 0;
      S.won = false;
      S.celebrating = false;
      S.elapsed = 0;
      S.startTime = 0;
      S.lastSec = -1;
      S.followPlayer = true;
      clearTimeout(winTimer);
      bumpAnim = null;

      els.levelLabel.textContent = `第 ${S.level + 1} 关 · ${LEVELS[S.level].name}`;
      els.stepLabel.textContent = '0 步';
      els.timeLabel.textContent = '00:00';
      els.winPanel.classList.remove('is-show');
      centerOnPlayer(true);
    }

    /* ---------- 移动 ---------- */
    function move(d) {
      if (S.won || S.celebrating || disposed || !root.isConnected) return;

      const [x, y] = S.pos;
      if (!canMove(S.maze, x, y, d)) {
        bumpAnim = { d, until: performance.now() + 180 };
        vibrate(8);
        return;
      }

      if (!S.startTime) S.startTime = performance.now();

      let nx = x;
      let ny = y;
      if (d === 'n') ny--;
      else if (d === 'e') nx++;
      else if (d === 's') ny++;
      else nx--;

      S.pos = [nx, ny];
      S.visited[ny * S.maze.w + nx] = 1;
      S.steps++;
      els.stepLabel.textContent = S.steps + ' 步';

      if (S.followPlayer) {
        const v = viewport();
        const [cx, cy] = cellCenter(nx, ny, cell);
        const t = clampOffset(v.w / 2 - cx, v.h / 2 - cy);
        S.offsetX = t.x;
        S.offsetY = t.y;
      }

      beep(d);
      draw();

      if (nx === S.maze.w - 1 && ny === S.maze.h - 1) win();
    }

    function win() {
      S.won = true;
      S.celebrating = true;
      S.elapsed = S.startTime ? performance.now() - S.startTime : 0;

      els.timeLabel.textContent = formatTime(Math.floor(S.elapsed / 1000));
      els.winSteps.textContent = String(S.steps);
      els.winTime.textContent = formatTime(Math.floor(S.elapsed / 1000));
      const isLast = S.level >= LEVELS.length - 1;
      els.winTitle.textContent = isLast ? '全部通关！' : '到终点啦！';
      els.winSub.textContent = isLast
        ? '十关全过，你就是迷宫大师 🏆'
        : `第 ${S.level + 1} 关完成，继续挑战下一关吧`;

      // ★ 过关前没有按钮：面板里的按钮只在通关后出现
      if (isLast) {
        els.winNext.textContent = '再玩一次';
        els.winNext.dataset.act = 'retry';
      } else {
        els.winNext.textContent = '下一关 ›';
        els.winNext.dataset.act = 'next';
      }

      winTimer = setTimeout(() => {
        if (disposed) return;
        els.winPanel.classList.add('is-show');
        S.celebrating = false;
      }, 520);

      fanfare();
      vibrate([30, 60, 30]);
    }

    function formatTime(sec) {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }

    /* ---------- 绘制 ---------- */
    function draw(now) {
      if (!ctx2d || disposed || !S.maze) return;
      const t = typeof now === 'number' ? now : performance.now();

      const c = els.canvas;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = c.clientWidth;
      const vh = c.clientHeight;
      const ctx = ctx2d;
      const wall = Math.max(3, Math.min(7, cell * 0.11));

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      const bg = ctx.createLinearGradient(0, 0, 0, vh);
      bg.addColorStop(0, '#eef3ff');
      bg.addColorStop(1, '#dde8ff');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, vw, vh);

      const m = mazeSize();

      // 点阵背景（随平移）
      ctx.save();
      ctx.translate(S.offsetX, S.offsetY);
      ctx.fillStyle = 'rgba(90,120,200,0.10)';
      for (let gy = 0; gy <= S.maze.h; gy++) {
        for (let gx = 0; gx <= S.maze.w; gx++) {
          ctx.fillRect(gx * cell - 1, gy * cell - 1, 2, 2);
        }
      }
      ctx.restore();

      ctx.save();
      ctx.translate(S.offsetX, S.offsetY);

      // 底板
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(40,70,140,0.18)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 8;
      ctx.fillRect(0, 0, m.w, m.h);
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // 走过的格子
      ctx.fillStyle = 'rgba(124,92,255,0.085)';
      for (let y = 0; y < S.maze.h; y++) {
        for (let x = 0; x < S.maze.w; x++) {
          if (S.visited[y * S.maze.w + x]) {
            ctx.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
          }
        }
      }

      // 终点 / 起点
      const gx = S.maze.w - 1;
      const gy = S.maze.h - 1;
      ctx.fillStyle = 'rgba(91,224,160,0.28)';
      ctx.fillRect(gx * cell + 3, gy * cell + 3, cell - 6, cell - 6);
      ctx.font = `${Math.round(cell * 0.5)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏁', gx * cell + cell / 2, gy * cell + cell / 2 + 2);
      ctx.fillStyle = 'rgba(255,209,102,0.30)';
      ctx.fillRect(3, 3, cell - 6, cell - 6);

      // 墙
      ctx.strokeStyle = '#3a4a8a';
      ctx.lineWidth = wall;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let y = 0; y < S.maze.h; y++) {
        for (let x = 0; x < S.maze.w; x++) {
          const cellObj = S.maze.cells[y][x];
          const px = x * cell;
          const py = y * cell;
          if (cellObj.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
          if (cellObj.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
          if (cellObj.e && x === S.maze.w - 1) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
          if (cellObj.s && y === S.maze.h - 1) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
        }
      }
      ctx.stroke();

      // 玩家
      let [cx, cy] = cellCenter(S.pos[0], S.pos[1], cell);
      if (bumpAnim && t < bumpAnim.until) {
        const p = 1 - (bumpAnim.until - t) / 180;
        const amp = Math.sin(p * Math.PI) * Math.min(7, cell * 0.12);
        if (bumpAnim.d === 'n') cy -= amp;
        else if (bumpAnim.d === 's') cy += amp;
        else if (bumpAnim.d === 'e') cx += amp;
        else cx -= amp;
      } else if (bumpAnim) {
        bumpAnim = null;
      }

      const pulse = S.won ? 1 + Math.sin(t / 130) * 0.10 : 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pulse, pulse);
      const pr = cell * 0.32;
      ctx.beginPath();
      ctx.arc(0, 0, pr, 0, Math.PI * 2);
      ctx.fillStyle = '#3a6ff0';
      ctx.shadowColor = 'rgba(58,111,240,0.55)';
      ctx.shadowBlur = S.won ? 22 : 12;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      // 眼睛（随缩放）
      const er = Math.max(1.2, pr * 0.1);
      const ex = pr * 0.18;
      const ey = -pr * 0.12;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-ex, ey, er * 1.6, 0, Math.PI * 2);
      ctx.arc(ex, ey, er * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b2a55';
      ctx.beginPath();
      ctx.arc(-ex, ey, er, 0, Math.PI * 2);
      ctx.arc(ex, ey, er, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (S.won) {
        for (const p of CONFETTI) {
          const y = ((p.y + t / 1000 * p.speed) % 1) * vh;
          const x = p.x * vw + Math.sin(t / 400 + p.y * 20) * 14;
          ctx.fillStyle = `hsl(${p.hue},85%,62%)`;
          ctx.fillRect(x, y, p.r, p.r * 1.7);
        }
      }

      ctx.restore();
      ctx.restore();
    }

    /* ---------- 主循环 ---------- */
    function tick(now) {
      rafId = requestAnimationFrame(tick);
      if (!els || !S.maze || disposed) return;
      if (bumpAnim || S.won) draw(now);
      if (S.startTime && !S.won) {
        const sec = Math.floor((now - S.startTime) / 1000);
        if (sec !== S.lastSec) {
          S.lastSec = sec;
          els.timeLabel.textContent = formatTime(sec);
        }
      }
    }

    /* ---------- 事件 ---------- */
    function bindHold(el, fn) {
      if (!el) return;
      const start = e => {
        e.preventDefault();
        fn(true);
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      };
      const end = e => {
        e.preventDefault();
        fn(false);
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('pointerleave', end);
      el.addEventListener('contextmenu', e => e.preventDefault());
    }

    function bindPan(canvas) {
      let lastX = 0;
      let lastY = 0;
      let pid = null;

      canvas.addEventListener('pointerdown', e => {
        if (e.button !== undefined && e.button !== 0) return;
        S.dragging = true;
        S.dragMoved = false;
        lastX = e.clientX;
        lastY = e.clientY;
        pid = e.pointerId;
        try { canvas.setPointerCapture(pid); } catch (err) { /* noop */ }
        canvas.classList.add('is-grabbing');
      });

      canvas.addEventListener('pointermove', e => {
        if (!S.dragging || e.pointerId !== pid) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) + Math.abs(dy) > 2) S.followPlayer = false;
        const t = clampOffset(S.offsetX + dx, S.offsetY + dy);
        S.offsetX = t.x;
        S.offsetY = t.y;
        lastX = e.clientX;
        lastY = e.clientY;
        draw();
      });

      const end = e => {
        if (!S.dragging) return;
        S.dragging = false;
        canvas.classList.remove('is-grabbing');
        try { canvas.releasePointerCapture(pid); } catch (err) { /* noop */ }
        pid = null;
      };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
    }

    function flashButton(d) {
      const el = els.btnMap[d];
      if (!el) return;
      el.classList.add('is-press');
      clearTimeout(flashTimers.get(el));
      flashTimers.set(el, setTimeout(() => {
        el.classList.remove('is-press');
        flashTimers.delete(el);
      }, 110));
    }

    function onKeyDown(e) {
      if (!root.isConnected || disposed) return;
      if (document.getElementById('os')?.dataset.view !== 'app') return;

      const keyMap = {
        ArrowUp: 'n', w: 'n', W: 'n',
        ArrowRight: 'e', d: 'e', D: 'e',
        ArrowDown: 's', s: 's', S: 's',
        ArrowLeft: 'w', a: 'w', A: 'w',
      };
      const d = keyMap[e.key];
      if (d) {
        e.preventDefault();
        if (!pressed[e.key]) {
          pressed[e.key] = true;
          move(d);
          flashButton(d);
        }
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        centerOnPlayer(true);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoom(1.2);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoom(1 / 1.2);
      }
    }

    function onKeyUp(e) {
      if (Object.prototype.hasOwnProperty.call(pressed, e.key)) pressed[e.key] = false;
    }

    /* ---------- 初始化 ---------- */
    function stopRepeat() {
      clearTimeout(repeatTimer);
      clearInterval(repeatInterval);
      repeatTimer = null;
      repeatInterval = null;
      holdDir = null;
    }

    Object.keys(els.btnMap).forEach(d => {
      bindHold(els.btnMap[d], down => {
        if (down) {
          /* 竞态修复：切换方向 / 重复按下时先彻底停掉上一次的长按，
             保证同一时刻最多只有一组定时器在驱动移动。 */
          if (holdDir !== null && holdDir !== d) stopRepeat();
          if (holdDir === d) return;   // 同一按钮重复 down，忽略
          holdDir = d;
          move(d);
          flashButton(d);
          repeatTimer = setTimeout(() => {
            repeatInterval = setInterval(() => { move(d); flashButton(d); }, 150);
          }, 320);
        } else {
          if (holdDir === d) stopRepeat();
        }
      });
    });

    els.locateBtn.addEventListener('click', () => centerOnPlayer(true));
    els.zoomIn.addEventListener('click', () => zoom(1.2));
    els.zoomOut.addEventListener('click', () => zoom(1 / 1.2));

    els.winNext.addEventListener('click', () => {
      els.winPanel.classList.remove('is-show');
      if (els.winNext.dataset.act === 'next') loadLevel(S.level + 1);
      else loadLevel(S.level); // 再玩一次（终关）
    });
    els.winHome.addEventListener('click', () => {
      els.winPanel.classList.remove('is-show');
      ctx.pop();
    });

    bindPan(els.canvas);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', resizeCanvas);

    /* 电脑端窗口拖拽缩放：观察舞台尺寸变化，实时重算画布与视口 */
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(root.querySelector('#bmStage'));
    }

    loadLevel(startIdx);
    updateZoomButtons();
    requestAnimationFrame(() => {
      resizeCanvas();
      centerOnPlayer(true);
    });
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(winTimer);
      stopRepeat();
      flashTimers.forEach(t => clearTimeout(t));
      flashTimers.clear();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', resizeCanvas);
      if (ro) { ro.disconnect(); ro = null; }
      if (audioCtx && audioCtx.state !== 'closed') {
        try { audioCtx.close(); } catch (e) { /* noop */ }
      }
      audioCtx = null;
    };
  }

  /* =========================================================
     注册应用
     ========================================================= */
  ZhuziApps.registerInstalled({
    bundlename: BUNDLE,
    name: '别别迷宫',
    icon: './assets/biebiemaze.svg',
    initialRoute: 'home',
    version: '1.1.0',
    author: 'Bieren',
    description: '10 关迷宫大冒险',
    devices: ['iwuji', 'pc'],
    styles: STYLES,
    routes: {
      home: {
        name: 'home',
        render() { return homeHtml(); },
        mount(root, ctx) {
          const grid = root.querySelector('.bm-levels');
          if (!grid) return;
          grid.addEventListener('click', e => {
            const card = e.target.closest('[data-level]');
            if (!card) return;
            ctx.push('game', { level: parseInt(card.dataset.level, 10) });
          });
        },
      },
      game: {
        name: 'game',
        render() { return gameHtml(); },
        mount(root, ctx) {
          const n = Number(ctx && ctx.data && ctx.data.level);
          const startIdx = Number.isFinite(n) ? Math.max(0, Math.min(LEVELS.length - 1, n)) : 0;
          return createGame(root, ctx, startIdx);
        },
      },
    },
  });
})();
