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
window.WujiAppLoader = (() => {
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
    const rec = await WujiAppCode.get(bundle);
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
      return load(versionedUrl(src, version));
    },

    /**
     * 让某个 src 的缓存失效：清 cache + 摘除残留 <script> 节点。
     * 这是「应用被杀」路径：清掉 cache 后，下次打开会重新从 IDB 注入执行。
     * （blob URL 已在脚本执行完时立即 revoke，这里只需兜底清理未完成的加载。）
     */
    invalidate(src, opts = {}) {
      const prefix = srcPrefix(src);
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
