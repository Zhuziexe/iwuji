/* =========================================================
   openzhuzi.js —— OpenZhuzi 共享运行时（单文件）

   一个文件提供整个 window.OpenZhuzi：
     · config       —— 由 OS 设定（设备名/类型/型号/内存/OS 名），应用从这里取值
     · capabilities —— 宿主能力声明，用能力判断取代 platform === 'pc'
     · host         —— 宿主注入的回调（openApp/closeApp/mountApp/...）
     · Apps / Navigation / Loader / Installer / FS / Dialog / Toast / ...
                    —— 原各共享模块，统一挂到 OpenZhuzi 命名空间

   设计要点：
     1. 共享代码不写死平台名，只读 capabilities / config；
     2. 共享代码不直接 document.getElementById('os')，DOM 根由宿主注册；
     3. 已统一使用 window.ZhuziXxx 命名空间；不保留旧 WujiXxx 别名（旧名已全部改名）。
   ========================================================= */
(() => {
  'use strict';

  const OZ = window.OpenZhuzi = window.OpenZhuzi || {};
  OZ.version = '2.0.121';

  /* =========================================================
     config —— 由 OS 设定，应用只读
       devicename    设备名（如 “我的 iWuji”）
       devicetype    设备类型（phone / pc / tablet）
       devicemodel   设备型号（iWuji / iWuji Neo / 电脑）
       deviceram     内存（GB）
       deviceosname  运行的系统（wujios / zhuzios）
     ========================================================= */
  const CONFIG_DEFAULT = {
    devicename: 'WujiOS',
    devicetype: 'phone',
    devicemodel: 'iWuji',
    deviceram: 4,
    deviceosname: 'wujios',
  };

  const config = OZ.config = Object.assign({}, CONFIG_DEFAULT);

  /* 由 OS 在启动时调用；返回合并后的 config */
  OZ.setConfig = function (patch) {
    if (!patch || typeof patch !== 'object') return config;
    for (const k of Object.keys(CONFIG_DEFAULT)) {
      if (patch[k] !== undefined && patch[k] !== null) config[k] = patch[k];
    }
    if (patch.basePath !== undefined) config.basePath = patch.basePath;
    return config;
  };
  OZ.getConfig = () => config;

  /* =========================================================
     capabilities —— 宿主能力，取代 platform === 'pc'
       touch        触屏优先交互（长按菜单、滑动返回）
       multitask    后台驻留 + OOM 回收
       backGesture  边缘侧滑返回
       ime          自绘输入法
       statusBar    状态栏 / dataset.statusbar
       windowed     窗口化（可拖拽缩放）
       widescreen   宽屏布局（视频/图片按 16:9 呈现）
       doubleClick  鼠标双击打开
       splash       应用市场开屏动画
     ========================================================= */
  const CAP_DEFAULT = {
    touch: true,
    multitask: true,
    backGesture: true,
    ime: true,
    statusBar: true,
    windowed: false,
    widescreen: false,
    doubleClick: false,
    splash: true,
  };

  const capabilities = OZ.capabilities = Object.assign({}, CAP_DEFAULT);

  OZ.setCapabilities = function (patch) {
    if (!patch || typeof patch !== 'object') return capabilities;
    for (const k of Object.keys(patch)) capabilities[k] = !!patch[k];
    return capabilities;
  };
  /* 能力查询：未声明的一律 false，避免拼错能力名时静默为 true */
  OZ.can = (name) => !!capabilities[name];

  /* =========================================================
     host —— 宿主（各 OS 外壳）注入的回调
       共享代码永远不直接操作 OS 的 DOM，只调用这里注册的实现。
     ========================================================= */
  const host = OZ.host = {
    osEl: null,
    mountRoot: null,
    openApp: null,
    closeApp: null,
    currentBundle: null,
    mountApp: null,
    notify: null,
    on: null,
  };

  OZ.registerHost = function (impl) {
    if (!impl || typeof impl !== 'object') return host;
    for (const k of Object.keys(impl)) {
      if (impl[k] !== undefined) host[k] = impl[k];
    }
    return host;
  };

  /* 取宿主 DOM 根：优先注册的 osEl，其次 #os，最后 body（共享模块不再写死） */
  OZ.osRoot = function () {
    if (host.osEl) return host.osEl;
    if (typeof document !== 'undefined') {
      return document.getElementById('os') || document.body || null;
    }
    return null;
  };

  /* =========================================================
     路径解析
     OS 页面可能不在仓库根目录（如 iwuji/wujios.html、zhuzios/index.html），
     而应用清单 / 图标一律以「仓库根」为基准书写。resolve() 负责加上 basePath。
     idempotent：已带 ../ 或协议头的路径原样返回，重复调用安全。
     ========================================================= */
  OZ.basePath = '../';

  OZ.resolve = function (p) {
    if (!p) return p;
    const s = String(p);
    if (/^(https?:|data:|blob:|idb:|\/\/)/.test(s)) return s;
    const stripped = s.replace(/^\.\//, '');
    if (stripped.startsWith('../')) return stripped;
    return OZ.basePath + stripped;
  };

  /* 调用宿主回调；未注册时安全返回 undefined */
  OZ.callHost = function (name, ...args) {
    const fn = host[name];
    if (typeof fn !== 'function') return undefined;
    try { return fn(...args); } catch (e) { console.error('[OpenZhuzi] host.' + name, e); }
    return undefined;
  };
})();

/* ===== merged: navigation.js ===== */
window.ZhuziNavigation = class ZhuziNavigation {
  constructor({ host, routes, onChange } = {}) {
    this.host = host;
    this.routes = routes || {};
    this._listeners = new Set();
    if (typeof onChange === 'function') this._listeners.add(onChange);
    this.stack = [];
    this._dragActive = false;

    /* ★ OpenZhuzi.Navigation：宿主与每个路由页自动建立独立层叠上下文，
       应用内再大的 z-index 也不会溢出到 OS 外壳（状态栏/面板/弹窗）。 */
    this._zTop = 0;
    if (this.host && this.host.style) {
      this.host.style.isolation = 'isolate';
      if (!this.host.style.position) this.host.style.position = 'relative';
    }
  }

  get depth() { return this.stack.length; }
  get current() { return this.stack[this.stack.length - 1] || null; }

  /* ★ 应用不再动态设置是否允许返回手势；侧滑返回不与中间横滑冲突。
     仅通过全局 disablebackgesture（3D 游戏类）在宿主侧整体关闭。
     页面级 dataset.blockBackGesture 仅用于控制输入法/浮层，不拦截侧滑。 */
  isGestureBlocked() { return false; }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  /** 公开：恢复前台/切 view 后，按当前 route 重新同步状态栏声明 */
  syncStatusBar() { this._syncStatusBar(); }

  _emitChange() {
    this._syncStatusBar();
    this._listeners.forEach(fn => {
      try { fn(); } catch (e) { console.error('[ZhuziNavigation]', e); }
    });
  }

  /* 依据当前 route 的 statusBar 声明同步状态栏外观。
     声明格式（route 上）：
       statusBar: {
         immersive: true,          // 沉浸：隐藏状态栏（游戏类等）
         color: 'dark' | 'light',  // 黑字 / 白字，默认 'dark'
         gradient: true | false    // 是否带渐变遮罩，默认 true
       }
     未声明 → 'dark-gradient'（黑字 + 白色渐变，系统默认）。 */
  _syncStatusBar() {
    const osEl = window.OpenZhuzi.osRoot();
    if (!osEl) return;
    const item = this.current;
    /* ★ 没有活动页面（栈被 destroy 清空）且当前不在应用页时，不要改状态栏，
       否则杀后台时 nav.destroy() 会把多任务/桌面的白色状态栏改成默认黑字。 */
    if (!item && osEl.dataset.view !== 'app') return;
    const cfg = (item && item.route && item.route.statusBar) || null;
    let mode = 'dark-gradient';
    if (cfg && typeof cfg === 'object') {
      if (cfg.immersive) mode = 'immersive';
      else {
        const color = cfg.color === 'light' ? 'light' : 'dark';
        const grad = cfg.gradient === false ? 'flat' : 'gradient';
        mode = color + '-' + grad;
      }
    }
    osEl.dataset.statusbar = mode;

    /* 进入沉浸页（状态栏隐藏）时收起通知/控制中心，避免“无状态栏却挂着面板” */
    if (mode === 'immersive') {
      try { if (window.PanelSystem?.isOpen) window.PanelSystem.close(); } catch { }
    }
  }

  /* =========================================================
     转场表
       每个转场两个方法：enter(el, origin) / exit(el, origin)
       origin: { x, y, w, h } —— 页面坐标系（getBoundingClientRect 直接拿）
       应用通过 push 的第三参 { transition, origin } 传入
     ========================================================= */
  static get TRANSITIONS() {
    return {
      slide: {
        enter(el) {
          el.style.transform = 'translateX(100%)';
          el.style.transition = 'transform .3s cubic-bezier(.2,.7,.3,1)';
          requestAnimationFrame(() => requestAnimationFrame(() => {
            el.style.transform = 'translateX(0)';
          }));
        },
        exit(el) {
          el.style.transition = 'transform .28s cubic-bezier(.4,0,.6,1)';
          el.style.transform = 'translateX(100%)';
        },
      },

      'slide-up': {
        enter(el) {
          el.style.transform = 'translateY(100%)';
          el.style.transition = 'transform .3s cubic-bezier(.2,.7,.3,1)';
          requestAnimationFrame(() => requestAnimationFrame(() => {
            el.style.transform = 'translateY(0)';
          }));
        },
        exit(el) {
          el.style.transition = 'transform .28s cubic-bezier(.4,0,.6,1)';
          el.style.transform = 'translateY(100%)';
        },
      },

      fade: {
        enter(el) {
          el.style.opacity = '0';
          el.style.transition = 'opacity .26s ease';
          requestAnimationFrame(() => requestAnimationFrame(() => {
            el.style.opacity = '1';
          }));
        },
        exit(el) {
          el.style.transition = 'opacity .22s ease';
          el.style.opacity = '0';
        },
      },

      zoom: {
        enter(el, origin) {
          if (!origin) return ZhuziNavigation.TRANSITIONS.fade.enter(el);
          const host = el.parentElement;
          const hostRect = host.getBoundingClientRect();
          const sx = origin.w / hostRect.width;
          const sy = origin.h / hostRect.height;
          const tx = origin.x - hostRect.left;
          const ty = origin.y - hostRect.top;

          el.dataset.zooming = '1';
          el.style.transformOrigin = 'top left';

          el.style.transition = 'none';
          el.style.transform = `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`;
          el.style.opacity = '0';

          void el.offsetWidth;

          requestAnimationFrame(() => {
            el.style.transition = 'transform .38s cubic-bezier(.2,.7,.3,1), opacity .2s ease';
            requestAnimationFrame(() => {
              el.style.transform = 'translate(0, 0) scale(1)';
              el.style.opacity = '1';
            });
          });
          /* ★ 动画结束后彻底清掉 transform / transformOrigin / will-change：
             残留的 transform 会留下一个合成层，在窗口 overflow:visible 的场景下
             可能越出窗口下缘，画出一条被裁切的图片行（图库打开图片时的“小横条”）。 */
          setTimeout(() => {
            delete el.dataset.zooming;
            if (el.style.transform === 'translate(0, 0) scale(1)') {
              el.style.transition = '';
              el.style.transform = '';
              el.style.transformOrigin = '';
              el.style.willChange = '';
            }
          }, 420);
        },

        exit(el, origin) {
          if (!origin) return ZhuziNavigation.TRANSITIONS.fade.exit(el);
          const host = el.parentElement;
          const hostRect = host.getBoundingClientRect();
          const sx = origin.w / hostRect.width;
          const sy = origin.h / hostRect.height;
          const tx = origin.x - hostRect.left;
          const ty = origin.y - hostRect.top;

          el.dataset.zooming = '1';
          el.style.transformOrigin = 'top left';
          el.style.transition =
            'transform .38s cubic-bezier(.2,.7,.3,1), opacity .2s ease';
          el.style.transform = `translate(${tx}px, ${ty}px) scale(${sx}, ${sy})`;
          el.style.opacity = '0';
          setTimeout(() => { delete el.dataset.zooming; }, 380);
        },
      },

      none: {
        enter() { },
        exit() { },
      },
    };
  }

  _getTransition(type) {
    return ZhuziNavigation.TRANSITIONS[type] || ZhuziNavigation.TRANSITIONS.slide;
  }

  /* ---------------------------------------------------------
     ★ 统一的「卸载一个栈项」入口
     --------------------------------------------------------- */
  _disposeItem(item) {
    if (!item || item.disposed) return;
    item.disposed = true;

    if (item._mountRaf) {
      cancelAnimationFrame(item._mountRaf);
      item._mountRaf = null;
    }

    if (typeof item.dispose === 'function') {
      try { item.dispose(); }
      catch (e) { console.error('[ZhuziNavigation] dispose', e); }
      item.dispose = null;
    }

    try { item.route.unmount?.(); }
    catch (e) { console.error('[ZhuziNavigation] unmount', e); }
  }

  /* ---------------------------------------------------------
     push
     选项新增 onResult：(result, data) => void
     当本页面被 pop 时，把 result 回传给调用方
     --------------------------------------------------------- */
  push(routeOrName, data = {}, { animate = true, transition, origin, onResult } = {}) {
    const route = typeof routeOrName === 'string'
      ? this.routes[routeOrName]
      : routeOrName;

    if (!route) {
      console.warn('[ZhuziNavigation] 未找到路由:', routeOrName);
      return;
    }

    /* ★ 转场类型：显式传入 > route.transition > 默认 slide */
    const type = transition || route.transition || 'slide';
    const t = this._getTransition(type);

    const el = document.createElement('div');
    el.className = 'wj-route app-page';
    el.dataset.route = route.name || '';
    el.style.cssText = `
      position: absolute;
      inset: 0;
      background: var(--wj-bg, #fff);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      touch-action: auto;
      isolation: isolate;
      z-index: ${++this._zTop};
    `;

    const routeCtx = {
      data,
      nav: this,
      push: (r, d, opts) => this.push(r, d, opts),   /* ★ 透传选项 */
      pop: (result) => this.pop(result),             /* ★ 透传回传值 */
      close: () => {
        if (window.ZhuziAppLauncher && typeof window.ZhuziAppLauncher.close === 'function') {
          window.ZhuziAppLauncher.close();
        } else {
          this.destroy();
        }
      },
    };

    el.innerHTML = route.render ? route.render(routeCtx) : '';

    this.host.appendChild(el);

    if (animate) {
      el.style.willChange = 'transform, opacity';

      try { t.enter(el, origin); }
      catch (e) { console.error('[ZhuziNavigation] enter', type, e); }

      setTimeout(() => {
        if (el.isConnected) el.style.willChange = '';
      }, 500);
    }

    const item = {
      route,
      element: el,
      data,
      ctx: routeCtx,
      dispose: null,
      disposed: false,
      _mountRaf: 0,
      transitionType: type,
      transitionOrigin: origin || null,
      onResult: typeof onResult === 'function' ? onResult : null,
    };
    this.stack.push(item);

    item._mountRaf = requestAnimationFrame(() => {
      item._mountRaf = 0;
      if (item.disposed) return;

      const ret = route.mount?.(el, routeCtx);
      if (typeof ret === 'function') item.dispose = ret;

      if (item.disposed && item.dispose) {
        try { item.dispose(); } catch (e) { console.error(e); }
        item.dispose = null;
      }
    });

    this._emitChange();
    return el;
  }

  /* ---------------------------------------------------------
     back(result)
     返回手势/返回键的统一入口。

     优先询问当前页面的 route.onBack(data, result)：
       - 未声明 onBack      → 直接返回上一级
       - 返回 false         → 不动作（页面自己处理了，比如退出沉浸模式）
       - 返回 true/undefined → 返回上一级
       - 抛错               → 当作没处理，照常返回上一级

     onBack 里的 this 指向 nav 实例，方便页面主动 push/pop。
     --------------------------------------------------------- */
  back(result) {
    if (this.stack.length <= 1) {
      /* 根页面也允许拦截（用于「再按一次退出」这类场景） */
      const root = this.stack[this.stack.length - 1];
      if (root && root.route && typeof root.route.onBack === 'function') {
        try {
          return root.route.onBack.call(this, root.data, result) !== false;
        } catch (e) {
          console.error('[ZhuziNavigation] onBack', e);
          return true;
        }
      }
      return false;
    }

    const cur = this.stack[this.stack.length - 1];
    if (cur && cur.route && typeof cur.route.onBack === 'function') {
      let ret;
      try {
        ret = cur.route.onBack.call(this, cur.data, result);
      } catch (e) {
        console.error('[ZhuziNavigation] onBack', e);
        ret = true;
      }
      /* 明确返回 false → 这次返回被页面吃掉 */
      if (ret === false) return false;
    }

    return this.pop(result);
  }

  /* ---------------------------------------------------------
     pop(result)
     result 会通过 push 时传入的 onResult 回传给调用方
     --------------------------------------------------------- */
  pop(result) {
    if (this.stack.length <= 1) return false;

    const cur = this.stack.pop();
    const prev = this.stack[this.stack.length - 1];

    /* ★ 先回传结果，再卸载页面 */
    if (typeof cur.onResult === 'function') {
      try { cur.onResult(result, cur.data); }
      catch (e) { console.error('[ZhuziNavigation] onResult', e); }
    }

    this._disposeItem(cur);

    /* ★ 用该次 push 时的转场类型做反向动画 */
    const t = this._getTransition(cur.transitionType);
    cur.element.style.willChange = 'transform, opacity';
    try { t.exit(cur.element, cur.transitionOrigin); }
    catch (e) { console.error('[ZhuziNavigation] exit', e); }

    /* 留足退出动画时间再移除 */
    const duration = (cur.transitionType === 'slide' || cur.transitionType === 'slide-up')
      ? 320 : 340;
    setTimeout(() => {
      if (cur.element.parentNode) cur.element.remove();
    }, duration);

    /* 让底层页面恢复原位（slide 系列才需要，其它转场底层一直是原位） */
    if (prev.element) prev.element.style.transform = 'translateX(0)';

    this._emitChange();
    return true;
  }

  /* ---------------------------------------------------------
     reset / destroy
     --------------------------------------------------------- */
  reset(routeOrName, data = {}) {
    while (this.stack.length) {
      const it = this.stack.pop();
      this._disposeItem(it);
      it.element.remove();
    }
    this.push(routeOrName, data, { animate: false });
  }

  destroy() {
    while (this.stack.length) {
      const it = this.stack.pop();
      this._disposeItem(it);
      it.element.remove();
    }
    this._dragActive = false;
    this._emitChange();
  }
  dragStart() {
    if (this.isGestureBlocked()) return false;
    if (this.depth <= 1) return false;
    const cur = this.stack[this.stack.length - 1];
    if (!cur || !cur.element) return false;

    cur.element.style.transition = 'none';
    cur.element.style.willChange = 'transform, opacity';
    if (cur.transitionType === 'zoom' && cur.transitionOrigin) {
      cur.element.style.transformOrigin = 'top left';
    }
    this._dragActive = true;
    return true;
  }

  dragMove(dx) {
    if (!this._dragActive) return;
    if (this.depth <= 1) return;
    const cur = this.stack[this.stack.length - 1];
    if (!cur || !cur.element) return;

    const el = cur.element;
    const clamped = Math.max(0, dx);
    const w = el.offsetWidth || 1;

    if (cur.transitionType === 'slide-up') {
      const p = Math.max(0, Math.min(1, clamped / (w * 0.8)));
      el.style.transform = `translateY(${p * 100}%)`;
      return;
    }

    if (cur.transitionType !== 'zoom' || !cur.transitionOrigin) {
      el.style.transform = `translateX(${clamped}px)`;
      return;
    }

    const origin = cur.transitionOrigin;
    const host = el.parentElement;
    const hostRect = host.getBoundingClientRect();
    const sx = origin.w / hostRect.width;
    const sy = origin.h / hostRect.height;
    const tx = origin.x - hostRect.left;
    const ty = origin.y - hostRect.top;

    const p = Math.max(0, Math.min(1, clamped / (w * 0.6)));

    const csx = 1 + (sx - 1) * p;
    const csy = 1 + (sy - 1) * p;
    const ctx_ = tx * p;
    const cty = ty * p;

    el.style.transform = `translate(${ctx_}px, ${cty}px) scale(${csx}, ${csy})`;
    el.style.opacity = String(1 - p);
  }

  dragEnd(dx, thresholdRatio = 0.32) {
    if (!this._dragActive) return false;
    this._dragActive = false;
    if (this.depth <= 1) return false;

    const cur = this.stack[this.stack.length - 1];
    if (!cur || !cur.element) return false;

    const el = cur.element;
    const w = el.offsetWidth || 1;

    const isZoom = cur.transitionType === 'zoom' && !!cur.transitionOrigin;
    const isSlideUp = cur.transitionType === 'slide-up';

    const passed = dx > w * thresholdRatio;

    if (passed) {
      this.pop();               // pop 内会重设 will-change 并最终移除元素
      return true;
    }

    if (isZoom) {
      el.style.transition = 'transform .26s cubic-bezier(.2,.7,.3,1), opacity .22s ease';
      el.style.transform = 'translate(0, 0) scale(1)';
      el.style.opacity = '1';
      setTimeout(() => {
        if (!el.parentNode) return;
        el.style.transition = '';
        el.style.transformOrigin = '';
        el.style.willChange = '';
      }, 280);
    } else if (isSlideUp) {
      el.style.transition = 'transform .26s cubic-bezier(.2,.7,.3,1)';
      el.style.transform = 'translateY(0)';
      setTimeout(() => {
        if (!el.parentNode) return;
        el.style.transition = '';
        el.style.willChange = '';
      }, 280);
    } else {
      el.style.transition = 'transform .24s ease';
      el.style.transform = '';
      setTimeout(() => {
        if (el.parentNode) {
          el.style.transition = '';
          el.style.willChange = '';
        }
      }, 260);
    }
    return false;
  }

  dragCancel() {
    if (!this._dragActive) return;
    this._dragActive = false;
    if (this.depth <= 1) return;

    const cur = this.stack[this.stack.length - 1];
    if (!cur || !cur.element) return;

    const el = cur.element;
    const isZoom = cur.transitionType === 'zoom' && !!cur.transitionOrigin;
    const isSlideUp = cur.transitionType === 'slide-up';

    if (isZoom) {
      el.style.transition = 'transform .2s cubic-bezier(.2,.7,.3,1), opacity .18s ease';
      el.style.transform = 'translate(0, 0) scale(1)';
      el.style.opacity = '1';
      setTimeout(() => {
        if (!el.parentNode) return;
        el.style.transition = '';
        el.style.transformOrigin = '';
        el.style.willChange = '';
      }, 220);
    } else if (isSlideUp) {
      el.style.transition = 'transform .2s cubic-bezier(.2,.7,.3,1)';
      el.style.transform = 'translateY(0)';
      setTimeout(() => {
        if (!el.parentNode) return;
        el.style.transition = '';
        el.style.willChange = '';
      }, 220);
    } else {
      el.style.transition = 'transform .2s ease';
      el.style.transform = '';
      setTimeout(() => {
        if (el.parentNode) {
          el.style.transition = '';
          el.style.willChange = '';
        }
      }, 220);
    }
  }
};

/* ===== merged: wuji-life.js ===== */
/* =========================================================
   wuji-life.js —— 应用生命周期状态系统

   目标：把"模块级变量常驻内存"改成跟随应用/页面生命周期的状态：
     - ZhuziLife.global(bundle)  → 应用级全局变量：应用被杀/被关闭就没掉
     - ZhuziLife.page(bundle, pageId) → 页面级局部变量：返回 pop 就没掉

   特点：
     - 全局变量在后台（background）时保留，杀后台/unmount 时销毁
     - 页面变量在返回手势 pop 对应页面时销毁
     - 应用 foreground 时保证 global 存在；未 foreground 就 background/unmount 不崩溃
     - 纯内存 Map，销毁时把值置空，便于 GC

   依赖：无（挂载到 window.ZhuziLife）
   ========================================================= */
(() => {
  'use strict';

  /** @type {Map<string, {globals: Map<string, any>, pages: Map<string, Map<string, any>>, alive: boolean}>} */
  const stores = new Map();

  function ensure(bundle) {
    let s = stores.get(bundle);
    if (!s) {
      s = { globals: new Map(), pages: new Map(), alive: true };
      stores.set(bundle, s);
    }
    return s;
  }

  function destroyMap(map) {
    if (!map) return;
    for (const key of map.keys()) {
      try { map.set(key, undefined); } catch { }
    }
    map.clear();
  }

  const api = {
    /* --------------------------------------------------
       应用级全局状态
       -------------------------------------------------- */
    global(bundle) {
      return ensure(bundle).globals;
    },

    /** 读取一个全局值（不存在时返回 fb，可用函数做惰性初始化） */
    g(bundle, key, fb) {
      const m = api.global(bundle);
      if (!m.has(key)) {
        const v = (typeof fb === 'function') ? fb() : fb;
        m.set(key, v);
        return v;
      }
      return m.get(key);
    },

    /** 设置一个全局值 */
    setG(bundle, key, value) {
      api.global(bundle).set(key, value);
      return value;
    },

    /* --------------------------------------------------
       页面级局部状态
       -------------------------------------------------- */
    page(bundle, pageId) {
      const s = ensure(bundle);
      let p = s.pages.get(pageId);
      if (!p) {
        p = new Map();
        s.pages.set(pageId, p);
      }
      return p;
    },

    p(bundle, pageId, key, fb) {
      const m = api.page(bundle, pageId);
      if (!m.has(key)) {
        const v = (typeof fb === 'function') ? fb() : fb;
        m.set(key, v);
        return v;
      }
      return m.get(key);
    },

    setP(bundle, pageId, key, value) {
      api.page(bundle, pageId).set(key, value);
      return value;
    },

    /* --------------------------------------------------
       生命周期钩子
       -------------------------------------------------- */
    /** 应用进入前台：如果之前被杀过（alive=false），重建空状态 */
    foreground(bundle) {
      const s = ensure(bundle);
      s.alive = true;
      return s;
    },

    /** 应用退到后台：保留 globals 和 pages */
    background(bundle) {
      // 什么都不做——后台保留状态（这正是"移到后台不销毁"的语义）
    },

    /** 应用被杀死 / 关闭：销毁全局变量 + 所有页面局部变量 */
    kill(bundle) {
      const s = stores.get(bundle);
      if (!s) return;
      destroyMap(s.globals);
      for (const p of s.pages.values()) destroyMap(p);
      s.pages.clear();
      s.alive = false;
      // 直接从表里移除，彻底断开引用
      stores.delete(bundle);
    },

    /** pop 单个页面：销毁该页面的所有局部变量 */
    popPage(bundle, pageId) {
      const s = stores.get(bundle);
      if (!s) return;
      const p = s.pages.get(pageId);
      if (!p) return;
      destroyMap(p);
      s.pages.delete(pageId);
    },

    /** 清空某应用的全部页面变量（保留全局变量，如 reset） */
    clearPages(bundle) {
      const s = stores.get(bundle);
      if (!s) return;
      for (const p of s.pages.values()) destroyMap(p);
      s.pages.clear();
    },

    /** 应用是否处于"活"状态（未被杀） */
    isAlive(bundle) {
      const s = stores.get(bundle);
      return !!s && s.alive;
    },

    /** 诊断：当前占用（应用数 / 各应用页面数） */
    stats() {
      const out = {};
      for (const [bundle, s] of stores) {
        out[bundle] = { globals: s.globals.size, pages: s.pages.size, alive: s.alive };
      }
      return out;
    },
  };

  window.ZhuziLife = api;

  /* --------------------------------------------------
     生命周期通知（iWuji / ZhuziOS 共用）
     - notifyForeground(bundle)：ZhuziLife.foreground + app.foreground()
     - notifyBackground(bundle)：ZhuziLife.background + app.background()
     应用只需实现模块级 foreground()/background() 函数钩子，不再走事件广播。
     -------------------------------------------------- */
  function notifyForeground(bundle) {
    try { api.foreground(bundle); } catch { }
    let app = null;
    try { app = window.ZhuziApps?.get?.(bundle); } catch { }
    try { app?.foreground?.(); } catch (e) { console.error('[foreground]', bundle, e); }
  }

  function notifyBackground(bundle) {
    try { api.background(bundle); } catch { }
    let app = null;
    try { app = window.ZhuziApps?.get?.(bundle); } catch { }
    try { app?.background?.(); } catch (e) { console.error('[background]', bundle, e); }
  }

  api.notifyForeground = notifyForeground;
  api.notifyBackground = notifyBackground;
})();

/* ===== merged: device-compat.js ===== */
/* =========================================================
   device-compat.js —— 应用「目标设备」字段兼容层

   字段更名：platforms → devices
     - 旧值（OS 标识）  wujios → iwuji，zhuzios → pc
     - 新值（设备标识）  iwuji / pc

   设计要点（务必保持向后兼容）：
     1. 写入侧统一只写 devices；
     2. 读取侧同时兼容 devices 与旧 platforms（未迁移的旧数据/旧代码）；
     3. 启动时把持久化数据（localStorage 的 installedApps 与
        IndexedDB「wujios-appcode」里的 meta）里的 platforms 自动
        迁移为 devices，并回写；迁移幂等，可反复执行。
     4. 运行时平台 OpenZhuzi.config.deviceosname 仍沿用 wujios / zhuzios
        （系统里大量无关逻辑依赖它），这里只在判断设备时做一次映射，
        同时也接受直接设置成 iwuji / pc 的新写法。

   依赖：无（尽早加载，先于 core.js）
   ========================================================= */
window.ZhuziDevices = (() => {
  const DB_NAME = 'wujios-appcode';
  const STORE = 'apps';

  /* 单个值 → 规范设备标识。未知值原样保留，避免误伤自定义设备。 */
  function toDeviceId(v) {
    const s = String(v == null ? '' : v).trim();
    if (s === 'wujios') return 'iwuji';
    if (s === 'zhuzios') return 'pc';
    return s;
  }

  /* 当前运行设备（iwuji / pc） */
  function currentDevice() {
    /* ★ 单一数据源：OpenZhuzi.config.deviceosname（由各 OS 外壳设定） */
    const osname = (window.OpenZhuzi && window.OpenZhuzi.config.deviceosname) || 'wujios';
    return toDeviceId(osname);
  }

  /**
   * 设备型号名（用于展示）：
   *   - ZhuziOS 平台 → 电脑
   *   - 外壳通过 OpenZhuzi.config.devicemodel 传入 iWuji / iWuji Neo
   *   - 未知 → WujiOS
   */
  function deviceModel() {
    /* ★ 单一数据源：OpenZhuzi.config.devicemodel */
    const m = window.OpenZhuzi && window.OpenZhuzi.config.devicemodel;
    return (m && String(m).trim()) || 'WujiOS';
  }

  /**
   * 从任意 meta / record 取出规范 devices 数组。
   * 优先 devices，其次旧的 platforms；缺失/空/非数组 → null（视为全设备）。
   * 返回的数组已做值映射、去重、去空。
   */
  function normalizeDevices(obj) {
    if (!obj) return null;
    let raw = null;
    if (Array.isArray(obj.devices) && obj.devices.length) raw = obj.devices;
    else if (Array.isArray(obj.platforms) && obj.platforms.length) raw = obj.platforms;
    if (!raw) return null;

    const out = [];
    for (const p of raw) {
      const d = toDeviceId(p);
      if (d && !out.includes(d)) out.push(d);
    }
    return out.length ? out : null;
  }

  /** 判断 meta / record 是否适用于当前设备（缺失 devices → 全设备放行） */
  function deviceAllowed(obj, cur) {
    const list = normalizeDevices(obj);
    if (!list) return true;
    return list.includes(cur || currentDevice());
  }

  /** 设备标识 → 展示名 */
  function label(d) {
    const id = toDeviceId(d);
    if (id === 'iwuji') return 'iWuji';
    if (id === 'pc') return '电脑';
    return String(d);
  }

  /**
   * 就地迁移一个对象：platforms → devices（并把 devices 里的旧值规范化）。
   * 无论是否发生变化，只要存在 platforms 字段都会删除它。
   * 返回是否发生了修改。
   */
  function migrateObject(obj) {
    if (!obj || typeof obj !== 'object') return false;
    let changed = false;

    const hasLegacy = Object.prototype.hasOwnProperty.call(obj, 'platforms');
    const devices = normalizeDevices(obj);

    /* 规范 devices 字段（含把 ['wujios'] 之类旧值改成 ['iwuji']） */
    if (devices) {
      const same = Array.isArray(obj.devices)
        && obj.devices.length === devices.length
        && obj.devices.every((d, i) => d === devices[i]);
      if (!same) {
        obj.devices = devices.slice();
        changed = true;
      }
    } else if (Object.prototype.hasOwnProperty.call(obj, 'devices')) {
      /* 显式存在但为空/非法 → 删掉，等价于「全设备」 */
      if (Array.isArray(obj.devices) && obj.devices.length === 0) {
        delete obj.devices;
        changed = true;
      }
    }

    if (hasLegacy) {
      delete obj.platforms;
      changed = true;
    }
    return changed;
  }

  /** 迁移一条 IDB 记录（meta 为主，顶层 platforms 兜底） */
  function migrateIdbRecord(rec) {
    if (!rec || typeof rec !== 'object') return false;
    let changed = false;
    if (rec.meta && typeof rec.meta === 'object') {
      changed = migrateObject(rec.meta) || changed;
    }
    /* 极少数历史数据可能把 platforms 直接放在顶层 */
    if (Object.prototype.hasOwnProperty.call(rec, 'platforms')) {
      if (!rec.devices) {
        const d = normalizeDevices(rec);
        if (d) rec.devices = d;
      }
      delete rec.platforms;
      changed = true;
    }
    return changed;
  }

  /**
   * 迁移 localStorage 里的 installedApps 列表并回写。
   * 幂等。返回被修改的记录数。
   */
  function migrateStoreList() {
    let list;
    try { list = window.Store?.get?.('installedApps', []); } catch { return 0; }
    if (!Array.isArray(list) || !list.length) return 0;

    let changed = 0;
    for (const rec of list) {
      if (migrateObject(rec)) changed++;
    }
    if (changed) {
      try { window.Store.set('installedApps', list); } catch { }
    }
    return changed;
  }

  /**
   * 迁移 IndexedDB「wujios-appcode」里所有记录的 platforms → devices 并回写。
   * 依赖 window.ZhuziAppCode（保证 apps 表已正确建好），缺失时静默跳过。
   * 幂等。返回被修改的记录数。
   */
  async function migrateIdb() {
    const api = window.ZhuziAppCode;
    if (!api || typeof api.list !== 'function' || typeof api.upsert !== 'function') {
      return 0;
    }
    let rows;
    try { rows = await api.list(); } catch (e) {
      console.warn('[devices] IDB 读取失败，跳过迁移', e);
      return 0;
    }
    if (!Array.isArray(rows) || !rows.length) return 0;

    let changed = 0;
    for (const rec of rows) {
      if (!migrateIdbRecord(rec)) continue;
      try {
        await api.upsert(rec);
        changed++;
      } catch (e) {
        console.warn('[devices] IDB 回写失败', rec.bundle, e);
      }
    }
    return changed;
  }

  /** 启动时一次性迁移（Store + IDB），返回统计 */
  async function migrateAll() {
    const storeChanged = migrateStoreList();
    let idbChanged = 0;
    try { idbChanged = await migrateIdb(); } catch (e) {
      console.warn('[devices] IDB 迁移异常', e);
    }
    if (storeChanged || idbChanged) {
      console.log(`[devices] 已迁移 ${storeChanged} 条安装记录 / ${idbChanged} 条 IDB 记录：platforms → devices`);
    }
    return { storeChanged, idbChanged };
  }

  return {
    toDeviceId,
    currentDevice,
    deviceModel,
    normalizeDevices,
    deviceAllowed,
    label,
    migrateObject,
    migrateIdbRecord,
    migrateStoreList,
    migrateIdb,
    migrateAll,
    DB_NAME,
    STORE,
  };
})();

/* ===== merged: core.js ===== */
/* =========================================================
   core.js —— 应用注册表 + 系统级存储

   ZhuziApps：
     - 内置应用 / 已安装应用分桶
     - register / registerInstalled / registerMeta
     - meta 条目（占位）与完整条目可互相升级
     - on() 事件订阅：桌面布局在增删时自动重绘
     - boot() / shutdown() / shutdownOne()：应用生命周期钩子
     - deviceAllowed() / platformAllowed()：按 OpenZhuzi.config.deviceosname 过滤应用
       · 字段统一为 devices: ['iwuji','pc']（wujios→iwuji，zhuzios→pc）
       · 兼容旧 platforms 字段（由 ZhuziDevices 自动映射）
       · devices 缺失 / null / undefined / 空数组 / 非数组 → 视为全设备

   Store：
     - 系统级小数据（localStorage），同步、必须立即可读
     - 应用私有大数据请走 AppStorage（IndexedDB）
   ========================================================= */

window.ZhuziApps = (() => {
  const builtin = new Map();
  const installed = new Map();
  const listeners = new Set();
  let booted = false;

  /* ★ 常驻应用白名单（只能由系统内置、且 bundle 精确匹配）。
     - 电话：需要后台常驻监听来电（PeerJS），不能随应用退出被卸载；
     - 时钟：需要在系统开机/关机时处理闹钟与倒计时。
     这些应用的 onBoot/onShutdown 只在「系统开机 / 系统关机」触发，
     其它应用则是在「应用启动 / 应用被杀」时触发。
     这是硬编码的系统级白名单：第三方应用即使声明 persistent 也无效，
     杜绝绕过按需加载常驻内存。 */
  const PERSISTENT_APPS = new Set([
    'com.openzhuzi.phone',
    'com.openzhuzi.clock',
  ]);

  /* =========================================================
     设备过滤
     ========================================================= */
  /* ★ 单一数据源：OpenZhuzi.config.deviceosname
     ★★ 不能在模块加载时缓存！外壳在 openzhuzi.js 之后才设置 config，
        缓存会永远停留在默认 'wujios'→'iwuji'，导致电脑被当成 iWuji
        （仅 iwuji 的应用如吴际MC 会漏到桌面端）。改为每次动态读取。 */
  const curPlatform = () => (window.OpenZhuzi && window.OpenZhuzi.config.deviceosname) || 'wujios';
  const curDevice = () => (window.ZhuziDevices?.currentDevice?.()
    || (window.OpenZhuzi?.toDeviceId
      ? window.OpenZhuzi.toDeviceId(curPlatform())
      : (curPlatform() === 'zhuzios' ? 'pc' : 'iwuji')));

  /**
   * 判断 meta / record 是否适用于当前设备。
   *
   * 向后兼容规则（全部交给 ZhuziDevices 处理）：
   *   devices / platforms 缺失 / null / undefined / 空数组 / 非数组
   *     → 视为全设备，返回 true
   *   devices（或旧 platforms）是非空数组
   *     → 仅当包含当前设备时返回 true
   */
  function deviceAllowed(meta) {
    if (!meta) return true;
    const D = window.ZhuziDevices;
    const cur = curDevice();
    if (D?.deviceAllowed) {
      return D.deviceAllowed(meta, cur);
    }
    /* 兜底：ZhuziDevices 未加载时也能工作 */
    const list = Array.isArray(meta.devices) && meta.devices.length
      ? meta.devices
      : (Array.isArray(meta.platforms) ? meta.platforms : null);
    if (!list || !list.length) return true;
    return list.some(v => {
      const d = v === 'wujios' ? 'iwuji' : v === 'zhuzios' ? 'pc' : v;
      return d === cur || d === curPlatform();
    });
  }

  /* platformAllowed 作为历史别名保留，避免外部旧代码调用失效 */
  const platformAllowed = deviceAllowed;

  function supportsFile(app, file) {
    if (!app || !Array.isArray(app.fileTypes) || !app.fileTypes.length) return false;
    if (!file) return false;

    const ext = (() => {
      const i = file.name.lastIndexOf('.');
      return i >= 0 ? file.name.slice(i + 1).toLowerCase() : '';
    })();

    return app.fileTypes.some(rule => {
      if (!rule) return false;

      if (rule.mime) {
        if (rule.mime.endsWith('/*')) {
          const prefix = rule.mime.slice(0, -1);
          if (file.mime && file.mime.startsWith(prefix)) return true;
        } else if (rule.mime === file.mime) {
          return true;
        }
      }

      if (Array.isArray(rule.ext) && rule.ext.length) {
        const exts = rule.ext.map(e => String(e).replace(/^\./, '').toLowerCase());
        if (exts.includes(ext)) return true;
      }

      return false;
    });
  }

  function emit(evt) {
    listeners.forEach(fn => {
      try { fn(evt); } catch (e) { console.error('[ZhuziApps]', e); }
    });
  }

  function safeInvoke(fn, label) {
    if (typeof fn !== 'function') return;
    try { fn(); }
    catch (e) { console.error('[ZhuziApps]', label, e); }
  }

  function normalize(app) {
    const norm = {
      bundlename: app.bundlename || app.bundle,
      name: app.name || app.bundlename,
      icon: window.OpenZhuzi.resolve(app.icon || ''),
      iconStyle: app.iconStyle || '',
      version: app.version || '1.0.0',
      author: app.author || '',
      description: app.description || '',
      initialRoute: app.initialRoute || null,
      routes: app.routes || null,
      overlays: app.overlays || null,
      render: app.render || null,
      mount: app.mount || null,
      unmount: app.unmount || null,
      styles: app.styles || '',
      onBoot: app.onBoot || null,
      onShutdown: app.onShutdown || null,
      onResize: app.onResize || null,
      foreground: app.foreground || null,
      background: app.background || null,
      _src: window.OpenZhuzi.resolve(app.src || app._src || ''),
      _metaOnly: false,
      fileTypes: Array.isArray(app.fileTypes) ? app.fileTypes.slice() : null,
      hidden: !!app.hidden,
      disablebackgesture: !!app.disablebackgesture,
    };

    /* 统一输出 devices（兼容入参里残留的旧 platforms） */
    const devices = window.ZhuziDevices?.normalizeDevices?.(app)
      || (Array.isArray(app.devices) && app.devices.length ? app.devices.slice() : null);
    if (devices) norm.devices = devices;

    return norm;
  }

  /* ---------------------------------------------------------
     完整注册
     --------------------------------------------------------- */
  function register(app, source) {
    if (!app || !app.bundlename) {
      console.error('[ZhuziApps] 应用必须有 bundlename');
      return false;
    }

    /* ★ 1) 应用自身声明的设备不匹配当前设备 → 直接拒绝 */
    if (!deviceAllowed(app)) return false;

    /* ★ 2) 已安装应用以安装记录为准（防脚本被误 preload 后绕过） */
    if (source === 'installed' && window.ZhuziAppInstaller?.get) {
      try {
        const rec = window.ZhuziAppInstaller.get(app.bundlename);
        if (rec && !deviceAllowed(rec)) return false;
      } catch { }
    }

    const isInstalled = source === 'installed';
    const bucket = isInstalled ? installed : builtin;
    const other = isInstalled ? builtin : installed;

    const existingSelf = bucket.get(app.bundlename);
    const existingOther = other.get(app.bundlename);

    if (existingSelf && !existingSelf._metaOnly) {
      console.warn(`[ZhuziApps] 应用 ${app.bundlename} 已注册，忽略`);
      return false;
    }
    if (existingOther && !existingOther._metaOnly) {
      console.warn(`[ZhuziApps] 应用 ${app.bundlename} 已在另一桶完整注册，忽略`);
      return false;
    }

    const norm = normalize(app);
    norm._source = source;
    norm._metaOnly = false;
    norm._registeredAt = Date.now();

    if (!norm._src && existingSelf?._src) {
      norm._src = existingSelf._src;
    }

    if (!norm.devices && existingSelf?.devices) {
      norm.devices = existingSelf.devices.slice();
    }
    if (!norm.fileTypes && existingSelf?.fileTypes) {
      norm.fileTypes = existingSelf.fileTypes.slice();
    }

    bucket.set(norm.bundlename, norm);
    if (existingOther) other.delete(norm.bundlename);

    emit({ type: 'registered', bundle: norm.bundlename, source, app: norm });

    /* ★ 常驻应用（电话）的 onBoot 只由系统 boot() 触发；
       其它应用在脚本注册时（=应用启动）触发 onBoot。 */
    if (booted && !PERSISTENT_APPS.has(norm.bundlename)) {
      safeInvoke(norm.onBoot, 'onBoot:' + norm.bundlename);
    }

    return true;
  }

  /* ---------------------------------------------------------
     只注册元数据（占位），等脚本加载后升级为完整定义
     --------------------------------------------------------- */
  function registerMeta(meta, source = 'installed') {
    if (!meta) return false;
    const bundle = meta.bundlename || meta.bundle;
    if (!bundle) return false;

    /* ★ 设备过滤（旧数据无 devices → 全设备放行） */
    if (!deviceAllowed(meta)) return false;

    const isBuiltin = source === 'builtin';
    const bucket = isBuiltin ? builtin : installed;
    const other = isBuiltin ? installed : builtin;

    const existingSelf = bucket.get(bundle);
    if (existingSelf && !existingSelf._metaOnly) return false;

    const existingOther = other.get(bundle);
    if (existingOther && !existingOther._metaOnly) return false;

    const norm = {
      ...normalize({ ...meta, bundlename: bundle }),
      _metaOnly: true,
      /* ★ 与 normalize 保持一致：src 按仓库根解析 */
      _src: window.OpenZhuzi.resolve(meta.src || meta._src || ''),
      _source: source,
      _registeredAt: Date.now(),
    };

    bucket.set(bundle, norm);
    emit({ type: 'registered', bundle, source, app: norm });
    return true;
  }

  function eachFull(fn) {
    for (const app of builtin.values()) if (!app._metaOnly) fn(app);
    for (const app of installed.values()) if (!app._metaOnly) fn(app);
  }

  return {
    register(app) { return register(app, 'builtin'); },
    registerInstalled(app) { return register(app, 'installed'); },
    registerMeta,
    deviceAllowed,
    platformAllowed,

    unregister(bundle) {
      if (!installed.has(bundle)) return false;
      installed.delete(bundle);
      emit({ type: 'unregistered', bundle });
      return true;
    },

    /**
     * ★ 把完整应用降级回 meta：丢弃 routes / styles / render / mount /
     *   overlays / 生命周期钩子等函数引用，让这些闭包可被 GC 回收。
     *   <script> 本身无法真正"卸载"，但丢掉注册对象里的函数引用后，
     *   配合 ZhuziAppLoader.invalidate() 清缓存 + 提升 generation，
     *   下次打开会重新注入脚本、重新 register，拿到全新定义。
     *
     *   注意：本方法不调用 onShutdown / unmount（由调用方先调），
     *   也不发 unregistered 事件（桌面图标要保留）。
     */
    unload(bundle) {
      if (!bundle) return false;
      /* 常驻应用（仅系统白名单）永不降级，保证来电监听常驻 */
      if (PERSISTENT_APPS.has(bundle)) return false;
      const bucket = installed.has(bundle) ? installed : builtin;
      const app = bucket.get(bundle);
      if (!app || app._metaOnly) return false;

      const meta = {
        bundlename: bundle,
        name: app.name,
        icon: app.icon,
        iconStyle: app.iconStyle,
        version: app.version,
        author: app.author,
        description: app.description,
        initialRoute: app.initialRoute,
        fileTypes: app.fileTypes,
        hidden: app.hidden,
        disablebackgesture: app.disablebackgesture,
        src: app._src || '',
      };
      const entry = normalize(meta);
      entry._metaOnly = true;
      entry._src = app._src || '';
      entry._source = app._source || (bucket === installed ? 'installed' : 'builtin');
      entry._registeredAt = app._registeredAt || Date.now();
      if (!entry.devices && app.devices) entry.devices = app.devices.slice();
      bucket.set(bundle, entry);
      emit({ type: 'unloaded', bundle });
      return true;
    },

    /** 应用代码是否已加载（非 meta-only） */
    isLoaded(bundle) {
      const app = installed.get(bundle) || builtin.get(bundle);
      return !!app && !app._metaOnly;
    },

    /** 是否为系统级常驻应用（硬白名单，第三方无法声明） */
    isPersistent(bundle) { return PERSISTENT_APPS.has(bundle); },

    get(bundle) {
      return installed.get(bundle) || builtin.get(bundle) || null;
    },

    all() {
      return [...builtin.values(), ...installed.values()];
    },

    builtins() { return [...builtin.values()]; },
    installeds() { return [...installed.values()]; },

    has(bundle) { return builtin.has(bundle) || installed.has(bundle); },
    isInstalled(bundle) { return installed.has(bundle); },

    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    /* ★ 生命周期钩子分两类触发时机：
       - 常驻应用（电话，PERSISTENT_APPS）：onBoot/onShutdown 只在
         系统开机 boot() / 系统关机 shutdown() 时触发（后台常驻监听来电）。
       - 其它应用：onBoot 在脚本注册（应用启动）时触发；
         onShutdown 在应用被杀死 shutdownOne() 时触发。 */

    boot() {
      booted = true;
      for (const app of builtin.values()) {
        if (app._metaOnly) continue;
        if (PERSISTENT_APPS.has(app.bundlename)) {
          safeInvoke(app.onBoot, 'onBoot:' + app.bundlename);
        }
      }
    },

    shutdown() {
      booted = false;
      for (const app of builtin.values()) {
        if (app._metaOnly) continue;
        if (PERSISTENT_APPS.has(app.bundlename)) {
          safeInvoke(app.onShutdown, 'onShutdown:' + app.bundlename);
        }
      }
    },

    shutdownOne(bundle) {
      if (!booted) return;
      /* 常驻应用不随单个应用退出而 shutdown（保持后台监听） */
      if (PERSISTENT_APPS.has(bundle)) return;
      const app = installed.get(bundle) || builtin.get(bundle) || null;
      if (!app || app._metaOnly) return;
      safeInvoke(app.onShutdown, 'onShutdown:' + bundle);
    },

    /* ★ 宿主视口尺寸变化通知（wujios 窗口 resize / zhuzios 窗口拖拽缩放、最大化）。
       调用应用的 onResize(detail) 钩子；detail = { bundle, width, height, source }。
       常驻应用与 meta-only 占位同样可收到（视口变化与生命周期无关）。 */
    notifyResize(bundle, detail) {
      if (!bundle) return;
      const app = installed.get(bundle) || builtin.get(bundle) || null;
      if (!app || app._metaOnly) return;
      const d = Object.assign({}, detail || {}, { bundle: bundle });
      safeInvoke(() => app.onResize && app.onResize(d), 'onResize:' + bundle);
    },

    get isBooted() { return booted; },
    get currentPlatform() { return curPlatform(); },
    get currentDevice() { return curDevice(); },
    supportsFile,
    visible() {
      return [...builtin.values(), ...installed.values()]
        .filter(a => !a.hidden);
    },
    visibleBuiltins() {
      return [...builtin.values()].filter(a => !a.hidden);
    },
    visibleInstalleds() {
      return [...installed.values()].filter(a => !a.hidden);
    },
  };
})();

/* =========================================================
   Store —— 系统级小数据（localStorage）
   ========================================================= */
window.Store = (() => {
  const NS = 'wujios:';
  const memory = new Map();
  let useMemory = false;
  try {
    localStorage.setItem(NS + '__probe', '1');
    localStorage.removeItem(NS + '__probe');
  } catch { useMemory = true; }

  const raw = {
    get(k) {
      if (useMemory) return memory.has(k) ? memory.get(k) : null;
      try { return localStorage.getItem(k); } catch { return null; }
    },
    set(k, v) {
      if (useMemory) { memory.set(k, v); return; }
      try { localStorage.setItem(k, v); } catch { }
    },
    remove(k) {
      if (useMemory) { memory.delete(k); return; }
      try { localStorage.removeItem(k); } catch { }
    },
    keys() {
      if (useMemory) return [...memory.keys()];
      try { return Object.keys(localStorage); } catch { return []; }
    },
  };

  return {
    get(key, fb = null) {
      const s = raw.get(NS + key);
      if (s === null) return fb;
      try { return JSON.parse(s); } catch { return fb; }
    },
    set(key, value) { try { raw.set(NS + key, JSON.stringify(value)); } catch { } },
    remove(key) { raw.remove(NS + key); },
    reset() { raw.keys().filter(k => k.startsWith(NS)).forEach(k => raw.remove(k)); },
    get isMemoryOnly() { return useMemory; },
  };
})();

window.escapeHtml = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ===== merged: app-storage.js ===== */
/* =========================================================
   app-storage.js —— 按应用包名隔离的 IndexedDB 存储

   用法：
     const db = AppStorage.for('com.openzhuzi.weather');
     await db.set('cache.杭州', {...});
     const v = await db.get('cache.杭州', {});
     await db.clear();            // 应用卸载时调

   特点：
     - 单 DB / 单 store / 复合主键 [bundle, key]
     - 按 bundle 建索引，读取和清除都是 O(应用自己的行数)
     - IndexedDB 不可用（隐私模式等）时自动降级到内存
     - 系统级小数据继续走 Store(localStorage)，本模块只管"应用私有数据"
   ========================================================= */
window.AppStorage = (() => {
  const DB_NAME    = 'wujios-appdata';
  const DB_VERSION = 1;
  const STORE      = 'kv';
  const MEM_SEP    = '\x00';

  let dbPromise = null;
  let memMode   = false;
  const mem     = new Map();   // 降级存储：bundle\x00key -> value

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      let req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); }
      catch (e) { reject(e); return; }

      req.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: ['bundle', 'key'] });
          store.createIndex('byBundle', 'bundle', { unique: false });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => { db.close(); dbPromise = null; };
        resolve(db);
      };
      req.onerror   = () => reject(req.error || new Error('IndexedDB open failed'));
      req.onblocked = () => reject(new Error('IndexedDB blocked'));
    });
    return dbPromise;
  }

  async function ensureDB() {
    if (memMode) return null;
    try { return await openDB(); }
    catch (e) {
      console.warn('[AppStorage] IndexedDB 不可用，降级到内存', e);
      memMode = true;
      return null;
    }
  }

  function reqAsync(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror   = () => reject(req.error);
    });
  }

  function memKey(bundle, key) { return bundle + MEM_SEP + key; }

  function makeApi(bundle) {
    return {
      async get(key, fallback = null) {
        const db = await ensureDB();
        if (!db) {
          const k = memKey(bundle, key);
          return mem.has(k) ? mem.get(k) : fallback;
        }
        const t = db.transaction(STORE, 'readonly');
        const row = await reqAsync(t.objectStore(STORE).get([bundle, key]));
        return row ? row.value : fallback;
      },

      async set(key, value) {
        const db = await ensureDB();
        if (!db) { mem.set(memKey(bundle, key), value); return; }
        return new Promise((resolve, reject) => {
          const t = db.transaction(STORE, 'readwrite');
          t.objectStore(STORE).put({ bundle, key, value, updatedAt: Date.now() });
          t.oncomplete = () => resolve();
          t.onerror    = () => reject(t.error);
        });
      },

      async remove(key) {
        const db = await ensureDB();
        if (!db) { mem.delete(memKey(bundle, key)); return; }
        return new Promise((resolve, reject) => {
          const t = db.transaction(STORE, 'readwrite');
          t.objectStore(STORE).delete([bundle, key]);
          t.oncomplete = () => resolve();
          t.onerror    = () => reject(t.error);
        });
      },

      async keys() {
        const db = await ensureDB();
        if (!db) {
          const pre = bundle + MEM_SEP;
          return [...mem.keys()].filter(k => k.startsWith(pre)).map(k => k.slice(pre.length));
        }
        const t = db.transaction(STORE, 'readonly');
        const idx = t.objectStore(STORE).index('byBundle');
        const rows = await reqAsync(idx.getAll(bundle));
        return rows.map(r => r.key);
      },

      async all() {
        const db = await ensureDB();
        if (!db) {
          const pre = bundle + MEM_SEP;
          const out = {};
          for (const [k, v] of mem) {
            if (k.startsWith(pre)) out[k.slice(pre.length)] = v;
          }
          return out;
        }
        const t = db.transaction(STORE, 'readonly');
        const idx = t.objectStore(STORE).index('byBundle');
        const rows = await reqAsync(idx.getAll(bundle));
        return rows.reduce((acc, r) => (acc[r.key] = r.value, acc), {});
      },

      async clear() {
        const db = await ensureDB();
        if (!db) {
          const pre = bundle + MEM_SEP;
          for (const k of [...mem.keys()]) if (k.startsWith(pre)) mem.delete(k);
          return;
        }
        return new Promise((resolve, reject) => {
          const t = db.transaction(STORE, 'readwrite');
          const idx = t.objectStore(STORE).index('byBundle');
          const cursorReq = idx.openCursor(bundle);
          cursorReq.onsuccess = e => {
            const c = e.target.result;
            if (c) { c.delete(); c.continue(); }
          };
          t.oncomplete = () => resolve();
          t.onerror    = () => reject(t.error);
        });
      },

      async size() {
        const data = await this.all();
        try { return new Blob([JSON.stringify(data)]).size; }
        catch { return 0; }
      },
    };
  }

  const apis = new Map();

  return {
    /* 拿一个应用的私有 DB 对象，重复调用返回同一实例 */
    for(bundle) {
      if (!apis.has(bundle)) apis.set(bundle, makeApi(bundle));
      return apis.get(bundle);
    },

    /* 卸载应用时调一次：清空该应用的所有数据 */
    async uninstall(bundle) {
      try { await makeApi(bundle).clear(); }
      catch (e) { console.warn('[AppStorage] uninstall failed', bundle, e); }
      apis.delete(bundle);
    },

    /* 全应用用量统计：{ bundle: { count, bytes } } */
    async usageAll() {
      const db = await ensureDB();
      if (!db) {
        const map = {};
        const preMap = {};
        for (const k of mem.keys()) {
          const i = k.indexOf(MEM_SEP);
          if (i < 0) continue;
          const b = k.slice(0, i);
          preMap[b] = (preMap[b] || 0) + 1;
        }
        for (const [b, n] of Object.entries(preMap)) map[b] = { count: n, bytes: 0 };
        return map;
      }
      const t = db.transaction(STORE, 'readonly');
      const rows = await reqAsync(t.objectStore(STORE).index('byBundle').getAll());
      const map = {};
      for (const r of rows) {
        const b = r.bundle;
        if (!map[b]) map[b] = { count: 0, bytes: 0 };
        map[b].count++;
        try { map[b].bytes += new Blob([JSON.stringify(r.value)]).size; } catch {}
      }
      return map;
    },

    /* 探测是否真的可用 */
    async available() {
      return (await ensureDB()) !== null;
    },

    get isMemoryOnly() { return memMode; },

    /* 在 return 对象里追加 */
async clearAll() {
  const db = await ensureDB();
  if (!db) { mem.clear(); return; }
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readwrite');
    t.objectStore(STORE).clear();
    t.oncomplete = () => resolve();
    t.onerror    = () => reject(t.error);
  });
},

