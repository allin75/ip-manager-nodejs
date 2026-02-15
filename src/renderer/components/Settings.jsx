import React, { useState, useEffect } from 'react';

function Settings() {
    const [activeFreq, setActiveFreq] = useState(5000);
    const [idleFreq, setIdleFreq] = useState(60000);
    const [idleThreshold, setIdleThreshold] = useState(60);
    const [monitorTargets, setMonitorTargets] = useState([]);
    const [newIp, setNewIp] = useState('');
    const [ipError, setIpError] = useState('');
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        try {
            if (window.electronAPI) {
                const settings = await window.electronAPI.getSettings();
                if (settings) {
                    setActiveFreq(settings.activeFreq || 5000);
                    setIdleFreq(settings.idleFreq || 60000);
                    setIdleThreshold(settings.idleThreshold || 60);
                }
                const targets = await window.electronAPI.getMonitorTargets();
                setMonitorTargets(targets || ['8.8.8.8']);
            }
        } catch (err) {
            console.error('Failed to load settings:', err);
        }
        setLoading(false);
    };

    const validateIp = (ip) => {
        const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
        if (ipv4Regex.test(ip)) {
            const parts = ip.split('.').map(Number);
            return parts.every(p => p >= 0 && p <= 255);
        }
        const hostnameRegex = /^[a-zA-Z0-9][a-zA-Z0-9.-]+$/;
        return hostnameRegex.test(ip);
    };

    const handleAddIp = () => {
        const trimmed = newIp.trim();
        if (!trimmed) return;
        if (!validateIp(trimmed)) {
            setIpError('IP 地址格式无效');
            return;
        }
        if (monitorTargets.includes(trimmed)) {
            setIpError('该 IP 已存在');
            return;
        }
        setMonitorTargets([...monitorTargets, trimmed]);
        setNewIp('');
        setIpError('');
    };

    const handleRemoveIp = (ip) => {
        setMonitorTargets(monitorTargets.filter(t => t !== ip));
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddIp();
        }
    };

    const handleSave = async () => {
        try {
            if (window.electronAPI) {
                await window.electronAPI.saveSettings({
                    activeFreq: parseInt(activeFreq),
                    idleFreq: parseInt(idleFreq),
                    idleThreshold: parseInt(idleThreshold)
                });
                await window.electronAPI.saveMonitorTargets(monitorTargets);
                setStatus('✅ 设置已保存');
                setTimeout(() => setStatus(''), 3000);
            }
        } catch (err) {
            setStatus('❌ 保存失败: ' + err);
        }
    };

    if (loading) {
        return <div className="text-gray-400">加载中...</div>;
    }

    return (
        <div className="flex flex-col h-full">
            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto space-y-6 pb-4">
                <h1 className="text-2xl font-bold text-blue-400">设置</h1>

                {/* Monitor Targets */}
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-300">监控目标 IP</h2>
                    <p className="text-xs text-gray-500">添加需要持续测试连通性的 IP 地址，仪表盘将显示每个 IP 的延迟曲线</p>

                    {/* IP list */}
                    <div className="space-y-2">
                        {monitorTargets.map((ip, i) => (
                            <div key={i} className="flex items-center justify-between bg-gray-700 rounded-lg px-3 py-2">
                                <span className="font-mono text-sm text-white">{ip}</span>
                                <button
                                    onClick={() => handleRemoveIp(ip)}
                                    className="text-red-400 hover:text-red-300 text-sm px-2 py-0.5 rounded hover:bg-red-900/30 transition"
                                >
                                    ✕ 删除
                                </button>
                            </div>
                        ))}
                        {monitorTargets.length === 0 && (
                            <div className="text-gray-500 text-sm py-2">暂无监控目标，请添加 IP 地址</div>
                        )}
                    </div>

                    {/* Add IP input */}
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newIp}
                            onChange={(e) => { setNewIp(e.target.value); setIpError(''); }}
                            onKeyDown={handleKeyDown}
                            placeholder="输入 IP 地址，如 8.8.8.8"
                            className="flex-1 bg-gray-700 text-white rounded-lg px-3 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none text-sm font-mono"
                        />
                        <button
                            onClick={handleAddIp}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm font-medium transition"
                        >
                            + 添加
                        </button>
                    </div>
                    {ipError && <div className="text-red-400 text-xs">{ipError}</div>}
                </div>

                {/* Frequency Settings */}
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 space-y-4">
                    <h2 className="text-lg font-semibold text-gray-300">监控频率</h2>

                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">
                            活跃监控频率 (毫秒)
                        </label>
                        <input
                            type="number"
                            value={activeFreq}
                            onChange={(e) => setActiveFreq(e.target.value)}
                            min="1000"
                            step="1000"
                            className="bg-gray-700 text-white rounded-lg px-3 py-2 w-full border border-gray-600 focus:border-blue-500 focus:outline-none"
                        />
                        <span className="text-xs text-gray-500">当前: 每 {activeFreq / 1000} 秒</span>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">
                            空闲监控频率 (毫秒)
                        </label>
                        <input
                            type="number"
                            value={idleFreq}
                            onChange={(e) => setIdleFreq(e.target.value)}
                            min="5000"
                            step="5000"
                            className="bg-gray-700 text-white rounded-lg px-3 py-2 w-full border border-gray-600 focus:border-blue-500 focus:outline-none"
                        />
                        <span className="text-xs text-gray-500">当前: 每 {idleFreq / 1000} 秒</span>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">
                            空闲检测阈值 (秒)
                        </label>
                        <input
                            type="number"
                            value={idleThreshold}
                            onChange={(e) => setIdleThreshold(e.target.value)}
                            min="10"
                            step="10"
                            className="bg-gray-700 text-white rounded-lg px-3 py-2 w-full border border-gray-600 focus:border-blue-500 focus:outline-none"
                        />
                        <span className="text-xs text-gray-500">无操作 {idleThreshold} 秒后切换到空闲模式</span>
                    </div>
                </div>
            </div>

            {/* Sticky bottom bar */}
            <div className="flex-shrink-0 pt-3 border-t border-gray-700 bg-gray-900 space-y-3">
                <button
                    onClick={handleSave}
                    className="w-full py-3 rounded-xl font-bold text-lg bg-blue-600 hover:bg-blue-500 active:bg-blue-700 transition"
                >
                    💾 保存设置
                </button>

                {status && (
                    <div className={`p-3 rounded-lg text-sm ${status.includes('✅') ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                        }`}>
                        {status}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Settings;
