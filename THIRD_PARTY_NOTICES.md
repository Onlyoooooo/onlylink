# 第三方组件与许可证

本项目使用或链接以下第三方组件，构建或分发时请保留相应许可证与版权声明。

## Rust 依赖（Cargo）

| 组件 | 用途 | 许可证 |
|---|---|---|
| axum / hyper / tower | HTTP 与 WebSocket 服务 | MIT |
| tokio | 异步运行时 | MIT |
| ssh2（crate） | libssh2 的 Rust 绑定 | MIT / Apache-2.0 |
| libssh2 | SSH 协议实现 | BSD 3-Clause |
| OpenSSL | TLS / 加密原语 | Apache License 2.0 |
| serialport | 串口访问 | MPL-2.0 |
| wry / tao | WebView2 窗口宿主 | MIT / Apache-2.0 |
| rust-embed | 前端资源编译进 exe | MIT |
| rfd | 本机文件/目录选择框 | MIT |
| serde / serde_json | JSON 序列化 | MIT / Apache-2.0 |
| windows-sys | Win32 API 绑定 | MIT / Apache-2.0 |
| sha1 / sha2 | 主机指纹计算 | MIT / Apache-2.0 |
| base64 / rand / chrono | 编码、随机、时间 | MIT / Apache-2.0 |

## 前端与运行库

| 组件 | 用途 | 许可证 |
|---|---|---|
| xterm.js | 终端渲染 | MIT |
| CodeMirror | 文件编辑器 | MIT |
| WebView2 SDK / WebView2Loader.dll | 内嵌浏览器 | Microsoft WebView2 SDK License |

## 闭源模块

`lib/libsshlink_security.a` 与 `ui/seal.min.js` 是 ONLYLINK 的闭源安全模块成品，不随开源仓库提供，不属于上述第三方组件，许可见 `LICENSE-security.txt`。

WebView2Loader.dll 与 WebView2 SDK 头文件按 Microsoft 的许可随本项目分发；使用前请确认你已接受相应条款。