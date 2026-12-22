ZhuziTheme.define({
  id: 'starlake',
  name: '星空湖畔',
  version: '1.0.0',
  /* 深蓝夜景，自动取色即可；不指定 auto-color */

  styles: `
    :host { display: block; }
    .wall {
      position: absolute; inset: 0;
      background: url('./themes/starlake/static.webp') center center / cover no-repeat;
    }
  `,

  mount(root, ctx) {
    const wall = document.createElement('div');
    wall.className = 'wall';
    root.appendChild(wall);
    return () => {};
  },
});
