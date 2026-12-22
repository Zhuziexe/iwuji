ZhuziTheme.define({
  id: 'bamboo',
  name: '竹林',
  version: '1.0.0',

  styles: `
    :host { display: block; }
    .wall {
      position: absolute; inset: 0;
      background: url('./themes/bamboo/static.webp') center center / cover no-repeat;
    }
  `,

  mount(root, ctx) {
    const wall = document.createElement('div');
    wall.className = 'wall';
    root.appendChild(wall);

    return () => {};
  },
});