# ONLYLINK

Windows 桌面端的 SSH / 串口一体化工作台。免安装单文件 EXE，内置 WebView2 界面与 Rust 内核，启动即用。

![ONLYLINK 主界面](docs/preview.webp)

当前版本：**V1.0** · 平台：Windows 10 / 11 x64

本仓库仅发布编译成品，不提供源代码。

## 下载

- 直接下载仓库根目录的 [`sshlink.exe`](sshlink.exe)，或到 [Releases](../../releases/latest) 获取最新版。
- 单文件运行，无需安装；首次启动会在 `%LOCALAPPDATA%\SshLink` 生成配置与缓存。
- SHA256：`A95E6A0AD468E86D88C70660796C5C425531A8A8A6787763ABBCD794CCCC5F66`

## 功能

### SSH 与终端

- 密码、私钥、ssh-agent 认证；HTTP CONNECT / SOCKS5 代理。
- 多会话标签、PTY 尺寸同步、断线自动重连、主机指纹展示与变更告警。
- xterm 终端渲染，复制、清屏、快捷命令、历史命令与命令面板。
- 终端目录跟随：远程 shell 切换目录后，文件面板同步定位。
- 会话卡片分组、排序、备注与快捷启动。

### SFTP 与文件

- 目录树与文件列表双栏浏览，分栏可拖拽调整。
- 文本文件在线编辑，CodeMirror 语法高亮。
- 新建目录、重命名、改权限、删除、复制、存在性检查。
- 上传、下载、下载到本机、目录递归下载，大文件分片传输。

### 串口

- 端口枚举、打开 / 关闭、收发与流控（无 / RTS-CTS / XON-XOFF）。
- 文本与十六进制收发，定时发送，快捷指令。
- 日志落盘，默认开启毫秒级时间戳，支持清空与导出。

### 系统监控

- CPU、内存、Swap、磁盘、网络、进程与延迟。
- 环形仪表与趋势数据，按会话独立采集。

### 工作区与界面

- 无边框窗口：Acrylic 背景、DWM 圆角、八方向缩放、自定义标题栏。
- 明 / 暗主题，主题色与字体设置，可拖拽分栏与折叠面板。
- 配置类按钮默认禁用，内容变更后才激活。

### 自动化与集成

- 本地 HTTP / WebSocket 服务，默认 `127.0.0.1:7979`，仅绑定回环地址。
- `/api/*`：health、config、state、sessions、serial、terminal、action、snapshot。
- `/mcp`：JSON-RPC 2.0，覆盖状态查询、终端读取、命令发送、连接管理与串口操作。
- 访问令牌为必需项：请求需带 `X-Api-Token` 请求头或 `?token=`，缺失或错误返回 401。
- 权限按 SSH / 串口、查看 / 发送 / 管理等维度独立授权。
- 配置备份导出 / 导入，加密 `.slbak` 格式。

### 版本更新

- 启动时后台检查 GitHub Releases，网络不可达时静默跳过。
- 发现新版本后提示一次，后续仅在设置按钮显示红点。
- 支持应用内下载、替换当前 EXE 并重启；检查与下载优先使用设置中的代理。

## 运行

```powershell
.\sshlink.exe
.\sshlink.exe --server-only      # 仅启动本地服务，不打开窗口
.\sshlink.exe --port 7979        # 指定服务端口
```

运行依赖 WebView2 Runtime（Windows 11 自带；Windows 10 需安装一次）。

## 数据目录

| 内容 | 路径 |
| --- | --- |
| 配置、会话、日志 | `%LOCALAPPDATA%\SshLink` |
| WebView2 数据 | `%LOCALAPPDATA%\SshLink\WebView2` |
| API 配置 | `%LOCALAPPDATA%\SshLink\api.json` |
| 串口日志 | `%USERPROFILE%\Documents\SSHLink\serial-logs` |

## 已知限制

- 仅支持 Windows x64。
- SSH 端口转发、ProxyJump、X11 转发未实现。
- 串口 DTR / RTS / Break 手动控制未提供。
- 自动更新依赖 GitHub 可访问，受限网络需配置代理。

## 许可

本仓库仅分发编译成品，不含源码；二进制按现状提供，使用风险自负。

### AI 开发说明

本项目由 AI 参与开发：界面、程序代码、构建脚本与文档均由 AI 生成，经人工审阅、测试后发布。AI 不参与软件运行，运行期数据仅保存在本机与所连服务器。

### 使用范围

仅供学习交流使用，不得用于商业用途；因使用本软件产生的风险与损失由使用者自行承担。