(() => {
  'use strict';

  /* =========================================================
     吴际牛逼生成器 com.wujinb.nbcreator
       - 主页只有一个表单；标题栏（含右侧预览）用 flex 固定，不随表单滚动
       - 预览只显示脸，不显示「吴际牛逼」
       - 导出到图库时可选在下方追加四个粗体黑字「吴际牛逼」
     ========================================================= */
  const BUNDLE = 'com.wujinb.nbcreator';
  const FACE = 300;                       // canvas 逻辑尺寸
  const COLORS = [
    { name: '红', value: '#F4473B' },
    { name: '橙', value: '#FF9436' },
    { name: '黄', value: '#FFD83B' },
    { name: '绿', value: '#5CC65C' },
  ];
  const ANGERS = ['不生气', '有点生气', '非常生气'];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  function toast(msg) { try { ZhuziToast?.show?.(msg); } catch { } }

  /* 把 #rrggbb 按 amount(-1..1) 调亮/调暗，用于渐变暗部 */
  function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
      const t = amount < 0 ? v * (1 + amount) : v + (255 - v) * amount;
      return Math.max(0, Math.min(255, Math.round(t)));
    });
    return 'rgb(' + ch.join(',') + ')';
  }

  /* 在 ctx 上画脸（不负责清背景；调用方自行铺底）。
     opts: { happy:1..7, anger:0..2, color:'#rrggbb', size:number }
     嘴巴：长度固定，用弧度表达开心程度 —— t=-1 伤心(向下弯到超出)，
     t=+1 开心(向上弯到超出)。 */
  function drawFace(ctx, opts) {
    const size = opts.size || FACE;
    const happy = opts.happy, anger = opts.anger || 0, color = opts.color || '#FFD83B';
    const cx = size * 0.5, cy = size * 0.46, R = size * 0.347;
    const k = size / FACE;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    /* 脸（可选渐变：从左上高光到右下加深，纯色时保持原样） */
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    if (opts.gradient) {
      const g = ctx.createRadialGradient(
        cx - R * 0.35, cy - R * 0.40, R * 0.10,
        cx, cy, R * 1.15);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, color);
      g.addColorStop(1, shade(color, -0.28));
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = color;
    }
    ctx.fill();
    ctx.lineWidth = 6 * k;
    ctx.strokeStyle = '#3a2410';
    ctx.stroke();

    /* 眼睛（大一点） */
    const ex = R * 0.42, ey = cy - R * 0.16;
    const er = R * 0.13;
    ctx.fillStyle = '#3a2410';
    ctx.beginPath(); ctx.arc(cx - ex, ey, er, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + ex, ey, er, 0, Math.PI * 2); ctx.fill();

    /* 生气：只有一个居中皱痕，往下的折线（⌄）；非常生气更陡更粗 */
    if (anger > 0) {
      ctx.strokeStyle = '#3a2410';
      ctx.lineWidth = (anger === 2 ? 12 : 9) * k;
      const bw = R * (anger === 2 ? 0.30 : 0.24);
      const drop = R * (anger === 2 ? 0.30 : 0.18);
      const by = cy - R * 0.58;
      ctx.beginPath();
      ctx.moveTo(cx - bw, by);
      ctx.lineTo(cx, by + drop);
      ctx.lineTo(cx + bw, by);
      ctx.stroke();
    }

    /* 嘴巴：长度固定，靠弧度变化。
       二次贝塞尔控制点 ctrlY 相对嘴角/两端的偏移决定弯的方向和幅度：
       t>0 笑 → 控制点下移，弧向上鼓（开心到超出脸）；
       t<0 哭 → 控制点上移，弧向下垂（伤心到超出脸）。 */
    const t = (happy - 4) / 3;                 // -1 .. 1
    const mw = R * 0.46;                       // 半宽固定（不随开心程度变）
    /* 伤心(t<0)时嘴巴下移，避开眼睛；越伤心移得越多（最伤心档额外再压一点）。
       二次贝塞尔弧顶实际在端点与控制点中点，需下移足够才不碰眼。 */
    const sad = t < 0 ? -t : 0;                     // 0..1，越大越伤心
    const drop = R * (sad * 0.45 + sad * sad * 0.10);
    const cornerY = cy + R * 0.30 + drop;
    const ctrlY = cornerY + t * R * 1.15;      // 弧度：正向下压形成笑弧
    ctx.beginPath();
    ctx.moveTo(cx - mw, cornerY);
    ctx.quadraticCurveTo(cx, ctrlY, cx + mw, cornerY);
    ctx.lineWidth = 9 * k;                     // 细一点
    ctx.strokeStyle = '#5A160C';
    ctx.stroke();

    ctx.restore();
  }

  ZhuziApps.registerInstalled({
    bundlename: BUNDLE,
    name: '吴际牛逼生成器',
    icon: './assets/nbcreator.svg',
    initialRoute: 'home',
    version: '1.0.1',
    author: 'Wuji',
    description: '表情包生成器',

    styles: `
      /* 整页纯白铺满到顶部，与状态栏(dark-flat 白底黑字)无断层、无阴影 */
      .nb-root {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: #ffffff;
        color: var(--wj-text);
        box-sizing: border-box;
        user-select: none; -webkit-user-select: none;
      }
      /* 标题栏：flex 固定项，不随表单滚动；无阴影 */
      .nb-header {
        flex: 0 0 auto;
        display: flex; align-items: center; gap: var(--wj-gap-sm);
        padding: calc(var(--statusbar-h, 36px) + 6px) var(--wj-gap) 12px;
        background: #ffffff;
        z-index: 2;
      }
      .nb-header__text { flex: 1 1 auto; min-width: 0; }
      .nb-title { font-size: var(--wj-fs-2xl); font-weight: 700; line-height: 1.25; }
      .nb-sub { font-size: var(--wj-fs-md); color: var(--wj-text-dim); margin-top: 4px; }
      .nb-preview {
        flex: 0 0 auto;
        width: 96px; height: 96px;
        display: block;
        border: 1px solid var(--wj-border);
        border-radius: var(--wj-radius-sm);
        background: #fff;
      }
      /* 表单区独立滚动 */
      .nb-form {
        flex: 1 1 auto; min-height: 0;
        overflow-y: auto; -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
        padding: 4px var(--wj-gap) 32px;
        box-sizing: border-box;
      }
      .nb-block {
        padding: var(--wj-gap) var(--wj-gap);
        margin-bottom: var(--wj-gap);
        background: var(--wj-bg-alt);
        border-radius: var(--wj-radius);
      }
      .nb-label {
        display: flex; justify-content: space-between; align-items: center;
        font-size: var(--wj-fs-lg); font-weight: 600; margin-bottom: var(--wj-gap-sm);
      }
      .nb-label small { font-size: var(--wj-fs-md); font-weight: 600; color: var(--wj-primary); }

      /* 自定义 slider：pointer 事件自己算，触屏更好滑 */
      .nb-slider {
        position: relative; height: 44px; margin: 0;
        touch-action: none; cursor: pointer;
      }
      .nb-slider__track {
        position: absolute; left: 0; right: 0; top: 50%;
        height: 8px; margin-top: -4px;
        background: var(--wj-border-strong); border-radius: 99px;
      }
      .nb-slider__fill {
        position: absolute; left: 0; top: 50%;
        height: 8px; margin-top: -4px;
        background: var(--wj-primary); border-radius: 99px;
      }
      .nb-slider__knob {
        position: absolute; top: 50%;
        width: 30px; height: 30px; margin: -15px 0 0 -15px;
        border-radius: 50%; background: #fff;
        box-shadow: 0 1px 5px rgba(0,0,0,.28);
        pointer-events: none;
      }
      .nb-range-ends {
        display: flex; justify-content: space-between;
        font-size: var(--wj-fs-sm); color: var(--wj-text-dim); margin-top: 4px;
      }

      .nb-seg { display: flex; gap: var(--wj-gap-xs); }
      .nb-seg button {
        flex: 1 1 0; min-width: 0;
        padding: 12px 4px; border: 0; border-radius: 999px;
        background: #fff; color: var(--wj-text);
        font-size: var(--wj-fs-md); font-weight: 600; cursor: pointer;
        box-shadow: inset 0 0 0 1px var(--wj-border-strong);
        -webkit-tap-highlight-color: transparent;
      }
      .nb-seg button.is-active { background: var(--wj-primary); color: #fff; box-shadow: none; }

      .nb-colors { display: flex; gap: var(--wj-gap); }
      .nb-swatch {
        width: 52px; height: 52px; padding: 0; border: 0;
        border-radius: var(--wj-radius-sm);
        cursor: pointer; -webkit-tap-highlight-color: transparent;
        box-shadow: inset 0 0 0 1px rgba(0,0,0,.12);
        transition: transform .1s ease;
      }
      .nb-swatch.is-active { box-shadow: 0 0 0 3px var(--wj-primary); }
      .nb-swatch:active { transform: scale(.9); }

      .nb-toggle-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .nb-toggle-desc { font-size: var(--wj-fs-md); color: var(--wj-text-dim); }
      .nb-toggle {
        flex: 0 0 auto;
        width: 60px; height: 34px; padding: 0; border: 0; border-radius: 999px;
        background: #b9c0cc; position: relative; cursor: pointer;
        transition: background .15s ease; -webkit-tap-highlight-color: transparent;
      }
      .nb-toggle::after {
        content: ""; position: absolute; top: 3px; left: 3px;
        width: 28px; height: 28px; border-radius: 50%; background: #fff;
        transition: transform .15s ease; box-shadow: 0 1px 3px rgba(0,0,0,.3);
      }
      .nb-toggle.is-on { background: var(--wj-primary); }
      .nb-toggle.is-on::after { transform: translateX(26px); }

      .nb-save {
        width: 100%; padding: 16px; border: 0; border-radius: 999px;
        background: var(--wj-primary); color: #fff;
        font-size: var(--wj-fs-xl); font-weight: 600;
        cursor: pointer; -webkit-tap-highlight-color: transparent;
      }
      .nb-save:active { transform: scale(.98); }
      .nb-save:disabled { opacity: .6; }
    `,

    routes: {
      home: {
        name: 'home',
        /* 白底黑字、无渐变 → 状态栏与纯白页面无断层、无阴影 */
        statusBar: { color: 'dark', gradient: false },

        render() {
          return `
            <div class="nb-root">
              <div class="nb-header">
                <div class="nb-header__text">
                  <div class="nb-title">吴际牛逼生成器</div>
                  <div class="nb-sub">生成你的专属表情包</div>
                </div>
                <canvas class="nb-preview" id="nbPreview" width="${FACE}" height="${FACE}"></canvas>
              </div>

              <div class="nb-form">
                <div class="nb-block">
                  <div class="nb-label"><span>开心程度</span><small id="nbHappyVal">4</small></div>
                  <div class="nb-slider" id="nbHappy">
                    <div class="nb-slider__track"></div>
                    <div class="nb-slider__fill" id="nbHappyFill"></div>
                    <div class="nb-slider__knob" id="nbHappyKnob"></div>
                  </div>
                  <div class="nb-range-ends"><span>1 伤心到超出</span><span>7 开心到超出</span></div>
                </div>

                <div class="nb-block">
                  <div class="nb-label">生气程度</div>
                  <div class="nb-seg" id="nbAnger">
                    ${ANGERS.map((a, i) => `<button type="button" data-i="${i}" class="${i === 0 ? 'is-active' : ''}">${esc(a)}</button>`).join('')}
                  </div>
                </div>

                <div class="nb-block">
                  <div class="nb-label">脸颜色</div>
                  <div class="nb-colors" id="nbColors">
                    ${COLORS.map((c, i) => `<button type="button" class="nb-swatch ${i === 2 ? 'is-active' : ''}" data-i="${i}" style="background:${c.value}" aria-label="${esc(c.name)}"></button>`).join('')}
                  </div>
                </div>

                <div class="nb-block">
                  <div class="nb-label">吴际牛逼</div>
                  <div class="nb-toggle-row">
                    <span class="nb-toggle-desc">导出时在下方加「吴际牛逼」</span>
                    <button class="nb-toggle" id="nbToggle" type="button" aria-label="吴际牛逼开关"></button>
                  </div>
                </div>

                <div class="nb-block">
                  <div class="nb-label">脸渐变</div>
                  <div class="nb-toggle-row">
                    <span class="nb-toggle-desc">给脸加立体渐变</span>
                    <button class="nb-toggle" id="nbGradient" type="button" aria-label="脸渐变开关"></button>
                  </div>
                </div>

                <button class="nb-save" id="nbSave" type="button">保存到图库</button>
              </div>
            </div>
          `;
        },

        mount(root) {
          const preview = root.querySelector('#nbPreview');
          const happyEl = root.querySelector('#nbHappy');
          const happyFill = root.querySelector('#nbHappyFill');
          const happyKnob = root.querySelector('#nbHappyKnob');
          const happyVal = root.querySelector('#nbHappyVal');
          const angerEl = root.querySelector('#nbAnger');
          const colorsEl = root.querySelector('#nbColors');
          const toggle = root.querySelector('#nbToggle');
          const gradientEl = root.querySelector('#nbGradient');
          const saveBtn = root.querySelector('#nbSave');
          if (!preview) return;

          const state = { happy: 4, anger: 0, color: COLORS[2].value, nb: false, gradient: false };
          const listeners = [];
          function on(el, t, fn, o) { el.addEventListener(t, fn, o); listeners.push(() => el.removeEventListener(t, fn, o)); }

          function renderPreview() {
            const ctx = preview.getContext('2d');
            ctx.clearRect(0, 0, FACE, FACE);
            drawFace(ctx, state);
          }

          /* ---------- 自定义滑块（pointer 事件，触屏友好） ---------- */
          function paintSlider() {
            const pct = (state.happy - 1) / 6;
            happyVal.textContent = String(state.happy);
            happyFill.style.width = (pct * 100) + '%';
            happyKnob.style.left = (pct * 100) + '%';
          }
          function valueFromX(clientX) {
            const r = happyEl.getBoundingClientRect();
            const pct = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
            return 1 + Math.round(pct * 6);
          }
          let sDrag = false;
          on(happyEl, 'pointerdown', e => {
            e.preventDefault();
            sDrag = true;
            try { happyEl.setPointerCapture(e.pointerId); } catch { }
            state.happy = valueFromX(e.clientX);
            paintSlider(); renderPreview();
          });
          on(happyEl, 'pointermove', e => {
            if (!sDrag) return;
            e.preventDefault();
            const v = valueFromX(e.clientX);
            if (v !== state.happy) { state.happy = v; paintSlider(); renderPreview(); }
          });
          const endSlider = () => { sDrag = false; };
          on(happyEl, 'pointerup', endSlider);
          on(happyEl, 'pointercancel', endSlider);

          /* ---------- 表单交互 ---------- */
          on(angerEl, 'click', e => {
            const btn = e.target.closest('button[data-i]');
            if (!btn) return;
            state.anger = parseInt(btn.dataset.i, 10) || 0;
            angerEl.querySelectorAll('button').forEach(b => b.classList.toggle('is-active', b === btn));
            renderPreview();
          });
          on(colorsEl, 'click', e => {
            const btn = e.target.closest('button[data-i]');
            if (!btn) return;
            const i = parseInt(btn.dataset.i, 10) || 0;
            state.color = COLORS[i].value;
            colorsEl.querySelectorAll('button').forEach(b => b.classList.toggle('is-active', b === btn));
            renderPreview();
          });
          on(toggle, 'click', () => {
            state.nb = !state.nb;
            toggle.classList.toggle('is-on', state.nb);
          });
          on(gradientEl, 'click', () => {
            state.gradient = !state.gradient;
            gradientEl.classList.toggle('is-on', state.gradient);
            renderPreview();
          });

          /* ---------- 导出到图库 ---------- */
          on(saveBtn, 'click', async () => {
            if (saveBtn.disabled) return;
            saveBtn.disabled = true;
            try {
              const textH = state.nb ? Math.round(FACE * 0.22) : 0;
              const out = document.createElement('canvas');
              out.width = FACE;
              out.height = FACE + textH;
              const ctx = out.getContext('2d');
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, out.width, out.height);
              drawFace(ctx, state);
              if (state.nb) {
                ctx.fillStyle = '#000000';
                ctx.font = `900 ${Math.round(FACE * 0.15)}px "Microsoft YaHei", Arial, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('吴际牛逼', out.width / 2, FACE + textH / 2);
              }
              const blob = await new Promise((res, rej) => {
                out.toBlob(b => b ? res(b) : rej(new Error('生成图片失败')), 'image/png');
              });
              if (!window.ZhuziFileSystem?.add) throw new Error('文件系统不可用');
              const name = `吴际牛逼_${Date.now()}.png`;
              const file = new File([blob], name, { type: 'image/png' });
              await ZhuziFileSystem.add(['Pictures'], file, { name });
              try { window.dispatchEvent(new CustomEvent('wuji:photos-changed')); } catch { }
              toast('已保存到图库');
            } catch (e) {
              console.error('[nbcreator] save', e);
              toast('保存失败：' + (e?.message || '未知错误'));
            } finally {
              saveBtn.disabled = false;
            }
          });

          paintSlider();
          renderPreview();
          return () => { listeners.forEach(fn => { try { fn(); } catch { } }); };
        },
      },
    },
  });
})();
