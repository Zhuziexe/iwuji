(() => {
  /* 吴际MC：多世界版。游戏本体、UI、存储全部内联在 srcdoc 里，不用 wujios 路由。 */
  const BUNDLE = 'com.yangtao.mining';
  const HTML_SRCDOC = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, viewport-fit=cover, user-scalable=no">
<title>杨桃挖矿</title>
<link href="https://font.emtech.cc/css/GNUUnifont/400" rel="stylesheet" media="print" onload="this.media='all'">
<style>
  html,body{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#000;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;font-family:"GNUUnifont",system-ui,-apple-system,sans-serif;font-weight:400;}
  *{-webkit-touch-callout:none;}
  .mc-wrap,.mc-stage,.page,#game-layer,#page-title,#page-worlds,#page-edit,#page-options,#page-loading,#page-fail{-webkit-touch-callout:none;}
  *{box-sizing:border-box;}
  button,input{font-family:inherit;font-weight:inherit;}
  .mc-wrap{position:absolute;inset:0;background:#000;overflow:hidden;}
  .mc-stage{position:absolute;top:50%;left:50%;width:100vh;height:100vw;transform:translate(-50%,-50%) rotate(90deg);transform-origin:center center;overflow:hidden;
    background-color:#7a5236;
    background-image:url(data:image/png;base64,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);
    background-size:256px 256px;background-repeat:repeat;image-rendering:pixelated;}
  .page{position:absolute;inset:0;display:none;flex-direction:column;z-index:2;}
  .page.is-active{display:flex;}
  .mc-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;}
  /* MC Java 风格按钮：平时无边框、无阴影；悬停/按下细白边 */
  .mc-btn-mc{position:relative;border:0;border-radius:0;background:#6b6b6b;color:#f2f2f2;font-weight:800;font-size:30px;text-align:center;
    padding:20px 28px;cursor:pointer;letter-spacing:1px;
    box-shadow:inset 3px 3px 0 #ffffff,inset -3px -3px 0 #373737,0 0 0 3px #2b2b2b;
    touch-action:manipulation;-webkit-tap-highlight-color:transparent;}
  .mc-btn-mc:hover,.mc-btn-mc:active,.mc-btn-mc.is-pressed{background:#7d7d7d;color:#fff;box-shadow:inset 3px 3px 0 #ffffff,inset -3px -3px 0 #373737,0 0 0 3px #ffffff;}
  .mc-btn-mc:disabled{opacity:.45;}
  /* 主页 */
  #page-title{align-items:center;justify-content:center;gap:36px;}
  .mc-title-scene{position:absolute;inset:0;overflow:hidden;}
  .mc-title-bg{position:absolute;inset:-5%;background-image:url(data:image/png;base64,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);background-size:256px 256px;background-repeat:repeat;image-rendering:pixelated;filter:brightness(.55) saturate(.8);}
  .mc-title-scene:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.65));}
  .mc-logo-wrap{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:8px;}
  .mc-logo-main{position:relative;display:inline-block;}
  .mc-logo{font-size:96px;font-weight:900;letter-spacing:6px;padding-left:6px;color:#d2d2d2;line-height:1;
    -webkit-text-stroke:8px #1b1b1b;paint-order:stroke fill;text-shadow:9px 9px 0 #000;}
  .mc-logo-sub{font-size:26px;font-weight:800;color:#e2e2e2;
    -webkit-text-stroke:5px #1b1b1b;paint-order:stroke fill;text-shadow:5px 5px 0 #000;}
  .mc-tagline{position:absolute;z-index:3;right:-36px;bottom:-14px;font-size:30px;font-weight:800;color:#fff07a;white-space:nowrap;
    animation:mc-bounce 1.1s ease-in-out infinite;}
  @keyframes mc-bounce{0%,100%{transform:rotate(-12deg) scale(1);}50%{transform:rotate(-12deg) scale(1.16);}}
  .title-btns{display:flex;gap:24px;position:relative;z-index:2;}
  .title-btns .mc-btn-mc{min-width:240px;}
  /* 世界列表 */
  .wl-wrap{display:flex;flex:1;min-height:0;padding:20px;gap:18px;}
  .wl-side{width:180px;display:flex;flex-direction:column;gap:12px;flex:none;}
  .wl-side .wl-hint{color:#fff;font-weight:800;font-size:28px;margin-bottom:6px;}
  .wl-side .mc-btn-mc{width:100%;text-align:center;font-size:22px;padding:12px 10px;white-space:nowrap;}
  .wl-list{flex:1;overflow-y:auto;background:rgba(0,0,0,.18);border:2px solid rgba(0,0,0,.35);box-shadow:none;}
  .wl-item{padding:14px 18px;border:2px solid transparent;color:#ddd;font-size:40px;cursor:pointer;display:flex;justify-content:space-between;align-items:center;-webkit-tap-highlight-color:transparent;tap-highlight-color:transparent;}
  .wl-item.is-sel{border-color:#fff;background:rgba(255,255,255,.08);box-shadow:none;}
  .wl-item .wl-seed{font-size:24px;opacity:.7;}
  /* 编辑页 */
  #page-edit{align-items:center;justify-content:center;gap:28px;}
  .edit-name{font-size:40px;color:#fff;}
  .edit-btns{display:flex;gap:18px;flex-wrap:wrap;justify-content:center;}
  /* 加载页：红色 MC 风格（首次进入游戏），世界切换复用同一页 */
  #page-loading{align-items:center;justify-content:center;gap:28px;background:#d32f2f;color:#fff;font-size:14px;}
  /* 加载失败页 */
  #page-fail{align-items:center;justify-content:center;gap:18px;background:#d32f2f;color:#fff;padding:24px;}
  .fail-title{font-size:34px;font-weight:800;text-shadow:2px 2px 0 #000;}
  .fail-box{width:100%;max-width:560px;height:45%;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.5);box-sizing:border-box;}
  .fail-text{width:100%;height:100%;resize:none;border:0;background:transparent;color:#fff;font-size:18px;line-height:1.5;padding:14px;box-sizing:border-box;outline:none;overflow:auto;word-break:break-all;white-space:pre-wrap;touch-action:auto;-webkit-user-select:text;user-select:text;}
  .fail-btns{display:flex;gap:16px;flex-wrap:wrap;justify-content:center;}
  /* 进入世界时的红色遮罩：盖住游戏层，首帧渲染完成后由 JS 淡出 */
  #game-red-mask{position:absolute;inset:0;z-index:40;display:none;background:#d32f2f;flex-direction:column;align-items:center;justify-content:center;gap:28px;color:#fff;}
  #game-red-mask.is-active{display:flex;}
  #game-red-mask .load-title{font-size:34px;font-weight:800;letter-spacing:2px;}
  #game-red-mask .load-bar{width:60%;max-width:320px;height:30px;border:3px solid #fff;box-sizing:border-box;padding:4px;}
  #game-red-mask .load-fill{height:100%;width:0;background:#fff;transition:width .2s linear;}
  #game-red-mask.is-fading{opacity:0;transition:opacity .3s ease;}
  .load-title{font-size:34px;font-weight:800;letter-spacing:2px;color:#fff;}
  .load-bar{width:60%;max-width:320px;height:30px;border:3px solid #fff;border-radius:0;box-sizing:border-box;padding:4px;background:transparent;}
  .load-fill{height:100%;width:0;background:#fff;border-radius:0;transition:width .2s linear;}
  /* 游戏内菜单（MC Java Edition 风格） */
  #game-menu{position:absolute;inset:0;z-index:60;display:none;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:rgba(0,0,0,.55);touch-action:none;}
  #game-menu.is-active{display:flex;}
  #game-menu .gm-title{font-size:46px;font-weight:800;color:#fff;text-shadow:3px 3px 0 #000;letter-spacing:2px;}
  #game-menu .gm-btns{display:flex;flex-direction:column;gap:18px;width:min(88%,400px);}
  #game-menu .gm-btns .mc-btn-mc{font-size:30px;padding:18px 18px;white-space:nowrap;}
  /* 世界地图：最高点方块单像素地图 */
  #world-map{position:absolute;inset:0;z-index:70;display:none;flex-direction:column;background:rgba(0,0,0,.85);touch-action:none;}
  #world-map.is-active{display:flex;}
  .wm-head{position:absolute;top:0;left:0;right:0;z-index:3;display:flex;flex-direction:row;align-items:baseline;justify-content:center;padding:calc(10px + env(safe-area-inset-top)) 60px 12px;gap:16px;background:transparent;border:0;pointer-events:none;box-sizing:border-box;}
  .wm-head .wm-title{font-size:36px;font-weight:800;color:#fff;text-shadow:2px 2px 0 #000;}
  .wm-head .wm-sub{font-size:28px;color:#e8e8e8;text-shadow:2px 2px 0 #000;}
  .wm-close{position:absolute;top:calc(12px + env(safe-area-inset-top));right:14px;width:52px;height:52px;padding:0;border:0;border-radius:8px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;pointer-events:auto;-webkit-tap-highlight-color:transparent;}
  .wm-close:active{transform:scale(.92);}
  .wm-close svg{width:26px;height:26px;pointer-events:none;}
  .wm-locate{position:absolute;top:calc(12px + env(safe-area-inset-top));right:74px;width:52px;height:52px;padding:0;border:0;border-radius:8px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2;pointer-events:auto;-webkit-tap-highlight-color:transparent;}
  .wm-locate:active{transform:scale(.92);}
  .wm-locate svg{width:26px;height:26px;pointer-events:none;}
  .wm-viewport{position:absolute;inset:0;z-index:1;overflow:hidden;touch-action:none;}
  .wm-canvas{position:absolute;left:0;top:0;image-rendering:pixelated;transform-origin:0 0;}
  .wm-marker{position:absolute;width:0;height:0;margin:-11px 0 0 -10px;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:22px solid #ff3b30;filter:drop-shadow(0 0 2px #000);transform-origin:50% 50%;pointer-events:none;z-index:2;}
  .wm-hint{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:8px 16px;border-radius:8px;background:rgba(0,0,0,.62);color:#fff;font-size:18px;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s;}
  .wm-hint.is-visible{opacity:1;}
  /* 新游戏 HUD 按钮：方形 + 小圆角 */
  .mc-hudbtn{position:absolute;padding:0;border-radius:0;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.3);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:10;-webkit-tap-highlight-color:transparent;touch-action:none;}
  .mc-hudbtn:active{transform:scale(.92);background:rgba(255,255,255,.2);}
  .mc-hudbtn svg{width:32px;height:32px;display:block;pointer-events:none;}
  .mc-menu-btn{top:0;left:0;width:62px;height:62px;}
  .mc-map-btn{top:0;right:0;width:62px;height:62px;}
  /* 首次进入应用时的红色加载页 */
  #page-boot{position:absolute;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;background:#d32f2f;color:#fff;}
  #page-boot[hidden]{display:none;}
  .boot-title{font-size:34px;font-weight:800;letter-spacing:2px;}
  .boot-bar{width:60%;max-width:320px;height:30px;border:3px solid #fff;box-sizing:border-box;padding:4px;}
  .boot-fill{height:100%;width:0;background:#fff;transition:width .2s linear;}
  .boot-exit{position:absolute;top:12px;left:24px;width:56px;height:56px;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:rgba(0,0,0,.55);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;}
  .boot-exit svg{width:28px;height:28px;}
  /* 游戏 HUD（还原原版） */
  #game-layer{position:absolute;inset:0;display:none;z-index:3;}
  #game-layer.is-active{display:block;}
  .mc-exit{position:absolute;top:12px;left:24px;width:56px;height:56px;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.25);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:10;-webkit-tap-highlight-color:transparent;touch-action:none;}
  .mc-exit:active{transform:scale(.92);}
  .mc-exit svg{width:28px;height:28px;display:block;pointer-events:none;}
  .mc-fps{position:absolute;top:15px;right:64px;padding:6px 12px;border-radius:0;background:rgba(0,0,0,.55);color:#8ad4ff;font-size:20px;font-weight:600;pointer-events:none;z-index:6;}
  .mc-joy{position:absolute;left:6px;bottom:8px;width:148px;height:148px;border-radius:50%;background:rgba(0,0,0,.28);border:2px solid rgba(255,255,255,.25);z-index:18;touch-action:none;user-select:none;-webkit-user-select:none;}
  .mc-joy__knob{position:absolute;left:50%;top:50%;width:70px;height:70px;border-radius:50%;background:rgba(255,255,255,.6);transform:translate(-50%,-50%);pointer-events:none;transition:background .1s;}
  .mc-btn{position:absolute;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.3);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:18;font:inherit;font-weight:700;-webkit-tap-highlight-color:transparent;touch-action:none;user-select:none;-webkit-user-select:none;transition:background .1s,transform .08s;}
  .mc-btn.is-active{background:rgba(74,125,255,.6);transform:scale(.92);}
  .mc-btn--jump{right:8px;bottom:8px;width:104px;height:104px;font-size:28px;}
  .mc-hotbar{position:absolute;left:calc(50% + 10px);bottom:10px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:2px;border-radius:10px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.22);z-index:18;touch-action:none;}
  .mc-hb-track{display:flex;gap:2px;height:48px;}
  .mc-slot{flex:0 0 48px;width:48px;height:48px;padding:0;border:1px solid rgba(255,255,255,.18);border-radius:8px;background-color:rgba(255,255,255,.06);background-size:cover;background-position:center;background-repeat:no-repeat;image-rendering:pixelated;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;user-select:none;-webkit-user-select:none;box-shadow:inset 0 0 0 2px rgba(255,255,255,.18);transition:transform .1s,box-shadow .15s;}
  .mc-slot.is-active{box-shadow:inset 0 0 0 1px rgba(255,255,255,.18),0 0 0 3px #ffd54a;transform:scale(1.08);}
  .mc-item-name{position:absolute;left:50%;bottom:86px;transform:translateX(-50%);padding:5px 14px;border-radius:10px;background:rgba(0,0,0,.62);border:1px solid rgba(255,255,255,.3);color:#fff;font-size:20px;font-weight:700;white-space:nowrap;pointer-events:none;z-index:17;opacity:0;transition:opacity .25s ease;}
  .mc-item-name.is-visible{opacity:1;}
  .mc-hb-bag{flex:0 0 48px;width:48px;height:48px;padding:0;border:0;border-radius:8px;background:rgba(255,255,255,.15);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;user-select:none;-webkit-user-select:none;transition:background .1s,transform .08s;}
  .mc-hb-bag:active{background:rgba(255,255,255,.32);transform:scale(.92);}
  .mc-hb-bag.is-open{background:rgba(255,255,255,.28);}
  .mc-hb-bag svg{width:20px;height:20px;pointer-events:none;display:block;}
  .mc-inventory{position:absolute;inset:0;z-index:30;pointer-events:none;}
  .mc-inventory[hidden]{display:none;}
  .mc-inventory__backdrop{position:absolute;inset:0;background:rgba(0,0,0,.5);pointer-events:auto;}
  .mc-inventory__panel{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(540px,calc(100% - 16px));max-width:calc(100% - 16px);max-height:calc(100% - 16px);overflow:hidden;background:#c6c6c6;border:2px solid #373737;border-radius:6px;padding:10px 12px 12px;box-shadow:inset -2px -2px 0 rgba(0,0,0,.15),inset 2px 2px 0 rgba(255,255,255,.45),0 -4px 20px rgba(0,0,0,.4);pointer-events:auto;box-sizing:border-box;}

  /* ===== 新 UI：生命/槽位/容器/选项 ===== */
  .mc-hearts{position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:19;pointer-events:none;display:block;padding:0;background:none;line-height:0;}
  .mc-durbar{position:absolute;left:3px;right:3px;bottom:2px;height:4px;background:rgba(0,0,0,.6);pointer-events:none;}
  .mc-durbar i{display:block;height:100%;}
  .mc-slot__count{position:absolute;right:2px;bottom:0;font-size:20px;font-weight:800;color:#fff;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;line-height:1;pointer-events:none;}
  .mc-slot2{width:var(--s,48px);height:var(--s,48px);padding:0;border-radius:2px;background-color:rgba(18,18,18,.62);background-size:cover;background-position:center;background-repeat:no-repeat;image-rendering:pixelated;border:1px solid;border-color:#1e1e1e #d8d8d8 #d8d8d8 #1e1e1e;box-shadow:none;position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;user-select:none;-webkit-user-select:none;flex:none;}
  .mc-slot2.is-sel{outline:2px solid #ffd54a;outline-offset:1px;z-index:2;}
  .mc-slot2__count{position:absolute;right:2px;bottom:0;font-size:20px;font-weight:800;color:#fff;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;line-height:1;pointer-events:none;}
  .mc-slot-grid{display:grid;gap:3px;justify-content:center;}
  .mc-grid9{grid-template-columns:repeat(9,var(--s,38px));}
  .mc-grid5{grid-template-columns:repeat(5,var(--s,38px));}
  .mc-grid4{grid-template-columns:repeat(4,var(--s,38px));}
  .mc-grid3{grid-template-columns:repeat(3,var(--s,40px));}
  .mc-grid2{grid-template-columns:repeat(2,var(--s,38px));}
  .mc-grid1{grid-template-columns:repeat(1,var(--s,38px));}
  .mc-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}
  .mc-panel-title{font-size:22px;font-weight:800;color:#3f3f3f;}
  .mc-panel-close{width:46px;height:46px;border:1px solid;border-color:#ffffff #373737 #373737 #ffffff;background:#6b6b6b;color:#fff;font-size:30px;font-weight:800;line-height:1;cursor:pointer;padding:0;border-radius:0;}
  .mc-sub-title{font-size:22px;font-weight:800;color:#3f3f3f;margin:6px 0 3px;}
  .mc-sub{display:flex;flex-direction:column;align-items:center;}
  .mc-panel-top{display:flex;gap:10px;align-items:flex-start;justify-content:center;flex-wrap:wrap;}
  .mc-craft-row{display:flex;align-items:center;gap:4px;}
  .mc-craft-arrow{font-size:20px;font-weight:800;color:#3f3f3f;padding:0 2px;}
  .mc-tabs{display:flex;flex-wrap:nowrap;gap:0;margin:0 0 4px;align-items:stretch;}
  .mc-tab{padding:6px 10px;font-size:16px;font-weight:800;color:#333;background:#9a9a9a;border:1px solid #5a5a5a;border-radius:3px;cursor:pointer;}
  .mc-tab.is-active{background:#fff;color:#111;border-color:#333;z-index:2;position:relative;}
  .mc-creative-list{max-height:120px;overflow-y:auto;background:rgba(0,0,0,.12);padding:4px;margin-bottom:4px;touch-action:pan-y;}
  .mc-empty{font-size:18px;color:#444;padding:10px;text-align:center;}
  .mc-split{position:absolute;z-index:5;display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:none;}
  .mc-split__label{font-size:22px;font-weight:800;color:#fff;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;}
  .mc-split__track{width:100%;height:18px;border-radius:9px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.5);overflow:hidden;box-sizing:border-box;}
  .mc-split__fill{height:100%;background:#4caf50;width:50%;}
  .mc-furnace-top{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:6px;}
  .mc-table-top{display:flex;flex-direction:column;align-items:center;gap:4px;}
  .mc-craft-arrow--down{display:block;text-align:center;font-size:22px;line-height:1;}
  .mc-furnace-col{display:flex;flex-direction:column;align-items:center;gap:4px;}
  .mc-flame{width:18px;height:22px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.35);border-radius:3px;position:relative;overflow:hidden;}
  .mc-flame__fill{position:absolute;left:0;bottom:0;width:100%;height:0;background:linear-gradient(#ffd54a,#ff6d00);}
  .mc-progress{width:56px;height:12px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.35);border-radius:3px;overflow:hidden;}
  .mc-progress__fill{height:100%;width:0;background:#ffd54a;}
  .mc-furnace-out{display:flex;align-items:center;}
  #page-options{align-items:center;justify-content:center;gap:20px;}
  .opt-title{font-size:46px;}
  .opt-btns{width:min(82%,340px);gap:16px;}
  .opt-btns .mc-btn-mc{font-size:28px;padding:18px 18px;}
  .opt-back{position:absolute;top:12px;left:24px;font-size:26px;padding:14px 24px;}
  .opt-title{font-size:40px;font-weight:800;color:#fff;text-shadow:3px 3px 0 #000;letter-spacing:2px;}
  .opt-btns{display:flex;flex-direction:column;gap:14px;width:min(80%,320px);}
  .opt-btns .mc-btn-mc{font-size:24px;padding:14px 16px;white-space:nowrap;}
  #death-screen{position:absolute;inset:0;z-index:80;display:none;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(70,0,0,.78);touch-action:none;}
  #death-screen.is-active{display:flex;}
  .death-title{font-size:48px;font-weight:800;color:#fff;text-shadow:3px 3px 0 #000;letter-spacing:2px;}
  .death-cause{font-size:24px;color:#ffd9d9;text-shadow:2px 2px 0 #000;}
  .death-btns{display:flex;gap:16px;flex-wrap:wrap;justify-content:center;margin-top:10px;}
  .death-btns .mc-btn-mc{font-size:30px;padding:18px 28px;}

  /* ===== v2.3 UI 补丁 ===== */
  .mc-hearts canvas{display:block;image-rendering:pixelated;}
  #game-layer{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;}
  #mcCanvas,#mcJoy,#mcJump,#mcHBBag,#mcInvPanel,#game-menu,#world-map,#death-screen{-webkit-touch-callout:none;}
  .mc-inventory__panel{width:min(560px,calc(100% - 16px));max-width:calc(100% - 16px);max-height:calc(100% - 16px);padding:6px 8px 8px;}
  .mc-panel-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;}
  .mc-panel-title{font-size:20px;font-weight:800;color:#3f3f3f;}
  .mc-panel-close{width:46px;height:46px;font-size:30px;}
  .mc-slot2{width:var(--s,40px);height:var(--s,40px);border-radius:4px;background-color:rgba(18,18,18,.62);border:2px solid;border-color:#1e1e1e #d8d8d8 #d8d8d8 #1e1e1e;box-shadow:none;}
  .mc-slot2:active{transform:none;}
  .mc-slot2.is-sel{outline:2px solid #ffd54a;outline-offset:1px;}
  .mc-slot-grid{gap:2px;}
  .mc-grid9{grid-template-columns:repeat(9,var(--s,38px));}
  .mc-grid5{grid-template-columns:repeat(5,var(--s,38px));}
  .mc-grid4{grid-template-columns:repeat(4,var(--s,38px));}
  .mc-grid3{grid-template-columns:repeat(3,var(--s,40px));}
  .mc-grid2{grid-template-columns:repeat(2,var(--s,38px));}
  .mc-grid1{grid-template-columns:repeat(1,var(--s,38px));}
  .mc-sub-title{font-size:20px;font-weight:800;color:#3f3f3f;margin:4px 0 2px;}
  .mc-sub{display:flex;flex-direction:column;align-items:center;}
  .mc-craft-row{display:flex;align-items:center;gap:4px;}
  .mc-craft-arrow{font-size:20px;font-weight:800;color:#3f3f3f;padding:0 2px;}
  .mc-craft-arrow--down{display:block;text-align:center;font-size:22px;line-height:1;}
  .mc-tabs{display:flex;flex-wrap:wrap;gap:3px;margin-bottom:6px;}
  .mc-tab{padding:6px 10px;font-size:13px;font-weight:800;color:#333;background:#b8b8b8;border:2px solid;border-color:#ffffff #4a4a4a #4a4a4a #ffffff;border-radius:0;cursor:pointer;}
  .mc-tab.is-active{background:#8a8a8a;border-color:#4a4a4a #ffffff #ffffff #4a4a4a;color:#111;}
  .mc-tab--icon{padding:5px;display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:0;margin-right:-1px;}
  .mc-tab--icon svg{width:32px;height:32px;display:block;}
  .mc-creative-list{max-height:170px;overflow-y:auto;background:rgba(0,0,0,.12);padding:4px;margin-bottom:4px;touch-action:pan-y;}
  .mc-empty{font-size:14px;color:#444;padding:10px;text-align:center;}
  .mc-split{position:absolute;z-index:5;display:flex;flex-direction:column;align-items:center;gap:3px;pointer-events:none;}
  .mc-split__label{font-size:22px;font-weight:800;color:#fff;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;}
  .mc-split__track{width:100%;height:18px;border-radius:9px;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.5);overflow:hidden;box-sizing:border-box;}
  .mc-split__fill{height:100%;background:#4caf50;width:50%;}
  .mc-furnace-top{display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:6px;}
  .mc-furnace-col{display:flex;flex-direction:column;align-items:center;gap:4px;}
  .mc-flame{width:18px;height:22px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.35);border-radius:3px;position:relative;overflow:hidden;}
  .mc-flame__fill{position:absolute;left:0;bottom:0;width:100%;height:0;background:linear-gradient(#ffd54a,#ff6d00);}
  .mc-progress{width:56px;height:12px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.35);border-radius:3px;overflow:hidden;}
  .mc-progress__fill{height:100%;width:0;background:#ffd54a;}
  .mc-furnace-out{display:flex;align-items:center;}
  .mc-inv-cols{display:flex;gap:8px;align-items:stretch;width:100%;}
  .mc-inv-col{display:flex;flex-direction:column;min-width:0;}
  .mc-inv-left{flex:1 1 50%;width:50%;align-items:center;justify-content:center;}
  .mc-inv-right{flex:1 1 50%;min-width:0;display:flex;flex-direction:column;}
  .mc-inv-scroll{max-height:260px;overflow-y:auto;overflow-x:hidden;touch-action:none;padding-right:2px;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#555 #aaa;}
  .mc-inv-right .mc-inv-scroll{max-height:260px;}
  .mc-creative-list{max-height:240px;overflow-y:auto;overflow-x:hidden;touch-action:none;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#555 #aaa;}
  .mc-creative-cols{display:flex;gap:8px;align-items:stretch;width:100%;}
  .mc-creative-left{flex:1 1 50%;width:50%;min-width:0;}
  .mc-creative-right{flex:1 1 50%;min-width:0;display:flex;flex-direction:column;}
  .mc-creative-list{max-height:260px;overflow-y:auto;overflow-x:hidden;background:rgba(0,0,0,.12);padding:4px;touch-action:none;scrollbar-width:thin;scrollbar-color:#555 #aaa;}
  /* 内嵌输入（无 wj-ime 时回退） */
  .input-row{display:flex;gap:12px;align-items:center;}
  .mc-input{border:0;border-radius:0;background:#000;color:#fff;border:2px solid #888;font-size:22px;padding:12px 14px;min-width:280px;outline:none;}
  .mc-input:focus{border-color:#fff;}
  /* ===== 配方书（第二层遮罩） ===== */
  .mc-recipebook{position:absolute;inset:0;z-index:40;display:none;align-items:center;justify-content:center;}
  .mc-recipebook:not([hidden]){display:flex;}
  .mc-recipebook__panel{width:560px;max-width:calc(100% - 16px);height:400px;max-height:calc(100% - 16px);overflow:hidden;display:flex;flex-direction:column;background:#c6c6c6;border:2px solid #373737;border-radius:6px;padding:8px;box-shadow:inset -2px -2px 0 rgba(0,0,0,.15),inset 2px 2px 0 rgba(255,255,255,.45),0 0 0 9999px rgba(0,0,0,.55);box-sizing:border-box;}
  .mc-rb-head{display:flex;align-items:center;gap:8px;margin-bottom:6px;}
  .mc-rb-back{flex:0 0 auto;width:56px;height:56px;padding:0;font-size:34px;border:1px solid;border-color:#fff #373737 #373737 #fff;background:#6b6b6b;color:#fff;font-size:20px;font-weight:800;cursor:pointer;border-radius:0;}
  .mc-rb-title{flex:1 1 auto;font-size:22px;font-weight:800;color:#3f3f3f;text-align:center;}
  .mc-rb-close{flex:0 0 auto;width:56px;height:56px;border:1px solid;border-color:#fff #373737 #373737 #fff;background:#6b6b6b;color:#fff;font-size:36px;font-weight:800;line-height:1;cursor:pointer;border-radius:0;padding:0;}
  .mc-rb-scroll{flex:1 1 auto;overflow-y:auto;overflow-x:hidden;touch-action:none;overscroll-behavior:contain;background:rgba(0,0,0,.12);padding:6px;min-height:80px;}
  .mc-rb-grid{display:grid;grid-template-columns:repeat(5,64px);gap:4px;justify-content:center;}
  .mc-rb-item{width:64px;height:64px;padding:0;border:2px solid;border-color:#1e1e1e #d8d8d8 #d8d8d8 #1e1e1e;background-color:rgba(18,18,18,.62);background-size:cover;background-position:center;background-repeat:no-repeat;image-rendering:pixelated;cursor:pointer;border-radius:2px;}
  .mc-rb-empty{text-align:center;font-size:18px;color:#444;padding:16px;}
  .mc-rb-detail{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;gap:8px;min-height:0;width:100%;}
  .mc-rb-recipes{flex:1 1 auto;display:flex;align-items:center;justify-content:space-between;gap:4px;width:100%;min-height:0;}
  .mc-rb-recipe{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;border:2px solid #888;background:rgba(255,255,255,.25);}
  .mc-rb-grid-static{display:grid;gap:2px;}
  .mc-rb-cell{width:36px;height:36px;border:1px solid #666;background-color:rgba(18,18,18,.62);background-size:cover;background-position:center;background-repeat:no-repeat;image-rendering:pixelated;position:relative;}
  .mc-rb-cell__count{position:absolute;right:2px;bottom:0;font-size:16px;font-weight:800;color:#fff;text-shadow:1px 1px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;line-height:1;pointer-events:none;}
  .mc-rb-out{display:flex;flex-direction:column;align-items:center;gap:2px;margin-top:2px;}
  .mc-rb-outarrow{font-size:22px;font-weight:800;color:#3f3f3f;}
  .mc-rb-arrow{flex:0 0 auto;font-size:46px;font-weight:800;color:#333;cursor:pointer;user-select:none;padding:0 10px;}
  .mc-rb-none{text-align:center;font-size:20px;color:#444;padding:24px;}
  .mc-rb-smelt{display:flex;align-items:center;gap:6px;}
  .mc-rb-smelt-left{display:grid;grid-template-columns:36px 14px 36px;grid-template-rows:36px 36px;align-items:center;justify-items:center;gap:2px;}
  .mc-rb-flame{width:14px;height:18px;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.3);position:relative;overflow:hidden;}
  .mc-rb-flame i{position:absolute;inset:0;background:linear-gradient(#ffd54a,#ff6d00);}
  .mc-rb-smelt-prog{width:30px;height:10px;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.3);}
  .mc-rb-smelt-prog i{display:block;width:100%;height:100%;background:#ffd54a;}
  /* 配方书按钮（挂在每个容器左侧区域底部） */
  .mc-recipebook-btn{display:block;margin:10px auto 0;height:40px;padding:0 16px;border:1px solid;border-color:#fff #373737 #373737 #fff;background:#6b6b6b;color:#fff;font-size:20px;font-weight:800;cursor:pointer;border-radius:0;}
</style>
</head>
<body>
<div class="mc-wrap">
  <div class="mc-stage" id="stage">
    <!-- 首次进入应用的红色加载页 -->
    <div id="page-boot">
      <div class="boot-title">屎壳郎游戏</div>
      <div class="boot-bar"><div class="boot-fill" id="bootFill"></div></div>
      <button class="boot-exit" id="bootExit" aria-label="退出"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg></button>
    </div>
    <!-- 主页 -->
    <div class="page is-active" id="page-title">
      <div class="mc-title-scene">
        <div class="mc-title-bg"></div>
      </div>
      <div class="mc-logo-wrap">
        <div class="mc-logo-main">
          <div class="mc-logo">杨桃挖矿</div>
          <div class="mc-tagline">For iWuji!</div>
        </div>
        <div class="mc-logo-sub">iWuji Edition</div>
      </div>
      <div class="title-btns">
        <button class="mc-btn-mc" id="btnStart">单人游戏</button>
        <button class="mc-btn-mc" id="btnQuit">退出游戏</button>
      </div>
    </div>

    <!-- 世界列表 -->
    <div class="page" id="page-worlds">
      <div class="wl-wrap">
        <div class="wl-side">
          <div class="wl-hint">选择一个世界</div>
          <button class="mc-btn-mc" id="wlBack">返回</button>
          <button class="mc-btn-mc" id="wlEnter">进入世界</button>
          <button class="mc-btn-mc" id="wlEdit">编辑世界</button>
          <button class="mc-btn-mc" id="wlCreate">创建新的世界</button>
        </div>
        <div class="wl-list" id="wlList"></div>
      </div>
    </div>
    <!-- 编辑世界 -->
    <div class="page" id="page-edit">
      <div class="edit-name" id="editName">世界</div>
      <div class="edit-btns">
        <button class="mc-btn-mc" id="edBack">返回</button>
        <button class="mc-btn-mc" id="edRename">重命名</button>
        <button class="mc-btn-mc" id="edDelete">删除</button>
      </div>
    </div>
    <!-- 选项 -->
    <div class="page" id="page-options">
      <button class="mc-btn-mc opt-back" id="optBack" type="button">返回</button>
      <div class="opt-title">选项</div>
      <div class="opt-btns">
        <button class="mc-btn-mc" id="optMode" type="button">游戏模式: 生存</button>
        <button class="mc-btn-mc" id="optClarity" type="button">清晰度: 0.75</button>
      </div>
    </div>
    <!-- 加载 -->
    <div class="page" id="page-loading">
      <div class="load-title" id="loadTitle">加载中...</div>
      <div class="load-bar"><div class="load-fill" id="loadFill"></div></div>
    </div>
    <!-- 加载失败 -->
    <div class="page" id="page-fail">
      <div class="fail-title">加载失败</div>
      <div class="fail-box"><textarea class="fail-text" id="failText" readonly spellcheck="false"></textarea></div>
      <div class="fail-btns">
        <button class="mc-btn-mc" id="failCopy" type="button">一键复制</button>
        <button class="mc-btn-mc" id="failBack" type="button">回到标题屏幕</button>
      </div>
    </div>
    <!-- 游戏层（还原原版 UI） -->
    <div id="game-layer">
      <div id="game-red-mask">
        <div class="load-title" id="gameRedTitle">加载中...</div>
        <div class="load-bar"><div class="load-fill" id="gameRedFill"></div></div>
      </div>
      <canvas class="mc-canvas" id="mcCanvas"></canvas>
      <button class="mc-hudbtn mc-menu-btn" id="mcMenuBtn" type="button" aria-label="菜单">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/></svg>
      </button>
      <button class="mc-hudbtn mc-map-btn" id="mcMapBtn" type="button" aria-label="世界地图">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.6"/></svg>
      </button>
      <div class="mc-hearts" id="mcHearts"></div>
      <div class="mc-fps" id="mcFps">-- FPS</div>
      <div class="mc-joy" id="mcJoy"><div class="mc-joy__knob" id="mcKnob"></div></div>
      <button class="mc-btn mc-btn--jump" id="mcJump" type="button">跳</button>
      <div class="mc-item-name" id="mcItemName">草方块</div>
      <div class="mc-hotbar">
        <div class="mc-hb-track" id="mcHBTrack"></div>
        <button class="mc-hb-bag" id="mcHBBag" type="button" aria-label="物品栏">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>
        </button>
      </div>
      <div class="mc-inventory" id="mcInventory" hidden>
        <div class="mc-inventory__backdrop" id="mcInvBackdrop"></div>
        <div class="mc-inventory__panel" id="mcInvPanel"></div>
      </div>
      <!-- 配方书：叠在背包之上的第二层遮罩 -->
      <div class="mc-recipebook" id="mcRecipeBook" hidden>
        <div class="mc-recipebook__panel" id="mcRecipeBookPanel"></div>
      </div>
      <!-- 游戏内菜单（MC Java Edition 风格） -->
      <div id="game-menu">
        <div class="gm-title">游戏菜单</div>
        <div class="gm-btns">
          <button class="mc-btn-mc" id="gmResume" type="button">回到游戏</button>
          <button class="mc-btn-mc" id="gmOptions" type="button">选项...</button>
          <button class="mc-btn-mc" id="gmExit" type="button">保存并回到标题屏幕</button>
        </div>
      </div>
      <!-- 死亡界面 -->
      <div id="death-screen">
        <div class="death-title">你死了！</div>
        <div class="death-cause" id="deathCause">你死了</div>
        <div class="death-btns">
          <button class="mc-btn-mc" id="deathRespawn" type="button">重生</button>
          <button class="mc-btn-mc" id="deathTitle" type="button">标题画面</button>
        </div>
      </div>
      <!-- 世界地图（最高点方块单像素地图） -->
      <div id="world-map">
        <div class="wm-head">
          <div class="wm-title">世界地图</div>
          <div class="wm-sub">长按传送</div>
          <button class="wm-locate" id="wmLocate" type="button" aria-label="回到我的位置"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3"/></svg></button>
          <button class="wm-close" id="wmClose" type="button" aria-label="关闭地图"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M18 6L6 18"/><path d="M6 6l12 12"/></svg></button>
        </div>
        <div class="wm-viewport" id="wmViewport">
          <canvas class="wm-canvas" id="wmCanvas"></canvas>
          <div class="wm-marker" id="wmMarker"></div>
          <div class="wm-hint" id="wmHint">已传送</div>
        </div>
      </div>
    </div>
  </div>
</div>
<script id="mcRecipeData" type="application/json">{"crafting":[{"size":2,"in":{"-1003":1},"out":[-1009,4],"pattern":[-1003,0,0,0]},{"size":2,"in":{"-1009":2},"out":[2505,4],"pattern":[-1009,0,-1009,0]},{"size":2,"in":{"-1009":4},"out":[-1019,1],"pattern":[-1009,-1009,-1009,-1009]},{"size":2,"in":{"-1002":4},"out":[-1008,4],"pattern":[-1002,-1002,-1002,-1002]},{"size":2,"in":{"-1003":1,"-1002":2},"out":[-1007,1],"pattern":[-1002,-1003,-1002,0]},{"size":2,"in":{"-1004":4},"out":[-1001,4],"pattern":[-1004,-1004,-1004,-1004]},{"size":3,"in":{"-1002":8},"out":[-1018,1],"pattern":[-1002,-1002,-1002,-1002,0,-1002,-1002,-1002,-1002]},{"size":3,"in":{"-1009":8},"out":[-1017,1],"pattern":[-1009,-1009,-1009,-1009,0,-1009,-1009,-1009,-1009]},{"size":3,"in":{"2504":9},"out":[-1021,1],"pattern":[2504,2504,2504,2504,2504,2504,2504,2504,2504]},{"size":3,"in":{"2503":9},"out":[-1022,1],"pattern":[2503,2503,2503,2503,2503,2503,2503,2503,2503]},{"size":3,"in":{"2501":9},"out":[-1023,1],"pattern":[2501,2501,2501,2501,2501,2501,2501,2501,2501]},{"size":3,"in":{"2502":9},"out":[-1024,1],"pattern":[2502,2502,2502,2502,2502,2502,2502,2502,2502]},{"size":3,"in":{"2508":9},"out":[-1026,1],"pattern":[2508,2508,2508,2508,2508,2508,2508,2508,2508]},{"size":1,"in":{"-1021":1},"out":[2504,9],"pattern":[-1021]},{"size":1,"in":{"-1022":1},"out":[2503,9],"pattern":[-1022]},{"size":1,"in":{"-1023":1},"out":[2501,9],"pattern":[-1023]},{"size":1,"in":{"-1024":1},"out":[2502,9],"pattern":[-1024]},{"size":1,"in":{"-1026":1},"out":[2508,9],"pattern":[-1026]},{"size":1,"in":{"2501":1},"out":[2506,9],"pattern":[2501]},{"size":1,"in":{"2503":1},"out":[2507,9],"pattern":[2503]},{"size":1,"in":{"2508":1},"out":[2509,9],"pattern":[2508]},{"size":3,"in":{"2506":9},"out":[2501,1],"pattern":[2506,2506,2506,2506,2506,2506,2506,2506,2506]},{"size":3,"in":{"2507":9},"out":[2503,1],"pattern":[2507,2507,2507,2507,2507,2507,2507,2507,2507]},{"size":3,"in":{"2509":9},"out":[2508,1],"pattern":[2509,2509,2509,2509,2509,2509,2509,2509,2509]},{"size":3,"in":{"2505":2,"-1009":3},"out":[3010,1],"pattern":[-1009,-1009,-1009,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"-1002":3},"out":[3011,1],"pattern":[-1002,-1002,-1002,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"2508":3},"out":[3012,1],"pattern":[2508,2508,2508,0,2505,0,0,2505,0]},{"size":3,"in":{"2501":3,"2505":2},"out":[3013,1],"pattern":[2501,2501,2501,0,2505,0,0,2505,0]},{"size":3,"in":{"2503":3,"2505":2},"out":[3014,1],"pattern":[2503,2503,2503,0,2505,0,0,2505,0]},{"size":3,"in":{"2504":3,"2505":2},"out":[3015,1],"pattern":[2504,2504,2504,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"-1009":3},"out":[3016,1],"pattern":[-1009,-1009,0,-1009,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"-1002":3},"out":[3017,1],"pattern":[-1002,-1002,0,-1002,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"2508":3},"out":[3018,1],"pattern":[2508,2508,0,2508,2505,0,0,2505,0]},{"size":3,"in":{"2501":3,"2505":2},"out":[3019,1],"pattern":[2501,2501,0,2501,2505,0,0,2505,0]},{"size":3,"in":{"2503":3,"2505":2},"out":[3020,1],"pattern":[2503,2503,0,2503,2505,0,0,2505,0]},{"size":3,"in":{"2504":3,"2505":2},"out":[3021,1],"pattern":[2504,2504,0,2504,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"-1009":1},"out":[3022,1],"pattern":[0,-1009,0,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"-1002":1},"out":[3023,1],"pattern":[0,-1002,0,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"2508":1},"out":[3024,1],"pattern":[0,2508,0,0,2505,0,0,2505,0]},{"size":3,"in":{"2501":1,"2505":2},"out":[3025,1],"pattern":[0,2501,0,0,2505,0,0,2505,0]},{"size":3,"in":{"2503":1,"2505":2},"out":[3026,1],"pattern":[0,2503,0,0,2505,0,0,2505,0]},{"size":3,"in":{"2504":1,"2505":2},"out":[3027,1],"pattern":[0,2504,0,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":1,"-1009":2},"out":[3028,1],"pattern":[0,-1009,0,0,-1009,0,0,2505,0]},{"size":3,"in":{"2505":1,"-1002":2},"out":[3029,1],"pattern":[0,-1002,0,0,-1002,0,0,2505,0]},{"size":3,"in":{"2505":1,"2508":2},"out":[3030,1],"pattern":[0,2508,0,0,2508,0,0,2505,0]},{"size":3,"in":{"2501":2,"2505":1},"out":[3031,1],"pattern":[0,2501,0,0,2501,0,0,2505,0]},{"size":3,"in":{"2503":2,"2505":1},"out":[3032,1],"pattern":[0,2503,0,0,2503,0,0,2505,0]},{"size":3,"in":{"2504":2,"2505":1},"out":[3033,1],"pattern":[0,2504,0,0,2504,0,0,2505,0]},{"size":3,"in":{"2505":2,"-1009":2},"out":[3034,1],"pattern":[0,-1009,-1009,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"-1002":2},"out":[3035,1],"pattern":[0,-1002,-1002,0,2505,0,0,2505,0]},{"size":3,"in":{"2505":2,"2508":2},"out":[3036,1],"pattern":[0,2508,2508,0,2505,0,0,2505,0]},{"size":3,"in":{"2501":2,"2505":2},"out":[3037,1],"pattern":[0,2501,2501,0,2505,0,0,2505,0]},{"size":3,"in":{"2503":2,"2505":2},"out":[3038,1],"pattern":[0,2503,2503,0,2505,0,0,2505,0]},{"size":3,"in":{"2504":2,"2505":2},"out":[3039,1],"pattern":[0,2504,2504,0,2505,0,0,2505,0]},{"size":3,"in":{"2501":2},"out":[3000,1],"pattern":[0,2501,0,2501,0,2501,0,0,0]},{"size":2,"in":{"2500":1,"2505":1},"out":[-1027,4],"pattern":[2500,0,2505,0]}],"smelting":{"-1013":2501,"-1015":2503,"-1014":2502,"-1016":2504,"-1025":2508,"-1005":-1006},"fuels":{"2500":8,"2505":2,"-1003":4,"-1009":3}}</script>
<script type="module">
'use strict';
document.addEventListener('contextmenu',e=>{e.preventDefault();return false;},{passive:false});
document.addEventListener('selectstart',e=>e.preventDefault());
document.addEventListener('dragstart',e=>e.preventDefault());
const BUNDLE='com.yangtao.mining';
const ATLAS_DATA_URL="data:image/png;base64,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";
const CHUNK=16,CHUNKS=17,SIZE=CHUNK*CHUNKS,Y_MIN=-16,Y_MAX=39,Y_MIN_SAVE=-16,HEIGHT=56,BEDROCK_LAYERS=2,CENTER=SIZE/2,LOAD_RADIUS=2.5;
const BLOCK_IDS={GRASS:-1000,DIRT:-1001,STONE:-1002,WOOD:-1003,LEAVES:-1004,SAND:-1005,GLASS:-1006,BRICK:-1007,STONE_BRICK:-1008,PLANK:-1009,SNOW:-1010,ZHUZIGALLERY:-1011,
  COAL_ORE:-1012,IRON_ORE:-1013,EMERALD_ORE:-1014,GOLD_ORE:-1015,DIAMOND_ORE:-1016,CHEST:-1017,FURNACE:-1018,CRAFTING_TABLE:-1019,BEDROCK:-1020,
  DIAMOND_BLOCK:-1021,GOLD_BLOCK:-1022,IRON_BLOCK:-1023,EMERALD_BLOCK:-1024,COPPER_ORE:-1025,COPPER_BLOCK:-1026,TORCH:-1027};
const ITEM_IDS={COAL:2500,IRON_INGOT:2501,EMERALD:2502,GOLD_INGOT:2503,DIAMOND:2504,STICK:2505,IRON_NUGGET:2506,GOLD_NUGGET:2507,COPPER_INGOT:2508,COPPER_NUGGET:2509};
const BLOCK_HARDNESS={[-1000]:0.6,[-1001]:0.5,[-1002]:1.5,[-1003]:2.0,[-1004]:0.2,[-1005]:0.5,[-1006]:0.3,[-1007]:2.0,[-1008]:2.0,[-1009]:2.0,[-1010]:0.2,[-1011]:1.0,[-1012]:3.0,[-1013]:3.0,[-1014]:3.5,[-1015]:3.0,[-1016]:4.0,[-1017]:2.5,[-1018]:3.5,[-1019]:2.5,[-1020]:999,[-1021]:3.0,[-1022]:3.0,[-1023]:3.0,[-1024]:3.0,[-1025]:3.0,[-1026]:3.0,[-1027]:0.1};
const BLOCK_DEF={
 [-1000]:{id:-1000,tile:1,name:'草方块',max:64,drop:-1001,hardness:0.6},
 [-1001]:{id:-1001,tile:2,name:'泥土',max:64,drop:-1001},
 [-1002]:{id:-1002,tile:3,name:'石头',max:64,drop:-1002},
 [-1003]:{id:-1003,tile:4,name:'原木',max:64,drop:-1003},
 [-1004]:{id:-1004,tile:5,name:'树叶',max:64,drop:-1004},
 [-1005]:{id:-1005,tile:6,name:'沙子',max:64,drop:-1005},
 [-1006]:{id:-1006,tile:7,name:'玻璃',max:64,drop:-1006},
 [-1007]:{id:-1007,tile:8,name:'砖块',max:64,drop:-1007},
 [-1008]:{id:-1008,tile:9,name:'石砖',max:64,drop:-1008},
 [-1009]:{id:-1009,tile:10,name:'木板',max:64,drop:-1009},
 [-1010]:{id:-1010,tile:11,name:'雪',max:64,drop:-1010},
 [-1011]:{id:-1011,tile:12,name:'应用市场',max:64,drop:-1011},
 [-1012]:{id:-1012,tile:13,name:'煤矿石',max:64,drop:2500},
 [-1013]:{id:-1013,tile:14,name:'铁矿石',max:64,drop:-1013},
 [-1014]:{id:-1014,tile:15,name:'绿宝石矿石',max:64,drop:2502},
 [-1015]:{id:-1015,tile:16,name:'金矿石',max:64,drop:-1015},
 [-1016]:{id:-1016,tile:17,name:'钻石矿石',max:64,drop:-1016},
 [-1017]:{id:-1017,tile:18,name:'箱子',max:64,drop:-1017},
 [-1018]:{id:-1018,tile:19,name:'熔炉',max:64,drop:-1018},
 [-1019]:{id:-1019,tile:20,name:'工作台',max:64,drop:-1019,hardness:2.5},
 [-1020]:{id:-1020,tile:27,name:'基岩',max:64,drop:-1020,hardness:999},
 [-1021]:{id:-1021,tile:30,name:'钻石块',max:64,drop:-1021},
 [-1022]:{id:-1022,tile:31,name:'金块',max:64,drop:-1022},
 [-1023]:{id:-1023,tile:32,name:'铁块',max:64,drop:-1023},
 [-1024]:{id:-1024,tile:33,name:'绿宝石块',max:64,drop:-1024},
 [-1025]:{id:-1025,tile:42,name:'铜矿石',max:64,drop:2508},
 [-1026]:{id:-1026,tile:41,name:'铜块',max:64,drop:-1026},
 [-1027]:{id:-1027,tile:77,name:'火把',max:64,drop:-1027,light:15},
};
const BLOCK_MINING={
  [-1000]:{hardness:0.6,correctTool:'shovel'},
  [-1001]:{hardness:0.5,correctTool:'shovel'},
  [-1002]:{hardness:1.5,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:0},
  [-1003]:{hardness:2,correctTool:'axe'},
  [-1004]:{hardness:0.2,correctTool:'hoe',dropSelf:false},
  [-1005]:{hardness:0.5,correctTool:'shovel'},
  [-1006]:{hardness:0.3,correctTool:null,dropSelf:false},
  [-1007]:{hardness:2,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:0},
  [-1008]:{hardness:2,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:0},
  [-1009]:{hardness:2,correctTool:'axe'},
  [-1010]:{hardness:0.2,correctTool:'shovel'},
  [-1012]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:0},
  [-1013]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:1},
  [-1014]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1015]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1016]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1017]:{hardness:2.5,correctTool:'axe'},
  [-1018]:{hardness:3.5,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:0},
  [-1019]:{hardness:2.5,correctTool:'axe'},
  [-1020]:{hardness:999,correctTool:null},
  [-1021]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1022]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1023]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1024]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1025]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:1},
  [-1026]:{hardness:3,correctTool:'pickaxe',requiresCorrectTool:true,minLevel:2},
  [-1027]:{hardness:0.1,correctTool:null},
};
for(const k in BLOCK_DEF){ const p=BLOCK_MINING[k]; if(p){BLOCK_DEF[k].hardness=p.hardness;BLOCK_DEF[k].requiresCorrectTool=!!p.requiresCorrectTool;BLOCK_DEF[k].minLevel=p.minLevel||0;BLOCK_DEF[k].correctTool=p.correctTool;BLOCK_DEF[k].dropSelf=p.dropSelf!==false;} else if(BLOCK_HARDNESS[k]!=null)BLOCK_DEF[k].hardness=BLOCK_HARDNESS[k]; }
/* 通用耐久组件：任何声明 durability 的物品都自动接入 */
function itemMaxDurability(id){const d=(ITEM_DEF[id]||{}).durability;return d?d.max:0;}
function itemDurValue(st){const max=itemMaxDurability(st&&st.id);if(!max)return 0;const d=st&&st.state&&st.state.dur;const v=typeof d==='number'?d:(typeof st.dur==='number'?st.dur:max);return Math.max(0,Math.min(max,v));}
function setItemDur(st,v){if(!st||!itemMaxDurability(st.id))return;const max=itemMaxDurability(st.id);const d=Math.max(0,Math.min(max,v));if(!st.state)st.state={};st.state.dur=d;delete st.dur;st.state.damage=Math.max(0,Math.round(max-d));}
function itemDurabilityCost(id,action){const d=(ITEM_DEF[id]||{}).durability;if(!d)return 0;const c=ITEM_DEF[id].durabilityCost||{};return c[action]!=null?c[action]:1;}
function consumeDurability(stack,action){
  if(!stack||!itemMaxDurability(stack.id))return false;
  const cost=itemDurabilityCost(stack.id,action);if(cost<=0)return false;
  const nd=itemDurValue(stack)-cost;setItemDur(stack,nd);
  return nd<=0;
}
function toolForStack(stack){return stack?TOOL_DEF[stack.id]:null;}
const ITEM_DEF={
 [2500]:{id:2500,tile:38,name:'煤炭',max:64},
 [2501]:{id:2501,tile:35,name:'铁锭',max:64},
 [2502]:{id:2502,tile:34,name:'绿宝石',max:64},
 [2503]:{id:2503,tile:36,name:'金锭',max:64},
 [2504]:{id:2504,tile:37,name:'钻石',max:64},
 [2505]:{id:2505,tile:26,name:'木棍',max:64},
 [2506]:{id:2506,tile:39,name:'铁粒',max:64},
 [2507]:{id:2507,tile:40,name:'金粒',max:64},
 [2508]:{id:2508,tile:43,name:'铜锭',max:64},
 [2509]:{id:2509,tile:44,name:'铜粒',max:64},
};
/* ===== 工具与通用耐久组件 ===== */
const TOOL_MATERIALS={
  wood:{name:'木',dur:59,speed:2,level:0,mat:-1009},
  stone:{name:'石',dur:131,speed:4,level:1,mat:-1002},
  copper:{name:'铜',dur:190,speed:5,level:1,mat:2508},
  iron:{name:'铁',dur:250,speed:6,level:2,mat:2501},
  gold:{name:'金',dur:32,speed:12,level:1,mat:2503},
  diamond:{name:'钻石',dur:1561,speed:8,level:3,mat:2504},
};
const TOOL_TYPES={pickaxe:'镐',axe:'斧',shovel:'铲',sword:'剑',hoe:'锄'};
const TOOL_DEF={};
const MAT_KEYS=['wood','stone','copper','iron','gold','diamond'];
const TYPE_KEYS=['pickaxe','axe','shovel','sword','hoe'];
let _tid=3010;
for(const t of TYPE_KEYS)for(const m of MAT_KEYS){
  const id=_tid++,info=TOOL_MATERIALS[m],tile=45+TYPE_KEYS.indexOf(t)*6+MAT_KEYS.indexOf(m);
  TOOL_DEF[id]={id,tile,name:info.name+TOOL_TYPES[t],max:1,toolType:t,material:m,speed:info.speed,level:info.level,
    durability:{max:info.dur},durabilityCost:t==='sword'?{blockBreak:2,attack:1}:{blockBreak:1}};
}
/* 剪刀：独立工具，不参与镐/斧/铲等级链 */
TOOL_DEF[3000]={id:3000,tile:75,name:'剪刀',max:1,toolType:'shears',material:'iron',speed:15,level:0,
  durability:{max:238},durabilityCost:{blockBreak:1}};
const ALL_TOOLS=Object.keys(TOOL_DEF).map(Number);
const ALL_BLOCKS=[-1000,-1001,-1002,-1003,-1004,-1005,-1006,-1007,-1008,-1009,-1010,-1011,-1012,-1013,-1014,-1015,-1016,-1017,-1018,-1019,-1020,-1021,-1022,-1023,-1024,-1025,-1026,-1027];
for(const id of ALL_TOOLS)ITEM_DEF[id]=TOOL_DEF[id];
const ALL_ITEMS=[2500,2501,2502,2503,2504,2505,2506,2507,2508,2509,...ALL_TOOLS];
const BLOCK_NAMES={};for(const k in BLOCK_DEF)BLOCK_NAMES[k]=BLOCK_DEF[k].name;
const DEFAULT_HOTBAR=[];
const RECIPE_DATA=(()=>{try{const el=document.getElementById('mcRecipeData');return el?JSON.parse(el.textContent||'{}'):{};}catch(e){return {};}})();
const SMELT_RECIPES=new Map(Object.entries(RECIPE_DATA.smelting||{}).map(([k,v])=>[Number(k),Number(v)]));
const FUEL_VALUES=new Map(Object.entries(RECIPE_DATA.fuels||{}).map(([k,v])=>[Number(k),Number(v)])); /* 燃料值=可烧物品数，煤炭=8 */
const COOK_TIME=4; /* 每烧 1 个物品需要 4 秒（250ms/tick，cook += 0.25） */
const CRAFT_RECIPES=(RECIPE_DATA.crafting||[]).map(r=>({size:r.size||2,in:r.in||{},out:r.out,pattern:r.pattern||null,shape:r.shape||null}));
/* 配方书按产物 id 分组 */
const CRAFT_BY_OUT=new Map();for(const r of CRAFT_RECIPES){const k=r.out[0];if(!CRAFT_BY_OUT.has(k))CRAFT_BY_OUT.set(k,[]);CRAFT_BY_OUT.get(k).push(r);}
const SMELT_BY_OUT=new Map();for(const [k,v] of SMELT_RECIPES){if(!SMELT_BY_OUT.has(v))SMELT_BY_OUT.set(v,[]);SMELT_BY_OUT.get(v).push(k);}
const CREATIVE_CATS=[
  {name:'建筑',items:[-1007,-1008,-1006,-1009,-1017,-1018,-1019,-1020,-1021,-1022,-1023,-1024,-1026,-1027]},
  {name:'自然',items:[-1000,-1001,-1002,-1005,-1010,-1004,-1003]},
  {name:'矿石',items:[-1012,-1013,-1014,-1015,-1016,-1025]},
  {name:'材料',items:[2500,2501,2502,2503,2504,2505,2506,2507,2508,2509]},
 {name:'工具',items:ALL_TOOLS},
];
const BLOCK_PALETTE_INDEX=new Map([[-1000,1],[-1001,2],[-1002,3],[-1003,4],[-1004,5],[-1005,6],[-1006,7],[-1007,8],[-1008,9],[-1009,10],[-1010,11],[-1011,12],[-1012,13],[-1013,14],[-1014,15],[-1015,16],[-1016,17],[-1017,18],[-1018,19],[-1019,20],[-1020,21],[-1021,17],[-1022,16],[-1023,14],[-1024,15],[-1025,18],[-1026,18],[-1027,16]]);
const NONSOLID_BLOCKS=new Set([-1006,-1027]);

/* ================= 通信桥 ================= */
const inIframe = (()=>{ try{return window.parent!==window;}catch(e){return false;} })();
function post(d){ try{ window.parent.postMessage(Object.assign({bundle:BUNDLE},d),'*'); }catch(e){ console.error('postMessage 失败',e); } }
let imeReqId=0; const imeWaiters=new Map();
function requestIME(title,value){
  return new Promise(resolve=>{
    const id=++imeReqId; imeWaiters.set(id,resolve);
    if(inIframe) post({type:'mc-request-ime',reqId:id,title:title||'名称',value:value||''});
    else fallbackIME(title,value,v=>{ imeWaiters.delete(id); resolve(v); });
  });
}
function resolveWaiter(reqId,value){ const f=imeWaiters.get(reqId); if(f){ imeWaiters.delete(reqId); f(value); } }
/* 外层应用可直接调用（比 postMessage 可靠，避免时序/类型问题） */
window.__mcImeResult=(reqId,value)=>resolveWaiter(reqId,value);
window.__mcFormResult=(reqId,value)=>resolveWaiter(reqId,value);
window.addEventListener('message',e=>{
  const d=e.data; if(!d||d.bundle!==BUNDLE) return;
  if(d.type==='mc-ime-result'&&imeWaiters.has(d.reqId)){ resolveWaiter(d.reqId,typeof d.value==='object'?d.value.value:d.value); }
  if(d.type==='mc-form-result'&&imeWaiters.has(d.reqId)){ resolveWaiter(d.reqId,d.value); }
});
function requestForm(title,name,seed){
  return new Promise(resolve=>{
    const id=++imeReqId; imeWaiters.set(id,resolve);
    if(inIframe) post({type:'mc-request-form',reqId:id,title:title||'新建世界',name:name||'',seed:seed||''});
    else fallbackForm(title,name,seed,v=>{ imeWaiters.delete(id); resolve(v); });
  });
}
function escHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function fallbackForm(title,name,seed,cb){
  const wrap=document.createElement('div');
  wrap.style.cssText='position:absolute;inset:0;z-index:9999;background:rgba(0,0,0,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;';
  wrap.innerHTML='<div style="color:#fff;font-size:26px;">'+escHtml(title)+'</div><input class="mc-input" id="ffName" placeholder="世界名称" value="'+escHtml(name||'')+'"><input class="mc-input" id="ffSeed" type="number" inputmode="numeric" placeholder="种子（留空随机）" value="'+escHtml(seed||'')+'"><button class="mc-btn-mc" id="ffOk">确定</button>';
  document.getElementById('stage').appendChild(wrap);
  wrap.querySelector('#ffOk').addEventListener('click',()=>{const v={name:wrap.querySelector('#ffName').value,seed:wrap.querySelector('#ffSeed').value};wrap.remove();cb(v);});
}
function fallbackIME(title,value,cb){
  const wrap=document.createElement('div');
  wrap.style.cssText='position:absolute;inset:0;z-index:9999;background:rgba(0,0,0,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:20px;';
  wrap.innerHTML='<div style="color:#fff;font-size:30px;">'+escHtml(title)+'</div><input class="mc-input" value="'+escHtml(value||'')+'"><button class="mc-btn-mc">确定</button>';
  document.getElementById('stage').appendChild(wrap);
  const inp=wrap.querySelector('input'); inp.focus(); inp.select();
  wrap.querySelector('button').addEventListener('click',()=>{const v=inp.value;wrap.remove();cb(v);});
}

/* ================= 存储：OPFS AppData (.bin) + 元数据 ================= */
const Store=(()=>{
  const AD = window.AppData || (window.parent && window.parent.AppData) || null;
  let dir=null;
  const META='mc-worlds.json', PREFIX='mc-world-', SUFFIX='.bin';
  function storageError(msg,cause){ const e=new Error('无法存储世界：'+msg); if(cause)e.cause=cause; return e; }
  async function d(){
    if(!dir){
      if(!AD) throw storageError('AppData 不可用');
      let api; try{ api=AD.for(BUNDLE); }catch(e){ throw storageError('打开应用数据目录失败',e); }
      dir = (api && typeof api.getFilesDir==='function') ? api.getFilesDir() : api;
      if(!dir||typeof dir.read!=='function') throw storageError('AppData 返回了无效目录');
    }
    return dir;
  }
  async function readFile(name){
    const dd=await d();
    let f; try{ f=await dd.read(name); }catch(e){ throw storageError('读取 '+name+' 失败',e); }
    if(!f) return null;
    try{ return new Uint8Array(await f.arrayBuffer()); }catch(e){ throw storageError('读取 '+name+' 内容失败',e); }
  }
  async function writeFile(name,buf){
    const dd=await d();
    try{ await dd.write(name,buf); }catch(e){ throw storageError('写入 '+name+' 失败',e); }
  }
  async function removeFile(name){
    const dd=await d();
    try{ await dd.remove(name); }catch(e){ throw storageError('删除 '+name+' 失败',e); }
  }
  /* 迁移用：仅当目标文件不存在时写入，绝不覆盖玩家在杨桃挖矿里已有的进度 */
  async function hasFile(name){ return !!(await readFile(name)); }
  async function importFile(name,buf){ if(await readFile(name)) return false; await writeFile(name,buf); return true; }
  const enc=new TextEncoder(), dec=new TextDecoder();
  async function loadMeta(){
    const b=await readFile(META);
    if(!b) return [];
    let j;
    try{ j=JSON.parse(dec.decode(b)); }catch(e){ console.error('世界列表 JSON 损坏',e); throw new Error('世界列表数据损坏：'+(e&&e.message||e)); }
    if(!Array.isArray(j)) throw new Error('世界列表数据格式不正确');
    return j;
  }
  async function saveMeta(list){ await writeFile(META,enc.encode(JSON.stringify(list))); }
  function newId(){ return String(Date.now())+String(Math.floor(Math.random()*1000)).padStart(3,'0'); }
  async function createWorld(name,seed){
    const list=await loadMeta();
    const id=newId();
    list.push({id,name:name||('世界 '+(list.length+1)),seed:seed>>>0,created:Date.now(),last:Date.now()});
    await saveMeta(list);
    return id;
  }
  async function deleteWorld(id){
    const list=await loadMeta(); const w=list.find(x=>x.id===id);
    if(w) await removeFile(PREFIX+id+SUFFIX);
    await saveMeta(list.filter(x=>x.id!==id));
  }
  async function renameWorld(id,name){
    const list=await loadMeta(); const w=list.find(x=>x.id===id); if(w) w.name=name;
    await saveMeta(list);
  }
  async function touchWorld(id){
    const list=await loadMeta(); const w=list.find(x=>x.id===id); if(w) w.last=Date.now();
    await saveMeta(list);
  }
  /* .bin: magic(4) seed(4) x/y/z/yaw/pitch(5*4) count(4) [key(4) id(2)]* [MAPMAGIC(4) map(SIZE*SIZE)]? [EXTMAGIC(4) extLen(4) extJSON]? */
  const WORLD_MAGIC=0x4d435752; /* 'MCWR' 新格式 */
  const OLD_MAGIC=0x4d43574c;   /* 旧格式（带 ver 字段），仅用于兼容读取 */
  const MAP_MAGIC=0x4d415030; /* 'MAP0' 追加段标记，旧存档没有此段则视为未探索 */
  const EXT_MAGIC=0x45585431; /* 'EXT1' 追加段标记：背包/容器/设置 JSON */
  function encodeWorld(seed,edits,player,mapBytes,extra){
    const n=edits.size; const hasMap=mapBytes&&mapBytes.length===SIZE*SIZE;
    const extStr=extra?JSON.stringify(extra):null; const extBytes=extStr?new TextEncoder().encode(extStr):null;
    const buf=new ArrayBuffer(32+n*6+(hasMap?4+mapBytes.length:0)+(extBytes?8+extBytes.length:0)); const v=new DataView(buf); let o=0;
    v.setUint32(o,WORLD_MAGIC);o+=4; v.setUint32(o,seed>>>0);o+=4;
    v.setFloat32(o,player.x);o+=4; v.setFloat32(o,player.y);o+=4; v.setFloat32(o,player.z);o+=4;
    v.setFloat32(o,player.yaw);o+=4; v.setFloat32(o,player.pitch);o+=4;
    v.setUint32(o,n);o+=4;
    edits.forEach((id,k)=>{ v.setUint32(o,k>>>0);o+=4; v.setInt16(o,id);o+=2; });
    if(hasMap){ v.setUint32(o,MAP_MAGIC);o+=4; new Uint8Array(buf,o,mapBytes.length).set(mapBytes);o+=mapBytes.length; }
    if(extBytes){ v.setUint32(o,EXT_MAGIC);o+=4; v.setUint32(o,extBytes.length);o+=4; new Uint8Array(buf,o,extBytes.length).set(extBytes); }
    return new Uint8Array(buf);
  }
  function decodeWorld(buf){
    if(!buf||buf.byteLength<32) throw new Error('存档文件过小或为空（'+((buf&&buf.byteLength)||0)+' 字节，至少需要 32 字节）');
    const v=new DataView(buf.buffer,buf.byteOffset,buf.byteLength); let o=0;
    const magic=v.getUint32(o);o+=4;
    if(magic===OLD_MAGIC){ if(o+4>buf.byteLength) throw new Error('旧格式存档缺失版本字段'); o+=4; }
    else if(magic!==WORLD_MAGIC) throw new Error('存档文件头标识不正确（magic=0x'+magic.toString(16)+'），不是有效的世界存档');
    if(o+4>buf.byteLength) throw new Error('存档缺失种子字段');
    const seed=v.getUint32(o);o+=4;
    if(o+20>buf.byteLength) throw new Error('存档缺失玩家位置/视角数据');
    const player={x:v.getFloat32(o),y:v.getFloat32(o+4),z:v.getFloat32(o+8),yaw:v.getFloat32(o+12),pitch:v.getFloat32(o+16)};o+=20;
    if(o+4>buf.byteLength) throw new Error('存档缺失方块编辑数量字段');
    const n=v.getUint32(o);o+=4;
    const edits=new Map();let mapBytes=null,extra=null;
    /* 先尝试新格式（2字节 id + 尾部追加段）；失败则回退旧格式（1字节 id，无追加段） */
    function tryDecodeNew(){
      if(n>buf.byteLength/6) return false;
      let p=o;const em=new Map();
      for(let i=0;i<n;i++){
        if(p+6>buf.byteLength) return false;
        const k=v.getUint32(p);p+=4; const id=v.getInt16(p);p+=2; em.set(k,id);
      }
      let mb=null,ex=null;
      if(p+4<=buf.byteLength&&v.getUint32(p)===MAP_MAGIC){
        if(p+4+SIZE*SIZE>buf.byteLength) throw new Error('存档地图数据被截断（需要 '+(SIZE*SIZE)+' 字节）');
        mb=new Uint8Array(buf.buffer,buf.byteOffset+p+4,SIZE*SIZE);p+=4+SIZE*SIZE;
      }
      if(p+8<=buf.byteLength&&v.getUint32(p)===EXT_MAGIC){
        const len=v.getUint32(p+4);p+=8;
        if(p+len>buf.byteLength) throw new Error('存档扩展数据被截断');
        try{ ex=JSON.parse(new TextDecoder().decode(new Uint8Array(buf.buffer,buf.byteOffset+p,len))); }catch(e){ console.error('存档扩展数据 JSON 损坏',e); throw new Error('存档扩展数据损坏：'+(e&&e.message||e)); }
        p+=len;
      }
      if(p!==buf.byteLength) return false;
      edits.clear();em.forEach((v2,k)=>edits.set(k,v2));mapBytes=mb;extra=ex;
      return true;
    }
    if(!tryDecodeNew()){
      if(n>buf.byteLength/5) throw new Error('存档方块编辑数量异常（'+n+' 项）');
      let p=o;edits.clear();
      for(let i=0;i<n;i++){
        if(p+5>buf.byteLength) throw new Error('存档方块编辑数据被截断（第 '+(i+1)+'/'+n+' 项）');
        const k=v.getUint32(p);p+=4; const id=v.getUint8(p);p+=1; edits.set(k,id);
      }
      if(p+4<=buf.byteLength&&v.getUint32(p)===MAP_MAGIC){
        if(p+4+SIZE*SIZE>buf.byteLength) throw new Error('存档地图数据被截断（需要 '+(SIZE*SIZE)+' 字节）');
        mapBytes=new Uint8Array(buf.buffer,buf.byteOffset+p+4,SIZE*SIZE);p+=4+SIZE*SIZE;
      }
      mapBytes=mapBytes||null;
      /* 旧存档方块 id 迁移：1..12 -> -1000..-1011；0 保持空气 */
      const conv=new Map();
      edits.forEach((id,k)=>{ if(id>0&&id<=12) conv.set(k,-1000+(id-1)); });
      conv.forEach((id,k)=>edits.set(k,id));
    }
    return {seed,player,edits,mapBytes,extra};
  }
  async function loadWorld(id){
    const b=await readFile(PREFIX+id+SUFFIX); return b?decodeWorld(b):null;
  }
  async function saveWorld(id,seed,edits,player,mapBytes,extra){
    try{ await writeFile(PREFIX+id+SUFFIX,encodeWorld(seed,edits,player,mapBytes,extra)); await touchWorld(id); }
    catch(e){ console.error('保存世界失败',e); throw e; }
  }
  return {loadMeta,createWorld,deleteWorld,renameWorld,loadWorld,saveWorld,hasFile,importFile};
})();

/* ================= 自有路由 ================= */
const pages={title:document.getElementById('page-title'),worlds:document.getElementById('page-worlds'),edit:document.getElementById('page-edit'),options:document.getElementById('page-options'),loading:document.getElementById('page-loading'),fail:document.getElementById('page-fail')};
let route='title';
const gameLayer=document.getElementById('game-layer');
/* DOM 按需构建：首次加载时从静态 HTML 捕获各页面/游戏层模板，之后按需销毁重建 */
const PAGE_HTML={}; for(const k in pages) PAGE_HTML[k]=pages[k].innerHTML;
const GAME_LAYER_HTML=gameLayer.innerHTML;
function bindTitle(){
  const q=id=>document.getElementById(id);
  const bq=q('btnQuit'); if(bq) bq.addEventListener('click',()=>post({type:'mc-exit'}));
  const bs=q('btnStart'); if(bs) bs.addEventListener('click',async()=>{ await refreshWorlds(); go('worlds'); });
}
function bindWorlds(){
  const q=id=>document.getElementById(id);
  const b=q('wlBack'); if(b) b.addEventListener('click',()=>go('title'));
  const en=q('wlEnter'); if(en) en.addEventListener('click',async()=>{
    const w=selected(); if(!w) return;
    go('loading'); setLoading('加入世界中...',15); await sleep(350);
    setLoading('加载地形中...',55); await sleep(250);
    await enterWorld(w);
  });
  const ed=q('wlEdit'); if(ed) ed.addEventListener('click',async()=>{
    const w=selected(); if(!w) return; editId=w.id;
    go('edit'); const en2=document.getElementById('editName'); if(en2) en2.textContent=w.name;
  });
  const cr=q('wlCreate'); if(cr) cr.addEventListener('click',async()=>{ await openCreateDialog(async(name,seed)=>{
    if(name==null) { go('worlds'); return; }
    go('loading'); setLoading('创建世界中...',60);
    try{ const id=await Store.createWorld(name,seed); await refreshWorlds(); selId=id; }
    catch(e){ console.error('创建世界失败',e); showLoadError('无法存储世界：'+(e&&(e.message||e)||'未知错误')); return; }
    await sleep(300); go('worlds');
  });});
}
function bindEdit(){
  const q=id=>document.getElementById(id);
  const b=q('edBack'); if(b) b.addEventListener('click',()=>go('worlds'));
  const r=q('edRename'); if(r) r.addEventListener('click',async()=>{
    const w=worlds.find(x=>x.id===editId); if(!w) return;
    const name=await requestIME('重命名世界',w.name);
    if(name!=null&&String(name).trim()){
      try{ await Store.renameWorld(editId,String(name).trim()); await refreshWorlds(); const n=document.getElementById('editName'); if(n) n.textContent=String(name).trim(); }
      catch(e){ console.error('重命名失败',e); showLoadError('无法存储世界：'+(e&&(e.message||e)||'未知错误')); }
    }
  });
  const d=q('edDelete'); if(d) d.addEventListener('click',async()=>{
    if(!editId) return;
    try{ await Store.deleteWorld(editId); editId=null; selId=null; await refreshWorlds(); go('worlds'); }
    catch(e){ console.error('删除失败',e); showLoadError('无法存储世界：'+(e&&(e.message||e)||'未知错误')); }
  });
}
function bindOptions(){
  const q=id=>document.getElementById(id);
  const b=q('optBack'); if(b) b.addEventListener('pointerup',e=>{e.preventDefault(); if(optionsFromGame){ closeOptionsPage(); } else { go('title'); } });
  const m=q('optMode'); if(m) m.addEventListener('pointerup',e=>{e.preventDefault();
    if(!game||!game.toggleMode)return; const mode=game.toggleMode();
    m.textContent='游戏模式: '+(mode==='creative'?'创造':'生存');
    const inv=document.getElementById('mcInventory'); if(inv)inv.hidden=true;
  });
  const c=q('optClarity'); if(c) c.addEventListener('pointerup',e=>{e.preventDefault();
    if(!game||!game.toggleClarity)return; const v=game.toggleClarity(); c.textContent='清晰度: '+v;
  });
}
function bindFail(){
  const q=id=>document.getElementById(id);
  const cp=q('failCopy'); if(cp) cp.addEventListener('click',async()=>{
    const t=q('failText'),txt=t?t.value:''; let ok=false;
    try{ if(navigator.clipboard&&navigator.clipboard.writeText){ await navigator.clipboard.writeText(txt); ok=true; } }catch(e){ console.warn('clipboard 写入失败',e); }
    if(!ok){ try{ if(t){ t.focus(); t.select(); ok=document.execCommand('copy'); } }catch(e){ console.warn('execCommand 复制失败',e); } }
    cp.textContent=ok?'已复制':'复制失败，请手动选择';
    clearTimeout(cp._t); cp._t=setTimeout(()=>{ cp.textContent='一键复制'; },1500);
  });
  const bk=q('failBack'); if(bk) bk.addEventListener('click',()=>go('title'));
}
function showLoadError(msg){
  go('fail');
  const t=document.getElementById('failText');
  if(t) t.value=String(msg||'未知错误');
}
function buildPage(name){
  const el=pages[name]; if(!el) return;
  if(!el.childElementCount){
    el.innerHTML=PAGE_HTML[name];
    if(name==='title') bindTitle();
    else if(name==='worlds'){ bindWorlds(); renderWorlds(); }
    else if(name==='edit') bindEdit();
    else if(name==='options'){ bindOptions(); if(game){ const m=document.getElementById('optMode'); if(m)m.textContent='游戏模式: '+(game.getMode&&game.getMode()==='creative'?'创造':'生存'); const c=document.getElementById('optClarity'); if(c)c.textContent='清晰度: '+((game.getClarity&&game.getClarity())||1); } }
    else if(name==='fail') bindFail();
  }
}
function destroyPage(name){ const el=pages[name]; if(el) el.innerHTML=''; }
function destroyGameDOM(){ try{ gameLayer.innerHTML=''; }catch(e){ console.error('销毁游戏 DOM 失败',e); } }
function bindExit(){
  const menu=document.getElementById('game-menu'), map=document.getElementById('world-map');
  if(menu) menu.classList.remove('is-active');
  if(map) map.classList.remove('is-active');
  const tap=(el,fn)=>{ if(!el)return; el.addEventListener('pointerup',e=>{e.preventDefault();fn();}); };
  tap(document.getElementById('mcMenuBtn'),openGameMenu);
  tap(document.getElementById('mcMapBtn'),openWorldMap);
  tap(document.getElementById('gmResume'),closeGameMenu);
  tap(document.getElementById('gmOptions'),openOptionsPage);
  tap(document.getElementById('gmExit'),()=>{closeGameMenu();exitWorld();});
  const wc=document.getElementById('wmClose'); if(wc) wc.addEventListener('pointerup',e=>{e.preventDefault();closeWorldMap();});
  const wl=document.getElementById('wmLocate'); if(wl) wl.addEventListener('pointerup',e=>{e.preventDefault();centerOnPlayer();});
  const dr=document.getElementById('deathRespawn'); if(dr) dr.addEventListener('pointerup',e=>{e.preventDefault();if(game&&game.respawn)game.respawn();});
  const dt=document.getElementById('deathTitle'); if(dt) dt.addEventListener('pointerup',e=>{e.preventDefault();exitWorld();});
}
let optionsFromGame=false;
function openOptionsPage(){
  const menu=document.getElementById('game-menu'); if(menu) menu.classList.remove('is-active');
  if(game&&game.setPaused) game.setPaused(true);
  optionsFromGame=true;
  route='options';
  for(const k in pages){ if(k==='options'){ buildPage(k); pages[k].classList.add('is-active'); } else { pages[k].classList.remove('is-active'); } }
  gameLayer.classList.remove('is-active');
}
function closeOptionsPage(){
  const wasFromGame=optionsFromGame;
  optionsFromGame=false;
  const op=document.getElementById('page-options'); if(op)op.classList.remove('is-active');
  if(wasFromGame){
    /* 从游戏内进入的选项页，返回时先回到游戏菜单 */
    route='game';
    gameLayer.classList.add('is-active');
    openGameMenu();
  }else{
    route='title';
    go('title');
  }
}
function openGameMenu(){
  if(game&&game.closeUI) game.closeUI();
  if(mapIsOpen()) closeWorldMap();
  if(game&&game.setPaused) game.setPaused(true);
  const menu=document.getElementById('game-menu'); if(menu) menu.classList.add('is-active');
}
function closeGameMenu(){
  const menu=document.getElementById('game-menu'); if(menu) menu.classList.remove('is-active');
  if(game&&game.setPaused) game.setPaused(false);
}
function mapIsOpen(){ const m=document.getElementById('world-map'); return !!(m&&m.classList.contains('is-active')); }
function openWorldMap(){
  if(game&&game.setPaused) game.setPaused(true);
  const map=document.getElementById('world-map'); if(!map) return;
  map.classList.add('is-active');
  renderWorldMap();
}
function closeWorldMap(){
  const map=document.getElementById('world-map'); if(map) map.classList.remove('is-active');
  const menu=document.getElementById('game-menu'); if(!(menu&&menu.classList.contains('is-active'))&&game&&game.setPaused) game.setPaused(false);
}

/* ---- 世界地图：每个方块 id 对应一个地图颜色；地图由游戏引擎按需增量绘制 ---- */
const WM_ZOOM_MIN=0.5, WM_ZOOM_MAX=12;
const wmState={canvas:null,viewport:null,marker:null,hint:null,size:0,scale:1,ox:0,oy:0,
  ptrId:null,lastX:0,lastY:0,moved:false,holdTimer:null,tx:0,tz:0,
  yaw:0, pinchDist:0, pinchScale:1, pinchAnchor:null, pinchOx:0, pinchOy:0, holdX:0, holdZ:0};
/* stage 被 rotate(90deg)（顺时针）：client 增量 -> 页面本地增量需交换并取反 */
function toLocalDelta(clientDX,clientDY){return {x:clientDY,y:-clientDX};}
function toLocalPoint(clientX,clientY){
  const r=wmState.viewport.getBoundingClientRect();
  const cx=r.left+r.width/2,cy=r.top+r.height/2;
  const dx=clientX-cx,dy=clientY-cy;
  /* 逆旋转90°CW：(dx,dy)->(dy,-dx)；本地半宽=旋转后AABB半高，本地半高=AABB半宽 */
  return {x:dy+r.height/2, y:-dx+r.width/2};
}
const WM_COLORS={0:'rgba(0,0,0,0)',1:'#5d9c4a',2:'#8a5e3c',3:'#787878',4:'#6b4f2a',5:'#3f7a33',6:'#dcd0a0',7:'#cfe8f2',8:'#9b4b3a',9:'#6f6f75',10:'#b08a4f',11:'#e8f4fc',12:'#7a5c9e',13:'#4a4a4a',14:'#b08a70',15:'#2ecc71',16:'#d8b040',17:'#50c8d8',18:'#a87840',19:'#6a6a6a',20:'#b08048',21:'#2a2a2e'};
/* 引擎新增区块时通知：若地图开着就刷新可见画布 */
window.__mcMapDirty=()=>{ if(mapIsOpen()) refreshMapView(); };
/* 把地图中心对准玩家（打开地图/点“回到我的位置”时调用） */
function centerOnPlayer(){
  if(!game||!wmState.viewport) return;
  const p=game.getPlayerPos();
  wmState.tx=Math.round(p.x);wmState.tz=Math.round(p.z);wmState.yaw=p.yaw||wmState.yaw;
  const vp=wmState.viewport,vw=vp.clientWidth||360,vh=vp.clientHeight||480,s=wmState.scale;
  wmState.ox=vw/2-wmState.tx*s;wmState.oy=vh/2-wmState.tz*s;
  applyWmTransform();
}
function renderWorldMap(){
  const c=document.getElementById('wmCanvas'), vp=document.getElementById('wmViewport');
  if(!c||!vp||!game) return;
  Object.assign(wmState,{canvas:c,viewport:vp,marker:document.getElementById('wmMarker'),hint:document.getElementById('wmHint')});
  const size=SIZE, p=game.getPlayerPos();
  wmState.size=size;wmState.tx=Math.round(p.x);wmState.tz=Math.round(p.z);wmState.yaw=p.yaw||0;
  c.width=size;c.height=size;
  const ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,size,size);
  /* 只把引擎维护的离屏地图画布整张贴过来（已加载区块才有点，未加载区块透明） */
  const src=game.getMapCanvas(); if(src) ctx.drawImage(src,0,0);
  const vw=vp.clientWidth||360, vh=vp.clientHeight||480;
  wmState.scale=Math.max(vw/size,vh/size);
  centerOnPlayer();
  bindWorldMapEvents();
}
/* 地图实时跟随：游戏里加载/改变区块时离屏画布已更新，这里只做轻量 blit */
function refreshMapView(){
  const c=wmState.canvas, src=game&&game.getMapCanvas&&game.getMapCanvas();
  if(!c||!src) return;
  const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.clearRect(0,0,wmState.size,wmState.size);ctx.drawImage(src,0,0);
}
function applyWmTransform(){
  const s=wmState.scale;
  wmState.canvas.style.width=(wmState.size*s)+'px';wmState.canvas.style.height=(wmState.size*s)+'px';
  wmState.canvas.style.transform='translate('+wmState.ox+'px,'+wmState.oy+'px)';
  wmState.marker.style.left=(wmState.ox+wmState.tx*s)+'px';wmState.marker.style.top=(wmState.oy+wmState.tz*s)+'px';
  /* 箭头默认指向屏幕上方(本地-y)，yaw 是绕 Y 轴顺时针；本地旋转角 = -yaw */
  wmState.marker.style.transform='rotate('+(-wmState.yaw*180/Math.PI)+'deg)';
}
function wmClientToBlock(clientX,clientY){
  const r=wmState.viewport.getBoundingClientRect();
  const p=toLocalPoint(clientX,clientY);
  return {x:(p.x-wmState.ox)/wmState.scale, z:(p.y-wmState.oy)/wmState.scale};
}
function bindWorldMapEvents(){
  const vp=wmState.viewport;
  if(vp._wmBound) return; vp._wmBound=true;
  const pts=new Map(); /* pointerId -> last client pos */
  const pinch=()=>{const a=[...pts.values()];return a.length>=2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0;};
  vp.addEventListener('pointerdown',e=>{
    try{vp.setPointerCapture(e.pointerId);}catch(err){ console.warn('地图 setPointerCapture 失败',err); }
    pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===1){
      wmState.ptrId=e.pointerId;wmState.lastX=e.clientX;wmState.lastY=e.clientY;wmState.moved=false;
      const b=wmClientToBlock(e.clientX,e.clientY);
      wmState.holdX=Math.max(0,Math.min(wmState.size-1,Math.floor(b.x)));
      wmState.holdZ=Math.max(0,Math.min(wmState.size-1,Math.floor(b.z)));
      clearTimeout(wmState.holdTimer);
      wmState.holdTimer=setTimeout(()=>{
        if(!wmState.moved&&pts.size===1&&pts.has(e.pointerId)&&game&&game.teleport){
          const r=game.teleport(wmState.holdX+0.5,wmState.holdZ+0.5);
          if(r){wmState.tx=Math.round(r.x);wmState.tz=Math.round(r.z);wmState.yaw=r.yaw||wmState.yaw;applyWmTransform();refreshMapView();}
          if(wmState.hint){wmState.hint.classList.add('is-visible');clearTimeout(wmState.hint._t);wmState.hint._t=setTimeout(()=>wmState.hint.classList.remove('is-visible'),1000);}
          if(navigator.vibrate)try{navigator.vibrate(30);}catch(err){ console.warn('震动失败',err); }
        }
      },550);
    }else if(pts.size===2){
      clearTimeout(wmState.holdTimer);
      const a=[...pts.values()];
      wmState.pinchAnchor=toLocalPoint((a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2);
      wmState.pinchOx=wmState.ox;wmState.pinchOy=wmState.oy;
      wmState.pinchDist=pinch();wmState.pinchScale=wmState.scale;
    }
    e.preventDefault();
  });
  vp.addEventListener('pointermove',e=>{
    if(!pts.has(e.pointerId))return;
    const prev=pts.get(e.pointerId);
    if(pts.size===1){
      const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
      const d=toLocalDelta(dx,dy);
      if(Math.abs(dx)+Math.abs(dy)>4) wmState.moved=true;
      if(wmState.moved){clearTimeout(wmState.holdTimer);wmState.ox+=d.x;wmState.oy+=d.y;}
      wmState.lastX=e.clientX;wmState.lastY=e.clientY;
    }
    pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pts.size===2&&wmState.pinchDist>0){
      const nd=pinch();
      const ns=Math.max(WM_ZOOM_MIN,Math.min(WM_ZOOM_MAX,wmState.pinchScale*nd/wmState.pinchDist));
      const a=wmState.pinchAnchor, r=ns/wmState.pinchScale;
      wmState.ox=a.x-(a.x-wmState.pinchOx)*r;
      wmState.oy=a.y-(a.y-wmState.pinchOy)*r;
      wmState.scale=ns;
    }
    applyWmTransform();e.preventDefault();
  });
  const end=e=>{
    if(!pts.has(e.pointerId))return;
    pts.delete(e.pointerId);clearTimeout(wmState.holdTimer);
    if(pts.size===1){const only=[...pts.entries()][0];wmState.ptrId=only[0];wmState.lastX=only[1].x;wmState.lastY=only[1].y;}
    else if(pts.size===0){wmState.ptrId=null;wmState.pinchDist=0;}
    try{vp.releasePointerCapture(e.pointerId);}catch(err){ console.warn('地图 releasePointerCapture 失败',err); }
  };
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>vp.addEventListener(t,end));
  vp.addEventListener('wheel',e=>{
    e.preventDefault();
    const p=toLocalPoint(e.clientX,e.clientY),old=wmState.scale;
    const next=Math.max(WM_ZOOM_MIN,Math.min(WM_ZOOM_MAX,old*(e.deltaY<0?1.15:1/1.15)));
    wmState.ox=p.x-(p.x-wmState.ox)*(next/old);wmState.oy=p.y-(p.y-wmState.oy)*(next/old);
    wmState.scale=next;applyWmTransform();
  },{passive:false});
}
function buildGameDOM(){ if(!gameLayer.childElementCount){ gameLayer.innerHTML=GAME_LAYER_HTML; bindExit(); } }
function go(name){
  route=name;
  for(const k in pages){
    if(k===name){ buildPage(k); pages[k].classList.add('is-active'); }
    else { pages[k].classList.remove('is-active'); destroyPage(k); }
  }
  gameLayer.classList.remove('is-active');
  destroyGameDOM();
}
function showGame(){
  for(const k in pages){ pages[k].classList.remove('is-active'); destroyPage(k); }
  gameLayer.classList.add('is-active');
}
function showRedMask(text,pct){
  const mask=document.getElementById('game-red-mask'); if(!mask) return;
  mask.classList.add('is-active'); mask.classList.remove('is-fading');
  const t=document.getElementById('gameRedTitle'); if(t)t.textContent=text||'加载中...';
  const f=document.getElementById('gameRedFill'); if(f)f.style.width=(pct||0)+'%';
}
function setRedProgress(text,pct){
  const mask=document.getElementById('game-red-mask'); if(!mask||!mask.classList.contains('is-active')) return;
  const t=document.getElementById('gameRedTitle'); if(t&&text)t.textContent=text;
  const f=document.getElementById('gameRedFill'); if(f&&pct!=null)f.style.width=pct+'%';
}
function hideRedMask(){
  const mask=document.getElementById('game-red-mask'); if(!mask) return;
  mask.classList.add('is-fading');
  setTimeout(()=>{ mask.classList.remove('is-active','is-fading'); },320);
}
function setLoading(text,pct){ const t=document.getElementById('loadTitle'); if(t)t.textContent=text; const f=document.getElementById('loadFill'); if(f)f.style.width=(pct||0)+'%'; }
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ================= 世界列表 UI ================= */
let worlds=[]; let selId=null; let editId=null;
async function refreshWorlds(){ worlds=await Store.loadMeta(); worlds.sort((a,b)=>(b.last||b.created||0)-(a.last||a.created||0)); renderWorlds(); }
function renderWorlds(){
  const el=document.getElementById('wlList'); if(!el) return; el.innerHTML='';
  if(!worlds.length){ const d=document.createElement('div');d.className='wl-item';d.textContent='（还没有世界，点“创建新的世界”）';el.appendChild(d);return; }
  for(const w of worlds){
    const it=document.createElement('div'); it.className='wl-item'+(w.id===selId?' is-sel':'');
    it.innerHTML='<span>'+escapeHtml(w.name)+'</span><span class="wl-seed">种子 '+w.seed+'</span>';
    it.addEventListener('click',()=>{ selId=w.id; renderWorlds(); });
    el.appendChild(it);
  }
}
function escapeHtml(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function selected(){ return worlds.find(w=>w.id===selId)||null; }

/* 初始化 DOM 生命周期：仅保留主页 DOM，其余页面与游戏层按需构建 */
for(const k in pages) if(k!=='title') destroyPage(k);
destroyGameDOM();
bindTitle();

/* 新建世界：名称 + 种子在同一页（走 wj-ime 竖屏路由） */
async function openCreateDialog(cb){
  const r=await requestForm('新建世界','新的世界','');
  if(r==null){ cb(null,12345); return; }
  const nm=String(r.name||'').trim()||'新的世界';
  const raw=String(r.seed||'').trim();
  const seed=raw===''?((Math.random()*0xffffffff)>>>0):(Number(raw)>>>0);
  cb(nm,seed>>>0);
}
/* ================= 游戏引擎（按需创建） ================= */
let THREE_MOD=null, game=null;
async function ensureThree(){
  if(THREE_MOD) return THREE_MOD;
  const urls=['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js','https://unpkg.com/three@0.160.0/build/three.module.min.js'];
  for(const u of urls){ try{ const m=await import(u); if(m&&m.WebGLRenderer){ THREE_MOD=m; return m; } }catch(e){ console.warn('加载 3D 引擎失败',u,e); } }
  throw new Error('无法加载 3D 引擎');
}

async function enterWorld(w){
  setLoading('加入世界中...',25);
  let THREE;
  try{ THREE=await ensureThree(); }catch(e){ showLoadError('加载 3D 引擎失败：\\n'+(e&&(e.stack||e.message)||e)); return; }
  setLoading('加载地形中...',75);
  await sleep(200);
  let saved;
  try{ saved=await Store.loadWorld(w.id); }
  catch(e){ showLoadError('读取世界「'+w.name+'」存档失败：\\n'+(e&&(e.stack||e.message)||e)); return; }
  buildGameDOM();
  showGame();
  showRedMask('生成世界中...',90);
  try{
    game=await createGame(THREE,document.getElementById('mcCanvas'),buildUI(),{
      seed:(saved&&saved.seed)||w.seed,
      edits:(saved&&saved.edits)||new Map(),
      player:(saved&&saved.player)||null,
      mapBytes:(saved&&saved.mapBytes)||null,
      extra:(saved&&saved.extra)||null,
      onSave:(edits,player,mapBytes,extra)=>Store.saveWorld(w.id,(saved&&saved.seed)||w.seed,edits,player,mapBytes,extra),
      onFirstRender:()=>hideRedMask(),
    });
  }catch(e){ console.error('',e); game=null; hideRedMask(); showLoadError('创建世界「'+w.name+'」失败：\\n'+(e&&(e.stack||e.message)||e)); return; }
}
async function exitWorld(){
  if(!game) { go('worlds'); return; }
  go('loading'); setLoading('保存世界中...',50);
  try{ await game.destroy(); }catch(e){ console.error('销毁游戏失败',e); }
  game=null; destroyGameDOM(); await sleep(120); await refreshWorlds(); go('worlds');
}
/* mcExit 监听在 buildGameDOM() 中绑定，随 DOM 重建重新挂载 */

function buildUI(){
  /* 重进世界时强制复位背包状态，避免残留 hidden 导致打不开 */
  const inv=document.getElementById('mcInventory'); if(inv){ inv.hidden=true; }
  const bag=document.getElementById('mcHBBag'); if(bag){ bag.classList.remove('is-open'); }
  return {
    joyEl:document.getElementById('mcJoy'),knobEl:document.getElementById('mcKnob'),
    jumpBtn:document.getElementById('mcJump'),
    fpsEl:document.getElementById('mcFps'),hbTrack:document.getElementById('mcHBTrack'),
    bagBtn:document.getElementById('mcHBBag'),inventory:document.getElementById('mcInventory'),
    invPanel:document.getElementById('mcInvPanel'),invBackdrop:document.getElementById('mcInvBackdrop'),
    hearts:document.getElementById('mcHearts'),
    itemNameEl:document.getElementById('mcItemName'),
  };
}

async function createGame(THREE,canvas,ui,wdata){
  const {WebGLRenderer,Scene,PerspectiveCamera,Color,Vector3,MeshStandardMaterial,Mesh,BufferGeometry,Float32BufferAttribute,
    DirectionalLight,AmbientLight,HemisphereLight,Fog,SRGBColorSpace,ACESFilmicToneMapping,DoubleSide,
    NearestFilter,CanvasTexture,RepeatWrapping,Sprite,SpriteMaterial}=THREE;
  const renderer=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',stencil:false});
  let clarity=0.75;
  renderer.setPixelRatio(clarity);
  renderer.setClearColor(0x87ceeb,1); renderer.outputColorSpace=SRGBColorSpace;
  renderer.toneMapping=ACESFilmicToneMapping; renderer.toneMappingExposure=1.15;
  const scene=new Scene(); scene.background=new Color(0x87ceeb); scene.fog=new Fog(0x87ceeb,40,80);
  const camera=new PerspectiveCamera(72,560/420,0.1,200); camera.rotation.order='YXZ';
  const ambient=new AmbientLight(0xffffff,1.0); scene.add(ambient);
  const hemi=new HemisphereLight(0xb8d8ff,0x556677,1.4); scene.add(hemi);
  const sun=new DirectionalLight(0xfff2e0,2.8); sun.position.set(30,50,20); scene.add(sun);
  let dayTime=0.35; /* 0..1，0.35 约清晨 */
  const skyDay=new Color(0x87ceeb), skyNight=new Color(0x0b1026), skyDusk=new Color(0xff8a5c);
  const tmpSky=new Color();
  function updateDayNight(dt){
    dayTime=(dayTime+dt/300)%1; /* 5 分钟一整天 */
    const ang=dayTime*Math.PI*2;
    const elev=Math.sin(ang-Math.PI/2);
    const day=Math.max(0,Math.min(1,(elev+0.15)/0.35));
    const dusk=Math.max(0,1-Math.abs(elev)/0.25);
    tmpSky.copy(skyNight).lerp(skyDay,day);
    if(elev>-0.2&&elev<0.25)tmpSky.lerp(skyDusk,dusk*0.5);
    scene.background.copy(tmpSky);scene.fog.color.copy(tmpSky);
    ambient.intensity=0.25+day*0.75;hemi.intensity=0.35+day*1.05;
    sun.intensity=0.25+day*2.55;
    sun.position.set(Math.cos(ang)*30,50+Math.sin(ang)*30,20);
  }
  /* 贴图：480x256，前 48 宽为一列（每行 3 个面），用完接第二列 */
  const atlasImg=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=ATLAS_DATA_URL;});
  const ATLAS=document.createElement('canvas');ATLAS.width=480;ATLAS.height=256;
  const actx=ATLAS.getContext('2d');actx.imageSmoothingEnabled=false;actx.drawImage(atlasImg,0,0,480,256);
  const blockTexture=new CanvasTexture(ATLAS);blockTexture.magFilter=NearestFilter;blockTexture.minFilter=NearestFilter;blockTexture.generateMipmaps=false;blockTexture.colorSpace=SRGBColorSpace;
  /* 世界边界屏障：半透明蓝色斜纹墙，防止玩家走出世界 */
  let barrier=null;
  (function buildBoundary(){
    const bc=document.createElement('canvas');bc.width=bc.height=128;const bx=bc.getContext('2d');
    bx.fillStyle='rgba(120,180,235,.20)';bx.fillRect(0,0,128,128);
    bx.strokeStyle='rgba(150,205,255,.75)';bx.lineWidth=4;
    for(let k=-128;k<256;k+=18){bx.beginPath();bx.moveTo(k,0);bx.lineTo(k+128,128);bx.stroke();}
    const tex=new CanvasTexture(bc);tex.wrapS=tex.wrapT=RepeatWrapping;tex.repeat.set(16,16);tex.colorSpace=SRGBColorSpace;
    const mat=new MeshStandardMaterial({map:tex,transparent:true,opacity:.85,side:DoubleSide,depthWrite:false,roughness:1});
    const H=HEIGHT*8,y0=-HEIGHT*2,y1=H;
    const q=(ax,ay,az,bx2,by,bz,cx2,cy,cz,dx,dy,dz)=>{
      const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute([ax,ay,az,bx2,by,bz,cx2,cy,cz,ax,ay,az,cx2,cy,cz,dx,dy,dz],3));
      g.setAttribute('uv',new Float32BufferAttribute([0,0,16,0,16,16,0,0,16,16,0,16],2));
      g.setAttribute('normal',new Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1],3));
      const m=new Mesh(g,mat);m.frustumCulled=false;scene.add(m);return m;
    };
    barrier={tex,mat,meshes:[q(0,y0,0,SIZE,y0,0,SIZE,y1,0,0,y1,0),q(0,y0,SIZE,SIZE,y0,SIZE,SIZE,y1,SIZE,0,y1,SIZE),
      q(0,y0,0,0,y0,SIZE,0,y1,SIZE,0,y1,0),q(SIZE,y0,0,SIZE,y0,SIZE,SIZE,y1,SIZE,SIZE,y1,0)]};
  })();
  const material=new MeshStandardMaterial({map:blockTexture,roughness:.9,metalness:.02,alphaTest:.15});
  const glassMaterial=new MeshStandardMaterial({map:blockTexture,roughness:.15,metalness:0,transparent:true,opacity:1,depthWrite:false});
  const world=new Map();const edits=wdata.edits||new Map();
  const blockFacing=new Map(); /* key -> 面索引(2:+X 3:-X 4:+Z 5:-Z)，箱子/熔炉正面 */
  const torchStates=new Map(); /* key -> 0竖立 | 1..4墙面斜向 */
  const KEY_SHIFT_Y=6;function gkey(x,y,z){return (((z*SIZE+x)<<KEY_SHIFT_Y)|(y&63))>>>0;}
  const SEED=wdata.seed>>>0;
  /* 世界地图：1 像素 = 1 方块；存调色板索引，0=未探索 */
  const wmCanvas=document.createElement('canvas');wmCanvas.width=wmCanvas.height=SIZE;
  const wmCtx=wmCanvas.getContext('2d');wmCtx.imageSmoothingEnabled=false;
  const wmImg=wmCtx.createImageData(SIZE,SIZE);const wmPx=wmImg.data;
  const mapIds=new Uint8Array(SIZE*SIZE);
  const wmColorsRgb={};for(const k in WM_COLORS){const c=WM_COLORS[k];const n=parseInt(c.slice(1),16);wmColorsRgb[k]=c[0]==='#'?[(n>>16)&255,(n>>8)&255,n&255,255]:[0,0,0,0];}
  function wmSetPixel(x,z,pi){
    const i=(z*SIZE+x)*4,rgb=wmColorsRgb[pi]||wmColorsRgb[3]||[118,118,118,255];
    wmPx[i]=rgb[0];wmPx[i+1]=rgb[1];wmPx[i+2]=rgb[2];wmPx[i+3]=rgb[3];
    mapIds[z*SIZE+x]=pi;
  }
  function wmTopId(x,z){
    for(let y=Y_MAX;y>=Y_MIN;y--){const id=world.get(gkey(x,y,z));if(id!=null)return BLOCK_PALETTE_INDEX.get(id)||0;}
    return 0;
  }
  function wmPaintCell(x,z){ wmSetPixel(x,z,wmTopId(x,z)); }
  function wmPaintChunk(cx,cz){
    const ox=cx*CHUNK,oz=cz*CHUNK;
    for(let lx=0;lx<CHUNK;lx++)for(let lz=0;lz<CHUNK;lz++){
      const x=ox+lx,z=oz+lz;if(x>=SIZE||z>=SIZE)continue;
      wmPaintCell(x,z);
    }
  }
  function refreshMapCell(x,z){
    if(x<0||z<0||x>=SIZE||z>=SIZE)return;
    wmPaintCell(x,z);
    try{ window.__mcMapDirty&&window.__mcMapDirty(); }catch(e){ console.error('地图刷新失败',e); }
  }
  function wmFlushCanvas(){ wmCtx.putImageData(wmImg,0,0); }
  if(wdata.mapBytes&&wdata.mapBytes.length===SIZE*SIZE){
    for(let i=0;i<mapIds.length;i++){
      let pi=wdata.mapBytes[i];if(!pi)continue;
      if(pi>20){const nid=pi;pi=(BLOCK_PALETTE_INDEX.get(-1000+(nid-1)))||0;}
      wmSetPixel(i%SIZE,Math.floor(i/SIZE),pi);
    }
  }
  wmFlushCanvas();
  function hash2d(x,z,s){let h=(x*374761393+z*668265263+s*2147483647)|0;h=((h^(h>>13))*1274126177)|0;return ((h^(h>>>16))>>>0)/4294967296;}
  function hash3d(x,y,z,s){let h=(x*374761393+y*668265263+z*2147483647+s*1274126177)|0;h=((h^(h>>13))*1274126177)|0;return ((h^(h>>>16))>>>0)/4294967296;}
  function vnoise(x,z,scale,s){const fx=x/scale,fz=z/scale,ix=Math.floor(fx),iz=Math.floor(fz),tx=fx-ix,tz=fz-iz,u=tx*tx*(3-2*tx),v=tz*tz*(3-2*tz);const a=hash2d(ix,iz,s),b=hash2d(ix+1,iz,s),c=hash2d(ix,iz+1,s),d=hash2d(ix+1,iz+1,s);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
  function vnoise3(x,y,z,scale,s){const fx=x/scale,fy=y/scale,fz=z/scale,ix=Math.floor(fx),iy=Math.floor(fy),iz=Math.floor(fz),tx=fx-ix,ty=fy-iy,tz=fz-iz,u=tx*tx*(3-2*tx),v=ty*ty*(3-2*ty),w=tz*tz*(3-2*tz);const c000=hash3d(ix,iy,iz,s),c100=hash3d(ix+1,iy,iz,s),c010=hash3d(ix,iy+1,iz,s),c110=hash3d(ix+1,iy+1,iz,s),c001=hash3d(ix,iy,iz+1,s),c101=hash3d(ix+1,iy,iz+1,s),c011=hash3d(ix,iy+1,iz+1,s),c111=hash3d(ix+1,iy+1,iz+1,s);const x00=c000+(c100-c000)*u,x10=c010+(c110-c010)*u,x01=c001+(c101-c001)*u,x11=c011+(c111-c011)*u;const y0=x00+(x10-x00)*v,y1=x01+(x11-x01)*v;return y0+(y1-y0)*w;}
  function oreVein(x,y,z,cell,seed,threshold){const bx=Math.floor(x/cell),by=Math.floor(y/cell),bz=Math.floor(z/cell);if(hash3d(bx,by,bz,seed)>=threshold)return false;const cx=bx*cell+cell/2,cy=by*cell+cell/2,cz=bz*cell+cell/2,dx=x-cx,dy=y-cy,dz=z-cz;return dx*dx+dy*dy+dz*dz<=(cell*0.45)*(cell*0.45);}
  /* 大矿洞 + 小隧道：保护地表不被挖穿 */
  function isCave(x,y,z,h){
    if(y<Y_MIN+BEDROCK_LAYERS+1||y>h-4)return false;
    if(vnoise3(x,y,z,13,SEED+311)>0.68&&vnoise3(x,y,z,9,SEED+317)>0.55)return true;
    if(vnoise3(x,y,z,7,SEED+331)>0.79)return true;
    return false;
  }
  function generateChunk(cx,cz){
    for(let lx=0;lx<CHUNK;lx++)for(let lz=0;lz<CHUNK;lz++){
      const x=cx*CHUNK+lx,z=cz*CHUNK+lz;
      const so=(SEED%9973)/9973*100, sx=x+so, sz=z+so*0.7;
      const temp=vnoise(sx,sz,120,SEED+11), humid=vnoise(sx,sz,140,SEED+23), forestN=vnoise(sx,sz,80,SEED+71);
      const mtnField=vnoise(sx,sz,95,SEED+37);
      const ridge=Math.abs(vnoise(sx,sz,24,SEED+61)*2-1);
      const hill=vnoise(sx,sz,32,SEED+41)-0.5, detail=vnoise(sx,sz,12,SEED+53)-0.5;
      const w=Math.max(0,Math.min(1,(mtnField-0.38)/0.32)), ww=w*w*(3-2*w);
      const plainH=10+temp*3+hill*3+detail*2;
      const mountH=14+ww*(16+ridge*9)+hill*4+detail*3;
      const h=Math.max(Y_MIN+6,Math.min(Y_MAX-1,Math.round(plainH+(mountH-plainH)*ww)));
      let sid;
      if(ww>0.5&&h>=27)sid=BLOCK_IDS.SNOW;
      else if(ww>0.5&&h>=21)sid=BLOCK_IDS.STONE;
      else if(ww>0.5)sid=BLOCK_IDS.GRASS;
      else if(temp<0.30)sid=BLOCK_IDS.SNOW;
      else if(temp>0.72&&humid<0.45)sid=BLOCK_IDS.SAND;
      else sid=BLOCK_IDS.GRASS;
      for(let y=Y_MIN;y<=h;y++){
        let id;
        if(y===h)id=sid;
        else if(y>=h-2)id=(sid===BLOCK_IDS.SAND)?BLOCK_IDS.SAND:(sid===BLOCK_IDS.STONE?BLOCK_IDS.STONE:BLOCK_IDS.DIRT);
        else if(y<Y_MIN+BEDROCK_LAYERS)id=BLOCK_IDS.BEDROCK;
        else if(isCave(x,y,z,h))id=0;
        else{
          id=BLOCK_IDS.STONE;
          const depth=h-y;
          const caveFace=(y+1<=h&&isCave(x,y+1,z,h))||(y-1>Y_MIN&&isCave(x,y-1,z,h))||isCave(x+1,y,z,h)||isCave(x-1,y,z,h)||isCave(x,y,z+1,h)||isCave(x,y,z-1,h);
          if(depth<=7&&oreVein(x,y,z,3,SEED+901,0.13))id=BLOCK_IDS.COAL_ORE;
          else if(oreVein(x,y,z,3,SEED+907,caveFace||depth<=3?0.035:0.09))id=BLOCK_IDS.IRON_ORE;
          else if(oreVein(x,y,z,3,SEED+911,caveFace?0.14:0.04))id=BLOCK_IDS.COPPER_ORE;
          else if(y<=4&&oreVein(x,y,z,2,SEED+919,0.035))id=BLOCK_IDS.GOLD_ORE;
          else if(y<=6&&oreVein(x,y,z,2,SEED+929,0.025))id=BLOCK_IDS.EMERALD_ORE;
          else if(y<=-4&&oreVein(x,y,z,2,SEED+937,0.02))id=BLOCK_IDS.DIAMOND_ORE;
        }
        if(id===0)world.delete(gkey(x,y,z));else world.set(gkey(x,y,z),id);
      }
      const treeTh=forestN>0.60?0.92:(forestN>0.38?0.975:0.992);
      if(lx>1&&lx<CHUNK-2&&lz>1&&lz<CHUNK-2&&sid===BLOCK_IDS.GRASS&&hash2d(x,z,SEED)>treeTh){
        const th=4+Math.floor(hash2d(x,z,SEED+1)*3);for(let j=1;j<=th&&h+j<=Y_MAX;j++)world.set(gkey(x,h+j,z),BLOCK_IDS.WOOD);
        const ty=h+th;for(let dx=-2;dx<=2;dx++)for(let dy=-1;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){
          const dist=Math.sqrt(dx*dx+dz*dz);if(dist>2.3||(dy===2&&dist>1.5))continue;
          const wx=x+dx,wy=ty+dy,wz=z+dz;if(wy<Y_MIN||wy>Y_MAX||world.has(gkey(wx,wy,wz)))continue;world.set(gkey(wx,wy,wz),BLOCK_IDS.LEAVES);}
      }
    }
    wmPaintChunk(cx,cz);
    try{ window.__mcMapDirty&&window.__mcMapDirty(); }catch(e){ console.error('地图刷新回调失败',e); }
  }
  function patchShader(mat){
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='\\n attribute float aBlockId;\\n attribute float aLight;\\n varying float vBlockId;\\n varying float vFaceIdx;\\n varying float vLight;\\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\n vBlockId=aBlockId;\\n vLight=aLight;\\n float faceIdx=1.0;\\n if(normal.y>0.5)faceIdx=0.0; else if(normal.y<-0.5)faceIdx=2.0;\\n vFaceIdx=faceIdx;');
      shader.fragmentShader='\\n varying float vBlockId;\\n varying float vFaceIdx;\\n varying float vLight;\\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '\\n vec4 sampledDiffuseColor=vec4(1.0);\\n if(vBlockId>0.5){\\n float idx=vBlockId-1.0;\\n float row=mod(idx,16.0);\\n float strip=floor(idx/16.0);\\n float u=(strip*48.0+vFaceIdx*16.0+clamp(vMapUv.x,0.02,0.98)*16.0)/480.0;\\n float v=(15.0-row+clamp(vMapUv.y,0.02,0.98))/16.0;\\n vec2 uv2=vec2(u,v);\\n sampledDiffuseColor=texture2D(map,uv2);\\n float shade=vFaceIdx<0.5?1.0:(vFaceIdx<1.5?0.88:0.72);\\n float lv=clamp(vLight,0.0,15.0);\\n float lightF=0.22+0.78*pow(clamp(lv/15.0,0.0,1.0),0.65);\\n sampledDiffuseColor.rgb*=shade*lightF;\\n if(floor(vBlockId+0.5)==7.0)sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,vec3(0.55,0.82,1.0),0.25);\\n }\\n diffuseColor*=sampledDiffuseColor;');
    };
  }
  patchShader(material);patchShader(glassMaterial);
  const chunks=new Map();
  /* 挖掘裂纹：在目标方块外表面叠一层裂纹纹理（6 面） */
  const crackTex=(()=>{
    const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');
    x.clearRect(0,0,16,16);
    /* 3 级裂纹图案，用 alpha 叠层 */
    const stages=[
      [[3,2,1],[7,4,1],[5,8,1],[10,7,1],[2,11,1],[12,12,1]],
      [[3,2,2],[7,4,2],[5,8,2],[10,7,2],[2,11,2],[12,12,2],[6,12,2],[13,3,2],[9,13,2]],
      [[3,2,3],[7,4,3],[5,8,3],[10,7,3],[2,11,3],[12,12,3],[6,12,3],[13,3,3],[9,13,3],[4,6,3],[11,10,3],[1,7,3]]
    ];
    const texs=[];
    for(let s=0;s<stages.length;s++){
      const cc=document.createElement('canvas');cc.width=cc.height=16;const xx=cc.getContext('2d');
      xx.clearRect(0,0,16,16);
      for(const [px,py,th] of stages[s]){
        xx.fillStyle='rgba(0,0,0,'+(0.45+s*0.15)+')';
        xx.fillRect(px,py,th,th);
        xx.fillRect(px+th,py+1,1,1);
      }
      const t=new CanvasTexture(cc);t.magFilter=NearestFilter;t.minFilter=NearestFilter;t.generateMipmaps=false;
      texs.push(t);
    }
    return texs;
  })();
  let crackMesh=null, crackTarget=null, crackStage=-1, mining=null;
  function ensureCrackMesh(){
    if(crackMesh)return crackMesh;
    const g=new BufferGeometry();
    const pos=[],uv=[],norm=[];
    const q=(ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz,nx,ny,nz)=>{pos.push(ax,ay,az,bx,by,bz,cx,cy,cz,ax,ay,az,cx,cy,cz,dx,dy,dz);uv.push(0,0,1,0,1,1,0,0,1,1,0,1);for(let i=0;i<6;i++)norm.push(nx,ny,nz);};
    q(0,1,1,1,1,1,1,1,0,0,1,0,0,1,0);q(0,0,0,1,0,0,1,0,1,0,0,1,0,-1,0);
    q(1,1,0,1,1,1,1,0,1,1,0,0,1,0,0);q(0,0,0,0,0,1,0,1,1,0,1,0,-1,0,0);
    q(0,0,1,1,0,1,1,1,1,0,1,1,0,0,1);q(1,0,0,0,0,0,0,1,0,1,1,0,0,0,-1);
    g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setAttribute('normal',new Float32BufferAttribute(norm,3));
    const mat=new MeshStandardMaterial({map:crackTex[0],transparent:true,opacity:.85,depthWrite:false,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    crackMesh=new Mesh(g,mat);crackMesh.visible=false;crackMesh.frustumCulled=false;scene.add(crackMesh);
    return crackMesh;
  }
  function setCrack(x,y,z,stage){
    if(stage<0){ if(crackMesh)crackMesh.visible=false; crackTarget=null; crackStage=-1; return; }
    const m=ensureCrackMesh();
    if(!crackTarget||crackTarget.x!==x||crackTarget.y!==y||crackTarget.z!==z||crackStage!==stage){
      crackTarget={x,y,z};crackStage=stage;m.position.set(x,y,z);m.scale.set(1.002,1.002,1.002);
      m.material.map=crackTex[Math.min(2,stage)];m.material.needsUpdate=true;m.visible=true;
    }
  }
  const FACES=[
    {d:[0,1,0],n:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],uv:[[0,0],[1,0],[1,1],[0,1]]},
    {d:[0,-1,0],n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],uv:[[0,0],[1,0],[1,1],[0,1]]},
    {d:[1,0,0],n:[1,0,0],v:[[1,1,0],[1,1,1],[1,0,1],[1,0,0]],uv:[[1,1],[0,1],[0,0],[1,0]]},
    {d:[-1,0,0],n:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],uv:[[0,0],[1,0],[1,1],[0,1]]},
    {d:[0,0,1],n:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],uv:[[0,0],[1,0],[1,1],[0,1]]},
    {d:[0,0,-1],n:[0,0,-1],v:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],uv:[[0,0],[1,0],[1,1],[0,1]]},
  ];
  const FC=[0,1,2,0,2,3];
  function emitFace(P,N,U,B,L,x,y,z,f,tile,light){const q=f.v;for(let k=0;k<6;k++){const i=FC[k];P.push(x+q[i][0],y+q[i][1],z+q[i][2]);N.push(f.n[0],f.n[1],f.n[2]);U.push(f.uv[i][0],f.uv[i][1]);B.push(tile);L.push(light);}}
  function makeMesh(P,N,U,B,L,mat){if(!P.length)return null;const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(P,3));g.setAttribute('normal',new Float32BufferAttribute(N,3));
    g.setAttribute('uv',new Float32BufferAttribute(U,2));g.setAttribute('aBlockId',new Float32BufferAttribute(B,1));
    g.setAttribute('aLight',new Float32BufferAttribute(L,1));
    g.computeBoundingSphere();const m=new Mesh(g,mat);m.frustumCulled=true;scene.add(m);return m;}
  /* ===== 简易光照：露天=15，洞穴=0；火把按曼哈顿距离逐格衰减，每区块预计算一次 ===== */
  const OPAQUE=new Uint8Array(4096);
  for(const id of ALL_BLOCKS){if(id!==BLOCK_IDS.GLASS&&id!==BLOCK_IDS.LEAVES&&id!==BLOCK_IDS.TORCH)OPAQUE[id&4095]=1;}
  function inBounds(x,y,z){return x>=0&&z>=0&&x<SIZE&&z<SIZE&&y>=Y_MIN&&y<Y_MAX;}
  const skyTop=new Uint8Array(SIZE*SIZE);
  function rebuildSkyColumn(x,z){
    let top=Y_MIN;
    for(let y=Y_MAX-1;y>=Y_MIN;y--){const id=world.get(gkey(x,y,z));if(id!=null&&OPAQUE[id&4095]){top=y+1;break;}}
    skyTop[z*SIZE+x]=top;
  }
  function rebuildChunkSky(cx,cz){
    for(let lx=0;lx<CHUNK;lx++)for(let lz=0;lz<CHUNK;lz++)rebuildSkyColumn(cx*CHUNK+lx,cz*CHUNK+lz);
  }
  let torchList=[],torchDirty=true;
  function getTorches(){
    if(!torchDirty)return torchList;
    torchList=[];
    for(const k of torchStates.keys()){
      const raw=k&63;const y=raw>=48?raw-64:raw;const xz=k>>>6;const x=xz%SIZE,z=Math.floor(xz/SIZE);
      torchList.push([x,y,z]);
    }
    torchDirty=false;return torchList;
  }
  const LIGHT_H=HEIGHT,LIGHT_W=CHUNK+2,LIGHT_N=LIGHT_W*LIGHT_W*LIGHT_H;
  const lightScratch=new Uint8Array(LIGHT_N);
  function buildChunkLightGrid(ox,oz,torches){
    const g=lightScratch;g.fill(0);
    /* 先按天空高度逐列填天光（洞穴内按深度逐格变暗） */
    for(let lz=-1;lz<=CHUNK;lz++)for(let lx=-1;lx<=CHUNK;lx++){
      const x=ox+lx,z=oz+lz;
      const inside=x>=0&&z>=0&&x<SIZE&&z<SIZE;
      const top=inside?skyTop[z*SIZE+x]:Y_MIN;
      const base=((lz+1)*LIGHT_W+(lx+1))*LIGHT_H;
      for(let y=Y_MIN;y<Y_MAX;y++){
        g[base+(y-Y_MIN)]=(y>=top)?15:Math.max(0,15-(top-y));
      }
    }
    /* 再把每个火把的菱形光域直接写入，避免每格遍历所有火把 */
    if(torches)for(let i=0;i<torches.length;i++){
      const t=torches[i];
      const tx=t[0]-ox+1,tz=t[2]-oz+1,ty=t[1];
      const R=13;
      for(let dz=-R;dz<=R;dz++){
        const gz=tz+dz;if(gz<0||gz>=LIGHT_W)continue;
        const rowBase=gz*LIGHT_W*LIGHT_H;
        const remZ=R-Math.abs(dz);
        for(let dx=-R;dx<=R;dx++){
          const gx=tx+dx;if(gx<0||gx>=LIGHT_W)continue;
          const rem=remZ-Math.abs(dx);if(rem<0)continue;
          const base=rowBase+gx*LIGHT_H;
          const y0=Math.max(Y_MIN,ty-rem),y1=Math.min(Y_MAX-1,ty+rem);
          for(let y=y0;y<=y1;y++){
            const lv=15-((Math.abs(dx)+Math.abs(dz)+Math.abs(y-ty)+1)>>1);
            const idx=base+(y-Y_MIN);
            if(lv>g[idx])g[idx]=lv;
          }
        }
      }
    }
    return g;
  }
  function updateLightAt(x,z){
    if(x<0||z<0||x>=SIZE||z>=SIZE)return;
    rebuildSkyColumn(x,z);
  }
  function chunkId(cx,cz){return cz*CHUNKS+cx;}
  function buildChunkMesh(cx,cz){
    const id=chunkId(cx,cz),old=chunks.get(id);
    if(old){for(const m of [old.mesh,old.glass]){if(!m)continue;scene.remove(m);m.geometry.dispose();}chunks.delete(id);}
    const ox=cx*CHUNK,oz=cz*CHUNK,P=[],N=[],U=[],B=[],L=[],gP=[],gN=[],gU=[],gB=[],gL=[];
    const allT=getTorches();let chunkT=null;
    for(const t of allT){if(t[0]>=ox-14&&t[0]<=ox+CHUNK+14&&t[2]>=oz-14&&t[2]<=oz+CHUNK+14){(chunkT||(chunkT=[])).push(t);}}
    const lightGrid=buildChunkLightGrid(ox,oz,chunkT);
    for(let lx=0;lx<CHUNK;lx++)for(let lz=0;lz<CHUNK;lz++){const x=ox+lx,z=oz+lz;
      for(let y=Y_MIN;y<=Y_MAX;y++){const bid=world.get(gkey(x,y,z));if(bid==null)continue;const def=BLOCK_DEF[bid];if(!def)continue;
        if(bid===BLOCK_IDS.TORCH){
          /* 火把用两片交叉面渲染，避免整个方块六面都贴火把看起来像两个 */
          const tile=77;const lv=15;
          const q=(ax,ay,az,bx,by,bz,cx,cy,cz,dx,dy,dz,nx,ny,nz)=>{
            P.push(ax,ay,az,bx,by,bz,cx,cy,cz,ax,ay,az,cx,cy,cz,dx,dy,dz);
            N.push(nx,ny,nz,nx,ny,nz,nx,ny,nz,nx,ny,nz,nx,ny,nz,nx,ny,nz);
            U.push(0,0,1,0,1,1,0,0,1,1,0,1);
            B.push(tile,tile,tile,tile,tile,tile);
            L.push(lv,lv,lv,lv,lv,lv);
          };
          const x0=x+0.12,x1=x+0.88,y0=y,z1=y+1,z0=z+0.12,z2=z+0.88,xc=x+0.5,zc=z+0.5;
          /* XY 平面两面（穿过方块中心） */
          q(x0,y0,zc,x1,y0,zc,x1,z1,zc,x0,z1,zc,0,0,-1);
          q(x1,y0,zc,x0,y0,zc,x0,z1,zc,x1,z1,zc,0,0,1);
          /* ZY 平面两面（穿过方块中心） */
          q(xc,y0,z2,xc,y0,z0,xc,z1,z0,xc,z1,z2,-1,0,0);
          q(xc,y0,z0,xc,y0,z2,xc,z1,z2,xc,z1,z0,1,0,0);
          continue;
        }
        const isG=(bid===BLOCK_IDS.GLASS),p=isG?gP:P,n=isG?gN:N,u=isG?gU:U,b=isG?gB:B,l=isG?gL:L;
        for(let fi=0;fi<6;fi++){const f=FACES[fi],nx=x+f.d[0],ny=y+f.d[1],nz=z+f.d[2],nb=world.get(gkey(nx,ny,nz)),ng=(nb===BLOCK_IDS.GLASS||nb===BLOCK_IDS.TORCH);
          if(isG){if(ng)continue;}else{if(nb!=null&&!ng)continue;}
          let tile=def.tile;
          if(bid===BLOCK_IDS.CHEST||bid===BLOCK_IDS.FURNACE){
            const ck=gkey(x,y,z),dir=blockFacing.get(ck);
            if(dir===fi)tile=(bid===BLOCK_IDS.CHEST?28:29);
          }
          if(bid===BLOCK_IDS.TORCH)tile=77+(torchStates.get(gkey(x,y,z))||0);
          let lv=15;
          if(inBounds(nx,ny,nz))lv=lightGrid[((nz-oz+1)*LIGHT_W+(nx-ox+1))*LIGHT_H+(ny-Y_MIN)];
          emitFace(p,n,u,b,l,x,y,z,f,tile,lv);}
      }}
    chunks.set(id,{mesh:makeMesh(P,N,U,B,L,material),glass:makeMesh(gP,gN,gU,gB,gL,glassMaterial),cx,cz});
  }
  const INV_HOTBAR=5, INV_MAIN=27;
  let mode='survival';
  const inv={hotbar:DEFAULT_HOTBAR.map(s=>({id:s.id,count:s.count,state:itemMaxDurability(s.id)?{dur:itemMaxDurability(s.id),damage:0}:null})),main:new Array(INV_MAIN).fill(null)};
  const craft2=new Array(4).fill(null), craft3=new Array(9).fill(null);
  const result2=[null], result3=[null]; /* 合成结果槽：与普通物品格一致，可点选后移动 */
  const containers=new Map();
  const grassSpread=new Map(); /* 泥土扩散计时，提前声明以避免 TDZ */
  const dropTexCache=new Map(); /* 掉落物纹理缓存，提前声明以避免 TDZ */
  const GRASS_SPREAD_TIME=8;
  let selectedSlot=0, drops=[], openUI=null, pending=null, lastTap=null, splitState=null, dirty=false, saveTimer=null, furnaceTimer=null, savedEntities=null, saveChain=Promise.resolve();
  function cloneStack(s){if(!s||!s.id||s.count<=0)return null;const r={id:s.id,count:s.count};const max=itemMaxDurability(s.id);if(max){const v=itemDurValue(s);r.state={dur:v,damage:Math.max(0,Math.round(max-v))};}else if(s.state&&typeof s.state==='object'){r.state={...s.state};}return r;}
  function normStack(s){ if(!s||typeof s.id!=='number'||s.id===0||!s.count||s.count<=0)return null; const id=s.id; if(id<0&&!BLOCK_DEF[id])return null; if(id>0&&!ITEM_DEF[id])return null; const st={id,count:Math.min(Math.floor(s.count),maxStack(id))}; const max=itemMaxDurability(id);if(max){let v=max;const sd=s.state&&s.state.dur;if(typeof sd==='number')v=sd;else if(typeof s.dur==='number')v=s.dur;st.state={dur:Math.max(1,Math.min(max,v)),damage:Math.max(0,Math.round(max-v))};}else if(s.state&&typeof s.state==='object'){st.state={...s.state};}return st; }
  function maxStack(id){ if(id<0)return (BLOCK_DEF[id]&&BLOCK_DEF[id].max)||64; return (ITEM_DEF[id]&&ITEM_DEF[id].max)||64; }
  function stateKey(st){ if(!st)return '';const s=st.state;if(!s||typeof s!=='object')return '';return Object.keys(s).sort().map(k=>k+'='+String(s[k])).join('&'); }
  function canStack(a,b){ if(!a||!b||a.id!==b.id)return false;if(maxStack(a.id)<=1)return false;return stateKey(a)===stateKey(b); }
  function stackName(id){ if(id<0)return (BLOCK_DEF[id]&&BLOCK_DEF[id].name)||'未知方块'; return (ITEM_DEF[id]&&ITEM_DEF[id].name)||'未知物品'; }
  function tileOf(id){ if(id<0)return (BLOCK_DEF[id]&&BLOCK_DEF[id].tile)||0; return (ITEM_DEF[id]&&ITEM_DEF[id].tile)||0; }
  const itemTile=new Map();
  const iconCache={};
  function iconTileFor(id){
    let tile=tileOf(id),face=id<0?1:0;
    if(id===BLOCK_IDS.CHEST){tile=28;face=1;}
    else if(id===BLOCK_IDS.FURNACE){tile=29;face=1;}
    else if(id===BLOCK_IDS.TORCH){tile=77;face=1;}
    return {tile,face};
  }
  function tileCanvas(tile,face){
    const key=tile+'/'+face;if(itemTile.has(key))return itemTile.get(key);
    const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
    const idx=tile-1,strip=Math.floor(idx/16),row=idx%16;
    x.drawImage(ATLAS,strip*48+face*16,row*16,16,16,0,0,16,16);
    itemTile.set(key,c);return c;
  }
  function iconURL(id){
    if(iconCache[id]!=null)return iconCache[id];
    const {tile,face}=iconTileFor(id); if(!tile)return iconCache[id]='';
    const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
    x.drawImage(tileCanvas(tile,face),0,0,16,16,0,0,48,48);
    return iconCache[id]=c.toDataURL();
  }
  if(wdata.extra){
    const ex=wdata.extra;
    if(ex.settings){ mode=ex.settings.mode==='creative'?'creative':'survival'; clarity=[0.75,1,1.25,1.5].includes(ex.settings.clarity)?ex.settings.clarity:0.75; renderer.setPixelRatio(clarity); if(typeof ex.settings.dayTime==='number')dayTime=ex.settings.dayTime; }
    if(ex.inv){
      if(Array.isArray(ex.inv.hotbar))for(let i=0;i<INV_HOTBAR;i++)inv.hotbar[i]=normStack(ex.inv.hotbar[i]);
      if(Array.isArray(ex.inv.main))for(let i=0;i<INV_MAIN;i++)inv.main[i]=normStack(ex.inv.main[i]);
    }
    if(Array.isArray(ex.craft2))for(let i=0;i<4;i++)craft2[i]=normStack(ex.craft2[i]);
    if(Array.isArray(ex.craft3))for(let i=0;i<9;i++)craft3[i]=normStack(ex.craft3[i]);
    if(Array.isArray(ex.entities))savedEntities=ex.entities;
    if(Array.isArray(ex.torchStates))for(const it of ex.torchStates)torchStates.set(Number(it[0]),Number(it[1]));
    torchDirty=true;
    if(Array.isArray(ex.facing)){for(const item of ex.facing){if(Array.isArray(item)&&item.length>=2)blockFacing.set(Number(item[0]),Number(item[1]));}}
    if(Array.isArray(ex.containers)){
      for(const item of ex.containers){
        if(!Array.isArray(item)||item.length<2)continue;
        const key=Number(item[0]),c=item[1];if(!c||!Array.isArray(c.slots))continue;
        const need=c.type==='furnace'?3:27;
        const slots=new Array(need).fill(null);
        for(let i=0;i<need&&i<c.slots.length;i++)slots[i]=normStack(c.slots[i]);
        containers.set(key,{type:c.type==='furnace'?'furnace':'chest',slots,burn:Number(c.burn)||0,burnMax:Number(c.burnMax)||0,cook:Number(c.cook)||0});
      }
    }
  }
  function collectExtra(){
    return {inv:{hotbar:inv.hotbar.map(cloneStack),main:inv.main.map(cloneStack)},
      settings:{mode,clarity,dayTime},
      facing:[...blockFacing].map(([k,d])=>[k,d]),
      containers:[...containers].map(([k,c])=>[k,{type:c.type,slots:c.slots.map(cloneStack),burn:c.burn||0,burnMax:c.burnMax||0,cook:c.cook||0}]),
      entities:drops.map(d=>({type:'item',x:d.x,y:d.y,z:d.z,id:d.stack.id,count:d.stack.count,state:d.stack.state,dur:d.stack.dur,ttl:d.ttl,delay:d.delay})),
      craft2:craft2.map(cloneStack),craft3:craft3.map(cloneStack),
      torchStates:[...torchStates]};
  }
  const player={pos:new Vector3(wdata.player&&typeof wdata.player.x==='number'?wdata.player.x:CENTER,Y_MAX,wdata.player&&typeof wdata.player.z==='number'?wdata.player.z:CENTER),
    velY:0,onGround:false,wasOnGround:false,yaw:(wdata.player&&wdata.player.yaw)||0,pitch:(wdata.player&&wdata.player.pitch)||0,halfW:.3,height:1.8,eye:1.62,health:20,maxHealth:20,dead:false,fallMaxY:0,deathCause:''};
  let paused=false;
  const setPaused=v=>{ paused=!!v; if(paused){input.moveX=input.moveY=0;input.jump=false;} };
  const generated=new Set();
  const spawnCX=Math.floor(player.pos.x/CHUNK),spawnCZ=Math.floor(player.pos.z/CHUNK);
  for(let cz=spawnCZ-2;cz<=spawnCZ+2;cz++)for(let cx=spawnCX-2;cx<=spawnCX+2;cx++){
    if(cx<0||cz<0||cx>=CHUNKS||cz>=CHUNKS)continue;generateChunk(cx,cz);generated.add(chunkId(cx,cz));}
  edits.forEach((id,k)=>{if(!id)world.delete(k);else world.set(k,id);});
  edits.forEach((id,k)=>{const raw=k&63,y=raw>=48?raw-64:raw,x=(k>>>6)%SIZE,z=Math.floor((k>>>6)/SIZE);refreshMapCell(x,z);if(id===BLOCK_IDS.DIRT)checkGrassSpread(x,y,z);});
  function collides(px,py,pz){const minX=Math.floor(px-player.halfW+.001),maxX=Math.floor(px+player.halfW-.001),minZ=Math.floor(pz-player.halfW+.001),maxZ=Math.floor(pz+player.halfW-.001),minY=Math.floor(py),maxY=Math.floor(py+player.height-.001);
    for(let by=minY;by<=maxY;by++)for(let bx=minX;bx<=maxX;bx++)for(let bz=minZ;bz<=maxZ;bz++){const id=world.get(gkey(bx,by,bz));if(id!=null&&!NONSOLID_BLOCKS.has(id))return true;}return false;}
  const spawnPoint={x:CENTER,y:Y_MIN+3,z:CENTER};
  function computeSpawn(){ for(let y=Y_MAX;y>=Y_MIN;y--){ if(world.has(gkey(Math.floor(CENTER),y,Math.floor(CENTER)))){ spawnPoint.y=y+1; return; } } spawnPoint.y=Y_MIN+3; }
  computeSpawn();
  const hasSavedPos=!!(wdata.player&&typeof wdata.player.x==='number'&&typeof wdata.player.y==='number'&&typeof wdata.player.z==='number'&&wdata.player.y>=Y_MIN&&wdata.player.y<=Y_MAX);
  if(hasSavedPos)player.pos.set(wdata.player.x,wdata.player.y,wdata.player.z);
  else player.pos.set(spawnPoint.x,spawnPoint.y+1,spawnPoint.z);
  function snapToGround(){const px=Math.floor(player.pos.x),pz=Math.floor(player.pos.z),sy=Math.min(Y_MAX,Math.max(Y_MIN,Math.floor(player.pos.y)));
    /* 若出生在方块内部，先向上找第一个不碰撞的空位，绝不让玩家卡在地里 */
    if(collides(player.pos.x,player.pos.y,player.pos.z)){
      for(let y=sy;y<=Y_MAX+2;y++){if(!collides(player.pos.x,y,player.pos.z)){player.pos.y=y;player.velY=0;player.onGround=false;player.wasOnGround=false;player.fallMaxY=y;return;}}
      player.pos.set(spawnPoint.x,spawnPoint.y+2,spawnPoint.z);player.velY=0;player.onGround=false;player.fallMaxY=spawnPoint.y+2;return;
    }
    for(let y=sy;y>=Y_MIN;y--){if(world.has(gkey(px,y,pz))){const ty=y+1;if(!collides(player.pos.x,ty,player.pos.z)){player.pos.y=ty;player.velY=0;player.onGround=true;player.wasOnGround=true;player.fallMaxY=ty;return;}}}
    player.pos.set(spawnPoint.x,spawnPoint.y,spawnPoint.z);player.velY=0;player.onGround=true;player.wasOnGround=true;player.fallMaxY=spawnPoint.y;}
  snapToGround();
  /* 区块生成/网格/光照分帧执行，避免进入世界或跨区块时主线程卡死 */
  const genQueue=[],buildQueue=[];
  function queueChunkBuild(cx,cz){const id=chunkId(cx,cz);for(let i=0;i<buildQueue.length;i++)if(buildQueue[i][2]===id)return;buildQueue.push([cx,cz,id]);}
  for(const id of generated)rebuildChunkSky(id%CHUNKS,Math.floor(id/CHUNKS)); /* 初始区块生成完毕，建立天空高度 */
  function chunkInRadius(cx,cz){if(cx<0||cz<0||cx>=CHUNKS||cz>=CHUNKS)return false;const px=player.pos.x/CHUNK,pz=player.pos.z/CHUNK;const dx=(cx+.5)-px,dz=(cz+.5)-pz;return Math.sqrt(dx*dx+dz*dz)<=LOAD_RADIUS;}
  function updateVisibleChunks(force){
    for(let cz=0;cz<CHUNKS;cz++)for(let cx=0;cx<CHUNKS;cx++){
      if(!chunkInRadius(cx,cz))continue;
      const id=chunkId(cx,cz);
      if(!generated.has(id)){
        if(!genQueue.some(q=>q[2]===id))genQueue.push([cx,cz,id]);
        continue;
      }
      if(!chunks.has(id)||force)queueChunkBuild(cx,cz);
    }
    for(const [id,c] of [...chunks])if(!chunkInRadius(c.cx,c.cz)){for(const m of [c.mesh,c.glass]){if(!m)continue;scene.remove(m);m.geometry.dispose();}chunks.delete(id);}
  }
  function processChunkFrame(){
    /* 每帧最多 1 个区块生成 + 2 个区块网格，避免卡主线程 */
    let g=0,b=0;
    while(g<1&&genQueue.length){
      const q=genQueue.shift();
      if(generated.has(q[2])||!chunkInRadius(q[0],q[1]))continue;
      generateChunk(q[0],q[1]);generated.add(q[2]);g++;
      rebuildChunkSky(q[0],q[1]);
    }
    while(b<2&&buildQueue.length){
      const j=buildQueue.shift();
      if(chunks.has(j[2])||!chunkInRadius(j[0],j[1]))continue;
      buildChunkMesh(j[0],j[1]);b++;
    }
  }
  updateVisibleChunks(true);
  processChunkFrame();
  if(savedEntities){
    for(const e of savedEntities){
      if(!e||e.type!=='item')continue;
      const s=normStack({id:e.id,count:e.count,state:e.state,dur:e.dur});if(!s)continue;
      const d=spawnDrop(e.x,e.y,e.z,s,e.delay==null?.5:e.delay);
      if(d){d.ttl=Number(e.ttl)||300;d.pickupLock=2;}
    }
    savedEntities=null;
  }
  /* ================= 快捷栏与物品栏 UI ================= */
  function showItemName(id){const el=ui.itemNameEl;if(!el)return;el.textContent=id?stackName(id):'';el.classList.add('is-visible');clearTimeout(showItemName._t);showItemName._t=setTimeout(()=>el.classList.remove('is-visible'),1200);}
  function showHintText(text){const el=ui.itemNameEl;if(!el)return;el.textContent=text;el.classList.add('is-visible');clearTimeout(showItemName._t);showItemName._t=setTimeout(()=>el.classList.remove('is-visible'),1600);}
  let hbHold=null;
  function dropFromHotbar(i){
    const st=inv.hotbar[i];if(!st)return;
    const dir=new Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
    let dist=3.2;
    const closed=new Set(NONSOLID_BLOCKS);
    for(let d=1.2;d<=3.2;d+=0.2){
      const cx=Math.floor(player.pos.x+dir.x*d),cy=Math.floor(player.pos.y+1.0),cz=Math.floor(player.pos.z+dir.z*d);
      const id=world.get(gkey(cx,cy,cz));
      if(id!=null&&!closed.has(id)){dist=Math.max(1.2,d-0.35);break;}
    }
    const x=player.pos.x+dir.x*dist,y=player.pos.y+1.2,z=player.pos.z+dir.z*dist;
    const drop=spawnDrop(x,y,z,st,.4);
    if(drop)drop.pickupLock=2;
    inv.hotbar[i]=null;drawHotbar();syncSave();
  }
  function addDurBar(el,st){
    const max=itemMaxDurability(st.id);if(!max)return;
    const dur=itemDurValue(st);
    if(dur>=max)return;
    const bar=document.createElement('div');bar.className='mc-durbar';
    const fill=document.createElement('i');const f=Math.max(0,Math.min(1,dur/max));
    fill.style.width=(f*100)+'%';
    const r=Math.round(255*(1-f)),g=Math.round(230*f);
    fill.style.background='rgb('+r+','+g+',0)';
    bar.appendChild(fill);el.appendChild(bar);
  }
  function drawHotbar(){
    ui.hbTrack.innerHTML='';
    for(let i=0;i<INV_HOTBAR;i++){
      const st=inv.hotbar[i];
      const b=document.createElement('button');b.type='button';b.className='mc-slot'+(i===selectedSlot?' is-active':'');
      if(st){const ic=iconURL(st.id);if(ic)b.style.backgroundImage='url('+ic+')';if(st.count>1){const sp=document.createElement('span');sp.className='mc-slot__count';sp.textContent=st.count;b.appendChild(sp);}addDurBar(b,st);}
      let hbTimer=null,hbLong=false;
      b.addEventListener('pointerdown',e=>{
        e.preventDefault();hbLong=false;
        hbTimer=setTimeout(()=>{hbLong=true;hbTimer=null;},550);
      });
      const hbEnd=e=>{
        if(hbTimer){clearTimeout(hbTimer);hbTimer=null;}
        if(hbLong){hbLong=false;dropFromHotbar(i);return;}
        if(openUI&&pending&&!(pending.arr===inv.hotbar&&pending.idx===i)){const moved=applyMove(pending,{arr:inv.hotbar,idx:i,group:'hotbar',type:'inv'});if(moved){pending=null;lastTap=null;afterChange();}return;}
        selectedSlot=i;showItemName(st?st.id:0);drawHotbar();if(openUI)renderOpenUI();
      };
      b.addEventListener('pointerup',hbEnd);
      b.addEventListener('pointercancel',()=>{if(hbTimer){clearTimeout(hbTimer);hbTimer=null;}hbLong=false;});
      b.addEventListener('contextmenu',e=>e.preventDefault());
      ui.hbTrack.appendChild(b);
    }
  }
    function heartPath(ctx){
    ctx.beginPath();
    ctx.moveTo(10,18);
    ctx.bezierCurveTo(-2,9,2,0,10,6);
    ctx.bezierCurveTo(18,0,22,9,10,18);
    ctx.closePath();
  }
  function drawHeart(ctx,cx,cy,w,h,fill){
    ctx.save();ctx.translate(cx,cy);ctx.scale(w/20,h/18);
    heartPath(ctx);ctx.fillStyle='#3a3a3a';ctx.fill();
    if(fill!=='empty'){
      ctx.save();ctx.clip();ctx.fillStyle='#e53935';
      ctx.fillRect(0,0,fill==='half'?10:20,18);ctx.restore();
      ctx.fillStyle='rgba(255,255,255,.35)';ctx.beginPath();ctx.ellipse(6,5,2.5,1.5,-0.5,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function updateHearts(){
    const el=ui.hearts;if(!el)return;
    el.style.display=mode==='creative'?'none':'block';
    const hp=Math.max(0,Math.min(20,player.health));
    const w=30,h=28,gap=3,cols=10,rows=1;
    const W=cols*w+(cols-1)*gap, H=rows*h+(rows-1)*gap;
    if(el.tagName!=='CANVAS'){
      el.innerHTML='';
      const c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.style.width=W+'px';c.style.height=H+'px';
      const x=c.getContext('2d');x.scale(2,2);
      el.appendChild(c);
    }
    const c=el.firstChild,ctx=c.getContext('2d');
    ctx.clearRect(0,0,W,H);
    for(let i=0;i<10;i++){
      const col=i%cols,row=Math.floor(i/cols);
      const fill=hp>=(i+1)*2?'full':(hp===i*2+1?'half':'empty');
      drawHeart(ctx,col*(w+gap),row*(h+gap),w,h,fill);
    }
    positionHearts();
  }
  /* 把爱心居中放在“菜单按钮右缘”与“FPS 左缘”之间的空档里，自动避开 FPS */
  function positionHearts(){
    const el=ui.hearts;if(!el)return;
    const parent=el.offsetParent;if(!parent)return;
    const stageW=parent.clientWidth||window.innerHeight;
    const fps=ui.fpsEl, menu=document.getElementById('mcMenuBtn');
    const fpsW=(fps&&fps.offsetWidth)||100;
    const leftBound=(menu?menu.offsetLeft+menu.offsetWidth:62)+8;
    const rightBound=stageW-64-fpsW-8;
    const halfW=((el.firstChild&&parseFloat(el.firstChild.style.width))||0)/2;
    const minC=leftBound+halfW, maxC=rightBound-halfW;
    const center=maxC>=minC?Math.max(minC,Math.min(maxC,(leftBound+rightBound)/2)):minC;
    el.style.left=center+'px';el.style.transform='translateX(-50%)';
  }
function updateHpBar(){ if(ui.hpBar){ui.hpBar.style.display=mode==='creative'?'none':'block';} }
  /* ---- 配方 ---- */
  function gridHasShape(grid,size,shape){
    /* 检查 shape 指定的矩形（列数x行数）内，所有非空格组成的形状与配方 in 的格数匹配；
       简化为：在 2x2/3x3 网格中，把所有非空格按相对位置归一化，要求形状宽高与 shape 一致 */
    const filled=[];
    for(let i=0;i<grid.length;i++){if(grid[i])filled.push({x:i%size,y:Math.floor(i/size),id:grid[i].id});}
    if(!filled.length)return false;
    let minX=99,maxX=-1,minY=99,maxY=-1;
    for(const c of filled){minX=Math.min(minX,c.x);maxX=Math.max(maxX,c.x);minY=Math.min(minY,c.y);maxY=Math.max(maxY,c.y);}
    const w=maxX-minX+1,h=maxY-minY+1;
    return w===shape[0]&&h===shape[1];
  }
  /* 把 size×size 的 pattern 裁到最小外接矩形，支持非正方形（如木棍竖放 1×2），
     裁掉四周纯空行列后形状仍精确、内部空位仍要求为空。 */
  function patternCore(pattern){
    const size=Math.round(Math.sqrt(pattern.length||0));
    if(!size||size*size!==pattern.length)return null;
    let minX=size,maxX=-1,minY=size,maxY=-1;
    for(let i=0;i<pattern.length;i++){
      if(!pattern[i])continue;
      const x=i%size,y=Math.floor(i/size);
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
    }
    if(maxX<0)return null;
    const w=maxX-minX+1,h=maxY-minY+1,cells=new Array(w*h).fill(0);
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++)cells[(y-minY)*w+(x-minX)]=pattern[y*size+x];
    return {w,h,cells};
  }
  function matchPattern(grid,size,pattern){
    if(!pattern)return false;
    const core=patternCore(pattern);
    if(!core||core.w>size||core.h>size)return false;
    /* 在大网格中枚举核心形状的左上角偏移，形状之外必须全空 */
    for(let oy=0;oy<=size-core.h;oy++)for(let ox=0;ox<=size-core.w;ox++){
      let ok=true;
      for(let gy=0;gy<size&&ok;gy++)for(let gx=0;gx<size;gx++){
        const got=grid[gy*size+gx];
        const inX=gx>=ox&&gx<ox+core.w, inY=gy>=oy&&gy<oy+core.h;
        if(inX&&inY){
          const want=core.cells[(gy-oy)*core.w+(gx-ox)];
          if(want){ if(!got||got.id!==want){ok=false;break;} }
          else { if(got){ok=false;break;} }
        }else{ if(got){ok=false;break;} }
      }
      if(ok)return true;
    }
    return false;
  }
  function findCraftRecipe(grid,size){
    for(const r of CRAFT_RECIPES){
      if(r.size>size)continue;
      if(r.pattern){ if(matchPattern(grid,size,r.pattern))return {out:{id:r.out[0],count:r.out[1]}}; continue; }
      const cells={};let filled=0;
      for(const s of grid){ if(!s)continue; cells[s.id]=(cells[s.id]||0)+1; filled++; }
      let needCells=0,ok=true;
      for(const k in r.in){ needCells+=r.in[k]; if((cells[k]||0)<r.in[k]){ok=false;break;} }
      if(!ok||filled!==needCells)continue;
      for(const id in cells){ if(!r.in[id]){ok=false;break;} }
      if(!ok)continue;
      if(r.shape&&!gridHasShape(grid,size,r.shape))continue;
      return {out:{id:r.out[0],count:r.out[1]}};
    }
    return null;
  }
  function canAdd(id,count,state){
    let left=count,max=maxStack(id);const ref=state?{id,state}:null;
    if(max>1)for(const arr of [inv.hotbar,inv.main])for(const s of arr){if(canStack(s,ref))left-=Math.max(0,max-s.count);if(left<=0)return true;}
    for(const arr of [inv.hotbar,inv.main])for(const s of arr){if(!s)left-=max;if(left<=0)return true;}
    return left<=0;
  }
  function addToInventory(id,count,state){
    const max=maxStack(id);let left=count;const ref=state?{id,state}:null;
    if(max>1)for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){const s=arr[i];if(!canStack(s,ref)||s.count>=max)continue;const mv=Math.min(left,max-s.count);s.count+=mv;left-=mv;}
    for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){if(!arr[i]){const mv=Math.min(left,max);arr[i]=normStack({id,count:mv,state});left-=mv;}}
    return left;
  }
  function addStackToInventory(stack){
    const max=maxStack(stack.id);let left=stack.count;
    if(max>1)for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){const s=arr[i];if(!canStack(s,stack)||s.count>=max)continue;const mv=Math.min(left,max-s.count);s.count+=mv;left-=mv;}
    for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){if(!arr[i]){const mv=Math.min(left,max);arr[i]=cloneStack(stack);arr[i].count=mv;left-=mv;}}
    return left;
  }
  function playerSlotTargets(){const out=[];for(let i=0;i<INV_HOTBAR;i++)out.push({arr:inv.hotbar,idx:i});for(let i=0;i<INV_MAIN;i++)out.push({arr:inv.main,idx:i});return out;}
  function mainSlotTargets(){const out=[];for(let i=0;i<INV_MAIN;i++)out.push({arr:inv.main,idx:i});return out;}
  function hotbarSlotTargets(){const out=[];for(let i=0;i<INV_HOTBAR;i++)out.push({arr:inv.hotbar,idx:i});return out;}
  function returnCraft(arr){
    let left=false;
    for(let i=0;i<arr.length;i++){const s=arr[i];if(!s)continue;const rem=addToInventory(s.id,s.count);if(rem<=0)arr[i]=null;else{s.count=rem;left=true;}}
    return left;
  }
  /* ---- 掉落物 ---- */
  function dropTexture(id,count){
    const key=id+'_'+count;let t=dropTexCache.get(key);if(t)return t;
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.imageSmoothingEnabled=false;
    const {tile,face}=iconTileFor(id);
    if(tile){x.drawImage(tileCanvas(tile,face),0,0,16,16,4,4,56,56);}
    if(count>1){x.font='bold 22px GNUUnifont, sans-serif';x.textAlign='right';x.textBaseline='bottom';x.lineWidth=4;x.strokeStyle='#000';x.strokeText(String(count),61,61);x.fillStyle='#fff';x.fillText(String(count),61,61);}
    t=new CanvasTexture(c);t.magFilter=NearestFilter;t.minFilter=NearestFilter;t.generateMipmaps=false;t.colorSpace=SRGBColorSpace;dropTexCache.set(key,t);return t;
  }
  function spawnDrop(x,y,z,stack,delay){
    if(!chunkLoadedAt(x,z))return null;
    const s=cloneStack(stack);if(!s)return null;
    const mat=new SpriteMaterial({map:dropTexture(s.id,s.count),transparent:true,alphaTest:.05,depthWrite:false});
    const sp=new Sprite(mat);sp.scale.set(.62,.62,1);sp.position.set(x,y,z);scene.add(sp);
    const d={x,y,z,stack:s,delay:delay==null?.5:delay,age:0,vy:0,sprite:sp,mat,baseY:y,ttl:300,pickupLock:0};drops.push(d);return d;
  }
  function chunkLoadedAt(x,z){
    const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK);
    return chunks.has(chunkId(cx,cz));
  }
  function removeDrop(d){const i=drops.indexOf(d);if(i>=0)drops.splice(i,1);scene.remove(d.sprite);if(d.mat)d.mat.dispose();}
  function refreshDropSprite(d){
    const old=d.mat.map;d.mat.map=dropTexture(d.stack.id,d.stack.count);d.mat.needsUpdate=true;if(old&&old!==d.mat.map){/* 缓存纹理保留 */} 
  }
  function dropSupportY(x,z,refY){
    const bx=Math.floor(x),bz=Math.floor(z);
    for(let y=Math.min(Y_MAX,Math.floor(refY));y>=Y_MIN;y--){
      const id=world.get(gkey(bx,y,bz));
      if(id!=null&&!NONSOLID_BLOCKS.has(id))return y+1.35;
    }
    return Y_MIN+0.35;
  }
  function updateDrops(dt){
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];
      if(!chunkLoadedAt(d.x,d.z)){removeDrop(d);continue;}
      d.age+=dt;if(d.delay>0)d.delay-=dt;if(d.pickupLock>0)d.pickupLock-=dt;d.ttl-=dt;
      if(d.ttl<=0){removeDrop(d);continue;}
      if(d.delay<=0){
        d.vy=(typeof d.vy==='number'?d.vy:0)-20*dt;
        const ny=d.y+d.vy*dt,gy=dropSupportY(d.x,d.z,d.y);
        if(ny<=gy){d.y=gy;d.vy=0;}
        else d.y=ny;
      }
      d.sprite.position.y=d.y+(d.vy===0?Math.sin(d.age*2.2)*0.06:0);
      d.mat.rotation=Math.sin(d.age*1.5)*0.35;
    }
    /* 合并同类 */
    for(let i=0;i<drops.length;i++)for(let j=i+1;j<drops.length;j++){
      const a=drops[i],b=drops[j];if(!a||!b)continue;if(!canStack(a.stack,b.stack))continue;
      const dist=Math.hypot(a.x-b.x,a.z-b.z);if(dist>0.8)continue;
      const max=maxStack(a.stack.id);if(a.stack.count+b.stack.count<=max){a.stack.count+=b.stack.count;refreshDropSprite(a);removeDrop(b);j--;}
    }
    /* 拾取 */
    const px=player.pos.x,py=player.pos.y+0.9,pz=player.pos.z;
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];if(d.delay>0||d.pickupLock>0)continue;
      const dist=Math.hypot(d.x-px,d.y-py,d.z-pz);if(dist>1.5)continue;
      const rem=addStackToInventory(d.stack);
      if(rem<=0){removeDrop(d);drawHotbar();}
      else if(rem<d.stack.count){d.stack.count=rem;refreshDropSprite(d);drawHotbar();}
    }
  }
  /* ---- 容器 ---- */
  function getContainer(key,type){
    let c=containers.get(key);
    if(!c){const size=type==='furnace'?3:27;c={type,slots:new Array(size).fill(null),burn:0,burnMax:0,cook:0};containers.set(key,c);}
    return c;
  }
  function openInventoryPanel(){
    openUI={type:mode==='creative'?'creative':'inventory',cat:0};
    ui.inventory.hidden=false;ui.bagBtn.classList.add('is-open');setPaused(true);renderOpenUI();
  }
  function openChest(x,y,z){
    const key=gkey(x,y,z);const c1=getContainer(key,'chest');
    openUI={type:'chest',key,viewArr:c1.slots,container:c1,sync(){}};
    ui.inventory.hidden=false;ui.bagBtn.classList.add('is-open');setPaused(true);renderOpenUI();
  }
  function openFurnace(x,y,z){
    const key=gkey(x,y,z);const c=getContainer(key,'furnace');
    openUI={type:'furnace',key,container:c,viewArr:c.slots,sync(){}};
    ui.inventory.hidden=false;ui.bagBtn.classList.add('is-open');setPaused(true);renderOpenUI();
  }
  function openTable(){
    openUI={type:'table',viewArr:craft3};
    ui.inventory.hidden=false;ui.bagBtn.classList.add('is-open');setPaused(true);renderOpenUI();
  }
  function closeUI(){
    if(!openUI)return;
    if(openUI.type==='chest'&&openUI.sync)openUI.sync();
    if(openUI.type==='inventory'){if(returnCraft(craft2))showHintText('物品栏已满，合成格物品已保留');}
    if(openUI.type==='table'){if(returnCraft(craft3))showHintText('物品栏已满，合成格物品已保留');}
    openUI=null;pending=null;lastTap=null;if(splitState){if(splitState.el)splitState.el.remove();splitState=null;}
    if(typeof closeRecipeBook==='function')closeRecipeBook();
    ui.inventory.hidden=true;ui.bagBtn.classList.remove('is-open');setPaused(false);drawHotbar();syncSave();
  }
  /* ---- UI 渲染 ---- */
  function buildPanelShell(title){
    const panel=ui.invPanel;panel.innerHTML='';
    const head=document.createElement('div');head.className='mc-panel-head';
    const t=document.createElement('div');t.className='mc-panel-title';t.textContent=title||'';
    const x=document.createElement('button');x.type='button';x.className='mc-panel-close';x.textContent='×';
    x.addEventListener('pointerup',e=>{e.preventDefault();closeUI();});
    head.appendChild(t);head.appendChild(x);panel.appendChild(head);
    return panel;
  }
  function addSlotRow(parent,slots,size,cls){
    const grid=document.createElement('div');grid.className='mc-slot-grid '+(cls||'');grid.style.setProperty('--s',size+'px');
    for(const slot of slots){
      const el=document.createElement('button');el.type='button';el.className='mc-slot2';
      const st=slot.arr?slot.arr[slot.idx]:null;
      if(st&&st.id){const ic=iconURL(st.id);if(ic)el.style.backgroundImage='url('+ic+')';if(st.count>1&&slot.type!=='creative'){const sp=document.createElement('span');sp.className='mc-slot2__count';sp.textContent=st.count;el.appendChild(sp);}addDurBar(el,st);}
      if(isSlotSelected(slot))el.classList.add('is-sel');
      bindSlot(el,slot);grid.appendChild(el);
    }
    parent.appendChild(grid);return grid;
  }
  function makeSlot(arr,idx,group,type,role){return {arr,idx,group:group||'player',type:type||'inv',role:role||''};}
  function rightStorageColumn(size,cols){
    const wrap=document.createElement('div');wrap.className='mc-inv-right';
    const lab=document.createElement('div');lab.className='mc-sub-title';lab.textContent='物品栏';wrap.appendChild(lab);
    const mainSlots=[];for(let i=0;i<INV_MAIN;i++)mainSlots.push(makeSlot(inv.main,i,'player','inv'));
    const scroll=document.createElement('div');scroll.className='mc-inv-scroll';
    const grid=document.createElement('div');grid.className='mc-slot-grid';grid.style.setProperty('--s',size+'px');
    grid.style.gridTemplateColumns='repeat('+(cols||6)+',var(--s))';
    for(const slot of mainSlots){
      const el=document.createElement('button');el.type='button';el.className='mc-slot2';
      const st=slot.arr[slot.idx];
      if(st&&st.id){const ic=iconURL(st.id);if(ic)el.style.backgroundImage='url('+ic+')';if(st.count>1){const sp=document.createElement('span');sp.className='mc-slot2__count';sp.textContent=st.count;el.appendChild(sp);}addDurBar(el,st);}
      if(isSlotSelected(slot))el.classList.add('is-sel');
      bindSlot(el,slot);grid.appendChild(el);
    }
    scroll.appendChild(grid);wrap.appendChild(scroll);
    const hbSlots=[];for(let i=0;i<INV_HOTBAR;i++)hbSlots.push(makeSlot(inv.hotbar,i,'hotbar','inv'));
    const hbGrid=addSlotRow(wrap,hbSlots,size,'mc-grid5');
    hbGrid.style.marginTop='8px';
    return wrap;
  }
  function renderInventoryPanel(){
    const panel=buildPanelShell('');panel.style.setProperty('--s','48px');
    const cols=document.createElement('div');cols.className='mc-inv-cols';
    const left=document.createElement('div');left.className='mc-inv-col mc-inv-left';
    const cLab=document.createElement('div');cLab.className='mc-sub-title';cLab.textContent='合成';left.appendChild(cLab);
    const cSlots=[];for(let i=0;i<4;i++)cSlots.push(makeSlot(craft2,i,'craft','inv'));
    addSlotRow(left,cSlots,48,'mc-grid2');
    const down=document.createElement('div');down.className='mc-craft-arrow mc-craft-arrow--down';down.textContent='↓';left.appendChild(down);
    addSlotRow(left,[{arr:result2,idx:0,group:'result',type:'result'}],48,'mc-grid1');
    left.appendChild(makeBookBtn());
    cols.appendChild(left);
    cols.appendChild(rightStorageColumn(48,5));
    panel.appendChild(cols);
  }
  function renderCreativePanel(){
    const panel=buildPanelShell('');panel.style.setProperty('--s','48px');
    const cols=document.createElement('div');cols.className='mc-creative-cols';
    const left=document.createElement('div');left.className='mc-creative-left';
    const tabs=document.createElement('div');tabs.className='mc-tabs';
    CREATIVE_CATS.forEach((cat,i)=>{
      const b=document.createElement('button');b.type='button';b.className='mc-tab mc-tab--icon'+(openUI.cat===i?' is-active':'');
      const ic=iconURL(cat.items[0]);if(ic){b.style.backgroundImage='url('+ic+')';b.style.backgroundSize='contain';b.style.backgroundRepeat='no-repeat';b.style.backgroundPosition='center';}
      b.title=cat.name;b.setAttribute('aria-label',cat.name);
      b.addEventListener('pointerup',e=>{e.preventDefault();openUI.cat=i;renderOpenUI();});
      tabs.appendChild(b);
    });
    left.appendChild(tabs);
    const list=document.createElement('div');list.className='mc-creative-list';
    const cat=CREATIVE_CATS[openUI.cat]||CREATIVE_CATS[0];
    if(!cat.items.length){const empty=document.createElement('div');empty.className='mc-empty';empty.textContent='（此分类暂无物品）';list.appendChild(empty);}
    const grid=document.createElement('div');grid.className='mc-slot-grid';grid.style.setProperty('--s','48px');grid.style.gridTemplateColumns='repeat(5,var(--s))';
    for(const id of cat.items){const slot={arr:[{id,count:maxStack(id)}],idx:0,type:'creative',group:'creative',id};const el=document.createElement('button');el.type='button';el.className='mc-slot2'+(isSlotSelected(slot)?' is-sel':'');const ic=iconURL(id);if(ic)el.style.backgroundImage='url('+ic+')';bindSlot(el,slot);grid.appendChild(el);}
    list.appendChild(grid);left.appendChild(list);
    cols.appendChild(left);
    cols.appendChild(rightStorageColumn(48,5));
    panel.appendChild(cols);
  }
  function renderChestPanel(){
    const panel=buildPanelShell('');const size=48;panel.style.setProperty('--s',size+'px');
    const cols=document.createElement('div');cols.className='mc-inv-cols';
    const left=document.createElement('div');left.className='mc-inv-col mc-inv-left';
    const title=document.createElement('div');title.className='mc-sub-title';title.textContent='箱子';left.appendChild(title);
    const cSlots=[];for(let i=0;i<openUI.viewArr.length;i++)cSlots.push(makeSlot(openUI.viewArr,i,'chest','inv'));
    const cGrid=document.createElement('div');cGrid.className='mc-slot-grid';cGrid.style.setProperty('--s',size+'px');
    cGrid.style.gridTemplateColumns='repeat(5,var(--s))';
    for(const slot of cSlots){
      const el=document.createElement('button');el.type='button';el.className='mc-slot2'+(isSlotSelected(slot)?' is-sel':'');
      const st=slot.arr[slot.idx];
      if(st&&st.id){const ic=iconURL(st.id);if(ic)el.style.backgroundImage='url('+ic+')';if(st.count>1){const sp=document.createElement('span');sp.className='mc-slot2__count';sp.textContent=st.count;el.appendChild(sp);}addDurBar(el,st);}
      bindSlot(el,slot);cGrid.appendChild(el);
    }
    const cScroll=document.createElement('div');cScroll.className='mc-inv-scroll';cScroll.appendChild(cGrid);left.appendChild(cScroll);
    cols.appendChild(left);
    cols.appendChild(rightStorageColumn(48,5));
    panel.appendChild(cols);
  }
  function renderFurnacePanel(){
    const panel=buildPanelShell('熔炉');panel.style.setProperty('--s','48px');
    const c=openUI.container;
    const cols=document.createElement('div');cols.className='mc-inv-cols';
    const left=document.createElement('div');left.className='mc-inv-col mc-inv-left';
    const row=document.createElement('div');row.className='mc-furnace-top';
    const col=document.createElement('div');col.className='mc-furnace-col';
    const inRow=addSlotRow(col,[makeSlot(c.slots,0,'furnace','inv','in')],48,'mc-grid1');
    const flame=document.createElement('div');flame.className='mc-flame';const flameFill=document.createElement('div');flameFill.className='mc-flame__fill';flame.appendChild(flameFill);col.appendChild(flame);
    const fuelRow=addSlotRow(col,[makeSlot(c.slots,1,'furnace','inv','fuel')],48,'mc-grid1');
    row.appendChild(col);
    const prog=document.createElement('div');prog.className='mc-progress';const progFill=document.createElement('div');progFill.className='mc-progress__fill';prog.appendChild(progFill);row.appendChild(prog);
    const outWrap=document.createElement('div');outWrap.className='mc-furnace-out';
    const outRow=addSlotRow(outWrap,[makeSlot(c.slots,2,'furnace','inv','out')],48,'mc-grid1');row.appendChild(outWrap);
    inRow.querySelector('.mc-slot2').dataset.fslot='0';
    fuelRow.querySelector('.mc-slot2').dataset.fslot='1';
    outRow.querySelector('.mc-slot2').dataset.fslot='2';
    left.appendChild(row);
    left.appendChild(makeBookBtn());
    cols.appendChild(left);
    cols.appendChild(rightStorageColumn(48,5));
    panel.appendChild(cols);
    openUI.furnaceBars={flame:flameFill,prog:progFill};
  }
  function renderTablePanel(){
    const panel=buildPanelShell('工作台');panel.style.setProperty('--s','48px');
    const cols=document.createElement('div');cols.className='mc-inv-cols';
    const left=document.createElement('div');left.className='mc-inv-col mc-inv-left';
    const top=document.createElement('div');top.className='mc-table-top';
    const cSlots=[];for(let i=0;i<9;i++)cSlots.push(makeSlot(craft3,i,'craft','inv'));
    addSlotRow(top,cSlots,48,'mc-grid3');
    const td=document.createElement('div');td.className='mc-craft-arrow mc-craft-arrow--down';td.textContent='↓';top.appendChild(td);
    addSlotRow(top,[{arr:result3,idx:0,group:'result',type:'result'}],48,'mc-grid1');
    left.appendChild(top);
    left.appendChild(makeBookBtn());
    cols.appendChild(left);
    cols.appendChild(rightStorageColumn(48,5));
    panel.appendChild(cols);
  }
  let panelScrollMoved=false;
  /* 全局单例滚动手势：pointermove/up 挂在 window 上，手指滑出列表范围也不中断，滚动更流畅、能滑到底。
     触控的隐式指针捕获落在起始槽位上，事件会冒泡到 window，因此这里一定收得到。 */
  let scrollEl=null,scrollPid=null,scrollLastX=0,scrollLastY=0,scrollMoved=false;
  window.addEventListener('pointermove',e=>{
    if(!scrollEl||e.pointerId!==scrollPid)return;
    if(splitState)return; /* 正在滑动选数量时不滚动 */
    const cdX=e.clientX-scrollLastX,cdY=e.clientY-scrollLastY;
    /* 外层 stage 恒定 rotate(90deg)（顺时针），手指横向滑动 cdX 即列表滚动方向。 */
    if(!scrollMoved&&Math.hypot(cdX,cdY)<6)return;
    scrollMoved=true;panelScrollMoved=true;
    scrollEl.scrollTop+=cdX*3;
    scrollLastX=e.clientX;scrollLastY=e.clientY;
  });
  const endPanelScroll=e=>{ if(e.pointerId!==scrollPid)return;scrollPid=null;scrollEl=null; };
  window.addEventListener('pointerup',endPanelScroll);
  window.addEventListener('pointercancel',endPanelScroll);
  function bindPanelScroll(root){
    root.querySelectorAll('.mc-inv-scroll,.mc-creative-list,.mc-rb-scroll').forEach(el=>{
      if(el._mcScrollBound)return;el._mcScrollBound=true;
      el.addEventListener('pointerdown',e=>{
        if(e.target&&e.target.closest&&e.target.closest('.mc-tab'))return;
        scrollEl=el;scrollPid=e.pointerId;scrollLastX=e.clientX;scrollLastY=e.clientY;
        scrollMoved=false;panelScrollMoved=false;
      });
    });
  }
  function refreshResultSlots(){
    const r2=findCraftRecipe(craft2,2);
    result2[0]=r2?{id:r2.out.id,count:r2.out.count}:null;
    const r3=findCraftRecipe(craft3,3);
    result3[0]=r3?{id:r3.out.id,count:r3.out.count}:null;
  }
  function renderOpenUI(){
    if(!openUI)return;
    /* 重建面板会清空滚动位置，记录各滚动容器的 scrollTop，渲染后恢复 */
    const scrolls=ui.invPanel.querySelectorAll('.mc-inv-scroll,.mc-creative-list');
    const saved=[];
    for(const s of scrolls)saved.push({right:!!s.closest('.mc-inv-right'),cls:s.className,top:s.scrollTop});
    refreshResultSlots();
    if(openUI.type==='inventory')renderInventoryPanel();
    else if(openUI.type==='creative')renderCreativePanel();
    else if(openUI.type==='chest')renderChestPanel();
    else if(openUI.type==='furnace')renderFurnacePanel();
    else if(openUI.type==='table')renderTablePanel();
    const after=ui.invPanel.querySelectorAll('.mc-inv-scroll,.mc-creative-list');
    for(let i=0;i<after.length&&i<saved.length;i++){
      if(after[i].className===saved[i].cls&&!!after[i].closest('.mc-inv-right')===saved[i].right)after[i].scrollTop=saved[i].top;
    }
    bindPanelScroll(ui.invPanel);
  }
  /* ---- 配方书（第二层）：select / detail 两态，区分熔炉与工作台 ---- */
  const rbRoot=document.getElementById('mcRecipeBook'), rbPanel=document.getElementById('mcRecipeBookPanel');
  let rbState=null; /* {mode:'craft'|'smelt', view:'select'|'detail', id, page} */
  function makeBookBtn(){
    const b=document.createElement('button');b.type='button';b.className='mc-recipebook-btn';b.textContent='配方书';
    b.addEventListener('pointerup',e=>{e.preventDefault();openRecipeBook('all');});
    return b;
  }
  function invHasId(id){
    for(const arr of [inv.hotbar,inv.main])for(const s of arr)if(s&&s.id===id)return true;
    return false;
  }
  function recipeBookIds(){
    /* 无条件显示所有配方产物：合成 + 熔炼混合 */
    const set=new Set([...CRAFT_BY_OUT.keys(),...SMELT_BY_OUT.keys()]);
    /* 优先推荐身上物品可用到的 */
    const have=[],rest=[];
    for(const id of set){
      let can=false;
      const ins=SMELT_BY_OUT.get(id)||[];
      if(ins.some(k=>invHasId(k)))can=true;
      const rs=CRAFT_BY_OUT.get(id)||[];
      if(rs.some(r=>Object.keys(r.in).every(k=>invHasId(Number(k)))))can=true;
      (can?have:rest).push(id);
    }
    return have.concat(rest);
  }
  function openRecipeBook(mode){
    rbState={mode,view:'select',id:null,page:0};
    rbRoot.hidden=false;renderRecipeBook();
  }
  function closeRecipeBook(){ rbState=null;rbRoot.hidden=true;rbPanel.innerHTML=''; }
  rbRoot.addEventListener('pointerdown',e=>{ if(e.target===rbRoot)closeRecipeBook(); });
  function renderRecipeBook(){
    if(!rbState)return;
    rbPanel.innerHTML='';
    const head=document.createElement('div');head.className='mc-rb-head';
    if(rbState.view==='detail'){
      const back=document.createElement('button');back.type='button';back.className='mc-rb-back';back.textContent='<';
      back.addEventListener('pointerup',e=>{e.preventDefault();rbState.view='select';rbState.page=0;renderRecipeBook();});
      head.appendChild(back);
    }
    const title=document.createElement('div');title.className='mc-rb-title';
    title.textContent=rbState.view==='detail'?'配方详情':'配方书';
    head.appendChild(title);
    const close=document.createElement('button');close.type='button';close.className='mc-rb-close';close.textContent='×';
    close.addEventListener('pointerup',e=>{e.preventDefault();closeRecipeBook();});
    head.appendChild(close);
    rbPanel.appendChild(head);
    if(rbState.view==='select')renderRBSelect();else renderRBDetail();
    bindPanelScroll(rbPanel);
  }
  function rbItemBtn(id,onClick){
    const b=document.createElement('button');b.type='button';b.className='mc-rb-item';
    const ic=iconURL(id);if(ic)b.style.backgroundImage='url('+ic+')';
    b.title=stackName(id);
    b.addEventListener('pointerup',e=>{e.preventDefault();onClick();});
    return b;
  }
  function renderRBSelect(){
    const scroll=document.createElement('div');scroll.className='mc-rb-scroll';
    const ids=recipeBookIds();
    const grid=document.createElement('div');grid.className='mc-rb-grid';
    for(const id of ids)grid.appendChild(rbItemBtn(id,()=>{rbState.view='detail';rbState.id=id;rbState.page=0;renderRecipeBook();}));
    if(!ids.length){const emp=document.createElement('div');emp.className='mc-rb-empty';emp.textContent='（暂无配方）';scroll.appendChild(emp);}
    else scroll.appendChild(grid);
    rbPanel.appendChild(scroll);
  }
  function rbResultCell(out){
    const oc=document.createElement('div');oc.className='mc-rb-cell';
    const oid=Array.isArray(out)?out[0]:out, ocnt=Array.isArray(out)?out[1]:1;
    const ic=iconURL(oid);if(ic)oc.style.backgroundImage='url('+ic+')';
    if(ocnt>1){const sp=document.createElement('span');sp.className='mc-rb-cell__count';sp.textContent=ocnt;oc.appendChild(sp);}
    return oc;
  }
  function rbFurnaceCard(rs){
    const card=document.createElement('div');card.className='mc-rb-recipe';
    const row=document.createElement('div');row.className='mc-rb-smelt';
    const left=document.createElement('div');left.className='mc-rb-smelt-left';
    const coal=document.createElement('div');coal.className='mc-rb-cell';
    const cic=iconURL(2500);if(cic)coal.style.backgroundImage='url('+cic+')';
    const flame=document.createElement('div');flame.className='mc-rb-flame';flame.appendChild(document.createElement('i'));
    const ore=document.createElement('div');ore.className='mc-rb-cell';
    const oic=iconURL(rs.in);if(oic)ore.style.backgroundImage='url('+oic+')';
    coal.style.gridColumn='1';coal.style.gridRow='2';
    flame.style.gridColumn='2';flame.style.gridRow='1 / span 2';flame.style.height='100%';
    ore.style.gridColumn='3';ore.style.gridRow='1';
    left.appendChild(coal);left.appendChild(flame);left.appendChild(ore);row.appendChild(left);
    const prog=document.createElement('div');prog.className='mc-rb-smelt-prog';prog.appendChild(document.createElement('i'));row.appendChild(prog);
    row.appendChild(rbResultCell(rs.out));card.appendChild(row);
    return card;
  }
  function rbRecipeCard(rs){
    if(rs.smelt)return rbFurnaceCard(rs);
    const card=document.createElement('div');card.className='mc-rb-recipe';
    /* 合成配方统一以 3x3 网格展示（即使徒手 2x2 可合成） */
    const size=3, pat=rs.pattern||null, psize=Math.round(Math.sqrt((pat||[]).length||0));
    const grid=document.createElement('div');grid.className='mc-rb-grid-static';grid.style.gridTemplateColumns='repeat(3,36px)';
    for(let i=0;i<9;i++){
      const cell=document.createElement('div');cell.className='mc-rb-cell';
      if(pat&&psize>0){
        const py=Math.floor(i/3),px=i%3;
        const oy=py-Math.floor((3-psize)/2),ox=px-Math.floor((3-psize)/2);
        if(ox>=0&&ox<psize&&oy>=0&&oy<psize){
          const v=pat[oy*psize+ox];
          if(v){const ic=iconURL(v);if(ic)cell.style.backgroundImage='url('+ic+')';}
        }
      }
      grid.appendChild(cell);
    }
    card.appendChild(grid);
    const out=document.createElement('div');out.className='mc-rb-out';
    const arr=document.createElement('span');arr.className='mc-rb-outarrow';arr.textContent='↓';out.appendChild(arr);
    out.appendChild(rbResultCell(rs.out));card.appendChild(out);
    return card;
  }
  function renderRBDetail(){
    const detail=document.createElement('div');detail.className='mc-rb-detail';
    const id=rbState.id;
    const name=document.createElement('div');name.className='mc-rb-title';name.textContent=stackName(id);
    detail.appendChild(name);
    const wrap=document.createElement('div');wrap.className='mc-rb-recipes';
    let cards=[];
    /* 合成配方 + 熔炼配方一起显示 */
    cards=(CRAFT_BY_OUT.get(id)||[]).map(r=>({size:r.size,pattern:r.pattern,out:r.out}));
    for(const k of (SMELT_BY_OUT.get(id)||[]))cards.push({smelt:true,in:k,out:id});
    if(!cards.length){const none=document.createElement('div');none.className='mc-rb-none';none.textContent='没有配方';detail.appendChild(none);rbPanel.appendChild(detail);return;}
    const per=2,pages=Math.ceil(cards.length/per),p=Math.min(rbState.page,pages-1);rbState.page=p;
    if(pages>1){
      const left=document.createElement('div');left.className='mc-rb-arrow';left.textContent='<';
      left.addEventListener('pointerup',e=>{e.preventDefault();rbState.page=(p-1+pages)%pages;renderRecipeBook();});
      wrap.appendChild(left);
    }else wrap.style.justifyContent='center';
    wrap.appendChild(rbRecipeCard(cards[p*per]));
    if(cards[p*per+1])wrap.appendChild(rbRecipeCard(cards[p*per+1]));
    if(pages>1){
      const right=document.createElement('div');right.className='mc-rb-arrow';right.textContent='>';
      right.addEventListener('pointerup',e=>{e.preventDefault();rbState.page=(p+1)%pages;renderRecipeBook();});
      wrap.appendChild(right);
    }
    detail.appendChild(wrap);
    rbPanel.appendChild(detail);
  }
  /* ---- 槽位交互 ---- */
  function bindSlot(el,slot){
    let timer=null,longFired=false,downX=0,downY=0,moved=false,pid=null;
    el.addEventListener('pointerdown',e=>{
      if(splitState)return;
      pid=e.pointerId;longFired=false;moved=false;downX=e.clientX;downY=e.clientY;
      const s=slot.arr?slot.arr[slot.idx]:null;
      if(!s||s.count<=1||slot.type==='result'||slot.type==='creative'||slot.role==='out')return;
      timer=setTimeout(()=>{longFired=true;startSplit(slot,e.clientX,e.clientY,el);},300);
    });
    el.addEventListener('pointermove',e=>{
      if(splitState&&splitState.slot===slot){updateSplit(e.clientX,e.clientY);return;}
      if(panelScrollMoved){moved=true;if(timer){clearTimeout(timer);timer=null;}return;}
      if(Math.hypot(e.clientX-downX,e.clientY-downY)>8){moved=true;if(timer){clearTimeout(timer);timer=null;}}
    });
    const end=e=>{
      if(e.pointerId!==pid)return;pid=null;
      if(timer){clearTimeout(timer);timer=null;}
      if(splitState&&splitState.slot===slot){endSplit();return;}
      if(longFired)return;
      if(!moved&&!panelScrollMoved)onSlotTap(slot);
      panelScrollMoved=false;
    };
    ['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,end));
  }
  function startSplit(slot,clientX,clientY,slotEl){
    const s=slot.arr[slot.idx];if(!s||s.count<=1)return;
    const max=s.count,init=Math.ceil(max/2);
    const el=document.createElement('div');el.className='mc-split';
    const lab=document.createElement('div');lab.className='mc-split__label';lab.textContent=init;
    const track=document.createElement('div');track.className='mc-split__track';
    const fill=document.createElement('div');fill.className='mc-split__fill';track.appendChild(fill);
    el.appendChild(lab);el.appendChild(track);
    const panel=ui.invPanel;
    const slotWidth=parseFloat(getComputedStyle(panel).getPropertyValue('--s'))||38;
    const width=Math.max(120,slotWidth*3);
    el.style.width=width+'px';
    const slotDom=slotEl||lastDownSlotEl;
    if(slotDom){
      const cx=slotDom.offsetLeft+slotDom.offsetWidth/2;
      const top=slotDom.offsetTop-slotDom.offsetHeight-16;
      el.style.left=Math.max(4,Math.min(panel.clientWidth-width-4,cx-width/2))+'px';
      el.style.top=Math.max(4,top)+'px';
    }
    panel.appendChild(el);
    splitState={slot,max,init,value:init,startX:clientX,startY:clientY,el,fill,lab,width};
    updateSplit(clientX,clientY);
  }
  function updateSplit(clientX,clientY){
    if(!splitState)return;
    /* 外层旋转 90°，数量选择取屏幕位移较大的轴，左右/上下滑动都能调数量 */
    const ddx=clientX-splitState.startX, ddy=clientY-splitState.startY;
    const dx=Math.abs(ddx)>=Math.abs(ddy)?ddx:ddy;
    const range=Math.max(1,splitState.width);
    let v=Math.round(splitState.init+(dx/range)*(splitState.max-1));
    v=Math.max(1,Math.min(splitState.max,v));
    splitState.value=v;
    splitState.lab.textContent=v;
    splitState.fill.style.width=((v/splitState.max)*100)+'%';
  }
  function endSplit(){
    if(!splitState)return;
    const st=splitState;splitState=null;
    if(st.el)st.el.remove();
    const s=st.slot.arr[st.slot.idx];
    if(s&&s.count>1){pending={arr:st.slot.arr,idx:st.slot.idx,id:s.id,count:Math.min(st.value,s.count),time:performance.now()};lastTap=null;}
    renderOpenUI();
  }
  let lastDownSlotEl=null;
  /* 单一选中判定：创造列表与玩家物品栏互斥高亮，绝不会同时黄框 */
  function isSlotSelected(slot){
    if(!pending)return false;
    if(slot.type==='creative')return !!pending.fromCreative&&pending.id===slot.id;
    if(pending.fromCreative)return false;
    return pending.arr===slot.arr&&pending.idx===slot.idx;
  }
  function onSlotTap(slot){
    const arr=slot.arr;if(!arr)return;
    const s=arr[slot.idx];
    const isOutput=slot.type==='result'||slot.role==='out';
    if(pending){
      if(pending.arr===arr&&pending.idx===slot.idx){
        const now=performance.now();
        if(lastTap&&lastTap.arr===arr&&lastTap.idx===slot.idx&&now-lastTap.time<=300){pending=null;lastTap=null;quickMove(slot);renderOpenUI();return;}
        pending=null;renderOpenUI();return;
      }
      /* 创造列表作为目标：把手中（来自物品栏的）物品销毁 */
      if(slot.type==='creative'){
        if(pending.fromCreative){
          if(pending.id===slot.id){pending=null;lastTap=null;giveCreative(slot.id);return;}
          pending={arr,idx:slot.idx,id:slot.id,count:s?s.count:1,time:performance.now(),fromCreative:true};
          lastTap={arr,idx:slot.idx,time:performance.now()};renderOpenUI();return;
        }
        const src=pending.arr[pending.idx];
        if(src){const cnt=Math.min(pending.count,src.count);src.count-=cnt;if(src.count<=0)pending.arr[pending.idx]=null;afterChange();}
        pending=null;lastTap=null;return;
      }
      if(isOutput){
        /* 已选中别的物品时点输出：把产物收入物品栏，保持原选中不变 */
        if(s){
          const p=slot.type==='result'?takeResult():takeFurnaceOutput();
          if(p){drawHotbar();renderOpenUI();syncSave();}
        }
        return;
      }
      const moved=applyMove(pending,slot);
      if(moved){pending=null;lastTap=null;afterChange();}
      return;
    }
    if(!s)return;
    pending={arr,idx:slot.idx,id:s.id,count:s.count,time:performance.now(),fromCreative:slot.type==='creative'};
    lastTap={arr,idx:slot.idx,time:performance.now()};
    renderOpenUI();
  }
  function applyMove(pending,slot){
    const srcArr=pending.arr,si=pending.idx,dstArr=slot.arr,di=slot.idx;
    if(!srcArr||!dstArr)return false;
    /* 输出槽不是合法目标，防止物品被塞进去后被刷新覆盖 */
    if(slot.type==='result'||slot.role==='out')return false;
    const src=srcArr[si];if(!src||src.id!==pending.id)return false;
    const count=Math.min(pending.count,src.count);
    const srcCreative=pending.fromCreative; // 来源：创造列表（无限源，不扣源）
    const dstCreative=slot.type==='creative'; // 目标：创造列表 -> 销毁
    if(srcArr===dstArr&&si===di)return false;
    /* 燃料/原料槽只允许放合法物品；结果槽和输出槽可正常作为移动来源或目标 */
    if(slot.role==='fuel'&&!FUEL_VALUES.has(pending.id))return false;
    if(slot.role==='in'&&!SMELT_RECIPES.has(pending.id))return false;
    if(dstCreative){if(!srcCreative){const cnt=Math.min(pending.count,src.count);src.count-=cnt;if(src.count<=0)srcArr[si]=null;}return true;}
    const fromResult=srcArr===result2||srcArr===result3;
    const dst=dstArr[di];
    const max=maxStack(src.id);
    if(!dst){
      const ns=cloneStack(src);ns.count=count;
      dstArr[di]=ns;
      if(!srcCreative){src.count-=count;if(src.count<=0)srcArr[si]=null;}
    }else if(canStack(dst,src)){
      const can=Math.max(0,max-dst.count),mv=Math.min(count,can);
      if(mv>0){dst.count+=mv;if(!srcCreative){src.count-=mv;if(src.count<=0)srcArr[si]=null;}}
    }else if(!srcCreative){
      /* 移动到不同物品上：整组交换，而不是吃掉目标物品 */
      const temp=dstArr[di];
      dstArr[di]=src;
      srcArr[si]=temp;
    }else{
      /* 创造物品放到不同物品上：直接替换为整组 */
      dstArr[di]=srcCreative?{id:src.id,count:count}:cloneStack(src);dstArr[di].count=count;
    }
    if(fromResult&&!srcCreative){const grid=srcArr===result2?craft2:craft3;for(let i=0;i<grid.length;i++){const g=grid[i];if(g){g.count--;if(g.count<=0)grid[i]=null;}}}
    return true;
  }
  function consolidateStack(slot){
    const arr=slot.arr;if(!arr)return false;const s=arr[slot.idx];if(!s)return false;
    const max=maxStack(s.id);if(max<=1)return false;
    const group=slot.group;
    const pools=[];
    if(group==='main')pools.push({arr:inv.main,from:0,to:INV_MAIN});
    else if(group==='hotbar')pools.push({arr:inv.hotbar,from:0,to:INV_HOTBAR});
    else if(group==='player')pools.push({arr:inv.main,from:0,to:INV_MAIN});
    else if(group==='craft'&&openUI){pools.push({arr:openUI.type==='table'?craft3:craft2,from:0,to:openUI.type==='table'?9:4});}
    else if(group==='chest'&&openUI){pools.push({arr:openUI.viewArr,from:0,to:openUI.viewArr.length});}
    else if(group==='furnace'&&openUI){pools.push({arr:openUI.container.slots,from:0,to:3});}
    if(!pools.length)return false;
    let moved=false;
    for(const pool of pools){
      for(let i=pool.from;i<pool.to;i++){
        if(i===slot.idx&&pool.arr===arr)continue;
        const d=pool.arr[i];if(!canStack(s,d)||d.count>=max)continue;
        const mv=Math.min(s.count,max-d.count);if(mv<=0)continue;
        d.count+=mv;s.count-=mv;if(s.count<=0){arr[slot.idx]=null;moved=true;break;}moved=true;
      }
      if(!s.count)break;
    }
    /* 若当前格不满且同组有其他未满同类，也可把其他格并入当前格 */
    if(s.count>0&&s.count<max){
      for(const pool of pools){
        for(let i=pool.from;i<pool.to;i++){
          if(i===slot.idx&&pool.arr===arr)continue;
          const d=pool.arr[i];if(!canStack(s,d))continue;
          const mv=Math.min(d.count,max-s.count);if(mv<=0)continue;
          s.count+=mv;d.count-=mv;if(d.count<=0)pool.arr[i]=null;moved=true;
          if(s.count>=max)break;
        }
        if(s.count>=max)break;
      }
    }
    return moved;
  }
  function quickMove(slot){
    if(slot.type==='creative'){const rem=addToInventory(slot.id,maxStack(slot.id));if(rem<=0)afterChange();else showHintText('物品栏已满');return;}
    if(slot.type==='result'||slot.role==='out'){
      if(takeResult()||takeFurnaceOutput())afterChange();
      return;
    }
    if(consolidateStack(slot)){afterChange();return;}
    const arr=slot.arr;if(!arr)return;const s=arr[slot.idx];if(!s)return;
    const type=openUI?openUI.type:'inventory';
    let targets=[];
    if(type==='chest'){
      if(slot.group==='chest')targets=playerSlotTargets();
      else if(slot.group==='player'||slot.group==='hotbar'||slot.group==='armor')targets=openUI.viewArr.map((_,i)=>({arr:openUI.viewArr,idx:i}));
    }else if(type==='furnace'){
      const c=openUI.container;
      if(slot.role==='in'||slot.role==='fuel')targets=playerSlotTargets();
      else if(SMELT_RECIPES.has(s.id))targets=[{arr:c.slots,idx:0}];
      else if(FUEL_VALUES.has(s.id))targets=[{arr:c.slots,idx:1}];
      else targets=[];
    }else if(type==='table'){
      if(slot.group==='craft')targets=playerSlotTargets();
      else targets=craft3.map((_,i)=>({arr:craft3,idx:i}));
    }else if(type==='creative'||type==='inventory'){
      if(slot.group==='hotbar')targets=mainSlotTargets();
      else if(slot.group==='main')targets=hotbarSlotTargets();
      else if(slot.group==='armor')targets=playerSlotTargets();
      else if(slot.group==='craft')targets=playerSlotTargets();
    }
    if(!targets.length)return;
    let moved=false;
    /* 优先合并同类，再放空槽 */
    for(const t of targets){const d=t.arr[t.idx];if(canStack(s,d)&&d.count<maxStack(s.id)){const mv=Math.min(s.count,maxStack(s.id)-d.count);d.count+=mv;s.count-=mv;if(s.count<=0){arr[slot.idx]=null;}moved=true;if(!s.count)break;}}
    if(s.count>0){for(const t of targets){if(!t.arr[t.idx]){t.arr[t.idx]=cloneStack(s);arr[slot.idx]=null;moved=true;break;}}}
    if(moved)afterChange();
  }
  function afterChange(){
    if(openUI&&openUI.sync)openUI.sync();
    drawHotbar();renderOpenUI();syncSave();
  }
  function giveCreative(id){
    const rem=addToInventory(id,maxStack(id));
    if(rem<=0){drawHotbar();renderOpenUI();syncSave();}
    else showHintText('物品栏已满');
  }
  function takeResult(){
    if(!openUI)return false;
    let grid,size;
    if(openUI.type==='inventory'){grid=craft2;size=2;}
    else if(openUI.type==='table'){grid=craft3;size=3;}
    else return false;
    const r=findCraftRecipe(grid,size);if(!r)return false;
    if(!canAdd(r.out.id,r.out.count)){showHintText('物品栏已满');return false;}
    addToInventory(r.out.id,r.out.count);
    for(let i=0;i<grid.length;i++){const s=grid[i];if(s){s.count--;if(s.count<=0)grid[i]=null;}}
    return true;
  }
  function takeFurnaceOutput(){
    if(!openUI||openUI.type!=='furnace')return false;
    const c=openUI.container,out=c.slots[2];if(!out)return false;
    if(!canAdd(out.id,out.count)){showHintText('物品栏已满');return false;}
    const rem=addToInventory(out.id,out.count);
    if(rem<=0)c.slots[2]=null;else out.count=rem;
    return true;
  }
  /* ---- 熔炉逻辑 ---- */
  function updateFurnaces(){
    for(const [key,c] of containers){
      if(c.type!=='furnace')continue;
      const inS=c.slots[0],fuelS=c.slots[1],outS=c.slots[2];
      const outId=inS?SMELT_RECIPES.get(inS.id):0;
      const canOut=outId&&(!outS||(outS.id===outId&&outS.count<maxStack(outId)));
      /* 烧制中火焰与进度条持续平滑更新；面板重建只发生在输入/燃料/输出“种类”变化时，
         避免每烧出一个物品（数量变化）就重建面板导致红色区域闪一下。 */
      /* 必须实时读 c.slots：成品首次出现时 slots[2] 是新对象，用快照引用会一直是 null 导致不刷新 */
      const sig=()=>[c.slots[0]?c.slots[0].id:'',c.slots[1]?c.slots[1].id:'',c.slots[2]?c.slots[2].id:''].join('|');
      const prevSig=sig();
      /* 只在有可熔炼物品时消耗燃料，避免空烧浪费 */
      if(canOut&&c.burn>0)c.burn=Math.max(0,c.burn-0.25);
      if(canOut){
        if(c.burn<=0&&fuelS&&FUEL_VALUES.has(fuelS.id)){
          c.burn=c.burnMax=FUEL_VALUES.get(fuelS.id)*COOK_TIME;
          fuelS.count--;if(fuelS.count<=0)c.slots[1]=null;
        }
        if(c.burn>0){c.cook+=0.25;if(c.cook>=COOK_TIME){c.cook=0;if(outS)outS.count+=1;else c.slots[2]={id:outId,count:1};inS.count--;if(inS.count<=0)c.slots[0]=null;}}
        else c.cook=0;
      }else c.cook=0;
      const newSig=sig();
      if(newSig!==prevSig){ dirty=true; }
      const bars=openUI&&openUI.type==='furnace'&&openUI.key===key?openUI.furnaceBars:null;
      if(newSig!==prevSig){ if(bars)renderOpenUI(); }
      const barsNow=openUI&&openUI.type==='furnace'&&openUI.key===key?openUI.furnaceBars:null;
      if(barsNow){
        barsNow.flame.style.height=(c.burnMax>0?Math.min(100,c.burn/c.burnMax*100):0)+'%';
        barsNow.prog.style.width=Math.min(100,c.cook/COOK_TIME*100)+'%';
        /* 数量变化不重建面板，同步刷新输入/燃料/输出三个槽位的数字 */
        for(let i=0;i<3;i++){
          const el=ui.invPanel.querySelector('.mc-slot2[data-fslot="'+i+'"]');
          if(!el)continue;
          const st=c.slots[i];
          let cs=el.querySelector('.mc-slot2__count');
          if(!st||st.count<=1){if(cs)cs.remove();}
          else{if(!cs){cs=document.createElement('span');cs.className='mc-slot2__count';el.appendChild(cs);}cs.textContent=st.count;}
        }
      }
    }
  }
  furnaceTimer=setInterval(updateFurnaces,250);
  /* ---- 保存 ---- */
  function syncSave(){dirty=true;if(saveTimer)return;saveTimer=setTimeout(flush,10000);}
  function flush(){
    saveTimer=null;dirty=false;
    const payload={x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw,pitch:player.pitch};
    const extra=collectExtra();
    saveChain=saveChain.then(()=>wdata.onSave(edits,payload,mapIds,extra)).catch(e=>{ console.error('保存世界失败',e); dirty=true; showHintText('保存失败：无法存储世界'); });
    return saveChain;
  }
  const input={moveX:0,moveY:0,jump:false};
  let joyActive=false,jpid=null,jsx=0,jsy=0;const JR=36;
  ui.joyEl.addEventListener('pointerdown',e=>{joyActive=true;jpid=e.pointerId;jsx=e.clientX;jsy=e.clientY;try{ui.joyEl.setPointerCapture(e.pointerId);}catch(err){ console.warn('摇杆 setPointerCapture 失败',err); }e.preventDefault();});
  ui.joyEl.addEventListener('pointermove',e=>{if(!joyActive||e.pointerId!==jpid)return;const sx=e.clientX-jsx,sy=e.clientY-jsy,len=Math.hypot(sx,sy),cl=Math.min(1,len/JR);
    if(len>.001){input.moveY=sx/len*cl;input.moveX=sy/len*cl;}else{input.moveX=input.moveY=0;}
    let kx=sy,ky=-sx;const kl=Math.hypot(kx,ky);if(kl>JR){kx=kx/kl*JR;ky=ky/kl*JR;}ui.knobEl.style.transform='translate(calc(-50% + '+kx+'px), calc(-50% + '+ky+'px))';});
  function endJoy(e){if(!joyActive||(e&&e.pointerId!==jpid))return;joyActive=false;jpid=null;input.moveX=input.moveY=0;ui.knobEl.style.transform='translate(-50%,-50%)';}
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>ui.joyEl.addEventListener(t,endJoy));
  let lookId=null,llx=0,lly=0,ldx=0,ldy=0,lmoved=false,llong=false,longTimer=null,longInterval=null;const SENS=.0035;
  const LONG_MS=450, MOVE_PX=10;
  let mox=0,moy=0;
  function clearLong(){ if(longTimer){clearTimeout(longTimer);longTimer=null;} if(longInterval){clearInterval(longInterval);longInterval=null;} }
  function vib(ms){ try{ if(navigator.vibrate) navigator.vibrate(ms); }catch(err){ console.warn('震动失败',err); } }
  function longPressStart(ox,oy){ clearLong(); mox=ox;moy=oy; vib(20); mining={ox,oy,acc:0,key:null,total:0,stage:-1,first:false}; }
  canvas.addEventListener('pointerdown',e=>{
    if(paused||player.dead||openUI)return;
    if(lookId!==null)return;
    lookId=e.pointerId;llx=e.clientX;lly=e.clientY;ldx=e.clientX;ldy=e.clientY;
    lmoved=false;llong=false;clearLong();
    try{canvas.setPointerCapture(e.pointerId);}catch(err){ console.warn('画布 setPointerCapture 失败',err); }
    const ox=e.offsetX,oy=e.offsetY,pid=e.pointerId;
    longTimer=setTimeout(()=>{ if(!lmoved&&lookId===pid){ llong=true; longPressStart(ox,oy); } },LONG_MS);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==lookId)return;
    if(!llong&&!lmoved&&Math.hypot(e.clientX-ldx,e.clientY-ldy)>MOVE_PX){ lmoved=true; clearLong(); }
    if(llong){ mox=e.offsetX;moy=e.offsetY; }
    const sx=e.clientX-llx,sy=e.clientY-lly;llx=e.clientX;lly=e.clientY;player.pitch+=sx*SENS;player.yaw-=sy*SENS;player.pitch=Math.max(-Math.PI/2+.05,Math.min(Math.PI/2-.05,player.pitch));
  });
  function endLook(e){if(e.pointerId!==lookId)return;
    const wasMoved=lmoved,wasLong=llong;clearLong();lookId=null;llong=false;lmoved=false;mining=null;setCrack(0,0,0,-1);
    try{canvas.releasePointerCapture(e.pointerId);}catch(err){ console.warn('画布 releasePointerCapture 失败',err); }
    if(e.type==='pointerup'&&!wasMoved&&!wasLong){ tapWorld(e.offsetX,e.offsetY); }
    else if(e.type==='pointerup'&&wasLong){ vib(0); }
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(t=>canvas.addEventListener(t,endLook));
  ui.jumpBtn.addEventListener('pointerdown',e=>{e.preventDefault();input.jump=true;});
  ['pointerup','pointercancel','pointerleave'].forEach(t=>ui.jumpBtn.addEventListener(t,()=>input.jump=false));
  function raycastDir(o,dir){const MAX=8;
    let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);const sx=dir.x>=0?1:-1,sy=dir.y>=0?1:-1,sz=dir.z>=0?1:-1;
    const dX=Math.abs(dir.x)>1e-6?Math.abs(1/dir.x):Infinity,dY=Math.abs(dir.y)>1e-6?Math.abs(1/dir.y):Infinity,dZ=Math.abs(dir.z)>1e-6?Math.abs(1/dir.z):Infinity;
    let tX=dX===Infinity?Infinity:(sx>0?x+1-o.x:o.x-x)*dX,tY=dY===Infinity?Infinity:(sy>0?y+1-o.y:o.y-y)*dY,tZ=dZ===Infinity?Infinity:(sz>0?z+1-o.z:o.z-z)*dZ;
    const face=new Vector3();
    for(let i=0;i<64;i++){if(x>=0&&x<SIZE&&z>=0&&z<SIZE&&y>=Y_MIN&&y<=Y_MAX&&world.has(gkey(x,y,z)))return{x,y,z,face:face.clone()};
      if(tX<=tY&&tX<=tZ){if(tX>MAX)break;x+=sx;tX+=dX;face.set(-sx,0,0);}else if(tY<=tZ){if(tY>MAX)break;y+=sy;tY+=dY;face.set(0,-sy,0);}else{if(tZ>MAX)break;z+=sz;tZ+=dZ;face.set(0,0,-sz);}
      if(y<Y_MIN||y>Y_MAX)break;}return null;}
  function raycastAt(ox,oy){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return null;
    const nx=(ox/w)*2-1, ny=-(oy/h)*2+1;
    const fov=camera.fov*Math.PI/180, tanHalf=Math.tan(fov/2), aspect=w/h;
    const fwd=new Vector3(0,0,-1).applyEuler(camera.rotation).normalize();
    const right=new Vector3(1,0,0).applyEuler(camera.rotation).normalize();
    const up=new Vector3(0,1,0).applyEuler(camera.rotation).normalize();
    const dir=fwd.add(right.multiplyScalar(nx*tanHalf*aspect)).add(up.multiplyScalar(ny*tanHalf)).normalize();
    return raycastDir(camera.position,dir);}
  /* 计算当前手持工具对该方块的挖掘参数（数据驱动） */
  function miningInfo(bid){
    const def=BLOCK_DEF[bid]||{};
    const hard=Math.max(.05,def.hardness||1);
    const tool=toolForStack(inv.hotbar[selectedSlot]);
    const correct=!!(tool&&def.correctTool&&tool.toolType===def.correctTool);
    const levelOk=tool&&tool.level>=(def.minLevel||0);
    /* 锄头只对树叶有效；剪刀可剪树叶 */
    let hoeOk=true;
    if(tool&&tool.toolType==='hoe')hoeOk=(bid===BLOCK_IDS.LEAVES);
    const good=correct&&levelOk&&hoeOk;
    const canHarvest=!def.requiresCorrectTool||good;
    const speed=good?tool.speed:1;
    const total=hard*1.5/speed;
    return {def,hard,tool,good,canHarvest,total};
  }
  function mineAt(ox,oy){if(paused||player.dead)return false;const h=pickTarget(ox,oy);if(!h)return false;if(mode!=='creative'&&h.y<Y_MIN+BEDROCK_LAYERS)return false;
    const k=gkey(h.x,h.y,h.z);const bid=world.get(k);if(bid==null)return false;
    const mi=miningInfo(bid);
    if(mode==='survival'){
      /* 未达工具门槛：破坏但不掉落；玻璃与树叶破坏后直接消失 */
      if(mi.canHarvest&&mi.def.dropSelf!==false&&mi.def.drop)spawnDrop(h.x+.5,h.y+.5,h.z+.5,{id:mi.def.drop,count:1},.5);
      if(bid===BLOCK_IDS.CHEST||bid===BLOCK_IDS.FURNACE){
        if(mi.canHarvest){const c=containers.get(k);if(c){for(const s of c.slots)if(s)spawnDrop(h.x+.5,h.y+.5,h.z+.5,{id:s.id,count:s.count},.6);containers.delete(k);}}
        else containers.delete(k);
        blockFacing.delete(k);torchStates.delete(k);torchDirty=true;
      }
      /* 通用耐久组件：成功破坏硬度>0方块即扣耐久，归零自动消失 */
      const st=inv.hotbar[selectedSlot];
      if(st&&itemMaxDurability(st.id)&&mi.hard>0){
        if(consumeDurability(st,'blockBreak'))inv.hotbar[selectedSlot]=null;
        drawHotbar();
      }
    }else if(bid===BLOCK_IDS.CHEST||bid===BLOCK_IDS.FURNACE){containers.delete(k);blockFacing.delete(k);}
    const wasTorch=bid===BLOCK_IDS.TORCH;
    if(wasTorch){torchStates.delete(k);torchDirty=true;}
    world.delete(k);edits.set(k,0);updateLightAt(h.x,h.z);
    checkGrassAround(h.x,h.y,h.z);
    rebuildArea(h.x,h.z,wasTorch?14:0);refreshMapCell(h.x,h.z);syncSave();return true;}
  /* 泥土贴着草方块放置一段时间会变成草方块 */
  function neighborsGrass(x,y,z){
    return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>world.get(gkey(x+dx,y,z+dz))===BLOCK_IDS.GRASS);
  }
  function checkGrassSpread(x,y,z){
    if(x<0||z<0||x>=SIZE||z>=SIZE||y<Y_MIN||y>=Y_MAX)return;
    const k=gkey(x,y,z);
    if(world.get(k)!==BLOCK_IDS.DIRT){ grassSpread.delete(k); return; }
    if(world.has(gkey(x,y+1,z))){ grassSpread.delete(k); return; }
    if(!neighborsGrass(x,y,z)){ grassSpread.delete(k); return; }
    if(!grassSpread.has(k))grassSpread.set(k,{x,y,z,t:0});
  }
  function checkGrassAround(x,y,z){
    checkGrassSpread(x,y,z);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])checkGrassSpread(x+dx,y,z+dz);
  }
  function updateGrassSpread(dt){
    if(!grassSpread.size)return;
    for(const [k,s] of [...grassSpread]){
      if(world.get(k)!==BLOCK_IDS.DIRT||world.has(gkey(s.x,s.y+1,s.z))||!neighborsGrass(s.x,s.y,s.z)){grassSpread.delete(k);continue;}
      s.t+=dt;
      if(s.t>=GRASS_SPREAD_TIME){
        world.set(k,BLOCK_IDS.GRASS);edits.set(k,BLOCK_IDS.GRASS);updateLightAt(s.x,s.z);
        grassSpread.delete(k);
        rebuildArea(s.x,s.z);refreshMapCell(s.x,s.z);syncSave();
      }
    }
  }
  function tapWorld(ox,oy){
    if(paused||player.dead)return;
    const h=raycastAt(ox,oy);
    if(h){const bid=world.get(gkey(h.x,h.y,h.z));
      if(bid===BLOCK_IDS.CHEST){openChest(h.x,h.y,h.z);return;}
      if(bid===BLOCK_IDS.FURNACE){openFurnace(h.x,h.y,h.z);return;}
      if(bid===BLOCK_IDS.CRAFTING_TABLE){openTable();return;}
    }
    placeAt(ox,oy);
  }
  function placeAt(ox,oy){if(paused||player.dead)return;const h=raycastAt(ox,oy);if(!h)return;
    const st=inv.hotbar[selectedSlot];if(!st||st.id>=0||!BLOCK_DEF[st.id])return;
    const n=h.face,px=h.x+Math.round(n.x),py=h.y+Math.round(n.y),pz=h.z+Math.round(n.z);
    if(px<0||px>=SIZE||pz<0||pz>=SIZE||py<=Y_MIN||py>Y_MAX||world.has(gkey(px,py,pz)))return;
    const p=player.pos,hw=player.halfW,pTop=p.y+Math.max(2,player.height);
    const ovX=px<p.x+hw&&px+1>p.x-hw, ovZ=pz<p.z+hw&&pz+1>p.z-hw, ovY=py<pTop&&py+1>p.y;
    if(ovX&&ovZ&&ovY)return;
    const k=gkey(px,py,pz);
    if(st.id===BLOCK_IDS.CHEST||st.id===BLOCK_IDS.FURNACE){
      getContainer(k,st.id===BLOCK_IDS.FURNACE?'furnace':'chest');
      const sx=Math.sin(player.yaw),cz=Math.cos(player.yaw);
      blockFacing.set(k,Math.abs(sx)>=Math.abs(cz)?(sx>0?2:3):(cz>0?4:5));
    }
    world.set(k,st.id);edits.set(k,st.id);updateLightAt(px,pz);
    if(st.id===BLOCK_IDS.TORCH){
      /* 命中顶面 -> 地上竖立(0)；命中侧面 -> 对应墙面斜向(1..4) */
      let ts=0;
      if(n.y>0.5)ts=0;
      else if(n.x>0.5)ts=1;       /* 贴 +X 墙 */
      else if(n.x<-0.5)ts=2;      /* 贴 -X 墙 */
      else if(n.z>0.5)ts=3;       /* 贴 +Z 墙 */
      else if(n.z<-0.5)ts=4;      /* 贴 -Z 墙 */
      torchStates.set(k,ts);torchDirty=true;
    }
    if(mode==='survival'){st.count--;if(st.count<=0)inv.hotbar[selectedSlot]=null;drawHotbar();}
    checkGrassAround(px,py,pz);
    rebuildArea(px,pz,st.id===BLOCK_IDS.TORCH?14:0);refreshMapCell(px,pz);syncSave();}
  function useAtCenter(){
    if(paused||player.dead)return;
    const dir=new Vector3(0,0,-1).applyEuler(camera.rotation).normalize();
    const h=raycastDir(camera.position,dir);if(!h)return;
    const bid=world.get(gkey(h.x,h.y,h.z));
    if(bid===BLOCK_IDS.CHEST)openChest(h.x,h.y,h.z);
    else if(bid===BLOCK_IDS.FURNACE)openFurnace(h.x,h.y,h.z);
    else if(bid===BLOCK_IDS.CRAFTING_TABLE)openTable();
  }
  /* 射线目标位置（用于点击放置/挖掘）：优先命中的方块；没有则取视线前方一格 */
  function pickTarget(ox,oy){
    const h=raycastAt(ox,oy);
    if(h)return h;
    const dir=new Vector3(0,0,-1).applyEuler(camera.rotation).normalize();
    const dist=3.2;
    const x=Math.floor(camera.position.x+dir.x*dist),y=Math.floor(camera.position.y+dir.y*dist),z=Math.floor(camera.position.z+dir.z*dist);
    if(x<0||x>=SIZE||z<0||z>=SIZE||y<=Y_MIN||y>Y_MAX)return null;
    return {x,y,z,face:new Vector3(0,1,0),virtual:true};
  }
  function rebuildArea(x,z,r){
    const cx=Math.floor(x/CHUNK),cz=Math.floor(z/CHUNK),xs=[cx],zs=[cz],lx=x-cx*CHUNK,lz=z-cz*CHUNK;
    if(lx===0)xs.push(cx-1);else if(lx===CHUNK-1)xs.push(cx+1);if(lz===0)zs.push(cz-1);else if(lz===CHUNK-1)zs.push(cz+1);
    for(const nx of xs)for(const nz of zs){if(nx<0||nz<0||nx>=CHUNKS||nz>=CHUNKS)continue;if(chunks.has(chunkId(nx,nz)))buildChunkMesh(nx,nz);}
    if(r&&r>0){
      const x0=Math.floor((x-r)/CHUNK),x1=Math.floor((x+r)/CHUNK),z0=Math.floor((z-r)/CHUNK),z1=Math.floor((z+r)/CHUNK);
      for(let nz=z0;nz<=z1;nz++)for(let nx=x0;nx<=x1;nx++){
        if(nx<0||nz<0||nx>=CHUNKS||nz>=CHUNKS)continue;
        if(nx===cx&&nz===cz)continue;
        const id=chunkId(nx,nz);if(chunks.has(id))queueChunkBuild(nx,nz);
      }
    }
  }
  function tryMoveX(dx){const lo=player.halfW,hi=SIZE-player.halfW;if(player.pos.x<lo||player.pos.x>hi)player.pos.x=Math.max(lo,Math.min(hi,player.pos.x));if(!dx)return;
    const nx=Math.max(lo,Math.min(hi,player.pos.x+dx));if(!collides(nx,player.pos.y,player.pos.z))player.pos.x=nx;else if(dx>0)player.pos.x=Math.floor(nx+player.halfW)-player.halfW-.001;else player.pos.x=Math.floor(nx-player.halfW)+1+player.halfW+.001;}
  function tryMoveZ(dz){const lo=player.halfW,hi=SIZE-player.halfW;if(player.pos.z<lo||player.pos.z>hi)player.pos.z=Math.max(lo,Math.min(hi,player.pos.z));if(!dz)return;
    const nz=Math.max(lo,Math.min(hi,player.pos.z+dz));if(!collides(player.pos.x,player.pos.y,nz))player.pos.z=nz;else if(dz>0)player.pos.z=Math.floor(nz+player.halfW)-player.halfW-.001;else player.pos.z=Math.floor(nz-player.halfW)+1+player.halfW+.001;}
  function tryMoveY(dy){const ny=player.pos.y+dy;if(!collides(player.pos.x,ny,player.pos.z)){player.pos.y=ny;player.onGround=false;return;}
    if(dy<0){player.pos.y=Math.floor(ny)+1;player.onGround=true;player.velY=0;}else player.velY=0;}
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
  const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
  window.addEventListener('resize',()=>{resize();positionHearts();});
  /* ================= 生命 / 死亡 ================= */
  const DEATH_CAUSES={fall:'从高处摔落',void:'掉出了世界'};
  function hurt(amount,causeKey){
    if(mode==='creative'||player.dead)return;
    player.health=Math.max(0,player.health-amount);updateHearts(true);
    if(player.health<=0)die(causeKey);
  }
  function die(causeKey){
    if(player.dead)return;player.dead=true;player.deathCause=DEATH_CAUSES[causeKey]||causeKey||'死亡';
    if(openUI)closeUI();
    setPaused(true);
    const ds=document.getElementById('death-screen'),dc=document.getElementById('deathCause');
    if(dc)dc.textContent=player.deathCause;if(ds)ds.classList.add('is-active');
    syncSave();
  }
  function respawn(){
    if(!player.dead)return;
    player.dead=false;player.health=player.maxHealth;player.fallMaxY=spawnPoint.y;player.wasOnGround=true;
    player.velY=0;player.pos.set(spawnPoint.x,spawnPoint.y,spawnPoint.z);player.onGround=true;
    snapToGround();
    updateHearts();const ds=document.getElementById('death-screen');if(ds)ds.classList.remove('is-active');
    setPaused(false);renderFrame();syncSave();
  }
  function toggleMode(){
    mode=mode==='survival'?'creative':'survival';
    if(openUI)closeUI();
    updateHearts();syncSave();return mode;
  }
  function toggleClarity(){
    clarity=clarity===0.75?1:(clarity===1?1.25:(clarity===1.25?1.5:0.75));
    renderer.setPixelRatio(clarity);resize();syncSave();return clarity;
  }
  let disposed=false,raf=null,last=performance.now(),fc=0,fa=0,pcx=Math.floor(player.pos.x/CHUNK),pcz=Math.floor(player.pos.z/CHUNK);
  const G=-22,SP=4.8,JV=8.2;const fwd=new Vector3(),rgt=new Vector3();
  let firstRendered=false;
  function tick(now){if(disposed)return;raf=requestAnimationFrame(tick);const dt=Math.min((now-last)/1000,.05);last=now;
    if(paused||player.dead){last=now;return;}
    if(collides(player.pos.x,player.pos.y,player.pos.z)){
      const sy=Math.floor(player.pos.y);
      let fixed=false;
      for(let y=sy;y<=Y_MAX+2;y++){if(!collides(player.pos.x,y,player.pos.z)){player.pos.y=y;player.velY=0;player.onGround=false;fixed=true;break;}}
      if(!fixed){player.pos.set(spawnPoint.x,spawnPoint.y+2,spawnPoint.z);player.velY=0;}
    }
    fc++;fa+=dt;if(fa>=.5){ui.fpsEl.textContent=Math.round(fc/fa)+' FPS';fc=0;fa=0;}
    fwd.set(-Math.sin(player.yaw),0,-Math.cos(player.yaw));rgt.set(Math.cos(player.yaw),0,-Math.sin(player.yaw));
    let mx=0,mz=0;if(input.moveY>.05){mx+=fwd.x;mz+=fwd.z;}if(input.moveY<-.05){mx-=fwd.x;mz-=fwd.z;}if(input.moveX>.05){mx+=rgt.x;mz+=rgt.z;}if(input.moveX<-.05){mx-=rgt.x;mz-=rgt.z;}
    const len=Math.hypot(mx,mz);if(len>.001){const amt=Math.min(1,Math.hypot(input.moveX,input.moveY)),sp=SP*amt;mx=mx/len*sp*dt;mz=mz/len*sp*dt;}else{mx=mz=0;}
    tryMoveX(mx);tryMoveZ(mz);
    const pcxNow=Math.floor(player.pos.x/CHUNK),pczNow=Math.floor(player.pos.z/CHUNK);
    if(pcxNow!==pcx||pczNow!==pcz){pcx=pcxNow;pcz=pczNow;updateVisibleChunks(true);}
    processChunkFrame();
    if(input.jump&&player.onGround){player.velY=JV;player.onGround=false;}
    player.velY+=G*dt;if(player.velY<-30)player.velY=-30;tryMoveY(player.velY*dt);
    /* 摔落伤害：记录离地时的最高点，落地时按 超过3格 扣血 */
    if(!player.onGround){
      if(player.wasOnGround)player.fallMaxY=player.pos.y; /* 刚离地 */
      if(player.pos.y>player.fallMaxY)player.fallMaxY=player.pos.y;
    }else{
      if(!player.wasOnGround){
        const dist=player.fallMaxY-player.pos.y;
        if(dist>3&&mode==='survival')hurt(Math.ceil(dist-3),'fall');
      }
      player.fallMaxY=player.pos.y;
    }
    player.wasOnGround=player.onGround;
    /* 血量缓慢自然恢复：每 4 秒回 1 点（半颗心），仅生存模式且未满血 */
    if(mode==='survival'&&player.health>0&&player.health<player.maxHealth){
      player.regenAcc=(player.regenAcc||0)+dt;
      if(player.regenAcc>=12){player.regenAcc-=12;player.health=Math.min(player.maxHealth,player.health+1);updateHearts();}
    }else player.regenAcc=0;
    if(player.pos.y<Y_MIN-10){
      die('void');
    }
    if(mining&&llong){
      mining.ox=mox;mining.oy=moy;
      if(mode==='creative'){
        /* 创造模式：不显示裂纹。第一个方块 0.35 秒即挖，之后连挖延迟提高到 0.8 秒 */
        setCrack(0,0,0,-1);
        const delay=mining.first?0.35:0.4;
        mining.acc+=dt;
        if(mining.acc>=delay){
          const h=pickTarget(mox,moy);
          if(h&&h.y>=Y_MIN+BEDROCK_LAYERS&&mineAt(mox,moy))mining.first=true;
          mining.acc=0;
        }
      }else{
        const h=pickTarget(mox,moy);
        if(h&&h.y>=Y_MIN+BEDROCK_LAYERS){
          const k=gkey(h.x,h.y,h.z);const bid=world.get(k);
          if(bid!=null&&BLOCK_DEF[bid]&&bid!==BLOCK_IDS.BEDROCK){
            const total=miningInfo(bid).total;
            if(mining.key!==k){mining.key=k;mining.acc=0;mining.total=total;}
            mining.acc+=dt;
            const frac=Math.min(1,mining.acc/Math.max(.05,total));
            setCrack(h.x,h.y,h.z,Math.min(2,Math.floor(frac*3)));
            if(frac>=1){
              mineAt(mox,moy);
              mining.acc=0;mining.key=null;setCrack(0,0,0,-1);
            }
          }else{setCrack(0,0,0,-1);mining.key=null;}
        }else{setCrack(0,0,0,-1);mining.key=null;}
      }
    }else if(!llong){ setCrack(0,0,0,-1); }
    if(!player.dead){updateDrops(dt);}
    updateGrassSpread(dt);
    updateDayNight(dt);
    camera.position.set(player.pos.x,player.pos.y+player.eye,player.pos.z);camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
    renderer.render(scene,camera);
    if(!firstRendered){ firstRendered=true; positionHearts(); try{ wdata.onFirstRender&&wdata.onFirstRender(); }catch(err){ console.error('onFirstRender 回调失败',err); } }}
  raf=requestAnimationFrame(tick);
  const saveTimer2=setInterval(()=>{if(!disposed&&dirty)syncSave();},3000);
  function renderFrame(){
    camera.position.set(player.pos.x,player.pos.y+player.eye,player.pos.z);
    camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
    renderer.render(scene,camera);
  }
  /* ---- 初始 UI ---- */
  drawHotbar();updateHearts();
  ui.bagBtn.addEventListener('pointerdown',e=>{e.preventDefault();if(openUI)closeUI();else openInventoryPanel();});
  ui.invBackdrop.addEventListener('pointerdown',e=>{e.preventDefault();if(pending){pending=null;renderOpenUI();}else closeUI();});
  /* 长按槽位 DOM 记录（用于数量条定位） */
  ui.invPanel.addEventListener('pointerdown',e=>{const el=e.target&&e.target.closest?e.target.closest('.mc-slot2'):null;lastDownSlotEl=el;},true);
  ui.invPanel.addEventListener('pointerdown',e=>{
    if(!pending)return;
    const t=e.target;
    if(t&&t.closest&&(t.closest('.mc-slot2')||t.closest('.mc-panel-close')||t.closest('.mc-tab')))return;
    pending=null;lastTap=null;renderOpenUI();
  });
  return {setPaused,renderFrame,
    getSeed(){return SEED;},getPlayerPos(){return {x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw,pitch:player.pitch};},
    getMapCanvas(){wmFlushCanvas();return wmCanvas;},refreshMapCell,
    getMapBytes(){return mapIds;},
    getMode(){return mode;},toggleMode,getClarity(){return clarity;},toggleClarity,
    getHealth(){return player.health;},isDead(){return player.dead;},respawn,closeUI,useAtCenter,
    teleport(x,z){
      const lo=player.halfW+.01,hi=SIZE-player.halfW-.01;
      const tx=Math.max(lo,Math.min(hi,x)),tz=Math.max(lo,Math.min(hi,z));
      player.pos.x=tx;player.pos.z=tz;
      updateVisibleChunks(false);
      let ty=-1;
      for(let y=Y_MAX;y>=Y_MIN;y--){ if(world.has(gkey(Math.floor(tx),y,Math.floor(tz)))){ty=y+1;break;} }
      if(ty<0) ty=Y_MIN+3;
      player.pos.y=Math.min(Y_MAX-1,ty);
      player.velY=0;player.onGround=true;player.wasOnGround=true;player.fallMaxY=player.pos.y;
      flush();renderFrame();
      try{ window.__mcMapDirty&&window.__mcMapDirty(); }catch(e){ console.error('地图刷新回调失败',e); }
      return {x:player.pos.x,y:player.pos.y,z:player.pos.z,yaw:player.yaw};
    },
    destroy(){disposed=true;clearInterval(saveTimer2);clearInterval(furnaceTimer);if(saveTimer)clearTimeout(saveTimer);const done=flush();cancelAnimationFrame(raf);ro.disconnect();
    for(const d of drops.slice())removeDrop(d);
    for(const t of dropTexCache.values()){try{t.dispose();}catch(err){ console.warn('释放掉落物纹理失败',err); }}
    if(barrier){for(const m of barrier.meshes){scene.remove(m);m.geometry.dispose();}barrier.tex.dispose();barrier.mat.dispose();}
    scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});blockTexture.dispose();material.dispose();glassMaterial.dispose();renderer.dispose();return done;}};
}

/* 清理吴际MC 自己旧版残留的 AppStorage(IndexedDB) 数据；只清本应用 bundle，不碰其他应用 */
async function cleanupLegacyAppStorage(){
  try{
    const AS = window.AppStorage || (window.parent && window.parent.AppStorage) || null;
    if(!AS || typeof AS.for !== 'function') return;
    const db = AS.for(BUNDLE);
    if(db && typeof db.clear === 'function') await db.clear();
  }catch(e){ console.warn('清理旧 AppStorage 失败', e); }
}

/* ================= 启动 ================= */
(async()=>{
  /* 首次进入应用的红色加载动画（至少 2 秒），与游戏/世界切换无关 */
  const boot=document.getElementById('page-boot');
  const fill=document.getElementById('bootFill');
  const start=performance.now();
  let prog=0;
  const timer=setInterval(()=>{ prog+=(90-prog)*0.1+0.5; if(prog>90)prog=90; if(fill)fill.style.width=prog.toFixed(1)+'%'; },100);
  try{ await cleanupLegacyAppStorage(); }catch(e){ console.error('清理旧 AppStorage 失败',e); }
  try{ await refreshWorlds(); }
  catch(e){ console.error('存储初始化失败',e); showLoadError('无法存储世界：'+(e&&(e.message||e)||'未知错误')); }
  const wait=Math.max(0,2200-(performance.now()-start));
  setTimeout(()=>{ clearInterval(timer); if(fill)fill.style.width='100%'; setTimeout(()=>{ if(boot)boot.hidden=true; if(boot.parentNode)boot.parentNode.removeChild(boot); },160); },wait);
  document.getElementById('bootExit').addEventListener('click',()=>post({type:'mc-exit'}));
})();
</script>
</body>
</html>
`;

  const BG="background-color:#7a5236;background-image:linear-gradient(180deg,rgba(0,0,0,.2),rgba(0,0,0,.65)),url(data:image/png;base64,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);background-size:100% 100%,256px 256px;background-repeat:no-repeat,repeat;image-rendering:pixelated;";
  const FIELD="flex:none;width:100%;height:66px;min-height:66px;max-height:66px;border:2px solid #888;border-radius:0;background:#000;color:#fff;font-size:28px;line-height:34px;padding:14px 16px;outline:none;box-sizing:border-box;overflow:hidden;white-space:nowrap;";
  const BTN="flex:1 1 0;height:72px;min-height:72px;max-height:72px;border:0;border-radius:0;background:#7a7a7a;color:#f2f2f2;font-size:26px;font-weight:800;line-height:1;padding:0;display:flex;align-items:center;justify-content:center;box-sizing:border-box;cursor:pointer;text-align:center;letter-spacing:1px;box-shadow:inset 4px 4px 0 rgba(255,255,255,.55),inset -4px -4px 0 rgba(0,0,0,.55),0 0 0 4px #2b2b2b;text-shadow:2px 2px 0 #2b2b2b;touch-action:manipulation;-webkit-tap-highlight-color:transparent;";
  function reply(reqId,value,type){
    type=type||'mc-ime-result';
    const f=window.__mcFrame;
    if(f&&f.contentWindow){
      /* 优先直接调用 iframe 暴露的回调（可靠，无 postMessage 时序/类型问题） */
      const fn=(type==='mc-form-result')?f.contentWindow.__mcFormResult:f.contentWindow.__mcImeResult;
      if(typeof fn==='function'){ try{ fn(reqId,value); return; }catch(e){} }
      try{ f.contentWindow.postMessage({type:type,bundle:BUNDLE,reqId:reqId,value:value},'*'); }catch(e){}
    }
    try{ window.parent.postMessage({type:type,bundle:BUNDLE,reqId:reqId,value:value},'*'); }catch(e){}
  }

  /* 重命名 IME 竖屏路由 */
  function imeRoute(data, ctx) {
    const value=(data&&data.value)||'', title=(data&&data.title)||'名称', reqId=data&&data.reqId;
    const hasIME=!!(window.WJ_IME||window.wjIME);
    function field(val){
      return hasIME
        ? '<div data-wj-field="1" data-wj-placeholder="输入名称" tabindex="0" inputmode="none" id="mcImeField" style="'+FIELD+'user-select:text;">'+esc(val)+'</div>'
        : '<input id="mcImeField" value="'+esc(val)+'" placeholder="输入名称" style="'+FIELD+'">';
    }
    return {
      name:'ime', transition:'none', statusBar:{color:'dark'},
      render(){
        return '<div style="position:absolute;inset:0;display:flex;flex-direction:column;padding:calc(24px + var(--statusbar-h, 0px)) 24px 24px;gap:20px;overflow-y:auto;'+BG+'">' +
          '<div style="color:#fff;font-size:30px;font-weight:800;flex:none;">'+esc(title)+'</div>' +
          field(value) +
          '<div style="display:flex;gap:16px;flex:none;">' +
            '<button id="mcImeCancel" class="mc-form-btn" style="'+BTN+'background:#5f5f5f;">取消</button>' +
            '<button id="mcImeOk" class="mc-form-btn" style="'+BTN+'">确定</button>' +
          '</div>' +
          '</div>';
      },
      mount(root,ctx2){
        const hideIME=()=>{ if(window.WJ_IME&&window.WJ_IME.hide){ try{ window.WJ_IME.hide(); }catch(e){} } };
        const readField=()=>{
          const el=root.querySelector('#mcImeField'); if(!el) return '';
          if(window.WJ_IME&&window.WJ_IME.getFieldText&&el.getAttribute&&el.getAttribute('data-wj-field')==='1'){
            try{ return window.WJ_IME.getFieldText(el); }catch(e){}
          }
          return el.value!=null?el.value:el.textContent;
        };
        const ok=root.querySelector('#mcImeOk');
        ok&&ok.addEventListener('click',()=>{ hideIME(); const v=readField(); reply(reqId,v,'mc-ime-result'); ctx2.pop(v); });
        const cancel=root.querySelector('#mcImeCancel');
        cancel&&cancel.addEventListener('click',()=>{ hideIME(); reply(reqId,null,'mc-ime-result'); ctx2.pop(null); });
        if(hasIME){ try{ const f=root.querySelector('#mcImeField'); f&&f.focus(); }catch(e){} }
      }
    };
  }

  /* 新建世界：名称 + 种子同一页；种子弹数字键盘 */
  function formRoute(data, ctx) {
    const title=(data&&data.title)||'新建世界';
    const name=(data&&data.name)||'新的世界';
    const seed=(data&&data.seed)||'';
    const reqId=data&&data.reqId;
    const hasIME=!!(window.WJ_IME||window.wjIME);
    function field(id,ph,val,num){
      const mode=num?' data-wj-ime-mode="num"':'';
      return hasIME
        ? '<div data-wj-field="1"'+mode+' data-wj-placeholder="'+esc(ph)+'" tabindex="0" inputmode="none" id="'+id+'" style="'+FIELD+'user-select:text;">'+esc(val)+'</div>'
        : '<input id="'+id+'" value="'+esc(val)+'" placeholder="'+esc(ph)+'"'+(num?' type="number" inputmode="numeric"':'')+' style="'+FIELD+'">';
    }
    return {
      name:'form', transition:'none', statusBar:{color:'dark'},
      render(){
        return '<div style="position:absolute;inset:0;display:flex;flex-direction:column;padding:calc(24px + var(--statusbar-h, 0px)) 24px 24px;gap:18px;overflow-y:auto;'+BG+'">' +
          '<div style="color:#fff;font-size:30px;font-weight:800;flex:none;">'+esc(title)+'</div>' +
          field('mcFormName','世界名称',name,false) +
          field('mcFormSeed','种子（留空随机）',seed,true) +
          '<div style="display:flex;gap:16px;flex:none;">' +
            '<button id="mcFormCancel" class="mc-form-btn" style="'+BTN+'background:#5f5f5f;">取消</button>' +
            '<button id="mcFormOk" class="mc-form-btn" style="'+BTN+'">创建</button>' +
          '</div>' +
          '</div>';
      },
      mount(root,ctx2){
        const readVal=(id)=>{
          const el=root.querySelector('#'+id);
          if(!el) return '';
          if(window.WJ_IME&&window.WJ_IME.getFieldText&&el.getAttribute&&el.getAttribute('data-wj-field')==='1'){
            try{ return window.WJ_IME.getFieldText(el); }catch(e){}
          }
          return el.value!=null?el.value:el.textContent;
        };
        const hideIME=()=>{ if(window.WJ_IME&&window.WJ_IME.hide){ try{ window.WJ_IME.hide(); }catch(e){} } };
        const ok=root.querySelector('#mcFormOk');
        ok&&ok.addEventListener('click',()=>{
          hideIME();
          const v={name:readVal('mcFormName'),seed:readVal('mcFormSeed')};
          reply(reqId,v,'mc-form-result'); ctx2.pop(v);
        });
        const cancel=root.querySelector('#mcFormCancel');
        cancel&&cancel.addEventListener('click',()=>{ hideIME(); reply(reqId,null,'mc-form-result'); ctx2.pop(null); });
        if(hasIME){ try{ const f=root.querySelector('#mcFormName'); f&&f.focus(); }catch(e){} }
      }
    };
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }

  ZhuziApps.registerInstalled({
    bundlename: BUNDLE,
    name: '杨桃挖矿',
    icon: './assets/mining.svg',
    initialRoute: 'main',
    version: '3.1.18',
    devices: ['iwuji'],
    disablebackgesture: true,
    styles: `
      .mc-wrap { position: absolute; inset: 0; background: #000; overflow: hidden; }
      .mc-frame { position: absolute; inset: 0; width: 100%; height: 100%; background: #000; border: 0; }
      .mc-form-btn:hover,.mc-form-btn:active,.mc-form-btn.is-pressed { background: #939393; color: #fff; box-shadow: inset 4px 4px 0 rgba(255,255,255,.55), inset -4px -4px 0 rgba(0,0,0,.55), 0 0 0 4px #fff; }
    `,
    routes: {
      main: {
        name: 'main',
        statusBar: { immersive: true },
        render() {
          return '<div class="mc-wrap"><iframe class="mc-frame" id="mcFrame" title="杨桃挖矿" allow="fullscreen" scrolling="no"></iframe></div>';
        },
        mount(root, ctx) {
          const frame = root.querySelector('#mcFrame');
          window.__mcFrame = frame;
          frame.srcdoc = HTML_SRCDOC;
          function onMessage(e) {
            const d = e.data;
            if (!d || d.bundle !== BUNDLE || e.source !== frame.contentWindow) return;
            if (d.type === 'mc-exit') { ctx.close(); }
            else if (d.type === 'mc-request-ime') {
              try { ctx.push(imeRoute(d, ctx), {}, { transition: 'none' }); } catch (err) { console.warn('[mc] ime push failed', err); }
            } else if (d.type === 'mc-request-form') {
              try { ctx.push(formRoute(d, ctx), {}, { transition: 'none' }); } catch (err) { console.warn('[mc] form push failed', err); }
            }
          }
          window.addEventListener('message', onMessage);
          return () => { window.removeEventListener('message', onMessage); try { delete window.__mcFrame; } catch (e) {} };
        },
      },
      ime: imeRoute({}, {}),
      form: formRoute({}, {}),
    },
  });
})();
