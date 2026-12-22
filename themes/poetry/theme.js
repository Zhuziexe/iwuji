ZhuziTheme.define({
  id: 'poetry',
  name: '诗野千里',
  version: '1.0.0',
  /* 青绿蓝白抽象壁纸明暗跨度大，实色易与下方波纹冲突；用类似玻璃的半透明白 */
  'auto-color': 'rgba(255,255,255,.82)',

  styles: `
    :host { display: block; }
    .wall {
      position: absolute; inset: 0;
      background: url('./themes/poetry/static.webp') center center / cover no-repeat;
    }
  `,

  mount(root, ctx) {
    const wall = document.createElement('div');
    wall.className = 'wall';
    root.appendChild(wall);
    return () => {};
  },
});