/* 彻底删除整个数据库（比 clear 更干净，连索引都没了） */
async destroy() {
  apis.clear();
  mem.clear();
  if (dbPromise) {
    try {
      const db = await dbPromise;
      db.close();
    } catch {}
    dbPromise = null;
  }
  return new Promise((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror   = () => reject(req.error);
    req.onblocked = () => resolve(); // 有别的连接没关，也当成功
  });
},
  };
})();

/* ===== merged: backup.js ===== */
/* =========================================================
   backup.js —— 全量备份 / 恢复（二进制，含 OPFS）

   格式 WJBK：
     [magic 4B][version u32][headerLen u32][header JSON][file0][file1]...
   header.opfs[i] 对应紧随其后的第 i 段原始字节

   兼容：importAll 也接受旧版 JSON 对象（v1，无 OPFS）
   ========================================================= */
window.ZhuziBackup = (() => {
  const LS_PREFIX = 'wujios:';
  const FORMAT_VERSION = 2;
  const MAGIC = 'WJBK';
  const OPFS_ROOT = 'files';

  /* ---------------- localStorage ---------------- */
  function dumpLocalStorage() {
    const out = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(LS_PREFIX)) {
          out[key] = localStorage.getItem(key);
        }
      }
    } catch (e) {
      console.warn('[backup] localStorage dump failed', e);
    }
    return out;
  }

  function restoreLocalStorage(data) {
    if (!data) return;
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(LS_PREFIX)) keys.push(key);
      }
      keys.forEach(k => localStorage.removeItem(k));
      Object.keys(data).forEach(k => {
        localStorage.setItem(k, data[k]);
      });
    } catch (e) {
      console.warn('[backup] localStorage restore failed', e);
    }
  }

  /* ---------------- IndexedDB ---------------- */
  async function listDatabases() {
    if (indexedDB.databases) {
      try {
        const list = await indexedDB.databases();
        return list.map(d => d.name).filter(Boolean);
      } catch (e) {
        console.warn('[backup] indexedDB.databases failed', e);
      }
    }
    const names = new Set(['wujios-appcode']);
    try {
      (window.Store?.get?.('installedApps', []) || [])
        .forEach(a => a.bundle && names.add(a.bundle));
    } catch { }
    try {
      (window.BUILTIN_APPS || [])
        .forEach(a => a.bundlename && names.add(a.bundlename));
    } catch { }
    return [...names];
  }

  function openDatabase(name) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function readStore(store) {
    return new Promise((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function dumpDatabase(name) {
    const db = await openDatabase(name);
    const stores = {};
    for (const storeName of db.objectStoreNames) {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const records = await readStore(store);
      stores[storeName] = {
        keyPath: store.keyPath,
        autoIncrement: store.autoIncrement,
        indexes: [...store.indexNames].map(n => {
          const idx = store.index(n);
          return {
            name: idx.name,
            keyPath: idx.keyPath,
            unique: idx.unique,
            multiEntry: idx.multiEntry,
          };
        }),
        records,
      };
    }
    const version = db.version;
    db.close();
    return { name, version, stores };
  }

  async function dumpAllIndexedDB() {
    const names = await listDatabases();
    const out = {};
    for (const name of names) {
      try {
        out[name] = await dumpDatabase(name);
      } catch (e) {
        console.warn('[backup] dump db failed', name, e);
      }
    }
    return out;
  }

  function openOrCreate(name, version, stores) {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(name, version || 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        Object.keys(stores).forEach(storeName => {
          if (db.objectStoreNames.contains(storeName)) return;
          const def = stores[storeName];
          const params = {};
          if (def.keyPath != null) params.keyPath = def.keyPath;
          if (def.autoIncrement) params.autoIncrement = true;
          const store = db.createObjectStore(storeName, params);
          (def.indexes || []).forEach(idx => {
            store.createIndex(idx.name, idx.keyPath, {
              unique: !!idx.unique,
              multiEntry: !!idx.multiEntry,
            });
          });
        });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function clearStore(db, storeName) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function writeRecords(db, storeName, records) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      records.forEach(r => store.put(r));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async function restoreDatabase(spec) {
    const db = await openOrCreate(spec.name, spec.version, spec.stores);
    for (const storeName of db.objectStoreNames) {
      if (!spec.stores[storeName]) continue;
      await clearStore(db, storeName);
      await writeRecords(db, storeName, spec.stores[storeName].records);
    }
    db.close();
  }

  async function restoreAllIndexedDB(data) {
    if (!data) return;
    for (const name of Object.keys(data)) {
      try {
        await restoreDatabase(data[name]);
      } catch (e) {
        console.warn('[backup] restore db failed', name, e);
      }
    }
  }

  /* ---------------- OPFS ---------------- */
  async function getOPFSRoot() {
    if (!navigator.storage?.getDirectory) {
      throw new Error('当前浏览器不支持 OPFS');
    }
    const root = await navigator.storage.getDirectory();
    return root.getDirectoryHandle(OPFS_ROOT, { create: true });
  }

  async function walkOPFS(dir, prefix, out) {
    for await (const [name, handle] of dir.entries()) {
      const path = prefix ? prefix + '/' + name : name;
      if (handle.kind === 'directory') {
        await walkOPFS(handle, path, out);
      } else {
        const file = await handle.getFile();
        out.push({ path, file });
      }
    }
  }

  /** 收集 OPFS 里所有文件（按 mtime 正序，恢复时顺序写入） */
  async function collectOPFSFiles() {
    let dir;
    try {
      dir = await getOPFSRoot();
    } catch {
      return [];
    }
    const out = [];
    try {
      await walkOPFS(dir, '', out);
    } catch (e) {
      console.warn('[backup] walk OPFS failed', e);
    }
    out.sort((a, b) => (a.file.lastModified || 0) - (b.file.lastModified || 0));
    return out;
  }

  async function clearOPFS() {
    try {
      const root = await navigator.storage.getDirectory();
      try { await root.removeEntry(OPFS_ROOT, { recursive: true }); } catch { }
    } catch (e) {
      console.warn('[backup] clear OPFS failed', e);
    }
  }

  async function writeOPFSFile(path, data) {
    const parts = path.split('/').filter(Boolean);
    if (!parts.length) return;
    const fileName = parts.pop();

    const root = await navigator.storage.getDirectory();
    let dir = await root.getDirectoryHandle(OPFS_ROOT, { create: true });
    for (const seg of parts) {
      dir = await dir.getDirectoryHandle(seg, { create: true });
    }

    const fh = await dir.getFileHandle(fileName, { create: true });
    if (typeof fh.createWritable !== 'function') {
      throw new Error('当前浏览器不支持 OPFS 写入（createWritable 缺失）');
    }
    const w = await fh.createWritable();
    try {
      await w.write(data);
      await w.close();
    } catch (e) {
      try { await w.abort(); } catch { }
      try { await dir.removeEntry(fileName); } catch { }
      throw e;
    }
  }

  function buildBinaryFromFiles(header, opfsFiles) {
    const headerBytes = new TextEncoder().encode(JSON.stringify(header));

    const chunks = [];
    chunks.push(new TextEncoder().encode(MAGIC));

    const metaBuf = new ArrayBuffer(8);
    const dv = new DataView(metaBuf);
    dv.setUint32(0, FORMAT_VERSION);
    dv.setUint32(4, headerBytes.length);
    chunks.push(new Uint8Array(metaBuf));

    chunks.push(headerBytes);

    /* ★ 直接拼 File（Blob 子类）—— 零拷贝，不占 JS 内存 */
    for (const f of opfsFiles) {
      if (f.file.size === 0) continue;
      chunks.push(f.file);
    }

    return new Blob(chunks, { type: 'application/octet-stream' });
  }

  function parseBinary(arrayBuffer) {
    const dv = new DataView(arrayBuffer);
    if (arrayBuffer.byteLength < 12) throw new Error('备份文件太小');

    const magic = String.fromCharCode(
      dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)
    );
    if (magic !== MAGIC) throw new Error('不是有效的 WujiOS 备份文件');

    const version = dv.getUint32(4);
    if (version !== FORMAT_VERSION) {
      throw new Error(`备份版本不匹配：文件 ${version}，当前支持 ${FORMAT_VERSION}`);
    }

    const headerLen = dv.getUint32(8);
    if (12 + headerLen > arrayBuffer.byteLength) {
      throw new Error('备份文件头损坏');
    }

    const headerBytes = new Uint8Array(arrayBuffer, 12, headerLen);
    const header = JSON.parse(new TextDecoder().decode(headerBytes));

    return { header, dataOffset: 12 + headerLen };
  }

  /* ---------------- 对外 ---------------- */
  /**
   * 导出完整备份（含 OPFS）。
   * @param {object} opts
   *   - onProgress({ phase, current, total, bytes }) 进度回调
   * @returns {Promise<Blob>}
   */
  async function exportAll({ onProgress } = {}) {
    onProgress?.({ phase: 'localStorage' });
    const lsData = dumpLocalStorage();

    onProgress?.({ phase: 'indexedDB' });
    const idbData = await dumpAllIndexedDB();

    onProgress?.({ phase: 'opfs-scan' });
    const opfsFiles = await collectOPFSFiles();
    const totalOpfsBytes = opfsFiles.reduce((s, f) => s + f.file.size, 0);

    const header = {
      version: FORMAT_VERSION,
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      localStorage: lsData,
      indexedDB: idbData,
      opfs: opfsFiles.map(f => ({
        path: f.path,
        size: f.file.size,
        mtime: f.file.lastModified,
      })),
      opfsTotalBytes: totalOpfsBytes,
    };

    onProgress?.({ phase: 'pack' });
    return buildBinaryFromFiles(header, opfsFiles);
  }

  /**
   * 导入备份。
   * 支持：
   *   - Blob / ArrayBuffer / Uint8Array（新版二进制 WJBK）
   *   - Object（旧版 JSON，v1，无 OPFS）
   * @param {Blob|ArrayBuffer|Uint8Array|object} input
   * @param {object} opts
   *   - onProgress({ phase, current, total, name })
   */
    /* =========================================================
     Blob 流式导入 —— 内存恒定，只保留当前文件的缓冲
     ========================================================= */
  async function importFromBlobStream(blob, { onProgress } = {}) {
    const reader = blob.stream().getReader();

    let pending = new Uint8Array(0);   // 未消费的缓冲

    /**
     * 从流里精确读 n 字节。
     * 不足 n 字节时持续 read()，最终只返回 n 字节，
     * 剩余部分留在 pending 里给下一次调用。
     */
    async function readAtLeast(n) {
      while (pending.length < n) {
        const { value, done } = await reader.read();
        if (done) throw new Error('备份文件意外结束（数据不完整）');
        const merged = new Uint8Array(pending.length + value.length);
        merged.set(pending, 0);
        merged.set(value, pending.length);
        pending = merged;
      }
      const out = pending.slice(0, n);
      pending = pending.slice(n);
      return out;
    }

    try {
      /* ---------- 1. 固定头 12 字节 ---------- */
      const head = await readAtLeast(12);
      const magic = String.fromCharCode(head[0], head[1], head[2], head[3]);
      if (magic !== MAGIC) throw new Error('不是有效的 WujiOS 备份文件');

      const dv = new DataView(head.buffer, head.byteOffset, 12);
      const version = dv.getUint32(4);
      if (version !== FORMAT_VERSION) {
        throw new Error(`备份版本不匹配：文件 ${version}，当前支持 ${FORMAT_VERSION}`);
      }
      const headerLen = dv.getUint32(8);

      /* ---------- 2. header JSON ---------- */
      const headerBytes = await readAtLeast(headerLen);
      const header = JSON.parse(new TextDecoder().decode(headerBytes));

      /* ---------- 3. localStorage ---------- */
      onProgress?.({ phase: 'localStorage' });
      restoreLocalStorage(header.localStorage);

      /* ---------- 4. IndexedDB ---------- */
      onProgress?.({ phase: 'indexedDB' });
      await restoreAllIndexedDB(header.indexedDB);

      /* ---------- 5. OPFS ---------- */
      const opfsList = Array.isArray(header.opfs) ? header.opfs : [];
      if (opfsList.length) {
        onProgress?.({ phase: 'opfs-clear' });
        await clearOPFS();

        for (let i = 0; i < opfsList.length; i++) {
          const info = opfsList[i];
          const size = info.size || 0;
          onProgress?.({
            phase: 'opfs-write',
            current: i + 1,
            total: opfsList.length,
            name: info.path,
          });

          let data;
          try {
            data = size > 0 ? await readAtLeast(size) : new Uint8Array(0);
          } catch (e) {
            console.warn('[backup] OPFS 数据读取中断，跳过剩余', info.path, e);
            break;
          }

          try {
            await writeOPFSFile(info.path, data);
          } catch (e) {
            console.warn('[backup] write OPFS file failed', info.path, e);
          }
        }
      }

      return { format: 'binary', hadOPFS: opfsList.length > 0 };
    } finally {
      try { await reader.cancel(); } catch { }
    }
  }

  /* =========================================================
     ArrayBuffer / Uint8Array 路径 —— 数据已在内存，按偏移切片
     ========================================================= */
  async function importFromBuffer(arrayBuffer, { onProgress } = {}) {
    const { header, dataOffset } = parseBinary(arrayBuffer);

    onProgress?.({ phase: 'localStorage' });
    restoreLocalStorage(header.localStorage);

    onProgress?.({ phase: 'indexedDB' });
    await restoreAllIndexedDB(header.indexedDB);

    const opfsList = Array.isArray(header.opfs) ? header.opfs : [];
    if (opfsList.length) {
      onProgress?.({ phase: 'opfs-clear' });
      await clearOPFS();

      let offset = dataOffset;
      for (let i = 0; i < opfsList.length; i++) {
        const info = opfsList[i];
        const size = info.size || 0;
        onProgress?.({
          phase: 'opfs-write',
          current: i + 1,
          total: opfsList.length,
          name: info.path,
        });

        if (offset + size > arrayBuffer.byteLength) {
          console.warn('[backup] OPFS 数据不完整，跳过', info.path);
          break;
        }

        const data = arrayBuffer.slice(offset, offset + size);
        offset += size;

        try {
          await writeOPFSFile(info.path, data);
        } catch (e) {
          console.warn('[backup] write OPFS file failed', info.path, e);
        }
      }
    }

    return { format: 'binary', hadOPFS: opfsList.length > 0 };
  }

  /* =========================================================
     统一入口 —— 三路分流
     ========================================================= */
  async function importAll(input, { onProgress } = {}) {
    /* ---- 旧版 JSON 对象（v1，无 OPFS） ---- */
    if (input && typeof input === 'object'
        && !(input instanceof Blob)
        && !(input instanceof ArrayBuffer)
        && !ArrayBuffer.isView(input)) {
      if (input.version !== 1) {
        throw new Error(`不支持的备份版本：${input.version}`);
      }
      onProgress?.({ phase: 'localStorage' });
      restoreLocalStorage(input.localStorage);
      onProgress?.({ phase: 'indexedDB' });
      await restoreAllIndexedDB(input.indexedDB);
      return { format: 'legacy', hadOPFS: false };
    }

    /* ---- Blob / File → 流式 ---- */
    if (input instanceof Blob) {
      onProgress?.({ phase: 'read-file' });
      return importFromBlobStream(input, { onProgress });
    }

    /* ---- ArrayBuffer / Uint8Array → 内存切片 ---- */
    let arrayBuffer;
    if (input instanceof ArrayBuffer) {
      arrayBuffer = input;
    } else if (ArrayBuffer.isView(input)) {
      arrayBuffer = input.buffer.slice(
        input.byteOffset, input.byteOffset + input.byteLength
      );
    } else {
      throw new Error('无效的备份文件');
    }

    return importFromBuffer(arrayBuffer, { onProgress });
  }

  /**
   * 下载。兼容旧调用：传对象 → JSON，传 Blob → 直接下载。
   */
  function downloadJson(data, filename) {
    let blob;
    if (data instanceof Blob) {
      blob = data;
    } else {
      blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    }

    const ext = blob.type === 'application/json' ? 'json' : 'wjbk';
    const name = filename || `wujios-backup-${new Date().toISOString().slice(0, 10)}.${ext}`;

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function triggerRestart() {
    try {
      sessionStorage.setItem('wujios:restore-pending', '1');
    } catch (e) {
      console.warn('[backup] sessionStorage failed', e);
    }
    location.reload();
  }

  return { exportAll, importAll, downloadJson, triggerRestart };
})();

/* ===== merged: app-loader.js ===== */
/* =========================================================
   app-loader.js —— 应用脚本加载器
     - 支持 URL 脚本（带版本号 ?v= 作为缓存键）
     - 支持 idb://bundle（从 IndexedDB 取代码 → blob URL 执行）
     - 统一缓存键：version 是唯一的缓存失效依据
         · 内置应用 / 市场应用都用 ?v=version
         · 改 version = 新 URL = 新 <script> = 重新执行注册
         · invalidate() 只清内存缓存 + 移除 <script> 节点，不再 bump generation
     - 依赖：app-code-store.js
   ========================================================= */
window.ZhuziAppLoader = (() => {
  const cache = new Map();     // url -> Promise
  const scriptEls = new Map(); // url -> <script>
  const blobUrls = new Map();  // url -> blobUrl（应用被杀时才 revoke）

  function srcPrefix(src) {
    return String(src || '').split(/[?#]/)[0];
  }

  const isIdb = src => String(src || '').startsWith('idb://');
  const idbBundle = src => String(src || '').replace(/^idb:\/\//, '').split(/[?#]/)[0];

  /* ★ 同一 url 再次加载前，先摘掉上一次的 <script> 节点。
     否则 invalidate → 重新 load 的循环会在 <head> 里堆积多个 blob 脚本，
     既难排查也在泄漏节点。 */
  function detachScript(url) {
    const old = scriptEls.get(url);
    if (old && old.parentNode) {
      try { old.parentNode.removeChild(old); } catch { }
    }
    scriptEls.delete(url);
    const bu = blobUrls.get(url);
    if (bu) {
      try { URL.revokeObjectURL(bu); } catch { }
      blobUrls.delete(url);
    }
  }

  /**
   * 统一用 version 作为缓存键。idb 和 URL 都带 ?v=version：
   *   apps/xx.js?v=1.0.4
   *   idb://bundle?v=1.4.1
   * 没有 version 时不带 query（兜底，绝大多数调用都有 version）。
   */
  function versionedUrl(src, version) {
    const prefix = srcPrefix(src);
    if (!version) return prefix;
    return `${prefix}?v=${encodeURIComponent(version)}`;
  }

  /* ★ blob 生命周期：
     脚本一旦 onload（= 已解析执行完），代码就已经进入内存（registerInstalled
     里的路由/闭包都持有引用），blob URL 再没有任何用处 → onload 里立即 revoke。
     这样 Sources 里只会短暂出现 blob 条目，之后并入 VM 区，不会越积越多。
     （保留 blobUrls 仅为 onerror 回滚与调试统计。） */
  async function loadFromIdb(bundle, url) {
    const rec = await ZhuziAppCode.get(bundle);
    if (!rec || !rec.code) throw new Error('IDB 中不存在应用代码: ' + bundle);

    detachScript(url);

    const blobUrl = URL.createObjectURL(
      new Blob([rec.code], { type: 'text/javascript' })
    );
    blobUrls.set(url, blobUrl);

    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = blobUrl;
      s.async = true;
      /* 执行完：移除节点 + 立即 revoke blob。
         已经执行过的代码不受 revoke 影响（不依赖 URL 再次拉取）。 */
      const cleanup = () => {
        if (s.parentNode) { try { s.parentNode.removeChild(s); } catch { } }
        if (scriptEls.get(url) === s) scriptEls.delete(url);
        try { URL.revokeObjectURL(blobUrl); } catch { }
        blobUrls.delete(url);
      };
      s.onload = () => { cleanup(); resolve(); };
      s.onerror = () => {
        cleanup();
        cache.delete(url);
        reject(new Error('执行失败: ' + bundle));
      };
      document.head.appendChild(s);
      scriptEls.set(url, s);
    });
  }

  function loadFromUrl(url) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        cache.delete(url);
        scriptEls.delete(url);
        reject(new Error('加载失败: ' + url));
      };
      document.head.appendChild(s);
      scriptEls.set(url, s);
    });
  }

  function load(url) {
    if (cache.has(url)) return cache.get(url);

    const p = isIdb(url)
      ? loadFromIdb(idbBundle(url), url)
      : loadFromUrl(url);
    p.catch(() => { cache.delete(url); });
    cache.set(url, p);
    return p;
  }

  return {
    load(src, version) {
      /* ★ 统一按仓库根解析；resolve 幂等，已解析过的路径原样返回 */
      return load(versionedUrl(window.OpenZhuzi.resolve(src), version));
    },

    /**
     * 让某个 src 的缓存失效：清 cache + 摘除残留 <script> 节点。
     * 这是「应用被杀」路径：清掉 cache 后，下次打开会重新从 IDB 注入执行。
     * （blob URL 已在脚本执行完时立即 revoke，这里只需兜底清理未完成的加载。）
     */
    invalidate(src, opts = {}) {
      const prefix = srcPrefix(window.OpenZhuzi.resolve(src));
      if (!prefix) return false;

      let hit = false;
      for (const url of [...cache.keys()]) {
        if (srcPrefix(url) === prefix) {
          cache.delete(url);
          hit = true;
        }
      }
      for (const [key, el] of [...scriptEls.entries()]) {
        if (srcPrefix(key) === prefix) {
          if (el && el.parentNode) el.parentNode.removeChild(el);
          scriptEls.delete(key);
          hit = true;
        }
      }
      /* 兜底：极少数情况下 blob 还没来得及 revoke（加载中被杀） */
      for (const [key, bu] of [...blobUrls.entries()]) {
        if (srcPrefix(key) === prefix) {
          try { URL.revokeObjectURL(bu); } catch { }
          blobUrls.delete(key);
          hit = true;
        }
      }
      return hit;
    },

    /* 调试用：当前仍驻留的 blob（正常应为空数组，脚本执行完即回收） */
    debugBlobs() {
      return [...blobUrls.entries()].map(([url, blobUrl]) => ({ url, blobUrl }));
    },

    isIdb,
    idbBundle,
  };
})();

