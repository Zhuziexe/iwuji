(() => {
  /* 当前挂载页面的主题列表刷新回调（foreground 钩子调用） */
  let foregroundRefresh = null;

  /* ★ 系统名称统一从 OpenZhuzi.config 读取：
     zhuzios → ZhuziOS（电脑）；其余 → WujiOS（手机）。
     型号在电脑上固定显示 ZhuziOS。 */
  const OS_NAME = () => {
    const c = window.OpenZhuzi && window.OpenZhuzi.config;
    return c && c.deviceosname === 'zhuzios' ? 'ZhuziOS' : 'WujiOS';
  };
  const OS_MODEL = () => {
    const c = window.OpenZhuzi && window.OpenZhuzi.config;
    if (c && c.deviceosname === 'zhuzios') return 'ZhuziOS';
    const m = c && c.devicemodel;
    if (m === 'iWuji') return 'IWUJI-1';
    if (m === 'iWuji Neo') return 'IWUJINEO';
    return 'WujiOS';
  };

  const ICON = {
    wifi: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`,
    orangeshare: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8 12h8M12 8v8"/></svg>`,
    cellular: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22h.01"/><path d="M7 22v-4"/><path d="M12 22V12"/><path d="M17 22V6"/><path d="M22 22V2"/></svg>`,
    grid: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.6"/></svg>`,
    key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4"/><path d="M10.85 12.15 19 4"/><path d="M18 5l2 2"/><path d="M15 8l2 2"/></svg>`,
    storage: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="8" ry="2.6"/><path d="M4 6v5c0 1.44 3.58 2.6 8 2.6s8-1.16 8-2.6V6"/><path d="M4 12v5c0 1.44 3.58 2.6 8 2.6s8-1.16 8-2.6v-5"/></svg>`,
    paint: `<svg viewBox="0 0 24 24"><rect width="24" height="24" fill="#ff375f" /><rect x="4.35" y="0.98" width="15.3" height="8.6" rx="1.13" fill="#FFFFFF" /><rect x="5.03" y="9.98" width="14.18" height="2.03" rx="0.45" fill="#FFFFFF" /><rect x="10.2" y="12" width="3.6" height="10.8" rx="1.13" fill="#FFFFFF" /></svg>`,
    sound: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    backup: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 0 1 13.6-5.7"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.6 5.7"/><path d="M4 20v-4.5h4.5"/><rect x="9" y="10" width="6" height="4" rx="1" fill="currentColor" stroke="none"/></svg>`,
  };

  function formatBytes(n) {
    if (!n || n < 0) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(2) + ' MB';
    return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }

  function imgToCanvas(src, w, h) {
    const canvas = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.cssText = 'width:100%;height:100%;display:block;';
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const s = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    };
    img.onerror = () => { };
    img.src = src;
    return canvas;
  }

  function imgToCanvasNatural(src, cssWidth) {
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'width:100%;height:auto;display:block;';
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cssWidth || canvas.clientWidth || img.naturalWidth;
      const h = w * img.naturalHeight / img.naturalWidth;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = src;
    return canvas;
  }

  function pinDotsHtml() {
    return `
      <div class="settings-pin-dots" data-pin-dots>
        <span class="settings-pin-dot"></span>
        <span class="settings-pin-dot"></span>
        <span class="settings-pin-dot"></span>
        <span class="settings-pin-dot"></span>
      </div>
    `;
  }

  function pinPadHtml() {
    return `
      <div class="settings-pin-pad" data-pin-pad>
        <button class="settings-pin-key" data-digit="1">1</button>
        <button class="settings-pin-key" data-digit="2">2</button>
        <button class="settings-pin-key" data-digit="3">3</button>
        <button class="settings-pin-key" data-digit="4">4</button>
        <button class="settings-pin-key" data-digit="5">5</button>
        <button class="settings-pin-key" data-digit="6">6</button>
        <button class="settings-pin-key" data-digit="7">7</button>
        <button class="settings-pin-key" data-digit="8">8</button>
        <button class="settings-pin-key" data-digit="9">9</button>
        <button class="settings-pin-key settings-pin-key--empty" disabled></button>
        <button class="settings-pin-key" data-digit="0">0</button>
        <button class="settings-pin-key settings-pin-key--action" data-action="backspace">⌫</button>
      </div>
    `;
  }

  function bindPinPad(root, { onComplete } = {}) {
    const padEl = root.querySelector('[data-pin-pad]');
    const dotsEl = root.querySelector('[data-pin-dots]');

    let current = '';
    let locked = false;
    let cancelled = false;

    function updateDots() {
      dotsEl.querySelectorAll('.settings-pin-dot').forEach((dot, i) => {
        dot.classList.toggle('is-filled', i < current.length);
      });
    }

    function fireComplete(pin) {
      if (cancelled) return;
      onComplete?.(pin);
    }

    padEl.addEventListener('click', e => {
      const key = e.target.closest('.settings-pin-key');
      if (!key || key.disabled || locked) return;

      const digit = key.dataset.digit;
      const action = key.dataset.action;

      if (action === 'backspace') {
        current = current.slice(0, -1);
        updateDots();
        return;
      }

      if (digit && current.length < 4) {
        current += digit;
        updateDots();

        if (current.length === 4) {
          locked = true;
          const pin = current;
          setTimeout(() => fireComplete(pin), 160);
        }
      }
    });

    const onKey = e => {
      if (!root.isConnected || locked) return;

      if (/^\d$/.test(e.key) && current.length < 4) {
        current += e.key;
        updateDots();
        if (current.length === 4) {
          locked = true;
          const pin = current;
          setTimeout(() => fireComplete(pin), 160);
        }
      } else if (e.key === 'Backspace') {
        current = current.slice(0, -1);
        updateDots();
      }
    };
    window.addEventListener('keydown', onKey);

    return {
      clear() {
        current = '';
        locked = false;
        updateDots();
      },
      shake() {
        if (navigator.vibrate) {
          try { navigator.vibrate([30, 40, 30]); } catch { }
        }
      },
      destroy() {
        cancelled = true;
        window.removeEventListener('keydown', onKey);
      },
    };
  }

  function bindToggle(root, key) {
    const el = root.querySelector(`[data-toggle="${key}"]`);
    if (!el) return () => { };

    function readState() {
      if (window.ZhuziControlCenter && typeof ZhuziControlCenter.getToggle === 'function') {
        return ZhuziControlCenter.getToggle(key);
      }
      return !!Store.get('wujios.' + key, false);
    }

    function writeState(v) {
      if (window.ZhuziControlCenter && typeof ZhuziControlCenter.setToggle === 'function') {
        ZhuziControlCenter.setToggle(key, v);
        return;
      }
      Store.set('wujios.' + key, v);
      const ccToggle = document.querySelector(`.cc-toggle[data-key="${key}"]`);
      if (ccToggle) ccToggle.classList.toggle('is-on', v);
    }

    function onCCChange(e) {
      if (!e.detail || e.detail.key !== key) return;
      el.classList.toggle('is-on', !!e.detail.value);
    }
    window.addEventListener('wuji:cc-toggle-change', onCCChange);

    el.classList.toggle('is-on', readState());

    function onClick() {
      const next = !el.classList.contains('is-on');
      el.classList.toggle('is-on', next);
      writeState(next);
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch { } }
    }
    el.addEventListener('click', onClick);

    return () => {
      window.removeEventListener('wuji:cc-toggle-change', onCCChange);
      el.removeEventListener('click', onClick);
    };
  }

  function bindPercentSlider(root, ctx, {
    sliderSel, fillSel, labelSel, knobSel, initial, onChange, eventName,
  }) {
    const sliderEl = root.querySelector(sliderSel);
    const fillEl = root.querySelector(fillSel);
    const labelEl = root.querySelector(labelSel);
    const knobEl = knobSel ? root.querySelector(knobSel) : null;
    if (!sliderEl || !fillEl || !labelEl) return () => { };

    let value = Math.max(0, Math.min(100, Number(initial) || 0));
    let dragging = false;
    let activePointer = null;

    function paint(v) {
      const vv = Math.max(0, Math.min(100, v));
      const w = sliderEl.clientWidth;
      if (!w) return;

      /* 旋钮半径与内边距：左右必须留出相同空间，否则 100% 时旋钮贴边被裁、
         或右侧出现过大/过小的空隙（旧版 PAD=4 导致右侧内边距偏小）。 */
      const KNOB_R = 14;
      const PAD = 7;
      const usable = Math.max(1, w - (KNOB_R + PAD) * 2);

      const knobX = PAD + KNOB_R + usable * vv / 100;
      const fillWidth = knobX + KNOB_R - PAD;

      fillEl.style.width = fillWidth + 'px';
      if (knobEl) knobEl.style.left = knobX + 'px';
      labelEl.textContent = vv + '%';
    }
    paint(value);

    function setBlock(on) {
      const item = ctx.nav?.current;
      const el = item?.element;
      if (!el) return;
      if (on) el.dataset.blockBackGesture = '1';
      else delete el.dataset.blockBackGesture;
    }

    function computeFromEvent(e) {
      const rect = sliderEl.getBoundingClientRect();
      const x = e.clientX - rect.left;
      return Math.round(Math.max(0, Math.min(1, x / rect.width)) * 100);
    }

    function onDown(e) {
      e.stopPropagation();
      e.preventDefault();
      setBlock(true);
      dragging = true;
      activePointer = e.pointerId;
      try { sliderEl.setPointerCapture(e.pointerId); } catch { }
      value = computeFromEvent(e);
      paint(value);
      onChange(value);
    }

    function onMove(e) {
      if (!dragging || e.pointerId !== activePointer) return;
      e.preventDefault();
      value = computeFromEvent(e);
      paint(value);
      onChange(value);
    }

    function onUp(e) {
      if (!dragging) return;
      dragging = false;
      activePointer = null;
      setBlock(false);
      try { sliderEl.releasePointerCapture(e.pointerId); } catch { }
    }

    function onTouchStart(e) { e.stopPropagation(); }

    function onExternal(e) {
      if (dragging) return;
      if (!e.detail) return;
      let v = null;
      if (typeof e.detail.volume === 'number') v = e.detail.volume;
      if (typeof e.detail.brightness === 'number') v = e.detail.brightness;
      if (v == null) return;
      value = Math.max(0, Math.min(100, v));
      paint(value);
    }

    sliderEl.addEventListener('touchstart', onTouchStart, { passive: true });
    sliderEl.addEventListener('pointerdown', onDown);
    sliderEl.addEventListener('pointermove', onMove);
    sliderEl.addEventListener('pointerup', onUp);
    sliderEl.addEventListener('pointercancel', onUp);
    if (eventName) window.addEventListener(eventName, onExternal);

    return () => {
      sliderEl.removeEventListener('touchstart', onTouchStart);
      sliderEl.removeEventListener('pointerdown', onDown);
      sliderEl.removeEventListener('pointermove', onMove);
      sliderEl.removeEventListener('pointerup', onUp);
      sliderEl.removeEventListener('pointercancel', onUp);
      if (eventName) window.removeEventListener(eventName, onExternal);
      setBlock(false);
    };
  }

  /* 锁屏时钟预览：★ 完全复刻真实锁屏（锁屏模式，不是开机模式）
     - 壁纸：实时克隆主题 shadow DOM
     - 布局：与真实锁屏一致的 `padding-top:16%` 顶部对齐（不是垂直居中）
     - 尺寸：device 元素 = 真实设备像素，内部 layout() 按真实宽度算 px，
       外层再 scale(contain) 缩进预览框 → 预览与实际逐像素一致 */
  function renderClockPreview(host) {
    if (!host || !window.ZhuziLockClock) return;
    const wallHTML = ZhuziLockClock.wallpaperPreviewHTML?.() || '';
    host.innerHTML = `
      <div class="lkc-preview-device">
        <div class="lkc-preview-wall">${wallHTML}</div>
        <div class="lkc-preview-clock">
          <div class="lkc-lock-content">${ZhuziLockClock.previewHTML(ZhuziLockClock.get())}</div>
        </div>
      </div>
    `;

    const realOs = document.getElementById('os');
    const dw = realOs?.clientWidth || window.innerWidth;
    const dh = realOs?.clientHeight || window.innerHeight;
    const device = host.querySelector('.lkc-preview-device');
    if (device) {
      device.style.width = dw + 'px';
      device.style.height = dh + 'px';
      const ratio = Math.min(host.clientWidth / dw, host.clientHeight / dh) || 0.3;
      device.style.transform = `translate(-50%,-50%) scale(${ratio})`;
    }

    /* 在真实设备尺寸下执行与锁屏相同的布局计算 */
    const root = host.querySelector('.lkc-root');
    if (root) {
      ZhuziLockClock.layout(root, ZhuziLockClock.get());
    }

    /* auto 模式：异步取壁纸色后覆盖（只改 color，无阴影无边框） */
    const cfg = ZhuziLockClock.get();
    if (cfg.color === 'auto') {
      ZhuziLockClock.resolveColor(cfg).then(c => {
        const r2 = host.querySelector('.lkc-root');
        if (!r2) return;
        r2.style.color = c.color;
        r2.style.textShadow = c.textShadow;
        r2.querySelectorAll('*').forEach(el => {
          el.style.color = c.color;
          el.style.textShadow = c.textShadow;
        });
      }).catch(() => { });
    }
  }

  ZhuziApps.register({
    bundlename: 'com.openzhuzi.settings',
    name: '设置',
    icon: '../assets/settings.svg',
    initialRoute: 'home',
    version: '1.2.4',

    foreground() {
      try { foregroundRefresh?.(); } catch (e) { console.error('[settings foreground]', e); }
    },
    styles: `
      .settings-page {
        position: absolute;
        inset: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        touch-action: pan-y;
        background: var(--wj-bg);
        box-sizing: border-box;
        padding: 0 22px 39px;
        display: flex;
        flex-direction: column;
        gap: 17px;
      }
      /* 标题栏 sticky 钉顶：内容从半透明渐变下滚过 → 渐变可见 */
      .settings-page > .wj-titlebar {
        margin: 0 -22px;              /* 撑满整行 */
        padding-left: 22px; padding-right: 22px;
      }
      /* 锁屏时钟入口页没有 wj-titlebar，顶部自行让开状态栏 */
      .lockclock-entry-page {
        padding-top: calc(var(--statusbar-h) + 10px);
      }
      .settings-section {
        flex: 0 0 auto;
        border-radius: 20px;
        background: var(--wj-bg-alt);
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .settings-section[hidden] {
        display: none !important;
      }

      .settings-item {
        display: flex;
        align-items: center;
        flex-direction: row;
        justify-content: flex-start;
        flex-wrap: nowrap;
        gap: 17px;
        width: 100%;
        padding: 11px 20px;
        border: 0;
        background: transparent;
        min-height: 74px;
        color: var(--wj-text);
        font: inherit;
        font-size: var(--wj-fs-lg);
        cursor: pointer;
        text-align: left;
        transition: background .12s;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        -webkit-user-select: none;
      }
      .settings-item + .settings-item {
        border-top: 1px solid rgba(0, 0, 0, .07);
      }
      .settings-item:active {
        background: rgba(0, 0, 0, .06);
      }

      .settings-item__icon {
        width: 50px;
        height: 50px;
        flex: 0 0 50px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        overflow: hidden;
        box-sizing: border-box;
      }
      .settings-item__icon svg {
        width: 29px;
        height: 29px;
        display: block;
      }
      .settings-item__icon img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        background: #ccc;
      }

      .settings-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 20px 25px;
        font-size: var(--wj-fs-lg);
        color: var(--wj-text);
        gap: 17px;
      }
      .settings-note {
        padding: 18px 25px;
        font-size: var(--wj-fs-sm);
        line-height: 1.6;
        color: var(--wj-text-dim, #6f7c8f);
      }
      .settings-row + .settings-row {
        border-top: 1px solid rgba(0, 0, 0, .07);
      }
      .settings-row--tap {
        cursor: pointer;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
        transition: background .12s;
      }
      .settings-row--tap:active {
        background: rgba(0, 0, 0, .04);
      }
      .settings-row__value {
        color: var(--wj-text-dim);
        text-align: right;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .settings-toggle {
        position: relative;
        width: 71px;
        height: 43px;
        border-radius: 22px;
        background: #c8c8cc;
        transition: background .25s ease;
        flex: 0 0 auto;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .settings-toggle.is-on {
        background: #34c759;
      }
      .settings-toggle::after {
        content: "";
        position: absolute;
        top: 3px;
        left: 3px;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 3px 6px rgba(0, 0, 0, .2), 0 0 1px rgba(0, 0, 0, .1);
        transition: transform .25s cubic-bezier(.2, .7, .3, 1);
      }
      .settings-toggle.is-on::after {
        transform: translateX(28px);
      }

      .settings-about-card {
        flex: 0 0 auto;
        padding: 39px 25px 34px;
        border-radius: 25px;
        background: var(--wj-bg-alt);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .settings-about-card__title {
        font-size: 45px;
        font-weight: 700;
        color: var(--wj-text);
        letter-spacing: -.5px;
      }
      .settings-about-card__version {
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-dim);
        letter-spacing: .3px;
      }
      .settings-about-card__btn {
        margin-top: 22px;
        padding: 14px 31px;
        border: 0;
        border-radius: 1399px;
        background: var(--wj-primary);
        color: #fff;
        font: inherit;
        font-size: var(--wj-fs-md);
        font-weight: 500;
        cursor: pointer;
        text-align: center;
        transition: opacity .2s ease, transform .08s ease;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        -webkit-user-select: none;
        min-width: 179px;
      }
      .settings-about-card__btn:active:not(:disabled) { transform: scale(.97); }
      .settings-about-card__btn.is-disabled,
      .settings-about-card__btn:disabled {
        opacity: .55;
        cursor: default;
      }

      .settings-pin-page {
        position: absolute;
        inset: 0;
        padding: 0 4% 3%;
        padding-top: var(--statusbar-h);
        background: var(--wj-bg);
        display: flex;
        flex-direction: column;
        align-items: stretch;
      }

      .settings-pin-header {
        flex: 0 0 auto;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
        margin-top: 28px;
        margin-bottom: 20px;
      }

      .settings-pin-heading {
        font-size: var(--wj-fs-lg);
        font-weight: 600;
        color: var(--wj-text);
        text-align: center;
        min-height: 28px;
        transition: color .2s ease;
      }
      .settings-pin-heading.is-error { color: var(--wj-danger); }

      .settings-pin-dots { display: flex; gap: 25px; }
      .settings-pin-dot {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        border: 4px solid var(--wj-text-dim);
        background: transparent;
        transition: background .12s, transform .12s, border-color .12s;
      }
      .settings-pin-dot.is-filled {
        background: var(--wj-text);
        border-color: var(--wj-text);
        transform: scale(1.12);
      }

      .settings-pin-pad {
        flex: 0 0 auto;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 11px;
        width: 100%;
        max-width: 280px;
        margin: auto auto 0;
      }
      .settings-pin-key {
        aspect-ratio: 1;
        width: 100%;
        border: 0;
        border-radius: 50%;
        background: var(--wj-bg-alt);
        color: var(--wj-text);
        font: inherit;
        font-size: var(--wj-fs-3xl);
        font-weight: 400;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background .12s, transform .08s;
        -webkit-tap-highlight-color: transparent;
      }
      .settings-pin-key:active { transform: scale(.94); background: #dae2f0; }
      .settings-pin-key--empty  { visibility: hidden; pointer-events: none; }
      .settings-pin-key--action { font-size: var(--wj-fs-3xl); }

      .storage-card {
        padding: 28px 25px 22px;
        border-radius: 20px;
        background: var(--wj-bg-alt);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .storage-percent {
        font-size: 48px;
        font-weight: 700;
        color: var(--wj-text);
        line-height: 1;
        letter-spacing: -.5px;
      }

      .storage-bar {
        height: 14px;
        border-radius: 7px;
        background: rgba(0, 0, 0, .08);
        overflow: hidden;
      }

      .storage-bar__fill {
        height: 100%;
        width: 0;
        border-radius: 7px;
        background: var(--wj-primary);
        transition: width .5s cubic-bezier(.2, .7, .3, 1);
      }

      .storage-legend {
        display: flex;
        justify-content: space-between;
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-dim);
        letter-spacing: .2px;
      }

      .storage-hint {
        padding: 0 25px 14px;
        margin-top: -8px;
        font-size: var(--wj-fs-xs);
        color: var(--wj-text-dim);
        line-height: 1.4;
      }
      .storage-hint + .settings-row {
        border-top: 1px solid rgba(0, 0, 0, .07);
      }

      /* ===== 持久化存储卡片：整张可点，不只是标题行 ===== */
      .storage-persist {
        padding: 16px 25px 18px;
        border-radius: 14px;
        background: var(--wj-bg-alt);
        transition: background .14s ease, transform .08s ease;
        -webkit-tap-highlight-color: transparent;
        cursor: pointer;
      }
      .storage-persist.is-tap:active {
        background: rgba(0, 0, 0, .06);
        transform: scale(.992);
      }
      .storage-persist__main {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 17px;
      }
      .storage-persist__title {
        font-size: var(--wj-fs-md);
        color: var(--wj-text);
      }
      .storage-persist__state {
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-dim);
        flex: 0 0 auto;
      }
      .storage-persist__state.is-on {
        color: var(--wj-primary, #3a6ff0);
      }
      .storage-persist__hint {
        margin-top: 8px;
        font-size: var(--wj-fs-xs);
        color: var(--wj-text-dim);
        line-height: 1.45;
      }
      .storage-persist.is-done {
        opacity: .6;
        cursor: default;
      }
      /* iframe 内不显示（持久化只能在外层申请，见下方说明） */
      .storage-persist-section[hidden] { display: none; }

      .app-item {
        gap: 17px;
      }
      .app-item__icon {
        width: 56px;
        height: 56px;
        flex: 0 0 56px;
        border-radius: 14px;
        object-fit: cover;
        background: var(--wj-bg);
        display: block;
      }
      .app-item__info {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .app-item__name {
        font-size: var(--wj-fs-lg);
        color: var(--wj-text);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .app-item__version {
        font-size: var(--wj-fs-xs);
        color: var(--wj-text-dim);
      }

      .app-detail {
        display: flex;
        align-items: center;
        gap: 20px;
        padding: 14px 11px;
      }

      /* 应用详情页没有 wj-titlebar，顶部自行让开状态栏（配合 statusBar: gradient） */
      .app-manage-detail-page {
        padding-top: var(--statusbar-h);
      }

      .app-detail__icon {
        width: 90px;
        height: 90px;
        flex: 0 0 90px;
        border-radius: 22px;
        object-fit: cover;
        background: var(--wj-bg);
        display: block;
      }

      .app-detail__info {
        flex: 1 1 auto;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .app-detail__name {
        font-size: var(--wj-fs-xl);
        font-weight: 600;
        color: var(--wj-text);
        letter-spacing: .2px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .app-detail__version {
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-dim);
        letter-spacing: .3px;
      }

      .app-uninstall-btn {
        display: block;
        width: 100%;
        padding: 20px 28px;
        border: 0;
        border-radius: 1399px;
        background: var(--wj-bg-alt, #f2f5fa);
        color: var(--wj-danger, #e0356b);
        font: inherit;
        font-size: var(--wj-fs-lg);
        font-weight: 500;
        cursor: pointer;
        transition: background .12s ease, opacity .15s ease;
        -webkit-tap-highlight-color: transparent;
      }

      .app-uninstall-btn:active:not(:disabled) {
        background: #dde3ec;
      }

      .app-uninstall-btn:disabled {
        opacity: .5;
        cursor: default;
      }

      .theme-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
      }
      .theme-card {
        display: flex; flex-direction: column; gap: 8px;
        cursor: pointer; -webkit-tap-highlight-color: transparent;
        transition: transform .1s;
      }
      .theme-card:active { transform: scale(.96); }
      .theme-card__thumb {
        width: 100%; aspect-ratio: 3 / 4; border-radius: 17px; overflow: hidden;
        background: var(--wj-bg-alt); box-shadow: 0 3px 11px rgba(0,0,0,.08);
      }
      .theme-card__thumb img {
        width: 100%; height: 100%; object-fit: cover; display: block;
        pointer-events: none; -webkit-user-drag: none;
      }
      .theme-card__name {
        font-size: var(--wj-fs-xs); color: var(--wj-text); text-align: center;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .theme-end { text-align: center; font-size: var(--wj-fs-xs); color: var(--wj-text-dim); padding: 8px 0 3px; }

      /* ===== 锁屏时钟 ===== */
      /* 编辑页：父容器固定不滚；上方预览固定、下方独立滚动并 clip 多余。
         ★ 紧凑：预览更矮、不留卡片灰底与阴影，直接铺在页面上。 */
      .lkc-edit-root {
        position:absolute; inset:0; display:flex; flex-direction:column;
        overflow:hidden; background:var(--wj-bg);
      }
      .lkc-edit-preview-wrap {
        flex:0 0 auto; padding:calc(4px + var(--statusbar-h)) 22px 6px;
      }
      .lkc-edit-preview-wrap .lkc-preview-wrap { max-height:30vh; }
      .lkc-edit-scroll {
        flex:1 1 auto; min-height:0; overflow-y:auto;
        -webkit-overflow-scrolling:touch; overscroll-behavior:contain;
        touch-action:pan-y; padding:0 22px 24px;
        /* ★ 两张卡片之间要有间距：settings-section 自身没有 margin，
           这里用 flex 列 + gap 统一控制，别再靠各卡片自带 padding 凑。 */
        display:flex; flex-direction:column; gap:14px;
      }
      .lkc-edit-scroll .settings-section { margin:0; }
      .lkc-preview-wrap {
        position: relative; width: 100%; aspect-ratio: 3 / 4;
        border-radius: 20px; overflow: hidden;
        background: transparent; box-shadow: none;
      }
      /* 设备等比画布：把整台设备的壁纸 contain 进来（不裁切），
         时钟层与壁纸同尺寸叠加。用 transform:scale 由 JS 按 contain 比例缩放。 */
      .lkc-preview-device {
        position:absolute; left:50%; top:50%;
        width:100%; height:100%;
        transform:translate(-50%,-50%);
        transform-origin:center center;
      }
      .lkc-preview-wall { position:absolute; inset:0; overflow:hidden; background:transparent; }
      .lkc-preview-wall > div { position:absolute; inset:0; }
      /* ★ 锁屏模式：与真实 .view--locked 一致 —— 顶部 16% 对齐、水平居中 */
      .lkc-preview-clock {
        position:absolute; inset:0;
        display:flex; flex-direction:column; align-items:center;
        padding-top:16%; overflow:hidden;
      }
      .lkc-preview-clock .lkc-lock-content { width:100%; display:flex;
        flex-direction:column; align-items:center; }
      .lkc-preview-clock .lkc-root { width:100%; }
      .lkc-btn {
        width:100%; min-height:64px; border:0; border-radius:20px;
        margin-bottom:8px;
        background:var(--wj-primary); color:#fff; font:inherit;
        font-size:var(--wj-fs-lg); font-weight:700; cursor:pointer;
      }
      .lkc-btn:active { filter:brightness(.92); }
      .lkc-field { margin-bottom:22px; }
      .lkc-field:last-child { margin-bottom:0; }
      .lkc-label {
        font-size:var(--wj-fs-md); font-weight:600; color:var(--wj-text);
        margin-bottom:11px;
      }
      .lkc-seg {
        display:flex; gap:8px; background:var(--wj-bg-alt);
        padding:5px; border-radius:14px;
      }
      /* ★ 未选中也保留边框，用户才知道可点 */
      .lkc-seg button {
        flex:1; min-height:48px; border:1.5px solid rgba(0,0,0,.16);
        border-radius:10px; background:transparent; color:var(--wj-text-muted);
        font:inherit; font-size:var(--wj-fs-sm); cursor:pointer;
      }
      .lkc-seg button.on {
        background:var(--wj-primary); color:#fff; font-weight:700;
        border-color:var(--wj-primary);
      }
      .lkc-range { width:100%; accent-color:var(--wj-primary); }
      .lkc-hint {
        margin-top:8px; font-size:var(--wj-fs-xs); color:var(--wj-text-dim);
        min-height:20px;
      }

      .theme-goto-market {
        margin-top: 11px;
        padding: 20px 28px;
        border: 0;
        border-radius: 1399px;
        background: var(--wj-primary);
        color: #fff;
        font: inherit;
        font-size: var(--wj-fs-lg);
        font-weight: 600;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform .08s;
      }
      .theme-goto-market:active { transform: scale(.98); }

      .theme-detail { position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--wj-bg); }
      .theme-detail__scroll {
        flex: 1 1 auto; min-height: 0; overflow-y: auto;
        -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
        padding-top: var(--statusbar-h); padding-bottom: 22px;
      }
      .theme-detail__name {
        font-size: var(--wj-fs-3xl); font-weight: 700; color: var(--wj-text);
        padding: 31px 28px 11px;
      }
      .theme-detail__hero {
        margin: 11px 28px 0; border-radius: 22px; overflow: hidden;
        background: var(--wj-bg-alt); box-shadow: 0 6px 28px rgba(0,0,0,.1);
      }
      .theme-detail__hero img { width: 100%; display: block; pointer-events: none; }
      .theme-detail__footer {
        flex: 0 0 auto; padding: 17px 28px calc(17px + env(safe-area-inset-bottom, 0px));
        border-top: .5px solid var(--wj-border); background: var(--wj-bg);
      }
      .theme-btn {
        position: relative; display: block; width: 100%; height: 67px;
        border: 0; border-radius: 1399px;
        background: var(--wj-primary); color: #fff;
        font: inherit; font-size: var(--wj-fs-lg); font-weight: 600;
        cursor: pointer; -webkit-tap-highlight-color: transparent;
        transition: transform .1s, background .2s;
      }
      .theme-btn:active:not(:disabled) { transform: scale(.98); }
      .theme-btn:disabled { background: var(--wj-bg-alt); color: var(--wj-text-muted); }
      .theme-btn__label {
        display: flex; align-items: center; justify-content: center; height: 100%;
      }
      .settings-slider {
        position: relative;
        width: 100%;
        height: 50px;
        border-radius: 25px;
        background: var(--wj-bg-alt, #eef1f6);
        cursor: pointer;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
      }

      .settings-slider__fill {
        position: absolute;
        top: 6px;
        bottom: 6px;
        left: 6px;
        width: 0;
        background: var(--wj-primary);
        border-radius: 20px;
        pointer-events: none;
      }

      .settings-slider__knob {
        position: absolute;
        top: 50%;
        left: 25px;
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: #ffffff;
        box-shadow:
          0 3px 8px rgba(0, 0, 0, .22),
          0 0 0 1px rgba(0, 0, 0, .04);
        transform: translate(-50%, -50%);
        z-index: 1;
        pointer-events: none;
      }

      .settings-segment {
        display: flex;
        gap: 11px;
      }
      .settings-segment__btn {
        flex: 1 1 0;
        padding: 17px 22px;
        border: 3px solid var(--wj-border, #e6e9ef);
        border-radius: 1399px;
        background: var(--wj-bg-alt);
        color: var(--wj-text);
        font: inherit;
        font-size: var(--wj-fs-lg);
        font-weight: 500;
        cursor: pointer;
        transition: border-color .15s, background .15s, color .15s, transform .08s;
        -webkit-tap-highlight-color: transparent;
      }
      .settings-segment__btn:active { transform: scale(.97); }
      .settings-segment__btn.is-active {
        border-color: var(--wj-primary);
        background: rgba(58, 111, 240, .10);
        color: var(--wj-primary);
        font-weight: 600;
      }
      .backup-status {
        flex: 0 0 auto;
        text-align: center;
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-muted);
        min-height: 28px;
        letter-spacing: .3px;
        line-height: 1.6;
        padding: 6px 11px;
      }
      .backup-status.is-error { color: var(--wj-danger, #e0356b); }
      .backup-status.is-ok    { color: #34c759; }
      .ov-backup {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #070b14;
        overflow: hidden;
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
      }

      .ov-backup__glow {
        position: absolute;
        width: 588px;
        height: 588px;
        border-radius: 50%;
        pointer-events: none;
        filter: blur(84px);
        opacity: .55;
      }
      .ov-backup__glow--1 {
        top: -120px;
        left: -120px;
        background: radial-gradient(circle, rgba(58,111,240,.65), transparent 70%);
      }
      .ov-backup__glow--2 {
        bottom: -140px;
        right: -100px;
        background: radial-gradient(circle, rgba(40,80,200,.55), transparent 70%);
      }

            .ov-backup__content {
        position: relative;
        z-index: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 56px;
        text-align: center;
      }

      .ov-backup__progress {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 67px;
      }
      .ov-backup__progress.is-hide {
        display: none;
      }

      .ov-backup__done {
        display: none;
        flex-direction: column;
        align-items: center;
        gap: 45px;
      }
      .ov-backup__done.is-show {
        display: flex;
      }

      .ov-backup__title {
        font-size: 39px;
        font-weight: 700;
        color: #ffffff;
        letter-spacing: 4px;
        text-shadow: 0 6px 28px rgba(58,111,240,.4);
      }

      .ov-backup__orb {
        width: min(235px, 44vw);
        height: min(235px, 44vw);
        border-radius: 50%;
        border: 4px solid #3a6ff0;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow:
          0 0 42px rgba(58,111,240,.35),
          inset 0 0 42px rgba(58,111,240,.15);
        background: radial-gradient(circle at 40% 30%, rgba(58,111,240,.15), transparent 60%);
      }

      .ov-backup__percent {
        font-size: clamp(42px, 9vw, 53px);
        font-weight: 700;
        color: #ffffff;
        font-variant-numeric: tabular-nums;
        letter-spacing: 1px;
        text-shadow: 0 3px 17px rgba(58,111,240,.5);
      }

      .ov-backup__check {
        width: 118px;
        height: 118px;
        border-radius: 50%;
        border: 4px solid #3a6ff0;
        background: radial-gradient(circle at 40% 30%, rgba(58,111,240,.18), transparent 60%);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #3a6ff0;
        box-shadow:
          0 0 45px rgba(58,111,240,.4),
          inset 0 0 28px rgba(58,111,240,.15);
      }
      .ov-backup__check svg {
        width: 56px;
        height: 56px;
        display: block;
      }

      .ov-backup__btn {
        min-width: 235px;
        padding: 20px 62px;
        border: 0;
        border-radius: 1399px;
        background: #3a6ff0;
        color: #fff;
        font: inherit;
        font-size: var(--wj-fs-xl);
        font-weight: 600;
        letter-spacing: 3px;
        cursor: pointer;
        box-shadow: 0 11px 34px rgba(58,111,240,.5);
        transition: transform .1s, filter .15s;
        -webkit-tap-highlight-color: transparent;
      }
      .ov-backup__btn:active {
        transform: scale(.96);
        filter: brightness(.9);
      }
      .sideload-status {
        padding: 17px 25px;
        text-align: center;
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-muted);
        letter-spacing: .3px;
        line-height: 1.6;
        min-height: 28px;
      }
      .sideload-status.is-error { color: var(--wj-danger, #e0356b); }
      .sideload-status.is-ok    { color: #34c759; }
      .sideload-status.is-busy  { color: var(--wj-primary); }
      .sideload-tip {
        padding: 20px 25px;
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-muted);
        line-height: 1.7;
      }
      .sideload-tip code {
        padding: 1px 7px;
        border-radius: 6px;
        background: rgba(0, 0, 0, .06);
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: var(--wj-fs-xs);
      }
    `,

    overlays: [
      {
        name: 'backup',

        render() {
          return `
            <div class="ov-backup">
              <div class="ov-backup__glow ov-backup__glow--1"></div>
              <div class="ov-backup__glow ov-backup__glow--2"></div>
              <div class="ov-backup__content">

                <div class="ov-backup__progress" id="ovBackupProgress">
                  <div class="ov-backup__title" id="ovBackupTitle">数据备份中</div>
                  <div class="ov-backup__orb">
                    <span class="ov-backup__percent" id="ovBackupPercent">0%</span>
                  </div>
                </div>

                <div class="ov-backup__done" id="ovBackupDone">
                  <div class="ov-backup__check">
                    <svg viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="3"
                         stroke-linecap="round" stroke-linejoin="round">
                      <path d="M5 12l5 5 9-11"/>
                    </svg>
                  </div>
                  <div class="ov-backup__title">数据备份完成</div>
                  <button class="ov-backup__btn" id="ovBackupOk"
                          type="button" data-overlay-interactive>确定</button>
                </div>

              </div>
            </div>
          `;
        },

        mount(root) {
          const progressEl = root.querySelector('#ovBackupProgress');
          const doneEl = root.querySelector('#ovBackupDone');
          const percentEl = root.querySelector('#ovBackupPercent');
          const titleEl = root.querySelector('#ovBackupTitle');
          const okBtn = root.querySelector('#ovBackupOk');

          const startTime = performance.now();
          let exportData = null;    // 导出完成后先存住，进度走完再下载
          let exportDone = false;
          let exportDoneTime = 0;
          let percentAtDone = 0;
          let failed = false;
          let finished = false;   // 100% 到了、下载完了、切到完成态
          let rafId = null;

          function setPercent(p) {
            percentEl.textContent = Math.floor(p) + '%';
          }

          function showDone() {
            finished = true;
            progressEl.classList.add('is-hide');
            doneEl.classList.add('is-show');
          }

          function loop(now) {
            if (!root.isConnected) return;
            if (failed || finished) return;

            if (!exportDone) {
              const elapsed = now - startTime;
              setPercent(Math.min(90, (elapsed / 8000) * 90));
              rafId = requestAnimationFrame(loop);
              return;
            }

            const elapsedSinceDone = now - exportDoneTime;
            if (elapsedSinceDone >= 5000) {
              setPercent(100);
              try {
                if (exportData && window.ZhuziBackup) {
                  ZhuziBackup.downloadJson(exportData);
                }
              } catch (e) {
                console.error('[settings/backup] download failed', e);
              }
              showDone();
              return;
            }

            const displayPercent =
              percentAtDone + (elapsedSinceDone / 5000) * (100 - percentAtDone);
            setPercent(displayPercent);
            rafId = requestAnimationFrame(loop);
          }

          rafId = requestAnimationFrame(loop);

          (async () => {
            try {
              if (!window.ZhuziBackup) throw new Error('备份模块未加载');
              const data = await ZhuziBackup.exportAll();
              if (!root.isConnected) return;

              exportData = data;
              exportDone = true;
              exportDoneTime = performance.now();
              percentAtDone = parseFloat(percentEl.textContent) || 0;
              if (percentAtDone >= 100) percentAtDone = 90;
            } catch (e) {
              console.error('[settings/backup]', e);
              if (!root.isConnected) return;

              failed = true;
              if (rafId) { cancelAnimationFrame(rafId); rafId = null; }

              titleEl.textContent = '备份失败';
              percentEl.textContent = '!';
              percentEl.style.color = '#ff6b6b';

              setTimeout(() => {
                if (root.isConnected) ZhuziOverlay.close();
              }, 2500);
            }
          })();

          okBtn.addEventListener('click', () => {
            ZhuziOverlay.close();
          });

          this._cleanup = () => {
            if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          };
        },

        unmount() {
          this._cleanup?.();
          this._cleanup = null;
        },
      },
    ],
    routes: {
      home: {
        name: 'home',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">设置</h2>
              </div>
            </div>
              

              <div class="settings-section">
                <div class="settings-item" data-act="about">
                  <div class="settings-item__icon">
                    <img src="../assets/com.openzhuzi.settings/iwuji.webp" alt="">
                  </div>
                  <span>这台${window.OpenZhuzi.config.devicemodel}</span>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-item" data-act="wlan">
                  <div class="settings-item__icon" style="background:#3a6ff0">${ICON.wifi}</div>
                  <span>WLAN</span>
                </div>
                <div class="settings-item" data-act="cellular">
                  <div class="settings-item__icon" style="background:#34c759">${ICON.cellular}</div>
                  <span>移动数据</span>
                </div>
                <div class="settings-item" data-act="orangeshare">
                  <div class="settings-item__icon" style="background:#ff9500">${ICON.orangeshare}</div>
                  <span>橙子分享</span>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-item" data-act="sound">
                  <div class="settings-item__icon" style="background:#3a6ff0">${ICON.sound}</div>
                  <span>铃声和音量</span>
                </div>
                <div class="settings-item" data-act="display">
                  <div class="settings-item__icon" style="background:#34c759">${ICON.eye}</div>
                  <span>显示和亮度</span>
                </div>
                <div class="settings-item" data-act="personalize">
                  <div class="settings-item__icon" style="background:#ff375f">${ICON.paint}</div>
                  <span>桌面和个性化</span>
                </div>
                <div class="settings-item" data-act="biometric">
                  <div class="settings-item__icon" style="background:#00c7be">${ICON.key}</div>
                  <span>生物识别和密码</span>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-item" data-act="app-manage">
                  <div class="settings-item__icon" style="background:#ffb800">${ICON.grid}</div>
                  <span>应用管理</span>
                </div>
                <div class="settings-item" data-act="storage">
                  <div class="settings-item__icon" style="background:#5856d6">${ICON.storage}</div>
                  <span>存储</span>
                </div>
                <div class="settings-item" data-act="backup">
                  <div class="settings-item__icon" style="background:#3a6ff0">${ICON.backup}</div>
                  <span>备份和恢复</span>
                </div>
              </div>

              <div class="settings-section" id="devSection" hidden>
                <div class="settings-item" data-act="devmode">
                  <div class="settings-item__icon" style="background:#8e8e93">
                    <svg viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2.2"
                         stroke-linecap="round" stroke-linejoin="round">
                      <path d="M8 7l-5 5 5 5"/>
                      <path d="M16 7l5 5-5 5"/>
                      <path d="M14 4l-4 16"/>
                    </svg>
                  </div>
                  <span>开发者选项</span>
                </div>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          root.querySelector('[data-act="about"]')
            ?.addEventListener('click', () => ctx.push('about'));
          root.querySelector('[data-act="wlan"]')
            ?.addEventListener('click', () => ctx.push('wlan'));
          root.querySelector('[data-act="cellular"]')
            ?.addEventListener('click', () => ctx.push('cellular'));
          root.querySelector('[data-act="orangeshare"]')
            ?.addEventListener('click', () => ctx.push('orangeshare'));
          root.querySelector('[data-act="personalize"]')
            ?.addEventListener('click', () => ctx.push('personalize'));
          root.querySelector('[data-act="storage"]')
            ?.addEventListener('click', () => ctx.push('storage'));
          root.querySelector('[data-act="app-manage"]')
            ?.addEventListener('click', () => ctx.push('app-manage'));
          root.querySelector('[data-act="biometric"]')
            ?.addEventListener('click', () => ctx.push('biometric'));
          root.querySelector('[data-act="sound"]')
            ?.addEventListener('click', () => ctx.push('sound'));
          root.querySelector('[data-act="display"]')
            ?.addEventListener('click', () => ctx.push('display'));
          root.querySelector('[data-act="backup"]')
            ?.addEventListener('click', () => ctx.push('backup'));
          root.querySelector('[data-act="devmode"]')
            ?.addEventListener('click', () => ctx.push('devmode'));

          /* ★ 开发者选项 section 显隐 */
          const devSection = root.querySelector('#devSection');
          function syncDevSection() {
            if (devSection) devSection.hidden = !Store.get('devMode.enabled', false);
          }
          syncDevSection();

          /* 从 about 返回时，Store 可能刚被解锁，重新同步 */
          const offDevSync = ctx.nav.onChange(() => {
            if (ctx.nav.current?.route?.name === 'home') syncDevSection();
          });

          const target = ctx.data && ctx.data.route;
          if (target && ctx.nav && ctx.nav.routes && ctx.nav.routes[target]) {
            requestAnimationFrame(() => {
              ctx.nav.reset(target, {});
            });
          }

          return () => { offDevSync(); };
        },
      },

      about: {
        name: 'about',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">关于本机</h2>
              </div>
            </div>
              

              <div class="settings-about-card">
                <div class="settings-about-card__title">${OS_NAME()}</div>
                <div class="settings-about-card__version">2.0.121</div>
                <div class="settings-about-card__btn" id="checkUpdateBtn">检查更新</div>
              </div>

              <div class="settings-section">
                <div class="settings-row">
                  <span>设备名称</span>
                  <span class="settings-row__value">${(window.OpenZhuzi && window.OpenZhuzi.config.devicename) || window.OpenZhuzi.config.devicemodel}</span>
                </div>
                <div class="settings-row">
                  <span>型号</span>
                  <span class="settings-row__value">${OS_MODEL()}</span>
                </div>
                <div class="settings-row settings-row--tap" id="aboutVersionRow">
                  <span>${OS_NAME()}版本</span>
                  <span class="settings-row__value">2.0.121</span>
                </div>
                <div class="settings-row">
                  <span>OpenZhuzi版本</span>
                  <span class="settings-row__value">2.0 Release</span>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-row">
                  <span>运行内存(RAM)</span>
                  <span class="settings-row__value">4GB</span>
                </div>
                <div class="settings-row">
                  <span>存储空间(ROM)</span>
                  <span class="settings-row__value" id="aboutRom">读取中...</span>
                </div>
              </div>
            </div>
          `;
        },

        mount(root) {
          const btn = root.querySelector('#checkUpdateBtn');
          const versionEl = root.querySelector('#aboutVersionRow');
          const romEl = root.querySelector('#aboutRom');

          /* ★ 真实的存储配额：浏览器为本源分配的 quota，而不是编的 64GB */
          if (romEl) {
            (async () => {
              try {
                if (!navigator.storage || !navigator.storage.estimate) {
                  romEl.textContent = '未知';
                  return;
                }
                const est = await navigator.storage.estimate();
                const q = Number(est.quota) || 0;
                if (!q) { romEl.textContent = '未知'; return; }
                if (!root.isConnected) return;
                romEl.textContent = formatBytes(q);
              } catch (e) {
                console.warn('[settings] ROM 读取失败', e);
                if (root.isConnected) romEl.textContent = '未知';
              }
            })();
          }

          let t1 = null, t2 = null;
          let destroyed = false;
          let tapCount = 0;
          let tapTimer = null;

          if (versionEl) {
            versionEl.addEventListener('click', () => {
              if (Store.get('devMode.enabled', false)) {
                ZhuziToast.show('已经处于开发者模式');
                return;
              }

              tapCount++;
              clearTimeout(tapTimer);
              tapTimer = setTimeout(() => { tapCount = 0; }, 2000);

              if (tapCount >= 7) {
                tapCount = 0;
                clearTimeout(tapTimer);
                Store.set('devMode.enabled', true);
                ZhuziToast.show('开发者模式已开启', 2500);
                if (navigator.vibrate) {
                  try { navigator.vibrate([20, 40, 20]); } catch { }
                }
                return;
              }
            });
          }

          if (btn) {
            btn.addEventListener('click', () => {
              if (btn.classList.contains('is-disabled') || destroyed) return;
              btn.classList.add('is-disabled');
              btn.textContent = '检查更新中';

              t1 = setTimeout(() => {
                if (destroyed) return;
                btn.textContent = '已是最新版本';
                t2 = setTimeout(() => {
                  if (destroyed) return;
                  btn.classList.remove('is-disabled');
                  btn.textContent = '检查更新';
                }, 2000);
              }, 3000);
            });
          }

          return () => {
            destroyed = true;
            clearTimeout(t1);
            clearTimeout(t2);
            clearTimeout(tapTimer);
          };
        },
      },

      wlan: {
        name: 'wlan',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">WLAN</h2>
              </div>
            </div>
              

              <div class="settings-section">
                <div class="settings-row">
                  <span>WLAN</span>
                  <div class="settings-toggle" data-toggle="wifi" role="switch"></div>
                </div>
              </div>
            </div>
          `;
        },

        mount(root) {
          return bindToggle(root, 'wifi');
        },
      },

      orangeshare: {
        name: 'orangeshare',
        statusBar: { gradient: false },

        render() {
          let num = '';
          try { num = window.ZhuziShare?.getNumber?.() || ''; } catch { }
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">橙子分享</h2>
              </div>
            </div>
              

              <div class="settings-section">
                <div class="settings-row">
                  <span>橙子分享</span>
                  <div class="settings-toggle" data-toggle="orangeshare" role="switch"></div>
                </div>
                <div class="settings-row">
                  <span>我的号码</span>
                  <span id="orangeNum" style="font-weight:700;color:var(--wj-primary)">${num || '未开启'}</span>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-note">
                  打开橙子分享后，其他设备可通过你的号码向你发送文件。文件在设备间直连传输，不经过服务器。
                </div>
              </div>
            </div>
          `;
        },

        mount(root) {
          const dispose = bindToggle(root, 'orangeshare');
          const refreshNum = () => {
            const numEl = root.querySelector('#orangeNum');
            if (!numEl) return false;
            let num = '';
            try { num = window.ZhuziShare?.getNumber?.() || ''; } catch { }
            if (num) { numEl.textContent = num; return true; }
            return false;
          };
          const onToggle = e => {
            if (e.detail?.key !== 'orangeshare') return;
            const numEl = root.querySelector('#orangeNum');
            if (numEl && !refreshNum()) numEl.textContent = e.detail.value ? '连接中…' : '未开启';
          };
          window.addEventListener('wuji:cc-toggle-change', onToggle);
          /* 号码来自电话 peer（开机后异步就绪），轮询到拿到为止 */
          let tries = 0;
          const numTimer = setInterval(() => {
            if (refreshNum() || ++tries > 30) clearInterval(numTimer);
          }, 500);
          refreshNum();
          return () => {
            clearInterval(numTimer);
            window.removeEventListener('wuji:cc-toggle-change', onToggle);
            if (typeof dispose === 'function') dispose();
          };
        },
      },

      cellular: {
        name: 'cellular',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">移动数据</h2>
              </div>
            </div>
              

              <div class="settings-section">
                <div class="settings-row">
                  <span>移动数据</span>
                  <div class="settings-toggle" data-toggle="cellular" role="switch"></div>
                </div>
              </div>
            </div>
          `;
        },

        mount(root) {
          return bindToggle(root, 'cellular');
        },
      },

      storage: {
        name: 'storage',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">存储</h2>
              </div>
            </div>
              

              <div class="storage-card">
                <div class="storage-percent" id="storagePercent">--%</div>
                <div class="storage-bar">
                  <div class="storage-bar__fill" id="storageFill"></div>
                </div>
                <div class="storage-legend">
                  <span id="storageUsed">已使用 --</span>
                  <span id="storageFree">可用 --</span>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-row">
                  <span>应用和数据</span>
                  <span class="settings-row__value" id="storageAppData">计算中...</span>
                </div>
                <div class="settings-row">
                  <span>用户数据</span>
                  <span class="settings-row__value" id="storageUser">计算中...</span>
                </div>
                <div class="storage-hint">用户数据包括图片、视频、文档等</div>
                <div class="settings-row">
                  <span>系统数据</span>
                  <span class="settings-row__value" id="storageSystem">计算中...</span>
                </div>
                <div class="settings-row">
                  <span>${OS_NAME()}</span>
                  <span class="settings-row__value">2.8 GB</span>
                </div>
              </div>

              <div class="settings-section" id="storagePersistSection" hidden>
                <div class="storage-persist is-tap" id="storagePersistRow" role="button" tabindex="0">
                  <div class="storage-persist__main">
                    <span class="storage-persist__title">持久化存储</span>
                    <span class="storage-persist__state" id="storagePersistState">检测中...</span>
                  </div>
                  <div class="storage-persist__hint" id="storagePersistHint">
                    申请后浏览器不会自动清理本站数据，适合长期保存照片和文档
                  </div>
                </div>
              </div>
            </div>
          `;
        },

        mount(root) {
          const percentEl = root.querySelector('#storagePercent');
          const fillEl = root.querySelector('#storageFill');
          const usedEl = root.querySelector('#storageUsed');
          const freeEl = root.querySelector('#storageFree');
          const dataEl = root.querySelector('#storageAppData');
          const userEl = root.querySelector('#storageUser');
          const sysEl = root.querySelector('#storageSystem');
          const persistSection = root.querySelector('#storagePersistSection');
          const persistRow = root.querySelector('#storagePersistRow');
          const persistState = root.querySelector('#storagePersistState');
          const persistHint = root.querySelector('#storagePersistHint');

          /* WujiOS 自身占用：虚构的 2.8GB 系统镜像，计入「已使用」充数。
             真实用量（OPFS/IDB/localStorage）在浏览器里往往只有几十 MB，
             单看那些数字这个存储条几乎是空的，加上系统占用才像个手机。 */
          const SYSTEM_BYTES = 2.8 * 1024 * 1024 * 1024;

          /* 系统数据 = localStorage 所有 key+value 的 UTF-8 字节 */
          function measureLocalStorage() {
            let bytes = 0;
            try {
              for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key == null) continue;
                let val = '';
                try { val = localStorage.getItem(key) || ''; } catch { }
                bytes += new Blob([key]).size + new Blob([val]).size;
              }
            } catch (e) {
              console.warn('[storage] localStorage measure failed', e);
            }
            return bytes;
          }

          async function measureUserData() {
            const fs = window.ZhuziFileSystem;
            if (!fs || !fs.supported) return 0;
            let bytes = 0;
            try {
              const items = await fs.walkAll([]);
              for (const it of items) {
                if (it.kind === 'file') bytes += it.size || 0;
              }
            } catch (e) {
              console.warn('[storage] OPFS measure failed', e);
            }
            return bytes;
          }

          /* ★ 真实配额：navigator.storage.estimate() 给出浏览器为本源分配的
             配额（quota）与已用（usage）。这是唯一真实可信的数字，
             取代了以前硬编码的 64GB「机身内存」。

             注意 usage 已经包含 OPFS + IndexedDB + CacheStorage + localStorage，
             所以三条明细加起来会略小于 usage —— 这是正常的：
             明细是我们能枚举的部分，usage 还含浏览器自己的账。 */
          async function readQuota() {
            if (!navigator.storage || !navigator.storage.estimate) return null;
            try {
              const est = await navigator.storage.estimate();
              const quota = Number(est.quota) || 0;
              const usage = Number(est.usage) || 0;
              /* details 是较新的字段，不一定有；有就拿来精确区分 OPFS/IDB */
              const details = est.usageDetails || null;
              return { quota, usage, details };
            } catch (e) {
              console.warn('[storage] estimate failed', e);
              return null;
            }
          }

          async function update() {
            /* 1. 应用和数据 = 应用代码(wujios-appcode) + AppStorage IndexedDB
                            + 各应用 AppData（/system/AppData/<包名>） */
            let dataBytes = 0;
            try {
              const usage = await AppStorage.usageAll();
              for (const k in usage) {
                dataBytes += (usage[k] && usage[k].bytes) || 0;
              }
            } catch (e) {
              console.warn('[storage] usageAll failed', e);
            }

            try {
              const rows = await ZhuziAppCode.list();
              for (const r of rows) {
                if (r && r.code) {
                  try { dataBytes += new Blob([r.code]).size; } catch { }
                }
              }
            } catch (e) {
              console.warn('[storage] appcode list failed', e);
            }

            /* ★ AppData 占用：应用私有数据目录（assets/files/cache）。
               只读统计，不会因为打开设置页就给应用建目录。 */
            try {
              const ad = await window.AppData?.usageAll?.();
              if (ad && typeof ad.total === 'number') dataBytes += ad.total;
            } catch (e) {
              console.warn('[storage] AppData.usageAll failed', e);
            }

            /* 2. 用户数据（OPFS） */
            const userBytes = await measureUserData();

            /* 3. 系统数据（localStorage） */
            const systemBytes = measureLocalStorage();

            /* 4. 真实配额（浏览器给的，不是编的 64GB） */
            const est = await readQuota();

            if (!root.isConnected) return;

            /* ---- 顶部总览：有真实配额就用配额，否则退回明细合计 ---- */
            /* 已用 = 真实用量 + WujiOS 系统占用（2.8GB，充数用） */
            const detailSum = dataBytes + userBytes + systemBytes;
            const usedEnumerated = SYSTEM_BYTES + detailSum;
            let total, used, free;
            if (est && est.quota > 0) {
              total = est.quota;
              /* usage 是浏览器统计的全量占用（含我们枚举不到的），取更大的那个 */
              used = Math.max(SYSTEM_BYTES + (est.usage || 0), usedEnumerated);
              free = Math.max(0, total - used);
            } else {
              /* 拿不到配额（部分浏览器/隐私模式）：只显示已用，不编总量 */
              total = 0;
              used = usedEnumerated;
              free = 0;
            }

            const pct = total > 0 ? Math.min(100, (used / total) * 100) : 0;

            percentEl.textContent = total > 0 ? pct.toFixed(1) + '%' : '--%';
            fillEl.style.width = (total > 0 ? pct : 0) + '%';
            usedEl.textContent = '已使用 ' + formatBytes(used);
            freeEl.textContent = total > 0 ? '可用 ' + formatBytes(free) : '可用 --';

            dataEl.textContent = formatBytes(dataBytes);
            userEl.textContent = formatBytes(userBytes);
            sysEl.textContent = formatBytes(systemBytes);
          }

          /* ================= 持久化存储 =================
             浏览器默认把 OPFS/IndexedDB 当「可随时清理的缓存」，
             空间紧张时会直接删掉用户照片。requestPersistentStorage 申请
             持久化后就不会被自动清理。
             ★ 只在「不在 iframe 里」时显示：持久化配额按「源」算，
               外层外壳（index.html / iwuji_neo.html）申请才真正生效；
               iframe 内申请浏览器基本一律拒绝，所以内层不显示。
               交互：整张卡片可点；已开启后变灰；不批准就整块隐藏。 */
          const inIframe = (() => {
            try { return window.self !== window.top; } catch { return true; }
          })();

          if (persistSection) persistSection.hidden = inIframe;

          let persistBusy = false;
          let persistOn = false;

          function setPersistUI(on, text) {
            persistOn = on;
            if (persistState) {
              persistState.textContent = text;
              persistState.classList.toggle('is-on', on);
            }
            if (persistRow) {
              persistRow.classList.toggle('is-done', on);
              persistRow.classList.toggle('is-tap', !on);
            }
          }

          async function refreshPersistState() {
            if (!persistSection || inIframe) return;
            if (!navigator.storage || !navigator.storage.persisted) {
              setPersistUI(false, '不支持');
              if (persistHint) persistHint.textContent = '当前浏览器不支持持久化存储';
              if (persistRow) persistRow.classList.remove('is-tap');
              return;
            }
            try {
              const ok = await navigator.storage.persisted();
              if (!root.isConnected) return;
              if (ok) {
                setPersistUI(true, '已开启');
                if (persistHint) persistHint.textContent = '已开启：浏览器不会自动清理本站数据';
              } else {
                setPersistUI(false, '未开启');
                if (persistHint) persistHint.textContent = '点击申请，浏览器就不会自动清理本站数据';
              }
            } catch (e) {
              console.warn('[storage] persisted failed', e);
              setPersistUI(false, '检测失败');
            }
          }

          async function requestPersist() {
            if (inIframe || persistBusy || persistOn) return;
            if (!navigator.storage || !navigator.storage.persist) {
              try { ZhuziToast?.show?.('当前浏览器不支持持久化存储'); } catch { }
              return;
            }

            persistBusy = true;
            if (persistState) persistState.textContent = '申请中...';
            try {
              /* 可能弹系统框（Firefox），也可能立即返回（Chrome 自行判定） */
              const ok = await navigator.storage.persist();
              if (!root.isConnected) return;
              if (ok) {
                setPersistUI(true, '已开启');
                if (persistHint) persistHint.textContent = '已开启：浏览器不会自动清理本站数据';
                try { ZhuziToast?.show?.('已开启持久化存储'); } catch { }
              } else {
                /* ★ 被拒也不隐藏卡片：保留入口，用户稍后还能再试。
                   （隐藏的话这块就永久消失了，重进设置页也回不来） */
                setPersistUI(false, '未开启');
                if (persistHint) persistHint.textContent = '浏览器未授予，可以稍后再试';
                try { ZhuziToast?.show?.('浏览器未授予，可稍后重试'); } catch { }
              }
            } catch (e) {
              console.warn('[storage] persist failed', e);
              setPersistUI(false, '未开启');
              if (persistHint) persistHint.textContent = '申请失败，可以稍后再试';
              try { ZhuziToast?.show?.('申请失败，可稍后重试'); } catch { }
            } finally {
              persistBusy = false;
            }
          }

          /* 整张卡片可点（鼠标 + 键盘） */
          if (persistRow && !inIframe) {
            persistRow.addEventListener('click', requestPersist);
            persistRow.addEventListener('keydown', e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                requestPersist();
              }
            });
          }
          refreshPersistState();

          update();
        },
      },

      'app-manage': {
        name: 'app-manage',

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">应用管理</h2>
              </div>
            </div>
              
              <div class="settings-section" id="appManageList"></div>
            </div>
          `;
        },

        mount(root, ctx) {
          const listEl = root.querySelector('#appManageList');

          function renderList() {
            const apps = ZhuziApps.all().slice().sort((a, b) => {
              const an = a.name || a.bundlename;
              const bn = b.name || b.bundlename;
              return an.localeCompare(bn, 'zh-Hans-CN');
            });
            if (!apps.length) {
              listEl.innerHTML = `
                <div class="settings-row"><span>没有应用</span></div>
              `;
              return;
            }

            listEl.innerHTML = apps.map(app => `
              <div class="settings-item app-item" data-bundle="${escapeHtml(app.bundlename)}">
                <img class="app-item__icon"
                     src="${escapeHtml(app.icon || '')}"
                     alt="">
                <div class="app-item__info">
                  <div class="app-item__name">${escapeHtml(app.name || app.bundlename)}</div>
                  <div class="app-item__version">${escapeHtml(app.version || '1.0.0')}</div>
                </div>
              </div>
            `).join('');

            listEl.querySelectorAll('.app-item').forEach(el => {
              el.addEventListener('click', () => {
                const bundle = el.dataset.bundle;
                if (!ZhuziApps.get(bundle)) return;
                ctx.push('app-manage-detail', { bundle });
              });
            });
          }

          renderList();

          const off = ctx.nav.onChange(() => {
            if (ctx.nav.current?.route?.name === 'app-manage') {
              renderList();
            }
          });

          return () => off();
        },
      },

      'app-manage-detail': {
        name: 'app-manage-detail',
        statusBar: { gradient: true },

        render(routeCtx) {
          const bundle = routeCtx.data?.bundle;
          const app = bundle ? ZhuziApps.get(bundle) : null;

          if (!app) {
            return `
              <div class="settings-page app-manage-detail-page">
                <div class="settings-section">
                  <div class="settings-row"><span>应用不存在</span></div>
                </div>
              </div>
            `;
          }

          const isSystem = !ZhuziApps.isInstalled(app.bundlename);

          return `
            <div class="settings-page app-manage-detail-page">
              <div class="app-detail">
                <img class="app-detail__icon"
                     src="${escapeHtml(app.icon || '')}"
                     alt="">
                <div class="app-detail__info">
                  <div class="app-detail__name">${escapeHtml(app.name || app.bundlename)}</div>
                  <div class="app-detail__version">${escapeHtml(app.version || '1.0.0')}</div>
                </div>
              </div>

              <button class="app-uninstall-btn"
                      id="appUninstallBtn"
                      type="button"
                      ${isSystem ? 'disabled' : ''}>
                卸载
              </button>

              <div class="settings-section">
                <div class="settings-row">
                  <span>总计</span>
                  <span class="settings-row__value" id="appStorageTotal">计算中...</span>
                </div>
                ${isSystem ? '' : `
                <div class="settings-row">
                  <span>应用</span>
                  <span class="settings-row__value" id="appCodeSize">计算中...</span>
                </div>`}
                <div class="settings-row">
                  <span>数据</span>
                  <span class="settings-row__value" id="appDataSize">计算中...</span>
                </div>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          const bundle = ctx.data?.bundle;
          const btn = root.querySelector('#appUninstallBtn');
          const totalEl = root.querySelector('#appStorageTotal');
          const codeEl = root.querySelector('#appCodeSize');
          const dataEl = root.querySelector('#appDataSize');

          /* ---------- 卸载（原逻辑） ---------- */
          if (bundle && btn && !btn.disabled) {
            let busy = false;

            btn.addEventListener('click', async () => {
              if (busy) return;

              const app = ZhuziApps.get(bundle);
              if (!app) return;

              const res = await ZhuziDialog.show({
                bundlename: '',
                icon: app.icon || '',
                title: `卸载“${app.name || bundle}”`,
                content: '卸载后，应用内本地数据同步清除。',
                buttons: [
                  { value: '取消', color: 'var(--wj-primary)' },
                  { value: '卸载', color: 'var(--wj-danger)' },
                ],
              });

              if (res !== '卸载') return;

              busy = true;
              btn.textContent = '卸载中...';
              btn.disabled = true;

              try {
                await ZhuziAppInstaller.uninstall(bundle);
                ctx.pop();
              } catch (err) {
                console.error('[settings] 卸载失败', err);
                btn.textContent = '卸载';
                btn.disabled = false;
                busy = false;
              }
            });
          }

          /* ---------- 存储统计 ---------- */
          if (bundle) {
            (async () => {
              /* 1. 数据大小（AppStorage + AppData） */
              let dataBytes = 0;
              try {
                dataBytes = await AppStorage.for(bundle).size();
              } catch (e) {
                console.warn('[settings] 读取数据大小失败', bundle, e);
              }

              /* ★ AppData（/system/AppData/<包名>）也算「数据」 */
              try {
                const adBytes = await window.AppData?.appDataSize?.(bundle);
                if (typeof adBytes === 'number') dataBytes += adBytes;
              } catch (e) {
                console.warn('[settings] 读取 AppData 大小失败', bundle, e);
              }

              /* 2. 代码大小（只在市场/侧载应用时算） */
              let codeBytes = 0;
              if (codeEl) {
                try {
                  const rec = await ZhuziAppCode.get(bundle);
                  if (rec && rec.code) {
                    codeBytes = new Blob([rec.code]).size;
                  }
                } catch (e) {
                  console.warn('[settings] 读取代码大小失败', bundle, e);
                }
              }

              if (!root.isConnected) return;

              if (codeEl) codeEl.textContent = formatBytes(codeBytes);
              if (dataEl) dataEl.textContent = formatBytes(dataBytes);
              if (totalEl) totalEl.textContent = formatBytes(codeBytes + dataBytes);
            })();
          }
        },
      },

      biometric: {
        name: 'biometric',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">生物识别和密码</h2>
              </div>
            </div>
              
              <div class="settings-section" id="bioList"></div>
            </div>
          `;
        },

        mount(root, ctx) {
          const listEl = root.querySelector('#bioList');

          function renderList() {
            const hasPwd = !!Store.get('lock.password', '');

            if (hasPwd) {
              listEl.innerHTML = `
                <div class="settings-item" data-act="change">
                  <span>更改锁屏密码</span>
                </div>
                <div class="settings-item" data-act="remove">
                  <span>关闭锁屏密码</span>
                </div>
              `;
            } else {
              listEl.innerHTML = `
                <div class="settings-item" data-act="add">
                  <span>添加锁屏密码</span>
                </div>
              `;
            }

            listEl.querySelectorAll('.settings-item').forEach(el => {
              el.addEventListener('click', () => {
                const act = el.dataset.act;
                if (act === 'add') {
                  ctx.push('pin-set', { requireOld: false });
                } else if (act === 'change') {
                  ctx.push('pin-set', { requireOld: true });
                } else if (act === 'remove') {
                  ctx.push('pin-verify');
                }
              });
            });
          }

          renderList();

          const off = ctx.nav.onChange(() => {
            if (ctx.nav.current?.route?.name === 'biometric') {
              renderList();
            }
          });

          return () => off();
        },
      },

      sound: {
        name: 'sound',
        statusBar: { gradient: false },

        render() {
          const vol = (window.ZhuziControlCenter?.getVolume?.())
            ?? Store.get('wujios.volume', 60);
          const mute = (window.ZhuziControlCenter?.getToggle?.('soundmode'))
            ?? !!Store.get('wujios.soundmode', false);
          const playBoot = Store.get('wujios.playbootsound', true) !== false;

          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">铃声和音量</h2>
              </div>
            </div>
              

              <div class="settings-section"
                   style="padding:20px 25px;gap:17px;display:flex;flex-direction:column;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;">
                  <span>音量</span>
                  <span class="settings-row__value" id="sVolumeLabel">${vol}%</span>
                </div>
                <div class="settings-slider" id="sVolumeSlider">
                  <div class="settings-slider__fill" id="sVolumeFill"></div>
                  <div class="settings-slider__knob" id="sVolumeKnob"></div>
                </div>
              </div>

              <div class="settings-section"
                   style="padding:20px 25px;gap:14px;display:flex;flex-direction:column;">
                <div>音量模式</div>
                <div class="settings-segment" id="sSoundMode">
                  <button class="settings-segment__btn ${!mute ? 'is-active' : ''}"
                          data-mode="ring" type="button">铃声</button>
                  <button class="settings-segment__btn ${mute ? 'is-active' : ''}"
                          data-mode="mute" type="button">静音</button>
                </div>
              </div>

              <div class="settings-section">
                <div class="settings-row">
                  <span>开机铃声</span>
                  <div class="settings-toggle ${playBoot ? 'is-on' : ''}"
                       data-toggle="playbootsound" role="switch"></div>
                </div>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          const segmentEl = root.querySelector('#sSoundMode');
          const bootToggle = root.querySelector('[data-toggle="playbootsound"]');

          const offSlider = bindPercentSlider(root, ctx, {
            sliderSel: '#sVolumeSlider',
            fillSel: '#sVolumeFill',
            labelSel: '#sVolumeLabel',
            knobSel: '#sVolumeKnob',
            initial: window.ZhuziControlCenter?.getVolume?.()
              ?? Store.get('wujios.volume', 60),
            eventName: 'wuji:cc-volume-change',
            onChange: v => {
              try { ZhuziControlCenter?.setVolume?.(v); }
              catch { Store.set('wujios.volume', v); }
            },
          });

          let onCCChange = null;
          let onSegClick = null;
          let onBootToggle = null;

          if (segmentEl) {
            function syncButtons(mute) {
              segmentEl.querySelectorAll('.settings-segment__btn').forEach(b => {
                b.classList.toggle('is-active',
                  (b.dataset.mode === 'mute') === mute);
              });
            }

            onSegClick = e => {
              const btn = e.target.closest('.settings-segment__btn');
              if (!btn || btn.classList.contains('is-active')) return;

              const mute = btn.dataset.mode === 'mute';
              try { ZhuziControlCenter?.setToggle?.('soundmode', mute); }
              catch { Store.set('wujios.soundmode', mute); }

              syncButtons(mute);
              if (navigator.vibrate) { try { navigator.vibrate(8); } catch { } }
            };
            segmentEl.addEventListener('click', onSegClick);

            onCCChange = e => {
              if (!e.detail || e.detail.key !== 'soundmode') return;
              syncButtons(!!e.detail.value);
            };
            window.addEventListener('wuji:cc-toggle-change', onCCChange);
          }

          /* ★ 开机铃声开关 */
          if (bootToggle) {
            onBootToggle = () => {
              const next = !bootToggle.classList.contains('is-on');
              bootToggle.classList.toggle('is-on', next);
              Store.set('wujios.playbootsound', next);
              if (navigator.vibrate) { try { navigator.vibrate(8); } catch { } }
            };
            bootToggle.addEventListener('click', onBootToggle);
          }

          return () => {
            offSlider();
            if (segmentEl && onSegClick) segmentEl.removeEventListener('click', onSegClick);
            if (onCCChange) window.removeEventListener('wuji:cc-toggle-change', onCCChange);
            if (bootToggle && onBootToggle) bootToggle.removeEventListener('click', onBootToggle);
          };
        },
      },

      display: {
        name: 'display',
        statusBar: { gradient: false },

        render() {
          const b = (window.ZhuziControlCenter?.getBrightness?.())
            ?? Store.get('wujios.brightness', 80);
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">显示和亮度</h2>
              </div>
            </div>
              

              <div class="settings-section"
                   style="padding:20px 25px;gap:17px;display:flex;flex-direction:column;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;">
                  <span>亮度</span>
                  <span class="settings-row__value" id="sBrightLabel">${b}%</span>
                </div>
                <div class="settings-slider" id="sBrightSlider">
                  <div class="settings-slider__fill" id="sBrightFill"></div>
                  <div class="settings-slider__knob" id="sBrightKnob"></div>
                </div>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          return bindPercentSlider(root, ctx, {
            sliderSel: '#sBrightSlider',
            fillSel: '#sBrightFill',
            labelSel: '#sBrightLabel',
            knobSel: '#sBrightKnob',
            initial: window.ZhuziControlCenter?.getBrightness?.()
              ?? Store.get('wujios.brightness', 80),
            eventName: 'wuji:cc-brightness-change',
            onChange: v => {
              try { ZhuziControlCenter?.setBrightness?.(v); }
              catch { Store.set('wujios.brightness', v); }
            },
          });
        },
      },

      'pin-set': {
        name: 'pin-set',

        render() {
          return `
            <div class="settings-pin-page" id="pinSetPage">
              <div class="settings-pin-header">
                <div class="settings-pin-heading" id="pinSetHeading">设置锁屏密码</div>
                ${pinDotsHtml()}
              </div>
              ${pinPadHtml()}
            </div>
          `;
        },

        mount(root, ctx) {
          const headingEl = root.querySelector('#pinSetHeading');

          const requireOld = !!ctx.data?.requireOld;

          let stage = requireOld ? 'verify' : 'new';
          let newPin = '';

          function setHeading() {
            if (stage === 'verify') headingEl.textContent = '输入当前密码';
            if (stage === 'new') headingEl.textContent = requireOld ? '输入新密码' : '设置锁屏密码';
            if (stage === 'confirm') headingEl.textContent = '再次输入以确认';
            headingEl.classList.remove('is-error');
          }

          function showError(text, onDone) {
            headingEl.textContent = text;
            headingEl.classList.add('is-error');
            if (navigator.vibrate) {
              try { navigator.vibrate([30, 40, 30]); } catch { }
            }
            setTimeout(() => {
              if (!root.isConnected) return;
              headingEl.classList.remove('is-error');
              setHeading();
              onDone?.();
            }, 900);
          }

          setHeading();

          const pad = bindPinPad(root, {
            onComplete(pin) {
              if (stage === 'verify') {
                const stored = Store.get('lock.password', '');
                if (pin === stored) {
                  stage = 'new';
                  setHeading();
                  pad.clear();
                } else {
                  showError('密码错误', () => pad.clear());
                }
                return;
              }

              if (stage === 'new') {
                newPin = pin;
                stage = 'confirm';
                setHeading();
                pad.clear();
                return;
              }

              if (stage === 'confirm') {
                if (pin === newPin) {
                  Store.set('lock.password', newPin);
                  ctx.pop();
                } else {
                  stage = 'new';
                  newPin = '';
                  showError('两次不一致', () => pad.clear());
                }
              }
            },
          });

          return () => pad.destroy?.();
        },
      },

      'pin-verify': {
        name: 'pin-verify',

        render() {
          return `
            <div class="settings-pin-page" id="pinVerifyPage">
              <div class="settings-pin-header">
                <div class="settings-pin-heading" id="pinVerifyHeading">输入当前密码</div>
                ${pinDotsHtml()}
              </div>
              ${pinPadHtml()}
            </div>
          `;
        },

        mount(root, ctx) {
          const headingEl = root.querySelector('#pinVerifyHeading');

          function showError(text, onDone) {
            headingEl.textContent = text;
            headingEl.classList.add('is-error');
            if (navigator.vibrate) {
              try { navigator.vibrate([30, 40, 30]); } catch { }
            }
            setTimeout(() => {
              if (!root.isConnected) return;
              headingEl.classList.remove('is-error');
              headingEl.textContent = '输入当前密码';
              onDone?.();
            }, 900);
          }

          const pad = bindPinPad(root, {
            onComplete(pin) {
              const stored = Store.get('lock.password', '');
              if (pin === stored) {
                Store.set('lock.password', '');
                ctx.pop();
              } else {
                showError('密码错误', () => pad.clear());
              }
            },
          });

          return () => pad.destroy?.();
        },
      },

      personalize: {
        name: 'personalize',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">桌面和个性化</h2>
              </div>
            </div>
              

              <div class="settings-section">
                <div class="settings-item" data-act="themes">
                  <span>主题</span>
                </div>
                <div class="settings-item" data-act="lockclock">
                  <span>锁屏时钟</span>
                </div>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          root.querySelector('[data-act="themes"]')
            ?.addEventListener('click', () => ctx.push('themes'));
          root.querySelector('[data-act="lockclock"]')
            ?.addEventListener('click', () => ctx.push('lockclock'));
        },
      },

      /* ---------- 锁屏时钟（入口页：标题 + 预览 + 更改按钮） ---------- */
      lockclock: {
        name: 'lockclock',

        render() {
          return `
            <div class="settings-page lockclock-entry-page">
              <div class="wj-title">锁屏时钟</div>

              <div class="lkc-preview-wrap" id="lkcPreviewEntry"></div>

              <button class="lkc-btn" id="lkcChangeBtn" type="button">更改</button>
            </div>
          `;
        },

        mount(root, ctx) {
          const host = root.querySelector('#lkcPreviewEntry');
          renderClockPreview(host);

          root.querySelector('#lkcChangeBtn')
            ?.addEventListener('click', () => ctx.push('lockclock-edit'));

          /* ★ 从编辑页返回时刷新预览（pop 不会重新 mount 本页） */
          const offNav = ctx.nav.onChange(() => {
            if (ctx.nav.current?.route?.name === 'lockclock') {
              renderClockPreview(host);
            }
          });

          /* ★ 换主题时壁纸变了，预览必须重新取色 */
          const onTheme = () => {
            if (ctx.nav.current?.route?.name === 'lockclock') {
              renderClockPreview(host);
            }
          };
          window.addEventListener('wuji:theme-change', onTheme);

          return () => { offNav(); window.removeEventListener('wuji:theme-change', onTheme); };
        },
      },

      /* ---------- 锁屏时钟（编辑页：无标题，固定预览 + 滚动调节） ---------- */
      'lockclock-edit': {
        name: 'lockclock-edit',

        render() {
          return `
            <div class="lkc-edit-root">
              <div class="lkc-edit-preview-wrap">
                <div class="lkc-preview-wrap" id="lkcPreviewEdit"></div>
              </div>

              <!-- 下方独立滚动容器：父容器固定，只这里滚，clip 掉多余内容 -->
              <div class="lkc-edit-scroll">
              <div class="settings-section" style="margin-top:14px;">
                <div class="lkc-field" style="padding:16px 20px 0;">
                  <div class="lkc-label">布局</div>
                  <div class="lkc-seg" id="lkcLayoutSeg">
                    <button data-v="stack" type="button">上下</button>
                    <button data-v="normal" type="button">正常</button>
                    <button data-v="offset" type="button">错开</button>
                  </div>
                </div>

                <div class="lkc-field" style="padding:16px 20px;">
                  <div class="lkc-label">字体粗细</div>
                  <div class="lkc-seg" id="lkcWeightSeg">
                    <button data-v="400" type="button">常规</button>
                    <button data-v="600" type="button">中等</button>
                    <button data-v="700" type="button">加粗</button>
                  </div>
                </div>

                <div class="lkc-field" style="padding:0 20px 16px;">
                  <div class="lkc-label">颜色</div>
                  <div class="lkc-seg" id="lkcColorSeg">
                    <button data-v="auto" type="button">自动</button>
                    <button data-v="white" type="button">白色</button>
                    <button data-v="glass" type="button">玻璃</button>
                  </div>
                </div>
              </div>

              <div class="settings-section" id="lkcSizeSection">
                <div class="lkc-field" style="padding:16px 20px 20px;">
                  <div class="lkc-label" id="lkcSizeLabel">字宽</div>
                  <input class="lkc-range" type="range" id="lkcSizeRange" min="100" max="160" value="100">
                  <div class="lkc-hint" id="lkcSizeHint"></div>
                </div>
              </div>
              </div><!-- /lkc-edit-scroll -->
            </div>
          `;
        },

        mount(root, ctx) {
          const cfg = ZhuziLockClock.get();
          const preview = root.querySelector('#lkcPreviewEdit');
          const seg = (id, key, cast) => {
            root.querySelectorAll(`#${id} button`).forEach(b => {
              b.addEventListener('click', () => {
                const v = cast ? cast(b.dataset.v) : b.dataset.v;
                const next = ZhuziLockClock.set({ [key]: v });
                syncUI(next);
                renderClockPreview(preview);
              });
            });
          };
          seg('lkcLayoutSeg', 'layout');
          seg('lkcWeightSeg', 'weight', Number);
          seg('lkcColorSeg', 'color');

          root.querySelector('#lkcSizeRange').addEventListener('input', e => {
            /* 实时读当前布局：换布局后滑块的语义（字宽/字高）会跟着变 */
            const key = ZhuziLockClock.get().layout === 'stack' ? 'width' : 'height';
            ZhuziLockClock.set({ [key]: Number(e.target.value) / 100 });
            syncUI(ZhuziLockClock.get());
            renderClockPreview(preview);
          });

          function syncUI(c) {
            root.querySelectorAll('#lkcLayoutSeg button').forEach(b =>
              b.classList.toggle('on', b.dataset.v === c.layout));
            root.querySelectorAll('#lkcWeightSeg button').forEach(b =>
              b.classList.toggle('on', Number(b.dataset.v) === c.weight));
            root.querySelectorAll('#lkcColorSeg button').forEach(b =>
              b.classList.toggle('on', b.dataset.v === c.color));

            const isStack = c.layout === 'stack';
            root.querySelector('#lkcSizeLabel').textContent = isStack ? '字宽' : '字高';
            const range = root.querySelector('#lkcSizeRange');
            const hint = root.querySelector('#lkcSizeHint');
            if (isStack) {
              range.min = 100; range.max = 160;
              range.value = Math.round(c.width * 100);
              if (hint) hint.textContent = '默认 100%，可往更宽拉';
            } else {
              /* ★ 字高上限提到 220%：超过字体 YTFI 极限(≈160%)后，
                 自动改为「字号放大 + 横向压缩」补偿，仍可继续拉高。 */
              range.min = 100; range.max = 220;
              range.value = Math.round(c.height * 100);
              if (hint) {
                hint.textContent = c.height > 1.6
                  ? '已超字体高度极限，自动放大字号补偿'
                  : '默认 100%，可往更高拉';
              }
            }
          }
          syncUI(cfg);
          renderClockPreview(preview);

          /* ★ 返回本页时重新渲染预览：pop() 只是移除上层 DOM，
             本页不会重新 mount，预览会停留在旧配置。 */
          const offNav = ctx.nav.onChange(() => {
            if (ctx.nav.current?.route?.name === 'lockclock-edit') {
              syncUI(ZhuziLockClock.get());
              renderClockPreview(preview);
            }
          });

          /* ★ 换主题后壁纸变了，auto 取色要重算 → 预览重绘 */
          const onTheme = () => {
            if (ctx.nav.current?.route?.name === 'lockclock-edit') {
              renderClockPreview(preview);
            }
          };
          window.addEventListener('wuji:theme-change', onTheme);

          return () => { offNav(); window.removeEventListener('wuji:theme-change', onTheme); };
        },
      },

      themes: {
        name: 'themes',
        statusBar: { gradient: false },

        render() {
          const sys = Array.isArray(window.SYSTEM_THEMES) ? window.SYSTEM_THEMES : [];
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">主题</h2>
              </div>
            </div>
              

              <div style="font-size: var(--wj-fs-lg);font-weight:600;color:var(--wj-text);">系统主题</div>
              <div class="theme-grid" id="sysThemeGrid">
                ${sys.map(t => `
                  <div class="theme-card" data-id="${escapeHtml(t.id)}" data-sys="1"
                       data-src="${escapeHtml(t.storeimg || '')}">
                    <div class="theme-card__thumb"></div>
                    <div class="theme-card__name">${escapeHtml(t.name)}</div>
                  </div>
                `).join('')}
              </div>

              <div style="font-size: var(--wj-fs-lg);font-weight:600;color:var(--wj-text);margin-top:8px;">我的主题</div>
              <div class="theme-grid" id="myThemeGrid"></div>
              <div class="theme-end" id="myThemeEmpty" hidden>没有更多了</div>

              <button class="theme-goto-market" id="gotoMarketBtn" type="button">
                前往主题市场
              </button>
            </div>
          `;
        },

        mount(root, ctx) {
          const myGrid = root.querySelector('#myThemeGrid');
          const myEmpty = root.querySelector('#myThemeEmpty');
          const gotoBtn = root.querySelector('#gotoMarketBtn');
          const SYS = Array.isArray(window.SYSTEM_THEMES) ? window.SYSTEM_THEMES : [];

          root.querySelectorAll('#sysThemeGrid .theme-card').forEach(card => {
            const thumb = card.querySelector('.theme-card__thumb');
            const src = card.dataset.src;
            if (!thumb || !src) return;
            thumb.innerHTML = '';
            thumb.appendChild(imgToCanvas(src, 160, 213));
          });

          root.querySelectorAll('#sysThemeGrid .theme-card').forEach(el => {
            el.addEventListener('click', () => {
              const t = SYS.find(x => x.id === el.dataset.id);
              if (!t) return;

              const rect = el.getBoundingClientRect();

              ctx.push('theme-detail',
                { theme: t, isSystem: true },
                {
                  origin: {
                    x: rect.left,
                    y: rect.top,
                    w: rect.width,
                    h: rect.height,
                  },
                }
              );
            });
          });

          const DB = () => AppStorage.for('com.openzhuzi.themes');

          async function readDownloaded() {
            try {
              const list = await DB().get('downloaded_themes', []);
              const arr = Array.isArray(list) ? list.slice() : [];
              console.log('[themes] read:', arr.map(t => t && t.id));
              return arr;
            } catch (e) {
              console.error('[themes] read failed:', e);
              return [];
            }
          }

          async function writeDownloaded(list) {
            try {
              await DB().set('downloaded_themes', list);
              console.log('[themes] wrote:', list.map(t => t && t.id));
              return true;
            } catch (e) {
              console.error('[themes] write failed:', e);
              return false;
            }
          }

          async function deleteTheme(themeId) {
            if (themeId === undefined || themeId === null) {
              console.warn('[themes] delete: themeId 为空，放弃');
              return false;
            }
            const list = await readDownloaded();
            const before = list.length;
            const next = list.filter(t => String(t.id) !== String(themeId));
            const after = next.length;
            console.log('[themes] delete:', themeId,
              'before:', before, 'after:', after, 'match:', before - after);

            if (before === after) {
              console.warn('[themes] 未匹配到要删除的主题，list ids =',
                list.map(t => String(t.id)));
              return false;
            }
            return await writeDownloaded(next);
          }

          let menuEl = null;
          let menuOffHandler = null;

          function hideMenu() {
            if (menuOffHandler) {
              document.removeEventListener('pointerdown', menuOffHandler, true);
              menuOffHandler = null;
            }
            if (menuEl) { menuEl.remove(); menuEl = null; }
          }

          function bindLongPressDelete(el, theme) {
            let lpTimer = null;
            let lpFired = false;
            let startX = 0, startY = 0;
            const MOVE_CANCEL = 10;

            el.addEventListener('pointerdown', e => {
              if (e.pointerType === 'mouse' && e.button !== 0) return;
              if (window.ZhuziDialog?.isOpen) return;

              lpFired = false;
              startX = e.clientX;
              startY = e.clientY;

              lpTimer = setTimeout(async () => {
                lpTimer = null;
                lpFired = true;
                if (navigator.vibrate) { try { navigator.vibrate(12); } catch { } }

                const res = await ZhuziDialog.show({
                  bundlename: 'com.openzhuzi.settings',
                  title: '删除主题',
                  content: `确定要删除主题「${theme.name || ''}」吗？`,
                  buttons: [
                    { value: '取消', color: 'var(--wj-primary, #3a6ff0)' },
                    { value: '删除', color: 'var(--wj-danger, #e0356b)' },
                  ],
                });

                if (res !== '删除') return;

                const ok = await deleteTheme(theme.id);
                if (!ok) return;

                if (ZhuziTheme.current === theme.id) {
                  const fallback = (SYS[0] && SYS[0].id) || 'sea';
                  try { await ZhuziTheme.load(fallback); } catch (e) {
                    console.warn('[themes] fallback load failed:', e);
                  }
                }
                await renderMine();
                try { document.dispatchEvent(new CustomEvent('wj:themes-changed', { detail: { id: theme.id, action: 'delete' } })); } catch (e) { }
              }, 600);

              const cleanup = () => {
                document.removeEventListener('pointermove', onMove);
                document.removeEventListener('pointerup', onUp);
                document.removeEventListener('pointercancel', onUp);
              };
              const onMove = ev => {
                if (!lpTimer) return;
                if (Math.abs(ev.clientX - startX) > MOVE_CANCEL ||
                  Math.abs(ev.clientY - startY) > MOVE_CANCEL) {
                  clearTimeout(lpTimer);
                  lpTimer = null;
                  cleanup();
                }
              };
              const onUp = () => {
                if (lpTimer) { clearTimeout(lpTimer); lpTimer = null; }
                cleanup();
              };
              document.addEventListener('pointermove', onMove, { passive: true });
              document.addEventListener('pointerup', onUp);
              document.addEventListener('pointercancel', onUp);
            });

            el.addEventListener('click', e => {
              if (lpFired) {
                lpFired = false;
                e.preventDefault();
                e.stopPropagation();
              }
            }, true);
          }

          async function renderMine() {
            const list = await readDownloaded();

            if (!list.length) {
              myGrid.innerHTML = '';
              myEmpty.hidden = false;
              return;
            }
            myEmpty.hidden = true;

            myGrid.innerHTML = list.map(t => `
              <div class="theme-card" data-id="${escapeHtml(String(t.id))}" data-mine="1"
                   data-src="${escapeHtml(t.storeimg || '')}">
                <div class="theme-card__thumb"></div>
                <div class="theme-card__name">${escapeHtml(t.name || '')}</div>
              </div>
            `).join('');

            myGrid.querySelectorAll('.theme-card').forEach(card => {
              const thumb = card.querySelector('.theme-card__thumb');
              const src = card.dataset.src;
              if (!thumb || !src) return;
              thumb.innerHTML = '';
              thumb.appendChild(imgToCanvas(src, 160, 213));
            });

            const cards = myGrid.querySelectorAll('.theme-card');
            cards.forEach((el, i) => {
              const theme = list[i];
              if (!theme) return;
              el.addEventListener('click', () => {
                const rect = el.getBoundingClientRect();

                ctx.push('theme-detail',
                  { theme, isSystem: false },
                  {
                    origin: {
                      x: rect.left,
                      y: rect.top,
                      w: rect.width,
                      h: rect.height,
                    },
                  }
                );
              });
              bindLongPressDelete(el, theme);
            });
          }

          renderMine();

          /* ★ 前台刷新：注册到模块级钩子，由 foreground() 调用。 */
          foregroundRefresh = () => { try { renderMine(); } catch (e) { console.error(e); } };

          gotoBtn.addEventListener('click', () => {
            try {
              window.ZhuziAppLauncher?.open('com.openzhuzi.themes', {});
            } catch (e) { console.error(e); }
          });

          return () => {
            foregroundRefresh = null;
            hideMenu();
          };
        },
      },

      'theme-detail': {
        name: 'theme-detail',
        transition: 'zoom',
        render(routeCtx) {
          const theme = routeCtx.data?.theme;
          if (!theme) return `<div class="settings-page"><div class="settings-row"><span>主题不存在</span></div></div>`;

          return `
            <div class="theme-detail">
              <div class="theme-detail__scroll">
                <div class="theme-detail__name">${escapeHtml(theme.name)}</div>
                <div class="theme-detail__hero" id="themeHero"></div>
              </div>
              <div class="theme-detail__footer">
                <button class="theme-btn" id="setThemeBtn" type="button">
                  <span class="theme-btn__label">应用</span>
                </button>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          const theme = ctx.data?.theme;
          if (!theme) return;

          const btn = root.querySelector('#setThemeBtn');
          if (!btn) return;

          const hero = root.querySelector('#themeHero');
          if (hero) {
            const src = theme.storeimg || '';
            if (src) hero.appendChild(imgToCanvasNatural(src, 800));
          }

          async function refresh() {
            const active = ZhuziTheme.current === theme.id;
            if (active) {
              btn.disabled = true;
              btn.querySelector('.theme-btn__label').textContent = '使用中';
            } else {
              btn.disabled = false;
              btn.querySelector('.theme-btn__label').textContent = '应用';
            }
          }
          refresh();

          btn.addEventListener('click', async () => {
            if (btn.disabled) return;
            try {
              await ZhuziTheme.load(theme.id);
              refresh();
            } catch (e) { console.error('[theme] 应用失败', e); }
          });
        },
      },
      backup: {
        name: 'backup',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">备份和恢复</h2>
              </div>
            </div>
              

              <div class="settings-section">
                <div class="settings-item" data-act="export" style="justify-content:center;">
                  <span>备份到电脑</span>
                </div>
                <div class="settings-item" data-act="import" style="justify-content:center;color:var(--wj-danger,#e0356b);">
                  <span>从电脑恢复</span>
                </div>
                <input type="file" id="backupFileInput" accept=".wjbk,.json" hidden>
              </div>

              <div class="backup-status" id="backupStatus"></div>
            </div>
          `;
        },

        mount(root, ctx) {
          const statusEl = root.querySelector('#backupStatus');
          const fileInput = root.querySelector('#backupFileInput');
          const exportBtn = root.querySelector('[data-act="export"]');
          const importBtn = root.querySelector('[data-act="import"]');

          let busy = false;

          function setStatus(text, kind) {
            statusEl.textContent = text || '';
            statusEl.classList.toggle('is-error', kind === 'error');
            statusEl.classList.toggle('is-ok', kind === 'ok');
          }

          function ensureBackup() {
            if (window.ZhuziBackup) return true;
            setStatus('备份模块未加载，请检查 backup.js 是否已在 index.html 引入', 'error');
            return false;
          }

          exportBtn.addEventListener('click', () => {
            if (busy || !ensureBackup()) return;
            ZhuziOverlay.open({ bundlename: 'com.openzhuzi.settings', name: 'backup' });
          });

          importBtn.addEventListener('click', () => {
            if (busy || !ensureBackup()) return;
            fileInput.click();
          });

          fileInput.addEventListener('change', async () => {
            const file = fileInput.files && fileInput.files[0];
            fileInput.value = '';
            if (!file) return;

            let answer = '恢复';
            try {
              answer = await ZhuziDialog.show({
                bundlename: 'com.openzhuzi.settings',
                title: '恢复备份',
                content: `将从「${file.name}」恢复全部数据，覆盖当前设备所有应用数据，并自动重启。\n确定继续？`,
                buttons: [
                  { value: '取消', color: 'var(--wj-primary, #3a6ff0)' },
                  { value: '恢复', color: 'var(--wj-danger, #e0356b)' },
                ],
              });
            } catch (_) {
              answer = '取消';
            }
            if (answer !== '恢复') return;

            busy = true;
            importBtn.style.pointerEvents = 'none';
            importBtn.style.opacity = '.55';
            setStatus('正在恢复…');

            try {
              await ZhuziBackup.importAll(file, {
                onProgress: ({ phase, current, total, name }) => {
                  if (phase === 'localStorage') {
                    setStatus('正在恢复设置…');
                  } else if (phase === 'indexedDB') {
                    setStatus('正在恢复应用数据…');
                  } else if (phase === 'opfs-clear') {
                    setStatus('正在清理文件…');
                  } else if (phase === 'opfs-write') {
                    const suffix = name ? `：${name}` : '';
                    setStatus(`正在恢复文件 ${current}/${total}${suffix}`);
                  }
                },
              });
              setStatus('恢复完成，正在重启…', 'ok');
              setTimeout(() => ZhuziBackup.triggerRestart(), 400);
            } catch (e) {
              console.error('[settings/backup]', e);
              setStatus('恢复失败：' + (e.message || '未知错误'), 'error');
              busy = false;
              importBtn.style.pointerEvents = '';
              importBtn.style.opacity = '';
            }
          });
        },
      },
      devmode: {
        name: 'devmode',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="settings-page">
              <div class="wj-titlebar">
              <div class="wj-titlebar__text">
                <h2 class="wj-titlebar__title">开发者选项</h2>
              </div>
            </div>
              

              <div class="settings-section">
                <div class="settings-item" id="sideloadPick">
                  <div class="settings-item__icon" style="background:#8e44ad">
                    <svg viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2.2"
                         stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 3v12"/>
                      <path d="M7 10l5 5 5-5"/>
                      <path d="M5 21h14"/>
                    </svg>
                  </div>
                  <span>侧载应用</span>
                </div>
                <input type="file" id="sideloadInput"
                       accept=".js,application/javascript,text/javascript" hidden>
              </div>

              <div class="sideload-tip" style="padding:3px 25px 0;">
                JS 顶层必须调用
                <code>ZhuziApps.registerInstalled({...})</code>，
                图标请用 <code>data:</code> URL 或远程 <code>https</code> 地址，
                不要用相对路径。
              </div>

              <div class="settings-section">
                <div class="settings-item" id="disableDevBtn"
                     style="color:var(--wj-danger,#e0356b);">
                  <div class="settings-item__icon" style="background:#e0356b">
                    <svg viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="2.2"
                         stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="9"/>
                      <path d="M9 9l6 6"/>
                      <path d="M15 9l-6 6"/>
                    </svg>
                  </div>
                  <span>关闭开发者选项</span>
                </div>
              </div>

              <div class="sideload-status" id="sideloadStatus"></div>
            </div>
          `;
        },

        mount(root, ctx) {
          const pickEl = root.querySelector('#sideloadPick');
          const inputEl = root.querySelector('#sideloadInput');
          const statusEl = root.querySelector('#sideloadStatus');
          const disableBtn = root.querySelector('#disableDevBtn');

          let busy = false;

          function setStatus(text, kind) {
            if (!statusEl) return;
            statusEl.textContent = text || '';
            statusEl.classList.toggle('is-error', kind === 'error');
            statusEl.classList.toggle('is-ok', kind === 'ok');
            statusEl.classList.toggle('is-busy', kind === 'busy');
          }

          function setPickDisabled(on) {
            if (!pickEl) return;
            pickEl.style.pointerEvents = on ? 'none' : '';
            pickEl.style.opacity = on ? '.55' : '';
          }

          /* 临时替换 registerInstalled 捕获 meta */
          function captureRegistration(code) {
            return new Promise((resolve, reject) => {
              const orig = ZhuziApps.registerInstalled;
              let captured = null;
              let count = 0;

              ZhuziApps.registerInstalled = meta => {
                captured = meta;
                count++;
                return true;
              };

              try {
                new Function(code)();
              } catch (e) {
                ZhuziApps.registerInstalled = orig;
                return reject(new Error('执行失败：' + (e.message || e)));
              } finally {
                ZhuziApps.registerInstalled = orig;
              }

              if (count === 0) return reject(new Error('JS 未调用 registerInstalled'));
              if (count > 1) return reject(new Error('JS 注册了多个应用，一次只能侧载一个'));
              if (!captured || !captured.bundlename) {
                return reject(new Error('缺少 bundlename'));
              }
              resolve(captured);
            });
          }

          async function installSideload(meta, code) {
            return ZhuziAppInstaller.install(
              {
                bundle: meta.bundlename,
                name: meta.name,
                icon: meta.icon,
                version: meta.version || '1.0.0',
                author: meta.author,
                description: meta.description,
                devices: meta.devices || meta.platforms,
                fileTypes: meta.fileTypes,
              },
              { force: true, code }
            );
          }

          /* ---------- 侧载 ---------- */
          pickEl.addEventListener('click', () => {
            if (busy) return;
            inputEl.click();
          });

          inputEl.addEventListener('change', async () => {
            const file = inputEl.files && inputEl.files[0];
            inputEl.value = '';
            if (!file || busy) return;

            busy = true;
            setPickDisabled(true);
            setStatus('读取文件…', 'busy');

            try {
              const code = await file.text();
              setStatus('解析应用信息…', 'busy');

              const meta = await captureRegistration(code);
              const bundle = meta.bundlename;

              const exist = ZhuziApps.get(bundle);
              if (exist && !ZhuziApps.isInstalled(bundle)) {
                throw new Error(`包名 ${bundle} 已被系统应用占用`);
              }

              const isUpdate = ZhuziApps.isInstalled(bundle);
              const res = await ZhuziDialog.show({
                bundlename: 'com.openzhuzi.settings',
                icon: meta.icon || '',
                title: isUpdate ? '更新侧载应用' : '安装侧载应用',
                content: `应用：${meta.name || bundle}\n版本：${meta.version || '1.0.0'}\n包名：${bundle}`,
                buttons: [
                  { value: '取消', color: 'var(--wj-primary)' },
                  { value: isUpdate ? '更新' : '安装', color: 'var(--wj-primary)' },
                ],
              });
              if (res !== '安装' && res !== '更新') {
                setStatus('');
                busy = false;
                setPickDisabled(false);
                return;
              }

              setStatus(isUpdate ? '更新中…' : '安装中…', 'busy');
              await installSideload(meta, code);

              setStatus(isUpdate ? '更新成功' : '安装成功', 'ok');
              if (navigator.vibrate) { try { navigator.vibrate(10); } catch { } }

              busy = false;
              setPickDisabled(false);
            } catch (e) {
              console.warn('[sideload]', e);
              setStatus('失败：' + (e.message || '未知错误'), 'error');
              busy = false;
              setPickDisabled(false);
            }
          });

          /* ---------- 关闭开发者选项 ---------- */
          disableBtn.addEventListener('click', async () => {
            if (busy) return;

            const res = await ZhuziDialog.show({
              bundlename: 'com.openzhuzi.settings',
              title: '关闭开发者选项',
              content: '关闭后侧载入口会隐藏，已安装的侧载应用不受影响。',
              buttons: [
                { value: '取消', color: 'var(--wj-primary)' },
                { value: '关闭', color: 'var(--wj-danger)' },
              ],
            });
            if (res !== '关闭') return;

            Store.set('devMode.enabled', false);
            if (navigator.vibrate) { try { navigator.vibrate(10); } catch { } }

            /* 返回首页；首页 nav.onChange 会自动 syncDevSection 隐藏整块 section */
            ctx.pop();
          });
        },
      },
    },
  });
})();
