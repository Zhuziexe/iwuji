# iWuji

[简体中文](./README.md) · **English**

> A zero-dependency, purely front-end **web-based mobile OS (WujiOS)** and **web-based desktop OS (ZhuziOS)**. Just open it in a browser: a realistic phone shell, home screen, Notification & Control Center, themes, file manager, app store, and 40+ mini apps. You can also write and install your own apps (an app is just a JS file).

Written in plain **HTML / CSS / JavaScript** — no build step, no `node_modules`, no framework. Every app is an ordinary `.js` file registered via `ZhuziApps.register({...})`.



## Live Demo

- iWuji (web phone / iWuji OS): <https://zhuziexe.github.io/iwuji/>
- ZhuziOS (web desktop OS): <https://zhuziexe.github.io/iwuji/zhuzios/index.html>

🎈 Just click the links above to try it online.



## Run Locally

> ⚠️ **Do NOT just double-click `index.html` (the `file://` protocol).**
> The app store manifest (`store/apps.json`), store product data, meal data, and app source code during installation are all loaded via `fetch()`. The `file://` protocol is blocked by browser CORS policy, leaving the store empty and apps uninstallable. 

Use any local HTTP server instead:

```bash
# Python
python -m http.server 8080

# or Node.js
npx serve .
```

Then open <http://localhost:8080/> in your browser.

> Some features need browser permissions or a secure context: geolocation, camera/microphone, battery, and real map tiles require **HTTPS or localhost** and will prompt for permission on first use. Unsupported browsers automatically fall back to simulated data.



## Entry Points

| File | Purpose |
| --- | --- |
| `index.html` | **iWuji phone simulator** — the phone shell (frame, side buttons, fullscreen) that loads the OS in an iframe; this is the normal entry point |
| `wujios.html` | WujiOS core system — do not open directly |
| `zhuzios/index.html` | **ZhuziOS desktop simulator** — the normal desktop entry point |
| `phone.html` | Standalone phone page |



## What's Inside

**System-level**: home screen with pages, draggable icons, Notification Center, Control Center (brightness / volume / always-on, etc.), wallpaper themes, file system, backup & restore, app installer & store, real battery level in the status bar, and Developer Options (tap the version number 7 times).

**Built-in apps**: Calculator, Camera, Clock, File Preview, Files, Phone, Photos, Settings, Task Manager, Themes, Weather, Gallery.

**Store apps**: Milk Map, Metro Map / Drive the Metro, Wuji MC, Notes, Music, Radio, Wuji Bilibili, AI News, Encyclopedia, Stocks, What to Eat Today, and more.

> Download **Wuji Chick** from the App Store and raise one of your own:

<p>
  <img src="./assets/chick/chick.svg"      width="128" alt="Idle chick">
  <img src="./assets/chick/phonechick.svg" width="128" alt="Chick playing phone">
  <img src="./assets/chick/bathchick.svg"  width="128" alt="Chick in bath">
</p>



## Writing an App

An app is just a JS file that calls `ZhuziApps.register()`. Write it by hand:

```js
ZhuziApps.register({
  bundlename: 'com.example.helloworld',
  name: 'Hello World',
  icon: './assets/app.svg',
  initialRoute: 'main',
  routes: { main: { name: 'main', render() { return '<div>Hello!</div>'; } } }
});
```

* Put apps in `store-apps/`, register them in `store/apps.json`.
* Read device info from `OpenZhuzi.config`; test capabilities with `OpenZhuzi.can('capability')` — never `platform === 'pc'`.

## Directory Layout

```
.
├── index.html            # Phone shell + iframe entry (kept at root)
├── iwuji_neo.html        # iWuji Neo shell (kept at root)
├── openzhuzi/
│   └── openzhuzi.js      # Shared runtime: one file exposes window.OpenZhuzi
├── apps/                 # Built-in apps (shared by iwuji & zhuzios)
├── iwuji/
│   ├── wujios.html       # WujiOS core system
│   └── os.css / ime.js / control-center.js / ...
├── zhuzios/
│   └── zhuzios/index.html      # ZhuziOS desktop system
├── store-apps/           # Store apps (36)
├── store/apps.json       # Store manifest
├── assets/               # Icons and images
├── styles/               # Shared styles
├── themes/               # Themes
├── scripts/              # Helper scripts
└── .github/workflows/    # Scheduled tasks
```




## Compatibility

Targets modern Chromium / Firefox / Safari. Latest desktop Chrome / Edge or a mobile browser is recommended. `getBattery`, `wakeLock`, and similar APIs fall back to simulated values when unavailable; camera and geolocation features require user permission.



## Notes

This is a hobby / toy project for tinkering with front-end and "OS-like" interactions. It is **not** a real operating system and is not intended for production. Weather, news, map, and other data come from third-party public services, so availability depends on those services.

Issues and PRs are welcome — especially new mini apps 😄
