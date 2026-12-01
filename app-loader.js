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

  function srcPrefix(src) {
    return String(src || '').split(/[?#]/)[0];
  }

  const isIdb = src => String(src || '').startsWith('idb://');
  const idbBundle = src => String(src || '').replace(/^idb:\/\//, '').split(/[?#]/)[0];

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

  async function loadFromIdb(bundle, url) {
    const rec = await WujiAppCode.get(bundle);
    if (!rec || !rec.code) throw new Error('IDB 中不存在应用代码: ' + bundle);

    const blobUrl = URL.createObjectURL(
      new Blob([rec.code], { type: 'text/javascript' })
    );

    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = blobUrl;
      s.async = true;
      s.onload = () => { URL.revokeObjectURL(blobUrl); resolve(); };
      s.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        cache.delete(url);
        scriptEls.delete(url);
        reject(new Error('执行失败: ' + bundle));
      };
      document.head.appendChild(s);
      /* ★ key 与 cache 统一：用带 ?v= 的完整 url，
         避免同 bundle 多次加载时 <script> 引用互相覆盖、旧节点泄漏在 head。 */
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
     * 让某个 src 的缓存失效：清 cache + 移除 <head> 里所有同 src 的 <script> 节点。
     * 不再有 generation / bump —— version 变化自然产生新 URL：
     *   · 退出应用重开（noBump 语义已无意义，保留 opts 兼容旧调用）：同一个 ?v=version
     *     重新注入即可，代码没变就不会重新下载。
     *   · installer 更新：catalog version 变化 → 新 URL → 新代码生效。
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
      return hit;
    },

    isIdb,
    idbBundle,
  };
})();
