/* =========================================================
   share.js —— 橙子分享（WujiShare）系统级 P2P 文件分享

   - 复用电话的 PeerJS peer（号码 = 电话号码），不另建连接、不占用第二个号码
   - 文件分片走 DataChannel，不经过任何服务器
   - 系统级下方面板：独立 host + WujiNavigation（slide-up 转场）
   - 接收：分片拼装为 Blob → 写入文件系统 Pictures
   ========================================================= */
(() => {
  'use strict';

  const BUNDLE = 'com.wujios.share';
  const NUM_KEY = 'wujios.phone.number';       // 与电话共用号码
  const NUM_RE = /^1\d{5}$/;
  const CHUNK = 15 * 1024;                      // 每片 15KB（保守，兼容各浏览器）
  const TAG = '__orangeShare';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function getNumber() {
    try {
      const n = String(localStorage.getItem(NUM_KEY) || '').trim();
      return NUM_RE.test(n) ? n : '';
    } catch { return ''; }
  }
  function toast(msg) { try { WujiToast?.show?.(msg); } catch { } }
  /* 橙子分享开关（独立于电话：关闭只影响文件接收/发送，不影响通话） */
  function isEnabled() {
    try {
      if (window.WujiControlCenter?.getToggle) return !!WujiControlCenter.getToggle('orangeshare');
      return !!Store.get('wujios.orangeshare', false);
    } catch { return false; }
  }

  /* ---------- 收件缓冲：id -> { meta, chunks:Map, timer } ---------- */
  const inbox = new Map();

  function peer() {
    try { return window.WujiPhonePeer?.() || null; } catch { return null; }
  }

  /* ---------- 接收分片 ---------- */
  function onData(data, conn) {
    if (!data || data[TAG] !== 1) return;
    /* 关闭橙子分享时忽略分享数据（不影响电话信令，电话在 phone.js 里优先处理） */
    if (!isEnabled()) return;
    const kind = data.kind;
    if (kind === 'meta') {
      const box = { meta: data, chunks: new Map(), got: 0, timer: null };
      inbox.set(data.id, box);
      // 超时清理（5 分钟）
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
      if (!window.WujiFileSystem?.add) throw new Error('文件系统不可用');
      const safe = String(name || '收到的文件').replace(/[\\/:*?"<>|]/g, '_');
      const fileName = `${Date.now()}_${safe}`;
      const file = new File([blob], fileName, { type: blob.type });
      await WujiFileSystem.add(['Pictures'], file, { name: fileName });
      try { window.dispatchEvent(new CustomEvent('wuji:photos-changed')); } catch { }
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
    for (const file of files) {
      try {
        const id = 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
        const buf = await file.arrayBuffer();
        const total = Math.max(1, Math.ceil(buf.byteLength / CHUNK));
        conn.send({
          [TAG]: 1, kind: 'meta', id,
          name: file.name || 'file', mime: file.type || 'application/octet-stream',
          size: buf.byteLength, total,
        });
        for (let i = 0; i < total; i++) {
          const slice = buf.slice(i * CHUNK, Math.min((i + 1) * CHUNK, buf.byteLength));
          conn.send({ [TAG]: 1, kind: 'chunk', id, seq: i, buf: slice });
          // 让出事件循环，避免一次塞满缓冲
          if (i % 8 === 7) await new Promise(r => setTimeout(r, 0));
        }
        conn.send({ [TAG]: 1, kind: 'end', id });
        toast(`已发送：${file.name || 'file'}`);
      } catch (e) {
        console.error('[share] send file', e);
        toast('发送失败：' + (e?.message || '未知错误'));
      }
    }
    setTimeout(() => { try { conn.close(); } catch { } }, 1500);
  }

  /* =========================================================
     分享面板：应用级 route（类似 Android Activity）
       - 注入到宿主应用的 nav 栈，slide-up 转场
       - 侧滑进多任务再回来，面板仍在栈里（应用实例未销毁）
       - 调用：宿主 routes 里注册 'share': WujiShare.route，
               点击分享时 WujiShare.open(files, ctx)
     ========================================================= */
  const PANEL_STYLE = `
    .wj-sp { position:absolute; inset:0; display:flex; flex-direction:column;
      padding-top:var(--statusbar-h,36px); font-family:var(--wj-font); color:var(--wj-text); }
    .wj-sp__mask { position:absolute; inset:0; background:rgba(0,0,0,.4); }
    .wj-sp__sheet { position:absolute; left:0; right:0; bottom:0; height:66%; background:#fff;
      border-radius:20px 20px 0 0; overflow:hidden; display:flex; flex-direction:column;
      box-shadow:0 -8px 30px rgba(0,0,0,.2); }
    .wj-sp__head { flex:0 0 auto; padding:16px 18px 12px; display:flex; align-items:center; gap:10px; }
    .wj-sp__title { flex:1; font-size:26px; font-weight:800; }
    .wj-sp__close { width:40px; height:40px; border:0; border-radius:50%; background:var(--wj-bg-alt,#eef1f6);
      font-size:22px; cursor:pointer; color:var(--wj-text); }
    .wj-sp__sub { font-size:20px; color:var(--wj-text-muted); padding:0 18px 10px; }
    .wj-sp__body { flex:1; min-height:0; overflow-y:auto; padding:0 18px 24px; }
    .wj-sp__label { font-size:18px; color:var(--wj-text-dim); margin:8px 0 10px; }
    .wj-sp__input { width:100%; box-sizing:border-box; padding:14px 16px; border:0; border-radius:14px;
      background:var(--wj-bg-alt,#eef1f6); font-size:24px; color:var(--wj-text); outline:none; }
    .wj-sp__btn { width:100%; margin-top:14px; padding:15px; border:0; border-radius:999px;
      background:var(--wj-primary,#3a6ff0); color:#fff; font-size:22px; font-weight:700; cursor:pointer; }
    .wj-sp__btn:disabled { opacity:.5; }
    .wj-sp__tip { margin-top:16px; font-size:17px; line-height:1.6; color:var(--wj-text-dim); }
    .wj-sp__mynum { font-weight:800; color:var(--wj-primary); }
  `;
  let styleInjected = false;
  function ensureStyle() {
    if (styleInjected) return;
    const st = document.createElement('style');
    st.textContent = PANEL_STYLE;
    document.head.appendChild(st);
    styleInjected = true;
  }

  /* 应用级分享 route：宿主把它注册进自己的 routes */
  const shareRoute = {
    name: 'share',
    transition: 'slide-up',

    render(routeCtx) {
      ensureStyle();
      const num = getNumber();
      const files = (routeCtx.data && routeCtx.data.files) || [];
      return `
        <div class="wj-sp">
          <div class="wj-sp__mask" id="wjSpMask"></div>
          <div class="wj-sp__sheet">
            <div class="wj-sp__head">
              <div class="wj-sp__title">橙子分享</div>
              <button class="wj-sp__close" id="wjSpClose" type="button" aria-label="关闭">×</button>
            </div>
            <div class="wj-sp__sub">分享 ${files.length} 个文件</div>
            <div class="wj-sp__body">
              <div class="wj-sp__label">对方号码（我的号码：<span class="wj-sp__mynum">${num || '未开启'}</span>）</div>
              <input class="wj-sp__input" id="wjSpNum" type="tel" inputmode="numeric"
                     maxlength="6" placeholder="输入 6 位号码" autocomplete="off">
              <button class="wj-sp__btn" id="wjSpSend" type="button">发送</button>
              <div class="wj-sp__tip">文件在设备间直连传输，不经过服务器。请让对方先在「设置 → 橙子分享」中打开开关。</div>
            </div>
          </div>
        </div>
      `;
    },

    mount(root, ctx) {
      const files = (ctx.data && ctx.data.files) || [];
      root.querySelector('#wjSpClose')?.addEventListener('click', () => ctx.pop());
      root.querySelector('#wjSpMask')?.addEventListener('click', () => ctx.pop());
      const input = root.querySelector('#wjSpNum');
      const btn = root.querySelector('#wjSpSend');
      if (!input || !btn) return;
      const sync = () => { btn.disabled = !/^1\d{5}$/.test(input.value.trim()); };
      input.addEventListener('input', sync);
      sync();
      btn.addEventListener('click', async () => {
        const target = input.value.trim();
        if (!/^1\d{5}$/.test(target)) { toast('请输入 6 位号码'); return; }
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

  /* ---------- peer 就绪（电话 open 时回调） ---------- */
  function onPeerReady(p, pid) {
    // 号码与电话一致；这里不做额外事，仅为将来扩展预留
  }

  window.WujiShare = {
    getNumber, onData, onPeerReady,
    route: shareRoute, open,
    get isOpen() { return !!(host && host.classList.contains('is-open')); },
    get enabled() { return !!getNumber(); },
  };
})();
