(() => {
  const APP_VERSION = '1.2.0';

  /* =========================================================
     图标（内联 SVG，全部跟随 currentColor）
     ========================================================= */
  const ICON_BACK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>`;
  const ICON_TAB_EXPLORE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z"/></svg>`;
  const ICON_TAB_APPS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/></svg>`;
  const ICON_TAB_MINE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c0-3.5 3.2-6 7.5-6s7.5 2.5 7.5 6"/></svg>`;

  /* 分类 / 品牌卡片 / 专题杂志 / 推荐分组全部来自 store/apps.json 的顶层字段：
     categories / galleryCards / magazines / recommendations。 */
  let CATEGORY_DEFS = [];
  let CATEGORY_BY_ID = {};
  let GALLERY_CARDS = [];
  let MAGAZINES = [];
  let MAGAZINE_BY_ID = {};
  let REC_CARDS = [];

  function applyMarketData(raw) {
    const list = raw && Array.isArray(raw.categories) ? raw.categories : [];
    CATEGORY_DEFS = list.map(c => ({
      id: c.id,
      name: c.name || c.id,
      bg: c.bg || '#f2f5fa',
      color: c.color || '#3a6ff0',
      icon: resolveIcon(c.icon || ''),
    }));
    CATEGORY_BY_ID = {};
    CATEGORY_DEFS.forEach(c => { CATEGORY_BY_ID[c.id] = c; });

    const cards = raw && Array.isArray(raw.galleryCards) ? raw.galleryCards : [];
    GALLERY_CARDS = cards.map(c => ({
      id: c.id || 'join',
      small: c.small || '',
      big: c.big || '',
      icon: resolveIcon(c.icon || ''),
      image: resolveIcon(c.image || c.icon || ''),
      background: c.background || '#43a047',
      apps: Array.isArray(c.apps) ? c.apps : [],
      targetTitle: c.targetTitle || '精选应用',
      featuredApps: Array.isArray(c.featuredApps) ? c.featuredApps : [],
    }));

    const mags = raw && Array.isArray(raw.magazines) ? raw.magazines : [];
    MAGAZINES = mags.map(m => ({
      ...m,
      image: resolveIcon(m.image || ''),
      sceneImage: resolveIcon(m.sceneImage || ''),
    }));
    MAGAZINE_BY_ID = {};
    MAGAZINES.forEach(m => { MAGAZINE_BY_ID[m.id] = m; });

    const recs = raw && Array.isArray(raw.recommendations) ? raw.recommendations : [];
    REC_CARDS = recs.map(r => ({
      tag: r.tag || '推荐',
      title: r.title || '',
      bundles: Array.isArray(r.bundles) ? r.bundles : [],
    }));
  }

  /* =========================================================
     工具函数
     ========================================================= */
  const esc = s => (window.escapeHtml ? window.escapeHtml(s) : String(s == null ? '' : s));

  function resolveIcon(p) {
    if (!p) return '';
    return (window.OpenZhuzi && window.OpenZhuzi.resolve) ? window.OpenZhuzi.resolve(p) : p;
  }

  function hashStr(s) {
    let h = 0;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return h;
  }

  function ratingOf(app) {
    const h = hashStr(app.bundle || app.name || '');
    return (4.6 + (h % 4) * 0.1).toFixed(1);
  }

  function deviceText(app) {
    const D = window.ZhuziDevices;
    const ids = D?.normalizeDevices?.(app)
      || (Array.isArray(app.devices) && app.devices.length ? app.devices : null);
    if (!ids || !ids.length) return 'iWuji，电脑';
    return ids.map(d => (D && D.label ? D.label(d) : d)).join('，');
  }

  function bannerBg(m) {
    return m && m.image ? m.image : '';
  }

  function sceneBg(m) {
    return m && (m.sceneImage || m.image) ? (m.sceneImage || m.image) : '';
  }

  /* =========================================================
     应用状态 / 安装
     ========================================================= */
  function getAppState(app) {
    const allowed = !!(window.ZhuziApps && ZhuziApps.deviceAllowed(app));
    const rec = ZhuziAppInstaller.get(app.bundle);
    const recAllowed = rec ? ZhuziApps.deviceAllowed(rec) : true;
    const regApp = ZhuziApps.get(app.bundle);
    const inRegistry = !!(window.ZhuziApps && ZhuziApps.has(app.bundle) && ZhuziApps.isInstalled(app.bundle));
    const installed = (!!rec && recAllowed) || inRegistry;
    const localVersion = String(
      (rec && rec.version) || (inRegistry && regApp && regApp.version) || ''
    ).trim();
    const marketVersion = String(app.version || '').trim();
    let hasUpdate = false;
    if (installed && localVersion && marketVersion) {
      try { hasUpdate = ZhuziAppInstaller.cmpVer(localVersion, marketVersion) < 0; }
      catch { hasUpdate = localVersion !== marketVersion; }
    }
    return { allowed, installed, hasUpdate, localVersion };
  }

  function installLabel(st) {
    if (!st.allowed) return '不适用';
    if (st.installed && st.hasUpdate) return '更新';
    if (st.installed) return '打开';
    return '安装';
  }

  function makeAppMap(apps) {
    const map = new Map();
    (apps || []).forEach(a => { if (a && a.bundle) map.set(a.bundle, a); });
    return map;
  }

  function launchApp(app) {
    try {
      if (window.ZhuziAppLauncher && typeof window.ZhuziAppLauncher.open === 'function') {
        window.ZhuziAppLauncher.open(app.bundle);
      }
    } catch (e) { console.error('[market] launch failed', e); }
  }

  async function installApp(app) {
    return ZhuziAppInstaller.install({
      bundle: app.bundle,
      name: app.name,
      icon: app.icon,
      version: app.version,
      author: app.author,
      description: app.description,
      src: app.src,
      devices: window.ZhuziDevices?.normalizeDevices?.(app)
        || (Array.isArray(app.devices) && app.devices.length ? app.devices.slice() : undefined),
      fileTypes: Array.isArray(app.fileTypes) && app.fileTypes.length
        ? app.fileTypes.slice() : undefined,
    });
  }

  /* =========================================================
     列表片段
     ========================================================= */
  function installBtnHtml(app, extraClass = '') {
    const st = getAppState(app);
    const label = installLabel(st);
    return `<button class="mk-install ${extraClass}" data-bundle="${esc(app.bundle)}" type="button"${st.allowed ? '' : ' disabled'}><span class="mk-install__fill"></span><span class="mk-install__label">${label}</span></button>`;
  }

  /* 固定进度条：下载 2 秒 → 安装中 1 秒 */
  let installBar = null;
  function ensureInstallBar() {
    if (installBar && installBar.isConnected) return installBar;
    const el = document.createElement('div');
    el.className = 'mk-installbar';
    el.innerHTML = `
      <div class="mk-installbar__info">
        <div class="mk-installbar__icon"><img alt=""></div>
        <div class="mk-installbar__text">
          <div class="mk-installbar__name"></div>
          <div class="mk-installbar__status">下载中...</div>
        </div>
      </div>
      <div class="mk-installbar__track"><div class="mk-installbar__fill"></div></div>`;
    document.body.appendChild(el);
    installBar = el;
    return el;
  }

  function closeInstallBar() {
    if (installBar && installBar.isConnected) installBar.remove();
    installBar = null;
  }

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  function runDownloadProgress(fillEl, statusEl, duration = 2000) {
    const START = performance.now();
    return new Promise(resolve => {
      const tick = () => {
        const p = Math.min(1, (performance.now() - START) / duration);
        if (fillEl) fillEl.style.width = (p * 100).toFixed(1) + '%';
        if (statusEl) statusEl.textContent = '下载中...';
        if (p < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
  }

  function rowHtml(app) {
    return `
      <div class="mk-app-row" data-open-app data-bundle="${esc(app.bundle)}">
        <div class="mk-app-row__icon"><img src="${esc(app.icon || '')}" alt=""></div>
        <div class="mk-app-row__text">
          <div class="mk-app-row__name">${esc(app.name || app.bundle)}</div>
          <div class="mk-app-row__desc">${esc(app.description || '官方正版')}</div>
        </div>
        ${installBtnHtml(app)}
      </div>`;
  }

  /* 单应用卡片：图片 + 渐变遮罩（两句介绍） + 下方应用列 */
  function singleCardHtml(m, appMap) {
    const app = appMap.get(m.featured) || (m.apps || []).map(b => appMap.get(b)).find(Boolean);
    if (!app) return '';
    return `
      <div class="mk-card mk-single">
        <div class="mk-single__media" data-magazine="${esc(m.id)}" style="background-image:url('${esc(bannerBg(m))}')">
          <div class="mk-single__mask">
            <div class="mk-single__label">${esc(m.label || app.description || '官方正版')}</div>
            <div class="mk-single__title">${esc(m.title || app.description || '')}</div>
          </div>
        </div>
        <div class="mk-single__app" data-open-app data-bundle="${esc(app.bundle)}">
          <div class="mk-app-row__icon"><img src="${esc(app.icon || '')}" alt=""></div>
          <div class="mk-app-row__text">
            <div class="mk-app-row__name">${esc(app.name || app.bundle)}</div>
            <div class="mk-app-row__desc">${esc(app.description || '官方正版')}</div>
          </div>
          ${installBtnHtml(app)}
        </div>
      </div>`;
  }

  /* 多应用卡片：图片 + 渐变遮罩（两句介绍 + 4 等份图标）；整卡点击进专题 */
  function featureCardHtml(m, appMap) {
    const iconApps = (m.apps || []).map(b => appMap.get(b)).filter(Boolean).slice(0, 4);
    return `
      <div class="mk-card mk-feature" data-magazine="${esc(m.id)}">
        <div class="mk-feature__media" style="background-image:url('${esc(bannerBg(m))}')">
          <div class="mk-feature__mask">
            <div class="mk-feature__label">${esc(m.label)}</div>
            <div class="mk-feature__title">${esc(m.title)}</div>
          </div>
        </div>
        <div class="mk-feature__icons">
          ${iconApps.map(a => `
            <div class="mk-feature__icon" title="${esc(a.name)}">
              <img src="${esc(a.icon || '')}" alt="">
            </div>`).join('')}
        </div>
      </div>`;
  }

  /* 品牌卡片：图片 + 渐变遮罩，左对齐文字 */
  function galleryCardHtml(card) {
    /* 配置了 apps 的品牌卡片按多应用卡片渲染（图片 + 遮罩 + 4 等份图标） */
    if (card.apps && card.apps.length) {
      return `
        <div class="mk-card mk-feature" data-magazine="gallery-${esc(card.id)}">
          <div class="mk-feature__media" style="background-image:url('${esc(card.image)}')">
            <div class="mk-feature__mask">
              <div class="mk-feature__label">${esc(card.small)}</div>
              <div class="mk-feature__title">${esc(card.big)}</div>
            </div>
          </div>
          <div class="mk-feature__icons" data-gallery-apps="${esc(card.id)}"></div>
        </div>`;
    }
    return `
      <div class="mk-card mk-gallery-card" data-gallery-card="${esc(card.id || 'join')}" style="background:${esc(card.background || '#43a047')}">
        <div class="mk-gallery-card__img">
          <img src="${esc(card.image || '')}" alt="">
        </div>
        <div class="mk-gallery-card__mask">
          <div class="mk-gallery-card__small">${esc(card.small)}</div>
          <div class="mk-gallery-card__big">${esc(card.big)}</div>
        </div>
      </div>`;
  }

  function recCardHtml(rec, appMap) {
    const apps = (rec.bundles || []).map(b => appMap.get(b)).filter(Boolean);
    if (!apps.length) return '';
    return `
      <div class="mk-card mk-reclist">
        <div class="mk-card__label">${esc(rec.tag)}</div>
        <div class="mk-card__title">${esc(rec.title)}</div>
        <div class="mk-rows">${apps.map(rowHtml).join('')}</div>
      </div>`;
  }

  function tabbarHtml(active) {
    const tab = (id, label, icon) => `
      <button class="mk-tab${active === id ? ' is-active' : ''}" data-tab="${id}" type="button">
        <span class="mk-tab__icon">${icon}</span><span>${label}</span>
      </button>`;
    return `
      <nav class="mk-tabbar">
        ${tab('home', '探索', ICON_TAB_EXPLORE)}
        ${tab('apps', '应用', ICON_TAB_APPS)}
        ${tab('mine', '我的', ICON_TAB_MINE)}
      </nav>`;
  }

  function headHtml(title) {
    return `
      <div class="mk-header">
        <h2 class="wj-title">${esc(title)}</h2>
      </div>`;
  }

  /* =========================================================
     探索页：混合随机抽取
     ========================================================= */
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function buildExploreHtml(appMap) {
    const singles = MAGAZINES.filter(m => m.kind === 'feature' && (m.apps || []).length <= 1);
    const multis = MAGAZINES.filter(m => m.kind === 'feature' && (m.apps || []).length > 1);
    const mags = MAGAZINES.filter(m => m.kind === 'magazine');
    const galleryCards = GALLERY_CARDS.filter(c => c.apps && c.apps.length)
      .map(c => ({ type: 'multi', m: {
        id: 'gallery-' + c.id,
        label: c.small,
        title: c.big,
        image: c.image,
        sceneImage: c.image,
        featured: c.apps[0],
        apps: c.apps,
        related: c.apps,
        body: [],
      } }));

    /* 随机抽取：1 张品牌卡 + 至少 2 个推荐列表 + 少量专题卡片 */
    const picked = [];
    const gallery = shuffle(GALLERY_CARDS.filter(c => !c.apps || !c.apps.length)).slice(0, 1);
    const recs = shuffle(REC_CARDS).slice(0, 2);
    const pool = shuffle([
      ...singles.map(m => ({ type: 'single', m })),
      ...multis.map(m => ({ type: 'multi', m })),
      ...mags.map(m => ({ type: 'mag', m })),
      ...galleryCards,
    ]);
    const pickedTypes = pool.slice(0, 2);

    /* 顺序：第一张是卡片，第二个是列表，其余随机穿插 */
    if (gallery.length) picked.push({ type: 'gallery', card: gallery[0] });
    if (recs.length) picked.push({ type: 'rec', rec: recs[0] });
    for (const item of pickedTypes) picked.push(item);
    for (const rec of recs.slice(1)) picked.push({ type: 'rec', rec });

    /* 打乱第 2 个之后的顺序，但保持前两个不变 */
    const head = picked.slice(0, 2);
    const tail = shuffle(picked.slice(2));
    const ordered = [...head, ...tail];

    let html = '';
    for (const item of ordered) {
      if (item.type === 'gallery') html += galleryCardHtml(item.card);
      else if (item.type === 'rec') html += recCardHtml(item.rec, appMap);
      else if (item.type === 'single') html += singleCardHtml(item.m, appMap);
      else if (item.type === 'multi') html += featureCardHtml(item.m, appMap);
      else if (item.type === 'mag') html += singleCardHtml(item.m, appMap);
    }
    return html;
  }

  function renderExplore(container, appMap) {
    const html = buildExploreHtml(appMap);
    container.innerHTML = html || '<div class="mk-empty">暂无推荐内容</div>';
    container.querySelectorAll('[data-gallery-apps]').forEach(el => {
      const card = GALLERY_CARDS.find(c => c.id === el.dataset.galleryApps);
      if (!card) return;
      el.innerHTML = (card.apps || []).slice(0, 4).map(b => {
        const a = appMap.get(b);
        return a ? `<div class="mk-feature__icon" title="${esc(a.name)}"><img src="${esc(a.icon || '')}" alt=""></div>` : '';
      }).join('');
    });
    refreshButtons(container, appMap);
  }

  /* =========================================================
     应用页：分类 + 应用列表（无 banner）
     ========================================================= */
  function renderAppsPage(container, appMap) {
    const apps = Array.from(appMap.values());
    const cats = CATEGORY_DEFS.map(c => {
      const count = apps.filter(a => a.category === c.id).length;
      return `
        <button class="mk-cat" data-category="${c.id}" type="button">
          <span class="mk-cat__icon" style="background:${c.bg};color:${c.color}"><img src="${esc(c.icon || '')}" alt=""></span>
          <span class="mk-cat__text">
            <span class="mk-cat__name">${c.name}</span>
            <span class="mk-cat__count">${count} 款应用</span>
          </span>
        </button>`;
    }).join('');
    container.innerHTML = `
      <div class="mk-section-title">分类</div>
      <div class="mk-catgrid">${cats}</div>`;
    refreshButtons(container, appMap);
  }

  function updateRowHtml(app) {
    const st = getAppState(app);
    const from = st.localVersion ? `v${st.localVersion}` : '';
    const to = app.version ? `v${app.version}` : '';
    const ver = from && to ? `${from} → ${to}` : (to || from || '');
    return `
      <div class="mk-app-row" data-open-app data-bundle="${esc(app.bundle)}">
        <div class="mk-app-row__icon"><img src="${esc(app.icon || '')}" alt=""></div>
        <div class="mk-app-row__text">
          <div class="mk-app-row__name">${esc(app.name || app.bundle)}</div>
          <div class="mk-app-row__desc">${esc(ver)}</div>
        </div>
        ${installBtnHtml(app)}
      </div>`;
  }

  function renderMineContent(container, appMap) {
    const apps = Array.from(appMap.values());
    const pending = apps.filter(a => {
      const st = getAppState(a);
      return st.allowed && st.installed && st.hasUpdate;
    });
    if (!pending.length) {
      container.innerHTML = `
        <div class="mk-empty-card">
          <div class="mk-empty-card__title">应用都是最新状态</div>
          <div class="mk-empty-card__sub">已安装的应用都更新到最新版本</div>
        </div>`;
      return;
    }
    container.innerHTML = `
      <div class="mk-card">
        <div class="mk-card__label">待更新应用</div>
        <div class="mk-rows">${pending.map(updateRowHtml).join('')}</div>
      </div>`;
    refreshButtons(container, appMap);
  }

  /* =========================================================
     按钮状态刷新 / 点击处理
     ========================================================= */
  function refreshButtons(root, appMap) {
    root.querySelectorAll('.mk-install').forEach(btn => {
      if (btn.dataset.busy === '1') return;
      const app = appMap.get(btn.dataset.bundle);
      if (!app) return;
      const st = getAppState(app);
      const label = btn.querySelector('.mk-install__label');
      if (label) label.textContent = installLabel(st);
      btn.disabled = !st.allowed;
    });
  }

  async function handleAction(btn, appMap, root, onChanged) {
    if (btn.dataset.busy === '1') return;
    const app = appMap.get(btn.dataset.bundle);
    if (!app) return;
    const st = getAppState(app);
    if (!st.allowed) return;
    if (st.installed && !st.hasUpdate) {
      launchApp(app);
      return;
    }

    btn.dataset.busy = '1';
    btn.disabled = true;
    const fill = btn.querySelector('.mk-install__fill');
    const label = btn.querySelector('.mk-install__label');
    btn.classList.add('is-progress');
    if (fill) fill.style.width = '0%';
    if (label) label.textContent = '下载中...';

    const bar = ensureInstallBar();
    const barIcon = bar.querySelector('.mk-installbar__icon img');
    const barName = bar.querySelector('.mk-installbar__name');
    const barStatus = bar.querySelector('.mk-installbar__status');
    const barFill = bar.querySelector('.mk-installbar__fill');
    if (barIcon) barIcon.src = app.icon || '';
    if (barName) barName.textContent = app.name || app.bundle;
    if (barStatus) barStatus.textContent = '下载中...';
    if (barFill) barFill.style.width = '0%';

    try {
      await Promise.all([
        runDownloadProgress(barFill, barStatus, 2000),
        runDownloadProgress(fill, label, 2000),
      ]);
      if (fill) fill.style.width = '100%';
      if (barFill) barFill.style.width = '100%';
      if (label) label.textContent = '安装中...';
      if (barStatus) barStatus.textContent = '安装中...';
      await Promise.all([installApp(app), sleep(1000)]);
    } catch (err) {
      console.error('[market] install failed', err);
      btn.classList.remove('is-progress');
      if (fill) fill.style.width = '0%';
      if (label) label.textContent = '安装失败';
      closeInstallBar();
      setTimeout(() => {
        delete btn.dataset.busy;
        refreshButtons(root, appMap);
      }, 1200);
      return;
    }
    btn.classList.remove('is-progress');
    if (fill) fill.style.width = '0%';
    closeInstallBar();
    delete btn.dataset.busy;
    refreshButtons(root, appMap);
    if (typeof onChanged === 'function') onChanged();
  }

  function bindPage(root, ctx, appMap, opts = {}) {
    const onClick = e => {
      const target = e.target;
      if (!target || !target.closest) return;

      const tab = target.closest('[data-tab]');
      if (tab) {
        e.preventDefault();
        const name = tab.dataset.tab;
        if (ctx.nav.current?.route?.name !== name) ctx.nav.reset(name);
        return;
      }

      /* 安装/打开按钮：不冒泡，不触发卡片/行的点击 */
      const btn = target.closest('.mk-install');
      if (btn) {
        e.preventDefault();
        e.stopPropagation();
        handleAction(btn, appMap, root, opts.onChanged);
        return;
      }

      /* 多应用卡片：点任何地方（含下方应用图标）都进入专题页（zoom 转场） */
      const magCard = target.closest('[data-magazine]');
      if (magCard) {
        e.preventDefault();
        const magId = magCard.dataset.magazine;
        /* 品牌多应用卡片（gallery-new）走数据里的专题定义 */
        let mag = MAGAZINE_BY_ID[magId];
        if (!mag && magId.startsWith('gallery-')) {
          const card = GALLERY_CARDS.find(c => c.id === magId.slice(8));
          if (card) mag = {
            id: magId,
            label: card.small,
            title: card.big,
            image: card.image,
            sceneImage: card.image,
            featured: card.apps[0],
            apps: card.apps,
            related: card.apps,
            body: [],
          };
        }
        if (mag) {
          /* 与图库一致：从卡片图片区域放大到整页 */
          const src = magCard.querySelector('.mk-feature__media, .mk-single__media') || magCard;
          const r = src.getBoundingClientRect();
          ctx.push('magazine', { magazine: mag, apps: Array.from(appMap.values()) }, {
            transition: 'zoom',
            origin: { x: r.left, y: r.top, w: r.width, h: r.height },
            transitionOpts: { play: true },
          });
        }
        return;
      }

      /* 品牌卡片：点击进入应用介绍页（zoom 转场），内容由卡片数据生成 */
      const galCard = target.closest('[data-gallery-card]');
      if (galCard) {
        e.preventDefault();
        const card = GALLERY_CARDS.find(c => c.id === galCard.dataset.galleryCard);
        if (card) {
          const src = galCard.querySelector('.mk-gallery-card__img') || galCard;
          const r = src.getBoundingClientRect();
          const picks = (card.featuredApps || []).map(b => appMap.get(b)).filter(Boolean);
          ctx.push('featured', {
            apps: Array.from(appMap.values()),
            picks,
            title: card.targetTitle,
          }, {
            transition: 'zoom',
            origin: { x: r.left, y: r.top, w: r.width, h: r.height },
            transitionOpts: { play: true },
          });
        }
        return;
      }

      const openEl = target.closest('[data-open-app]');
      if (openEl) {
        e.preventDefault();
        const app = appMap.get(openEl.dataset.bundle);
        if (app) ctx.push('detail', { app, apps: Array.from(appMap.values()) });
        return;
      }

      const catEl = target.closest('[data-category]');
      if (catEl) {
        e.preventDefault();
        const cat = CATEGORY_BY_ID[catEl.dataset.category];
        if (cat) ctx.push('category', { category: cat, apps: Array.from(appMap.values()) });
        return;
      }
    };
    root.addEventListener('click', onClick);

    const offApps = ZhuziApps.on(evt => {
      if (!root.isConnected) { offApps(); return; }
      if (evt.type !== 'registered' && evt.type !== 'unregistered') return;
      refreshButtons(root, appMap);
      if (typeof opts.onRegistryChange === 'function') opts.onRegistryChange();
    });

    return () => {
      root.removeEventListener('click', onClick);
      offApps();
    };
  }

  /* =========================================================
     数据加载
     ========================================================= */
  let appsPromise = null;

  function loadApps() {
    if (appsPromise) return appsPromise;
    appsPromise = (async () => {
      const res = await fetch(`../store/apps.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = await res.json();
      applyMarketData(raw);
      const list = Array.isArray(raw)
        ? raw
        : (raw && Array.isArray(raw.apps) ? raw.apps : []);
      return list.filter(Boolean).map(a => ({
        ...a,
        icon: resolveIcon(a.icon),
        category: a.category || '',
        screenshots: Array.isArray(a.screenshots)
          ? a.screenshots.map(s => resolveIcon(s)) : null,
      }));
    })().catch(err => {
      appsPromise = null;
      throw err;
    });
    return appsPromise;
  }

  /* 回填安装记录的 devices（沿用旧逻辑，保证设备过滤一致） */
  function syncInstalledDevices(marketApps) {
    const list = Store.get('installedApps', []);
    if (!Array.isArray(list) || !list.length) return 0;

    const byBundle = new Map(marketApps.map(a => [a.bundle, a]));
    const pick = o => window.ZhuziDevices?.normalizeDevices?.(o)
      || (Array.isArray(o?.devices) && o.devices.length ? o.devices : null);
    let changed = 0;

    for (const rec of list) {
      const m = byBundle.get(rec.bundle);
      if (!m) continue;
      const md = pick(m);
      const rd = pick(rec);
      const same = md
        ? (Array.isArray(rd) && rd.length === md.length && rd.every((d, i) => d === md[i]))
        : !rd;
      if (!same) {
        if (md) rec.devices = md.slice();
        else {
          delete rec.devices;
          if (Object.prototype.hasOwnProperty.call(rec, 'platforms')) delete rec.platforms;
        }
        if (Object.prototype.hasOwnProperty.call(rec, 'platforms')) delete rec.platforms;
        changed++;
      }
    }

    if (changed) {
      Store.set('installedApps', list);
      for (const rec of list) {
        if (!rec.devices) continue;
        if (ZhuziApps.deviceAllowed(rec)) continue;
        if (ZhuziApps.isInstalled(rec.bundle)) {
          try { ZhuziApps.unregister(rec.bundle); } catch { }
        }
      }
    }
    return changed;
  }

  /* =========================================================
     应用注册
     ========================================================= */
  ZhuziApps.register({
    bundlename: 'com.openzhuzi.zhuzigallery',
    name: '应用市场',
    icon: '../assets/zhuzigallery.svg',
    initialRoute: 'home',
    version: APP_VERSION,
    styles: `
      .mk-page {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: #ffffff; color: #111827;
        font-family: var(--wj-font, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif);
        overflow: hidden;
      }
      /* 单行渐变标题栏，浮在滚动区上方（类似图库：内容从透明段透出） */
      .mk-page > .mk-header {
        position: absolute; left: 0; right: 0; top: 0;
        z-index: 6;
        background: linear-gradient(to bottom,
            #fff 0%, rgba(255,255,255,.86) 45%, rgba(255,255,255,0) 100%);
      }
      .mk-header {
        flex: 0 0 auto;
        display: flex; align-items: center; gap: 8px;
        padding: calc(var(--statusbar-h, 0px) + 12px) 16px 14px;
      }
      .mk-header .wj-title { margin: 0; }
      .mk-page > .mk-header + .mk-scroll {
        padding-top: calc(var(--statusbar-h, 0px) + 64px);
      }
      .mk-scroll {
        flex: 1 1 auto; min-height: 0;
        overflow-y: auto; -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        padding: 0 16px 18px;
      }

      /* ---------- 探索：瀑布流（多列自适应） ---------- */
      .mk-masonry { column-width: 320px; column-gap: 14px; }
      .mk-masonry > * {
        break-inside: avoid;
        -webkit-column-break-inside: avoid;
        page-break-inside: avoid;
        margin-bottom: 14px;
      }

      /* ---------- 卡片 ---------- */
      .mk-card {
        background: #ffffff;
        border: 1px solid #edf0f5;
        border-radius: 16px;
        padding: 0;
        overflow: hidden;
        box-sizing: border-box;
      }
      .mk-card__label {
        font-size: 20px; line-height: 1.2; color: #4a566b;
        margin-bottom: 4px;
        padding: 16px 16px 0;
      }
      .mk-card__title {
        font-size: 28px; line-height: 1.3; font-weight: 700;
        color: #111827; margin-bottom: 6px;
        padding: 0 16px;
      }
      .mk-rows { display: block; padding: 0 16px 10px; }

      /* ---------- 品牌卡片（图片 + 渐变遮罩，左对齐） ---------- */
      .mk-gallery-card {
        position: relative;
        display: block;
        aspect-ratio: 1 / 0.72;
        border-radius: 18px; overflow: hidden;
        background: #43a047; color: #ffffff;
        box-sizing: border-box;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .mk-gallery-card:active { opacity: .96; }
      .mk-gallery-card__img {
        position: absolute; inset: 0;
      }
      .mk-gallery-card__img img {
        width: 100%; height: 100%; object-fit: cover; display: block;
      }
      .mk-gallery-card__mask {
        position: absolute; left: 0; right: 0; bottom: 0;
        padding: 40px 16px 14px;
        display: flex; flex-direction: column; align-items: flex-start; gap: 4px;
        background: linear-gradient(to bottom, transparent 0%, #ffffff 100%);
      }
      .mk-gallery-card__small {
        font-size: 20px; line-height: 1.3; color: #4a566b; font-weight: 600;
      }
      .mk-gallery-card__big {
        font-size: 30px; line-height: 1.25; font-weight: 700; color: #111827;
      }

      /* ---------- 应用行（去掉上下多余内边距） ---------- */
      .mk-app-row {
        display: flex; align-items: center; gap: 12px;
        padding: 4px 0; min-width: 0; cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .mk-app-row + .mk-app-row { border-top: 1px solid #eef1f5; }
      .mk-app-row:active { background: #f7f9fc; }
      .mk-app-row__icon {
        width: 50px; height: 50px; flex: 0 0 50px;
        border-radius: 13px; overflow: hidden;
        background: #f2f5fa;
        display: flex; align-items: center; justify-content: center;
      }
      .mk-app-row__icon img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .mk-app-row__text {
        flex: 1 1 auto; min-width: 0;
        display: flex; flex-direction: column; gap: 2px;
      }
      .mk-app-row__name {
        font-size: 26px; font-weight: 600; color: #111827; line-height: 1.25;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-app-row__desc {
        font-size: 20px; color: #4a566b; line-height: 1.3;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-install {
        position: relative; overflow: hidden;
        flex: 0 0 auto;
        min-width: 92px; height: 48px; padding: 0 24px;
        border: 0; border-radius: 999px;
        background: #f1f4f8; color: #3a6ff0;
        font: inherit; font-size: 22px; font-weight: 600;
        cursor: pointer; -webkit-tap-highlight-color: transparent;
        white-space: nowrap;
        transition: background .12s;
      }
      .mk-install:active:not(:disabled) { background: #e4e9f2; }
      .mk-install:disabled { color: #4a566b; background: #f4f6f9; cursor: default; }
      .mk-install--lg { width: 100%; height: 58px; font-size: 24px; }
      .mk-install.is-progress,
      .mk-install.is-progress:disabled {
        background: var(--wj-primary, #3a6ff0); color: #fff; cursor: default;
      }
      .mk-install__fill {
        position: absolute; left: 0; top: 0; bottom: 0; width: 0%;
        background: rgba(255, 255, 255, .3);
      }
      .mk-install__label { position: relative; z-index: 1; }

      /* ---------- 固定下载进度条 ---------- */
      .mk-installbar {
        position: fixed; left: 50%; bottom: 24px;
        transform: translateX(-50%);
        width: min(360px, calc(100vw - 32px));
        z-index: 9999;
        padding: 12px 14px;
        border-radius: 16px;
        background: var(--wj-primary, #3a6ff0);
        color: #fff;
        box-shadow: 0 8px 24px rgba(0, 0, 0, .18);
        box-sizing: border-box;
      }
      .mk-installbar__info { display: flex; align-items: center; gap: 10px; }
      .mk-installbar__icon {
        width: 40px; height: 40px; flex: 0 0 40px;
        border-radius: 10px; overflow: hidden; background: #fff;
      }
      .mk-installbar__icon img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .mk-installbar__text { flex: 1 1 auto; min-width: 0; }
      .mk-installbar__name {
        font-size: 20px; font-weight: 600; line-height: 1.2;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-installbar__status { font-size: 16px; opacity: .9; margin-top: 2px; }
      .mk-installbar__track {
        margin-top: 10px; height: 6px; border-radius: 999px;
        background: rgba(255, 255, 255, .3); overflow: hidden;
      }
      .mk-installbar__fill {
        height: 100%; width: 0%; border-radius: 999px; background: #fff;
      }

      /* ---------- 单应用卡片（1:1 图片 + 渐变遮罩 + 应用列） ---------- */
      .mk-single { cursor: pointer; -webkit-tap-highlight-color: transparent; }
      .mk-single:active { background: #f7f9fc; }
      .mk-single__media {
        position: relative;
        aspect-ratio: 1 / 0.72;
        background-size: cover; background-position: center;
        background-color: #1f2937;
      }
      .mk-single__mask {
        position: absolute; left: 0; right: 0; bottom: 0;
        padding: 46px 16px 14px;
        display: flex; flex-direction: column; gap: 4px;
        background: linear-gradient(to bottom, transparent 0%, #ffffff 100%);
      }
      .mk-single__label {
        font-size: 20px; line-height: 1.35; color: #4a566b; font-weight: 600;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-single__title {
        font-size: 28px; line-height: 1.3; font-weight: 700; color: #111827;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-single__app {
        display: flex; align-items: center; gap: 12px;
        padding: 10px 14px; background: #ffffff;
        border-top: 1px solid #edf0f5;
        cursor: pointer;
      }

      /* ---------- 多应用卡片（1:1 图片 + 渐变遮罩 + 4 等份图标） ---------- */
      .mk-feature { cursor: pointer; -webkit-tap-highlight-color: transparent; }
      .mk-feature:active { opacity: .96; }
      .mk-feature__media {
        position: relative;
        aspect-ratio: 1 / 0.72;
        background-size: cover; background-position: center;
        background-color: #1f2937;
      }
      .mk-feature__mask {
        position: absolute; left: 0; right: 0; bottom: 0;
        padding: 46px 16px 14px;
        display: flex; flex-direction: column; gap: 4px;
        background: linear-gradient(to bottom, transparent 0%, #ffffff 100%);
      }
      .mk-feature__label {
        font-size: 20px; line-height: 1.35; color: #4a566b; font-weight: 600;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-feature__title {
        font-size: 28px; line-height: 1.3; font-weight: 700; color: #111827;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-feature__icons {
        display: grid; grid-template-columns: repeat(4, 1fr);
        gap: 6px; padding: 10px 12px 12px;
        background: #ffffff;
      }
      .mk-feature__icon {
        display: flex; flex-direction: column; align-items: center; gap: 5px;
        cursor: pointer; min-width: 0;
        -webkit-tap-highlight-color: transparent;
      }
      .mk-feature__icon img {
        width: 56px; height: 56px; border-radius: 14px;
        object-fit: cover; display: block;
      }

      /* ---------- 分类 + 全部应用 ---------- */
      .mk-section-title {
        font-size: 28px; font-weight: 700; color: #111827;
        margin: 16px 2px 10px;
      }
      .mk-catgrid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
        gap: 10px;
      }
      .mk-cat {
        display: flex; align-items: center; gap: 10px;
        padding: 12px; border: 1px solid #edf0f5; border-radius: 14px;
        background: #ffffff; cursor: pointer; text-align: left;
        -webkit-tap-highlight-color: transparent; min-width: 0;
      }
      .mk-cat:active { background: #f7f9fc; }
      .mk-cat__icon {
        width: 44px; height: 44px; flex: 0 0 44px; border-radius: 12px;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .mk-cat__icon svg,
      .mk-cat__icon img { width: 24px; height: 24px; display: block; object-fit: contain; }
      .mk-cat__text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .mk-cat__name { font-size: 24px; font-weight: 600; color: #111827; line-height: 1.2; }
      .mk-cat__count { font-size: 20px; color: #4a566b; line-height: 1.2; }
      .mk-allapps { padding: 6px 14px; }

      /* ---------- 底部导航（模仿时钟应用） ---------- */
      .mk-tabbar {
        position: relative;
        z-index: 2;
        flex: 0 0 auto;
        display: flex; align-items: stretch;
        gap: 8px;
        background: var(--wj-bg);
        border-top: 1px solid rgba(0, 0, 0, .07);
        padding: 6px 10px calc(8px + env(safe-area-inset-bottom, 0px));
        box-sizing: border-box;
      }
      .mk-tab {
        flex: 1 1 0; min-width: 0;
        display: flex; flex-direction: row; align-items: center; justify-content: center;
        gap: 8px; height: 56px; padding: 0 10px;
        border: 0; border-radius: 14px; background: transparent;
        color: var(--wj-text-dim);
        font: inherit; font-size: 24px; line-height: 1.1; font-weight: 600;
        cursor: pointer; transition: color .15s ease, background .15s ease;
        -webkit-tap-highlight-color: transparent;
      }
      .mk-tab__icon {
        width: 30px; height: 30px; flex: 0 0 30px;
        display: flex; align-items: center; justify-content: center;
      }
      .mk-tab__icon svg { width: 100%; height: 100%; display: block; }
      .mk-tab.is-active {
        color: var(--wj-primary, #3a6ff0);
        background: #eaf0ff;
      }

      /* ---------- 空 / 加载状态 ---------- */
      .mk-state, .mk-empty {
        padding: 40px 12px; text-align: center;
        font-size: 20px; color: #4a566b;
      }
      .mk-empty-card {
        border: 1px solid #edf0f5; border-radius: 16px;
        padding: 36px 16px; text-align: center; background: #ffffff;
      }
      .mk-empty-card__title { font-size: 26px; font-weight: 600; color: #111827; }
      .mk-empty-card__sub { margin-top: 6px; font-size: 20px; color: #4a566b; }
      .mk-list-meta { font-size: 20px; color: #4a566b; margin: 4px 2px 10px; }

      /* ---------- 应用详情（旧版样式：图标 + 名称 + 介绍 + 长介绍 + 支持设备 + 版本号） ---------- */
      .mk-detail__header {
        display: flex; align-items: center; gap: 18px;
        padding: 10px 2px 14px;
      }
      .mk-detail__icon {
        width: 88px; height: 88px; flex: 0 0 88px;
        border-radius: 20px; overflow: hidden; background: #f2f5fa;
      }
      .mk-detail__icon img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .mk-detail__info { min-width: 0; flex: 1 1 auto; }
      .mk-detail__name {
        font-size: 30px; font-weight: 700; color: #111827; line-height: 1.25;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .mk-detail__meta { font-size: 20px; color: #4a566b; margin-top: 4px; }
      .mk-detail__desc {
        padding: 4px 2px 0;
        font-size: 22px; line-height: 1.7; color: #374151;
        white-space: pre-line;
      }
      .mk-detail__desc + .mk-detail__desc { margin-top: 12px; }
      .mk-detail__support { font-size: 20px; color: #4a566b; margin-top: 10px; padding: 0 2px; }
      .mk-actionbar {
        flex: 0 0 auto;
        padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px));
        border-top: 1px solid #edf0f5;
        background: #ffffff;
      }

      /* ---------- 杂志式专题页 ---------- */
      .mk-maghero {
        position: relative;
        aspect-ratio: 1 / 0.72;
        border-radius: 18px; overflow: hidden;
        background-size: cover; background-position: center;
        background-color: #1f2937;
        margin-bottom: 12px;
      }
      .mk-maghero-card { margin-bottom: 14px; }
      .mk-maghero-card .mk-maghero {
        margin-bottom: 0;
        border-radius: 0;
      }
      .mk-maghero-card .mk-magapp {
        border: 0;
        border-top: 1px solid #edf0f5;
        border-radius: 0;
      }
      .mk-maghero__mask {
        position: absolute; left: 0; right: 0; bottom: 0;
        padding: 60px 16px 16px;
        display: flex; flex-direction: column; gap: 4px;
        background: linear-gradient(to bottom, transparent 0%, #ffffff 100%);
      }
      .mk-maghero__label {
        font-size: 20px; line-height: 1.35; color: #4a566b; font-weight: 600;
      }
      .mk-maghero__title {
        font-size: 30px; line-height: 1.3; font-weight: 700; color: #111827;
      }
      .mk-magapp {
        display: flex; align-items: center; gap: 12px;
        padding: 10px 12px; border: 1px solid #edf0f5; border-radius: 14px;
        background: #ffffff; cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .mk-magapp:active { background: #f7f9fc; }
      .mk-magbody { padding: 16px 2px 4px; }
      .mk-magbody p {
        margin: 0 0 14px; font-size: 22px; line-height: 1.85;
        color: #374151; text-align: left;
      }
      .mk-magbody p:last-child { margin-bottom: 0; }
      .mk-magfigure {
        margin-top: 14px;
        aspect-ratio: 16 / 10;
        border-radius: 16px; overflow: hidden;
        background-size: cover; background-position: center;
        background-color: #eef2f7;
        display: flex; align-items: center; justify-content: center;
      }
      .mk-magfigure__inner {
        display: flex; flex-direction: column; align-items: center; gap: 8px;
        padding: 14px; border-radius: 14px; background: #ffffff;
      }
      .mk-magfigure__inner img {
        width: 54px; height: 54px; border-radius: 13px;
        object-fit: cover; display: block;
      }
      .mk-magfigure__inner span { font-size: 20px; font-weight: 600; color: #111827; }
      .mk-magfigure--flat {
        background-image: none !important;
        background-color: #f2f5fa;
        min-height: 120px;
      }
      .mk-magfigure--flat .mk-magfigure__inner {
        background: #ffffff;
        padding: 18px 28px;
      }
      /* 详情/专题页无标题栏，顶部自行让开状态栏 */
      .mk-detail-scroll {
        padding-top: calc(var(--statusbar-h, 0px) + 16px);
      }
    `,

    routes: {
      /* ================= 探索（首页） ================= */
      home: {
        name: 'home',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="mk-page">
              ${headHtml('探索')}
              <div class="mk-scroll">
                <div class="mk-masonry" id="mkExploreContent">
                  <div class="mk-state">加载中...</div>
                </div>
              </div>
              ${tabbarHtml('home')}
            </div>`;
        },

        mount(root, ctx) {
          let disposed = false;
          let cleanup = () => { };
          const appMap = new Map();
          const content = root.querySelector('#mkExploreContent');

          cleanup = bindPage(root, ctx, appMap);

          loadApps().then(apps => {
            if (disposed || !root.isConnected) return;
            syncInstalledDevices(apps);
            apps.forEach(a => appMap.set(a.bundle, a));
            renderExplore(content, appMap);
          }).catch(err => {
            console.error('[market] load failed', err);
            if (content) content.innerHTML = '<div class="mk-empty">未找到应用目录</div>';
          });

          return () => {
            disposed = true;
            cleanup();
          };
        },
      },

      /* ================= 应用 ================= */
      apps: {
        name: 'apps',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="mk-page">
              ${headHtml('应用')}
              <div class="mk-scroll" id="mkAppsContent">
                <div class="mk-state">加载中...</div>
              </div>
              ${tabbarHtml('apps')}
            </div>`;
        },

        mount(root, ctx) {
          let disposed = false;
          let cleanup = () => { };
          const appMap = new Map();
          const content = root.querySelector('#mkAppsContent');

          cleanup = bindPage(root, ctx, appMap);

          loadApps().then(apps => {
            if (disposed || !root.isConnected) return;
            apps.forEach(a => appMap.set(a.bundle, a));
            renderAppsPage(content, appMap);
          }).catch(err => {
            console.error('[market] load failed', err);
            if (content) content.innerHTML = '<div class="mk-empty">未找到应用目录</div>';
          });

          return () => {
            disposed = true;
            cleanup();
          };
        },
      },

      /* ================= 我的 ================= */
      mine: {
        name: 'mine',
        statusBar: { gradient: false },

        render() {
          return `
            <div class="mk-page">
              ${headHtml('我的')}
              <div class="mk-scroll">
                <div id="mkMineContent">
                  <div class="mk-state">加载中...</div>
                </div>
              </div>
              ${tabbarHtml('mine')}
            </div>`;
        },

        mount(root, ctx) {
          let disposed = false;
          let cleanup = () => { };
          const appMap = new Map();
          const content = root.querySelector('#mkMineContent');
          let loaded = false;

          const rerender = () => {
            if (!loaded || !content) return;
            renderMineContent(content, appMap);
          };

          cleanup = bindPage(root, ctx, appMap, {
            onChanged: rerender,
            onRegistryChange: rerender,
          });

          loadApps().then(apps => {
            if (disposed || !root.isConnected) return;
            syncInstalledDevices(apps);
            apps.forEach(a => appMap.set(a.bundle, a));
            loaded = true;
            renderMineContent(content, appMap);
          }).catch(err => {
            console.error('[market] load failed', err);
            if (content) content.innerHTML = '<div class="mk-empty">未找到应用目录</div>';
          });

          return () => {
            disposed = true;
            cleanup();
          };
        },
      },

      /* ================= 分类应用列表（push） ================= */
      category: {
        name: 'category',
        statusBar: { gradient: false },

        render(routeCtx) {
          const category = routeCtx.data?.category;
          const allApps = routeCtx.data?.apps || [];
          if (!category) {
            return `<div class="mk-page">${headHtml('分类')}<div class="mk-scroll"><div class="mk-empty">分类不存在</div></div></div>`;
          }
          const apps = allApps.filter(a => a && a.category === category.id);
          const body = apps.length
            ? `<div class="mk-list-meta">共 ${apps.length} 款应用</div><div class="mk-card mk-allapps">${apps.map(rowHtml).join('')}</div>`
            : '<div class="mk-empty">该分类暂无应用</div>';
          return `
            <div class="mk-page">
              ${headHtml(category.name)}
              <div class="mk-scroll">
                ${body}
              </div>
            </div>`;
        },

        mount(root, ctx) {
          const allApps = ctx.data?.apps || [];
          const appMap = makeAppMap(allApps);
          const app = ctx.data?.app;
          if (app) appMap.set(app.bundle, app);
          return bindPage(root, ctx, appMap);
        },
      },

      /* ================= 应用详情（push，旧版结构，无标题栏） ================= */
      detail: {
        name: 'detail',
        statusBar: { gradient: false },

        render(routeCtx) {
          const app = routeCtx.data?.app;
          if (!app) {
            return `<div class="mk-page"><div class="mk-scroll"><div class="mk-empty">应用不存在</div></div></div>`;
          }
          const allApps = routeCtx.data?.apps || [];
          const appMap = makeAppMap(allApps);
          if (!appMap.has(app.bundle)) appMap.set(app.bundle, app);
          const related = Array.from(appMap.values())
            .filter(a => a.bundle !== app.bundle && a.category === app.category)
            .slice(0, 4);
          const relatedHtml = related.length
            ? `<div class="mk-card mk-allapps">${related.map(rowHtml).join('')}</div>`
            : '';

          return `
            <div class="mk-page">
              <div class="mk-scroll mk-detail-scroll">
                <div class="mk-detail__header">
                  <div class="mk-detail__icon"><img src="${esc(app.icon || '')}" alt=""></div>
                  <div class="mk-detail__info">
                    <div class="mk-detail__name">${esc(app.name || app.bundle)}</div>
                    <div class="mk-detail__meta">${esc(app.description || '官方正版')}</div>
                  </div>
                </div>

                ${app.longdescription ? `<div class="mk-detail__desc">${esc(app.longdescription)}</div>` : ''}

                <div class="mk-detail__desc">支持设备：${esc(deviceText(app))}</div>
                <div class="mk-detail__desc">版本号：${esc(app.version || '1.0.0')}</div>

                ${related.length ? `<div class="mk-section-title">相关应用</div>${relatedHtml}` : ''}
              </div>
              <div class="mk-actionbar">
                ${installBtnHtml(app, 'mk-install--lg')}
              </div>
            </div>`;
        },

        mount(root, ctx) {
          const app = ctx.data?.app;
          const allApps = ctx.data?.apps || [];
          const appMap = makeAppMap(allApps);
          if (app) appMap.set(app.bundle, app);
          return bindPage(root, ctx, appMap);
        },
      },

      /* ================= 杂志式专题页（push，zoom 转场，无标题栏） ================= */
      magazine: {
        name: 'magazine',
        transition: 'zoom',
        statusBar: { gradient: false },

        render(routeCtx) {
          const m = routeCtx.data?.magazine;
          const allApps = routeCtx.data?.apps || [];
          if (!m) {
            return `<div class="mk-page"><div class="mk-scroll"><div class="mk-empty">专题不存在</div></div></div>`;
          }
          const appMap = makeAppMap(allApps);
          const featured = appMap.get(m.featured);
          const related = (m.related || []).map(b => appMap.get(b)).filter(Boolean);
          const relatedHtml = related.length
            ? `<div class="mk-card mk-allapps">${related.map(rowHtml).join('')}</div>`
            : '';
          const bodyHtml = (m.body || []).map(p => `<p>${esc(p)}</p>`).join('');

          const featuredRow = featured ? `
            <div class="mk-magapp" data-open-app data-bundle="${esc(featured.bundle)}">
              <div class="mk-app-row__icon"><img src="${esc(featured.icon || '')}" alt=""></div>
              <div class="mk-app-row__text">
                <div class="mk-app-row__name">${esc(featured.name || featured.bundle)}</div>
                <div class="mk-app-row__desc">${esc(featured.description || '官方正版')}</div>
              </div>
              ${installBtnHtml(featured)}
            </div>` : '';

          return `
            <div class="mk-page">
              <div class="mk-scroll mk-detail-scroll">
                <div class="mk-card mk-maghero-card">
                  <div class="mk-maghero" style="background-image:url('${esc(bannerBg(m))}')">
                    <div class="mk-maghero__mask">
                      <div class="mk-maghero__label">${esc(m.label)}</div>
                      <div class="mk-maghero__title">${esc(m.title)}</div>
                    </div>
                  </div>
                  ${featuredRow}
                </div>
                <div class="mk-magbody">${bodyHtml}</div>
                <div class="mk-magfigure mk-magfigure--flat" style="background-color:${esc(m.flatBg || '#f2f5fa')}">
                  ${featured ? `
                    <div class="mk-magfigure__inner">
                      <img src="${esc(featured.icon || '')}" alt="">
                      <span>${esc(featured.name || featured.bundle)}</span>
                    </div>` : ''}
                </div>
                <div class="mk-section-title">相关应用</div>
                ${relatedHtml}
              </div>
            </div>`;
        },

        mount(root, ctx) {
          const allApps = ctx.data?.apps || [];
          const appMap = makeAppMap(allApps);
          return bindPage(root, ctx, appMap);
        },
      },

      /* ================= 精选应用（和ZhuziGallery一起卡片进入） ================= */
      featured: {
        name: 'featured',
        transition: 'zoom',
        statusBar: { gradient: false },

        render(routeCtx) {
          const picks = Array.isArray(routeCtx.data?.picks) ? routeCtx.data.picks : [];
          const body = picks.length
            ? `<div class="mk-card mk-allapps">${picks.map(rowHtml).join('')}</div>`
            : '<div class="mk-empty">暂无推荐应用</div>';
          return `
            <div class="mk-page">
              ${headHtml(routeCtx.data?.title || '精选应用')}
              <div class="mk-scroll">
                ${body}
              </div>
            </div>`;
        },

        mount(root, ctx) {
          const allApps = ctx.data?.apps || [];
          const appMap = makeAppMap(allApps);
          return bindPage(root, ctx, appMap);
        },
      },
    },
  });
})();
