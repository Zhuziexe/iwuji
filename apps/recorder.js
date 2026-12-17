/* =========================================================
   apps/recorder.js —— 录音机
   getUserMedia(audio) → MediaRecorder → 存 /Sounds/rec_xxx.m4a

   录音生命周期与页面解耦：
     · 切后台 / 回桌面 / 切走应用 → 继续录
     · 关闭应用（onShutdown）→ 停止并保存
     · 录音中发布常驻通知「录音机 / 录音中」（不弹横幅）
   ========================================================= */
(() => {
  const BUNDLE = 'com.openzhuzi.recorder';
  const DIR = 'Sounds';

  const NOTIF_ID = 1;
  const NOTIF_TITLE = '录音机';
  const NOTIF_CONTENT = '录音中';

  /* 单段最长 60 分钟 */
  const MAX_REC_MS = 60 * 60 * 1000;

  /* 格式优先级：
     audio/mp4  → .m4a  AAC（苹果/安卓/Windows 全兼容，体积小）← 首选
     audio/aac  → .aac
     audio/mpeg → .mp3  （Chrome 不支持录制，仅个别实现有）
     audio/webm → .webm Opus（Chrome 系兜底）
     audio/ogg  → .ogg  Opus（Firefox 兜底） */
  const MIME_CANDIDATES = [
    { mime: 'audio/mp4;codecs=mp4a.40.2', ext: 'm4a', type: 'audio/mp4' },
    { mime: 'audio/mp4', ext: 'm4a', type: 'audio/mp4' },
    { mime: 'audio/aac', ext: 'aac', type: 'audio/aac' },
    { mime: 'audio/mpeg', ext: 'mp3', type: 'audio/mpeg' },
    { mime: 'audio/webm;codecs=opus', ext: 'webm', type: 'audio/webm' },
    { mime: 'audio/ogg;codecs=opus', ext: 'ogg', type: 'audio/ogg' },
    { mime: 'audio/webm', ext: 'webm', type: 'audio/webm' },
  ];

  function pickFormat() {
    if (typeof MediaRecorder === 'undefined') return null;
    for (const f of MIME_CANDIDATES) {
      try { if (MediaRecorder.isTypeSupported(f.mime)) return f; } catch { }
    }
    return null;
  }

  function fmtTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function fmtSize(bytes) {
    if (!bytes) return '0 KB';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(2) + ' MB';
  }

  function stampName(ext) {
    const d = new Date();
    const p = n => String(n).padStart(2, '0');
    const stamp =
      d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' +
      p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
    return `rec_${stamp}.${ext}`;
  }

  /* ================= 模块级录音状态 ================= */
  let stream = null;
  let recorder = null;
  let chunks = [];
  let recStartAt = 0;
  let maxTimer = null;
  let format = null;
  let isRecording = false;

  /* 当前挂载页面的回调（页面可能不存在，录音仍在继续） */
  let ui = null;              // { onTick, onDone, onError }
  let foregroundRefresh = null;

  function publishNotif() {
    try {
      ZhuziNotification.publish({
        bundlename: BUNDLE,
        id: NOTIF_ID,
        title: NOTIF_TITLE,
        content: NOTIF_CONTENT,
        /* 不弹横幅，只在通知中心常驻 */
        notifyuser: false,
        showtime: false,
      });
    } catch (e) {
      console.warn('[recorder] publish notif failed', e);
    }
  }

  function unpublishNotif() {
    try {
      ZhuziNotification.unpublish({ bundlename: BUNDLE, id: NOTIF_ID });
    } catch (e) { }
  }

  function stopStream() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
  }

  function cleanupRecording() {
    if (maxTimer) { clearTimeout(maxTimer); maxTimer = null; }
    stopStream();
    recorder = null;
    recStartAt = 0;
    isRecording = false;
    unpublishNotif();
  }

  /* 页面存在时同步按钮状态 */
  function syncUI() {
    try { ui?.onTick?.(isRecording, isRecording ? Date.now() - recStartAt : 0); }
    catch (e) { console.warn('[recorder] ui tick', e); }
  }

  async function startRecording() {
    if (isRecording) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      ui?.onError?.('当前浏览器不支持录音');
      return;
    }

    const fmt = pickFormat();
    if (!fmt) {
      ui?.onError?.('当前浏览器不支持录音格式');
      return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const n = e?.name || '';
      let msg = '无法打开麦克风';
      if (n === 'NotAllowedError' || n === 'PermissionDeniedError') msg = '未授予麦克风权限';
      else if (n === 'NotFoundError') msg = '没有可用的麦克风';
      else if (n === 'NotReadableError') msg = '麦克风被占用';
      ui?.onError?.(msg);
      return;
    }

    format = fmt;

    try {
      recorder = new MediaRecorder(stream, {
        mimeType: format.mime,
        audioBitsPerSecond: 128000,
      });
    } catch (e) {
      /* 指定 mime 失败 → 退回默认 */
      try {
        recorder = new MediaRecorder(stream);
        const t = (recorder.mimeType || 'audio/webm').split(';')[0];
        format = { mime: recorder.mimeType, ext: t === 'audio/mp4' ? 'm4a' : 'webm', type: t };
      } catch (e2) {
        cleanupRecording();
        ui?.onError?.('无法开始录音');
        return;
      }
    }

    chunks = [];

    recorder.ondataavailable = ev => {
      if (ev.data && ev.data.size) chunks.push(ev.data);
    };

    recorder.onerror = err => {
      console.error('[recorder] error', err);
      ui?.onError?.('录音出错');
      try { stopRecording(); } catch { }
    };

    recorder.onstop = async () => {
      const fmtUsed = format || { type: 'audio/webm', ext: 'webm' };
      const got = chunks;
      chunks = [];

      cleanupRecording();
      syncUI();

      if (!got.length) {
        ui?.onDone?.(null, '没有录到声音');
        return;
      }

      try {
        const type = (fmtUsed.type || 'audio/webm').split(';')[0];
        const ext = fmtUsed.ext || 'webm';
        const blob = new Blob(got, { type });
        const name = stampName(ext);

        await ZhuziFileSystem.add([DIR], new File([blob], name, { type }), { name });

        if (navigator.vibrate) { try { navigator.vibrate([30, 60, 30]); } catch { } }
        ui?.onDone?.({ name, size: blob.size }, null);
      } catch (e) {
        console.error('[recorder] save failed', e);
        ui?.onDone?.(null, '保存失败：' + (e?.message || '未知'));
      }
    };

    recorder.start(1000);   // 每秒切一块，避免堆内存

    isRecording = true;
    recStartAt = Date.now();

    publishNotif();
    syncUI();

    if (navigator.vibrate) { try { navigator.vibrate(20); } catch { } }

    maxTimer = setTimeout(() => {
      try {
        ui?.onError?.('已达单段最长 60 分钟');
        stopRecording();
      } catch { }
    }, MAX_REC_MS);
  }

  function stopRecording() {
    if (!recorder || recorder.state === 'inactive') return;
    try { recorder.stop(); } catch (e) {
      console.error('[recorder] stop failed', e);
    }
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch { } }
  }

  /* 供外部/生命周期调用 */
  function toggleRecording() {
    if (isRecording) stopRecording();
    else startRecording();
  }

  /* ================= 图标 ================= */
  /* 音频标识：多个不同高度的竖线（不是波形曲线） */
  const ICON_BARS = `<svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="3"    y="10"   width="2.2" height="4"   rx="1.1"/>
    <rect x="7"    y="7.5"  width="2.2" height="9"   rx="1.1"/>
    <rect x="11"   y="4.5"  width="2.2" height="15"  rx="1.1"/>
    <rect x="15"   y="8"    width="2.2" height="8"   rx="1.1"/>
    <rect x="19"   y="10.5" width="2.2" height="3"   rx="1.1"/>
  </svg>`;

  const ICON_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 5.2c0-.9 1-1.5 1.8-1l9 6.8a1.2 1.2 0 0 1 0 2l-9 6.8c-.8.5-1.8-.1-1.8-1z"/>
  </svg>`;

  const ICON_PAUSE = `<svg viewBox="0 0 24 24" fill="currentColor">
    <rect x="7" y="5" width="3.4" height="14" rx="1.2"/>
    <rect x="13.6" y="5" width="3.4" height="14" rx="1.2"/>
  </svg>`;

  const ICON_DEL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 6h18"/>
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
    <path d="M10 11v6M14 11v6"/>
  </svg>`;

  const ICON_RENAME = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 20h9"/>
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/>
  </svg>`;

  const ICON_MIC = `<svg viewBox="0 0 24 24" fill="none">
    <rect x="9" y="2.5" width="6" height="11" rx="3" fill="currentColor"/>
    <path d="M5.6 11.2a6.4 6.4 0 0 0 12.8 0" stroke="currentColor"
          stroke-width="1.9" stroke-linecap="round"/>
    <line x1="12" y1="17.6" x2="12" y2="21"
          stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
  </svg>`;

  ZhuziApps.register({
    bundlename: BUNDLE,
    name: '录音机',
    icon: '../assets/recorder.svg',
    initialRoute: 'home',
    version: '1.1.1',

    foreground() {
      /* ★ 点通知/切回应用时通知会被清掉（notification.js 的
         triggerLaunch 会 unpublish）。只要还在录音就补发一次，
         保证「录音中」始终挂在通知中心。 */
      if (isRecording) publishNotif();
      try { foregroundRefresh?.(); } catch (e) { console.error('[recorder foreground]', e); }
    },

    /* ★ 关闭应用才停录音（切后台继续录） */
    onShutdown() {
      if (isRecording) {
        try { recorder?.stop(); } catch { }
      }
      cleanupRecording();
      ui = null;
      foregroundRefresh = null;
    },

    styles: `
      .rec-page {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: var(--wj-bg, #fff);
        overflow: hidden;
        padding-top: var(--statusbar-h, 0px);
      }

      .rec-list {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        overflow-x: hidden;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        padding: 6px 0 0;
      }

      .rec-empty {
        padding: 60px 32px;
        text-align: center;
        color: var(--wj-text-dim);
        font-size: var(--wj-fs-md);
        line-height: 1.8;
      }

      .rec-item {
        display: flex; align-items: center; gap: 14px;
        padding: 14px 12px 14px 18px;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: background .12s;
      }
      .rec-item:active { background: rgba(0,0,0,.05); }
      .rec-item + .rec-item { border-top: 1px solid var(--wj-border, #eceef2); }

      .rec-item__icon {
        flex: 0 0 auto;
        width: 48px; height: 48px;
        border-radius: 12px;
        background: #ffc9c9;
        color: #fc3030;
        display: flex; align-items: center; justify-content: center;
      }
      .rec-item__icon svg { width: 26px; height: 26px; display: block; }

      .rec-item__main {
        flex: 1 1 auto;
        min-width: 0;
      }
      .rec-item__name {
        font-size: var(--wj-fs-md);
        font-weight: 600;
        color: var(--wj-text, #101828);
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .rec-item__meta {
        margin-top: 3px;
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-dim);
        font-variant-numeric: tabular-nums;
      }
      .rec-item.is-playing .rec-item__name { color: #E8384F; }

      .rec-item__btn {
        flex: 0 0 auto;
        width: 42px; height: 42px;
        border: 0; border-radius: 50%;
        background: transparent;
        color: var(--wj-text-muted, #8a93a4);
        display: inline-flex; align-items: center; justify-content: center;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      .rec-item__btn:active { background: rgba(0,0,0,.07); }
      .rec-item__btn--danger:active { background: rgba(224,53,107,.12); color: #e0356b; }
      .rec-item__btn svg { width: 20px; height: 20px; display: block; }

      /* ---------- 底部录音区 ---------- */
      .rec-bar {
        flex: 0 0 auto;
        padding: 14px 20px calc(20px + env(safe-area-inset-bottom, 0px));
        border-top: 1px solid var(--wj-border, #eceef2);
        background: #fff;
        display: flex; flex-direction: column;
        align-items: center; gap: 10px;
      }

      .rec-status {
        font-size: var(--wj-fs-md);
        color: var(--wj-text-dim);
        font-variant-numeric: tabular-nums;
        letter-spacing: .4px;
        min-height: 24px;
      }
      .rec-status.is-recording {
        color: #E8384F;
        font-weight: 600;
      }

      .rec-btn {
        width: 84px; height: 84px;
        border: 0;
        border-radius: 50%;
        background: #E8384F;
        color: #fff;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer;
        box-shadow: 0 6px 22px rgba(232,56,79,.34);
        transition: transform .12s, background .18s, box-shadow .18s;
        -webkit-tap-highlight-color: transparent;
      }
      .rec-btn:active { transform: scale(.94); box-shadow: 0 3px 12px rgba(232,56,79,.28); }
      .rec-btn svg { width: 38px; height: 38px; display: block; }

      .rec-btn.is-recording {
        background: #fff;
        box-shadow: 0 0 0 3px #E8384F inset, 0 6px 22px rgba(232,56,79,.3);
      }
      .rec-btn.is-recording::after {
        content: '';
        width: 30px; height: 30px;
        border-radius: 8px;
        background: #E8384F;
      }
      .rec-btn.is-recording svg { display: none; }

      .rec-hint {
        font-size: var(--wj-fs-sm);
        color: var(--wj-text-muted, #8a93a4);
        min-height: 20px;
      }
    `,

    routes: {
      home: {
        name: 'home',
        render() {
          return `
            <div class="rec-page">
              <div class="rec-list" id="recList"></div>
              <div class="rec-bar">
                <div class="rec-status" id="recStatus"></div>
                <button class="rec-btn" id="recBtn" type="button" aria-label="开始录音">
                  ${ICON_MIC}
                </button>
                <div class="rec-hint" id="recHint"></div>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          if (!window.ZhuziFileSystem?.supported) {
            root.querySelector('#recList').innerHTML =
              `<div class="rec-empty">当前浏览器不支持文件系统</div>`;
            return;
          }

          const listEl = root.querySelector('#recList');
          const btnEl = root.querySelector('#recBtn');
          const statusEl = root.querySelector('#recStatus');
          const hintEl = root.querySelector('#recHint');

          let disposed = false;
          let recordings = [];

          /* 播放状态 */
          let playingEl = null;
          let audioEl = null;
          let audioUrl = null;
          let tickTimer = null;

          /* ================= 播放 ================= */
          function stopPlayback() {
            if (audioEl) {
              try { audioEl.pause(); } catch { }
              audioEl = null;
            }
            if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
            if (playingEl) {
              playingEl.classList.remove('is-playing');
              const ic = playingEl.querySelector('.rec-item__icon');
              if (ic) ic.innerHTML = ICON_BARS;
              playingEl = null;
            }
          }

          async function playItem(name, itemEl) {
            if (playingEl === itemEl) {
              stopPlayback();
              return;
            }
            stopPlayback();

            try {
              const f = await ZhuziFileSystem.read([DIR, name]);
              if (!f || disposed) return;

              audioUrl = URL.createObjectURL(f);
              audioEl = new Audio(audioUrl);
              audioEl.preload = 'auto';

              audioEl.addEventListener('ended', () => {
                if (disposed) return;
                stopPlayback();
              }, { once: true });

              playingEl = itemEl;
              itemEl.classList.add('is-playing');
              const ic = itemEl.querySelector('.rec-item__icon');
              if (ic) ic.innerHTML = ICON_PAUSE;

              await audioEl.play().catch(e => {
                console.warn('[recorder] play failed', e);
                stopPlayback();
              });
            } catch (e) {
              console.warn('[recorder] play failed', e);
              stopPlayback();
            }
          }

          /* ================= 列表 ================= */
          function renderList() {
            if (disposed) return;

            if (!recordings.length) {
              listEl.innerHTML = `<div class="rec-empty">还没有录音<br>点下面的按钮开始录</div>`;
              return;
            }

            listEl.innerHTML = '';
            for (const it of recordings) {
              const item = document.createElement('div');
              item.className = 'rec-item';
              item.dataset.name = it.name;

              const icon = document.createElement('div');
              icon.className = 'rec-item__icon';
              icon.innerHTML = ICON_BARS;

              const main = document.createElement('div');
              main.className = 'rec-item__main';

              const nm = document.createElement('div');
              nm.className = 'rec-item__name';
              nm.textContent = it.name;

              const meta = document.createElement('div');
              meta.className = 'rec-item__meta';
              meta.textContent = fmtSize(it.size);

              main.appendChild(nm);
              main.appendChild(meta);

              const rename = document.createElement('button');
              rename.className = 'rec-item__btn';
              rename.type = 'button';
              rename.setAttribute('aria-label', '重命名');
              rename.innerHTML = ICON_RENAME;

              const del = document.createElement('button');
              del.className = 'rec-item__btn rec-item__btn--danger';
              del.type = 'button';
              del.setAttribute('aria-label', '删除');
              del.innerHTML = ICON_DEL;

              item.appendChild(icon);
              item.appendChild(main);
              item.appendChild(rename);
              item.appendChild(del);
              listEl.appendChild(item);

              item.addEventListener('click', (e) => {
                if (rename.contains(e.target) || del.contains(e.target)) return;
                playItem(it.name, item);
              });

              rename.addEventListener('click', async (e) => {
                e.stopPropagation();
                await renameRecording(it.name);
              });

              del.addEventListener('click', async (e) => {
                e.stopPropagation();
                await removeRecording(it.name, item);
              });
            }
          }

          /* ================= 重命名 ================= */
          async function renameRecording(name) {
            const dot = name.lastIndexOf('.');
            const curBase = dot > 0 ? name.slice(0, dot) : name;
            const ext = dot > 0 ? name.slice(dot) : '';

            let next = null;
            if (window.ZhuziDialog?.show) {
              const res = await ZhuziDialog.show({
                bundlename: BUNDLE,
                title: '重命名',
                content: '输入新的文件名',
                input: { value: curBase, placeholder: '文件名' },
                buttons: [
                  { value: '取消' },
                  { value: '确定', primary: true },
                ],
              });
              /* 带输入框时返回 { button, value } */
              if (!res || typeof res === 'object' && res.button !== '确定') return;
              next = typeof res === 'object' ? res.value : res;
            } else {
              next = window.prompt('新的文件名', curBase);
              if (next == null) return;
            }

            next = String(next || '').trim();
            if (!next) return;
            /* 用户可能连后缀一起写了，去掉重复的 */
            if (ext && next.toLowerCase().endsWith(ext.toLowerCase())) {
              next = next.slice(0, -ext.length);
            }
            if (!next) return;
            if (next === curBase) return;
            if (/[\\/:*?"<>|]/.test(next)) {
              hintEl.textContent = '名称不能包含 \\ / : * ? " < > |';
              return;
            }

            const finalName = next + ext;
            try {
              if (playingEl && playingEl.dataset.name === name) stopPlayback();
              await ZhuziFileSystem.rename([DIR, name], finalName);
              if (navigator.vibrate) { try { navigator.vibrate(10); } catch { } }
              await loadList();
            } catch (e) {
              console.warn('[recorder] rename failed', e);
              hintEl.textContent = '重命名失败';
            }
          }

          /* ================= 删除 ================= */
          async function removeRecording(name, itemEl) {
            if (playingEl === itemEl) stopPlayback();

            let ok = true;
            if (window.ZhuziDialog?.show) {
              const res = await ZhuziDialog.show({
                bundlename: BUNDLE,
                title: '删除录音',
                content: '删除后无法恢复',
                buttons: [
                  { value: '取消' },
                  { value: '删除', primary: true, color: 'var(--wj-danger, #e5484d)' },
                ],
              });
              ok = res === '删除';
            } else {
              ok = window.confirm('删除这条录音？');
            }
            if (!ok) return;

            try {
              await ZhuziFileSystem.remove([DIR, name]);
              if (navigator.vibrate) { try { navigator.vibrate(12); } catch { } }
              await loadList();
            } catch (e) {
              console.warn('[recorder] delete failed', e);
            }
          }

          async function loadList() {
            try {
              const items = await ZhuziFileSystem.list([DIR]);
              if (disposed) return;
              recordings = (Array.isArray(items) ? items : [])
                .filter(it => it.kind === 'file')
                .sort((a, b) => (b.mtime || 0) - (a.mtime || 0));
            } catch (e) {
              console.warn('[recorder] list failed', e);
              recordings = [];
            }
            renderList();
          }

          /* ================= 录音 UI 同步 ================= */
          function paintRecording() {
            btnEl.classList.toggle('is-recording', isRecording);
            btnEl.setAttribute('aria-label', isRecording ? '停止录音' : '开始录音');
            statusEl.classList.toggle('is-recording', isRecording);
            if (!isRecording) statusEl.textContent = '';
          }

          /* 页面级计时：只在挂载时跑 */
          function startTick() {
            if (tickTimer) clearInterval(tickTimer);
            tickTimer = setInterval(() => {
              if (!isRecording || !recStartAt) return;
              statusEl.textContent = '● ' + fmtTime(Date.now() - recStartAt);
            }, 250);
          }

          paintRecording();
          if (isRecording) {
            statusEl.textContent = '● ' + fmtTime(Date.now() - recStartAt);
            startTick();
          }

          btnEl.addEventListener('click', () => {
            toggleRecording();
          });

          /* 注册给模块级录音核心的回调 */
          ui = {
            onTick() {
              if (disposed) return;
              paintRecording();
              if (isRecording) {
                statusEl.textContent = '● ' + fmtTime(Date.now() - recStartAt);
                startTick();
              } else if (tickTimer) {
                clearInterval(tickTimer);
                tickTimer = null;
              }
            },
            onDone(info, err) {
              if (disposed) return;
              paintRecording();
              if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
              if (err) {
                hintEl.textContent = err;
                return;
              }
              if (info) {
                hintEl.textContent = `已保存 ${fmtSize(info.size)}`;
                setTimeout(() => { if (!disposed) hintEl.textContent = ''; }, 2600);
              }
              loadList();
            },
            onError(msg) {
              if (disposed) return;
              paintRecording();
              hintEl.textContent = msg || '录音失败';
            },
          };

          foregroundRefresh = () => {
            if (disposed) return;
            paintRecording();
            if (isRecording) {
              statusEl.textContent = '● ' + fmtTime(Date.now() - recStartAt);
              startTick();
            }
            loadList();
          };

          loadList();

          return () => {
            disposed = true;
            ui = null;
            foregroundRefresh = null;
            if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
            stopPlayback();
            /* ★ 录音不在这里停：切后台/切页面继续录，只有 onShutdown 才停 */
          };
        },
      },
    },
  });
})();
