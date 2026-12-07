(function () {
  'use strict';
  var D = window.DSH;
  var E = D.esc;
  var I = D.icon;
  var ORG = window.DSH_ORG_V2;
  var memorySystem = window.DSH_MEMORY_SYSTEM;
  var agentBuilder = window.DSH_AGENT_BUILDER;
  var pageKey = document.body.dataset.page || 'index';
  var routeProduct = pageKey === 'memory-system' || pageKey === 'memory-session' ? 'memory' : 'agent';
  var productMode = routeProduct;
  var agentRoutePage = pageKey === 'chat' ? 'chat' : 'index';
  var agentRouteSearch = routeProduct === 'agent' && pageKey === 'chat' ? location.search : '';
  var currentPopup = null;
  var popupTrigger = null;
  var dialogTrigger = null;
  var toastTimer;
  var params = new URLSearchParams(location.search);
  var setting = function (key, fallback) { return D.read('dsh-replica.setting.' + key, fallback); };
  var permissionValues = { workspaceWrite: '工作区内修改', readOnly: '仅可查看', fullAccess: '完全权限' };
  var permissionKeys = { '工作区内修改': 'workspaceWrite', '仅可查看': 'readOnly', '完全权限': 'fullAccess' };
  var model = D.read('dsh-replica-model', 'DeepSeek V3.2');
  var permissionKey = setting('permission', permissionKeys[D.read('dsh-replica-permission', '工作区内修改')] || 'workspaceWrite');
  var permission = permissionValues[permissionKey] || '工作区内修改';
  var workspace = D.read('dsh-replica-workspace', '人事行政与商城试点');
  var workspaces;
  try { workspaces = JSON.parse(D.read('dsh-replica-workspaces', '[]')); } catch (invalidWorkspaces) { workspaces = []; }
  if (!Array.isArray(workspaces) || !workspaces.length) workspaces = ['人事行政与商城试点', '人事行政部', '商城项目组'];
  if (workspaces.indexOf(workspace) < 0) workspaces.unshift(workspace);

  function isCodingViewEnabled() {
    return setting('coding-view', 'false') === 'true';
  }
  function isApplicationWorkbenchActive() {
    return window.DSH_APPLICATION_WORKBENCH &&
      typeof window.DSH_APPLICATION_WORKBENCH.isActive === 'function' &&
      window.DSH_APPLICATION_WORKBENCH.isActive();
  }
  function isSuperBearSessionActive() {
    return !isApplicationWorkbenchActive() &&
      window.DSH_SUPER_BEAR_ENTRY &&
      typeof window.DSH_SUPER_BEAR_ENTRY.isSessionActive === 'function' &&
      window.DSH_SUPER_BEAR_ENTRY.isSessionActive();
  }
  function draftStorageKey() {
    var liveParams = new URLSearchParams(location.search);
    var mode = liveParams.get('mode');
    if (mode === 'app-run' || mode === 'app-builder') {
      return 'dsh-replica-draft-' + mode + '-' + (liveParams.get('app') || liveParams.get('draft') || 'new');
    }
    return 'dsh-replica-draft';
  }
  var storedDraft = params.get('mode') === 'app-builder' && params.get('draft') === 'new' ? '' : D.read(draftStorageKey(), '');
  var theme = setting('theme', D.read('dsh-replica-theme', 'light'));
  var pendingAttachments = [];
  var turns = [];
  var isReplying = false;
  var productTransition = null;
  var modeNames = {
    'recruitment-suite': '招聘初筛与候选人评估看板',
    'onboarding-suite': '新员工入职引导看板',
    'admin-meeting-suite': '行政会议秘书与督办看板',
    'mall-service-suite': '商城商品问答与两段式售后看板',
    'meeting-notes': '会议纪要整理',
    'knowledge-qa': '行政制度与差旅问答助手',
    'hr-onboarding': '新员工入职向导'
  };

  function setTheme(value) {
    theme = value;
    D.save('dsh-replica-theme', value);
    D.save('dsh-replica.setting.theme', value);
    var dark = value === 'dark' || (value === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.body.toggleAttribute('data-ds-dark-theme', dark);
    document.body.dataset.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }
  function toast(text) {
    clearTimeout(toastTimer);
    var el = document.getElementById('app-toast');
    if (!el) {
      el = document.createElement('div'); el.id = 'app-toast'; el.className = 'toast';
      el.setAttribute('role', 'status'); document.body.appendChild(el);
    }
    el.textContent = text;
    el.hidden = false;
    toastTimer = setTimeout(function () { el.hidden = true; }, 3200);
  }
  D.setTheme = setTheme;
  D.toast = toast;
  D.applySettings = function () {
    document.body.style.setProperty('--chat-font-size', setting('font-size-text', '14') + 'px');
    document.body.style.setProperty('--chat-code-font-size', setting('font-size-code', '11') + 'px');
    ['text', 'code', 'terminal'].forEach(function (role) {
      var font = setting('font-' + role, '');
      var property = '--dsh-font-family-' + role;
      if (font) document.body.style.setProperty(property, font);
      else document.body.style.removeProperty(property);
    });
  };
  setTheme(theme);
  D.applySettings();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (theme === 'system') setTheme('system'); });

  document.addEventListener('input', function (event) {
    if (!event.target.matches('input[data-iso-date]')) return;
    var value = event.target.value;
    var date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T12:00:00Z') : null;
    event.target.setCustomValidity(value && (!date || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) ? '请输入有效日期，格式为 YYYY-MM-DD' : '');
  });

  var nav = [
    ['workbench', '待我确认', 'gauge-outline'],
    ['agents', '数字同事', 'agent-preset-outline'],
    ['application-center', '业务应用', 'apps-add-outline'],
    ['knowledge', '资料与记忆', 'browse-outline']
  ];

  function iconButton(name, label, action, extra, className) {
    return '<button class="icon-button' + (className ? ' ' + className : '') + '" type="button" title="' + E(label) + '" aria-label="' + E(label) + '" data-action="' + action + '" ' + (extra || '') + '>' + I(name, 16) + '</button>';
  }

  function getRecentSessionsForRole() {
    var roleId = '';
    try {
      var prof = JSON.parse(D.read('dsh-replica.apple-onboarding.v1', 'null') || 'null');
      if (prof && prof.roleId) roleId = prof.roleId;
    } catch (e) { /* ignore */ }
    var activeHref = D.read('dsh-replica.sb-active-id', '') ? 'chat.html?from=super-bear' : 'chat.html';
    if (roleId === 'hr') {
      return [
        { title: '初筛高级产品经理候选人简历', age: '今天', href: activeHref, key: '' },
        { title: '核对下周拟入职新同事材料', age: '今天', href: 'chat.html?session=meeting-demo', key: 'meeting-demo' },
        { title: '汇总一面面试官评估反馈', age: '昨天', href: 'chat.html?session=hr-feedback', key: 'hr-feedback' }
      ];
    }
    if (roleId === 'admin') {
      return [
        { title: '整理周会录音决议与待办清单', age: '今天', href: 'chat.html?session=meeting-demo', key: 'meeting-demo' },
        { title: '跟进三楼会议室设备巡检事项', age: '今天', href: activeHref, key: '' },
        { title: '解答员工差旅住宿与报销标准', age: '昨天', href: 'chat.html?session=admin-policy', key: 'admin-policy' }
      ];
    }
    if (roleId === 'mall') {
      return [
        { title: '拟定订单外箱破损售后补偿回复', age: '今天', href: 'chat.html?session=mall-demo', key: 'mall-demo' },
        { title: '核对冬季新品公开规格参数表', age: '今天', href: activeHref, key: '' },
        { title: '汇总本周高频售后咨询问题', age: '昨天', href: 'chat.html?session=mall-faq', key: 'mall-faq' }
      ];
    }
    return [
      { title: '整理产品周会决议与排期风险', age: '今天', href: 'chat.html?session=meeting-demo', key: 'meeting-demo' },
      { title: '跟进重点客户拜访与需求台账', age: '今天', href: activeHref, key: '' },
      { title: '汇总版本验收问题与跟进清单', age: '昨天', href: 'chat.html?session=product-review', key: 'product-review' }
    ];
  }

  function renderRecentSessionRows() {
    var recents = getRecentSessionsForRole();
    return recents.map(function (r, idx) {
      var isAct = pageKey === 'chat' && (r.key ? params.get('session') === r.key : !params.has('session'));
      return '<a class="session-row' + (isAct ? ' active' : '') + '" href="' + r.href + '"><span class="session-name"' + (idx === 0 ? ' id="sidebar-chat-title"' : '') + '>' + E(r.title) + '</span><span class="session-age">' + E(r.age) + '</span></a>';
    }).join('');
  }
  D.refreshSidebarRecents = function () {
    var box = document.getElementById('workspace-sessions');
    if (box) box.innerHTML = renderRecentSessionRows();
  };

  function pendingConfirmationCount() {
    var wb = window.DSH_WORKBENCH;
    if (wb && typeof wb.allTasks === 'function') return wb.allTasks().filter(function (task) { return task.status === 'review'; }).length;
    var stored = Number(D.read('dsh-replica.pending-confirmations', '4'));
    return Number.isFinite(stored) && stored >= 0 ? stored : 4;
  }
  D.refreshPendingConfirmationCount = function () {
    var count = pendingConfirmationCount();
    document.querySelectorAll('[data-pending-confirmation-count]').forEach(function (node) { node.textContent = count; });
  };
  window.addEventListener('workbench-data-change', D.refreshPendingConfirmationCount);
  window.addEventListener('storage', D.refreshPendingConfirmationCount);

  function sidebar() {
    var startPage = 'index.html';
    var productName = 'mem-loop';
    var productFish = D.fish(28);
    return '<aside class="sidebar" aria-label="主导航"><div class="brand-row"><a class="brand" href="' + startPage + '" aria-label="' + productName + ' 首页">' + productFish + '<span class="redbear-brand-name">' + productName + '</span></a>' + iconButton('panel-left', '收起侧边栏', 'sidebar-toggle') + '</div>' +
      '<a class="new-session" href="' + startPage + '" title="找小熊办事" data-new-session>' + I('new-chat-outline', 16) + '<span>找小熊办事</span></a><nav class="panel-list" aria-label="全局面板">' +
      nav.map(function (item) {
        var active = pageKey === item[0] ||
          (item[0] === 'agents' && ['agents', 'agent-builder'].indexOf(pageKey) >= 0) ||
          (item[0] === 'application-center' && ['application-run', 'automations'].indexOf(pageKey) >= 0) ||
          (item[0] === 'knowledge' && ['knowledge', 'skills', 'memory', 'memory-bear', 'memory-library', 'memory-profile', 'connectors'].indexOf(pageKey) >= 0);
        var badge = item[0] === 'workbench' ? '<span data-pending-confirmation-count style="margin-left:auto;padding:1px 7px;border-radius:999px;background:var(--v3-amber-soft);color:var(--v3-amber);font-size:11px;font-weight:500">' + pendingConfirmationCount() + '</span>' : '';
        return '<a class="nav-item' + (active ? ' active' : '') + '" href="' + item[0] + '.html" title="' + item[1] + '"' + (active ? ' aria-current="page"' : '') + '>' + I(item[2], 16) + '<span class="nav-label">' + item[1] + '</span>' + badge + '</a>';
      }).join('') +
      '</nav>' +
      '<section class="workspace-browser" aria-label="最近办过的事"><div class="workspace-heading"><span>最近办过的事</span></div>' +
      '<div class="session-tree" aria-label="近期记录"><div id="workspace-sessions">' +
      renderRecentSessionRows() +
      '</div></div></section>' +
      '<footer class="sidebar-foot"><button class="nav-item" type="button" data-action="account-menu" aria-haspopup="menu" title="设置与外观">' + I('settings-outline', 16) + '<span class="nav-label">设置与外观</span></button></footer></aside>';
  }

  /* Five-Zeros De-Geeked Composer: hides model & sandbox selectors unless admin explicitly enables coding-view */
  function composer(isChat) {
    var expertControls = isCodingViewEnabled()
      ? '<button type="button" class="selector permission-selector" data-action="permission-menu" aria-label="访问模式">' + I('shield', 14) + '<span id="permission-label">' + E(permission) + '</span>' + I('chevron-down', 11) + '</button>' +
        '<button type="button" class="selector model-selector" data-action="model-menu" aria-label="选择模型"><span id="model-label">' + E(model) + '</span>' + I('chevron-down', 12) + '</button>'
      : '<span class="v3-zero-trust-bar"><span class="v3-trust-pill">' + I('sparkle', 12) + '模型自动路由</span><span class="v3-trust-pill is-shield">' + I('shield-outline', 12) + '外发与变更前必经你确认</span></span>';

    return '<form class="composer" data-composer-form><div class="composer-attachments" hidden></div><textarea id="composer-input" class="composer-input" aria-label="消息" placeholder="直接用业务大白话描述目标或修改意见（无需写提示词，附上资料即可开始）…" rows="2"></textarea>' +
      '<div class="composer-controls"><div class="composer-controls-left">' + iconButton('plus', '添加业务资料或引用制度', 'composer-add', '', 'attach-button') +
      expertControls + '</div>' +
      '<div class="composer-controls-right">' +
      '<button class="send-button" type="submit" title="发送消息" aria-label="发送消息" disabled>' + I('send-outline', 22) + '</button></div></div></form>' +
      (isChat ? '<div class="chat-stats"><span class="memory-dock">' + I('personalization-outline', 12) + '<button type="button" data-action="memory-toggle" aria-pressed="true">已关联授权记忆与两段式知识库</button></span><span>支持随时打开右侧「透明依据柜」核对出处</span></div>' : '');
  }

  function home() {
    if (window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.render === 'function') {
      return window.DSH_SUPER_BEAR_ENTRY.render();
    }
    return '<section class="home-page"><div class="hero-space"><div class="hero-stack"><h1>让非技术人员也能把组织智能化</h1>' + composer(false) + '</div></div></section>';
  }

  function defaultPilotAnswer(pack) {
    var p = pack || (ORG ? ORG.getPackById('pack-hr-recruit') : null);
    if (!p || !ORG) return '<p>已为你准备好「招聘初筛与候选人评估」组织能力包（L3）。</p>';
    return '<p>已围绕<strong>「' + E(p.name) + '」</strong>为你装载完整的四层组织资产（无需编写任何提示词或配置代码）：</p>' +
      ORG.renderFourLayerPackHtml(p) +
      '<p class="demo-inline">你可以直接在下方用日常语言调整评分权重、推送时间或外发确认边界。</p>';
  }

  function assistantMessage(content) {
    return '<article class="message assistant-message"><div class="assistant-identity">' + D.fish(22, 'assistant') + '<span>Super Bear · 组织能力顾问</span></div><div class="assistant-content">' + content + '</div><div class="message-actions">' + iconButton('copy-outline', '复制回复', 'copy-message') + iconButton('like-outline', '采纳', 'like-message') + iconButton('dislike-outline', '纠偏反馈（记入沉淀层）', 'dislike-message') + iconButton('refresh-outline', '重新整理', 'regenerate-message') + '</div></article>';
  }
  function userMessage(content, attachments) {
    return '<article class="message user-message"><div class="user-bubble">' + E(content) + (attachments && attachments.length ? '<div class="sent-attachments">' + attachments.map(function (name) { return '<span>' + I('paperclip-outline', 12) + E(name) + '</span>'; }).join('') + '</div>' : '') + '</div></article>';
  }

  function chat() {
    if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderChatShell === 'function') {
      return window.DSH_SUPER_BEAR_ENTRY.renderChatShell(workspace, composer(true));
    }
    var saved = D.read(chatStorageKey(), '');
    try { turns = JSON.parse(saved) || []; } catch (invalidSavedChat) { turns = []; }
    if (!Array.isArray(turns)) turns = [];
    if (!turns.length) {
      if (params.get('session') === 'meeting-demo' && ORG) {
        turns = [{ user: '把今天人事行政周会的拾音工牌录音整理成纪要，并生成企微催办卡片', html: defaultPilotAnswer(ORG.getPackById('pack-admin-meeting')) }];
      } else if (params.get('session') === 'mall-demo' && ORG) {
        turns = [{ user: '检查商城客诉赔付规则的两段式权限，确保客服答复买家时不泄露内部赔付底线', html: defaultPilotAnswer(ORG.getPackById('pack-mall-service')) }];
      } else if (params.get('mode') === 'app-run') {
        var runApp = params.get('app') || 'recruitment-suite';
        var runName = modeNames[runApp] || '业务能力包';
        turns = [{ user: '进入 ' + runName + ' 协作模式', html: '<p>已挂载 <strong>' + E(runName) + '</strong> 的记忆依据与 L2 SOP 规则卡。直接告诉我本次要处理的业务资料或想调整的规则即可。</p>' }];
      } else {
        turns = [{ user: '我们是 200 人企业的人事团队，筛简历太累，帮我配好招聘初筛能力包。', html: defaultPilotAnswer(ORG ? ORG.getPackById('pack-hr-recruit') : null) }];
      }
    }
    var modeTitle = params.get('session') === 'meeting-demo'
      ? '人事行政周会录音转行动项'
      : params.get('session') === 'mall-demo'
        ? '商城客诉两段式权限核验'
        : params.get('mode') === 'app-run'
          ? (modeNames[params.get('app')] || '能力包协作')
          : params.get('mode') === 'app-builder'
            ? '组织顾问式能力包构建'
            : '产品岗简历初筛能力包共创';

    return '<section class="chat-page"><header class="chat-header"><div class="chat-title-row"><button class="selector" data-action="workspace-menu">' + E(workspace) + '</button><span>/</span><span class="current" id="chat-title">' + E(modeTitle) + '</span>' + iconButton('ellipsis-outline', '更多会话操作', 'session-menu') + '<button class="v3-role-pill-btn" type="button" data-action="right-toggle" style="margin-left:auto">' + I('shield-outline', 14) + '<span>透明依据与产物柜</span></button></div>' +
      '<nav class="chat-tabs" aria-label="会话视图"><button class="active" data-action="chat-view" data-view="conversation">协作对话</button><button data-action="chat-view" data-view="pack-layers">能力包四层透视</button><button data-action="chat-view" data-view="trajectory">执行与核验记录</button></nav></header><div class="chat-transcript" id="chat-transcript">' +
      turns.map(function (turn) { return userMessage(turn.user, turn.attachments) + assistantMessage(turn.html); }).join('') + '</div><div class="chat-composer-dock">' + composer(true) + '</div></section>';
  }

  /* Upgraded skills.html -> L2 可视化业务方法与 SOP 规则库（彻底替代 /browser, /review 极客斜杠命令） */
  function skills() {
    var packs = ORG ? ORG.getAllPacks() : [];
    return '<section class="page-content"><header class="page-head"><div><h1>业务方法与 SOP 规则库（L2）</h1><p>把岗位隐性经验沉淀为非技术人员可读、可改的业务 SOP 卡；同一份 SOP 挂载数字同事即升为 L3 数字同事，无需写提示词</p></div><div style="display:flex;gap:8px"><a class="btn" href="knowledge.html">' + I('browse-outline', 15) + ' 切换至企业知识库（L1）</a><a class="btn btn-primary" href="agent-builder.html">' + I('plus-outline', 15) + ' 用对话新建业务 SOP</a></div></header>' +
      '<div class="search-input">' + I('search', 16) + '<input type="search" placeholder="搜索人事、行政、商城业务 SOP 规则卡…" aria-label="搜索业务 SOP" data-filter="skills"></div>' +
      '<div class="v3-sop-grid">' +
      packs.map(function (p) {
        return '<article class="v3-sop-card skill-card" data-search="' + E((p.name + p.pilot + p.department + (p.methods || []).join(' ')).toLowerCase()) + '">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">' +
            '<div style="display:flex;align-items:center;gap:8px">' + ORG.levelBadge('L2', 'L2 方法卡 → 已挂载 ' + p.level) + '<span class="v3-trust-pill">' + E(p.pilot) + ' · ' + E(p.department) + '</span></div>' +
            '<span style="font-size:12px;color:var(--v3-muted)">维护人：' + E(p.owner) + '</span>' +
          '</div>' +
          '<h3 style="margin:2px 0">' + E(p.name.replace('能力包', ' SOP 规则卡')) + '</h3>' +
          '<ol class="v3-sop-rules">' + (p.methods || []).map(function (m) { return '<li>' + E(m) + '</li>'; }).join('') + '</ol>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:auto;padding-top:8px;border-top:1px solid var(--v3-border)">' +
            '<button type="button" class="btn" data-action="v3-inspect-pack" data-pack-id="' + E(p.id) + '">查看完整四层能力包</button>' +
            '<a class="btn btn-primary" href="' + E(p.surfaces.boardUrl) + '">在业务看板中运行 →</a>' +
          '</div>' +
        '</article>';
      }).join('') +
      '</div></section>';
  }

  function directory() {
    var entries = [
      ['super-bear', 'Super Bear（统一入口 + 30秒岗位定位）', 'sparkle'],
      ['workbench', '今日工作（安灯绳纠偏 + 组织 AI 地图）', 'gauge-outline'],
      ['application-center', '能力包与看板中心（L1–L4 + 个人脱敏升部门）', 'apps-add-outline'],
      ['application-run', '三大试点结构化业务看板（人事/行政/商城）', 'layers-outline'],
      ['agent-builder', '组织顾问式单窗口能力包工坊', 'agent-preset-outline'],
      ['agents', '数字同事目录（人 + Agent 协作）', 'users-outline'],
      ['connectors', '数据源与合规中心（触点层 + 原始记录收件箱）', 'database-outline'],
      ['memory', '多级长期记忆（个人 / 部门 / 企业）', 'personalization-outline'],
      ['knowledge', '企业知识库（企业资料库 两段式权限）', 'browse-outline'],
      ['skills', '业务方法与 SOP 规则库（L2）', 'checklist-outline'],
      ['automations', '定时巡检与主动推送规则', 'clock-outline'],
      ['settings', '系统设置与记忆引擎诊断（管理员）', 'settings-outline']
    ];
    return '<section class="page-content"><header class="page-head"><div><h1>组织智能全景原型导航（v2 方案落地版）</h1><p>围绕「组织能力包 L1–L4」与非技术用户「五个零」重构的闭环体验目录</p></div><a class="btn btn-primary" href="index.html">返回 Super Bear 首页</a></header><nav class="site-directory">' + entries.map(function (entry) { return '<a href="' + entry[0] + '.html">' + I(entry[2], 17) + '<span>' + entry[1] + '</span></a>'; }).join('') + '</nav></section>';
  }

  DSH_PAGES.index = { title: 'Super Bear', render: home };
  DSH_PAGES.chat = { title: '协作会话', render: chat };
  DSH_PAGES.skills = { title: '业务 SOP 规则库', render: skills };
  DSH_PAGES.pages = { title: '全景导航目录', render: directory };

  function rightEvidenceCabinet(tab) {
    var role = ORG ? ORG.getRole() : { name: '人事专员' };
    var pack = ORG ? ORG.getPackById(params.get('session') === 'mall-demo' ? 'pack-mall-service' : params.get('session') === 'meeting-demo' ? 'pack-admin-meeting' : 'pack-hr-recruit') : null;
    if (!pack) return '<p>暂无关联依据</p>';

    if (tab === 'outlets') {
      return '<div class="v3-drawer-section">' +
        '<h3>交付渠道与主动推送</h3>' +
        '<div class="v3-im-push-card">' +
          '<div class="v3-im-push-header"><span>' + E(pack.surfaces.imChannel) + '</span><span>AI 主动找人</span></div>' +
          '<p class="v3-im-push-title">' + E(pack.surfaces.imTitle) + '</p>' +
          '<p class="v3-im-push-body">' + E(pack.surfaces.imBody) + '</p>' +
        '</div>' +
        '<div class="v3-evidence-card"><strong>结构化业务看板</strong><small>' + E(pack.surfaces.boardName) + '</small><a class="btn" style="margin-top:6px" href="' + E(pack.surfaces.boardUrl) + '">打开业务看板' + I('right-up-outline', 14) + '</a></div>' +
        '<div class="v3-evidence-card"><strong>业务系统接入</strong><small>' + E(pack.surfaces.apiMcp) + '</small></div>' +
      '</div>';
    }
    if (tab === 'trust') {
      return '<div class="v3-drawer-section">' +
        '<h3>协作信任与经验积累</h3>' +
        '<div class="v3-evidence-card">' +
          '<strong>当前成熟度：' + E(pack.level) + '（目标 ' + E(pack.nextLevel) + '）</strong>' +
          '<small>连续无修改确认：' + E(pack.trustStreak) + ' / ' + E(pack.trustTarget) + ' 次</small>' +
          '<div class="v3-trust-bar-wrap"><span class="v3-trust-bar-fill" style="width:' + Math.min(100, Math.round(pack.trustStreak / pack.trustTarget * 100)) + '%"></span></div>' +
        '</div>' +
        (ORG.getSediments().slice(0, 3).map(function (s) {
          return '<div class="v3-evidence-card"><strong>' + E(s.layer) + ' · ' + E(s.tag) + '</strong><small>' + E(s.title) + '（' + E(s.time) + '）</small></div>';
        }).join('')) +
        '<a class="btn" href="workbench.html">查看待确认的进化建议' + I('right-up-outline', 14) + '</a>' +
      '</div>';
    }
    return '<div class="v3-drawer-section">' +
      '<h3>本轮调用记忆与制度依据</h3>' +
      '<p style="margin:0;font-size:12px;color:var(--v3-muted)">当前身份视角：<strong>' + E(role.name) + '</strong> · 按你的授权范围，查看关联记忆与资料原文</p>' +
      pack.grounding.memories.map(function (m) {
        return '<div class="v3-evidence-card"><strong>' + I('check-outline', 15) + '已召回授权记忆</strong><small>' + E(m) + '</small></div>';
      }).join('') +
      pack.grounding.wikis.map(function (w) {
        return '<div class="v3-evidence-card"><strong>' + I('deliver-doc', 15) + ' 关联知识库：《' + E(w.title) + '》</strong><div style="margin-top:4px">' + ORG.permBadge(w.perm, w.permLabel) + '</div></div>';
      }).join('') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="memory.html">管理记忆</a><a class="btn" href="knowledge.html">两层保密与引用权限</a></div>' +
    '</div>';
  }

  function rightPanel() {
    return '<button class="right-panel-backdrop" type="button" data-action="right-toggle" aria-label="关闭右侧边栏"></button><aside class="right-panel" id="right-panel" aria-label="透明依据与产物柜"><header class="right-header"><span>透明依据与产物柜</span>' + iconButton('x', '关闭右侧边栏', 'right-toggle') + '</header><nav class="right-tabs"><a href="#" data-action="right-tab" data-tab="files" class="active">调用依据</a><a href="#" data-action="right-tab" data-tab="outlets">产物与出口</a><a href="#" data-action="right-tab" data-tab="trust">伴飞与沉淀</a></nav><div class="right-content" id="right-content">' + rightEvidenceCabinet('files') + '</div></aside>';
  }

  function render() {
    routeProduct = memorySystem && typeof memorySystem.getProduct === 'function' ? memorySystem.getProduct() : productMode;
    var renderKey = routeProduct === 'memory' ? pageKey : (pageKey === 'memory-system' || pageKey === 'memory-session' ? 'index' : pageKey);
    var page = DSH_PAGES[renderKey] || DSH_PAGES.index;
    document.title = page.title + ' · mem-loop';
    document.body.classList.toggle('memory-system-mode', productMode === 'memory');
    var isSettings = page.settings || renderKey.indexOf('settings') === 0;
    var content = isSettings ? home() : page.render();
    var shellStart = 'index.html';
    var shellName = 'mem-loop';
    var shellFish = D.fish(20);
    document.getElementById('app').innerHTML = '<div class="app-frame' + (D.read('dsh-replica-sidebar', 'expanded') === 'collapsed' ? ' sidebar-collapsed' : '') + '" id="app-frame">' + sidebar() + '<div class="mobile-backdrop" data-action="sidebar-toggle"></div><div class="main-column"><header class="mobile-header">' + iconButton('panel-left', '展开侧边栏', 'sidebar-toggle') + '<a class="brand" href="' + shellStart + '">' + shellFish + '<span>' + shellName + '</span></a>' + iconButton('new-chat-outline', '新建协作', 'new-session') + '</header><div class="main-scroll" id="main-content">' + content + '</div></div>' + rightPanel() + '</div>' + (isSettings ? page.render() : '') + '<input type="file" id="file-picker" multiple hidden>';
    var composerInput = document.getElementById('composer-input');
    if (composerInput && !composerInput.closest('[data-sb-composer]')) {
      composerInput.value = params.get('prompt') || storedDraft;
      updateComposer(composerInput);
    }
    if (renderKey === 'chat' && isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.mountChatSession === 'function') {
      window.DSH_SUPER_BEAR_ENTRY.mountChatSession();
      if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (ignoreHashReplace) {} }
    } else if (renderKey === 'chat' && params.get('sent') === '1') {
      var transfer = new URLSearchParams(location.hash.slice(1));
      var pending = transfer.get('message') || D.read('dsh-replica-pending-message', '');
      if (pending) {
        var sbTransferred = window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.readTransferredContext === 'function' ? window.DSH_SUPER_BEAR_ENTRY.readTransferredContext() : null;
        try { pendingAttachments = JSON.parse(transfer.get('attachments') || D.read('dsh-replica-pending-attachments', '[]')); } catch (invalidAttachments) { pendingAttachments = []; }
        if (!Array.isArray(pendingAttachments)) pendingAttachments = [];
        turns = [];
        document.getElementById('chat-transcript').innerHTML = '';
        D.save('dsh-replica-pending-message', '');
        D.save('dsh-replica-pending-attachments', '[]');
        submitChat(pending, sbTransferred);
        if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (ignoreSentHash) {} }
      }
    }
    document.querySelectorAll('.main-column [data-action="right-toggle"]').forEach(function (button) {
      button.setAttribute('aria-controls', 'right-panel');
      button.setAttribute('aria-expanded', 'false');
    });
    var sbLiveTitle = isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.getSessionTitle === 'function' ? window.DSH_SUPER_BEAR_ENTRY.getSessionTitle() : '';
    var sessionTitle = sbLiveTitle || (params.get('session') === 'meeting-demo' ? '人事行政周会录音转行动项' : params.get('session') === 'mall-demo' ? '商城客诉两段式权限核验' : params.get('mode') === 'app-builder' ? '组织顾问式能力包构建' : params.get('mode') === 'app-run' ? (modeNames[params.get('app')] || '能力包协作') : D.read('dsh-replica-chat-title', '产品岗简历初筛能力包共创'));
    var chatTitle = document.getElementById('chat-title');
    if (chatTitle) chatTitle.textContent = sessionTitle;
    var sidebarTitle = document.getElementById('sidebar-chat-title');
    if (sidebarTitle) sidebarTitle.textContent = sbLiveTitle || D.read('dsh-replica-chat-title', '产品岗简历初筛能力包共创');
    if (window.DSH_SETTINGS && typeof window.DSH_SETTINGS.bind === 'function') window.DSH_SETTINGS.bind();
    if (memorySystem) memorySystem.bind();
    if (agentBuilder) agentBuilder.bind();
    if (window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.bind === 'function') window.DSH_SUPER_BEAR_ENTRY.bind();
    if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
    if (window.DSH_APPLICATION_WORKBENCH && typeof window.DSH_APPLICATION_WORKBENCH.bind === 'function') window.DSH_APPLICATION_WORKBENCH.bind();
    if (window.DSH_APPLICATION_CENTER && typeof window.DSH_APPLICATION_CENTER.bind === 'function') window.DSH_APPLICATION_CENTER.bind();
    if (window.DSH_APPLICATION_RUN && typeof window.DSH_APPLICATION_RUN.bind === 'function') window.DSH_APPLICATION_RUN.bind();
    if (window.DSH_CONNECTORS && typeof window.DSH_CONNECTORS.bind === 'function') window.DSH_CONNECTORS.bind();
  }

  function switchProduct(product) {
    if (product === 'memory') location.href = 'memory-system.html';
    else location.href = 'index.html';
    return true;
  }
  window.DSH_APP = { switchProduct: switchProduct, rerenderShell: render };

  function updateWorkspace() {
    if (!document.querySelector('[data-composer-form], [data-mb-composer], [data-sb-composer]')) { render(); return; }
    document.querySelectorAll('.product-workspace-selector').forEach(function (button) {
      button.title = workspace;
      var lbl = button.querySelector('.selector-label');
      if (lbl) lbl.textContent = workspace;
    });
    var folder = document.querySelector('[data-action="workspace-fold"] > span');
    if (folder) folder.textContent = workspace;
    var chatWorkspace = document.querySelector('.chat-title-row [data-action="workspace-menu"]');
    if (chatWorkspace) chatWorkspace.textContent = workspace;
  }
  function closePopup(returnFocus) {
    if (currentPopup) currentPopup.remove();
    currentPopup = null;
    if (popupTrigger) {
      popupTrigger.setAttribute('aria-expanded', 'false');
      if (returnFocus && popupTrigger.isConnected) popupTrigger.focus();
    }
    popupTrigger = null;
  }
  function menuItem(label, icon, action, extra) {
    return '<button type="button" role="menuitem" class="menu-item" data-action="' + action + '" ' + (extra || '') + '>' + (icon ? I(icon, 16) : '') + '<span>' + label + '</span></button>';
  }
  function menuLink(label, icon, href, shortcut) {
    return '<a class="menu-item" role="menuitem" href="' + href + '">' + I(icon, 16) + '<span>' + label + '</span>' + (shortcut ? '<span class="shortcut">' + shortcut + '</span>' : '') + '</a>';
  }
  function showMenu(trigger, content) {
    var same = popupTrigger === trigger;
    closePopup(false);
    if (same) return;
    popupTrigger = trigger; trigger.setAttribute('aria-expanded', 'true');
    currentPopup = document.createElement('div');
    currentPopup.className = 'popup-menu'; currentPopup.setAttribute('role', 'menu'); currentPopup.innerHTML = content;
    document.body.appendChild(currentPopup);
    var rect = trigger.getBoundingClientRect();
    var box = currentPopup.getBoundingClientRect();
    var left = Math.max(10, Math.min(rect.left, innerWidth - box.width - 10));
    var below = innerHeight - rect.bottom;
    var top = below >= box.height + 12 ? rect.bottom + 6 : Math.max(10, rect.top - box.height - 6);
    currentPopup.style.left = left + 'px'; currentPopup.style.top = top + 'px';
    var first = currentPopup.querySelector('button,a'); if (first) first.focus({ preventScroll: true });
  }
  function showDialog(title, content, action, label) {
    closePopup(false);
    dialogTrigger = document.activeElement;
    var old = document.querySelector('.generic-shade'); if (old) old.remove();
    var overlay = document.createElement('div'); overlay.className = 'generic-shade';
    overlay.innerHTML = '<form class="generic-dialog" role="dialog" aria-modal="true" aria-label="' + E(title) + '" data-dialog-form="' + (action || '') + '"><h2>' + E(title) + '</h2>' + content + '<div class="dialog-actions"><button type="button" class="btn" data-action="dialog-close">取消</button>' + (action ? '<button type="submit" class="btn btn-primary">' + E(label || '保存') + '</button>' : '<button type="button" class="btn btn-primary" data-action="dialog-close">知道了</button>') + '</div></form>';
    document.body.appendChild(overlay);
    var focus = overlay.querySelector('input,textarea,button'); if (focus) focus.focus();
  }
  function closeDialog() {
    var overlay = document.querySelector('.generic-shade'); if (overlay) overlay.remove();
    if (dialogTrigger && dialogTrigger.isConnected) dialogTrigger.focus();
    dialogTrigger = null;
  }
  function updateComposer(input) {
    var button = input.form && input.form.querySelector('.send-button');
    if (button) button.disabled = !input.value.trim() || isReplying;
    input.style.height = 'auto'; input.style.height = Math.min(210, Math.max(pageKey === 'chat' ? 36 : 56, input.scrollHeight)) + 'px';
  }
  function chatStorageKey() {
    if (isApplicationWorkbenchActive() && typeof window.DSH_APPLICATION_WORKBENCH.getStorageKey === 'function') return window.DSH_APPLICATION_WORKBENCH.getStorageKey();
    var session = params.get('session');
    if (params.get('mode') === 'app-run' || params.get('mode') === 'app-builder') return 'dsh-replica-chat-' + params.get('mode') + '-' + (params.get('app') || params.get('draft') || 'new');
    return 'dsh-replica-chat' + (session ? '-' + session : '');
  }
  function saveChat() {
    D.save(chatStorageKey(), JSON.stringify(turns));
  }
  function submitChat(message, sbContext) {
    var transcript = document.getElementById('chat-transcript');
    if (!transcript || isReplying) return;
    isReplying = true;
    var attachments = pendingAttachments.slice();
    pendingAttachments = [];
    renderAttachments();
    var answer = (sbContext && window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.formatChatReply === 'function')
      ? window.DSH_SUPER_BEAR_ENTRY.formatChatReply(message, sbContext)
      : '<p>已收到你的业务调整指令：<strong>' + E(message) + '</strong></p><p>已同步更新当前能力包的业务规则卡，外发与正式台账写入门禁保持由你确认。</p>';
    turns.push({ user: message, html: answer, attachments: attachments }); saveChat();
    transcript.insertAdjacentHTML('beforeend', userMessage(message, attachments) + assistantMessage(answer));
    transcript.scrollTop = transcript.scrollHeight;
    var input = document.getElementById('composer-input');
    input.value = ''; updateComposer(input); D.save(draftStorageKey(), '');
    var liveTranscript = document.getElementById('chat-transcript');
    var settle = function () {
      isReplying = false;
      var liveInput = document.getElementById('composer-input');
      if (liveInput && liveInput.isConnected) updateComposer(liveInput);
      if (liveTranscript && liveTranscript.isConnected) liveTranscript.scrollTop = liveTranscript.scrollHeight;
    };
    if (liveTranscript) {
      var liveArticle = liveTranscript.lastElementChild;
      var liveContent = liveArticle && liveArticle.classList.contains('assistant-message') ? liveArticle.querySelector('.assistant-content') : null;
      if (liveContent && window.DSH_STREAM && typeof window.DSH_STREAM.streamInto === 'function') {
        liveTranscript.scrollTop = liveTranscript.scrollHeight;
        window.DSH_STREAM.streamInto(liveContent, {
          scroll: liveTranscript,
          thinkMs: 0,
          thinking: ['理解你的问题与当前会话上下文', '调取业务资料、规则口径与授权记忆', '组织回复并核对可执行范围'],
          onDone: settle,
          onCancel: settle
        });
        return;
      }
    }
    settle();
  }

  var kmTabPages = { 'knowledge.html': 'knowledge', 'memory.html': 'memory', 'connectors.html': 'connectors' };
  function switchKmTabInPlace(targetPage, rawHref, pushHistory) {
    if (!DSH_PAGES[targetPage] || !document.getElementById('main-content')) return false;
    var qIdx = String(rawHref || '').indexOf('?');
    var searchPart = qIdx >= 0 ? String(rawHref).slice(qIdx) : '';
    if (targetPage === 'memory' && window.DSH_GLOBAL_MEMORY_V2 && typeof window.DSH_GLOBAL_MEMORY_V2.applyQuery === 'function') {
      window.DSH_GLOBAL_MEMORY_V2.applyQuery(searchPart);
    }
    pageKey = targetPage;
    document.body.dataset.page = targetPage;
    document.title = DSH_PAGES[targetPage].title + ' · mem-loop';
    if (pushHistory !== false && rawHref) {
      try { history.pushState({ kmPage: targetPage, href: rawHref }, '', rawHref); } catch (ignoreHistory) {}
    }
    var main = document.getElementById('main-content');
    main.innerHTML = DSH_PAGES[targetPage].render();
    main.scrollTop = 0;
    if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
    if (window.DSH_CONNECTORS && typeof window.DSH_CONNECTORS.bind === 'function') window.DSH_CONNECTORS.bind();
    return true;
  }
  window.addEventListener('popstate', function (ev) {
    var m = location.pathname.match(/(knowledge|memory|connectors)\.html$/);
    if (m && ['knowledge', 'memory', 'connectors'].indexOf(document.body.dataset.page) >= 0) {
      switchKmTabInPlace(m[1], m[1] + '.html' + (location.search || ''), false);
    }
  });

  document.addEventListener('click', function (event) {
    if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      var kmLink = event.target.closest && event.target.closest('a[href]');
      if (kmLink && ['knowledge', 'memory', 'memory-bear', 'memory-library', 'memory-profile', 'connectors'].indexOf(pageKey) >= 0) {
        var rawHref = kmLink.getAttribute('href') || '';
        var baseFile = rawHref.split('?')[0].split('#')[0];
        var nextKmPage = kmTabPages[baseFile];
        if (nextKmPage && rawHref.indexOf('library=') < 0 && rawHref.indexOf('doc=') < 0) {
          if (switchKmTabInPlace(nextKmPage, rawHref, true)) {
            event.preventDefault();
            return;
          }
        }
      }
    }
    if (currentPopup && !currentPopup.contains(event.target) && (!popupTrigger || !popupTrigger.contains(event.target))) closePopup(false);
    if (event.target.classList.contains('generic-shade') && !event.target.classList.contains('v3-pack-modal-shade')) closeDialog();
    var newSession = event.target.closest('[data-new-session]');
    if (newSession && productMode !== 'memory') D.save(draftStorageKey(), '');
    var el = event.target.closest('[data-action]');
    if (!el || el.closest('.dsh-settings')) return;
    var action = el.dataset.action;
    if (action.indexOf('secondary-') === 0) return;
    if (action !== 'memory-save') event.preventDefault();
    if (action === 'v3-inspect-pack' && ORG) {
      ORG.openPackInspectorModal(el.dataset.packId);
      return;
    }
    if (action === 'sidebar-toggle') {
      var frame = document.getElementById('app-frame');
      if (innerWidth < 768) frame.classList.toggle('mobile-open');
      else if (innerWidth < 1024) frame.classList.toggle('sidebar-expanded');
      else { frame.classList.toggle('sidebar-collapsed'); D.save('dsh-replica-sidebar', frame.classList.contains('sidebar-collapsed') ? 'collapsed' : 'expanded'); }
    } else if (action === 'new-session') {
      D.save(draftStorageKey(), '');
      location.href = 'index.html';
    } else if (action === 'navigation-more') {
      showMenu(el,
        menuLink('定时巡检与主动推送', 'clock-outline', 'automations.html') +
        menuLink('业务 SOP 规则库（L2）', 'checklist-outline', 'skills.html') +
        menuLink('组织顾问式能力包工坊', 'agent-preset-outline', 'agent-builder.html') +
        '<div class="menu-separator"></div>' +
        menuLink('全景原型导航目录', 'flat-list-outline', 'pages.html')
      );
    } else if (action === 'account-menu') {
      showMenu(el,
        menuLink('通用设置与专家视图', 'settings', 'settings.html', '⌘ ,') +
        menuLink('记忆引擎诊断（管理员）', 'activity', 'settings.html?tab=memory-ops') +
        menuItem('切换浅色 / 深色外观', 'sun', 'toggle-theme') +
        '<div class="menu-separator"></div>' +
        menuLink('全景原型导航目录', 'flat-list-outline', 'pages.html')
      );
    } else if (action === 'toggle-theme') {
      setTheme(document.body.hasAttribute('data-ds-dark-theme') ? 'light' : 'dark'); closePopup(true);
    } else if (action === 'workspace-fold') {
      var group = document.getElementById('workspace-sessions');
      group.hidden = !group.hidden; el.setAttribute('aria-expanded', String(!group.hidden));
    } else if (action === 'session-search') {
      var search = document.querySelector('.workspace-search'); search.hidden = !search.hidden;
      if (!search.hidden) search.querySelector('input').focus();
    } else if (action === 'workspace-add') {
      showDialog('添加业务空间', '<p>按部门或项目隔离组织能力包、知识权限与协作会话。</p><label>业务空间名称<input class="field" name="workspace" placeholder="例如：商城华东客服组" required maxlength="80"></label>', 'workspace-create', '添加');
    } else if (action === 'workspace-menu') {
      showMenu(el, '<div class="menu-heading">切换业务空间</div>' + workspaces.map(function (name) { return menuItem(E(name), 'folder', 'workspace-select', 'data-value="' + E(name) + '"'); }).join('') + menuItem('添加业务空间', 'project-add-outline', 'workspace-add'));
    } else if (action === 'workspace-select') {
      workspace = el.dataset.value; D.save('dsh-replica-workspace', workspace); closePopup(true);
      updateWorkspace();
    } else if (action === 'permission-menu') {
      showMenu(el, '<div class="menu-heading">访问模式（专家视图）</div>' + [['仅可查看', '查看信息'], ['工作区内修改', '编辑当前空间'], ['完全权限', '执行全部工具']].map(function (item) { return menuItem(E(item[0]), 'shield', 'permission-choice', 'data-value="' + E(item[0]) + '"'); }).join(''));
    } else if (action === 'permission-choice') {
      permission = el.dataset.value; D.save('dsh-replica-permission', permission); D.save('dsh-replica.setting.permission', permissionKeys[permission] || 'fullAccess'); var permissionLabel = document.getElementById('permission-label'); if (permissionLabel) permissionLabel.textContent = permission; closePopup(true);
    } else if (action === 'model-menu') {
      showMenu(el, '<div class="menu-heading">模型路由（专家视图）</div>' + ['DeepSeek V3.2', 'DeepSeek R1', 'Claude Sonnet 4.5'].map(function (value) { return menuItem(E(value), 'api-outline', 'model-choice', 'data-value="' + E(value) + '"'); }).join(''));
    } else if (action === 'model-choice') {
      model = el.dataset.value; D.save('dsh-replica-model', model); var ml = document.getElementById('model-label'); if (ml) ml.textContent = model; closePopup(true);
    } else if (action === 'composer-add') {
      showMenu(el, menuItem('上传业务文档 / 表格 / 录音', 'paperclip-outline', 'choose-file') + menuLink('选用业务 SOP 规则卡（L2）', 'checklist-outline', 'skills.html') + menuLink('核对两段式企业知识库', 'browse-outline', 'knowledge.html'));
    } else if (action === 'choose-file') {
      closePopup(true); document.getElementById('file-picker').click();
    } else if (action === 'attachment-remove') {
      pendingAttachments.splice(Number(el.dataset.index), 1); renderAttachments();
    } else if (action === 'right-toggle') {
      var appFrame = document.getElementById('app-frame'); appFrame.classList.toggle('right-open');
      document.body.classList.toggle('right-drawer-open', appFrame.classList.contains('right-open'));
      document.querySelectorAll('[data-action="right-toggle"]').forEach(function (button) { button.setAttribute('aria-expanded', String(appFrame.classList.contains('right-open'))); button.setAttribute('aria-controls', 'right-panel'); });
      if (appFrame.classList.contains('right-open')) {
        var activeRightTab = document.querySelector('.right-tabs a.active');
        var tabKey = activeRightTab ? activeRightTab.dataset.tab : 'files';
        if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab === 'function') {
          document.getElementById('right-content').innerHTML = window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab(tabKey, workspace);
        } else {
          document.getElementById('right-content').innerHTML = rightEvidenceCabinet(tabKey);
        }
      }
    } else if (action === 'right-tab') {
      document.querySelectorAll('.right-tabs a').forEach(function (a) { a.classList.toggle('active', a === el); });
      if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab === 'function') {
        document.getElementById('right-content').innerHTML = window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab(el.dataset.tab, workspace);
      } else {
        document.getElementById('right-content').innerHTML = rightEvidenceCabinet(el.dataset.tab);
      }
    } else if (action === 'chat-view') {
      document.querySelectorAll('.chat-tabs button').forEach(function (b) { b.classList.toggle('active', b === el); });
      if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.switchChatView === 'function') {
        window.DSH_SUPER_BEAR_ENTRY.switchChatView(el.dataset.view);
        return;
      }
      var transcriptEl = document.getElementById('chat-transcript');
      if (!transcriptEl) return;
      if (window.DSH_STREAM && typeof window.DSH_STREAM.cancelAll === 'function') window.DSH_STREAM.cancelAll();
      if (isReplying) {
        isReplying = false;
        var liveComposerInput = document.getElementById('composer-input');
        if (liveComposerInput) updateComposer(liveComposerInput);
      }
      if (el.dataset.view === 'conversation') {
        transcriptEl.innerHTML = turns.map(function (turn) { return userMessage(turn.user, turn.attachments) + assistantMessage(turn.html); }).join('');
      } else if (el.dataset.view === 'pack-layers' && ORG) {
        var targetPack = ORG.getPackById(params.get('session') === 'mall-demo' ? 'pack-mall-service' : params.get('session') === 'meeting-demo' ? 'pack-admin-meeting' : 'pack-hr-recruit');
        transcriptEl.innerHTML = '<div style="padding:18px">' + ORG.renderFourLayerPackHtml(targetPack) + '</div>';
      } else {
        transcriptEl.innerHTML = '<div style="padding:18px" class="v3-drawer-section"><h3>执行核验与三层沉淀审计日志</h3>' + (ORG ? ORG.getSediments().map(function (s) { return '<div class="v3-evidence-card"><strong>' + E(s.layer) + ' · ' + E(s.tag) + '</strong><small>' + E(s.title) + '（' + E(s.time) + '）</small></div>'; }).join('') : '') + '</div>';
      }
    } else if (action === 'copy-message') {
      var text = el.closest('.assistant-message').querySelector('.assistant-content').innerText;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('内容已复制'); }).catch(function () { toast('请选择文字复制'); });
      else toast('请选择文字复制');
    } else if (action === 'like-message' || action === 'dislike-message') {
      el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true' ? 'true' : 'false');
      if (action === 'dislike-message' && ORG) ORG.addSediment('反馈沉淀', '用户在协作对话中标记了一条待改进回复，已进入每周进化评估池', '用户纠偏');
      toast(action === 'dislike-message' ? '已记入「反馈沉淀层」，供每周进化报告汇总' : '已记录认可反馈');
    } else if (action === 'regenerate-message') {
      toast('已按最新授权记忆与 SOP 规则刷新当前结论');
    } else if (action === 'message-more' || action === 'session-menu') {
      showMenu(el, menuItem('重命名协作', 'edit', 'rename-chat') + menuItem('导出协作纪要', 'download', 'export-chat') + menuLink('打开能力包中心', 'apps-add-outline', 'application-center.html'));
    } else if (action === 'rename-chat') {
      showDialog('重命名协作', '<label>名称<input class="field" name="title" value="产品岗简历初筛能力包共创" required maxlength="120"></label>', 'rename-chat', '保存');
    } else if (action === 'export-chat') {
      var markdown = turns.map(function (turn) { return '## 业务目标\n\n' + turn.user + '\n\n## 协同方案\n\n' + turn.html.replace(/<[^>]+>/g, ' ') + '\n'; }).join('\n');
      var blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' }); var link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'mem-loop-协作记录.md'; link.click(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000); closePopup(true);
    } else if (action === 'memory-toggle') {
      var enabled = el.getAttribute('aria-pressed') !== 'true'; el.setAttribute('aria-pressed', String(enabled)); el.textContent = enabled ? '已关联授权记忆与两段式知识库' : '本轮暂停调用个人记忆';
    } else if (action === 'memory-refresh' || action === 'memory-profile-refresh') {
      var refreshButton = el;
      refreshButton.disabled = true;
      refreshButton.setAttribute('aria-busy', 'true');
      window.setTimeout(function () {
        if (refreshButton.isConnected) { refreshButton.disabled = false; refreshButton.removeAttribute('aria-busy'); }
        toast('记忆与引用状态已刷新');
      }, 420);
    } else if (action === 'dialog-close') closeDialog();
  });

  function renderAttachments() {
    var list = document.querySelector('.composer-attachments'); if (!list) return;
    list.hidden = !pendingAttachments.length;
    list.innerHTML = pendingAttachments.map(function (name, index) { return '<span class="attachment-chip">' + I('paperclip-outline', 13) + E(name) + '<button type="button" aria-label="移除附件" data-action="attachment-remove" data-index="' + index + '">' + I('x', 10) + '</button></span>'; }).join('');
  }
  function filterMemory() {
    var search = document.querySelector('[data-filter="memory"]');
    var kind = document.querySelector('select[data-memory-kind]');
    var query = search ? search.value.toLowerCase() : '';
    var items = Array.from(document.querySelectorAll('#memory-items [data-search]')); var count = 0;
    items.forEach(function (item) { item.hidden = item.dataset.search.toLowerCase().indexOf(query) < 0 || Boolean(kind && kind.value && item.dataset.memoryKind !== kind.value); if (!item.hidden) count++; });
    var countEl = document.getElementById('memory-count'); if (countEl) countEl.textContent = '显示 ' + count + ' / 共 ' + items.length + ' 条';
    var noMatches = document.getElementById('memory-no-matches'); if (noMatches) noMatches.hidden = count > 0;
  }
  document.addEventListener('input', function (event) {
    var el = event.target;
    if (el.id === 'composer-input' && !el.closest('[data-sb-composer]')) { updateComposer(el); D.save(draftStorageKey(), el.value); }
    if (el.id === 'session-search') document.querySelectorAll('.session-row').forEach(function (row) { row.hidden = row.textContent.toLowerCase().indexOf(el.value.toLowerCase()) < 0; });
    if (el.hasAttribute('data-memory-input')) { var button = el.form.querySelector('[data-action="memory-save"]'); if (button) button.disabled = !el.value.trim(); }
    if (el.dataset.filter === 'memory') filterMemory();
    if (el.dataset.filter === 'skills') document.querySelectorAll('.skill-card').forEach(function (item) { item.hidden = item.dataset.search.toLowerCase().indexOf(el.value.toLowerCase()) < 0; });
  });
  document.addEventListener('change', function (event) { if (event.target.matches('select[data-memory-kind]')) filterMemory(); if (event.target.id === 'file-picker') { pendingAttachments = pendingAttachments.concat(Array.from(event.target.files).map(function (file) { return file.name; })); renderAttachments(); toast('已添加业务资料引用'); } });
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (form.hasAttribute('data-composer-form')) {
      event.preventDefault(); var input = form.querySelector('textarea'); var message = input.value.trim(); if (!message || isReplying) return;
      if (isApplicationWorkbenchActive()) {
        var workbenchAttachments = pendingAttachments.slice();
        pendingAttachments = [];
        renderAttachments();
        window.DSH_APPLICATION_WORKBENCH.handleSubmit(message, workbenchAttachments);
        return;
      }
      if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.handleChatMessage === 'function') {
        var sbChatAttachments = pendingAttachments.slice();
        pendingAttachments = [];
        renderAttachments();
        input.value = '';
        updateComposer(input);
        D.save(draftStorageKey(), '');
        window.DSH_SUPER_BEAR_ENTRY.handleChatMessage(message, sbChatAttachments);
        return;
      }
      if (pageKey === 'chat' && !isApplicationWorkbenchActive() && window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.promoteChatToSession === 'function') {
        var directChatFiles = pendingAttachments.slice();
        pendingAttachments = [];
        renderAttachments();
        input.value = '';
        updateComposer(input);
        D.save(draftStorageKey(), '');
        window.DSH_SUPER_BEAR_ENTRY.promoteChatToSession(message, directChatFiles, workspace);
        return;
      }
      if (pageKey !== 'chat') {
        D.save('dsh-replica-pending-message', message); D.save('dsh-replica-pending-attachments', JSON.stringify(pendingAttachments)); D.save(draftStorageKey(), '');
        var destination = 'chat.html?sent=1';
        if (location.protocol === 'file:') { var transfer = new URLSearchParams(); transfer.set('message', message); transfer.set('attachments', JSON.stringify(pendingAttachments)); destination += '#' + transfer.toString(); }
        location.href = destination;
      } else submitChat(message);
    } else if (form.hasAttribute('data-memory-form')) {
      event.preventDefault(); var memoryInput = form.querySelector('[data-memory-input]'); var isWorkspace = form.dataset.workspace === 'true';
      var success = false;
      if (isWorkspace) success = DSH_MEMORY.addMemory(memoryInput.value, true);
      else if (window.DSH_WORKBENCH) success = window.DSH_WORKBENCH.addMemory({ title: memoryInput.value.trim().slice(0, 48), content: memoryInput.value.trim() });
      else success = DSH_MEMORY.addMemory(memoryInput.value, false);
      var status = form.querySelector('.memory-save-status'); status.hidden = false; status.textContent = success ? '已保存到当前浏览器' : '无法保存';
      if (success) { memoryInput.value = ''; form.querySelector('[type="submit"]').disabled = true; var view = document.getElementById('memory-view'); view.innerHTML = DSH_MEMORY.renderView(view.dataset.memoryView, isWorkspace); }
    } else if (form.hasAttribute('data-dialog-form')) {
      event.preventDefault(); var action = form.dataset.dialogForm; var data = new FormData(form);
      if (action === 'workspace-create') { workspace = String(data.get('workspace')).trim(); if (!workspace) return; if (workspaces.indexOf(workspace) < 0) workspaces.push(workspace); D.save('dsh-replica-workspaces', JSON.stringify(workspaces)); D.save('dsh-replica-workspace', workspace); closeDialog(); updateWorkspace(); toast('业务空间已创建'); }
      else if (action === 'rename-chat') { var title = String(data.get('title')).trim(); if (!title) return; D.save('dsh-replica-chat-title', title); ['chat-title', 'sidebar-chat-title'].forEach(function (id) { var item = document.getElementById(id); if (item) item.textContent = title; }); closeDialog(); }
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.target.closest('.dsh-settings')) return;
    if (event.key === 'Escape') { closePopup(true); closeDialog(); var frame = document.getElementById('app-frame'); if (frame) { var wasRightOpen = frame.classList.contains('right-open'); frame.classList.remove('mobile-open', 'right-open'); document.body.classList.remove('right-drawer-open'); document.querySelectorAll('[data-action="right-toggle"]').forEach(function (button) { button.setAttribute('aria-expanded', 'false'); }); if (wasRightOpen) { var rightTrigger = document.querySelector('.main-column [data-action="right-toggle"]'); if (rightTrigger) rightTrigger.focus(); } } }
    if (currentPopup && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) { event.preventDefault(); var entries = Array.from(currentPopup.querySelectorAll('[role="menuitem"]')); var index = entries.indexOf(document.activeElement); entries[(index + (event.key === 'ArrowDown' ? 1 : entries.length - 1)) % entries.length].focus(); }
    if (event.target.id === 'composer-input' && !event.target.closest('[data-sb-composer]') && event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); if (event.target.value.trim() && !isReplying) event.target.form.requestSubmit(); }
    if ((event.metaKey || event.ctrlKey) && event.key === ',') { event.preventDefault(); location.href = 'settings.html'; }
    if ((event.metaKey || event.ctrlKey) && event.key === '/') { event.preventDefault(); location.href = 'settings.html?overlay=shortcuts'; }
  });
  window.addEventListener('resize', function () { closePopup(false); });
  document.addEventListener('v3:pack-updated', function () {
    if (pageKey === 'skills') render();
  });
  if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
  render();
}());