/* ===== merged: app-code-store.js ===== */
/* =========================================================
   app-code-store.js —— 应用代码本地存储（IndexedDB）

   单表 / 单记录设计：
     每个 bundle 只留一份记录（keyPath: 'bundle'）
     更新时整体 put 覆盖，天然原子，不会出现"代码新、meta 旧"

   依赖：无（尽早加载）
   被依赖：app-loader.js / installer.js
   ========================================================= */
window.ZhuziAppCode = (() => {
  const DB_NAME = 'wujios-appcode';
  const DB_VERSION = 1;
  const STORE = 'apps';

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      let req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); }
      catch (e) { reject(e); return; }

      req.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'bundle' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => { db.close(); dbPromise = null; };
        resolve(db);
      };
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
      req.onblocked = () => reject(new Error('IndexedDB blocked'));
    });
    return dbPromise;
  }

  async function tx(mode, fn) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      let req;
      try { req = fn(t.objectStore(STORE)); }
      catch (e) {
        try { t.abort(); } catch { }
        reject(e);
        return;
      }
      t.oncomplete = () => resolve(req ? req.result : undefined);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('transaction aborted'));
    });
  }

  return {
    /** 写入或覆盖一条记录（同一 bundle 只保留一份） */
    async upsert(record) {
      if (!record || !record.bundle) throw new Error('missing bundle');
      const rec = { ...record, savedAt: record.savedAt || Date.now() };
      await tx('readwrite', s => s.put(rec));
      return rec;
    },

    async get(bundle) {
      return tx('readonly', s => s.get(bundle));
    },

    async list() {
      const rows = await tx('readonly', s => s.getAll());
      return Array.isArray(rows) ? rows : [];
    },

    async remove(bundle) {
      await tx('readwrite', s => s.delete(bundle));
    },

    async clear() {
      await tx('readwrite', s => s.clear());
    },

    async has(bundle) {
      const rec = await this.get(bundle);
      return !!rec;
    },

    /** 彻底删除整个数据库（清除数据时用） */
    async destroy() {
      if (dbPromise) {
        try { (await dbPromise).close(); } catch { }
        dbPromise = null;
      }
      return new Promise(resolve => {
        const req = indexedDB.deleteDatabase(DB_NAME);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    },
  };
})();

/* ===== merged: fs.js ===== */
/* =========================================================
   fs.js —— 文件系统(纯 OPFS) —— 用户分区

   ★ 职责边界：
     本模块只操作 OPFS 的 files/ 分区（用户文件，/files/Pictures 等）。
     系统分区 /system/** 不归本模块管，应用私有目录请用：
       AppData.for('com.openzhuzi.note').getFilesDir()
     参见 appdata.js。

   依赖:无
   被依赖:文件管理器 / 任何需要读文件的应用
   ========================================================= */
