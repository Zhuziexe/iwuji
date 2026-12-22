ZhuziTheme.define({
  id: 'starryblue',
  name: '星韵蓝',
  version: '1.0.0',
  /* 深蓝星空，由系统自动取色 */

  styles: `
    :host { display: block; }
    .wall {
      position: absolute; inset: 0;
      background: url('./themes/starryblue/static.webp') center center / cover no-repeat;
    }
  `,

  mount(root, ctx) {
    const wall = document.createElement('div');
    wall.className = 'wall';
    root.appendChild(wall);
    return () => {};
  },
});
