import React, { useState, useEffect } from 'react';

function Dashboard({ latency }) {
    const [config, setConfig] = useState('加载中...');
    const [interfaces, setInterfaces] = useState([]);
    const [interfaceDetails, setInterfaceDetails] = useState({});
    const [latencyHistory, setLatencyHistory] = useState([]);

    useEffect(() => {
        loadConfig();
        loadInterfaces();
    }, []);

    useEffect(() => {
        if (latency) {
            setLatencyHistory(prev => [...prev.slice(-29), latency]);
        }
    }, [latency]);

    const loadConfig = async () => {
        try {
            if (window.electronAPI) {
                const result = await window.electronAPI.getCurrentConfig();
                setConfig(result || '无法获取配置');
            } else {
                setConfig('API 不可用 (开发模式)');
            }
        } catch (err) {
            setConfig('加载失败: ' + err.message);
        }
    };

    const loadInterfaces = async () => {
        try {
            if (window.electronAPI) {
                const result = await window.electronAPI.getInterfaces();
                setInterfaces(result || []);
                // Fetch IP details for each interface
                const details = {};
                for (const iface of (result || [])) {
                    try {
                        const detail = await window.electronAPI.getInterfaceDetail(iface.Name);
                        details[iface.Name] = detail;
                    } catch { }
                }
                setInterfaceDetails(details);
            }
        } catch (err) {
            console.error('Failed to load interfaces:', err);
        }
    };

    const getLatencyColor = (ms) => {
        if (ms === null) return 'bg-red-500';
        if (ms < 50) return 'bg-green-500';
        if (ms < 150) return 'bg-yellow-500';
        return 'bg-red-500';
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-blue-400">仪表盘</h1>

            {/* Status Cards */}
            <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <div className="text-sm text-gray-400 mb-1">连接状态</div>
                    <div className={`text-xl font-bold ${latency?.success ? 'text-green-400' : 'text-red-400'}`}>
                        {latency?.success ? '🟢 在线' : '🔴 离线'}
                    </div>
                </div>
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <div className="text-sm text-gray-400 mb-1">延迟</div>
                    <div className="text-xl font-bold text-blue-400">
                        {latency?.success ? `${latency.latency}ms` : 'N/A'}
                    </div>
                </div>
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <div className="text-sm text-gray-400 mb-1">活跃接口</div>
                    <div className="text-xl font-bold text-purple-400">
                        {interfaces.length}
                    </div>
                </div>
            </div>

            {/* Latency Chart */}
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <h2 className="text-lg font-semibold mb-3 text-gray-300">延迟监控</h2>
                <div className="flex items-end gap-1 h-24">
                    {latencyHistory.map((item, i) => (
                        <div
                            key={i}
                            className={`flex-1 rounded-t transition-all ${item.success ? getLatencyColor(item.latency) : 'bg-red-500'
                                }`}
                            style={{
                                height: item.success && item.latency
                                    ? `${Math.min(100, (item.latency / 300) * 100)}%`
                                    : '100%',
                                minHeight: '4px',
                                opacity: 0.5 + (i / latencyHistory.length) * 0.5
                            }}
                            title={item.success ? `${item.latency}ms` : '失败'}
                        />
                    ))}
                    {latencyHistory.length === 0 && (
                        <div className="text-gray-500 text-sm w-full text-center py-8">等待数据...</div>
                    )}
                </div>
            </div>

            {/* Network Interfaces */}
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <h2 className="text-lg font-semibold mb-3 text-gray-300">网络接口</h2>
                {interfaces.length > 0 ? (
                    <div className="space-y-2">
                        {interfaces.map((iface, i) => {
                            const detail = interfaceDetails[iface.Name];
                            return (
                                <div key={i} className="flex items-center justify-between bg-gray-700 rounded-lg p-3">
                                    <div>
                                        <div className="font-medium text-white">{iface.Name}</div>
                                        <div className="text-sm text-gray-400">{iface.InterfaceDescription}</div>
                                        {detail && (
                                            <div className="text-sm text-blue-400 mt-1 font-mono">
                                                {detail.ip || '无 IP'}
                                                <span className="text-gray-500 ml-2 text-xs">
                                                    {detail.dhcp ? 'DHCP' : '静态'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <span className="text-sm px-2 py-1 rounded bg-green-600 text-white">
                                        {iface.Status}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-gray-500 text-sm">加载中...</div>
                )}
            </div>

            {/* Current Config */}
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold text-gray-300">当前网络配置</h2>
                    <button onClick={loadConfig}
                        className="text-sm px-3 py-1 bg-blue-600 rounded hover:bg-blue-500 transition">
                        刷新
                    </button>
                </div>
                <pre className="text-sm text-gray-300 whitespace-pre-wrap font-mono bg-gray-900 rounded p-3 max-h-64 overflow-y-auto">
                    {config}
                </pre>
            </div>
        </div>
    );
}

export default Dashboard;