window.ZhuziFileSystem = (() => {
  const ROOT = 'files';
  const INITIAL_DIRS = ['Pictures', 'Documents', 'Downloads', 'Sounds'];
  /* ---------- Worker 通道 ---------- */
  let fsWorker = null;
  let fsWorkerBroken = false;
  let fsSeq = 0;
  const fsPending = new Map();

  function getFsWorker() {
    if (fsWorkerBroken) return null;
    if (fsWorker) return fsWorker;
    try {
      fsWorker = new Worker('fs-worker.js');
    } catch (e) {
      console.warn('[fs] Worker 创建失败', e);
      fsWorkerBroken = true;
      return null;
    }
    fsWorker.onmessage = (e) => {
      const { id, ok, error, result } = e.data || {};
      const p = fsPending.get(id);
      if (!p) return;
      fsPending.delete(id);
      if (ok) p.resolve(result);
      else p.reject(new Error(error || 'Worker 操作失败'));
    };
    fsWorker.onerror = (e) => {
      console.error('[fs-worker] 运行时错误', e);
      for (const [, p] of fsPending) {
        p.reject(new Error('Worker 运行时错误: ' + (e.message || '')));
      }
      fsPending.clear();
      fsWorkerBroken = true;
      fsWorker = null;
    };
    return fsWorker;
  }

  function workerCall(action, payload) {
    return new Promise((resolve, reject) => {
      const w = getFsWorker();
      if (!w) return reject(new Error('Worker 不可用'));
      const id = ++fsSeq;
      fsPending.set(id, { resolve, reject });
      w.postMessage({ id, action, payload });
    });
  }
  /* ---------- 能力检测 ---------- */
  const supported = !!(navigator.storage && navigator.storage.getDirectory);

  /* 扩展名 → 种类。只按后缀判断，不看路径也不看内容。

     注意：webm / mp4 / ogg 既是视频容器也是音频容器，
     光看后缀无法区分。这类「有歧义」的扩展名归到 media，
     由调用方（文件管理器、预览器）用真实内容判断：
       - 用 <video> 能否拿到 videoWidth > 0 → 视频
       - 否则用 <audio> 能播 → 音频
     具体实现在 file-opener / filepreview 里。 */

  const EXT_KIND = {
    image: ['jpg','jpeg','png','gif','webp','svg','bmp','ico','heic','avif','tif','tiff'],
    /* 纯视频容器 */
    video: ['mov','avi','mkv','m4v','flv','wmv','3gp','mpeg','mpg','ogv'],
    /* 纯音频格式 */
    audio: ['mp3','wav','flac','m4a','aac','opus','wma','amr','aiff','ape'],
    /* 音视频都可能（容器）→ 需要内容探测 */
    media: ['webm','mp4','ogg'],
    text:  ['txt','md','markdown','csv','tsv','json','xml','html','htm','css',
            'js','mjs','ts','jsx','tsx','yml','yaml','ini','toml','log',
            'sh','bat','ps1','py','rb','go','rs','java','c','h','cpp','hpp',
            'cs','php','sql','lua'],
    doc:   ['doc','docx','odt','rtf','pdf'],
    xls:   ['xls','xlsx','ods'],
  };

  function kindOf(name) {
    const dot = name.lastIndexOf('.');
    if (dot < 0) return 'file';
    const ext = name.slice(dot + 1).toLowerCase();

    for (const kind of Object.keys(EXT_KIND)) {
      if (EXT_KIND[kind].includes(ext)) return kind;
    }
    return 'file';
  }

  async function getRoot() {
    const r = await navigator.storage.getDirectory();
    return r.getDirectoryHandle(ROOT, { create: true });
  }
  async function getDir(path) {
    let dir = await getRoot();
    for (const seg of path) dir = await dir.getDirectoryHandle(seg);
    return dir;
  }

  /* ---------- 路径规范化 ----------
     本模块的「绝对路径」= 卷外全路径：['files','Pictures','a.jpg']
     （与文件管理器、ZhuziFileOpener、吴际办公统一）。
     内部 getDir() 的基准已经是 files/，所以这里统一剥掉首段 'files'。
     兼容旧调用：不带 'files' 前缀的相对路径原样返回。 */
  function toRel(path) {
    const p = Array.isArray(path) ? path.slice() : [];
    if (p[0] === ROOT) p.shift();
    return p;
  }

  /* ---------- 唯一名 ----------
     style='paren'（默认，历史行为）：a.png → a (1).png
     style='underscore'（分享收文件用）：a.png → a_1.png，a_1.png → a_2.png，
                                       无扩展名 a → a_1 */
  async function uniqueName(dir, name, isDir, style = 'paren') {
    const probe = isDir
      ? n => dir.getDirectoryHandle(n)
      : n => dir.getFileHandle(n);
    try { await probe(name); } catch { return name; }

    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';

    if (style === 'underscore') {
      /* 若原名本身已是 base_N 形式，从 N+1 继续，避免 a_1_1.png */
      const m = /^(.*)_(\d+)$/.exec(base);
      const stem = m ? m[1] : base;
      const start = m ? Number(m[2]) + 1 : 1;
      for (let i = start; i < start + 1000; i++) {
        const c = `${stem}_${i}${ext}`;
        try { await probe(c); } catch { return c; }
      }
      return `${stem}_${Date.now()}${ext}`;
    }

    for (let i = 1; i < 1000; i++) {
      const c = `${base} (${i})${ext}`;
      try { await probe(c); } catch { return c; }
    }
    return `${base} (${Date.now()})${ext}`;
  }

  /* ---------- 递归辅助 ---------- */
  async function walk(dir, prefix = []) {
    const out = [];
    for await (const [name, h] of dir.entries()) {
      if (h.kind === 'directory') {
        out.push({ name, path: [...prefix, name], kind: 'dir' });
        out.push(...await walk(h, [...prefix, name]));
      } else {
        const f = await h.getFile();
        out.push({
          name, path: [...prefix, name], kind: 'file',
          size: f.size, mtime: f.lastModified, 
        });
      }
    }
    return out;
  }
  async function copyTree(src, dst) {
    for await (const [name, h] of src.entries()) {
      if (h.kind === 'directory') {
        const sub = await dst.getDirectoryHandle(name, { create: true });
        await copyTree(h, sub);
      } else {
        const f = await h.getFile();
        const fh = await dst.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        await w.write(await f.arrayBuffer());
        await w.close();
      }
    }
  }

  /* ---------- API ---------- */
  const api = {
    supported,
    async ensureStructure() {
      try {
        const root = await getRoot();
        for (const name of INITIAL_DIRS) {
          try {
            await root.getDirectoryHandle(name, { create: true });
          } catch (e) {
            console.warn('[fs] 创建目录失败:', name, e);
          }
        }
        return true;
      } catch (e) {
        console.warn('[fs] ensureStructure 失败', e);
        return false;
      }
    },
    async list(path = []) {
      const dir = await getDir(toRel(path));
      const dirs = [], files = [];
      for await (const [name, h] of dir.entries()) {
        if (h.kind === 'directory') dirs.push({ name, kind: 'dir' });
        else {
          const f = await h.getFile();
          files.push({
            name, kind: 'file', size: f.size,
            mtime: f.lastModified,
          });
        }
      }
      const cmp = (a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN');
      return [...dirs.sort(cmp), ...files.sort(cmp)];
    },

    async walkAll(path = []) {
      return walk(await getDir(toRel(path)), toRel(path));
    },

    async mkdir(parentPath, name) {
      const dir = await getDir(toRel(parentPath));
      const finalName = await uniqueName(dir, name, true);
      await dir.getDirectoryHandle(finalName, { create: true });
      return finalName;
    },

    /* ---------- 流式写入 ----------
       给录像这类「边录边写」用的：整个文件不进内存，分块直接落盘。
       返回 { name, writable, write, close, abort }，调用方负责按顺序写。
       浏览器的 createWritable 是顺序流，必须一次 write 追一块。 */
    async openWriter(parentPath, name, opts = {}) {
      const dir = await getDir(toRel(parentPath));
      const overwrite = !!opts.overwrite;

      let targetName = name;
      if (!overwrite) {
        try { targetName = await uniqueName(dir, name, false); }
        catch { targetName = name; }
      }

      const fh = await dir.getFileHandle(targetName, { create: true });
      if (typeof fh.createWritable !== 'function') {
        try { await dir.removeEntry(targetName); } catch { }
        throw new Error('当前浏览器不支持流式写入');
      }

      const writable = await fh.createWritable();
      let closed = false;

      return {
        name: targetName,

        async write(chunk) {
          if (closed) throw new Error('写入已关闭');
          await writable.write(chunk);
        },

        async close() {
          if (closed) return null;
          closed = true;
          await writable.close();
          const saved = await fh.getFile();
          return { name: targetName, size: saved.size, mtime: saved.lastModified };
        },

        async abort() {
          if (closed) return;
          closed = true;
          try { await writable.abort(); } catch { }
          try { await dir.removeEntry(targetName); } catch { }
        },
      };
    },

    async add(parentPath, file, opts = {}) {
      const dir = await getDir(toRel(parentPath));
      const name = opts.name || file.name || '未命名';
      const overwrite = !!opts.overwrite;

      /* 主线程先算唯一名，失败则交给 Worker 处理。
         opts.nameStyle='underscore' → a.png, a_1.png, a_2.png（分享收文件用） */
      let targetName = name;
      if (!overwrite) {
        try { targetName = await uniqueName(dir, name, false, opts.nameStyle || 'paren'); }
        catch { targetName = name; }
      }

      const buffer = await file.arrayBuffer();

      /* ---------- 尝试主线程 ---------- */
      let mainError = null;
      try {
        const fh = await dir.getFileHandle(targetName, { create: true });

        if (typeof fh.createWritable !== 'function') {
          /* 没有 createWritable：清理可能创建的空文件，走 Worker */
          try { await dir.removeEntry(targetName); } catch { }
          throw new Error('主线程不支持 createWritable');
        }

        const w = await fh.createWritable();
        try {
          await w.write(buffer);
          await w.close();
        } catch (e) {
          try { await w.abort(); } catch { }
          try { await dir.removeEntry(targetName); } catch { }
          throw e;
        }

        const saved = await fh.getFile();
        return {
          name: targetName,
          size: saved.size,
          mtime: saved.lastModified,
        };
      } catch (e) {
        mainError = e;
        console.warn('[fs] 主线程写入失败，尝试 Worker:', e.message);
        try { await dir.removeEntry(targetName); } catch { }
      }

      /* ---------- 降级到 Worker ---------- */
      try {
        const r = await workerCall('write', {
          parentPath: toRel(parentPath),
          name: targetName,
          buffer,
          overwrite,
        });
        return {
          name: r.name,
          size: r.size,
          mtime: r.mtime,
        };
      } catch (workerError) {
        console.error('[fs] Worker 写入也失败', workerError);

        /* 抛出清晰的错误，让文件管理器弹窗展示 */
        const mainMsg = mainError?.message || '未知错误';
        const wMsg = workerError?.message || '未知错误';

        throw new Error(
          `文件写入失败（已尝试主线程与 Worker）\n` +
          `主线程：${mainMsg}\n` +
          `Worker：${wMsg}\n\n` +
          `可能原因：\n` +
          `· 当前浏览器限制了本地文件存储\n` +
          `· 无痕/隐私模式\n` +
          `· 存储空间不足\n` +
          `· 浏览器版本 Bug（如 Android WebView 132）`
        );
      }
    },

    async read(path) {
      const rel = toRel(path);
      const dir = await getDir(rel.slice(0, -1));
      try {
        const fh = await dir.getFileHandle(rel[rel.length - 1]);
        return await fh.getFile();
      } catch { return null; }
    },

    async remove(path) {
      const rel = toRel(path);
      const dir = await getDir(rel.slice(0, -1));
      try {
        await dir.removeEntry(rel[rel.length - 1], { recursive: true });
        return true;
      } catch { return false; }
    },

    async rename(path, newName) {
      const rel = toRel(path);
      const parentPath = rel.slice(0, -1);
      const oldName = rel[rel.length - 1];
      if (oldName === newName) return newName;

      const dir = await getDir(parentPath);
      let isDir = false;
      try { await dir.getDirectoryHandle(oldName); isDir = true; } catch { }

      const finalName = await uniqueName(dir, newName, isDir);

      if (!isDir) {
        const f = await (await dir.getFileHandle(oldName)).getFile();
        const fh = await dir.getFileHandle(finalName, { create: true });
        const w = await fh.createWritable();
        await w.write(await f.arrayBuffer());
        await w.close();
        await dir.removeEntry(oldName);
      } else {
        const srcDir = await dir.getDirectoryHandle(oldName);
        const dstDir = await dir.getDirectoryHandle(finalName, { create: true });
        await copyTree(srcDir, dstDir);
        await dir.removeEntry(oldName, { recursive: true });
      }
      return finalName;
    },

    async getURL(path) {
      const f = await this.read(path);
      return f ? URL.createObjectURL(f) : null;
    },

    async download(path) {
      const f = await this.read(path);
      if (!f) return false;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(f);
      a.download = path[path.length - 1];
      document.body.appendChild(a);
      a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return true;
    },

    /* ★ 统一读取入口：卷外绝对路径 ['files',...] 或 ['system',...]
       都能读。外部应用（文件预览 / 吴际办公等）只需调它，
       不用关心文件在哪个卷。 */
    async readAny(path) {
      const p = Array.isArray(path) ? path.slice() : [];
      if (p[0] === 'system') {
        if (!window.AppData) return null;
        const segs = p.slice(1);
        if (!segs.length) return null;
        const api = window.AppData.systemDir(segs.slice(0, -1));
        return api.readPath([segs[segs.length - 1]]);
      }
      return this.read(p);
    },

    /* 卷判断（供 UI 决定是否只读） */
    isSystemPath(path) {
      return Array.isArray(path) && path[0] === 'system';
    },

    async estimate() {
      if (navigator.storage?.estimate) {
        try { return await navigator.storage.estimate(); } catch { }
      }
      return null;
    },

    toRel,
    kindOf,
  };
  if (supported) {
    /* 延迟到下一帧，避免和首屏渲染争资源 */
    setTimeout(() => {
      api.ensureStructure().catch(e => {
        console.warn('[fs] 自动初始化失败', e);
      });
    }, 0);
  }
  return api;
})();

/* ===== merged: appdata.js ===== */
/* =========================================================
   appdata.js —— 应用数据目录（/system/AppData/<包名>）

   目录结构（OPFS）：
     files/                        ← 用户文件（ZhuziFileSystem 的 ROOT）
       Pictures / Documents / ...
     system/                       ← 系统分区（只读，仅查看）
       AppData/
         <bundle>/
           assets/                 ← 预留（应用静态资源缓存）
           files/                  ← 应用私有文件目录（可读写）
           cache/                  ← 预留（临时缓存，可清理）

   用法：
     const db = AppData.for('com.openzhuzi.note');
     const files = db.getFilesDir();          // 目录对象（可读写）
     await files.write('a.json', text);
     await files.list();
     const f = await files.read('a.json');    // File
     await files.remove('a.json');

     db.getAssetsDir();                       // 预留，同上接口
     db.getCacheDir();                        // 预留，同上接口
     db.path.files;                           // ['system','AppData',b,'files']

   系统分区只读浏览（文件管理器用）：
     const sys = AppData.system();
     await sys.list([]);                      // /system 顶层
     await sys.read(['AppData','com.x','files','a.json']);

   生命周期：
     - 安装时：AppData.ensureAppDirs(bundle) 创建 assets/files/cache
     - 开机时：installer.restore() → AppData.reconcile(已安装包名) 对账补齐：
       凡是「已安装但缺目录」的应用（例如本模块出现之前就装好的）自动补建
     - 运行时：AppData.for(bundle) 的目录 API 惰性补建（autoCreate）：
       应用一旦访问自己的数据目录就说明它已安装，缺目录直接补上
     - 卸载时：AppData.removeAppDir(bundle) 递归删除 /system/AppData/<bundle>

   说明：
     - 与 ZhuziFileSystem 同用 OPFS，但命名空间分开：
       ZhuziFileSystem 只操作 files/，本模块只操作 system/
     - 不支持 OPFS 的环境降级到内存（应用仍能跑，重启即失效）
     ========================================================= */
window.AppData = (() => {
  const SYSTEM_ROOT = 'system';
  const APPDATA_DIR = 'AppData';
  const SUBDIRS = ['assets', 'files', 'cache'];
  const MEM_SEP = '/';

  const supported = !!(navigator.storage && navigator.storage.getDirectory);

  /* ---------------- 内存降级 ---------------- */
  const mem = new Map();     /* 'a/b/c' -> { name, kind, buf?, mtime } */

  function memKey(path) { return path.join(MEM_SEP); }
  function memList(path) {
    const pre = path.length ? memKey(path) + MEM_SEP : '';
    const out = [];
    for (const [k, v] of mem) {
      if (!k.startsWith(pre)) continue;
      const rest = k.slice(pre.length);
      if (!rest || rest.includes(MEM_SEP)) continue;
      out.push({ name: v.name, kind: v.kind, size: v.size, mtime: v.mtime });
    }
    return out;
  }

  /* ---------------- OPFS 基础 ---------------- */
  async function opfsRoot() {
    return navigator.storage.getDirectory();
  }
  async function getDir(path, create = false) {
    let dir = await opfsRoot();
    for (const seg of path) {
      dir = await dir.getDirectoryHandle(seg, { create });
    }
    return dir;
  }

  async function uniqueName(dir, name, isDir) {
    const probe = isDir ? n => dir.getDirectoryHandle(n) : n => dir.getFileHandle(n);
    try { await probe(name); } catch { return name; }
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    for (let i = 1; i < 1000; i++) {
      const c = `${base} (${i})${ext}`;
      try { await probe(c); } catch { return c; }
    }
    return `${base} (${Date.now()})${ext}`;
  }

  async function removeTree(dir) {
    for await (const [name, h] of dir.entries()) {
      if (h.kind === 'directory') await removeTree(h);
      await dir.removeEntry(name, { recursive: true });
    }
  }

  /* ---------------- 目录对象（统一接口） ---------------- */
  /**
   * 生成一个目录 API。path 为该目录在 OPFS 中的完整路径段。
   * readOnly：系统分区浏览用，所有写操作直接拒绝。
   * autoCreate：应用私有目录用 —— 目录不存在时惰性补建
   *             （能调到这个 API 就说明应用已安装，缺目录自动创建）。
   */
  function makeDirApi(path, { readOnly = false, autoCreate = false, bundle = null } = {}) {
    const deny = () => {
      const e = new Error('拒绝访问：系统目录只读');
      e.code = 'EROFS';
      throw e;
    };
    const guardWrite = () => { if (readOnly) deny(); };

    /* 每个 bundle 只补建一次；失败不缓存（下次访问重试）。
       卸载时 removeAppDir 会清掉，避免缓存里残留「已建好」的旧结论。 */
    const ensureDirs = () => ensureOnceFor(bundle);

    const api = {
      path: path.slice(),
      readOnly,
      autoCreate,

      async exists(name) {
        await ensureDirs();
        if (!supported) return memList(path).some(v => v.name === name);
        try {
          const dir = await getDir(path, autoCreate);
          try { await dir.getDirectoryHandle(name); return true; } catch { }
          try { await dir.getFileHandle(name); return true; } catch { }
          return false;
        } catch { return false; }
      },

      async list() {
        await ensureDirs();
        if (!supported) {
          const cmp = (a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN');
          const items = memList(path);
          return [
            ...items.filter(v => v.kind === 'dir').sort(cmp),
            ...items.filter(v => v.kind === 'file').sort(cmp),
          ];
        }
        const dir = await getDir(path, autoCreate);
        const dirs = [], files = [];
        for await (const [name, h] of dir.entries()) {
          if (h.kind === 'directory') dirs.push({ name, kind: 'dir' });
          else {
            const f = await h.getFile();
            files.push({ name, kind: 'file', size: f.size, mtime: f.lastModified });
          }
        }
        const cmp = (a, b) => a.name.localeCompare(b.name, 'zh-Hans-CN');
        return [...dirs.sort(cmp), ...files.sort(cmp)];
      },

      async walkAll() {
        if (!supported) return [];
        await ensureDirs();
        const out = [];
        const walk = async (dir, prefix) => {
          for await (const [name, h] of dir.entries()) {
            if (h.kind === 'directory') {
              out.push({ name, path: [...prefix, name], kind: 'dir' });
              await walk(h, [...prefix, name]);
            } else {
              const f = await h.getFile();
              out.push({ name, path: [...prefix, name], kind: 'file', size: f.size, mtime: f.lastModified });
            }
          }
        };
        await walk(await getDir(path, autoCreate), path);
        return out;
      },

      /**
       * 目录占用字节数。
       * ★ 只读统计，不触发自动创建：目录不存在 → 0。
       *   （统计不该有副作用，否则设置页一打开就给所有应用建空目录）
       */
      async size() {
        const sum = list => list.reduce((s, v) => s + (v.kind === 'file' ? (v.size || 0) : 0), 0);
        if (!supported) return sum(memList(path));
        let dir;
        try { dir = await getDir(path); }
        catch { return 0; }
        let bytes = 0;
        const walk = async d => {
          for await (const [, h] of d.entries()) {
            if (h.kind === 'directory') await walk(h);
            else {
              try { const f = await h.getFile(); bytes += f.size || 0; } catch { }
            }
          }
        };
        try { await walk(dir); } catch { }
        return bytes;
      },

      async readPath(relPath) {
        const full = [...path, ...relPath];
        const name = full[full.length - 1];
        if (!supported) {
          const row = mem.get(memKey(full));
          if (!row || row.kind !== 'file') return null;
          return new File([row.buf], name, { lastModified: row.mtime || Date.now() });
        }
        await ensureDirs();
        const dir = await getDir(full.slice(0, -1), autoCreate);
        try {
          const fh = await dir.getFileHandle(name);
          return await fh.getFile();
        } catch { return null; }
      },

      async read(name) {
        if (readOnly) {
          /* 系统目录允许读：交给 readPath */
        }
        return this.readPath([name]);
      },

      async write(name, data) {
        guardWrite();
        const full = [...path, name];
        let buf;
        if (typeof data === 'string') buf = new TextEncoder().encode(data);
        else if (data instanceof ArrayBuffer) buf = new Uint8Array(data);
        else if (ArrayBuffer.isView(data)) buf = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
        else if (data && typeof data.arrayBuffer === 'function') buf = new Uint8Array(await data.arrayBuffer());
        else buf = new TextEncoder().encode(String(data));

        if (!supported) {
          mem.set(memKey(full), {
            name, kind: 'file', buf: buf.slice().buffer,
            size: buf.byteLength, mtime: Date.now(),
          });
          return { name, size: buf.byteLength, mtime: Date.now() };
        }
        const dir = await getDir(path, true);
        const fh = await dir.getFileHandle(name, { create: true });
        const w = await fh.createWritable();
        try { await w.write(buf); await w.close(); }
        catch (e) { try { await w.abort(); } catch { } throw e; }
        const f = await fh.getFile();
        return { name, size: f.size, mtime: f.lastModified };
      },

      async add(file, opts = {}) {
        guardWrite();
        const name = opts.name || file.name || '未命名';
        let target = name;
        if (!opts.overwrite) {
          try {
            if (supported) target = await uniqueName(await getDir(path, true), name, false);
            else if (await this.exists(name)) {
              const dot = name.lastIndexOf('.');
              const base = dot > 0 ? name.slice(0, dot) : name;
              const ext = dot > 0 ? name.slice(dot) : '';
              for (let i = 1; i < 1000; i++) {
                if (!(await this.exists(`${base} (${i})${ext}`))) { target = `${base} (${i})${ext}`; break; }
              }
            }
          } catch { target = name; }
        }
        return this.write(target, file);
      },

      async mkdir(name) {
        guardWrite();
        const full = [...path, name];
        if (!supported) {
          mem.set(memKey(full), { name, kind: 'dir', mtime: Date.now() });
          return name;
        }
        const dir = await getDir(path, true);
        const finalName = await uniqueName(dir, name, true);
        await dir.getDirectoryHandle(finalName, { create: true });
        return finalName;
      },

      async remove(relPath) {
        guardWrite();
        const full = [...path, ...(Array.isArray(relPath) ? relPath : [relPath])];
        const name = full[full.length - 1];
        if (!supported) {
          const pre = memKey(full);
          for (const k of [...mem.keys()]) {
            if (k === pre || k.startsWith(pre + MEM_SEP)) mem.delete(k);
          }
          return true;
        }
        try {
          const dir = await getDir(full.slice(0, -1));
          await dir.removeEntry(name, { recursive: true });
          return true;
        } catch { return false; }
      },

      async clear() {
        guardWrite();
        if (!supported) {
          const pre = memKey(path) + MEM_SEP;
          for (const k of [...mem.keys()]) if (k.startsWith(pre)) mem.delete(k);
          return true;
        }
        try {
          const dir = await getDir(path);
          for await (const [name] of dir.entries()) {
            await dir.removeEntry(name, { recursive: true });
          }
          return true;
        } catch { return false; }
      },

      async getURL(name) {
        const f = await this.readPath([name]);
        return f ? URL.createObjectURL(f) : null;
      },
    };

    return api;
  }

  /* ---------------- 应用目录管理 ---------------- */
  function appPath(bundle) {
    return [SYSTEM_ROOT, APPDATA_DIR, bundle];
  }

  /** 安装时创建 /system/AppData/<bundle>/{assets,files,cache} */
  async function ensureAppDirs(bundle) {
    if (!bundle) return false;
    if (!supported) {
      for (const d of SUBDIRS) {
        mem.set(memKey([...appPath(bundle), d]), { name: d, kind: 'dir', mtime: Date.now() });
      }
      return true;
    }
    try {
      const appDir = await getDir(appPath(bundle), true);
      for (const d of SUBDIRS) await appDir.getDirectoryHandle(d, { create: true });
      return true;
    } catch (e) {
      console.warn('[AppData] ensureAppDirs 失败', bundle, e);
      return false;
    }
  }

  /* 惰性补建的去重表：同一 bundle 并发/重复访问只真正补建一次。
     失败不缓存（下次访问重试）；卸载时由 removeAppDir 清掉。 */
  const ensureOnce = new Map();

  function ensureOnceFor(bundle) {
    if (!bundle) return Promise.resolve(false);
    const cached = ensureOnce.get(bundle);
    if (cached) return cached;
    const p = ensureAppDirs(bundle).then(ok => {
      if (!ok) ensureOnce.delete(bundle);
      return ok;
    }, e => {
      ensureOnce.delete(bundle);
      console.warn('[AppData] 惰性补建失败', bundle, e);
      return false;
    });
    ensureOnce.set(bundle, p);
    return p;
  }

  /**
   * 查一个应用的数据目录现状：
   *   'ok'        目录齐全
   *   'partial'   目录在，但缺 assets/files/cache 中的某些子目录
   *   'missing'   目录不存在
   */
  async function appDirState(bundle) {
    if (!bundle) return 'missing';
    if (!supported) {
      const hasApp = mem.has(memKey(appPath(bundle)));
      const hasAll = SUBDIRS.every(d => mem.has(memKey([...appPath(bundle), d])));
      if (hasAll) return 'ok';
      return hasApp ? 'partial' : 'missing';
    }
    let appDir;
    try {
      appDir = await getDir(appPath(bundle));
    } catch {
      return 'missing';
    }
    let all = true;
    for (const d of SUBDIRS) {
      try { await appDir.getDirectoryHandle(d); }
      catch { all = false; }
    }
    return all ? 'ok' : 'partial';
  }

  /** 目录是否已存在且齐全（不创建） */
  async function hasAppDir(bundle) {
    return (await appDirState(bundle)) === 'ok';
  }

  /**
   * 收集「这台设备上确实存在的应用」包名，作为对账的完整清单。
   *
   * 为什么不能只用 installer.list()（Store）：
   *   1. 内置应用（天气/设置/文件管理…）走 registerMeta('builtin')，
   *      根本不进 installedApps，也从不经过 install()；
   *   2. 只存在于 IDB 的应用（Store 记录被清过、或从旧备份恢复的）
   *      在 installer.list() 里看不到。
   * 只查 Store 会漏掉这两类，正是「有的应用没建文件夹」的原因。
   *
   * 三路来源合并去重：
   *   - ZhuziAppInstaller.list()   安装记录（Store）
   *   - ZhuziAppCode.list()        应用代码库（IDB）
   *   - ZhuziApps.all()            注册表（含内置应用）
   */
  async function collectInstalledBundles() {
    const out = [];
    const push = b => {
      const s = String(b || '').trim();
      if (s && !out.includes(s)) out.push(s);
    };

    /* 1. Store 安装记录 */
    try {
      for (const r of (window.ZhuziAppInstaller?.list?.() || [])) push(r && r.bundle);
    } catch (e) { console.warn('[AppData] 读取安装记录失败', e); }

    /* 2. IDB 应用代码库 */
    try {
      const rows = await window.ZhuziAppCode?.list?.();
      for (const r of (rows || [])) push(r && r.bundle);
    } catch (e) { console.warn('[AppData] 读取应用代码库失败', e); }

    /* 3. 注册表（内置 + 已安装，已按设备过滤） */
    try {
      for (const a of (window.ZhuziApps?.all?.() || [])) push(a && (a.bundlename || a.bundle));
    } catch (e) { console.warn('[AppData] 读取应用注册表失败', e); }

    return out;
  }

  /**
   * ★ 对账补齐：凡是「已安装」但数据目录缺失/不全的应用，自动创建。
   *
   * 为什么需要：ensureAppDirs() 只在 install() 成功路径里调用，所以
   *   - 内置应用（weather / settings / files …）从不经过 install()；
   *   - 本模块出现之前就装好的应用；
   *   - 从旧备份/旧 IDB 恢复的应用；
   *   - 目录被外部删掉的应用
   * 都会「已安装但没有 /system/AppData/<bundle>」。开机 restore() 后
   * 调一次本函数即可全部补齐，幂等。
   *
   * @param {string[]} [bundles] 已安装包名列表；缺省/非数组 → 自动从
   *        collectInstalledBundles() 汇总（Store + IDB + 注册表）。
   * @returns {{checked:number, created:string[], failed:string[]}}
   */
  async function reconcile(bundles) {
    const out = { checked: 0, created: [], failed: [] };
    const list = Array.isArray(bundles) ? bundles : await collectInstalledBundles();
    const seen = new Set();
    for (const raw of list) {
      const bundle = String(raw || '').trim();
      if (!bundle || seen.has(bundle)) continue;
      seen.add(bundle);
      out.checked++;
      let state = 'missing';
      try { state = await appDirState(bundle); }
      catch { state = 'missing'; }
      if (state === 'ok') continue;
      /* 走同一条补建路径，顺带刷新惰性缓存 */
      ensureOnce.delete(bundle);
      const ok = await ensureOnceFor(bundle);
      if (ok) out.created.push(bundle);
      else out.failed.push(bundle);
    }
    if (out.created.length) {
      console.log(`[AppData] 已为 ${out.created.length} 个已安装应用补齐数据目录:`, out.created);
    }
    if (out.failed.length) {
      console.warn('[AppData] 以下应用数据目录补建失败:', out.failed);
    }

    /* ★ 反向对账：清理"应用已不存在"的孤儿数据目录。
       典型场景：包名从 com.wujios.* 改成 com.openzhuzi.* 后，
       旧包名的数据目录还留在 OPFS 里占空间。这里对比实际目录与有效 bundle 集合，
       只删除"确实没有任何安装/注册记录"的目录，绝不动仍在用的应用。 */
    try {
      const known = new Set(list.map(b => String(b || '').trim()).filter(Boolean));
      /* ★ 孤儿清理要「看所有设备」：同一浏览器同源下 iWuji 与 PC 共享
         OPFS /system/AppData，当前设备注册表会按 devices 过滤掉另一台设备
         专用的内置应用（如 devices:['pc'] 的终端/任务管理器），它们不在
         Store/IDB 里。若 known 只含当前设备清单，反向对账会把另一台设备
         已安装应用的数据目录误删。这里把全量内置应用清单并入 known。 */
      try {
        for (const a of (window.BUILTIN_APPS || [])) {
          const b = String((a && (a.bundlename || a.bundle)) || '').trim();
          if (b) known.add(b);
        }
      } catch { }
      let rootDir;
      try { rootDir = await getDir([SYSTEM_ROOT, APPDATA_DIR]); } catch { rootDir = null; }
      if (rootDir) {
        const orphans = [];
        for await (const [name, h] of rootDir.entries()) {
          if (h.kind === 'directory' && !known.has(name)) orphans.push(name);
        }
        for (const name of orphans) {
          try { await removeAppDir(name); out.removed = out.removed || []; out.removed.push(name); }
          catch (e) { console.warn('[AppData] 清理孤儿目录失败', name, e); }
        }
        if (out.removed && out.removed.length) {
          console.log(`[AppData] 已清理 ${out.removed.length} 个失效应用的数据目录:`, out.removed);
        }
      }
    } catch (e) { console.warn('[AppData] 孤儿目录对账异常', e); }

    return out;
  }

  /** 卸载时递归删除 /system/AppData/<bundle> */
  async function removeAppDir(bundle) {
    if (!bundle) return false;
    /* 清掉惰性补建缓存：否则卸载后再装回来时，缓存的「已建好」
       会让首次访问跳过补建。 */
    ensureOnce.delete(bundle);
    if (!supported) {
      const pre = memKey(appPath(bundle));
      for (const k of [...mem.keys()]) {
        if (k === pre || k.startsWith(pre + MEM_SEP)) mem.delete(k);
      }
      return true;
    }
    try {
      const appdataDir = await getDir([SYSTEM_ROOT, APPDATA_DIR], true);
      try { await appdataDir.getDirectoryHandle(bundle); }
      catch { return true; }         /* 不存在视为已清理 */
      await appdataDir.removeEntry(bundle, { recursive: true });
      return true;
    } catch (e) {
      console.warn('[AppData] removeAppDir 失败', bundle, e);
      return false;
    }
  }

  /** 确保 /system/AppData 存在（首次开机） */
  async function ensureSystem() {
    if (!supported) return false;
    try {
      const sys = await getDir([SYSTEM_ROOT], true);
      await sys.getDirectoryHandle(APPDATA_DIR, { create: true });
      return true;
    } catch (e) {
      console.warn('[AppData] ensureSystem 失败', e);
      return false;
    }
  }

  /**
   * 单个应用的 AppData 占用字节数（只读，不创建目录）。
   * 目录不存在 → 0。
   */
  async function appDataSize(bundle) {
    if (!bundle) return 0;
    const dir = makeDirApi(appPath(bundle), { readOnly: true });
    try { return await dir.size(); }
    catch (e) {
      console.warn('[AppData] appDataSize 失败', bundle, e);
      return 0;
    }
  }

  /**
   * 全部应用 AppData 的占用统计（只读）。
   * @returns {Promise<{total:number, apps:Record<string, number>}>}
   *   apps: { bundle: bytes }，只包含占用 > 0 或目录存在的应用
   */
  async function usageAll() {
    const out = { total: 0, apps: {} };
    if (!supported) return out;
    let rootDir;
    try { rootDir = await getDir([SYSTEM_ROOT, APPDATA_DIR]); }
    catch { return out; }             /* AppData 还没建 → 全 0 */
    try {
      for await (const [name, h] of rootDir.entries()) {
        if (h.kind !== 'directory') continue;
        const bytes = await appDataSize(name);
        out.apps[name] = bytes;
        out.total += bytes;
      }
    } catch (e) {
      console.warn('[AppData] usageAll 失败', e);
    }
    return out;
  }

  const apis = new Map();

  function forBundle(bundle) {
    if (apis.has(bundle)) return apis.get(bundle);
    const base = appPath(bundle);
    /* ★ autoCreate：应用一旦通过 AppData.for() 拿到目录对象，说明它已安装；
       缺目录就惰性补建，不再让 list()/read() 直接抛 NotFoundError。 */
    const dirApi = sub => makeDirApi([...base, sub], { autoCreate: true, bundle });
    const api = {
      bundle,
      path: {
        root: base.slice(),
        assets: [...base, 'assets'],
        files: [...base, 'files'],
        cache: [...base, 'cache'],
      },
      /** 应用私有文件目录（可读写；缺失自动创建） */
      getFilesDir() { return dirApi('files'); },
      /** 预留：静态资源目录（缺失自动创建） */
      getAssetsDir() { return dirApi('assets'); },
      /** 预留：临时缓存目录（缺失自动创建） */
      getCacheDir() { return dirApi('cache'); },
      /** 创建本应用的三个子目录 */
      ensure() { return ensureAppDirs(bundle); },
      /** 本应用数据目录现状：'ok' | 'partial' | 'missing' */
      state() { return appDirState(bundle); },
      /** 本应用 AppData 占用字节数（只读） */
      size() { return appDataSize(bundle); },
      /** 删除本应用全部数据目录 */
      remove() { return removeAppDir(bundle); },
    };
    apis.set(bundle, api);
    return api;
  }

  return {
    supported,

    for(bundle) { return forBundle(bundle); },

    /** 系统分区（只读浏览）：/system */
    system() { return makeDirApi([SYSTEM_ROOT], { readOnly: true }); },

    /** 任意 /system 下的只读目录 */
    systemDir(pathSegs) { return makeDirApi([SYSTEM_ROOT, ...(pathSegs || [])], { readOnly: true }); },

    ensureAppDirs,
    removeAppDir,
    ensureSystem,

    /** ★ 缺失 + 已安装 → 自动创建（开机对账用，幂等） */
    reconcile,
    collectInstalledBundles,
    appDirState,
    hasAppDir,

    /** 容量统计（只读，不会创建目录） */
    appDataSize,
    usageAll,

    SYSTEM_ROOT,
    APPDATA_DIR,
    SUBDIRS,

    /** 全部应用的 AppData 路径前缀，供文件管理器显示 */
    appPath,
  };
})();

/* 开机自检：确保 /system/AppData 存在（延迟到下一帧，避免和首屏争资源）。
   已安装应用的数据目录由 installer.restore() → AppData.reconcile() 补齐，
   这里只保证 AppData 根目录本身在。 */
if (window.AppData && window.AppData.supported) {
  setTimeout(() => { window.AppData.ensureSystem().catch(() => { }); }, 0);
}

/* ===== merged: lock-clock.js ===== */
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
     ZhuziLockClock.get()              -> 归一化配置（副本）
     ZhuziLockClock.set(patch)         -> 合并 + 清理 + 应用 + 持久化
     ZhuziLockClock.reset()            -> 恢复默认
     ZhuziLockClock.layout(el, cfg)    -> 按元素实际宽度计算字号/坐标（预览与锁屏共用）
     ZhuziLockClock.resolveColor()     -> 解析 auto 模式的最终颜色（异步）
     ZhuziLockClock.previewHTML(cfg)   -> 固定 09:41 的预览 DOM 字符串（不含外层）
     ZhuziLockClock.applyTo(el, cfg)   -> 把配置应用到某个 lock 容器
     ZhuziLockClock.init()             -> 绑定实时锁屏（#lockContent，自渲染三种布局）
     ZhuziLockClock.onChange(fn)       -> 配置变化订阅

   存储键：wujios:lockClock（Store 命名空间是 wujios:，这里直接用 localStorage）
   ========================================================= */
window.ZhuziLockClock = (function () {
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

  /* 当前主题的元信息：优先用 ZhuziTheme.current（最权威），
     再退回 Store。★ 不 fallback 到 pool[0]，否则永远是「牛逼蓝」。 */
  function currentThemeMeta() {
    let id = '';
    try { id = window.ZhuziTheme?.current || ''; } catch { }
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
        n.style.width = '';          /* 清掉 offset 等宽盒宽，避免污染 stack/normal */
        n.style.textAlign = '';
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

    /* ================= 等宽居中（用户要求） =================
       不再按「09:41」这组特定数字的墨迹来排版/居中：那样时间一变
       （如 11:00、00:01），墨迹边界不同，整体就会左右漂移。
       做法：把两位小时、两位分钟都放进「等宽单元格 cellW」，
       数字用 tabular-nums 天生等宽，盒宽固定、与具体数字无关；
       只做纵向 scaleY 拉高，X 方向绝不缩放。居中基于盒边界而非墨迹，
       因此任何时间数字都占据完全相同的宽度、稳定居中。 */
    const TOTAL_W = W * 0.86;
    const gapX = W * 0.012;
    const cellW = (TOTAL_W - gapX) / 2;       // 每个两位数字的等宽盒宽（px）
    /* wj-clock 字体 tabular 数字 advance = 0.5068em（wdth=25），
       两位 = 1.0137em。让字号放大后正好铺满盒子，不溢出也不留白。 */
    const ADV2 = 1.014;                        // 两位数字 advance（em，wdth=25 实测）
    const fs = cellW / ADV2;                   // 两位数字 advance 恰好 = cellW
    const ytfi = ytfiFor(clamp(c.height, 1.0, 1.6, 1.0));

    const setTimeStyle = n => {
      n.style.fontSize = fs + 'px';
      n.style.lineHeight = '1';
      n.style.fontWeight = weight;
      n.style.fontVariantNumeric = 'tabular-nums';
      n.style.textAlign = 'center';
      n.style.fontVariationSettings =
        `"YTFI" ${ytfi}, "wdth" ${WDTH_MIN}, "wght" ${weight}, "opsz" 14`;
      n.style.transform = `scale(1, ${sy})`;
      n.style.transformOrigin = 'center center';
    };
    setTimeStyle(hour);
    setTimeStyle(minu);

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

    /* 纵向 ink 偏移仍需要（数字按 sy 拉高）；X 方向改用固定等宽盒，
       不再用具体数字的墨迹左右边界，避免时间变化时居中漂移。 */
    const hInkT_v = off(ink.h[1], sy);
    const hInkB_v = off(ink.h[3], sy);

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

    /* --- X 方向：等宽单元格，与具体数字无关 ---
       hour / minu 各占 cellW 固定盒，盒内数字居中（tabular-nums）。
       盒宽相等 ⇒ 无论小时/分钟是什么数字，占位完全相同。 */
    const hourLeft = 0;                              // 小时盒左缘
    const hourRight = hourLeft + cellW;              // 小时盒右缘
    const minuLeft = hourRight + gapX;               // 分钟盒左缘
    const minuRight = minuLeft + cellW;              // 分钟盒右缘

    /* 星期贴在小时盒右侧，日期贴在分钟盒左侧（用真实文字宽度） */
    const weekLeft = hourRight + weekGapX;
    const dateLeft = minuLeft - dateGapX - dW;

    /* --- 整块水平居中：基于等宽盒 / 文字的真实包围盒，与墨迹无关 --- */
    const boxLeft = Math.min(hourLeft, minuLeft, weekLeft, dateLeft);
    const boxRight = Math.max(hourRight, minuRight, weekLeft + wW, dateLeft + dW);
    const baseX = (W - (boxRight - boxLeft)) / 2 - boxLeft;

    /* 数字盒本身宽度 = cellW，盒内居中 → 视觉中心 = 盒中心 */
    const setBox = (n, left) => setAbs(n, {
      left: (left + baseX) + 'px', top: (n === hour ? hourTop : minuTop) + 'px',
      width: cellW + 'px',
    });
    setBox(hour, hourLeft);
    setBox(minu, minuLeft);
    setAbs(weekEl, { left: (weekLeft + baseX) + 'px', top: weekTop + 'px' });
    setAbs(dateEl, { left: (dateLeft + baseX) + 'px', top: dateTop + 'px' });

    root.dataset.lkcBlockW = Math.round(boxRight - boxLeft);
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

/* ===== merged: file-opener.js ===== */
/* =========================================================
   file-opener.js —— 文件关联解析 + 启动

   不记录用户偏好：
     - 只有一个候选应用 → 直接打开
     - 多个候选 → 每次弹选择器，不记忆

   依赖：ZhuziApps / ZhuziAppLauncher / ZhuziToast（可选）
     ZhuziApps 必须暴露 supportsFile(app, file) —— 匹配声明
   被依赖：文件管理器 / 任何需要"打开文件"的应用
   ========================================================= */
window.ZhuziFileOpener = (() => {
  const ROLE_WEIGHT = { owner: 3, editor: 2, viewer: 1 };
  const ROLE_LABEL = { owner: '默认', editor: '可编辑', viewer: '查看' };

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function showToast(msg) {
    if (window.ZhuziToast?.show) {
      try { ZhuziToast.show(msg); return; } catch { }
    }
    console.warn('[file-opener]', msg);
  }

  function handlers(file) {
    if (!file) return [];

    const list = ZhuziApps.all()
      .filter(app => {
        const fileTypes = (app.fileTypes && app.fileTypes.length)
          ? app.fileTypes
          : (window.ZhuziAppInstaller?.get(app.bundlename)?.fileTypes || null);
        if (!fileTypes || !fileTypes.length) return false;
        return ZhuziApps.supportsFile({ fileTypes }, file);
      });

    const withRole = list.map(app => {
      const fileTypes = (app.fileTypes && app.fileTypes.length)
        ? app.fileTypes
        : (window.ZhuziAppInstaller?.get(app.bundlename)?.fileTypes || []);
      const rule = fileTypes.find(r => {
        const fake = { name: file.name };
        return ZhuziApps.supportsFile({ fileTypes: [r] }, fake);
      });
      return {
        bundle: app.bundlename,
        name: app.name || app.bundlename,
        icon: app.icon || '',
        role: rule?.role || 'viewer',
        roleWeight: ROLE_WEIGHT[rule?.role] || 0,
      };
    });

    return withRole.sort((a, b) => b.roleWeight - a.roleWeight);
  }

  let styleInjected = false;
  function ensureStyle() {
    if (styleInjected) return;
    styleInjected = true;

    const style = document.createElement('style');
    style.id = 'wjOpenerStyle';
    style.textContent = `
      .wj-opener-backdrop {
        position: absolute;
        inset: 0;
        z-index: 600;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 32px;
        background: rgba(0, 0, 0, .38);
        opacity: 0;
        transition: opacity .2s ease;
        pointer-events: auto;
      }
      .wj-opener-backdrop.is-show { opacity: 1; }

      .wj-opener-card {
        width: 100%;
        max-width: 360px;
        max-height: 80vh;
        display: flex;
        flex-direction: column;
        background: var(--wj-bg, #fff);
        color: var(--wj-text, #101828);
        border-radius: 20px;
        padding: 20px 16px 16px;
        box-shadow: 0 34px 84px rgba(0, 0, 0, .35), 0 3px 11px rgba(0, 0, 0, .15);
        transform: scale(.94);
        transition: transform .22s cubic-bezier(.2, .7, .3, 1);
      }
      .wj-opener-backdrop.is-show .wj-opener-card {
        transform: scale(1);
      }

      .wj-opener-title {
        font-size: var(--wj-fs-lg, 18px);
        font-weight: 700;
        text-align: center;
        margin-bottom: 6px;
      }
      .wj-opener-file {
        font-size: var(--wj-fs-sm, 14px);
        color: var(--wj-text-muted, #5b6478);
        text-align: center;
        margin-bottom: 14px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .wj-opener-list {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-bottom: 12px;
        -webkit-overflow-scrolling: touch;
      }

      .wj-opener-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 12px;
        border: 0;
        border-radius: 12px;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: var(--wj-fs-md, 16px);
        text-align: left;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background .12s;
      }
      .wj-opener-item:hover  { background: rgba(0, 0, 0, .06); }
      .wj-opener-item:active { background: rgba(0, 0, 0, .10); }

      .wj-opener-icon {
        flex: 0 0 auto;
        width: 36px;
        height: 36px;
        border-radius: 8px;
        object-fit: cover;
        background: var(--wj-bg-alt, #eef1f6);
        pointer-events: none;
      }
      .wj-opener-name {
        flex: 1 1 auto;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .wj-opener-role {
        flex: 0 0 auto;
        font-size: 12px;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(58, 111, 240, .12);
        color: var(--wj-primary, #3a6ff0);
      }

      .wj-opener-cancel {
        flex: 0 0 auto;
        height: 44px;
        border: 0;
        border-radius: 22px;
        background: transparent;
        color: var(--wj-text-muted, #5b6478);
        font: inherit;
        font-size: var(--wj-fs-md, 16px);
        font-weight: 500;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background .12s;
      }
      .wj-opener-cancel:hover  { background: rgba(0, 0, 0, .06); }
      .wj-opener-cancel:active { background: rgba(0, 0, 0, .10); }
    `;
    document.head.appendChild(style);
  }

  /* ---------- 弹选择器：返回 bundle 或 null ---------- */
  function pickApp(file) {
    const list = handlers(file);
    if (!list.length) return Promise.resolve(null);
    if (list.length === 1) return Promise.resolve(list[0].bundle);

    ensureStyle();

    return new Promise(resolve => {
      const host = window.OpenZhuzi.osRoot();

      const backdrop = document.createElement('div');
      backdrop.className = 'wj-opener-backdrop';

      const itemsHtml = list.map(a => {
        const roleLabel = ROLE_LABEL[a.role] || '';
        return `
          <button class="wj-opener-item" data-bundle="${esc(a.bundle)}" type="button">
            <img class="wj-opener-icon" src="${esc(a.icon)}" alt="">
            <span class="wj-opener-name">${esc(a.name)}</span>
            ${roleLabel ? `<span class="wj-opener-role">${esc(roleLabel)}</span>` : ''}
          </button>
        `;
      }).join('');

      backdrop.innerHTML = `
        <div class="wj-opener-card" role="dialog" aria-modal="true">
          <div class="wj-opener-title">打开方式</div>
          <div class="wj-opener-file">${esc(file.name)}</div>
          <div class="wj-opener-list">${itemsHtml}</div>
          <button class="wj-opener-cancel" type="button">取消</button>
        </div>
      `;

      host.appendChild(backdrop);

      /* 阻止触摸穿透 */
      const stop = e => e.stopPropagation();
      backdrop.addEventListener('touchstart', stop, { passive: true });
      backdrop.addEventListener('touchmove', stop, { passive: true });

      function close(value) {
        backdrop.classList.remove('is-show');
        setTimeout(() => {
          if (backdrop.parentNode) backdrop.remove();
        }, 220);
        resolve(value);
      }

      backdrop.addEventListener('click', e => {
        const item = e.target.closest('.wj-opener-item');
        if (item) {
          close(item.dataset.bundle || null);
          return;
        }
        if (e.target === backdrop || e.target.closest('.wj-opener-cancel')) {
          close(null);
        }
      });

      backdrop.addEventListener('keydown', e => {
        if (e.key === 'Escape') close(null);
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => backdrop.classList.add('is-show'));
      });
    });
  }

  /* ---------- 打开文件 ---------- */
  /**
   * @param {object} file  { path: [...], name, mime }
   * @param {object} opts
   *   - bundle:   强制指定应用（跳过选择器）
   *   - fallback: 无应用可开时降级回调 (file) => boolean
   * @returns {Promise<boolean>}
   */
  async function open(file, opts = {}) {
    if (!file || !Array.isArray(file.path) || !file.path.length) return false;

    const { bundle, fallback = null } = opts;

    let target = bundle;

    if (!target) {
      const list = handlers(file);

      if (list.length === 0) {
        if (typeof fallback === 'function') return fallback(file);
        showToast('没有应用可以打开此文件');
        return false;
      }

      if (list.length === 1) {
        target = list[0].bundle;
      } else {
        target = await pickApp(file);
        if (!target) return false;   // 用户取消
      }
    }

    try {
      ZhuziAppLauncher.open(target, { file });
      return true;
    } catch (e) {
      console.error('[file-opener] launch failed', target, e);
      showToast('启动应用失败');
      return false;
    }
  }

  return {
    handlers,
    open,
    pickApp,
  };
})();

/* ===== merged: installer.js ===== */
/* =========================================================
   installer.js —— 已安装应用的安装 / 更新 / 卸载 / 列表

   目标设备字段（原名 platforms）：
     - 统一使用 devices: ['iwuji','pc']（wujios→iwuji，zhuzios→pc）
     - 写入侧只写 devices
     - 读取侧通过 ZhuziDevices.normalizeDevices 兼容旧 platforms
     - 无 devices / 空数组 → 视为全设备
     - 启动时 restore() 会自动把持久化数据（Store + IDB）
       里的 platforms 迁移为 devices 并回写（见 device-compat.js）
   ========================================================= */
window.ZhuziAppInstaller = (() => {
  const KEY = 'installedApps';
  let migrationDone = false;

  /* ★ 关闭「正在运行的应用」的钩子，由宿主 Shell 注入。
     更新/卸载前必须调用：否则应用页面正持有旧代码的函数/mount 副作用，
     换掉脚本后会残留。Shell 负责彻底销毁（前台 dispose / 后台 kill / 窗口 close），
     这些路径已包含 onShutdown + unloadAppCode。 */
  let runningAppCloser = null;
  function setRunningAppCloser(fn) {
    runningAppCloser = typeof fn === 'function' ? fn : null;
  }
  async function closeRunning(bundle) {
    if (!bundle || !runningAppCloser) return;
    try { await runningAppCloser(bundle); }
    catch (e) { console.warn('[installer] closeRunning', bundle, e); }
  }

  /* ---------- 版本比较 ---------- */
  function cmpVer(a, b) {
    const pa = String(a || '0').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b || '0').split('.').map(n => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const x = pa[i] || 0, y = pb[i] || 0;
      if (x !== y) return x < y ? -1 : 1;
    }
    return 0;
  }

  /* ---------- 内部工具 ---------- */
  function readAll() {
    const list = Store.get(KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function writeAll(list) {
    Store.set(KEY, list);
  }

  /** 取规范 devices 数组（兼容旧 platforms），缺失/空 → null */
  function pickDevices(obj) {
    const D = window.ZhuziDevices;
    if (D?.normalizeDevices) {
      return D.normalizeDevices(obj);
    }
    const p = Array.isArray(obj?.devices) && obj.devices.length
      ? obj.devices
      : (Array.isArray(obj?.platforms) && obj.platforms.length ? obj.platforms : null);
    if (!p) return null;
    return p.map(v => v === 'wujios' ? 'iwuji' : v === 'zhuzios' ? 'pc' : v);
  }

  function metaFromRecord(rec) {
    const meta = {
      bundlename: rec.bundle,
      name: rec.name,
      icon: rec.icon,
      version: rec.version,
      author: rec.author,
      description: rec.description,
      src: rec.src,
    };
    const d = pickDevices(rec);
    if (d) meta.devices = d;
    if (Array.isArray(rec.fileTypes) && rec.fileTypes.length) {
      meta.fileTypes = rec.fileTypes.slice();
    }
    return meta;
  }

  function recordFromMeta(meta) {
    const bundle = meta.bundle || meta.bundlename;
    const rec = {
      bundle,
      name: meta.name || bundle,
      icon: meta.icon || '',
      version: meta.version || '1.0.0',
      author: meta.author || '',
      description: meta.description || '',
      src: meta.src || meta._src || '',
      installedAt: Date.now(),
    };
    const d = pickDevices(meta);
    if (d) rec.devices = d;
    if (Array.isArray(meta.fileTypes) && meta.fileTypes.length) {
      rec.fileTypes = meta.fileTypes.slice();
    }
    return rec;
  }

  function idbMetaFromMeta(meta, bundle) {
    const m = {
      name: meta.name || bundle,
      icon: meta.icon || '',
      author: meta.author || '',
      description: meta.description || '',
    };
    const d = pickDevices(meta);
    if (d) m.devices = d;
    if (Array.isArray(meta.fileTypes) && meta.fileTypes.length) {
      m.fileTypes = meta.fileTypes.slice();
    }
    return m;
  }

  /* ---------- 对外 API ---------- */
  return {
    setRunningAppCloser,

    list() { return readAll().slice(); },

    /** 当前设备可见的已安装记录（供 PC 的"已安装管理"用） */
    listForCurrentDevice() {
      const api = window.ZhuziDevices;
      const cur = api?.currentDevice?.() || 'iwuji';
      return readAll().filter(a => {
        if (api?.deviceAllowed) return api.deviceAllowed(a, cur);
        const d = pickDevices(a);
        return !d || d.includes(cur);
      });
    },
    /* 历史别名，保留避免外部调用失效 */
    listForCurrentPlatform() { return this.listForCurrentDevice(); },

    get(bundle) {
      return readAll().find(a => a.bundle === bundle) || null;
    },

    has(bundle) {
      return readAll().some(a => a.bundle === bundle);
    },

    getVersion(bundle) {
      const rec = this.get(bundle);
      return rec ? rec.version : null;
    },

    /* ---------- 安装 / 更新 ---------- */
    async install(meta, { force = false, code = null } = {}) {
      if (!meta) throw new Error('installer.install: missing meta');

      const bundle = meta.bundle || meta.bundlename;
      const src = meta.src || meta._src;
      if (!bundle) throw new Error('installer.install: missing bundle');
      if (!src && code == null) throw new Error('installer.install: missing src/code');

      const nextVersion = meta.version || '1.0.0';
      const existing = this.get(bundle);

      /* ★ 更新正在运行的已安装应用：先彻底杀死，清掉旧代码的 mount 副作用、
         模块级状态和 script 节点，避免换脚本后残留泄漏。 */
      if (existing && ZhuziApps.isInstalled(bundle)) {
        await closeRunning(bundle);
      }

      if (existing && !force) {
        const c = cmpVer(existing.version, nextVersion);
        if (c === 0) {
          /* 版本没变，但可能上次安装时数据目录没建成功（或目录被删）
             → 仍然补建一次，保证「已安装 = 有数据目录」 */
          try { await window.AppData?.ensureAppDirs?.(bundle); } catch { }
          return { ok: false, action: 'noop', version: existing.version };
        }
        if (c > 0) {
          try { await window.AppData?.ensureAppDirs?.(bundle); } catch { }
          return { ok: false, action: 'newer-local', version: existing.version };
        }
      }

      const nextDevices = pickDevices(meta) || pickDevices(existing) || null;
      const nextFileTypes = Array.isArray(meta.fileTypes) && meta.fileTypes.length
        ? meta.fileTypes.slice()
        : (existing?.fileTypes ? existing.fileTypes.slice() : null);

      /* 取代码 */
      let codeText;
      if (code != null) {
        codeText = code;
      } else if (src.startsWith('idb://')) {
        const rec = await ZhuziAppCode.get(bundle);
        if (!rec) return { ok: false, action: 'idb-failed', error: new Error('IDB 中不存在代码') };
        codeText = rec.code;
      } else {
        try {
          const r = await fetch(window.OpenZhuzi.resolve(src), { cache: 'no-store' });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          codeText = await r.text();
        } catch (e) {
          return { ok: false, action: 'fetch-failed', error: e };
        }
      }

      /* 原子写 IDB */
      try {
        await ZhuziAppCode.upsert({
          bundle,
          version: nextVersion,
          code: codeText,
          meta: idbMetaFromMeta(
            {
              ...meta,
              devices: nextDevices || undefined,
              platforms: undefined,       /* 屏蔽调用方残留的旧字段，避免回退读取 */
              fileTypes: nextFileTypes || undefined,
            },
            bundle
          ),
          savedAt: Date.now(),
        });
      } catch (e) {
        return { ok: false, action: 'idb-failed', error: e };
      }

      /* 写 Store */
      const record = recordFromMeta({
        ...meta,
        bundle,
        src: `idb://${bundle}`,
        version: nextVersion,
        devices: nextDevices || undefined,
        platforms: undefined,       /* 屏蔽调用方残留的旧字段，避免回退读取 */
      });
      if (existing) record.installedAt = existing.installedAt || Date.now();

      const list = readAll();
      const idx = list.findIndex(a => a.bundle === bundle);
      if (idx >= 0) list[idx] = record; else list.push(record);
      writeAll(list);

      /* 清 loader 缓存 + 重注册 */
      try { ZhuziAppLoader.invalidate(`idb://${bundle}`); } catch { }

      if (ZhuziApps.isInstalled(bundle)) {
        try { ZhuziApps.shutdownOne(bundle); } catch { }
        ZhuziApps.unregister(bundle);
      }

      /* ★ 用最终 devices 决定是否要注册（别的设备的应用只写数据、不注册） */
      const finalMeta = { ...metaFromRecord(record), src: `idb://${bundle}` };
      if (ZhuziApps.deviceAllowed(finalMeta)) {
        ZhuziApps.registerMeta(finalMeta, 'installed');
      }

      /* ★ 应用数据目录：安装/更新时确保 /system/AppData/<bundle>/{assets,files,cache} */
      try { await window.AppData?.ensureAppDirs?.(bundle); }
      catch (e) { console.warn('[installer] ensureAppDirs failed', bundle, e); }

      return { ok: true, action: existing ? 'updated' : 'installed', version: nextVersion };
    },

    /* ---------- 卸载 ---------- */
    async uninstall(bundle) {
      if (!bundle) return false;
      if (!this.has(bundle)) return false;

      /* ★ 卸载前先彻底杀死正在运行的应用（前台 + 后台多任务卡片）。
         否则应用 DOM/nav 还挂在后台列表里，桌面卸载后仍能在多任务看到它。 */
      await closeRunning(bundle);

      const list = readAll();
      const rec = list.find(a => a.bundle === bundle);
      const src = rec?.src || '';

      writeAll(list.filter(a => a.bundle !== bundle));

      try { ZhuziApps.shutdownOne(bundle); }
      catch (e) { console.warn('[installer] shutdownOne', bundle, e); }

      try { await AppStorage.uninstall(bundle); }
      catch (e) { console.warn('[installer] AppStorage.uninstall failed', bundle, e); }

      /* ★ 递归删除 /system/AppData/<bundle>（assets/files/cache 全清） */
      try { await window.AppData?.removeAppDir?.(bundle); }
      catch (e) { console.warn('[installer] removeAppDir failed', bundle, e); }

      try { await ZhuziAppCode.remove(bundle); }
      catch (e) { console.warn('[installer] IDB remove failed', bundle, e); }

      try {
        if (window.ZhuziNotification?.clearByBundle) {
          ZhuziNotification.clearByBundle(bundle);
        }
      } catch (e) { console.warn('[installer] 清理通知失败', bundle, e); }

      if (window.DesktopLayout?.removeApp) {
        DesktopLayout.removeApp(bundle);
      }

      if (window.ZhuziAppLoader?.invalidate) {
        const target = src || `idb://${bundle}`;
        try { ZhuziAppLoader.invalidate(target); } catch { }
      }

      ZhuziApps.unregister(bundle);
      return true;
    },

    /* ---------- 启动恢复 ---------- */
    async restore() {

      /* =========================================================
         ★ 包名 + 数据迁移：com.wujios.* → com.openzhuzi.*
         门禁（按用户约定）：
           - 无 lastbootversion（全新安装、数据干净）        → 不迁移
           - lastbootversion < 2.0.101（不含 2.0.101）      → 执行迁移
           - lastbootversion >= 2.0.101                     → 不迁移
         迁移范围：localStorage 安装记录、ZhuziAppCode(IDB)、
                   AppStorage(IDB wujios-appdata 的 bundle 字段)、
                   OPFS /system/AppData/<bundle> 数据目录。
         只在 restore() 里执行一次；幂等，重复执行无副作用。
         ========================================================= */
      try {
        const LB_KEY_W = 'wujios.lastbootversion';
        const LB_KEY_Z = 'zhuzios.lastbootversion';
        const rawLast = Store.get(LB_KEY_W, null) ?? Store.get(LB_KEY_Z, null);

        /* 首次启动（数据干净）或已 >= 2.0.101 → 静默跳过，不输出任何日志 */
        if (rawLast != null && cmpVer(rawLast, '2.0.101') < 0) {
          const OLD_PREFIX = 'com.wujios.';
          const NEW_PREFIX = 'com.openzhuzi.';
          const renameBundle = b => (typeof b === 'string' && b.startsWith(OLD_PREFIX))
            ? NEW_PREFIX + b.slice(OLD_PREFIX.length) : b;

          /* --- 1) localStorage 安装记录 --- */
          const storeList0 = readAll();
          let storeChanged = false;
          const storeMigrated = [];
          for (const rec of storeList0) {
            if (!rec || typeof rec.bundle !== 'string') { storeMigrated.push(rec); continue; }
            const nb = renameBundle(rec.bundle);
            if (nb !== rec.bundle) { storeChanged = true; storeMigrated.push(Object.assign({}, rec, { bundle: nb })); }
            else storeMigrated.push(rec);
          }
          if (storeChanged) {
            const byBundle = new Map();
            for (const r of storeMigrated) {
              const prev = byBundle.get(r.bundle);
              if (!prev || cmpVer(prev.version, r.version) < 0) byBundle.set(r.bundle, r);
            }
            writeAll([...byBundle.values()]);
            console.log('[migrate] 已迁移 localStorage 安装记录 com.wujios.* → com.openzhuzi.*');
          }

          /* --- 2) ZhuziAppCode（IndexedDB wujios-appcode / apps） --- */
          const rows = await ZhuziAppCode.list();
          for (const r of rows) {
            if (!r || typeof r.bundle !== 'string') continue;
            const nb = renameBundle(r.bundle);
            if (nb === r.bundle) continue;
            const exists = await ZhuziAppCode.get(nb);
            if (!exists || cmpVer(exists.version, r.version) < 0) {
              await ZhuziAppCode.upsert(Object.assign({}, r, { bundle: nb }));
            }
            await ZhuziAppCode.remove(r.bundle);
          }

          /* --- 3) AppStorage（IndexedDB wujios-appdata / kv，keyPath [bundle,key]） --- */
          try {
            const db = await new Promise((resolve, reject) => {
              const rq = indexedDB.open('wujios-appdata', 1);
              rq.onsuccess = () => resolve(rq.result);
              rq.onerror = () => reject(rq.error);
            });
            const oldRows = await new Promise((resolve, reject) => {
              const rq = db.transaction('kv', 'readonly').objectStore('kv').getAll();
              rq.onsuccess = () => resolve(rq.result || []);
              rq.onerror = () => reject(rq.error);
            });
            const toDelete = [];
            for (const row of oldRows) {
              const nb = renameBundle(row && row.bundle);
              if (!nb || nb === row.bundle) continue;
              await new Promise((resolve, reject) => {
                const st = db.transaction('kv', 'readwrite').objectStore('kv');
                st.put(Object.assign({}, row, { bundle: nb }));
                st.transaction.oncomplete = () => resolve();
                st.transaction.onerror = () => reject(st.transaction.error);
              });
              toDelete.push([row.bundle, row.key]);
            }
            if (toDelete.length) {
              await new Promise((resolve, reject) => {
                const st = db.transaction('kv', 'readwrite').objectStore('kv');
                for (const k of toDelete) st.delete(k);
                st.transaction.oncomplete = () => resolve();
                st.transaction.onerror = () => reject(st.transaction.error);
              });
              console.log('[migrate] 已迁移 AppStorage(IndexedDB) ' + toDelete.length + ' 条记录');
            }
            db.close();
          } catch (e) { console.warn('[migrate] AppStorage IDB 迁移失败', e); }

          /* --- 4) OPFS /system/AppData/<bundle> 数据目录 --- */
          try {
            if (navigator.storage && navigator.storage.getDirectory) {
              const root = await navigator.storage.getDirectory();
              const sys = await root.getDirectoryHandle('system', { create: false });
              const appdata = await sys.getDirectoryHandle('AppData', { create: false });
              for await (const [name, handle] of appdata.entries()) {
                const nb = renameBundle(name);
                if (nb === name || handle.kind !== 'directory') continue;
                if (!(await ZhuziAppCode.get(nb))) continue;   /* 新包没代码就不搬，避免产生孤儿 */
                try {
                  if (await appdata.getDirectoryHandle(nb).catch(() => null)) continue; /* 目标已存在，不覆盖 */
                } catch { }
                /* 目录改名：OPFS 无 rename，复制条目后删除旧目录 */
                const srcDir = handle;
                const dstDir = await appdata.getDirectoryHandle(nb, { create: true });
                for await (const [n, h] of srcDir.entries()) {
                  if (h.kind === 'file') {
                    const nf = await dstDir.getFileHandle(n, { create: true });
                    const w = await nf.createWritable();
                    await w.write(await (await h.getFile()).arrayBuffer());
                    await w.close();
                  } else {
                    const nd = await dstDir.getDirectoryHandle(n, { create: true });
                    const copyDir = async (s, d) => {
                      for await (const [nn, hh] of s.entries()) {
                        if (hh.kind === 'file') {
                          const f2 = await d.getFileHandle(nn, { create: true });
                          const w2 = await f2.createWritable();
                          await w2.write(await (await hh.getFile()).arrayBuffer());
                          await w2.close();
                        } else {
                          await copyDir(hh, await d.getDirectoryHandle(nn, { create: true }));
                        }
                      }
                    };
                    await copyDir(h, nd);
                  }
                }
                await appdata.removeEntry(name, { recursive: true });
                console.log('[migrate] 已迁移 OPFS 数据目录 ' + name + ' → ' + nb);
              }
            }
          } catch (e) { console.warn('[migrate] OPFS 数据目录迁移失败', e); }

          /* --- 5) 桌面布局 desktopLayout：槽位里的 bundle 同步改名 ---
             若不迁移，槽位仍是 com.wujios.*，restore 后 normalizeSlots()
             会把它们当幽灵图标清空，seedFromRegistry() 再把应用塞进空槽，
             造成「升级后系统应用图标位置变了」。这里就地改名，位置完全保留。 */
          try {
            const layout = Store.get('desktopLayout', null);
            if (layout && Array.isArray(layout.pages)) {
              let layoutChanged = false;
              for (const page of layout.pages) {
                if (!page || !Array.isArray(page.slots)) continue;
                for (let i = 0; i < page.slots.length; i++) {
                  const nb = renameBundle(page.slots[i]);
                  if (nb !== page.slots[i]) {
                    page.slots[i] = nb;
                    layoutChanged = true;
                  }
                }
              }
              if (layoutChanged) {
                Store.set('desktopLayout', layout);
                console.log('[migrate] 已迁移 desktopLayout 图标槽位 com.wujios.* → com.openzhuzi.*');
              }
            }
          } catch (e) { console.warn('[migrate] desktopLayout 迁移失败', e); }
        }
      } catch (e) { console.warn('[migrate] 数据迁移异常', e); }

      /* ★ 自动迁移：把持久化数据里的 platforms 改成 devices（幂等） */
      if (!migrationDone && window.ZhuziDevices?.migrateAll) {
        migrationDone = true;
        try { await ZhuziDevices.migrateAll(); }
        catch (e) { console.warn('[installer] devices 迁移失败', e); }
      }

      let idbRecords = [];
      try {
        idbRecords = await ZhuziAppCode.list();
      } catch (e) {
        console.warn('[installer] IDB list failed', e);
      }

      const idbMap = new Map();
      for (const r of idbRecords) idbMap.set(r.bundle, r);

      const storeList = readAll();
      const seen = new Set();
      const newRecords = [];
      const legacyRecords = [];

      /* 处理 Store 里已有的 */
      for (const rec of storeList) {
        if (!rec?.bundle) continue;
        seen.add(rec.bundle);

        const idbRec = idbMap.get(rec.bundle);

        if (idbRec) {
          const devices = pickDevices(rec) || pickDevices(idbRec.meta) || null;

          const fileTypes = (Array.isArray(rec.fileTypes) && rec.fileTypes.length)
            ? rec.fileTypes
            : (Array.isArray(idbRec.meta?.fileTypes) ? idbRec.meta.fileTypes : null);

          const src = (rec.src && rec.src.startsWith('idb://'))
            ? rec.src
            : `idb://${rec.bundle}`;

          const meta = {
            bundlename: rec.bundle,
            name: rec.name || idbRec.meta?.name || rec.bundle,
            icon: rec.icon || idbRec.meta?.icon || '',
            version: idbRec.version,
            author: rec.author || idbRec.meta?.author || '',
            description: rec.description || idbRec.meta?.description || '',
            src,
          };
          if (devices) meta.devices = devices;
          if (fileTypes) meta.fileTypes = fileTypes;

          ZhuziApps.registerMeta(meta, 'installed');

          if (!rec.devices && devices) {
            rec.devices = devices;
          }
          if (!rec.fileTypes && fileTypes) {
            rec.fileTypes = fileTypes.slice();
          }
          /* 顺手清掉本记录里可能残留的旧字段 */
          if (Object.prototype.hasOwnProperty.call(rec, 'platforms')) {
            delete rec.platforms;
          }
        } else if (rec.src) {
          ZhuziApps.registerMeta(metaFromRecord(rec), 'installed');
          if (!rec.src.startsWith('idb://')) {
            legacyRecords.push(rec);
          }
        }
      }

      /* IDB 里有、Store 里没有的 */
      for (const rec of idbRecords) {
        if (seen.has(rec.bundle)) continue;

        const devices = pickDevices(rec.meta) || null;
        const fileTypes = (Array.isArray(rec.meta?.fileTypes) && rec.meta.fileTypes.length)
          ? rec.meta.fileTypes
          : null;

        const meta = {
          bundlename: rec.bundle,
          name: rec.meta?.name || rec.bundle,
          icon: rec.meta?.icon || '',
          version: rec.version,
          author: rec.meta?.author || '',
          description: rec.meta?.description || '',
          src: `idb://${rec.bundle}`,
        };
        if (devices) meta.devices = devices;
        if (fileTypes) meta.fileTypes = fileTypes;
        ZhuziApps.registerMeta(meta, 'installed');

        const newRec = {
          ...recordFromMeta(meta),
          installedAt: rec.savedAt || Date.now(),
        };
        newRecords.push(newRec);
      }

      /* ★ 一次写完，不要分两次 writeAll：
         先 writeAll([...readAll(), ...newRecords]) 再 writeAll(storeList)
         会把刚补进去的 newRecords 整体覆盖掉（storeList 是开头读的旧数组），
         导致「只在 IDB 里、Store 里没有」的应用每次开机都被重新发现、
         却永远写不回 Store —— 而 AppData 对账正是靠 Store 的安装记录。
         这里合并成最终列表，只写一次。 */
      const finalList = storeList.slice();
      for (const rec of newRecords) {
        if (!finalList.some(a => a && a.bundle === rec.bundle)) finalList.push(rec);
      }
      writeAll(finalList);

      /* ★ 数据目录对账：凡是「已安装」但 /system/AppData/<bundle> 缺失
         → 自动补建。此时 Store/IDB/注册表都已就绪，所以不传参，
         让 AppData 自己汇总三路来源（Store + IDB + 注册表）：
         内置应用不在 installedApps 里，只传 Store 清单会漏掉它们。 */
      try {
        const r = await window.AppData?.reconcile?.();
        if (r && r.created && r.created.length) {
          console.log(`[installer] 已为 ${r.created.length} 个应用补齐数据目录`);
        }
      } catch (e) {
        console.warn('[installer] AppData.reconcile failed', e);
      }

      return { newRecords, legacyRecords };
    },

    /* ---------- 旧 URL src 迁移到 IDB ---------- */
    async migrateLegacyToIdb(records) {
      if (!Array.isArray(records) || !records.length) return 0;

      let migrated = 0;
      for (const rec of records) {
        if (!rec?.bundle || !rec.src) continue;
        if (rec.src.startsWith('idb://')) continue;

        try {
          const existing = await ZhuziAppCode.get(rec.bundle);
          if (existing) {
            const list = readAll();
            const idx = list.findIndex(a => a.bundle === rec.bundle);
            if (idx >= 0) {
              list[idx] = { ...list[idx], src: `idb://${rec.bundle}` };
              writeAll(list);
            }
            migrated++;
            continue;
          }
        } catch { }

        let code;
        try {
          const r = await fetch(rec.src, { cache: 'no-store' });
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          code = await r.text();
        } catch (e) {
          console.warn('[installer] 迁移 fetch 失败，跳过', rec.bundle, e.message);
          continue;
        }

        try {
          const idbMeta = {
            name: rec.name || rec.bundle,
            icon: rec.icon || '',
            author: rec.author || '',
            description: rec.description || '',
          };
          const d = pickDevices(rec);
          if (d) idbMeta.devices = d;

          await ZhuziAppCode.upsert({
            bundle: rec.bundle,
            version: rec.version || '1.0.0',
            code,
            meta: idbMeta,
            savedAt: Date.now(),
          });
        } catch (e) {
          console.warn('[installer] 迁移写 IDB 失败，跳过', rec.bundle, e.message);
          continue;
        }

        const list = readAll();
        const idx = list.findIndex(a => a.bundle === rec.bundle);
        if (idx >= 0) {
          list[idx] = { ...list[idx], src: `idb://${rec.bundle}` };
          writeAll(list);
        }
        migrated++;
      }

      return migrated;
    },

    async pruneMissing() { return 0; },
    cmpVer,
  };
})();

/* ===== merged: overlay.js ===== */
/* =========================================================
   overlay.js —— 全局覆盖层（应用级 overlay）
   ========================================================= */
window.ZhuziOverlay = (() => {
  let hostEl = null;
  const stack = [];

  function ensureHost() {
    if (hostEl && hostEl.isConnected) return hostEl;
    hostEl = document.createElement('div');
    hostEl.id = 'wjOverlayHost';
    hostEl.style.cssText =
      'position:absolute;inset:0;z-index:900;display:none;touch-action:none;';

    const ALLOW = '.ov-slider, .ov-slider__knob, [data-overlay-interactive]';

    const stop = ev => {
      const t = ev.target;
      if (t && t.closest && t.closest(ALLOW)) return;
      if (ev.cancelable) ev.preventDefault();
      ev.stopPropagation();
    };

    hostEl.addEventListener('touchstart', stop, { capture: true, passive: false });
    hostEl.addEventListener('touchmove',  stop, { capture: true, passive: false });
    hostEl.addEventListener('pointerdown', stop, { capture: true, passive: false });
    hostEl.addEventListener('pointermove', stop, { capture: true, passive: false });
    hostEl.addEventListener('contextmenu', ev => ev.preventDefault());

    (window.OpenZhuzi.osRoot()).appendChild(hostEl);
    return hostEl;
  }

  async function open(q) {
    if (!q || !q.bundlename || !q.name) return false;

    let app = ZhuziApps.get(q.bundlename);
    if (!app) return false;

    if (app._metaOnly) {
      if (!app._src) return false;
      try {
        await ZhuziAppLoader.load(app._src, app.version);
      } catch (e) {
        console.error('[ZhuziOverlay] 加载失败', q.bundlename, e);
        return false;
      }
      app = ZhuziApps.get(q.bundlename);
    }

    if (!app || !Array.isArray(app.overlays)) return false;

    const def = app.overlays.find(o => o.name === q.name);
    if (!def) {
      console.warn('[ZhuziOverlay] 未找到 overlay:', q.name);
      return false;
    }

    const host = ensureHost();
    const el = document.createElement('div');
    el.className = 'wj-overlay';
    el.style.cssText = 'position:absolute;inset:0;';

    if (app.styles) {
      const st = document.createElement('style');
      st.textContent = app.styles;
      el.appendChild(st);
    }

    if (def.render) el.insertAdjacentHTML('beforeend', def.render(q.data || {}));

    host.appendChild(el);
    host.style.display = 'block';
    window.OpenZhuzi.osRoot()?.classList.add('has-overlay');

    const entry = { app, def, el, data: q.data || {} };
    stack.push(entry);

    requestAnimationFrame(() => {
      try { def.mount?.(el, { data: entry.data, close: close }); }
      catch (e) { console.error('[ZhuziOverlay] mount 失败', e); }
    });

    return true;
  }

  function close() {
    const entry = stack.pop();
    if (!entry) return false;
    try { entry.def.unmount?.(entry.el); } catch (e) { console.error(e); }
    entry.el.remove();
    if (!stack.length) {
      if (hostEl) hostEl.style.display = 'none';
      window.OpenZhuzi.osRoot()?.classList.remove('has-overlay');
    }
    return true;
  }

  function closeAll() { while (stack.length) close(); }

  return {
    open,
    close,
    closeAll,
    get isOpen() { return stack.length > 0; },
  };
})();

/* ===== merged: notification.js ===== */
/* =========================================================
   notification.js —— 通知数据 + 通知中心 UI + 横幅

   面板容器（backdrop + track + 两个 pane）由 PanelSystem 负责，
   本模块只负责：
     - 通知数据（Store 持久化）
     - 通知列表渲染 / 横滑删除 / 点击拉起
     - 顶部时间日期刷新
     - 横幅通知（3 秒自动消失 / 左右滑关闭 / 上滑打开通知中心 / 点击拉起）
   ========================================================= */
window.ZhuziNotification = (() => {
  const DAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  const listeners = new Set();

  let osEl = null;
  let launchApp = null;

  /* ★ 横幅是否支持手势；桌面版传 false → 纯展示、点击打开、3 秒自动消失 */
  let bannerInteractive = true;

  /* =========================================================
     数据层 —— 内存态，不持久化
     页面刷新 / 开机后全部清空
     ========================================================= */
  let memList = [];

  function loadAll() {
    return memList;
  }

  function saveAll(list) {
    memList = Array.isArray(list) ? list : [];
    listeners.forEach(fn => {
      try { fn(memList); } catch (e) { console.error(e); }
    });
  }

  function sameKey(n, b, i) {
    return n.bundlename === b && String(n.id) === String(i);
  }

  function publish(opts) {
    if (!opts || !opts.bundlename) return false;
    const id = opts.id === undefined ? Date.now() : opts.id;

    const list = loadAll();
    const idx = list.findIndex(n => sameKey(n, opts.bundlename, id));

    const next = {
      bundlename: opts.bundlename,
      id,
      title: String(opts.title || ''),
      content: String(opts.content || ''),
      showtime: opts.showtime !== false,
      notifyuser: !!opts.notifyuser,
      clickparams: opts.clickparams || {},
    };

    let record;

    if (idx >= 0) {
      const prev = list[idx];
      /* 内容完全相同 → 不刷新 UI */
      if (prev.title === next.title &&
        prev.content === next.content &&
        prev.showtime === next.showtime &&
        JSON.stringify(prev.clickparams) === JSON.stringify(next.clickparams)) {
        return true;
      }
      record = { ...prev, ...next, time: Date.now() };
      list[idx] = record;
    } else {
      record = { ...next, time: Date.now() };
      list.unshift(record);
    }

    saveAll(list);

    if (record.notifyuser) banner(record);
    return true;
  }

  function unpublish(q) {
    if (!q || !q.bundlename) return false;
    const list = loadAll();
    const filtered = list.filter(n => !sameKey(n, q.bundlename, q.id));
    if (filtered.length === list.length) return false;
    saveAll(filtered);
    return true;
  }

  function clearAll() { saveAll([]); }

  function clearByBundle(bundle) {
    if (!bundle) return 0;
    const list = loadAll();
    const filtered = list.filter(n => n.bundlename !== bundle);
    const removed = list.length - filtered.length;
    if (removed > 0) saveAll(filtered);
    return removed;
  }

  function all() { return loadAll(); }

  function existing(q) {
    if (!q || !q.bundlename) return false;
    return loadAll().some(n => sameKey(n, q.bundlename, q.id));
  }

  /* =========================================================
     工具
     ========================================================= */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function iconHtml(icon) {
    if (!icon) return '<span></span>';
    if (/^(https?:|data:|\.{1,2}\/|\/)/.test(icon)) {
      return `<img src="${esc(icon)}" alt="" draggable="false">`;
    }
    return `<span>${esc(icon)}</span>`;
  }

  function fmtHHMM(ts) {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  /* =========================================================
     横幅通知
     ========================================================= */
  let bannerEl = null;
  let bannerTimer = null;
  let audioCtx = null;

  function playSound() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = audioCtx || new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();

      const t0 = audioCtx.currentTime;
      [880, 1174].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t0 + i * 0.09);
        gain.gain.linearRampToValueAtTime(0.12, t0 + i * 0.09 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.09 + 0.22);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(t0 + i * 0.09);
        osc.stop(t0 + i * 0.09 + 0.24);
      });
    } catch (e) { }
  }

  function hideBanner() {
    if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }
    if (bannerEl) {
      bannerEl.classList.remove('is-show');
      bannerEl.style.transition = '';
      bannerEl.style.transform = '';
      bannerEl.style.opacity = '';
    }
  }

  function triggerLaunch(record) {
    if (!record) return;

    try {
      unpublish({ bundlename: record.bundlename, id: record.id });
    } catch (e) {
      console.warn('[banner] unpublish on click failed', e);
    }

    if (typeof launchApp !== 'function') return;
    launchApp(record.bundlename, record.clickparams || {});
  }

  function banner(record) {
    if (!record) return;
    if (!osEl || osEl.dataset.power !== 'running') return;
    if (window.ZhuziOverlay?.isOpen) return;
    if (window.PanelSystem?.isOpen) return;

    const os = window.OpenZhuzi.osRoot();
    if (!os) return;

    if (!bannerEl) {
      bannerEl = document.createElement('div');
      bannerEl.className = 'wj-banner';
      os.appendChild(bannerEl);
    }

    const app = ZhuziApps.get(record.bundlename);

    bannerEl.innerHTML = `
      <div class="wj-banner__icon">${iconHtml(app?.icon || '')}</div>
      <div class="wj-banner__body">
        <div class="wj-banner__title">${esc(record.title)}</div>
        <div class="wj-banner__content">${esc(record.content)}</div>
      </div>
    `;

    if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }

    bannerEl.style.transition = 'none';
    bannerEl.classList.remove('is-show');
    bannerEl.style.transform = '';
    bannerEl.style.opacity = '';
    void bannerEl.offsetWidth;
    bannerEl.style.transition = '';
    bannerEl.classList.add('is-show');

    const silent =
      (window.ZhuziControlCenter?.getToggle?.('soundmode'))
      ?? !!Store.get('wujios.soundmode', false);

    if (!silent) playSound();

    /* ---- 手势状态 ---- */
    let pressed = false;
    let moved = false;
    let pid = null;
    let sx = 0, sy = 0;
    let bx = 0, by = 0;

    function scheduleAutoHide() {
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => {
        bannerTimer = null;
        hideBannerInstant();
      }, 3000);
    }

    function hideBannerInstant() {
      clearTimeout(bannerTimer);
      bannerTimer = null;
      bannerEl.classList.remove('is-show');
      bannerEl.style.transition = '';
      bannerEl.style.transform = '';
      bannerEl.style.opacity = '';
    }

    function slideOutTo(dirX) {
      clearTimeout(bannerTimer);
      bannerTimer = null;
      const W = window.innerWidth + 60;
      const H = 140;

      bannerEl.style.transition =
        'transform .28s cubic-bezier(.2,.7,.3,1), opacity .22s ease';

      if (dirX === 0) {
        bannerEl.style.transform = `translateY(${-H}px)`;
      } else {
        bannerEl.style.transform = `translateX(${dirX * W}px)`;
      }
      bannerEl.style.opacity = '0';

      setTimeout(() => {
        /* ★ 先关过渡 → 移除 is-show → 清 inline → 强制重排 → 恢复过渡 */
        bannerEl.style.transition = 'none';
        bannerEl.classList.remove('is-show');
        bannerEl.style.transform = '';
        bannerEl.style.opacity = '';
        void bannerEl.offsetWidth;
        bannerEl.style.transition = '';
      }, 260);
    }

    function onDown(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      pressed = true;
      moved = false;
      pid = e.pointerId;
      sx = e.clientX; sy = e.clientY;
      bx = 0; by = 0;

      clearTimeout(bannerTimer);
      bannerTimer = null;

      bannerEl.style.transition = 'none';
      try { bannerEl.setPointerCapture(e.pointerId); } catch { }
    }

    function onMove(e) {
      if (!pressed || e.pointerId !== pid) return;
      bx = e.clientX - sx;
      by = e.clientY - sy;

      if (Math.abs(bx) > 6 || Math.abs(by) > 6) moved = true;

      const useBy = by < 0 ? by : 0;
      bannerEl.style.transform = `translate(${bx}px, ${useBy}px)`;
    }

    function onUp(e) {
      if (!pressed || e.pointerId !== pid) return;
      pressed = false;
      try { bannerEl.releasePointerCapture(e.pointerId); } catch { }

      const W_THRESH = 60;
      const UP_THRESH = 42;

      if (!moved) {
        hideBannerInstant();
        triggerLaunch(record);
        return;
      }

      if (by < -UP_THRESH && Math.abs(by) > Math.abs(bx)) {
        slideOutTo(0);
        return;
      }

      if (Math.abs(bx) > W_THRESH) {
        slideOutTo(bx > 0 ? 1 : -1);
        try {
          unpublish({ bundlename: record.bundlename, id: record.id });
        } catch (e) {
          console.warn('[banner] unpublish failed', e);
        }
        return;
      }

      /* 回弹 */
      bannerEl.style.transition =
        'transform .26s cubic-bezier(.2,.7,.3,1), opacity .22s ease';
      bannerEl.style.transform = '';
      bannerEl.style.opacity = '';
      scheduleAutoHide();
    }

        /* ★ 清理上一次可能残留的手势绑定 */
    bannerEl.onpointerdown = null;
    bannerEl.onpointermove = null;
    bannerEl.onpointerup = null;
    bannerEl.onpointercancel = null;
    bannerEl.onclick = null;

    /* ★ 无手势模式：只自动消失 + 点击打开 */
    if (!bannerInteractive) {
      bannerEl.style.transition = '';
      bannerEl.style.transform = '';
      bannerEl.style.opacity = '';
      bannerEl.onclick = () => {
        hideBannerInstant();
        triggerLaunch(record);
      };
      scheduleAutoHide();
      return;
    }

    bannerEl.onpointerdown = onDown;
    bannerEl.onpointermove = onMove;
    bannerEl.onpointerup = onUp;
    bannerEl.onpointercancel = onUp;

    scheduleAutoHide();
  }

  /* =========================================================
     通知中心：头部时间日期 + 列表渲染
     ========================================================= */
  let ncListEl = null;
  let ncEmptyEl = null;
  let ncClearBtn = null;
  let ncClockEl = null;
  let ncDateEl = null;
  let statusBarIconsEl = null;

  function updateHeadClock() {
    if (!ncClockEl || !ncDateEl) return;
    const d = new Date();
    ncClockEl.textContent =
      `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    ncDateEl.textContent =
      `${d.getMonth() + 1}月${d.getDate()}日 ${DAYS[d.getDay()]}`;
  }

  function updateListMask() {
    if (!ncListEl) return;
    const { scrollTop, scrollHeight, clientHeight } = ncListEl;

    const canScroll = scrollHeight > clientHeight + 1;
    const atTop = scrollTop <= 1;
    const atBottom = scrollTop + clientHeight >= scrollHeight - 1;

    ncListEl.classList.toggle('has-top-mask', canScroll && !atTop);
    ncListEl.classList.toggle('has-bottom-mask', canScroll && !atBottom);
  }

  function renderList() {
    if (!ncListEl) return;
    const list = loadAll();

    ncEmptyEl.hidden = list.length > 0;
    ncListEl.hidden = list.length === 0;
    ncClearBtn.hidden = list.length === 0;

    const keys = new Set(list.map(n => n.bundlename + '::' + n.id));

    /* 移除已不存在的 */
    [...ncListEl.children].forEach(el => {
      if (!keys.has(el.dataset.key)) el.remove();
    });

    list.forEach((n, i) => {
      const key = n.bundlename + '::' + n.id;
      let el = [...ncListEl.children].find(c => c.dataset.key === key);
      if (!el) {
        el = createItem(n);
        ncListEl.appendChild(el);
      } else {
        updateItem(el, n);
      }
      if (ncListEl.children[i] !== el) {
        ncListEl.insertBefore(el, ncListEl.children[i] || null);
      }
    });

    requestAnimationFrame(updateListMask);
    updateStatusBarIcons();
  }

  const STATUS_ICON_MAX = 2;

  function updateStatusBarIcons() {
    if (!statusBarIconsEl) return;

    const list = loadAll();

    if (!list.length) {
      statusBarIconsEl.hidden = true;
      statusBarIconsEl.innerHTML = '';
      return;
    }

    /* 按 bundlename 去重，保留首次出现的顺序 */
    const seen = new Set();
    const unique = [];
    for (const n of list) {
      if (seen.has(n.bundlename)) continue;
      seen.add(n.bundlename);
      unique.push(n.bundlename);
    }

    const shown = unique.slice(0, STATUS_ICON_MAX);
    const hasMore = unique.length > STATUS_ICON_MAX;

    let html = '';
    for (const bundle of shown) {
      const app = ZhuziApps.get(bundle);
      html += `<span class="statusbar-notif-icon">${iconHtml(app?.icon || '')}</span>`;
    }
    if (hasMore) {
      html += `<span class="statusbar-notif-more">…</span>`;
    }

    statusBarIconsEl.innerHTML = html;
    statusBarIconsEl.hidden = false;
  }

  function createItem(n) {
    const app = ZhuziApps.get(n.bundlename);
    const el = document.createElement('div');
    el.className = 'nc-item';
    el.dataset.key = n.bundlename + '::' + n.id;
    el.innerHTML = `
      <div class="nc-item__icon">${iconHtml(app?.icon || '')}</div>
      <div class="nc-item__body">
        <div class="nc-item__head">
          <span class="nc-item__title"></span>
          <span class="nc-item__time"></span>
        </div>
        <div class="nc-item__content"></div>
      </div>
    `;
    updateItem(el, n);
    bindItemSwipe(el, n);
    return el;
  }

  function updateItem(el, n) {
    el.querySelector('.nc-item__title').textContent = n.title || '';
    el.querySelector('.nc-item__content').textContent = n.content || '';

    const timeEl = el.querySelector('.nc-item__time');
    if (n.showtime) {
      timeEl.textContent = fmtHHMM(n.time);
      timeEl.hidden = false;
    } else {
      timeEl.textContent = '';
      timeEl.hidden = true;
    }
  }

  function bindItemSwipe(el, n) {
    let pointerId = null;
    let sx = 0, sy = 0, dx = 0;
    let lock = null;
    let active = false;

    el.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerId = e.pointerId;
      sx = e.clientX; sy = e.clientY;
      dx = 0; lock = null; active = true;
      el.style.transition = 'none';
    });

    el.addEventListener('pointermove', e => {
      if (!active || e.pointerId !== pointerId) return;
      const mx = e.clientX - sx;
      const my = e.clientY - sy;

      if (!lock) {
        if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
        lock = Math.abs(mx) > Math.abs(my) ? 'h' : 'v';
        if (lock === 'v') { active = false; el.style.transform = ''; return; }
        try { el.setPointerCapture(e.pointerId); } catch { }
      }
      if (lock !== 'h') return;

      dx = mx;
      el.style.transform = `translateX(${dx}px)`;
      el.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 260));
    });

    function finish(e) {
      if (!active || (e && e.pointerId !== pointerId)) return;
      active = false;

      const moved = Math.abs(dx);
      const tapped = moved < 6;

      el.style.transition =
        'transform .22s ease, opacity .22s ease, height .24s ease, margin .24s ease, padding .24s ease';
      el.style.transform = '';
      el.style.opacity = '';

      if (tapped) {
        triggerLaunch(n);
        return;
      }
      if (moved > 60) {
        const dir = dx > 0 ? 1 : -1;

        /* 1) 记录其余项的当前位置，作为 FLIP 起点 */
        const siblings = [...ncListEl.children].filter(c => c !== el);
        const oldTops = siblings.map(c => c.getBoundingClientRect().top);

        /* 2) 被删项先水平滑出 + 淡出 */
        el.style.transition = 'transform .18s ease, opacity .18s ease';
        el.style.transform = `translateX(${dir * (el.offsetWidth + 40)}px)`;
        el.style.opacity = '0';

        /* 3) 从数据中移除 → 触发 renderList 移除 DOM */
        setTimeout(() => {
          unpublish({ bundlename: n.bundlename, id: n.id });

          /* 4) FLIP：把剩余项从旧位置"滑"到新位置 */
          siblings.forEach((c, i) => {
            if (!c.isConnected) return;
            const newTop = c.getBoundingClientRect().top;
            const dy = oldTops[i] - newTop;
            if (Math.abs(dy) < 0.5) return;

            c.style.transition = 'none';
            c.style.transform = `translateY(${dy}px)`;
            void c.offsetHeight;                  /* 强制重排 */
            c.style.transition = 'transform .22s cubic-bezier(.2,.7,.3,1)';
            c.style.transform = '';
          });
        }, 170);
      }
    }

    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
  }

  /* =========================================================
     init
     ========================================================= */
   function init(options) {
    osEl = options.osEl;
    launchApp = options.openApp;
    bannerInteractive = options.bannerInteractive !== false; 

    try { Store.remove('notifications'); } catch { }

    ncListEl = document.getElementById('ncList');
    ncEmptyEl = document.getElementById('ncEmpty');
    ncClearBtn = document.getElementById('ncClearBtn');
    ncClockEl = document.getElementById('ncClock');
    ncDateEl = document.getElementById('ncDate');
    statusBarIconsEl = document.getElementById('statusbarNotifIcons');

    updateHeadClock();
    renderList();
    listeners.add(renderList);
    updateStatusBarIcons();

    if (ncListEl) {
      ncListEl.addEventListener('scroll', updateListMask, { passive: true });
      requestAnimationFrame(updateListMask);
    }

    setInterval(updateHeadClock, 10000);

    if (ncClearBtn) {
      ncClearBtn.addEventListener('click', () => {
        clearAll();
        if (navigator.vibrate) { try { navigator.vibrate(12); } catch { } }
      });
    }
  }

  /* =========================================================
     导出
     ========================================================= */
  return {
    init,
    publish,
    unpublish,
    existing,
    clearAll,
    clearByBundle,
    all,

    hideBanner,

    /* 面板控制 —— 全部委托给 PanelSystem */
    open() { window.PanelSystem?.open('nc'); },
    close() { window.PanelSystem?.close(); },
    isOpen() {
      return !!window.PanelSystem?.isOpen && window.PanelSystem.panel === 'nc';
    },
    openFromLeft() { window.PanelSystem?.open('nc'); },
    switchToControlCenter() { window.PanelSystem?.setPanel('cc'); },
    onChange(fn) {
      if (typeof fn !== 'function') return () => {};
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
})();

/* ===== merged: share.js ===== */
/* =========================================================
   share.js —— 橙子分享（ZhuziShare）P2P 文件分享

   - 复用电话的 PeerJS peer（号码 = 电话运行时号码），不另建连接
   - 号码直接取电话的 window.ZhuziPhoneNumber()，多标签页各读各的，不串号
   - 文件分片走 DataChannel，不经过任何服务器
   - 分享面板：应用级 route（类似 Android Activity），slide-up 转场
   - 面板样式全部内联（ShadowRoot 内 head 注入的样式穿透不了）
   - 号码输入框用自绘字段(data-wj-field) + 数字输入法
   ========================================================= */
(() => {
  'use strict';

  const BUNDLE = 'com.openzhuzi.share';
  const NUM_RE = /^1\d{5}$/;
  const CHUNK = 15 * 1024;                      // 每片 15KB（保守，兼容各浏览器）
  const TAG = '__orangeShare';

  function getNumber() {
    /* ★ 直接取电话运行时的号码（电话 UI 显示的也是它），避免多标签页读
       localStorage 串号：各 tab 的 peer 号码独立，unavailable-id 换号后也一致。 */
    try {
      const n = String(window.ZhuziPhoneNumber?.() || '').trim();
      return NUM_RE.test(n) ? n : '';
    } catch { return ''; }
  }
  function toast(msg) { try { ZhuziToast?.show?.(msg); } catch { } }
  /* 橙子分享开关（独立于电话：关闭只影响文件接收/发送，不影响通话） */
  function isEnabled() {
    try {
      if (window.ZhuziControlCenter?.getToggle) return !!ZhuziControlCenter.getToggle('orangeshare');
      return Store.get('wujios.orangeshare', true) !== false;
    } catch { return false; }
  }

  /* ---------- 收件缓冲：id -> { meta, chunks:Map, timer } ---------- */
  const inbox = new Map();

  function peer() {
    try { return window.ZhuziPhonePeer?.() || null; } catch { return null; }
  }

  /* 收到发送请求：弹系统对话框询问是否接受 */
  async function handleAsk(data, conn) {
    /* 超时保护：请求发出超过 10 秒视为过期，直接拒绝，避免"超时后同意"造成误传 */
    if (data.ts && Date.now() - data.ts > 20000) {
      try { conn.send({ [TAG]: 1, kind: 'reject', id: data.id }); } catch { }
      return;
    }
    let ok = false;
    try {
      const res = await ZhuziDialog.show({
        title: '橙子分享',
        content: `是否接受文件「${data.name || '文件'}」？`,
        buttons: [
          { value: '否' },
          { value: '是', primary: true },
        ],
      });
      ok = (res === '是');
    } catch { ok = false; }
    /* 用户在对话框停留过久才点同意 → 同样视为过期 */
    if (ok && data.ts && Date.now() - data.ts > 20000) ok = false;
    try {
      conn.send({ [TAG]: 1, kind: ok ? 'accept' : 'reject', id: data.id });
    } catch { }
  }

  /* ---------- 接收分片 ---------- */
  function onData(data, conn) {
    if (!data || data[TAG] !== 1) return;
    /* 关闭橙子分享时忽略分享数据（不影响电话信令，电话在 phone.js 里优先处理） */
    if (!isEnabled()) return;
    const kind = data.kind;
    if (kind === 'ask') {
      handleAsk(data, conn);
      return;
    }
    if (kind === 'accept' || kind === 'reject' || kind === 'ack') {
      return;   // 这些是发送端监听的应答，接收端忽略
    }
    if (kind === 'meta') {
      const box = { meta: data, chunks: new Map(), got: 0, timer: null };
      inbox.set(data.id, box);
      box.timer = setTimeout(() => inbox.delete(data.id), 5 * 60 * 1000);
      try { conn.send({ [TAG]: 1, kind: 'ack', id: data.id }); } catch { }
      toast(`正在接收：${data.name}`);
      return;
    }
    const box = inbox.get(data.id);
    if (!box) return;
    if (kind === 'chunk') {
      box.chunks.set(data.seq, data.buf);
      box.got += 1;
      try { conn.send({ [TAG]: 1, kind: 'ack', id: data.id, seq: data.seq }); } catch { }
      return;
    }
    if (kind === 'end') {
      finishIncoming(box);
      return;
    }
  }

  async function finishIncoming(box) {
    clearTimeout(box.timer);
    inbox.delete(box.meta.id);
    const { name, mime } = box.meta;
    const total = box.meta.total;
    const bufs = [];
    for (let i = 0; i < total; i++) {
      const b = box.chunks.get(i);
      if (!b) { toast('接收失败：分片不完整'); return; }
      bufs.push(b);
    }
    try {
      const blob = new Blob(bufs, { type: mime || 'application/octet-stream' });
      if (!window.ZhuziFileSystem?.add) throw new Error('文件系统不可用');
      const safe = String(name || '收到的文件').replace(/[\\/:*?"<>|]/g, '_');
      /* ★ 保留原文件名（不再加时间戳前缀）。
         重名由 ZhuziFileSystem.add 的 underscore 风格自动处理：
           a.png → a_1.png → a_2.png；无扩展名 a → a_1 */
      const fileName = safe;
      const file = new File([blob], safe, { type: blob.type });
      /* 图片存 Pictures，其它文件存 ChengziShare/（不存在则创建） */
      const isImage = /^image\//i.test(blob.type) || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(safe);
      if (isImage) {
        await ZhuziFileSystem.add(['Pictures'], file, { name: fileName, nameStyle: 'underscore' });
        try { window.dispatchEvent(new CustomEvent('wuji:photos-changed')); } catch { }
      } else {
        try { await ZhuziFileSystem.mkdir([], 'ChengziShare'); } catch { }
        await ZhuziFileSystem.add(['ChengziShare'], file, { name: fileName, nameStyle: 'underscore' });
      }
      toast(`已收到：${safe}`);
    } catch (e) {
      console.error('[share] receive', e);
      toast('接收失败：' + (e?.message || '未知错误'));
    }
  }

  /* ---------- 发送文件 ---------- */
  async function sendTo(target, files) {
    if (!isEnabled()) { toast('请先打开橙子分享开关'); return; }
    const p = peer();
    if (!p || p.destroyed) { toast('分享服务未开启'); return; }
    if (!NUM_RE.test(target)) { toast('号码无效（6 位数字）'); return; }
    if (target === getNumber()) { toast('不能发给自己'); return; }

    const conn = p.connect(target, { reliable: true, serialization: 'binary' });
    let opened = false;
    try {
      await new Promise((resolve, reject) => {
        const t = setTimeout(() => { if (!opened) reject(new Error('连接超时')); }, 8000);
        conn.on('open', () => { opened = true; clearTimeout(t); resolve(); });
        conn.on('error', err => { clearTimeout(t); if (!opened) reject(err); });
      });
    } catch (e) {
      toast('连接失败：对方可能不在线');
      try { conn.close(); } catch { }
      return;
    }

    conn.on('error', () => { });

    /* 等待对方同意的应答（10 秒超时） */
    function waitAnswer(id) {
      return new Promise(resolve => {
        let done = false;
        const finish = v => { if (done) return; done = true; clearTimeout(t); try { conn.off?.('data', onReply); } catch { } resolve(v); };
        const onReply = d => {
          if (!d || d[TAG] !== 1 || d.id !== id) return;
          if (d.kind === 'accept') finish('accept');
          else if (d.kind === 'reject') finish('reject');
        };
        try { conn.on('data', onReply); } catch { }
        const t = setTimeout(() => finish('timeout'), 20000);
      });
    }

    for (const file of files) {
      const id = 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      const fileName = file.name || 'file';
      try {
        /* 1) 先发请求，等对方同意（10 秒） */
        conn.send({
          [TAG]: 1, kind: 'ask', id, name: fileName, ts: Date.now(),
          mime: file.type || 'application/octet-stream', size: file.size || 0,
        });
        toast('发送中，需要对方同意');
        const answer = await waitAnswer(id);
        if (answer === 'reject') { toast('对方已拒绝'); continue; }
        if (answer === 'timeout') { toast('对方未同意，发送超时'); continue; }
        toast('对方已同意，正在发送');

        /* 2) 同意后发送分片（不限时） */
        const buf = await file.arrayBuffer();
        const total = Math.max(1, Math.ceil(buf.byteLength / CHUNK));
        conn.send({
          [TAG]: 1, kind: 'meta', id, name: fileName,
          mime: file.type || 'application/octet-stream',
          size: buf.byteLength, total,
        });
        for (let i = 0; i < total; i++) {
          const slice = buf.slice(i * CHUNK, Math.min((i + 1) * CHUNK, buf.byteLength));
          conn.send({ [TAG]: 1, kind: 'chunk', id, seq: i, buf: slice });
          if (i % 8 === 7) await new Promise(r => setTimeout(r, 0));
        }
        conn.send({ [TAG]: 1, kind: 'end', id });
        toast('发送完成');
      } catch (e) {
        console.error('[share] send file', e);
        toast('发送失败：' + (e?.message || '未知错误'));
      }
    }
    setTimeout(() => { try { conn.close(); } catch { } }, 1500);
  }

  /* =========================================================
     分享面板：应用级 route（类似 Android Activity）
       - 注入宿主 nav 栈，slide-up 转场；切到多任务再回来面板仍在
       - 样式全部内联（ShadowRoot 内 head 注入样式穿透不了）
       - 号码框用自绘字段，点击弹数字输入法
     ========================================================= */
  const shareRoute = {
    name: 'share',
    transition: 'slide-up',

    render(routeCtx) {
      const num = getNumber();
      const files = (routeCtx.data && routeCtx.data.files) || [];
      /* wujios 有 WJ_IME → 自绘字段弹数字键盘；zhuzios 无 IME → 原生 input */
      const fieldHtml = window.WJ_IME
        ? `<div id="wjSpNum" data-wj-field="1" data-wj-ime-mode="num"
               data-wj-placeholder="输入 6 位号码"
               tabindex="0" inputmode="none"
               autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"
               style="width:100%;box-sizing:border-box;padding:14px 16px;border:0;border-radius:14px;background:var(--wj-bg-alt,#eef1f6);font-size:24px;color:var(--wj-text,#1c2536);outline:none;min-height:58px;line-height:30px"></div>`
        : `<input id="wjSpNum" type="tel" inputmode="numeric" maxlength="6"
               placeholder="输入 6 位号码" autocomplete="off"
               style="width:100%;box-sizing:border-box;padding:14px 16px;border:0;border-radius:14px;background:var(--wj-bg-alt,#eef1f6);font-size:24px;color:var(--wj-text,#1c2536);outline:none;min-height:58px">`;
      return `
        <div style="position:absolute;inset:0;font-family:var(--wj-font,system-ui,sans-serif);color:var(--wj-text,#1c2536);box-sizing:border-box">
          <div id="wjSpMask" style="position:absolute;inset:0;background:rgba(0,0,0,.4)"></div>
          <div style="position:absolute;left:0;right:0;bottom:0;height:88%;background:#fff;border-radius:20px 20px 0 0;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 -8px 30px rgba(0,0,0,.2);box-sizing:border-box">
            <div style="flex:0 0 auto;padding:16px 18px 12px;display:flex;align-items:center;gap:10px">
              <div style="flex:1;font-size:26px;font-weight:800">橙子分享</div>
              <button id="wjSpClose" type="button" aria-label="关闭" style="width:40px;height:40px;border:0;border-radius:50%;background:var(--wj-bg-alt,#eef1f6);font-size:22px;cursor:pointer;color:var(--wj-text,#1c2536)">×</button>
            </div>
            <div style="font-size:20px;color:var(--wj-text-muted,#4a566b);padding:0 18px 10px">分享 ${files.length} 个文件</div>
            <div style="flex:1;min-height:0;overflow-y:auto;padding:0 18px 24px;box-sizing:border-box">
              <div style="font-size:18px;color:var(--wj-text-dim,#6f7c8f);margin:8px 0 10px">对方号码（我的号码：<span style="font-weight:800;color:var(--wj-primary,#3a6ff0)">${num || '未开启'}</span>）</div>
              ${fieldHtml}
              <button id="wjSpSend" type="button" disabled style="width:100%;margin-top:14px;padding:15px;border:0;border-radius:999px;background:var(--wj-primary,#3a6ff0);color:#fff;font-size:22px;font-weight:700;cursor:pointer">发送</button>
              <div style="margin-top:16px;font-size:17px;line-height:1.6;color:var(--wj-text-dim,#6f7c8f)">文件在设备间直连传输，不经过服务器。请让对方先在「设置 → 橙子分享」中打开开关。</div>
            </div>
          </div>
        </div>
      `;
    },

    mount(root, ctx) {
      /* 自绘字段的光标/占位符样式需注入到字段所在树（可穿透 ShadowRoot） */
      try { window.WJ_IME?.ensureFieldStyle?.(root.getRootNode()); } catch { }
      const files = (ctx.data && ctx.data.files) || [];
      root.querySelector('#wjSpClose')?.addEventListener('click', () => ctx.pop());
      root.querySelector('#wjSpMask')?.addEventListener('click', () => ctx.pop());
      const input = root.querySelector('#wjSpNum');
      const btn = root.querySelector('#wjSpSend');
      if (!input || !btn) return;
      const text = () => {
        if (input.tagName === 'INPUT') return (input.value || '').trim();
        try { return String(window.WJ_IME?.getFieldText?.(input) ?? input.textContent ?? '').trim(); }
        catch { return (input.textContent || '').trim(); }
      };
      input.addEventListener('input', () => { btn.disabled = !NUM_RE.test(text()); });
      btn.disabled = !NUM_RE.test(text());
      btn.addEventListener('click', async () => {
        const target = text();
        if (!NUM_RE.test(target)) { toast('请输入 6 位号码'); return; }
        ctx.pop();   /* 点击发送后立即关闭面板 */
        btn.disabled = true;
        await sendTo(target, files);
        btn.disabled = false;
      });
    },
  };

  function open(files, ctx) {
    if (!ctx || !ctx.nav) { toast('分享不可用'); return; }
    ctx.nav.push(shareRoute, { files: Array.isArray(files) ? files : [files] },
      { transition: 'slide-up' });
  }

  function onPeerReady(p, pid) { }

  window.ZhuziShare = {
    getNumber, onData, onPeerReady,
    route: shareRoute, open,
    get isOpen() { return false; },
    get enabled() { return !!getNumber(); },
  };
})();

/* ===== merged: dialog.js ===== */
/* =========================================================
   dialog.js —— 全局对话框（挂载在「对应应用」内）

   用法：
     ZhuziDialog.show({
       bundlename: 'com.openzhuzi.settings',
       title: '删除主题',
       content: '确定要删除主题「极光」吗？',
       buttons: [
         { value: '取消', color: 'var(--wj-primary)' },
         { value: '删除', color: 'var(--wj-danger)' },
       ],
     }).then(res => { if (res === '删除') { ... } });

   带输入框：
     ZhuziDialog.show({
       title: '重命名',
       input: { value: '旧名称', placeholder: '输入新名称' },
       buttons: [
         { value: '取消' },
         {
           value: '确定',
           primary: true,
           validate(v) {
             const name = String(v ?? '').trim();
             if (!name) return '名称不能为空';
             if (/[\\/:*?"<>|]/.test(name)) return '名称不能包含 \\ / : * ? " < > |';
             return '';
           },
         },
       ],
     }).then(res => {
       if (res && res.button === '确定') { const newName = res.value.trim(); ... }
     });

   返回值：
     - 无 input：resolve 按钮的 value（字符串），和原来一致
     - 有 input：resolve { button, value }
     - close() / 被替换 / 侧滑关闭：resolve(null)

   特点（重要）：
     - 弹窗 DOM 挂在「对应应用的 ShadowRoot / DOM」里，而不是全局覆盖层：
       · 只在对应应用/窗口内居中显示
       · 切到别的应用时随之隐藏，切回来还在
       · backdrop 只覆盖该应用/窗口，不影响侧滑返回/多任务手势
     - 宿主 Shell 通过 ZhuziDialog.setHostProvider(provider) 提供
       「当前应用根节点」；provider(bundle) 返回 { root, bundle } 或 null。
       找不到应用根节点时回退到 #os / body（系统级弹窗，如卸载确认）。
     - 有 bundlename 字段，应用被关闭/替换时通过 closeByBundle 自动关闭
     - dismissBySwipe()：侧滑返回手势优先关闭当前弹窗（resolve(null)）
     - 不再 stopPropagation 触摸事件 —— 手势交给系统正常处理
   ========================================================= */
window.ZhuziDialog = (() => {
  let active = null;          /* { backdrop, resolve, bundle } */
  let hostProvider = null;    /* function(bundle) -> { root, bundle } | null */
  let fallbackHost = null;    /* 系统级弹窗的兜底宿主 */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function ensureFallbackHost() {
    if (fallbackHost && fallbackHost.isConnected) return fallbackHost;
    fallbackHost = document.createElement('div');
    fallbackHost.id = 'wjDialogFallbackHost';
    fallbackHost.style.cssText = 'position:absolute;inset:0;z-index:500;pointer-events:none;';
    const os = window.OpenZhuzi.osRoot();
    os.appendChild(fallbackHost);
    return fallbackHost;
  }

  /** Shell 注入：返回当前应用的挂载根节点（ShadowRoot 或普通元素） */
  function setHostProvider(provider) {
    hostProvider = typeof provider === 'function' ? provider : null;
  }

  function hostFor(bundle) {
    let info = null;
    if (hostProvider) {
      try { info = hostProvider(bundle); } catch { info = null; }
    }
    if (info && info.root && typeof info.root.appendChild === 'function') {
      /* 同一个宿主里附一个透明层，让 backdrop 的 position:absolute 填满它。
         pointer-events:none 让手势穿透到宿主；backdrop 自己是 auto。 */
      let layer = info.root.querySelector(':scope > #wjDialogLayer');
      if (!layer) {
        layer = info.root.ownerDocument.createElement('div');
        layer.id = 'wjDialogLayer';
        layer.style.cssText = 'position:absolute;inset:0;z-index:900;pointer-events:none;';
        info.root.appendChild(layer);
      }
      return layer;
    }
    return ensureFallbackHost();
  }

  function dismiss(entry, value) {
    if (!entry || !entry.backdrop) {
      if (entry && typeof entry.resolve === 'function') entry.resolve(null);
      return;
    }
    const { backdrop, resolve } = entry;
    backdrop.classList.remove('is-show');
    setTimeout(() => {
      if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    }, 220);
    if (typeof resolve === 'function') resolve(value);
  }

  async function show(opts) {
    if (!opts || typeof opts !== 'object') return null;

    if (active) {
      const prev = active;
      active = null;
      dismiss(prev, null);
    }

    const bundle = opts.bundlename || '';
    const host = hostFor(bundle);

    return new Promise(resolve => {
      const backdrop = host.ownerDocument.createElement('div');
      backdrop.className = 'wj-dialog-backdrop';

      const btns = Array.isArray(opts.buttons) ? opts.buttons : [];
      const buttonsHtml = btns.map((b, i) => {
        const color = b.color || 'var(--wj-primary, #3a6ff0)';
        const cls = 'wj-dialog__btn' + (b.primary ? ' wj-dialog__btn--primary' : '');
        return `<button class="${cls}" data-idx="${i}" type="button" style="color:${esc(color)}">${esc(b.value || '')}</button>`;
      }).join('');

      // 图标：只有路径形式才渲染，空串 / null / undefined / emoji 都不显示
      const iconSrc = opts.icon && /^(https?:|data:|\.{1,2}\/|\/)/.test(String(opts.icon))
        ? String(opts.icon)
        : '';
      const iconHtml = iconSrc
        ? `<div style="width:56px;height:56px;margin:0 auto 14px;border-radius:14px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:var(--wj-bg-alt,#eef1f6);box-shadow:0 2px 8px rgba(0,0,0,.06);">
       <img src="${esc(iconSrc)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;">
     </div>`
        : '';

      const titleHtml = opts.title ? `<div class="wj-dialog__title">${esc(opts.title)}</div>` : '';
      const contentHtml = opts.content ? `<div class="wj-dialog__content">${esc(opts.content)}</div>` : '';

      // 输入框：wujios（有 WJ_IME）用自绘 div，避免移动端原生焦点弹系统键盘；
      // zhuzios 无 WJ_IME，继续用原生 input。
      const inputOpt = (opts.input && typeof opts.input === 'object') ? opts.input : null;
      const useImeField = !!window.WJ_IME;
      const numeric = !!(inputOpt && inputOpt.numeric);
      const inputHtml = inputOpt
        ? (useImeField
          ? `<div class="wj-dialog__field">
     <div class="wj-dialog__input" data-wj-field="1" ${numeric ? 'data-wj-ime-mode="num"' : ''}
          data-wj-placeholder="${esc(inputOpt.placeholder || '')}"
          data-wj-value="${esc(inputOpt.value == null ? '' : inputOpt.value)}"
          tabindex="0" inputmode="none"
          autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div>
     <div class="wj-dialog__error"></div>
   </div>`
          : `<div class="wj-dialog__field">
     <input class="wj-dialog__input"
            type="${esc(inputOpt.type || 'text')}"
            value="${esc(inputOpt.value == null ? '' : inputOpt.value)}"
            placeholder="${esc(inputOpt.placeholder || '')}"
            autocomplete="off" autocapitalize="off" spellcheck="false">
     <div class="wj-dialog__error"></div>
   </div>`)
        : '';

      backdrop.innerHTML = `
  <div class="wj-dialog" role="dialog" aria-modal="true">
    ${iconHtml}
    ${titleHtml}
    ${contentHtml}
    ${inputHtml}
    <div class="wj-dialog__actions">${buttonsHtml}</div>
  </div>
`;

      host.appendChild(backdrop);

      const entry = { backdrop, resolve, bundle };
      active = entry;

      const inputEl = backdrop.querySelector('.wj-dialog__input');
      const errEl = backdrop.querySelector('.wj-dialog__error');

      function clearError() {
        if (!errEl) return;
        errEl.textContent = '';
        errEl.style.display = 'none';
      }
      function showError(msg) {
        if (!errEl) return;
        errEl.textContent = msg;
        errEl.style.display = 'block';
      }

      /* 自绘 div 字段：把初始值写进去（占位符交给 CSS :empty）。
         IME 的取值统一走 WJ_IME.getFieldText，原生 input 走 .value。 */
      const isFieldDiv = !!inputEl && inputEl.tagName === 'DIV';
      if (isFieldDiv) {
        const initVal = inputEl.dataset.wjValue || '';
        if (initVal) {
          try { window.WJ_IME?.setFieldText?.(inputEl, initVal); }
          catch { inputEl.textContent = initVal; }
        }
      }
      function readInputValue() {
        if (!inputEl) return undefined;
        if (isFieldDiv) {
          try { return window.WJ_IME?.getFieldText?.(inputEl) ?? inputEl.textContent ?? ''; }
          catch { return inputEl.textContent || ''; }
        }
        return inputEl.value;
      }

      if (inputEl && !isFieldDiv) {
        inputEl.addEventListener('input', clearError);
      }

      backdrop.addEventListener('click', async e => {
        e.stopPropagation();
        const btnEl = e.target.closest('.wj-dialog__btn');
        if (!btnEl || btnEl.disabled) return;
        btnEl.disabled = true;

        const idx = +btnEl.dataset.idx;
        const def = btns[idx];
        if (!def) return;

        const rawValue = readInputValue();

        // 校验（只有带 input 且按钮定义了 validate 时才执行）
        if (inputEl && typeof def.validate === 'function') {
          let msg = '';
          try {
            msg = def.validate(rawValue, def.value) || '';
          } catch (err) {
            console.error('[ZhuziDialog] validate 异常', err);
            msg = '输入无效';
          }
          if (msg) {
            showError(msg);
            btnEl.disabled = false;
            if (inputEl) inputEl.focus();
            return;
          }
        }

        active = null;

        const out = inputEl
          ? { button: def.value, value: rawValue }
          : def.value;

        dismiss(entry, out);

        if (typeof def.action === 'function') {
          try { await def.action(out); }
          catch (err) { console.error('[ZhuziDialog] action 失败', err); }
        }
      }, true);

      // Enter 确认（有输入框时）：触发 primary 按钮，没有 primary 则触发最后一个按钮
      if (inputEl) {
        backdrop.addEventListener('keydown', e => {
          if (e.key !== 'Enter' || e.isComposing) return;
          e.preventDefault();
          const btnEls = backdrop.querySelectorAll('.wj-dialog__btn');
          if (!btnEls.length) return;
          const primary = backdrop.querySelector('.wj-dialog__btn--primary')
            || btnEls[btnEls.length - 1];
          if (primary && !primary.disabled) primary.click();
        });
      }

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          backdrop.classList.add('is-show');
          if (inputEl) {
            /* 自绘 div 不主动 focus 弹键盘：用户点一下字段才唤起 IME（和地图/备忘录一致）。
               原生 input（zhuzios）保持原行为。 */
            if (isFieldDiv) {
              try { window.WJ_IME?.ensureFieldStyle?.(inputEl.getRootNode()); } catch { }
            } else {
              inputEl.focus();
              try { inputEl.select(); } catch (_) { /* ignore */ }
            }
          }
        });
      });
    });
  }

  function close() {
    if (!active) return;
    const entry = active;
    active = null;
    dismiss(entry, null);
  }

  /* 侧滑返回手势优先调用：关闭当前弹窗并 resolve(null)。
     传 bundle 时只关闭属于该应用的弹窗（多窗口场景避免误关别的窗口）。 */
  function dismissBySwipe(bundle) {
    if (!active) return false;
    if (bundle && active.bundle && active.bundle !== bundle) return false;
    close();
    return true;
  }

  function closeByBundle(bundle) {
    if (!active || !bundle) return;
    if (active.bundle === bundle) close();
  }

  return {
    show,
    close,
    dismissBySwipe,
    closeByBundle,
    setHostProvider,
    get isOpen() { return active !== null; },
    isOpenFor(bundle) { return !!active && (!bundle || active.bundle === bundle); },
    get current() { return active; },
  };
})();

/* ===== merged: toast.js ===== */
(() => {
  const DURATION = 1600;

  let el = null;
  let timer = null;

  (function injectStyle() {
    if (document.getElementById('wj-toast-style')) return;
    const style = document.createElement('style');
    style.id = 'wj-toast-style';
    style.textContent = `
      .wj-toast {
        position: absolute;
        left: 50%;
        bottom: calc(90px + env(safe-area-inset-bottom, 0px));
        transform: translate(-50%, 8px);
        width: max-content;
        max-width: 80%;
        padding: 14px 26px;
        border-radius: 1399px;
        background: rgba(0, 0, 0, .85);
        color: #fff;
        font-family: var(--wj-font, system-ui, -apple-system, sans-serif);
        font-size: var(--wj-fs-sm, 14px);
        font-weight: 500;
        letter-spacing: .3px;
        line-height: 1.4;
        text-align: center;
        white-space: pre-wrap;
        word-break: break-word;
        box-shadow: 0 6px 22px rgba(0, 0, 0, .25);
        pointer-events: none;
        opacity: 0;
        z-index: 500;
        transition: opacity .2s ease, transform .2s ease;
        will-change: opacity, transform;
        box-sizing: border-box;
      }
      .wj-toast.is-show {
        opacity: 1;
        transform: translate(-50%, 0);
      }
      .wj-toast.is-pulse {
        animation: wj-toast-pulse .28s ease;
      }
      @keyframes wj-toast-pulse {
        0%   { transform: translate(-50%, 0) scale(1); }
        45%  { transform: translate(-50%, 0) scale(1.06); }
        100% { transform: translate(-50%, 0) scale(1); }
      }
    `;
    document.head.appendChild(style);
  })();

  function ensureEl() {
    if (el && el.isConnected) return el;
    const os = window.OpenZhuzi.osRoot();
    el = document.createElement('div');
    el.className = 'wj-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    os.appendChild(el);
    return el;
  }

  function show(message) {
    if (message == null || message === '') return;

    const node = ensureEl();
    const wasVisible = node.classList.contains('is-show');

    node.textContent = String(message);

    if (timer) { clearTimeout(timer); timer = null; }

    if (wasVisible) {
      // 已经显示：原地换字 + 轻微脉冲，表示“更新了”
      node.classList.remove('is-pulse');
      void node.offsetWidth;
      node.classList.add('is-pulse');
    } else {
      // 首次或刚隐藏：淡入
      void node.offsetWidth;
      node.classList.add('is-show');
    }

    timer = setTimeout(() => {
      node.classList.remove('is-show', 'is-pulse');
      timer = null;
    }, DURATION);
  }

  window.ZhuziToast = { show };
})();

/* ===== merged: themes/store_themes.js ===== */
/* =========================================================
   主题清单
   SYSTEM_THEMES：内置主题（随 OS 发布，不可删除）
   STORE_THEMES ：主题市场（需下载）
   注意：src 指向 .js（主题脚本），不再是 .html

   ★ 轻量主题约定（务必遵守）：
     主题只允许使用「纯 CSS 伪元素 / background:url('png') / 纯色或渐变背景」，
     禁止 canvas、requestAnimationFrame 逐帧绘制、WebGL 等重绘方案，避免滚动时
     性能骤降。交互（如笑脸移动）请用 CSS transform + CSS 变量 calc 驱动，
     JS 只在状态变化时写一个变量值，不做逐帧布局。
   ========================================================= */

/* 商城缩略图（inline SVG，零额外请求） */
const NIULI_IMG = (c1, c2) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
    </linearGradient></defs>
    <rect width="60" height="80" fill="url(#g)"/>
    <circle cx="30" cy="40" r="16" fill="#fff" opacity=".12"/>
  </svg>`
);

