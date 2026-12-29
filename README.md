# ONLYLINK

**SSH 窗口与 ADB 一体化工具**：集 SSH / SFTP、串口、ADB 设备管理、应用与文件管理、ADB Shell、无线投屏和系统监控于一个 Windows 桌面窗口，单文件 EXE，内嵌 WebView2 界面，Rust 内核。

无需在终端与设备工具之间来回切换，一个窗口即可完成远程服务器运维、串口调试、Android 设备管理与投屏。

![ONLYLINK 主界面](docs/preview.webp)

当前版本：**V11.0** · 平台：Windows 10 / 11 x64

- 项目仓库：<https://github.com/Onlyoooooo/onlylink>
- 发布页面：<https://github.com/Onlyoooooo/onlylink/releases>

## 功能

### SSH 与终端

- 密码、私钥、ssh-agent 认证；HTTP CONNECT / SOCKS5 代理。
- 多会话标签、PTY 尺寸同步、断线自动重连、主机指纹展示与变更告警。
- xterm 终端渲染，支持复制、清屏、快捷命令、历史命令与命令面板。
- SSH、ADB Shell、本地终端聚焦时自动切换英文输入法，日志弹窗限高滚动。
- 连接日志弹窗限制高度，连接步骤或错误信息过多时在弹窗内滚动显示。
- 终端目录跟随：远程 shell 切换目录后，文件面板同步定位。
- 会话卡片支持分组、排序、备注与快捷启动。

### SFTP 与文件

- 目录树与文件列表双栏浏览，支持拖拽调整布局。
- 文本文件在线编辑，CodeMirror 语法高亮。
- 新建目录、重命名、改权限、删除、复制、存在性检查。
- 上传、下载、下载到本机、目录递归下载；大文件分片传输。
- 本地文件 / 目录选择器，资源管理器定位。

### 串口

- 端口枚举、打开 / 关闭、收发与流控（无 / RTS-CTS / XON-XOFF）。
- 文本与十六进制收发，定时发送，快捷指令。
- 串口日志落盘为 `.txt`，默认开启毫秒级时间戳，支持日志清空与导出。
- 串口会话与 SSH 会话共用标签栏、主题和快捷命令体系。

### 系统监控

- CPU、内存、Swap、磁盘、网络、进程与延迟。
- 环形仪表与趋势数据，按会话独立采集。
- 远程系统信息、运行时长、内核与架构展示。

### ADB 与投屏

- ADB 设备发现：USB 与局域网设备查找，扫描结果以下拉列表展示全部地址并提示设备数量，弹窗限高 6 项滚动；结果直接生成设备卡片；未保存的连接信息离线后自动移出列表，已保存主机保留离线卡片以便重新连接；设备离线后工作区自动切换为重新连接状态。
- 主机选择菜单提供管理与刷新，可同时刷新 SSH、串口与 ADB 在线状态。
- 设备工作区：应用管理（安装、卸载、启停、权限、导出 APK）、文件管理、ADB Shell、本地终端、进程与系统信息、分区与分辨率设置；设备状态面板完整展示 CPU 温度、内存、网络与磁盘信息。
- 投屏：内嵌投屏与独立全屏窗口，全屏启动先弹出窗口并显示连接动画；支持录屏、截图与虚拟遥控；投屏启动采用异步查询与自适应轮询，降低连接等待。
- 连接体验：投屏连接与退出使用居中遮罩提示，避免启动竞态误报；ADB 搜索采用水滴扩散动画，发现设备后静默展示卡片。
- 启动优化：非首屏服务按需启动，ADB 工具首次使用时释放，后端接口与控制连接在页面就绪后加载；ADB 设备轮询在进入会话标签后暂停，无设备时自动降频，返回列表或重新聚焦时立即刷新。
- 设备详情与性能：处理器平台识别覆盖高通 / 全志 / 晶晨 / 瑞芯微 / 联发科，设备详情处理器以英文仅展示厂商，GPU 仅展示核心型号段，分辨率紧凑显示；应用管理采用两段式加载与跨序列号元数据缓存；ADB 界面支持简体中文 / 繁体中文 / English；USB 设备信息与进程列表加载优化。
- 内置 adb / scrcpy 工具，首次使用时释放到 `%LOCALAPPDATA%\ONLYLINK\tools`，程序退出时自动清理后台进程。

### 工作区与界面

- 无边框窗口：Acrylic 背景、DWM 圆角、八方向缩放、自定义标题栏。
- 明 / 暗主题，主题色与字体设置。
- 可拖拽分栏、可折叠面板、统一 7px 滚动条。
- 设置、会话、文件、串口、监控之间的布局状态本地持久化。
- 配置类按钮默认灰度，仅在内容变更后激活并高亮。

### 自动化与集成

- 本地 HTTP / WebSocket 服务，默认 `127.0.0.1:7979`。
- `/api/*`：health、config、state、sessions、serial、adb、terminal、action、snapshot。
- `/mcp`：JSON-RPC 2.0，提供会话查询、终端读取、发送、连接管理、串口清空，以及完整 ADB 操作（Shell、应用、文件、进程、截图、重启、投屏、录屏等）工具。
- API 权限按 SSH / 串口 / ADB、查看 / 发送 / 管理等维度独立授权。
- ADB 工作区新增本地终端（PowerShell ConPTY），交互方式与 SSH / ADB Shell 一致，支持选区复制、可调光标、右键菜单与快捷命令。
- 配置备份导出 / 导入，加密 `.slbak` 格式。

