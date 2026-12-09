/* =========================================================
   share.js —— 橙子分享（WujiShare）P2P 文件分享

   - 复用电话的 PeerJS peer（号码 = 电话运行时号码），不另建连接
   - 号码直接取电话的 window.WujiPhoneNumber()，多标签页各读各的，不串号
   - 文件分片走 DataChannel，不经过任何服务器
   - 分享面板：应用级 route（类似 Android Activity），slide-up 转场
   - 面板样式全部内联（ShadowRoot 内 head 注入的样式穿透不了）
   - 号码输入框用自绘字段(data-wj-field) + 数字输入法
   ========================================================= */
(() => {
  'use strict';

  const BUNDLE = 'com.wujios.share';
  const NUM_RE = /^1\d{5}$/;
  const CHUNK = 15 * 1024;                      // 每片 15KB（保守，兼容各浏览器）
  const TAG = '__orangeShare';

  function getNumber() {
    /* ★ 直接取电话运行时的号码（电话 UI 显示的也是它），避免多标签页读
       localStorage 串号：各 tab 的 peer 号码独立，unavailable-id 换号后也一致。 */
    try {
      const n = String(window.WujiPhoneNumber?.() || '').trim();
      return NUM_RE.test(n) ? n : '';
    } catch { return ''; }
  }
  function toast(msg) { try { WujiToast?.show?.(msg); } catch { } }
  /* 橙子分享开关（独立于电话：关闭只影响文件接收/发送，不影响通话） */
  function isEnabled() {
    try {
      if (window.WujiControlCenter?.getToggle) return !!WujiControlCenter.getToggle('orangeshare');
      return Store.get('wujios.orangeshare', true) !== false;
    } catch { return false; }
  }

  /* ---------- 收件缓冲：id -> { meta, chunks:Map, timer } ---------- */
  const inbox = new Map();

  function peer() {
    try { return window.WujiPhonePeer?.() || null; } catch { return null; }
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
      const res = await WujiDialog.show({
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
      if (!window.WujiFileSystem?.add) throw new Error('文件系统不可用');
      const safe = String(name || '收到的文件').replace(/[\\/:*?"<>|]/g, '_');
      /* ★ 保留原文件名（不再加时间戳前缀）。
         重名由 WujiFileSystem.add 的 underscore 风格自动处理：
           a.png → a_1.png → a_2.png；无扩展名 a → a_1 */
      const fileName = safe;
      const file = new File([blob], safe, { type: blob.type });
      /* 图片存 Pictures，其它文件存 ChengziShare/（不存在则创建） */
      const isImage = /^image\//i.test(blob.type) || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(safe);
      if (isImage) {
        await WujiFileSystem.add(['Pictures'], file, { name: fileName, nameStyle: 'underscore' });
        try { window.dispatchEvent(new CustomEvent('wuji:photos-changed')); } catch { }
      } else {
        try { await WujiFileSystem.mkdir([], 'ChengziShare'); } catch { }
        await WujiFileSystem.add(['ChengziShare'], file, { name: fileName, nameStyle: 'underscore' });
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

  window.WujiShare = {
    getNumber, onData, onPeerReady,
    route: shareRoute, open,
    get isOpen() { return false; },
    get enabled() { return !!getNumber(); },
  };
})();
