import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import ChangeIP from './components/ChangeIP';
import History from './components/History';
import Settings from './components/Settings';

const TABS = [
    { id: 'dashboard', label: '📊 仪表盘', icon: '📊' },
    { id: 'change-ip', label: '🔧 修改 IP', icon: '🔧' },
    { id: 'history', label: '📋 历史记录', icon: '📋' },
    { id: 'settings', label: '⚙️ 设置', icon: '⚙️' }
];

function App() {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [multiLatency, setMultiLatency] = useState({});

    useEffect(() => {
        if (window.electronAPI) {
            window.electronAPI.onLatencyUpdate((data) => {
                setMultiLatency(data);
            });
            return () => {
                window.electronAPI.removeLatencyListener();
            };
        }
    }, []);

    // Compute summary for title bar
    const ips = Object.keys(multiLatency);
    const onlineCount = ips.filter(ip => multiLatency[ip]?.success).length;
    const totalCount = ips.length;

    const renderTab = () => {
        switch (activeTab) {
            case 'dashboard': return <Dashboard multiLatency={multiLatency} />;
            case 'change-ip': return <ChangeIP />;
            case 'history': return <History />;
            case 'settings': return <Settings />;
            default: return <Dashboard multiLatency={multiLatency} />;
        }
    };

    return (
        <div className="flex flex-col h-screen bg-gray-900 text-white">
            {/* Title Bar */}
            <div className="flex items-center justify-between bg-gray-800 px-4 py-2 select-none"
                style={{ WebkitAppRegion: 'drag' }}>
                <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-blue-400">🌐 IP Manager</span>
                </div>
                <div className="flex items-center gap-2" style={{ WebkitAppRegion: 'no-drag' }}>
                    {totalCount > 0 && (
                        <span className={`text-sm px-2 py-1 rounded ${onlineCount === totalCount ? 'bg-green-600' : onlineCount > 0 ? 'bg-yellow-600' : 'bg-red-700'}`}>
                            {onlineCount}/{totalCount} 在线
                        </span>
                    )}
                    <button onClick={() => window.electronAPI?.minimize()}
                        className="text-gray-400 hover:text-white px-2 py-1 hover:bg-gray-700 rounded">─</button>
                    <button onClick={() => window.electronAPI?.close()}
                        className="text-gray-400 hover:text-red-400 px-2 py-1 hover:bg-gray-700 rounded">✕</button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar */}
                <div className="w-48 bg-gray-800 p-3 flex flex-col gap-1">
                    {TABS.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`text-left px-3 py-2 rounded-lg transition-all text-sm font-medium ${activeTab === tab.id
                                ? 'bg-blue-600 text-white shadow-lg'
                                : 'text-gray-400 hover:bg-gray-700 hover:text-white'
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className={`flex-1 p-6 ${activeTab === 'settings' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto'}`}>
                    {renderTab()}
                </div>
            </div>
        </div>
    );
}

export default App;
