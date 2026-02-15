const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // IP Management
    getCurrentConfig: () => ipcRenderer.invoke('get-current-config'),
    getInterfaces: () => ipcRenderer.invoke('get-interfaces'),
    getInterfaceDetail: (name) => ipcRenderer.invoke('get-interface-detail', name),
    setStaticIP: (data) => ipcRenderer.invoke('set-static-ip', data),
    setDHCP: (interfaceName) => ipcRenderer.invoke('set-dhcp', interfaceName),
    setDNS: (data) => ipcRenderer.invoke('set-dns', data),
    saveToHistory: (config, name) => ipcRenderer.invoke('save-history', { config, name }),
    getHistory: () => ipcRenderer.invoke('get-history'),

    // Monitoring
    startMonitoring: (targets) => ipcRenderer.invoke('start-monitoring', targets),
    stopMonitoring: () => ipcRenderer.invoke('stop-monitoring'),
    onLatencyUpdate: (callback) => ipcRenderer.on('latency-update', (_event, value) => callback(value)),
    removeLatencyListener: () => ipcRenderer.removeAllListeners('latency-update'),
    getMonitorTargets: () => ipcRenderer.invoke('get-monitor-targets'),
    saveMonitorTargets: (targets) => ipcRenderer.invoke('save-monitor-targets', targets),

    // Settings
    saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
    getSettings: () => ipcRenderer.invoke('get-settings'),

    // App
    minimize: () => ipcRenderer.send('app-minimize'),
    close: () => ipcRenderer.send('app-close')
});
