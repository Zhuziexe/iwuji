(() => {
  /* 吴际MC：游戏本体已提取为独立的 mc.html。
     这里只负责把页面放进一个旋转 90° 的 iframe，并处理退出消息。 */
  const BUNDLE = 'com.wujinb.mc';

  WujiApps.registerInstalled({
    bundlename: BUNDLE,
    name: '吴际MC',
    icon: './assets/mc.svg',
    initialRoute: 'main',
    version: '1.4.11',
    devices: ['iwuji'],
    disablebackgesture: true,  // 3D 游戏：全局禁用侧滑返回
    styles: `
      .mc-wrap { position: absolute; inset: 0; background: #000; overflow: hidden; }
      /* iframe 不旋转、铺满应用屏；真正的 90° 旋转放在 mc.html 内部的舞台层，
         这样指针坐标与游戏控件处于同一坐标系，手势不会错乱。 */
      .mc-frame {
        position: absolute; inset: 0;
        width: 100%; height: 100%;
        background: #000; overflow: hidden;
        border: 0;
      }
    `,
    routes: {
      main: {
        name: 'main',
        statusBar: { immersive: true },
        render() {
          return `
            <div class="mc-wrap">
              <iframe class="mc-frame" id="mcFrame"
                      title="吴际MC"
                      allow="fullscreen"
                      scrolling="no"></iframe>
            </div>
          `;
        },
        mount(root, ctx) {
          const frame = root.querySelector('#mcFrame');
          /* 清单路径以仓库根为基准；OS 页面在子目录里，需经 resolve 补全 */
          /* mc.html 作为独立站点放在 /wujimc/ 下（生产环境会和仓库一起部署） */
          frame.src = '/wujimc/mc.html';

          function onMessage(e) {
            const d = e.data;
            if (d && d.type === 'mc-exit' && d.bundle === BUNDLE && e.source === frame.contentWindow) {
              ctx.close();
            }
          }
          window.addEventListener('message', onMessage);

          return () => {
            window.removeEventListener('message', onMessage);
          };
        },
      },
    },
  });
})();
