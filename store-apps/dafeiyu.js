/* =========================================================
   dafeiyu.js —— 《合成大肥鱼》WujiOS / iWuji 移植版

   来源：index.html（独立 H5 合成大肥鱼小游戏），UI/CSS 尽量逐字还原。
   接入要点：
     1) 多路由：loading → home → game
        - loading：应用内全屏加载动画，CDN 图片全部就绪后 reset 到 home
        - home：主页（背景 banner + 原版玻璃卡片 + 开始按钮 + 最高分）→ ctx.push('game')
        - game：游戏页（stage 单一宽度源：topbar 与 canvas-shell 同宽）
          顶部「主页」/ 结算「返回主页」/ 系统返回手势 → ctx.pop() 回 home
        路由分层由 WujiNavigation 负责，本应用不手动设置 z-index。
     2) background / foreground 钩子：后台暂停主循环，前台重置时间基准。
     3) 最高分存 AppStorage.for(BUNDLE)。
     4) 应用对象 onResize 钩子：宿主视口变化时重排（zhuzios 窗口拖拽缩放 /
        最大化，wujios 窗口 resize），由 WujiApps.notifyResize 调用。
     5) 图片全走 CDN：主 cdn.jsdelivr.net，备 gcore.jsdelivr.net，自动切换。
   ========================================================= */
