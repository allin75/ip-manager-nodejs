const { app, BrowserWindow, ipcMain, powerMonitor } = require('electron');
const path = require('path');
const SimpleStore = require('../utils/store');
const ipManager = require('../utils/ipManager');
const monitor = require('../utils/monitor');

// Initialize store
let store;

function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 900,
        height: 700,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js')
        },
        autoHideMenuBar: true,
        frame: false
    });

    // In dev mode, load from Vite dev server; otherwise load built files
    if (process.env.NODE_ENV === 'development') {
        mainWindow.loadURL('http://localhost:3000');
    } else {
        mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
    }

    // Forward monitor events to renderer
    monitor.monitorEvents.on('latency-update', (data) => {
        if (!mainWindow.isDestroyed()) {
            mainWindow.webContents.send('latency-update', data);
        }
    });
}

app.whenReady().then(() => {
    store = new SimpleStore();
    ipManager.init(store);
    monitor.init(store);

    createWindow();

    // Start monitoring with saved targets
    const savedTargets = store.get('monitorTargets', ['8.8.8.8']);
    monitor.startMonitoring(savedTargets);

    // Idle detection
    setInterval(() => {
        const settings = store.get('settings', { idleThreshold: 60, activeFreq: 5000, idleFreq: 60000 });
        const idleTime = powerMonitor.getSystemIdleTime();
        if (idleTime > settings.idleThreshold) {
            monitor.setFrequency(settings.idleFreq);
        } else {
            monitor.setFrequency(settings.activeFreq);
        }
    }, 5000);

    app.on('activate', function () {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', function () {
    monitor.stopMonitoring();
    if (process.platform !== 'darwin') app.quit();
});

// -- IPC Handlers --

ipcMain.handle('get-current-config', async () => {
    return await ipManager.getCurrentConfig();
});

ipcMain.handle('get-interfaces', async () => {
    return await ipManager.getInterfaces();
});

ipcMain.handle('get-interface-detail', async (event, interfaceName) => {
    return await ipManager.getInterfaceDetail(interfaceName);
});

ipcMain.handle('set-static-ip', async (event, { interfaceName, ip, mask, gateway }) => {
    return await ipManager.setStaticIP(interfaceName, ip, mask, gateway);
});

ipcMain.handle('set-dhcp', async (event, interfaceName) => {
    return await ipManager.setDHCP(interfaceName);
});

ipcMain.handle('set-dns', async (event, { interfaceName, primary, secondary }) => {
    return await ipManager.setDNS(interfaceName, primary, secondary);
});

ipcMain.handle('save-history', async (event, { config, name }) => {
    ipManager.saveToHistory(config, name);
    return true;
});

ipcMain.handle('get-history', async () => {
    return store.get('ipHistory', []);
});

ipcMain.handle('start-monitoring', async (event, targets) => {
    monitor.startMonitoring(targets);
    return true;
});

ipcMain.handle('get-monitor-targets', async () => {
    return store.get('monitorTargets', ['8.8.8.8']);
});

ipcMain.handle('save-monitor-targets', async (event, targets) => {
    store.set('monitorTargets', targets);
    // Restart monitoring with updated targets
    monitor.startMonitoring(targets);
    return true;
});

ipcMain.handle('stop-monitoring', async () => {
    monitor.stopMonitoring();
    return true;
});

ipcMain.handle('save-settings', async (event, settings) => {
    store.set('settings', settings);
    return true;
});

ipcMain.handle('get-settings', async () => {
    return store.get('settings', {
        activeFreq: 5000,
        idleFreq: 60000,
        idleThreshold: 60
    });
});

ipcMain.on('app-minimize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    win.minimize();
});

ipcMain.on('app-close', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    win.close();
});
