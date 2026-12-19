# ONLYLINK

SSH 与串口一体化工作台：Rust 内核、WebView2 前端，编译为单个可执行文件。

当前版本 **V4.0** · Windows 10 / 11 x64

![ONLYLINK 主界面](docs/preview.webp)

## 获取

- 从 [Releases](../../releases/latest) 下载 `ONLYLINK.exe`，或直接取仓库根目录的同名文件。
- 仓库只提供编译产物，不含源码。
- 首次启动在 `%LOCALAPPDATA%\ONLYLINK` 建立配置、会话与缓存，无需安装。
- SHA256：`B193A2F3EE3B871CB6CC3FA3A611FAB06778D0B7A5DD82002E4DAD26E55AA16B`

## 能力

**SSH / 终端**

- 认证：密码、私钥、ssh-agent（兼容无密码账户）；HTTP CONNECT 与 SOCKS5 代理。
- 会话：多标签、PTY 尺寸同步、断线重连、主机指纹展示与变更告警。
- 终端：xterm 渲染，复制、清屏、快捷命令、历史命令、命令面板；远端 shell 切换目录后文件面板同步定位。
- 组织：会话卡片支持分组、排序、备注与快捷启动。

**SFTP / 文件**

- 目录树与文件列表双栏，分栏可拖拽调整。
- 文本文件在线编辑，CodeMirror 语法高亮。
- 文件操作：新建、重命名、改权限、删除、复制、存在性检查。
- 传输：上传、下载、下载到本机、目录递归下载，大文件分片。

**串口**

- 端口枚举、打开 / 关闭、收发；流控 None / RTS-CTS / XON-XOFF。
- 文本与十六进制收发，定时发送，快捷指令。
- 日志落盘，毫秒级时间戳默认开启，支持清空与导出。

**系统监控**

- CPU、内存、Swap、磁盘、网络、进程与延迟，按会话独立采集，环形仪表与趋势并排展示。

**ADB / 投屏**

- 设备发现：USB 与局域网查找，结果直接生成设备卡片；支持连接 / 断开与状态展示。
- 设备工作区：应用管理、文件管理、ADB Shell、进程与系统信息、分区与分辨率设置。
- 投屏：内嵌投屏与独立全屏窗口，全屏启动先显示连接动画；支持录屏、截图与虚拟遥控。
- 设备详情：Root 状态显示，处理器平台识别覆盖高通 / 全志 / 晶晨 / 瑞芯微 / 联发科，紧凑分辨率显示。
- 界面语言：ADB 界面支持简体中文 / 繁体中文 / English。
- 性能与易用：USB 设备信息与进程列表加载优化；启动自动查找局域网设备；应用安装支持多 APK 或文件夹批量安装。
- 内置 adb / scrcpy 工具，程序退出时自动清理后台进程。

**界面**

- 无边框窗口：Acrylic 背景、DWM 圆角、八方向缩放、自绘标题栏。
- 明暗主题、主题色、字体设置，分栏与面板布局本地持久化。
- 配置类按钮默认禁用，内容变更后才启用。

**本地接口与 MCP**

- HTTP / WebSocket 服务默认 `127.0.0.1:7979`，仅绑定回环地址。
- REST：health、config、state、sessions、serial、terminal、action、snapshot。
- MCP：JSON-RPC 2.0，覆盖状态查询、终端读取、命令发送、连接管理与串口操作。
- 鉴权：`X-Api-Token` 请求头或 `?token=`，缺失或错误返回 401；权限按 SSH / 串口与查看、发送、管理等维度独立授权。
- 备份：配置导出 / 导入，`.slbak` 加密格式。

**更新**

- 启动时后台检查 Releases，不可达时静默跳过；有新版本仅提示一次，之后在左上角版本徽标显示红点。
- 支持应用内下载、替换当前 EXE 并重启；检查与下载可走设置中的代理。

## 运行

| 参数 | 说明 |
| --- | --- |
| 无参数 | 启动窗口与本机服务 |
| `--server-only` | 仅启动本机服务 |
| `--port <端口>` | 指定服务端口，默认 7979 |

依赖 WebView2 Runtime：Windows 11 内置，Windows 10 未安装时使用 [官方直装包](https://go.microsoft.com/fwlink/p/?LinkId=2124703) 或 [下载页](https://developer.microsoft.com/microsoft-edge/webview2/) 安装。

## 数据目录

| 内容 | 路径 |
| --- | --- |
| 配置、会话、日志 | `%LOCALAPPDATA%\ONLYLINK` |
| WebView2 数据 | `%LOCALAPPDATA%\ONLYLINK\WebView2` |
| API 配置 | `%LOCALAPPDATA%\ONLYLINK\api.json` |
| 串口日志 | `%USERPROFILE%\Documents\ONLYLINK\serial-logs` |

## 限制

- 仅支持 Windows x64。
- SSH 端口转发、ProxyJump、X11 转发未实现。
- 串口 DTR / RTS / Break 手动控制未提供。
- 自动更新依赖 GitHub 可访问，受限网络需配置代理。

## 许可

本项目由 AI 参与开发：界面、程序代码、构建脚本与文档均由 AI 生成，经人工审阅、测试后发布；AI 不参与软件运行，运行期数据仅保存在本机与所连服务器。

仅供学习交流使用，不得用于商业用途；因使用本软件产生的风险与损失由使用者自行承担。