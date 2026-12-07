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
  function v4SwitchControl(action, label, checked) {
    return '<button type="button" role="switch" class="st-switch" aria-label="' + esc(label) + '" aria-checked="' + (checked ? 'true' : 'false') + '" data-action="' + esc(action) + '"><span></span></button>';
  }
  function gwSelectControl(field, label, current, options) {
    return '<span class="st-select-wrap"><select class="st-select" data-gw-select="' + esc(field) + '" aria-label="' + esc(label) + '">' + options.map(function (option) {
      return '<option value="' + esc(option[0]) + '"' + (current === option[0] ? ' selected' : '') + '>' + esc(option[1]) + '</option>';
    }).join('') + '</select>' + icon('chevron-down-outline', 12) + '</span>';
  }
  function formatNumber(val) {
    var num = Number(val) || 0;
    try { return num.toLocaleString('en-US'); } catch (e) { return String(num); }
  }
  function routeBaseAlias(origin, baseURL) {
    var o = String(origin || 'http://localhost:3425').replace(/\/+$/, '');
    var b = String(baseURL || o).replace(/\/+$/, '');
    if (b === o) return 'G';
    if (b.indexOf(o) === 0) return 'G' + b.slice(o.length);
    return b;
  }
  function getV4Gateway() {
    if (window.DSH_V4 && window.DSH_V4.gateway && typeof window.DSH_V4.gateway.get === 'function') {
      return window.DSH_V4.gateway.get();
    }
    return {
      enabled: true,
      mode: 'managed',
      state: 'running',
      port: 3425,
      origin: 'http://localhost:3425',
      probeEndpoint: 'GET /',
      version: '0.9.4',
      noAccountDiscovery: true,
      noAccounts: true,
      keyRef: 'SPEEDBEAR_GATEWAY_KEY',
      routingGroup: 'smart',
      fallbackDirect: true,
      hookIngestEnabled: true,
      lastProbeAt: '尚未探活',
      lastProbeMs: 14,
      lastError: '',
      activeProfile: 'balanced',
      superBearRouteId: 'group/enterprise',
      providers: [],
      groups: [],
      decisionStats: { requests: 0, rerouted: 0, errors: 0 },
      decisionLog: [],
      masking: { enabled: true, maskSecrets: true, maskPii: true, failClosed: true, restoreOnReply: true, customTerms: '', protectedCount7d: 0 },
      lan: { enabled: false, bindHost: '0.0.0.0', allowCidrs: 'localhost', callerKeys: [] },
      advanced: { concurrency: 8, rpmLimit: 60, proxyUrl: '', customHeaders: '', extraBody: '', creditLadder: '30s / 2m / 10m / 1h' },
      routes: []
    };
  }
  function getV4Memory() {
    if (window.DSH_V4 && window.DSH_V4.memory && typeof window.DSH_V4.memory.getState === 'function') {
      return window.DSH_V4.memory.getState();
    }
    return {
      remoteOnline: true,
      idempotencyUpgrade: false,
      policyVersion: 'redact-v2.4',
      lastSyncAt: '—',
      items: [],
      outbox: []
    };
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

  var GW_TABS = [
    ['gw-providers', '供应商列表'],
    ['gw-agents', 'Agent 接入'],
    ['gw-usage', '用量统计']
  ];

  function isGwTab(tabKey) {
    return tabKey === 'gw-providers' || tabKey === 'gw-agents' || tabKey === 'gw-usage';
  }

  var topNavigation = [
    ['account', 'user-outline', '账号与席位'],
    ['general', 'settings-outline', '通用设置'],
    ['local-memory', 'personalization-outline', '本地记忆配置'],
    ['memory-ops', 'gauge-outline', '记忆引擎诊断'],
    ['gw-group', 'layers-outline', '模型网关'],
    ['plugins', 'cordis-plugin-outline', '内置插件'],
    ['presets', 'sliders-two-outline', '运行模式预设']
  ];

  var tabTitles = {
    account: '账号与席位',
    general: '通用设置',
    'local-memory': '本地记忆配置',
    'memory-ops': '记忆引擎诊断',
    'gw-providers': '供应商列表 · 模型网关',
    'gw-agents': 'Agent 接入 · 模型网关',
    'gw-usage': '用量统计 · 模型网关',
    plugins: '内置插件',
    presets: '运行模式预设'
  };

  var mgwUi = {
    gwMenuCollapsed: false,
    providerQuery: '',
    addProviderOpen: false,
    addProviderCategory: 'vendor',
    addProviderDraft: null,
    editingProviderId: '',
    editProviderDraft: null,
    providerModelFilter: 'all',
    addAgentOpen: false,
    addAgentDraft: null,
    detailsAgentId: '',
    snippetAgentId: '',
    driftHelpAgentId: '',
    addProfileOpen: false,
    profileDraftName: '',
    memTermsDraft: null,
    memTermsDirty: false,
    usageRange: 'today',
    usageAgentFilter: 'all'
  };

  function cssEsc(val) {
    var s = String(val == null ? '' : val);
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(s);
    return s.replace(/["\\]/g, '\\$&');
  }

  function normalizeTab(raw) {
    var map = {
      account: 'account',
      'settings-account': 'account',
      general: 'general',
      settings: 'general',
      'local-memory': 'local-memory',
      'gw-memory': 'local-memory',
      'memory-ops': 'memory-ops',
      'settings-memory-ops': 'memory-ops',
      models: 'gw-providers',
      'settings-models': 'gw-providers',
      'gw-providers': 'gw-providers',
      'gw-agents': 'gw-agents',
      'gw-usage': 'gw-usage',
      plugins: 'plugins',
      'settings-plugins': 'plugins',
      presets: 'presets',
      'settings-presets': 'presets'
    };
    var key = String(raw || '').trim();
    return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : 'general';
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
      case 'local-memory': return gwMemoryPage();
      case 'memory-ops': return memoryOpsDiagnostics();
      case 'gw-providers': return gwProvidersPage();
      case 'gw-agents': return gwAgentsPage();
      case 'gw-usage': return gwUsagePage();
      case 'plugins': return plugins();
      case 'presets': return presetsSection();
      default: return general();
    }
  }

  function memoryOpsDiagnostics() {
    var mem = getV4Memory();
    var items = Array.isArray(mem.items) ? mem.items : [];
    var outbox = Array.isArray(mem.outbox) ? mem.outbox : [];
    var pendingCount = 0;
    var retryWaitCount = 0;
    var uncertainCount = 0;
    var ackedOutboxCount = 0;
    var latestTaskId = '';
    var firstUncertain = null;
    var firstRetry = null;

    outbox.forEach(function (entry) {
      if (!entry) return;
      if (entry.state === 'pending') pendingCount += 1;
      else if (entry.state === 'retry_wait') {
        retryWaitCount += 1;
        if (!firstRetry) firstRetry = entry;
      } else if (entry.state === 'uncertain') {
        uncertainCount += 1;
        if (!firstUncertain) firstUncertain = entry;
      } else if (entry.state === 'acked') {
        ackedOutboxCount += 1;
        if (!latestTaskId && entry.receiptTaskId) latestTaskId = entry.receiptTaskId;
      }
    });

    var syncedItemsCount = 0;
    var localOnlyCount = 0;
    var blockedCount = 0;
    items.forEach(function (it) {
      if (!it) return;
      if (it.syncTier === 'synced') {
        syncedItemsCount += 1;
        if (!latestTaskId && it.taskId) latestTaskId = it.taskId;
      }
      if (it.syncTier === 'local-only') localOnlyCount += 1;
      if (it.blockedReason) blockedCount += 1;
    });
    var privateOnlyCount = Math.max(0, localOnlyCount - blockedCount);
    var queuedCount = pendingCount + retryWaitCount;
    var remoteOnline = mem.remoteOnline !== false;
    var idemOn = Boolean(mem.idempotencyUpgrade);

    var noticeHtml = '';
    if (firstUncertain) {
      noticeHtml = '<div class="st-memops-callout is-rose" role="status">' +
        '<span class="st-gw-alert-icon" aria-hidden="true">' + icon('warning-triangle-outline', 15) + '</span>' +
        '<div class="st-memops-callout-body">' +
          '<div class="st-memops-callout-title">存在 ' + uncertainCount + ' 条 uncertain 悬决条目 · 禁止自动重试</div>' +
          '<p class="st-memops-callout-desc"><code>' + esc(firstUncertain.idempotencyKey || firstUncertain.id) + '</code> · ' + esc(firstUncertain.lastError || '发包后读响应超时') + (idemOn ? '（已启用 V2 Idempotency-Key，可前往同步中心安全核对/重放）' : '（旧服务端非幂等，请前往同步中心人工核对）') + '</p>' +
        '</div>' +
      '</div>';
    } else if (firstRetry) {
      noticeHtml = '<div class="st-memops-callout is-amber" role="status">' +
        '<span class="st-gw-alert-icon" aria-hidden="true">' + icon('warning-outline', 15) + '</span>' +
        '<div class="st-memops-callout-body">' +
          '<div class="st-memops-callout-title">' + retryWaitCount + ' 条处于 retry_wait 退避队列（发包前断网，安全可重发）</div>' +
          '<p class="st-memops-callout-desc">' + esc(firstRetry.lastError || '远端 MemoryBear 离线，恢复连通后可安全推送') + '</p>' +
        '</div>' +
      '</div>';
    }

    return '<section class="st-section st-memops" data-memops-panel aria-label="记忆引擎诊断（管理员）">' +
      '<div class="st-memops-head">' +
        '<h2 class="st-section-title st-section-title-large">记忆引擎诊断（管理员与算法运维）</h2>' +
        '<p class="st-section-intro">实时监测 Local-First 混合记忆引擎（独立 <code>node:sqlite</code> WAL + <code>RedactionGate</code> + MemoryBear 异步 Outbox）同步队列、幂等安全与召回状态（默认对普通业务人员隐藏，保障「五个零」极简体验）。</p>' +
        '<div class="st-memops-status-strip">' +
          '<span class="st-gw-status-pill ' + (remoteOnline ? 'is-green' : 'is-amber') + '"><span class="st-gw-status-dot" aria-hidden="true"></span>' + (remoteOnline ? '远端 MemoryBear · 在线' : '远端离线 · L0/L1 本地降级') + '</span>' +
          '<span class="st-gw-inline-pill ' + (idemOn ? 'is-blue' : 'is-muted') + '">' + (idemOn ? 'V2 Idempotency-Key 已开启' : '非幂等保护 · 禁自动重发') + '</span>' +
          '<span class="st-gw-inline-pill is-muted">策略 ' + esc(mem.policyVersion || 'redact-v2.4') + '</span>' +
          '<span class="st-gw-inline-pill is-muted">最近同步 ' + esc(mem.lastSyncAt || '—') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="st-memops-grid" data-memops-metrics>' +
        '<article class="st-memops-kpi is-' + (queuedCount === 0 ? 'green' : (retryWaitCount > 0 ? 'amber' : 'blue')) + '">' +
          '<div class="st-memops-kpi-label">待上云 Outbox</div>' +
          '<div class="st-memops-kpi-value"><span>' + queuedCount + '</span><small>条</small></div>' +
          '<div class="st-memops-kpi-meta">pending ' + pendingCount + ' · retry_wait ' + retryWaitCount + (queuedCount === 0 ? ' · 队列已清空' : ' · 待异步推送') + '</div>' +
        '</article>' +
        '<article class="st-memops-kpi is-' + (uncertainCount > 0 ? 'rose' : 'green') + '">' +
          '<div class="st-memops-kpi-label">结果不明 (uncertain · 禁自动重试)</div>' +
          '<div class="st-memops-kpi-value"><span>' + uncertainCount + '</span><small>条</small></div>' +
          '<div class="st-memops-kpi-meta">' + (uncertainCount > 0 ? (idemOn ? '可按 Idempotency-Key 安全核对/重放' : '发包超时挂起，防止非幂等重复写入') : '0 条悬决 · 幂等状态健康') + '</div>' +
        '</article>' +
        '<article class="st-memops-kpi is-green">' +
          '<div class="st-memops-kpi-label">已受理同步 (兼容 data.task_id)</div>' +
          '<div class="st-memops-kpi-value"><span>' + syncedItemsCount + '</span><small>条</small></div>' +
          '<div class="st-memops-kpi-meta">Outbox 已回执 ' + ackedOutboxCount + ' 条' + (latestTaskId ? ' · ' + esc(latestTaskId) : '') + '</div>' +
        '</article>' +
        '<article class="st-memops-kpi is-slate">' +
          '<div class="st-memops-kpi-label">仅本机私有 / 脱敏阻断</div>' +
          '<div class="st-memops-kpi-value"><span>' + localOnlyCount + '</span><small>条</small></div>' +
          '<div class="st-memops-kpi-meta">本机私有 ' + privateOnlyCount + ' 条 · RedactionGate 阻断 ' + blockedCount + ' 条</div>' +
        '</article>' +
      '</div>' +
      noticeHtml +
      '<div class="st-memops-ops-card">' +
        row(
          '远端 MemoryBear 连通性 ' + (remoteOnline ? '<span class="st-gw-inline-pill is-green">在线</span>' : '<span class="st-gw-inline-pill is-amber">模拟离线降级</span>'),
          remoteOnline
            ? '当前在线：支持 L1 本地 SQLite + L2 远端 RRF 融合召回，Outbox 可异步上云。'
            : '当前已模拟离线降级：检索自动保留 L0/L1 本地结果（不吞命中），推送转入 retry_wait 安全退避。',
          v4SwitchControl('memops-toggle-remote', '远端 MemoryBear 连通性', remoteOnline)
        ) +
        row(
          'V2 服务端 Idempotency-Key 增强 ' + (idemOn ? '<span class="st-gw-inline-pill is-blue">已启用</span>' : '<span class="st-gw-inline-pill is-muted">未启用</span>'),
          idemOn
            ? '已开启：请求附带 Idempotency-Key，支持对 uncertain 条目调用状态核对接口安全重放。'
            : '默认关闭：兼容旧版非幂等写入接口，发包后读响应超时进入 uncertain 并严格禁止自动重试。',
          v4SwitchControl('memops-toggle-idem', 'V2 服务端 Idempotency-Key 增强', idemOn)
        ) +
        '<div class="st-memops-actions">' +
          '<button type="button" class="st-button st-button-compact st-gw-action-btn" data-action="memops-flush">' + icon('refresh-outline', 13) + '<span>立即推送 Outbox</span></button>' +
          '<button type="button" class="st-button st-button-compact st-gw-action-btn is-warn" data-action="memops-sim-timeout">' + icon('warning-outline', 13) + '<span>模拟发包超时（触发 uncertain）</span></button>' +
          '<a class="st-button st-button-primary st-button-compact st-gw-link-btn" href="knowledge.html?tab=memory&view=hybrid">前往本地同步与召回中心 →</a>' +
        '</div>' +
      '</div>' +
      row('向量召回相似度阈值', '调整记忆条目语义召回下限（默认 0.78，过高可能漏召回，过低易引入无关背景）', selectControl('vector-threshold', '向量召回阈值', [['0.78', '0.78（推荐平衡）'], ['0.85', '0.85（严格精准）'], ['0.70', '0.70（广谱召回）']])) +
      row('两段式权限强制复检门禁', '当知识库标记为「仅限内部推理」时，输出前强制运行字面脱敏校验', switchControl('two-stage-guard', '两段式权限强制复检门禁', true)) +
      row('企业记忆与接入数据源', '直接前往统一资料与记忆工作台查看企业记忆全景图谱、待核对条目及渠道接入授权', '<div class="st-memops-links"><a class="st-button st-button-primary" href="knowledge.html?tab=memory">打开企业记忆 →</a><a class="st-button" href="knowledge.html?tab=connectors">消息与录音接入</a></div>') +
    '</section>';
  }

  function renderNavHtml(active) {
    var gwExpanded = !mgwUi.gwMenuCollapsed;
    var gwActive = isGwTab(active);
    var desktopItems = topNavigation.map(function (item) {
      if (item[0] === 'gw-group') {
        return '<div class="st-nav-group' + (gwExpanded ? ' is-open' : '') + (gwActive ? ' has-active' : '') + '" data-gw-nav-group>' +
          '<button type="button" class="st-nav-cell st-nav-parent' + (gwActive ? ' is-parent-active' : '') + '" data-action="gw-nav-toggle" aria-expanded="' + String(gwExpanded) + '" aria-controls="st-gw-subnav">' +
            icon(item[1], 15) +
            '<span class="st-nav-caret" aria-hidden="true">' + icon('triangle-right-fill', 10) + '</span>' +
            '<span>' + item[2] + '</span>' +
          '</button>' +
          '<div class="st-nav-children" id="st-gw-subnav"' + (gwExpanded ? '' : ' hidden') + '>' +
            GW_TABS.map(function (sub) {
              var isAct = sub[0] === active;
              return '<a href="' + tabHref(sub[0]) + '" data-action="settings-tab" data-tab="' + sub[0] + '" class="st-nav-cell st-nav-subcell' + (isAct ? ' is-active' : '') + '"' + (isAct ? ' aria-current="page"' : '') + '><span>' + sub[1] + '</span></a>';
            }).join('') +
          '</div>' +
        '</div>';
      }
      var isAct = item[0] === active;
      return '<a href="' + tabHref(item[0]) + '" data-action="settings-tab" data-tab="' + item[0] + '" class="st-nav-cell' + (isAct ? ' is-active' : '') + '"' + (isAct ? ' aria-current="page"' : '') + '>' + icon(item[1], 15) + '<span>' + item[2] + '</span></a>';
    }).join('');

    var mobileSub = '<div class="st-nav-mobile-sub"' + (gwActive ? '' : ' hidden') + ' data-gw-mobile-sub role="tablist" aria-label="模型网关子页面">' +
      GW_TABS.map(function (sub) {
        var isAct = sub[0] === active;
        return '<a href="' + tabHref(sub[0]) + '" data-action="settings-tab" data-tab="' + sub[0] + '" class="st-nav-mobile-chip' + (isAct ? ' is-active' : '') + '"' + (isAct ? ' aria-current="page"' : '') + '>' + sub[1] + '</a>';
      }).join('') +
    '</div>';

    return '<div class="st-nav-list">' + desktopItems + '</div>' + mobileSub;
  }

  function shell(activeTab) {
    var active = normalizeTab(activeTab || currentTabFromUrl());
    if (isGwTab(active)) mgwUi.gwMenuCollapsed = false;
    return '<div class="dsh-settings" data-settings-page="' + active + '">' +
      '<a href="index.html" class="st-mask" aria-label="关闭设置" data-action="close-settings"></a>' +
      '<section class="st-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">' +
        '<div class="st-nav-title" id="settings-title">设置</div>' +
        '<nav class="st-nav" aria-label="设置分类">' + renderNavHtml(active) + '</nav>' +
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

  function formatCompactTokens(n) {
    var num = Number(n) || 0;
    if (num >= 1000000) return (num / 1000000).toFixed(2) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return String(num);
  }
  function gwModelSelectOptions(gw, currentRef, allowEmptyLabel) {
    var allProviders = (gw && Array.isArray(gw.providers)) ? gw.providers : [];
    var providers = allProviders.filter(function (p) { return p.enabled !== false; });
    var favs = (gw && Array.isArray(gw.favoriteModels)) ? gw.favoriteModels : [];
    var matched = false;
    var html = allowEmptyLabel
      ? '<option value=""' + (!currentRef ? ' selected' : '') + '>' + esc(allowEmptyLabel) + '</option>'
      : '';

    var favOptions = [];
    favs.forEach(function (ref) {
      var parts = String(ref || '').split('/');
      var p = providers.find(function (x) { return x.id === parts[0]; });
      var m = parts.slice(1).join('/');
      if (p && Array.isArray(p.models) && p.models.indexOf(m) >= 0) {
        var shortProv = p.id === 'speedbear-hub' ? 'SpeedBear' : p.name;
        if (ref === currentRef) matched = true;
        favOptions.push('<option value="' + esc(ref) + '"' + (ref === currentRef ? ' selected' : '') + '>★ ' + esc(m + ' · ' + shortProv) + '</option>');
      }
    });
    if (favOptions.length) {
      html += '<optgroup label="收藏模型">' + favOptions.join('') + '</optgroup>';
    }

    html += providers.map(function (p) {
      var models = Array.isArray(p.models) ? p.models : [];
      if (!models.length) return '';
      var shortProv = p.id === 'speedbear-hub' ? 'SpeedBear' : p.name;
      return '<optgroup label="' + esc(p.name) + '">' + models.map(function (m) {
        var ref = p.id + '/' + m;
        var isSel = !matched && ref === currentRef;
        if (ref === currentRef) matched = true;
        return '<option value="' + esc(ref) + '"' + (isSel ? ' selected' : '') + '>' + esc(m + ' · ' + shortProv) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');

    if (!matched && currentRef) {
      var refParts = String(currentRef).split('/');
      var refProv = allProviders.find(function (p) { return p.id === refParts[0]; });
      var suffix = refProv && refProv.enabled === false ? '（供应商已停用）' : '（绑定已失效）';
      html += '<option value="' + esc(currentRef) + '" selected>' + esc(currentRef + suffix) + '</option>';
    }
    return html;
  }

  function gwRenderSmartBannerHtml(query) {
    var v4 = window.DSH_V4;
    if (!query || !v4 || !v4.gateway || typeof v4.gateway.parseSmartPaste !== 'function') return '';
    var parsed = v4.gateway.parseSmartPaste(query);
    if (!parsed) return '';
    return '<div class="mgw-smart-banner" role="status">' +
      '<span class="mgw-smart-copy">已识别 <code>' + esc(parsed.sourceKind) + '</code>：<strong>' + esc(parsed.name) + '</strong> · <code>' + esc(parsed.baseURL) + '</code> · ' + esc(parsed.protocol) + '</span>' +
      '<span class="mgw-smart-actions">' +
        '<button type="button" class="mgw-btn-dark mgw-btn-xs" data-action="mgw-smart-import">一键添加为供应商</button>' +
        '<button type="button" class="mgw-link" data-action="mgw-smart-clear">清除</button>' +
      '</span>' +
    '</div>';
  }

  function billingTypeLabel(p) {
    if (p.builtin || p.billingType === 'hub') return '官方广场';
    if (p.kind === 'subscription' || p.billingType === 'plan') return '订阅账号';
    if (p.kind === 'local' || p.billingType === 'local') return '本机免 Key';
    if (p.kind === 'relay') return '聚合中转';
    return '按量 API';
  }

  /* ---- 1. 模型网关 · 供应商列表（优先级排序 / 分类添加 / 多 Key 池 / 测活筛选 / 高级折叠） ---- */
  function gwProvidersPage() {
    var gw = getV4Gateway();
    var providers = Array.isArray(gw.providers) ? gw.providers : [];
    var activeProviders = providers.filter(function (p) { return p.enabled !== false; });
    var disabledProviders = providers.filter(function (p) { return p.enabled === false; });
    var hostPort = String(gw.origin || ('http://localhost:' + (gw.port || 3425))).replace(/^https?:\/\//, '');
    var q = String(mgwUi.providerQuery || '').trim().toLowerCase();
    var isSmart = Boolean(q && window.DSH_V4 && window.DSH_V4.gateway && window.DSH_V4.gateway.parseSmartPaste(mgwUi.providerQuery));
    var hideAccounts = Boolean(gw.hideAccounts);
    var presetsMap = (window.DSH_V4 && window.DSH_V4.gateway && window.DSH_V4.gateway.PROVIDER_PRESETS) || {};
    var hasCustomAdvFn = (window.DSH_V4 && window.DSH_V4.gateway && typeof window.DSH_V4.gateway.hasCustomAdvanced === 'function')
      ? window.DSH_V4.gateway.hasCustomAdvanced
      : function () { return false; };

    var visibleActiveCount = 0;
    var visibleDisabledCount = 0;

    var addCat = mgwUi.addProviderCategory || 'vendor';
    var addCats = [
      ['subscription', '订阅账号（免 Key）'],
      ['vendor', '官方厂商 API'],
      ['relay', '聚合中转站'],
      ['local', '本机服务与自定义']
    ];
    var catPresetKeys = Object.keys(presetsMap).filter(function (k) {
      return presetsMap[k] && presetsMap[k].category === addCat;
    });
    var draft = mgwUi.addProviderDraft || {
      presetKey: '',
      kind: addCat,
      billingType: addCat === 'subscription' ? 'plan' : (addCat === 'local' ? 'local' : 'payg'),
      name: '',
      protocol: 'OpenAI 兼容',
      baseURL: 'https://api.example.com/v1',
      region: '',
      modelsText: '',
      apiKey: ''
    };
    var activePresetObj = draft.presetKey && presetsMap[draft.presetKey] ? presetsMap[draft.presetKey] : null;
    var isDraftSub = draft.kind === 'subscription' || draft.billingType === 'plan';
    var isDraftLocal = !isDraftSub && (draft.billingType === 'local' || (draft.kind === 'local' && draft.billingType !== 'payg'));

    var addFormHtml = mgwUi.addProviderOpen
      ? '<form class="mgw-inline-editor" data-mgw-add-provider-form autocomplete="off" onsubmit="return false">' +
          '<div class="mgw-inline-editor-head"><strong>添加供应商</strong><button type="button" class="mgw-link" data-action="mgw-close-add-provider">取消</button></div>' +
          '<div class="mgw-tabs mgw-tabs-compact" role="tablist" aria-label="供应商类型">' +
            addCats.map(function (c) {
              var sel = addCat === c[0];
              return '<button type="button" role="tab" aria-selected="' + String(sel) + '" class="mgw-tab' + (sel ? ' is-active' : '') + '" data-action="mgw-add-cat" data-cat="' + c[0] + '">' + c[1] + '</button>';
            }).join('') +
          '</div>' +
          '<div class="mgw-tpl-strip" aria-label="快捷预设">' +
            catPresetKeys.map(function (pk) {
              var pr = presetsMap[pk];
              var sel = draft.presetKey === pk;
              return '<button type="button" class="mgw-tpl-item' + (sel ? ' is-active' : '') + '" data-action="mgw-quick-preset" data-preset="' + esc(pk) + '">' + esc(pr.name) + '</button>';
            }).join('') +
          '</div>' +
          (activePresetObj && activePresetObj.note ? '<p class="mgw-muted" style="margin:0">' + esc(activePresetObj.note) + '</p>' : '') +
          '<div class="mgw-form-grid">' +
            '<label class="mgw-field"><span>供应商名称</span><input type="text" class="mgw-input" name="name" required placeholder="例如：DeepSeek 官方 / 公司内网模型" value="' + esc(draft.name || '') + '"></label>' +
            '<label class="mgw-field"><span>接口协议</span><select class="mgw-input" name="protocol">' +
              ['OpenAI 兼容', 'OpenAI Responses', 'Anthropic', 'Gemini 原生', '多协议'].map(function (proto) {
                return '<option value="' + esc(proto) + '"' + (draft.protocol === proto ? ' selected' : '') + '>' + esc(proto) + '</option>';
              }).join('') +
            '</select></label>' +
            (activePresetObj && activePresetObj.regions
              ? '<label class="mgw-field"><span>区域节点</span><select class="mgw-input" name="region" data-mgw-add-region>' +
                  '<option value="cn"' + (draft.region !== 'global' ? ' selected' : '') + '>中国区节点</option>' +
                  '<option value="global"' + (draft.region === 'global' ? ' selected' : '') + '>国际区节点</option>' +
                '</select></label>'
              : '') +
            '<label class="mgw-field"><span>接口地址 (Base URL)</span><input type="text" class="mgw-input mgw-mono" name="baseURL" required placeholder="https://api.example.com/v1" value="' + esc(draft.baseURL || '') + '"></label>' +
            (isDraftSub
              ? '<label class="mgw-field"><span>账号备注（免 Key，点击保存模拟授权登录）</span><input type="text" class="mgw-input" name="apiKey" autocomplete="off" placeholder="例如：个人 Pro 订阅 / 团队席位" value="' + esc(draft.apiKey || '') + '"></label>'
              : (isDraftLocal
                  ? '<label class="mgw-field"><span>本地凭据（本机服务默认免 Key）</span><input type="text" class="mgw-input mgw-mono" name="apiKey" autocomplete="off" placeholder="可留空" value="' + esc(draft.apiKey || '') + '"></label>'
                  : '<label class="mgw-field mgw-field-span2"><span>API Key（支持逗号或换行一次粘贴多把 Key）</span><textarea class="mgw-input mgw-mono mgw-textarea-sm" name="apiKey" rows="2" placeholder="sk-...&#10;sk-...">' + esc(draft.apiKey || '') + '</textarea></label>')) +
            '<label class="mgw-field mgw-field-span2"><span>可用模型（逗号分隔）</span><input type="text" class="mgw-input mgw-mono" name="modelsText" placeholder="例如：deepseek-v4-pro, deepseek-chat" value="' + esc(draft.modelsText || '') + '"></label>' +
          '</div>' +
          '<div class="mgw-inline-editor-foot">' +
            '<span class="mgw-muted">支持顶部搜索框直接粘贴 <code>curl</code> / <code>.env</code> 或多行密钥自动识别。</span>' +
            '<div class="mgw-foot-btns">' +
              '<button type="button" class="mgw-btn" data-action="mgw-close-add-provider">取消</button>' +
              '<button type="submit" class="mgw-btn-dark" data-action="mgw-save-add-provider">' + (isDraftSub ? '授权登录并添加' : '保存供应商') + '</button>' +
            '</div>' +
          '</div>' +
        '</form>'
      : '';

    var discoverBannerHtml = (!gw.discoveredImportsDismissed && providers.length <= 2)
      ? '<div class="mgw-discover-bar" role="status">' +
          '<span class="mgw-discover-copy">检测到本机已有工具配置（DeepSeek / Anthropic 上游凭据），可直接导入供应商列表</span>' +
          '<span class="mgw-smart-actions">' +
            '<button type="button" class="mgw-link is-underline" data-action="mgw-import-local">一键导入</button>' +
            '<button type="button" class="mgw-link" data-action="mgw-dismiss-local">忽略</button>' +
          '</span>' +
        '</div>'
      : '';

    function renderProviderEditorRow(p, hiddenAttr) {
      var editDraft = (mgwUi.editProviderDraft && mgwUi.editProviderDraft.providerId === p.id) ? mgwUi.editProviderDraft : null;
      var models = Array.isArray(p.models) ? p.models : [];
      var editModelsText = (editDraft && typeof editDraft.modelsText === 'string') ? editDraft.modelsText : models.join(', ');
      var draftModelsList = editModelsText.split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
      var selectModels = draftModelsList.length ? draftModelsList : models;
      var defModel = (editDraft && editDraft.defaultModel && selectModels.indexOf(editDraft.defaultModel) >= 0)
        ? editDraft.defaultModel
        : (p.defaultModel || selectModels[0] || '—');
      var editName = (editDraft && typeof editDraft.name === 'string') ? editDraft.name : (p.name || '');
      var editProtocol = (editDraft && typeof editDraft.protocol === 'string') ? editDraft.protocol : (p.protocol || 'OpenAI 兼容');
      var editBaseURL = (editDraft && typeof editDraft.baseURL === 'string') ? editDraft.baseURL : (p.baseURL || '');
      var keys = Array.isArray(p.keys) ? p.keys : [];
      var health = (p.modelHealth && typeof p.modelHealth === 'object') ? p.modelHealth : {};
      var failedModelsCount = selectModels.filter(function (m) {
        return Object.prototype.hasOwnProperty.call(health, m) && health[m] === 'failed';
      }).length;
      var isFailingKeyFn = (window.DSH_V4 && window.DSH_V4.gateway && typeof window.DSH_V4.gateway.isFailingKey === 'function')
        ? window.DSH_V4.gateway.isFailingKey
        : function (k) { return Boolean(k && (k.status === 'failed' || k.status === 'invalid')); };
      var failingKeysCount = keys.filter(isFailingKeyFn).length;
      var adv = Object.assign({}, p.advanced || {});
      if (editDraft) {
        if (editDraft.adv_strategy != null) adv.strategy = editDraft.adv_strategy;
        if (editDraft.adv_stays != null) adv.stays = editDraft.adv_stays;
        if (editDraft.adv_concurrency != null) adv.concurrency = editDraft.adv_concurrency;
        if (editDraft.adv_rpm != null) adv.rpm = editDraft.adv_rpm;
        if (editDraft.adv_priceRate != null) adv.priceRate = editDraft.adv_priceRate;
        if (editDraft.adv_proxyUrl != null) adv.proxyUrl = editDraft.adv_proxyUrl;
        if (editDraft.adv_extraHeaders != null) adv.extraHeaders = editDraft.adv_extraHeaders;
      }
      var advOpen = hasCustomAdvFn({ advanced: adv });

      var showKeysPool = !p.builtin && (p.kind !== 'local' || keys.length > 0);
      var keysPoolHtml = showKeysPool
        ? '<div class="mgw-subbox">' +
            '<div class="mgw-subbox-head">' +
              '<span>' + (p.kind === 'subscription' ? '已登录账号' : 'API Key 凭据池') + '（' + keys.length + ' 组 · 按顺序优先调度）</span>' +
              (failingKeysCount > 0 ? '<button type="button" class="mgw-link is-danger" data-action="mgw-clean-keys" data-provider-id="' + esc(p.id) + '">清理失效 Key (' + failingKeysCount + ')</button>' : '') +
            '</div>' +
            '<div class="mgw-keypool-list">' + keys.map(function (k, kIdx) {
              var kFail = isFailingKeyFn(k);
              var kOff = k.enabled === false || k.status === 'disabled';
              var kRest = k.status === 'resting';
              var kDot = kFail ? 'is-rose' : (kRest ? 'is-amber' : (kOff ? 'is-muted' : 'is-green'));
              var kMaskDisplay = hideAccounts ? '••••（隐私已隐藏）' : (k.masked || k.id);
              return '<div class="mgw-keypool-row' + (kOff ? ' is-off' : '') + '">' +
                '<span class="mgw-keypool-main">' +
                  '<span class="mgw-dot ' + kDot + '" aria-hidden="true"></span>' +
                  '<span class="mgw-mono">' + esc(kMaskDisplay) + '</span>' +
                  (kIdx === 0 ? '<span class="mgw-inline-note">优先</span>' : '') +
                  (k.restNote ? '<span class="mgw-muted">· ' + esc(k.restNote) + '</span>' : '') +
                '</span>' +
                '<span class="mgw-keypool-ops">' +
                  (p.kind !== 'subscription'
                    ? '<select class="mgw-mini-select" data-mgw-key-proto data-provider-id="' + esc(p.id) + '" data-key-id="' + esc(k.id) + '" aria-label="单 Key 协议绑定">' +
                        [['any', '任意协议'], ['chat', 'OpenAI Chat'], ['responses', 'Responses'], ['anthropic', 'Anthropic'], ['gemini', 'Gemini']].map(function (op) {
                          return '<option value="' + op[0] + '"' + ((k.protocol || 'any') === op[0] ? ' selected' : '') + '>' + op[1] + '</option>';
                        }).join('') +
                      '</select>'
                    : '') +
                  (kRest ? '<button type="button" class="mgw-link is-underline" data-action="mgw-unrest-key" data-provider-id="' + esc(p.id) + '" data-key-id="' + esc(k.id) + '">立即重试</button>' : '') +
                  (kIdx > 0 ? '<button type="button" class="mgw-link" data-action="mgw-key-first" data-provider-id="' + esc(p.id) + '" data-key-id="' + esc(k.id) + '">置顶</button>' : '') +
                  '<button type="button" class="mgw-link" data-action="mgw-key-pause" data-provider-id="' + esc(p.id) + '" data-key-id="' + esc(k.id) + '" data-mode="' + (kOff || kRest || kFail ? 'on' : '1h') + '">' + (kOff || kRest || kFail ? '启用' : '暂停 1h') + '</button>' +
                  (keys.length > 1 ? '<button type="button" class="mgw-link is-danger" data-action="mgw-key-remove" data-provider-id="' + esc(p.id) + '" data-key-id="' + esc(k.id) + '">删除</button>' : '') +
                '</span>' +
              '</div>';
            }).join('') + '</div>' +
            '<div class="mgw-inline-form-full" style="margin-top:6px">' +
              '<input type="text" class="mgw-input mgw-mono" data-mgw-add-keys-input="' + esc(p.id) + '" placeholder="' + (p.kind === 'subscription' ? '输入账号备注追加登录（逗号分隔）' : '粘贴追加 API Key（支持逗号分隔多把 Key）') + '">' +
              '<button type="button" class="mgw-btn" data-action="mgw-add-keys" data-provider-id="' + esc(p.id) + '">+ 追加</button>' +
            '</div>' +
          '</div>'
        : '';

      var modelChipsHtml = '<div class="mgw-subbox">' +
        '<div class="mgw-subbox-head">' +
          '<span>模型列表与测活（共 ' + selectModels.length + ' 个' + (failedModelsCount ? (' · ' + failedModelsCount + ' 项异常') : '') + '）</span>' +
          '<span class="mgw-smart-actions">' +
            (!p.builtin ? '<button type="button" class="mgw-link" data-action="mgw-fetch-models" data-provider-id="' + esc(p.id) + '">拉取模型</button>' : '') +
            '<button type="button" class="mgw-link" data-action="mgw-test-models" data-provider-id="' + esc(p.id) + '">批量测活</button>' +
            (failedModelsCount > 0 ? '<button type="button" class="mgw-link is-underline" data-action="mgw-working-only" data-provider-id="' + esc(p.id) + '">仅保留可用</button>' : '') +
          '</span>' +
        '</div>' +
        '<div class="mgw-tpl-strip">' + selectModels.map(function (m) {
          var st = Object.prototype.hasOwnProperty.call(health, m) ? health[m] : '';
          var dot = st === 'failed' ? 'is-rose' : (st === 'ok' ? 'is-green' : 'is-muted');
          var isDef = m === defModel;
          return '<span class="mgw-model-chip' + (st === 'failed' ? ' is-failed' : '') + '">' +
            '<span class="mgw-dot ' + dot + '" aria-hidden="true"></span>' +
            '<span class="mgw-mono">' + esc(m) + '</span>' +
            (isDef ? '<span class="mgw-inline-note">默认</span>' : '') +
            (selectModels.length > 1 ? '<button type="button" class="mgw-chip-x" data-action="mgw-toggle-model" data-provider-id="' + esc(p.id) + '" data-model="' + esc(m) + '" aria-label="移除模型 ' + esc(m) + '">×</button>' : '') +
          '</span>';
        }).join('') + '</div>' +
      '</div>';

      var advHtml = '<details class="mgw-disclosure mgw-adv-fold"' + (advOpen ? ' open' : '') + '>' +
        '<summary><span class="mgw-disclosure-caret" aria-hidden="true">' + icon('triangle-right-fill', 9) + '</span><span>高级设置（路由策略 / 粘性 / 限流与代理' + (advOpen ? ' · 已自定义' : '') + '）</span></summary>' +
        '<div class="mgw-disclosure-body">' +
          '<div class="mgw-form-grid">' +
            '<label class="mgw-field"><span>多 Key 路由策略</span><select class="mgw-input" name="adv_strategy">' +
              [['quota_first', '额度优先（默认）'], ['in_order', '按列表顺序'], ['in_turn', '轮询均衡'], ['speed_first', '最低延迟优先'], ['by_weight', '按权重分配']].map(function (s) {
                return '<option value="' + s[0] + '"' + ((adv.strategy || 'quota_first') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
              }).join('') +
            '</select></label>' +
            '<label class="mgw-field"><span>会话粘性 (Stays)</span><select class="mgw-input" name="adv_stays">' +
              [['auto', '自动（默认）'], ['session', '会话级粘性'], ['turn', '单轮粘性'], ['off', '关闭']].map(function (s) {
                return '<option value="' + s[0] + '"' + ((adv.stays || 'auto') === s[0] ? ' selected' : '') + '>' + s[1] + '</option>';
              }).join('') +
            '</select></label>' +
            '<label class="mgw-field"><span>并发上限</span><input type="number" min="1" max="64" class="mgw-input mgw-mono" name="adv_concurrency" value="' + esc(adv.concurrency != null ? adv.concurrency : 8) + '"></label>' +
            '<label class="mgw-field"><span>RPM 限制</span><input type="number" min="1" max="2000" class="mgw-input mgw-mono" name="adv_rpm" value="' + esc(adv.rpm != null ? adv.rpm : 60) + '"></label>' +
            '<label class="mgw-field"><span>价格倍率</span><input type="number" step="0.1" min="0" max="10" class="mgw-input mgw-mono" name="adv_priceRate" value="' + esc(adv.priceRate != null ? adv.priceRate : 1) + '"></label>' +
            '<label class="mgw-field"><span>专属代理 URL（留空跟随全局）</span><input type="text" class="mgw-input mgw-mono" name="adv_proxyUrl" placeholder="http://localhost:7890" value="' + esc(adv.proxyUrl || '') + '"></label>' +
            '<label class="mgw-field mgw-field-span2"><span>额外 HTTP Headers（JSON 或 Key: Value）</span><input type="text" class="mgw-input mgw-mono" name="adv_extraHeaders" placeholder="X-Custom-Header: value" value="' + esc(adv.extraHeaders || '') + '"></label>' +
          '</div>' +
        '</div>' +
      '</details>';

      var basicFields = p.builtin
        ? '<div class="mgw-form-grid">' +
            '<label class="mgw-field"><span>默认模型</span><select class="mgw-input mgw-mono" name="defaultModel">' + selectModels.map(function (m) {
              return '<option value="' + esc(m) + '"' + (m === defModel ? ' selected' : '') + '>' + esc(m) + '</option>';
            }).join('') + '</select></label>' +
            '<label class="mgw-field mgw-field-span2"><span>广场启用模型列表（逗号分隔）</span><input type="text" class="mgw-input mgw-mono" name="modelsText" value="' + esc(editModelsText) + '"></label>' +
          '</div>'
        : '<div class="mgw-form-grid">' +
            '<label class="mgw-field"><span>供应商名称</span><input type="text" class="mgw-input" name="name" value="' + esc(editName) + '"></label>' +
            '<label class="mgw-field"><span class="mgw-field-head"><span>接口协议</span><button type="button" class="mgw-link is-underline" data-action="mgw-detect-proto" data-provider-id="' + esc(p.id) + '">自动探测协议</button></span><select class="mgw-input" name="protocol">' +
              ['OpenAI 兼容', 'OpenAI Responses', 'Anthropic', 'Gemini 原生', 'OpenAI 兼容 / Anthropic', 'OpenAI Responses / Chat', 'OpenAI 兼容（本机）', '多协议'].map(function (proto) {
                return '<option value="' + esc(proto) + '"' + (editProtocol === proto ? ' selected' : '') + '>' + esc(proto) + '</option>';
              }).join('') +
            '</select></label>' +
            '<label class="mgw-field"><span>接口地址 (Base URL)</span><input type="text" class="mgw-input mgw-mono" name="baseURL" value="' + esc(editBaseURL) + '"></label>' +
            '<label class="mgw-field"><span>默认模型</span><select class="mgw-input mgw-mono" name="defaultModel">' + selectModels.map(function (m) {
              return '<option value="' + esc(m) + '"' + (m === defModel ? ' selected' : '') + '>' + esc(m) + '</option>';
            }).join('') + '</select></label>' +
            '<label class="mgw-field mgw-field-span2"><span>可用模型（逗号分隔）</span><input type="text" class="mgw-input mgw-mono" name="modelsText" value="' + esc(editModelsText) + '"></label>' +
          '</div>';

      var footerHtml = p.builtin
        ? '<div class="mgw-inline-editor-foot">' +
            '<span class="mgw-muted">SpeedBear 模型广场为默认内置供应商，支持一键聚合调用主流官方模型。</span>' +
            '<div class="mgw-foot-btns">' +
              '<button type="button" class="mgw-btn" data-action="mgw-edit-provider" data-provider-id="' + esc(p.id) + '">取消</button>' +
              '<button type="submit" class="mgw-btn-dark" data-action="mgw-save-edit-provider" data-provider-id="' + esc(p.id) + '">保存更改</button>' +
            '</div>' +
          '</div>'
        : '<div class="mgw-inline-editor-foot">' +
            '<button type="button" class="mgw-link is-danger" data-action="mgw-remove-provider" data-provider-id="' + esc(p.id) + '">删除供应商</button>' +
            '<div class="mgw-foot-btns">' +
              '<button type="button" class="mgw-btn" data-action="mgw-edit-provider" data-provider-id="' + esc(p.id) + '">取消</button>' +
              '<button type="submit" class="mgw-btn-dark" data-action="mgw-save-edit-provider" data-provider-id="' + esc(p.id) + '">保存更改</button>' +
            '</div>' +
          '</div>';

      return '<tr class="mgw-inline-row"' + hiddenAttr + '><td colspan="5">' +
        '<form class="mgw-inline-editor is-embedded" data-mgw-edit-provider-form="' + esc(p.id) + '" autocomplete="off" onsubmit="return false">' +
          basicFields + keysPoolHtml + modelChipsHtml + advHtml + footerHtml +
        '</form>' +
      '</td></tr>';
    }

    function renderProviderRow(p, idx, totalInList, isDisabledSection) {
      var isOff = p.enabled === false;
      var isEditing = mgwUi.editingProviderId === p.id;
      var models = Array.isArray(p.models) ? p.models : [];
      var defModel = p.defaultModel || models[0] || '—';
      var otherModels = models.filter(function (m) { return m !== defModel; });
      var keys = Array.isArray(p.keys) ? p.keys : [];
      var restingKey = keys.find(function (k) { return k.status === 'resting'; }) || null;
      var dotCls = isOff ? 'is-muted' : (restingKey ? 'is-amber' : 'is-green');
      var statusText = isOff ? '已停用' : (restingKey ? (restingKey.restNote || '部分凭据冷却中') : ('已连接 · ' + (p.latencyMs || 180) + 'ms'));
      var keyMaskDisplay = hideAccounts
        ? (p.builtin ? '••••（隐私已隐藏）' : (keys.length > 1 ? ('•••• 等 ' + keys.length + ' 组 Key') : '••••（隐私已隐藏）'))
        : (p.apiKeyMasked || p.note || '');

      var hayStr = [p.name, p.sourceLabel, p.protocol, p.baseURL, models.join(' '), p.note, billingTypeLabel(p)].join(' ').toLowerCase();
      var matchesQuery = !q || isSmart || hayStr.indexOf(q) >= 0;
      if (!isDisabledSection && matchesQuery) visibleActiveCount += 1;
      if (isDisabledSection && matchesQuery) visibleDisabledCount += 1;
      var hiddenAttr = matchesQuery ? '' : ' hidden';

      var ops = [];
      if (!isDisabledSection && totalInList > 1) {
        ops.push('<button type="button" class="mgw-link mgw-icon-link" data-action="mgw-move-provider" data-provider-id="' + esc(p.id) + '" data-dir="-1"' + (idx === 0 ? ' disabled' : '') + ' aria-label="上移 ' + esc(p.name) + ' 优先级">↑</button>');
        ops.push('<button type="button" class="mgw-link mgw-icon-link" data-action="mgw-move-provider" data-provider-id="' + esc(p.id) + '" data-dir="1"' + (idx === totalInList - 1 ? ' disabled' : '') + ' aria-label="下移 ' + esc(p.name) + ' 优先级">↓</button>');
      }
      if (!p.isDefault && !isOff) {
        ops.push('<button type="button" class="mgw-link" data-action="mgw-default-provider" data-provider-id="' + esc(p.id) + '">设为默认</button>');
      }
      if (!isOff) {
        ops.push('<button type="button" class="mgw-link" data-action="mgw-test-provider" data-provider-id="' + esc(p.id) + '">测活</button>');
      }
      if (!p.builtin) {
        ops.push('<button type="button" class="mgw-link" data-action="mgw-toggle-provider" data-provider-id="' + esc(p.id) + '">' + (isOff ? '启用' : '停用') + '</button>');
      }
      ops.push('<button type="button" class="mgw-link' + (isEditing ? ' is-underline' : '') + '" data-action="mgw-edit-provider" data-provider-id="' + esc(p.id) + '">' + (isEditing ? '收起' : (p.builtin ? '配置模型' : '编辑')) + '</button>');

      var rowMain = '<tr data-mgw-provider-row="' + esc(p.id) + '" data-mgw-hay="' + esc(hayStr) + '" class="' + (isOff ? 'is-muted-row' : '') + (isEditing ? ' is-selected-row' : '') + '"' + hiddenAttr + '>' +
        '<td>' +
          '<div class="mgw-name-line">' +
            (!isDisabledSection ? '<span class="mgw-rank mgw-mono">#' + (idx + 1) + '</span>' : '') +
            '<span class="mgw-cell-strong">' + esc(p.name) + '</span>' +
            (p.isDefault ? '<span class="mgw-inline-note">默认</span>' : '') +
          '</div>' +
          '<span class="mgw-cell-sub">' + esc(billingTypeLabel(p)) + (keys.length > 1 ? (' · ' + keys.length + ' 组凭据') : '') + (p.region ? (' · ' + (p.region === 'global' ? '国际区' : '中国区')) : '') + '</span>' +
        '</td>' +
        '<td>' +
          '<span>' + esc(p.protocol || 'OpenAI 兼容') + '</span>' +
          '<span class="mgw-cell-sub mgw-mono">' + esc(p.baseURL || '') + '</span>' +
        '</td>' +
        '<td>' +
          '<span class="mgw-mono">' + esc(defModel) + '</span>' + (models.length > 1 ? '<span class="mgw-muted"> · 共 ' + models.length + ' 个</span>' : '') +
          (otherModels.length ? '<span class="mgw-cell-sub mgw-mono">' + esc(otherModels.slice(0, 3).join(' / ') + (otherModels.length > 3 ? ' …' : '')) + '</span>' : '') +
        '</td>' +
        '<td>' +
          '<div class="mgw-key-line"><span class="mgw-dot ' + dotCls + '" aria-hidden="true"></span><span>' + esc(statusText) + '</span>' +
            (restingKey ? '<button type="button" class="mgw-link is-underline" data-action="mgw-unrest-key" data-provider-id="' + esc(p.id) + '" data-key-id="' + esc(restingKey.id) + '">立即重试</button>' : '') +
          '</div>' +
          '<span class="mgw-cell-sub">' + esc(keyMaskDisplay) + '</span>' +
        '</td>' +
        '<td class="mgw-actions-cell">' + ops.join('') + '</td>' +
      '</tr>';

      return isEditing ? (rowMain + renderProviderEditorRow(p, hiddenAttr)) : rowMain;
    }

    var activeRowsHtml = activeProviders.map(function (p, idx) {
      return renderProviderRow(p, idx, activeProviders.length, false);
    }).join('');

    var disabledRowsHtml = disabledProviders.map(function (p, idx) {
      return renderProviderRow(p, idx, disabledProviders.length, true);
    }).join('');
    var openDisabledInitially = disabledProviders.some(function (p) { return p.id === mgwUi.editingProviderId; }) || Boolean(q && !isSmart && visibleDisabledCount > 0);
    var disabledSectionHtml = disabledProviders.length
      ? '<details class="mgw-disclosure" data-mgw-disabled-providers' + (openDisabledInitially ? ' open' : '') + '>' +
          '<summary><span class="mgw-disclosure-caret" aria-hidden="true">' + icon('triangle-right-fill', 9) + '</span><span>已停用 (' + disabledProviders.length + ')</span></summary>' +
          '<div class="mgw-disclosure-body">' +
            '<div class="mgw-table-wrap"><table class="mgw-table mgw-table-providers">' +
              '<tbody>' + disabledRowsHtml + '</tbody>' +
            '</table></div>' +
          '</div>' +
        '</details>'
      : '';

    var quickLinks = [
      ['sub-claude', 'Claude 订阅'],
      ['sub-codex', 'Codex 订阅'],
      ['deepseek', 'DeepSeek'],
      ['openai', 'OpenAI'],
      ['anthropic', 'Anthropic'],
      ['openrouter', 'OpenRouter'],
      ['bailian', '阿里云百炼'],
      ['ollama', 'Ollama 本机'],
      ['custom', '自定义接口']
    ];

    return '<section class="mgw-page" data-mgw-page="gw-providers" aria-label="供应商列表">' +
      '<header class="mgw-head">' +
        '<div class="mgw-head-left">' +
          '<h2 class="mgw-title">供应商列表</h2>' +
          '<span class="mgw-subtitle"><span class="mgw-dot ' + (gw.enabled && gw.state !== 'unavailable' ? 'is-green' : 'is-amber') + '" aria-hidden="true"></span>' + esc(hostPort) + ' · 已启用 ' + activeProviders.length + ' 个（排序即裸模型解析优先级）</span>' +
        '</div>' +
        '<div class="mgw-head-actions">' +
          '<button type="button" class="mgw-btn' + (hideAccounts ? ' is-active-btn' : '') + '" data-action="mgw-toggle-hide-accounts" aria-pressed="' + String(hideAccounts) + '">' + (hideAccounts ? '已隐藏账号' : '隐藏账号') + '</button>' +
          '<button type="button" class="mgw-btn-dark" data-action="mgw-open-add-provider">+ 添加供应商</button>' +
        '</div>' +
      '</header>' +
      '<div class="mgw-search-wrap">' +
        '<label class="mgw-search">' +
          icon('search-outline', 14) +
          '<input type="text" data-mgw-search placeholder="搜索供应商或模型，也可以直接粘贴 API Key / 多行 Key / curl / .env 自动识别…" aria-label="搜索供应商或粘贴配置自动识别" value="' + esc(mgwUi.providerQuery || '') + '">' +
        '</label>' +
        '<div data-mgw-smart-banner>' + gwRenderSmartBannerHtml(mgwUi.providerQuery) + '</div>' +
      '</div>' +
      discoverBannerHtml +
      addFormHtml +
      '<div class="mgw-table-wrap"><table class="mgw-table mgw-table-providers">' +
        '<thead><tr><th>供应商（优先级）</th><th>协议与接口</th><th>可用模型</th><th>状态与凭据</th><th>操作</th></tr></thead>' +
        '<tbody>' + activeRowsHtml + '</tbody>' +
      '</table></div>' +
      '<p class="mgw-empty" data-mgw-provider-empty' + (visibleActiveCount ? ' hidden' : '') + '>没有匹配的已启用供应商，可清空搜索或点击右上角「+ 添加供应商」。</p>' +
      disabledSectionHtml +
      '<footer class="mgw-footer">' +
        '<div class="mgw-preset-line"><span class="mgw-muted">快捷添加：</span>' + quickLinks.map(function (pr, idx) {
          return (idx ? '<span class="mgw-sep">·</span>' : '') + '<button type="button" class="mgw-link" data-action="mgw-quick-preset" data-preset="' + pr[0] + '">' + pr[1] + '</button>';
        }).join('') + '</div>' +
      '</footer>' +
    '</section>';
  }

  /* ---- 2. 模型网关 · Agent 接入（本机自动发现 / 三段分组 / Drift 自愈 / 详情多角色 / Profiles） ---- */
  function gwAgentsPage() {
    var gw = getV4Gateway();
    var templates = (window.DSH_V4 && window.DSH_V4.gateway && Array.isArray(window.DSH_V4.gateway.AGENT_TEMPLATES))
      ? window.DSH_V4.gateway.AGENT_TEMPLATES
      : [];
    var allAgents = Array.isArray(gw.agents) ? gw.agents : [];
    var configuredAgents = allAgents.filter(function (a) { return a.configured && !a.hidden; });
    var notSetupAgents = allAgents.filter(function (a) { return !a.configured && !a.hidden; });
    var hiddenAgents = allAgents.filter(function (a) { return a.hidden; });
    var connectedCount = configuredAgents.filter(function (a) { return a.connected; }).length;
    var favs = Array.isArray(gw.favoriteModels) ? gw.favoriteModels : [];
    var profiles = Array.isArray(gw.profiles) ? gw.profiles : [];

    var draft = mgwUi.addAgentDraft || {
      templateId: 'custom',
      name: '',
      protocol: 'OpenAI 兼容',
      configPath: 'API 接入配置',
      modelRef: 'speedbear-hub/deepseek-v4-pro',
      memoryShared: true
    };
    var activeTpl = templates.find(function (t) { return t.id === draft.templateId; }) || templates[0] || null;

    var quickStartHtml = connectedCount === 0
      ? '<div class="mgw-discover-bar" role="status">' +
          '<div class="mgw-quickstart-copy">' +
            '<strong>快速起步：</strong>' +
            '<span>1. <button type="button" class="mgw-link is-underline" data-action="settings-tab" data-tab="gw-providers">确认模型供应商</button></span>' +
            '<span class="mgw-sep">→</span>' +
            '<span>2. 一键连接本机已发现工具：</span>' +
            allAgents.filter(function (a) { return a.detected && !a.hidden; }).slice(0, 5).map(function (a) {
              return '<button type="button" class="mgw-tpl-item" data-action="mgw-connect-agent" data-agent-id="' + esc(a.id) + '" data-connect="true">' + esc(a.name) + '</button>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    var addAgentHtml = mgwUi.addAgentOpen
      ? '<form class="mgw-inline-editor" data-mgw-add-agent-form autocomplete="off" onsubmit="return false">' +
          '<div class="mgw-inline-editor-head"><strong>自定义 Agent 接入</strong><button type="button" class="mgw-link" data-action="mgw-close-add-agent">取消</button></div>' +
          '<div class="mgw-tpl-strip" role="listbox" aria-label="选择模版">' +
            templates.map(function (t) {
              var sel = draft.templateId === t.id;
              return '<button type="button" role="option" aria-selected="' + String(sel) + '" class="mgw-tpl-item' + (sel ? ' is-active' : '') + '" data-action="mgw-pick-agent-tpl" data-tpl-id="' + esc(t.id) + '">' + esc(t.name) + '</button>';
            }).join('') +
          '</div>' +
          (activeTpl ? '<p class="mgw-muted" style="margin:0">' + esc(activeTpl.desc) + '</p>' : '') +
          '<div class="mgw-form-grid">' +
            '<label class="mgw-field"><span>Agent 名称</span><input type="text" class="mgw-input" name="name" required value="' + esc(draft.name || '') + '" placeholder="例如：自研 CLI / 团队内部工具"></label>' +
            '<label class="mgw-field"><span>主力模型（来自供应商列表）</span><select class="mgw-input" name="modelRef">' + gwModelSelectOptions(gw, draft.modelRef) + '</select></label>' +
            '<label class="mgw-field"><span>配置文件 / 接入路径</span><input type="text" class="mgw-input mgw-mono" name="configPath" value="' + esc(draft.configPath || '') + '"></label>' +
          '</div>' +
          '<div class="mgw-inline-editor-foot">' +
            '<label class="mgw-check-inline"><input type="checkbox" name="memoryShared"' + (draft.memoryShared !== false ? ' checked' : '') + '><span>允许读取本地记忆上下文</span></label>' +
            '<div class="mgw-foot-btns">' +
              '<button type="button" class="mgw-btn" data-action="mgw-close-add-agent">取消</button>' +
              '<button type="submit" class="mgw-btn-dark" data-action="mgw-save-add-agent">添加并连接</button>' +
            '</div>' +
          '</div>' +
        '</form>'
      : '';

    var configuredRowsHtml = configuredAgents.map(function (ag, idx) {
      var isConnected = Boolean(ag.connected);
      var isDrift = Boolean(ag.drift && isConnected);
      var showDetails = mgwUi.detailsAgentId === ag.id;
      var showSnippet = mgwUi.snippetAgentId === ag.id;
      var showDriftHelp = mgwUi.driftHelpAgentId === ag.id;
      var refParts = String(ag.modelRef || '').split('/');
      var boundProv = (gw.providers || []).find(function (p) { return p.id === refParts[0]; });
      var boundModel = refParts.slice(1).join('/');
      var bindingBroken = !boundProv || boundProv.enabled === false || (Array.isArray(boundProv.models) && boundProv.models.length && boundProv.models.indexOf(boundModel) < 0);
      var isFav = favs.indexOf(ag.modelRef) >= 0;

      var dotCls = !isConnected ? 'is-muted' : ((isDrift || bindingBroken) ? 'is-amber' : 'is-green');
      var statusText = !isConnected
        ? '未连接'
        : (bindingBroken
            ? (boundProv && boundProv.enabled === false ? '供应商已停用' : '模型待重选')
            : (isDrift ? '配置漂移' : '已连接'));

      var snippetText = (window.DSH_V4 && window.DSH_V4.gateway && typeof window.DSH_V4.gateway.buildAgentConfigSnippet === 'function')
        ? window.DSH_V4.gateway.buildAgentConfigSnippet(ag)
        : '';

      var mainTr = '<tr data-mgw-agent-row="' + esc(ag.id) + '" class="' + (!isConnected ? 'is-muted-row' : '') + ((showDetails || showSnippet) ? ' is-selected-row' : '') + '">' +
        '<td>' +
          '<div class="mgw-name-line">' +
            '<span class="mgw-cell-strong">' + esc(ag.name) + '</span>' +
            (ag.installedVersion ? '<span class="mgw-muted mgw-mono">v' + esc(ag.installedVersion) + '</span>' : '') +
          '</div>' +
          '<span class="mgw-cell-sub">' + esc(ag.category || '自定义') + (ag.viaGateway === false ? ' · 直连' : '') + (ag.memoryShared ? ' · 共享记忆' : '') + '</span>' +
        '</td>' +
        '<td>' +
          '<div class="mgw-key-line">' +
            '<span class="mgw-dot ' + dotCls + '" aria-hidden="true"></span>' +
            '<span>' + esc(statusText) + '</span>' +
            (isDrift ? '<button type="button" class="mgw-link is-underline" data-action="mgw-reapply-drift" data-agent-id="' + esc(ag.id) + '">重新应用</button><button type="button" class="mgw-link" data-action="mgw-toggle-drift-help" data-agent-id="' + esc(ag.id) + '">排查</button>' : '') +
          '</div>' +
          '<span class="mgw-cell-sub mgw-mono">' + esc(ag.configPath || '') + '</span>' +
        '</td>' +
        '<td>' +
          '<div class="mgw-model-pick-row">' +
            '<span class="mgw-select-wrap mgw-select-full"><select class="mgw-select" data-mgw-agent-model="' + esc(ag.id) + '" aria-label="' + esc(ag.name) + ' 主力模型">' +
              gwModelSelectOptions(gw, ag.modelRef) +
            '</select>' + icon('chevron-down-outline', 11) + '</span>' +
            '<button type="button" class="mgw-star-btn' + (isFav ? ' is-starred' : '') + '" data-action="mgw-toggle-fav" data-model-ref="' + esc(ag.modelRef) + '" aria-pressed="' + String(isFav) + '" title="' + (isFav ? '取消收藏该模型' : '收藏该模型') + '" aria-label="' + (isFav ? '取消收藏模型' : '收藏模型') + '">' + (isFav ? '★' : '☆') + '</button>' +
          '</div>' +
        '</td>' +
        '<td class="mgw-actions-cell">' +
          (configuredAgents.length > 1
            ? '<button type="button" class="mgw-link mgw-icon-link" data-action="mgw-move-agent" data-agent-id="' + esc(ag.id) + '" data-dir="-1"' + (idx === 0 ? ' disabled' : '') + ' aria-label="上移 ' + esc(ag.name) + '">↑</button>' +
              '<button type="button" class="mgw-link mgw-icon-link" data-action="mgw-move-agent" data-agent-id="' + esc(ag.id) + '" data-dir="1"' + (idx === configuredAgents.length - 1 ? ' disabled' : '') + ' aria-label="下移 ' + esc(ag.name) + '">↓</button>'
            : '') +
          '<button type="button" class="mgw-link" data-action="mgw-apply-agent" data-agent-id="' + esc(ag.id) + '">测试</button>' +
          '<button type="button" class="mgw-link' + (showDetails ? ' is-underline' : '') + '" data-action="mgw-toggle-agent-details" data-agent-id="' + esc(ag.id) + '">' + (showDetails ? '收起' : '详情') + '</button>' +
          '<button type="button" class="mgw-link' + (showSnippet ? ' is-underline' : '') + '" data-action="mgw-toggle-snippet" data-agent-id="' + esc(ag.id) + '">' + (showSnippet ? '收起代码' : '配置') + '</button>' +
        '</td>' +
        '<td class="is-right mgw-switch-cell" data-col-label="接管配置">' +
          '<button type="button" class="st-switch mgw-switch-sm" role="switch" aria-checked="' + String(isConnected) + '" aria-label="接管 ' + esc(ag.name) + ' 配置" data-action="mgw-connect-agent" data-agent-id="' + esc(ag.id) + '"><span></span></button>' +
        '</td>' +
      '</tr>';

      var extraRows = '';
      if (isDrift && showDriftHelp) {
        extraRows += '<tr class="mgw-inline-row"><td colspan="5">' +
          '<div class="mgw-alert is-amber" role="status">' +
            '<div class="mgw-alert-body">' +
              '<strong>配置漂移诊断</strong>' +
              '<p>' + esc(ag.driftReason || '外部工具配置文件被修改，与本地网关当前设定不一致。') + '</p>' +
            '</div>' +
            '<button type="button" class="mgw-btn-dark mgw-btn-xs" data-action="mgw-reapply-drift" data-agent-id="' + esc(ag.id) + '">一键重新应用</button>' +
          '</div>' +
        '</td></tr>';
      }

      if (showDetails) {
        extraRows += '<tr class="mgw-inline-row"><td colspan="5">' +
          '<form class="mgw-inline-editor is-embedded" data-mgw-agent-details-form="' + esc(ag.id) + '" autocomplete="off" onsubmit="return false">' +
            '<div class="mgw-inline-editor-head"><strong>' + esc(ag.name) + ' · 角色模型与接入详情</strong><span class="mgw-muted">' + esc(ag.updatedAt || '') + (ag.backupConfig && ag.backupConfig.modelRef ? (' · 原配置备份：' + esc(ag.backupConfig.modelRef)) : '') + '</span></div>' +
            '<div class="mgw-form-grid mgw-form-grid-2">' +
              '<label class="mgw-field"><span>快速 / 轻量模型（Fast）</span><select class="mgw-input" name="fastModelRef">' + gwModelSelectOptions(gw, ag.fastModelRef || '', '跟随主力模型') + '</select></label>' +
              '<label class="mgw-field"><span>子智能体模型（Subagent）</span><select class="mgw-input" name="subagentModelRef">' + gwModelSelectOptions(gw, ag.subagentModelRef || '', '跟随主力模型') + '</select></label>' +
              '<label class="mgw-field"><span>默认思考强度</span><select class="mgw-input" name="effort">' +
                [['low', '低（极速响应）'], ['medium', '中（均衡默认）'], ['high', '高（深度推理）']].map(function (ef) {
                  return '<option value="' + ef[0] + '"' + ((ag.effort || 'medium') === ef[0] ? ' selected' : '') + '>' + ef[1] + '</option>';
                }).join('') +
              '</select></label>' +
              '<label class="mgw-field"><span>暴露给该 Agent 的模型列表</span><select class="mgw-input" name="modelExposure">' +
                [['all', '全部已启用供应商模型'], ['default_provider', '仅默认供应商模型'], ['favorites', '仅收藏模型']].map(function (ex) {
                  return '<option value="' + ex[0] + '"' + ((ag.modelExposure || 'all') === ex[0] ? ' selected' : '') + '>' + ex[1] + '</option>';
                }).join('') +
              '</select></label>' +
            '</div>' +
            '<div class="mgw-inline-editor-foot">' +
              '<div class="mgw-smart-actions">' +
                '<label class="mgw-check-inline"><input type="checkbox" name="memoryShared"' + (ag.memoryShared !== false ? ' checked' : '') + '><span>读取本地记忆</span></label>' +
                '<button type="button" class="mgw-link" data-action="mgw-restore-agent" data-agent-id="' + esc(ag.id) + '">恢复原配置备份</button>' +
                '<button type="button" class="mgw-link" data-action="mgw-hide-agent" data-agent-id="' + esc(ag.id) + '">隐藏</button>' +
                '<button type="button" class="mgw-link is-danger" data-action="mgw-remove-agent" data-agent-id="' + esc(ag.id) + '">移除</button>' +
              '</div>' +
              '<div class="mgw-foot-btns">' +
                '<button type="button" class="mgw-btn" data-action="mgw-toggle-agent-details" data-agent-id="' + esc(ag.id) + '">取消</button>' +
                '<button type="submit" class="mgw-btn-dark" data-action="mgw-save-agent-details" data-agent-id="' + esc(ag.id) + '">保存设置</button>' +
              '</div>' +
            '</div>' +
          '</form>' +
        '</td></tr>';
      }

      if (showSnippet) {
        extraRows += '<tr class="mgw-inline-row"><td colspan="5">' +
          '<div class="mgw-inline-editor is-embedded">' +
            '<div class="mgw-inline-editor-head"><span>接入配置片段（<code>' + esc(ag.configPath) + '</code>）</span><button type="button" class="mgw-link is-underline" data-action="mgw-copy-snippet" data-agent-id="' + esc(ag.id) + '">复制配置</button></div>' +
            '<pre class="mgw-code-pre">' + esc(snippetText) + '</pre>' +
          '</div>' +
        '</td></tr>';
      }

      return mainTr + extraRows;
    }).join('');

    var notSetupHtml = notSetupAgents.length
      ? '<details class="mgw-disclosure" data-mgw-not-setup open>' +
          '<summary><span class="mgw-disclosure-caret" aria-hidden="true">' + icon('triangle-right-fill', 9) + '</span><span>未配置（本机已发现与主流模版 · ' + notSetupAgents.length + '）</span></summary>' +
          '<div class="mgw-disclosure-body">' +
            '<div class="mgw-table-wrap"><table class="mgw-table mgw-table-agents-unconfigured">' +
              '<tbody>' + notSetupAgents.map(function (ag) {
                return '<tr data-mgw-agent-row="' + esc(ag.id) + '">' +
                  '<td><span class="mgw-cell-strong">' + esc(ag.name) + '</span><span class="mgw-cell-sub">' + esc(ag.category) + ' · ' + (ag.detected ? ('本机已安装' + (ag.installedVersion ? (' v' + ag.installedVersion) : '')) : '未检测到本机安装') + '</span></td>' +
                  '<td><span>' + esc(ag.protocol) + '</span><span class="mgw-cell-sub mgw-mono">' + esc(ag.configPath) + '</span></td>' +
                  '<td class="mgw-actions-cell">' +
                    '<button type="button" class="mgw-btn mgw-btn-xs" data-action="mgw-connect-agent" data-agent-id="' + esc(ag.id) + '" data-connect="true">立即连接</button>' +
                    '<button type="button" class="mgw-link" data-action="mgw-hide-agent" data-agent-id="' + esc(ag.id) + '">隐藏</button>' +
                  '</td>' +
                '</tr>';
              }).join('') + '</tbody>' +
            '</table></div>' +
          '</div>' +
        '</details>'
      : '';

    var hiddenHtml = hiddenAgents.length
      ? '<details class="mgw-disclosure" data-mgw-hidden-agents>' +
          '<summary><span class="mgw-disclosure-caret" aria-hidden="true">' + icon('triangle-right-fill', 9) + '</span><span>已隐藏 (' + hiddenAgents.length + ')</span></summary>' +
          '<div class="mgw-disclosure-body">' +
            '<div class="mgw-preset-line">' + hiddenAgents.map(function (ag, idx) {
              return (idx ? '<span class="mgw-sep">·</span>' : '') + '<span>' + esc(ag.name) + ' <button type="button" class="mgw-link is-underline" data-action="mgw-hide-agent" data-agent-id="' + esc(ag.id) + '">恢复显示</button></span>';
            }).join('') + '</div>' +
          '</div>' +
        '</details>'
      : '';

    var profilesBarHtml = '<footer class="mgw-footer mgw-profiles-bar" aria-label="场景方案 Profiles">' +
      '<div class="mgw-profiles-head">' +
        '<span class="mgw-muted">场景方案（Profiles · 一键切换全部已连接 Agent 模型）：</span>' +
        '<div class="mgw-tpl-strip">' +
          profiles.map(function (pf) {
            return '<span class="mgw-profile-chip' + (pf.active ? ' is-active' : '') + '">' +
              '<button type="button" class="mgw-link' + (pf.active ? ' is-underline' : '') + '" data-action="mgw-apply-profile" data-profile-id="' + esc(pf.id) + '" title="' + esc(pf.desc || '') + '">' + (pf.active ? '● ' : '') + esc(pf.name) + '</button>' +
              (profiles.length > 1 ? '<button type="button" class="mgw-chip-x" data-action="mgw-delete-profile" data-profile-id="' + esc(pf.id) + '" aria-label="删除方案 ' + esc(pf.name) + '">×</button>' : '') +
            '</span>';
          }).join('') +
          (!mgwUi.addProfileOpen
            ? '<button type="button" class="mgw-link" data-action="mgw-open-add-profile">+ 保存当前为方案</button>'
            : '') +
        '</div>' +
      '</div>' +
      (mgwUi.addProfileOpen
        ? '<form class="mgw-inline-form-full" data-mgw-add-profile-form autocomplete="off" onsubmit="return false" style="margin-top:4px">' +
            '<input type="text" class="mgw-input" name="profileName" required placeholder="输入新方案名称，例如：低成本日常 / 架构评审" value="' + esc(mgwUi.profileDraftName || '') + '">' +
            '<button type="submit" class="mgw-btn-dark" data-action="mgw-save-profile">保存方案</button>' +
            '<button type="button" class="mgw-btn" data-action="mgw-close-add-profile">取消</button>' +
          '</form>'
        : '') +
    '</footer>';

    return '<section class="mgw-page" data-mgw-page="gw-agents" aria-label="Agent 接入">' +
      '<header class="mgw-head">' +
        '<div class="mgw-head-left">' +
          '<h2 class="mgw-title">Agent 接入</h2>' +
          '<span class="mgw-subtitle">自动发现本机 AI 编程与对话工具，一键接管配置 · 已连接 ' + connectedCount + ' 个</span>' +
        '</div>' +
        '<div class="mgw-head-actions">' +
          '<button type="button" class="mgw-btn" data-action="mgw-rescan-agents">重新扫描本机</button>' +
          '<button type="button" class="mgw-btn-dark" data-action="mgw-open-add-agent">+ 自定义接入</button>' +
        '</div>' +
      '</header>' +
      quickStartHtml +
      addAgentHtml +
      '<div class="mgw-table-wrap"><table class="mgw-table mgw-table-agents">' +
        '<thead><tr><th>已接入 Agent</th><th>状态与配置文件</th><th>主力模型</th><th>操作</th><th class="is-right">连接</th></tr></thead>' +
        '<tbody>' + (configuredRowsHtml || '<tr><td colspan="5" class="mgw-muted">暂未连接任何 Agent，可在下方「未配置」中一键连接。</td></tr>') + '</tbody>' +
      '</table></div>' +
      notSetupHtml +
      hiddenHtml +
      profilesBarHtml +
    '</section>';
  }

  /* ---- 独立一级菜单 · 本地记忆配置 ---- */
  function gwMemoryPage() {
    var gw = getV4Gateway();
    var lm = gw.localMemory || {};
    var mem = getV4Memory();
    var itemCount = Array.isArray(mem.items) ? mem.items.length : 0;
    var sharedAgents = (gw.agents || []).filter(function (a) { return a.configured && a.connected && !a.hidden && a.memoryShared; }).length;
    var sizeMb = ((Number(lm.storageSizeKb) || 1840) / 1024).toFixed(2) + ' MB';

    return '<section class="mgw-page" data-mgw-page="local-memory" aria-label="本地记忆配置">' +
      '<header class="mgw-head">' +
        '<div class="mgw-head-left">' +
          '<h2 class="mgw-title">本地记忆配置</h2>' +
          '<span class="mgw-subtitle">在本机沉淀你的工作偏好与项目背景，跨会话和已接入 Agent 自动复用</span>' +
        '</div>' +
        '<div class="mgw-head-actions">' +
          '<a class="mgw-btn" href="knowledge.html?tab=memory">前往企业记忆 →</a>' +
        '</div>' +
      '</header>' +
      '<div class="mgw-stat-strip" aria-label="本地记忆概况">' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">记忆状态</span><span class="mgw-stat-val"><span class="mgw-dot ' + (lm.enabled !== false ? 'is-green' : 'is-muted') + '"></span>' + (lm.enabled !== false ? '已启用' : '已停用') + '</span></div>' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">本地记忆条目</span><span class="mgw-stat-val mgw-mono">' + itemCount + ' 条</span></div>' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">共享 Agent 数</span><span class="mgw-stat-val">' + (lm.shareScope === 'none' ? '未共享' : (lm.shareScope === 'app_only' ? '仅本应用' : (sharedAgents + ' 个已接入 Agent'))) + '</span></div>' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">本地占用与整理</span><span class="mgw-stat-val mgw-mono">' + esc(sizeMb) + ' · ' + esc(lm.lastCompactAt || '—') + '</span></div>' +
      '</div>' +
      '<div class="mgw-rows">' +
        '<div class="mgw-row">' +
          '<div class="mgw-row-copy"><div class="mgw-row-title">启用本地记忆</div><p class="mgw-row-desc">开启后在本地自动沉淀常用表达习惯、项目约定和历史决策，减少重复交代背景。</p></div>' +
          v4SwitchControl('mgw-mem-toggle-enabled', '启用本地记忆', lm.enabled !== false) +
        '</div>' +
        '<div class="mgw-row">' +
          '<div class="mgw-row-copy"><div class="mgw-row-title">记忆提取方式</div><p class="mgw-row-desc">控制对话结束后如何从工作记录中提炼新的记忆条目。</p></div>' +
          '<span class="mgw-select-wrap"><select class="mgw-select" data-mgw-mem-select="extractMode" aria-label="记忆提取方式">' +
            '<option value="auto"' + (lm.extractMode === 'auto' ? ' selected' : '') + '>自动提取并生效</option>' +
            '<option value="confirm"' + (lm.extractMode === 'confirm' ? ' selected' : '') + '>提取后待我确认</option>' +
            '<option value="manual"' + (lm.extractMode === 'manual' ? ' selected' : '') + '>仅手动记录</option>' +
          '</select>' + icon('chevron-down-outline', 11) + '</span>' +
        '</div>' +
        '<div class="mgw-row">' +
          '<div class="mgw-row-copy"><div class="mgw-row-title">跨 Agent 记忆共享范围</div><p class="mgw-row-desc">决定你在「Agent 接入」中添加的 Claude Code、Codex 等工具是否可读取本机记忆。</p></div>' +
          '<span class="mgw-select-wrap"><select class="mgw-select" data-mgw-mem-select="shareScope" aria-label="跨 Agent 记忆共享范围">' +
            '<option value="all_agents"' + (lm.shareScope === 'all_agents' ? ' selected' : '') + '>所有已接入 Agent 共享</option>' +
            '<option value="app_only"' + (lm.shareScope === 'app_only' ? ' selected' : '') + '>仅超级小熊与常驻 Bot</option>' +
            '<option value="none"' + (lm.shareScope === 'none' ? ' selected' : '') + '>关闭共享（各会话独立）</option>' +
          '</select>' + icon('chevron-down-outline', 11) + '</span>' +
        '</div>' +
        '<div class="mgw-row mgw-row-block">' +
          '<div class="mgw-row-top">' +
            '<div class="mgw-row-copy"><div class="mgw-row-title">敏感信息不落盘（隐私保护）</div><p class="mgw-row-desc">自动忽略 API 密钥、手机号、邮箱、内网 IP 及下方自定义敏感词，不写入本地记忆。</p></div>' +
            v4SwitchControl('mgw-mem-toggle-privacy', '敏感信息不落盘', lm.privacyFilter !== false) +
          '</div>' +
          '<form class="mgw-inline-form-full" data-mgw-mem-terms-form autocomplete="off" onsubmit="return false">' +
            '<span class="mgw-muted">自定义忽略词：</span>' +
            '<input type="text" class="mgw-input" name="ignoreTerms" aria-label="自定义忽略词" placeholder="逗号分隔，例如：薪资明细, 内部成本线" value="' + esc(mgwUi.memTermsDirty ? mgwUi.memTermsDraft : (lm.ignoreTerms || '')) + '">' +
            '<button type="submit" class="mgw-btn" data-action="mgw-mem-save-terms">保存</button>' +
          '</form>' +
        '</div>' +
        '<div class="mgw-row">' +
          '<div class="mgw-row-copy"><div class="mgw-row-title">存储与云端同步</div><p class="mgw-row-desc">本地目录：<code>' + esc(lm.storagePath || '$DSH_HOME/memory/') + '</code>；默认仅存本机，可按需开启企业工作区加密同步。</p></div>' +
          '<span class="mgw-select-wrap"><select class="mgw-select" data-mgw-mem-select="cloudSync" aria-label="存储与云端同步">' +
            '<option value="local_only"' + (lm.cloudSync !== 'workspace_sync' ? ' selected' : '') + '>仅保存在本机（默认推荐）</option>' +
            '<option value="workspace_sync"' + (lm.cloudSync === 'workspace_sync' ? ' selected' : '') + '>脱敏后同步至企业工作区记忆</option>' +
          '</select>' + icon('chevron-down-outline', 11) + '</span>' +
        '</div>' +
        '<div class="mgw-row">' +
          '<div class="mgw-row-copy"><div class="mgw-row-title">本地记忆保留周期</div><p class="mgw-row-desc">超出周期的临时工作备忘会自动归档压缩，不影响已置顶的重要记忆。</p></div>' +
          '<span class="mgw-select-wrap"><select class="mgw-select" data-mgw-mem-select="retentionDays" aria-label="本地记忆保留周期">' +
            '<option value="30"' + (Number(lm.retentionDays) === 30 ? ' selected' : '') + '>保留 30 天</option>' +
            '<option value="90"' + (Number(lm.retentionDays) === 90 ? ' selected' : '') + '>保留 90 天</option>' +
            '<option value="180"' + (Number(lm.retentionDays) === 180 ? ' selected' : '') + '>保留 180 天</option>' +
            '<option value="0"' + (Number(lm.retentionDays) === 0 ? ' selected' : '') + '>永久保留</option>' +
          '</select>' + icon('chevron-down-outline', 11) + '</span>' +
        '</div>' +
        '<div class="mgw-row">' +
          '<div class="mgw-row-copy"><div class="mgw-row-title">本地数据维护</div><p class="mgw-row-desc">执行去重整理、导出 Markdown 备份，或清空本机临时记忆缓存。</p></div>' +
          '<div class="mgw-actions-cell">' +
            '<button type="button" class="mgw-link" data-action="mgw-mem-compact">立即整理去重</button>' +
            '<button type="button" class="mgw-link" data-action="mgw-mem-export">导出 Markdown</button>' +
            '<button type="button" class="mgw-link is-danger" data-action="mgw-mem-clear">清空本地缓存</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---- 4. 模型网关 · 用量统计 ---- */
  function gwUsagePage() {
    var gw = getV4Gateway();
    var usage = gw.usage || {};
    var range = mgwUi.usageRange || 'today';
    var bucket = usage[range] || usage.today || { requests: 0, inputTokens: 0, outputTokens: 0, cachedTokens: 0, costCny: 0, byModel: [], byAgent: [] };
    var totalTokens = (Number(bucket.inputTokens) || 0) + (Number(bucket.outputTokens) || 0);
    var cacheRate = bucket.inputTokens ? Math.round(((Number(bucket.cachedTokens) || 0) / bucket.inputTokens) * 100) : 0;
    var byModel = Array.isArray(bucket.byModel) ? bucket.byModel : [];
    var byAgent = Array.isArray(bucket.byAgent) ? bucket.byAgent : [];
    var recentCalls = Array.isArray(usage.recentCalls) ? usage.recentCalls : [];

    var agentNames = [];
    byAgent.forEach(function (a) { if (a && a.agentName && agentNames.indexOf(a.agentName) < 0) agentNames.push(a.agentName); });
    recentCalls.forEach(function (c) { if (c && c.agentName && agentNames.indexOf(c.agentName) < 0) agentNames.push(c.agentName); });
    var activeAgentFilter = mgwUi.usageAgentFilter || 'all';
    var filteredCalls = activeAgentFilter === 'all'
      ? recentCalls
      : recentCalls.filter(function (c) { return c.agentName === activeAgentFilter; });

    var totalCost = Number(bucket.costCny) || 0;

    return '<section class="mgw-page" data-mgw-page="gw-usage" aria-label="用量统计">' +
      '<header class="mgw-head">' +
        '<div class="mgw-head-left">' +
          '<h2 class="mgw-title">用量统计</h2>' +
          '<span class="mgw-subtitle">按模型与 Agent 统计本机调用量、缓存节省与预估费用</span>' +
        '</div>' +
        '<div class="mgw-head-actions">' +
          '<button type="button" class="mgw-btn" data-action="mgw-usage-export">导出 CSV</button>' +
          '<button type="button" class="mgw-btn" data-action="mgw-usage-reset">重置今日统计</button>' +
        '</div>' +
      '</header>' +
      '<div class="mgw-filter-bar">' +
        '<div class="mgw-tabs" role="tablist" aria-label="统计时间范围">' +
          [['today', '今日'], ['7d', '近 7 天'], ['30d', '近 30 天']].map(function (t) {
            var sel = range === t[0];
            return '<button type="button" role="tab" aria-selected="' + String(sel) + '" class="mgw-tab' + (sel ? ' is-active' : '') + '" data-action="mgw-usage-range" data-range="' + t[0] + '">' + t[1] + '</button>';
          }).join('') +
        '</div>' +
        '<span class="mgw-muted" style="padding-bottom:8px">统计包含 SpeedBear 模型广场与全部自定义供应商调用</span>' +
      '</div>' +
      '<div class="mgw-stat-strip" aria-label="用量核心指标">' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">调用次数</span><span class="mgw-stat-val mgw-mono">' + formatNumber(bucket.requests || 0) + ' 次</span></div>' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">总 Tokens（输入 / 输出）</span><span class="mgw-stat-val mgw-mono">' + formatCompactTokens(totalTokens) + ' <span class="mgw-muted">(' + formatCompactTokens(bucket.inputTokens || 0) + ' / ' + formatCompactTokens(bucket.outputTokens || 0) + ')</span></span></div>' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">缓存命中节省</span><span class="mgw-stat-val mgw-mono">' + formatCompactTokens(bucket.cachedTokens || 0) + ' <span class="mgw-muted">(' + cacheRate + '%)</span></span></div>' +
        '<div class="mgw-stat-cell"><span class="mgw-stat-label">预估费用</span><span class="mgw-stat-val mgw-mono">¥' + totalCost.toFixed(2) + '</span></div>' +
      '</div>' +
      '<section class="mgw-block" aria-label="按模型用量明细">' +
        '<div class="mgw-subhead"><h3>按模型用量明细</h3></div>' +
        '<div class="mgw-table-wrap"><table class="mgw-table mgw-table-usage">' +
          '<thead><tr><th>模型与供应商</th><th>调用次数</th><th>输入 / 输出 Tokens</th><th>缓存命中率</th><th class="is-right">预估费用</th></tr></thead>' +
          '<tbody>' + (byModel.length ? byModel.map(function (m) {
            var share = totalCost > 0 ? Math.round((Number(m.costCny || 0) / totalCost) * 100) : 0;
            return '<tr>' +
              '<td><span class="mgw-cell-strong mgw-mono">' + esc(m.modelName) + '</span><span class="mgw-cell-sub">' + esc(m.providerName) + '</span></td>' +
              '<td class="mgw-mono" data-col-label="调用次数">' + formatNumber(m.requests) + '</td>' +
              '<td class="mgw-mono" data-col-label="输入 / 输出">' + formatCompactTokens(m.inputTokens) + ' / ' + formatCompactTokens(m.outputTokens) + '</td>' +
              '<td class="mgw-mono" data-col-label="缓存命中率">' + esc(m.cacheHitRate || 0) + '%</td>' +
              '<td class="is-right mgw-mono" data-col-label="预估费用"><span>¥' + Number(m.costCny || 0).toFixed(2) + ' <span class="mgw-muted">(' + share + '%)</span></span></td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="5" class="mgw-muted">当前时间范围内暂无模型调用记录。</td></tr>') + '</tbody>' +
        '</table></div>' +
      '</section>' +
      '<section class="mgw-block" aria-label="按 Agent 用量明细">' +
        '<div class="mgw-subhead"><h3>按 Agent 用量明细</h3></div>' +
        '<div class="mgw-table-wrap"><table class="mgw-table mgw-table-usage">' +
          '<thead><tr><th>Agent</th><th>常用模型</th><th>调用次数</th><th>总 Tokens</th><th class="is-right">预估费用</th></tr></thead>' +
          '<tbody>' + (byAgent.length ? byAgent.map(function (a) {
            return '<tr>' +
              '<td class="mgw-cell-strong">' + esc(a.agentName) + '</td>' +
              '<td class="mgw-mono" data-col-label="常用模型">' + esc(a.topModel || '—') + '</td>' +
              '<td class="mgw-mono" data-col-label="调用次数">' + formatNumber(a.requests) + '</td>' +
              '<td class="mgw-mono" data-col-label="总 Tokens">' + formatCompactTokens(a.totalTokens) + '</td>' +
              '<td class="is-right mgw-mono" data-col-label="预估费用">¥' + Number(a.costCny || 0).toFixed(2) + '</td>' +
            '</tr>';
          }).join('') : '<tr><td colspan="5" class="mgw-muted">当前时间范围内暂无 Agent 调用记录。</td></tr>') + '</tbody>' +
        '</table></div>' +
      '</section>' +
      '<section class="mgw-block" aria-label="最近调用记录">' +
        '<div class="mgw-subhead">' +
          '<h3>最近调用记录</h3>' +
          '<span class="mgw-select-wrap"><select class="mgw-select" data-mgw-usage-agent aria-label="按 Agent 筛选最近记录">' +
            '<option value="all"' + (activeAgentFilter === 'all' ? ' selected' : '') + '>全部 Agent</option>' +
            agentNames.map(function (an) {
              return '<option value="' + esc(an) + '"' + (activeAgentFilter === an ? ' selected' : '') + '>' + esc(an) + '</option>';
            }).join('') +
          '</select>' + icon('chevron-down-outline', 11) + '</span>' +
        '</div>' +
        '<div class="mgw-log-list">' + (filteredCalls.length ? filteredCalls.slice(0, 8).map(function (c) {
          return '<div class="mgw-log-row mgw-log-usage">' +
            '<span class="mgw-mono mgw-muted">' + esc(c.time) + '</span>' +
            '<span class="mgw-log-actor">' + esc(c.agentName) + '</span>' +
            '<span class="mgw-mono mgw-log-path">' + esc(c.modelName) + '</span>' +
            '<span class="mgw-mono mgw-log-outcome">' + formatNumber(c.inputTokens) + ' / ' + formatNumber(c.outputTokens) + ' tok</span>' +
            '<span class="mgw-mono is-right">' + esc(c.latencyMs) + 'ms · ¥' + Number(c.costCny || 0).toFixed(2) + '</span>' +
          '</div>';
        }).join('') : '<p class="mgw-empty">暂无符合条件的最近调用记录。</p>') + '</div>' +
      '</section>' +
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

  var isSelfMutating = false;
  function getActiveSettingsTab() {
    var settings = document.querySelector('.dsh-settings');
    return settings ? normalizeTab(settings.getAttribute('data-settings-page')) : currentTabFromUrl();
  }
  function hasOpenMgwForm() {
    return Boolean(
      mgwUi.addProviderOpen ||
      mgwUi.editingProviderId ||
      mgwUi.addAgentOpen ||
      mgwUi.detailsAgentId ||
      mgwUi.addProfileOpen ||
      mgwUi.memTermsDirty
    );
  }
  function isSettingsEditing(settings) {
    if (!settings) return false;
    if (settings.querySelector('.st-suboverlay:not([hidden])')) return true;
    var addCard = document.getElementById('model-add-card');
    if (addCard && !addCard.hidden) return true;
    if (hasOpenMgwForm()) return true;
    var ae = document.activeElement;
    if (!ae || !settings.contains(ae)) return false;
    var tag = ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ae.isContentEditable) return true;
    var openEditor = ae.closest && ae.closest('[data-provider-editor]:not([hidden])');
    if (openEditor) return true;
    return false;
  }
  function defaultAgentDraftForTemplate(tplId, avoidDuplicateName) {
    var gw = getV4Gateway();
    var templates = (window.DSH_V4 && window.DSH_V4.gateway && Array.isArray(window.DSH_V4.gateway.AGENT_TEMPLATES))
      ? window.DSH_V4.gateway.AGENT_TEMPLATES
      : [];
    var existingNames = (gw.agents || []).map(function (a) { return String(a.name || '').trim().toLowerCase(); });
    var tpl = tplId ? templates.find(function (t) { return t.id === tplId; }) : null;
    if (!tpl) {
      tpl = templates.find(function (t) { return existingNames.indexOf(String(t.name || '').trim().toLowerCase()) < 0; }) || templates[0];
    }
    tpl = tpl || {
      id: 'custom',
      name: '自定义 Agent',
      category: '自定义',
      protocol: 'OpenAI 兼容',
      configPath: '环境变量 / API 端点',
      defaultModel: 'speedbear-hub/deepseek-v4-pro'
    };
    var suggestedName = tpl.name;
    if (avoidDuplicateName && existingNames.indexOf(suggestedName.toLowerCase()) >= 0) {
      var n = 2;
      while (existingNames.indexOf((suggestedName + ' ' + n).toLowerCase()) >= 0) n += 1;
      suggestedName = suggestedName + ' ' + n;
    }
    var allModels = (window.DSH_V4 && window.DSH_V4.gateway && typeof window.DSH_V4.gateway.listAllModels === 'function')
      ? window.DSH_V4.gateway.listAllModels()
      : [];
    var modelRef = tpl.defaultModel || 'speedbear-hub/deepseek-v4-pro';
    if (allModels.length && !allModels.some(function (m) { return m.ref === modelRef; })) {
      modelRef = allModels[0].ref;
    }
    return {
      templateId: tpl.id,
      name: suggestedName,
      category: tpl.category || '自定义',
      protocol: tpl.protocol || 'OpenAI 兼容',
      configPath: tpl.configPath || '环境变量 / API 端点',
      modelRef: modelRef,
      memoryShared: true
    };
  }
  function triggerTextDownload(filename, content, mimeType) {
    try {
      var blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      window.setTimeout(function () {
        a.remove();
        URL.revokeObjectURL(url);
      }, 200);
      return true;
    } catch (e) {
      return false;
    }
  }
  function syncNavState(settings, active) {
    var gwActive = isGwTab(active);
    if (gwActive) mgwUi.gwMenuCollapsed = false;
    var expanded = !mgwUi.gwMenuCollapsed;
    settings.querySelectorAll('.st-nav-cell[data-tab], .st-nav-mobile-chip[data-tab]').forEach(function (cell) {
      var match = cell.getAttribute('data-tab') === active;
      cell.classList.toggle('is-active', match);
      if (match) cell.setAttribute('aria-current', 'page');
      else cell.removeAttribute('aria-current');
    });
    var group = settings.querySelector('[data-gw-nav-group]');
    if (group) {
      group.classList.toggle('is-open', expanded);
      group.classList.toggle('has-active', gwActive);
      var parentBtn = group.querySelector('.st-nav-parent');
      if (parentBtn) {
        parentBtn.classList.toggle('is-parent-active', gwActive);
        parentBtn.setAttribute('aria-expanded', String(expanded));
      }
      var children = group.querySelector('.st-nav-children');
      if (children) children.hidden = !expanded;
    }
    var mobileSub = settings.querySelector('[data-gw-mobile-sub]');
    if (mobileSub) mobileSub.hidden = !gwActive;
  }
  function mutateV4(fn, focusSelector) {
    var result;
    isSelfMutating = true;
    try {
      result = fn();
    } finally {
      isSelfMutating = false;
    }
    var activeTab = getActiveSettingsTab();
    switchSettingsTab(activeTab, false);
    if (focusSelector) {
      var targetEl = null;
      try { targetEl = document.querySelector('.dsh-settings ' + focusSelector); } catch (ignoreSel) {}
      if (targetEl && typeof targetEl.focus === 'function') {
        try { targetEl.focus({ preventScroll: true }); } catch (e) { targetEl.focus(); }
      }
    }
    return result;
  }
  function handleV4RuntimeChange() {
    if (isSelfMutating) return;
    var settings = document.querySelector('.dsh-settings');
    if (!settings) return;
    var active = normalizeTab(settings.getAttribute('data-settings-page'));
    if (!isGwTab(active) && active !== 'local-memory' && active !== 'memory-ops') return;
    if (isSettingsEditing(settings)) return;
    switchSettingsTab(active, false);
  }
  function updateProviderSearchInPlace(settings) {
    if (!settings) return;
    var q = String(mgwUi.providerQuery || '').trim();
    var qLower = q.toLowerCase();
    var v4 = window.DSH_V4;
    var parsed = (q && v4 && v4.gateway && typeof v4.gateway.parseSmartPaste === 'function')
      ? v4.gateway.parseSmartPaste(q)
      : null;
    var banner = settings.querySelector('[data-mgw-smart-banner]');
    if (banner) banner.innerHTML = parsed ? gwRenderSmartBannerHtml(q) : '';
    var disabledBox = settings.querySelector('[data-mgw-disabled-providers]');
    var rows = settings.querySelectorAll('[data-mgw-provider-row]');
    var visibleActive = 0;
    var visibleDisabled = 0;
    rows.forEach(function (tr) {
      var hay = (tr.getAttribute('data-mgw-hay') || '').toLowerCase();
      var show = !qLower || Boolean(parsed) || hay.indexOf(qLower) >= 0;
      tr.hidden = !show;
      var inDisabled = Boolean(disabledBox && disabledBox.contains(tr));
      if (show) {
        if (inDisabled) visibleDisabled += 1;
        else visibleActive += 1;
      }
      var nextRow = tr.nextElementSibling;
      if (nextRow && nextRow.classList.contains('mgw-inline-row')) {
        nextRow.hidden = !show;
      }
    });
    if (disabledBox && qLower && !parsed && visibleDisabled > 0) {
      disabledBox.open = true;
    }
    var empty = settings.querySelector('[data-mgw-provider-empty]');
    if (empty) empty.hidden = visibleActive !== 0;
  }
  function captureEditProviderDraft(settings, providerId, omitFields) {
    if (!settings || !providerId) return null;
    var form = settings.querySelector('[data-mgw-edit-provider-form="' + cssEsc(providerId) + '"]');
    if (!form) return null;
    var omit = Object.create(null);
    (omitFields || []).forEach(function (k) { omit[k] = true; });
    var draft = { providerId: providerId };
    ['name', 'protocol', 'baseURL', 'defaultModel', 'modelsText', 'adv_strategy', 'adv_stays', 'adv_concurrency', 'adv_rpm', 'adv_priceRate', 'adv_proxyUrl', 'adv_extraHeaders'].forEach(function (field) {
      if (omit[field]) return;
      var el = form.querySelector('[name="' + field + '"]');
      if (el) draft[field] = el.value;
    });
    mgwUi.editProviderDraft = draft;
    return draft;
  }
  function closeInlineMgwForms() {
    var focusBack = '';
    if (mgwUi.editingProviderId) {
      focusBack = '[data-mgw-provider-row="' + cssEsc(mgwUi.editingProviderId) + '"] [data-action="mgw-edit-provider"]';
    } else if (mgwUi.addProviderOpen) {
      focusBack = '[data-action="mgw-open-add-provider"]';
    } else if (mgwUi.detailsAgentId) {
      focusBack = '[data-mgw-agent-row="' + cssEsc(mgwUi.detailsAgentId) + '"] [data-action="mgw-toggle-agent-details"]';
    } else if (mgwUi.snippetAgentId) {
      focusBack = '[data-mgw-agent-row="' + cssEsc(mgwUi.snippetAgentId) + '"] [data-action="mgw-toggle-snippet"]';
    } else if (mgwUi.driftHelpAgentId) {
      focusBack = '[data-mgw-agent-row="' + cssEsc(mgwUi.driftHelpAgentId) + '"] [data-action="mgw-toggle-drift-help"]';
    } else if (mgwUi.addAgentOpen) {
      focusBack = '[data-action="mgw-open-add-agent"]';
    } else if (mgwUi.addProfileOpen) {
      focusBack = '[data-action="mgw-open-add-profile"]';
    } else if (mgwUi.memTermsDirty) {
      focusBack = '[data-mgw-mem-terms-form] input[name="ignoreTerms"]';
    }
    mgwUi.addProviderOpen = false;
    mgwUi.editingProviderId = '';
    mgwUi.editProviderDraft = null;
    mgwUi.addAgentOpen = false;
    mgwUi.detailsAgentId = '';
    mgwUi.snippetAgentId = '';
    mgwUi.driftHelpAgentId = '';
    mgwUi.addProfileOpen = false;
    mgwUi.profileDraftName = '';
    mgwUi.memTermsDirty = false;
    mgwUi.memTermsDraft = null;
    return focusBack;
  }

  function switchSettingsTab(tabKey, pushHistory) {
    var settings = document.querySelector('.dsh-settings');
    if (!settings) return false;
    var prevTab = normalizeTab(settings.getAttribute('data-settings-page'));
    var active = normalizeTab(tabKey);
    var sameTab = prevTab === active;
    if (!sameTab) closeInlineMgwForms();
    var openOverlayEl = settings.querySelector('.st-suboverlay:not([hidden])');
    if (openOverlayEl) closeOverlay(openOverlayEl.id, false);
    settings.setAttribute('data-settings-page', active);
    syncNavState(settings, active);
    var optionsEl = settings.querySelector('.st-options');
    if (optionsEl) {
      var prevScroll = sameTab ? optionsEl.scrollTop : 0;
      optionsEl.innerHTML = renderTabContent(active);
      optionsEl.scrollTop = sameTab ? prevScroll : 0;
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
    if (button.tagName === 'BUTTON' && button.type === 'submit') event.preventDefault();
    var settings = document.querySelector('.dsh-settings');
    var value = button.getAttribute('data-value');
    var target = button.getAttribute('data-target');
    var provider = button.getAttribute('data-provider');
    var providerId = button.getAttribute('data-provider-id');
    var agentId = button.getAttribute('data-agent-id');
    var v4 = window.DSH_V4;
    switch (action) {
      case 'gw-nav-toggle': {
        var curTab = getActiveSettingsTab();
        var isMobile = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches;
        if (isMobile) {
          if (!isGwTab(curTab)) {
            switchSettingsTab('gw-providers', true);
          } else {
            mgwUi.gwMenuCollapsed = !mgwUi.gwMenuCollapsed;
            var mSub = settings && settings.querySelector('[data-gw-mobile-sub]');
            if (mSub) mSub.hidden = mgwUi.gwMenuCollapsed;
            button.setAttribute('aria-expanded', String(!mgwUi.gwMenuCollapsed));
          }
          break;
        }
        mgwUi.gwMenuCollapsed = !mgwUi.gwMenuCollapsed;
        var grpEl = settings && settings.querySelector('[data-gw-nav-group]');
        if (grpEl) {
          var expandedNow = !mgwUi.gwMenuCollapsed;
          grpEl.classList.toggle('is-open', expandedNow);
          button.setAttribute('aria-expanded', String(expandedNow));
          var childBox = grpEl.querySelector('.st-nav-children');
          if (childBox) childBox.hidden = !expandedNow;
        }
        break;
      }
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
      /* ---- 1. 供应商列表操作 ---- */
      case 'mgw-toggle-hide-accounts': {
        if (!v4 || !v4.gateway || typeof v4.gateway.toggleHideAccounts !== 'function') break;
        var hideGw = mutateV4(function () { return v4.gateway.toggleHideAccounts(); }, '[data-action="mgw-toggle-hide-accounts"]');
        toast(hideGw && hideGw.hideAccounts ? '已开启隐私遮罩，隐藏供应商凭据与账号信息' : '已关闭隐私遮罩，恢复显示脱敏凭据');
        break;
      }
      case 'mgw-import-local': {
        if (!v4 || !v4.gateway || typeof v4.gateway.importDiscoveredLocal !== 'function') break;
        var impLocalRes = mutateV4(function () { return v4.gateway.importDiscoveredLocal(); }, '[data-action="mgw-open-add-provider"]');
        if (impLocalRes && impLocalRes.ok) {
          toast(impLocalRes.count > 0 ? ('已从本机工具导入 ' + impLocalRes.count + ' 个上游供应商') : '本机工具凭据已在供应商列表中');
        }
        break;
      }
      case 'mgw-dismiss-local': {
        if (!v4 || !v4.gateway || typeof v4.gateway.dismissDiscoveredLocal !== 'function') break;
        mutateV4(function () { return v4.gateway.dismissDiscoveredLocal(); }, '[data-mgw-search]');
        break;
      }
      case 'mgw-open-add-provider': {
        mgwUi.addProviderOpen = true;
        mgwUi.editingProviderId = '';
        mgwUi.editProviderDraft = null;
        var openCat = mgwUi.addProviderCategory || 'vendor';
        if (!mgwUi.addProviderDraft) {
          var openPresets = (v4 && v4.gateway && v4.gateway.PROVIDER_PRESETS) || {};
          var firstInCat = Object.keys(openPresets).find(function (k) {
            return openPresets[k] && openPresets[k].category === openCat;
          });
          var firstPreset = firstInCat ? openPresets[firstInCat] : null;
          mgwUi.addProviderDraft = firstPreset
            ? {
                presetKey: firstInCat,
                kind: firstPreset.kind || firstPreset.category || openCat,
                billingType: firstPreset.billingType || 'payg',
                region: firstPreset.defaultRegion || '',
                name: firstPreset.name || '',
                protocol: firstPreset.protocol || 'OpenAI 兼容',
                baseURL: firstPreset.baseURL || 'https://api.example.com/v1',
                modelsText: (firstPreset.models || []).join(', '),
                apiKey: ''
              }
            : {
                presetKey: '',
                kind: openCat,
                billingType: openCat === 'subscription' ? 'plan' : (openCat === 'local' ? 'local' : 'payg'),
                region: '',
                name: '',
                protocol: 'OpenAI 兼容',
                baseURL: 'https://api.example.com/v1',
                modelsText: '',
                apiKey: ''
              };
        }
        switchSettingsTab('gw-providers', false);
        focusLater(document.querySelector('.dsh-settings [data-mgw-add-provider-form] input[name="name"]'));
        break;
      }
      case 'mgw-close-add-provider': {
        mgwUi.addProviderOpen = false;
        switchSettingsTab('gw-providers', false);
        focusLater(document.querySelector('.dsh-settings [data-action="mgw-open-add-provider"]'));
        break;
      }
      case 'mgw-add-cat': {
        var nextCat = button.getAttribute('data-cat') || 'vendor';
        var catPresetsMap = (v4 && v4.gateway && v4.gateway.PROVIDER_PRESETS) || {};
        mgwUi.addProviderCategory = nextCat;
        mgwUi.addProviderOpen = true;
        mgwUi.editingProviderId = '';
        mgwUi.editProviderDraft = null;
        var catFirstKey = Object.keys(catPresetsMap).find(function (k) {
          return catPresetsMap[k] && catPresetsMap[k].category === nextCat;
        });
        var catFirst = catFirstKey ? catPresetsMap[catFirstKey] : null;
        mgwUi.addProviderDraft = catFirst
          ? {
              presetKey: catFirstKey,
              kind: catFirst.kind || catFirst.category || nextCat,
              billingType: catFirst.billingType || (nextCat === 'subscription' ? 'plan' : (nextCat === 'local' ? 'local' : 'payg')),
              region: catFirst.defaultRegion || '',
              name: catFirst.name || '',
              protocol: catFirst.protocol || 'OpenAI 兼容',
              baseURL: catFirst.baseURL || 'https://api.example.com/v1',
              modelsText: (catFirst.models || []).join(', '),
              apiKey: ''
            }
          : {
              presetKey: '',
              kind: nextCat,
              billingType: nextCat === 'subscription' ? 'plan' : (nextCat === 'local' ? 'local' : 'payg'),
              region: '',
              name: '',
              protocol: 'OpenAI 兼容',
              baseURL: 'https://api.example.com/v1',
              modelsText: '',
              apiKey: ''
            };
        switchSettingsTab('gw-providers', false);
        focusLater(document.querySelector('.dsh-settings [data-action="mgw-add-cat"][data-cat="' + cssEsc(nextCat) + '"]'));
        break;
      }
      case 'mgw-quick-preset': {
        var presetKey = button.getAttribute('data-preset') || 'custom';
        var presetsMap = (v4 && v4.gateway && v4.gateway.PROVIDER_PRESETS) || {};
        var preset = presetsMap[presetKey] || presetsMap.custom || {
          category: 'local',
          kind: 'custom',
          billingType: 'payg',
          name: '自定义兼容服务',
          protocol: 'OpenAI 兼容',
          baseURL: 'https://api.example.com/v1',
          models: ['custom-model']
        };
        mgwUi.addProviderOpen = true;
        mgwUi.editingProviderId = '';
        mgwUi.editProviderDraft = null;
        mgwUi.addProviderCategory = preset.category || 'vendor';
        mgwUi.addProviderDraft = {
          presetKey: presetKey,
          kind: preset.kind || preset.category || 'vendor',
          billingType: preset.billingType || (preset.category === 'subscription' ? 'plan' : (preset.category === 'local' ? 'local' : 'payg')),
          region: preset.defaultRegion || '',
          name: preset.name,
          protocol: preset.protocol || 'OpenAI 兼容',
          baseURL: preset.baseURL || 'https://api.example.com/v1',
          modelsText: (preset.models || []).join(', '),
          apiKey: ''
        };
        switchSettingsTab('gw-providers', false);
        focusLater(document.querySelector('.dsh-settings [data-mgw-add-provider-form] [name="' + (preset.noKeyRequired ? 'modelsText' : 'apiKey') + '"]'));
        break;
      }
      case 'mgw-save-add-provider': {
        if (!v4 || !v4.gateway) break;
        var addForm = settings && settings.querySelector('[data-mgw-add-provider-form]');
        if (!addForm) break;
        if (typeof addForm.reportValidity === 'function' && !addForm.reportValidity()) break;
        var fd = new FormData(addForm);
        var addDraftCur = mgwUi.addProviderDraft || {};
        var addKind = addDraftCur.kind || mgwUi.addProviderCategory || 'vendor';
        var addBilling = addDraftCur.billingType || (addKind === 'subscription' ? 'plan' : (addKind === 'local' ? 'local' : 'payg'));
        var addRegion = fd.get('region') != null ? String(fd.get('region')) : (addDraftCur.region || '');
        var addRes = mutateV4(function () {
          var res = v4.gateway.addProvider({
            kind: addKind,
            billingType: addBilling,
            region: addRegion,
            name: fd.get('name'),
            protocol: fd.get('protocol'),
            baseURL: fd.get('baseURL'),
            modelsText: fd.get('modelsText'),
            apiKey: fd.get('apiKey')
          });
          if (res && res.ok) {
            mgwUi.addProviderOpen = false;
            mgwUi.addProviderDraft = null;
          }
          return res;
        }, '[data-action="mgw-open-add-provider"]');
        if (addRes && addRes.ok) {
          var keySuffix = addRes.keyCount > 1 ? ('（已导入 ' + addRes.keyCount + ' 组 Key）') : '';
          toast('已添加供应商「' + addRes.provider.name + '」' + keySuffix);
        } else if (addRes && addRes.message) {
          toast(addRes.message);
        }
        break;
      }
      case 'mgw-smart-import': {
        if (!v4 || !v4.gateway) break;
        var parsedCfg = v4.gateway.parseSmartPaste(mgwUi.providerQuery);
        if (!parsedCfg) break;
        var impRes = mutateV4(function () {
          var res = v4.gateway.addProvider({
            name: parsedCfg.name,
            protocol: parsedCfg.protocol,
            baseURL: parsedCfg.baseURL,
            models: Array.isArray(parsedCfg.models) && parsedCfg.models.length ? parsedCfg.models : (parsedCfg.model ? [parsedCfg.model] : []),
            apiKey: parsedCfg.apiKey
          });
          if (res && res.ok) mgwUi.providerQuery = '';
          return res;
        }, '[data-mgw-search]');
        if (impRes && impRes.ok) {
          toast('已从 ' + parsedCfg.sourceKind + ' 自动添加供应商「' + impRes.provider.name + '」');
        } else if (impRes && impRes.message) {
          toast(impRes.message);
        }
        break;
      }
      case 'mgw-smart-clear': {
        mgwUi.providerQuery = '';
        var sInput = settings && settings.querySelector('[data-mgw-search]');
        if (sInput) {
          sInput.value = '';
          sInput.focus();
        }
        updateProviderSearchInPlace(settings);
        break;
      }
      case 'mgw-move-provider': {
        if (!v4 || !v4.gateway || typeof v4.gateway.moveProvider !== 'function') break;
        var provDir = Number(button.getAttribute('data-dir')) || 0;
        if (!provDir) break;
        var mvRes = mutateV4(function () { return v4.gateway.moveProvider(providerId, provDir); }, '[data-mgw-provider-row="' + cssEsc(providerId) + '"] [data-action="mgw-move-provider"][data-dir="' + provDir + '"]');
        if (mvRes && mvRes.ok) toast('已调整「' + mvRes.provider.name + '」解析优先级');
        break;
      }
      case 'mgw-default-provider': {
        if (!v4 || !v4.gateway) break;
        var defRes = mutateV4(function () { return v4.gateway.setDefaultProvider(providerId); }, '[data-mgw-provider-row="' + cssEsc(providerId) + '"] [data-action="mgw-test-provider"]');
        if (defRes && defRes.ok) toast('已将「' + defRes.provider.name + '」设为默认供应商');
        break;
      }
      case 'mgw-test-provider': {
        if (!v4 || !v4.gateway) break;
        var tpRes = mutateV4(function () { return v4.gateway.testProvider(providerId); }, '[data-mgw-provider-row="' + cssEsc(providerId) + '"] [data-action="mgw-test-provider"]');
        if (tpRes && tpRes.ok) {
          toast('「' + tpRes.provider.name + '」连通正常（' + tpRes.provider.latencyMs + 'ms，已计入用量）');
        } else if (tpRes && tpRes.message) {
          toast(tpRes.message);
        }
        break;
      }
      case 'mgw-toggle-provider': {
        if (!v4 || !v4.gateway) break;
        var togRes = mutateV4(function () { return v4.gateway.toggleProviderEnabled(providerId); }, '[data-mgw-provider-row="' + cssEsc(providerId) + '"] [data-action="mgw-toggle-provider"]');
        if (togRes && togRes.ok) {
          var agNote = togRes.reboundAgents ? ('，并将 ' + togRes.reboundAgents + ' 个关联 Agent 回退至默认模型') : '';
          if (togRes.reboundDefault) {
            toast('已停用「' + togRes.provider.name + '」，默认供应商已自动切回「' + togRes.reboundDefault.name + '」' + agNote);
          } else {
            toast(togRes.provider.enabled ? ('已启用供应商「' + togRes.provider.name + '」') : ('已停用供应商「' + togRes.provider.name + '」' + agNote));
          }
        } else if (togRes && togRes.message) {
          toast(togRes.message);
        }
        break;
      }
      case 'mgw-edit-provider': {
        mgwUi.addProviderOpen = false;
        mgwUi.editProviderDraft = null;
        mgwUi.editingProviderId = mgwUi.editingProviderId === providerId ? '' : providerId;
        switchSettingsTab('gw-providers', false);
        var escProvId = cssEsc(providerId);
        if (mgwUi.editingProviderId) {
          focusLater(document.querySelector('.dsh-settings [data-mgw-edit-provider-form="' + escProvId + '"] select[name="defaultModel"], .dsh-settings [data-mgw-edit-provider-form="' + escProvId + '"] input[name="name"], .dsh-settings [data-mgw-edit-provider-form="' + escProvId + '"] input[name="baseURL"]'));
        } else {
          focusLater(document.querySelector('.dsh-settings [data-mgw-provider-row="' + escProvId + '"] [data-action="mgw-edit-provider"]'));
        }
        break;
      }
      case 'mgw-detect-proto': {
        if (!v4 || !v4.gateway || typeof v4.gateway.detectProviderProtocols !== 'function') break;
        var escDetId = cssEsc(providerId);
        captureEditProviderDraft(settings, providerId, ['protocol', 'baseURL']);
        var detForm = settings && settings.querySelector('[data-mgw-edit-provider-form="' + escDetId + '"]');
        var detUrlInput = detForm && detForm.querySelector('input[name="baseURL"]');
        var detUrlVal = detUrlInput ? String(detUrlInput.value || '').trim() : '';
        var detRes = mutateV4(function () {
          if (detUrlVal) v4.gateway.updateProvider(providerId, { baseURL: detUrlVal });
          return v4.gateway.detectProviderProtocols(providerId);
        }, '[data-mgw-edit-provider-form="' + escDetId + '"] [data-action="mgw-detect-proto"]');
        if (detRes && detRes.ok) {
          toast('已自动识别协议为「' + detRes.protocol + '」并规范化接口地址');
        }
        break;
      }
      case 'mgw-fetch-models': {
        if (!v4 || !v4.gateway || typeof v4.gateway.fetchProviderModels !== 'function') break;
        var escFetchId = cssEsc(providerId);
        captureEditProviderDraft(settings, providerId, ['modelsText', 'defaultModel']);
        var fetchRes = mutateV4(function () { return v4.gateway.fetchProviderModels(providerId); }, '[data-mgw-edit-provider-form="' + escFetchId + '"] [data-action="mgw-fetch-models"]');
        if (fetchRes && fetchRes.ok) {
          toast('已拉取上游模型列表，当前共 ' + fetchRes.count + ' 个可用模型');
        }
        break;
      }
      case 'mgw-test-models': {
        if (!v4 || !v4.gateway || typeof v4.gateway.testProviderModels !== 'function') break;
        var escTmId = cssEsc(providerId);
        var tmDraft = captureEditProviderDraft(settings, providerId);
        var tmModelsText = (tmDraft && typeof tmDraft.modelsText === 'string') ? tmDraft.modelsText : '';
        var tmCandidateList = tmModelsText
          ? tmModelsText.split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(Boolean)
          : null;
        var tmRes = mutateV4(function () {
          return v4.gateway.testProviderModels(providerId, tmCandidateList);
        }, '[data-mgw-edit-provider-form="' + escTmId + '"] [data-action="mgw-test-models"]');
        if (tmRes && tmRes.ok) {
          toast('批量测活完成：' + tmRes.okCount + ' 个正常' + (tmRes.failCount ? ('，' + tmRes.failCount + ' 个异常（可点「仅保留可用」一键剔除）') : ''));
        } else if (tmRes && tmRes.message) {
          toast(tmRes.message);
        }
        break;
      }
      case 'mgw-working-only': {
        if (!v4 || !v4.gateway || typeof v4.gateway.keepWorkingModelsOnly !== 'function') break;
        var escWkId = cssEsc(providerId);
        var wkDraft = captureEditProviderDraft(settings, providerId);
        var wkGw = getV4Gateway();
        var wkProv = (wkGw.providers || []).find(function (x) { return x.id === providerId; });
        var wkHealth = (wkProv && wkProv.modelHealth && typeof wkProv.modelHealth === 'object') ? wkProv.modelHealth : {};
        var savedText = wkProv ? (wkProv.models || []).join(', ') : '';
        var hasUnsavedModels = Boolean(wkDraft && typeof wkDraft.modelsText === 'string' && wkDraft.modelsText.trim() !== savedText.trim());
        if (hasUnsavedModels) {
          var draftList = wkDraft.modelsText.split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
          var workingDraft = draftList.filter(function (m) {
            return !(Object.prototype.hasOwnProperty.call(wkHealth, m) && wkHealth[m] === 'failed');
          });
          if (!workingDraft.length) {
            toast('暂无可用模型，请先检查配置或重新拉取模型列表');
            break;
          }
          var removedDraft = draftList.length - workingDraft.length;
          wkDraft.modelsText = workingDraft.join(', ');
          if (workingDraft.indexOf(wkDraft.defaultModel) < 0) wkDraft.defaultModel = workingDraft[0];
          mgwUi.editProviderDraft = wkDraft;
          switchSettingsTab('gw-providers', false);
          focusLater(document.querySelector('.dsh-settings [data-mgw-edit-provider-form="' + escWkId + '"] [data-action="mgw-test-models"]'));
          toast('已从当前草稿剔除 ' + removedDraft + ' 个异常模型（点击「保存更改」生效）');
          break;
        }
        captureEditProviderDraft(settings, providerId, ['modelsText', 'defaultModel']);
        var wkRes = mutateV4(function () { return v4.gateway.keepWorkingModelsOnly(providerId); }, '[data-mgw-edit-provider-form="' + escWkId + '"] [data-action="mgw-test-models"]');
        if (wkRes && wkRes.ok) {
          toast('已剔除 ' + wkRes.removed + ' 个异常模型，仅保留测活可用项');
        } else if (wkRes && wkRes.message) {
          toast(wkRes.message);
        }
        break;
      }
      case 'mgw-toggle-model': {
        if (!v4 || !v4.gateway || typeof v4.gateway.toggleProviderModel !== 'function') break;
        var modName = button.getAttribute('data-model') || '';
        var escModProvId = cssEsc(providerId);
        var tmModDraft = captureEditProviderDraft(settings, providerId);
        var tmModGw = getV4Gateway();
        var tmModProv = (tmModGw.providers || []).find(function (x) { return x.id === providerId; });
        var tmSavedText = tmModProv ? (tmModProv.models || []).join(', ') : '';
        var tmHasUnsaved = Boolean(tmModDraft && typeof tmModDraft.modelsText === 'string' && tmModDraft.modelsText.trim() !== tmSavedText.trim());
        if (tmHasUnsaved) {
          var curDraftList = tmModDraft.modelsText.split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
          var rmIdx = curDraftList.indexOf(modName);
          if (rmIdx >= 0) {
            if (curDraftList.length <= 1) {
              toast('每个供应商至少保留 1 个启用模型');
              break;
            }
            curDraftList.splice(rmIdx, 1);
            tmModDraft.modelsText = curDraftList.join(', ');
            if (tmModDraft.defaultModel === modName) tmModDraft.defaultModel = curDraftList[0];
            mgwUi.editProviderDraft = tmModDraft;
            switchSettingsTab('gw-providers', false);
            focusLater(document.querySelector('.dsh-settings [data-mgw-edit-provider-form="' + escModProvId + '"] [data-action="mgw-test-models"]'));
            toast('已从当前草稿移除模型（点击「保存更改」生效）');
            break;
          }
        }
        captureEditProviderDraft(settings, providerId, ['modelsText', 'defaultModel']);
        var tmModRes = mutateV4(function () { return v4.gateway.toggleProviderModel(providerId, modName); }, '[data-mgw-edit-provider-form="' + escModProvId + '"] [data-action="mgw-test-models"]');
        if (tmModRes && tmModRes.ok) {
          toast('已更新模型列表');
        } else if (tmModRes && tmModRes.message) {
          toast(tmModRes.message);
        }
        break;
      }
      case 'mgw-add-keys': {
        if (!v4 || !v4.gateway || typeof v4.gateway.addProviderKeys !== 'function') break;
        var escAkProvId = cssEsc(providerId);
        var akInput = settings && settings.querySelector('[data-mgw-add-keys-input="' + escAkProvId + '"]');
        var akText = akInput ? String(akInput.value || '').trim() : '';
        if (!akText) {
          toast('请先输入要追加的 API Key 或账号备注');
          if (akInput) akInput.focus();
          break;
        }
        captureEditProviderDraft(settings, providerId);
        var akRes = mutateV4(function () { return v4.gateway.addProviderKeys(providerId, akText); }, '[data-mgw-add-keys-input="' + escAkProvId + '"]');
        if (akRes && akRes.ok) {
          toast('已向凭据池追加 ' + akRes.added + ' 组凭据');
        } else if (akRes && akRes.message) {
          toast(akRes.message);
        }
        break;
      }
      case 'mgw-key-first': {
        if (!v4 || !v4.gateway || typeof v4.gateway.makeKeyFirst !== 'function') break;
        var kfKeyId = button.getAttribute('data-key-id') || '';
        captureEditProviderDraft(settings, providerId);
        var kfRes = mutateV4(function () { return v4.gateway.makeKeyFirst(providerId, kfKeyId); }, '[data-mgw-edit-provider-form="' + cssEsc(providerId) + '"]');
        if (kfRes && kfRes.ok) toast('已将该凭据置顶为优先调度 Key');
        break;
      }
      case 'mgw-unrest-key': {
        if (!v4 || !v4.gateway || typeof v4.gateway.unrestKey !== 'function') break;
        var urKeyId = button.getAttribute('data-key-id') || '';
        if (mgwUi.editingProviderId === providerId) captureEditProviderDraft(settings, providerId);
        var urRes = mutateV4(function () { return v4.gateway.unrestKey(providerId, urKeyId); }, '[data-mgw-provider-row="' + cssEsc(providerId) + '"] [data-action="mgw-edit-provider"]');
        if (urRes && urRes.ok) toast('已解除冷却，凭据立即恢复调度');
        break;
      }
      case 'mgw-key-pause': {
        if (!v4 || !v4.gateway || typeof v4.gateway.pauseKey !== 'function') break;
        var kpKeyId = button.getAttribute('data-key-id') || '';
        var kpMode = button.getAttribute('data-mode') || '1h';
        captureEditProviderDraft(settings, providerId);
        var kpRes = mutateV4(function () { return v4.gateway.pauseKey(providerId, kpKeyId, kpMode); }, '[data-action="mgw-key-pause"][data-provider-id="' + cssEsc(providerId) + '"][data-key-id="' + cssEsc(kpKeyId) + '"]');
        if (kpRes && kpRes.ok) {
          toast(kpMode === 'on' ? '已恢复启用该凭据' : '已暂停该凭据 1 小时（到期自动恢复，也可随时点「立即重试」）');
        }
        break;
      }
      case 'mgw-key-remove': {
        if (!v4 || !v4.gateway || typeof v4.gateway.removeKey !== 'function') break;
        var krKeyId = button.getAttribute('data-key-id') || '';
        captureEditProviderDraft(settings, providerId);
        var krRes = mutateV4(function () { return v4.gateway.removeKey(providerId, krKeyId); }, '[data-mgw-add-keys-input="' + cssEsc(providerId) + '"]');
        if (krRes && krRes.ok) {
          toast('已从凭据池移除该条凭据');
        } else if (krRes && krRes.message) {
          toast(krRes.message);
        }
        break;
      }
      case 'mgw-clean-keys': {
        if (!v4 || !v4.gateway || typeof v4.gateway.cleanFailingKeys !== 'function') break;
        captureEditProviderDraft(settings, providerId);
        var ckRes = mutateV4(function () { return v4.gateway.cleanFailingKeys(providerId); }, '[data-mgw-add-keys-input="' + cssEsc(providerId) + '"]');
        if (ckRes && ckRes.ok) {
          toast('已一键清理 ' + ckRes.removed + ' 组失效凭据');
        } else if (ckRes && ckRes.message) {
          toast(ckRes.message);
        }
        break;
      }
      case 'mgw-save-edit-provider': {
        if (!v4 || !v4.gateway) break;
        var escEditId = cssEsc(providerId);
        var editForm = settings && settings.querySelector('[data-mgw-edit-provider-form="' + escEditId + '"]');
        if (!editForm) break;
        var efd = new FormData(editForm);
        var upRes = mutateV4(function () {
          var res = v4.gateway.updateProvider(providerId, {
            name: efd.get('name') != null ? String(efd.get('name')) : undefined,
            protocol: efd.get('protocol') != null ? String(efd.get('protocol')) : undefined,
            baseURL: efd.get('baseURL') != null ? String(efd.get('baseURL')) : undefined,
            apiKey: efd.get('apiKey') != null ? String(efd.get('apiKey')) : undefined,
            defaultModel: efd.get('defaultModel') != null ? String(efd.get('defaultModel')) : undefined,
            modelsText: efd.get('modelsText') != null ? String(efd.get('modelsText')) : undefined
          });
          if (res && res.ok && typeof v4.gateway.updateProviderAdvanced === 'function') {
            v4.gateway.updateProviderAdvanced(providerId, {
              strategy: efd.get('adv_strategy') != null ? String(efd.get('adv_strategy')) : undefined,
              stays: efd.get('adv_stays') != null ? String(efd.get('adv_stays')) : undefined,
              concurrency: efd.get('adv_concurrency') != null ? String(efd.get('adv_concurrency')) : undefined,
              rpm: efd.get('adv_rpm') != null ? String(efd.get('adv_rpm')) : undefined,
              priceRate: efd.get('adv_priceRate') != null ? String(efd.get('adv_priceRate')) : undefined,
              proxyUrl: efd.get('adv_proxyUrl') != null ? String(efd.get('adv_proxyUrl')) : undefined,
              extraHeaders: efd.get('adv_extraHeaders') != null ? String(efd.get('adv_extraHeaders')) : undefined
            });
            mgwUi.editingProviderId = '';
            mgwUi.editProviderDraft = null;
          }
          return res;
        }, '[data-mgw-provider-row="' + escEditId + '"] [data-action="mgw-edit-provider"]');
        if (upRes && upRes.ok) toast('已保存「' + upRes.provider.name + '」配置');
        break;
      }
      case 'mgw-remove-provider': {
        if (!v4 || !v4.gateway) break;
        var rmProvRes = mutateV4(function () {
          var res = v4.gateway.removeProvider(providerId);
          if (res && res.ok) {
            mgwUi.editingProviderId = '';
            mgwUi.editProviderDraft = null;
          }
          return res;
        }, '[data-action="mgw-open-add-provider"]');
        if (rmProvRes && rmProvRes.ok) {
          toast(rmProvRes.reboundAgents
            ? ('已移除自定义供应商，并将 ' + rmProvRes.reboundAgents + ' 个关联 Agent 回退至默认模型')
            : '已移除自定义供应商');
        } else if (rmProvRes && rmProvRes.message) {
          toast(rmProvRes.message);
        }
        break;
      }
      /* ---- 2. Agent 接入操作 ---- */
      case 'mgw-rescan-agents': {
        if (!v4 || !v4.gateway || typeof v4.gateway.rescanAgents !== 'function') break;
        var scanRes = mutateV4(function () { return v4.gateway.rescanAgents(); }, '[data-action="mgw-rescan-agents"]');
        if (scanRes && scanRes.ok) {
          toast(scanRes.restoredCount > 0
            ? ('本机扫描完成：发现 ' + scanRes.detectedCount + ' 个已安装 AI 工具，已找回 ' + scanRes.restoredCount + ' 个未配置项')
            : ('本机扫描完成：发现 ' + scanRes.detectedCount + ' 个已安装 AI 工具'));
        }
        break;
      }
      case 'mgw-open-add-agent': {
        mgwUi.addAgentOpen = true;
        mgwUi.detailsAgentId = '';
        mgwUi.snippetAgentId = '';
        if (!mgwUi.addAgentDraft) {
          mgwUi.addAgentDraft = defaultAgentDraftForTemplate('', true);
        }
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-mgw-add-agent-form] input[name="name"]'));
        break;
      }
      case 'mgw-close-add-agent': {
        mgwUi.addAgentOpen = false;
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-action="mgw-open-add-agent"]'));
        break;
      }
      case 'mgw-pick-agent-tpl': {
        var pickedTplId = button.getAttribute('data-tpl-id') || 'custom';
        var prevMemShared = mgwUi.addAgentDraft ? mgwUi.addAgentDraft.memoryShared : true;
        mgwUi.addAgentDraft = defaultAgentDraftForTemplate(pickedTplId, true);
        mgwUi.addAgentDraft.memoryShared = prevMemShared !== false;
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-action="mgw-pick-agent-tpl"][data-tpl-id="' + cssEsc(pickedTplId) + '"]'));
        break;
      }
      case 'mgw-quick-agent': {
        var quickTplId = button.getAttribute('data-tpl-id') || 'custom';
        mgwUi.addAgentOpen = true;
        mgwUi.detailsAgentId = '';
        mgwUi.snippetAgentId = '';
        mgwUi.addAgentDraft = defaultAgentDraftForTemplate(quickTplId, true);
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-mgw-add-agent-form] input[name="name"]'));
        break;
      }
      case 'mgw-save-add-agent': {
        if (!v4 || !v4.gateway) break;
        var agForm = settings && settings.querySelector('[data-mgw-add-agent-form]');
        if (!agForm) break;
        if (typeof agForm.reportValidity === 'function' && !agForm.reportValidity()) break;
        var agFd = new FormData(agForm);
        var memSharedBox = agForm.querySelector('input[name="memoryShared"]');
        var curDraft = mgwUi.addAgentDraft || {};
        var agAddRes = mutateV4(function () {
          var res = v4.gateway.addAgent({
            templateId: curDraft.templateId || 'custom',
            category: curDraft.category,
            protocol: curDraft.protocol,
            name: agFd.get('name'),
            modelRef: agFd.get('modelRef'),
            configPath: agFd.get('configPath'),
            memoryShared: Boolean(memSharedBox && memSharedBox.checked),
            applyNow: true
          });
          if (res && res.ok) {
            mgwUi.addAgentOpen = false;
            mgwUi.addAgentDraft = null;
          }
          return res;
        }, '[data-action="mgw-open-add-agent"]');
        if (agAddRes && agAddRes.ok) {
          toast('已添加 Agent「' + agAddRes.agent.name + '」并写入接入配置');
        } else if (agAddRes && agAddRes.message) {
          toast(agAddRes.message);
          focusLater(document.querySelector('.dsh-settings [data-mgw-add-agent-form] input[name="name"]'));
        }
        break;
      }
      case 'mgw-connect-agent': {
        if (!v4 || !v4.gateway || typeof v4.gateway.connectAgent !== 'function') break;
        var explicitConnAttr = button.getAttribute('data-connect');
        var explicitConn = explicitConnAttr === 'true' ? true : (explicitConnAttr === 'false' ? false : undefined);
        var connRes = mutateV4(function () {
          return v4.gateway.connectAgent(agentId, explicitConn);
        }, '[data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-connect-agent"]');
        if (connRes && connRes.ok) {
          toast(connRes.agent.connected
            ? ('已连接并接管「' + connRes.agent.name + '」配置（原配置已自动备份）')
            : ('已断开「' + connRes.agent.name + '」并恢复原配置备份'));
        }
        break;
      }
      case 'mgw-reapply-drift': {
        if (!v4 || !v4.gateway || typeof v4.gateway.reapplyAgentDrift !== 'function') break;
        var drRes = mutateV4(function () {
          if (mgwUi.driftHelpAgentId === agentId) mgwUi.driftHelpAgentId = '';
          return v4.gateway.reapplyAgentDrift(agentId);
        }, '[data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-apply-agent"]');
        if (drRes && drRes.ok) toast('已重新应用「' + drRes.agent.name + '」配置，漂移已修复');
        break;
      }
      case 'mgw-toggle-drift-help': {
        mgwUi.driftHelpAgentId = mgwUi.driftHelpAgentId === agentId ? '' : agentId;
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-toggle-drift-help"]'));
        break;
      }
      case 'mgw-toggle-fav': {
        if (!v4 || !v4.gateway || typeof v4.gateway.toggleFavoriteModel !== 'function') break;
        var favRef = button.getAttribute('data-model-ref') || '';
        var favRow = button.closest('[data-mgw-agent-row]');
        var favAgId = favRow ? favRow.getAttribute('data-mgw-agent-row') : '';
        var favRes = mutateV4(function () {
          return v4.gateway.toggleFavoriteModel(favRef);
        }, favAgId ? ('[data-mgw-agent-row="' + cssEsc(favAgId) + '"] [data-action="mgw-toggle-fav"]') : '');
        if (favRes && favRes.ok) {
          toast(favRes.favorited ? ('已收藏模型 ' + favRef + '（下拉框置顶展示）') : ('已取消收藏模型 ' + favRef));
        }
        break;
      }
      case 'mgw-move-agent': {
        if (!v4 || !v4.gateway || typeof v4.gateway.moveAgent !== 'function') break;
        var agDir = Number(button.getAttribute('data-dir')) || 0;
        if (!agDir) break;
        var mvAgRes = mutateV4(function () { return v4.gateway.moveAgent(agentId, agDir); }, '[data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-move-agent"][data-dir="' + agDir + '"]');
        if (mvAgRes && mvAgRes.ok) toast('已调整「' + mvAgRes.agent.name + '」排序');
        break;
      }
      case 'mgw-apply-agent': {
        if (!v4 || !v4.gateway) break;
        var applyRes = mutateV4(function () { return v4.gateway.applyAgent(agentId); }, '[data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-apply-agent"]');
        if (applyRes && applyRes.ok) {
          toast(applyRes.agent.connected
            ? ('已同步「' + applyRes.agent.name + '」接入配置并测试通过（已计入用量）')
            : ('「' + applyRes.agent.name + '」模型连通测试通过（当前仍为未连接状态，未接管原配置）'));
        } else if (applyRes && applyRes.message) {
          toast(applyRes.message);
        }
        break;
      }
      case 'mgw-toggle-agent-details': {
        mgwUi.addAgentOpen = false;
        mgwUi.snippetAgentId = '';
        mgwUi.detailsAgentId = mgwUi.detailsAgentId === agentId ? '' : agentId;
        switchSettingsTab('gw-agents', false);
        var escDetAg = cssEsc(agentId);
        if (mgwUi.detailsAgentId) {
          focusLater(document.querySelector('.dsh-settings [data-mgw-agent-details-form="' + escDetAg + '"] select[name="fastModelRef"]'));
        } else {
          focusLater(document.querySelector('.dsh-settings [data-mgw-agent-row="' + escDetAg + '"] [data-action="mgw-toggle-agent-details"]'));
        }
        break;
      }
      case 'mgw-save-agent-details': {
        if (!v4 || !v4.gateway) break;
        var escSaveAg = cssEsc(agentId);
        var detAgForm = settings && settings.querySelector('[data-mgw-agent-details-form="' + escSaveAg + '"]');
        if (!detAgForm) break;
        var dfd = new FormData(detAgForm);
        var detMemBox = detAgForm.querySelector('input[name="memoryShared"]');
        var detUpRes = mutateV4(function () {
          var res = v4.gateway.updateAgent(agentId, {
            fastModelRef: dfd.get('fastModelRef') != null ? String(dfd.get('fastModelRef')) : '',
            subagentModelRef: dfd.get('subagentModelRef') != null ? String(dfd.get('subagentModelRef')) : '',
            effort: dfd.get('effort') != null ? String(dfd.get('effort')) : 'medium',
            modelExposure: dfd.get('modelExposure') != null ? String(dfd.get('modelExposure')) : 'all',
            memoryShared: Boolean(detMemBox && detMemBox.checked)
          });
          if (res && res.ok) mgwUi.detailsAgentId = '';
          return res;
        }, '[data-mgw-agent-row="' + escSaveAg + '"] [data-action="mgw-toggle-agent-details"]');
        if (detUpRes && detUpRes.ok) toast('已保存「' + detUpRes.agent.name + '」角色模型与接入详情');
        break;
      }
      case 'mgw-restore-agent': {
        if (!v4 || !v4.gateway || typeof v4.gateway.restoreAgentBackup !== 'function') break;
        var rstRes = mutateV4(function () {
          mgwUi.detailsAgentId = '';
          return v4.gateway.restoreAgentBackup(agentId);
        }, '[data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-connect-agent"]');
        if (rstRes && rstRes.ok) {
          toast(rstRes.restored
            ? ('已将「' + rstRes.agent.name + '」恢复至接管前的原始配置备份')
            : ('「' + rstRes.agent.name + '」暂无历史配置备份，已保持未连接状态'));
        }
        break;
      }
      case 'mgw-hide-agent': {
        if (!v4 || !v4.gateway || typeof v4.gateway.toggleHideAgent !== 'function') break;
        var hdRes = mutateV4(function () {
          if (mgwUi.detailsAgentId === agentId) mgwUi.detailsAgentId = '';
          if (mgwUi.snippetAgentId === agentId) mgwUi.snippetAgentId = '';
          return v4.gateway.toggleHideAgent(agentId);
        }, '[data-action="mgw-open-add-agent"]');
        if (hdRes && hdRes.ok) {
          toast(hdRes.agent.hidden ? ('已隐藏「' + hdRes.agent.name + '」（可在底部「已隐藏」折叠区恢复）') : ('已恢复显示「' + hdRes.agent.name + '」'));
        }
        break;
      }
      case 'mgw-toggle-snippet': {
        mgwUi.addAgentOpen = false;
        mgwUi.detailsAgentId = '';
        mgwUi.snippetAgentId = mgwUi.snippetAgentId === agentId ? '' : agentId;
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-toggle-snippet"]'));
        break;
      }
      case 'mgw-copy-snippet': {
        if (!v4 || !v4.gateway) break;
        var gwNow = getV4Gateway();
        var targetAg = (gwNow.agents || []).find(function (a) { return a.id === agentId; });
        if (!targetAg) break;
        var snippetStr = v4.gateway.buildAgentConfigSnippet(targetAg);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          try {
            var clipPromise = navigator.clipboard.writeText(snippetStr);
            if (clipPromise && typeof clipPromise.then === 'function') {
              clipPromise.then(function () {
                toast('已复制「' + targetAg.name + '」接入配置片段');
              }, function () {
                toast('剪贴板写入被拒绝，请手动选中下方代码复制');
              });
            } else {
              toast('已复制「' + targetAg.name + '」接入配置片段');
            }
          } catch (clipSyncErr) {
            toast('剪贴板写入失败，请手动选中下方代码复制');
          }
        } else {
          var copied = false;
          try {
            var tmpTa = document.createElement('textarea');
            tmpTa.value = snippetStr;
            tmpTa.setAttribute('readonly', '');
            tmpTa.style.position = 'fixed';
            tmpTa.style.opacity = '0';
            document.body.appendChild(tmpTa);
            tmpTa.select();
            copied = Boolean(document.execCommand && document.execCommand('copy'));
            tmpTa.remove();
          } catch (fallbackCopyErr) {
            copied = false;
          }
          toast(copied ? ('已复制「' + targetAg.name + '」接入配置片段') : '当前环境无法访问剪贴板，请手动选中下方代码复制');
        }
        break;
      }
      case 'mgw-toggle-agent': {
        if (!v4 || !v4.gateway) break;
        var tgAgRes = mutateV4(function () { return v4.gateway.toggleAgentEnabled(agentId); }, '[data-mgw-agent-row="' + cssEsc(agentId) + '"] [data-action="mgw-toggle-agent"]');
        if (tgAgRes && tgAgRes.ok) {
          toast(tgAgRes.agent.enabled ? ('已启用 Agent「' + tgAgRes.agent.name + '」') : ('已停用 Agent「' + tgAgRes.agent.name + '」'));
        }
        break;
      }
      case 'mgw-remove-agent': {
        if (!v4 || !v4.gateway) break;
        mutateV4(function () {
          if (mgwUi.detailsAgentId === agentId) mgwUi.detailsAgentId = '';
          if (mgwUi.snippetAgentId === agentId) mgwUi.snippetAgentId = '';
          return v4.gateway.removeAgent(agentId);
        }, '[data-action="mgw-open-add-agent"]');
        toast('已移除该 Agent 接入配置');
        break;
      }
      case 'mgw-apply-profile': {
        if (!v4 || !v4.gateway || typeof v4.gateway.applyProfile !== 'function') break;
        var pfId = button.getAttribute('data-profile-id') || '';
        var pfRes = mutateV4(function () { return v4.gateway.applyProfile(pfId); }, '[data-action="mgw-apply-profile"][data-profile-id="' + cssEsc(pfId) + '"]');
        if (pfRes && pfRes.ok) {
          var fbNote = pfRes.fallbackCount ? ('（' + pfRes.fallbackCount + ' 项不可用模型已自动回退默认供应商）') : '';
          toast('已切换至方案「' + pfRes.profile.name + '」，同步 ' + pfRes.touched + ' 个 Agent' + fbNote);
        }
        break;
      }
      case 'mgw-delete-profile': {
        if (!v4 || !v4.gateway || typeof v4.gateway.deleteProfile !== 'function') break;
        var delPfId = button.getAttribute('data-profile-id') || '';
        var delPfRes = mutateV4(function () { return v4.gateway.deleteProfile(delPfId); }, '[data-action="mgw-open-add-profile"]');
        if (delPfRes && delPfRes.ok) {
          toast('已删除该场景方案');
        } else if (delPfRes && delPfRes.message) {
          toast(delPfRes.message);
        }
        break;
      }
      case 'mgw-open-add-profile': {
        mgwUi.addProfileOpen = true;
        mgwUi.profileDraftName = '';
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-mgw-add-profile-form] input[name="profileName"]'));
        break;
      }
      case 'mgw-close-add-profile': {
        mgwUi.addProfileOpen = false;
        mgwUi.profileDraftName = '';
        switchSettingsTab('gw-agents', false);
        focusLater(document.querySelector('.dsh-settings [data-action="mgw-open-add-profile"]'));
        break;
      }
      case 'mgw-save-profile': {
        if (!v4 || !v4.gateway || typeof v4.gateway.saveProfile !== 'function') break;
        var pfForm = settings && settings.querySelector('[data-mgw-add-profile-form]');
        var pfInput = pfForm && pfForm.querySelector('input[name="profileName"]');
        var pfName = pfInput ? String(pfInput.value || '').trim() : '';
        if (!pfName) {
          toast('请输入新方案名称');
          if (pfInput) pfInput.focus();
          break;
        }
        var spRes = mutateV4(function () {
          var res = v4.gateway.saveProfile(pfName);
          if (res && res.ok) {
            mgwUi.addProfileOpen = false;
            mgwUi.profileDraftName = '';
          }
          return res;
        }, '[data-action="mgw-open-add-profile"]');
        if (spRes && spRes.ok) {
          toast('已将当前 Agent 模型分配保存为方案「' + spRes.profile.name + '」');
        } else if (spRes && spRes.message) {
          toast(spRes.message);
        }
        break;
      }
      /* ---- 3. 本地记忆配置操作 ---- */
      case 'mgw-mem-toggle-enabled': {
        if (!v4 || !v4.gateway) break;
        var memEnGw = mutateV4(function () {
          var cur = v4.gateway.get();
          var nextOn = !(cur.localMemory && cur.localMemory.enabled !== false);
          return v4.gateway.updateLocalMemory({ enabled: nextOn });
        }, '[data-action="mgw-mem-toggle-enabled"]');
        toast(memEnGw && memEnGw.localMemory && memEnGw.localMemory.enabled ? '已启用本地记忆' : '已停用本地记忆');
        break;
      }
      case 'mgw-mem-toggle-privacy': {
        if (!v4 || !v4.gateway) break;
        var memPrGw = mutateV4(function () {
          var cur = v4.gateway.get();
          var nextPriv = !(cur.localMemory && cur.localMemory.privacyFilter !== false);
          return v4.gateway.updateLocalMemory({ privacyFilter: nextPriv });
        }, '[data-action="mgw-mem-toggle-privacy"]');
        toast(memPrGw && memPrGw.localMemory && memPrGw.localMemory.privacyFilter ? '已开启敏感信息隐私保护（不落盘）' : '已关闭敏感信息隐私保护');
        break;
      }
      case 'mgw-mem-save-terms': {
        if (!v4 || !v4.gateway) break;
        var termsForm = settings && settings.querySelector('[data-mgw-mem-terms-form]');
        var termsInput = termsForm && termsForm.querySelector('input[name="ignoreTerms"]');
        var termsVal = termsInput ? String(termsInput.value || '').trim() : '';
        mgwUi.memTermsDirty = false;
        mgwUi.memTermsDraft = null;
        mutateV4(function () {
          return v4.gateway.updateLocalMemory({ ignoreTerms: termsVal });
        }, '[data-action="mgw-mem-save-terms"]');
        toast('已保存自定义忽略词');
        break;
      }
      case 'mgw-mem-compact': {
        if (!v4 || !v4.gateway) break;
        mutateV4(function () { return v4.gateway.compactLocalMemory(); }, '[data-action="mgw-mem-compact"]');
        toast('已完成本地记忆去重与压缩整理');
        break;
      }
      case 'mgw-mem-export': {
        var expGw = getV4Gateway();
        var expMem = getV4Memory();
        var mdLines = [
          '# SpeedBear 本地记忆备份',
          '',
          '- 存储目录：' + ((expGw.localMemory && expGw.localMemory.storagePath) || '$DSH_HOME/memory/'),
          '- 提取方式：' + ((expGw.localMemory && expGw.localMemory.extractMode) || 'auto'),
          '- 忽略词：' + ((expGw.localMemory && expGw.localMemory.ignoreTerms) || '无'),
          '',
          '## 记忆条目 (' + (expMem.items ? expMem.items.length : 0) + ')',
          ''
        ];
        (expMem.items || []).forEach(function (it, idx) {
          var bodyText = String(it.redactedText || it.text || it.content || it.summary || '').trim();
          var meta = it.source ? ('（' + it.source + '）') : '';
          mdLines.push((idx + 1) + '. [' + (it.scopeLabel || it.scopeKind || '本地') + '] ' + bodyText + meta);
        });
        triggerTextDownload('speedbear-local-memory.md', mdLines.join('\n'), 'text/markdown;charset=utf-8');
        toast('已导出本地记忆 Markdown 备份');
        break;
      }
      case 'mgw-mem-clear': {
        if (!v4 || !v4.gateway) break;
        mutateV4(function () { return v4.gateway.clearLocalMemoryCache(); }, '[data-action="mgw-mem-clear"]');
        toast('已清空本机临时记忆缓存');
        break;
      }
      /* ---- 4. 用量统计操作 ---- */
      case 'mgw-usage-range': {
        var nextRange = button.getAttribute('data-range') || 'today';
        mgwUi.usageRange = nextRange === '7d' || nextRange === '30d' ? nextRange : 'today';
        switchSettingsTab('gw-usage', false);
        focusLater(document.querySelector('.dsh-settings [data-action="mgw-usage-range"][data-range="' + mgwUi.usageRange + '"]'));
        break;
      }
      case 'mgw-usage-export': {
        if (!v4 || !v4.gateway) break;
        var rangeKey = mgwUi.usageRange || 'today';
        var csv = v4.gateway.exportUsageCsv(rangeKey);
        triggerTextDownload('speedbear-usage-' + rangeKey + '.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
        toast('已导出用量统计 CSV 文件');
        break;
      }
      case 'mgw-usage-reset': {
        if (!v4 || !v4.gateway) break;
        mgwUi.usageRange = 'today';
        mgwUi.usageAgentFilter = 'all';
        mutateV4(function () { return v4.gateway.resetTodayUsage(); }, '[data-action="mgw-usage-reset"]');
        toast('已重置今日用量统计');
        break;
      }
      case 'memops-toggle-remote': {
        if (!v4 || !v4.memory) break;
        var remoteMem = mutateV4(function () {
          var cur = v4.memory.getState();
          return v4.memory.setRemoteOnline(!cur.remoteOnline);
        }, '[data-action="memops-toggle-remote"]');
        toast(remoteMem && remoteMem.remoteOnline ? '远端 MemoryBear 已恢复在线' : '已模拟远端 MemoryBear 离线（自动降级 L0/L1 本地召回）');
        break;
      }
      case 'memops-toggle-idem': {
        if (!v4 || !v4.memory) break;
        var idemMem = mutateV4(function () { return v4.memory.toggleIdempotencyUpgrade(); }, '[data-action="memops-toggle-idem"]');
        toast(idemMem && idemMem.idempotencyUpgrade ? '已启用 V2 Idempotency-Key 增强，支持安全核对/重放 uncertain' : '已关闭 V2 Idempotency-Key 增强（维持非幂等防重发）');
        break;
      }
      case 'memops-flush': {
        if (!v4 || !v4.memory) break;
        var flushRes = mutateV4(function () { return v4.memory.flushOutbox(); }, '[data-action="memops-flush"]');
        if (!flushRes || !flushRes.touched) {
          toast('当前无待推送 Outbox 条目（uncertain 按规范禁止自动重试）');
        } else if (flushRes.state && !flushRes.state.remoteOnline) {
          toast('远端离线：' + flushRes.touched + ' 条已转入 retry_wait（发包前断网，安全可重发）');
        } else {
          toast('已推送 ' + flushRes.touched + ' 条 Outbox，远端已受理（data.task_id）');
        }
        break;
      }
      case 'memops-sim-timeout': {
        if (!v4 || !v4.memory) break;
        var preMem = v4.memory.getState();
        if (!preMem.remoteOnline) {
          toast('远端当前处于离线降级，请先开启远端连通性再模拟发包后超时');
          break;
        }
        mutateV4(function () {
          var st = v4.memory.getState();
          var hasQueue = Array.isArray(st.outbox) && st.outbox.some(function (entry) {
            return entry && (entry.state === 'pending' || entry.state === 'retry_wait');
          });
          if (!hasQueue && typeof v4.memory.capture === 'function') {
            v4.memory.capture({
              scopeKind: 'personal',
              source: '诊断演练（发包超时测试）',
              text: '诊断探针记忆：验证 POST /v1/memory/write 发包后读响应超时进入 uncertain（13800138000 已自动脱敏）。'
            });
          }
          return v4.memory.flushOutbox({ simulateTimeout: true });
        }, '[data-action="memops-sim-timeout"]');
        toast('已模拟发包后读响应超时：条目已标记 uncertain 并禁止自动重试');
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
    var v4 = window.DSH_V4;
    var keyProtoSel = event.target.closest('[data-mgw-key-proto]');
    if (keyProtoSel && v4 && v4.gateway && typeof v4.gateway.setKeyProtocol === 'function') {
      event.stopPropagation();
      var kpProvId = keyProtoSel.getAttribute('data-provider-id');
      var kpKeyId = keyProtoSel.getAttribute('data-key-id');
      var kpProto = keyProtoSel.value || 'any';
      captureEditProviderDraft(document.querySelector('.dsh-settings'), kpProvId);
      mutateV4(function () {
        return v4.gateway.setKeyProtocol(kpProvId, kpKeyId, kpProto);
      }, '[data-mgw-key-proto][data-provider-id="' + cssEsc(kpProvId) + '"][data-key-id="' + cssEsc(kpKeyId) + '"]');
      toast('已更新该凭据的协议绑定');
      return;
    }
    var addRegionSel = event.target.closest('[data-mgw-add-region]');
    if (addRegionSel) {
      event.stopPropagation();
      var nextReg = addRegionSel.value === 'global' ? 'global' : 'cn';
      mgwUi.addProviderDraft = Object.assign({}, mgwUi.addProviderDraft || {});
      mgwUi.addProviderDraft.region = nextReg;
      var regPresets = (v4 && v4.gateway && v4.gateway.PROVIDER_PRESETS) || {};
      var regPreset = mgwUi.addProviderDraft.presetKey ? regPresets[mgwUi.addProviderDraft.presetKey] : null;
      if (regPreset && regPreset.regions && regPreset.regions[nextReg]) {
        mgwUi.addProviderDraft.baseURL = regPreset.regions[nextReg];
        var parentAddForm = addRegionSel.closest('[data-mgw-add-provider-form]');
        var baseUrlField = parentAddForm && parentAddForm.querySelector('input[name="baseURL"]');
        if (baseUrlField) baseUrlField.value = regPreset.regions[nextReg];
      }
      return;
    }
    var agentModelSel = event.target.closest('[data-mgw-agent-model]');
    if (agentModelSel && v4 && v4.gateway) {
      event.stopPropagation();
      var agId = agentModelSel.getAttribute('data-mgw-agent-model');
      var nextModelRef = agentModelSel.value;
      var agUpRes = mutateV4(function () { return v4.gateway.updateAgent(agId, { modelRef: nextModelRef }); }, '[data-mgw-agent-model="' + cssEsc(agId) + '"]');
      if (agUpRes && agUpRes.ok) toast('已将「' + agUpRes.agent.name + '」绑定模型切换为 ' + nextModelRef);
      return;
    }
    var memSel = event.target.closest('[data-mgw-mem-select]');
    if (memSel && v4 && v4.gateway) {
      event.stopPropagation();
      var memField = memSel.getAttribute('data-mgw-mem-select');
      var memPatch = {};
      memPatch[memField] = memField === 'retentionDays' ? Number(memSel.value) : memSel.value;
      mutateV4(function () { return v4.gateway.updateLocalMemory(memPatch); }, '[data-mgw-mem-select="' + memField + '"]');
      toast('已更新本地记忆配置');
      return;
    }
    var usageAgentSel = event.target.closest('[data-mgw-usage-agent]');
    if (usageAgentSel) {
      event.stopPropagation();
      mgwUi.usageAgentFilter = usageAgentSel.value || 'all';
      switchSettingsTab('gw-usage', false);
      focusLater(document.querySelector('.dsh-settings [data-mgw-usage-agent]'));
      return;
    }
    var addProvFormCh = event.target.closest('[data-mgw-add-provider-form]');
    if (addProvFormCh && event.target.name) {
      mgwUi.addProviderDraft = Object.assign({}, mgwUi.addProviderDraft || {});
      mgwUi.addProviderDraft[event.target.name] = event.target.value;
      return;
    }
    var addAgFormCh = event.target.closest('[data-mgw-add-agent-form]');
    if (addAgFormCh && event.target.name) {
      mgwUi.addAgentDraft = Object.assign({}, mgwUi.addAgentDraft || {});
      mgwUi.addAgentDraft[event.target.name] = event.target.type === 'checkbox' ? Boolean(event.target.checked) : event.target.value;
      return;
    }
    var editProvFormCh = event.target.closest('[data-mgw-edit-provider-form]');
    if (editProvFormCh && event.target.name) {
      captureEditProviderDraft(document.querySelector('.dsh-settings'), editProvFormCh.getAttribute('data-mgw-edit-provider-form'));
      return;
    }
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
    if (!event.target || !event.target.closest || !event.target.closest('.dsh-settings')) return;
    var settings = document.querySelector('.dsh-settings');
    if (event.target.hasAttribute('data-mgw-search')) {
      mgwUi.providerQuery = event.target.value;
      updateProviderSearchInPlace(settings);
      return;
    }
    var addProvForm = event.target.closest('[data-mgw-add-provider-form]');
    if (addProvForm) {
      mgwUi.addProviderDraft = Object.assign({}, mgwUi.addProviderDraft || {});
      if (event.target.name) mgwUi.addProviderDraft[event.target.name] = event.target.value;
      return;
    }
    var addAgentForm = event.target.closest('[data-mgw-add-agent-form]');
    if (addAgentForm) {
      mgwUi.addAgentDraft = Object.assign({}, mgwUi.addAgentDraft || {});
      if (event.target.name) {
        mgwUi.addAgentDraft[event.target.name] = event.target.type === 'checkbox' ? Boolean(event.target.checked) : event.target.value;
      }
      return;
    }
    var addProfileForm = event.target.closest('[data-mgw-add-profile-form]');
    if (addProfileForm && event.target.name === 'profileName') {
      mgwUi.profileDraftName = event.target.value;
      return;
    }
    var memTermsForm = event.target.closest('[data-mgw-mem-terms-form]');
    if (memTermsForm && event.target.name === 'ignoreTerms') {
      var savedTerms = String(((getV4Gateway().localMemory || {}).ignoreTerms) || '');
      mgwUi.memTermsDraft = event.target.value;
      mgwUi.memTermsDirty = event.target.value !== savedTerms;
      return;
    }
    var editProvForm = event.target.closest('[data-mgw-edit-provider-form]');
    if (editProvForm && event.target.name) {
      if (event.target.name === 'modelsText') {
        var defSelect = editProvForm.querySelector('select[name="defaultModel"]');
        if (defSelect) {
          var curVal = defSelect.value;
          var seenOpt = Object.create(null);
          var parsedModels = String(event.target.value || '').split(/[,，\n]+/).map(function (s) { return s.trim(); }).filter(function (s) {
            if (!s || seenOpt[s]) return false;
            seenOpt[s] = true;
            return true;
          });
          if (parsedModels.length) {
            var nextSelected = parsedModels.indexOf(curVal) >= 0 ? curVal : parsedModels[0];
            defSelect.innerHTML = parsedModels.map(function (m) {
              return '<option value="' + esc(m) + '"' + (m === nextSelected ? ' selected' : '') + '>' + esc(m) + '</option>';
            }).join('');
          }
        }
      }
      captureEditProviderDraft(settings, editProvForm.getAttribute('data-mgw-edit-provider-form'));
      return;
    }
    if (event.target.tagName !== 'INPUT') return;
    var scope = event.target.getAttribute('data-search');
    if (scope) filterItems(event.target);
  }
  function handleKeydown(event) {
    var settings = document.querySelector('.dsh-settings');
    if (!settings || cancelShortcutRecording) return;
    if (event.key === 'Enter' && event.target && event.target.hasAttribute && event.target.hasAttribute('data-mgw-add-keys-input')) {
      var akProv = event.target.getAttribute('data-mgw-add-keys-input');
      var akBtn = settings.querySelector('[data-action="mgw-add-keys"][data-provider-id="' + cssEsc(akProv) + '"]');
      if (akBtn) {
        event.preventDefault();
        akBtn.click();
        return;
      }
    }
    if (event.key === 'Enter' && event.target && event.target.hasAttribute && event.target.hasAttribute('data-mgw-search')) {
      var importBtn = settings.querySelector('[data-action="mgw-smart-import"]');
      if (importBtn) {
        event.preventDefault();
        importBtn.click();
        return;
      }
    }
    var open = settings.querySelector('.st-suboverlay:not([hidden])');
    var modal = open ? open.querySelector('[role="dialog"]') : settings.querySelector('.st-modal');
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (open) {
        closeOverlay(open.id);
      } else {
        var focusBackSel = closeInlineMgwForms();
        if (focusBackSel) {
          switchSettingsTab(getActiveSettingsTab(), false);
          try {
            var focusBackEl = document.querySelector('.dsh-settings ' + focusBackSel);
            if (focusBackEl && typeof focusBackEl.focus === 'function') {
              try { focusBackEl.focus({ preventScroll: true }); } catch (e) { focusBackEl.focus(); }
            }
          } catch (ignoreFocusBack) {}
        } else {
          closeSettings();
        }
      }
    }
    if (event.key === 'Tab' && modal) {
      var controls = Array.prototype.filter.call(modal.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), summary, [tabindex="0"]'), function (element) {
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
  function handleSubmit(event) {
    if (!event.target || !event.target.closest || !event.target.closest('.dsh-settings')) return;
    var form = event.target;
    var submitBtn = form.querySelector('button[type="submit"][data-action]');
    if (!submitBtn) return;
    event.preventDefault();
    submitBtn.click();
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
      document.addEventListener('submit', handleSubmit);
      document.addEventListener('keydown', handleKeydown);
      window.addEventListener('v4-runtime-change', handleV4RuntimeChange);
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
