ZhuziTheme.define({
  id: 'aurora',
  name: '极光',
  version: '1.0.0',
  /* 冷色极光夜空，自动取色偏冷；指定淡青绿保证时钟清晰（仅 auto 模式生效） */
  'auto-color': '#5fa89b',

  styles: `
    :host { display: block; }
    .sky {
      position: absolute; inset: 0;
      background: linear-gradient(to bottom,
        #060d24 0%, #0b1a34 38%, #122a44 66%, #0a1526 100%);
    }
    /* 外层：持续缓慢飘动（CSS 动画，一直动）；内层：解锁进度位移（JS 设 transform）。
       两层分离，避免 JS transform 覆盖 CSS 动画。 */
    .wrap {
      position: absolute; left: -40%; right: -40%; top: 8%;
      height: 62%;
      will-change: transform;
    }
    .wrap--2 { top: 20%; height: 50%; }
    .wrap--3 { top: 34%; height: 42%; }
    .band {
      position: absolute; inset: 0;
      transform: rotate(-8deg) translateX(0);
      will-change: transform, opacity;
      opacity: .85;
    }
    .wrap--1 .band { animation: drift1 14s ease-in-out infinite alternate; }
    .wrap--2 .band { animation: drift2 19s ease-in-out infinite alternate; opacity: .7; }
    .wrap--3 .band { animation: drift3 23s ease-in-out infinite alternate; opacity: .55; }
    @keyframes drift1 {
      from { transform: rotate(-8deg) translateX(-8%); }
      to   { transform: rotate(-4deg) translateX(8%); }
    }
    @keyframes drift2 {
      from { transform: rotate(7deg) translateX(9%); }
      to   { transform: rotate(3deg) translateX(-9%); }
    }
    @keyframes drift3 {
      from { transform: rotate(-5deg) translateX(-6%); }
      to   { transform: rotate(-2deg) translateX(7%); }
    }
    /* 光带渐变（多层停靠，边缘柔和，无模糊） */
    .wrap--1 .band {
      background: linear-gradient(105deg,
        rgba(80,255,190,0) 0%, rgba(80,255,190,.10) 14%,
        rgba(80,255,190,.22) 26%, rgba(120,220,255,.30) 42%,
        rgba(180,130,255,.24) 58%, rgba(180,130,255,.10) 74%,
        rgba(180,130,255,0) 90%);
    }
    .wrap--2 .band {
      background: linear-gradient(95deg,
        rgba(120,255,200,0) 0%, rgba(120,255,200,.18) 30%,
        rgba(150,180,255,.22) 55%, rgba(200,140,255,.16) 75%,
        rgba(200,140,255,0) 92%);
    }
    .wrap--3 .band {
      background: linear-gradient(100deg,
        rgba(90,240,210,0) 0%, rgba(90,240,210,.12) 26%,
        rgba(130,190,255,.18) 50%, rgba(170,120,255,.12) 72%,
        rgba(170,120,255,0) 94%);
    }
  `,

  mount(root, ctx) {
    root.innerHTML = `
      <div class="sky"></div>
      <div class="wrap wrap--1"><div class="band"></div></div>
      <div class="wrap wrap--2"><div class="band"></div></div>
      <div class="wrap wrap--3"><div class="band"></div></div>
    `;
    const wraps = Array.from(root.querySelectorAll('.wrap'));
    const off = ctx.onStateChange(s => {
      const p = s.unlockProgress;
      /* 解锁时外层整体位移（叠加在持续飘动之上），并让光带增亮 */
      wraps.forEach((w, i) => {
        const dir = i % 2 === 0 ? 1 : -1;
        const span = window.innerWidth || 390;
        const shift = dir * (p * span * (0.22 + i * 0.06));
        w.style.transform = `translateX(${shift.toFixed(1)}px)`;
        const band = w.querySelector('.band');
        band.style.opacity = ((0.85 - i * 0.15) + p * 0.15).toFixed(3);
      });
      /* 锁屏/关机时暂停持续动画，进入应用或开机时恢复（省电） */
      const paused = (s.power === 'off' || s.power === 'shuttingdown' || s.view === 'app');
      const play = paused ? 'paused' : 'running';
      root.querySelectorAll('.band').forEach(b => b.style.animationPlayState = play);
    });
    return () => off();
  },
});
