/* =========================================================
   fs.js —— 文件系统(纯 OPFS) —— 用户分区

   ★ 职责边界：
     本模块只操作 OPFS 的 files/ 分区（用户文件，/files/Pictures 等）。
     系统分区 /system/** 不归本模块管，应用私有目录请用：
       AppData.for('com.wujios.note').getFilesDir()
     参见 appdata.js。

   依赖:无
   被依赖:文件管理器 / 任何需要读文件的应用
   ========================================================= */
window.WujiFileSystem = (() => {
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
     （与文件管理器、WujiFileOpener、吴际办公统一）。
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