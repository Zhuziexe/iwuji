/* =========================================================
   lock-clock.js —— 锁屏时钟（可配置布局 / 字重 / 颜色）

   设计目标：
     - 放弃旧「塑料渐变 + 多层 drop-shadow」质感，改为干净的实色/玻璃字
     - 三种布局：stack（上下）/ normal（正常）/ offset（错开）
     - 颜色三档：auto（从壁纸取色 + 混白，或用主题的 lockcolor）
                white（纯白）/ glass（半透明白 + 细描边）
     - 日期、星期与时钟同色；auto 下带轻微磨砂感
     - 只存必要配置到 localStorage（几百字节），换布局自动清掉该布局无效项

   对外 API：
     WujiLockClock.get()              -> 归一化配置（副本）
     WujiLockClock.set(patch)         -> 合并 + 清理 + 应用 + 持久化
     WujiLockClock.reset()            -> 恢复默认
     WujiLockClock.layout(el, cfg)    -> 按元素实际宽度计算字号/坐标（预览与锁屏共用）
     WujiLockClock.resolveColor()     -> 解析 auto 模式的最终颜色（异步）
     WujiLockClock.previewHTML(cfg)   -> 固定 09:41 的预览 DOM 字符串（不含外层）
     WujiLockClock.applyTo(el, cfg)   -> 把配置应用到某个 lock 容器
     WujiLockClock.init()             -> 绑定实时锁屏（#lockContent，自渲染三种布局）
     WujiLockClock.onChange(fn)       -> 配置变化订阅

   存储键：wujios:lockClock（Store 命名空间是 wujios:，这里直接用 localStorage）
   ========================================================= */
