(() => {
  const BUNDLE = 'com.openzhuzi.themes';

  const SYSTEM_THEMES = () => Array.isArray(window.SYSTEM_THEMES) ? window.SYSTEM_THEMES : [];
  /* 主题市场自行 fetch themes/themes.json —— 不依赖 openzhuzi.js 的新 API，
     这样即使运行时是旧缓存（没整页刷新），主题市场仍能读到最新主题清单。
     用 OpenZhuzi.resolve 按仓库根解析（该 API 一直是旧运行时就有的）。 */
  let storeCache = null;
  async function fetchStoreThemes(force) {
    if (!force && Array.isArray(storeCache) && storeCache.length) return storeCache.slice();
    try {
      const R = window.OpenZhuzi && window.OpenZhuzi.resolve
        ? window.OpenZhuzi.resolve : p => '../' + String(p).replace(/^\.\//, '');
      const url = R('themes/themes.json') + '?t=' + Date.now();
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const raw = await res.json();
      const list = Array.isArray(raw && raw.themes) ? raw.themes : [];
      /* storeimg 相对路径按仓库根解析（data: URL 原样保留） */
      const norm = list.map(t => {
        const c = { ...t };
        if (c.storeimg && !/^(data:|https?:|blob:|#)/i.test(c.storeimg)) {
          c.storeimg = R(c.storeimg);
        }
        return c;
      });
      storeCache = norm;
      return norm.slice();
    } catch (e) {
      console.warn('[themes] fetch 主题清单失败', e);
      return Array.isArray(storeCache) ? storeCache.slice() : [];
    }
  }

  /* 渲染主题卡片并绑定点击（home / more 共用）。
     点击时从最新列表取 theme 详情，保证与 fetch 到的清单一致。 */
  function renderCards(grid, list, ctx) {
    if (!grid) return;
    grid.innerHTML = (list || []).map(t => `
      <div class="theme-card" data-id="${esc(t.id)}">
        <div class="theme-card__thumb">
          <img src="${esc(t.storeimg || '')}" alt="">
        </div>
        <div class="theme-card__name">${esc(t.name)}</div>
      </div>
    `).join('');
    grid.querySelectorAll('.theme-card').forEach(el => {
      el.addEventListener('click', () => {
        const theme = (list || []).find(t => t.id === el.dataset.id);
        if (!theme) return;
        const thumb = el.querySelector('.theme-card__thumb');
        const rect = (thumb || el).getBoundingClientRect();
        ctx.push('detail', { theme }, {
          transition: 'zoom',
          origin: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
        });
      });
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
  }

  async function getDownloaded() {
    try {
      const db = AppStorage.for(BUNDLE);
      const list = await db.get('downloaded_themes', []);
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  }
  async function setDownloaded(list) {
    const db = AppStorage.for(BUNDLE);
    await db.set('downloaded_themes', list);
  }
  async function isDownloaded(id) {
    const list = await getDownloaded();
    return list.some(t => t.id === id);
  }

  ZhuziApps.register({
    bundlename: BUNDLE,
    name: '主题',
    icon: '../assets/themes.svg',
    initialRoute: 'home',
    version: '1.0.2',

    styles: `
      .theme-page {
        position: absolute;
        inset: 0;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        padding: calc(var(--wj-pad) + var(--statusbar-h)) 22px 34px;
        background: var(--wj-bg);
        display: flex;
        flex-direction: column;
        gap: 22px;
      }
      .theme-title { font-size: var(--wj-fs-3xl); font-weight: 700; color: var(--wj-text); margin: 3px 0 6px; }

      .theme-section { display: flex; flex-direction: column; gap: 14px; }
      .theme-section__head { display: flex; align-items: center; justify-content: space-between; }
      .theme-section__title { font-size: var(--wj-fs-xl); font-weight: 600; color: var(--wj-text); }
      .theme-section__more {
        font-size: var(--wj-fs-lg); color: var(--wj-text-dim); cursor: pointer;
        padding: 6px 11px; border-radius: 11px;
        -webkit-tap-highlight-color: transparent; transition: background .15s;
      }
      .theme-section__more:active { background: rgba(0,0,0,.06); }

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
      .theme-card__thumb img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
      .theme-card__name {
        font-size: var(--wj-fs-xs); color: var(--wj-text); text-align: center;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .theme-end { text-align: center; font-size: var(--wj-fs-xs); color: var(--wj-text-dim); padding: 8px 0 3px; }

      .theme-mine-entry {
        display: flex; align-items: center; justify-content: space-between;
        padding: 20px 22px; border-radius: 20px; background: var(--wj-bg-alt);
        color: var(--wj-text); font-size: var(--wj-fs-lg); font-weight: 500;
        cursor: pointer; -webkit-tap-highlight-color: transparent;
      }
      .theme-mine-entry:active { transform: scale(.99); }
      .theme-mine-entry__arrow { color: var(--wj-text-dim); font-size: var(--wj-fs-xl); }

      /* 详情 */
      .theme-detail { position: absolute; inset: 0; display: flex; flex-direction: column; background: var(--wj-bg); }
      .theme-detail__scroll {
        flex: 1 1 auto; min-height: 0; overflow-y: auto;
        -webkit-overflow-scrolling: touch; overscroll-behavior: contain;
        padding-top: var(--statusbar-h); padding-bottom: 22px;
      }
      .theme-detail__name {
        font-size: var(--wj-fs-3xl); font-weight: 700; color: var(--wj-text);
        padding: 31px 28px 11px; letter-spacing: .3px;
      }
      .theme-detail__hero {
        margin: 11px 28px 0; border-radius: 22px; overflow: hidden;
        background: var(--wj-bg-alt); box-shadow: 0 6px 28px rgba(0,0,0,.1);
      }
      .theme-detail__hero img { width: 100%; display: block; pointer-events: none; }
      .theme-detail__desc {
        padding: 22px 28px 0; font-size: var(--wj-fs-md); line-height: 1.65;
        color: var(--wj-text-muted); white-space: pre-line;
      }
      .theme-detail__footer {
        flex: 0 0 auto; padding: 17px 28px calc(17px + env(safe-area-inset-bottom, 0px));
        border-top: .5px solid var(--wj-border); background: var(--wj-bg);
      }
      .theme-btn {
        position: relative; display: block; width: 100%; height: 67px;
        padding: 0; border: 0; border-radius: 1399px;
        background: #3a6ff0; color: #fff;
        font: inherit; font-size: var(--wj-fs-lg); font-weight: 600;
        cursor: pointer; overflow: hidden; -webkit-tap-highlight-color: transparent;
        transition: transform .1s, background .2s;
      }
      .theme-btn:active:not(:disabled) { transform: scale(.98); }
      .theme-btn:disabled { background: var(--wj-bg-alt); color: var(--wj-text-muted); }
      .theme-btn.is-progress, .theme-btn.is-progress:disabled { background: #3a6ff0; color: #fff; }
      .theme-btn__fill {
        position: absolute; left: 0; top: 0; bottom: 0; width: 0%;
        background: rgba(255,255,255,.28); pointer-events: none;
        transition: width .08s linear;
      }
      .theme-btn__label {
        position: relative; z-index: 1; height: 100%;
        display: flex; align-items: center; justify-content: center; letter-spacing: .3px;
      }
    `,

    routes: {
      home: {
        name: 'home',
        render() {
          return `
            <div class="theme-page">
              <div class="theme-title">主题</div>

              <div class="theme-section">
                <div class="theme-section__head">
                  <div class="theme-section__title">推荐</div>
                  <div class="theme-section__more" data-more="1">更多 ›</div>
                </div>
                <div class="theme-grid" id="homeThemeGrid"></div>
              </div>

              <div class="theme-mine-entry" data-mine="1">
                <span>我的主题</span>
                <span class="theme-mine-entry__arrow">›</span>
              </div>
            </div>
          `;
        },
        async mount(root, ctx) {
          root.querySelector('[data-more]')?.addEventListener('click', () => ctx.push('more'));
          root.querySelector('[data-mine]')?.addEventListener('click', () => {
            /* 拉起设置 → 主题页面 */
            try {
              window.ZhuziAppLauncher?.open('com.openzhuzi.settings', { route: 'themes' });
            } catch (e) { console.error(e); }
          });

          /* 主题市场自行 fetch 列表（不刷新页面） */
          const grid = root.querySelector('#homeThemeGrid');
          const list = await fetchStoreThemes(true);
          if (!grid || !grid.isConnected) return;
          renderCards(grid, list.slice(0, 3), ctx);
        },
      },

      more: {
        name: 'more',
        render() {
          return `
            <div class="theme-page">
              <div class="theme-title">推荐</div>
              <div class="theme-grid" id="moreThemeGrid"></div>
              <div class="theme-end">没有更多了</div>
            </div>
          `;
        },
        async mount(root, ctx) {
          /* 主题市场自行 fetch 列表（不刷新页面） */
          const grid = root.querySelector('#moreThemeGrid');
          const list = await fetchStoreThemes(true);
          if (!grid || !grid.isConnected) return;
          renderCards(grid, list, ctx);
        },
      },

      detail: {
        name: 'detail',
        transition: 'zoom',
        render(routeCtx) {
          const theme = routeCtx.data?.theme;
          if (!theme) return `<div class="theme-page"><div class="theme-end">主题不存在</div></div>`;

          return `
            <div class="theme-detail">
              <div class="theme-detail__scroll">
                <div class="theme-detail__name">${esc(theme.name)}</div>
                <div class="theme-detail__hero">
                  <img src="${esc(theme.storeimg || '')}" alt="">
                </div>
                ${theme.longdescription
                  ? `<div class="theme-detail__desc">${esc(theme.longdescription)}</div>`
                  : ''}
              </div>
              <div class="theme-detail__footer">
                <button class="theme-btn" id="themeActionBtn" type="button">
                  <span class="theme-btn__fill" id="themeActionFill"></span>
                  <span class="theme-btn__label" id="themeActionLabel">下载</span>
                </button>
              </div>
            </div>
          `;
        },
        mount(root, ctx) {
          const theme = ctx.data?.theme;
          if (!theme) return;

          const btn = root.querySelector('#themeActionBtn');
          const fill = root.querySelector('#themeActionFill');
          const label = root.querySelector('#themeActionLabel');
          if (!btn || !fill || !label) return;

          let busy = false;

          async function refresh() {
            if (busy) return;
            const dl = await isDownloaded(theme.id);
            const active = ZhuziTheme.current === theme.id;
            if (active) { label.textContent = '使用中'; btn.disabled = true; btn.classList.remove('is-progress'); fill.style.width = '0%'; }
            else if (dl) { label.textContent = '应用'; btn.disabled = false; btn.classList.remove('is-progress'); fill.style.width = '0%'; }
            else { label.textContent = '下载'; btn.disabled = false; btn.classList.remove('is-progress'); fill.style.width = '0%'; }
          }
          refresh();

          const runDownload = () => new Promise(resolve => {
            const DURATION = 600;
            const START = performance.now();
            const tick = () => {
              const p = Math.min(1, (performance.now() - START) / DURATION);
              fill.style.width = (p * 100).toFixed(1) + '%';
              label.textContent = `下载中...`;
              if (p < 1) requestAnimationFrame(tick);
              else resolve();
            };
            requestAnimationFrame(tick);
          });

          btn.addEventListener('click', async () => {
            if (busy || btn.disabled) return;

            const dl = await isDownloaded(theme.id);

            if (!dl) {
              busy = true;
              btn.disabled = true;
              btn.classList.add('is-progress');
              fill.style.width = '0%';
              label.textContent = '下载中 0%';
              try {
                await runDownload();
                const list = await getDownloaded();
                if (!list.some(t => t.id === theme.id)) {
                  list.push({
                    id: theme.id, name: theme.name, author: theme.author,
                    version: theme.version, description: theme.description,
                    longdescription: theme.longdescription,
                    src: theme.src, storeimg: theme.storeimg,
                    /* 保留主题的颜色配置：auto-color 仅 auto 模式生效 */
                    ...(theme['auto-color'] ? { 'auto-color': theme['auto-color'] } : {}),
                    installedAt: Date.now(),
                  });
                  await setDownloaded(list);
                }
                /* 通知“设置-主题”页刷新“我的主题”（返回设置时列表才不会是旧的） */
                try { document.dispatchEvent(new CustomEvent('wj:themes-changed', { detail: { id: theme.id, action: 'download' } })); } catch (e) { }
                await ZhuziTheme.load(theme.id);
                busy = false;
                refresh();
                if (navigator.vibrate) { try { navigator.vibrate(10); } catch {} }
              } catch (e) {
                console.error('[themes] 下载失败', e);
                busy = false;
                btn.classList.remove('is-progress');
                label.textContent = '下载失败';
                fill.style.width = '0%';
                setTimeout(refresh, 1200);
              }
              return;
            }

            try {
              await ZhuziTheme.load(theme.id);
              if (navigator.vibrate) { try { navigator.vibrate(10); } catch {} }
              refresh();
            } catch (e) { console.error('[theme] 应用失败', e); }
          });
        },
      },
    },
  });
})();