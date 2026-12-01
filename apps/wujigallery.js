WujiApps.register({
  bundlename: 'com.wujios.wujigallery',
  name: '应用市场',
  icon: './assets/wujigallery.svg',
  initialRoute: 'home',
  version: '1.0.6',
  styles: `
    .market-page {
      position: absolute;
      inset: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      padding: 25px 22px 39px;
      padding-top: calc(25px + var(--statusbar-h));
      background: var(--wj-bg);
    }

    .market-list {
      --gap: 14px;
      --cols: 3;

      display: grid;
      grid-template-columns:
        repeat(auto-fill,
          minmax(
            max(220px, calc((100% - (var(--cols) - 1) * var(--gap)) / var(--cols))),
            1fr
          )
        );
      gap: var(--gap);
      align-content: start;
    }

    .market-row {
      display: flex;
      align-items: center;
      gap: 17px;
      min-width: 0;
      padding: 10px 12px;
      border-radius: 20px;
      background: var(--wj-bg-alt);
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      transition: background .15s, transform .08s;
    }
    .market-row:active {
      background: #dae2f0;
      transform: scale(.99);
    }
    .market-row.is-na {
      opacity: .62;
    }

    .market-row__icon {
      width: 64px;
      height: 64px;
      flex: 0 0 64px;
      border-radius: 14px;
      overflow: hidden;
      background: var(--wj-bg-alt);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .market-row__icon img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .market-row__name {
      flex: 1 1 auto;
      font-size: var(--wj-fs-sm);
      color: var(--wj-text);
      font-weight: 500;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .market-row__badge--update {
      flex: 0 0 auto;
      font-size: var(--wj-fs-xs);
      font-weight: 600;
      letter-spacing: .3px;
      padding: 4px 13px;
      border-radius: 1399px;
      background: var(--wj-primary);
      color: #fff;
      white-space: nowrap;
      box-shadow: 0 3px 11px rgba(58, 111, 240, .35);
    }

    .market-row__badge--na {
      flex: 0 0 auto;
      font-size: var(--wj-fs-xs);
      font-weight: 500;
      letter-spacing: .3px;
      padding: 4px 13px;
      border-radius: 1399px;
      background: rgba(0, 0, 0, .06);
      color: var(--wj-text-muted);
      white-space: nowrap;
    }

    .market-empty,
    .market-end {
      text-align: center;
      font-size: var(--wj-fs-xs);
      color: var(--wj-text-dim);
      padding: 31px 0 6px;
      letter-spacing: .5px;
    }

    /* ---------------- 详情页 ---------------- */
    .market-detail {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      background: var(--wj-bg);
    }

    .market-detail__scroll {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      overscroll-behavior: contain;
      padding-top: var(--statusbar-h);
      padding-bottom: 17px;
    }

    .market-detail__header {
      display: flex;
      align-items: center;
      gap: 20px;
      padding: 28px 25px 14px;
    }

    .market-detail__icon {
      width: 90px;
      height: 90px;
      flex: 0 0 90px;
      border-radius: 20px;
      overflow: hidden;
      background: var(--wj-bg-alt);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .market-detail__icon img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .market-detail__name {
      font-size: var(--wj-fs-3xl);
      font-weight: 600;
      color: var(--wj-text);
      letter-spacing: .3px;
    }
    .market-detail__meta {
      font-size: var(--wj-fs-xs);
      color: var(--wj-text-dim);
      margin-top: 6px;
    }

    .market-detail__hero {
      margin: 22px 25px 0;
      border-radius: 20px;
      overflow: hidden;
      background: var(--wj-bg-alt);
    }
    .market-detail__hero img {
      width: 100%;
      display: block;
    }

    .market-detail__desc {
      padding: 22px 25px 0;
      font-size: var(--wj-fs-sm);
      color: var(--wj-text-muted);
      line-height: 1.6;
      white-space: pre-line;
    }

    .market-detail__footer {
      flex: 0 0 auto;
      padding: 17px 25px calc(17px + env(safe-area-inset-bottom, 0px));
      border-top: .5px solid var(--wj-border);
      background: var(--wj-bg);
    }

    .market-btn {
      position: relative;
      display: block;
      width: 100%;
      height: 67px;
      padding: 0;
      border: 0;
      border-radius: 1399px;
      background: var(--wj-primary);
      color: #fff;
      font: inherit;
      font-size: var(--wj-fs-lg);
      font-weight: 600;
      cursor: pointer;
      overflow: hidden;
      transition: transform .1s, background .2s, color .2s;
      -webkit-tap-highlight-color: transparent;
    }
    .market-btn:active:not(:disabled) { transform: scale(.98); }
    .market-btn:disabled {
      background: var(--wj-bg-alt);
      color: var(--wj-text-muted);
      cursor: default;
    }

    .market-btn.is-progress,
    .market-btn.is-progress:disabled {
      background: var(--wj-primary);
      color: #fff;
      cursor: default;
    }

    .market-btn__fill {
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 0%;
      background: rgba(255, 255, 255, .28);
      pointer-events: none;
      transition: width .08s linear;
    }

    .market-btn__label {
      position: relative;
      z-index: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      letter-spacing: .3px;
    }

    .market-splash {
      position: absolute;
      inset: 0;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      background: #fff;
      overflow: hidden;
      -webkit-tap-highlight-color: transparent;
    }
    .market-splash.is-leaving {
      animation: marketSplashOut .24s ease both;
      pointer-events: none;
    }

    .market-splash__skip {
      position: absolute;
      top: calc(14px + var(--statusbar-h));
      right: 16px;
      z-index: 2;
      padding: 8px 20px;
      border: 0;
      border-radius: 999px;
      background: rgba(0, 0, 0, .06);
      color: var(--wj-text);
      font: inherit;
      font-size: var(--wj-fs-md);
      letter-spacing: .3px;
      cursor: pointer;
    }
    .market-splash__skip:active { background: rgba(0, 0, 0, .14); }

    .market-splash__hero {
      position: relative;
      flex: 1 1 auto;
      min-height: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: calc(50px + var(--statusbar-h)) 24px 24px;
      background: #fff;
      cursor: pointer;
    }
    .market-splash__ad {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }

    /* 底部品牌区：白色，与图片区用分割线分开 */
    .market-splash__bottom {
      flex: 0 0 auto;
      background: #fff;
      border-top: .5px solid var(--wj-border);
      padding: 12px 14px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .market-splash__brand {
      display: flex;
      align-items: center;
      gap: 12px;
      min-width: 0;
    }
    .market-splash__brand-icon {
      width: 50px;
      height: 50px;
      flex: 0 0 50px;
      border-radius: 11px;
      overflow: hidden;
      background: var(--wj-bg-alt);
    }
    .market-splash__brand-icon img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .market-splash__brand-text {
      min-width: 0;
    }
    .market-splash__brand-name {
      font-size: 22px;
      font-weight: 700;
      color: var(--wj-text);
      letter-spacing: .3px;
    }
    .market-splash__brand-sub {
      font-size: 20px;
      color: var(--wj-text);
    }
    .market-splash__slogan {
      font-size: 28px;
      color: var(--wj-text);
      white-space: nowrap;
    }

    @keyframes marketSplashOut { from { opacity: 1; } to { opacity: 0; } }
  `,

  routes: {
    home: {
      name: 'home',

      render() {
        return `
          <div class="market-page">
            <h2 class="wj-title">应用市场</h2>
            <div id="marketList" class="market-empty">加载中...</div>
          </div>
        `;
      },

      mount(root, ctx) {
        const listEl = root.querySelector('#marketList');

        const deviceLabel = list => {
          const D = window.WujiDevices;
          const d = D?.normalizeDevices
            ? D.normalizeDevices({ devices: list })
            : list;
          if (!Array.isArray(d) || !d.length) return '';
          return d.map(x => D ? D.label(x) : x).join('/');
        };

        const syncInstalledDevices = (marketApps) => {
          const list = Store.get('installedApps', []);
          if (!Array.isArray(list) || !list.length) return 0;

          const byBundle = new Map(marketApps.map(a => [a.bundle, a]));
          const pick = o => window.WujiDevices?.normalizeDevices?.(o)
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
              if (WujiApps.deviceAllowed(rec)) continue;
              if (WujiApps.isInstalled(rec.bundle)) {
                try { WujiApps.unregister(rec.bundle); } catch { }
              }
            }
          }
          return changed;
        };
        const getAppState = (app) => {
          const platformApplicable = WujiApps.deviceAllowed(app);

          const rec = WujiAppInstaller.get(app.bundle);
          const recordApplicable = rec
            ? WujiApps.deviceAllowed(rec)
            : platformApplicable;

          const inRegistry =
            WujiApps.has(app.bundle) && WujiApps.isInstalled(app.bundle);

          const norm = v => String(v == null ? '' : v).trim();
          const localVersion = norm(
            (rec && rec.version) ||
            (inRegistry && WujiApps.get(app.bundle)?.version) ||
            ''
          );
          const marketVersion = norm(app.version);

          let hasUpdate = false;
          if (rec && localVersion && marketVersion) {
            try {
              hasUpdate = WujiAppInstaller.cmpVer(localVersion, marketVersion) < 0;
            } catch {
              hasUpdate = localVersion !== marketVersion;
            }
          }

          return {
            installed: !!rec || inRegistry,
            hasUpdate,
            localVersion,
            platformApplicable,
            recordApplicable,
          };
        };

        const renderList = (apps) => {
          if (!apps || !apps.length) {
            listEl.className = 'market-empty';
            listEl.innerHTML = '没有更多了';
            return;
          }

          const withState = apps.map(app => ({ app, state: getAppState(app) }));

          withState.sort((a, b) => {
            const rank = s => s.hasUpdate ? 0 : 1;
            return rank(a.state) - rank(b.state);
          });

          listEl.className = '';
          listEl.innerHTML = `
            <div class="market-list">
              ${withState.map(({ app, state }) => {
            let badge = '';
            if (!state.platformApplicable) {
              badge = `<span class="market-row__badge--na">仅${deviceLabel(app.devices || app.platforms)}</span>`;
            } else if (state.hasUpdate) {
              badge = '<span class="market-row__badge--update">更新</span>';
            }

            return `
                <div class="market-row ${state.platformApplicable ? '' : 'is-na'}"
                     data-bundle="${escapeHtml(app.bundle)}">
                  <div class="market-row__icon">
                    <img src="${escapeHtml(app.icon || '')}" alt="">
                  </div>
                  <div class="market-row__name">${escapeHtml(app.name || app.bundle)}</div>
                  ${badge}
                </div>
              `;
          }).join('')}
            </div>
            <div class="market-end">没有更多了</div>
          `;

          listEl.querySelectorAll('.market-row').forEach(row => {
            row.addEventListener('click', () => {
              const bundle = row.dataset.bundle;
              const app = apps.find(a => a.bundle === bundle);
              if (!app) return;
              ctx.push('detail', { app });
            });
          });
        };

        let apps = [];
        let disposed = false;
        let splashEl = null;
        let splashDismissed = false;

        const dismissSplash = () => {
          if (!splashEl || splashDismissed) return;
          splashDismissed = true;
          const el = splashEl;
          splashEl = null;
          el.classList.add('is-leaving');
          setTimeout(() => el.remove(), 240);
        };

        const showSplash = () => {
          if (splashEl || splashDismissed || !root.isConnected) return;

          const el = document.createElement('div');
          el.className = 'market-splash';
          el.innerHTML = `
    <button class="market-splash__skip" type="button">跳过</button>
    <div class="market-splash__hero">
      <img class="market-splash__ad"
           src="./assets/com.wujios.wujigallery/ad.webp" alt="">
    </div>
    <div class="market-splash__bottom">
      <div class="market-splash__brand">
        <div class="market-splash__brand-icon">
          <img src="./assets/wujigallery.svg" alt="">
        </div>
        <div class="market-splash__brand-text">
          <div class="market-splash__brand-name">应用市场</div>
          <div class="market-splash__brand-sub">WujiGallery</div>
        </div>
      </div>
      <div class="market-splash__slogan">发现好应用</div>
    </div>
  `;

          el.querySelector('.market-splash__skip').addEventListener('click', (e) => {
            e.stopPropagation();
            dismissSplash();
          });

          el.querySelector('.market-splash__hero').addEventListener('click', () => {
            dismissSplash();
          });

          root.appendChild(el);
          splashEl = el;
        };

        async function loadApps() {
          listEl.className = 'market-empty';
          listEl.textContent = '加载中...';

          try {
            const res = await fetch(`store/apps.json?t=${Date.now()}`, {
              cache: 'no-store',
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const raw = await res.json();
            apps = Array.isArray(raw)
              ? raw
              : (raw && Array.isArray(raw.apps) ? raw.apps : []);
          } catch (e) {
            console.warn('[market] load failed', e);
            apps = [];
          }

          if (disposed || !root.isConnected) return;

          if (!apps.length) {
            listEl.className = 'market-empty';
            listEl.textContent = '未找到应用目录';
            return;
          }

          const fixed = syncInstalledDevices(apps);
          if (fixed) {
            console.log(`[market] 已回填 ${fixed} 条安装记录的 devices`);
          }
          renderList(apps);
        }
        if(WujiDevices.currentDevice() === 'iwuji') {
          showSplash();
        }
        loadApps();

        const off = WujiApps.on(evt => {
          if (evt.type !== 'registered' && evt.type !== 'unregistered') return;
          if (!root.isConnected) {
            off();
            return;
          }
          if (!apps.length) return;
          renderList(apps);
        });

        return () => {
          disposed = true;
          off();
          if (splashEl) {
            splashEl.remove();
            splashEl = null;
          }
        };
      },
    },

    detail: {
      name: 'detail',

      render(routeCtx) {
        const app = routeCtx.data?.app;
        if (!app) {
          return `<div class="market-page"><div class="market-empty">应用不存在</div></div>`;
        }

        const D = window.WujiDevices;
        const deviceIds = D?.normalizeDevices?.(app)
          || (Array.isArray(app.devices) && app.devices.length ? app.devices : null);
        const deviceNames = deviceIds
          ? deviceIds.map(d => D ? D.label(d) : d)
          : ['iWuji', '电脑'];
        const supportText = deviceNames.join('，');

        return `
          <div class="market-detail">
            <div class="market-detail__scroll">
              <div class="market-detail__header">
                <div class="market-detail__icon">
                  <img src="${escapeHtml(app.icon || '')}" alt="">
                </div>
                <div style="min-width:0">
                  <div class="market-detail__name">${escapeHtml(app.name || app.bundle)}</div>
                  <div class="market-detail__meta">
                    ${app.description ? escapeHtml(app.description) : ''}
                  </div>
                </div>
              </div>

              ${app.image ? `
                <div class="market-detail__hero">
                  <img src="${escapeHtml(app.image)}" alt="">
                </div>
              ` : ''}

              ${app.longdescription ? `
                <div class="market-detail__desc">${escapeHtml(app.longdescription)}</div>
              ` : ''}

              <div class="market-detail__desc">支持设备：${escapeHtml(supportText)}</div>
            </div>

            <div class="market-detail__footer">
              <button class="market-btn" id="marketActionBtn" type="button">
                <span class="market-btn__fill" id="marketActionFill"></span>
                <span class="market-btn__label" id="marketActionLabel">安装</span>
              </button>
            </div>
          </div>
        `;
      },

      mount(root, ctx) {
        const app = ctx.data?.app;
        if (!app) return;

        const btn = root.querySelector('#marketActionBtn');
        const fill = root.querySelector('#marketActionFill');
        const label = root.querySelector('#marketActionLabel');
        if (!btn || !fill || !label) return;

        let busy = false;

        const deviceLabel = list => {
          const D = window.WujiDevices;
          const d = D?.normalizeDevices
            ? D.normalizeDevices({ devices: list })
            : list;
          if (!Array.isArray(d) || !d.length) return '';
          return d.map(x => D ? D.label(x) : x).join('/');
        };

        const refreshBtn = () => {
          if (busy) return;
          if (!WujiApps.deviceAllowed(app)) {
            label.textContent = `不适用于本设备（仅${deviceLabel(app.devices || app.platforms)}）`;
            btn.disabled = true;
            btn.classList.remove('is-progress');
            fill.style.width = '0%';
            return;
          }

          const rec = WujiAppInstaller.get(app.bundle);
          const inRegistry =
            WujiApps.has(app.bundle) && WujiApps.isInstalled(app.bundle);
          const registeredApp = WujiApps.get(app.bundle);

          const normalize = v => String(v == null ? '' : v).trim();

          const currentVersion = normalize(
            (rec && rec.version) ||
            (registeredApp && registeredApp.version) ||
            ''
          );
          const targetVersion = normalize(app.version);

          if (!rec && !inRegistry) {
            label.textContent = '安装';
            btn.disabled = false;
            btn.classList.remove('is-progress');
            fill.style.width = '0%';
            return;
          }

          if (rec && !WujiApps.deviceAllowed(rec)) {
            label.textContent = `已安装在其它设备（仅${deviceLabel(rec.devices || rec.platforms)}）`;
            btn.disabled = true;
            btn.classList.remove('is-progress');
            fill.style.width = '0%';
            return;
          }

          let cmp = 0;
          if (currentVersion && targetVersion) {
            try {
              cmp = WujiAppInstaller.cmpVer(currentVersion, targetVersion);
            } catch {
              cmp = currentVersion === targetVersion ? 0 : -1;
            }
          }

          if (cmp >= 0) {
            label.textContent = '已安装';
            btn.disabled = true;
            btn.classList.remove('is-progress');
            fill.style.width = '0%';
            return;
          }

          label.textContent = '更新';
          btn.disabled = false;
          btn.classList.remove('is-progress');
          fill.style.width = '0%';
        };

        refreshBtn();

        const runDownloadProgress = () => {
          const DURATION = 1500;
          const START = performance.now();

          return new Promise(resolve => {
            const tick = () => {
              const now = performance.now();
              const p = Math.min(1, (now - START) / DURATION);
              fill.style.width = (p * 100).toFixed(1) + '%';
              label.textContent = `下载中...`;

              if (p < 1) requestAnimationFrame(tick);
              else resolve();
            };
            requestAnimationFrame(tick);
          });
        };

        const sleep = ms => new Promise(r => setTimeout(r, ms));

        btn.addEventListener('click', async () => {
          if (busy || btn.disabled) return;
          if (!WujiApps.deviceAllowed(app)) return;

          busy = true;
          btn.disabled = true;
          btn.classList.add('is-progress');
          fill.style.width = '0%';
          label.textContent = '下载中 0%';

          try {
            await runDownloadProgress();

            fill.style.width = '100%';
            label.textContent = '安装中...';

            await Promise.all([
              WujiAppInstaller.install({
                bundle: app.bundle,
                name: app.name,
                icon: app.icon,
                version: app.version,
                author: app.author,
                description: app.description,
                src: app.src,
                devices: window.WujiDevices?.normalizeDevices?.(app)
                  || (Array.isArray(app.devices) && app.devices.length
                    ? app.devices.slice() : undefined),
                fileTypes: Array.isArray(app.fileTypes) && app.fileTypes.length
                  ? app.fileTypes.slice() : undefined,
              }),
              sleep(1000),
            ]);

            busy = false;
            refreshBtn();
          } catch (err) {
            console.error('[market] 安装失败', err);
            busy = false;
            btn.classList.remove('is-progress');
            label.textContent = '安装失败';
            fill.style.width = '0%';
            setTimeout(() => { refreshBtn(); }, 1200);
          }
        });
      },
    },
  },
});