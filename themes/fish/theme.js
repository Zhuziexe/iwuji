ZhuziTheme.define({
  id: 'fish',
  name: '小鱼',
  version: '1.0.0',
  /* 系统自动取色会取到橙色小鱼，故指定近白淡蓝（仅 auto 模式生效） */
  'auto-color': '#eef5fb',

  styles: `
    :host { display: block; }
    .wall {
      position: absolute; inset: 0;
      background: url('./themes/fish/static.webp') center center / cover no-repeat;
    }
  `,

  mount(root, ctx) {
    const wall = document.createElement('div');
    wall.className = 'wall';
    root.appendChild(wall);

    return () => {};
  },
});
