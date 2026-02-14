import React, { useState, useEffect } from 'react';

function History() {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            if (window.electronAPI) {
                const result = await window.electronAPI.getHistory();
                setHistory(result || []);
            }
        } catch (err) {
            console.error('Failed to load history:', err);
        }
        setLoading(false);
    };

    const handleRestore = async (entry) => {
        if (!window.confirm(`确认恢复配置 "${entry.name}"?`)) return;

        try {
            const config = entry.config;
            if (config.mode === 'dhcp') {
                await window.electronAPI.setDHCP(config.interfaceName);
            } else {
                await window.electronAPI.setStaticIP({
                    interfaceName: config.interfaceName,
                    ip: config.ip,
                    mask: config.mask,
                    gateway: config.gateway
                });
            }
            alert('✅ 配置已恢复');
        } catch (err) {
            alert('❌ 恢复失败: ' + err);
        }
    };

    const formatDate = (isoString) => {
        try {
            return new Date(isoString).toLocaleString('zh-CN');
        } catch {
            return isoString;
        }
    };

    if (loading) {
        return <div className="text-gray-400">加载中...</div>;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-blue-400">历史记录 & 配置</h1>

            {history.length === 0 ? (
                <div className="bg-gray-800 rounded-xl p-8 border border-gray-700 text-center text-gray-500">
                    暂无历史记录
                </div>
            ) : (
                <div className="space-y-3">
                    {history.map((entry) => (
                        <div key={entry.id} className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="font-medium text-white">{entry.name}</div>
                                    <div className="text-sm text-gray-400">{formatDate(entry.timestamp)}</div>
                                    <div className="text-sm text-gray-500 mt-1">
                                        {entry.config.mode === 'dhcp'
                                            ? `DHCP - ${entry.config.interfaceName}`
                                            : `${entry.config.ip} / ${entry.config.mask} - ${entry.config.interfaceName}`
                                        }
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleRestore(entry)}
                                    className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-500 transition text-sm font-medium"
                                >
                                    恢复
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default History;