window.WujiLockClock = (function () {
  'use strict';

  const STORAGE_KEY = 'wujios:lockClock';
  const DEFAULTS = Object.freeze({
    layout: 'stack',   // 'stack' | 'normal' | 'offset'
    weight: 600,       // 400 / 600 / 700
    color: 'auto',     // 'auto' | 'white' | 'glass'
    width: 1.0,        // 字宽缩放（仅 stack 用，只影响时间）
    height: 1.0,       // 字高缩放（normal/offset 用，只影响时间）
    overlap: 0.18,     // offset 布局 y 轴重叠比例（0~0.5）
  });

  const LAYOUTS = ['stack', 'normal', 'offset'];
  const COLORS = ['auto', 'white', 'glass'];
  const listeners = new Set();

  const DATE_TEXT = '1月1日';
  const WEEK_TEXT = '星期一';
  const HH = '09';
  const MM = '41';

  /* ---------------- 存储 ---------------- */
  function clamp(v, lo, hi, fb) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fb;
    return Math.max(lo, Math.min(hi, n));
  }

  function normalize(raw) {
    const c = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return c;
    if (LAYOUTS.includes(raw.layout)) c.layout = raw.layout;
    if (COLORS.includes(raw.color)) c.color = raw.color;
    c.weight = clamp(raw.weight, 300, 700, DEFAULTS.weight);
    /* ★ 下限 = 默认 1.0：只能往更宽/更高拉，不能缩到默认以下。
       上限 2.2：超过字体 YTFI 极限（788）后由「字号放大 + 横向压缩」补偿。 */
    c.width = clamp(raw.width, 1.0, 1.6, DEFAULTS.width);
    c.height = clamp(raw.height, 1.0, 2.2, DEFAULTS.height);
    c.overlap = clamp(raw.overlap, 0, 0.5, DEFAULTS.overlap);
    return pruneForLayout(c);
  }

  /* 换布局时清掉无效项：
     stack    → 只留 width，其余缩放字段回默认
     normal   → 只留 height
     offset   → 留 height + overlap
     这样 localStorage 里不会堆积用不到的字段。 */
  function pruneForLayout(c) {
    /* 有效字段从已归一化的 c 取（normalize 上方已 clamp 过）；
       无效字段一律回默认值。这样 set() 合并 cur+patch 后，
       旧布局残留的缩放项不会在换布局时被重新捡回。 */
    switch (c.layout) {
      case 'stack':
        c.height = DEFAULTS.height;
        c.overlap = DEFAULTS.overlap;
        break;
      case 'normal':
        c.width = DEFAULTS.width;
        c.overlap = DEFAULTS.overlap;
        break;
      case 'offset':
        c.width = DEFAULTS.width;
        break;
    }
    return c;
  }

  function read() {
    let raw = null;
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) raw = JSON.parse(s);
    } catch (e) { /* 忽略损坏数据 */ }
    return normalize(raw);
  }

  function write(cfg) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); }
    catch (e) { console.warn('[lock-clock] 保存失败', e); }
  }

  function get() { return { ...read() }; }

  function set(patch) {
    const cur = read();
    const next = normalize({ ...cur, ...(patch || {}) });
    /* 若切了布局，从 patch 之外继承的旧缩放项要清掉：
       normalize 的 pruneForLayout 已按 next.layout 处理 */
    write(next);
    listeners.forEach(fn => { try { fn(next); } catch (e) { console.error(e); } });
    applyToLive(next);
    return next;
  }

  function reset() { return set({ ...DEFAULTS }); }

  function onChange(fn) {
    if (typeof fn !== 'function') return () => {};
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  /* ---------------- 颜色 ---------------- */
  function hexToRgb(hex) {
    const s = String(hex || '').trim().replace('#', '');
    const full = s.length === 3 ? s.split('').map(x => x + x).join('') : s;
    if (!/^[0-9a-f]{6}$/i.test(full)) return null;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16),
    };
  }
  function mixWithWhite(rgb, amount) {
    if (!rgb) return { r: 255, g: 255, b: 255 };
    return {
      r: Math.round(rgb.r + (255 - rgb.r) * amount),
      g: Math.round(rgb.g + (255 - rgb.g) * amount),
      b: Math.round(rgb.b + (255 - rgb.b) * amount),
    };
  }
  const rgbCss = c => `rgb(${c.r}, ${c.g}, ${c.b})`;

  /* 从主题 vars 里拿 lockcolor（主题定义的 --wj-lock-time-color） */
  function themeLockColor() {
    try {
      const v = getComputedStyle(document.documentElement)
        .getPropertyValue('--wj-lock-time-color').trim();
      return hexToRgb(v);
    } catch { return null; }
  }

  /* 当前主题的元信息：优先用 WujiTheme.current（最权威），
     再退回 Store。★ 不 fallback 到 pool[0]，否则永远是「牛逼蓝」。 */
  function currentThemeMeta() {
    let id = '';
    try { id = window.WujiTheme?.current || ''; } catch { }
    if (!id) { try { id = window.Store?.get?.('theme.current', '') || ''; } catch { } }
    if (!id) return null;
    const pools = [window.SYSTEM_THEMES, window.STORE_THEMES];
    for (const pool of pools) {
      if (!Array.isArray(pool)) continue;
      const m = pool.find(t => t && t.id === id);
      if (m) return m;
    }
    return null;
  }

  /* 壁纸的真实图片 URL（用于取色）：
     优先当前主题的 storeimg；否则从实时壁纸 DOM 里的 background url 提取。 */
  function wallpaperImageUrl() {
    const meta = currentThemeMeta();
    if (meta && meta.storeimg) return meta.storeimg;
    try {
      const host = document.getElementById('wallpaperHost');
      const html = host?.shadowRoot?.innerHTML || '';
      const m = html.match(/url\(['"]?([^'")]+)['"]?\)/i);
      if (m) return m[1];
    } catch { }
    return '';
  }

  /* ★ 实时壁纸预览 HTML：直接克隆 #wallpaperHost 的 shadow DOM
     （含主题 <style> 与 DOM，CSS 动画/JS 壁纸都能保持），而不是静态贴图。 */
  function wallpaperPreviewHTML() {
    try {
      const host = document.getElementById('wallpaperHost');
      if (host && host.shadowRoot) return host.shadowRoot.innerHTML;
    } catch { }
    return '';
  }

  /* 从壁纸图片做极简「莫奈式」取色：缩到 1x1 求均色。 */
  function wallpaperAvgColor() {
    return new Promise(resolve => {
      try {
        const url = wallpaperImageUrl();
        if (!url) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const cv = document.createElement('canvas');
            cv.width = cv.height = 1;
            const cx = cv.getContext('2d');
            cx.drawImage(img, 0, 0, 1, 1);
            const d = cx.getImageData(0, 0, 1, 1).data;
            resolve({ r: d[0], g: d[1], b: d[2] });
          } catch { resolve(null); }
        };
        img.onerror = () => resolve(null);
        img.src = url;
      } catch { resolve(null); }
    });
  }

  /* 混白程度：auto 模式下把壁纸取色往白里混的比例。
     ★ 0.74（原 0.62）：更亮更通透，弱化壁纸色相干扰，保持扁平磨砂感。
     两处使用点必须共用这个常量，否则「首屏同步色」与「异步取色」会先暗后亮。 */
  const WHITE_MIX = 0.74;

  async function resolveColor(cfg) {
    const c = cfg || read();
    if (c.color === 'white') {
      return { color: '#ffffff', textShadow: 'none', mode: 'white' };
    }
    if (c.color === 'glass') {
      return { color: 'rgba(255,255,255,.82)', textShadow: 'none', mode: 'glass' };
    }
    /* auto：优先壁纸取色，退回主题 lockcolor，再退回白。
       ★ 混白 0.74（原 0.62）：更亮、更通透，弱化壁纸本身的色相干扰，
         配合无阴影无边框 → 扁平磨砂感 */
    let base = await wallpaperAvgColor();
    if (!base) base = themeLockColor();
    const mixed = mixWithWhite(base || { r: 255, g: 255, b: 255 }, WHITE_MIX);
    return { color: rgbCss(mixed), textShadow: 'none', mode: 'auto' };
  }

  /* ---------------- 渲染 ---------------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function colorStyle(color) {
    return `color:${color.color};text-shadow:${color.textShadow};`;
  }

  /*
    生成锁屏时钟内部 DOM（只出结构，不含最终字号/坐标）。
    真正的尺寸全部由 layout(el, cfg) 依据元素实际宽度计算，
    保证预览（device 为真实尺寸 + 外层 scale）与真实锁屏完全一致。
  */
  function render(cfg, color, fixed) {
    const c = normalize(cfg);
    const hh = fixed ? HH : null;
    const mm = fixed ? MM : null;
    const ds = fixed ? DATE_TEXT : null;
    const ws = fixed ? WEEK_TEXT : null;

    const baseCss = colorStyle(color) +
      `font-family:var(--wj-font);font-variant-numeric:tabular-nums;`;

    let html = '';
    let cssText = '';
    const L = c.layout;

    if (L === 'stack') {
      cssText = baseCss + 'display:flex;flex-direction:column;align-items:center;line-height:1;';
      html = `
        <div class="lkc-time lkc-time--col">
          <span class="lkc-h">${hh || '<span data-hh></span>'}</span>
          <span class="lkc-m">${mm || '<span data-mm></span>'}</span>
        </div>
        <div class="lkc-meta lkc-meta--col">
          <span>${ds || '<span data-date></span>'}</span>
          <span>${ws || '<span data-week></span>'}</span>
        </div>`;
    } else if (L === 'normal') {
      cssText = baseCss + 'display:flex;flex-direction:column;align-items:center;';
      html = `
        <div class="lkc-time lkc-time--row">
          <span class="lkc-h">${hh || '<span data-hh></span>'}</span><span class="lkc-colon">:</span><span class="lkc-m">${mm || '<span data-mm></span>'}</span>
        </div>
        <div class="lkc-meta lkc-meta--row">
          <span>${ds || '<span data-date></span>'}</span><span>${ws || '<span data-week></span>'}</span>
        </div>`;
    } else {
      /* offset：绝对定位 + JS 测量（见 layoutOffset） */
      cssText = baseCss + 'position:relative;';
      html = `
        <span class="lkc-h">${hh || '<span data-hh></span>'}</span>
        <span class="lkc-w">${ws || '<span data-week></span>'}</span>
        <span class="lkc-d">${ds || '<span data-date></span>'}</span>
        <span class="lkc-m">${mm || '<span data-mm></span>'}</span>`;
    }
    return { html, cssText };
  }

  /* ---------------- 字体 ink 常数（实测 fontTools 得到） ----------------
     字体：assets/fonts/wj-clock.woff2（Roboto Flex 子集，仅 0-9 与冒号）
     line-height:1 时，元素盒顶到 baseline = 0.842 倍字号。

     ★ 精度说明（回答"能不能舍掉小数"）：
       这些常数只在 layout() 里参与一次乘加，不参与渲染循环、不影响性能。
       位数对性能完全无影响（JS 双精度是定长的，少写几个小数位不会更快）。
       只影响精度：ink 常数单位是 em，误差 0.001em 在 200px 字号下
       = 0.2px，已经低于一个物理像素，肉眼不可能看出来。
       所以统一保留 3 位小数（0.001em ≈ 0.2px @200px）。
       每项为 [inkL, inkT, inkR, inkB]，单位都是「字号」的倍数。 */
  const INK = {
    400: { h: [0.058, 0.067, 0.967, 0.875], m: [0.027, 0.072, 0.833, 0.842] },
    600: { h: [0.043, 0.067, 0.977, 0.870], m: [0.020, 0.073, 0.857, 0.842] },
    700: { h: [0.036, 0.067, 0.982, 0.868], m: [0.016, 0.074, 0.870, 0.842] },
  };
  /* 支持的字重档位（升序）：inkFor() 在这几档之间做线性插值 */
  const INK_KEYS = [400, 600, 700];

  /* ★ 所有两位数组合（00~99）的墨迹包络，用于「时间变化时也不会压字」。
     实测：00 的墨迹比 41 更靠外（下沿多 0.014em、上沿多 0.006em），
     如果按 41 的常数排版，分钟一变 00 就会和星期/日期压上。 */
  const INK_WORST = {
    400: { mT: 0.063, mB: 0.875 },
    600: { mT: 0.067, mB: 0.870 },
    700: { mT: 0.067, mB: 0.868 },
  };

  function inkWorstFor(weight) {
    const w = clamp(weight, 400, 700, 600);
    let lo = INK_KEYS[0], hi = INK_KEYS[INK_KEYS.length - 1];
    for (let i = 0; i < INK_KEYS.length - 1; i++) {
      if (w >= INK_KEYS[i] && w <= INK_KEYS[i + 1]) { lo = INK_KEYS[i]; hi = INK_KEYS[i + 1]; break; }
    }
    if (lo === hi) return INK_WORST[lo];
    const t = (w - lo) / (hi - lo);
    const A = INK_WORST[lo], B = INK_WORST[hi];
    return { mT: A.mT + (B.mT - A.mT) * t, mB: A.mB + (B.mB - A.mB) * t };
  }

  function inkFor(weight) {
    const w = clamp(weight, 400, 700, 600);
    let lo = INK_KEYS[0], hi = INK_KEYS[INK_KEYS.length - 1];
    for (let i = 0; i < INK_KEYS.length - 1; i++) {
      if (w >= INK_KEYS[i] && w <= INK_KEYS[i + 1]) { lo = INK_KEYS[i]; hi = INK_KEYS[i + 1]; break; }
    }
    if (lo === hi) return INK[lo];
    const t = (w - lo) / (hi - lo);
    const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * t);
    return { h: mix(INK[lo].h, INK[hi].h), m: mix(INK[lo].m, INK[hi].m) };
  }

  /* 字高倍数 → 字体可变轴 YTFI（字形本身拉高，非 CSS 缩放）
     YTFI 560~788 是字体真实范围；超过 788 引擎会 clamp，
     所以 >788 的部分改用「字号放大 + 横向压缩」补偿（见 heightPlan）。 */
  const YTFI_MIN = 560, YTFI_MAX = 788, YTFI_DEFAULT = 738;

  function ytfiFor(height) {
    /* height 1.0 → 738（字体默认）；1.6 → 788（字体极限） */
    const t = clamp((height - 1.0) / 0.6, 0, 1, 0);
    return YTFI_DEFAULT + (YTFI_MAX - YTFI_DEFAULT) * t;
  }

  /* ---------------- 字宽（wdth）与字高（YTFI）换算 ---------------- */
  /* wdth 轴影响 ink 宽度但不影响高度：这就是「字宽」的正确做法。
     实测（wght=600, YTFI=788）09 在 wdth=25 时 ink 宽 0.93359em，
     wdth=151 时 1.17580em。中间线性插值。 */
  const WDTH_MIN = 25, WDTH_MAX = 151;
  const WDTH_REL = [
    [25, 1.000], [40, 1.026], [60, 1.061], [80, 1.096],
    [100, 1.130], [125, 1.193], [151, 1.260],
  ];

  /* 字宽滑块 1.0~1.6 → wdth 25~151 */
  function wdthForWidth(width) {
    const t = clamp((width - 1.0) / 0.6, 0, 1, 0);
    return WDTH_MIN + (WDTH_MAX - WDTH_MIN) * t;
  }

  /* 某字重在某 wdth 下，两位数字的 ink 宽（em） */
  function inkWidthForWdth(weight, wdth) {
    const ink = inkFor(weight);
    const base = ink.h[2] - ink.h[0];          // 该字重在 wdth=25 的 ink 宽
    const rel = interpolateTable(WDTH_REL, wdth);
    return base * rel;
  }

  function interpolateTable(table, x) {
    if (x <= table[0][0]) return table[0][1];
    const last = table[table.length - 1];
    if (x >= last[0]) return last[1];
    for (let i = 0; i < table.length - 1; i++) {
      const [x0, y0] = table[i], [x1, y1] = table[i + 1];
      if (x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
    return last[1];
  }

  /* 数字 ink 高随 YTFI 变化（wght=600） */
  const INK_H_738 = 0.740;
  const INK_H_788 = 0.803;
  /* 09:41 整串的 ink 底（用于算视觉高度） */
  const INK_B_FULL = { 400: 0.875, 600: 0.870, 700: 0.868 };

  function inkHForYtfi(ytfi) {
    const t = clamp((ytfi - YTFI_DEFAULT) / (YTFI_MAX - YTFI_DEFAULT), 0, 1, 0);
    return INK_H_738 + (INK_H_788 - INK_H_738) * t;
  }

  /* 字高方案（正常布局）：
     1) 字号恒定（只由目标墨宽反推）→ 宽度永远不变，不会"变大"
     2) YTFI 738→788 让字形本身变高
     3) 剩余高度用 scaleY 补足（纯视觉拉高，不碰宽度）
     4) scaleY 到顶后改 scaleX<1 变窄
     另外：scaleY 以「顶部」为原点，只向下长，绝不向上顶出屏幕。 */
  const MAX_SCALE_Y = 2.4;

  function heightPlan(height) {
    const h = clamp(height, 1.0, 2.2, 1.0);
    const ytfi = ytfiFor(Math.min(h, 1.6));
    const inkH = inkHForYtfi(ytfi);
    let scaleY = (INK_H_738 * h) / inkH;
    let scaleX = 1;
    if (scaleY > MAX_SCALE_Y) {
      const over = scaleY / MAX_SCALE_Y;
      scaleY = MAX_SCALE_Y;
      scaleX = 1 / over;
    }
    return { ytfi, scaleY, scaleX, inkH };
  }

  /* 容器可用竖向高度 = 第一个「高大于宽」的祖先高度 - 其上下 padding */
  function usableHeight(el, W) {
    let p = el.parentElement;
    while (p && p !== document.body) {
      const h = p.clientHeight;
      if (h > W * 1.05) {
        let pad = 0;
        try {
          const cs = getComputedStyle(p);
          pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
        } catch { }
        return Math.max(0, h - pad);
      }
      p = p.parentElement;
    }
    return window.innerHeight || W * 2;
  }

  /* ---------------- 布局：把配置换算成像素 ----------------
     所有尺寸都是「元素宽度 W」的比例，因此：
       - 真实锁屏：W = 设备宽度
       - 预览：device 元素就是真实设备尺寸，外层再用 scale(contain) 缩放
     两者内部得到的 px 完全相同 → 预览与实际 100% 一致。 */
  function layout(el, cfg) {
    if (!el) return;
    const c = normalize(cfg);
    const W = el.clientWidth || el.getBoundingClientRect().width || 390;
    /* 基础字号：按宽度取比例（大号时间） */
    const big = W * 0.27;          // 时间主字号
    /* ★ 日期与星期本来是同一个 small，现在拆成两个常量，方便分别调大小：
         - 日期「1月1日」：上下/正常模式要比原来大一点（0.055 → 0.062）
         - 星期「星期一」：上下/正常保持 0.058，错开模式单独放大 */
    const small = W * 0.058;       // 主体小字基准（星期用）
    const dateFs = W * 0.062;      // 日期字号（比星期略大）
    const weekFs = W * 0.058;      // 星期字号
    /* ★ 日期整体上移量：上下/正常模式都要"往上一点" */
    const metaLift = W * 0.045;
    const weight = c.weight;

    /* ★ 字体挂载：时间用窄高可变字体，日期/星期保持系统字体（要求不变）。
       字重走 font-weight，高度走 font-variation-settings 的 YTFI 轴。
       用 setProperty 而非 cssText +=，避免同一元素反复 layout 时字符串无限累积。 */
    el.querySelectorAll('.lkc-h, .lkc-m, .lkc-colon').forEach(n => {
      n.style.setProperty('font-family', 'var(--wj-clock-font)');
      n.style.fontVariantNumeric = 'tabular-nums';
      n.style.fontWeight = weight;
      n.style.color = 'inherit';
      n.style.textShadow = 'inherit';
    });

    el.querySelectorAll('.lkc-d, .lkc-w, .lkc-meta span, .lkc-colon').forEach(n => {
      n.style.fontWeight = Math.min(weight, 500);
      n.style.color = 'inherit';
      n.style.textShadow = 'inherit';
    });

    const root = el.classList.contains('lkc-root') ? el : el.querySelector('.lkc-root') || el;
    root.style.fontWeight = weight;

    /* 从 offset 切回 stack/normal 时，清掉绝对定位 / scaleY 残留，
       否则同一元素上还留着上一种布局的内联样式。 */
    if (c.layout !== 'offset') {
      el.querySelectorAll('.lkc-h, .lkc-m, .lkc-d, .lkc-w').forEach(n => {
        n.style.position = '';
        n.style.left = '';
        n.style.top = '';
        n.style.margin = '';
        n.style.transform = '';
        n.style.transformOrigin = '';
      });
    }

    if (c.layout === 'stack') {
      /* 上下：09 / 41 竖排。
         ★ 字宽滑块改为调 wdth 轴（用户指出的正确做法）：
           fs 定死在「wdth=25 时墨宽 = W*0.46」，滑块把 wdth 从 25 拉到 151，
           墨宽随之 +26%，而高度完全不变 —— 这才是"字宽只影响宽度"。
         ★ 整体持续调小（0.50 → 0.46 → 0.39 → 0.32），并按可用高度封顶防溢出。 */
      const ink = inkFor(weight);
      const t = root.querySelector('.lkc-time');
      const meta = root.querySelector('.lkc-meta');

      const inkHr = ink.h[3] - ink.h[1];
      const inkT = ink.h[1], inkB = ink.h[3];

      /* ★ 字号按 wdth=25 的基准墨宽定死 —— 保证高度不受字宽滑块影响；
         滑块只改 font-variation-settings 的 wdth 轴（25→151），
         墨宽随之 +26%，高度一点不变。这才是"字宽只影响宽度"。 */
      const wdth = wdthForWidth(c.width);
      const fs = (W * 0.32) / inkWidthForWdth(weight, WDTH_MIN);

      /* 两行墨迹块高（负 margin 吃掉行盒空档后的实际视觉高度） */
      const K = (1 - 0.72 * (1 - inkHr)) + (inkB - inkT);
      const metaH = Math.max(dateFs, weekFs) * 2.2 + W * 0.05 + W * 0.012;
      const usable = usableHeight(root, W);
      const maxBlockH = Math.max(W * 0.3, (usable - metaH) * 0.94);
      const fsFinal = (fs * K > maxBlockH) ? (maxBlockH / K) : fs;

      const ytfi = ytfiFor(1.0);                   // stack 不调字高
      root.querySelectorAll('.lkc-h, .lkc-m').forEach(n => {
        n.style.fontSize = fsFinal + 'px';
        n.style.lineHeight = '1';
        n.style.transform = 'none';
        n.style.fontVariationSettings =
          `"YTFI" ${ytfi}, "wdth" ${wdth}, "wght" ${weight}, "opsz" 14`;
      });
      if (t) {
        t.style.display = 'flex';
        t.style.flexDirection = 'column';
        t.style.alignItems = 'center';
        t.style.transform = 'none';
        t.style.transformOrigin = 'center center';
      }
      /* 两行数字墨迹紧贴 */
      const mEl = root.querySelector('.lkc-m');
      if (mEl) {
        const slack = fsFinal * (1 - inkHr);
        mEl.style.marginTop = (-slack * 0.72) + 'px';
      }
      if (meta) {
        meta.style.display = 'flex';
        meta.style.flexDirection = 'column';
        meta.style.alignItems = 'center';
        /* ★ 日期往上一点：负 margin 把整块 meta 抬起来 */
        meta.style.marginTop = Math.max(0, (W * 0.05) - metaLift) + 'px';
        meta.style.gap = (W * 0.012) + 'px';
      }
      /* ★ 日期比星期大一点（用户要求"1月1日大一点"） */
      const metaSpans = root.querySelectorAll('.lkc-meta span');
      if (metaSpans[0]) metaSpans[0].style.fontSize = dateFs + 'px';
      if (metaSpans[1]) metaSpans[1].style.fontSize = weekFs + 'px';
      Array.prototype.forEach.call(metaSpans, n => { n.style.lineHeight = '1.15'; });
      root.style.height = '';
      root.style.paddingTop = '';
      root.style.overflow = 'visible';
    } else if (c.layout === 'normal') {
      /* 正常：09:41 一行。
         ★ 宽度：用户要 80% 就够，不再贴着 → W*0.80。
         ★ 「顶到顶部」根因：scaleY 默认以中心为原点，放大后向上溢出
           padding-top 区域（看起来顶到状态栏）。改为 origin = 顶部，
           只向下长。
         ★ 「抬高后变大」根因：字号随 height 涨 → ink 宽也涨，整串撑大。
           现在字号恒定，只靠 YTFI + scaleY 变高，宽度锁死 80%。 */
      const plan = heightPlan(c.height);
      const t = root.querySelector('.lkc-time');
      const meta = root.querySelector('.lkc-meta');

      /* 09:41 的 ink 宽（em 倍数，实测 @wdth=25） */
      const INK_W = { 400: 2.07812, 600: 2.13818, 700: 2.16846 };
      const wKey = weight <= 500 ? 400 : (weight <= 650 ? 600 : 700);
      const inkW = INK_W[wKey];

      const fs = (W * 0.80) / inkW;          // ★ 80%，字号恒定

      root.querySelectorAll('.lkc-h, .lkc-m, .lkc-colon').forEach(n => {
        n.style.fontSize = fs + 'px';
        n.style.lineHeight = '1';
        n.style.margin = '0';
        n.style.fontVariationSettings =
          `"YTFI" ${plan.ytfi}, "wdth" ${WDTH_MIN}, "wght" ${weight}, "opsz" 14`;
      });

      /* 纵向封顶：视觉高度不得超出可用区，避免顶到状态栏 */
      const inkB = INK_B_FULL[wKey] || 0.87;
      const usable = usableHeight(root, W);
      const metaH = small * 1.4 + W * 0.035;
      const capH = Math.max(W * 0.25, (usable - metaH) * 0.72);
      let scaleY = plan.scaleY;
      if (fs * inkB * scaleY > capH) scaleY = capH / (fs * inkB);

      if (t) {
        t.style.display = 'flex';
        t.style.flexDirection = 'row';
        t.style.alignItems = 'baseline';
        t.style.justifyContent = 'center';
        t.style.width = '100%';
        t.style.transform = `scale(${plan.scaleX}, ${scaleY})`;
        t.style.transformOrigin = 'center top';      // ★ 只向下长，不顶出屏幕
      }
      if (meta) {
        meta.style.display = 'flex';
        meta.style.flexDirection = 'row';
        meta.style.alignItems = 'baseline';
        meta.style.justifyContent = 'center';
        /* transform 不占布局空间：按视觉墨底把 meta 顶开；
           ★ 再减去 metaLift 让日期/星期往上一点。
           ★ 下限保护 clamp 到 0：h=1 时视觉墨底本来就低于盒底，
             metaLift 会把 margin 算成负数 → 日期会顶进数字里。 */
        const visualBottom = fs * inkB * scaleY;
        const extraOverflow = Math.max(0, visualBottom - fs);
        meta.style.marginTop =
          Math.max(0, extraOverflow + W * 0.035 - metaLift) + 'px';
        meta.style.gap = (W * 0.02) + 'px';
      }
      /* ★ 日期比星期大一点 */
      const metaSpans = root.querySelectorAll('.lkc-meta span');
      if (metaSpans[0]) metaSpans[0].style.fontSize = dateFs + 'px';
      if (metaSpans[1]) metaSpans[1].style.fontSize = weekFs + 'px';
      Array.prototype.forEach.call(metaSpans, n => { n.style.lineHeight = '1.15'; });
      root.style.height = '';
      root.style.paddingTop = '';
      root.style.overflow = 'visible';
    } else {
      layoutOffset(root, c, W, big, small, weight);
    }
  }

  /* 错开布局：四个独立盒子
         09        星期
        （Y 重叠）
         日期       41

     ★ 需求（以用户口述为准）：
       1) 09 更高、41 更矮（字号不同：09 放大、41 缩小）；
       2) 四个盒子紧凑，整体占锁屏宽度 80% 以上；
       3) 星期在 09 右下、日期在 41 左下，都往中间收；
       4) 09 与 41 的 X 紧贴、Y 有重叠；
       5) 日期不压 09、星期不压 41。

     ★ 为什么用 scaleY 而不是加大字号做字高：
       字号一旦变大，ink 宽度同比变宽，整块立刻溢出屏幕（之前 2.0 时
       占宽 118%）。scaleY 只改视觉高度、完全不影响布局宽度，所以
       「宽度铺满」与「高度可调」互不干扰。
       因为坐标全部用实测 ink 常数闭式求解（不依赖 DOM 测量），
       scaleY 后的视觉边界也能精确算出来，预览与实物逐像素一致。 */
  function layoutOffset(root, c, W, big, small, weight) {
    const hour = root.querySelector('.lkc-h');
    const minu = root.querySelector('.lkc-m');
    const dateEl = root.querySelector('.lkc-d');
    const weekEl = root.querySelector('.lkc-w');
    if (!hour || !minu) return;

    const setAbs = (n, css) => {
      if (!n) return;
      Object.assign(n.style, {
        position: 'absolute', display: 'block', lineHeight: '1',
        margin: '0', padding: '0', whiteSpace: 'nowrap',
      }, css);
    };

    const ink = inkFor(weight);
    const sy = clamp(c.height, 1.0, 2.2, 1.0);

    /* ================= 让 09 与 41 等宽（用户要求） =================
       `09` 的 ink 宽是 0.934em、`41` 只有 0.838em（数字 1 天生窄），
       同一个字号下两串数字实际占宽差 11%，看起来一大一小。
       对策：只给 41 加 scaleX 把墨宽拉齐到与 09 相同即可。
       ★ 用户明确说「墨迹没关系，只要等宽就行」→ 纵向不再做 ink 对齐，
         两者共用同一个 scaleY，各自 ink 高的天然差异保留（更自然）。 */
    const hourInkEm = ink.h[2] - ink.h[0];
    const minuInkEm = ink.m[2] - ink.m[0];
    const sxM = hourInkEm / minuInkEm;      // 41 横向拉齐到 09 的墨宽

    /* 字号：两边各占相同墨宽，合计 = W*0.86 */
    const TOTAL_W = W * 0.86;
    const gapX = W * 0.012;
    const inkWSingle = (TOTAL_W - gapX) / 2;
    const fs = inkWSingle / hourInkEm;

    const ytfi = ytfiFor(clamp(c.height, 1.0, 1.6, 1.0));

    const setTimeStyle = (n, sx) => {
      n.style.fontSize = fs + 'px';
      n.style.lineHeight = '1';
      n.style.fontWeight = weight;
      n.style.fontVariationSettings =
        `"YTFI" ${ytfi}, "wdth" ${WDTH_MIN}, "wght" ${weight}, "opsz" 14`;
      n.style.transform = `scale(${sx}, ${sy})`;
      n.style.transformOrigin = 'center center';
    };
    setTimeStyle(hour, 1);
    setTimeStyle(minu, sxM);

    /* 日期 / 星期：系统字体，不缩放。
       ★ 错开模式单独放大：日期比星期更大一点。
       ★ 再放大 18%：小字撑住四角，整体重心更稳（不像之前只有两个大数字撑场）。 */
    const smallPx = small;
    const oDateFs = W * 0.082;      // 错开：日期字号（原 0.070 → 0.082）
    const oWeekFs = W * 0.076;      // 错开：星期字号（原 0.064 → 0.076）
    if (dateEl) {
      dateEl.style.fontSize = oDateFs + 'px';
      dateEl.style.lineHeight = '1';
      dateEl.style.fontWeight = Math.min(weight, 500);
      dateEl.style.transform = 'none';
    }
    if (weekEl) {
      weekEl.style.fontSize = oWeekFs + 'px';
      weekEl.style.lineHeight = '1';
      weekEl.style.fontWeight = Math.min(weight, 500);
      weekEl.style.transform = 'none';
    }

    /* --- 盒内 ink 偏移（视觉值，px）---
       origin:center + scale(sx, sy)：距盒左上 (fx*fs, fy*fs) 的点映射到
         x: fs/2*(1-sx) + fx*fs*sx   y: fs/2*(1-sy) + fy*fs*sy
       即 fs*((1-s)/2 + o*s) */
    const off = (o, s) => fs * ((1 - s) / 2 + o * s);

    const hInkT_v = off(ink.h[1], sy);
    const hInkB_v = off(ink.h[3], sy);
    const hInkL_v = off(ink.h[0], 1);
    const hInkR_v = off(ink.h[2], 1);

    const mInkT_v = off(ink.m[1], sy);
    const mInkB_v = off(ink.m[3], sy);
    const mInkL_v = off(ink.m[0], sxM);
    const mInkR_v = off(ink.m[2], sxM);

    /* 系统字体日期/星期 ink 留白（line-height:1 下汉字约占 0.86）。
       ★ 日期与星期字号现在不同，必须各算一套，否则日期会压到 09/41。 */
    const SM_INK_T = smallPx * 0.07;            // 星期 ink 顶留白
    const SM_INK_B = smallPx * 0.93;            // 星期 ink 底
    const SM_INK_H = SM_INK_B - SM_INK_T;

    const D_INK_T = oDateFs * 0.07;             // 日期 ink 顶留白
    const D_INK_B = oDateFs * 0.93;             // 日期 ink 底
    const D_INK_H = D_INK_B - D_INK_T;

    /* 尺寸也不再假设固定 4/3 字宽，按实际字号估算（首次渲染 offsetWidth 可能为 0） */
    const dW = dateEl ? (dateEl.offsetWidth || oDateFs * 4.6) : 0;
    const wW = weekEl ? (weekEl.offsetWidth || oWeekFs * 3.1) : 0;

    /* ================= 4) 日期/星期微调量 =================
       ★ 用户要求「紧贴」：日期贴着 09 的下方、星期贴着 41 的上方，
         不再各自远离数字。gap 用极小值（≤1px 级别），让它们真正靠拢。 */
    const dateGapX = oDateFs * 0.12;        // 日期右缘离 41 左缘（很小 → 靠紧）
    const weekGapX = oWeekFs * 0.12;        // 星期左缘离 09 右缘（很小 → 靠紧）
    /* ★ 中文汉字在 line-height:1 下，ink 顶/底与盒边各有约 7% 的空白。
       两串字若要视觉贴近，实际 ink 之间的缝 = 两边的留白之和。
       所以这里直接按「字号 × 留白系数」给足缝，字号变大缝也同比变大，
       不会因为放大而互相压上。 */
    const dateGapY = oDateFs * 0.10;        // 日期 ink 顶离 09 ink 底
    /* ★ 星期缝隙要额外留出「时间变化」的余量：分钟从 41 变成 00 时，
       00 的墨迹比 41 更靠外（上沿高 0.006em、下沿低 0.014em，合计约 0.02em）。
       0.28 留了约 1.3px 视觉余量，任何时刻都不会压到 41。 */
    const weekGapY = oWeekFs * 0.28;        // 星期 ink 底离 41 ink 顶

    /* ================= 3) Y 布局：四盒互相紧贴 =================
       目标（用户要求「紧贴」）：
         - 日期 ink 顶 紧贴 09 ink 底
         - 星期 ink 底 紧贴 41 ink 顶
       自洽的推导顺序（不会互相打架）：
         1) 09 ink 顶 = 0（块顶）
         2) 日期 ink 顶 = 09 ink 底 + 缝 → 日期落在 09 正下方
         3) 块底 = 日期 ink 底 → 41 的 ink 底与日期底平齐
         4) 由块底反推 41 的 ink 顶
         5) 星期 ink 底 = 41 ink 顶 - 缝 → 星期永远贴在 41 上方
       这样日期、星期与两个大数的间距是**恒定**的，不受字号/高度影响。 */
    const usable = usableHeight(root, W);

    /* --- 09：ink 顶对齐块顶 0 --- */
    const hourTop = -hInkT_v;
    const hourInkBottomVis = hourTop + hInkB_v;

    /* --- 日期：ink 顶紧贴 09 ink 底 --- */
    const dateInkTopVis = hourInkBottomVis + dateGapY;
    const dateTop = dateInkTopVis - D_INK_T;

    /* --- 块底 = 日期 ink 底 --- */
    let minuInkBottomVis = dateInkTopVis + D_INK_H;

    /* 高度封顶：整块不超过可用区 */
    const maxBlockH = usable * 0.90;
    if (minuInkBottomVis > maxBlockH) minuInkBottomVis = maxBlockH;

    /* --- 41：ink 底与块底平齐，由此反推 ink 顶 ---
       ★ 关键：数字换成 00 时墨迹比 41 更靠外（00 的 inkB 0.856 > 41 的 0.842，
         差 0.014em ≈ 4px）。若按 41 的常数算，时间一到 00 就会和星期压上。
         所以这里用「所有两位数组合的最坏边界」来定位，保证任何时刻都不重叠。 */
    const inkWorst = inkWorstFor(weight);
    const minuInkBWorst = fs * ((1 - sy) / 2 + inkWorst.mB * sy);
    const minuTop = minuInkBottomVis - minuInkBWorst;

    /* --- 星期：ink 底紧贴 41 的 **ink 顶**（同样取最坏组合） --- */
    const minuInkTopWorst = minuTop + fs * ((1 - sy) / 2 + inkWorst.mT * sy);
    const weekInkBottomVis = minuInkTopWorst - weekGapY;
    const weekTop = weekInkBottomVis - SM_INK_B;

    const blockH = minuInkBottomVis;

    /* --- X 方向 --- */
    const hourLeft = 0;
    const minuInkLeftTarget = (hourLeft + hInkR_v) + gapX;
    const minuLeft = minuInkLeftTarget - mInkL_v;

    const weekLeft = (hourLeft + hInkR_v) + weekGapX;
    const dateInkRightTarget = minuInkLeftTarget - dateGapX;   // 日期 ink 右缘目标
    const dateLeft = dateInkRightTarget - dW;

    /* --- 整块水平居中（日期按真实宽度参与，不再用假设的 SM_INK_B） --- */
    const inkLeft = Math.min(hourLeft + hInkL_v, minuLeft + mInkL_v, weekLeft, dateLeft);
    const inkRight = Math.max(hourLeft + hInkR_v, minuLeft + mInkR_v, weekLeft + wW, dateLeft + dW);
    const baseX = (W - (inkRight - inkLeft)) / 2 - inkLeft;

    setAbs(hour, { left: (hourLeft + baseX) + 'px', top: hourTop + 'px' });
    setAbs(minu, { left: (minuLeft + baseX) + 'px', top: minuTop + 'px' });
    setAbs(weekEl, { left: (weekLeft + baseX) + 'px', top: weekTop + 'px' });
    setAbs(dateEl, { left: (dateLeft + baseX) + 'px', top: dateTop + 'px' });

    root.dataset.lkcBlockW = Math.round(inkRight - inkLeft);
    root.dataset.lkcBlockH = Math.round(blockH);

    root.style.transform = 'none';
    root.style.height = blockH + 'px';
    root.style.paddingTop = '0px';
    root.style.boxSizing = 'border-box';
    root.style.overflow = 'visible';
  }

  function previewHTML(cfg) {
    const c = normalize(cfg);
    const r = render(c, syncColorFor(c), true);
    return `<div class="lkc-root lkc-root--${c.layout}" style="${r.cssText}">${r.html}</div>`;
  }

  /* 把配置应用到一个真实容器：出结构 → 测量布局 → （调用方再灌时间） */
  function applyTo(el, cfg, color) {
    if (!el) return;
    const c = normalize(cfg);
    const r = render(c, color || syncColorFor(c), false);
    el.className = 'lkc-root lkc-root--' + c.layout;
    el.style.cssText = r.cssText;
    el.innerHTML = r.html;
    layout(el, c);
  }

  function syncColorFor(c) {
    /* 全部无阴影：扁平磨砂观感（auto 异步取壁纸色后只覆盖 color） */
    if (c.color === 'white') return { color: '#ffffff', textShadow: 'none' };
    if (c.color === 'glass') return { color: 'rgba(255,255,255,.82)', textShadow: 'none' };
    const t = themeLockColor();
    return { color: t ? rgbCss(mixWithWhite(t, WHITE_MIX)) : '#ffffff', textShadow: 'none' };
  }

  /* ---------------- 实时锁屏绑定 ---------------- */
  let liveBound = false;
  let liveCfg = null;
  let liveColor = null;

  function applyToLive(cfg) {
    const host = document.getElementById('lockContent');
    if (!host) return;
    liveCfg = normalize(cfg);
    /* 保留 wujios.html 的时钟定时器更新文本：这里只重建样式骨架，
       并把 data-hh/mm/date/week 占位交给 startClock 更新。 */
    applyTo(host, liveCfg, liveColor || syncColorFor(liveCfg));
    /* 重建后立即灌入当前时间 */
    tickLive();
  }

  function tickLive() {
    if (!liveCfg) return;
    const host = document.getElementById('lockContent');
    if (!host) return;
    const d = new Date();
    const days = ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'];
    const set = (sel, txt) => {
      const el = host.querySelector(sel);
      if (el) el.textContent = txt;
    };
    set('[data-hh]', String(d.getHours()).padStart(2, '0'));
    set('[data-mm]', String(d.getMinutes()).padStart(2, '0'));
    set('[data-date]', `${d.getMonth() + 1}月${d.getDate()}日`);
    set('[data-week]', days[d.getDay()]);
  }

  function init() {
    if (liveBound) return;
    const host = document.getElementById('lockContent');
    if (!host) return;
    liveBound = true;
    liveCfg = read();
    resolveColor(liveCfg).then(c => {
      liveColor = c;
      applyToLive(liveCfg);
    });
    setInterval(tickLive, 15000);
    onChange(cfg => {
      resolveColor(cfg).then(c => { liveColor = c; applyToLive(cfg); });
    });

    /* ★ 换主题后自动重新取色。
       之前 liveColor 一旦算出就永久缓存，换主题时壁纸变了但颜色不变，
       表现为「设置/主题应用换主题时不会自动重新取色」。
       现在订阅 theme.js 发出的 wuji:theme-change 事件，清缓存并重算。 */
    window.addEventListener('wuji:theme-change', () => {
      liveColor = null;                       // 丢掉旧取色缓存
      resolveColor(liveCfg).then(c => {
        liveColor = c;
        applyToLive(liveCfg);
      });
      /* 通知设置等外部预览也刷新 */
      listeners.forEach(fn => { try { fn(liveCfg); } catch (e) { console.error(e); } });
    });
  }

  return {
    get, set, reset, onChange,
    resolveColor,
    previewHTML, applyTo, layout, init,
    wallpaperPreviewHTML,
    LAYOUTS, COLORS, DEFAULTS,
  };
})();
