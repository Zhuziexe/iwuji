const BUILTIN_APPS = [
    { bundlename: 'com.wujios.phone', name: '电话', icon: './assets/phone.svg', src: 'apps/phone.js', version: '2.3.4', devices: ['iwuji','pc'] },
    { bundlename: 'com.wujios.weather', name: '天气', icon: './assets/weather.svg', src: 'apps/weather.js', version: '1.1.5' },
    { bundlename: 'com.wujios.camera', name: '相机', icon: './assets/camera.svg', src: 'apps/camera.js', version: '1.5.0' },
    { bundlename: 'com.wujios.clock', name: '时钟', icon: './assets/clock.svg', src: 'apps/clock.js', version: '1.1.4' },
    { bundlename: 'com.wujios.settings', name: '设置', icon: './assets/settings.svg', src: 'apps/settings.js', version: '1.1.7' },
    { bundlename: 'com.wujios.photos', name: '图库', icon: './assets/photos.svg', src: 'apps/photos.js', version: '1.4.2' },
    { bundlename: 'com.wujios.recorder', name: '录音机', icon: './assets/recorder.svg', src: 'apps/recorder.js', version: '1.1.0' },
    { bundlename: 'com.wujios.wujigallery', name: '应用市场', icon: './assets/wujigallery.svg', src: 'apps/wujigallery.js', version: '1.0.6' },
    { bundlename: 'com.wujios.calculator', name: '计算器', icon: './assets/calculator.svg', src: 'apps/calculator.js', version: '1.0.1' },
    { bundlename: 'com.wujios.themes', name: '主题', icon: './assets/themes.svg', src: 'apps/themes.js', version: '1.0.1' },
    { bundlename: 'com.wujios.taskmgr', name: '任务管理器', icon: './assets/taskmgr.svg', src: 'apps/taskmgr.js', version: '1.0.0', devices: ['pc'] },
    { bundlename: 'com.wujios.files', name: '文件管理', icon: './assets/files.svg', src: 'apps/files.js', version: '1.5.1' },
    {
        bundlename: 'com.wujios.filepreview', name: '文件预览', icon: './assets/filepreview.svg',
        src: 'apps/filepreview.js', version: '1.1.0', hidden: true,
        fileTypes: [
            { ext: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico', 'avif', 'heic'], role: 'viewer' },
            { ext: ['mp4', 'webm', 'mov', 'm4v', 'mkv', 'avi', 'ogv'], role: 'viewer' },
            { ext: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'opus', 'wma', 'amr', 'aiff', 'ape', 'oga'], role: 'viewer' },
            {
                ext: ['txt', 'md', 'markdown', 'json', 'xml', 'html', 'htm', 'css',
                    'js', 'mjs', 'ts', 'jsx', 'tsx', 'yml', 'yaml', 'ini', 'toml', 'log',
                    'sh', 'bat', 'ps1', 'py', 'rb', 'go', 'rs', 'java', 'c', 'h', 'cpp', 'hpp',
                    'cs', 'php', 'sql', 'lua', 'csv', 'tsv'],
                role: 'viewer'
            },
        ],
    },
    { bundlename: 'com.wujios.terminal', name: '终端', icon: './assets/terminal.svg', src: 'apps/terminal.js', version: '1.0.0', devices: ['pc'] }
];

const PRELOAD_SCRIPTS = [];

window.BUILTIN_APPS = BUILTIN_APPS;
window.PRELOAD_SCRIPTS = PRELOAD_SCRIPTS;
