const { exec } = require('child_process');
const EventEmitter = require('events');

const monitorEvents = new EventEmitter();

let store = null;
let monitorInterval = null;
let currentFrequency = 5000;

const init = (storeInstance) => {
    store = storeInstance;
};

// Check latency
const checkLatency = (target = '8.8.8.8') => {
    return new Promise((resolve) => {
        exec(`ping -n 1 -w 1000 ${target}`, (err, stdout) => {
            if (err) {
                resolve({ success: false, latency: null, error: 'Ping failed' });
            } else {
                if (stdout.includes('TTL=') || stdout.includes('ttl=')) {
                    const match = stdout.match(/[=<](\d+)ms/i);
                    const parsedLatency = match ? parseInt(match[1]) : 999;
                    resolve({ success: true, latency: parsedLatency });
                } else {
                    resolve({ success: false, latency: null, error: 'Request timed out' });
                }
            }
        });
    });
};

const startMonitoring = (target = '8.8.8.8') => {
    if (monitorInterval) clearInterval(monitorInterval);

    monitorInterval = setInterval(async () => {
        const result = await checkLatency(target);
        monitorEvents.emit('latency-update', result);

        // Log if high latency or failure
        if (!result.success || (result.latency && result.latency > 200)) {
            logIssue(result);
        }
    }, currentFrequency);
};

const stopMonitoring = () => {
    if (monitorInterval) clearInterval(monitorInterval);
    monitorInterval = null;
};

const setFrequency = (ms) => {
    currentFrequency = ms;
    if (monitorInterval) startMonitoring();
};

const logIssue = (result) => {
    if (!store) return;
    const logs = store.get('monitorLogs', []);
    const entry = {
        timestamp: new Date().toISOString(),
        ...result
    };
    store.set('monitorLogs', [entry, ...logs].slice(0, 100));
};

module.exports = {
    init,
    startMonitoring,
    stopMonitoring,
    setFrequency,
    monitorEvents
};