### 版本更新

- 启动时后台检查 GitHub Releases；网络不可达时静默跳过。
- 发现新版本后提示一次，后续仅在左上角品牌版本徽标显示红点。
- 检查与下载优先使用设置中的代理。
- 支持应用内下载、替换当前 EXE 并重启。

## 技术栈

| 层 | 实现 |
| --- | --- |
| 桌面窗口 | wry + tao，WebView2 |
| 本地服务 | axum，HTTP + WebSocket |
| SSH / SFTP | libssh2（ssh2），OpenSSL 静态链接 |
| 串口 | serialport |
| 前端 | 原生 HTML / CSS / JavaScript，xterm.js，CodeMirror |
| 打包 | rust-embed 内嵌 UI，单文件 EXE |

## 闭源安全模块

应用代码以 MIT 发布。以下文件为预编译成品，源码不公开，**不随本开源仓库提供**：

- `lib/libsshlink_security.a`：Windows DPAPI 密码保险箱。
- `ui/seal.min.js`：仓库哈希、备份快照加密 / 解密。

本地构建或打包时，将项目方提供的成品模块分别放入 `lib/libsshlink_security.a` 与 `ui/seal.min.js` 即可，成品文件无需提交到仓库。`build.rs` 会校验两个文件是否存在，缺少任一文件会终止构建并提示缺失路径；构建时将静态库链接进 EXE，`ui/seal.min.js` 由 `rust-embed` 打包。成品校验值见 `lib/SHA256SUMS`。上述文件不适用 MIT 许可证，授权范围见 [LICENSE-security.txt](LICENSE-security.txt)。

## 构建

环境要求：

- Windows x64
- Rust GNU target：`x86_64-pc-windows-gnu`
- MinGW-w64
- OpenSSL 静态库：`libcrypto.a`、`libssl.a`
- WebView2 Runtime

构建前先将闭源安全模块成品放入 `lib/libsshlink_security.a` 与 `ui/seal.min.js`。

```powershell
$env:PATH="$env:USERPROFILE\.cargo\bin;C:\msys64\mingw64\bin;"+$env:PATH
$env:OPENSSL_DIR='C:\msys64\mingw64'
$env:OPENSSL_STATIC='1'
cargo build --release
```

产物为 `target\release\ONLYLINK.exe`，单文件即可运行。`WebView2Loader.dll` 由 `native\wv2shim.c` 在编译期嵌入，运行时释放到 `%LOCALAPPDATA%\ONLYLINK`。

## 运行

```powershell
.\ONLYLINK.exe
.\ONLYLINK.exe --server-only      # 仅启动本地服务，不打开窗口
.\ONLYLINK.exe --port 7979        # 指定服务端口
```

## 数据目录

| 内容 | 路径 |
| --- | --- |
| 配置、会话、日志 | `%LOCALAPPDATA%\ONLYLINK` |
| WebView2 数据 | `%LOCALAPPDATA%\ONLYLINK\WebView2` |
| API 配置 | `%LOCALAPPDATA%\ONLYLINK\api.json` |
| 串口日志 | `%USERPROFILE%\Documents\ONLYLINK\serial-logs` |

## 目录结构

```
onlylink/
├─ src/            Rust 内核（main / server / api / ssh / serial / adb / apkicon / update / util / win）
├─ ui/             前端页面、样式、脚本与第三方组件（闭源 seal.min.js 构建前放入）
├─ assets/         应用图标与 Windows 资源
├─ native/         WebView2Loader 嵌入层
├─ lib/            SHA256SUMS、WebView2Loader.dll（闭源安全模块成品构建前放入）
├─ docs/           README 配图
├─ vendor-tools/   内嵌的 adb / scrcpy 运行工具
├─ examples/       主机密钥探测示例
├─ build.rs        资源链接、UI 嵌入、闭源成品校验与变更监听
└─ Cargo.toml
```

## 版本与发布

- 版本号同时维护在 `Cargo.toml`、`assets/app.rc` 与前端版本标签中；`src/update.rs` 通过 `CARGO_PKG_VERSION` 读取当前版本。
- GitHub Release 资产命名为 `ONLYLINK.exe`，标签使用 `v11.0.0` 这类格式。
- 更新检查读取 `releases/latest`；下载完成后由独立脚本替换旧 EXE 并重启。
- 发布前执行 `cargo build --release`，确认 `dist\ONLYLINK.exe` 的版本资源与文件哈希。

## 已知限制

- 仅支持 Windows x64。
- SSH 端口转发、ProxyJump、X11 转发未实现。
- 串口 DTR / RTS / Break 手动控制未提供。
- SFTP 复制仅回调完成态，不支持逐块进度；`cancelxfer` 不中断已开始的传输。
- 自动更新依赖 GitHub 可访问；受限网络需配置代理。

## License

应用代码采用 [MIT License](LICENSE)。`lib/libsshlink_security.a` 与 `ui/seal.min.js` 为闭源模块成品，不随本仓库提供，适用 [LICENSE-security.txt](LICENSE-security.txt)。第三方组件许可见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。