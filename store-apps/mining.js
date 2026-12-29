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
    background-image:url(data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAUvklEQVR42l2bWVdUVxaA79/ptUBFUZkKfNEYTdRE0QjG7ncNU1MMEZGAmPg3+o9Wr2+f/Z3a8FCr4NYZ9jzfYffJrcnZm6XJ37+vTb68Xpwcvbg7+eu35cnlu9V49nVjNDl/uzL5z9q/4jf+5jn/87nYWJl8f/9gMn52Z/J5fSH2fvr13uTTy/vx+//2f518fDQzOXm1MNn/+fbk4PmdyX9/movfPjyamWw9vjHZe3or1v/xw2zAwFrOYS/rvrxeaue+vB97gYNv9gI7+z+/Wojvf94/CPhYzzmcycd7+JtzDp/PB47D8S93A4k/f70Xh3Fw23w/PjznUAARKRETSNYcPLsT33zGz25PTl7eD0Dcy7l8uI//A9k3S7H+6+Zo8uHhTNx/+GI+9nG36/Z+mpucri9Ojn5piG//eCPWHL2YD+Kz7tu71cnW49k4f/vHm/GM89gH4mOI/+xOrIchl5urQYSBP7iEDXAILgLUeSLHYn6DwnIEpOACXN97OtfXcA7PkJKLtyuxHqLtPr0Vf/M5z+dIHgREwgBk+/GNyc6TmwEDyJ++XuyIgawwwtWjJCKw+psMAS7vBA+I5RlKsUzjM/AQUZCSSANiyiEAwgFwajfFayepe7k5ioMAGCQgAv+znwsBFK7CMZGfqtpSEAKu8GnnrQb3IQaI8c05iiyc5W/g4Zv7gLOpyOLk08t7QcCtJAYfiLif56tCSAP/AwdrBpCCi4gP4gKQ/KC4Nq4tB+LqF9IA9Zq43biiMiAG8KytaqX+ct73fz+IbwjLeqUQ6VHqeI6Io7uILveepcooWfwNsbiL/ZwbDEj1kCm7T252uPn/n/drE23fIDICpH4jKvwtFdXdszfLAai2AEnY/7khqHiJPHvhomfygQOsA3DsBPcDuGoGV9kHwDyHKZxVz/BuGKeuB/y5by/FH6lAwlQn4IIYEIk93DVgiaGGRscLMExehFgpllh4RBuuhyXdHAVCHIYq8c1vegsBCgOXYs2dqI36CkDcD8fU44powLMxCgk6Sc6r99zXpGa2P/uQNkkvxhokdZySpIRz5wAAUhZRrG5PN1KlAnUYpzXlGYQCOYzeXrq3igDPBVK1+ZCiWV2d6gaB4DrPwhaldGqruBtb4TPuUuT9H3VlLc+VVmDbTXcZaphSOkAZL4PT4QHeLodUXGw0KUA1sBFQ/xi3tTEKiQCRozRciJZiCDIQE+RBRoqr+yJ+VBDRrQHHXnoNjKV/A+dJAh9cfjjT9/LNfqQRuDTY9S5cIzCBA5IGXOwZ4DaioA04/qX5ffSG3wxsAAxjdJIBC5shCtwAMAmJi6qIcTFxgUByFwSC2Kdhve8Xe7LaORnnvrwf3AQh9sE9foNJIsZZEB03ChOaJ2uuVYvvPvA4+225u2zODjeIpVWceaiI6j4gCv9zKB8uBSDW6p40pBAPgFQpgAcZpEHp4IOEwcWrLmouXFkY3/VmQPkf4hvxcZcBTvPzN6/4eJjBneBkQATMrDduQII5K4wgl3Mo34gpCzjAgITnEUllqMuBiNDUKzTXBHK6HVSIcwCeZ3zUvX108cnNIB57+BZJzmkh61yXQiSL/0GuEX4hjOZOujZghnGKvQZS1TtImwGcMga4wSeM4G6KCSJkjK4L0/DxvIpfo3bz9QCjnhI9ggBIQXUABHmNFmshrPGAxDTcVpKMB+CUtkDiwxB+/xIquhzqxZ3ChZ1RSiLKzLtlKvu4n+8wguh5iNLjG7GA/8NfpusCUTacp6RoseNZBis8AxjVRHWKaC+tMIDATc7kGXdxJ5w3CYoYYH0x1IU1IIZdOgvbdDdUgm/28jtq1OzKQhAIJh2l7YhIcH2xSyofcDKC5cP5QyQbqQ9SEa6of4oelOUSDY9uib0X6TYhHHqHPp+Hzi91/TxIQoThfD4fnEQitOL6cMSSu3WJLeC5FRJ5EVHjqIe35i0REWZAJ7LGIBCDPeYE5i0a0UErrC6DNAfzP8BgqEDYOL2Fofe6v+b5Tsm+Ind4vRh6ixGEygBuvCHiqoCJkplauONURxE3PP6Sxo+1TSLWItLzPD/jEPWlbkfAQ+nVFsmQAS7qwjj8MsXM2Bq3ZrytQQvdf7vSoqufb/eLWYfoI56u5zz+vkxuyoWDEk7LDRCGARD98l0jnskOXL9ML8VHV8xeJQFkw71FuDtq926uBmO4VwkWZqR0CF34YbaHsxwOcOiStQI4z29s4DCtu+rTrPdsXKgBU8eM9Zsorva9cMhiB+u4g/OwJdYkvkVoPR/n16KJqiHh+HAuxGctkgHcGEHW6BEM+CDwRYbWQ9U/DRWWVR2X4nKiclv9BHGIxjlczG/fkjsAgbG6nsgYk2tPWiS32kPiFkTdiPPM/z1Dd6tKwhhiFYh9kdkldwu3qTOEALdWIWoqMeyHDo2uAGf+zXfoeV7E2m9JFP4WECM/KGrxwchPUYd4Zm0AqLjC/b8jZr/dy1jdrb5tXGSd0apG1aAL4hi8sZZzNLKua8a8BWPADGGBH4YPDeEmYgY8xt4s1o0hmgY0EIVLz/MSqzyIulFl1Pwy0tPYgQRAW5YCaGOPni6Hj251Am3TVrjouR5SYwy5H3iNKRB9s0nULbLNzEkkoAWZnUyJWT8odgY5kVC8Wgg94pkqEKFsegrrAx8jGbobv52kN+E8CQkiBj4Aw+VIlUmR/h3uWPmJYOb9g04Y3Znua5ooaRhXU6pGHVltRE/nH8/GWr0MUqmUD3BRK7mVFlR/LDf3s6gAUgcZoJgyh5qkOBs6AzAU5kNcoJiyr1V+bl/RZYwX9+v/TZ8BHAKrUljv81QTRdtYotYygJGzlA4j1hroqU6DFNVFHKQKgKwFSwEwrzb0RBX003AbkTcpErn9dDkGSiJsKY09IMx9EOo8YwYtN4jEukczGZne7ecAsxUkEWKN+Y12CSNcw3juVuV6IESCojuTEHDqLOp2y1EHwCU1X74WfxPK6u+N3fcyOQFw43U5ZNIUljq5zR0AhPg297gYqmZdUDtS3aueJ9zs+kKshdC1wCJjdbXWDyyvW9gZoGBrXExLYnK3JR63s+bekG1lsNWeP1hcgFDfM6HRAmMXIHCVAj2O4bOusFr3KL3F3pa/wxSM6HnZwx1WpbDmumhtEXAr7u7hjFY/WOo2ZsBfH6YRUvfkpkVPDteXV6t/mvm9KaicrjWC6vMNh83rOQckgrDpSlUb7QXcIqzGcAID646zLgkxI+8g2EkCmPXBHOsMLXS+l3ZttjdqwH0wsfgUpaLZzjUuVD3C9SGaeQmHowYRbDxp5XJFXgusdbZ89UcWVi8K8QxlqwHjPM4xsxO+/RJyuxYCg4geQl2v9yMJ/A0+xgecDyFhRBCAjSAB1/kf0dOS64vdxGXoOVb9enRX/TmUxmp/TbfKOTyDmxDBkpR1AqTBtlekuqnn19tyJ5n1naWdQNqMLbT4nNU8wdoVotUSmrBGY4RamVmZqaXFEEUTohxFKetmL4igSyJwGE2M2W40IVJUcZNzWmV+gyOqSm2bQXzLXbXgqWpeZg8RI4k0WW/g28TJIMjkSa9jRBptt/UWQ2BfBoDeSQ+wm+L8NTMpgVZvQApETYXtDVg/gDsRiibROJfntUh6mJ7EAMjChhGfRjXUZWPUu8UQLe7NeGQriyhRrVpf6HlDJfTnLJTogtkLbtzzIStVg9ZXwGxF878dG4MQAKl9hIuM1VUTe4nmDlrrBtyoN1t6LSALLqeZzrJfgwmXt5Or1b1Z94Ojqkz0JTZWevpbCR7Z36OZK/mJlWuIExUhLsJK8sN+HmqjVItp0VRR1KprpIzDrbxKAIC1kqzrMRgBOCPAqY7fD2JB/NY9mu8w8DfnyTTPMw7hbrhsY8V2ndVsPiZ0MV/ww+xkOM0sDXE4yuqphU4AtIR8kVmZXPmU3sIMT4C01pa+dYMthG69fjn4tXSYEUtdmT087qtEU91IjKLF9nAmnl2kWOtF9opdiarw86m98hwYDvyDHV07QKcl5z/K3FyC7F5rLVfLf/JqqmumnGZt1TuIhPoLIHWA4p9MhGrLDKTknnlJNFeykMtdhuDWIIw3vPM4w+zmrpf6nsEhArhtAGNSs599gm4Hkpq1LwcXTTZsStpQrQQKwxNx/3wHFJE1trAdv5XusVWXbvf4Ho+CRLUCy83uqZTAcOdPb3V1kJE8h4BKYzRkS4A2WMmthiaSkN/XgjDO/XCAqXE1cLo4DU4XPbrFm6OuCtoDE5la3bEhU+8/e7PU1cJSnenudmap37JZagbqXiWIuw2ZjV7Zy7mm5ENtGSniYVBSpG1QGrEp5kZ20VHeHPUOzVHW7dVlVSnKbTns0PS0VX0dcTGwkTOW1C6i3NUkc5w5Pbpb64EaQKRHo3wQtmGld5ZqkgThVJlB1xMFyNL+MqSFQGZoFiCisJHxP/87dQUSPDsuNTyQjamRdDu1ZGbqCocd0bk+DGFQ1OBoQw0WZkIlNkfTJihDFzlnYD9R11ezSfAwzxjkkp1gECG5+FpcnUUJAyUO5jl66SWWs/azXmC5yp6hamC9AWROs//w3/QMfyQH7QvUrLHGKrrW6DdkhUpJc5iidZuWeoFXlajhO7AMJjVfsoEghezBOfOjAZK7cNIBKcvj1R8riiYmcOQip0Y0inD1POOLj1nwqOqmNKpO4XbzN23Sbk6WHUZU2UbhouyV9kh4wS2ywuw9SuDoDZr5OVNnOGkxlMuDIOGGWiLEZQDN3trkcP5GUbfMZQQZ5e93LTuL+CAHJ51JcphBSaqGESSNP6r+m99raEHQSlNTweWekJnQsT6GpDQmSMKXjJX/zElPOKeFjtLzw5kwNHoHkW7l8FbaNh5vVaG13l43N7dIilSprxZC9dusq7qtWzX/sLFiOr6d0mTXqQVubTpF629yBy6nmdmGClh4CHeRroGNEILD/8qiaXSHMsUcX7PyRoSXCcBRdnKhOmtaYrPS9ZLzW+zQsjZ1WlcGx+wXmGTtRaFjLlvcS32w0mBJ14iagbQ1TnU90vnn08JPGG6SoejlJzVq7F9VQUQsVlxPTkiVzcD2y3zhfoaxtrkhqt+2sMdpb5wRYi3A2b+3qFGnxWoMwTrnF/dyGqV3jlJleP4h5xCixJ9nIMkDVaBxckEfW11YSEIGSvpTuV2DH8db4BbrnTOGiIdZO1D8rOTKPbvJ5h/V4rMnutPJvXGp6ZtIudahSLhvQ8dpsBoJSiQM4uBIm8mCiZHjKmFhMw7fzXa13DAcVSIUa9Yb19tkjdCWOD6HFozV9Rh8O7sXAVVmgabDtu/tCsdQxKsWV9h9djax9w2ye+R4DDbMQKg1b243FTiLUPdmVoPboU5v2NxoVeG1KzV2g6WWQY56pQiiGoNfL7KeZNCk1dZWaHs+lgEt1cf6Hsg5IeZwJ8wCMVttjtCaGVoBIunSZYM4H/YN04Ghhd5QGGent46X1Bl8La7q4roak3/NSY6DjNV1O+y33aUB/JiAh4HK2QLH7R19kbisG2ewdJz1fd2irlU3/FfpehlXfM+GqnHKUKs36sVpWky5u5d5vmmp1V08AsBFZSbzccV5nKmr7icGLV61Jgbng4CBl7HATtYAIBLI2UGKMt3mqKsanNToOYkCcYIYyX1tDTWIjyVHkBjjnDMadB+6tOicBKXvRUICVadT162xUMNfmxE1uZFbRoGoURt4WLvSNtMOVLeFnWnt67k+Sj91myu9SKIa1BDabztFrrMLZZdJiQkb4FSWY25nWcToHZY0ggIOElE/6DH94pW6YVj69Ta5aSDz0VdWfprrr7DYA9TV6YKNHM0ujVEq4X1VxmoR6yy165X0UCZoEtygzvA/ZoQEAm5t51ATnOfDYn5HjI35G9daH76rxovWMjPdNf7WfjSbcq8nLbXNBQJGoMKylx2eKnkYWuuRFmxgjuqkhzKKFObttBdGoDGtmq/qDBxeLXadBqvNUg6zv44kbKXB2slRVau1UWb/sVVgjBW0yrVmCMcBxDS1vrFiZzrGY17cjY5VTKM/nZbPHdLYM2tMCRpnym4sUQcz93OiTOmJdLjm/VpikZd7+nwoZsVVy29AUnP468UKIzvj/jol6mDE9G2OB1crU9lXgPAGV2HZ0yUeZW/STPI0cxQYoH2zKdokY65nj8DZjaCIVZ/sGJwDU3oFx9zkvJOb9d0guPM9fpvre3SdEfFl6K0qWBS1L1jHc2MKJQ1gnQnUhR6XOkBt79dqte8SuV9DONjdrVR3pqeNwt7tFtgiSeP8vd4UlXNnOda6W2Z3rCEqWaqMo7EiYfP1+qsx5hSH2UWyI8z9ht8iZGX7rLz6Y7Gnvr/knFNUhZ0FdDwu2kdF1EVS0UT/vmVRwyns4wyb28uMs31dTIlm4uFQhWJdc/2w/r+vhWFVR5E83xWwpFUzvGl3aTrYBUEt3LRK93xv5FytFDXihxF0Sqy+GqPOavwioWEipMzfA2TVV8RawjlY4TCVFSFthnm/7szQuL4EcZGVqNr5cSjTSNU4ADtgdlkrSds5ik+eo/Q69ucc4SCAZ1H0nOul68MMZFr6uNJ1VL9sT85C5/nb6dj8VifYjf5qnbZC3a0Fyl46S8lw1K3qrI2UeK8xOX6Rk6u+aBWFmOxk+UZZFHEez/ak6OtGmyazYTPYkrbxofX3BadoeOR8jcYGisNR63TV4qv7jqspghZFzTEcWgzjmGmy7xv4YqTjcVj/9pbqrf5ukm+KWGP0/WTdpNJ8mt7HRgnEQB2FZ9guras2HDHNpmplWPG8zNq/09uHmf35QqLAqVKXWW5XXXxTJLrFG6MrzdIW1LRQ16qTtQQHKkyirFrh9iyZ+4K2Cd5uluJOyqTLOHMV+xlRD1ACPmcS4ktFFhT2S3Bh0BLv5JhHpFW3v28Hts7wmScYCYa3eNLqAbarTKNt1JjSWmCJ+D9FGbsVb4g9mapoD5V/mBpio0glE6QN9KIoWl+JjXG4bGVpUX2x0WxP46KBi5I5OgfXnk1fjVd1TIdj2jylyMqwfQFVpwUyi/0NUF9w8mXJeHUup8dwgz2IS/twmQMUUb0il8jwWqkzy7S5A5P/D/q8ey4B5EbrAAAAAElFTkSuQmCC);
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
  if(!hasSavedPos)snapToGround();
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
  function canAdd(id,count){
    let left=count,max=maxStack(id);
    for(const arr of [inv.hotbar,inv.main])for(const s of arr){if(s&&s.id===id)left-=Math.max(0,max-s.count);if(left<=0)return true;}
    for(const arr of [inv.hotbar,inv.main])for(const s of arr){if(!s)left-=max;if(left<=0)return true;}
    return left<=0;
  }
  function addToInventory(id,count){
    const max=maxStack(id);let left=count;
    for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){const s=arr[i];if(s&&s.id===id&&s.count<max){const mv=Math.min(left,max-s.count);s.count+=mv;left-=mv;}}
    for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){if(!arr[i]){const mv=Math.min(left,max);arr[i]={id,count:mv};left-=mv;}}
    return left;
  }
  function addStackToInventory(stack){
    const max=maxStack(stack.id);let left=stack.count;
    for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){const s=arr[i];if(s&&s.id===stack.id&&s.count<max){const mv=Math.min(left,max-s.count);s.count+=mv;left-=mv;}}
    for(const arr of [inv.hotbar,inv.main])for(let i=0;i<arr.length&&left>0;i++){if(!arr[i]){const mv=Math.min(left,max);arr[i]=cloneStack({...stack,count:mv});left-=mv;}}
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
      const a=drops[i],b=drops[j];if(!a||!b)continue;if(a.stack.id!==b.stack.id||itemDurValue(a.stack)!==itemDurValue(b.stack))continue;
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
    root.querySelectorAll('.mc-inv-scroll,.mc-creative-list').forEach(el=>{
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
      dstArr[di]=srcCreative?{id:src.id,count:count}:cloneStack(src);
      if(!srcCreative){src.count-=count;if(src.count<=0)srcArr[si]=null;}
    }else if(dst.id===src.id){
      const can=Math.max(0,max-dst.count),mv=Math.min(count,can);
      if(mv>0){dst.count+=mv;if(!srcCreative){src.count-=mv;if(src.count<=0)srcArr[si]=null;}}
    }else if(!srcCreative){
      /* 移动到不同物品上：整组交换，而不是吃掉目标物品 */
      const temp=dstArr[di];
      dstArr[di]=src;
      srcArr[si]=temp;
    }else{
      /* 创造物品放到不同物品上：直接替换为整组 */
      dstArr[di]={id:src.id,count:count};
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
        const d=pool.arr[i];if(!d||d.id!==s.id||d.count>=max)continue;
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
          const d=pool.arr[i];if(!d||d.id!==s.id)continue;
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
    for(const t of targets){const d=t.arr[t.idx];if(d&&d.id===s.id&&d.count<maxStack(s.id)){const mv=Math.min(s.count,maxStack(s.id)-d.count);d.count+=mv;s.count-=mv;if(s.count<=0){arr[slot.idx]=null;}moved=true;if(!s.count)break;}}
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
    version: '3.1.11',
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
