// 扩展词典（仅保留简体中文与英文：zh-CN / en）
(function (root, factory) {
  const api = factory();
  if (root) root.__agPrismI18nExtBeta4 = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismI18nExtBeta4 = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';
  const LOCALES = Object.freeze(['zh-CN', 'en']);
  const LOCALE_INDEX = Object.freeze({ 'zh-CN': 0, en: 1 });
  const TABLE = Object.freeze({
  "setPerformanceModeTitle": [
    "性能模式",
    "Performance Mode"
  ],
  "setPerformanceModeDesc": [
    "无损调节运行期帧率上限、渲染分辨率与瞬态模糊，不改写您的动效、波纹或宠物设置，随时切回原样恢复。",
    "Losslessly caps runtime FPS, render DPR, and heavy blur without altering your motion, ripple, or mascot settings; switch back anytime to restore."
  ],
  "optPerfPerformance": [
    "极速省电",
    "Performance"
  ],
  "optPerfBalanced": [
    "均衡",
    "Balanced"
  ],
  "optPerfQuality": [
    "全效",
    "Quality"
  ],
  "setIgnoreReducedMotionTitle": [
    "忽略系统减弱动效",
    "Ignore System Reduced Motion"
  ],
  "setIgnoreReducedMotionDesc": [
    "关闭 Windows/macOS 系统动画时，仍允许 Prism 按所选动效档位播放；「动效关闭」仍完全禁用全部动效。",
    "Allow Prism animations to play at the selected Motion Level even when OS animations are disabled. Motion Level \"Off\" always disables all animations."
  ],
  "setChatFontTitle": [
    "会话正文字体",
    "Chat Body Font"
  ],
  "setChatFontDesc": [
    "自定义会话消息正文与输入框字体，不干扰代码等宽字体与界面图标，缺失字形自动回退系统字体。",
    "Customize chat message body and input font without affecting monospace code blocks or UI icons. Missing glyphs fall back automatically."
  ],
  "optChatFontDefault": [
    "宿主默认",
    "Host Default"
  ],
  "optChatFontSystemSans": [
    "系统无衬线",
    "System Sans"
  ],
  "optChatFontNotoSans": [
    "思源黑体 (Noto Sans)",
    "Noto Sans"
  ],
  "optChatFontInter": [
    "Inter",
    "Inter"
  ],
  "optChatFontHarmony": [
    "鸿蒙黑体 (HarmonyOS Sans)",
    "HarmonyOS Sans"
  ],
  "optFontCustom": [
    "自定义",
    "Custom"
  ],
  "chatFontCustomPlaceholder": [
    "输入字体名称，多个以逗号分隔（如 LXGW WenKai, PingFang SC）",
    "Font family names, comma-separated (e.g. Inter, Segoe UI)"
  ],
  "codeFontCustomPlaceholder": [
    "输入等宽字体名，逗号分隔（如 Maple Mono, Fira Code）",
    "Monospace font families, comma-separated (e.g. Maple Mono, Fira Code)"
  ],
  "btnLoadLocalFonts": [
    "读取本机字体",
    "Load Local Fonts"
  ],
  "btnResetFontDefault": [
    "恢复默认",
    "Reset Default"
  ],
  "fontLocalLoading": [
    "正在读取本机字体…",
    "Loading local fonts..."
  ],
  "fontLocalLoaded": [
    "已加载 {n} 个本机字体，可在输入框下拉选择",
    "Loaded {n} local fonts for autocomplete"
  ],
  "fontLocalUnsupported": [
    "当前宿主不支持读取本机字体，请直接手动输入字体名称",
    "Local font enumeration is unavailable here; type font names manually"
  ],
  "fontLocalDenied": [
    "未授权访问本机字体，已回退为手动输入",
    "Font permission was declined; you can still enter font names manually"
  ],
  "fontSanitizedNotice": [
    "已自动过滤不安全字符，仅保留有效字体名",
    "Unsafe characters were stripped; only valid font family names are applied"
  ],
  "setTelemetryQuotaModeTitle": [
    "底栏配额显示",
    "Footer Quota Display"
  ],
  "setTelemetryQuotaModeDesc": [
    "控制输入框底部栏配额槽位：紧凑单槽仅显示更吃紧的窗口（5h 或周），悬停或点击即可查看全部详情；双槽模式在宽度充裕时同时显示 5h 与周。",
    "Controls quota slots in the composer footer: Compact shows only the tighter window (5h or Weekly) with full details on hover/click; Both shows 5h and Weekly side by side when space allows."
  ],
  "optQuotaCompact": [
    "紧凑单槽",
    "Compact"
  ],
  "optQuotaBoth": [
    "5h + 周双槽",
    "Both (5h + Wk)"
  ],
  "setHomeGlowTitle": [
    "首页底部光晕",
    "Home Horizon Glow"
  ],
  "setHomeGlowDesc": [
    "首页底部的柔和棱镜地平线光晕，可独立于字符点阵波纹单独开启。",
    "Soft prismatic horizon glow at the bottom of the home screen; works independently from the character matrix ripple."
  ],
  "setProjectPartitionsLabel": [
    "项目分区",
    "Project Partitions"
  ],
  "setProjectPartitionsDesc": [
    "在项目菜单中支持归类到自定义分区，并在侧边栏与 Projects 同级展开三级目录。",
    "Group projects into custom sidebar partitions alongside Projects with 3-level drill-down."
  ],
  "setPeriodicPickerDesc": [
    "长按底部模型选择器开启标准元素周期表（默认），可选高占用 3D 机械键盘；短按仍开原生列表。",
    "Long-press the bottom model selector for the standard periodic table (default), or optional high-load 3D mechanical keyboard; short-click opens the native list."
  ],
  "optPeriodicOff": [
    "关闭",
    "Off"
  ],
  "optPeriodicStandard": [
    "标准（默认）",
    "Standard (Default)"
  ],
  "optPeriodic3d": [
    "3D 键盘（高占用）",
    "3D Keyboard (High Load)"
  ]
});
  function normalizeLocale(lang) {
    const raw = typeof lang === 'string' ? lang.trim().toLowerCase().replace(/_/g, '-') : '';
    if (raw === 'zh' || raw.startsWith('zh-') || raw === 'yue' || raw.startsWith('yue-')) return 'zh-CN';
    return 'en';
  }
  function getStrings(lang) {
    const idx = LOCALE_INDEX[normalizeLocale(lang)] ?? 1;
    const out = {};
    for (const key of Object.keys(TABLE)) out[key] = TABLE[key][idx];
    return out;
  }
  function mergeIntoUiStrings(baseUi, lang) {
    return Object.assign({}, baseUi || {}, getStrings(lang));
  }
  return { LOCALES, TABLE, normalizeLocale, getStrings, mergeIntoUiStrings };
});
