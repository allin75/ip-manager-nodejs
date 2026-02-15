import React, { useState, useEffect } from 'react';

// SVG sparkline component for latency history
function LatencySparkline({ history }) {
    const width = 260;
    const height = 40;
    const padding = 2;

    if (!history || history.length === 0) {
        return (
            <div className="flex items-center justify-center text-gray-500 text-xs" style={{ width, height }}>
                等待数据...
            </div>
        );
    }

    // Extract latency values; treat failure as 0 (will draw at bottom)
    const values = history.map(h => h.success ? (h.latency || 0) : -1);
    const validValues = values.filter(v => v >= 0);
    const maxVal = validValues.length > 0 ? Math.max(...validValues, 10) : 100;

    const points = values.map((v, i) => {
        const x = padding + (i / Math.max(history.length - 1, 1)) * (width - padding * 2);
        const y = v >= 0
            ? padding + (1 - v / maxVal) * (height - padding * 2)
            : height - padding; // failures at bottom
        return { x, y, v, success: history[i].success };
    });

    const linePoints = points.map(p => `${p.x},${p.y}`).join(' ');

    // Gradient path fill area
    const areaPath = `M ${points[0].x},${height - padding} ` +
        points.map(p => `L ${p.x},${p.y}`).join(' ') +
        ` L ${points[points.length - 1].x},${height - padding} Z`;

    return (
        <svg width={width} height={height} className="block">
            <defs>
                <linearGradient id="sparkGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
                </linearGradient>
            </defs>
            {/* Area fill */}
            <path d={areaPath} fill="url(#sparkGradient)" />
            {/* Line */}
            <polyline
                points={linePoints}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="1.5"
                strokeLinejoin="round"
            />
            {/* Failure dots */}
            {points.map((p, i) => (
                !p.success && (
                    <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="#ef4444" />
                )
            ))}
            {/* Latest point */}
            {points.length > 0 && points[points.length - 1].success && (
                <circle
                    cx={points[points.length - 1].x}
                    cy={points[points.length - 1].y}
                    r="3"
                    fill="#3b82f6"
                    stroke="#1e3a5f"
                    strokeWidth="1"
                />
            )}
        </svg>
    );
}

function Dashboard({ multiLatency }) {
    const [config, setConfig] = useState('加载中...');
    const [interfaces, setInterfaces] = useState([]);
    const [interfaceDetails, setInterfaceDetails] = useState({});
    const [latencyHistories, setLatencyHistories] = useState({});
    const [monitorTargets, setMonitorTargets] = useState([]);

    const loadTargets = async () => {
        try {
            if (window.electronAPI) {
                const targets = await window.electronAPI.getMonitorTargets();
                setMonitorTargets(targets || []);
            }
        } catch (err) {
            console.error('Failed to load monitor targets:', err);
        }
    };

    useEffect(() => {
        loadConfig();
        loadInterfaces();
        loadTargets();
        // Poll targets every 3s so Dashboard updates after Settings save
        const tid = setInterval(loadTargets, 3000);
        return () => clearInterval(tid);
    }, []);

    // Accumulate per-IP latency history
    useEffect(() => {
        if (!multiLatency || Object.keys(multiLatency).length === 0) return;
        setLatencyHistories(prev => {
            const next = { ...prev };
            for (const ip of Object.keys(multiLatency)) {
                const prevHistory = next[ip] || [];
                next[ip] = [...prevHistory.slice(-29), multiLatency[ip]];
            }
            // Remove IPs that are no longer in multiLatency
            for (const ip of Object.keys(next)) {
                if (!(ip in multiLatency)) {
                    delete next[ip];
                }
            }
            return next;
        });
    }, [multiLatency]);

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
        if (ms === null || ms === undefined) return 'text-red-400';
        if (ms < 50) return 'text-green-400';
        if (ms < 150) return 'text-yellow-400';
        return 'text-red-400';
    };

    const getStatusDot = (result) => {
        if (!result) return '⚪';
        return result.success ? '🟢' : '🔴';
    };

    // Use configured targets as authoritative IP list (union with any already-received latency keys)
    const ips = [...new Set([...monitorTargets, ...Object.keys(multiLatency)])];
    const onlineCount = ips.filter(ip => multiLatency[ip]?.success).length;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-blue-400">仪表盘</h1>

            {/* Status Cards */}
            <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <div className="text-sm text-gray-400 mb-1">连接状态</div>
                    <div className={`text-xl font-bold ${onlineCount === ips.length && ips.length > 0 ? 'text-green-400' : onlineCount > 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {ips.length > 0 ? `${onlineCount}/${ips.length} 在线` : '未配置'}
                    </div>
                </div>
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <div className="text-sm text-gray-400 mb-1">监控目标</div>
                    <div className="text-xl font-bold text-purple-400">
                        {ips.length} 个 IP
                    </div>
                </div>
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                    <div className="text-sm text-gray-400 mb-1">活跃接口</div>
                    <div className="text-xl font-bold text-purple-400">
                        {interfaces.length}
                    </div>
                </div>
            </div>

            {/* Multi-IP Latency Table */}
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <h2 className="text-lg font-semibold mb-3 text-gray-300">延迟监控</h2>
                {ips.length > 0 ? (
                    <div className="space-y-3">
                        {ips.map(ip => {
                            const result = multiLatency[ip];
                            const history = latencyHistories[ip] || [];
                            return (
                                <div key={ip} className="flex items-center bg-gray-700/50 rounded-lg p-3 gap-4">
                                    {/* Left: IP info */}
                                    <div className="w-48 flex-shrink-0">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm">{getStatusDot(result)}</span>
                                            <span className="font-mono text-sm text-white">{ip}</span>
                                        </div>
                                        <div className="text-xs mt-1">
                                            {result?.success ? (
                                                <span className={`font-bold ${getLatencyColor(result.latency)}`}>
                                                    {result.latency}ms
                                                </span>
                                            ) : (
                                                <span className="text-red-400">
                                                    {result ? '超时' : '等待中...'}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    {/* Right: Sparkline */}
                                    <div className="flex-1 flex justify-end">
                                        <LatencySparkline history={history} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-gray-500 text-sm text-center py-8">
                        请在 ⚙️ 设置 中添加监控 IP 地址
                    </div>
                )}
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
