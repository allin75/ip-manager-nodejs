const { exec } = require('child_process');
const iconv = require('iconv-lite');
const path = require('path');
const fs = require('fs');
const os = require('os');

let store = null;

const init = (storeInstance) => {
    store = storeInstance;
};

// Helper to execute PowerShell commands with proper encoding (normal privileges)
const runCommand = (command) => {
    return new Promise((resolve, reject) => {
        exec(
            `powershell -Command "${command.replace(/"/g, '\\"')}"`,
            { encoding: 'buffer', maxBuffer: 1024 * 1024 },
            (error, stdout, stderr) => {
                const output = iconv.decode(stdout, 'cp936');
                const errorOutput = iconv.decode(stderr, 'cp936');
                if (error) {
                    console.error(`Command failed: ${command}`, errorOutput);
                    reject(errorOutput || error.message);
                    return;
                }
                resolve(output.trim());
            }
        );
    });
};

// Helper to execute commands with admin privileges via PowerShell Start-Process -Verb RunAs
const runElevatedCommand = (command) => {
    return new Promise((resolve, reject) => {
        const tmpOut = path.join(os.tmpdir(), `ipmgr_out_${Date.now()}.txt`);
        const tmpErr = path.join(os.tmpdir(), `ipmgr_err_${Date.now()}.txt`);
        // Wrap the command in a PowerShell script that runs elevated
        const psCommand = `Start-Process -FilePath 'cmd.exe' -ArgumentList '/c ${command.replace(/'/g, "''")} > "${tmpOut}" 2> "${tmpErr}"' -Verb RunAs -Wait`;
        exec(
            `powershell -Command "${psCommand.replace(/"/g, '\\"')}"`,
            { encoding: 'buffer', maxBuffer: 1024 * 1024 },
            (error) => {
                let stdout = '';
                let stderr = '';
                try { stdout = fs.readFileSync(tmpOut, 'utf8'); } catch { }
                try { stderr = fs.readFileSync(tmpErr, 'utf8'); } catch { }
                try { fs.unlinkSync(tmpOut); } catch { }
                try { fs.unlinkSync(tmpErr); } catch { }

                if (error || stderr.trim()) {
                    reject(stderr.trim() || (error ? error.message : 'Unknown error'));
                    return;
                }
                resolve(stdout.trim());
            }
        );
    });
};

// Get current IP configuration
const getCurrentConfig = async () => {
    try {
        const output = await runCommand('Get-NetIPConfiguration | Format-List');
        return output;
    } catch (error) {
        throw new Error('Failed to get IP config: ' + error);
    }
};

// Get network interfaces list
const getInterfaces = async () => {
    try {
        const output = await runCommand(
            "Get-NetAdapter | Where-Object {$_.Status -eq 'Up'} | Select-Object -Property Name, InterfaceDescription, Status, MacAddress | ConvertTo-Json"
        );
        try {
            const parsed = JSON.parse(output);
            return Array.isArray(parsed) ? parsed : [parsed];
        } catch {
            return [];
        }
    } catch (error) {
        throw new Error('Failed to get interfaces: ' + error);
    }
};

// Get detailed config for a specific interface (DHCP vs static, IP, mask, gateway)
const getInterfaceDetail = async (interfaceName) => {
    try {
        const output = await runCommand(
            `$iface = Get-NetIPInterface -InterfaceAlias '${interfaceName.replace(/'/g, "''")}' -AddressFamily IPv4; ` +
            `$addr = Get-NetIPAddress -InterfaceAlias '${interfaceName.replace(/'/g, "''")}' -AddressFamily IPv4 -ErrorAction SilentlyContinue | Select-Object -First 1; ` +
            `$route = Get-NetRoute -InterfaceAlias '${interfaceName.replace(/'/g, "''")}' -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Select-Object -First 1; ` +
            `@{ Dhcp = $iface.Dhcp; IP = $addr.IPAddress; PrefixLength = $addr.PrefixLength; Gateway = $route.NextHop } | ConvertTo-Json`
        );
        const parsed = JSON.parse(output);
        // Convert prefix length to subnet mask
        const prefixLen = parsed.PrefixLength || 24;
        const maskNum = (0xFFFFFFFF << (32 - prefixLen)) >>> 0;
        const subnetMask = [(maskNum >>> 24) & 0xFF, (maskNum >>> 16) & 0xFF, (maskNum >>> 8) & 0xFF, maskNum & 0xFF].join('.');
        return {
            dhcp: parsed.Dhcp === 'Enabled' || parsed.Dhcp === 1,
            ip: parsed.IP || '',
            mask: subnetMask,
            gateway: parsed.Gateway || ''
        };
    } catch (error) {
        console.error('Failed to get interface detail:', error);
        return { dhcp: true, ip: '', mask: '255.255.255.0', gateway: '' };
    }
};

// Set Static IP (requires admin - will trigger UAC prompt)
const setStaticIP = async (interfaceName, ip, mask, gateway) => {
    const cmd = `netsh interface ip set address "${interfaceName}" static ${ip} ${mask} ${gateway}`;
    return runElevatedCommand(cmd);
};

// Set DHCP (requires admin - will trigger UAC prompt)
const setDHCP = async (interfaceName) => {
    const cmd = `netsh interface ip set address "${interfaceName}" source=dhcp`;
    return runElevatedCommand(cmd);
};

// Set DNS (requires admin - will trigger UAC prompt)
const setDNS = async (interfaceName, primary, secondary) => {
    let cmd = `netsh interface ip set dns "${interfaceName}" static ${primary}`;
    await runElevatedCommand(cmd);
    if (secondary) {
        cmd = `netsh interface ip add dns "${interfaceName}" ${secondary} index=2`;
        await runElevatedCommand(cmd);
    }
};

// Save config to history
const saveToHistory = (config, name) => {
    if (!store) return;
    const history = store.get('ipHistory', []);
    const newEntry = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        name: name || 'Auto-Save',
        config
    };
    store.set('ipHistory', [newEntry, ...history].slice(0, 50));
};

module.exports = {
    init,
    getCurrentConfig,
    getInterfaces,
    getInterfaceDetail,
    setStaticIP,
    setDHCP,
    setDNS,
    saveToHistory
};