(() => {
  'use strict';

  const BUNDLE = 'com.wujinb.dafeiyu';
  const APP_VERSION = '1.0.3';   /* 资源缓存版本：变更会触发 filesDir 清空重下 */

  /* ===================== CDN 图片（主 + 备） ===================== */
  const CDN_MAIN = 'https://cdn.jsdelivr.net/gh/zhuziexe/craft-dafeiyu@HEAD/';
  const CDN_BACKUP = 'https://gcore.jsdelivr.net/gh/zhuziexe/craft-dafeiyu@HEAD/';
  const urlMain = name => CDN_MAIN + name;
  const urlBackup = name => CDN_BACKUP + name;
  const fishName = level => String(level).padStart(2, '0') + '.webp';

  /* ===================== 资源：CDN 下载 → filesDir 本地缓存 =====================
     策略：
       - AppStorage 存 'assetsVersion'，与 APP_VERSION 比对
       - 版本一致且文件齐全 → 直接读本地文件（不联网）
       - 版本不一致 / 首次启动 → 清空 filesDir 后重新下载全部资源
       - 下载失败 → 不静默跳过，而是弹出错误 + 重试按钮
     所有图片都不打进 iwuji 项目，只走 CDN + 应用私有 filesDir。 */
  const ASSET_NAMES = ['banner.jpg'];
  for (let i = 1; i <= 10; i++) ASSET_NAMES.push(fishName(i));

  const assetImages = {};      /* name -> HTMLImageElement（blob URL） */
  const assetUrls = {};        /* name -> objectURL，卸载时统一 revoke */
  let assetsState = 'idle';    /* idle | loading | ready | error */
  let assetsProgress = 0;
  let assetsError = '';
  const stateWaiters = [];
  const progressWaiters = [];

  function notifyState() {
    stateWaiters.slice().forEach(fn => { try { fn(assetsState, assetsError); } catch (e) { } });
  }
  function notifyProgress() {
    progressWaiters.slice().forEach(fn => {
      try { fn(assetsProgress, ASSET_NAMES.length); } catch (e) { }
    });
  }

  function onAssetsState(fn) {
    if (!stateWaiters.includes(fn)) stateWaiters.push(fn);
    fn(assetsState, assetsError);
  }
  function offAssetsState(fn) {
    const i = stateWaiters.indexOf(fn);
    if (i >= 0) stateWaiters.splice(i, 1);
  }
  function onAssetsProgress(fn) {
    if (!progressWaiters.includes(fn)) progressWaiters.push(fn);
    fn(assetsProgress, ASSET_NAMES.length);
  }

  function filesDir() {
    try { return window.AppData ? AppData.for(BUNDLE).getFilesDir() : null; }
    catch (e) { return null; }
  }

  /* 从 CDN 拉一个文件（主源失败自动切备源），返回 ArrayBuffer */
  async function fetchAsset(name) {
    const sources = [urlMain(name), urlBackup(name)];
    let lastErr = null;
    for (const src of sources) {
      try {
        const r = await fetch(src, { cache: 'force-cache' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const buf = await r.arrayBuffer();
        if (!buf || !buf.byteLength) throw new Error('空文件');
        return buf;
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('下载失败：' + name);
  }

  /* 把 ArrayBuffer 塞进 <img> 并解码，返回 objectURL */
  function bufferToImageUrl(buf, name) {
    const blob = new Blob([buf], {
      type: name.endsWith('.jpg') ? 'image/jpeg' : 'image/webp',
    });
    const url = URL.createObjectURL(blob);
    return url;
  }

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error('图片解码失败'));
      im.src = url;
    });
  }

  function revokeAll() {
    Object.keys(assetUrls).forEach(k => {
      try { URL.revokeObjectURL(assetUrls[k]); } catch (e) { }
      delete assetUrls[k];
    });
    Object.keys(assetImages).forEach(k => { delete assetImages[k]; });
  }

  /* 主流程：检查版本 → 决定是否重下 → 下载/读本地 → 建 Image
     force=true（点重试）：保留已就绪的，只补缺失/失败的。 */
  async function prepareAssets(force = false) {
    if (assetsState === 'loading' && !force) return;
    assetsState = 'loading';
    assetsError = '';
    assetsProgress = 0;

    if (force) {
      /* 重试：只清理缺失/损坏项，已就绪的保留，绝不重复下载 */
      for (const name of ASSET_NAMES) {
        const im = assetImages[name];
        const ok = im && im.complete && im.naturalWidth > 0;
        if (ok) continue;
        const u = assetUrls[name];
        if (u && u.startsWith('blob:')) { try { URL.revokeObjectURL(u); } catch (e) { } }
        delete assetUrls[name];
        delete assetImages[name];
      }
    } else {
      revokeAll();
    }
    notifyState();
    notifyProgress();

    const dir = filesDir();
    const store = window.AppStorage ? AppStorage.for(BUNDLE) : null;

    try {
      /* 1) 版本检查 */
      let cachedVersion = null;
      if (store) {
        try { cachedVersion = await store.get('assetsVersion', null); } catch (e) { }
      }
      const sameVersion = cachedVersion === APP_VERSION;
      /* 只有「非重试」且版本不符/无目录才需要清空重下 */
      let needDownload = !force && (!sameVersion || !dir);

      /* 2) 读本地已有文件清单（重试时也用，用于跳过已下载的） */
      const existing = {};
      if (dir) {
        try {
          const list = await dir.list();
          list.forEach(it => { if (it.kind === 'file') existing[it.name] = true; });
        } catch (e) { if (!force) needDownload = true; }
      }

      /* 3) 版本变化：清空后全量重下（force 重试绝不清） */
      if (needDownload && dir) {
        try { await dir.clear(); } catch (e) { console.warn('[dafeiyu] clear filesDir 失败', e); }
        Object.keys(existing).forEach(k => delete existing[k]);
      }

      /* 4) 逐文件准备：本地有直接读，没有才下载并写入 */
      const total = ASSET_NAMES.length;
      let done = 0;
      let failed = 0;
      const failedNames = [];

      for (let i = 0; i < total; i++) {
        const name = ASSET_NAMES[i];

        /* 已就绪（重试场景）直接跳过 */
        const cur = assetImages[name];
        if (cur && cur.complete && cur.naturalWidth > 0) {
          done++; assetsProgress = done; notifyProgress();
          continue;
        }

        let buf = null;

        /* 本地已有 → 读取，不联网 */
        if (existing[name] && dir) {
          try {
            const f = await dir.read(name);
            if (f) buf = await f.arrayBuffer();
          } catch (e) { buf = null; }
        }

        if (!buf) {
          try {
            buf = await fetchAsset(name);
            if (dir) {
              try { await dir.write(name, buf); }
              catch (e) { console.warn('[dafeiyu] 写入本地失败', name, e); }
            }
          } catch (e) {
            console.warn('[dafeiyu] 下载失败', name, e);
            buf = null;
          }
        }

        if (buf) {
          const url = bufferToImageUrl(buf, name);
          try {
            const im = await loadImage(url);
            assetUrls[name] = url;
            assetImages[name] = im;
          } catch (e) {
            try { URL.revokeObjectURL(url); } catch (er) { }
            console.warn('[dafeiyu] 图片解码失败', name, e);
            buf = null;
          }
        }

        if (!buf) { failed++; failedNames.push(name); }

        done++; assetsProgress = done; notifyProgress();
      }

      /* ★ 任何一个失败 → 错误态 + 重试按钮（不静默跳过） */
      if (failed > 0) {
        assetsState = 'error';
        assetsError = '有 ' + failed + ' 个资源下载失败：'
          + failedNames.slice(0, 3).join('、')
          + (failed > 3 ? ' 等' : '');
        notifyState();
        return;
      }

      /* 5) 全部成功 → 记录版本 */
      if (store) {
        try { await store.set('assetsVersion', APP_VERSION); } catch (e) { }
      }

      assetsState = 'ready';
      notifyState();
    } catch (err) {
      console.error('[dafeiyu] 资源准备失败', err);
      assetsError = (err && err.message) ? err.message : '网络连接失败';
      assetsState = 'error';
      notifyState();
    }
  }

  /* DOM <img>：用已缓存的 blob URL；没有就直连 CDN，失败切备源 */
  function setBanner(img, name) {
    if (!img) return;
    const key = name || 'banner.jpg';
    const url = assetUrls[key];
    if (url) { img.src = url; return; }
    img.onerror = () => {
      img.onerror = null;
      img.src = urlBackup(key);
    };
    img.src = urlMain(key);
  }
  function attachBanners(root) {
    root.querySelectorAll('.dfy-banner').forEach(img => setBanner(img, 'banner.jpg'));
  }

  /* ===================== AppStorage：最高分 ===================== */
  const db = () => (window.AppStorage ? AppStorage.for(BUNDLE) : null);
  let best = 0;
  function readBest(cb) {
    const d = db();
    if (!d) { cb(best); return; }
    d.get('best', 0).then(v => { best = Number(v) || 0; cb(best); }).catch(() => cb(best));
  }
  function saveBest() {
    const d = db();
    if (!d) return;
    d.set('best', best).catch(() => {});
  }

  /* ===================== 生命周期 ===================== */
  let foregroundActive = true;
  let resetTime = true;
  const liveGames = new Set();
  function notifyLayout() { liveGames.forEach(fn => { try { fn(); } catch (e) { } }); }

  /* ===================== HTML ===================== */
  const LOADING_HTML = `
    <div class="dfy-page dfy-loading">
      <div class="dfy-loading-box">
        <div class="dfy-loading-fish">🐟</div>
        <div class="dfy-loading-ring"></div>
        <div class="dfy-loading-text" id="dfyLoadText">首次启动，正在加载肥鱼...</div>
        <div class="dfy-loading-progress" id="dfyLoadProgress">0%</div>
        <div class="dfy-loading-error" id="dfyLoadError"></div>
        <button class="dfy-loading-retry" id="dfyLoadRetry" type="button">重试</button>
        <button class="dfy-loading-skip" id="dfyLoadSkip" type="button">仍要继续</button>
      </div>
    </div>
  `;

  const HOME_HTML = `
    <div class="dfy-page">
      <img class="dfy-banner" alt="" aria-hidden="true">
      <div class="dfy-overlay dfy-start">
        <div class="dfy-popup">
          <h2>合成大肥鱼</h2>
          <p class="dfy-hint">同级相撞合成升级，合成大肥鱼通关</p>
          <div class="dfy-home-best">历史最高分 <b id="dfyHomeBest">0</b></div>
          <button id="dfyStartBtn" type="button">开始游戏</button>
        </div>
      </div>
    </div>
  `;

  /* ★ 单一宽度来源还原：stage 宽度由 JS 写入 px，
     topbar 与 gamewrap 都是 stage 的 100%，canvas-shell 同为 w px → 三者同宽。
     gamewrap 在前、topbar 在后：二者同为定位元素，靠 DOM 顺序让标题栏
     自然压在画布上沿（不需要 z-index）；gamewrap 的 padding-top 让画布
     上沿比标题栏底部再高出 8px，形成轻微重叠。 */
  const GAME_HTML = `
    <div class="dfy-page dfy-game">
      <img class="dfy-banner" alt="" aria-hidden="true">
      <div class="dfy-stage" id="dfyStage">
        <div class="dfy-gamewrap">
          <div id="dfyCanvasShell" class="dfy-canvas-shell">
            <canvas id="dfyGame" class="dfy-canvas"></canvas>
          </div>
        </div>
        <div class="dfy-topbar">
          <div class="dfy-topbar-inner">
            <div class="dfy-tb-score">
              <span class="dfy-lbl">得分</span>
              <span class="dfy-num" id="dfyTbScore">0</span>
            </div>
            <div class="dfy-tb-meta">
              <span>最高 <b id="dfyTbBest">0</b></span>
              <span id="dfyTbNextText">下一个 LV1</span>
            </div>
            <img id="dfyTbNextImg" class="dfy-tb-next" alt="下一个">
            <button id="dfyHomeBtn" class="dfy-home-btn" type="button">主页</button>
          </div>
        </div>
      </div>
      <div id="dfyResult" class="dfy-overlay hidden">
        <div class="dfy-popup dfy-result-popup">
          <h2 id="dfyResultTitle">合成成功！</h2>
          <div class="dfy-score-box">
            <div>本局得分<b id="dfyFinalScore">0</b></div>
            <div>最高<b id="dfyFinalBest">0</b></div>
          </div>
          <div class="dfy-rank" id="dfyResultRank"></div>
          <button id="dfyRestartBtn" type="button">再来一局</button>
          <button id="dfyResultHomeBtn" class="dfy-secondary" type="button">返回主页</button>
        </div>
      </div>
      <div class="dfy-continue-bar" id="dfyContinueBar">
        <button id="dfyContinueBtn" type="button">继续</button>
      </div>
    </div>
  `;

  /* ===================== 样式（逐字对照源 index.html） ===================== */
  const STYLES = `
    .dfy-page{
      position:absolute;inset:0;
      font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,-apple-system,sans-serif;
      color:#26304a;background:#25325a;
      display:flex;align-items:center;justify-content:center;
      overflow:hidden;user-select:none;-webkit-user-select:none;
      -webkit-tap-highlight-color:transparent;
    }
    *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
    /* 背景图宽铺满；高度超出时保留底部，多余部分从顶部溢出裁掉 */
    .dfy-banner{
      position:absolute;left:0;right:0;bottom:0;
      width:100%;height:auto;display:block;pointer-events:none;
    }

    /* ===== 单一宽度来源：stage 由 JS 写入 px，子元素一律 100% ===== */
    .dfy-stage{
      position:relative;height:100%;
      display:flex;flex-direction:column;align-items:center;
      overflow:hidden;background:transparent;
    }
    /* 顶部条：绝对定位贴在 stage 顶部，宽度 100% 与画布同源（同一 w）。
       不用 z-index；它在 DOM 中位于 gamewrap 之后，自然绘制在画布之上。 */
    .dfy-topbar{
      position:absolute;top:4px;left:0;right:0;width:100%;
    }
    .dfy-topbar-inner{
      width:100%;height:72px;
      display:flex;align-items:center;gap:8px;padding:0 10px;
      border-radius:10px;
      /* 毛玻璃压暗：提高不透明度 + 深色底，保证白字可读 */
      background:rgba(30,45,80,.62);
      border:1px solid rgba(255,255,255,.42);
      backdrop-filter:blur(6px) saturate(120%);-webkit-backdrop-filter:blur(6px) saturate(120%);
      box-shadow:0 6px 18px rgba(8,15,35,.42),inset 0 1px 0 rgba(255,255,255,.18);
      color:#fff;overflow:hidden;
    }
    .dfy-tb-score{
      flex:1 1 auto;min-width:0;
      display:flex;flex-direction:column;justify-content:center;
      line-height:1.1;overflow:hidden;
    }
    .dfy-tb-score .dfy-lbl{font-size:16px;opacity:.85;letter-spacing:1px}
    .dfy-tb-score .dfy-num{
      font-size:34px;font-weight:900;text-shadow:0 2px 6px rgba(0,0,0,.45);
      white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    }
    .dfy-tb-meta{
      flex:0 0 auto;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;
      line-height:1.3;font-size:16px;opacity:.95;
      text-shadow:0 1px 4px rgba(0,0,0,.45);white-space:nowrap;
    }
    .dfy-tb-meta b{color:#ffd98a;font-size:17px}
    .dfy-tb-next{
      flex:0 0 auto;width:44px;height:44px;border-radius:50%;
      border:2px solid rgba(255,255,255,.9);object-fit:cover;background:#fff;
    }
    .dfy-home-btn{
      flex:0 0 auto;width:auto;min-width:0;height:40px;
      padding:0 12px;margin:0;font-family:inherit;
      font-size:16px;font-weight:800;letter-spacing:1px;line-height:40px;
      color:#fff;cursor:pointer;background:rgba(255,255,255,.22);
      border:1px solid rgba(255,255,255,.8);border-radius:8px;box-shadow:none;
      white-space:nowrap;
    }
    .dfy-home-btn:active{transform:translateY(2px)}
    /* 画布区：宽度 100%，与标题栏同源；顶部让出标题栏高度，
       再回退 8px 形成「画布上沿插进标题栏底部一点点」的轻微重叠。 */
    .dfy-gamewrap{
      position:relative;flex:1 1 auto;min-height:0;width:100%;
      padding-top:calc(4px + 72px - 8px);
      display:flex;align-items:flex-start;justify-content:center;overflow:hidden;
    }
    .dfy-canvas-shell{position:relative;background:#eef3ff;overflow:hidden;flex:0 0 auto}
    .dfy-canvas{display:block;width:100%;height:100%;touch-action:none;cursor:crosshair}

    .dfy-overlay{
      position:absolute;inset:0;display:flex;justify-content:center;
      padding:6%;pointer-events:auto;background:transparent;
    }
    .dfy-overlay.hidden{display:none}
    .dfy-start{align-items:flex-end;padding-bottom:7%}
    .dfy-result{align-items:center}

    /* 主页卡片：与标题栏一致的深色毛玻璃，保证白字可读 */
    .dfy-popup{
      position:relative;width:340px;max-width:100%;
      display:flex;flex-direction:column;align-items:stretch;justify-content:center;
      gap:16px;padding:22px;border-radius:10px;
      background:rgba(30,45,80,.62);
      border:1px solid rgba(255,255,255,.42);
      backdrop-filter:blur(6px) saturate(120%);-webkit-backdrop-filter:blur(6px) saturate(120%);
      box-shadow:0 6px 18px rgba(8,15,35,.42),inset 0 1px 0 rgba(255,255,255,.18);
      /* ★ 高度自适应：小窗口/横屏下不超格，超出内部滚动 */
      max-height:calc(100% - 8px);
      overflow-y:auto;overflow-x:hidden;
      -webkit-overflow-scrolling:touch;
    }
    /* 结算卡片：实底不透明 */
    .dfy-result-popup{
      background:#24325a;border:1px solid rgba(255,255,255,.30);
      backdrop-filter:none;-webkit-backdrop-filter:none;
      box-shadow:0 16px 44px rgba(4,10,26,.6);
      gap:12px;
    }

    /* ★ 胜利后底部毛玻璃「继续」按钮 */
    .dfy-continue-bar{
      position:absolute;left:0;right:0;bottom:0;
      display:flex;align-items:center;justify-content:center;
      padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px));
      background:rgba(30,45,80,.42);
      border-top:1px solid rgba(255,255,255,.28);
      backdrop-filter:blur(10px) saturate(130%);-webkit-backdrop-filter:blur(10px) saturate(130%);
      opacity:0;visibility:hidden;pointer-events:none;
      transform:translateY(12px);
      transition:opacity .28s ease,visibility .28s ease,transform .28s ease;
    }
    .dfy-continue-bar.is-show{opacity:1;visibility:visible;pointer-events:auto;transform:translateY(0)}
    .dfy-continue-bar button{
      font-family:inherit;cursor:pointer;border:0;outline:none;
      min-width:190px;padding:14px 40px;
      font-size:20px;font-weight:900;letter-spacing:4px;color:#fff;
      background:linear-gradient(180deg,#5b83ea,#3f63d4 60%,#2f4fbd);
      border-radius:12px;
      box-shadow:0 6px 0 #243c8f,0 12px 22px rgba(35,55,120,.35),inset 0 2px 0 rgba(255,255,255,.35);
      -webkit-tap-highlight-color:transparent;
      transition:transform .1s,box-shadow .1s,filter .12s;
    }
    .dfy-continue-bar button:hover{filter:brightness(1.06)}
    .dfy-continue-bar button:active{transform:translateY(4px);box-shadow:0 2px 0 #243c8f}
    .dfy-popup h2{
      font-size:30px;font-weight:900;letter-spacing:2px;color:#fff;text-align:center;
      text-shadow:0 2px 8px rgba(0,0,0,.5);
    }
    .dfy-hint{font-size:16px;line-height:1.7;color:#fff;text-align:center;text-shadow:0 1px 5px rgba(0,0,0,.5)}
    .dfy-home-best{font-size:16px;color:#fff;text-align:center;text-shadow:0 1px 5px rgba(0,0,0,.5)}
    .dfy-home-best b{color:#ffd98a;font-size:22px}
    .dfy-popup button{
      font-family:inherit;cursor:pointer;border:0;outline:none;width:100%;padding:15px;
      font-size:20px;font-weight:900;letter-spacing:3px;color:#fff;
      background:linear-gradient(180deg,#5b83ea,#3f63d4 60%,#2f4fbd);border-radius:12px;
      box-shadow:0 6px 0 #243c8f,0 12px 22px rgba(35,55,120,.3),inset 0 2px 0 rgba(255,255,255,.35);
      transition:transform .1s,box-shadow .1s,filter .12s;
    }
    .dfy-popup button:hover{filter:brightness(1.06)}
    .dfy-popup button:active{
      transform:translateY(4px);
      box-shadow:0 2px 0 #243c8f,0 5px 12px rgba(35,55,120,.3),inset 0 2px 0 rgba(255,255,255,.3)
    }
    .dfy-secondary{
      margin-top:0;background:linear-gradient(180deg,#8ea4d8,#7187c4 60%,#5d73b0);
      box-shadow:0 5px 0 #43568c,0 10px 18px rgba(35,55,120,.25),inset 0 2px 0 rgba(255,255,255,.3)
    }
    .dfy-score-box{
      display:flex;justify-content:space-around;gap:12px;padding:12px;border-radius:10px;
      background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.22);
    }
    .dfy-score-box div{font-size:16px;color:#dbe4fb;text-align:center}
    .dfy-score-box b{display:block;margin-top:4px;font-size:28px;color:#ffd98a;font-weight:900}
    .dfy-rank{font-size:16px;color:#dbe4fb;text-align:center;min-height:20px}

    /* ===== 应用内全屏 loading（深蓝底，白字） ===== */
    .dfy-loading{
      align-items:center;justify-content:center;
      background:#16244a;
    }
    .dfy-loading-box{position:relative;display:flex;flex-direction:column;align-items:center;gap:18px;padding:24px}
    .dfy-loading-fish{font-size:64px;line-height:1;animation:dfyFishBob 1s ease-in-out infinite alternate}
    @keyframes dfyFishBob{from{transform:translateY(0) rotate(-6deg)}to{transform:translateY(-14px) rotate(6deg)}}
    .dfy-loading-ring{
      position:absolute;top:10px;left:50%;width:104px;height:104px;margin-left:-52px;
      border:4px solid rgba(255,255,255,.20);border-top-color:#ffd98a;border-radius:50%;
      animation:dfySpin .9s linear infinite;
    }
    .dfy-loading-ring.is-hidden{display:none}
    @keyframes dfySpin{to{transform:rotate(360deg)}}
    .dfy-loading-text{font-size:18px;color:#fff;text-align:center;letter-spacing:1px;line-height:1.5;max-width:300px}
    .dfy-loading-progress{font-size:16px;color:#ffd98a}
    .dfy-loading-progress.is-hidden{display:none}
    .dfy-loading-error{
      display:none;font-size:16px;color:#ff9a9a;text-align:center;
      line-height:1.6;max-width:300px;word-break:break-all;
    }
    .dfy-loading-error.is-show{display:block}
    .dfy-loading-retry{
      display:none;min-width:160px;padding:14px 24px;border:0;border-radius:12px;
      font-family:inherit;font-size:18px;font-weight:900;letter-spacing:2px;color:#fff;
      cursor:pointer;background:linear-gradient(180deg,#5b83ea,#3f63d4 60%,#2f4fbd);
      box-shadow:0 6px 0 #243c8f,0 12px 22px rgba(35,55,120,.3),inset 0 2px 0 rgba(255,255,255,.35);
      -webkit-tap-highlight-color:transparent;
    }
    .dfy-loading-retry.is-show{display:block}
    .dfy-loading-retry:active{transform:translateY(4px);box-shadow:0 2px 0 #243c8f}
    .dfy-loading-skip{
      display:none;margin-top:2px;padding:10px 18px;border:0;border-radius:10px;
      font-family:inherit;font-size:16px;font-weight:700;letter-spacing:1px;
      color:#dfe8ff;cursor:pointer;background:rgba(255,255,255,.14);
      -webkit-tap-highlight-color:transparent;
    }
    .dfy-loading-skip.is-show{display:block}
    .dfy-loading-skip:active{background:rgba(255,255,255,.24)}

    .dfy-game{padding-top:var(--statusbar-h)}
  `;

  /* ===================== 游戏页逻辑 ===================== */
  function createGame(root, ctx) {
    const page = root.querySelector('.dfy-page');
    const stage = root.querySelector('#dfyStage');
    const canvas = root.querySelector('#dfyGame');
    const shell = root.querySelector('#dfyCanvasShell');
    if (!page || !stage || !canvas || !shell) return;

    const c = canvas.getContext('2d');
    const tbScore = root.querySelector('#dfyTbScore');
    const tbBest = root.querySelector('#dfyTbBest');
    const tbNextText = root.querySelector('#dfyTbNextText');
    const tbNextImg = root.querySelector('#dfyTbNextImg');
    const homeBtn = root.querySelector('#dfyHomeBtn');
    const result = root.querySelector('#dfyResult');
    const resultTitle = root.querySelector('#dfyResultTitle');
    const resultRank = root.querySelector('#dfyResultRank');
    const finalScore = root.querySelector('#dfyFinalScore');
    const finalBest = root.querySelector('#dfyFinalBest');
    const restartBtn = root.querySelector('#dfyRestartBtn');
    const resultHomeBtn = root.querySelector('#dfyResultHomeBtn');
    const continueBar = root.querySelector('#dfyContinueBar');
    const continueBtn = root.querySelector('#dfyContinueBtn');

    attachBanners(root);

    /* 资源就绪后刷新 banner / 下一个预览图（blob URL 就绪前是 CDN 占位） */
    const refreshAssets = () => {
      if (disposed) return;
      attachBanners(root);
      updateTopBar();
    };
    stateWaiters.push(refreshAssets);
    if (assetsState === 'ready') setTimeout(refreshAssets, 0);

    /* ---------- 配置（与原版一致） ---------- */
    const W = 600, H = 720;
    const TAU = Math.PI * 2;
    /* ★ 警戒线整体上移（原 172 → 128），上方投放区跟着压缩：
       投放高度 DROP_Y 同步上移，避免鱼刚出来就压线。
       画布尺寸 W/H 不变，不影响整体大小。 */
    const WALL = 6, LINE_Y = 128, DROP_Y = 66, G = 1600;
    const RADII = [26, 32, 39, 48, 59, 72, 88, 106, 128, 152];
    /* ★ 索引 = 合成后等级（1..10）。共 11 项：此前只有 10 项，
       合成出 10 级时 MERGE_SCORE[10] 为 undefined → score 变 NaN。 */
    const MERGE_SCORE = [0, 0, 20, 50, 100, 180, 300, 500, 800, 1500, 3000];
    const SOLVER_ITERS = 16, STEP = 1 / 120, REST_MIN = 60, REST_E = 0.10, MU = 0.12;

    /* ---------- 图片：动态取，避免资源晚到导致永久空白 ----------
       以前的实现把 assetImages 快照成局部数组，若资源在进游戏页之后才就绪，
       数组里就是一堆空 Image，永远不更新 → 所有球显示破图。
       现在每次绘制时按名字取当前 Image，资源就绪后自动生效。 */
    const fallbackImages = {};
    function imageOf(level) {
      const name = fishName(level);
      const im = assetImages[name];
      if (im) return im;
      if (fallbackImages[name]) return fallbackImages[name];
      /* 资源还没就绪：先建一个直接指向 CDN 的 Image 占位（带备源） */
      const fb = new Image();
      fb.onerror = () => {
        if (fb.src.indexOf('gcore') < 0) fb.src = urlBackup(name);
      };
      fb.src = urlMain(name);
      fallbackImages[name] = fb;
      return fb;
    }

    /* ---------- 状态 ---------- */
    let state = 'playing';
    let balls = [], currentLevel = 1, nextLevel = 1;
    let score = 0, maxLevel = 1;
    let aimX = W / 2, dropCooldown = 0;
    let dangerTimer = 0, dangerRatio = 0;
    let accumulator = 0, uid = 0;
    let particles = [], floaters = [], rings = [], shake = 0;
    let fireworks = [];
    let fireworkTimer = null;
    const keys = { left: false, right: false };
    let dragging = false, dragPointer = null;
    let rafId = 0, running = true, lastTime = 0, disposed = false;

    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

    /* ---------- 布局：与原版 layout() 同源，读页面容器而非 canvas ---------- */
    function layoutGame() {
      if (!root.isConnected || disposed) return;
      const vw = page.clientWidth;
      const vh = stage.clientHeight;
      /* 标题栏绝对定位占用 4px(top) + 72px(bar)；画布上沿回退 8px 与之轻微重叠，
         所以可用高度 = vh - 4 - 72 + 8。 */
      let availH = vh - 4 - 72 + 8;
      if (availH < 160) availH = vh * 0.7;
      const w = Math.floor(Math.min(vw, availH * 5 / 6));
      const h = Math.round(w * 6 / 5);
      stage.style.width = w + 'px';

      /* 单一宽度来源：topbar / gamewrap 为 100%，shell 用同一 w */
      shell.style.width = w + 'px';
      shell.style.height = h + 'px';
    }
    function fitCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      layoutGame();
    }
    const relayout = () => layoutGame();
    liveGames.add(relayout);

    /* ★ 宿主容器尺寸变化兜底：ResizeObserver 覆盖 zhuzios 窗口拖拽缩放、
       分屏、横竖屏等一切容器变化，不依赖 window.resize。 */
    let ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => layoutGame());
      ro.observe(page);
    }

    function spawnLevel() {
      const r = Math.random(), ws = [0.30, 0.28, 0.21, 0.14, 0.07];
      let s = 0;
      for (let i = 0; i < 5; i++) { s += ws[i]; if (r <= s) return i + 1; }
      return 5;
    }
    function makeBall(lv, x, y, vx, vy) {
      return {
        id: ++uid, level: lv, r: RADII[lv - 1], x: x, y: y,
        vx: vx || 0, vy: vy || 0, age: 0, dead: false,
      };
    }
    function resetGame() {
      balls = []; particles = []; floaters = []; rings = [];
      score = 0; maxLevel = 1; uid = 0;
      currentLevel = spawnLevel(); nextLevel = spawnLevel();
      aimX = W / 2; dropCooldown = 0;
      dangerTimer = 0; dangerRatio = 0; accumulator = 0; shake = 0;
      keys.left = keys.right = false; dragging = false; dragPointer = null;
    }
    function updateTopBar() {
      if (tbScore) tbScore.textContent = score.toLocaleString();
      if (tbBest) tbBest.textContent = best.toLocaleString();
      if (tbNextText) tbNextText.textContent = '下一个 LV' + nextLevel;
      if (tbNextImg) {
        const pre = assetImages[fishName(nextLevel)];
        tbNextImg.onerror = () => { tbNextImg.onerror = null; tbNextImg.src = urlBackup(fishName(nextLevel)); };
        tbNextImg.src = (pre && pre.src) ? pre.src : urlMain(fishName(nextLevel));
      }
    }
    function startGame() {
      resetGame(); state = 'playing';
      if (result) result.classList.add('hidden');
      updateTopBar(); resetTime = true; layoutGame();
    }
    function goHome() { ctx.pop(); }

    /* ---------- 胜负结算 ----------
       win=true：先放礼花 + 底部毛玻璃「继续」按钮；用户点继续才弹结算卡。
       win=false：直接弹结算卡。 */
    function finish(win) {
      if (state !== 'playing') return;
      state = win ? 'won' : 'lost';
      dragging = false; dragPointer = null;
      if (!Number.isFinite(score)) score = 0;
      if (score > best) { best = score; saveBest(); }

      if (win) {
        /* 礼花 + 等下用户点「继续」 */
        launchFireworks();
        showContinueBtn();
        return;
      }
      showResultCard(false);
    }

    /* 真正弹出结算卡 */
    function showResultCard(win) {
      if (!Number.isFinite(score)) score = 0;
      if (score > best) { best = score; saveBest(); }
      hideContinueBtn();
      if (resultTitle) resultTitle.textContent = win ? '合成成功！' : '鱼池满出来啦';
      if (finalScore) finalScore.textContent = score.toLocaleString();
      if (finalBest) finalBest.textContent = best.toLocaleString();
      if (resultRank) resultRank.textContent = win ? '★ 究极养鱼大师 ★' : ('本次最高合成到第 ' + maxLevel + ' 级');
      if (result) result.classList.remove('hidden');
    }

    /* ---------- 礼花 ---------- */
    function launchFireworks() {
      let shots = 0;
      const maxShots = 7;
      const timer = setInterval(() => {
        if (disposed || state !== 'won' && state !== 'lost') { }
        if (disposed) { clearInterval(timer); return; }
        fireworkBurst(
          W * (0.18 + Math.random() * 0.64),
          H * (0.16 + Math.random() * 0.34)
        );
        fireworkTimer = timer;
        if (++shots >= maxShots) { clearInterval(timer); fireworkTimer = null; }
      }, 180);
      fireworkTimer = timer;
      /* 立刻先来一发，不必等第一个 interval */
      fireworkBurst(W * 0.5, H * 0.24);
    }

    function fireworkBurst(cx, cy) {
      const hue = Math.floor(Math.random() * 360);
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + Math.random() * 0.2;
        const sp = 90 + Math.random() * 210;
        fireworks.push({
          x: cx, y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 2 + Math.random() * 2.5,
          life: 1,
          decay: 0.85 + Math.random() * 0.5,
          color: 'hsl(' + (hue + Math.random() * 40) + ',100%,' + (58 + Math.random() * 22) + '%)',
        });
      }
      shake = Math.min(shake + 3, 8);
    }

    function updateFireworks(dt) {
      for (let i = 0; i < fireworks.length; i++) {
        const p = fireworks[i];
        p.life -= dt * p.decay;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += 190 * dt;
        p.vx *= 0.975; p.vy *= 0.985;
      }
      if (fireworks.length) fireworks = fireworks.filter(p => p.life > 0);
    }

    /* ---------- 「继续」按钮（底部毛玻璃） ---------- */
    function showContinueBtn() {
      if (!continueBar) return;
      continueBar.classList.add('is-show');
    }
    function hideContinueBtn() {
      if (continueBar) continueBar.classList.remove('is-show');
    }

    /* ---------- 特效 ---------- */
    function burst(x, y, r) {
      rings.push({ x: x, y: y, r: r * 0.6, max: r * 1.8, life: 1 });
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * TAU, sp = 80 + Math.random() * 170;
        particles.push({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
          r: 2 + Math.random() * 4, life: 1,
          color: ['#ffd98a', '#fff3d8', '#9ec5ff', '#6f9cf0'][i % 4],
        });
      }
      shake = Math.min(shake + 4, 10);
    }
    function floater(x, y, text, color) {
      floaters.push({ x: x, y: y, text: text, life: 1.1, color: color || '#fff3b5' });
    }
    function updateEffects(dt) {
      let i, p;
      for (i = 0; i < particles.length; i++) {
        p = particles[i]; p.life -= dt * 1.5; p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += 200 * dt; p.vx *= 0.985;
      }
      particles = particles.filter(v => v.life > 0);
      for (i = 0; i < floaters.length; i++) { floaters[i].life -= dt; floaters[i].y -= 46 * dt; }
      floaters = floaters.filter(v => v.life > 0);
      for (i = 0; i < rings.length; i++) {
        rings[i].life -= dt * 1.9;
        rings[i].r += (rings[i].max - rings[i].r) * Math.min(1, dt * 6);
      }
      rings = rings.filter(v => v.life > 0);
      shake *= Math.pow(0.0015, dt);
    }

    /* ---------- 刚性物理 ---------- */
    function resolveWalls(b) {
      const e = REST_E;
      if (b.x - b.r < WALL) {
        b.x = WALL + b.r;
        if (b.vx < 0) b.vx = (-b.vx > REST_MIN) ? -b.vx * e : 0;
      }
      if (b.x + b.r > W - WALL) {
        b.x = W - WALL - b.r;
        if (b.vx > 0) b.vx = (b.vx > REST_MIN) ? -b.vx * e : 0;
      }
      if (b.y + b.r > H - WALL) {
        b.y = H - WALL - b.r;
        if (b.vy > 0) b.vy = (b.vy > REST_MIN) ? -b.vy * e : 0;
        b.vx *= 0.94;
      }
      if (b.y - b.r < -b.r * 0.6) {
        b.y = -b.r * 0.6 + b.r;
        if (b.vy < 0) b.vy = 0;
      }
    }

    function resolvePair(a, b) {
      let dx = b.x - a.x, dy = b.y - a.y;
      const d2 = dx * dx + dy * dy, minD = a.r + b.r;
      if (d2 >= minD * minD) return false;
      let dist = Math.sqrt(d2);
      if (dist < 0.0001) { dx = 0; dy = -1; dist = 1; }
      const nx = dx / dist, ny = dy / dist, pen = minD - dist;
      const ma = a.r * a.r, mb = b.r * b.r;
      const ima = 1 / ma, imb = 1 / mb, imSum = ima + imb;
      a.x -= nx * pen * (ima / imSum); a.y -= ny * pen * (ima / imSum);
      b.x += nx * pen * (imb / imSum); b.y += ny * pen * (imb / imSum);
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const e = (-vn > REST_MIN) ? REST_E : 0;
        const j = -(1 + e) * vn / imSum;
        a.vx -= j * nx * ima; a.vy -= j * ny * ima;
        b.vx += j * nx * imb; b.vy += j * ny * imb;
        const tx = -ny, ty = nx, vt = rvx * tx + rvy * ty;
        const jt = clamp(-vt / imSum, -MU * j, MU * j);
        a.vx -= jt * tx * ima; a.vy -= jt * ty * ima;
        b.vx += jt * tx * imb; b.vy += jt * ty * imb;
      }
      return true;
    }

    function resolveEvents() {
      let i, j, a, b, dx, dy, near;
      const eaten = {}, used = {}, added = [], merges = [];
      let eatenCount = 0;

      for (i = 0; i < balls.length; i++) {
        a = balls[i]; if (a.dead) continue;
        for (j = i + 1; j < balls.length; j++) {
          b = balls[j]; if (b.dead || eaten[b.id]) continue;
          dx = b.x - a.x; dy = b.y - a.y; near = a.r + b.r + 2;
          if (dx * dx + dy * dy > near * near) continue;
          if (a.level === 6 && b.level === 1) { eaten[b.id] = true; eatenCount++; }
          else if (b.level === 6 && a.level === 1) { eaten[a.id] = true; eatenCount++; }
        }
      }
      for (i = 0; i < balls.length; i++) {
        a = balls[i]; if (a.dead || eaten[a.id] || used[a.id]) continue;
        for (j = i + 1; j < balls.length; j++) {
          b = balls[j]; if (b.dead || eaten[b.id] || used[b.id]) continue;
          if (a.level !== b.level || a.level >= 10) continue;
          dx = b.x - a.x; dy = b.y - a.y; near = a.r + b.r + 2;
          if (dx * dx + dy * dy > near * near) continue;
          merges.push([a, b]); used[a.id] = used[b.id] = true;
          break;
        }
      }
      if (eatenCount > 0) {
        for (i = 0; i < balls.length; i++) {
          a = balls[i];
          if (eaten[a.id] && !a.dead) {
            a.dead = true; burst(a.x, a.y, a.r * 0.6);
            floater(a.x, a.y - 8, '啊呜!', '#ff9a6b'); score += 15;
          }
        }
      }
      for (i = 0; i < merges.length; i++) {
        a = merges[i][0]; b = merges[i][1];
        a.dead = b.dead = true;
        const lv = a.level + 1;
        const nx = (a.x + b.x) / 2, ny = (a.y + b.y) / 2;
        const nb = makeBall(lv, nx, ny, (a.vx + b.vx) * 0.3, (a.vy + b.vy) * 0.3 - 50);
        nb.age = 0.35; added.push(nb);
        if (lv > maxLevel) maxLevel = lv;
        const gain = MERGE_SCORE[lv]; score += gain;
        burst(nx, ny, RADII[lv - 1]);
        floater(nx, ny - RADII[lv - 1] * 0.5, '+' + gain, lv === 10 ? '#ffd05a' : '#fff3b5');
        if (lv === 10) { finish(true); break; }
      }
      if (eatenCount > 0 || merges.length > 0) {
        balls = balls.filter(v => !v.dead);
        for (i = 0; i < added.length; i++) balls.push(added[i]);
        updateTopBar();
      }
    }

    function physicsStep(dt) {
      let i, it, b;
      for (i = 0; i < balls.length; i++) {
        b = balls[i]; b.age += dt;
        b.vy += G * dt; b.vx *= 0.999; b.vy *= 0.999;
        b.x += b.vx * dt; b.y += b.vy * dt;
      }
      for (it = 0; it < SOLVER_ITERS; it++) {
        for (i = 0; i < balls.length; i++) resolveWalls(balls[i]);
        for (i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) resolvePair(balls[i], balls[j]);
        }
      }
      resolveEvents();
    }

    function checkDanger(dt) {
      let over = false;
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        if (b.age > 1.25 && b.y - b.r < LINE_Y + 2) { over = true; break; }
      }
      dangerTimer = over ? dangerTimer + dt : Math.max(0, dangerTimer - dt * 1.8);
      dangerRatio = clamp(dangerTimer / 1.7, 0, 1);
      if (dangerTimer >= 1.7) finish(false);
    }

    /* ---------- 操作 ---------- */
    function pointerX(e) {
      const rect = canvas.getBoundingClientRect();
      return clamp((e.clientX - rect.left) / rect.width * W, WALL + 10, W - WALL - 10);
    }
    function onPointerDown(e) {
      if (state !== 'playing') return;
      e.preventDefault();
      dragging = true; dragPointer = e.pointerId; aimX = pointerX(e);
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
    }
    function onPointerMove(e) {
      if (state !== 'playing' || !dragging || e.pointerId !== dragPointer) return;
      e.preventDefault(); aimX = pointerX(e);
    }
    function onPointerUp(e) {
      if (!dragging || (dragPointer !== null && e.pointerId !== dragPointer)) return;
      dragging = false; dragPointer = null;
      if (state === 'playing') { aimX = pointerX(e); drop(); }
    }
    function onPointerCancel(e) {
      if (e.pointerId === dragPointer) { dragging = false; dragPointer = null; }
    }
    function onBlur() { dragging = false; dragPointer = null; }

    function drop() {
      if (state !== 'playing' || dropCooldown > 0) return;
      const r = RADII[currentLevel - 1];
      const x = clamp(aimX, WALL + r + 2, W - WALL - r - 2);
      balls.push(makeBall(currentLevel, x, DROP_Y, 0, 30));
      currentLevel = nextLevel; nextLevel = spawnLevel();
      updateTopBar();
      dropCooldown = 0.42;
      rings.push({ x: x, y: DROP_Y + r * 0.6, r: r * 0.3, max: r * 1.3, life: 0.7 });
    }

    const onKey = e => {
      if (!root.isConnected || disposed) return;
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = true; e.preventDefault(); }
      if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = true; e.preventDefault(); }
      if (e.code === 'Space' || k === 'Enter') {
        e.preventDefault();
        if (state === 'playing') drop(); else startGame();
      }
      if (k === 'Escape' && state === 'playing') goHome();
      if (k === 'r' || k === 'R') startGame();
    };
    const onKeyUp = e => {
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
      if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
    };

    /* ---------- 绘制（逐字对照原版） ---------- */
    function drawBackground() {
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#eaf0ff'); g.addColorStop(0.55, '#dde7fc'); g.addColorStop(1, '#cdd9f5');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      const rg = c.createRadialGradient(W * 0.5, H * 0.32, 20, W * 0.5, H * 0.32, H * 0.7);
      rg.addColorStop(0, 'rgba(255,255,255,0.55)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = rg; c.fillRect(0, 0, W, H);
    }
    function drawBallVisual(x, y, r, level, alpha) {
      const img = imageOf(level);
      c.save();
      c.globalAlpha = alpha;
      c.shadowColor = 'rgba(40,55,100,0.3)';
      c.shadowBlur = 10; c.shadowOffsetY = 5;
      c.beginPath(); c.arc(x, y, r, 0, TAU);
      c.fillStyle = '#b9c8ea'; c.fill();
      c.restore();
      c.save();
      c.globalAlpha = alpha;
      c.beginPath(); c.arc(x, y, r - 0.6, 0, TAU); c.clip();
      if (img && img.complete && img.naturalWidth > 0) {
        c.drawImage(img, x - r, y - r, r * 2, r * 2);
      } else {
        const rg = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
        rg.addColorStop(0, '#ffffff'); rg.addColorStop(0.65, '#bcd0f5'); rg.addColorStop(1, '#7f9cdb');
        c.fillStyle = rg; c.fillRect(x - r, y - r, r * 2, r * 2);
        c.fillStyle = '#25325a'; c.font = '800 ' + Math.round(r * 0.9) + 'px sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(level), x, y + 1);
      }
      c.restore();
      c.save();
      c.globalAlpha = alpha;
      c.beginPath(); c.arc(x, y, r - 1, 0, TAU);
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; c.stroke();
      c.beginPath(); c.arc(x - r * 0.32, y - r * 0.36, r * 0.16, 0, TAU);
      c.fillStyle = 'rgba(255,255,255,0.35)'; c.fill();
      c.restore();
    }
    function drawWarningLine(time) {
      c.save();
      c.setLineDash([13, 9]); c.lineWidth = 2.5;
      const pulse = 0.5 + 0.5 * Math.sin(time * 5);
      c.strokeStyle = 'rgba(208,72,58,' + (0.6 + 0.35 * pulse * (0.4 + dangerRatio)) + ')';
      c.shadowColor = 'rgba(200,70,55,0.5)'; c.shadowBlur = 6 + dangerRatio * 14;
      c.beginPath(); c.moveTo(WALL + 4, LINE_Y); c.lineTo(W - WALL - 4, LINE_Y); c.stroke();
      c.restore();
      c.save();
      c.font = '700 17px sans-serif'; c.textAlign = 'right'; c.textBaseline = 'bottom';
      c.fillStyle = 'rgba(160,55,45,0.95)';
      c.fillText('警戒线', W - WALL - 12, LINE_Y - 8);
      if (dangerRatio > 0.05) {
        c.font = '800 16px sans-serif'; c.textAlign = 'left';
        c.fillStyle = 'rgba(200,55,45,' + (0.5 + 0.5 * Math.sin(time * 9)) + ')';
        c.fillText('危险!', WALL + 66, LINE_Y - 8);
      }
      c.restore();
    }
    function render(time) {
      c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
      c.clearRect(0, 0, W, H);
      c.save();
      if (shake > 0.2) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawBackground();
      c.fillStyle = 'rgba(63,99,212,0.12)';
      c.fillRect(0, 0, WALL, H); c.fillRect(W - WALL, 0, WALL, H);
      c.fillStyle = 'rgba(63,99,212,0.2)';
      c.fillRect(0, H - WALL, W, WALL);
      drawWarningLine(time);
      let px = clamp(aimX, WALL + 10, W - WALL - 10);
      if (state === 'playing') {
        const rr = RADII[currentLevel - 1];
        px = clamp(aimX, WALL + rr + 2, W - WALL - rr - 2);
        c.save();
        c.setLineDash([5, 9]);
        c.strokeStyle = 'rgba(63,80,130,' + (dropCooldown > 0 ? 0.14 : 0.32) + ')';
        c.lineWidth = 2;
        c.beginPath(); c.moveTo(px, DROP_Y + rr + 8); c.lineTo(px, H - WALL); c.stroke();
        c.restore();
      }
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        drawBallVisual(b.x, b.y, b.r, b.level, 1);
      }
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        c.save(); c.globalAlpha = Math.max(0, p.life);
        c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
        c.restore();
      }
      for (let i = 0; i < rings.length; i++) {
        const rg = rings[i];
        c.save(); c.globalAlpha = Math.max(0, rg.life) * 0.8;
        c.strokeStyle = '#8fb0ff'; c.lineWidth = 3 * rg.life;
        c.beginPath(); c.arc(rg.x, rg.y, rg.r, 0, TAU); c.stroke();
        c.restore();
      }
      for (let i = 0; i < floaters.length; i++) {
        const f = floaters[i];
        c.save(); c.globalAlpha = Math.min(1, f.life * 1.6);
        c.font = '900 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 5; c.strokeStyle = 'rgba(37,50,90,0.85)';
        c.strokeText(f.text, f.x, f.y); c.fillStyle = f.color; c.fillText(f.text, f.x, f.y);
        c.restore();
      }
      if (state === 'playing') {
        const r2 = RADII[currentLevel - 1];
        const bob = Math.sin(time * 3.2) * 2.5;
        const dropX = clamp(aimX, WALL + r2 + 2, W - WALL - r2 - 2);
        drawBallVisual(dropX, DROP_Y + bob, r2, currentLevel, dropCooldown > 0 ? 0.42 : 1);
        c.save();
        c.globalAlpha = dropCooldown > 0 ? 0.25 : 0.8;
        c.strokeStyle = '#3f63d4'; c.lineWidth = 2;
        c.beginPath();
        c.moveTo(px - 7, DROP_Y - r2 - 14); c.lineTo(px, DROP_Y - r2 - 8); c.lineTo(px + 7, DROP_Y - r2 - 14);
        c.stroke();
        c.restore();
      }
      /* 礼花画在最上层 */
      for (let i = 0; i < fireworks.length; i++) {
        const p = fireworks[i];
        c.save();
        c.globalAlpha = Math.max(0, p.life);
        c.fillStyle = p.color;
        c.shadowColor = p.color; c.shadowBlur = 8;
        c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill();
        c.restore();
      }

      c.restore();
    }

    /* ---------- 主循环（前后台感知） ---------- */
    function loop(now) {
      if (!running || disposed) return;
      rafId = requestAnimationFrame(loop);
      if (!foregroundActive) { lastTime = now; return; }
      if (resetTime) { resetTime = false; lastTime = now; }
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
      lastTime = now;
      const time = now / 1000;
      if (state === 'playing') {
        if (keys.left) aimX -= 360 * dt;
        if (keys.right) aimX += 360 * dt;
        aimX = clamp(aimX, WALL + 10, W - WALL - 10);
        dropCooldown = Math.max(0, dropCooldown - dt);
        accumulator += dt;
        let steps = 0;
        while (accumulator >= STEP && steps < 8 && state === 'playing') {
          physicsStep(STEP); accumulator -= STEP; steps++;
        }
        if (steps >= 8) accumulator = 0;
        if (state === 'playing') checkDanger(dt);
      }
      updateEffects(dt);
      updateFireworks(dt);
      render(time);
    }

    /* ---------- 事件绑定 ---------- */
    /* ★ 一键胜利（测试礼花）：不挂 window 全局、不占 F12、不用浏览器快捷键。
       游戏页内连按 V 键 3 次触发（本地监听，卸载即解绑）。 */
    const testWin = () => {
      if (state !== 'playing') startGame();
      score = Math.max(score, 8888);
      maxLevel = 10;
      if (Number.isFinite(score) && score > best) { best = score; saveBest(); }
      updateTopBar();
      state = 'playing';
      finish(true);
    };
    let vPressCount = 0;
    let vPressTimer = null;
    const onTestKey = e => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key !== 'v' && e.key !== 'V') { vPressCount = 0; return; }
      /* 输入框里不触发 */
      const tag = (document.activeElement && document.activeElement.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      vPressCount++;
      if (vPressTimer) clearTimeout(vPressTimer);
      vPressTimer = setTimeout(() => { vPressCount = 0; }, 600);
      if (vPressCount >= 3) {
        vPressCount = 0;
        if (vPressTimer) { clearTimeout(vPressTimer); vPressTimer = null; }
        testWin();
      }
    };
    window.addEventListener('keydown', onTestKey);

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    if (homeBtn) homeBtn.addEventListener('click', goHome);
    if (restartBtn) restartBtn.addEventListener('click', startGame);
    if (resultHomeBtn) resultHomeBtn.addEventListener('click', goHome);

    /* 胜利后点「继续」→ 隐藏按钮，弹出结算卡 */
    const onContinue = () => {
      hideContinueBtn();
      showResultCard(true);
    };
    if (continueBtn) continueBtn.addEventListener('click', onContinue);

    readBest(v => { best = v; updateTopBar(); });
    fitCanvas();
    startGame();
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      running = false;
      liveGames.delete(relayout);
      const wi = stateWaiters.indexOf(refreshAssets);
      if (wi >= 0) stateWaiters.splice(wi, 1);
      if (fireworkTimer) { clearInterval(fireworkTimer); fireworkTimer = null; }
      if (ro) { try { ro.disconnect(); } catch (e) { } ro = null; }
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('keydown', onTestKey);
      if (homeBtn) homeBtn.removeEventListener('click', goHome);
      if (restartBtn) restartBtn.removeEventListener('click', startGame);
      if (resultHomeBtn) resultHomeBtn.removeEventListener('click', goHome);
      if (continueBtn) continueBtn.removeEventListener('click', onContinue);
      if (continueBar) continueBar.classList.remove('is-show');
    };
  }

  /* ===================== 注册应用 ===================== */
  WujiApps.registerInstalled({
    bundlename: BUNDLE,
    name: '合成大肥鱼',
    icon: './assets/dafeiyu-icon.webp',
    version: APP_VERSION,
    author: 'Zhuzi',
    description: '合成大肥鱼',
    initialRoute: 'loading',
    styles: STYLES,

    foreground() { foregroundActive = true; resetTime = true; notifyLayout(); },
    background() { foregroundActive = false; },
    onShutdown() {
      /* ★ 应用被杀死：释放资源 blob。
         createObjectURL 会把 Blob 钉在内存里直到 revoke —— 本模块闭包被丢弃后
         没人再持有 assetUrls，若不在这里 revoke，每开一次就多钉一份图片内存。 */
      foregroundActive = false;
      revokeAll();
      assetsProgress = 0;
      assetsState = 'idle';
      stateWaiters.length = 0;
      progressWaiters.length = 0;
    },
    onBoot() { readBest(v => { best = v; }); },
    onResize() { notifyLayout(); },

    routes: {
      loading: {
        name: 'loading',
        render() { return LOADING_HTML; },
        mount(root, ctx) {
          const pEl = root.querySelector('#dfyLoadProgress');
          const txtEl = root.querySelector('#dfyLoadText');
          const errEl = root.querySelector('#dfyLoadError');
          const retryBtn = root.querySelector('#dfyLoadRetry');
          const skipBtn = root.querySelector('#dfyLoadSkip');
          const ringEl = root.querySelector('.dfy-loading-ring');
          let alive = true;

          function paint(state, err) {
            if (!alive) return;
            const isErr = state === 'error';
            const isReady = state === 'ready';
            if (pEl) pEl.classList.toggle('is-hidden', isErr || isReady);
            if (ringEl) ringEl.classList.toggle('is-hidden', isErr);
            if (errEl) {
              errEl.classList.toggle('is-show', isErr);
              errEl.textContent = isErr ? ('加载失败：' + (err || '网络连接失败')) : '';
            }
            if (retryBtn) retryBtn.classList.toggle('is-show', isErr);
            if (skipBtn) skipBtn.classList.toggle('is-show', isErr);
            if (txtEl) {
              txtEl.textContent = isErr
                ? '资源下载失败，请检查网络后重试'
                : '首次启动，正在加载肥鱼...';
            }
          }

          const onProg = (n, total) => {
            if (pEl && alive) pEl.textContent = Math.round(n / total * 100) + '%';
          };
          const onState = (state, err) => {
            paint(state, err);
            if (state === 'ready' && alive) {
              alive = false;
              setTimeout(() => {
                try { ctx.nav.reset('home'); } catch (e) { }
              }, 380);
            }
          };

          retryBtn && retryBtn.addEventListener('click', () => {
            if (pEl) pEl.textContent = '0%';
            prepareAssets(true);
          });

          /* 仍要继续：跳过资源，直接进主页（缺图由 canvas 数字占位兜底） */
          skipBtn && skipBtn.addEventListener('click', () => {
            if (!alive) return;
            alive = false;
            try { ctx.nav.reset('home'); } catch (e) { }
          });

          onAssetsProgress(onProg);
          onAssetsState(onState);
          /* 首次进入 loading 路由时启动资源准备（已 ready 则同步回调直接跳转） */
          if (assetsState !== 'ready') prepareAssets(false);

          return () => { alive = false; offAssetsState(onState); };
        },
      },

      home: {
        name: 'home',
        render() { return HOME_HTML; },
        mount(root, ctx) {
          attachBanners(root);
          const bestEl = root.querySelector('#dfyHomeBest');
          const startBtn = root.querySelector('#dfyStartBtn');
          if (bestEl) bestEl.textContent = best.toLocaleString();
          readBest(v => { if (bestEl) bestEl.textContent = v.toLocaleString(); });
          const onClick = () => ctx.push('game');
          if (startBtn) startBtn.addEventListener('click', onClick);
          return () => { if (startBtn) startBtn.removeEventListener('click', onClick); };
        },
      },

      game: {
        name: 'game',
        render() { return GAME_HTML; },
        mount(root, ctx) { return createGame(root, ctx); },
      },
    },
  });

  readBest(v => { best = v; });
  /* 资源准备由 loading 路由启动；这里不预跑，避免在 app 未打开时联网 */
})();
