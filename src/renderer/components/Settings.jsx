import React, { useState, useEffect } from 'react';

function Settings() {
    const [activeFreq, setActiveFreq] = useState(5000);
    const [idleFreq, setIdleFreq] = useState(60000);
    const [idleThreshold, setIdleThreshold] = useState(60);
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
            }
        } catch (err) {
            console.error('Failed to load settings:', err);
        }
        setLoading(false);
    };

    const handleSave = async () => {
        try {
            if (window.electronAPI) {
                await window.electronAPI.saveSettings({
                    activeFreq: parseInt(activeFreq),
                    idleFreq: parseInt(idleFreq),
                    idleThreshold: parseInt(idleThreshold)
                });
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
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-blue-400">设置</h1>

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
    );
}

export default Settings;
