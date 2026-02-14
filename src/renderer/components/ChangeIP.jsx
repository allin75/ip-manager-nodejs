import React, { useState, useEffect } from 'react';

function ChangeIP() {
    const [interfaces, setInterfaces] = useState([]);
    const [selectedInterface, setSelectedInterface] = useState('');
    const [mode, setMode] = useState('dhcp');
    const [ip, setIp] = useState('');
    const [mask, setMask] = useState('255.255.255.0');
    const [gateway, setGateway] = useState('');
    const [status, setStatus] = useState('');
    const [loading, setLoading] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);

    useEffect(() => {
        loadInterfaces();
    }, []);

    // When interface selection changes, load its current config
    useEffect(() => {
        if (selectedInterface) {
            loadInterfaceDetail(selectedInterface);
        }
    }, [selectedInterface]);

    const loadInterfaces = async () => {
        try {
            if (window.electronAPI) {
                const result = await window.electronAPI.getInterfaces();
                setInterfaces(result || []);
                if (result && result.length > 0) {
                    setSelectedInterface(result[0].Name);
                }
            }
        } catch (err) {
            setStatus('加载接口失败: ' + err.message);
        }
    };

    const loadInterfaceDetail = async (ifaceName) => {
        setDetailLoading(true);
        try {
            if (window.electronAPI) {
                const detail = await window.electronAPI.getInterfaceDetail(ifaceName);
                if (detail) {
                    setMode(detail.dhcp ? 'dhcp' : 'static');
                    setIp(detail.ip || '');
                    setMask(detail.mask || '255.255.255.0');
                    setGateway(detail.gateway || '');
                }
            }
        } catch (err) {
            console.error('Failed to load interface detail:', err);
        }
        setDetailLoading(false);
    };

    const handleApply = async () => {
        if (!selectedInterface) {
            setStatus('❌ 请选择一个网络接口');
            return;
        }

        setLoading(true);
        setStatus('');

        try {
            if (mode === 'dhcp') {
                await window.electronAPI.setDHCP(selectedInterface);
                setStatus('✅ 已切换到 DHCP 模式');

                await window.electronAPI.saveToHistory(
                    { interfaceName: selectedInterface, mode: 'dhcp' },
                    `DHCP - ${selectedInterface}`
                );
            } else {
                if (!ip || !mask || !gateway) {
                    setStatus('❌ 请填写所有字段');
                    setLoading(false);
                    return;
                }
                await window.electronAPI.setStaticIP({
                    interfaceName: selectedInterface,
                    ip, mask, gateway
                });
                setStatus('✅ 静态 IP 已应用');

                await window.electronAPI.saveToHistory(
                    { interfaceName: selectedInterface, mode: 'static', ip, mask, gateway },
                    `${ip} - ${selectedInterface}`
                );
            }
        } catch (err) {
            setStatus('❌ 操作失败: ' + err);
        }
        setLoading(false);
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-blue-400">修改 IP 配置</h1>

            {/* Interface Selection */}
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <label className="block text-sm font-medium text-gray-400 mb-2">选择网络接口</label>
                <select
                    value={selectedInterface}
                    onChange={(e) => setSelectedInterface(e.target.value)}
                    className="bg-gray-700 text-white rounded-lg px-3 py-2 w-full border border-gray-600 focus:border-blue-500 focus:outline-none"
                >
                    {interfaces.length === 0 && <option value="">加载中...</option>}
                    {interfaces.map((iface, i) => (
                        <option key={i} value={iface.Name}>
                            {iface.Name} ({iface.InterfaceDescription})
                        </option>
                    ))}
                </select>
                {detailLoading && (
                    <div className="text-xs text-gray-500 mt-2">⏳ 正在读取接口配置...</div>
                )}
            </div>

            {/* Mode Toggle */}
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
                <label className="block text-sm font-medium text-gray-400 mb-3">
                    IP 模式
                    <span className="ml-2 text-xs text-gray-500">
                        (当前: {mode === 'dhcp' ? 'DHCP 自动获取' : '静态 IP'})
                    </span>
                </label>
                <div className="flex gap-3">
                    <button
                        onClick={() => setMode('dhcp')}
                        className={`flex-1 py-2 rounded-lg font-medium transition ${mode === 'dhcp'
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                            }`}
                    >
                        DHCP (自动)
                    </button>
                    <button
                        onClick={() => setMode('static')}
                        className={`flex-1 py-2 rounded-lg font-medium transition ${mode === 'static'
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                            }`}
                    >
                        静态 IP
                    </button>
                </div>
            </div>

            {/* Static IP Fields */}
            {mode === 'static' && (
                <div className="bg-gray-800 rounded-xl p-4 border border-gray-700 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">IP 地址</label>
                        <input
                            type="text"
                            value={ip}
                            onChange={(e) => setIp(e.target.value)}
                            placeholder="192.168.1.50"
                            className="bg-gray-700 text-white rounded-lg px-3 py-2 w-full border border-gray-600 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">子网掩码</label>
                        <input
                            type="text"
                            value={mask}
                            onChange={(e) => setMask(e.target.value)}
                            placeholder="255.255.255.0"
                            className="bg-gray-700 text-white rounded-lg px-3 py-2 w-full border border-gray-600 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-1">默认网关</label>
                        <input
                            type="text"
                            value={gateway}
                            onChange={(e) => setGateway(e.target.value)}
                            placeholder="192.168.1.1"
                            className="bg-gray-700 text-white rounded-lg px-3 py-2 w-full border border-gray-600 focus:border-blue-500 focus:outline-none"
                        />
                    </div>
                </div>
            )}

            {/* Apply Button */}
            <button
                onClick={handleApply}
                disabled={loading}
                className={`w-full py-3 rounded-xl font-bold text-lg transition ${loading
                        ? 'bg-gray-600 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-500 active:bg-blue-700'
                    }`}
            >
                {loading ? '⏳ 应用中...' : '🚀 应用配置'}
            </button>

            {/* Status */}
            {status && (
                <div className={`p-3 rounded-lg text-sm ${status.includes('✅') ? 'bg-green-900 text-green-300' : 'bg-red-900 text-red-300'
                    }`}>
                    {status}
                </div>
            )}
        </div>
    );
}

export default ChangeIP;
