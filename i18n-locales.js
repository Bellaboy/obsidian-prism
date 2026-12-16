(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.__agCsLocales = factory();
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  const LANG_IDS = ['zh-CN', 'en'];
  const LANG_INDEX = { 'zh-CN': 0, en: 1 };
  function resolveLangId(lang) {
    if (Object.prototype.hasOwnProperty.call(LANG_INDEX, lang)) return lang;
    const core = typeof globalThis !== 'undefined' ? globalThis.__agCsI18nCore : null;
    if (core && typeof core.normalizeLanguage === 'function') return core.normalizeLanguage(lang, 'en');
    if (typeof lang !== 'string') return 'en';
    const c = lang.trim().toLowerCase().replace(/_/g, '-').split(/[.@]/)[0];
    if (c === 'zh' || c.startsWith('zh-') || c === 'yue' || c.startsWith('yue-')) return 'zh-CN';
    return 'en';
  }
  function pick(lang, arr) {
    const idx = Object.prototype.hasOwnProperty.call(LANG_INDEX, lang) ? LANG_INDEX[lang] : 1;
    return arr[idx] !== undefined ? arr[idx] : arr[1];
  }
  const UI_TABLE = {
  "sectionTitle": [
    "Obsidian Prism · 黑曜棱镜",
    "Obsidian Prism"
  ],
  "sectionSubtitle": [
    "Clean UI & Productivity Suite for Antigravity",
    "Clean UI & Productivity Suite for Antigravity"
  ],
  "foldExpandHint": [
    "点击展开界面与功能设置",
    "Click to expand appearance & feature settings"
  ],
  "foldCollapseHint": [
    "点击收起设置面板",
    "Click to collapse settings panel"
  ],
  "aboutGroupTitle": [
    "关于、更新与开源致谢",
    "About, Updates & Open-Source Credits"
  ],
  "aboutRepoSyncTitle": [
    "本地 Git 仓库状态与更新",
    "Git Repository Status & Sync"
  ],
  "aboutRepoSyncBtn": [
    "检查 / 同步 Git 更新",
    "Check / Sync Git Updates"
  ],
  "aboutRepoChecking": [
    "正在检查 Git 状态…",
    "Checking Git repository status…"
  ],
  "aboutRepoUpToDate": [
    "当前已是最新版本",
    "Repository is already up to date"
  ],
  "aboutRepoUpdated": [
    "已同步最新提交并热更新界面",
    "Pulled latest commits & hot-reloaded UI"
  ],
  "aboutRepoNoRemote": [
    "本地独立 Git 仓库（尚未配置远端 origin）",
    "Local Git repository (no remote configured)"
  ],
  "setAutoUpdateTitle": [
    "自动更新",
    "Auto Update"
  ],
  "setAutoUpdateDesc": [
    "默认关闭，仅手动检查时联网；开启后定期检测并自动热更新。",
    "Off by default (checks only when triggered manually); when On, checks periodically and hot-reloads."
  ],
  "setUpdateChannelTitle": [
    "更新通道",
    "Update Channel"
  ],
  "setUpdateChannelDesc": [
    "选择仅接收稳定正式版，或提前体验含 -beta / -rc 的尝鲜版。",
    "Receive stable releases only, or opt into -beta / -rc pre-releases."
  ],
  "optChannelStable": [
    "正式版",
    "Stable"
  ],
  "optChannelBeta": [
    "Beta",
    "Beta"
  ],
  "updCheckBtn": [
    "检查更新",
    "Check Update"
  ],
  "updApplyBtn": [
    "立即更新（热加载）",
    "Update Now (Hot Reload)"
  ],
  "updUpToDate": [
    "已是最新 v{0}",
    "Up to date v{0}"
  ],
  "updAvailTpl": [
    "发现新版本 v{0}",
    "Update v{0} available"
  ],
  "updUpdating": [
    "正在下载并热更新…",
    "Downloading & hot-reloading…"
  ],
  "updHotDone": [
    "热更新已生效（若含核心或底层变更，请按 Ctrl+R / Cmd+R 强刷或重启）",
    "Hot-reloaded (hard reload Ctrl+R / Cmd+R or restart if core changed)"
  ],
  "updManualHint": [
    "请前往 Release 下载安装包手动升级 v{0}",
    "Download installer from Release to update to v{0}"
  ],
  "updHotNote": [
    "支持热加载即时生效，部分核心/样式或后台服务变更需强刷页面（Ctrl+R / Cmd+R）或重启 Antigravity。",
    "Hot reload applies immediately; core, style, or background service changes need a hard reload (Ctrl+R / Cmd+R) or Antigravity restart."
  ],
  "storageHealthTitle": [
    "对话库体积体检",
    "Conversation DB Health"
  ],
  "storageHealthIdle": [
    "展开自动体检（防后台内存膨胀）",
    "Auto-checks DB bloat for background service"
  ],
  "storageArchiveBtn": [
    "生成归档脚本",
    "Prepare Archive"
  ],
  "storageOk": [
    "健康",
    "Healthy"
  ],
  "storageWarn": [
    "建议归档防内存飙升",
    "Archive recommended"
  ],
  "storageSummaryTpl": [
    "{0}（主 {1} · 子代理 {2} / {3}）· {4}",
    "{0} ({1} main · {2} subagents / {3}) · {4}"
  ],
  "storageReadyTpl": [
    "脚本已就绪（可归档 {0} 个子代理 / {1}），退出 Antigravity 后运行：{2}",
    "Script ready ({0} subagents / {1}). Close Antigravity & run: {2}"
  ],
  "storageGuardTitle": [
    "后台内存与对话库守护提醒",
    "Memory & Conversation DB Guard"
  ],
  "storageGuardSummaryTpl": [
    "对话库 {0} · 可安全归档子代理 {1} 个（{2}）· 后台服务内存 {3}（主对话 100% 保留、零删除）",
    "DB {0} · {1} archivable subagents ({2}) · Background RAM {3} (100% main chats kept, zero deletion)"
  ],
  "storageGuardEnableAutoExitBtn": [
    "开启退出自动归档",
    "Enable Auto-Archive on Exit"
  ],
  "storageGuardSnooze24hBtn": [
    "24 小时不再提醒",
    "Snooze 24h"
  ],
  "storageGuardBusyMsg": [
    "检测到 AI 生成或蜂群仍在运行，请等待空闲后重试",
    "AI or Swarm is currently running; retry when idle"
  ],
  "storageAutoExitTitle": [
    "退出自动静默归档",
    "Auto-Archive on Exit"
  ],
  "storageAutoExitDesc": [
    "Antigravity 与后台完全退出 4 秒后，自动离线移动已结束满 2 小时的子代理（主对话默认永不归档、零删除）",
    "Moves finished subagents (>2h) offline 4s after Antigravity & its background service exit (main chats untouched, zero deletion)"
  ],
  "storageAutoExitOff": [
    "关闭（默认）",
    "Off (Default)"
  ],
  "storageAutoExitOn": [
    "开启",
    "On"
  ],
  "storageAutoExitEnabledMsg": [
    "已开启退出自动静默归档",
    "Auto-archive on exit enabled"
  ],
  "storageArchiveRestartBtn": [
    "一键归档并重启",
    "Archive & Restart"
  ],
  "storageArchiveRestartConfirmDesc": [
    "确认后将：① 固化首页 Token 账本；② 温和关闭 Antigravity 并等待后台完全退出；③ 仅移动已结束满 2 小时的子代理（主对话 100% 保留、零删除、随时还原）；④ 自动重启。",
    "This will: 1) persist token usage stats; 2) close Antigravity gracefully until its background service exits; 3) move finished subagents (>2h) without deleting any files (all main chats kept); 4) relaunch automatically."
  ],
  "storageArchiveRestartConfirmBtn": [
    "确认归档并重启",
    "Confirm & Restart"
  ],
  "storageArchiveRestartRunning": [
    "正在固化账本并准备安全离线归档…",
    "Saving usage ledger & starting safe archiver…"
  ],
  "storageArchiveRestartScheduled": [
    "已启动离线安全归档，即将温和关闭并在完成后自动重启",
    "Safe offline archive started; Antigravity will close and relaunch automatically"
  ],
  "storageRestoreBtn": [
    "无损还原归档",
    "Restore Archive"
  ],
  "storageRestoreConfirmDesc": [
    "将温和关闭 Antigravity，把最近一批次（{0}）全部文件无损移回对话库并自动重启。",
    "Will close Antigravity gracefully, restore latest batch ({0}) losslessly, and relaunch."
  ],
  "storageRestoreConfirmBtn": [
    "确认还原并重启",
    "Confirm Restore"
  ],
  "storageRestoreScheduled": [
    "已启动无损还原，即将关闭并重启 Antigravity",
    "Lossless restore scheduled; Antigravity will relaunch automatically"
  ],
  "storageRestoreEmpty": [
    "暂无历史归档批次",
    "No archive batches yet"
  ],
  "storageLsMemTpl": [
    "后台服务内存 {0}",
    "Background RAM {0}"
  ],
  "goMemLimitTitle": [
    "后台进程内存上限 (Go GOMEMLIMIT · 可选)",
    "Background Process Memory Limit (Go GOMEMLIMIT · Optional)"
  ],
  "goMemLimitDesc": [
    "通过 Go 1.19+ 官方用户级环境变量软限制宿主后台服务堆内存，不修改官方程序，重启 Antigravity 生效。",
    "Uses Go 1.19+ native user-level GOMEMLIMIT env var to softly cap the host background service heap without modifying official binaries. Takes effect after restarting Antigravity."
  ],
  "goMemLimitUnset": [
    "未设置（跟随系统默认）",
    "Not set (System default)"
  ],
  "goMemLimitActiveTpl": [
    "当前用户变量：{0}",
    "User env: {0}"
  ],
  "goMemLimitRestartNote": [
    "（重启 Antigravity 后生效）",
    "(Restart Antigravity to apply)"
  ],
  "goMemLimitApplyBtn": [
    "应用设置",
    "Apply"
  ],
  "goMemLimitClearBtn": [
    "撤销设置",
    "Clear"
  ],
  "goMemLimitAppliedTpl": [
    "已设置 GOMEMLIMIT={0}，重启 Antigravity 后生效",
    "Set GOMEMLIMIT={0}; restart Antigravity to take effect"
  ],
  "goMemLimitCleared": [
    "已撤销用户级 GOMEMLIMIT，重启 Antigravity 后恢复默认",
    "Cleared GOMEMLIMIT; restart Antigravity to restore default"
  ],
  "aboutCreditsTitle": [
    "上游开源项目与灵感致谢",
    "Upstream Open-Source & Inspiration Credits"
  ],
  "aboutLicenseTitle": [
    "GPL-3.0 开源与署名协议",
    "GPL-3.0 License & Attribution Notice"
  ],
  "aboutDisclaimer": [
    "Obsidian Prism 是独立的社区开源项目，与 Google LLC 无隶属、赞助或官方背书关系。Obsidian Prism is an independent open-source project and is not affiliated with or endorsed by Google LLC.",
    "Obsidian Prism is an independent open-source project and is not affiliated with or endorsed by Google LLC."
  ],
  "uninstallBtn": [
    "卸载 Prism",
    "Uninstall Prism"
  ],
  "uninstallPurge": [
    "清除配置、API Key 与缓存",
    "Purge config, key & cache"
  ],
  "uninstallKeepNote": [
    "保留主对话、conversations_archive 及 Spark/知识空间",
    "Keeps chats, conversations_archive, Spark & knowledge"
  ],
  "uninstallCancelBtn": [
    "取消",
    "Cancel"
  ],
  "uninstallConfirmBtn": [
    "确认卸载",
    "Confirm"
  ],
  "uninstallDone": [
    "已发起卸载，即将恢复原生界面",
    "Uninstalling; restoring UI"
  ],
  "studioPlaceholder": [
    "描述任务或提出问题",
    "How can I help you today?"
  ],
  "tabOverview": [
    "概览",
    "Overview"
  ],
  "tabModels": [
    "模型",
    "Models"
  ],
  "kpiSessions": [
    "会话数",
    "Sessions"
  ],
  "kpiCalls": [
    "消息数",
    "Messages"
  ],
  "kpiTokens": [
    "Token 总量",
    "Total tokens"
  ],
  "kpiBillableTokens": [
    "计费 Token",
    "Billable tokens"
  ],
  "kpiDays": [
    "活跃天数",
    "Active days"
  ],
  "kpiFavModel": [
    "最常用模型",
    "Favorite model"
  ],
  "noModelUsage": [
    "暂无模型用量记录",
    "No model usage data yet"
  ],
  "sessionsUnit": [
    "个会话",
    "sessions"
  ],
  "subagentsUnit": [
    "子代理",
    "subagents"
  ],
  "swarmBadge": [
    "蜂群",
    "Swarm"
  ],
  "tokensInShort": [
    "入",
    "in"
  ],
  "tokensOutShort": [
    "出",
    "out"
  ],
  "quotaJustNow": [
    "刚刚",
    "Just now"
  ],
  "tokenUnit": [
    "Token",
    "tokens"
  ],
  "showLess": [
    "收起",
    "Show less"
  ],
  "thinkingEllipsis": [
    "思考中…",
    "Thinking…"
  ],
  "kpiCacheHit": [
    "缓存命中率",
    "Cache Hit Rate"
  ],
  "cacheRead": [
    "缓存读取",
    "Cache Read"
  ],
  "cacheShort": [
    "缓存",
    "Cache"
  ],
  "quotaPoolsTitle": [
    "模型配额池剩余 (Model Quotas)",
    "Model Quota Pools Remaining"
  ],
  "quotaLoading": [
    "正在读取模型配额状态…",
    "Loading model quota status…"
  ],
  "weeklyLabel": [
    "周配额",
    "Weekly"
  ],
  "refreshBtnTitle": [
    "立即刷新遥测与配额",
    "Refresh telemetry"
  ],
  "tabQuotas": [
    "模型配额",
    "Quotas"
  ],
  "effortTitle": [
    "推理等级",
    "Reasoning effort"
  ],
  "grpAppearance": [
    "外观与版面",
    "Appearance & Layout"
  ],
  "grpInteraction": [
    "输入、侧栏与宠物",
    "Composer, Sidebar & Mascots"
  ],
  "groupModules": [
    "实用功能模块",
    "Utility Modules"
  ],
  "grpBeta": [
    "Beta 内容",
    "Beta Features"
  ],
  "betaPlaceholderNotice": [
    "提示：此分类包含实验性功能，默认关闭，交互与表现可能随版本持续调整。",
    "Note: This section contains experimental features that are off by default and may evolve across versions."
  ],
  "onLabel": [
    "开启",
    "On"
  ],
  "offLabel": [
    "关闭",
    "Off"
  ],
  "optAutoCoexist": [
    "智能兼容",
    "Auto"
  ],
  "setLanguageTitle": [
    "界面语言",
    "UI Language"
  ],
  "setLanguageDesc": [
    "切换插件首页看板与设置面板的显示语言。",
    "Switch language for Obsidian Prism dashboard and settings UI."
  ],
  "setHostI18nTitle": [
    "界面汉化（内置简体中文）",
    "Host UI Localization (zh-CN)"
  ],
  "setHostI18nDesc": [
    "自动：简中时启用 Prism 汉化并礼让外部插件；开启：强制启用内置简中；关闭：还原宿主原生英文并温和压制外部界面汉化覆盖（不修改宿主安装包）。",
    "Auto: zh-CN only & yields to external plugins; On: force built-in zh-CN; Off: restore native English UI & gently suppress external UI localization overlays without modifying the host package."
  ],
  "optHostI18nAuto": [
    "智能礼让",
    "Auto"
  ],
  "optHostI18nOn": [
    "启用汉化",
    "On (zh-CN)"
  ],
  "optHostI18nOff": [
    "原生英文",
    "Native EN"
  ],
  "hostLocStatusEnforced": [
    "已强制还原宿主原生英文",
    "Enforcing native English UI"
  ],
  "hostLocStatusBlocked": [
    "检测到外部汉化脚本持续强行覆写，已触发防循环保护；建议在扩展管理器中停用外部汉化插件。",
    "External localization script keeps overriding the UI; loop-guard protection is active. Consider disabling the external localization extension in Extensions."
  ],
  "hostI18nYieldHint": [
    "已检测外部汉化并自动礼让",
    "Detected external localization — auto-yielded"
  ],
  "hostI18nOffExtHint": [
    "已关闭 Prism 内置汉化；检测到外部汉化插件或客户端汉化补丁仍在接管界面。",
    "Prism host localization is off; an external localization plugin or client patch is still active."
  ],
  "setHomeLayoutTitle": [
    "首页版面",
    "Home Layout"
  ],
  "setHomeLayoutDesc": [
    "切换新对话首页的显示布局（简洁看板 / 居中 / 默认）。",
    "Switch new-conversation home layout."
  ],
  "optStudio": [
    "Studio 看板",
    "Studio"
  ],
  "optClassic": [
    "居中",
    "Classic"
  ],
  "optNativeOff": [
    "原生",
    "Off"
  ],
  "setPaletteTitle": [
    "主题配色方案",
    "Color Palette"
  ],
  "setPaletteDesc": [
    "支持「跟随当前主题」、Obsidian 深空或 Alabaster 暖岩精调配色。",
    "Follow host theme, or switch to refined Obsidian / Alabaster Warm palettes."
  ],
  "optObsidian": [
    "Obsidian 深空",
    "Obsidian"
  ],
  "optWarm": [
    "Alabaster 暖岩",
    "Alabaster Warm"
  ],
  "optClaude": [
    "Alabaster 暖岩",
    "Alabaster Warm"
  ],
  "optHost": [
    "跟随当前主题",
    "Follow Host"
  ],
  "setLightPresetTitle": [
    "浅色表面质感",
    "Daylight Surface Preset"
  ],
  "setLightPresetDesc": [
    "选择浅色模式下的表面层级、对比度与背景风格。",
    "Tune surface elevation, glass contrast, and tint in light mode."
  ],
  "optLightCrystal": [
    "白昼冷晶",
    "Daylight Crystal"
  ],
  "optLightAlabaster": [
    "暖白画册",
    "Warm Alabaster"
  ],
  "lightPresetHintDark": [
    "当前处于深色模式，切换至浅色主题后生效",
    "Active in Light mode — switch host theme to Light to preview"
  ],
  "lightPresetHintWarm": [
    "Alabaster 暖岩配色已自动启用暖白画册质感",
    "Alabaster Warm palette automatically applies warm linen surface"
  ],
  "lightPresetHintHost": [
    "当前跟随宿主主题，切换为 Obsidian 配色并在浅色下生效",
    "Following host theme — select Obsidian palette in Light mode to customize"
  ],
  "setTelemetryTitle": [
    "底部遥测与上下文指示",
    "Bottom Telemetry & Context HUD"
  ],
  "setTelemetryDesc": [
    "显示生成速度、缓存与上下文占用；已安装同类插件时自动兼容。",
    "Show speed, cache, and context usage; compatible with external plugins."
  ],
  "setEffortSliderTitle": [
    "模型推理等级滑块",
    "Model Reasoning Effort Slider"
  ],
  "setEffortSliderDesc": [
    "在模型菜单中提供推理等级滑块；已安装同类插件时自动兼容。",
    "Add a reasoning effort slider inside the model menu."
  ],
  "setEffortMemoryTitle": [
    "跨模型记住推理档位",
    "Remember Effort Per Model"
  ],
  "setEffortMemoryDesc": [
    "切换模型或关闭滑块后，仍自动记住每个模型与 Orchestrator 上次选过的推理档位，不再回落默认 Medium。",
    "Remember your last reasoning effort per model and Orchestrator planner, even with the slider turned off."
  ],
  "setPeriodicPickerTitle": [
    "元素周期表选择器",
    "Periodic Table Picker"
  ],
  "setPeriodicPickerDesc": [
    "长按底部模型选择器打开 3D 元素周期表，短按仍打开原生列表。",
    "Long-press the bottom model selector for the 3D periodic table; short-click opens the native list."
  ],
  "setOmniTitle": [
    "文件检视与右键菜单",
    "File Viewer & Context Menu"
  ],
  "setOmniDesc": [
    "支持对话内链接与路径点击、右键文件操作及侧边栏多格式预览。",
    "Enable link handling, file context menu actions, and side-pane media/data preview."
  ],
  "setLinkTargetTitle": [
    "网页链接打开方式",
    "Web Link Target"
  ],
  "setLinkTargetDesc": [
    "设置左键点击网页链接的默认位置（按住 Ctrl/Cmd 点击可临时切换）。",
    "Default target when clicking web links (hold Ctrl/Cmd+Click to invert)."
  ],
  "setSidebarStudioTitle": [
    "Chat 对话模式 (Beta)",
    "Chat Mode (Beta)"
  ],
  "setSidebarStudioDesc": [
    "实验性功能，默认关闭。开启后在侧栏顶部显示 Code / Chat 切换，提供日常纯对话与文档整理空间。",
    "Experimental (off by default). Adds a Code / Chat switcher to the sidebar for everyday chat and document tasks."
  ],
  "optLinkBuiltin": [
    "右侧内置面板",
    "Side Pane"
  ],
  "optLinkExternal": [
    "系统浏览器",
    "System Browser"
  ],
  "setLogoInkTitle": [
    "问候标志着色",
    "Logo Color"
  ],
  "setLogoInkDesc": [
    "设置新会话首页问候星标的色彩风格。",
    "Tint of the home greeting mark."
  ],
  "optAccent": [
    "主题色",
    "Accent"
  ],
  "optForeground": [
    "前景色",
    "Ink"
  ],
  "setSidebarTitle": [
    "侧栏紧凑排版",
    "Sidebar Restyle"
  ],
  "setSidebarDesc": [
    "为左侧对话与项目列表应用紧凑行距与悬停高亮。",
    "Apply refined row height and hover plates to sidebar."
  ],
  "setSidebarCompactTitle": [
    "紧凑侧栏间距",
    "Compact Sidebar"
  ],
  "setSidebarCompactDesc": [
    "进一步收紧侧栏对话行高，一屏展示更多历史会话。",
    "Tighten sidebar row height from 28px to 24px."
  ],
  "setComposerTitle": [
    "输入框紧凑排版",
    "Composer Restyle"
  ],
  "setComposerDesc": [
    "优化输入区与底部工具栏布局。",
    "Minimalist input box + clean canvas footer."
  ],
  "setPlaceholderTitle": [
    "输入框提示语风格",
    "Placeholder Style"
  ],
  "setPlaceholderDesc": [
    "在极简 Studio 文案与宿主原生提示语之间切换。",
    "Switch between Studio placeholder copy and host default."
  ],
  "optPlaceholderHost": [
    "原生提示",
    "Host"
  ],
  "setSmoothCaretTitle": [
    "平滑打字光标",
    "Smooth Typing Caret"
  ],
  "setSmoothCaretDesc": [
    "启用输入框光标平滑位移过渡。",
    "Enable smooth gliding caret interpolation in composer input."
  ],
  "rowContextMenuTitle": [
    "会话直触右键菜单 (/btw)",
    "Conversation Quick Menu (/btw)"
  ],
  "rowContextMenuDesc": [
    "在会话任意位置右键直接拉起 /btw 侧边会话并预填选区，及一键直触 /compact 等指令；按住 Shift+右键保留系统菜单。",
    "Right-click anywhere in a conversation to launch /btw side chat with selected text or run /compact; hold Shift+Right-Click for the native menu."
  ],
  "setMotionLevelTitle": [
    "动效档位",
    "Motion Level"
  ],
  "setMotionLevelDesc": [
    "控制交互动画、流式吐字与场景切换的动效丰富度。",
    "Control spring micro-interactions, streaming text reveal, and scene transitions."
  ],
  "optMotionOff": [
    "关闭",
    "Off"
  ],
  "optMotionSubtle": [
    "克制",
    "Subtle"
  ],
  "optMotionStandard": [
    "标准",
    "Standard"
  ],
  "optMotionUltra": [
    "完整",
    "Ultra"
  ],
  "setTargetFpsTitle": [
    "目标刷新帧率",
    "Target Frame Rate"
  ],
  "setTargetFpsDesc": [
    "控制边框流光、首页波纹与水晶条/药水瓶等交互动画的活跃帧率上限（静止自动休眠）。",
    "Cap active FPS for prism rim, home ripples, crystal bar & vial animations (auto-sleeps when idle)."
  ],
  "optFps60": [
    "60 FPS",
    "60 FPS"
  ],
  "optFps120": [
    "120 FPS",
    "120 FPS"
  ],
  "optFps180": [
    "180 FPS",
    "180 FPS"
  ],
  "optFpsNative": [
    "原生满帧",
    "Native Max"
  ],
  "setMascotTitle": [
    "桌面像素宠物",
    "Pixel Mascot Stage"
  ],
  "setMascotDesc": [
    "在输入框顶部显示互动像素宠物。",
    "Show interactive pixel mascots on composer."
  ],
  "optMascotCrab": [
    "双宠",
    "Dual"
  ],
  "optMascotMinis": [
    "双宠+三蟹",
    "Dual + Crabs"
  ],
  "optMascotQuad": [
    "四宠",
    "Quad"
  ],
  "optMascotQuadMinis": [
    "四宠+三蟹",
    "Quad + Crabs"
  ],
  "optMascotOff": [
    "关闭",
    "Off"
  ],
  "mascotRosterTitle": [
    "自定义上场阵容",
    "Custom Roster"
  ],
  "mascotRosterCount": [
    "主宠 {n}/4",
    "Main {n}/4"
  ],
  "mascotRosterMinis": [
    "+3 迷你蟹",
    "+3 Mini Crabs"
  ],
  "mascotSpeciesCrab": [
    "Claude 蟹",
    "Claude Crab"
  ],
  "mascotSpeciesCat": [
    "Gemini 猫",
    "Gemini Cat"
  ],
  "mascotSpeciesDragon": [
    "GPT 白龙",
    "GPT Dragon"
  ],
  "mascotSpeciesWhale": [
    "DeepSeek 蓝鲸",
    "DeepSeek Whale"
  ],
  "mascotStageOpenBtn": [
    "打开桌宠选角舞台",
    "Open Casting Stage"
  ],
  "mascotStageTitle": [
    "桌宠选角舞台",
    "Mascot Casting Stage"
  ],
  "mascotStageBackBtn": [
    "返回设置",
    "Back to Settings"
  ],
  "mascotStageHint": [
    "点击酒馆舞台角色或下方阵营名牌点亮/熄灯聚光灯，移动指针体验 3D 视差",
    "Click mascots in the tavern or badges below to toggle spotlights; move pointer for 3D parallax"
  ],
  "mascotStagePresetDual": [
    "双宠经典",
    "Classic Dual"
  ],
  "mascotStagePresetQuad": [
    "四宠同台",
    "All Four"
  ],
  "mascotStagePresetOff": [
    "全员休息",
    "All Resting"
  ],
  "mascotStageMinisSlot": [
    "迷你小蟹角",
    "Mini Crab Corner"
  ],
  "mascotStageActiveOn": [
    "在场中",
    "On Stage"
  ],
  "mascotStageActiveOff": [
    "休息中",
    "Resting"
  ],
  "setRippleTitle": [
    "首页字符波纹",
    "Home Matrix Ripple"
  ],
  "setRippleDesc": [
    "在首页铺设字符点阵，点击空白处触发波纹扩散。",
    "Interactive character matrix ripple field on home view."
  ],
  "setConvRippleTitle": [
    "对话页字符波纹",
    "Chat Matrix Ripple"
  ],
  "setConvRippleDesc": [
    "在对话页背景铺设字符点阵波纹并调节显示强度（默认关闭，开启自定义壁纸或浏览器分屏时自动避让）。",
    "Character matrix ripple on chat background with adjustable intensity (off by default; auto-yields to custom wallpaper or split view)."
  ],
  "optConvRippleOff": [
    "关闭",
    "Off"
  ],
  "optConvRippleSubtle": [
    "微光",
    "Subtle"
  ],
  "optConvRippleMedium": [
    "标准",
    "Medium"
  ],
  "optConvRippleFull": [
    "鲜明",
    "Full"
  ],
  "grpThought": [
    "思考链转译与润色",
    "Thought Translation & Polishing"
  ],
  "setThoughtModeTitle": [
    "思考过程转译模式",
    "Thought Translation Mode"
  ],
  "setThoughtModeDesc": [
    "支持免配置机器翻译，或接入 OpenAI 兼容接口流式翻译润色。",
    "Translate English reasoning chains via zero-config Machine Translate or streaming OpenAI-compatible AI polish."
  ],
  "optThoughtOff": [
    "关闭",
    "Off"
  ],
  "optThoughtMachine": [
    "机器翻译",
    "Machine"
  ],
  "optThoughtAi": [
    "AI 翻译润色",
    "AI Polish"
  ],
  "setThoughtTriggerTitle": [
    "自动转译触发时机",
    "Translation Trigger Timing"
  ],
  "setThoughtTriggerDesc": [
    "「完结预译」在最新思考块输出结束后后台静默预热缓存；「点开按需」仅在展开思考折叠块时请求。",
    "Preload latest finished thought in background, or translate strictly on expand to save tokens."
  ],
  "optTriggerPreload": [
    "完结预译",
    "Preload"
  ],
  "optTriggerExpand": [
    "点开按需",
    "On Expand"
  ],
  "thoughtStyleLabel": [
    "润色文风预设",
    "Polishing Style"
  ],
  "optStyleTech": [
    "专业工程手稿",
    "Technical Manuscript"
  ],
  "optStyleConcise": [
    "精炼核心要点",
    "Concise Key Points"
  ],
  "optStyleCustom": [
    "自定义提示词",
    "Custom Prompt"
  ],
  "thoughtCustomPromptPh": [
    "输入自定义润色提示词（仅保存在本机配置中）…",
    "Enter custom polishing prompt (saved locally only)…"
  ],
  "thoughtProfilesLabel": [
    "OpenAI 兼容渠道预设",
    "OpenAI Endpoint Profiles"
  ],
  "thoughtAddProfileBtn": [
    "+ 新增渠道",
    "+ New Profile"
  ],
  "thoughtDelProfileBtn": [
    "删除当前",
    "Delete"
  ],
  "thoughtFieldName": [
    "渠道名称",
    "Profile Name"
  ],
  "thoughtFieldBaseUrl": [
    "接口地址 (Base URL)",
    "Base URL"
  ],
  "thoughtFieldApiKey": [
    "接口密钥 (API Key)",
    "API Key"
  ],
  "thoughtFieldModel": [
    "模型 ID (Model)",
    "Model ID"
  ],
  "thoughtFetchModelsBtn": [
    "拉取模型列表",
    "Fetch Models"
  ],
  "thoughtSaveBtn": [
    "保存渠道配置",
    "Save Config"
  ],
  "thoughtTestBtn": [
    "发送测试消息",
    "Send Test Message"
  ],
  "thoughtPrivacyHint": [
    "密钥与自定义提示词仅加密权限保存在本机配置目录，脱敏展示，不会对外上传。",
    "API keys and custom prompts are stored locally only and never uploaded."
  ],
  "workspaceAll": [
    "全部项目",
    "All Projects"
  ],
  "workspaceFilterAria": [
    "按项目筛选用量",
    "Filter usage by workspace"
  ],
  "homeScopeAll": [
    "含历史",
    "All"
  ],
  "homeScopeActive": [
    "仅当前",
    "Current"
  ],
  "homeScopeActiveCount": [
    "当前",
    "Active"
  ],
  "homeScopeArchivedCount": [
    "历史",
    "History"
  ],
  "homeLocalOnlyTag": [
    "仅本地",
    "Local only"
  ],
  "homeLocalScopeNote": [
    "仅统计本机已保存会话（不含云端）",
    "Counts saved local sessions only (excludes cloud)"
  ],
  "fiveHourLabel": [
    "5 小时窗口",
    "5-Hour Window"
  ],
  "quotaEmptyHint": [
    "暂未获取到实时配额池快照，可点击右上角刷新重试",
    "Waiting for live quota snapshot — click Refresh to retry"
  ],
  "presetBarLabel": [
    "场景预设",
    "Scene Presets"
  ],
  "presetUltra": [
    "完整光效",
    "Full Visuals"
  ],
  "presetFocus": [
    "专注编码",
    "Deep Focus"
  ],
  "presetEco": [
    "静默省电",
    "Silent Eco"
  ],
  "subTabAll": [
    "全部",
    "All"
  ],
  "subTabAppearance": [
    "外观",
    "Appearance"
  ],
  "subTabInteraction": [
    "交互",
    "Workspace"
  ],
  "subTabThought": [
    "思考转译",
    "Thought"
  ],
  "subTabModules": [
    "实用模块",
    "Modules"
  ],
  "subTabBeta": [
    "Beta 内容",
    "Beta"
  ],
  "subTabAbout": [
    "配置与关于",
    "Config & About"
  ],
  "setAccentToneTitle": [
    "强调色倾向",
    "Accent Tone"
  ],
  "setAccentToneDesc": [
    "调节按钮高亮、焦点环与图表主色的色相倾向。",
    "Adjust accent hue for active controls, focus rings, and charts."
  ],
  "optToneFollow": [
    "跟随模型",
    "Follow Model"
  ],
  "optToneCobalt": [
    "钴蓝",
    "Cobalt"
  ],
  "optToneIris": [
    "鸢尾紫",
    "Iris"
  ],
  "optToneAmber": [
    "琥珀金",
    "Amber"
  ],
  "optToneMono": [
    "极简单色",
    "Monochrome"
  ],
  "setCornerStyleTitle": [
    "界面圆角风格",
    "Corner Radius Style"
  ],
  "setCornerStyleDesc": [
    "统一调节输入框、卡片与弹出面板的几何曲率。",
    "Adjust border radius curvature across composer, cards, and popovers."
  ],
  "optCornerSharp": [
    "利落锐角",
    "Sharp"
  ],
  "optCornerBalanced": [
    "均衡标准",
    "Balanced"
  ],
  "optCornerSoft": [
    "柔和圆润",
    "Soft"
  ],
  "setScrollBottomTitle": [
    "回到底部滚落动效",
    "Scroll-to-Bottom Motion"
  ],
  "setScrollBottomDesc": [
    "点击「回到底部」按钮时采用高速惯性滑落并贴底柔刹（手拨滚轮即刻中断），或切回原生瞬移。",
    "Use high-speed inertial glide when clicking Scroll-to-Bottom (wheel interrupts instantly), or keep native instant jump."
  ],
  "optScrollBottomSmooth": [
    "高速惯性",
    "Fast Glide"
  ],
  "optScrollBottomInstant": [
    "原生瞬移",
    "Instant"
  ],
  "inlineDiffOpenSidebar": [
    "在侧栏打开",
    "Open in Sidebar"
  ],
  "inlineDiffCollapse": [
    "收起",
    "Collapse"
  ],
  "inlineDiffLoading": [
    "正在读取差异...",
    "Loading diff..."
  ],
  "inlineDiffBinary": [
    "二进制文件暂不支持行内预览，请右键此条选择「在侧栏打开」查看。",
    "Binary file cannot be previewed inline. Right-click to open in Sidebar."
  ],
  "inlineDiffNoPreview": [
    "当前步骤未携带完整行级补丁，请右键此条选择「在侧栏打开」查看完整对比。",
    "Full hunk text is not cached on this step. Right-click to open full diff in Sidebar."
  ],
  "inlineDiffSnapshotNotice": [
    "未受 Git 追踪 · 预览当前文件内容（右键可在侧栏打开完整对比）",
    "Not tracked by Git · previewing current file (right-click to open full diff in Sidebar)"
  ],
  "inlineDiffLongLinesTag": [
    "单行长改",
    "long line"
  ],
  "inlineDiffMenuExpand": [
    "展开行内对比",
    "Expand inline diff"
  ],
  "inlineDiffMenuCollapse": [
    "收起行内对比",
    "Collapse inline diff"
  ],
  "inlineDiffMenuCopyPath": [
    "复制文件路径",
    "Copy file path"
  ],
  "inlineDiffLargeExpandBtn": [
    "⋯ 大文件仅节选关键片段 · 点击在右侧栏查看完整对比",
    "⋯ Showing key hunks · Click to open full diff in Sidebar"
  ],
  "sidebarMoreLabel": [
    "更多",
    "More"
  ],
  "sidebarLessLabel": [
    "收起",
    "Less"
  ],
  "setSidebarNavFoldLabel": [
    "紧凑侧栏收纳",
    "Compact Sidebar Nav"
  ],
  "setSidebarNavFoldDesc": [
    "关闭时显示全部 3 项导航；开启后仅常驻「新建会话」，将「自动化」「自定义扩展」收进「更多」。",
    "Show all 3 nav items when off; when on, keep New Conversation pinned and fold Automations & Customizations into More."
  ],
  "optSidebarNavFoldOff": [
    "全部显示",
    "Show All"
  ],
  "optSidebarNavFoldOn": [
    "收纳折叠",
    "Fold Extra"
  ],
  "setCodeFontTitle": [
    "代码等宽字体",
    "Code Monospace Font"
  ],
  "setCodeFontDesc": [
    "设置对话代码块、行内代码与终端片段的首选等宽字体栈。",
    "Preferred monospace font family for code blocks and inline code."
  ],
  "optFontDefault": [
    "系统默认",
    "Default"
  ],
  "optFontSfmono": [
    "SF Mono / Consolas",
    "SF Mono / Consolas"
  ],
  "setCodeLigaturesTitle": [
    "代码编程连字",
    "Code Font Ligatures"
  ],
  "setCodeLigaturesDesc": [
    "在代码块中启用 =>、!==、>= 等多字符运算符连字特性。",
    "Enable programming font ligatures (=>, !==, >=) inside code blocks."
  ],
  "setAmbientIntensityTitle": [
    "环境氛围光浓度",
    "Ambient Glow Intensity"
  ],
  "setAmbientIntensityDesc": [
    "精细控制背景极光与边缘折射光晕的不透明度比例。",
    "Control opacity scale of ambient aurora and edge refraction glow."
  ],
  "optAmb0": [
    "关闭 (0%)",
    "0%"
  ],
  "optAmb35": [
    "微光 (35%)",
    "35%"
  ],
  "optAmb70": [
    "柔和 (70%)",
    "70%"
  ],
  "optAmb100": [
    "标准 (100%)",
    "100%"
  ],
  "setDarkAuraStyleLabel": [
    "深色表面材质",
    "Dark Surface Material"
  ],
  "setDarkAuraStyleDesc": [
    "选择深色模式下对话页底部极光的光谱折射风格。",
    "Choose the bottom aurora spectrum style in dark chat mode."
  ],
  "optDarkAuraPrism": [
    "极夜琉纱",
    "Polar Silk"
  ],
  "optDarkAuraNeon": [
    "幽邃光晕",
    "Abyssal Glow"
  ],
  "setDarkAuraLabel": [
    "深色极光浓度",
    "Dark Horizon Intensity"
  ],
  "setDarkAuraDesc": [
    "调节深色模式下对话页底部极光的亮度与视野范围。",
    "Tune brightness and reach of the bottom aurora in dark chat view."
  ],
  "darkAuraHintLight": [
    "当前处于浅色模式，切换至深色主题后生效",
    "Active in Dark mode — switch host theme to Dark to preview"
  ],
  "optDarkAuraSubtle": [
    "静谧",
    "Subtle"
  ],
  "optDarkAuraBalanced": [
    "均衡",
    "Balanced"
  ],
  "optDarkAuraVivid": [
    "绚丽",
    "Vivid"
  ],
  "setThoughtViewTitle": [
    "译文排版视图",
    "Translated Thought View"
  ],
  "setThoughtViewDesc": [
    "在「沉浸纯译文」与「中英段落上下双语对照」之间切换。",
    "Switch between clean immersive translation and stacked bilingual view."
  ],
  "optThoughtImmersive": [
    "沉浸纯译文",
    "Immersive"
  ],
  "optThoughtBilingual": [
    "双语上下对照",
    "Bilingual"
  ],
  "cfgToolbarTitle": [
    "配置备份与重置",
    "Configuration Backup & Reset"
  ],
  "cfgToolbarHint": [
    "导出 JSON 时会自动剥离所有 API Key 私密凭据，可安全分享或跨机迁移。",
    "Exported JSON strips all API keys automatically for safe backup and sharing."
  ],
  "cfgExportBtn": [
    "导出配置 JSON",
    "Export JSON"
  ],
  "cfgImportBtn": [
    "导入恢复",
    "Import JSON"
  ],
  "cfgResetBtn": [
    "恢复默认",
    "Reset Defaults"
  ],
  "cfgExportOk": [
    "已导出脱敏配置（不含 API Key）",
    "Exported sanitized config (API keys stripped)"
  ],
  "cfgImportOk": [
    "已校验并恢复配置项",
    "Validated and restored settings"
  ],
  "cfgImportErr": [
    "配置 JSON 格式无效或无合法字段",
    "Invalid JSON or no recognized setting keys"
  ],
  "cfgResetOk": [
    "已恢复全部默认配置",
    "Restored all default settings"
  ],
  "thoughtClearCacheBtn": [
    "清空缓存",
    "Clear Cache"
  ],
  "thoughtViewLabel": [
    "译文排版视图",
    "Reading View"
  ],
  "omniOpenBuiltin": [
    "在右侧面板打开",
    "Open in Side Pane"
  ],
  "omniOpenPreview": [
    "在右侧检视台预览",
    "Preview in Workbench"
  ],
  "omniOpenExternal": [
    "使用系统默认程序打开",
    "Open in Default App"
  ],
  "omniOpenBrowser": [
    "在系统浏览器中打开",
    "Open in System Browser"
  ],
  "omniRevealFolder": [
    "在文件夹中显示",
    "Reveal in Folder"
  ],
  "omniInsertMention": [
    "作为 @引用 填入输入框",
    "Insert as @Mention"
  ],
  "omniCopyLink": [
    "复制链接地址",
    "Copy Link URL"
  ],
  "omniCopyAbsPath": [
    "复制绝对路径",
    "Copy Absolute Path"
  ],
  "omniCopyRelPath": [
    "复制相对路径",
    "Copy Relative Path"
  ],
  "omniCopyText": [
    "复制文本",
    "Copy Text"
  ],
  "omniZoomDiagram": [
    "放大查看图表",
    "Zoom Diagram"
  ],
  "omniViewWorkbench": [
    "检视台视图",
    "Workbench View"
  ],
  "omniViewRaw": [
    "原始视图",
    "Raw View"
  ],
  "omniReload": [
    "刷新",
    "Reload"
  ],
  "omniBack": [
    "后退",
    "Back"
  ],
  "omniForward": [
    "前进",
    "Forward"
  ]
};
  const RUNTIME_UI_KEYS = Object.freeze([
  "studioPlaceholder",
  "optObsidian",
  "optWarm",
  "optHost",
  "optLightCrystal",
  "optLightAlabaster",
  "optMotionOff",
  "optMotionSubtle",
  "optMotionStandard",
  "optMotionUltra",
  "tabOverview",
  "tabModels",
  "tabQuotas",
  "kpiSessions",
  "kpiCalls",
  "kpiTokens",
  "kpiBillableTokens",
  "kpiDays",
  "kpiCacheHit",
  "kpiFavModel",
  "cacheRead",
  "cacheShort",
  "noModelUsage",
  "sessionsUnit",
  "subagentsUnit",
  "swarmBadge",
  "tokensInShort",
  "tokensOutShort",
  "quotaJustNow",
  "tokenUnit",
  "showLess",
  "thinkingEllipsis",
  "quotaPoolsTitle",
  "quotaLoading",
  "quotaEmptyHint",
  "weeklyLabel",
  "fiveHourLabel",
  "refreshBtnTitle",
  "workspaceAll",
  "workspaceFilterAria",
  "homeScopeAll",
  "homeScopeActive",
  "homeScopeActiveCount",
  "homeScopeArchivedCount",
  "homeLocalOnlyTag",
  "homeLocalScopeNote",
  "sidebarMoreLabel",
  "sidebarLessLabel",
  "effortTitle",
  "omniOpenBuiltin",
  "omniOpenPreview",
  "omniOpenExternal",
  "omniOpenBrowser",
  "omniRevealFolder",
  "omniInsertMention",
  "omniCopyLink",
  "omniCopyAbsPath",
  "omniCopyRelPath",
  "omniCopyText",
  "omniZoomDiagram",
  "omniViewWorkbench",
  "omniViewRaw",
  "omniReload",
  "omniBack",
  "omniForward",
  "inlineDiffOpenSidebar",
  "inlineDiffCollapse",
  "inlineDiffLoading",
  "inlineDiffBinary",
  "inlineDiffNoPreview",
  "inlineDiffSnapshotNotice",
  "inlineDiffLongLinesTag",
  "inlineDiffMenuExpand",
  "inlineDiffMenuCollapse",
  "inlineDiffMenuCopyPath",
  "inlineDiffLargeExpandBtn",
  "optThoughtImmersive",
  "optThoughtBilingual"
]);
  function getUiStrings(lang) {
    const norm = resolveLangId(lang);
    const out = {};
    for (const key in UI_TABLE) out[key] = pick(norm, UI_TABLE[key]);
    out.optViewImmersive = out.optThoughtImmersive;
    out.optViewBilingual = out.optThoughtBilingual;
    out.swarmSplitSub = (m, s) => (norm === 'zh-CN' ? `主会话 ${m}% · 子代理 ${s}%` : `Main ${m}% · Swarm ${s}%`);
    out.showMoreN = (n) => (norm === 'zh-CN' ? `再显示 ${n} 个` : `Show ${n} more`);
    return out;
  }
  function getRuntimeUiSlice(lang) {
    const norm = resolveLangId(lang);
    const strings = {};
    for (let i = 0; i < RUNTIME_UI_KEYS.length; i++) {
      const k = RUNTIME_UI_KEYS[i];
      if (Object.prototype.hasOwnProperty.call(UI_TABLE, k)) strings[k] = pick(norm, UI_TABLE[k]);
    }
    return { lang: norm, strings };
  }
  const DICT_ROWS = [];
  function resolveLocaleBundle(lang) {
    if (resolveLangId(lang) !== 'zh-CN') return null;
    return { lang: 'zh-CN', cjkLatinSpacing: true, units: null, dict: Object.create(null), rules: [], timeRules: [], sentences: [] };
  }
  return { LANG_IDS, LANG_INDEX, UI_TABLE, RUNTIME_UI_KEYS, getUiStrings, getRuntimeUiSlice, DICT_ROWS, resolveLocaleBundle, __isFullLocales: true };
});