window.SYSTEM_THEMES = [
  {
    id: 'niu-blue',
    name: '牛逼蓝',
    author: 'Wuji',
    version: '1.0.1',
    description: '深蓝光影',
    longdescription: '系统主题',
    src: 'themes/blue/theme.js',
    storeimg: NIULI_IMG('#0a1c4a', '#12306e'),
  },
  {
    id: 'niu-red',
    name: '牛逼红',
    author: 'Wuji',
    version: '1.0.0',
    description: '酒红光影',
    longdescription: '系统主题',
    src: 'themes/red/theme.js',
    storeimg: NIULI_IMG('#4a0c1c', '#7d1830'),
  },
  {
    id: 'sea',
    name: '海景',
    author: 'Wuji',
    version: '1.0.0',
    description: '宁静的海面',
    longdescription: '经典主题',
    src:      'themes/sea/theme.js',
    storeimg: window.OpenZhuzi.resolve('themes/sea/static.webp'),
  },
];

window.STORE_THEMES = [
  {
    id: 'bamboo',
    name: '竹林',
    author: 'Zhuzi',
    version: '1.0.0',
    description: '竹林',
    longdescription: '竹林壁纸',
    src:      'themes/bamboo/theme.js',
    storeimg: window.OpenZhuzi.resolve('themes/bamboo/static.webp')
  },
  {
    id: 'wujiniubee',
    name: '吴际牛逼',
    author: 'Wuji',
    version: '1.0.0',
    description: '吴际牛逼',
    longdescription: '有 点 牛 逼',
    src:      'themes/nb/theme.js',
    storeimg: 'data:image/svg+xml;utf8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80">
        <defs><radialGradient id="f" cx="38%" cy="30%" r="80%">
          <stop offset="0%" stop-color="#fff1a0"/><stop offset="100%" stop-color="#f2bb16"/>
        </radialGradient></defs>
        <rect width="60" height="80" fill="#955809"/>
        <circle cx="30" cy="42" r="20" fill="url(#f)" stroke="#000" stroke-width="3"/>
        <circle cx="23" cy="37" r="2.4" fill="#000"/><circle cx="37" cy="37" r="2.4" fill="#000"/>
        <path d="M18 44 Q30 60 42 44" fill="none" stroke="#000" stroke-width="3" stroke-linecap="round"/>
      </svg>`
    ),
  },
  {
    id: 'sunrise',
    name: '日出',
    author: 'Wuji',
    version: '1.0.0',
    description: '晨曦初露',
    longdescription: '纯 CSS 绘制的日出，解锁时太阳升起、天空变亮。',
    src:      'themes/sunrise/theme.js',
    storeimg: 'data:image/svg+xml;utf8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 80">
        <defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"  stop-color="#3a2a4a"/>
          <stop offset="50%" stop-color="#d47a5a"/>
          <stop offset="100%" stop-color="#ffd9a0"/>
        </linearGradient></defs>
        <rect width="60" height="80" fill="url(#s)"/>
        <circle cx="30" cy="52" r="14" fill="#ffd76a"/>
        <rect y="58" width="60" height="22" fill="#1a1020"/>
      </svg>`
    ),
  },
];

