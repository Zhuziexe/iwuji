(() => {
  'use strict';

  const BUNDLE = 'com.yangmei.emulator';
  const DESIGN_W = 420, DESIGN_H = 560;   // wujios.html 的设计分辨率（与 index.html 一致）
  const LONG_PRESS_MS = 650;

  ZhuziApps.registerInstalled({
    bundlename: BUNDLE,
    name: 'Yangmei Emulator',
    icon: './assets/yangmei-emulator.svg',
    initialRoute: 'main',
    version: '1.0.5',
    author: 'Yangmei',
    description: '在电脑里跑一台 iWuji',
    devices: ['pc'],                       // 仅电脑端（zhuzios）

    styles: `
      .emu-root {
        position: absolute; inset: 0;
        display: flex; align-items: center; justify-content: center;
        padding: 24px 0;              /* 机身上下留边距 */
        background: #e8ecf2;          /* 纯浅灰，无渐变 */
        color: #1c2536;
        overflow: hidden;
        user-select: none; -webkit-user-select: none;
        -webkit-tap-highlight-color: transparent;
        font-family: "Segoe UI", system-ui, "PingFang SC", "Microsoft YaHei", sans-serif;
      }
      .emu-root * { box-sizing: border-box; }

      /* 整个机身严格 3:4：尺寸由 JS 按容器宽高精确计算（见 layoutDevice），
         aspect-ratio 仅作为脚本执行前的兜底 */
      .emu-device {
        position: relative;
        aspect-ratio: 3 / 4;
        width: 100%;
        max-width: 100%;
        flex: 0 0 auto;
      }

      .emu-screen-wrap { position: absolute; inset: 0; }

      .emu-screen {
        position: absolute; inset: 0;
        overflow: hidden; background: #000;
        border-radius: 6.7% / 5%;
        border: 1px solid #2a2f3a;
        z-index: 1;
      }

      .emu-screen iframe {
        position: absolute;
        left: 50%; top: 50%;
        width: 420px; height: 560px;
        border: 0; display: block; background: #000;
        transform-origin: center center;
        transform: translate(-50%, -50%) scale(1);
        will-change: transform;
        -webkit-text-size-adjust: none;
        -moz-text-size-adjust: none;
        text-size-adjust: none;
      }

      .emu-notch {
        position: absolute;
        top: 2.2%; right: 3.6%;
        width: 4.5%; aspect-ratio: 1;
        border-radius: 50%; background: #05070c;
        z-index: 5; pointer-events: none;
      }

      /* 硬件按键 */
      .emu-rail {
        position: absolute; display: flex; flex-direction: column; gap: 8px; z-index: 2;
      }
      .emu-rail--right { left: 100%; margin-left: 5px; top: 16%; }
      .emu-rail--left  { right: 100%; margin-right: 5px; top: 22%; }

      .emu-key {
        position: relative;
        width: 14px; height: 58px; padding: 0;
        border: 0; border-radius: 4px;
        background: #3a4050;
        cursor: pointer;
        transition: transform .1s, background .1s;
        touch-action: none;
      }
      .emu-key--power { height: 72px; }
      .emu-key:hover { background: #4a5265; }
      .emu-key:active {
        transform: scaleX(.7);
        background: #3a6ff0;
      }
      /* 热区外扩，避免误触屏幕 */
      .emu-key::before {
        content: ""; position: absolute;
        top: -8px; bottom: -8px; left: 0; right: -16px;
        border-radius: inherit;
      }
      .emu-rail--left .emu-key::before { left: -16px; right: 0; }
    `,

    routes: {
      main: {
        name: 'main',

        render() {
          return `
            <div class="emu-root">
              <div class="emu-device" id="emuDevice">
                <div class="emu-screen-wrap">
                  <div class="emu-screen" id="emuScreen">
                    <iframe id="emuFrame" src="../iwuji/wujios.html" title="iWuji Emulator"
                      allow="autoplay; camera; microphone; geolocation"></iframe>
                    <div class="emu-notch" aria-hidden="true"></div>
                  </div>

                  <div class="emu-rail emu-rail--right">
                    <button class="emu-key emu-key--power" id="emuPower" type="button" aria-label="电源键"></button>
                  </div>
                  <div class="emu-rail emu-rail--left">
                    <button class="emu-key" id="emuVolUp" type="button" aria-label="音量加"></button>
                    <button class="emu-key" id="emuVolDown" type="button" aria-label="音量减"></button>
                  </div>
                </div>
              </div>
            </div>
          `;
        },

        mount(root) {
          const frame = root.querySelector('#emuFrame');
          const screen = root.querySelector('#emuScreen');
          const device = root.querySelector('#emuDevice');
          const power = root.querySelector('#emuPower');
          const volUp = root.querySelector('#emuVolUp');
          const volDown = root.querySelector('#emuVolDown');

          let disposed = false;
          let longTimer = null;
          let armedVol = null;
          let shellUnlocked = false;
          const listeners = [];

          function on(el, type, fn, opts) {
            el.addEventListener(type, fn, opts);
            listeners.push(() => el.removeEventListener(type, fn, opts));
          }

          /* ---------- 机身 3:4 布局 + iframe 缩放 ---------- */
          const rootEl = root.querySelector('.emu-root');
          function fit() {
            /* 整个机身严格 3:4：在容器可用宽高内取能放下的最大 3:4 矩形
               （clientWidth/clientHeight 已含 padding，需扣掉上下 24px×2） */
            const availW = rootEl.clientWidth;
            const availH = rootEl.clientHeight - 48;
            if (availW > 0 && availH > 0) {
              const w = Math.min(availW, availH * 3 / 4);
              const h = w * 4 / 3;
              device.style.width = w + 'px';
              device.style.height = h + 'px';
            }
            const r = screen.getBoundingClientRect();
            if (!r.width || !r.height) return;
            const scale = Math.min(r.width / DESIGN_W, r.height / DESIGN_H);
            frame.style.transform = `translate(-50%, -50%) scale(${scale})`;
          }
          let ro = null;
          if (typeof ResizeObserver !== 'undefined') {
            ro = new ResizeObserver(fit);
            ro.observe(rootEl);
          }
          on(window, 'resize', fit);
          on(frame, 'load', fit);

          /* ---------- 开机键解锁音频（外壳侧最多一次） ----------
             同源 iframe 直接调用其 BootAudio；同时发 unlock-audio 让 iframe
             自己播放开机音。iframe 内部 BootAudio.unlock() 也是一次性的。 */
          function unlockOnPower() {
            if (shellUnlocked) return;
            shellUnlocked = true;
            send('unlock-audio');
          }

          function send(action, payload) {
            try {
              frame.contentWindow?.postMessage(
                { type: 'iwuji:control', action, payload }, '*');
            } catch (e) { }
          }

          /* ---------- 硬件按键 ---------- */
          function bindHold(el, onDown, onUp) {
            let pid = null;
            on(el, 'pointerdown', e => {
              e.preventDefault();
              pid = e.pointerId;
              try { el.setPointerCapture(pid); } catch (err) { }
              onDown();
            });
            const end = e => {
              if (pid === null) return;
              e.preventDefault();
              try { el.releasePointerCapture(pid); } catch (err) { }
              pid = null;
              onUp();
            };
            on(el, 'pointerup', end);
            on(el, 'pointercancel', end);
            on(el, 'pointerleave', end);
          }

          bindHold(power,
            () => {
              unlockOnPower();
              clearTimeout(longTimer);
              longTimer = setTimeout(() => { send('hw:power-long'); longTimer = null; }, LONG_PRESS_MS);
            },
            () => {
              if (longTimer !== null) {
                clearTimeout(longTimer);
                longTimer = null;
                send('hw:power-short');
              }
            });

          bindHold(volUp,
            () => { armedVol = 1; send('hw:vol-up-press'); },
            () => { if (armedVol === 1) { send('hw:vol-up-release'); armedVol = null; } });
          bindHold(volDown,
            () => { armedVol = -1; send('hw:vol-down-press'); },
            () => { if (armedVol === -1) { send('hw:vol-down-release'); armedVol = null; } });

          requestAnimationFrame(fit);
          fit();

          return () => {
            disposed = true;
            clearTimeout(longTimer);
            if (ro) { ro.disconnect(); ro = null; }
            listeners.forEach(fn => { try { fn(); } catch (e) { } });
            try { frame.src = 'about:blank'; } catch (e) { }
          };
        },
      },
    },
  });
})();
