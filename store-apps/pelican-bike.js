(() => {
  'use strict';

  const BUNDLE = 'com.zhuzi.pelicanbike';
  const URL = 'https://zhuziexe.github.io/3d-pelican-ride/';

  ZhuziApps.registerInstalled({
    bundlename: BUNDLE,
    name: '鹈鹕骑自行车',
    icon: './assets/pelican-bike.svg',
    initialRoute: 'main',
    version: '1.0.1',
    author: 'Zhuzi',
    description: '鹈鹕骑自行车',
    longdescription: '仅电脑端。全屏加载 3D 鹈鹕骑行。',
    devices: ['pc'],                       // 仅电脑端

    styles: `
      .pelican-root {
        position: absolute;
        inset: 0;
        background: #000;
        overflow: hidden;
      }
      .pelican-frame {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        border: 0;
        display: block;
        background: #000;
      }
    `,

    routes: {
      main: {
        name: 'main',

        render() {
          return `
            <div class="pelican-root">
              <iframe class="pelican-frame" src="${URL}" title="鹈鹕骑自行车"
                allow="autoplay; fullscreen; accelerometer; gyroscope"
                allowfullscreen
                referrerpolicy="no-referrer"></iframe>
            </div>
          `;
        },
      },
    },
  });
})();
