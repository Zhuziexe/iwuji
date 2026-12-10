/* =========================================================
   appdata.js —— 应用数据目录（/system/AppData/<包名>）

   目录结构（OPFS）：
     files/                        ← 用户文件（WujiFileSystem 的 ROOT）
       Pictures / Documents / ...
     system/                       ← 系统分区（只读，仅查看）
       AppData/
         <bundle>/
           assets/                 ← 预留（应用静态资源缓存）
           files/                  ← 应用私有文件目录（可读写）
           cache/                  ← 预留（临时缓存，可清理）

   用法：
     const db = AppData.for('com.wujios.note');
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
     - 与 WujiFileSystem 同用 OPFS，但命名空间分开：
       WujiFileSystem 只操作 files/，本模块只操作 system/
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
   *   - WujiAppInstaller.list()   安装记录（Store）
   *   - WujiAppCode.list()        应用代码库（IDB）
   *   - WujiApps.all()            注册表（含内置应用）
   */
  async function collectInstalledBundles() {
    const out = [];
    const push = b => {
      const s = String(b || '').trim();
      if (s && !out.includes(s)) out.push(s);
    };

    /* 1. Store 安装记录 */
    try {
      for (const r of (window.WujiAppInstaller?.list?.() || [])) push(r && r.bundle);
    } catch (e) { console.warn('[AppData] 读取安装记录失败', e); }

    /* 2. IDB 应用代码库 */
    try {
      const rows = await window.WujiAppCode?.list?.();
      for (const r of (rows || [])) push(r && r.bundle);
    } catch (e) { console.warn('[AppData] 读取应用代码库失败', e); }

    /* 3. 注册表（内置 + 已安装，已按设备过滤） */
    try {
      for (const a of (window.WujiApps?.all?.() || [])) push(a && (a.bundlename || a.bundle));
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
