(() => {
  const BUNDLE = 'com.openzhuzi.files';
  const MAX_FILE_SIZE = 200 * 1024 * 1024;
  let filesBackHandler = null;   /* 当前 home 页的返回拦截（长按菜单） */

  /* ---------- 运行环境判定 ---------- */
  /* ★ 用能力判断取代平台判断：声明 doubleClick 的宿主才用双击打开 */
  function isPC() {
    return !!(window.OpenZhuzi && window.OpenZhuzi.can('doubleClick'));
  }

  function isTouchModeOn() {
    const os = document.getElementById('os');
    if (os) return os.classList.contains('is-touch-mode');
    if (document.body && document.body.classList.contains('is-touch-mode')) return true;
    return typeof window.matchMedia === 'function'
      && window.matchMedia('(pointer: coarse)').matches;
  }

  function useDoubleClick() {
    return isPC() && !isTouchModeOn();
  }

  /* ---------- 工具 ---------- */
  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / 1048576).toFixed(1) + ' MB';
    return (bytes / 1073741824).toFixed(2) + ' GB';
  }

  /* =========================================================
     SVG 图标（32×32，Win11 风格彩色文件夹 + 文件）
     ========================================================= */
  const SVG_ATTR = 'viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"';

  const svgFolder = (color, content = '') =>
    `<svg ${SVG_ATTR}><path d="M4 8 Q4 6 6 6 H12 L14 8 H26 Q28 8 28 10 V24 Q28 26 26 26 H6 Q4 26 4 24 Z" fill="${color}"/>${content}</svg>`;

  const svgFile = (color, foldColor, content = '') =>
    `<svg ${SVG_ATTR}><path d="M8 4 H20 L26 10 V27 Q26 28 25 28 H8 Q7 28 7 27 V5 Q7 4 8 4 Z" fill="${color}"/><path d="M20 4 V10 H26 Z" fill="${foldColor}" opacity="0.7"/>${content}</svg>`;

  /* ---------- 文件夹图标 ---------- */
  const ICON_FOLDER = svgFolder('#FFC107');

  const ICON_FOLDER_DOWNLOADS = svgFolder('#4CAF50',
    '<path d="M16 12 V19 M12.5 16 L16 19.5 L19.5 16" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>');

  const ICON_FOLDER_PICTURES = svgFolder('#2196F3',
    '<path d="M8 22 L11 17 L14 19 L18 14 L24 22 Z" fill="white"/><circle cx="22" cy="12" r="1.8" fill="white"/>');

  const ICON_FOLDER_DOCUMENTS = svgFolder('#9E9E9E',
    '<rect x="10" y="13" width="10" height="1.6" rx="0.8" fill="white"/><rect x="10" y="17" width="10" height="1.6" rx="0.8" fill="white"/><rect x="10" y="21" width="7" height="1.6" rx="0.8" fill="white"/><rect x="21" y="13" width="3" height="9" rx="0.8" fill="white" opacity="0.85"/>');

  /* Sounds：粉色文件夹 + 白色音符（复用音频文件图标的音符，保证视觉一致） */
  const ICON_FOLDER_SOUNDS = svgFolder('#FF6FAE',
    '<ellipse cx="12.6" cy="21" rx="2" ry="1.5" fill="white"/>' +
    '<ellipse cx="19.6" cy="19" rx="2" ry="1.5" fill="white"/>' +
    '<path d="M14.4 21 V13 M21.4 19 V11" stroke="white" stroke-width="1.2"/>' +
    '<path d="M14.4 13 L21.4 11 L21.4 13 L14.4 15 Z" fill="white"/>');

  /* ---------- 文件图标 ---------- */
  const ICON_FILE_IMAGE = svgFile('#B3E5FC', '#81D4FA',
    '<rect x="9" y="12" width="14" height="12" rx="1.5" fill="white" opacity="0.9"/><path d="M10 22 L13 17 L15 19 L18 15 L22 22 Z" fill="#1976D2"/><circle cx="20" cy="15" r="1.2" fill="#1976D2"/>');

  const ICON_FILE_VIDEO = svgFile('#DA7FEA', '#CB70DB',
    '<rect x="9" y="13" width="14" height="10" rx="1.5" fill="white" opacity="0.9"/><path d="M14 15.5 L19 18 L14 20.5 Z" fill="#7B1FA2"/>');

  const ICON_FILE_AUDIO = svgFile('#F9A082', '#F78569',
    '<ellipse cx="12" cy="21" rx="2" ry="1.5" fill="white"/><ellipse cx="19" cy="19" rx="2" ry="1.5" fill="white"/><path d="M13.8 21 V13 M20.8 19 V11" stroke="white" stroke-width="1.2"/><path d="M13.8 13 L20.8 11 L20.8 13 L13.8 15 Z" fill="white"/>');

  const ICON_FILE_TEXT = svgFile('#54A5E6', '#3295E5',
    '<rect x="10" y="13" width="12" height="1.5" rx="0.75" fill="white"/><rect x="10" y="16.5" width="12" height="1.5" rx="0.75" fill="white"/><rect x="10" y="20" width="9" height="1.5" rx="0.75" fill="white"/><rect x="10" y="23.5" width="6" height="1.5" rx="0.75" fill="white"/>');

  const ICON_FILE_DOC = svgFile('#54A5E6', '#3295E5',
    '<path d="M12 13 L12 21 L16 15 L20 21 L20 13" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>');

  const ICON_FILE_SHEET = svgFile('#81C784', '#66BB6A',
    '<path d="M12 13 L20 22 M20 13 L12 22" stroke="white" stroke-width="2" stroke-linecap="round" fill="none"/>');

  /* 音视频通用容器（webm/mp4/ogg）：中性媒体图标 */
  const ICON_FILE_MEDIA = svgFile('#9C8CF0', '#8B7AE8',
    '<rect x="9" y="13" width="14" height="10" rx="1.5" fill="white" opacity="0.9"/><path d="M14 15.5 L19 18 L14 20.5 Z" fill="#5E4BC4"/><circle cx="12" cy="18" r="1" fill="#5E4BC4"/>');

  const ICON_FILE_UNKNOWN = svgFile('#B0B0B0', '#9F9F9F',
    '<path d="M12.5 13 Q12.5 11 16 11 Q19.5 11 19.5 14 Q19.5 16 16 17.5 L16 19" stroke="white" stroke-width="1.8" stroke-linecap="round" fill="none"/><circle cx="16" cy="22" r="1" fill="white"/>');

  /* 磁盘图标（Win11「这台电脑」风格：立体盘体 + 上方数据条）
     用户盘：蓝色系；系统盘：深灰蓝 + 锁标，暗示只读 */
  const ICON_DRIVE_USER = `<svg viewBox="0 0 32 32" width="28" height="28" fill="none">
    <defs>
      <linearGradient id="dfDu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7FA8F0"/><stop offset="1" stop-color="#3E6FD8"/>
      </linearGradient>
    </defs>
    <rect x="3" y="8" width="26" height="17" rx="3.5" fill="url(#dfDu)"/>
    <rect x="3" y="8" width="26" height="17" rx="3.5" stroke="#27509E" stroke-width="1.4"/>
    <rect x="5.5" y="5.5" width="21" height="5" rx="2" fill="#9DBDF5" stroke="#27509E" stroke-width="1.2"/>
    <rect x="6.5" y="17.5" width="10" height="2.6" rx="1.3" fill="#FFFFFF" opacity="0.85"/>
    <circle cx="25" cy="19.2" r="2.1" fill="#E8F1FF"/>
  </svg>`;

  const ICON_DRIVE_SYSTEM = `<svg viewBox="0 0 32 32" width="28" height="28" fill="none">
    <defs>
      <linearGradient id="dfDs" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8A9BB8"/><stop offset="1" stop-color="#4A5C7A"/>
      </linearGradient>
    </defs>
    <rect x="3" y="8" width="26" height="17" rx="3.5" fill="url(#dfDs)"/>
    <rect x="3" y="8" width="26" height="17" rx="3.5" stroke="#31415A" stroke-width="1.4"/>
    <rect x="5.5" y="5.5" width="21" height="5" rx="2" fill="#B7C4D8" stroke="#31415A" stroke-width="1.2"/>
    <rect x="6.5" y="17.5" width="8" height="2.6" rx="1.3" fill="#FFFFFF" opacity="0.8"/>
    <!-- 锁标：只读语义 -->
    <rect x="20.5" y="16.6" width="7" height="5.6" rx="1.4" fill="#FFD98A"/>
    <path d="M22.2 16.6v-1.5a1.8 1.8 0 0 1 3.6 0v1.5" stroke="#8A6A20" stroke-width="1.3" fill="none"/>
    <circle cx="24" cy="19.2" r="0.9" fill="#8A6A20"/>
  </svg>`;

  /* ---------- 按钮图标 ---------- */
  const SVG_RENAME = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>`;

  const SVG_DELETE = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>`;

  const SVG_COPY = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;

  const SVG_SHARE = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.6" y1="10.5" x2="15.4" y2="6.5"/><line x1="8.6" y1="13.5" x2="15.4" y2="17.5"/></svg>`;

  /* ---------- 类型映射 ---------- */
  function iconFor(kind) {
    switch (kind) {
      case 'image': return ICON_FILE_IMAGE;
      case 'video': return ICON_FILE_VIDEO;
      case 'audio': return ICON_FILE_AUDIO;
      /* 容器（webm/mp4/ogg）是音是视要读内容才知道，
         列表里不探测（会变慢），给个中性媒体图标 */
      case 'media': return ICON_FILE_MEDIA;
      case 'text': return ICON_FILE_TEXT;
      case 'doc': return ICON_FILE_DOC;
      case 'xls': return ICON_FILE_SHEET;
      case 'dir': return ICON_FOLDER;
      default: return ICON_FILE_UNKNOWN;
    }
  }

  function dirIcon(name) {
    if (name === 'Pictures') return ICON_FOLDER_PICTURES;
    if (name === 'Documents') return ICON_FOLDER_DOCUMENTS;
    if (name === 'Downloads') return ICON_FOLDER_DOWNLOADS;
    if (name === 'Sounds') return ICON_FOLDER_SOUNDS;
    return ICON_FOLDER;
  }

  function validateEntryName(raw) {
    const name = String(raw == null ? '' : raw).trim();
    if (!name) return '名称不能为空';
    if (name === '.' || name === '..') return '名称不合法';
    if (/[\\/:*?"<>|]/.test(name)) return '名称不能包含 \\ / : * ? " < > |';
    if (/[. ]$/.test(name)) return '名称不能以点或空格结尾';
    return '';
  }

  /* ---------- ZhuziDialog 封装 ---------- */
  async function showAlert(title, content) {
    if (!window.ZhuziDialog) {
      window.alert((title ? title + '\n\n' : '') + (content || ''));
      return;
    }
    await window.ZhuziDialog.show({
      bundlename: BUNDLE, title, content,
      buttons: [{ value: '确定', primary: true }],
    });
  }

  async function showConfirm(title, content, okValue = '确定', danger = false) {
    if (!window.ZhuziDialog) {
      return window.confirm((title ? title + '\n\n' : '') + (content || ''));
    }
    const res = await window.ZhuziDialog.show({
      bundlename: BUNDLE, title, content,
      buttons: [
        { value: '取消' },
        {
          value: okValue, primary: true,
          ...(danger ? { color: 'var(--wj-danger, #e5484d)' } : {}),
        },
      ],
    });
    return res === okValue;
  }

  async function showPrompt(title, defaultValue, okValue = '确定', placeholder = '') {
    if (!window.ZhuziDialog) {
      const v = window.prompt(title, defaultValue);
      return v == null ? null : String(v).trim();
    }
    const res = await window.ZhuziDialog.show({
      bundlename: BUNDLE, title,
      input: {
        value: defaultValue == null ? '' : String(defaultValue),
        placeholder,
      },
      buttons: [
        { value: '取消' },
        { value: okValue, primary: true, validate: validateEntryName },
      ],
    });
    if (!res || res.button !== okValue) return null;
    return String(res.value == null ? '' : res.value).trim();
  }

  /* ---------- 注册应用 ---------- */
  ZhuziApps.register({
    bundlename: BUNDLE,
    name: '文件管理',
    icon: '../assets/files.svg',
    initialRoute: 'home',
    version: '1.5.2',

    styles: `
      .fm-page {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: #ffffff; color: #101828;
        font-family: var(--wj-font); overflow: hidden;
        padding-top: var(--statusbar-h, 0px);
        font-size: var(--wj-fs-md);
        line-height: 1.5;
      }

      .fm-path {
        flex: 0 0 auto;
        padding: 10px 8px;
        display: flex; align-items: center; gap: 4px;
        font-size: var(--wj-fs-md);
        border-bottom: 1px solid #e6e9ef;
        overflow-x: auto; white-space: nowrap;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: none;
        touch-action: pan-x;
      }
      .fm-path::-webkit-scrollbar { display: none; }

      .fm-path > * { flex-shrink: 0; }

      .fm-crumb {
        color: #3a6ff0;
        cursor: pointer;
        text-decoration: none;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 200px;
      }
      .fm-crumb:hover { text-decoration: underline; }

      .fm-sep { color: #8a93a4; }

      .fm-toolbar {
        flex: 0 0 auto;
        display: flex; gap: 8px;
        padding: 10px 8px;
        border-bottom: 1px solid #e6e9ef;
      }
      .fm-btn {
        height: 40px; padding: 0 14px;
        border: 1px solid #e6e9ef; border-radius: 8px;
        background: #fff; color: #101828;
        font: inherit; font-size: var(--wj-fs-md);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        white-space: nowrap;
        transition: background .12s;
      }
      .fm-btn:hover:not(:disabled) { background: #f2f5fa; }
      .fm-btn:active:not(:disabled) { background: #e8edf5; }
      .fm-btn:disabled { opacity: .4; cursor: not-allowed; }

      .fm-btn--icon {
        width: 40px; padding: 0;
      }

      .fm-btn__icon,
      .fm-btn__text { display: inline-flex; align-items: center; justify-content: center; line-height: 1; }
      .fm-btn__icon svg { display: block; }

      /* ---------- 文件列表 ---------- */
      .fm-list {
        flex: 1 1 auto; min-height: 0;
        overflow-y: auto; padding: 8px 8px 16px;
        -webkit-overflow-scrolling: touch;
      }
      .fm-empty {
        padding: 60px 20px; text-align: center;
        color: #8a93a4; font-size: var(--wj-fs-md);
        line-height: 1.7;
      }

      /* ---------- 根目录里的「卷」行（Win11 这台电脑风格） ---------- */
      .fm-row--volume .fm-row__icon svg { width: 34px; height: 34px; }
      .fm-row--volume .fm-row__name { font-weight: 700; }
      .fm-row--volume .fm-row__meta { font-size: 16px; color: #8a93a4; }
      .fm-row--volume[data-disabled="1"] { opacity: .45; cursor: not-allowed; }

      .fm-row {
        display: grid;
        grid-template-columns: 48px minmax(0,1fr) 60px auto auto;
        align-items: center; gap: 8px;
        padding: 6px 8px; border-radius: 8px;
        font-size: var(--wj-fs-md);
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        transition: background .12s ease;
      }
      .fm-row:hover { background: #f2f5fa; }
      .fm-row.is-selected { background: #eaf0ff; }
      .fm-row.is-selected .fm-row__name { color: #3a6ff0; }

      .fm-row__icon {
        width: 48px;
        height: 48px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        line-height: 1;
      }
      .fm-row__icon svg { width: 100%; height: 100%; display: block; }

      .fm-row__name {
        overflow: hidden; text-overflow: ellipsis;
        white-space: nowrap; min-width: 0;
        font-size: var(--wj-fs-md);
      }
      .fm-row__meta {
        color: #5b6478;
        font-size: var(--wj-fs-md);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
        text-align: right;
      }

      /* 行内操作按钮组：桌面(宽屏)显示，移动端隐藏改用长按菜单 */
      .fm-row__acts { display: none; gap: 6px; align-items: center; }
      /* 按钮仅在 zhuzios(电脑端) 显示；触屏模式只影响单击/双击，不影响按钮 */
      .fm-app.is-desktop .fm-row__acts { display: flex; }
      /* 移动端（含触屏的 iWuji）显示「...」按钮打开菜单 */
      .fm-row__more { display: inline-flex; }
      .fm-app.is-desktop .fm-row__more { display: none; }
      /* 行内操作按钮：透明无边框，仅图标；hover/active 显示半透明灰背景 */
      .fm-row__btn {
        width: 40px; height: 40px; padding: 0;
        border: 0; border-radius: 8px;
        background: transparent; color: #5b6478;
        font: inherit;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        display: inline-flex; align-items: center; justify-content: center;
        transition: background .12s, color .12s;
      }
      .fm-row__btn svg { display: block; }
      .fm-row__btn:hover { background: rgba(0,0,0,.06); color: #101828; }
      .fm-row__btn:active { background: rgba(0,0,0,.11); }
      .fm-row__btn.fm-row__btn--danger:hover { background: rgba(0,0,0,.06); color: #e0356b; }

      /* 移动端长按菜单 + 其他项目遮罩 */
      .fm-ctxmask { position:absolute; inset:0; z-index:40; background:transparent; }
      .fm-ctxmenu { position:fixed; z-index:41; min-width:150px; max-width:min(240px, 70vw); padding:6px;
        background:#fff; border-radius:12px; box-shadow:0 8px 30px rgba(0,0,0,.2); box-sizing:border-box; }
      .fm-ctxmenu .fm-ctxhead {
        padding:8px 12px; font-size:16px; font-weight:700; color:var(--wj-text-dim);
        overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
      }
      .fm-ctxitem { display:flex; align-items:center; gap:10px; width:100%; padding:12px 14px;
        border:0; border-radius:8px; background:transparent; color:var(--wj-text);
        font-size:var(--wj-fs-md); text-align:left; cursor:pointer; }
      .fm-ctxitem:active { background:#eaf0ff; }
      .fm-ctxitem--danger { color:#e0356b; }

      /* ---------- 属性页 ---------- */
      .fm-props {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: #ffffff; color: #101828;
        padding-top: var(--statusbar-h, 0px);
        font-size: var(--wj-fs-md);
        overflow: hidden;
      }
      .fm-props__head {
        flex: 0 0 auto;
        display: flex; align-items: center;
        padding: 14px 20px 10px;
        border-bottom: 1px solid #e6e9ef;
      }
      .fm-props__title { font-size: var(--wj-fs-lg); font-weight: 700; }
      .fm-props__body {
        flex: 1 1 auto; min-height: 0;
        overflow-y: auto; padding: 8px 12px 24px;
        -webkit-overflow-scrolling: touch;
      }
      .fm-props__hint { padding: 40px; text-align: center; color: #8a93a4; }
      .fm-props__row {
        display: grid;
        grid-template-columns: 96px minmax(0, 1fr);
        gap: 12px; align-items: start;
        padding: 12px 8px;
        border-bottom: 1px solid #f0f2f6;
      }
      .fm-props__k { color: #5b6478; font-size: var(--wj-fs-md); }
      .fm-props__v {
        min-width: 0; word-break: break-all;
        font-size: var(--wj-fs-md); color: #101828;
      }
      /* 文件名：自动换行，完整显示（不再需要横向拖动） */
      .fm-props__v.is-name {
        white-space: normal; overflow-wrap: anywhere; word-break: break-all;
      }

      /* 电脑端行内「属性」按钮：与其它行内按钮同款（透明无边框），内嵌圆圈 i */
      .fm-props-btn {
        flex: 0 0 auto; width: 40px; height: 40px; padding: 0;
        border: 0; border-radius: 8px;
        background: transparent; color: #5b6478;
        font: inherit; cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        display: inline-flex; align-items: center; justify-content: center;
        transition: background .12s, color .12s;
      }
      .fm-props-btn:hover { background: rgba(0,0,0,.06); color: #101828; }
      .fm-props-btn:active { background: rgba(0,0,0,.11); }
      /* 内层圆圈 */
      .fm-props-btn i {
        width: 22px; height: 22px; border-radius: 50%;
        border: 1.5px solid currentColor;
        display: inline-flex; align-items: center; justify-content: center;
        font-style: normal; font-size: 13px; font-weight: 700; line-height: 1;
        box-sizing: border-box;
      }

      /* ---------- 属性页 ---------- */
      .fm-props {
        position: absolute; inset: 0;
        display: flex; flex-direction: column;
        background: #ffffff; color: #101828;
        padding-top: var(--statusbar-h, 0px);
        font-size: var(--wj-fs-md);
        overflow: hidden;
      }
    `,

    routes: {
      /* 橙子分享：应用级 route */
      share: window.ZhuziShare?.route,

      home: {
        name: 'home',

        onBack() {
          /* 主页拦截返回手势：菜单打开时先关菜单，然后始终吃掉这次返回 */
          if (typeof filesBackHandler === 'function') {
            try { filesBackHandler(); } catch { }
          }
          return false;
        },

        render() {
          return `
            <div class="fm-page fm-app ${isPC() ? 'is-desktop' : 'is-mobile'}">
              <div class="fm-path" id="fmPath"></div>
              <div class="fm-toolbar">
                <button class="fm-btn" id="fmUpBtn" type="button" disabled title="上级目录">
                  <span class="fm-btn__icon" aria-hidden="true">⬆️</span>
                </button>
                <button class="fm-btn" id="fmUploadBtn" type="button">
                  <span class="fm-btn__text">上传文件</span>
                </button>
                <button class="fm-btn" id="fmMkdirBtn" type="button" title="新建文件夹">
                  <span class="fm-btn__icon" aria-hidden="true">📁</span>
                </button>
                <button class="fm-btn" id="fmPasteBtn" type="button" disabled title="粘贴">
                  <span class="fm-btn__text">粘贴</span>
                </button>
              </div>
              <div class="fm-list" id="fmList"></div>
              <input type="file" id="fmInput" multiple hidden>
            </div>
          `;
        },

        mount(root, ctx) {
          if (!window.ZhuziFileSystem || !window.ZhuziFileSystem.supported) {
            root.innerHTML = `<div class="fm-page"><div class="fm-empty">
              当前浏览器不支持文件系统<br>
              请使用较新的 Chrome / Edge / Safari
            </div></div>`;
            return;
          }

          const pathEl = root.querySelector('#fmPath');
          const listEl = root.querySelector('#fmList');
          const input = root.querySelector('#fmInput');
          pathEl.addEventListener('touchstart', e => {
            e.stopPropagation();
          }, { passive: true });
          pathEl.addEventListener('pointerdown', e => {
            e.stopPropagation();
          }, { passive: true });
          const upBtn = root.querySelector('#fmUpBtn');
          const uploadBtn = root.querySelector('#fmUploadBtn');
          const mkdirBtn = root.querySelector('#fmMkdirBtn');
          const pasteBtn = root.querySelector('#fmPasteBtn');

          /* ★ 统一虚拟路径（绝对）：
               []                              → 根（这台电脑）：显示「用户」「系统」两个卷
               ['files', ...]                  → 用户分区 /files
               ['system', ...]                 → 系统分区 /system（只读）
             根也是一个普通文件夹，面包屑：根目录 › 系统 › AppData › ... */
          let curPath = [];

          const volumeOf = () => (curPath[0] === 'system' ? 'system' : (curPath[0] === 'files' ? 'files' : null));
          const isSystem = () => volumeOf() === 'system';
          const isReadOnly = () => isSystem();
          const isAtRoot = () => curPath.length === 0;

          /* 当前卷内的相对路径（去掉 files/system 前缀） */
          const relPath = () => (volumeOf() ? curPath.slice(1) : []);

          let copiedEntry = null;        /* 复制的文件/文件夹（粘贴用） */
          let ctxMenu = null;            /* 长按弹出的菜单元素 */
          let ctxMask = null;            /* 长按菜单的遮罩 */
          let longTimer = null;          /* 长按计时器 */
          let longRow = null;

          /* 系统分区任何写操作 → 统一「拒绝访问」弹窗 */
          async function denyWrite() {
            await showAlert('错误', '拒绝访问');
          }

          /* 返回手势：菜单打开时拦截返回、收回菜单；子目录先回上一级 */
          function onBack() {
            if (ctxMenu) { closeCtxMenu(); return false; }
            if (!isAtRoot()) { goUp(); return false; }
            return true;
          }
          filesBackHandler = onBack;

          function closeCtxMenu() {
            if (ctxMenu) { ctxMenu.remove(); ctxMenu = null; }
            if (ctxMask) { ctxMask.remove(); ctxMask = null; }
            if (longRow) { longRow.classList.remove('is-selected'); longRow = null; }
          }

          /* 长按菜单：遮罩铺满（盖住其他项目），点击遮罩只关闭菜单不触发其 click */
          function showCtxMenu(x, y, title, actions) {
            closeCtxMenu();
            const page = root.querySelector('.fm-page');
            ctxMask = document.createElement('div');
            ctxMask.className = 'fm-ctxmask';
            ctxMenu = document.createElement('div');
            ctxMenu.className = 'fm-ctxmenu';
            let html = `<div class="fm-ctxhead">${escapeHtml(title)}</div>`;
            Object.keys(actions).forEach(label => {
              const danger = label === '删除' ? ' fm-ctxitem--danger' : '';
              html += `<button class="fm-ctxitem${danger}" data-label="${escapeHtml(label)}" type="button">${escapeHtml(label)}</button>`;
            });
            ctxMenu.innerHTML = html;
            ctxMenu.querySelectorAll('.fm-ctxitem').forEach(btn => {
              btn.addEventListener('click', e => {
                e.stopPropagation();
                const fn = actions[btn.dataset.label];
                closeCtxMenu();
                if (fn) fn();
              });
            });
            ctxMask.addEventListener('click', e => { e.stopPropagation(); closeCtxMenu(); });
            /* 菜单和遮罩必须挂到应用根节点（同一棵 DOM/ShadowRoot），
               否则应用 styles 里的 .fm-ctxmenu 样式穿透不到，菜单会无定位、看不见 */
            const hostEl = page || root;
            hostEl.appendChild(ctxMask);
            hostEl.appendChild(ctxMenu);
            // 定位（超出视口则回拉）
            const r = ctxMenu.getBoundingClientRect();
            const px = Math.min(x, window.innerWidth - r.width - 8);
            const py = Math.min(y, window.innerHeight - r.height - 8);
            ctxMenu.style.left = Math.max(8, px) + 'px';
            ctxMenu.style.top = Math.max(8, py) + 'px';
          }

          let lastOpenAt = 0;
          function guardedOpen(fn) {
            const now = Date.now();
            if (now - lastOpenAt < 400) return;
            lastOpenAt = now;
            fn();
          }

          function updateUpBtn() {
            upBtn.disabled = isAtRoot();
            /* 系统分区：所有写操作按钮禁用 */
            const ro = isReadOnly();
            uploadBtn.disabled = ro || isAtRoot();
            mkdirBtn.disabled = ro || isAtRoot();
            pasteBtn.disabled = ro || isAtRoot() ? true : !copiedEntry;
          }

          function goUp() {
            if (isAtRoot()) return;
            curPath = curPath.slice(0, -1);
            render();
          }

          /* 面包屑：根目录 › 系统 › AppData …（根也是普通可点文件夹） */
          function crumbLabels() {
            const out = [{ label: '根目录', path: [] }];
            if (curPath.length === 0) return out;
            curPath.forEach((seg, i) => {
              /* 只有第 0 段是卷(files/system)才翻译；子目录里真实叫 files/system
                 的文件夹必须保留原名，不能被当成卷翻译掉 */
              const label = i === 0
                ? (seg === 'files' ? '用户' : (seg === 'system' ? '系统' : seg))
                : seg;
              out.push({
                label,
                path: curPath.slice(0, i + 1),
              });
            });
            return out;
          }

          function renderPath() {
            const crumbs = crumbLabels();
            pathEl.innerHTML = crumbs.map((c, i) => {
              const last = i === crumbs.length - 1;
              return last
                ? `<span>${escapeHtml(c.label)}</span>`
                : `<a class="fm-crumb" data-idx="${i}">${escapeHtml(c.label)}</a>
                   <span class="fm-sep">›</span>`;
            }).join('');
            pathEl.querySelectorAll('.fm-crumb').forEach(a => {
              a.onclick = () => {
                curPath = crumbs[Number(a.dataset.idx)].path.slice();
                render();
              };
            });
            requestAnimationFrame(() => {
              pathEl.scrollLeft = pathEl.scrollWidth;
            });
          }

          function selectRow(row) {
            listEl.querySelectorAll('.fm-row.is-selected')
              .forEach(r => r.classList.remove('is-selected'));
            if (row) row.classList.add('is-selected');
          }

          async function showNoHandler(file) {
            const ext = (() => {
              const i = file.name.lastIndexOf('.');
              return i >= 0 ? file.name.slice(i + 1).toLowerCase() : '';
            })();

            const hint = ext
              ? `没有应用能打开「${file.name}」\n可以下载支持 .${ext} 的应用`
              : `没有应用能打开「${file.name}」`;

            const res = await ZhuziDialog.show({
              bundlename: BUNDLE,
              title: '无可用打开方式',
              content: hint,
              buttons: [
                { value: '取消' },
                { value: '去应用市场', primary: true },
              ],
            });

            if (res === '去应用市场') {
              if (window.ZhuziAppLauncher) {
                ZhuziAppLauncher.open('com.openzhuzi.zhuzigallery');
              }
            }
          }

          /* ---------- 根：这台电脑（两个卷，像普通文件夹项） ---------- */
          function rootsAsItems() {
            const sysOk = !!window.AppData;
            return [
              { name: '用户', kind: 'dir', volume: 'files' },
              { name: '系统', kind: 'dir', volume: 'system', disabled: !sysOk },
            ];
          }

          async function render() {
            updateUpBtn();
            renderPath();

            listEl.innerHTML = '<div class="fm-empty">加载中…</div>';

            /* 根目录：两个卷，极简——只有图标 + 名称，没有空按钮、没有路径提示 */
            if (isAtRoot()) {
              listEl.innerHTML = rootsAsItems().map(it => `
                <div class="fm-row fm-row--volume" data-name="${escapeHtml(it.name)}" data-kind="dir" data-volume="${it.volume}" ${it.disabled ? 'data-disabled="1"' : ''}>
                  <span class="fm-row__icon">${it.volume === 'files' ? ICON_DRIVE_USER : ICON_DRIVE_SYSTEM}</span>
                  <span class="fm-row__name">${escapeHtml(it.name)}</span>
                </div>`).join('');
              return;
            }

            let items = [];
            if (isSystem()) {
              try {
                items = await window.AppData.systemDir(relPath()).list();
              } catch (e) {
                listEl.innerHTML = '<div class="fm-empty">读取失败</div>';
                console.error(e);
                return;
              }
            } else {
              try {
                items = await ZhuziFileSystem.list(relPath());
              } catch (e) {
                listEl.innerHTML = '<div class="fm-empty">读取失败</div>';
                console.error(e);
                return;
              }
            }

            if (!items.length) {
              listEl.innerHTML = isReadOnly()
                ? '<div class="fm-empty">空文件夹</div>'
                : `
                <div class="fm-empty">
                  空文件夹<br>
                  <span style="font-size:16px">点"上传文件"或"新建文件夹"开始</span>
                </div>`;
              return;
            }

            const ro = isReadOnly();
            listEl.innerHTML = items.map(it => {
              const isDir = it.kind === 'dir';
              const icon = isDir ? dirIcon(it.name) : iconFor(ZhuziFileSystem.kindOf(it.name));
              const meta = isDir ? '' : fmtSize(it.size);
              /* 系统分区：只保留「更多」里可查看的项，行内不显示写操作。
                 属性按钮（圆圈 i）无论是否只读都显示——它只是查看。 */
              const acts = (ro ? '' : `
                    ${isDir ? '' : `<button data-act="share" class="fm-row__btn" type="button" aria-label="分享" title="分享">${SVG_SHARE}</button>`}
                    <button data-act="rename" class="fm-row__btn" type="button" aria-label="重命名" title="重命名">${SVG_RENAME}</button>
                    ${isDir ? '' : `<button data-act="copy" class="fm-row__btn" type="button" aria-label="复制" title="复制">${SVG_COPY}</button>`}
                    <button data-act="delete" class="fm-row__btn fm-row__btn--danger" type="button" aria-label="删除" title="删除">${SVG_DELETE}</button>
              `) + `<button data-act="props" class="fm-props-btn" type="button" aria-label="属性" title="属性"><i>i</i></button>`;
              return `
                <div class="fm-row" data-name="${escapeHtml(it.name)}" data-kind="${it.kind}">
                  <span class="fm-row__icon">${icon}</span>
                  <span class="fm-row__name">${escapeHtml(it.name)}</span>
                  <span class="fm-row__meta">${meta}</span>
                  <span class="fm-row__acts">${acts}</span>
                  <button data-act="more" class="fm-row__btn fm-row__more" type="button" aria-label="更多" title="更多">⋯</button>
                </div>`;
            }).join('');

            /* 事件用事件委托统一绑在 listEl 上（见下方 bindListEvents），
               render 只负责生成 DOM，避免每次刷新重复绑定 */
          }

          /* ---------- 列表事件委托（绑定一次，render 后无需重绑） ---------- */
          function rowFromEvent(e) { return e.target.closest?.('.fm-row'); }
          function infoOf(row) {
            const name = row.dataset.name;
            const kind = row.dataset.kind;
            const volume = row.dataset.volume || null;
            return { name, kind, volume, full: [...curPath, name], isDir: kind === 'dir' };
          }

          function openItem(info) {
            /* 根目录里的卷：进入 /files 或 /system */
            if (info.volume) {
              if (info.volume === 'system' && !window.AppData) return;
              curPath = [info.volume];
              render();
              return;
            }
            if (info.isDir) { curPath = info.full; render(); return; }

            /* ★ 统一用「卷外绝对路径」交给打开方式解析：
               ['files', ...] 或 ['system', ...]。
               ZhuziFileSystem 内部会规范化，只读应用（role:viewer）也能读系统文件。
               系统分区不提供任何写入口，仅受支持的应用只读打开。 */
            const file = { path: info.full, name: info.name, readOnly: isSystem() };
            if (window.ZhuziFileOpener) {
              ZhuziFileOpener.open(file).catch(e => console.error('[files] open failed', e));
            } else {
              showNoHandler(file);
            }
          }

          async function doShare(info) {
            if (isReadOnly()) { await denyWrite(); return; }
            if (info.isDir) { try { ZhuziToast?.show?.('请选择文件'); } catch {} return; }
            try {
              const file = await ZhuziFileSystem.read(relPath().concat(info.name));
              if (!file) return;
              ZhuziShare?.open([file], ctx);
            } catch (err) {
              console.error('[files share]', err);
              try { ZhuziToast?.show?.('读取文件失败'); } catch {}
            }
          }

          function doCopy(info) {
            if (isReadOnly()) { denyWrite(); return; }
            /* 存「卷内相对路径」（去掉 files 前缀），与 ZhuziFileSystem 的接口一致 */
            copiedEntry = {
              path: relPath().concat(info.name),
              name: info.name, kind: info.kind, isDir: info.isDir,
            };
            pasteBtn.disabled = false;
            try { ZhuziToast?.show?.(`已复制「${info.name}」`); } catch {}
          }

          async function doRename(info) {
            if (isReadOnly()) { await denyWrite(); return; }
            const nn = await showPrompt('重命名', info.name, '确定', '输入新名称');
            if (nn == null || !nn || nn === info.name) return;
            try { await ZhuziFileSystem.rename(relPath().concat(info.name), nn); }
            catch (err) { await showAlert('重命名失败', err && err.message ? err.message : String(err)); }
            render();
          }

          async function doDelete(info) {
            if (isReadOnly()) { await denyWrite(); return; }
            const tip = info.isDir
              ? `删除文件夹「${info.name}」及其全部内容？`
              : `删除「${info.name}」？`;
            const ok = await showConfirm(
              info.isDir ? '删除文件夹' : '删除文件', tip, '删除', true
            );
            if (!ok) return;
            try { await ZhuziFileSystem.remove(relPath().concat(info.name)); }
            catch (err) { await showAlert('删除失败', err && err.message ? err.message : String(err)); }
            render();
          }

          /* 属性页：只读查看，不涉及写权限 */
          function doProps(info) {
            ctx.push('props', {
              path: info.full,
              name: info.name,
              isDir: info.isDir,
            });
          }

          listEl.addEventListener('click', e => {
            const row = rowFromEvent(e);
            if (!row) return;
            const info = infoOf(row);
            const actBtn = e.target.closest('[data-act]');
            if (actBtn) {
              e.stopPropagation();
              const act = actBtn.dataset.act;
              if (act === 'share') doShare(info);
              else if (act === 'copy') doCopy(info);
              else if (act === 'rename') doRename(info);
              else if (act === 'delete') doDelete(info);
              else if (act === 'props') doProps(info);
              else if (act === 'more') {
                const r = actBtn.getBoundingClientRect();
                longRow = row;
                const actions = {};
                if (isReadOnly()) {
                  /* 系统区：任何修改都直接提示拒绝访问 */
                  actions['重命名'] = () => denyWrite();
                  actions['删除'] = () => denyWrite();
                  actions['复制'] = () => denyWrite();
                } else {
                  if (!info.isDir) {
                    actions['分享'] = () => doShare(info);
                    actions['复制'] = () => doCopy(info);
                  }
                  actions['重命名'] = () => doRename(info);
                  actions['删除'] = () => doDelete(info);
                }
                actions['属性'] = () => doProps(info);
                showCtxMenu(r.left, r.bottom + 4, info.name, actions);
              }
              return;
            }
            if (useDoubleClick()) selectRow(row);
            else { selectRow(null); guardedOpen(() => openItem(info)); }
          });
          listEl.addEventListener('dblclick', e => {
            if (!useDoubleClick()) return;
            const row = rowFromEvent(e);
            if (!row || e.target.closest('button')) return;
            guardedOpen(() => openItem(infoOf(row)));
          });

          upBtn.onclick = () => goUp();

          uploadBtn.onclick = () => {
            if (isReadOnly()) { denyWrite(); return; }
            input.click();
          };

          input.onchange = async () => {
            const files = Array.from(input.files || []);
            input.value = '';
            if (!files.length) return;

            const oversized = files.filter(f => f.size > MAX_FILE_SIZE);
            if (oversized.length) {
              const names = oversized.map(f => `「${f.name}」`).join('、');
              await showAlert(
                '文件过大',
                `${names} 超过 ${fmtSize(MAX_FILE_SIZE)} 上限，已跳过`
              );
            }
            const uploadable = files.filter(f => f.size <= MAX_FILE_SIZE);
            if (!uploadable.length) return;

            const est = await ZhuziFileSystem.estimate();
            const totalSize = uploadable.reduce((s, f) => s + f.size, 0);
            if (est && est.quota) {
              const free = est.quota - (est.usage || 0);
              if (totalSize * 1.2 > free) {
                await showAlert(
                  '空间不足',
                  `需要 ${fmtSize(totalSize)}，剩余 ${fmtSize(free)}`
                );
                return;
              }
            }

            listEl.innerHTML = `<div class="fm-empty">正在上传 ${uploadable.length} 个文件…</div>`;

            const failures = [];
            for (const f of uploadable) {
              try {
                await ZhuziFileSystem.add(relPath(), f);
              } catch (e) {
                console.error('[fs] upload failed', f.name, e);
                failures.push({ name: f.name, error: e });
              }
            }

            if (failures.length) {
              const details = failures.map(f =>
                `「${f.name}」: ${f.error?.message || '未知错误'}`
              ).join('\n');
              await showAlert('上传失败', `${failures.length} 个文件失败:\n\n${details}`);
            }

            render();
          };

          mkdirBtn.onclick = async () => {
            if (isReadOnly()) { await denyWrite(); return; }
            const name = await showPrompt(
              '新建文件夹', '新建文件夹', '创建', '输入文件夹名称'
            );
            if (!name) return;
            try {
              await ZhuziFileSystem.mkdir(relPath(), name);
            } catch (e) {
              await showAlert('创建失败', e && e.message ? e.message : String(e));
            }
            render();
          };

          /* 粘贴：文件直接 read+add；文件夹递归 walkAll+mkdir+add */
          pasteBtn.onclick = async () => {
            if (isReadOnly()) { await denyWrite(); return; }
            if (!copiedEntry) return;
            const src = copiedEntry.path;
            const destParent = relPath();
            if (src.length && destParent.join('/') === src.slice(0, -1).join('/')) {
              try { ZhuziToast?.show?.('不能粘贴到原位置'); } catch {}
              return;
            }
            pasteBtn.disabled = true;
            try {
              if (!copiedEntry.isDir) {
                const file = await ZhuziFileSystem.read(src);
                await ZhuziFileSystem.add(destParent, file, { name: copiedEntry.name });
              } else {
                const all = await ZhuziFileSystem.walkAll(src);
                const rootName = await ZhuziFileSystem.mkdir(destParent, copiedEntry.name);
                const base = [...destParent, rootName];
                for (const entry of all) {
                  const r = entry.path;   // 已相对 src
                  if (!r.length) continue;
                  if (entry.kind === 'dir') {
                    try { await ZhuziFileSystem.mkdir([...base, ...r]); } catch {}
                  } else {
                    const file = await ZhuziFileSystem.read([...src, ...r]);
                    await ZhuziFileSystem.add([...base, ...r.slice(0, -1)], file, { name: r[r.length - 1] });
                  }
                }
              }
              try { ZhuziToast?.show?.('粘贴完成'); } catch {}
            } catch (err) {
              console.error('[files paste]', err);
              await showAlert('粘贴失败', err && err.message ? err.message : String(err));
            } finally {
              pasteBtn.disabled = !copiedEntry;
              render();
            }
          };

          render();

          return () => {
            filesBackHandler = null;
            clearTimeout(longTimer);
            closeCtxMenu();
          };
        },
      },

      /* ---------- 属性页 ---------- */
      props: {
        name: 'props',

        render(routeCtx) {
          const name = routeCtx.data?.name || '属性';
          return `
            <div class="fm-props">
              <div class="fm-props__head">
                <span class="fm-props__title">属性</span>
              </div>
              <div class="fm-props__body" id="fmPropsBody">
                <div class="fm-props__hint">加载中…</div>
              </div>
            </div>
          `;
        },

        mount(root, ctx) {
          const path = ctx.data?.path || [];
          const name = ctx.data?.name || path[path.length - 1] || '';
          const isDir = !!ctx.data?.isDir;
          const bodyEl = root.querySelector('#fmPropsBody');

          function typeLabel(n, dir) {
            if (dir) return '文件夹';
            const i = n.lastIndexOf('.');
            if (i <= 0 || i === n.length - 1) return '文件';
            const ext = n.slice(i + 1).toUpperCase();
            return ext + ' 文件';
          }

          function fmtTime(ms) {
            if (!ms) return '—';
            try {
              const d = new Date(ms);
              const p = x => String(x).padStart(2, '0');
              return `${d.getFullYear()}/${p(d.getMonth() + 1)}/${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
            } catch { return '—'; }
          }

          function fmtSize(n) {
            if (n == null) return '—';
            if (n < 1024) return n + ' B';
            if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
            if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
            return (n / 1073741824).toFixed(2) + ' GB';
          }

          function rootLabel() {
            return path[0] === 'system' ? '系统' : '用户';
          }

          async function load() {
            let size = null, mtime = null;

            try {
              if (isDir) {
                /* 文件夹：递归累加文件大小，取最近修改时间 */
                const all = path[0] === 'system'
                  ? (window.AppData ? await window.AppData.systemDir(path.slice(1)).walkAll() : [])
                  : await ZhuziFileSystem.walkAll(path);
                const files = all.filter(e => e.kind === 'file');
                size = files.reduce((s, e) => s + (Number(e.size) || 0), 0);
                mtime = all.reduce((m, e) => Math.max(m, Number(e.mtime) || 0), 0) || null;
              } else {
                /* 文件：readAny 内部按卷分派（files / system） */
                const parent = path.slice(0, -1);
                let f = null;
                try {
                  f = await ZhuziFileSystem.readAny(path);
                } catch (e) {
                  console.warn('[files] props readAny failed', path, e);
                }
                if (f) {
                  size = Number(f.size);
                  mtime = Number(f.lastModified) || null;
                } else {
                  /* 兜底：直接读失败时，列出父目录按名字匹配拿 size/mtime */
                  try {
                    const list = path[0] === 'system'
                      ? await window.AppData.systemDir(parent.slice(1)).list()
                      : await ZhuziFileSystem.list(parent);
                    const hit = list.find(x => x.name === name && x.kind === 'file');
                    if (hit) { size = Number(hit.size); mtime = Number(hit.mtime) || null; }
                  } catch (e) {
                    console.warn('[files] props fallback list failed', parent, e);
                  }
                }
              }
            } catch (e) {
              console.warn('[files] props load failed', path, e);
            }

            /* 位置：显示真实目录 /files/... 或 /system/... */
            const dirSegs = isDir ? path : path.slice(0, -1);
            const location = '/' + dirSegs.join('/');

            /* 大小：文件夹显示「合计 + 项数」 */
            let sizeText = '—';
            if (size != null) {
              sizeText = fmtSize(size);
              if (isDir) {
                let count = 0;
                try {
                  const all = path[0] === 'system'
                    ? (window.AppData ? await window.AppData.systemDir(path.slice(1)).walkAll() : [])
                    : await ZhuziFileSystem.walkAll(path);
                  count = all.length;
                } catch (e) { }
                if (count) sizeText += `（共 ${count} 项）`;
              }
            }

            const rows = [
              { k: '名称', v: name, multiline: true },
              { k: '类型', v: typeLabel(name, isDir) },
              { k: '位置', v: location },
              { k: '大小', v: sizeText },
              { k: '修改时间', v: fmtTime(mtime) },
            ];

            bodyEl.innerHTML = rows.map(r => `
              <div class="fm-props__row">
                <span class="fm-props__k">${escapeHtml(r.k)}</span>
                <span class="fm-props__v ${r.multiline ? 'is-name' : ''}">${escapeHtml(String(r.v))}</span>
              </div>
            `).join('');
          }

          load();
        },
      },
    },
  });
})();