/* ===== merged: theme.js ===== */
/* =========================================================
   theme.js —— 主题引擎（Shadow DOM 版）

   主题 = 一个 JS 文件，源码里调用 ZhuziTheme.define({...}) 注册。
   加载方式：fetch 取源码 → new Function 在受限作用域内执行 →
   主题定义只落入本次的局部收件箱（不写 window、不插 <script> 标签），
   执行完销毁函数，内存里只保留当前主题的一份定义。切主题时重新请求。

   挂载到 #wallpaperHost 的 Shadow DOM，主题可以：
     - 用 CSS 动画 / canvas / requestAnimationFrame 跑壁纸
     - 通过 vars 设置锁屏时钟/日期的 CSS 变量
     - 通过 ctx.onStateChange 订阅 OS 状态（view / power / 解锁进度）

   状态栏由系统统一控制，主题无权修改。
   ========================================================= */
window.ZhuziTheme = (() => {
  const HOST_ID   = 'wallpaperHost';
  const STORE_KEY = 'theme.current';
  const DB_BUNDLE = 'com.openzhuzi.themes';

  /* ★ 主题只能设置锁屏时钟/日期相关的变量 */
  const THEME_ALLOWED_VARS = new Set([
    '--wj-lock-time-color',
    '--wj-lock-time-bg',
    '--wj-lock-time-fill',
    '--wj-lock-time-filter',
    '--wj-lock-date-color',
    '--wj-lock-date-shadow',
  ]);

  let hostEl = null;
  let shadow = null;
  let currentId = null;
  let currentDef = null;

  const state = {
    view: 'locked',
    power: 'off',
    unlockProgress: 0,
  };
  const stateSubs = new Set();

  let cleanupFns = [];
  let appliedVars = [];

  function ensureHost() {
    if (hostEl && hostEl.isConnected && shadow) return hostEl;

    const existing = document.getElementById(HOST_ID);
    if (existing) {
      hostEl = existing;
      shadow = hostEl.shadowRoot || hostEl.attachShadow({ mode: 'open' });
      return hostEl;
    }

    hostEl = document.createElement('div');
    hostEl.id = HOST_ID;
    hostEl.className = 'os-wallpaper-host';
    const os = window.OpenZhuzi.osRoot();
    if (!os) return null;
    os.insertBefore(hostEl, os.firstChild);
    shadow = hostEl.attachShadow({ mode: 'open' });
    return hostEl;
  }

  /* ---------- CSS 变量：先清旧值，再按白名单应用新值 ---------- */
  function clearVars() {
    if (!appliedVars.length) return;
    const root = document.documentElement;
    for (const k of appliedVars) root.style.removeProperty(k);
    appliedVars = [];
  }

  function applyVars(vars) {
    clearVars();
    if (!vars) return;

    const root = document.documentElement;
    for (const k in vars) {
      if (!THEME_ALLOWED_VARS.has(k)) {
        console.warn('[theme] 拒绝设置变量（不在白名单）:', k);
        continue;
      }
      try {
        root.style.setProperty(k, String(vars[k]));
        appliedVars.push(k);
      } catch (e) {
        console.warn('[theme] 设置变量失败:', k, e);
      }
    }
  }

  function updateState(patch) {
    if (patch.view !== undefined)           state.view = patch.view;
    if (patch.power !== undefined)          state.power = patch.power;
    if (patch.unlockProgress !== undefined) state.unlockProgress = patch.unlockProgress;
    stateSubs.forEach(fn => {
      try { fn(state); } catch (e) { console.error(e); }
    });
  }

  function resolveThemeSrc(meta) {
    let src = meta && meta.src ? String(meta.src) : '';
    if (!src) return '';
    if (/index\.html(\?|$)/i.test(src)) src = src.replace(/index\.html(\?|$)/i, 'theme.js$1');
    if (/\.html(\?|$)/i.test(src))      src = src.replace(/\.html(\?|$)/i, '.js$1');
    if (!/\.js(\?|$)/i.test(src)) return '';
    /* ★ 主题脚本以仓库根为基准书写，按 OS 所在目录解析 */
    return window.OpenZhuzi.resolve(src);
  }

  /* 取主题源码并在受限作用域内执行：
     - 用 fetch 取文本，不插 <script> 标签；走浏览器正常 HTTP 缓存
     - new Function 只在本次调用的参数里给它一个 ZhuziTheme.define，
       主题定义落入局部 inbox，不写 window.__WUJI_THEMES__
     - 函数执行完即弃，内存里只由 load() 保留 currentDef 一份 */
  async function fetchThemeDef(src) {
    const res = await fetch(src);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const code = await res.text();

    const inbox = { def: null };
    const scopedTheme = {
      define(def) {
        if (def && inbox.def === null) inbox.def = def;
        return true;
      },
    };

    // 主题脚本里只需 ZhuziTheme；其余全局（document/Math/...）由 new Function
    // 的正常全局作用域解析，无需注入，从而不污染 window。
    const fn = new Function('ZhuziTheme', code);
    fn(scopedTheme);

    /* ★ 主题 styles 里的 url('./themes/xxx/static.png') 是相对文档解析的，
       而 OS 页面在子目录下，必须改写成按仓库根解析后的路径，否则 404。
       同时支持把大图内嵌为 data: URL（不再改写）。 */
    const def = inbox.def;
    if (def && typeof def.styles === 'string' && window.OpenZhuzi && window.OpenZhuzi.resolve) {
      def.styles = def.styles.replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => {
        if (/^(data:|https?:|blob:|#)/.test(u)) return m;
        return "url('" + window.OpenZhuzi.resolve(u) + "')";
      });
    }
    return def;
  }

  async function findMeta(id) {
    if (Array.isArray(window.SYSTEM_THEMES)) {
      const m = SYSTEM_THEMES.find(t => t.id === id);
      if (m) return m;
    }
    try {
      const db = AppStorage.for(DB_BUNDLE);
      const list = await db.get('downloaded_themes', []);
      const m = Array.isArray(list) ? list.find(t => t.id === id) : null;
      if (m) return m;
    } catch { }
    return null;
  }

  async function load(id, { persist = true } = {}) {
    const meta = await findMeta(id);
    if (!meta) {
      console.warn('[theme] 未找到主题', id);
      return false;
    }

    const src = resolveThemeSrc(meta);
    if (!src) {
      console.warn('[theme] 主题源无效', id, meta.src);
      return false;
    }

    unmount();

    currentId = id;

    let def;
    try {
      def = await fetchThemeDef(src);
    } catch (e) {
      console.error('[theme] 加载主题失败', src, e);
      return false;
    }

    if (!def) {
      console.warn('[theme] 主题脚本没有调用 ZhuziTheme.define()', id);
      return false;
    }
    currentDef = def;

    applyVars(def.vars);
    const host = ensureHost();
    if (!host || !shadow) return false;

    shadow.innerHTML = '';

    if (def.styles) {
      const st = document.createElement('style');
      st.textContent = def.styles;
      shadow.appendChild(st);
    }

    const root = document.createElement('div');
    root.className = 'wj-theme-root';
    root.style.cssText = 'position:absolute;inset:0;overflow:hidden;';
    shadow.appendChild(root);

    const themeDir = src.substring(0, src.lastIndexOf('/') + 1);

    const ctx = {
      get state() { return state; },
      onStateChange(fn) {
        if (typeof fn !== 'function') return () => {};
        stateSubs.add(fn);
        try { fn(state); } catch (e) { console.error(e); }
        return () => stateSubs.delete(fn);
      },
      resolve(relPath) {
        if (!relPath) return themeDir;
        if (/^(?:[a-z]+:|\/)/i.test(relPath)) return relPath;
        return themeDir + relPath;
      },
    };

    if (typeof def.mount === 'function') {
      try {
        const ret = def.mount(root, ctx);
        if (typeof ret === 'function') cleanupFns.push(ret);
      } catch (e) {
        console.error('[theme] mount 失败', e);
      }
    }

    if (persist) {
      try { Store.set(STORE_KEY, id); } catch { }
    }

    /* ★ 壁纸 DOM 已重建：通知外部重新取色（锁屏时钟的 auto 模式等） */
    emitChange(id);

    return true;
  }

  function unmount() {
    if (currentDef && typeof currentDef.unmount === 'function') {
      try { currentDef.unmount(); } catch (e) { console.error(e); }
    }
    cleanupFns.forEach(fn => { try { fn(); } catch { } });
    cleanupFns = [];
    stateSubs.clear();

    if (shadow) shadow.innerHTML = '';
    clearVars();

    currentDef = null;
    currentId = null;
  }

  function post(type, payload) {
    payload = payload || {};
    switch (type) {
      case 'view':            updateState({ view: payload.view }); break;
      case 'power':           updateState({ power: payload.state }); break;
      case 'unlock-finish':   updateState({ unlockProgress: 1 }); break;
      case 'unlock-cancel':
      case 'lock-enter':      updateState({ unlockProgress: 0 }); break;
    }
  }

  function postProgress(p) {
    updateState({ unlockProgress: p });
  }

  /* ★ 主题变更通知：换主题后壁纸/取色都变了，外部模块（锁屏时钟等）
     需要重新取色。之前没有这个机制，导致「换主题后颜色不更新」。 */
  function emitChange(id) {
    try {
      window.dispatchEvent(new CustomEvent('wuji:theme-change', { detail: { id } }));
    } catch (e) { console.warn('[theme] emitChange failed', e); }
  }

  function init() {
    const os = window.OpenZhuzi.osRoot();
    if (os) {
      state.view  = os.dataset.view  || 'locked';
      state.power = os.dataset.power || 'off';
    }
    const saved = Store.get(STORE_KEY, null);
    const fallback = (Array.isArray(window.SYSTEM_THEMES) && SYSTEM_THEMES[0]?.id) || 'sea';
    load(saved || fallback, { persist: false }).catch(e => {
      console.error('[theme] init load failed', e);
    });
  }

  return {
    init,
    load,
    unmount,
    post,
    postProgress,
    get current() { return currentId; },
  };
})();

/* ===== merged: builtin-apps.js ===== */
const BUILTIN_APPS = [
    { bundlename: 'com.openzhuzi.phone', name: '电话', icon: './assets/phone.svg', src: 'apps/phone.js', version: '2.3.5', devices: ['iwuji','pc'] },
    { bundlename: 'com.openzhuzi.weather', name: '天气', icon: './assets/weather.svg', src: 'apps/weather.js', version: '1.1.6' },
    { bundlename: 'com.openzhuzi.camera', name: '相机', icon: './assets/camera.svg', src: 'apps/camera.js', version: '1.5.1' },
    { bundlename: 'com.openzhuzi.clock', name: '时钟', icon: './assets/clock.svg', src: 'apps/clock.js', version: '1.1.5' },
    { bundlename: 'com.openzhuzi.settings', name: '设置', icon: './assets/settings.svg', src: 'apps/settings.js', version: '1.2.4' },
    { bundlename: 'com.openzhuzi.photos', name: '图库', icon: './assets/photos.svg', src: 'apps/photos.js', version: '1.4.4' },
    { bundlename: 'com.openzhuzi.recorder', name: '录音机', icon: './assets/recorder.svg', src: 'apps/recorder.js', version: '1.1.1' },
    { bundlename: 'com.openzhuzi.zhuzigallery', name: '应用市场', icon: './assets/zhuzigallery.svg', src: 'apps/zhuzigallery.js', version: '1.0.8' },
    { bundlename: 'com.openzhuzi.calculator', name: '计算器', icon: './assets/calculator.svg', src: 'apps/calculator.js', version: '1.0.2' },
    { bundlename: 'com.openzhuzi.themes', name: '主题', icon: './assets/themes.svg', src: 'apps/themes.js', version: '1.0.2' },
    { bundlename: 'com.openzhuzi.taskmgr', name: '任务管理器', icon: './assets/taskmgr.svg', src: 'apps/taskmgr.js', version: '1.0.1', devices: ['pc'] },
    { bundlename: 'com.openzhuzi.files', name: '文件管理', icon: './assets/files.svg', src: 'apps/files.js', version: '1.5.2' },
    {
        bundlename: 'com.openzhuzi.filepreview', name: '文件预览', icon: './assets/filepreview.svg',
        src: 'apps/filepreview.js', version: '1.1.1', hidden: true,
        fileTypes: [
            { ext: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif', 'heic'], role: 'viewer' },
            { ext: ['mp4', 'webm', 'mov', 'm4v', 'mkv', 'avi', 'ogv'], role: 'viewer' },
            { ext: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'opus', 'wma', 'amr', 'aiff', 'ape', 'oga'], role: 'viewer' },
            {
                ext: ['txt', 'md', 'markdown', 'json', 'xml', 'html', 'htm', 'css',
                    'js', 'mjs', 'ts', 'jsx', 'tsx', 'yml', 'yaml', 'ini', 'toml', 'log',
                    'sh', 'bat', 'ps1', 'py', 'rb', 'go', 'rs', 'java', 'c', 'h', 'cpp', 'hpp',
                    'cs', 'php', 'sql', 'lua', 'csv', 'tsv'],
                role: 'viewer'
            },
        ],
    },
    { bundlename: 'com.openzhuzi.terminal', name: '终端', icon: './assets/terminal.svg', src: 'apps/terminal.js', version: '1.0.1', devices: ['pc'] }
];

const PRELOAD_SCRIPTS = [];

window.BUILTIN_APPS = BUILTIN_APPS;
window.PRELOAD_SCRIPTS = PRELOAD_SCRIPTS;

/* =========================================================
   形态能力门面 —— 让应用无需判空/判断平台
   某能力未声明时，这里提供安全的空实现，应用照常调用不会崩。
   已由本形态模块实现的，直接沿用（不覆盖）。
   ========================================================= */
(() => {
  const OZ = window.OpenZhuzi;
  if (!OZ) return;
  const can = OZ.can;

  /* 控制中心：音量/亮度/开关。无该能力时读写 Store，保证设置项仍可用。 */
  if (!window.ZhuziControlCenter) {
    window.ZhuziControlCenter = {
      getVolume: () => Store.get('wujios.volume', 60),
      setVolume: v => Store.set('wujios.volume', v),
      getBrightness: () => Store.get('wujios.brightness', 80),
      setBrightness: v => Store.set('wujios.brightness', v),
      getToggle: k => !!Store.get('wujios.' + k, false),
      setToggle: (k, v) => Store.set('wujios.' + k, v),
      open() { }, close() { }, isOpen() { return false; },
      init() { },
    };
  }

  /* 面板系统：通知中心/控制中心容器。无该能力时全部空转。 */
  if (!window.PanelSystem) {
    window.PanelSystem = {
      isOpen: false, panel: null,
      open() { }, close() { }, setPanel() { }, init() { },
    };
  }

  /* 输入法：
     ★ 电脑端 capabilities.ime=false 且没有真实 WJ_IME —— 绝不能造一个
       window.WJ_IME，否则应用会误判为「有自绘输入法」而渲染 data-wj-field 的 div，
       硬件键盘完全打不进字。
     ★ 能力由外壳在 openzhuzi.js 之后设定，所以这里用 getter 延迟到读取时判断：
       - iwuji：壳稍后加载真实 ime.js（覆盖 getter），有真 IME；
       - zhuzios：ime=false，getter 恒返回 undefined → 应用退回原生 <input>。 */
  if (!('WJ_IME' in window)) {
    const imeStub = {
      getFieldText: el => (el && el.value != null ? el.value : ''),
      setFieldText: (el, v) => { if (el) el.value = v == null ? '' : v; },
      clearField: el => { if (el) el.value = ''; },
      hide() { }, ensureFieldStyle() { },
    };
    let realIme = null;
    Object.defineProperty(window, 'WJ_IME', {
      configurable: true,
      get() {
        if (realIme) return realIme;
        return OZ.can('ime') ? imeStub : undefined;
      },
      set(v) { realIme = v; },   // ime.js 加载后赋值真实实现
    });
  }

  /* 多任务 / 边缘手势 / 桌面布局：无该能力时提供空实现 */
  if (!window.ZhuziMultitask) {
    window.ZhuziMultitask = { OOM_THRESHOLD: 6, create: () => ({ oomKill() { }, destroy() { } }) };
  }
  if (!window.ZhuziEdgeGesture) {
    window.ZhuziEdgeGesture = { create: () => ({ destroy() { } }) };
  }
  if (!window.DesktopLayout) {
    window.DesktopLayout = { setReady() { }, init() { }, render() { } };
  }

  /* 门面挂到命名空间，便于新代码按能力取用 */
  OZ.capability = {
    controlCenter: window.ZhuziControlCenter,
    panelSystem: window.PanelSystem,
    get ime() { return window.WJ_IME; },   // 动态：真实 ime.js 稍后加载
    multitask: window.ZhuziMultitask,
    edgeGesture: window.ZhuziEdgeGesture,
    desktopLayout: window.DesktopLayout,
  };
})();

/* =========================================================
   OpenZhuzi 命名空间装配
   把合并进来的各模块挂到 OpenZhuzi.*（window.ZhuziXxx 新名称，无旧别名）
   ========================================================= */
(() => {
  const OZ = window.OpenZhuzi;
  if (!OZ) return;

  OZ.Apps          = window.ZhuziApps;
  OZ.Navigation    = window.ZhuziNavigation;
  OZ.Loader        = window.ZhuziAppLoader;
  OZ.Installer     = window.ZhuziAppInstaller;
  OZ.AppCode       = window.ZhuziAppCode;
  OZ.AppStorage    = window.AppStorage;
  OZ.AppData       = window.AppData;
  OZ.Store         = window.Store;
  OZ.FS            = window.ZhuziFileSystem;
  OZ.Backup        = window.ZhuziBackup;
  OZ.Dialog        = window.ZhuziDialog;
  OZ.Toast         = window.ZhuziToast;
  OZ.Overlay       = window.ZhuziOverlay;
  OZ.Notification  = window.ZhuziNotification;
  OZ.Share         = window.ZhuziShare;
  OZ.Theme         = window.ZhuziTheme;
  OZ.Life          = window.ZhuziLife;
  OZ.Devices       = window.ZhuziDevices;
  OZ.FileOpener    = window.ZhuziFileOpener;
  OZ.LockClock     = window.ZhuziLockClock;

  OZ.BUILTIN_APPS  = window.BUILTIN_APPS;
  OZ.PRELOAD_SCRIPTS = window.PRELOAD_SCRIPTS;
  OZ.SYSTEM_THEMES = window.SYSTEM_THEMES;
  OZ.STORE_THEMES  = window.STORE_THEMES;
})();
