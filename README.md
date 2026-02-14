# 🌐 IP Manager

一款基于 Electron 的 Windows 网络配置管理工具，支持快速切换 IP 地址、备份/恢复网络配置、实时监控网络延迟。

## ✨ 功能特性

- **IP 配置管理** — 快速切换静态 IP 与 DHCP 模式，支持设置 DNS
- **网络接口检测** — 自动识别活跃网络接口，显示当前 IP 和配置模式
- **配置历史** — 自动记录每次 IP 变更，支持一键恢复历史配置
- **延迟监控** — 实时 ping 检测网络延迟，可视化延迟趋势图
- **智能频率调整** — 根据用户活跃状态自动调整监控频率（活跃时 5s，空闲时 60s）
- **管理员权限** — 修改 IP 时自动请求 UAC 提权，无需手动以管理员身份运行

## 📸 界面预览

应用包含四个主要页面：

| 页面 | 功能 |
|------|------|
| 📊 仪表盘 | 连接状态、延迟图表、网络接口列表、当前配置详情 |
| 🔧 修改 IP | 选择接口 → 自动检测当前模式 → 切换 DHCP/静态 IP |
| 📋 历史记录 | 查看所有变更记录，一键恢复 |
| ⚙️ 设置 | 配置监控频率和空闲检测阈值 |

## 🛠 技术栈

- **Electron** — 桌面应用框架
- **React 19** — 前端 UI
- **Vite** — 构建工具
- **Tailwind CSS** — 样式框架
- **PowerShell** — 网络配置命令执行（解决中文编码问题）
- **iconv-lite** — 字符编码转换

## 📦 项目结构

```
ip-manager-nodejs/
├── src/
│   ├── main/
│   │   ├── main.js          # Electron 主进程
│   │   └── preload.js       # IPC 安全桥接
│   ├── renderer/
│   │   ├── App.jsx           # 主应用组件
│   │   ├── main.jsx          # 渲染进程入口
│   │   ├── index.html        # HTML 模板
│   │   ├── index.css         # Tailwind 入口
│   │   └── components/
│   │       ├── Dashboard.jsx  # 仪表盘
│   │       ├── ChangeIP.jsx   # 修改 IP
│   │       ├── History.jsx    # 历史记录
│   │       └── Settings.jsx   # 设置
│   └── utils/
│       ├── ipManager.js      # IP 管理工具函数
│       ├── monitor.js        # 延迟监控模块
│       └── store.js          # 本地数据存储
├── package.json
├── vite.config.mjs
└── tailwind.config.js
```

## 🚀 快速开始

### 环境要求

- **Node.js** >= 18
- **Windows 10/11**

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm start
```

这将同时启动 Vite 开发服务器 (端口 3000) 和 Electron 窗口，支持热更新。

### 构建发布版

```bash
# 方式一：生成便携版（文件夹）
npx vite build --config vite.config.mjs
npx electron-packager . "IP Manager" --platform=win32 --arch=x64 --out=dist_electron --overwrite --asar

# 方式二：生成安装包（NSIS）
npm run build
```

构建产物在 `dist_electron/` 目录中。

## 📝 使用说明

1. 启动应用后，仪表盘自动显示网络状态和延迟
2. 进入 **修改 IP** 页，选择网络接口后会自动检测当前配置
3. 切换 DHCP/静态 IP 模式，填写参数后点击 **应用配置**
4. 系统会弹出 UAC 权限确认框，点击"是"完成配置
5. 所有变更自动保存到 **历史记录**，可随时恢复

## ⚠️ 注意事项

- 修改 IP 配置需要**管理员权限**，应用会自动请求
- 默认 ping 目标为 `8.8.8.8`（Google DNS）
- 配置数据存储在用户目录的 `ip-manager-store.json` 中

## 📄 License

ISC
