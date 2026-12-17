/* =========================================================
   apps/camera.js —— 相机
   拍照：getUserMedia → 跟随窗口比例 cover 裁切，长边 1440 → /Pictures/photo_xxx.jpg
   录像：canvas.captureStream → MediaRecorder（固定 16:9 横屏，等比 contain 不裁切）
         优先 H.264/MP4，回退 VP9/WebM → /Pictures/video_xxx.mp4
   ========================================================= */
(() => {
  const BUNDLE = 'com.openzhuzi.camera';

  /* 拍照：输出比例跟随窗口，长边压到 1440。
     录像：固定 16:9 横屏，等比缩放 contain（不裁切，必要时加黑边）。 */
  const PHOTO_MAX_EDGE = 1440;
  const VIDEO_MAX_EDGE = 1280;   // iWuji → 960×1280(3:4)；电脑 → 1280×720(16:9)

  /* 设备判断：iWuji 录像 3:4 竖屏 cover；电脑(电脑端)录像 16:9 横屏 contain */
  /* ★ 用能力判断取代平台判断：宽屏宿主才用 16:9 取景 */
  const isPC = () => !!(window.OpenZhuzi && window.OpenZhuzi.can('widescreen'));
  const VIDEO_ASPECT_16_9 = 16 / 9;

  /* 码率：1280×720@30 用 4Mbps，1 分钟约 30MB */
  const VIDEO_BPS = 4_000_000;
  const AUDIO_BPS = 128_000;
  const MAX_REC_MS = 10 * 60 * 1000;   // 单段最长 10 分钟，防写爆存储

  /* 当前挂载页面的采集控制回调（foreground/background 钩子调用） */
  let foregroundResume = null;
  let backgroundPause = null;

  /* 模式按钮图标：当前是什么模式就显示什么图标 */
  const ICON_MODE_PHOTO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.2-1.7A1 1 0 0 1 9.2 4h5.6a1 1 0 0 1 .8.4L16.8 6h1.7A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z" />
    <circle cx="12" cy="12.5" r="3.6" />
  </svg>`;

  const ICON_MODE_VIDEO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <rect x="2.5" y="6.5" width="13" height="11" rx="2.4" />
    <path d="M15.5 11l5-2.6v7.2l-5-2.6z" />
  </svg>`;

  /* 水印开关：审批印章（往下的箭头落在横线上） */
  const ICON_STAMP_ON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3v10" />
    <path d="M8.5 9.5 12 13l3.5-3.5" />
    <path d="M5 17h14" />
    <path d="M7 20h10" />
  </svg>`;

  /* 水印关闭：印章被斜线划掉 */
  const ICON_STAMP_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 3v10" />
    <path d="M8.5 9.5 12 13l3.5-3.5" />
    <path d="M5 17h14" />
    <path d="M7 20h10" />
    <line x1="3" y1="3" x2="21" y2="21" />
  </svg>`;

  /* ---------- 录像容器/编码探测 ----------
     H.264 优先：MP4 的兼容性最好（微信、相册、剪辑软件、Windows 缩略图都认），
     且桌面 Chrome 的 H.264 走系统硬件编码器。
     VP9 回退：Chrome 系都支持，Firefox 只支持这个。
     都拿不到就返回空串，由调用方提示不支持。 */
  function pickRecorderMime(withAudio) {
    if (typeof MediaRecorder === 'undefined') return '';
    const list = withAudio ? [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',   // H.264 Baseline + AAC-LC
      'video/mp4;codecs=avc1.4D401F,mp4a.40.2',   // H.264 Main
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp09.00.10.08,opus',
      'video/webm',
    ] : [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4;codecs=avc1.4D401F',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp09.00.10.08',
      'video/webm',
    ];
    for (const mime of list) {
      try { if (MediaRecorder.isTypeSupported(mime)) return mime; } catch { }
    }
    return '';
  }

  /* 把 <video> 按 cover 方式裁进目标尺寸的画布（手机端：保持 3:4，居中裁切） */
  function drawCover(ctx, srcEl, W, H) {
    const vw = srcEl.videoWidth;
    const vh = srcEl.videoHeight;
    if (!vw || !vh) return false;

    const wantAspect = W / H;
    const srcAspect = vw / vh;
    let sw, sh, sx, sy;
    if (srcAspect > wantAspect) {
      sh = vh;
      sw = vh * wantAspect;
      sx = (vw - sw) / 2;
      sy = 0;
    } else {
      sw = vw;
      sh = vw / wantAspect;
      sx = 0;
      sy = (vh - sh) / 2;
    }
    ctx.drawImage(srcEl, sx, sy, sw, sh, 0, 0, W, H);
    return true;
  }

  /* 把 <video> 等比缩放塞进目标画布（contain）：不裁切，比例不符处留黑边。
     录像用这个——固定 16:9 输出，源不是 16:9 就在左右或上下补黑。 */
  function drawContain(ctx, srcEl, W, H) {
    const vw = srcEl.videoWidth;
    const vh = srcEl.videoHeight;
    if (!vw || !vh) return false;

    const scale = Math.min(W / vw, H / vh);
    const dw = Math.round(vw * scale);
    const dh = Math.round(vh * scale);
    const dx = Math.round((W - dw) / 2);
    const dy = Math.round((H - dh) / 2);

    /* 先铺黑底再贴画面，避免出现上一帧残影 */
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(srcEl, 0, 0, vw, vh, dx, dy, dw, dh);
    return true;
  }

  /* 按给定宽高比 + 最大长边，算出输出尺寸。
     H.264 要求宽高为偶数，所以向下取偶。 */
  function sizeForAspect(aspect, maxEdge) {
    if (!aspect || !isFinite(aspect) || aspect <= 0) aspect = 16 / 9;
    let w, h;
    if (aspect >= 1) {
      /* 横或方：宽是长边 */
      w = maxEdge;
      h = Math.round(maxEdge / aspect);
    } else {
      /* 竖：高是长边 */
      h = maxEdge;
      w = Math.round(maxEdge * aspect);
    }
    w -= w % 2;
    h -= h % 2;
    return { w: Math.max(2, w), h: Math.max(2, h) };
  }

  /* 水印（左下标机型、右下标时间），画布尺寸自适应字号 */
  function paintWatermark(ctx, W, H) {
    const wmSize = Math.max(14, Math.round(W * 0.038));
    ctx.font = `600 ${wmSize}px -apple-system, "PingFang SC", sans-serif`;
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = wmSize * 0.5;
    ctx.textBaseline = 'bottom';

    const pad = Math.round(wmSize * 0.8);
    const model = (window.OpenZhuzi.config.devicemodel || 'WujiOS');
    const now = new Date();
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const timeText = `${now.getFullYear()}-${mo}-${dd} ${hh}:${mm}`;

    ctx.textAlign = 'left';
    ctx.fillText(model, pad, H - pad);
    ctx.textAlign = 'right';
    ctx.fillText(timeText, W - pad, H - pad);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
  }

  function fmtRecTime(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  ZhuziApps.register({
    bundlename: BUNDLE,
    name: '相机',
    icon: '../assets/camera.svg',
    initialRoute: 'home',
    version: '1.5.1',

    /* ★ 前台恢复采集 / 后台停止采集（省电 + 隐私）。
       用函数钩子，不再依赖事件广播。 */
    foreground() {
      try { foregroundResume?.(); } catch (e) { console.error('[camera foreground]', e); }
    },
    background() {
      try { backgroundPause?.(); } catch (e) { console.error('[camera background]', e); }
    },

    styles: `
      .cam-page {
        position: absolute; inset: 0;
        background: #000;
        overflow: hidden;
      }
      /* ★ 取景框直接铺满整个页面，尺寸交给 CSS。
         拍照（cover）→ 铺满不留黑边，和保存的裁切结果一致；
         录像（contain）→ 16:9 等比缩放到最大且完整可见，比例不符处补黑边。
         不再用 JS 量宽高，避免时机不对导致框和页面不等大。 */
      .cam-stage {
        position: absolute; inset: 0;
        background: #000;
        overflow: hidden;
      }
      .cam-video {
        position: absolute; inset: 0;
        width: 100%; height: 100%;
        object-fit: cover;
        background: #000;
        -webkit-tap-highlight-color: transparent;
      }
      /* 录像取景：等比缩放，完整可见，不裁切 */
      .cam-page.is-video .cam-video { object-fit: cover; }          /* iWuji：竖屏铺满 */
      .cam-page.is-pc.is-video .cam-video { object-fit: contain; }  /* 电脑：16:9 横屏完整可见 */
      .cam-flash {
        position: absolute; inset: 0;
        background: #fff;
        opacity: 0;
        pointer-events: none;
        transition: opacity .06s;
        z-index: 2;
      }
      .cam-flash.is-show { opacity: .85; }

      .cam-rec-timer {
        position: absolute;
        top: calc(var(--statusbar-h, 0px) + 14px);
        left: 50%;
        transform: translateX(-50%);
        display: none;
        align-items: center;
        gap: 8px;
        padding: 6px 15px;
        border-radius: 999px;
        background: rgba(0,0,0,.55);
        color: #fff;
        font-size: 16px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        letter-spacing: .5px;
        z-index: 4;
        pointer-events: none;
      }
      .cam-rec-timer.is-show { display: flex; }
      .cam-rec-timer__dot {
        width: 10px; height: 10px;
        border-radius: 50%;
        background: #ff3b30;
        animation: cam-blink 1s steps(1, end) infinite;
      }
      @keyframes cam-blink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: .15; }
      }

      .cam-error {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        align-items: center; justify-content: center;
        gap: 14px;
        padding: 40px 32px;
        background: #101828;
        color: #e9ecf2;
        text-align: center;
        z-index: 5;
      }
      .cam-error[hidden] { display: none; }
      .cam-error__title {
        font-size: var(--wj-fs-lg);
        font-weight: 600;
      }
      .cam-error__msg {
        font-size: var(--wj-fs-md);
        color: #8a93a4;
        line-height: 1.7;
        max-width: 280px;
      }

      .cam-shutter-bar {
        position: absolute;
        left: 0; right: 0;
        bottom: 0;
        padding: 24px 24px calc(28px + env(safe-area-inset-bottom, 0px));
        display: flex; align-items: center; justify-content: space-between;
        z-index: 3;
        pointer-events: none;
      }
      .cam-shutter {
        pointer-events: auto;
        width: 78px; height: 78px;
        border: 0;
        border-radius: 50%;
        background: #fff;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer;
        box-shadow:
          0 0 0 4px rgba(255,255,255,.35),
          0 6px 20px rgba(0,0,0,.4);
        transition: transform .1s, background .1s;
        -webkit-tap-highlight-color: transparent;
      }
      .cam-shutter:active { transform: scale(.92); background: #e5e5e5; }
      .cam-shutter:disabled { opacity: .4; cursor: not-allowed; }

      /* 录像中：红底 + 白色圆角方块 */
      .cam-shutter.is-rec { background: #ff3b30; }
      .cam-shutter.is-rec:active { transform: scale(.92); background: #e0332b; }
      .cam-shutter.is-rec::after {
        content: '';
        width: 30px; height: 30px;
        border-radius: 7px;
        background: #fff;
      }

      .cam-tool {
        pointer-events: auto;
        flex: 0 0 auto;
        width: 58px; height: 58px;
        border: 0;
        border-radius: 50%;
        background: rgba(0,0,0,.4);
        color: #fff;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer;
        z-index: 4;
        -webkit-tap-highlight-color: transparent;
      }
      .cam-tool:active { transform: scale(.92); background: rgba(0,0,0,.6); }
      .cam-tool[disabled] { opacity: .45; cursor: not-allowed; }
      .cam-tool svg { width: 30px; height: 30px; display: block; }

      /* 录像模式下的模式按钮：红点提示 */
      .cam-tool--mode.is-video {
        background: rgba(255,59,48,.9);
      }
    `,

    routes: {
      home: {
        name: 'home',
        statusBar: { immersive: true },
        render() {
          return `
            <div class="cam-page ${isPC() ? 'is-pc' : 'is-mobile'}">
              <!-- 取景框：CSS 铺满页面；录像模式下 video 用 contain 等比完整可见 -->
              <div class="cam-stage" id="camStage">
                <video class="cam-video" id="camVideo"
                       autoplay playsinline muted></video>
              </div>
              <div class="cam-flash" id="camFlash"></div>
              <div class="cam-rec-timer" id="camRecTimer">
                <span class="cam-rec-timer__dot"></span>
                <span id="camRecTime">00:00</span>
              </div>
              <div class="cam-shutter-bar">
                <button class="cam-tool cam-tool--mode" id="camMode"
                        type="button" aria-label="切换到录像" disabled>${ICON_MODE_PHOTO}</button>
                <button class="cam-shutter" id="camShutter"
                        type="button" aria-label="拍照" disabled></button>
                <button class="cam-tool cam-tool--mark" id="camWatermark"
                        type="button" aria-label="水印开关">${ICON_STAMP_OFF}</button>
              </div>
              <div class="cam-error" id="camError" hidden></div>
              <canvas id="camCanvas" hidden></canvas>
              <canvas id="camRecCanvas" hidden></canvas>
            </div>
          `;
        },

        mount(root) {
          const pageEl = root.querySelector('.cam-page');
          const videoEl = root.querySelector('#camVideo');
          const flashEl = root.querySelector('#camFlash');
          const shutterEl = root.querySelector('#camShutter');
          const errorEl = root.querySelector('#camError');
          const canvasEl = root.querySelector('#camCanvas');
          const recCanvasEl = root.querySelector('#camRecCanvas');
          const modeEl = root.querySelector('#camMode');
          const markEl = root.querySelector('#camWatermark');
          const recTimerEl = root.querySelector('#camRecTimer');
          const recTimeEl = root.querySelector('#camRecTime');

          let stream = null;          // 摄像头流（拍照时 audio:false）
          let audioStream = null;     // 录像时按需申请的麦克风流
          let disposed = false;
          let busy = false;           // 拍照/启动录像中
          let mode = 'photo';         // 'photo' | 'video'
          let watermark = false;      // 水印开关，默认关

          /* 录像状态 */
          let recorder = null;
          let recStream = null;
          let recChunks = [];         // 仅在浏览器不支持流式写时作兜底
          let recWroteBytes = 0;
          let recRAF = 0;
          let recDrawing = false;     // 绘制循环是否该继续（比判断 recorder 更可靠）
          let recTick = null;
          let recStartAt = 0;
          let recMaxTimer = null;

          /* ---------- 取景框比例（只用于决定保存尺寸，不再设置 DOM 尺寸） ----------
             拍照：跟随取景框实际比例 —— 框是什么比例，照片就是什么比例，不留黑边
             录像：固定 16:9 横屏
             取景框本身由 CSS 用 inset:0 铺满页面，不再靠 JS 量宽高。
             这里量 pageEl 而不是 root：root 是路由容器，可能带 padding。 */
          function stageAspect() {
            /* 录像：iWuji 固定 3:4 竖屏；电脑固定 16:9 横屏 */
            if (mode === 'video') return isPC() ? VIDEO_ASPECT_16_9 : 3 / 4;
            const r = pageEl.getBoundingClientRect();
            let w = r.width;
            let h = r.height;
            if (!w || !h) {
              w = root.clientWidth || window.innerWidth;
              h = root.clientHeight || window.innerHeight;
            }
            if (!w || !h) return 3 / 4;
            return w / h;
          }

          function showError(title, msg) {
            errorEl.hidden = false;
            errorEl.innerHTML = `
              <div class="cam-error__title">${escapeHtml(title)}</div>
              <div class="cam-error__msg">${escapeHtml(msg)}</div>
            `;
            videoEl.style.display = 'none';
            shutterEl.disabled = true;
            if (modeEl) modeEl.disabled = true;
          }

          /* 停掉摄像头采集（后台/销毁时调用） */
          function stopStream() {
            if (stream) {
              stream.getTracks().forEach(t => t.stop());
              stream = null;
            }
            try { videoEl.srcObject = null; } catch { }
          }

          function stopAudio() {
            if (audioStream) {
              audioStream.getTracks().forEach(t => t.stop());
              audioStream = null;
            }
          }

          async function init() {
            if (!window.ZhuziFileSystem?.supported) {
              showError('文件系统不可用', '当前浏览器不支持保存照片');
              return;
            }

            if (!navigator.mediaDevices?.getUserMedia) {
              showError('不支持相机', '当前浏览器不支持摄像头访问');
              return;
            }

            try {
              /* 拍照路径不要麦克风权限，避免一进相机就弹两次授权 */
              stream = await navigator.mediaDevices.getUserMedia({
                video: {
                  facingMode: { ideal: 'environment' },
                  width: { ideal: 1920 },
                  height: { ideal: 1440 },
                },
                audio: false,
              });
            } catch (e) {
              const n = e?.name || '';
              if (n === 'NotAllowedError' || n === 'PermissionDeniedError') {
                showError('未授予相机权限', '请在浏览器设置中允许访问摄像头');
              } else if (n === 'NotFoundError' || n === 'DevicesNotFoundError') {
                showError('找不到摄像头', '当前设备没有可用的摄像头');
              } else if (n === 'NotReadableError') {
                showError('摄像头被占用', '可能有其他应用正在使用摄像头');
              } else {
                showError('无法打开相机', e?.message || '未知错误');
              }
              return;
            }

            if (disposed) {
              stream.getTracks().forEach(t => t.stop());
              stream = null;
              return;
            }

            videoEl.srcObject = stream;
            try { await videoEl.play(); } catch { }
            shutterEl.disabled = false;
            if (modeEl) modeEl.disabled = false;
          }

          /* ---------- 拍照 ----------
             手机（iwuji）：固定 1080×1440（3:4），居中裁切。
             电脑（pc）：按取景框比例输出（= 窗口比例，clamp 到 9:16~16:9），
                         长边压到 1440 以内，画面用 cover 居中裁切，
                         与取景框所见完全一致。 */
          async function capture() {
            if (busy || !stream) return;
            busy = true;
            shutterEl.disabled = true;

            flashEl.classList.add('is-show');
            setTimeout(() => flashEl.classList.remove('is-show'), 120);

            try {
              const vw = videoEl.videoWidth;
              const vh = videoEl.videoHeight;
              if (!vw || !vh) throw new Error('摄像头尚未就绪');

              /* 拍照跟随窗口比例，长边压到 1440。
                 用 cover 裁切：照片比例 == 取景框比例，所见即所得。 */
              const size = sizeForAspect(stageAspect(), PHOTO_MAX_EDGE);
              const outW = size.w;
              const outH = size.h;

              canvasEl.width = outW;
              canvasEl.height = outH;

              const c2d = canvasEl.getContext('2d');
              if (!drawCover(c2d, videoEl, outW, outH)) {
                throw new Error('摄像头尚未就绪');
              }

              if (watermark) paintWatermark(c2d, outW, outH);

              const blob = await new Promise((resolve, reject) => {
                canvasEl.toBlob(
                  b => b ? resolve(b) : reject(new Error('生成图片失败')),
                  'image/jpeg',
                  0.9
                );
              });

              const name = `photo_${Date.now()}.jpg`;
              const file = new File([blob], name, { type: 'image/jpeg' });

              await ZhuziFileSystem.add(['Pictures'], file, { name });

              window.dispatchEvent(new CustomEvent('wuji:photos-changed'));

              if (navigator.vibrate) { try { navigator.vibrate(20); } catch { } }
              try { window.ZhuziToast?.show?.('已保存到 Pictures'); } catch { }
            } catch (e) {
              console.error('[camera] capture failed', e);
              try { window.ZhuziToast?.show?.('拍照失败：' + (e?.message || '未知')); } catch { }
            } finally {
              busy = false;
              if (!disposed) shutterEl.disabled = false;
            }
          }

          /* ---------- 录像 ---------- */
          async function ensureAudio() {
            if (audioStream) return audioStream;
            try {
              audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            } catch (e) {
              /* 没麦克风/被拒 → 录无声视频，不阻断 */
              console.warn('[camera] no audio', e?.name);
              audioStream = null;
            }
            return audioStream;
          }

          function setRecordingUI(on) {
            if (on) {
              recTimerEl.classList.add('is-show');
              shutterEl.classList.add('is-rec');
              shutterEl.setAttribute('aria-label', '停止录像');
              if (modeEl) modeEl.disabled = true;
              if (markEl) markEl.disabled = true;
            } else {
              recTimerEl.classList.remove('is-show');
              shutterEl.classList.remove('is-rec');
              shutterEl.setAttribute('aria-label', '拍照');
              if (modeEl) modeEl.disabled = false;
              if (markEl) markEl.disabled = false;
              recTimeEl.textContent = '00:00';
            }
          }

          function cleanupRecording() {
            recDrawing = false;
            if (recRAF) { cancelAnimationFrame(recRAF); recRAF = 0; }
            if (recTick) { clearInterval(recTick); recTick = null; }
            if (recMaxTimer) { clearTimeout(recMaxTimer); recMaxTimer = null; }
            if (recStream) {
              recStream.getTracks().forEach(t => t.stop());
              recStream = null;
            }
            stopAudio();
            recorder = null;
            recStartAt = 0;
          }

          async function startRecording() {
            if (busy || !stream) return;
            busy = true;
            shutterEl.disabled = true;

            try {
              const vw = videoEl.videoWidth;
              const vh = videoEl.videoHeight;
              if (!vw || !vh) throw new Error('摄像头尚未就绪');

              const audio = await ensureAudio();
              const mime = pickRecorderMime(!!audio);
              if (!mime) throw new Error('当前浏览器不支持录像');

              /* 录像比例跟随取景框，cover 铺满裁切、不留黑边。
                 竖屏设备输出竖屏视频，所见即所得。 */
              const size = sizeForAspect(stageAspect(), VIDEO_MAX_EDGE);
              const recW = size.w;
              const recH = size.h;

              recCanvasEl.width = recW;
              recCanvasEl.height = recH;
              const rc2d = recCanvasEl.getContext('2d');
              recDrawing = true;

              /* 先画一帧，保证 captureStream 首帧不是空白。
                 iWuji：3:4 cover 铺满；电脑：16:9 contain 留黑边 */
              const paintFrame = () => {
                if (isPC()) drawContain(rc2d, videoEl, recW, recH);
                else drawCover(rc2d, videoEl, recW, recH);
              };
              paintFrame();

              const canvasStream = recCanvasEl.captureStream(30);
              const tracks = [canvasStream.getVideoTracks()[0]];
              if (audio && audio.getAudioTracks()[0]) tracks.push(audio.getAudioTracks()[0]);
              recStream = new MediaStream(tracks);

              const opts = {
                mimeType: mime,
                videoBitsPerSecond: VIDEO_BPS,
              };
              if (audio) opts.audioBitsPerSecond = AUDIO_BPS;

              try {
                recorder = new MediaRecorder(recStream, opts);
              } catch (e) {
                /* 带音轨不被接受 → 退回纯视频 */
                if (audio) {
                  recStream = new MediaStream([canvasStream.getVideoTracks()[0]]);
                  stopAudio();
                  const mime2 = pickRecorderMime(false);
                  if (!mime2) throw new Error('当前浏览器不支持录像');
                  recorder = new MediaRecorder(recStream, {
                    mimeType: mime2,
                    videoBitsPerSecond: VIDEO_BPS,
                  });
                } else {
                  throw e;
                }
              }

              /* ★ 流式写入：分片直接落盘，不堆在内存里。
                 10 分钟 960×1280@1.8Mbps 约 130MB，全存内存会 OOM。 */
              const usedMime = mime;
              const containerType = usedMime.split(';')[0];
              const isMp4 = containerType === 'video/mp4';
              const ext = isMp4 ? 'mp4' : 'webm';
              const fileName = `video_${Date.now()}.${ext}`;

              let writer = null;
              let writeChain = Promise.resolve();   // 串行化写入，防乱序
              let wroteBytes = 0;

              try {
                writer = await ZhuziFileSystem.openWriter(['Pictures'], fileName, { overwrite: true });
              } catch (e) {
                /* 浏览器不支持流式写 → 退回内存累积（小段还能用，长段会吃内存） */
                console.warn('[camera] openWriter failed, fallback to memory', e);
                writer = null;
              }

              recChunks = [];
              recWroteBytes = 0;

              recorder.ondataavailable = ev => {
                if (!ev.data || !ev.data.size) return;

                if (writer) {
                  /* 必须按到达顺序串行写，写入本身是异步的 */
                  writeChain = writeChain
                    .then(() => writer.write(ev.data))
                    .then(() => { recWroteBytes += ev.data.size; })
                    .catch(err => {
                      console.error('[camera] stream write failed', err);
                      /* 写盘失败就退回内存累积，别丢数据 */
                      recChunks.push(ev.data);
                      writer = null;
                    });
                } else {
                  recChunks.push(ev.data);
                  recWroteBytes += ev.data.size;
                }
              };

              recorder.onerror = err => {
                console.error('[camera] recorder error', err);
                try { window.ZhuziToast?.show?.('录像出错'); } catch { }
                try { stopRecording(); } catch { }
              };

              recorder.onstop = async () => {
                cleanupRecording();
                setRecordingUI(false);

                try {
                  /* 等所有分片写完 */
                  await writeChain;

                  let savedName = null;
                  let totalBytes = recWroteBytes;

                  if (writer) {
                    if (totalBytes <= 0) {
                      await writer.abort().catch(() => { });
                      throw new Error('没有录到内容');
                    }
                    const saved = await writer.close();
                    savedName = saved.name;
                    totalBytes = saved.size;
                  } else {
                    /* 兜底路径：内存里的分片拼成 Blob 再写 */
                    const chunks = recChunks;
                    recChunks = [];
                    if (!chunks.length) throw new Error('没有录到内容');
                    const blob = new Blob(chunks, { type: containerType });
                    await ZhuziFileSystem.add(['Pictures'], new File([blob], fileName, { type: containerType }), { name: fileName });
                    totalBytes = blob.size;
                    savedName = fileName;
                  }

                  window.dispatchEvent(new CustomEvent('wuji:photos-changed'));

                  const mb = totalBytes / 1048576;
                  try {
                    window.ZhuziToast?.show?.(`已保存 ${mb.toFixed(1)}MB 到 Pictures`);
                  } catch { }
                } catch (e) {
                  console.error('[camera] save video failed', e);
                  try { writer?.abort?.(); } catch { }
                  try { window.ZhuziToast?.show?.('保存录像失败：' + (e?.message || '未知')); } catch { }
                } finally {
                  recChunks = [];
                  recWroteBytes = 0;
                  busy = false;
                  if (!disposed) shutterEl.disabled = false;
                }
              };

              recorder.start(1000);   // 每秒切一块，避免长时间堆内存

              /* ★ 绘制循环必须在 recorder 已 start 之后再启动：
                 captureStream 只在画布内容变化时才产生新帧，
                 若循环没跑起来，录出来就是一帧静止画面（音频照常有）。
                 这里用 recDrawing 标志控制，不用 recorder 是否存在做判断。 */
              const drawFrame = () => {
                if (!recDrawing || disposed) return;
                /* iWuji：cover 铺满；电脑：contain 留黑边 */
                paintFrame();
                if (watermark) {
                  paintWatermark(rc2d, recW, recH);
                }
                recRAF = requestAnimationFrame(drawFrame);
              };
              recRAF = requestAnimationFrame(drawFrame);

              recStartAt = Date.now();
              setRecordingUI(true);
              recTimeEl.textContent = '00:00';

              /* ★ 录像中快门必须可点（用来停止），只是不允许再进 startRecording。
                 这里把 busy 放回 false，改用 recorder.state 做互斥。 */
              busy = false;
              if (!disposed) shutterEl.disabled = false;

              recTick = setInterval(() => {
                if (!recStartAt) return;
                recTimeEl.textContent = fmtRecTime(Date.now() - recStartAt);
              }, 250);

              recMaxTimer = setTimeout(() => {
                try {
                  window.ZhuziToast?.show?.('已达单段最长 10 分钟');
                  stopRecording();
                } catch { }
              }, MAX_REC_MS);

              if (navigator.vibrate) { try { navigator.vibrate([20, 40, 20]); } catch { } }
            } catch (e) {
              console.error('[camera] start recording failed', e);
              cleanupRecording();
              setRecordingUI(false);
              busy = false;
              if (!disposed) shutterEl.disabled = false;
              try {
                window.ZhuziToast?.show?.('录像失败：' + (e?.message || '未知'));
              } catch { }
            }
          }

          function stopRecording() {
            if (!recorder || recorder.state === 'inactive') return;
            try { recorder.stop(); } catch (e) {
              console.error('[camera] stop failed', e);
            }
            if (navigator.vibrate) { try { navigator.vibrate(12); } catch { } }
          }

          /* 快门：拍照模式拍照，录像模式开始/停止录像 */
          shutterEl.addEventListener('click', () => {
            if (mode === 'video') {
              if (recorder && recorder.state === 'recording') stopRecording();
              else if (!busy) startRecording();
            } else {
              if (!busy) capture();
            }
          });

          /* 模式切换：拍照 ⇄ 录像（录像中不允许切） */
          if (modeEl) {
            modeEl.addEventListener('click', () => {
              if (recorder && recorder.state === 'recording') return;
              mode = mode === 'photo' ? 'video' : 'photo';
              const isVid = mode === 'video';
              modeEl.innerHTML = isVid ? ICON_MODE_VIDEO : ICON_MODE_PHOTO;
              modeEl.classList.toggle('is-video', isVid);
              modeEl.setAttribute('aria-label', isVid ? '切换到拍照' : '切换到录像');
              shutterEl.setAttribute('aria-label', isVid ? '开始录像' : '拍照');
              /* ★ 录像取景用 contain（等比完整可见），拍照用 cover（铺满不留边） */
              pageEl.classList.toggle('is-video', isVid);
              if (navigator.vibrate) { try { navigator.vibrate(8); } catch { } }
            });
          }

          if (markEl) {
            markEl.addEventListener('click', () => {
              watermark = !watermark;
              markEl.innerHTML = watermark ? ICON_STAMP_ON : ICON_STAMP_OFF;
              if (navigator.vibrate) { try { navigator.vibrate(8); } catch { } }
              try {
                window.ZhuziToast?.show?.(watermark ? '水印已开启' : '水印已关闭');
              } catch { }
            });
          }

          init();

          /* ★ 后台停采集、回前台重新采集：注册到模块级钩子，
             由 background()/foreground() 调用，不再用系统事件广播。 */
          foregroundResume = () => {
            if (!disposed && !stream) init();
          };
          backgroundPause = () => {
            /* 后台先停录像（保住已录内容），再关摄像头 */
            if (recorder && recorder.state === 'recording') stopRecording();
            stopStream();
          };

          return () => {
            disposed = true;
            foregroundResume = null;
            backgroundPause = null;

            /* 正在录像：让 onstop 走完正常收尾（close 掉 writer 落盘）。
               不能直接 cleanupRecording()，否则 writer 永远不 close，
               会留下一个 0 字节的残文件。 */
            if (recorder && recorder.state !== 'inactive') {
              try { recorder.stop(); } catch { }
              /* onstop 里会自己 cleanupRecording；这里只停摄像头 */
              stopStream();
              return;
            }

            cleanupRecording();
            stopStream();
          };
        },
      },
    },
  });
})();
