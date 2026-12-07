(function () {
  'use strict';

  var pages = window.DSH_PAGES = window.DSH_PAGES || {};
  var preferencePrefix = 'dsh-replica.setting.';
  function esc(value) { return window.DSH.esc(String(value)); }
  function icon(name, size) { return window.DSH.icon(name, size || 16); }
  function preference(key, fallback) {
    return typeof window.DSH.read === 'function' ? window.DSH.read(preferencePrefix + key, fallback) : fallback;
  }
  function button(label, action, attrs, type) {
    return '<button type="button" class="st-button ' + (type || '') + '" data-action="' + action + '" ' + (attrs || '') + '>' + label + '</button>';
  }
  function switchControl(key, label, checked) {
    checked = preference(key, String(!!checked)) === 'true';
    return '<button type="button" role="switch" class="st-switch" aria-label="' + esc(label) + '" aria-checked="' + !!checked + '" data-action="toggle" data-key="' + key + '"><span></span></button>';
  }
  function selectControl(key, label, options) {
    var current = preference(key, options[0][0]);
    return '<span class="st-select-wrap"><select class="st-select" data-setting="' + key + '" aria-label="' + esc(label) + '">' + options.map(function (option) {
      return '<option value="' + esc(option[0]) + '"' + (current === option[0] ? ' selected' : '') + '>' + esc(option[1]) + '</option>';
    }).join('') + '</select>' + icon('chevron-down-outline', 12) + '</span>';
  }
  function row(title, description, control, extra) {
    return '<div class="st-row ' + (extra || '') + '"><div class="st-row-copy"><div class="st-row-title">' + title + '</div>' + (description ? '<p class="st-row-description">' + description + '</p>' : '') + '</div>' + control + '</div>';
  }
  function fontStepper(role, value, label) {
    value = preference('font-size-' + role, value);
    return '<div class="st-font-control"><div class="st-stepper"><output data-font-value="' + role + '">' + value + '</output><span class="st-stepper-arrows"><button type="button" aria-label="增大' + label + '" data-action="font-size" data-role="' + role + '" data-step="1">' + icon('chevron-up-outline', 10) + '</button><button type="button" aria-label="减小' + label + '" data-action="font-size" data-role="' + role + '" data-step="-1">' + icon('chevron-down-outline', 10) + '</button></span></div><span class="st-unit">px</span></div>';
  }
  function savedProviders() {
    var saved = preference('providers', '');
    if (!saved) return [{ id: 'openai', name: 'OpenAI', baseUrl: '', protocol: 'openai', modelId: '', saved: false }];
    try {
      var providers = JSON.parse(saved);
      return Array.isArray(providers) ? providers.filter(function (provider) {
        return provider && typeof provider.id === 'string' && /^[a-z0-9-]+$/.test(provider.id) && typeof provider.name === 'string';
      }).map(function (provider) {
        return { id: provider.id, name: provider.name, baseUrl: String(provider.baseUrl || ''), protocol: String(provider.protocol || 'openai'), modelId: String(provider.modelId || ''), saved: !!provider.saved };
      }) : [];
    } catch (invalidProviders) { return []; }
  }
  function storeProviders(providers) { persist('providers', JSON.stringify(providers)); }
  function providerCard(provider) {
    return '<article class="st-provider-card" data-provider-row="' + esc(provider.id) + '"><div class="st-provider-head"><span class="st-provider-identity"><span class="st-provider-name">' + esc(provider.name) + '</span><span class="st-small-tag">预览</span><span class="st-credential-dot' + (provider.saved ? ' is-preview' : '') + '" title="尚未连接模型服务"></span></span><div class="st-provider-actions">' + button('编辑', 'model-edit', 'data-provider="' + esc(provider.id) + '"', 'st-button-compact') + button('删除', 'model-remove', 'data-provider="' + esc(provider.id) + '"', 'st-button-compact st-button-danger') + '</div></div>' + (provider.saved ? '<div class="st-provider-meta">本地预览已保存</div>' : '') + providerEditor(provider.name, provider.id, true, provider.baseUrl) + '</article>';
  }

  var navigation = [
    ['account', 'user-outline', '账号与席位'],
    ['general', 'settings-outline', '通用设置（五个零）'],
    ['memory-ops', 'gauge-outline', '记忆引擎诊断（管理员）'],
    ['models', 'data-outline', '模型路由（管理员）'],
    ['plugins', 'personalization-outline', '内置插件（专家）'],
    ['presets', 'agent-preset-outline', '运行模式预设（专家）']
  ];

  var tabTitles = {
    account: '账号与席位',
    general: '通用设置',
    'memory-ops': '记忆引擎诊断',
    models: '模型路由',
    plugins: '内置插件',
    presets: '运行模式预设'
  };

  function normalizeTab(raw) {
    var map = {
      account: 'account',
      'settings-account': 'account',
      general: 'general',
      settings: 'general',
      'memory-ops': 'memory-ops',
      'settings-memory-ops': 'memory-ops',
      models: 'models',
      'settings-models': 'models',
      plugins: 'plugins',
      'settings-plugins': 'plugins',
      presets: 'presets',
      'settings-presets': 'presets'
    };
    return map[String(raw || '').trim()] || 'general';
  }

  function currentTabFromUrl() {
    try {
      return normalizeTab(new URLSearchParams(window.location.search).get('tab'));
    } catch (ignoreUrl) {
      return 'general';
    }
  }

  function tabHref(tabKey) {
    return tabKey === 'general' ? 'settings.html' : ('settings.html?tab=' + encodeURIComponent(tabKey));
  }

  function renderTabContent(tabKey) {
    switch (tabKey) {
      case 'account': return account();
      case 'memory-ops': return memoryOpsDiagnostics();
      case 'models': return models();
      case 'plugins': return plugins();
      case 'presets': return presetsSection();
      default: return general();
    }
  }

  function memoryOpsDiagnostics() {
    return '<section class="st-section" aria-label="记忆引擎诊断（管理员）">' +
      '<h2 class="st-section-title st-section-title-large">记忆引擎诊断（管理员与算法运维）</h2>' +
      '<p class="st-section-intro">面向平台管理员排查多级记忆同步队列、向量检索召回阈值及记忆条目与企业资料库的引用命中率（默认对普通业务人员隐藏，保障“五个零”极简体验）。</p>' +
      '<div class="v3-pack-four-layers" style="margin-bottom:14px">' +
        '<div class="v3-layer-box"><strong>原始记录归档同步队列</strong><div style="font-size:20px;font-weight:700;color:var(--v3-emerald)">0 积压 · 正常</div><small style="color:var(--v3-muted)">企微会话存档 / 拾音工牌 / 本地网关入库延迟 180ms</small></div>' +
        '<div class="v3-layer-box"><strong>知识库关联引用命中率</strong><div style="font-size:20px;font-weight:700;color:var(--v3-blue)">94.8%</div><small style="color:var(--v3-muted)">商城两段式权限敏感原文外露拦截率：100%（0 泄漏）</small></div>' +
      '</div>' +
      row('向量召回相似度阈值', '调整记忆条目语义召回下限（默认 0.78，过高可能漏召回，过低易引入无关背景）', selectControl('vector-threshold', '向量召回阈值', [['0.78', '0.78（推荐平衡）'], ['0.85', '0.85（严格精准）'], ['0.70', '0.70（广谱召回）']])) +
      row('两段式权限强制复检门禁', '当知识库标记为「仅限内部推理」时，输出前强制运行字面脱敏校验', switchControl('two-stage-guard', '两段式权限强制复检门禁', true)) +
      row('企业记忆与接入数据源', '直接前往统一资料与记忆工作台查看企业记忆全景图谱、待核对条目及渠道接入授权', '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="st-button st-button-primary" href="knowledge.html?tab=memory">打开企业记忆 →</a><a class="st-button" href="knowledge.html?tab=connectors">消息与录音接入</a></div>') +
    '</section>';
  }

  function shell(activeTab) {
    var active = normalizeTab(activeTab || currentTabFromUrl());
    return '<div class="dsh-settings" data-settings-page="' + active + '">' +
      '<a href="index.html" class="st-mask" aria-label="关闭设置" data-action="close-settings"></a>' +
      '<section class="st-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">' +
        '<div class="st-nav-title" id="settings-title">设置</div>' +
        '<nav class="st-nav" aria-label="设置分类"><div class="st-nav-list">' + navigation.map(function (item) {
          return '<a href="' + tabHref(item[0]) + '" data-action="settings-tab" data-tab="' + item[0] + '" class="st-nav-cell' + (item[0] === active ? ' is-active' : '') + '"' + (item[0] === active ? ' aria-current="page"' : '') + '>' + icon(item[1], 16) + '<span>' + item[2] + '</span></a>';
        }).join('') + '</div></nav>' +
        '<div class="st-header"><a href="index.html" class="st-close" aria-label="关闭设置" title="关闭" data-action="close-settings">' + icon('close-outline', 14) + '</a></div>' +
        '<div class="st-options">' + renderTabContent(active) + '</div>' +
      '</section>' + shortcutsDialog() + presetDialog() + loginDialog() +
    '</div>';
  }

  function general() {
    var themePreference = preference('theme', 'light');
    return '<section class="st-general" aria-label="通用设置">' +
      row('权限', '选择新会话的默认权限模式', selectControl('permission', '默认权限模式', [['workspaceWrite', '工作区内修改'], ['readOnly', '仅可查看'], ['fullAccess', '完全权限']])) +
      row('语言', '', selectControl('language', '语言', [['zh', '简体中文'], ['en', 'English'], ['ja', '日本語'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['ru', 'Русский'], ['pt', 'Português']])) +
      '<div class="st-appearance"><div class="st-row-title">外观</div><div class="st-theme-cubes">' + [
        ['light', 'light-outline', '浅色'], ['dark', 'dark-outline', '深色'], ['system', 'followsystem-outline', '跟随系统']
      ].map(function (theme) {
        return '<button type="button" class="st-theme-cube' + (theme[0] === themePreference ? ' is-selected' : '') + '" data-action="theme" data-value="' + theme[0] + '" aria-pressed="' + (theme[0] === themePreference) + '">' + icon(theme[1], 22) + '<span>' + theme[2] + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="st-font-group">' + row('字号大小', '仅影响会话内容的字号', '<div class="st-font-actions">' + fontStepper('text', 14, '字号') + '<button class="st-expander" type="button" aria-label="更多字体设置" aria-expanded="false" data-action="settings-disclosure" data-target="font-settings">' + icon('chevron-down-outline', 14) + '</button></div>') +
        '<div class="st-font-details" id="font-settings" hidden>' +
          row('正文字体', '用于界面与会话正文。多个字体用逗号分隔，留空使用默认字体', '<input class="st-input st-font-input" data-setting="font-text" aria-label="正文字体" placeholder="默认">', 'st-row-stack') +
          row('代码字体', '用于代码块、行内代码与工具输出', '<input class="st-input st-font-input" data-setting="font-code" aria-label="代码字体" placeholder="默认">', 'st-row-stack') +
          row('代码字号', '用于代码块、行内代码与工具输出', fontStepper('code', 11, '代码字号')) +
          row('终端字体', '用于侧栏终端', '<input class="st-input st-font-input" data-setting="font-terminal" aria-label="终端字体" placeholder="默认">', 'st-row-stack') +
          row('终端字号', '用于侧栏终端', fontStepper('terminal', 13, '终端字号')) +
        '</div>' +
      '</div>' +
      row('工作步骤展示', '选择希望看到多少工具调用细节', selectControl('transcript', '工作步骤展示', [['detailed', '详细'], ['compact', '简洁'], ['standard', '标准'], ['verbose', '完全展开']])) +
      row('工作步骤收起时机', '选择何时自动收起工作步骤', selectControl('collapse-timing', '工作步骤收起时机', [['completion', '回答结束后'], ['next-input', '下次有新消息时']])) +
      '<div data-folded-replies' + (preference('transcript', 'detailed') === 'verbose' ? ' hidden' : '') + '>' + row('收起后显示的回复', '工作步骤收起后，保留哪些助手回复', selectControl('folded-replies', '收起后显示的回复', [['all', '全部回复'], ['final', '仅最终回答']])) + '</div>' +
      row('显示代码工作视图', '开启后，显示轨迹、本轮代码差异，可选择完整的 Agent 预设切换', switchControl('coding-view', '显示代码工作视图', false)) +
      row('快捷键', '查看和编辑当前可用的快捷键和输入操作', button('编辑快捷键', 'settings-shortcuts', '', 'st-button-fill')) +
      row('网页链接默认打开方式', '对话中网页链接的打开位置', selectControl('link-opening', '网页链接默认打开方式', [['sidebar', '应用内侧边栏'], ['new-tab', '默认浏览器']])) +
      row('繁忙时的发送行为', '智能体运行时 Enter 键和发送按钮的行为；Cmd/Ctrl+Enter 使用另一行为', selectControl('busy-enter', '繁忙时的发送行为', [['queue', '排队发送'], ['steer', '插话发送']])) +
      row('性能与用量', '选择性能与用量信息展示的详细程度', selectControl('performance', '性能与用量', [['detailed', '详细'], ['compact', '简洁']])) +
      row('在使用官方模型 API 时上传 Session Log', '帮助改进 DeepSeek 模型与产品', switchControl('session-log', '上传 Session Log', false)) +
      '<div class="st-version">当前版本：0.2.2-rc.2</div>' +
    '</section>';
  }

  function providerEditor(provider, id, custom, baseUrl) {
    return '<div class="st-provider-editor" data-provider-editor="' + esc(id) + '"' + (custom ? ' hidden' : '') + '>' +
      '<div class="st-editor-title">' + esc(provider) + '<span class="st-editor-route">' + esc(id) + '</span></div>' +
      '<label class="st-field"><span class="st-field-label">API 密钥 <span class="st-info" title="此演示页面不会连接模型服务或提交密钥">' + icon('info-outline', 13) + '</span></span><span class="st-password"><input type="password" class="st-input" name="api-key" autocomplete="off" placeholder="输入 API 密钥" aria-label="' + esc(provider) + ' API 密钥"><button type="button" class="st-icon-button" data-action="model-key-visibility" aria-label="显示密钥">' + icon('eye-outline', 16) + '</button></span></label>' +
      '<details class="st-customized"><summary>' + icon('chevron-right-outline', 12) + '自定义设置</summary><div class="st-customized-body">' +
        '<label class="st-field"><span class="st-field-label">API 地址</span><input class="st-input" name="base-url" aria-label="' + esc(provider) + ' API 地址" value="' + esc(baseUrl || '') + '" placeholder="' + (id === 'deepseek' ? 'https://api.deepseek.com/anthropic' : 'https://api.openai.com/v1') + '"></label>' +
        '<label class="st-field"><span class="st-field-label">重试策略</span>' + selectControl('retry-' + id, '重试策略', [['normal', '仅临时错误'], ['always', '所有错误']]) + '</label>' +
      '</div></details>' +
      '<div class="st-editor-footer">' + button('取消', 'model-cancel', 'data-provider="' + esc(id) + '"') + button('保存', 'model-save', 'data-provider="' + esc(id) + '"', 'st-button-primary') + '</div>' +
    '</div>';
  }

  function models() {
    return '<section class="st-section st-models"><h2 class="st-section-title">模型</h2><p class="st-section-intro">填入各提供商的 API 密钥即可使用其模型。</p>' +
      '<p class="st-demo-note">界面演示，尚未连接模型服务</p>' +
      '<div class="st-provider-list">' +
        '<article class="st-provider-card" data-provider-row="deepseek"><div class="st-provider-head"><span class="st-provider-identity"><span class="st-provider-name">DeepSeek</span><span class="st-credential-dot" title="API 密钥未配置"></span></span><span class="st-provider-meta">未配置</span></div>' + providerEditor('DeepSeek', 'deepseek', false, preference('deepseek-base-url', '')) + '</article>' +
        savedProviders().map(providerCard).join('') +
      '</div>' +
      '<button type="button" class="st-add-provider" data-action="model-add">' + icon('plus-outline', 14) + '添加模型提供商</button>' +
      '<form class="st-add-card" id="model-add-card" hidden autocomplete="off" onsubmit="return false">' +
        '<div class="st-add-modes" role="tablist" aria-label="添加方式"><button type="button" role="tab" aria-selected="true" data-action="model-add-mode" data-value="catalog">第三方模型提供商</button><button type="button" role="tab" aria-selected="false" data-action="model-add-mode" data-value="custom">自定义模型 API</button></div>' +
        '<p class="st-form-hint" data-model-catalog>从内置目录中选择 OpenAI、Anthropic、Kimi 等提供商，填入其 API 密钥即可使用。</p>' +
        '<p class="st-form-hint" data-model-custom hidden>连接中转站、自部署服务或其他兼容 OpenAI / Anthropic / Gemini 协议的接口，需填写 API 地址、协议和模型。</p>' +
        '<label class="st-field" data-model-catalog><span class="st-field-label">提供商</span>' + selectControl('new-provider', '提供商', [['anthropic', 'Anthropic'], ['openai', 'OpenAI'], ['kimi', 'Kimi'], ['gemini', 'Google Gemini'], ['qwen', '通义千问'], ['minimax', 'MiniMax']]) + '</label>' +
        '<label class="st-field" data-model-custom hidden><span class="st-field-label">提供商名称</span><input class="st-input" name="provider-name" aria-label="提供商名称" maxlength="60" placeholder="例如：我的模型服务"></label>' +
        '<label class="st-field" data-model-custom hidden><span class="st-field-label">API 地址</span><input class="st-input" type="url" name="api-url" aria-label="API 地址" placeholder="https://api.example.com/v1"></label>' +
        '<label class="st-field" data-model-custom hidden><span class="st-field-label">API 协议</span>' + selectControl('new-protocol', 'API 协议', [['openai', 'OpenAI'], ['anthropic', 'Anthropic Messages'], ['gemini', 'Google Gemini']]) + '</label>' +
        '<label class="st-field"><span class="st-field-label">API 密钥</span><input class="st-input" type="password" name="new-api-key" autocomplete="off" placeholder="输入 API 密钥"></label>' +
        '<label class="st-field" data-model-custom hidden><span class="st-field-label">模型 ID</span><input class="st-input" name="model-id" aria-label="模型 ID" placeholder="例如：my-model"></label>' +
        '<div class="st-editor-footer">' + button('取消', 'model-add-cancel') + button('保存', 'model-add-save', '', 'st-button-primary') + '</div>' +
      '</form>' +
      '<a href="settings.html?tab=account" class="st-model-account" data-action="settings-tab" data-tab="account">' + icon('user-outline', 15) + '<span>使用 Super Bear 账号</span>' + icon('chevron-right-outline', 13) + '</a>' +
    '</section>';
  }

  var inventory = [
    ['智能体运行循环', '协调模型请求、工具调用和后续步骤，推进智能体任务。', 'agent-loop', 'session', 'agent-preset-outline'],
    ['Bash 命令工具', '让 AI 执行 Bash 命令，并按配置管理后台运行和权限申请。', 'tool-bash', 'session', 'code-outline'],
    ['技能引用与展示', '在会话中提供技能引用和技能调用展示。', 'client-ui-skill', 'session', 'skill-outline'],
    ['聊天内容展示', '渲染聊天消息、工具内容和相关详情。', 'client-ui-chat', 'global', 'new-chat-outline'],
    ['会话侧栏', '展示会话列表，提供搜索、分组和状态提示。', 'client-ui-sidebar', 'global', 'panel-left-outline'],
    ['工作区选择界面', '在侧栏和新会话页面中选择工作区。', 'client-ui-workspace', 'global', 'folder-open-outline'],
    ['界面主题', '提供浅色、深色和跟随系统的主题设置。', 'client-ui-theme', 'global', 'light-outline'],
    ['模型设置界面', '管理模型服务及其接入配置，并提供相关引导。', 'client-ui-settings-models', 'global', 'data-outline'],
    ['会话界面框架', '组织对话内容、输入框、消息队列和视图导航。', 'client-ui-conversation', 'global', 'layers-outline']
  ];
  function inventoryCard(plugin) {
    return '<details class="st-inventory-card" data-search-item="' + esc(plugin[0] + ' ' + plugin[1] + ' ' + plugin[2]) + '"><summary><span class="st-inventory-title">' + esc(plugin[0]) + '</span><span class="st-tag st-tag-quiet">内置</span>' + icon('chevron-down-outline', 12) + '<span class="st-inventory-description">' + esc(plugin[1]) + '</span><code>' + esc(plugin[2]) + '</code></summary><dl><div><dt>完整名称</dt><dd>@deepseek-ai/dsh-' + esc(plugin[2]) + '</dd></div><div><dt>运行状态</dt><dd><span class="st-state-dot"></span>未运行</dd></div><div><dt>当前版本</dt><dd>0.2.2-rc.2</dd></div></dl></details>';
  }
  function plugins() {
    return '<section class="st-section st-inventory"><h2 class="st-section-title st-section-title-large">内置插件</h2><p class="st-section-intro">查看内置部署的插件列表</p>' +
      '<label class="st-search">' + icon('search-outline', 16) + '<input type="search" placeholder="搜索插件" aria-label="搜索插件" data-search="plugin-inventory"></label>' +
      '<p class="st-demo-note">已安装的插件与协作能力</p>' +
      '<div class="st-inventory-group"><div class="st-group-head"><div><h3>会话插件</h3><p>由 Agent 预设按会话组成</p></div>' + selectControl('inventory-preset', '选择要查看的 Agent 预设', [['standard', '标准模式（默认）'], ['ptc', 'PTC 模式'], ['minimal', '极简模式'], ['cordis', '创造模式']]) + '</div><div class="st-inventory-grid">' + inventory.filter(function (plugin) { return plugin[3] === 'session'; }).map(inventoryCard).join('') + '</div></div>' +
      '<div class="st-inventory-group"><div class="st-group-head"><div><h3>全局插件</h3><p>系统与所有会话共用</p></div></div><div class="st-inventory-grid">' + inventory.filter(function (plugin) { return plugin[3] === 'global'; }).map(inventoryCard).join('') + '</div></div>' +
      '<p class="st-search-empty" hidden>没有匹配的插件。</p>' +
    '</section>';
  }

  var presets = [
    ['standard', '标准模式', '处理代码、文件和资料，适合大多数任务。Agent 会按需使用检索、编辑和终端等工具。'],
    ['ptc', 'PTC 模式', '包含标准模式的所有能力，更适合批量调用工具，并对结果进行筛选、整理、去重、统计或汇总的任务。'],
    ['minimal', '极简模式', 'Agent 使用终端和图片读取工具，并支持上下文压缩，适合测试和对比其基础表现。'],
    ['cordis', '创造模式', '用对话定制 Super Bear：让 Agent 编写插件，添加新功能或界面；也能组合工具和提示词，创建自己的模式。']
  ];
  function presetsSection() {
    var coding = preference('coding-view', 'false') === 'true';
    return '<section class="st-section st-presets"><h2 class="st-section-title st-section-title-large">Agent 预设</h2><p class="st-section-intro">选择 Agent 的工具和工作方式。日常任务用「标准模式」，扩展 Super Bear 的能力用「创造模式」。</p><section class="st-preset-group"><h3 class="st-group-title">内置</h3><div class="st-preset-grid">' + presets.filter(function (preset) { return coding || preset[0] === 'standard' || preset[0] === 'cordis'; }).map(function (preset) {
      var selected = preset[0] === preference('preset', 'standard');
      return '<article class="st-preset-card' + (selected ? ' is-selected' : '') + '" data-preset="' + preset[0] + '"><button type="button" class="st-preset-main" data-action="preset-select" data-value="' + preset[0] + '" aria-pressed="' + selected + '" title="' + (selected ? '新任务默认' : '设为新任务默认') + '"><span class="st-preset-head"><span class="st-preset-name">' + preset[1] + '</span><span class="st-tag ' + (selected ? 'st-tag-solid' : 'st-tag-outline') + '" data-preset-badge>' + (selected ? '新任务默认' : '内置') + '</span><code>' + preset[0] + '</code></span><span class="st-preset-description">' + preset[2] + '</span></button><div class="st-preset-foot"><span><button type="button" data-action="preset-guide" data-value="' + preset[0] + '">模式说明</button><button type="button" data-action="preset-usage" data-value="' + preset[0] + '">如何使用</button></span><button type="button" class="st-preset-view" data-action="preset-view" data-value="' + preset[0] + '" aria-label="查看' + preset[1] + '配置">' + icon('browse-outline', 14) + '</button></div></article>';
    }).join('') + '</div></section><section class="st-preset-group st-custom-presets"><h3 class="st-group-title">自定义</h3><button type="button" class="st-creator-button" data-action="preset-create">' + icon('plus-outline', 14) + '让 Agent 帮我创建预设模式</button></section></section>';
  }
  function account() {
    return '<section class="st-signed-out" aria-label="账号与余额"><div class="st-account-copy"><div class="st-account-title">当前未登录 Super Bear 账号</div><p>登录 Super Bear 账号获取专属 API Key</p></div>' + button('登录', 'account-login', '', 'st-button-primary') + '</section>';
  }

  function shortcutKeys(keys) { return '<span class="st-keycaps">' + keys.map(function (key) { return '<kbd>' + esc(key) + '</kbd>'; }).join('') + '</span>'; }
  function shortcutsDialog() {
    var groups = [
      ['应用操作', [['新会话', ['⌘', '⌥', 'N']], ['搜索会话', ['⌘', '⌥', 'K']], ['添加工作区', ['⌘', '⌥', 'O']], ['打开设置', ['⌘', '⌥', ',']], ['快捷键速查', ['⌘', '/']], ['切换侧栏', ['⌘', '⌥', 'B']]]],
      ['消息输入', [['发送消息', ['Enter']], ['换行', ['Shift', 'Enter']], ['切换发送行为', ['⌘', 'Enter']]]],
      ['菜单与弹层', [['移动菜单选择', ['↑', '↓']], ['选择菜单项', ['Enter']], ['关闭菜单或顶层弹窗', ['Esc']]]]
    ];
    return '<div class="st-suboverlay" id="shortcuts-dialog" hidden><button type="button" class="st-submask" data-action="close-settings-overlay" data-target="shortcuts-dialog" aria-label="关闭快捷键"></button><section class="st-shortcuts-dialog" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title"><header><h2 id="shortcuts-title">快捷键</h2><button type="button" class="st-close" aria-label="关闭快捷键" data-action="close-settings-overlay" data-target="shortcuts-dialog">' + icon('close-outline', 14) + '</button></header><label class="st-shortcut-search">' + icon('search-outline', 16) + '<input type="search" placeholder="搜索快捷键" aria-label="搜索快捷键" data-search="shortcuts"></label><div class="st-shortcut-list">' + groups.map(function (group) {
      return '<section class="st-shortcut-group"><h3>' + group[0] + '</h3>' + group[1].map(function (shortcut) {
        var saved = preference('shortcut-' + shortcut[0], '');
        var keys = shortcut[1];
        try { if (saved) { var custom = JSON.parse(saved); if (Array.isArray(custom) && custom.length) keys = custom; } } catch (invalidKeys) { keys = shortcut[1]; }
        return '<div class="st-shortcut-row" data-search-item="' + esc(shortcut[0]) + '"><span>' + shortcut[0] + '</span><button type="button" class="st-binding" aria-label="修改' + shortcut[0] + '快捷键" data-action="shortcut-record" data-command="' + esc(shortcut[0]) + '" data-default-keys="' + esc(JSON.stringify(shortcut[1])) + '">' + shortcutKeys(keys) + '</button></div>';
      }).join('') + '</section>';
    }).join('') + '<p class="st-shortcut-empty" hidden>没有匹配的快捷键</p></div><footer><button type="button" data-action="shortcut-reset">' + icon('refresh-outline', 13) + '恢复全部默认</button><span>⌘ / <span class="st-shortcut-footer-hint">全局唤起查看</span></span></footer></section></div>';
  }
  function presetDialog() {
    return '<div class="st-suboverlay" id="preset-dialog" hidden><button type="button" class="st-submask" data-action="close-settings-overlay" data-target="preset-dialog" aria-label="关闭配置"></button><section class="st-reader-dialog" role="dialog" aria-modal="true" aria-labelledby="preset-dialog-title"><header><h2 id="preset-dialog-title">标准模式</h2><button type="button" class="st-close" data-action="close-settings-overlay" data-target="preset-dialog" aria-label="关闭">' + icon('close-outline', 14) + '</button></header><div class="st-reader-body" data-preset-content></div></section></div>';
  }
  function loginDialog() {
    return '<div class="st-suboverlay" id="login-dialog" hidden><button type="button" class="st-submask" data-action="close-settings-overlay" data-target="login-dialog" aria-label="关闭登录"></button><section class="st-login-dialog" role="dialog" aria-modal="true" aria-labelledby="login-dialog-title"><button type="button" class="st-close" data-action="close-settings-overlay" data-target="login-dialog" aria-label="关闭">' + icon('close-outline', 14) + '</button><div class="st-login-logo">' + window.DSH.fish(42) + '</div><h2 id="login-dialog-title">开始使用</h2><p>登录 Super Bear 账号，或添加 API Key，即可开始使用。你的项目和文件保存在本地。</p><div class="st-login-actions">' + button('登录 Super Bear 账号', 'account-login-demo', '', 'st-button-primary') + '<a href="settings.html?tab=models" class="st-button" data-action="settings-tab" data-tab="models">添加 API Key</a></div><small>此页面为本地界面演示</small></section></div>';
  }

  var presetGuide = {
    standard: {
      title: '标准模式',
      summary: 'Agent 直接调用工具来读写文件、检索资料和执行终端命令。',
      body: '包含 Skills、计划、目标、子 Agent、工作流、插件管理和上下文压缩等能力。日常编程、文件处理和资料整理可以从这里开始。',
      usage: '新建任务时选择「标准模式」，说明要完成什么、相关文件在哪里，以及怎样判断任务完成。'
    },
    ptc: {
      title: 'PTC 模式',
      summary: 'PTC 是 Programmatic Tool Calling，即通过程序调用工具。',
      body: '内置预设让 Agent 通过 run_code 编写 TypeScript 程序，使用生成的工具 SDK 发起调用。程序可以组织循环、条件判断、错误处理，以及适合并发执行的调用。工具结果先交给程序汇总，再交给模型。',
      usage: '新建任务时选择「PTC 模式」，说明输入文件、处理规则和输出格式。代码由 Agent 编写。'
    },
    minimal: {
      title: '极简模式',
      summary: '提供持久 Shell 和 read_image 工具，并使用固定系统提示词。',
      body: '上下文压力达到阈值时自动压缩较早历史；Agent 空闲时可输入 /compact 手动压缩。内置预设不加载 Skills、计划，也不注入标准运行时上下文。',
      usage: '适合作为实验和对照测试的基线。做对照测试时，保持模型、权限、任务输入和工作区起始状态一致。'
    },
    cordis: {
      title: '创造模式',
      summary: '创造模式包含标准任务工具，并增加了运行时检查。',
      body: 'Agent 可以创建插件来添加能力或界面，也可以创建预设，为特定工作组合工具和提示词。插件和预设可能即时生效，也可能需要重启，取决于修改内容。',
      usage: '新建任务时选择「创造模式」，说明希望增加什么能力、从哪里使用，以及怎样验证效果。'
    }
  };
  function presetSource(id) {
    var lines = {
      standard: [
        'id: standard', 'order: 1', 'plugins:',
        '  - persona', '  - agent-instructions', '  - time-context',
        '  - tool-bash / tool-pwsh', '  - tool-fs / tool-fs-search',
        '  - tool-jobs / tool-schedule', '  - skill-filesystem / tool-skill',
        '  - command-goal / tool-goal', '  - plan-mode',
        '  - compaction-basic / tool-result-pruner',
        '  - tool-subagent / tool-workflow', '  - tool-ask-user / tool-todo',
        '  - tool-web / tool-present'
      ],
      ptc: [
        'id: ptc', 'order: 2', 'plugins:',
        '  - persona / agent-instructions', '  - time-context',
        '  - tool-bash / tool-pwsh', '  - tool-fs / tool-fs-search',
        '  - tool-jobs / tool-schedule', '  - tool-skill',
        '  - tool-goal / plan-mode', '  - compaction-basic',
        '  - delegation / workflow-ptc', '  - tool-subagent',
        '  - tool-todo / tool-web / tool-present', '  - run_code'
      ],
      minimal: [
        'id: minimal', 'order: 3', 'plugins:',
        '  - persona', '  - tool-fs.read_image',
        '  - compaction-basic', '  - command-compact',
        '  - persistent-bash / persistent-pwsh'
      ],
      cordis: [
        'id: cordis', 'order: 4', 'plugins:',
        '  - persona', '  - agent-instructions', '  - time-context',
        '  - tool-bash / tool-pwsh', '  - tool-fs / tool-fs-search',
        '  - tool-jobs / tool-schedule', '  - agent-preset',
        '  - plugin-management', '  - tool-skill / skill-filesystem',
        '  - tool-goal / plan-mode', '  - compaction-basic',
        '  - delegation / workflow-ptc', '  - tool-subagent'
      ]
    };
    return (lines[id] || lines.standard).join('\n');
  }
  function openPresetDialog(id, usage) {
    var guide = presetGuide[id] || presetGuide.standard;
    var title = document.querySelector('#preset-dialog-title');
    var body = document.querySelector('[data-preset-content]');
    if (title) title.textContent = guide.title;
    if (body) body.innerHTML = usage
      ? '<h3>如何使用</h3><p>' + esc(guide.usage) + '</p><h3>示例任务</h3><pre>&gt; 检查当前项目的测试，找出失败原因，完成修复并运行相关测试。</pre>'
      : '<h3>模式说明</h3><p>' + esc(guide.summary) + '</p><p>' + esc(guide.body) + '</p><h3>配置概要</h3><pre>' + esc(presetSource(id)) + '</pre>';
    openOverlay('preset-dialog');
  }
  var overlayTriggers = {};
  var cancelShortcutRecording = null;
  function focusLater(element) {
    if (element) window.setTimeout(function () { if (element.isConnected && !element.closest('[hidden]')) element.focus(); }, 0);
  }
  function openOverlay(id) {
    var overlay = document.getElementById(id);
    if (!overlay) return;
    document.querySelectorAll('.dsh-settings .st-suboverlay:not([hidden])').forEach(function (other) {
      if (other !== overlay) closeOverlay(other.id, false);
    });
    overlayTriggers[id] = document.activeElement;
    overlay.hidden = false;
    var modal = document.querySelector('.dsh-settings .st-modal');
    if (modal) modal.inert = true;
    focusLater(overlay.querySelector('[role="dialog"] button, [role="dialog"] input, [role="dialog"] a'));
  }
  function closeOverlay(id, restoreFocus) {
    var overlay = id ? document.getElementById(id) : document.querySelector('.dsh-settings .st-suboverlay:not([hidden])');
    if (!overlay) return;
    if (cancelShortcutRecording) cancelShortcutRecording();
    overlay.hidden = true;
    var modal = document.querySelector('.dsh-settings .st-modal');
    if (modal) modal.inert = false;
    if (restoreFocus !== false) focusLater(overlayTriggers[overlay.id]);
  }
  function closeSettings() {
    location.href = 'index.html';
  }
  function toast(message) {
    if (typeof window.DSH.toast === 'function') window.DSH.toast(message);
    else {
      var notice = document.createElement('div');
      notice.className = 'st-local-toast';
      notice.setAttribute('role', 'status');
      notice.textContent = message;
      var host = document.querySelector('.dsh-settings');
      if (host) {
        host.appendChild(notice);
        window.setTimeout(function () { notice.remove(); }, 2200);
      }
    }
  }
  function persist(name, value) { window.DSH.save(preferencePrefix + name, String(value)); }

  function setSelectedTheme(value) {
    document.querySelectorAll('.dsh-settings .st-theme-cube').forEach(function (button) {
      var active = button.getAttribute('data-value') === value;
      button.classList.toggle('is-selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  function openProvider(id) {
    var row = document.querySelector('[data-provider-row="' + id + '"]');
    if (!row) return;
    var editor = row.querySelector('[data-provider-editor]');
    if (editor) editor.hidden = false;
    var button = row.querySelector('[data-action="model-edit"]');
    if (button) button.hidden = true;
    var input = editor && editor.querySelector('input[name="api-key"]');
    if (input) window.setTimeout(function () { input.focus(); }, 0);
  }
  function closeProvider(id) {
    var row = document.querySelector('[data-provider-row="' + id + '"]');
    if (!row) return;
    var editor = row.querySelector('[data-provider-editor]');
    if (editor) {
      editor.hidden = id !== 'deepseek';
      var key = editor.querySelector('[name="api-key"]');
      if (key) { key.value = ''; key.type = 'password'; }
      var baseUrl = editor.querySelector('[name="base-url"]');
      var provider = savedProviders().filter(function (item) { return item.id === id; })[0];
      if (baseUrl) baseUrl.value = id === 'deepseek' ? preference('deepseek-base-url', '') : provider ? provider.baseUrl : '';
      var visibility = editor.querySelector('[data-action="model-key-visibility"]');
      if (visibility) { visibility.setAttribute('aria-label', '显示密钥'); visibility.innerHTML = icon('eye-outline', 16); }
    }
    var button = row.querySelector('[data-action="model-edit"]');
    if (button) button.hidden = false;
  }
  function setAddMode(mode) {
    var card = document.getElementById('model-add-card');
    if (!card) return;
    card.setAttribute('data-mode', mode);
    document.querySelectorAll('.st-add-modes [role="tab"]').forEach(function (tab) {
      var selected = tab.getAttribute('data-value') === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.setAttribute('tabindex', selected ? '0' : '-1');
    });
    document.querySelectorAll('.st-add-card [data-model-catalog]').forEach(function (el) { el.hidden = mode !== 'catalog'; });
    document.querySelectorAll('.st-add-card [data-model-custom]').forEach(function (el) { el.hidden = mode !== 'custom'; });
    card.querySelectorAll('input[name="provider-name"], input[name="api-url"], input[name="model-id"]').forEach(function (input) {
      input.required = mode === 'custom';
      input.disabled = mode !== 'custom';
    });
  }
  function openModelAdd() {
    var card = document.getElementById('model-add-card');
    if (!card) return;
    card.hidden = false;
    var add = card.parentNode.querySelector('[data-action="model-add"]');
    if (add) add.hidden = true;
    setAddMode('catalog');
    focusLater(card.querySelector('[data-model-catalog] select'));
  }
  function closeModelAdd() {
    var card = document.getElementById('model-add-card');
    if (!card) return;
    card.hidden = true;
    card.querySelectorAll('input').forEach(function (input) { input.value = ''; });
    var add = card.parentNode.querySelector('[data-action="model-add"]');
    if (add) add.hidden = false;
    focusLater(add);
  }
  function saveModel(editor) {
    var key = editor.querySelector('input[name="api-key"]');
    var provider = editor.getAttribute('data-provider-editor');
    if (key) key.value = '';
    var baseUrl = editor.querySelector('input[name="base-url"]');
    if (provider === 'deepseek') persist('deepseek-base-url', baseUrl ? baseUrl.value.trim() : '');
    else {
      var providers = savedProviders();
      providers.forEach(function (item) {
        if (item.id === provider) { item.baseUrl = baseUrl ? baseUrl.value.trim() : ''; item.saved = true; }
      });
      storeProviders(providers);
    }
    var card = editor.closest('.st-provider-card');
    var status = card.querySelector('.st-provider-meta');
    if (!status) { status = document.createElement('div'); status.className = 'st-provider-meta'; card.appendChild(status); }
    status.textContent = '本地预览已保存';
    card.querySelector('.st-credential-dot').classList.add('is-preview');
    card.querySelector('.st-credential-dot').title = '尚未连接模型服务';
    if (provider !== 'deepseek') closeProvider(provider);
    toast('已保存本地预览；API 密钥未保存');
  }
  function addProvider() {
    var card = document.getElementById('model-add-card');
    if (!card) return;
    if (!card.reportValidity()) return;
    var custom = card.getAttribute('data-mode') === 'custom';
    var catalog = card.querySelector('[data-setting="new-provider"]');
    var name = custom ? card.querySelector('[name="provider-name"]').value.trim() : catalog.options[catalog.selectedIndex].text;
    var providers = savedProviders();
    var id = custom ? 'custom-' + Date.now().toString(36) : catalog.value;
    while (providers.some(function (item) { return item.id === id; })) id += '-copy';
    var provider = {
      id: id, name: name,
      baseUrl: custom ? card.querySelector('[name="api-url"]').value.trim() : '',
      protocol: custom ? card.querySelector('[data-setting="new-protocol"]').value : catalog.value,
      modelId: custom ? card.querySelector('[name="model-id"]').value.trim() : '',
      saved: true
    };
    providers.push(provider);
    storeProviders(providers);
    document.querySelector('.dsh-settings .st-provider-list').insertAdjacentHTML('beforeend', providerCard(provider));
    closeModelAdd();
    toast('已添加本地预览；API 密钥未保存');
  }
  function removeProvider(id) {
    storeProviders(savedProviders().filter(function (provider) { return provider.id !== id; }));
    var row = document.querySelector('.dsh-settings [data-provider-row="' + id + '"]');
    if (row) row.remove();
    focusLater(document.querySelector('.dsh-settings [data-action="model-add"]'));
    toast('已删除此本地提供商预览');
  }
  function filterItems(input) {
    var query = input.value.trim().toLowerCase();
    var context = input.closest('.dsh-settings');
    var scope = input.getAttribute('data-search');
    var items = scope === 'shortcuts'
      ? context.querySelectorAll('.st-shortcut-row')
      : context.querySelectorAll('.st-inventory-card');
    var visible = 0;
    items.forEach(function (item) {
      var match = !query || (item.getAttribute('data-search-item') || '').toLowerCase().includes(query);
      item.hidden = !match;
      if (match) visible += 1;
    });
    var empty = scope === 'shortcuts'
      ? context.querySelector('.st-shortcut-empty')
      : context.querySelector('.st-search-empty');
    if (empty) empty.hidden = visible !== 0;
    if (scope === 'shortcuts') context.querySelectorAll('.st-shortcut-group').forEach(function (group) {
      group.hidden = !group.querySelector('.st-shortcut-row:not([hidden])');
    });
  }
  function recordShortcut(button) {
    if (button.getAttribute('data-recording') === 'true') return;
    if (cancelShortcutRecording) cancelShortcutRecording();
    var previous = button.innerHTML;
    button.setAttribute('data-recording', 'true');
    button.textContent = '按下快捷键';
    function finish(event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.key === 'Escape') {
        cancelShortcutRecording();
        return;
      }
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
      var parts = [];
      if (event.metaKey) parts.push('⌘');
      if (event.ctrlKey) parts.push('Ctrl');
      if (event.altKey) parts.push('⌥');
      if (event.shiftKey) parts.push('⇧');
      var key = event.key === ' ' ? 'Space' : event.key.length === 1 ? event.key.toUpperCase() : event.key;
      parts.push(key);
      button.innerHTML = '<span class="st-keycaps">' + parts.map(function (part) { return '<kbd>' + esc(part) + '</kbd>'; }).join('') + '</span>';
      button.removeAttribute('data-recording');
      persist('shortcut-' + button.getAttribute('data-command'), JSON.stringify(parts));
      document.removeEventListener('keydown', finish, true);
      cancelShortcutRecording = null;
      toast('快捷键已保存');
    }
    cancelShortcutRecording = function () {
      button.innerHTML = previous;
      button.removeAttribute('data-recording');
      document.removeEventListener('keydown', finish, true);
      cancelShortcutRecording = null;
    };
    document.addEventListener('keydown', finish, true);
  }
  function resetShortcuts() {
    if (cancelShortcutRecording) cancelShortcutRecording();
    document.querySelectorAll('.dsh-settings .st-binding').forEach(function (button) {
      var keys = [];
      try { keys = JSON.parse(button.getAttribute('data-default-keys') || '[]'); } catch (invalidDefaultKeys) { keys = []; }
      button.innerHTML = '<span class="st-keycaps">' + keys.map(function (key) { return '<kbd>' + esc(key) + '</kbd>'; }).join('') + '</span>';
      persist('shortcut-' + button.getAttribute('data-command'), '');
    });
    toast('已恢复默认快捷键');
  }

  function switchSettingsTab(tabKey, pushHistory) {
    var settings = document.querySelector('.dsh-settings');
    if (!settings) return false;
    var active = normalizeTab(tabKey);
    var openOverlayEl = settings.querySelector('.st-suboverlay:not([hidden])');
    if (openOverlayEl) closeOverlay(openOverlayEl.id, false);
    settings.setAttribute('data-settings-page', active);
    settings.querySelectorAll('.st-nav-cell').forEach(function (cell) {
      var match = cell.getAttribute('data-tab') === active;
      cell.classList.toggle('is-active', match);
      if (match) cell.setAttribute('aria-current', 'page');
      else cell.removeAttribute('aria-current');
    });
    var optionsEl = settings.querySelector('.st-options');
    if (optionsEl) {
      optionsEl.innerHTML = renderTabContent(active);
      optionsEl.scrollTop = 0;
      optionsEl.querySelectorAll('input[data-setting]').forEach(function (input) {
        input.value = preference(input.getAttribute('data-setting'), '');
      });
    }
    document.title = (tabTitles[active] || '通用设置') + ' · mem-loop';
    if (pushHistory !== false) {
      try { history.pushState({ settingsTab: active }, '', tabHref(active)); } catch (ignoreSettingsHistory) {}
    }
    return true;
  }

  function handleClick(event) {
    if (!event.target || typeof event.target.closest !== 'function') return;
    var button = event.target.closest('[data-action]');
    if (!button || !button.closest('.dsh-settings')) return;
    var action = button.getAttribute('data-action');
    if (action === 'settings-tab') {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      switchSettingsTab(button.getAttribute('data-tab'), true);
      return;
    }
    if (action !== 'theme') event.stopPropagation();
    var value = button.getAttribute('data-value');
    var target = button.getAttribute('data-target');
    var provider = button.getAttribute('data-provider');
    switch (action) {
      case 'close-settings':
        event.preventDefault();
        closeSettings();
        break;
      case 'close-settings-overlay':
        closeOverlay(target);
        break;
      case 'theme':
        persist('theme', value);
        setSelectedTheme(value);
        if (typeof window.DSH.setTheme === 'function') window.DSH.setTheme(value);
        else if (value !== 'system') {
          document.body.toggleAttribute('data-ds-dark-theme', value === 'dark');
        }
        break;
      case 'toggle': {
        var enabled = button.getAttribute('aria-checked') !== 'true';
        button.setAttribute('aria-checked', String(enabled));
        persist(button.getAttribute('data-key'), String(enabled));
        if (button.getAttribute('data-key') === 'coding-view') {
          document.querySelectorAll('[data-preset="ptc"], [data-preset="minimal"]').forEach(function (card) {
            card.hidden = !enabled;
          });
        }
        break;
      }
      case 'font-size': {
        var output = button.closest('.st-font-control').querySelector('output');
        var role = button.getAttribute('data-role');
        var step = Number(button.getAttribute('data-step'));
        var current = Number(output.textContent) || (role === 'text' ? 14 : role === 'code' ? 11 : 13);
        var limits = role === 'text' ? [10, 22] : role === 'code' ? [10, 16] : [10, 20];
        var next = Math.max(limits[0], Math.min(limits[1], current + step));
        output.textContent = String(next);
        persist('font-size-' + role, String(next));
        if (typeof window.DSH.applySettings === 'function') window.DSH.applySettings();
        break;
      }
      case 'settings-disclosure': {
        var open = button.getAttribute('aria-expanded') !== 'true';
        button.setAttribute('aria-expanded', String(open));
        var details = document.getElementById(target);
        if (details) details.hidden = !open;
        break;
      }
      case 'settings-shortcuts':
        openOverlay('shortcuts-dialog');
        break;
      case 'shortcut-record':
        recordShortcut(button);
        break;
      case 'shortcut-reset':
        resetShortcuts();
        break;
      case 'model-add':
        openModelAdd();
        break;
      case 'model-add-cancel':
        closeModelAdd();
        break;
      case 'model-add-mode':
        setAddMode(value);
        break;
      case 'model-add-save':
        addProvider();
        break;
      case 'model-edit':
        openProvider(provider);
        break;
      case 'model-cancel':
        closeProvider(provider);
        break;
      case 'model-save':
        var editor = document.querySelector('[data-provider-editor="' + provider + '"]');
        if (editor) saveModel(editor);
        break;
      case 'model-key-visibility': {
        var keyInput = button.closest('.st-password').querySelector('input');
        var reveal = keyInput.type === 'password';
        keyInput.type = reveal ? 'text' : 'password';
        button.setAttribute('aria-label', reveal ? '隐藏密钥' : '显示密钥');
        button.innerHTML = icon(reveal ? 'eye-off-outline' : 'eye-outline', 16);
        break;
      }
      case 'model-remove':
        removeProvider(provider);
        break;
      case 'preset-select':
        persist('preset', value);
        document.querySelectorAll('.dsh-settings [data-preset]').forEach(function (card) {
          var selected = card.getAttribute('data-preset') === value;
          card.classList.toggle('is-selected', selected);
          var main = card.querySelector('[data-action="preset-select"]');
          var badge = card.querySelector('[data-preset-badge]');
          if (main) {
            main.setAttribute('aria-pressed', String(selected));
            main.title = selected ? '新任务默认' : '设为新任务默认';
          }
          if (badge) {
            badge.textContent = selected ? '新任务默认' : '内置';
            badge.classList.toggle('st-tag-solid', selected);
            badge.classList.toggle('st-tag-outline', !selected);
          }
        });
        toast('已设为新任务默认');
        break;
      case 'preset-guide':
        openPresetDialog(value, false);
        break;
      case 'preset-usage':
        openPresetDialog(value, true);
        break;
      case 'preset-view':
        openPresetDialog(value, false);
        break;
      case 'preset-create':
        persist('preset', 'cordis');
        location.href = 'index.html?preset=creator&prompt=' + encodeURIComponent('帮我创建一个自定义 Agent 预设模式。请先了解我希望完成的任务、需要的工具与工作方式，再设计预设配置。');
        break;
      case 'account-login':
        openOverlay('login-dialog');
        break;
      case 'account-login-demo':
        toast('登录流程尚未接入');
        closeOverlay('login-dialog');
        break;
    }
  }
  function handleChange(event) {
    if (!event.target || !event.target.closest || !event.target.closest('.dsh-settings')) return;
    var select = event.target.closest('[data-setting]');
    if (!select) return;
    var key = select.getAttribute('data-setting');
    event.stopPropagation();
    persist(key, select.value);
    if (key.indexOf('font-') === 0 && typeof window.DSH.applySettings === 'function') window.DSH.applySettings();
    if (key === 'transcript') {
      var folded = document.querySelector('.dsh-settings [data-folded-replies]');
      if (folded) folded.hidden = select.value === 'verbose';
    }
  }
  function handleInput(event) {
    if (!event.target || event.target.tagName !== 'INPUT' || !event.target.closest('.dsh-settings')) return;
    var scope = event.target.getAttribute('data-search');
    if (scope) filterItems(event.target);
  }
  function handleKeydown(event) {
    var settings = document.querySelector('.dsh-settings');
    if (!settings || cancelShortcutRecording) return;
    var open = settings.querySelector('.st-suboverlay:not([hidden])');
    var modal = open ? open.querySelector('[role="dialog"]') : settings.querySelector('.st-modal');
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (open) closeOverlay(open.id);
      else closeSettings();
    }
    if (event.key === 'Tab' && modal) {
      var controls = Array.prototype.filter.call(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [tabindex="0"]'), function (element) {
        return !element.closest('[hidden]') && !element.closest('details:not([open]) :not(summary)') && element.getAttribute('tabindex') !== '-1';
      });
      var first = controls[0], last = controls[controls.length - 1];
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        event.preventDefault(); first.focus();
      }
    }
    var tab = event.target.closest && event.target.closest('.st-add-modes [role="tab"]');
    if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      var tabs = Array.prototype.slice.call(tab.parentNode.querySelectorAll('[role="tab"]'));
      var index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      setAddMode(tabs[index].getAttribute('data-value'));
      tabs[index].focus();
    }
  }
  var interactionsBound = false;
  function bindInteractions() {
    var settings = document.querySelector('.dsh-settings');
    if (!settings) return;
    if (!interactionsBound) {
      interactionsBound = true;
      document.addEventListener('click', handleClick);
      document.addEventListener('change', handleChange);
      document.addEventListener('input', handleInput);
      document.addEventListener('keydown', handleKeydown);
      window.addEventListener('popstate', function () {
        if (document.querySelector('.dsh-settings')) {
          switchSettingsTab(currentTabFromUrl(), false);
        }
      });
    }
    if (settings.getAttribute('data-bound') === 'true') return;
    settings.setAttribute('data-bound', 'true');
    var frame = document.getElementById('app-frame');
    if (frame) frame.inert = true;
    settings.querySelectorAll('input[data-setting]').forEach(function (input) { input.value = preference(input.getAttribute('data-setting'), ''); });
    var activeTab = normalizeTab(settings.getAttribute('data-settings-page'));
    document.title = (tabTitles[activeTab] || '通用设置') + ' · mem-loop';
    if (new URLSearchParams(location.search).get('overlay') === 'shortcuts') openOverlay('shortcuts-dialog');
    else focusLater(settings.querySelector('.st-header .st-close'));
  }

  pages.settings = { title: '通用设置', settings: true, render: function () { return shell(currentTabFromUrl()); } };
  window.DSH_SETTINGS = { presets: presets, shortcutsDialog: shortcutsDialog, initWith: bindInteractions, bind: bindInteractions, switchTab: switchSettingsTab };
}());
