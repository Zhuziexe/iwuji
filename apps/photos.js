/* =========================================================
   apps/photos.js —— 图库（虚拟列表 + 选择模式 + 批量删除）
   ========================================================= */
(() => {
  const BUNDLE = 'com.openzhuzi.photos';

  const COLS = 3;
  const GAP = 4;
  const OVERSCAN = 2;

  const IMG_EXT = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg']);
  /* 相机录出来的 mp4/webm 也进图库，统一按「项」管理 */
  const VIDEO_EXT = new Set(['mp4', 'webm', 'mov', 'm4v', 'ogv']);

  /* 当前挂载页面的刷新回调（foreground 钩子调用） */
  let foregroundRefresh = null;

  /* ★ 网格页的刷新回调：详情页删除照片后主动调用。
     应用内 push/pop 不会触发 foreground 钩子，若不显式通知，
     返回网格页时虚拟列表的 cells 缓存还是旧的 → 已删照片的格子残留。 */
  let gridReload = null;

  /* ★ detail 路由的返回拦截器：由 mount 注册，route.onBack 调用。
     route.onBack 是路由对象上的方法，访问不到 mount 内的局部状态
     （immersive 等），所以用模块级变量转一手。 */
  let detailBackHandler = null;

  function notifyGridReload() {
    try { gridReload?.(); } catch (e) { console.warn('[photos] grid reload', e); }
  }

  function hasImgExt(name) {
    const dot = name.lastIndexOf('.');
    if (dot < 0) return false;
    return IMG_EXT.has(name.slice(dot + 1).toLowerCase());
  }

  function isVideoName(name) {
    const dot = name.lastIndexOf('.');
    if (dot < 0) return false;
    return VIDEO_EXT.has(name.slice(dot + 1).toLowerCase());
  }

  /* 图库收图片 + 视频 */
  function isMediaName(name) {
    return hasImgExt(name) || isVideoName(name);
  }

  /* 视频时长显示用 mm:ss */
  function fmtDuration(sec) {
    if (!isFinite(sec) || sec <= 0) return '';
    const total = Math.round(sec);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  /* ---------- 系统音量 ----------
     约定和 store-apps/catchstars.js 的 readVolume()、store-apps/piano.js 一致：
     HardwareUI → ZhuziControlCenter → Store('wujios.volume')，返回 0..100。 */
  function clampVolume(v) {
    const n = Number(v);
    if (!isFinite(n)) return 60;
    return Math.max(0, Math.min(100, n));
  }

  function readVolume() {
    try {
      if (window.HardwareUI?.getVolume) return clampVolume(HardwareUI.getVolume());
      if (window.ZhuziControlCenter?.getVolume) return clampVolume(ZhuziControlCenter.getVolume());
      if (window.Store) return clampVolume(Store.get('wujios.volume', 60));
    } catch { }
    return 60;
  }

  /* ---------- 视频封面缓存 ----------
     滚动出屏再滚回来时会重建 cell；若每次都重读整个视频文件解出首帧，
     滚动会很卡。这里按「文件名 + mtime + size」缓存 dataURL，不占 blob URL。
     上限 60 条，超了按插入顺序淘汰最老的。 */
  const THUMB_CACHE_MAX = 60;
  const thumbCache = new Map();

  function thumbKey(file) {
    return `${file.name}|${file.mtime || 0}|${file.size || 0}`;
  }

  function setThumbCache(key, val) {
    if (thumbCache.has(key)) thumbCache.delete(key);
    thumbCache.set(key, val);
    while (thumbCache.size > THUMB_CACHE_MAX) {
      const oldest = thumbCache.keys().next().value;
      thumbCache.delete(oldest);
    }
  }

  /* 读视频首帧做封面 + 读时长。record 被销毁时自动放弃写回。 */
  function probeVideoThumb(file, record, durEl) {
    const name = file.name;
    const key = thumbKey(file);
    (async () => {
      let vurl = null;
      let vtmp = null;
      let done = false;

      const finish = () => {
        done = true;
        try {
          if (vtmp) {
            vtmp.removeAttribute('src');
            vtmp.load();
          }
        } catch { }
        if (vurl) { URL.revokeObjectURL(vurl); vurl = null; }
      };

      try {
        const f = await ZhuziFileSystem.read(['Pictures', name]);
        if (!f || record.disposed) return;

        vurl = URL.createObjectURL(f);
        vtmp = document.createElement('video');
        vtmp.preload = 'auto';
        vtmp.muted = true;
        vtmp.playsInline = true;
        vtmp.setAttribute('playsinline', '');
        vtmp.setAttribute('webkit-playsinline', '');

        const duration = await new Promise(resolve => {
          const to = setTimeout(() => resolve(0), 4000);   // 4s 拿不到元数据就放弃
          vtmp.addEventListener('loadedmetadata', () => {
            clearTimeout(to);
            resolve(isFinite(vtmp.duration) ? vtmp.duration : 0);
          }, { once: true });
          vtmp.addEventListener('error', () => { clearTimeout(to); resolve(0); }, { once: true });
          vtmp.src = vurl;
          vtmp.load();
        });

        if (record.disposed) { finish(); return; }
        if (duration > 0 && durEl) durEl.textContent = fmtDuration(duration);

        /* 跳 0.1s 处抓帧，避开有些编码的首帧纯黑 */
        const seekTo = duration > 1 ? 0.1 : 0;
        const frameReady = await new Promise(resolve => {
          if (seekTo === 0) { resolve(vtmp.readyState >= 2); return; }
          const to = setTimeout(() => resolve(false), 4000);
          vtmp.addEventListener('seeked', () => { clearTimeout(to); resolve(true); }, { once: true });
          try { vtmp.currentTime = seekTo; } catch { clearTimeout(to); resolve(false); }
        });

        if (record.disposed) { finish(); return; }

        if (frameReady && vtmp.videoWidth) {
          const tw = vtmp.videoWidth;
          const th = vtmp.videoHeight;
          const scale = Math.min(1, 320 / tw);          // 缩略图 320 宽足够
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(tw * scale));
          c.height = Math.max(1, Math.round(th * scale));
          c.getContext('2d').drawImage(vtmp, 0, 0, c.width, c.height);

          const thumb = c.toDataURL('image/jpeg', 0.72);
          record.img.src = thumb;
          record.thumbUrl = thumb;
          setThumbCache(key, { thumb, duration: fmtDuration(duration) });
        }
      } catch (e) {
        console.warn('[photos] video thumb failed', name, e);
      } finally {
        if (!done) finish();
      }
    })();
  }

  const SVG_CHECK = `<svg viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <polyline points="4,12 10,18 20,6"/></svg>`;

  const SVG_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5.2c0-.9 1-1.5 1.8-1l9 6.8a1.2 1.2 0 0 1 0 2l-9 6.8c-.8.5-1.8-.1-1.8-1z"/>
  </svg>`;

  const SVG_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="6.2" y="4.6" width="4" height="14.8" rx="1.4"/>
    <rect x="13.8" y="4.6" width="4" height="14.8" rx="1.4"/>
  </svg>`;

  const SVG_BACK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M15 18l-6-6 6-6"/>
  </svg>`;

  const SVG_SHARE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
    <line x1="8.6" y1="10.5" x2="15.4" y2="6.5"/>
    <line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/>
  </svg>`;

  ZhuziApps.register({
    bundlename: BUNDLE,
    name: '图库',
    icon: '../assets/photos.svg',
    initialRoute: 'home',
    version: '1.4.4',

    /* ★ 回到前台时重新加载列表（拍照/删除后切回即最新）。
       用函数钩子，不再依赖事件广播。 */
    foreground() {
      try { foregroundRefresh?.(); } catch (e) { console.error('[photos foreground]', e); }
    },

    styles: `
      .ph-page {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: var(--wj-bg);
        overflow: hidden;
      }

      /* 渐变标题栏浮在滚动区上方（内容从其透明段透出） */
      .ph-page > .ph-header {
        position: absolute; left: 0; right: 0; top: 0;
        z-index: 6;
        background: linear-gradient(to bottom,
            #fff 0%, rgba(255,255,255,.86) 45%, rgba(255,255,255,0) 100%);
      }
      .ph-header {
        flex: 0 0 auto;
        display: flex; align-items: center; gap: 8px;
        padding: calc(var(--statusbar-h, 0px) + 12px) 16px 14px;
      }
      .ph-header .wj-title { margin: 0; }
      .ph-count {
        flex: 1 1 auto;
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-dim);
      }
      .ph-select-btn {
        flex: 0 0 auto;
        height: 48px; padding: 0 20px;
        border: 0;
        border-radius: 999px;
        background: var(--wj-primary, #3a6ff0);
        color: #fff;
        font: inherit; font-size: var(--wj-fs-sm);
        font-weight: 600;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: opacity .12s, transform .1s, background .12s;
      }
      .ph-stats {
        position: relative;
        z-index: 1;
        text-align: center;
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-dim);
        padding: 4px 0 10px;
      }
      .ph-select-btn:active { transform: scale(.96); opacity: .85; }
      .ph-select-btn.is-active {
        background: var(--wj-text-muted, #5b6478);
        color: #fff;
      }

      .ph-scroll {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        position: relative;
        padding-top: calc(var(--statusbar-h, 0px) + 66px);   /* 让开浮层标题栏 */
      }
      .ph-spacer {
        position: relative;
        width: 100%;
        min-height: 1px;
      }

      .ph-cell {
        position: absolute;
        overflow: hidden;
        border-radius: 0;
        background: #eef1f6;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .ph-cell:active { filter: brightness(.82); }
      .ph-cell.is-selected::after {
        content: '';
        position: absolute;
        inset: 0;
        border: 3px solid var(--wj-primary, #3a6ff0);
        border-radius: 0;
        box-sizing: border-box;
        pointer-events: none;
      }
      .ph-cell__img {
        width: 100%; height: 100%;
        object-fit: cover;
        display: block;
        pointer-events: none;
        -webkit-user-drag: none;
        user-select: none;
      }

      /* 视频角标：居中播放三角（半透明黑底圆） */
      .ph-cell__play {
        position: absolute;
        top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        width: 34px; height: 34px;
        border-radius: 50%;
        background: rgba(0,0,0,.42);
        color: #fff;
        display: flex; align-items: center; justify-content: center;
        pointer-events: none;
      }
      .ph-cell__play svg {
        width: 17px; height: 17px;
        display: block;
        margin-left: 2px;   /* 视觉居中：三角重心偏左 */
      }
      /* 视频时长：右下角 */
      .ph-cell__dur {
        position: absolute;
        right: 5px; bottom: 5px;
        padding: 1px 6px;
        border-radius: 7px;
        background: rgba(0,0,0,.55);
        color: #fff;
        font-size: 13px;
        font-weight: 500;
        line-height: 1.5;
        font-variant-numeric: tabular-nums;
        pointer-events: none;
      }
      .ph-cell__dur:empty { display: none; }
      /* 视频格子：时长和勾选角标都占右下，选择模式下把时长让开 */
      .ph-cell.is-video.is-selected .ph-cell__dur { display: none; }

      .ph-cell__check {
        position: absolute;
        bottom: 6px; right: 6px;
        width: 28px; height: 28px;
        border-radius: 50%;
        background: var(--wj-primary, #3a6ff0);
        color: #fff;
        display: none;
        align-items: center;
        justify-content: center;
        pointer-events: none;
        box-shadow: 0 2px 6px rgba(0,0,0,.35);
        border: 2px solid #fff;
      }
      .ph-cell__check svg { width: 16px; height: 16px; }
      .ph-cell.is-selected .ph-cell__check {
        display: inline-flex;
      }

      .ph-empty {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        align-items: center; justify-content: center;
        gap: 12px;
        padding: 40px 32px;
        text-align: center;
        color: var(--wj-text-dim);
        font-size: var(--wj-fs-md);
        line-height: 1.7;
        pointer-events: none;
      }
      .ph-empty[hidden] { display: none; }

      .ph-bar {
        flex: 0 0 auto;
        display: flex; align-items: center; gap: 10px;
        padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
        border-top: 1px solid var(--wj-border, #e6e9ef);
        background: #fff;
      }
      .ph-bar[hidden] { display: none; }
      .ph-bar__count {
        flex: 1 1 auto;
        font-size: var(--wj-fs-md);
        color: var(--wj-text, #101828);
        font-weight: 500;
      }
      .ph-bar__btn {
        flex: 0 0 auto;
        height: 48px; padding: 0 24px;
        border: 0;
        border-radius: 999px;
        background: var(--wj-primary, #3a6ff0);
        color: #fff;
        font: inherit; font-size: var(--wj-fs-md);
        font-weight: 600;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: opacity .12s, transform .1s, background .12s;
      }
      .ph-bar__btn:active:not(:disabled) { transform: scale(.96); opacity: .85; }
      .ph-bar__btn:disabled { opacity: .4; cursor: not-allowed; }
      .ph-bar__btn--danger {
        background: var(--wj-danger, #e5484d);
        color: #fff;
      }

      /* ================= 详情页 =================
         默认白色背景（正常看图/看封面），单击画面进入沉浸模式：
         黑底 + 图片/视频全屏 + 无胶囊 + 忽略状态栏。
         图片可缩放拖动；视频不可缩放，且沉浸中点画面不退出（只能用返回手势）。 */

      .ph-detail {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: var(--wj-bg, #fff);
        color: var(--wj-text, #101828);
        overflow: hidden;
        transition: background-color .28s cubic-bezier(.2,.8,.3,1);
      }

      /* 舞台：默认留出状态栏和底部胶囊的空间 */
      .ph-detail__stage {
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        display: flex; align-items: center; justify-content: center;
        overflow: hidden;
        padding: calc(var(--statusbar-h, 0px) + 10px) 12px calc(88px + env(safe-area-inset-bottom, 0px));
        box-sizing: border-box;
        touch-action: none;
        contain: paint;
        /* ★ 进出沉浸时 padding 平滑过渡，图片/视频会跟着连续长大/缩小 */
        transition: padding .3s cubic-bezier(.2,.8,.3,1);
      }

      .ph-detail__img,
      .ph-detail__video {
        max-width: 100%; max-height: 100%;
        object-fit: contain;
        display: block;
        pointer-events: none;
        user-select: none;
        -webkit-user-drag: none;
        transform-origin: center center;
        will-change: transform;
        /* ★ 放大/还原都带过渡；手势进行中由 .is-gesturing 关掉 */
        transition: transform .3s cubic-bezier(.2,.8,.3,1), opacity .18s;
      }
      /* 手势进行中：立即跟手，不要过渡 */
      .ph-detail__img.is-gesturing,
      .ph-detail__video.is-gesturing {
        transition: none;
      }

      .ph-detail__video { display: none; background: #000; }
      .ph-detail.is-video .ph-detail__img { display: none; }
      .ph-detail.is-video .ph-detail__video { display: block; }

      /* ---------- 沉浸模式 ---------- */
      .ph-detail.is-immersive { background: #000; }
      .ph-detail.is-immersive .ph-detail__stage { padding: 0; }

      /* ---------- 默认模式操作栏（白色胶囊） ---------- */
      .ph-detail__bar {
        position: absolute;
        bottom: calc(14px + env(safe-area-inset-bottom, 0px));
        left: 50%;
        transform: translateX(-50%);
        display: flex; align-items: center; justify-content: space-around;
        gap: 4px;
        height: 60px;
        width: 290px;
        max-width: calc(100% - 32px);
        padding: 0 6px;
        border-radius: 16px;
        /* ★ 白色胶囊（不用毛玻璃，低端机 backdrop-filter 卡） */
        background: rgba(255,255,255,.96);
        border: 1px solid rgba(0,0,0,.08);
        box-shadow: 0 6px 24px rgba(0,0,0,.14);
        z-index: 5;
        /* 沉浸时淡出下移，而不是 display:none，否则没有过渡 */
        transition: opacity .24s ease, transform .28s cubic-bezier(.2,.8,.3,1);
      }
      .ph-detail.is-immersive .ph-detail__bar {
        opacity: 0;
        transform: translateX(-50%) translateY(14px) scale(.94);
        pointer-events: none;
      }
      .ph-detail__btn {
        width: 50px; height: 50px;
        border: 0; border-radius: 12px;
        background: transparent;
        color: #1c2536;
        display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background .12s, opacity .12s;
      }
      .ph-detail__btn:active { background: rgba(0,0,0,.07); }
      .ph-detail__btn:disabled { opacity: .28; cursor: default; }
      .ph-detail__btn--danger { color: #e0356b; }
      .ph-detail__btn--danger:active { background: rgba(224,53,107,.14); }
      .ph-detail__btn svg { width: 28px; height: 28px; display: block; }

      /* ---------- 预览模式：视频中央播放按钮（提示可播放） ---------- */
      .ph-detail__center {
        position: absolute;
        top: 50%; left: 50%;
        transform: translate(-50%, -50%) scale(.86);
        width: 84px; height: 84px;
        border: 0; border-radius: 50%;
        background: rgba(0,0,0,.42);
        color: #fff;
        display: none;
        align-items: center; justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        opacity: 0;
        transition: opacity .22s ease, transform .26s cubic-bezier(.2,.8,.3,1);
        z-index: 4;
      }
      .ph-detail.is-video:not(.is-immersive) .ph-detail__center {
        display: flex;
        opacity: 1;
        transform: translate(-50%, -50%) scale(1);
      }
      .ph-detail__center:active { transform: translate(-50%, -50%) scale(.9); }
      .ph-detail__center svg { width: 36px; height: 36px; display: block; margin-left: 5px; }

      /* ---------- 沉浸 + 视频：底部控制条（横排：播放键 — 进度 — 时间） ---------- */
      .ph-detail__vctrl {
        position: absolute;
        left: 0; right: 0;
        bottom: 0;
        display: none;
        /* 横排：播放按钮 / 进度条（撑满）/ 时间 */
        align-items: center;
        gap: 14px;
        padding: 22px 22px calc(18px + env(safe-area-inset-bottom, 0px));
        background: linear-gradient(to top, rgba(0,0,0,.76), rgba(0,0,0,0));
        z-index: 6;
      }
      .ph-detail.is-immersive.is-video .ph-detail__vctrl { display: flex; }

      /* 进度条：更粗，纵向撑高加大可点区域 */
      .ph-detail__seek {
        position: relative;
        flex: 1 1 auto;
        min-width: 0;
        height: 34px;
        display: flex; align-items: center;
        cursor: pointer;
        touch-action: none;
        -webkit-tap-highlight-color: transparent;
      }
      .ph-detail__seek-track {
        position: relative;
        width: 100%;
        height: 7px;
        border-radius: 999px;
        background: rgba(255,255,255,.3);
      }
      .ph-detail__seek-buf {
        position: absolute; left: 0; top: 0; bottom: 0;
        width: 0; border-radius: 999px;
        background: rgba(255,255,255,.46);
      }
      .ph-detail__seek-fill {
        position: absolute; left: 0; top: 0; bottom: 0;
        width: 0; border-radius: 999px;
        background: #fff;
      }
      .ph-detail__seek-knob {
        position: absolute; top: 50%; left: 0;
        width: 18px; height: 18px;
        margin-left: -9px;
        transform: translateY(-50%);
        border-radius: 50%;
        background: #fff;
        box-shadow: 0 1px 5px rgba(0,0,0,.5);
        transition: transform .1s;
      }
      .ph-detail__seek.is-dragging .ph-detail__seek-knob {
        transform: translateY(-50%) scale(1.25);
      }

      /* 播放/暂停键：横排左侧 */
      .ph-detail__vbtn {
        width: 52px; height: 52px;
        flex: 0 0 auto;
        border: 0; border-radius: 50%;
        background: transparent;
        color: #fff;
        display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background .12s, transform .1s;
      }
      .ph-detail__vbtn:active { transform: scale(.9); background: rgba(255,255,255,.16); }
      .ph-detail__vbtn svg { width: 30px; height: 30px; display: block; }

      /* 时间：横排右侧，字号加大 */
      .ph-detail__vtime {
        flex: 0 0 auto;
        font-size: 20px;
        font-weight: 600;
        color: #fff;
        font-variant-numeric: tabular-nums;
        letter-spacing: .4px;
        white-space: nowrap;
        pointer-events: none;
      }

      .ph-info {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: #fff; color: #18191c;
        padding-top: var(--statusbar-h, 0px);
        /* ★ 内容变多（视频多三行）会超出屏幕，必须可滚动 */
        overflow-y: auto;
        overflow-x: hidden;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
      }
      .ph-info__title {
        flex: 0 0 auto;
        padding: 10px 20px 14px;
        font-size: var(--wj-fs-2xl); font-weight: 700;
      }
      .ph-info__row {
        flex: 0 0 auto;
        display: flex; justify-content: space-between; gap: 16px;
        padding: 14px 20px;
        border-top: 1px solid #eceef2;
        font-size: 20px;
      }
      .ph-info__row span:first-child { color: var(--wj-text-dim); flex: 0 0 auto; }
      .ph-info__row span:last-child { color: #18191c; text-align: right; word-break: break-all; }

    `,

    routes: {
      /* 橙子分享：应用级 route（分享面板作为 activity 进栈） */
      share: window.ZhuziShare?.route,

      home: {
        name: 'home',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="ph-page">
              <div class="ph-header">
                <h2 class="wj-title">图库</h2>
                <span class="ph-count" id="phCount"></span>
                <button class="ph-select-btn" id="phSelectBtn" type="button">选择</button>
              </div>
              <div class="ph-scroll" id="phScroll">
                <div class="ph-stats" id="phStats"></div>
                <div class="ph-spacer" id="phSpacer"></div>
                <div class="ph-empty" id="phEmpty" hidden>
                  还没有照片或视频<br>打开相机拍一张吧
                </div>
              </div>
              <div class="ph-bar" id="phBar" hidden>
                <span class="ph-bar__count" id="phBarCount">已选 0 张</span>
                <button class="ph-bar__btn" id="phSelectAllBtn" type="button">全选</button>
                <button class="ph-bar__btn ph-bar__btn--danger" id="phBulkDeleteBtn" type="button" disabled>删除</button>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          if (!window.ZhuziFileSystem?.supported) {
            root.innerHTML = `<div class="ph-page"><div class="ph-empty">当前浏览器不支持文件系统</div></div>`;
            return;
          }

          const scrollEl = root.querySelector('#phScroll');
          const spacerEl = root.querySelector('#phSpacer');
          const emptyEl = root.querySelector('#phEmpty');
          const countEl = root.querySelector('#phCount');
          const selectBtn = root.querySelector('#phSelectBtn');
          const barEl = root.querySelector('#phBar');
          const barCountEl = root.querySelector('#phBarCount');
          const selectAllBtn = root.querySelector('#phSelectAllBtn');
          const bulkDelBtn = root.querySelector('#phBulkDeleteBtn');

          let files = [];
          const cells = new Map();
          let cellSize = 0;
          let rowHeight = 0;
          let startRow = -1;
          let endRow = -1;
          let disposed = false;
          let rafPending = false;

          let selecting = false;
          const selected = new Set();

          /* ---------- 布局 ---------- */
          function calcLayout() {
            const w = scrollEl.clientWidth;
            if (!w) return;
            cellSize = Math.floor((w - GAP * (COLS - 1)) / COLS);
            rowHeight = cellSize + GAP;
          }
          function totalRows() { return Math.ceil(files.length / COLS); }
          function totalHeight() {
            const rows = totalRows();
            return rows ? rows * rowHeight - GAP : 0;
          }

          /* ---------- 选择状态 UI ---------- */
          function updateSelectionUI() {
            const n = selected.size;
            barCountEl.textContent = `已选 ${n} 项`;
            bulkDelBtn.disabled = n === 0;

            if (selecting) {
              const allSelected = n === files.length && files.length > 0;
              selectAllBtn.textContent = allSelected ? '取消全选' : '全选';
            }
          }

          function syncCellSelection() {
            for (const [name, rec] of cells) {
              rec.el.classList.toggle('is-selected', selected.has(name));
            }
          }

          function enterSelectMode() {
            selecting = true;
            selected.clear();
            selectBtn.textContent = '取消';
            selectBtn.classList.add('is-active');
            barEl.hidden = false;
            syncCellSelection();
            updateSelectionUI();
          }

          function exitSelectMode() {
            selecting = false;
            selected.clear();
            selectBtn.textContent = '选择';
            selectBtn.classList.remove('is-active');
            barEl.hidden = true;
            syncCellSelection();
            updateSelectionUI();
          }

          /* ---------- cell ---------- */
          function createCell(file, idx) {
            const col = idx % COLS;
            const row = Math.floor(idx / COLS);

            const cell = document.createElement('div');
            cell.className = 'ph-cell';
            if (selected.has(file.name)) cell.classList.add('is-selected');
            cell.dataset.idx = idx;
            cell.dataset.name = file.name;
            cell.style.left = (col * (cellSize + GAP)) + 'px';
            cell.style.top = (row * (cellSize + GAP)) + 'px';
            cell.style.width = cellSize + 'px';
            cell.style.height = cellSize + 'px';

            const img = document.createElement('img');
            img.className = 'ph-cell__img';
            img.alt = '';
            img.draggable = false;
            cell.appendChild(img);

            const record = { el: cell, img, url: null, thumbUrl: null, disposed: false };

            /* 视频：叠加播放角标 + 时长，并用首帧当封面 */
            if (isVideoName(file.name)) {
              cell.classList.add('is-video');

              const badge = document.createElement('span');
              badge.className = 'ph-cell__play';
              badge.innerHTML = SVG_PLAY;
              cell.appendChild(badge);

              const dur = document.createElement('span');
              dur.className = 'ph-cell__dur';
              cell.appendChild(dur);

              const cached = thumbCache.get(thumbKey(file));
              if (cached) {
                /* 滚动回来直接复用，不再重读整个视频文件 */
                record.img.src = cached.thumb;
                record.thumbUrl = cached.thumb;
                if (cached.duration) dur.textContent = cached.duration;
              } else {
                probeVideoThumb(file, record, dur);
              }
            } else {
              (async () => {
                try {
                  const f = await ZhuziFileSystem.read(['Pictures', file.name]);
                  if (!f || record.disposed) return;
                  const url = URL.createObjectURL(f);
                  record.url = url;
                  record.img.src = url;
                } catch (e) {
                  console.warn('[photos] load failed', file.name, e);
                }
              })();
            }

            const check = document.createElement('span');
            check.className = 'ph-cell__check';
            check.innerHTML = SVG_CHECK;
            cell.appendChild(check);

            spacerEl.appendChild(cell);

            cells.set(file.name, record);

            cell.addEventListener('click', () => {
              /* 选择模式：切换选中 */
              if (selecting) {
                if (selected.has(file.name)) selected.delete(file.name);
                else selected.add(file.name);
                cell.classList.toggle('is-selected', selected.has(file.name));
                updateSelectionUI();
                return;
              }

              /* 普通模式：进大图 */
              const rect = cell.getBoundingClientRect();
              if (navigator.vibrate) { try { navigator.vibrate(6); } catch { } }
              ctx.push('detail', { name: file.name }, {
                origin: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
              });
            });
          }

          function destroyCell(record) {
            record.disposed = true;
            if (record.url) {
              URL.revokeObjectURL(record.url);
              record.url = null;
            }
            record.el.remove();
          }

          /* ---------- 虚拟窗口 ---------- */
          function renderWindow() {
            if (disposed || !files.length || !rowHeight) {
              startRow = -1;
              endRow = -1;
              return;
            }

            const scrollTop = scrollEl.scrollTop;
            const viewH = scrollEl.clientHeight;
            const rows = totalRows();

            const first = Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN);
            const last = Math.min(rows - 1, Math.floor((scrollTop + viewH) / rowHeight) + OVERSCAN);

            if (first === startRow && last === endRow) return;
            startRow = first;
            endRow = last;

            const startIdx = first * COLS;
            const endIdx = Math.min(files.length, (last + 1) * COLS);

            for (const [name, rec] of cells) {
              const idx = +rec.el.dataset.idx;
              if (idx < startIdx || idx >= endIdx) {
                destroyCell(rec);
                cells.delete(name);
              }
            }
            for (let i = startIdx; i < endIdx; i++) {
              const f = files[i];
              if (cells.has(f.name)) continue;
              createCell(f, i);
            }
          }

          function scheduleRender() {
            if (rafPending) return;
            rafPending = true;
            requestAnimationFrame(() => {
              rafPending = false;
              renderWindow();
            });
          }

          /* ---------- 数据 ---------- */
          async function loadFiles() {
            let items = [];
            try {
              items = await ZhuziFileSystem.list(['Pictures']);
            } catch (e) {
              console.warn('[photos] list failed', e);
            }
            if (disposed) return;

            files = items
              .filter(it => it.kind === 'file' && isMediaName(it.name))
              .sort((a, b) => (b.mtime || 0) - (a.mtime || 0));

            /* 清理已不存在的选中项 */
            for (const name of [...selected]) {
              if (!files.some(f => f.name === name)) selected.delete(name);
            }
            updateSelectionUI();

            const nImg = files.filter(f => !isVideoName(f.name)).length;
            const nVid = files.length - nImg;
            const statsText = files.length ? `${nImg}图片，${nVid}视频` : '';
            countEl.textContent = '';
            const statsEl = root.querySelector('#phStats');
            if (statsEl) statsEl.textContent = statsText;

            if (!files.length) {
              emptyEl.hidden = false;
              spacerEl.style.height = '0px';
              startRow = -1;
              endRow = -1;
              if (selecting) exitSelectMode();
              return;
            }
            emptyEl.hidden = true;

            calcLayout();
            spacerEl.style.height = totalHeight() + 'px';

            requestAnimationFrame(() => {
              if (disposed) return;
              calcLayout();
              spacerEl.style.height = totalHeight() + 'px';
              startRow = -1;
              endRow = -1;
              renderWindow();
            });
          }

          function reload() {
            for (const rec of cells.values()) destroyCell(rec);
            cells.clear();
            startRow = -1;
            endRow = -1;
            loadFiles();
          }

          /* ---------- 选择按钮 ---------- */
          selectBtn.addEventListener('click', () => {
            if (selecting) exitSelectMode();
            else enterSelectMode();
          });

          /* ---------- 全选 / 取消全选 ---------- */
          selectAllBtn.addEventListener('click', () => {
            if (selected.size === files.length && files.length > 0) {
              selected.clear();
            } else {
              files.forEach(f => selected.add(f.name));
            }
            syncCellSelection();
            updateSelectionUI();
          });

          /* ---------- 批量删除 ---------- */
          bulkDelBtn.addEventListener('click', async () => {
            const n = selected.size;
            if (!n) return;

            let ok = true;
            if (window.ZhuziDialog?.show) {
              const res = await ZhuziDialog.show({
                bundlename: BUNDLE,
                title: '删除照片',
                content: `确定删除选中的 ${n} 张照片？删除后无法恢复`,
                buttons: [
                  { value: '取消' },
                  { value: '删除', primary: true, color: 'var(--wj-danger, #e5484d)' },
                ],
              });
              ok = res === '删除';
            } else {
              ok = window.confirm(`确定删除选中的 ${n} 张照片？`);
            }
            if (!ok) return;

            const names = [...selected];
            let fail = 0;
            for (const name of names) {
              try {
                await ZhuziFileSystem.remove(['Pictures', name]);
              } catch (e) {
                console.warn('[photos] delete failed', name, e);
                fail++;
              }
            }

            if (navigator.vibrate) { try { navigator.vibrate(12); } catch { } }
            if (fail) {
              try { window.ZhuziToast?.show?.(`${fail} 张删除失败`); } catch { }
            }

            exitSelectMode();
            reload();
          });

          /* ---------- 事件 ---------- */
          scrollEl.addEventListener('scroll', scheduleRender, { passive: true });

          let resizeTimer = null;

          function relayoutExistingCells() {
            if (!cells.size || !cellSize) return;
            for (const [, rec] of cells) {
              const idx = +rec.el.dataset.idx;
              const col = idx % COLS;
              const row = Math.floor(idx / COLS);
              rec.el.style.left = (col * (cellSize + GAP)) + 'px';
              rec.el.style.top = (row * (cellSize + GAP)) + 'px';
              rec.el.style.width = cellSize + 'px';
              rec.el.style.height = cellSize + 'px';
            }
          }

          const ro = new ResizeObserver(() => {
            const w = scrollEl.clientWidth;
            if (!w) return;
            cellSize = Math.floor((w - GAP * (COLS - 1)) / COLS);
            rowHeight = cellSize + GAP;
            spacerEl.style.height = totalHeight() + 'px';
            relayoutExistingCells();

            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
              startRow = -1; endRow = -1;
              renderWindow();
            }, 150);
          });
          ro.observe(scrollEl);

          /* ★ 前台刷新：注册到模块级钩子，由 foreground() 调用。 */
          foregroundRefresh = () => {
            if (disposed) return;
            reload();
          };

          /* ★ 详情页删除照片后回来，也要重载（应用内 pop 不触发 foreground） */
          gridReload = () => {
            if (disposed) return;
            reload();
          };

          loadFiles();

          return () => {
            disposed = true;
            clearTimeout(resizeTimer);
            ro.disconnect();
            if (foregroundRefresh) foregroundRefresh = null;
            if (gridReload) gridReload = null;
            for (const rec of cells.values()) destroyCell(rec);
            cells.clear();
          };
        },
      },

      detail: {
        name: 'detail',
        transition: 'zoom',
        /* 默认白色背景；单击画面进入「沉浸模式」：黑底 + 全屏。
           图片：可缩放拖动，再单击退出。
           视频：不可缩放；沉浸中单击不退出（只有返回手势才退出），
                 底部有进度条 + 播放/暂停键。 */
        render(routeCtx) {
          const name = routeCtx.data?.name || '';
          return `
            <div class="ph-detail" id="phDetail">
              <div class="ph-detail__stage" id="phStage">
                <img class="ph-detail__img" id="phImg" alt="">
                <!-- 不再硬编码 muted：声音由 doPlay() 在用户手势里解除静音，
                     失败时（NotAllowedError）才降级为静音播放 -->
                <video class="ph-detail__video" id="phVideo"
                       playsinline webkit-playsinline preload="metadata"></video>
              </div>

              <!-- 预览模式：视频中央播放按钮，提示可播放 -->
              <button class="ph-detail__center" id="phCenter" type="button" aria-label="播放">
                ${SVG_PLAY}
              </button>

              <!-- 沉浸 + 视频：底部控制条 -->
              <div class="ph-detail__vctrl" id="phVCtrl">
                <button class="ph-detail__vbtn" id="phToggle" type="button" aria-label="播放">
                  ${SVG_PLAY}
                </button>
                <div class="ph-detail__seek" id="phSeek">
                  <div class="ph-detail__seek-track">
                    <div class="ph-detail__seek-buf" id="phSeekBuf"></div>
                    <div class="ph-detail__seek-fill" id="phSeekFill"></div>
                    <div class="ph-detail__seek-knob" id="phSeekKnob"></div>
                  </div>
                </div>
                <span class="ph-detail__vtime" id="phVTime">0:00 / 0:00</span>
              </div>

              <!-- 默认模式操作栏 -->
              <div class="ph-detail__bar" id="phBar">
                <button class="ph-detail__btn" id="phPrevBtn" type="button" aria-label="上一张">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M15 18l-6-6 6-6"/>
                  </svg>
                </button>
                <button class="ph-detail__btn ph-detail__btn--danger"
                        id="phDeleteBtn" type="button" aria-label="删除">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18"/>
                    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                    <path d="M10 11v6M14 11v6"/>
                  </svg>
                </button>
                <button class="ph-detail__btn" id="phInfoBtn" type="button" aria-label="属性">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="9"/>
                    <path d="M12 11v5"/><path d="M12 8h.01"/>
                  </svg>
                </button>
                <button class="ph-detail__btn" id="phShareBtn" type="button" aria-label="分享">${SVG_SHARE}</button>
                <button class="ph-detail__btn" id="phNextBtn" type="button" aria-label="下一张">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </button>
              </div>
            </div>
          `;
        },

        /* ★ 返回手势/返回键拦截：
           沉浸模式下先退出沉浸（返回 false，不 pop 页面）；
           默认模式下返回 true，正常返回上一级。 */
        onBack() {
          if (typeof detailBackHandler === 'function') {
            try { return detailBackHandler(); }
            catch (e) { console.error('[photos] onBack', e); return true; }
          }
          return true;
        },

        mount(root, ctx) {
          const name = ctx.data?.name || '';
          if (!name) { ctx.pop(); return; }

          const detailEl = root.querySelector('#phDetail');
          const imgEl = root.querySelector('#phImg');
          const videoEl = root.querySelector('#phVideo');
          const stageEl = root.querySelector('#phStage');
          const barEl = root.querySelector('#phBar');
          const centerEl = root.querySelector('#phCenter');
          const vctrlEl = root.querySelector('#phVCtrl');
          const toggleEl = root.querySelector('#phToggle');
          const seekEl = root.querySelector('#phSeek');
          const seekFill = root.querySelector('#phSeekFill');
          const seekBuf = root.querySelector('#phSeekBuf');
          const seekKnob = root.querySelector('#phSeekKnob');
          const vtimeEl = root.querySelector('#phVTime');
          const delBtn = root.querySelector('#phDeleteBtn');
          const prevBtn = root.querySelector('#phPrevBtn');
          const nextBtn = root.querySelector('#phNextBtn');
          const infoBtn = root.querySelector('#phInfoBtn');
          const shareBtn = root.querySelector('#phShareBtn');

          let currentName = name;
          let list = [];
          let url = null;
          let disposed = false;
          let busy = false;

          /* ---------- 状态 ---------- */
          let immersive = false;
          let scale = 1;
          let tx = 0, ty = 0;

          function idx() { return list.findIndex(f => f.name === currentName); }
          function isVid() { return isVideoName(currentName); }
          function mediaEl() { return isVid() ? videoEl : imgEl; }

          function freeUrl() {
            if (url) { URL.revokeObjectURL(url); url = null; }
          }

          function stopVideo() {
            try {
              videoEl.pause();
              videoEl.removeAttribute('src');
              videoEl.load();
            } catch { }
          }

          const fmt = s => {
            if (!isFinite(s) || s < 0) s = 0;
            const t = Math.floor(s);
            return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
          };

          /* ---------- 缩放/平移 ---------- */
          function applyTransform(withAnim) {
            const el = mediaEl();
            if (withAnim) {
              el.classList.remove('is-gesturing');
            } else {
              el.classList.add('is-gesturing');
            }
            el.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
          }

          function resetTransform(withAnim = true) {
            scale = 1; tx = 0; ty = 0;
            const el = mediaEl();
            if (withAnim) el.classList.remove('is-gesturing');
            else el.classList.add('is-gesturing');
            el.style.transform = 'translate(0px, 0px) scale(1)';
            if (!withAnim) {
              requestAnimationFrame(() => el.classList.remove('is-gesturing'));
            }
          }

          /* 限制平移，别把图拖出画面 */
          function clampTransform() {
            const el = mediaEl();
            const stageW = stageEl.clientWidth;
            const stageH = stageEl.clientHeight;
            const baseW = el.naturalWidth || el.videoWidth || stageW;
            const baseH = el.naturalHeight || el.videoHeight || stageH;
            const fit = Math.min(stageW / baseW, stageH / baseH);
            const dispW = baseW * fit * scale;
            const dispH = baseH * fit * scale;
            const maxX = Math.max(0, (dispW - stageW) / 2);
            const maxY = Math.max(0, (dispH - stageH) / 2);
            tx = Math.max(-maxX, Math.min(maxX, tx));
            ty = Math.max(-maxY, Math.min(maxY, ty));
          }

          /* ---------- 视频控件 ---------- */
          function paintProgress() {
            if (!isVid() || !seekFill) return;
            const dur = videoEl.duration;
            const cur = videoEl.currentTime;
            const ratio = dragging ? dragRatio : (dur > 0 ? Math.min(1, cur / dur) : 0);
            const pct = (ratio * 100).toFixed(2) + '%';
            seekFill.style.width = pct;
            seekKnob.style.left = pct;

            try {
              if (dur > 0 && videoEl.buffered.length) {
                const end = videoEl.buffered.end(videoEl.buffered.length - 1);
                seekBuf.style.width = Math.min(100, (end / dur) * 100).toFixed(2) + '%';
              }
            } catch { }

            if (!dragging && vtimeEl) {
              vtimeEl.textContent = fmt(cur) + ' / ' + fmt(dur);
            }
          }

          function syncPlayUI() {
            const playing = !videoEl.paused && !videoEl.ended;
            if (toggleEl) {
              toggleEl.innerHTML = playing ? SVG_PAUSE : SVG_PLAY;
              toggleEl.setAttribute('aria-label', playing ? '暂停' : '播放');
            }
            if (centerEl) {
              centerEl.innerHTML = SVG_PLAY;
            }
            paintProgress();
          }

          /* ---------- 音量 ----------
             视频音量跟随系统音量：0..100 → 0..1（和 music.js/radio.js 一样
             用 Store('wujios.volume')；这里优先取 HardwareUI/控制中心的实时值）。 */
          function applyVolume() {
            try { videoEl.volume = clampVolume(readVolume()) / 100; } catch { }
          }
          function onCcVolumeChange() {
            applyVolume();
          }
          window.addEventListener('wuji:cc-volume-change', onCcVolumeChange);
          /* 页面载入时先对齐一次，避免用元素默认的 1.0 播放 */
          applyVolume();

          async function doPlay() {
            /* ★ 用户手势里主动解除静音，声音才能出来 */
            try { videoEl.muted = false; } catch { }
            applyVolume();
            try {
              await videoEl.play();
            } catch (e) {
              /* 自动播放策略拒绝（NotAllowedError）时降级为静音播放，
                 保证画面先动起来；下一次用户点击视频会再次尝试开声音。 */
              if (e && e.name === 'NotAllowedError') {
                try {
                  videoEl.muted = true;
                  await videoEl.play();
                  return;
                } catch (e2) { console.warn('[photos] play failed', e2); return; }
              }
              console.warn('[photos] play failed', e);
            }
          }

          /* ---------- 沉浸进入/退出 ---------- */
          function enterImmersive() {
            if (immersive) return;
            immersive = true;
            detailEl.classList.add('is-immersive');
            try {
              const osEl = document.getElementById('os');
              if (osEl) {
                osEl.dataset.statusbar = 'immersive';
                try { if (window.PanelSystem?.isOpen) window.PanelSystem.close(); } catch { }
              }
            } catch { }
            if (isVid()) doPlay();
            syncPlayUI();
            if (navigator.vibrate) { try { navigator.vibrate(6); } catch { } }
          }

          function exitImmersive() {
            if (!immersive) return;
            immersive = false;
            detailEl.classList.remove('is-immersive');
            resetTransform(true);
            if (isVid()) { try { videoEl.pause(); } catch { } }
            try { ctx.nav?.syncStatusBar?.(); } catch { }
            syncPlayUI();
            if (navigator.vibrate) { try { navigator.vibrate(6); } catch { } }
          }

          /* 注册给 route.onBack 用 */
          detailBackHandler = () => {
            if (immersive) { exitImmersive(); return false; }
            return true;
          };

          /* ---------- 载入 ---------- */
          async function loadCurrent() {
            const v = isVideoName(currentName);
            imgEl.style.opacity = '0';
            detailEl.classList.toggle('is-video', v);
            resetTransform(false);
            updateDragEnabled();

            try {
              const f = await ZhuziFileSystem.read(['Pictures', currentName]);
              if (disposed || !f) return;
              freeUrl();
              url = URL.createObjectURL(f);

              if (v) {
                imgEl.removeAttribute('src');
                stopVideo();
                videoEl.src = url;
                try { videoEl.currentTime = 0.1; } catch { }
              } else {
                stopVideo();
                imgEl.src = url;
                imgEl.style.opacity = '1';
              }
              syncPlayUI();
            } catch (e) {
              console.warn('[photos] detail load failed', e);
            }
          }

          function syncNav() {
            const i = idx();
            if (prevBtn) prevBtn.disabled = i <= 0;
            if (nextBtn) nextBtn.disabled = i < 0 || i >= list.length - 1;
            if (infoBtn) infoBtn.disabled = i < 0;
            if (shareBtn) shareBtn.disabled = i < 0;
          }

          function syncZoomOrigin() {
            try {
              const nav = ctx.nav;
              const cur = nav && nav.current;
              if (!cur) return;
              const home = nav.stack.find(it => it && it.route && it.route.name === 'home');
              let cell = null;
              if (home && home.element) {
                const cells = home.element.querySelectorAll('.ph-cell');
                for (let k = 0; k < cells.length; k++) {
                  if (cells[k].dataset.name === currentName) { cell = cells[k]; break; }
                }
              }
              if (!cell) return;
              const r = cell.getBoundingClientRect();
              cur.transitionOrigin = { x: r.left, y: r.top, w: r.width, h: r.height };
            } catch (e) { }
          }

          async function showAt(i) {
            if (i < 0 || i >= list.length) return;
            currentName = list[i].name;
            if (ctx.data) ctx.data.name = currentName;
            syncZoomOrigin();
            await loadCurrent();
            syncNav();
          }

          (async () => {
            try {
              const items = await ZhuziFileSystem.list(['Pictures']);
              list = (Array.isArray(items) ? items : [])
                .filter(it => it.kind === 'file' && isMediaName(it.name))
                .sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
            } catch (e) { }
            if (disposed) return;
            syncNav();
            await loadCurrent();
          })();

          /* ================= 手势 ================= */
          let singleTimer = null;
          let lastTapAt = 0;
          const pointers = new Map();
          let pinchStartDist = 0;
          let pinchStartScale = 1;
          let dragStartX = 0, dragStartY = 0;
          let dragBaseX = 0, dragBaseY = 0;
          let gestureMoved = false;
          let dragging = false;
          let dragRatio = 0;

          /* 只有「图片 + 沉浸」允许缩放拖动；视频永不缩放 */
          function canScale() {
            return !isVid() && immersive;
          }
          function updateDragEnabled() {
            const ok = canScale();
            stageEl.style.touchAction = 'none';
            if (!ok) resetTransform(true);
          }

          function dist2() {
            const pts = [...pointers.values()];
            if (pts.length < 2) return 0;
            return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          }

          function onPointerDown(e) {
            if (busy) return;
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            gestureMoved = false;

            if (pointers.size === 2) {
              pinchStartDist = dist2();
              pinchStartScale = scale;
              if (singleTimer) { clearTimeout(singleTimer); singleTimer = null; }
            } else if (pointers.size === 1) {
              dragStartX = e.clientX;
              dragStartY = e.clientY;
              dragBaseX = tx;
              dragBaseY = ty;
            }
          }

          function onPointerMove(e) {
            if (!pointers.has(e.pointerId)) return;
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

            if (pointers.size >= 2) {
              /* 视频不缩放：双指直接忽略 */
              if (canScale() && pinchStartDist > 0) {
                const d = dist2();
                scale = Math.max(1, Math.min(5, pinchStartScale * (d / pinchStartDist)));
                clampTransform();
                applyTransform(false);
                gestureMoved = true;
              }
              return;
            }

            if (canScale() && scale > 1) {
              const dx = e.clientX - dragStartX;
              const dy = e.clientY - dragStartY;
              if (Math.abs(dx) > 4 || Math.abs(dy) > 4) gestureMoved = true;
              tx = dragBaseX + dx;
              ty = dragBaseY + dy;
              clampTransform();
              applyTransform(false);
            } else if (Math.abs(e.clientX - dragStartX) > 6 ||
                       Math.abs(e.clientY - dragStartY) > 6) {
              gestureMoved = true;
            }
          }

          function onPointerUp(e) {
            const wasSingle = pointers.size === 1;
            pointers.delete(e.pointerId);
            if (pointers.size < 2) pinchStartDist = 0;

            /* 捏合到小于 1 就回弹 */
            if (canScale() && scale < 1.02 && scale !== 1) resetTransform(true);

            if (!wasSingle || gestureMoved) return;
            if (e.target === centerEl || centerEl?.contains(e.target)) return;
            if (barEl && barEl.contains(e.target)) return;
            if (vctrlEl && vctrlEl.contains(e.target)) return;

            /* ★ 视频沉浸中：单击不退出（避免误触），只切控件内的播放 */
            if (isVid() && immersive) return;

            /* ★ 图片：单击和双击都能进入沉浸。
               - 预览态单击 → 进沉浸
               - 预览态双击 → 进沉浸（不等 250ms，立即响应）
               - 沉浸态单击 → 退出沉浸
               - 沉浸态双击 → 放大/还原（不退出） */
            const now = Date.now();
            if (now - lastTapAt < 260) {
              lastTapAt = 0;
              if (singleTimer) { clearTimeout(singleTimer); singleTimer = null; }

              if (!immersive) {
                /* 预览态双击：直接进沉浸，并放大一级，双击的意义才成立 */
                enterImmersive();
                if (!isVid()) {
                  scale = 2.2;
                  clampTransform();
                  applyTransform(true);
                }
              } else if (canScale()) {
                /* 沉浸态双击：放大 ⇄ 还原 */
                if (scale > 1.02) resetTransform(true);
                else { scale = 2.2; clampTransform(); applyTransform(true); }
              }
              return;
            }
            lastTapAt = now;

            if (singleTimer) clearTimeout(singleTimer);
            singleTimer = setTimeout(() => {
              singleTimer = null;
              if (disposed) return;
              if (immersive) exitImmersive();
              else enterImmersive();
            }, 250);
          }

          stageEl.addEventListener('pointerdown', onPointerDown);
          stageEl.addEventListener('pointermove', onPointerMove);
          stageEl.addEventListener('pointerup', onPointerUp);
          stageEl.addEventListener('pointercancel', onPointerUp);
          stageEl.addEventListener('touchstart', (e) => {
            if (e.touches.length > 1 && canScale()) e.preventDefault();
          }, { passive: false });
          stageEl.addEventListener('wheel', (e) => {
            if (!canScale()) return;
            e.preventDefault();
            scale = Math.max(1, Math.min(5, scale * (e.deltaY < 0 ? 1.12 : 0.89)));
            clampTransform();
            applyTransform(true);
          }, { passive: false });

          /* ================= 预览模式：中央播放按钮 ================= */
          if (centerEl) {
            centerEl.addEventListener('click', (e) => {
              e.stopPropagation();
              enterImmersive();
              doPlay();
            });
          }

          /* ================= 沉浸模式视频控制条 ================= */
          if (toggleEl) {
            toggleEl.addEventListener('click', (e) => {
              e.stopPropagation();
              if (videoEl.paused || videoEl.ended) doPlay();
              else videoEl.pause();
            });
          }
          /* ★ 自动播放策略降级成静音后，再点一次画面尝试恢复声音 */
          videoEl.addEventListener('click', () => {
            if (!isVid()) return;
            if (videoEl.muted) {
              try { videoEl.muted = false; } catch { }
              applyVolume();
            }
          });

          videoEl.addEventListener('play', syncPlayUI);
          videoEl.addEventListener('pause', syncPlayUI);
          videoEl.addEventListener('ended', syncPlayUI);
          videoEl.addEventListener('timeupdate', paintProgress);
          videoEl.addEventListener('progress', paintProgress);
          videoEl.addEventListener('loadedmetadata', paintProgress);

          /* 进度条拖动 */
          function ratioFromEvent(ev) {
            const r = seekEl.getBoundingClientRect();
            const x = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left;
            return Math.max(0, Math.min(1, r.width ? x / r.width : 0));
          }
          function beginSeek(ev) {
            if (!isVid() || !videoEl.duration) return;
            ev.preventDefault();
            ev.stopPropagation();
            /* ★ 阻止冒泡到 stageEl 的 onPointerDown，否则会被当成一次单击 */
            dragging = true;
            seekEl.classList.add('is-dragging');
            dragRatio = ratioFromEvent(ev);
            paintProgress();
            if (vtimeEl) {
              vtimeEl.textContent = fmt(dragRatio * videoEl.duration) + ' / ' + fmt(videoEl.duration);
            }
          }
          function moveSeek(ev) {
            if (!dragging) return;
            ev.preventDefault();
            dragRatio = ratioFromEvent(ev);
            paintProgress();
            if (vtimeEl) {
              vtimeEl.textContent = fmt(dragRatio * videoEl.duration) + ' / ' + fmt(videoEl.duration);
            }
          }
          function endSeek() {
            if (!dragging) return;
            dragging = false;
            seekEl.classList.remove('is-dragging');
            if (videoEl.duration) {
              try { videoEl.currentTime = dragRatio * videoEl.duration; } catch { }
            }
            paintProgress();
          }

          if (seekEl) {
            /* 用 pointerdown 统一处理鼠标/触摸；touchstart 额外阻止滚动 */
            seekEl.addEventListener('pointerdown', beginSeek);
            seekEl.addEventListener('touchstart', (e) => {
              if (e.cancelable) e.preventDefault();
            }, { passive: false });
          }
          window.addEventListener('pointermove', moveSeek);
          window.addEventListener('pointerup', endSeek);
          window.addEventListener('pointercancel', endSeek);

          /* ================= 操作栏按钮 ================= */
          if (prevBtn) prevBtn.addEventListener('click', e => { e.stopPropagation(); showAt(idx() - 1); });
          if (nextBtn) nextBtn.addEventListener('click', e => { e.stopPropagation(); showAt(idx() + 1); });
          if (infoBtn) infoBtn.addEventListener('click', e => {
            e.stopPropagation();
            const f = list[idx()];
            ctx.push('info', { name: currentName, file: f || null }, { transition: 'slide' });
          });
          if (shareBtn) shareBtn.addEventListener('click', async e => {
            e.stopPropagation();
            if (!currentName) return;
            try {
              const file = await ZhuziFileSystem.read(['Pictures', currentName]);
              if (!file) return;
              ZhuziShare?.open([file], ctx);
            } catch (err) {
              console.error('[photos share]', err);
              try { ZhuziToast?.show?.('读取文件失败'); } catch { }
            }
          });

          delBtn.addEventListener('click', async (e) => {
            e.stopPropagation();
            if (busy) return;
            busy = true;

            let ok = true;
            if (window.ZhuziDialog?.show) {
              const res = await ZhuziDialog.show({
                bundlename: BUNDLE,
                title: '删除照片',
                content: '删除后无法恢复',
                buttons: [
                  { value: '取消' },
                  { value: '删除', primary: true, color: 'var(--wj-danger, #e5484d)' },
                ],
              });
              ok = res === '删除';
            } else {
              ok = window.confirm('删除这张照片？');
            }

            if (!ok) { busy = false; return; }

            try {
              await ZhuziFileSystem.remove(['Pictures', currentName]);
              window.dispatchEvent(new CustomEvent('wuji:photos-changed'));
              notifyGridReload();
              if (navigator.vibrate) { try { navigator.vibrate(12); } catch { } }
              const i = idx();
              list.splice(i, 1);
              busy = false;
              if (list.length) await showAt(Math.min(i, list.length - 1));
              else ctx.pop();
            } catch (err) {
              console.error('[photos] delete failed', err);
              busy = false;
            }
          });

          return () => {
            disposed = true;
            detailBackHandler = null;
            window.removeEventListener('wuji:cc-volume-change', onCcVolumeChange);
            if (singleTimer) { clearTimeout(singleTimer); singleTimer = null; }
            window.removeEventListener('pointermove', moveSeek);
            window.removeEventListener('pointerup', endSeek);
            window.removeEventListener('pointercancel', endSeek);
            if (immersive) {
              immersive = false;
              detailEl.classList.remove('is-immersive');
              try { ctx.nav?.syncStatusBar?.(); } catch { }
            }
            stopVideo();
            freeUrl();
          };
        },
      },

      info: {
        name: 'info',
        transition: 'slide-up',
        render(routeCtx) {
          const f = routeCtx.data?.file || {};
          const name = routeCtx.data?.name || f.name || '';
          const isVid = isVideoName(name);

          let size = '—';
          if (typeof f.size === 'number') {
            size = f.size < 1024 ? f.size + ' B'
              : f.size < 1048576 ? (f.size / 1024).toFixed(1) + ' KB'
              : (f.size / 1048576).toFixed(2) + ' MB';
          }
          let date = '—';
          if (f.mtime) {
            try { date = new Date(f.mtime).toLocaleString(); } catch (e) { date = String(f.mtime); }
          }
          const ext = (name.split('.').pop() || '').toUpperCase();
          const kindText = isVid ? ' 视频' : ' 图片';

          /* 分辨率行：图片和视频都要 */
          const resRow = `
              <div class="ph-info__row"><span>分辨率</span><span id="phInfoRes">读取中…</span></div>
          `;

          /* 视频额外多两行：时长 / 码率，值由 mount 里的探测异步填 */
          const videoRows = isVid ? `
              <div class="ph-info__row"><span>时长</span><span id="phInfoDur">读取中…</span></div>
              <div class="ph-info__row"><span>码率</span><span id="phInfoBitrate">读取中…</span></div>
          ` : '';

          return `
            <div class="ph-info">
              <div class="ph-info__title">属性</div>
              <div class="ph-info__row"><span>名称</span><span>${escapeHtml(name)}</span></div>
              <div class="ph-info__row"><span>类型</span><span>${escapeHtml(ext ? ext + kindText : kindText.trim())}</span></div>
              <div class="ph-info__row"><span>大小</span><span>${escapeHtml(size)}</span></div>
              ${resRow}
              ${videoRows}
              <div class="ph-info__row"><span>修改日期</span><span>${escapeHtml(date)}</span></div>
              <div class="ph-info__row"><span>位置</span><span>Pictures</span></div>
            </div>
          `;
        },

        mount(root, ctx) {
          const name = ctx.data?.name || '';
          const f = ctx.data?.file || null;
          if (!name) return;

          const resEl = root.querySelector('#phInfoRes');
          if (!resEl) return;

          /* ---------- 图片：只需要分辨率 ---------- */
          if (!isVideoName(name)) {
            let disposed = false;
            let iurl = null;

            (async () => {
              try {
                const file = await ZhuziFileSystem.read(['Pictures', name]);
                if (disposed || !file) return;
                iurl = URL.createObjectURL(file);

                const dim = await new Promise(resolve => {
                  const to = setTimeout(() => resolve(null), 5000);
                  const img = new Image();
                  img.onload = () => {
                    clearTimeout(to);
                    resolve({ w: img.naturalWidth, h: img.naturalHeight });
                  };
                  img.onerror = () => { clearTimeout(to); resolve(null); };
                  img.src = iurl;
                });

                if (disposed) return;
                resEl.textContent = dim && dim.w && dim.h ? `${dim.w} × ${dim.h}` : '无法读取';
              } catch (e) {
                console.warn('[photos] info probe failed', name, e);
                if (!disposed && resEl) resEl.textContent = '读取失败';
              } finally {
                if (iurl) { URL.revokeObjectURL(iurl); iurl = null; }
              }
            })();

            return () => {
              disposed = true;
              if (iurl) { URL.revokeObjectURL(iurl); iurl = null; }
            };
          }

          /* ---------- 视频：分辨率 + 时长 + 码率 ---------- */
          const durEl = root.querySelector('#phInfoDur');
          const brEl = root.querySelector('#phInfoBitrate');
          if (!durEl || !brEl) return;

          let disposed = false;
          let vurl = null;
          let vtmp = null;

          const cleanup = () => {
            try {
              if (vtmp) {
                vtmp.pause();
                vtmp.removeAttribute('src');
                vtmp.load();
              }
            } catch { }
            if (vurl) { URL.revokeObjectURL(vurl); vurl = null; }
          };

          (async () => {
            try {
              const file = await ZhuziFileSystem.read(['Pictures', name]);
              if (disposed || !file) return;
              vurl = URL.createObjectURL(file);

              vtmp = document.createElement('video');
              vtmp.preload = 'metadata';
              vtmp.muted = true;
              vtmp.playsInline = true;
              vtmp.setAttribute('playsinline', '');

              const meta = await new Promise(resolve => {
                const to = setTimeout(() => resolve(null), 5000);
                vtmp.addEventListener('loadedmetadata', () => {
                  clearTimeout(to);
                  resolve({
                    w: vtmp.videoWidth,
                    h: vtmp.videoHeight,
                    dur: isFinite(vtmp.duration) ? vtmp.duration : 0,
                  });
                }, { once: true });
                vtmp.addEventListener('error', () => { clearTimeout(to); resolve(null); }, { once: true });
                vtmp.src = vurl;
                vtmp.load();
              });

              if (disposed) { cleanup(); return; }

              if (!meta) {
                resEl.textContent = '无法读取';
                durEl.textContent = '—';
                brEl.textContent = '—';
                cleanup();
                return;
              }

              /* 分辨率：读视频文件头里的真实宽高，不是录制时请求的参数 */
              resEl.textContent = meta.w && meta.h ? `${meta.w} × ${meta.h}` : '—';

              /* 时长 */
              durEl.textContent = meta.dur > 0 ? fmtDuration(meta.dur) : '—';

              /* 码率 = 文件字节数 × 8 ÷ 秒数（含音轨，是整体平均码率） */
              const bytes = typeof f?.size === 'number' ? f.size : file.size;
              if (meta.dur > 0.2 && bytes > 0) {
                const bps = (bytes * 8) / meta.dur;
                brEl.textContent = bps >= 1e6
                  ? `${(bps / 1e6).toFixed(2)} Mbps`
                  : `${Math.round(bps / 1000)} kbps`;
              } else {
                brEl.textContent = '—';
              }

              cleanup();
            } catch (e) {
              console.warn('[photos] info probe failed', name, e);
              if (resEl) resEl.textContent = '读取失败';
              if (durEl) durEl.textContent = '—';
              if (brEl) brEl.textContent = '—';
              cleanup();
            }
          })();

          return () => {
            disposed = true;
            cleanup();
          };
        },
      },
    },
  });
})();
