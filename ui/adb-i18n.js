(function(){
  'use strict';
  const EN = {
    '确定':'OK', '取消':'Cancel', '保存':'Save', '关闭':'Close', '删除':'Delete', '刷新':'Refresh', '重试':'Retry',
    '复制':'Copy', '全选':'Select all', '打开':'Open', '完成':'Done', '管理':'Manage', '编辑':'Edit', '清空':'Clear',
    '更多':'More', '返回':'Back', '主页':'Home', '菜单':'Menu', '上':'Up', '下':'Down', '左':'Left', '右':'Right',
    '电源':'Power', '静音':'Mute', '音量加':'Volume up', '音量减':'Volume down', '确定':'OK', '多任务':'Recents',
    '播放 / 暂停':'Play / Pause', '停止':'Stop', '启动':'Start', '关闭':'Close', '操作':'Actions', '名称':'Name',
    '大小':'Size', '修改日期':'Modified', '权限':'Permissions', '用户':'User', '备注':'Note', '序号':'#', '命令':'Command',
    '状态':'Status', '类型':'Type', '路径':'Path', '版本':'Version', '未知':'Unknown', '无':'None', '任务':'Task',
    '上传':'Upload', '下载':'Download', '安装':'Install', '卸载':'Uninstall', '导出':'Export', '完成':'Done',
    '取消':'Cancel', '失败':'Failed', '已取消':'Canceled', '进行中':'Running', '已完成':'Done',
    '提示':'Notice', '搜索':'Search', '查找':'Find', '扫描':'Scan', '扫描中…':'Scanning…', '重新扫描':'Rescan',
    '正在连接…':'Connecting…', '已连接':'Connected', '已断开':'Disconnected', '已退出':'Exited', '正在重连…':'Reconnecting…',
    '未连接':'Disconnected', '未启动':'Not started', '在线':'Online', '离线':'Offline', '未授权':'Unauthorized',
    '网络':'Network', '可连接':'Connectable', '未响应':'No response', '打开':'Open', '断开':'Disconnect', '连接':'Connect',
    '已保存':'Saved', '填入':'Fill', '填入并添加':'Fill & add', '取消':'Cancel', '确定':'OK', '保存修改':'Save changes',
    '保存并连接':'Save & connect', '编辑 ADB 设备':'Edit ADB device', '添加 ADB 设备':'Add ADB device',
    '连接失败':'Connection failed', '查找失败':'Search failed', '扫描失败':'Scan failed', '断开失败':'Disconnect failed',
    '无法打开 ADB 窗口':'Unable to open ADB window', '未发现局域网 ADB 设备':'No LAN ADB devices found',
    '暂无 ADB 设备':'No ADB devices', 'USB 连接或点击「查找」发现局域网设备':'Connect via USB, or click Find to discover LAN devices',
    '查找局域网 ADB 设备':'Find LAN ADB devices', '添加 ADB 地址':'Add ADB address',
    '单击打开 ADB 窗口':'Click to open ADB window', '单击连接 ':'Click to connect ',
    '在线':'Online', '未授权，请在设备上允许 USB 调试':'Unauthorized — allow USB debugging on the device',
    '未发现设备（本机 ':'No devices found (local ', '）。请确认设备与电脑在同一局域网并已开启网络 ADB。':'). Make sure the device and computer are on the same LAN and wireless ADB is enabled.',
    '点击「扫描」自动发现同一局域网内开启 ADB 的设备。':'Click Scan to discover ADB devices on the same LAN.',
    '请输入设备地址，例如 192.168.2.72:5555':'Enter a device address, e.g. 192.168.2.72:5555',
    '地址格式不正确，请使用 IP:端口':'Invalid address. Use IP:port',
    '未发现局域网 ADB 设备':'No LAN ADB devices found',
    '正在查找局域网 ADB 设备并尝试连接…':'Searching for LAN ADB devices and connecting…',
    '主窗口尚未就绪，暂时无法打开 ADB Shell':'Main window is not ready; cannot open ADB Shell yet',
    '无线调试配对（Android 11+）':'Wireless debugging pairing (Android 11+)', '发现服务':'Discover services',
    '发现中…':'Discovering…', '配对':'Pair', '配对中…':'Pairing…', '配对地址 IP:端口':'Pair address IP:port',
    '6 位配对码':'6-digit pairing code', '填入配对地址':'Fill pair address', '填入连接地址':'Fill connect address',
    '配对服务':'Pairing', '连接服务':'Connect', '服务':'Service', '发现服务失败':'Service discovery failed',
    '未发现无线调试服务。请确认设备与电脑处于同一局域网，且已打开「无线调试」。':'No wireless debugging service found. Make sure the device is on the same LAN and Wireless debugging is enabled.',
    '未发现无线调试连接服务':'No wireless debugging connect service found',
    '开启设备「无线调试」后点击「发现服务」，或手动输入配对页面显示的地址与配对码。':'Enable Wireless debugging on the device, then click Discover services, or enter the pair address and code shown on screen.',
    '日志':'Logs', '所有级别':'All levels', 'Debug 及以上':'Debug+', 'Info 及以上':'Info+', 'Warn 及以上':'Warn+',
    'Error 及以上':'Error+', 'Fatal':'Fatal', '标签过滤（逗号分隔，可留空）':'Tag filter (comma-separated)',
    '关键字过滤':'Keyword filter', '清空设备日志缓冲并清空当前显示':'Clear device log buffer and current view',
    '正在读取日志…':'Loading logs…', '暂无日志':'No logs', '没有匹配的日志':'No matching logs',
    '暂无日志可保存':'No logs to save', '已清空日志缓冲':'Log buffer cleared', '读取日志失败':'Failed to load logs',
    '日志级别':'Log level', '显示':'Showing',

    'ONLYLINK · 遥控':'ONLYLINK · Remote',
    '正在读取设备…':'Reading device…', '设备总览':'Overview', '本地终端':'Local terminal', '文件管理':'Files', '应用管理':'Apps',
    '进程管理':'Processes', '分区管理':'Partitions', '复制':'Copy', '清屏':'Clear screen', '重连':'Reconnect',
    '历史':'History', '快捷':'Quick', '↑ 上级':'↑ Up', '转到':'Go', '新建文件':'New file', '新建文件夹':'New folder',
    '上传文件':'Upload files', 'HEX 发送 / 显示':'HEX send / display', '时间戳':'Timestamp', '本地回显':'Local echo',
    '全部应用':'All apps', '第三方应用':'User apps', '系统应用':'System apps', '已冻结':'Frozen', '未冻结':'Not frozen',
    '安装 APK':'Install APK', '自动刷新':'Auto refresh', '应用名称':'App name', '应用包名':'Package name',
    '内存 RSS':'Memory RSS', '正在读取设备封面…':'Loading device cover…', '内嵌投屏':'Embed', '全屏':'Fullscreen',
    '正在连接投屏…':'Connecting cast…', '启动投屏':'Start cast', '录屏':'Record', '截图':'Screenshot', '画质':'Quality',
    '分辨率':'Resolution', '原始分辨率':'Original resolution', '流畅':'Smooth', '标准':'Standard', '高清':'HD',
    '极致':'Max', '均衡':'Balanced', '轻量':'Light', '省流':'Data saver', '极速':'Fast', '低带宽':'Low bandwidth',
    '超清':'Ultra HD', '原画':'Original', '2560 · 极致':'2560 · Max', '1920 · 超清':'1920 · Ultra HD',
    '1600 · 高清':'1600 · HD', '1280 · 标准':'1280 · Standard', '1024 · 均衡':'1024 · Balanced',
    '960 · 流畅':'960 · Smooth', '800 · 轻量':'800 · Light', '720 · 省流':'720 · Data saver',
    '640 · 极速':'640 · Fast', '480 · 低带宽':'480 · Low bandwidth', '2560':'Max', '1920':'Ultra HD', '1600':'HD',
    '1280':'Standard', '1024':'Balanced', '960':'Smooth', '800':'Light', '720':'Data saver', '640':'Fast', '480':'Low bandwidth',
    '当前应用':'Current app', '实时监测前台应用':'Live foreground app', '运行记录':'App history',
    '处理器平台':'Chip', '处理器':'Chip', '系统均温':'Soc',
    '序列号':'Serial number', '关闭会话':'Close session', '发现新版本':'Update available',
    '重启':'Reboot', '关机':'Power off', '软关机':'Soft power off', '确定重启':'Reboot', '确定关机':'Power off',
    '重启设备':'Reboot device', '深色':'Dark', '浅色':'Light', '毛玻璃':'Frosted', '跟随系统':'System',
    'ADB 端口':'ADB port', 'USB 连接无端口':'USB connection (no port)',
    '等待读取…':'Waiting…', '刷新分区':'Refresh partitions', '整盘 eMMC 备份':'Full eMMC backup', '备份目录':'Backup folder',
    '选择目录':'Choose folder', '分区名称':'Partition', '设备路径':'Device path', '备份任务':'Backup tasks',
    '暂无备份任务':'No backup tasks', 'eMMC 健康':'eMMC health', '只读检测':'Read-only check', '新建备份':'New backup',
    '可手动输入或选择任意本地路径；留空则保存到文档目录下的 ONLYLINK 备份文件夹。':'Enter or choose a local path; leave blank to save to the ONLYLINK backups folder in Documents.',
    '开始备份':'Start backup', '录屏已结束':'Recording finished', '保存目录':'Save folder', '不保存':'Discard',
    '启动 scrcpy 投屏':'Start scrcpy cast', '流畅 · 4 Mbps':'Smooth · 4 Mbps', '标准 · 8 Mbps':'Standard · 8 Mbps',
    '高清 · 20 Mbps':'HD · 20 Mbps', '超清 · 40 Mbps':'Ultra HD · 40 Mbps', '原画 · 60 Mbps':'Original · 60 Mbps',
    '最大分辨率':'Max resolution', '投屏期间保持唤醒':'Keep awake while casting', '投屏时关闭设备屏幕':'Turn off device screen while casting',
    '输出设备声音':'Output device audio', '应用详情':'App details', '进程详情':'Process details',
    '设备封面':'Device cover', '内嵌投屏到当前窗口':'Embed cast in this window', '全屏投屏':'Fullscreen cast',
    '重新读取设备封面':'Reload device cover', '开始录屏':'Start recording', '停止投屏':'Stop cast',
    '停止录屏':'Stop recording', '停止录屏并保存到本地':'Stop recording and save locally',
    '复制当前屏幕截图到剪切板':'Copy screenshot to clipboard', '投屏画质，修改后自动重新投屏':'Cast quality — applies on reconnect',
    '投屏分辨率，修改后自动重新投屏':'Cast resolution — applies on reconnect', '刷新当前应用':'Refresh current app',
    '双击查看应用详情':'Double-click for app details', '清空搜索':'Clear search', '应用筛选':'App filter',
    '搜索应用名称 / 包名 / 路径':'Search app name / package / path', '搜索进程名 / PID / 用户':'Search process / PID / user',
    '支持选择多个 APK 或文件夹批量安装':'Select multiple APKs or a folder for batch install',
    '输入命令，Enter 发送':'Enter a command; press Enter to send', '历史命令':'Command history', '常用命令':'Quick commands',
    '本地终端未连接':'Local terminal is not connected', '当前目录':'Current folder', '查看目录':'List files',
    '网络配置':'Network config', '连通性测试':'Connectivity test', '当前用户':'Current user',
    '环境变量':'Environment variables', '进程列表':'Process list', '监听端口':'Listening ports', '磁盘空间':'Disk drives',
    '复制选中内容；未选中时复制全部':'Copy selection, or all when nothing is selected',
    '回到顶部（HOME）':'Top (HOME)', '回到顶部':'Back to top', '跳到末尾（END）':'End (END)', '跳到末尾':'Jump to end',
    '点击切换内存占用排序':'Toggle memory sort', '最小化':'Minimize', '最大化 / 还原':'Maximize / Restore', '关闭':'Close',
    '留空则使用 文档\\ONLYLINK\\adb-backups\\<序列号>':'Leave blank to use Documents\\ONLYLINK\\adb-backups\\<serial>',
    '留空则使用默认目录':'Leave blank for the default folder', '选择或输入保存目录':'Choose or enter a save folder',
    '应用':'Apply', '最高画质':'Highest quality', '较低码率':'Lower bitrate', '更高帧率':'Higher frame rate', '更低延迟':'Lower latency',

    '请求超时':'Request timed out', '设备在线':'Device online', '设备离线':'Device offline', '设备封面·':'Device cover ·',
    '已超出寿命':'Rated life exceeded', '未读取到 eMMC 健康信息':'No eMMC health data', '健康 · 良好':'Healthy · Good',
    '注意 · 需关注':'Warning · Attention', '告警 · 寿命不足':'Critical · End of life', 'SLC 寿命':'SLC life', 'MLC 寿命':'MLC life',
    '寿命消耗':'Life used', '未返回寿命寄存器数据':'No life register data returned', '已超设计寿命':'Past design life',
    '预计剩余寿命':'Estimated remaining life', '按厂商寿命寄存器估算':'Estimated from vendor life registers',
    '寿命预警':'Life warning', '厂商未报告寿命预警':'Vendor reports no life warning', '建议尽快备份并更换存储':'Back up data and replace storage soon',
    '生产日期':'Manufacture date', '固件版本':'Firmware version', '原始寿命值':'Raw life value', '当前':'Current',
    '电池':'Battery', '内部存储':'Internal storage', '系统分区':'System', '缓存分区':'Cache', '厂商分区':'Vendor', '共享存储':'Shared storage',
    '未知设备':'Unknown device', '正在刷新设备画面…':'Refreshing device screen…', '正在读取设备封面…':'Loading device cover…',
    '未读取到前台应用':'No foreground app detected', '设备可能处于锁屏或离线状态':'The device may be locked or offline',
    '未获取到当前应用':'No current app detected', '未知应用':'Unknown app', '暂无切换记录':'No app switches yet',
    '未获取到包名':'Package name unavailable', '正在读取目录…':'Loading folder…', '读取失败':'Failed to load',
    '链接':'Link', '空目录':'Empty folder', '（空目录）':'(empty folder)', '正在读取应用列表…':'Loading apps…', '没有匹配的应用':'No matching apps',
    '系统':'System', '已复制':'Copied', '复制失败':'Copy failed', '下载失败':'Download failed', '上传失败':'Upload failed',
    '删除失败':'Delete failed', '重命名失败':'Rename failed', '创建失败':'Create failed', '卸载失败':'Uninstall failed',
    '清除失败':'Clear failed', '导出失败':'Export failed', '操作失败':'Operation failed', '撤销失败':'Revoke failed',
    '安装失败':'Install failed', '结束失败':'Failed to end process', '终止失败':'Failed to kill process', '启动失败':'Failed to start',
    '停止失败':'Failed to stop', '取消失败':'Cancel failed', '保存录屏失败':'Failed to save recording', '启动录屏失败':'Failed to start recording',
    '停止录屏失败':'Failed to stop recording', '录屏操作失败':'Recording failed', '指令发送失败':'Failed to send command',
    '发送失败':'Failed to send', '无法开始备份':'Unable to start backup', '读取进程信息失败':'Failed to load process details',
    '正在安装…':'Installing…', '正在读取应用详情…':'Loading app details…', '正在读取权限…':'Loading permissions…',
    '正在读取组件…':'Loading components…', '正在读取进程…':'Loading process…', '正在读取进程详情…':'Loading process details…',
    '正在读取分区表…':'Loading partitions…', '空目录':'Empty folder', '无权限访问':'Permission denied',

    '重命名':'Rename', '新名称':'New name', '文件名称':'File name', '文件夹名称':'Folder name',
    '下载文件':'Download file', '上传文件':'Upload files', '新建文件':'New file', '新建文件夹':'New folder',
    '复制当前路径':'Copy current path', '复制文件路径':'Copy file path', '删除文件':'Delete file', '删除目录':'Delete folder',
    '名称不能包含 /':'Name cannot contain /', '正在读取设备封面…':'Loading device cover…',

    '强行停止':'Force stop', '清除数据':'Clear data', '解冻':'Unfreeze', '冻结':'Freeze', '导出 APK':'Export APK',
    '安装地址':'Install path', '主 Activity':'Main Activity', '首次安装':'First installed', '类型 / 状态':'Type / status',
    '系统应用':'System app', '第三方应用':'User app', '当前没有运行中的进程':'No running processes',
    '进程':'Processes', '撤销':'Revoke', '撤销该权限':'Revoke this permission', '已授予':'Granted', '未授予':'Not granted',
    '申请但未授予':'Requested, not granted', '未读取到权限信息':'No permission info', '未读取到组件信息':'No component info',
    '全部':'All', '基本信息':'Basic info', '组件':'Components', '权限':'Permissions', '已复制包名':'Package name copied',
    '卸载应用':'Uninstall app', '清除数据':'Clear data', '数据已清除':'Data cleared', '正在导出 APK…':'Exporting APK…',
    '冻结应用':'Freeze app', '已冻结':'Frozen', '已解冻':'Unfrozen', '操作完成':'Done', '撤销权限':'Revoke permission',
    '安装中…':'Installing…', '安装成功':'Installed', '安装结果':'Install result', '知道了':'Got it', '批量安装':'Batch install',
    '取消安装':'Cancel install', '正在取消…':'Canceling…', '正在取消安装…':'Canceling install…', '已取消安装':'Install canceled',
    '点击取消当前安装任务':'Click to cancel the current install task', '已取消':'Canceled',
    '开始安装':'Start install', '所选文件夹内未找到 APK 文件':'No APK files found in the selected folder',
    '选择 APK 文件（可多选）':'Choose APK files (multi-select)', '选择 APK 文件夹（自动安装全部）':'Choose APK folder (install all)',

    '结束':'End', '结束进程':'End process', '终止进程':'Kill process', '复制 PID':'Copy PID',
    '进程名称':'Process name', '父进程 PPID':'Parent PID', '运行用户':'User', '进程状态':'State', '线程数':'Threads',
    '虚拟内存':'Virtual memory', 'Swap 占用':'Swap', '可执行文件':'Executable', '工作目录':'Working dir', '命令行':'Command line',
    '没有匹配的进程':'No matching processes', '暂无进程':'No processes',
    '当前按内存占用从高到低，点击切换为从低到高':'Sorted by memory high to low; click for low to high',
    '当前按内存占用从低到高，点击切换为从高到低':'Sorted by memory low to high; click for high to low',
    '右键：复制 PID / 终止进程':'Right-click: Copy PID / Kill process', '双击复制 PID':'Double-click to copy PID',

    '正在启动投屏…':'Starting cast…', '投屏已暂停':'Cast paused', '投屏中 · 已内嵌':'Casting · Embedded',
    '投屏运行中 · 全屏':'Casting · Fullscreen', '正在结束投屏…':'Stopping cast…', '正在退出连接…':'Disconnecting…', '正在连接投屏…':'Connecting cast…',
    '正在创建 scrcpy 会话，请稍候…':'Creating scrcpy session, please wait…',
    'scrcpy 正在全屏窗口中运行，点击左侧按钮切回内嵌':'scrcpy is running fullscreen. Use the left button to embed.',
    '设备封面 · 点击预览区按钮选择内嵌或全屏':'Device cover · choose Embed or Fullscreen',
    '设备封面获取失败':'Failed to load device cover', '内嵌':'Embed', '全屏':'Fullscreen', '切回内嵌':'Back to Embed', '切回内嵌投屏':'Back to Embed',
    '全屏投屏':'Fullscreen cast', 'scrcpy 已退出，请检查设备连接':'scrcpy exited. Check the device connection.',
    '已退出投屏连接':'Cast disconnected',
    '投屏中，画面为实时画面':'Casting live screen', '正在重新读取封面…':'Reloading cover…', '正在截取设备屏幕…':'Capturing screenshot…',
    '截图失败':'Screenshot failed', '当前环境不支持复制图片':'Image clipboard is not supported in this environment',
    '截图已复制到剪切板':'Screenshot copied to clipboard', '复制截图失败':'Failed to copy screenshot',
    '录屏':'Record', '开始录屏':'Start recording', '停止录屏':'Stop recording', '停止录屏并保存到本地':'Stop recording and save locally',
    '创建目录失败':'Failed to create folder', '无法打开保存对话框':'Unable to open save dialog', '正在导出':'Exporting',
    '正在应用新画质设置并重连投屏…':'Applying new quality settings and reconnecting…', '切换分辨率失败，请重试':'Failed to switch resolution. Try again.',
    '新设置':'New settings', '原始 · ':'Original · ', '切换全屏失败':'Failed to switch to fullscreen',
    'scrcpy 已切换为全屏窗口':'scrcpy switched to a fullscreen window', '内嵌失败':'Failed to embed',
    '已重新内嵌到当前窗口':'Embedded back in this window', '正在读取设备封面…':'Loading device cover…',

    '未 Root · 分区备份不可用':'Not rooted · Partition backup unavailable', '已 Root · 可备份分区':'Rooted · Partition backup available',
    '整盘 eMMC 备份（未找到 mmcblk 设备）':'Full eMMC backup (no mmcblk device)', '未读取到分区信息':'No partition info',
    '整盘':'Whole disk', '备份':'Backup', '打开目录':'Open folder', '正在取消任务…':'Canceling task…',
    '设备':'Device', '大小':'Size', '只读检测':'Read-only check',

    '关机':'Power off', '重启设备':'Restart device', '软关机':'Soft power off', '确定关机':'Power off', '确定重启':'Restart',
    '关机指令已发送':'Power-off command sent', '重启指令已发送':'Restart command sent',

    '终端组件不可用':'Terminal component unavailable', 'Shell 未连接':'Shell not connected', '＋ 添加':'＋ Add',
    '名称（可选）':'Name (optional)', '命令，例如：wm size':'Command, e.g. wm size', '未命名':'Unnamed',
    '还没有快捷命令，点右侧「＋ 添加」新建':'No quick commands yet. Click “＋ Add” on the right to create one.',
    '快捷命令':'Quick commands', '序号':'#', '暂无历史命令':'No command history', '清空':'Clear',
    '当前前台应用':'Current foreground app', '屏幕分辨率':'Screen resolution', '屏幕密度':'Screen density',
    '设备型号':'Device model', '系统版本':'Android version', '电池状态':'Battery status', '内存占用':'Memory usage',
    '存储占用':'Storage usage', '按键 返回':'Key: Back', '按键 主页':'Key: Home', '按键 菜单':'Key: Menu',
    '点亮屏幕':'Wake screen', '当前时区':'Time zone', '最近任务':'Recent tasks', '新':'New', '历史命令':'Command history',

    '主机':'Host', '端口':'Port', '型号':'Model', '版本':'Android', '安卓版本':'Android', '分辨率·DPI':'Res · DPI', '内核版本':'Kernel', '连接方式':'ADB mode', '运行时间':'Uptime',
    '设备地址':'Device address', '备注（可选）':'Note (optional)', '例如 客厅盒子':'e.g. Living room box',
    'IP 地址，例如 192.168.2.72':'IP address, e.g. 192.168.2.72', '端口（留空默认 5555）':'Port (default 5555 if blank)',
    '扫描局域网内的 ADB 设备':'Scan for LAN ADB devices', '扫描 5555 端口':'Scan port 5555', '查找局域网设备':'Find LAN devices',
    'IP:端口，例如 192.168.2.72:5555（USB 设备可直接连接，无需添加）':'IP:port, e.g. 192.168.2.72:5555 (USB devices can connect directly without adding)',
    'ADB 设备':'ADB device', 'ADB 端口':'ADB port', '选择主机':'Select host', '电源菜单':'Power menu',
    '断开当前 ADB 会话':'Disconnect current ADB session', 'ADB · 无线':'ADB · Wireless', 'ADB · USB':'ADB · USB',
    '确定删除':'Delete', '还没有保存的 ADB 地址':'No saved ADB addresses', '添加 ADB 会话':'Add ADB session',
    '设备目录':'Device folders', '设备根目录':'Device root', '收起':'Collapse', '展开':'Expand',
    '立即刷新设备指标与进程':'Refresh device metrics and processes', '内核':'Kernel', '磁盘':'Disk', '网络':'Network',
    '安卓版本':'Android', '可用内存':'Available memory', '内存':'Memory', '核心':'Cores', '平均使用率':'Average usage',
    '未监测到网络接口':'No network interface detected', '未获取到地址':'No address', '无存储信息':'No storage info',
    '无进程信息':'No process info', 'ROOT':'ROOT', '未 ROOT':'Not rooted',

    '上传':'Upload', '下载':'Download', '安装':'Install', '卸载':'Uninstall', '导出':'Export', '任务':'Task',
    '未命名':'Unnamed', '请求失败':'Request failed', '电池':'Battery', '内部存储':'Internal storage', '系统分区':'System',
    '缓存分区':'Cache', '厂商分区':'Vendor', '共享存储':'Shared storage', '未知设备':'Unknown device',
    '已获取 Root 权限':'Root access granted', '未获取 Root 权限':'Root access not granted',

    '访问网络':'Access network', '查看网络状态':'View network status', '更改网络连接状态':'Change network state',
    '查看 Wi-Fi 状态':'View Wi-Fi status', '更改 Wi-Fi 状态':'Change Wi-Fi state', '更改 Wi-Fi 组播状态':'Change Wi-Fi multicast state',
    '读取外部存储':'Read external storage', '写入外部存储':'Write external storage', '管理所有文件':'Manage all files',
    '读取图片':'Read images', '读取视频':'Read video', '读取音频':'Read audio', '读取照片位置信息':'Read photo location',
    '使用相机':'Use camera', '录制音频':'Record audio', '修改音频设置':'Modify audio settings', '捕获音频输出':'Capture audio output',
    '捕获视频输出':'Capture video output', '读取屏幕画面':'Read screen frame', '振动':'Vibrate', '闪光灯':'Flashlight',
    '红外发射':'Transmit IR', '防止休眠':'Prevent sleep', '开机自启':'Run at startup', '接收用户解锁广播':'Receive user-present broadcast',
    '前台服务':'Foreground service', '悬浮窗':'Display over other apps', '安装应用':'Install apps', '卸载应用':'Uninstall apps',
    '查询所有应用':'Query all apps', '使用情况访问':'Usage access', '获取任务列表':'Get task list', '调整任务顺序':'Reorder tasks',
    '结束后台进程':'Kill background processes', '读取电话状态':'Read phone state', '读取本机号码':'Read phone numbers',
    '拨打电话':'Make calls', '接听电话':'Answer calls', '修改电话状态':'Modify phone state', '处理拨出电话':'Process outgoing calls',
    '读取通话记录':'Read call log', '写入通话记录':'Write call log', '读取联系人':'Read contacts', '修改联系人':'Write contacts',
    '获取账户':'Get accounts', '账户认证':'Authenticate accounts', '管理账户':'Manage accounts', '使用账户凭据':'Use credentials',
    '读取同步设置':'Read sync settings', '修改同步设置':'Write sync settings', '读取短信':'Read SMS', '发送短信':'Send SMS',
    '接收短信':'Receive SMS', '接收彩信':'Receive MMS', '精确位置':'Precise location', '大致位置':'Approximate location',
    '后台位置':'Background location', '模拟位置':'Mock location', '位置附加命令':'Location extra commands',
    '读取日历':'Read calendar', '修改日历':'Write calendar', '身体传感器':'Body sensors', '活动识别':'Activity recognition',
    '指纹识别':'Fingerprint', '生物识别':'Biometrics', '蓝牙':'Bluetooth', '管理蓝牙':'Manage Bluetooth', 'NFC':'NFC',
    '发送通知':'Send notifications', '精确闹钟':'Exact alarms', '设置闹钟':'Set alarms', '忽略电池优化':'Ignore battery optimization',
    '修改系统设置':'Modify system settings', '修改安全设置':'Modify secure settings', '转储系统信息':'Dump system info',
    '读取系统日志':'Read system logs', '创建快捷方式':'Create shortcuts', '删除快捷方式':'Remove shortcuts',
    '展开状态栏':'Expand status bar', '禁用锁屏':'Disable keyguard', '设置壁纸':'Set wallpaper', '设置壁纸尺寸':'Set wallpaper hints',
    '发送粘性广播':'Send sticky broadcast', '更改系统配置':'Change system configuration', '修改 APN 设置':'Modify APN settings',
    '访问勿扰模式':'Access Do Not Disturb', '通知使用权':'Notification access', '无障碍服务':'Accessibility service',
    '设备管理':'Device admin', '屏保服务':'Dream service', 'VPN 服务':'VPN service', '输入法服务':'Input method service',
    '壁纸服务':'Wallpaper service', '后台任务服务':'Job service', '快捷设置磁贴':'Quick settings tile', '运营商服务':'Carrier service',
    '通话连接服务':'Telecom connection service', '状态栏控制':'Status bar control', '注入输入事件':'Inject input events',
    '修改动画速度':'Modify animation scale',
    '工具':'Tools','应用数据备份与恢复':'App data backup & restore','需 Root · /data/data':'Requires root · /data/data',
    '选择应用':'Select app','备份数据':'Backup data','恢复数据':'Restore data',
    '备份会保存为本地 tar 文件；恢复会覆盖该应用数据，请确认备份文件与包名匹配。':'Backups are saved as local tar files. Restoring overwrites the app data; make sure the backup file matches the package name.',
    'eMMC / UFS 健康':'eMMC / UFS health','按 UFS 寿命估计寄存器估算':'Estimated from UFS life-estimation registers',
    '正常':'Normal','寿命估计 A':'Life estimate A','寿命估计 B':'Life estimate B','厂商':'Vendor','未开启':'Off',
    '端口转发':'Port forwarding','forward · 电脑 → 设备':'forward · PC → device','reverse · 设备 → 电脑':'reverse · device → PC',
    '暂无端口规则':'No port rules','刷机与下载模式':'Flashing & download mode','扫描设备':'Scan devices',
    '列出设备':'List devices','重启到 Bootloader':'Reboot to Bootloader','继续启动':'Continue boot','进入 EDL（oem edl）':'Enter EDL (oem edl)',
    '读取变量':'Read variable','刷写分区':'Flash partition','解锁（flashing unlock）':'Unlock (flashing unlock)','OEM 命令':'OEM command',
    '切换槽位':'Switch slot','选择镜像':'Choose image','执行':'Run','APK 深度分析':'APK deep analysis','本地 APK 解析':'Local APK inspection',
    '选择 APK':'Choose APK','分析':'Analyze','APK 签名':'APK signing','apksigner · 本地签名':'apksigner · Local signing',
    '开始签名':'Start signing','选择密钥库':'Choose keystore','生成密钥':'Generate key',
    '需要本机已安装 Android SDK Build-Tools，或填写 apksigner.bat 路径。无密钥时可先点击「生成密钥」。':'Android SDK Build-Tools must be installed locally, or provide the path to apksigner.bat. If you do not have a key, click Generate key first.',
    '应用包名，如 com.example.app':'Package name, e.g. com.example.app','双击复制':'Double-click to copy','转发方向':'Direction',
    '本地端口，如 tcp:8080':'Local port, e.g. tcp:8080','设备端口，如 tcp:8080':'Device port, e.g. tcp:8080',
    'Fastboot 操作':'Fastboot action','序列号（可选）':'Serial number (optional)','分区 / 变量 / 槽位 / OEM 参数':'Partition / variable / slot / OEM argument',
    '镜像文件路径（flash 使用）':'Image file path (for flash)','fastboot.exe 路径（可选，留空自动查找 tools 与 PATH）':'fastboot.exe path (optional; leave blank to search tools and PATH)',
    '本地 APK 文件路径':'Local APK file path','待签名 APK 文件路径':'APK file to sign','输出 APK 路径（留空自动生成 *_signed.apk）':'Output APK path (leave blank to generate *_signed.apk)',
    '密钥库路径（.jks / .keystore）':'Keystore path (.jks / .keystore)','密钥别名，默认 onlylink':'Key alias (default: onlylink)',
    '密钥库密码':'Keystore password','密钥密码（留空同密钥库密码）':'Key password (blank = keystore password)',
    'apksigner.bat 路径（可选，留空自动查找 SDK / PATH）':'apksigner.bat path (optional; leave blank to search SDK / PATH)',
    '搜索应用名称 / 包名':'Search app name / package',
    '添加':'Add','拖动调整选中起点':'Drag to adjust selection start','拖动调整选中终点':'Drag to adjust selection end','单击连接':'Click to connect'
  };
  delete EN['正在读取设备封面…'];
  EN['正在读取设备封面…'] = 'Loading device cover…';
  delete EN['扫描'];
  EN['扫描'] = 'Scan';

  function s1(n, one, many){ return String(n) + ' ' + (String(n) === '1' ? one : many); }

  const PATTERNS = [
    [/^ADB 设备 · (.+)$/, m => 'ADB device · ' + m[1]],
    [/^骁龙 (.+)$/, m => 'Snapdragon ' + m[1]],
    [/^Soc：(.+)$/, m => 'Soc: ' + m[1]],
    [/^单击连接 (.+)$/, m => 'Click to connect ' + m[1]],
    [/^正在连接 (.+) …$/, m => 'Connecting to ' + m[1] + '…'],
    [/^正在连接 (.+)$/, m => 'Connecting to ' + m[1]],
    [/^已连接 (.+)$/, m => 'Connected to ' + m[1]],
    [/^已断开 (.+)$/, m => 'Disconnected ' + m[1]],
    [/^已删除 (.+)$/, m => 'Deleted ' + m[1]],
    [/^已保存 (.+)$/, m => 'Saved ' + m[1]],
    [/^已复制路径$/, () => 'Path copied'],
    [/^已复制包名$/, () => 'Package name copied'],
    [/^已复制\s*PID\s*(\d+)$/, m => 'Copied PID ' + m[1]],
    [/^已复制\s*(.+)$/, m => 'Copied ' + m[1]],
    [/^发现设备 (.+)$/, m => 'Found device ' + m[1]],
    [/^已发现并连接 (.+)$/, m => 'Found and connected ' + m[1]],
    [/^发现 (\d+) 台设备(?:，已连接 (\d+) 台)?$/, m => 'Found ' + s1(m[1], 'device', 'devices') + (m[2] ? ', ' + m[2] + ' connected' : '')],
    [/^发现 (\d+) 台设备，已填入 (.+)$/, m => 'Found ' + s1(m[1], 'device', 'devices') + '; filled in ' + m[2]],
    [/^已发现设备 (.+)$/, m => 'Found device ' + m[1]],
    [/^未发现设备（本机 (.+)）。请确认设备与电脑在同一局域网并已开启网络 ADB。$/, m => 'No devices found (local ' + m[1] + '). Make sure the device and computer are on the same LAN and wireless ADB is enabled.'],
    [/^发现 (.+) 个 APK，开始自动安装…$/, m => 'Found ' + m[1] + ' APKs, starting automatic install…'],
    [/^已发现并连接 (.+)$/, m => 'Found and connected ' + m[1]],
    [/^正在连接 (.+)$/, m => 'Connecting to ' + m[1]],
    [/^共 (\d+) 条$/, m => String(m[1]) + (m[1] === '1' ? ' entry' : ' entries')],
    [/^已运行 (.+)$/, m => 'Running for ' + enTranslate(m[1])],
    [/^(\d+)×(\d+) · (极致|超清|高清|标准|均衡|流畅|轻量|省流|极速|低带宽)$/, m => m[1] + '×' + m[2] + ' · ' + (EN[m[3]] || m[3])],
    [/^端口 (.+)$/, m => 'Port ' + m[1]],
    [/^外观：(.+)（点击切换为(.+)）$/, m => 'Appearance: ' + (EN[m[1]] || m[1]) + ' (click to switch to ' + (EN[m[2]] || m[2]) + ')'],
    [/^实时监测 · 更新于 (.+)$/, m => 'Live · updated ' + m[1]],
    [/^已消耗 (.+)$/, m => m[1] + ' used'],
    [/^区域 (\d+)$/, m => 'Zone ' + m[1]],
    [/^(\d+) 秒$/, m => m[1] + 's'],
    [/^(\d+) 分 (\d+) 秒$/, m => m[1] + 'm ' + m[2] + 's'],
    [/^(\d+) 小时 (\d+) 分$/, m => m[1] + 'h ' + m[2] + 'm'],
    [/^(.+) · 共 (\d+) 项$/, m => m[1] + ' · ' + s1(m[2], 'item', 'items')],
    [/^正在下载 (.+) …$/, m => 'Downloading ' + m[1] + '…'],
    [/^已下载到 (.+)$/, m => 'Downloaded to ' + m[1]],
    [/^原名称：(.+)$/, m => 'Original name: ' + m[1]],
    [/^确定删除「(.+)」？此操作不可恢复。$/, m => 'Delete “' + m[1] + '”? This cannot be undone.'],
    [/^确定删除文件「(.+)」？此操作不可恢复。$/, m => 'Delete file “' + m[1] + '”? This cannot be undone.'],
    [/^确定删除「(.+)」及其中的全部内容？此操作不可恢复。$/, m => 'Delete “' + m[1] + '” and all its contents? This cannot be undone.'],
    [/^在当前目录创建：(.+)$/, m => 'Create in current folder: ' + m[1]],
    [/^在 (.+) 下创建新文件夹：$/, m => 'Create a new folder in ' + m[1] + ':'],
    [/^在 (.+) 下创建新文件：$/, m => 'Create a new file in ' + m[1] + ':'],
    [/^已创建 (.+)$/, m => 'Created ' + m[1]],
    [/^已创建 (\d+) 个文件夹$/, m => 'Created ' + s1(m[1], 'folder', 'folders')],
    [/^正在上传 \((.+)\) (.+) → (.+) …$/, m => 'Uploading (' + m[1] + ') ' + m[2] + ' → ' + m[3] + '…'],
    [/^正在上传 \((.+)\) (.+) …$/, m => 'Uploading (' + m[1] + ') ' + m[2] + '…'],
    [/^正在上传 (.+) → (.+) …$/, m => 'Uploading ' + m[1] + ' → ' + m[2] + '…'],
    [/^正在上传 (.+) …$/, m => 'Uploading ' + m[1] + '…'],
    [/^已上传到 (.+)$/, m => 'Uploaded to ' + m[1]],
    [/^已上传 (\d+) 个文件到 (.+)$/, m => 'Uploaded ' + s1(m[1], 'file', 'files') + ' to ' + m[2]],
    [/^上传完成：成功 (\d+) 个，失败 (\d+) 个(?:（(.+)）)?$/, m => 'Upload complete: ' + m[1] + ' succeeded, ' + m[2] + ' failed' + (m[3] ? ' (' + m[3] + ')' : '')],
    [/^上传失败：(.+)$/, m => 'Upload failed: ' + m[1]],
    [/^版本 (.+)$/, m => 'Version ' + m[1]],
    [/^卸载 (.+)$/, m => 'Uninstall ' + m[1]],
    [/^确定卸载「(.+)」？$/, m => 'Uninstall “' + m[1] + '”?'],
    [/^确定清除「(.+)」的全部应用数据？$/, m => 'Clear all app data for “' + m[1] + '”?'],
    [/^已导出到 (.+)$/, m => 'Exported to ' + m[1]],
    [/^确定冻结「(.+)」？冻结后应用将被禁用，可通过「解冻」恢复。$/, m => 'Freeze “' + m[1] + '”? The app will be disabled. You can restore it with Unfreeze.'],
    [/^已启动 (.+)$/, m => 'Started ' + m[1]],
    [/^已撤销：(.+)$/, m => 'Revoked: ' + m[1]],
    [/^确定撤销「(.+)」？\n\n撤销后应用将失去该权限。$/, m => 'Revoke “' + m[1] + '”?\n\nThe app will lose this permission.'],
    [/^安装中 (\d+)\/(\d+)$/, m => 'Installing ' + m[1] + '/' + m[2]],
    [/^取消安装 (\d+)\/(\d+)$/, m => 'Cancel install ' + m[1] + '/' + m[2]],
    [/^安装已取消（已完成 (\d+) 个）$/, m => 'Install canceled (' + m[1] + ' completed)'],
    [/^正在安装 \( (\d+)\/(\d+) \) · (.+) …$/, m => 'Installing (' + m[1] + '/' + m[2] + ') · ' + m[3] + '…'],
    [/^正在安装(?: \((\d+)\/(\d+)\))? · (.+) …$/, m => 'Installing' + (m[1] ? ' (' + m[1] + '/' + m[2] + ')' : '') + ' · ' + m[3] + '…'],
    [/^全部安装成功（(\d+) 个）$/, m => 'All ' + m[1] + ' installed'],
    [/^安装完成：成功 (\d+) 个，失败 (\d+) 个$/, m => 'Install complete: ' + m[1] + ' succeeded, ' + m[2] + ' failed'],
    [/^成功 (\d+) 个，失败 (\d+) 个：\n\n([\s\S]*)$/, m => m[1] + ' succeeded, ' + m[2] + ' failed:\n\n' + m[3]],
    [/^已选择 (\d+) 个 APK，将依次安装到设备。\n\n继续安装？$/, m => m[1] + ' APKs selected. They will be installed sequentially.\n\nContinue?'],
    [/^确定结束进程 (\d+)（(.+)）？$/, m => 'End process ' + m[1] + ' (' + m[2] + ')?'],
    [/^确定终止进程 (\d+)(?:（(.+)）)?？$/, m => 'Kill process ' + m[1] + (m[2] ? ' (' + m[2] + ')' : '') + '?'],
    [/^已结束进程 (\d+)$/, m => 'Ended process ' + m[1]],
    [/^已终止进程 (\d+)$/, m => 'Killed process ' + m[1]],
    [/^已复制 PID (\d+)$/, m => 'Copied PID ' + m[1]],
    [/^共 (\d+) 个进程(?:，匹配 (\d+) 个)? · 更新于 (.+)$/, m => s1(m[1], 'process', 'processes') + (m[2] ? ', ' + m[2] + ' matching' : '') + ' · updated ' + m[3]],
    [/^已按 (.+) 重新投屏$/, m => 'Recasting with ' + m[1]],
    [/^原始 · (.+)$/, m => 'Original · ' + m[1]],
    [/^整盘 eMMC 备份（(.+)）$/, m => 'Full eMMC backup (' + m[1] + ')'],
    [/^备份 · (.+)$/, m => 'Backup · ' + m[1]],
    [/^(forward|reverse) 规则 (\d+) 条$/, m => m[1] + ' rules: ' + m[2]],
    [/^备份任务已开始：(.+)$/, m => 'Backup task started: ' + m[1]],
    [/^设备：(.+)\n大小：(.+)\n\n请选择或输入自定义保存目录，备份过程会持续读取分区，请勿断开设备连接。$/, m => 'Device: ' + m[1] + '\nSize: ' + m[2] + '\n\nChoose or enter a custom save folder. Keep the device connected while the backup reads the partitions.'],
    [/^确定执行「(.+)」？\n设备会立即断开 ADB 连接并关机。$/, m => 'Run “' + m[1] + '”?\nThe device will disconnect ADB and power off.'],
    [/^确定执行「(.+)」？\n设备会立即断开 ADB 连接并重启。$/, m => 'Run “' + m[1] + '”?\nThe device will disconnect ADB and restart.'],
    [/^确定执行「(.+)」？设备将通过系统电源服务正常关机。$/, m => 'Run “' + m[1] + '”?\nThe device will shut down normally through the system power service.'],
    [/^确定断开 (.+) 并关闭当前 ADB 设备会话？$/, m => 'Disconnect ' + m[1] + ' and close the current ADB device session?'],
    [/^已保存 (.+)$/, m => 'Saved ' + m[1]],
    [/^已断开 (.+)$/, m => 'Disconnected ' + m[1]],
    [/^正在上传 (.+) → (.+) …$/, m => 'Uploading ' + m[1] + ' → ' + m[2] + '…'],
    [/^已上传 (\d+) 个文件到 (.+?)(?:，失败 (\d+) 个)?$/, m => 'Uploaded ' + s1(m[1], 'file', 'files') + ' to ' + m[2] + (m[3] ? ', ' + m[3] + ' failed' : '')],
    [/^无法读取：(.+)$/, m => 'Unable to read: ' + m[1]],
    [/^无法读取设备目录：(.+)$/, m => 'Unable to read device folders: ' + m[1]],
    [/^已重命名为 (.+)$/, m => 'Renamed to ' + m[1]],
    [/^创建文件夹：(.+)$/, m => 'Create folder: ' + m[1]],
    [/^正在安装 (.+) …$/, m => 'Installing ' + m[1] + '…'],
    [/^未 Root$/, () => 'Not rooted'],
    [/^(\d+) 核$/, m => m[1] + ' cores'],
    [/^— 核$/, () => '— cores'],
    [/^已复制 (.+)$/, m => 'Copied ' + m[1]]
  ];

  function enTranslate(text){
    const s = String(text || '');
    if (!s) return s;
    if (!hasCjk(s)) return s;
    if (Object.prototype.hasOwnProperty.call(EN, s)) return EN[s];
    for (let i = 0; i < PATTERNS.length; i++){
      const m = s.match(PATTERNS[i][0]);
      if (m) return PATTERNS[i][1](m);
    }
    return s;
  }
  function hasCjk(s){ return /[\u3400-\u9fff]/.test(s); }

  const S2T = {
    '设':'設','置':'置','系':'系','统':'統','仓':'倉','库':'庫','密':'密','码':'碼','连':'連','线':'線','关':'關','闭':'閉','开':'開',
    '删':'刪','页':'頁','项':'項','为':'為','这':'這','个':'個','应':'應','该':'該','读':'讀','写':'寫','权':'權','务':'務',
    '终':'終','号':'號','体':'體','语':'語','选':'選','择':'擇','图':'圖','压':'壓','缩':'縮','储':'儲','备':'備','导':'導',
    '复':'復','杂':'雜','简':'簡','单':'單','临':'臨','时':'時','会':'會','话':'話','缓':'緩','启':'啟','动':'動','载':'載',
    '点':'點','击':'擊','链':'鏈','后':'後','显':'顯','示':'示','标':'標','签':'籤','窗':'窗','口':'口','内':'內','容':'容',
    '长':'長','度':'度','宽':'寬','按':'按','钮':'鈕','输':'輸','入':'入','框':'框','高':'高','颜':'顏','色':'色','强':'強',
    '调':'調','圆':'圓','角':'角','密':'密','度':'度','端':'端','光':'光','样':'樣','式':'式','闪':'閃','烁':'爍','背':'背',
    '景':'景','壁':'壁','纸':'紙','透':'透','明':'明','支':'支','持':'持','图':'圖','片':'片','压':'壓','缩':'縮','上':'上',
    '传':'傳','下':'下','载':'載','根':'根','目':'目','录':'錄','浏':'瀏','览':'覽','询':'詢','问':'問','保':'保','存':'存',
    '卡':'卡','片':'片','排':'排','序':'序','添':'添','加':'加','日':'日','期':'期','最':'最','后':'後','打':'打','开':'開',
    '时':'時','间':'間','清':'清','除':'除','恢':'恢','复':'復','初':'初','始':'始','化':'化','码':'碼','保':'保','护':'護',
    '已':'已','栏':'欄','改':'改','加':'加','密':'密','份':'份','全':'全','部':'部','数':'數','据':'據','导':'導','出':'出',
    '入':'入','尚':'尚','未':'未','或':'或','本':'本','地':'地','接':'接','口':'口','允':'允','许':'許','脚':'腳','本':'本',
    '读':'讀','取':'取','信':'信','息':'息','访':'訪','令':'令','牌':'牌','复':'複','制':'製','地':'地','址':'址','权':'權',
    '限':'限','范':'範','围':'圍','会':'會','话':'話','查':'查','看':'看','发':'發','送':'送','命':'命','令':'令','断':'斷',
    '开':'開','重':'重','新':'新','连':'連','接':'接','建':'建','卡':'卡','片':'片','打':'打','开':'開','删':'刪','除':'除',
    '置':'置','关':'關','闭':'閉','串':'串','口':'口','机':'機','免':'免','令':'令','牌':'牌','推':'推','荐':'薦',
    '一':'一','键':'鍵','快':'快','捷':'捷','方':'方','式':'式','默':'默','认':'認','界':'界','面':'面','语':'語','言':'言',
    '简':'簡','体':'體','中':'中','文':'文','繁':'繁','开':'開','发':'發','者':'者','功':'功','能':'能','实':'實','现':'現',
    '管':'管','理':'理','编':'編','辑':'輯','试':'試','刷':'刷','空':'空','选':'選','择':'擇','游':'遊','客':'客','问':'問',
    '配':'配','备':'備','注':'註','代':'代','私':'私','钥':'鑰','暂':'暫','无':'無','击':'擊','服':'服','务':'務','器':'器',
    '错':'錯','误':'誤','成':'成','功':'功','失':'失','败':'敗','等':'等','待':'待','正':'正','在':'在','保':'保','取':'取',
    '消':'消','确':'確','定':'定','是':'是','否':'否','将':'將','覆':'覆','盖':'蓋','当':'當','前':'前','文':'文','件':'件',
    '夹':'夾','路':'路','径':'徑','法':'法','忘':'忘','记':'記','使':'使','用':'用','设':'設','统':'統','应':'應','该':'該',
    '号':'號','终':'終','压':'壓','缩':'縮','储':'儲','导':'導','临':'臨','时':'時','会':'會','显':'顯','标':'標','签':'籤',
    '长':'長','宽':'寬','钮':'鈕','输':'輸','颜':'顏','强':'強','调':'調','圆':'圓','样':'樣','闪':'閃','烁':'爍','纸':'紙',
    '传':'傳','载':'載','录':'錄','浏':'瀏','览':'覽','询':'詢','栏':'欄','数':'數','据':'據','许':'許','脚':'腳','访':'訪',
    '复':'複','制':'製','发':'發','断':'斷','机':'機','荐':'薦','键':'鍵','认':'認','编':'編','辑':'輯','试':'試','游':'遊',
    '无':'無','务':'務','错':'錯','误':'誤','败':'敗','将':'將','盖':'蓋','夹':'夾','径':'徑','记':'記'
  };
  const S2T_EXTRA = {
    '邮':'郵','络':'絡','进':'進','软':'軟','盘':'盤','脑':'腦','网':'網','签':'籤','双':'雙','数':'數','据':'據',
    '档':'檔','览':'覽','创':'創','计':'計','与':'與','并':'並','现':'現','际':'際','远':'遠','运':'運','达':'達','过':'過',
    '还':'還','题':'題','项':'項','张':'張','钥':'鑰','证':'證','凭':'憑','务':'務','员':'員','块':'塊','区':'區','间':'間',
    '问':'問','删':'刪','读':'讀','写':'寫','简':'簡','体':'體','为':'為','这':'這','个':'個','应':'應','该':'該','后':'後',
    '里':'裡','于':'於','发':'發','选':'選','择':'擇','图':'圖','标':'標','样':'樣','类':'類','开':'開','关':'關','闭':'閉',
    '启':'啟','动':'動','载':'載','缓':'緩','储':'儲','备':'備','导':'導','设':'設','统':'統','语':'語','权':'權','连':'連',
    '线':'線','终':'終','号':'號','压':'壓','缩':'縮','复':'複','杂':'雜','单':'單','临':'臨','时':'時','会':'會','话':'話',
    '链':'鏈','接':'接','访':'訪','牌':'牌','范':'範','围':'圍','断':'斷','重':'重','置':'置','串':'串','口':'口','机':'機',
    '荐':'薦','键':'鍵','捷':'捷','认':'認','编':'編','辑':'輯','试':'試','刷':'刷','空':'空','游':'遊','客':'客','配':'配',
    '注':'註','暂':'暫','无':'無','点':'點','击':'擊','添':'添','服':'服','器':'器','败':'敗','等':'等','待':'待','正':'正',
    '确':'確','定':'定','将':'將','覆':'覆','盖':'蓋','当':'當','前':'前','夹':'夾','径':'徑','法':'法','记':'記','使':'使',
    '用':'用','输':'輸','入':'入','录':'錄','显':'顯','示':'示','写':'寫','读':'讀','删':'刪','选':'選','择':'擇','设':'設',
    '置':'置','备':'備','份':'份','复':'復','原':'原','风':'風','镜':'鏡','后':'後','台':'台','里':'裡','面':'面','数':'數',
    '据':'據','网':'網','络':'絡','页':'頁','签':'籤','图':'圖','片':'片','视':'視','频':'頻','音':'音','频':'頻','电':'電',
    '话':'話','联':'聯','系':'系','人':'人','云':'雲','浏':'瀏','览':'覽','软':'軟','盘':'盤','硬':'硬','盘':'盤','驱':'驅',
    '动':'動','进':'進','程':'程','虚':'虛','拟':'擬','内':'內','存':'存','应':'應','用':'用','权':'權','限':'限','状':'狀',
    '态':'態','开':'開','发':'發','调':'調','试':'試','模':'模','拟':'擬','正':'正','确':'確','错':'錯','误':'誤','丢':'丟',
    '弃':'棄','撤':'撤','销':'銷','储':'儲','藏':'藏','扫':'掃','描':'描','搜':'搜','寻':'尋','找':'找','选':'選','择':'擇',
    '载':'載','入':'入','导':'導','出':'出','转':'轉','换':'換','清':'清','空':'空','删':'刪','除':'除','重':'重','命':'命',
    '名':'名','新':'新','建':'建','刷':'刷','新':'新','确':'確','定':'定','关':'關','闭':'閉','取':'取','消':'消',
    '处':'處','温':'溫','总':'總','详':'詳','启':'啟',
    '级':'級','称':'稱','冻':'凍','畅':'暢','预':'預','带':'帶','轻':'輕','检':'檢','条':'條','验':'驗','稳':'穩','严':'嚴',
    '隐':'隱','钟':'鐘','锁':'鎖','触':'觸','赢':'贏','输':'輸','讯':'訊','坛':'壇','权':'權','筑':'築','够':'夠','层':'層',
    '宽':'寬','迟':'遲','连':'連','账':'帳','举':'舉','厉':'厲','压':'壓','缩':'縮','辑':'輯','书':'書','签':'簽',
    '结':'結','测':'測','极':'極','画':'畫','准':'準','对':'對','给':'給','让':'讓','说':'說','请':'請','谢':'謝',
    '见':'見','观':'觀','边':'邊','么':'麼','响':'響','声':'聲','义':'義','别':'別','们':'們','来':'來','变':'變',
    '业':'業','带':'帶','议':'議','记':'記','号':'號','码':'碼','键':'鍵','盘':'盤','脑':'腦','软':'軟','连':'連'
  };
  const S2T_FULL = {
    '㐷':'傌','㐹':'㑶','㐽':'偑','㑇':'㑳','㑈':'倲','㑔':'㑯','㑩':'儸','㓆':'𠗣','㓥':'劏','㓰':'劃','㔉':'劚','㖊':'噚','㖞':'喎','㘎':'㘚','㚯':'㜄','㛀':'媰','㛟':'𡞵','㛠':'𡢃',
    '㛣':'㜏','㛤':'孋','㛿':'𡠹','㟆':'㠏','㟜':'𡾱','㟥':'嵾','㡎':'幓','㤘':'㥮','㤽':'懤','㥪':'慺','㧏':'掆','㧐':'㩳','㧑':'撝','㧟':'擓','㧰':'擽','㨫':'㩜','㭎':'棡','㭏':'椲',
    '㭣':'𣙎','㭤':'樢','㭴':'樫','㱩':'殰','㱮':'殨','㲿':'瀇','㳔':'濧','㳕':'灡','㳠':'澾','㳡':'濄','㳢':'𣾷','㳽':'瀰','㴋':'潚','㶉':'鸂','㶶':'燶','㶽':'煱','㺍':'獱','㻅':'璯',
    '㻏':'𤫩','㻘':'𤪺','䀥':'䁻','䁖':'瞜','䂵':'碽','䃅':'磾','䅉':'稏','䅟':'穇','䅪':'𥢢','䇲':'筴','䉤':'籔','䌶':'䊷','䌷':'紬','䌸':'縳','䌹':'絅','䌺':'䋙','䌻':'䋚','䌼':'綐',
    '䌽':'綵','䌾':'䋻','䌿':'䋹','䍀':'繿','䍁':'繸','䍠':'䍦','䎬':'䎱','䏝':'膞','䑽':'𦪙','䓓':'薵','䓕':'薳','䓖':'藭','䓨':'罃','䗖':'螮','䘛':'𧝞','䘞':'𧜗','䙊':'𧜵','䙌':'䙡',
    '䙓':'襬','䜣':'訢','䜤':'鿁','䜥':'𧩙','䜧':'䜀','䜩':'讌','䝙':'貙','䞌':'𧵳','䞍':'䝼','䞎':'𧶧','䞐':'賰','䟢':'躎','䢀':'𨊰','䢁':'𨊸','䢂':'𨋢','䥺':'釾','䥽':'鏺','䥾':'䥱',
    '䥿':'𨯅','䦀':'𨦫','䦁':'𨧜','䦂':'䥇','䦃':'鐯','䦅':'鐥','䦆':'钁','䦶':'䦛','䦷':'䦟','䩄':'靦','䭪':'𩞯','䯃':'𩣑','䯄':'騧','䯅':'䯀','䲝':'䱽','䲞':'𩶘','䲟':'鮣','䲠':'鰆',
    '䲡':'鰌','䲢':'鰧','䲣':'䱷','䴓':'鳾','䴔':'鵁','䴕':'鴷','䴖':'鶄','䴗':'鶪','䴘':'鷉','䴙':'鸊','䶮':'龑','万':'萬','与':'與','丑':'醜','专':'專','业':'業','丛':'叢','东':'東',
    '丝':'絲','丢':'丟','两':'兩','严':'嚴','丧':'喪','个':'個','丰':'豐','临':'臨','为':'爲','丽':'麗','举':'舉','么':'麼','义':'義','乌':'烏','乐':'樂','乔':'喬','习':'習','乡':'鄉',
    '书':'書','买':'買','乱':'亂','争':'爭','于':'於','亏':'虧','云':'雲','亘':'亙','亚':'亞','产':'產','亩':'畝','亲':'親','亵':'褻','亸':'嚲','亿':'億','仅':'僅','仆':'僕','从':'從',
    '仑':'侖','仓':'倉','仪':'儀','们':'們','价':'價','众':'衆','优':'優','伙':'夥','会':'會','伛':'傴','伞':'傘','伟':'偉','传':'傳','伡':'俥','伣':'俔','伤':'傷','伥':'倀','伦':'倫',
    '伧':'傖','伪':'僞','伫':'佇','体':'體','余':'餘','佣':'傭','佥':'僉','侠':'俠','侣':'侶','侥':'僥','侦':'偵','侧':'側','侨':'僑','侩':'儈','侪':'儕','侬':'儂','侭':'儘','俣':'俁',
    '俦':'儔','俨':'儼','俩':'倆','俪':'儷','俫':'倈','俭':'儉','债':'債','倾':'傾','偬':'傯','偻':'僂','偾':'僨','偿':'償','傤':'儎','傥':'儻','傧':'儐','储':'儲','傩':'儺','儿':'兒',
    '兑':'兌','兖':'兗','党':'黨','兰':'蘭','关':'關','兴':'興','兹':'茲','养':'養','兽':'獸','冁':'囅','内':'內','冈':'岡','册':'冊','写':'寫','军':'軍','农':'農','冯':'馮','冲':'衝',
    '决':'決','况':'況','冻':'凍','净':'淨','凄':'悽','准':'準','凉':'涼','减':'減','凑':'湊','凛':'凜','几':'幾','凤':'鳳','凫':'鳧','凭':'憑','凯':'凱','凶':'兇','击':'擊','凿':'鑿',
    '刍':'芻','划':'劃','刘':'劉','则':'則','刚':'剛','创':'創','删':'刪','别':'別','刬':'剗','刭':'剄','刹':'剎','刽':'劊','刾':'㓨','刿':'劌','剀':'剴','剂':'劑','剐':'剮','剑':'劍',
    '剥':'剝','剧':'劇','劝':'勸','办':'辦','务':'務','劢':'勱','动':'動','励':'勵','劲':'勁','劳':'勞','势':'勢','勋':'勳','勚':'勩','匀':'勻','匦':'匭','匮':'匱','区':'區','医':'醫',
    '华':'華','协':'協','单':'單','卖':'賣','占':'佔','卢':'盧','卤':'滷','卧':'臥','卫':'衛','却':'卻','卺':'巹','厂':'廠','厅':'廳','历':'歷','厉':'厲','压':'壓','厌':'厭','厍':'厙',
    '厐':'龎','厕':'廁','厘':'釐','厢':'廂','厣':'厴','厦':'廈','厨':'廚','厩':'廄','厮':'廝','县':'縣','叁':'叄','参':'參','叆':'靉','叇':'靆','双':'雙','发':'發','变':'變','叙':'敘',
    '叠':'疊','台':'臺','叶':'葉','号':'號','叹':'嘆','叽':'嘰','吁':'籲','吃':'喫','后':'後','吓':'嚇','吕':'呂','吗':'嗎','吨':'噸','听':'聽','启':'啓','吴':'吳','呐':'吶','呒':'嘸',
    '呓':'囈','呕':'嘔','呖':'嚦','呗':'唄','员':'員','呙':'咼','呛':'嗆','呜':'嗚','咏':'詠','咙':'嚨','咛':'嚀','咝':'噝','咤':'吒','咨':'諮','咸':'鹹','响':'響','哑':'啞','哒':'噠',
    '哓':'嘵','哔':'嗶','哕':'噦','哗':'譁','哙':'噲','哜':'嚌','哝':'噥','哟':'喲','唇':'脣','唛':'嘜','唝':'嗊','唠':'嘮','唡':'啢','唢':'嗩','唤':'喚','啧':'嘖','啬':'嗇','啭':'囀',
    '啮':'齧','啯':'嘓','啰':'囉','啴':'嘽','啸':'嘯','喷':'噴','喽':'嘍','喾':'嚳','嗫':'囁','嗳':'噯','嘘':'噓','嘤':'嚶','嘱':'囑','噜':'嚕','嚣':'囂','团':'團','园':'園','囱':'囪',
    '围':'圍','囵':'圇','国':'國','图':'圖','圆':'圓','圣':'聖','圹':'壙','场':'場','坏':'壞','块':'塊','坚':'堅','坛':'壇','坜':'壢','坝':'壩','坞':'塢','坟':'墳','坠':'墜','垄':'壟',
    '垅':'壠','垆':'壚','垒':'壘','垦':'墾','垩':'堊','垫':'墊','垭':'埡','垯':'墶','垱':'壋','垲':'塏','垴':'堖','埘':'塒','埙':'壎','埚':'堝','堑':'塹','堕':'墮','塆':'壪','墙':'牆',
    '壮':'壯','声':'聲','壳':'殼','壶':'壺','壸':'壼','处':'處','备':'備','复':'復','够':'夠','头':'頭','夸':'誇','夹':'夾','夺':'奪','奁':'奩','奂':'奐','奋':'奮','奖':'獎','奥':'奧',
    '妆':'妝','妇':'婦','妈':'媽','妩':'嫵','妪':'嫗','妫':'嬀','姗':'姍','姹':'奼','娄':'婁','娅':'婭','娆':'嬈','娇':'嬌','娈':'孌','娱':'娛','娲':'媧','娴':'嫺','婳':'嫿','婴':'嬰',
    '婵':'嬋','婶':'嬸','媪':'媼','媭':'嬃','嫒':'嬡','嫔':'嬪','嫱':'嬙','嬷':'嬤','孙':'孫','学':'學','孪':'孿','宁':'寧','宝':'寶','实':'實','宠':'寵','审':'審','宪':'憲','宫':'宮',
    '宽':'寬','宾':'賓','寝':'寢','对':'對','寻':'尋','导':'導','寿':'壽','将':'將','尔':'爾','尘':'塵','尝':'嘗','尧':'堯','尴':'尷','尸':'屍','尽':'盡','层':'層','屃':'屓','屉':'屜',
    '届':'屆','属':'屬','屡':'屢','屦':'屨','屿':'嶼','岁':'歲','岂':'豈','岖':'嶇','岗':'崗','岘':'峴','岚':'嵐','岛':'島','岩':'巖','岭':'嶺','岳':'嶽','岽':'崬','岿':'巋','峃':'嶨',
    '峄':'嶧','峡':'峽','峣':'嶢','峤':'嶠','峥':'崢','峦':'巒','峰':'峯','崂':'嶗','崃':'崍','崄':'嶮','崭':'嶄','嵘':'嶸','嵚':'嶔','嵝':'嶁','巅':'巔','巩':'鞏','巯':'巰','币':'幣',
    '帅':'帥','师':'師','帏':'幃','帐':'帳','帘':'簾','帜':'幟','带':'帶','帧':'幀','帮':'幫','帱':'幬','帻':'幘','帼':'幗','幂':'冪','干':'幹','并':'並','广':'廣','庄':'莊','庆':'慶',
    '床':'牀','庐':'廬','庑':'廡','库':'庫','应':'應','庙':'廟','庞':'龐','废':'廢','庼':'廎','廪':'廩','开':'開','异':'異','弃':'棄','弑':'弒','张':'張','弥':'彌','弪':'弳','弯':'彎',
    '弹':'彈','强':'強','归':'歸','当':'當','录':'錄','彟':'彠','彦':'彥','彨':'彲','彻':'徹','征':'徵','径':'徑','徕':'徠','忆':'憶','忏':'懺','忧':'憂','忾':'愾','怀':'懷','态':'態',
    '怂':'慫','怃':'憮','怄':'慪','怅':'悵','怆':'愴','怜':'憐','总':'總','怼':'懟','怿':'懌','恋':'戀','恒':'恆','恳':'懇','恶':'惡','恸':'慟','恹':'懨','恺':'愷','恻':'惻','恼':'惱',
    '恽':'惲','悦':'悅','悫':'愨','悬':'懸','悭':'慳','悮':'悞','悯':'憫','惊':'驚','惧':'懼','惨':'慘','惩':'懲','惫':'憊','惬':'愜','惭':'慚','惮':'憚','惯':'慣','愠':'慍','愤':'憤',
    '愦':'憒','愿':'願','慑':'懾','慭':'憖','懑':'懣','懒':'懶','懔':'懍','戆':'戇','戋':'戔','戏':'戲','戗':'戧','战':'戰','戬':'戩','戯':'戱','户':'戶','扑':'撲','执':'執','扩':'擴',
    '扪':'捫','扫':'掃','扬':'揚','扰':'擾','抚':'撫','抛':'拋','抟':'摶','抠':'摳','抡':'掄','抢':'搶','护':'護','报':'報','担':'擔','拟':'擬','拢':'攏','拣':'揀','拥':'擁','拦':'攔',
    '拧':'擰','拨':'撥','择':'擇','挂':'掛','挚':'摯','挛':'攣','挜':'掗','挝':'撾','挞':'撻','挟':'挾','挠':'撓','挡':'擋','挢':'撟','挣':'掙','挤':'擠','挥':'揮','挦':'撏','捝':'挩',
    '捞':'撈','损':'損','捡':'撿','换':'換','捣':'搗','据':'據','掳':'擄','掴':'摑','掷':'擲','掸':'撣','掺':'摻','掼':'摜','揽':'攬','揾':'搵','揿':'撳','搀':'攙','搁':'擱','搂':'摟',
    '搄':'揯','搅':'攪','携':'攜','摄':'攝','摅':'攄','摆':'擺','摇':'搖','摈':'擯','摊':'攤','撄':'攖','撑':'撐','撵':'攆','撷':'擷','撸':'擼','撺':'攛','擜':'㩵','擞':'擻','攒':'攢',
    '敌':'敵','敚':'敓','敛':'斂','敩':'斆','数':'數','斋':'齋','斓':'斕','斗':'鬥','斩':'斬','断':'斷','无':'無','旧':'舊','时':'時','旷':'曠','旸':'暘','昙':'曇','昵':'暱','昼':'晝',
    '昽':'曨','显':'顯','晋':'晉','晒':'曬','晓':'曉','晔':'曄','晕':'暈','晖':'暉','暂':'暫','暅':'𣈶','暧':'曖','术':'術','朴':'樸','机':'機','杀':'殺','杂':'雜','权':'權','杠':'槓',
    '条':'條','来':'來','杨':'楊','杩':'榪','杰':'傑','极':'極','构':'構','枞':'樅','枢':'樞','枣':'棗','枥':'櫪','枧':'梘','枨':'棖','枪':'槍','枫':'楓','枭':'梟','柜':'櫃','柠':'檸',
    '柽':'檉','栀':'梔','栅':'柵','标':'標','栈':'棧','栉':'櫛','栊':'櫳','栋':'棟','栌':'櫨','栎':'櫟','栏':'欄','树':'樹','栖':'棲','样':'樣','栾':'欒','桠':'椏','桡':'橈','桢':'楨',
    '档':'檔','桤':'榿','桥':'橋','桦':'樺','桧':'檜','桨':'槳','桩':'樁','桪':'樳','梦':'夢','梼':'檮','梾':'棶','梿':'槤','检':'檢','棁':'梲','棂':'欞','椁':'槨','椝':'槼','椟':'櫝',
    '椠':'槧','椢':'槶','椤':'欏','椫':'樿','椭':'橢','椮':'槮','楼':'樓','榄':'欖','榅':'榲','榇':'櫬','榈':'櫚','榉':'櫸','榝':'樧','槚':'檟','槛':'檻','槟':'檳','槠':'櫧','横':'橫',
    '樯':'檣','樱':'櫻','橥':'櫫','橱':'櫥','橹':'櫓','橼':'櫞','檩':'檁','欢':'歡','欤':'歟','欧':'歐','歼':'殲','殁':'歿','殇':'殤','残':'殘','殒':'殞','殓':'殮','殚':'殫','殡':'殯',
    '殴':'毆','毁':'毀','毂':'轂','毕':'畢','毙':'斃','毡':'氈','毵':'毿','毶':'𣯶','氇':'氌','气':'氣','氢':'氫','氩':'氬','氲':'氳','汇':'匯','汉':'漢','汤':'湯','汹':'洶','沄':'澐',
    '沟':'溝','没':'沒','沣':'灃','沤':'漚','沥':'瀝','沦':'淪','沧':'滄','沨':'渢','沩':'潙','沪':'滬','泞':'濘','泪':'淚','泶':'澩','泷':'瀧','泸':'瀘','泺':'濼','泻':'瀉','泼':'潑',
    '泽':'澤','泾':'涇','洁':'潔','洒':'灑','洼':'窪','浃':'浹','浅':'淺','浆':'漿','浇':'澆','浈':'湞','浉':'溮','浊':'濁','测':'測','浍':'澮','济':'濟','浏':'瀏','浐':'滻','浑':'渾',
    '浒':'滸','浓':'濃','浔':'潯','浕':'濜','涂':'塗','涌':'湧','涚':'涗','涛':'濤','涝':'澇','涞':'淶','涟':'漣','涠':'潿','涡':'渦','涢':'溳','涣':'渙','涤':'滌','润':'潤','涧':'澗',
    '涨':'漲','涩':'澀','淀':'澱','渊':'淵','渌':'淥','渍':'漬','渎':'瀆','渐':'漸','渑':'澠','渔':'漁','渖':'瀋','渗':'滲','温':'溫','游':'遊','湾':'灣','湿':'溼','溁':'濚','溃':'潰',
    '溅':'濺','溆':'漵','溇':'漊','滗':'潷','滚':'滾','滞':'滯','滟':'灩','滠':'灄','满':'滿','滢':'瀅','滤':'濾','滥':'濫','滦':'灤','滨':'濱','滩':'灘','滪':'澦','潆':'瀠','潇':'瀟',
    '潋':'瀲','潍':'濰','潜':'潛','潴':'瀦','澛':'瀂','澜':'瀾','濑':'瀨','濒':'瀕','灏':'灝','灭':'滅','灯':'燈','灵':'靈','灶':'竈','灾':'災','灿':'燦','炀':'煬','炉':'爐','炖':'燉',
    '炜':'煒','炝':'熗','点':'點','炼':'煉','炽':'熾','烁':'爍','烂':'爛','烃':'烴','烛':'燭','烟':'煙','烦':'煩','烧':'燒','烨':'燁','烩':'燴','烫':'燙','烬':'燼','热':'熱','焕':'煥',
    '焖':'燜','焘':'燾','煴':'熅','熏':'燻','爱':'愛','爷':'爺','牍':'牘','牦':'犛','牵':'牽','牺':'犧','犊':'犢','状':'狀','犷':'獷','犸':'獁','犹':'猶','狈':'狽','狝':'獮','狞':'獰',
    '独':'獨','狭':'狹','狮':'獅','狯':'獪','狰':'猙','狱':'獄','狲':'猻','猃':'獫','猎':'獵','猕':'獼','猡':'玀','猪':'豬','猫':'貓','猬':'蝟','献':'獻','獭':'獺','玑':'璣','玙':'璵',
    '玚':'瑒','玛':'瑪','玮':'瑋','环':'環','现':'現','玱':'瑲','玺':'璽','珐':'琺','珑':'瓏','珰':'璫','珲':'琿','琎':'璡','琏':'璉','琐':'瑣','琼':'瓊','瑶':'瑤','瑷':'璦','瑸':'璸',
    '璎':'瓔','瓒':'瓚','瓮':'甕','瓯':'甌','电':'電','画':'畫','畅':'暢','畴':'疇','疖':'癤','疗':'療','疟':'瘧','疠':'癘','疡':'瘍','疬':'癧','疭':'瘲','疮':'瘡','疯':'瘋','疱':'皰',
    '疴':'痾','痈':'癰','痉':'痙','痒':'癢','痖':'瘂','痨':'癆','痪':'瘓','痫':'癇','痴':'癡','瘅':'癉','瘆':'瘮','瘗':'瘞','瘘':'瘻','瘪':'癟','瘫':'癱','瘾':'癮','瘿':'癭','癞':'癩',
    '癣':'癬','癫':'癲','皂':'皁','皑':'皚','皱':'皺','皲':'皸','盏':'盞','盐':'鹽','监':'監','盖':'蓋','盗':'盜','盘':'盤','眍':'瞘','眦':'眥','眬':'矓','睁':'睜','睐':'睞','睑':'瞼',
    '瞆':'瞶','瞒':'瞞','瞩':'矚','矫':'矯','矶':'磯','矾':'礬','矿':'礦','砀':'碭','码':'碼','砖':'磚','砗':'硨','砚':'硯','砜':'碸','砺':'礪','砻':'礱','砾':'礫','础':'礎','硁':'硜',
    '硕':'碩','硖':'硤','硗':'磽','硙':'磑','硚':'礄','确':'確','硵':'磠','碍':'礙','碛':'磧','碜':'磣','碱':'鹼','礼':'禮','祃':'禡','祎':'禕','祢':'禰','祯':'禎','祷':'禱','祸':'禍',
    '禀':'稟','禄':'祿','禅':'禪','离':'離','秃':'禿','秆':'稈','种':'種','秘':'祕','积':'積','称':'稱','秽':'穢','秾':'穠','稆':'穭','税':'稅','稣':'穌','稳':'穩','穑':'穡','穞':'穭',
    '穷':'窮','窃':'竊','窍':'竅','窎':'窵','窑':'窯','窜':'竄','窝':'窩','窥':'窺','窦':'竇','窭':'窶','竖':'豎','竞':'競','笃':'篤','笋':'筍','笔':'筆','笕':'筧','笺':'箋','笼':'籠',
    '笾':'籩','筑':'築','筚':'篳','筛':'篩','筜':'簹','筝':'箏','筹':'籌','筼':'篔','签':'籤','筿':'篠','简':'簡','箓':'籙','箦':'簀','箧':'篋','箨':'籜','箩':'籮','箪':'簞','箫':'簫',
    '篑':'簣','篓':'簍','篮':'籃','篯':'籛','篱':'籬','簖':'籪','籁':'籟','籴':'糴','类':'類','籼':'秈','粜':'糶','粝':'糲','粤':'粵','粪':'糞','粮':'糧','粽':'糉','糁':'糝','糇':'餱',
    '糍':'餈','紧':'緊','絷':'縶','緼':'縕','縆':'緪','纟':'糹','纠':'糾','纡':'紆','红':'紅','纣':'紂','纤':'纖','纥':'紇','约':'約','级':'級','纨':'紈','纩':'纊','纪':'紀','纫':'紉',
    '纬':'緯','纭':'紜','纮':'紘','纯':'純','纰':'紕','纱':'紗','纲':'綱','纳':'納','纴':'紝','纵':'縱','纶':'綸','纷':'紛','纸':'紙','纹':'紋','纺':'紡','纻':'紵','纼':'紖','纽':'紐',
    '纾':'紓','线':'線','绀':'紺','绁':'紲','绂':'紱','练':'練','组':'組','绅':'紳','细':'細','织':'織','终':'終','绉':'縐','绊':'絆','绋':'紼','绌':'絀','绍':'紹','绎':'繹','经':'經',
    '绐':'紿','绑':'綁','绒':'絨','结':'結','绔':'絝','绕':'繞','绖':'絰','绗':'絎','绘':'繪','给':'給','绚':'絢','绛':'絳','络':'絡','绝':'絕','绞':'絞','统':'統','绠':'綆','绡':'綃',
    '绢':'絹','绣':'繡','绤':'綌','绥':'綏','绦':'絛','继':'繼','绨':'綈','绩':'績','绪':'緒','绫':'綾','绬':'緓','续':'續','绮':'綺','绯':'緋','绰':'綽','绱':'鞝','绲':'緄','绳':'繩',
    '维':'維','绵':'綿','绶':'綬','绷':'繃','绸':'綢','绹':'綯','绺':'綹','绻':'綣','综':'綜','绽':'綻','绾':'綰','绿':'綠','缀':'綴','缁':'緇','缂':'緙','缃':'緗','缄':'緘','缅':'緬',
    '缆':'纜','缇':'緹','缈':'緲','缉':'緝','缊':'縕','缋':'繢','缌':'緦','缍':'綞','缎':'緞','缏':'緶','缐':'線','缑':'緱','缒':'縋','缓':'緩','缔':'締','缕':'縷','编':'編','缗':'緡',
    '缘':'緣','缙':'縉','缚':'縛','缛':'縟','缜':'縝','缝':'縫','缞':'縗','缟':'縞','缠':'纏','缡':'縭','缢':'縊','缣':'縑','缤':'繽','缥':'縹','缦':'縵','缧':'縲','缨':'纓','缩':'縮',
    '缪':'繆','缫':'繅','缬':'纈','缭':'繚','缮':'繕','缯':'繒','缰':'繮','缱':'繾','缲':'繰','缳':'繯','缴':'繳','缵':'纘','罂':'罌','网':'網','罗':'羅','罚':'罰','罢':'罷','罴':'羆',
    '羁':'羈','羟':'羥','羡':'羨','群':'羣','翘':'翹','翙':'翽','翚':'翬','耢':'耮','耧':'耬','耸':'聳','耻':'恥','聂':'聶','聋':'聾','职':'職','聍':'聹','联':'聯','聩':'聵','聪':'聰',
    '肃':'肅','肠':'腸','肤':'膚','肮':'骯','肴':'餚','肾':'腎','肿':'腫','胀':'脹','胁':'脅','胆':'膽','胜':'勝','胧':'朧','胨':'腖','胪':'臚','胫':'脛','胶':'膠','脉':'脈','脍':'膾',
    '脏':'髒','脐':'臍','脑':'腦','脓':'膿','脔':'臠','脚':'腳','脱':'脫','脶':'腡','脸':'臉','腊':'臘','腌':'醃','腘':'膕','腭':'齶','腻':'膩','腼':'靦','腽':'膃','腾':'騰','膑':'臏',
    '膻':'羶','臜':'臢','舆':'輿','舣':'艤','舰':'艦','舱':'艙','舻':'艫','艰':'艱','艳':'豔','艺':'藝','节':'節','芈':'羋','芗':'薌','芜':'蕪','芦':'蘆','苁':'蓯','苇':'葦','苈':'藶',
    '苋':'莧','苌':'萇','苍':'蒼','苎':'苧','苏':'蘇','苧':'薴','苹':'蘋','范':'範','茎':'莖','茏':'蘢','茑':'蔦','茔':'塋','茕':'煢','茧':'繭','荆':'荊','荐':'薦','荙':'薘','荚':'莢',
    '荛':'蕘','荜':'蓽','荝':'萴','荞':'蕎','荟':'薈','荠':'薺','荡':'蕩','荣':'榮','荤':'葷','荥':'滎','荦':'犖','荧':'熒','荨':'蕁','荩':'藎','荪':'蓀','荫':'蔭','荬':'蕒','荭':'葒',
    '荮':'葤','药':'藥','莅':'蒞','莱':'萊','莲':'蓮','莳':'蒔','莴':'萵','莶':'薟','获':'獲','莸':'蕕','莹':'瑩','莺':'鶯','莼':'蓴','萚':'蘀','萝':'蘿','萤':'螢','营':'營','萦':'縈',
    '萧':'蕭','萨':'薩','葱':'蔥','蒀':'蒕','蒇':'蕆','蒉':'蕢','蒋':'蔣','蒌':'蔞','蒏':'醟','蓝':'藍','蓟':'薊','蓠':'蘺','蓣':'蕷','蓥':'鎣','蓦':'驀','蔂':'虆','蔷':'薔','蔹':'蘞',
    '蔺':'藺','蔼':'藹','蕰':'薀','蕲':'蘄','蕴':'蘊','薮':'藪','藓':'蘚','藴':'蘊','蘖':'櫱','虏':'虜','虑':'慮','虚':'虛','虫':'蟲','虬':'虯','虮':'蟣','虱':'蝨','虽':'雖','虾':'蝦',
    '虿':'蠆','蚀':'蝕','蚁':'蟻','蚂':'螞','蚃':'蠁','蚕':'蠶','蚝':'蠔','蚬':'蜆','蛊':'蠱','蛎':'蠣','蛏':'蟶','蛮':'蠻','蛰':'蟄','蛱':'蛺','蛲':'蟯','蛳':'螄','蛴':'蠐','蜕':'蛻',
    '蜗':'蝸','蜡':'蠟','蝇':'蠅','蝈':'蟈','蝉':'蟬','蝎':'蠍','蝼':'螻','蝾':'蠑','螀':'螿','螨':'蟎','蟏':'蠨','衅':'釁','衔':'銜','补':'補','衬':'襯','衮':'袞','袄':'襖','袅':'嫋',
    '袆':'褘','袜':'襪','袭':'襲','袯':'襏','装':'裝','裆':'襠','裈':'褌','裢':'褳','裣':'襝','裤':'褲','裥':'襉','褛':'褸','褴':'襤','襕':'襴','见':'見','观':'觀','觃':'覎','规':'規',
    '觅':'覓','视':'視','觇':'覘','览':'覽','觉':'覺','觊':'覬','觋':'覡','觌':'覿','觍':'覥','觎':'覦','觏':'覯','觐':'覲','觑':'覷','觞':'觴','触':'觸','觯':'觶','訚':'誾','詟':'讋',
    '誉':'譽','誊':'謄','讠':'訁','计':'計','订':'訂','讣':'訃','认':'認','讥':'譏','讦':'訐','讧':'訌','讨':'討','让':'讓','讪':'訕','讫':'訖','讬':'託','训':'訓','议':'議','讯':'訊',
    '记':'記','讱':'訒','讲':'講','讳':'諱','讴':'謳','讵':'詎','讶':'訝','讷':'訥','许':'許','讹':'訛','论':'論','讻':'訩','讼':'訟','讽':'諷','设':'設','访':'訪','诀':'訣','证':'證',
    '诂':'詁','诃':'訶','评':'評','诅':'詛','识':'識','诇':'詗','诈':'詐','诉':'訴','诊':'診','诋':'詆','诌':'謅','词':'詞','诎':'詘','诏':'詔','诐':'詖','译':'譯','诒':'詒','诓':'誆',
    '诔':'誄','试':'試','诖':'詿','诗':'詩','诘':'詰','诙':'詼','诚':'誠','诛':'誅','诜':'詵','话':'話','诞':'誕','诟':'詬','诠':'詮','诡':'詭','询':'詢','诣':'詣','诤':'諍','该':'該',
    '详':'詳','诧':'詫','诨':'諢','诩':'詡','诪':'譸','诫':'誡','诬':'誣','语':'語','诮':'誚','误':'誤','诰':'誥','诱':'誘','诲':'誨','诳':'誑','说':'說','诵':'誦','诶':'誒','请':'請',
    '诸':'諸','诹':'諏','诺':'諾','读':'讀','诼':'諑','诽':'誹','课':'課','诿':'諉','谀':'諛','谁':'誰','谂':'諗','调':'調','谄':'諂','谅':'諒','谆':'諄','谇':'誶','谈':'談','谉':'讅',
    '谊':'誼','谋':'謀','谌':'諶','谍':'諜','谎':'謊','谏':'諫','谐':'諧','谑':'謔','谒':'謁','谓':'謂','谔':'諤','谕':'諭','谖':'諼','谗':'讒','谘':'諮','谙':'諳','谚':'諺','谛':'諦',
    '谜':'謎','谝':'諞','谞':'諝','谟':'謨','谠':'讜','谡':'謖','谢':'謝','谣':'謠','谤':'謗','谥':'諡','谦':'謙','谧':'謐','谨':'謹','谩':'謾','谪':'謫','谫':'譾','谬':'謬','谭':'譚',
    '谮':'譖','谯':'譙','谰':'讕','谱':'譜','谲':'譎','谳':'讞','谴':'譴','谵':'譫','谶':'讖','豮':'豶','贝':'貝','贞':'貞','负':'負','贠':'貟','贡':'貢','财':'財','责':'責','贤':'賢',
    '败':'敗','账':'賬','货':'貨','质':'質','贩':'販','贪':'貪','贫':'貧','贬':'貶','购':'購','贮':'貯','贯':'貫','贰':'貳','贱':'賤','贲':'賁','贳':'貰','贴':'貼','贵':'貴','贶':'貺',
    '贷':'貸','贸':'貿','费':'費','贺':'賀','贻':'貽','贼':'賊','贽':'贄','贾':'賈','贿':'賄','赀':'貲','赁':'賃','赂':'賂','赃':'贓','资':'資','赅':'賅','赆':'贐','赇':'賕','赈':'賑',
    '赉':'賚','赊':'賒','赋':'賦','赌':'賭','赍':'齎','赎':'贖','赏':'賞','赐':'賜','赑':'贔','赒':'賙','赓':'賡','赔':'賠','赕':'賧','赖':'賴','赗':'賵','赘':'贅','赙':'賻','赚':'賺',
    '赛':'賽','赜':'賾','赝':'贗','赞':'贊','赟':'贇','赠':'贈','赡':'贍','赢':'贏','赣':'贛','赪':'赬','赵':'趙','赶':'趕','趋':'趨','趱':'趲','趸':'躉','跃':'躍','跄':'蹌','跖':'蹠',
    '跞':'躒','践':'踐','跶':'躂','跷':'蹺','跸':'蹕','跹':'躚','跻':'躋','踌':'躊','踪':'蹤','踬':'躓','踯':'躑','蹑':'躡','蹒':'蹣','蹰':'躕','蹿':'躥','躏':'躪','躜':'躦','躯':'軀',
    '輼':'轀','车':'車','轧':'軋','轨':'軌','轩':'軒','轪':'軑','轫':'軔','转':'轉','轭':'軛','轮':'輪','软':'軟','轰':'轟','轱':'軲','轲':'軻','轳':'轤','轴':'軸','轵':'軹','轶':'軼',
    '轷':'軤','轸':'軫','轹':'轢','轺':'軺','轻':'輕','轼':'軾','载':'載','轾':'輊','轿':'轎','辀':'輈','辁':'輇','辂':'輅','较':'較','辄':'輒','辅':'輔','辆':'輛','辇':'輦','辈':'輩',
    '辉':'輝','辊':'輥','辋':'輞','辌':'輬','辍':'輟','辎':'輜','辏':'輳','辐':'輻','辑':'輯','辒':'轀','输':'輸','辔':'轡','辕':'轅','辖':'轄','辗':'輾','辘':'轆','辙':'轍','辚':'轔',
    '辞':'辭','辟':'闢','辩':'辯','辫':'辮','边':'邊','辽':'遼','达':'達','迁':'遷','过':'過','迈':'邁','运':'運','还':'還','这':'這','进':'進','远':'遠','违':'違','连':'連','迟':'遲',
    '迩':'邇','迳':'逕','迹':'跡','适':'適','选':'選','逊':'遜','递':'遞','逦':'邐','逻':'邏','遗':'遺','遥':'遙','邓':'鄧','邝':'鄺','邬':'鄔','邮':'郵','邹':'鄒','邺':'鄴','邻':'鄰',
    '郁':'鬱','郏':'郟','郐':'鄶','郑':'鄭','郓':'鄆','郦':'酈','郧':'鄖','郸':'鄲','酂':'酇','酝':'醞','酦':'醱','酱':'醬','酽':'釅','酾':'釃','酿':'釀','醖':'醞','采':'採','释':'釋',
    '里':'裏','鉴':'鑑','銮':'鑾','錾':'鏨','钅':'釒','钆':'釓','钇':'釔','针':'針','钉':'釘','钊':'釗','钋':'釙','钌':'釕','钍':'釷','钎':'釺','钏':'釧','钐':'釤','钑':'鈒','钒':'釩',
    '钓':'釣','钔':'鍆','钕':'釹','钖':'鍚','钗':'釵','钘':'鈃','钙':'鈣','钚':'鈈','钛':'鈦','钜':'鉅','钝':'鈍','钞':'鈔','钟':'鍾','钠':'鈉','钡':'鋇','钢':'鋼','钣':'鈑','钤':'鈐',
    '钥':'鑰','钦':'欽','钧':'鈞','钨':'鎢','钩':'鉤','钪':'鈧','钫':'鈁','钬':'鈥','钭':'鈄','钮':'鈕','钯':'鈀','钰':'鈺','钱':'錢','钲':'鉦','钳':'鉗','钴':'鈷','钵':'鉢','钶':'鈳',
    '钷':'鉕','钸':'鈽','钹':'鈸','钺':'鉞','钻':'鑽','钼':'鉬','钽':'鉭','钾':'鉀','钿':'鈿','铀':'鈾','铁':'鐵','铂':'鉑','铃':'鈴','铄':'鑠','铅':'鉛','铆':'鉚','铇':'鉋','铈':'鈰',
    '铉':'鉉','铊':'鉈','铋':'鉍','铌':'鈮','铍':'鈹','铎':'鐸','铏':'鉶','铐':'銬','铑':'銠','铒':'鉺','铓':'鋩','铔':'錏','铕':'銪','铖':'鋮','铗':'鋏','铘':'鋣','铙':'鐃','铚':'銍',
    '铛':'鐺','铜':'銅','铝':'鋁','铞':'銱','铟':'銦','铠':'鎧','铡':'鍘','铢':'銖','铣':'銑','铤':'鋌','铥':'銩','铦':'銛','铧':'鏵','铨':'銓','铩':'鎩','铪':'鉿','铫':'銚','铬':'鉻',
    '铭':'銘','铮':'錚','铯':'銫','铰':'鉸','铱':'銥','铲':'鏟','铳':'銃','铴':'鐋','铵':'銨','银':'銀','铷':'銣','铸':'鑄','铹':'鐒','铺':'鋪','铻':'鋙','铼':'錸','铽':'鋱','链':'鏈',
    '铿':'鏗','销':'銷','锁':'鎖','锂':'鋰','锃':'鋥','锄':'鋤','锅':'鍋','锆':'鋯','锇':'鋨','锈':'鏽','锉':'銼','锊':'鋝','锋':'鋒','锌':'鋅','锍':'鋶','锎':'鐦','锏':'鐧','锐':'銳',
    '锑':'銻','锒':'鋃','锓':'鋟','锔':'鋦','锕':'錒','锖':'錆','锗':'鍺','锘':'鍩','错':'錯','锚':'錨','锛':'錛','锜':'錡','锝':'鍀','锞':'錁','锟':'錕','锠':'錩','锡':'錫','锢':'錮',
    '锣':'鑼','锤':'錘','锥':'錐','锦':'錦','锧':'鑕','锨':'鍁','锩':'錈','锪':'鍃','锫':'錇','锬':'錟','锭':'錠','键':'鍵','锯':'鋸','锰':'錳','锱':'錙','锲':'鍥','锳':'鍈','锴':'鍇',
    '锵':'鏘','锶':'鍶','锷':'鍔','锸':'鍤','锹':'鍬','锺':'鍾','锻':'鍛','锼':'鎪','锽':'鍠','锾':'鍰','锿':'鎄','镀':'鍍','镁':'鎂','镂':'鏤','镃':'鎡','镄':'鐨','镅':'鎇','镆':'鏌',
    '镇':'鎮','镈':'鎛','镉':'鎘','镊':'鑷','镋':'钂','镌':'鐫','镍':'鎳','镎':'鎿','镏':'鎦','镐':'鎬','镑':'鎊','镒':'鎰','镓':'鎵','镔':'鑌','镕':'鎔','镖':'鏢','镗':'鏜','镘':'鏝',
    '镙':'鏍','镚':'鏰','镛':'鏞','镜':'鏡','镝':'鏑','镞':'鏃','镟':'鏇','镠':'鏐','镡':'鐔','镢':'钁','镣':'鐐','镤':'鏷','镥':'鑥','镦':'鐓','镧':'鑭','镨':'鐠','镩':'鑹','镪':'鏹',
    '镫':'鐙','镬':'鑊','镭':'鐳','镮':'鐶','镯':'鐲','镰':'鐮','镱':'鐿','镲':'鑔','镳':'鑣','镴':'鑞','镵':'鑱','镶':'鑲','长':'長','门':'門','闩':'閂','闪':'閃','闫':'閆','闬':'閈',
    '闭':'閉','问':'問','闯':'闖','闰':'閏','闱':'闈','闲':'閒','闳':'閎','间':'間','闵':'閔','闶':'閌','闷':'悶','闸':'閘','闹':'鬧','闺':'閨','闻':'聞','闼':'闥','闽':'閩','闾':'閭',
    '闿':'闓','阀':'閥','阁':'閣','阂':'閡','阃':'閫','阄':'鬮','阅':'閱','阆':'閬','阇':'闍','阈':'閾','阉':'閹','阊':'閶','阋':'鬩','阌':'閿','阍':'閽','阎':'閻','阏':'閼','阐':'闡',
    '阑':'闌','阒':'闃','阓':'闠','阔':'闊','阕':'闋','阖':'闔','阗':'闐','阘':'闒','阙':'闕','阚':'闞','阛':'闤','队':'隊','阳':'陽','阴':'陰','阵':'陣','阶':'階','际':'際','陆':'陸',
    '陇':'隴','陈':'陳','陉':'陘','陕':'陝','陦':'隯','陧':'隉','陨':'隕','险':'險','随':'隨','隐':'隱','隶':'隸','隽':'雋','难':'難','雇':'僱','雏':'雛','雠':'讎','雳':'靂','雾':'霧',
    '霁':'霽','霉':'黴','霡':'霢','霭':'靄','靓':'靚','靔':'靝','静':'靜','靥':'靨','鞑':'韃','鞒':'鞽','鞯':'韉','鞲':'韝','韦':'韋','韧':'韌','韨':'韍','韩':'韓','韪':'韙','韫':'韞',
    '韬':'韜','韵':'韻','页':'頁','顶':'頂','顷':'頃','顸':'頇','项':'項','顺':'順','须':'須','顼':'頊','顽':'頑','顾':'顧','顿':'頓','颀':'頎','颁':'頒','颂':'頌','颃':'頏','预':'預',
    '颅':'顱','领':'領','颇':'頗','颈':'頸','颉':'頡','颊':'頰','颋':'頲','颌':'頜','颍':'潁','颎':'熲','颏':'頦','颐':'頤','频':'頻','颒':'頮','颓':'頹','颔':'頷','颕':'頴','颖':'穎',
    '颗':'顆','题':'題','颙':'顒','颚':'顎','颛':'顓','颜':'顏','额':'額','颞':'顳','颟':'顢','颠':'顛','颡':'顙','颢':'顥','颣':'纇','颤':'顫','颥':'顬','颦':'顰','颧':'顴','风':'風',
    '飏':'颺','飐':'颭','飑':'颮','飒':'颯','飓':'颶','飔':'颸','飕':'颼','飖':'颻','飗':'飀','飘':'飄','飙':'飆','飚':'飈','飞':'飛','飨':'饗','餍':'饜','饣':'飠','饤':'飣','饥':'飢',
    '饦':'飥','饧':'餳','饨':'飩','饩':'餼','饪':'飪','饫':'飫','饬':'飭','饭':'飯','饮':'飲','饯':'餞','饰':'飾','饱':'飽','饲':'飼','饳':'飿','饴':'飴','饵':'餌','饶':'饒','饷':'餉',
    '饸':'餄','饹':'餎','饺':'餃','饻':'餏','饼':'餅','饽':'餑','饾':'餖','饿':'餓','馀':'餘','馁':'餒','馂':'餕','馃':'餜','馄':'餛','馅':'餡','馆':'館','馇':'餷','馈':'饋','馉':'餶',
    '馊':'餿','馋':'饞','馌':'饁','馍':'饃','馎':'餺','馏':'餾','馐':'饈','馑':'饉','馒':'饅','馓':'饊','馔':'饌','馕':'饢','马':'馬','驭':'馭','驮':'馱','驯':'馴','驰':'馳','驱':'驅',
    '驲':'馹','驳':'駁','驴':'驢','驵':'駔','驶':'駛','驷':'駟','驸':'駙','驹':'駒','驺':'騶','驻':'駐','驼':'駝','驽':'駑','驾':'駕','驿':'驛','骀':'駘','骁':'驍','骂':'罵','骃':'駰',
    '骄':'驕','骅':'驊','骆':'駱','骇':'駭','骈':'駢','骉':'驫','骊':'驪','骋':'騁','验':'驗','骍':'騂','骎':'駸','骏':'駿','骐':'騏','骑':'騎','骒':'騍','骓':'騅','骔':'騌','骕':'驌',
    '骖':'驂','骗':'騙','骘':'騭','骙':'騤','骚':'騷','骛':'騖','骜':'驁','骝':'騮','骞':'騫','骟':'騸','骠':'驃','骡':'騾','骢':'驄','骣':'驏','骤':'驟','骥':'驥','骦':'驦','骧':'驤',
    '髅':'髏','髋':'髖','髌':'髕','鬓':'鬢','鬶':'鬹','魇':'魘','魉':'魎','鱼':'魚','鱽':'魛','鱾':'魢','鱿':'魷','鲀':'魨','鲁':'魯','鲂':'魴','鲃':'䰾','鲄':'魺','鲅':'鮁','鲆':'鮃',
    '鲇':'鮎','鲈':'鱸','鲉':'鮋','鲊':'鮓','鲋':'鮒','鲌':'鮊','鲍':'鮑','鲎':'鱟','鲏':'鮍','鲐':'鮐','鲑':'鮭','鲒':'鮚','鲓':'鮳','鲔':'鮪','鲕':'鮞','鲖':'鮦','鲗':'鰂','鲘':'鮜',
    '鲙':'鱠','鲚':'鱭','鲛':'鮫','鲜':'鮮','鲝':'鮺','鲞':'鯗','鲟':'鱘','鲠':'鯁','鲡':'鱺','鲢':'鰱','鲣':'鰹','鲤':'鯉','鲥':'鰣','鲦':'鰷','鲧':'鯀','鲨':'鯊','鲩':'鯇','鲪':'鮶',
    '鲫':'鯽','鲬':'鯒','鲭':'鯖','鲮':'鯪','鲯':'鯕','鲰':'鯫','鲱':'鯡','鲲':'鯤','鲳':'鯧','鲴':'鯝','鲵':'鯢','鲶':'鯰','鲷':'鯛','鲸':'鯨','鲹':'鰺','鲺':'鯴','鲻':'鯔','鲼':'鱝',
    '鲽':'鰈','鲾':'鰏','鲿':'鱨','鳀':'鯷','鳁':'鰮','鳂':'鰃','鳃':'鰓','鳄':'鱷','鳅':'鰍','鳆':'鰒','鳇':'鰉','鳈':'鰁','鳉':'鱂','鳊':'鯿','鳋':'鰠','鳌':'鰲','鳍':'鰭','鳎':'鰨',
    '鳏':'鰥','鳐':'鰩','鳑':'鰟','鳒':'鰜','鳓':'鰳','鳔':'鰾','鳕':'鱈','鳖':'鱉','鳗':'鰻','鳘':'鰵','鳙':'鱅','鳚':'䲁','鳛':'鰼','鳜':'鱖','鳝':'鱔','鳞':'鱗','鳟':'鱒','鳠':'鱯',
    '鳡':'鱤','鳢':'鱧','鳣':'鱣','鳤':'䲘','鸟':'鳥','鸠':'鳩','鸡':'雞','鸢':'鳶','鸣':'鳴','鸤':'鳲','鸥':'鷗','鸦':'鴉','鸧':'鶬','鸨':'鴇','鸩':'鴆','鸪':'鴣','鸫':'鶇','鸬':'鸕',
    '鸭':'鴨','鸮':'鴞','鸯':'鴦','鸰':'鴒','鸱':'鴟','鸲':'鴝','鸳':'鴛','鸴':'鷽','鸵':'鴕','鸶':'鷥','鸷':'鷙','鸸':'鴯','鸹':'鴰','鸺':'鵂','鸻':'鴴','鸼':'鵃','鸽':'鴿','鸾':'鸞',
    '鸿':'鴻','鹀':'鵐','鹁':'鵓','鹂':'鸝','鹃':'鵑','鹄':'鵠','鹅':'鵝','鹆':'鵒','鹇':'鷳','鹈':'鵜','鹉':'鵡','鹊':'鵲','鹋':'鶓','鹌':'鵪','鹍':'鵾','鹎':'鵯','鹏':'鵬','鹐':'鵮',
    '鹑':'鶉','鹒':'鶊','鹓':'鵷','鹔':'鷫','鹕':'鶘','鹖':'鶡','鹗':'鶚','鹘':'鶻','鹙':'鶖','鹚':'鷀','鹛':'鶥','鹜':'鶩','鹝':'鷊','鹞':'鷂','鹟':'鶲','鹠':'鶹','鹡':'鶺','鹢':'鷁',
    '鹣':'鶼','鹤':'鶴','鹥':'鷖','鹦':'鸚','鹧':'鷓','鹨':'鷚','鹩':'鷯','鹪':'鷦','鹫':'鷲','鹬':'鷸','鹭':'鷺','鹮':'䴉','鹯':'鸇','鹰':'鷹','鹱':'鸌','鹲':'鸏','鹳':'鸛','鹴':'鸘',
    '鹾':'鹺','麦':'麥','麸':'麩','麹':'麴','麺':'麪','麽':'麼','黄':'黃','黉':'黌','黡':'黶','黩':'黷','黪':'黲','黾':'黽','鼋':'黿','鼌':'鼂','鼍':'鼉','鼹':'鼴','齐':'齊','齑':'齏',
    '齿':'齒','龀':'齔','龁':'齕','龂':'齗','龃':'齟','龄':'齡','龅':'齙','龆':'齠','龇':'齜','龈':'齦','龉':'齬','龊':'齪','龋':'齲','龌':'齷','龙':'龍','龚':'龔','龛':'龕','龟':'龜',
    '鿎':'䃮','鿏':'䥑','鿒':'鿓','鿔':'鎶',
  };

  const S2T_PHRASES = [
    ['文件夹','資料夾'],['文件','檔案'],['复制','複製'],['恢复','恢復'],['重复','重複'],['复杂','複雜'],['复位','復位'],['复习','複習'],
    ['发布','發佈'],['后台','後台'],['里面','裡面'],['设置','設定'],['网络','網路'],['默认','預設'],['信息','資訊'],['支持','支援'],
    ['链接','連結'],['登录','登入'],['账号','帳號'],['服务器','伺服器'],['内存','記憶體'],['磁盘','磁碟'],['进程','進程'],['用户','使用者'],
    ['软件','軟體'],['应用','應用'],['视频','影片'],['音频','音訊'],['图片','圖片'],['设备','裝置'],['连接','連線'],['断开','中斷'],
    ['网络','網路'],['文件','檔案'],['保存','儲存'],['加载','載入'],['导出','匯出'],['导入','匯入'],['卸载','解除安裝'],['安装','安裝'],
    ['录制','錄製'],['录屏','錄影'],['截图','截圖'],['画质','畫質'],['分辨率','解析度'],['投屏','投放'],['屏幕','螢幕'],['屏幕','螢幕'],
    ['电源','電源'],['关机','關機'],['重启','重新啟動'],['日志','日誌'],['历史','歷史'],['快捷','快速'],['搜索','搜尋'],['查找','尋找'],
    ['扫描','掃描'],['刷新','重新整理'],['清空','清除'],['选择','選擇'],['确定','確定'],['取消','取消'],['返回','返回'],['菜单','選單'],
    ['控制','控制'],['限制','限制'],['机制','機制'],['复制','複製'],['制作','製作'],['制造','製造'],
    ['设置','設定'],['系统','系統'],['应用','應用'],['分区','分割區'],['备份','備份'],['运行记录','執行記錄'],['当前应用','目前應用']
  ];
  function toHant(text){
    let out = String(text || '');
    if (!hasCjk(out)) return out;
    for (let i = 0; i < S2T_PHRASES.length; i++) out = out.split(S2T_PHRASES[i][0]).join(S2T_PHRASES[i][1]);
    let conv = '';
    for (const ch of out) conv += (S2T[ch] || S2T_EXTRA[ch] || S2T_FULL[ch] || ch);
    return conv;
  }
  function translate(text, lang){
    if (lang === 'en') return enTranslate(text);
    if (lang === 'zh-Hant') return toHant(text);
    return text;
  }

  const API = {
    en: EN,
    translate,
    toHant,
    pattern: (s) => { const r = enTranslate(s); return r === s ? null : r; },
    hasCjk
  };
  window.ONLYLINK_ADB_I18N = API;

  const path = location.pathname || '';
  const AUTO = /\/adb\.html$/.test(path) || /\/adb-pad\.html$/.test(path);
  if (!AUTO) return;

  const LANG_KEY = 'sshlink.lang';
  const LANGS = ['zh-Hans', 'zh-Hant', 'en'];
  function normalizeLang(v){
    return LANGS.includes(v) ? v : 'zh-Hans';
  }
  let lang = normalizeLang(new URLSearchParams(location.search).get('lang') || '');
  if (!new URLSearchParams(location.search).get('lang')){
    try { lang = normalizeLang(localStorage.getItem(LANG_KEY) || 'zh-Hans'); } catch(e){}
  }

  const TEXT_REC = new WeakMap();
  const ATTR_REC = new WeakMap();
  const SKIP_CLOSEST = 'script, style, noscript, pre, code, textarea, .xterm, .CodeMirror, .editor-body, [data-no-i18n], .adb-qc-note, .fg-hist-name b, .fg-hist-sub, .adb-fg-name, .adb-fg-pkg, #fgAct, .adb-job-name, .adb-job-path, .adb-fs-row .node-name, .adb-tree-row .node-name, .adb-tree-size, .adb-fs-size, .adb-fs-date, .adb-fs-perm, .app-card-name, .app-card-pkg, .adb-app-title, .adb-app-pkg, .adb-qc-cmd, .adb-shell-wrap, .adb-log-list';
  function allowedText(el){
    if (!el || !el.closest) return false;
    if (el.closest(SKIP_CLOSEST)) return false;
    return true;
  }
  function allowedAttr(el){
    if (!el || !el.closest) return false;
    if (el.closest('script, style, noscript, pre, code, .xterm, .CodeMirror, .editor-body, [data-no-i18n], .adb-qc-note, .fg-hist-name b, .fg-hist-sub, .adb-fg-name, .adb-fg-pkg, .adb-job-name, .adb-job-path, .adb-fs-size, .adb-fs-date, .adb-fs-perm, .app-card-name, .app-card-pkg, .adb-app-title, .adb-app-pkg')) return false;
    return true;
  }
  function localizeTextNode(node){
    if (!node || node.nodeType !== 3) return;
    const parent = node.parentElement;
    if (!allowedText(parent)) return;
    const cur = node.nodeValue;
    let rec = TEXT_REC.get(node);
    if (!rec){ rec = { src: cur, out: null }; TEXT_REC.set(node, rec); }
    else if (rec.out != null && cur !== rec.out){ rec.src = cur; rec.out = null; }
    const src = rec.src;
    const m = src.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m) return;
    const core = m[2];
    const out = translate(core, lang);
    const next = m[1] + out + m[3];
    if (next !== cur) node.nodeValue = next;
    rec.out = (out !== core) ? next : null;
  }
  const ATTR_NAMES = ['placeholder', 'title', 'aria-label', 'alt'];
  function localizeAttributes(el){
    if (!el || el.nodeType !== 1 || !allowedAttr(el)) return;
    let rec = ATTR_REC.get(el);
    if (!rec){ rec = {}; ATTR_REC.set(el, rec); }
    for (const name of ATTR_NAMES){
      if (!el.hasAttribute(name)) continue;
      const cur = el.getAttribute(name);
      if (rec[name] == null){ rec[name] = { src: cur, out: null }; }
      else if (rec[name].out != null && cur !== rec[name].out){ rec[name] = { src: cur, out: null }; }
      const src = rec[name].src;
      const out = translate(src, lang);
      if (out !== cur) el.setAttribute(name, out);
      rec[name].out = (out !== src) ? out : null;
    }
  }
  function localizeSubtree(root){
    if (!root) return;
    if (root.nodeType === 3){ localizeTextNode(root); return; }
    if (root.nodeType !== 1) return;
    localizeAttributes(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    let n = walker.nextNode();
    while (n){
      if (n.nodeType === 3) localizeTextNode(n);
      else localizeAttributes(n);
      n = walker.nextNode();
    }
  }
  let titleSrc = null, titleOut = null;
  function apply(){
    document.documentElement.lang = lang === 'en' ? 'en' : (lang === 'zh-Hant' ? 'zh-Hant' : 'zh-CN');
    document.documentElement.dataset.uiLang = lang;
    if (document.title){
      const cur = document.title;
      if (titleSrc == null || (titleOut != null && cur !== titleOut)) titleSrc = cur;
      const out = translate(titleSrc, lang);
      if (out !== cur) document.title = out;
      titleOut = (out !== titleSrc) ? out : null;
    }
    if (document.body) localizeSubtree(document.body);
  }
  function setLang(next){
    const v = normalizeLang(next);
    if (v === lang) return;
    lang = v;
    apply();
  }
  window.__adbSetLang = setLang;
  window.__adbTranslate = (s) => translate(s, lang);

  const start = () => {
    if (!document.body) return;
    apply();
    const mo = new MutationObserver(muts => {
      if (lang === 'zh-Hans') return;
      for (const m of muts){
        if (m.type === 'characterData') localizeTextNode(m.target);
        else if (m.type === 'attributes') localizeAttributes(m.target);
        else m.addedNodes.forEach(n => localizeSubtree(n));
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR_NAMES });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();

  window.addEventListener('storage', ev => {
    if (ev.key === LANG_KEY) setLang(ev.newValue || 'zh-Hans');
  });
  window.addEventListener('message', ev => {
    const d = ev.data;
    if (d && d.type === 'adb-lang') setLang(d.lang);
  });
})();