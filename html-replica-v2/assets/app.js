(function () {
  'use strict';
  var D = window.DSH;
  var E = D.esc;
  var I = D.icon;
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
  var model = D.read('dsh-replica-model', 'gpt-6.1-sol');
  var permissionKey = setting('permission', permissionKeys[D.read('dsh-replica-permission', '工作区内修改')] || 'workspaceWrite');
  var permission = permissionValues[permissionKey] || '工作区内修改';
  var workspace = D.read('dsh-replica-workspace', '默认工作区');
  var workspaces;
  try { workspaces = JSON.parse(D.read('dsh-replica-workspaces', '[]')); } catch (invalidWorkspaces) { workspaces = []; }
  if (!Array.isArray(workspaces)) workspaces = [];
  if (workspaces.indexOf(workspace) < 0) workspaces.push(workspace);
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
  var modeNames = { 'customer-profile': '客户画像助手', 'operations-report': '运营报告助手', 'sales-lead-analysis': '销售线索分析', 'contract-review': '合同审阅助手', 'meeting-notes': '会议纪要整理', 'knowledge-qa': '知识问答助手' };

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

  var nav = [
    ['workbench', '今日工作', 'gauge-outline'],
    ['agents', '数字同事', 'agent-preset-outline'],
    ['application-center', '业务应用', 'apps-add-outline'],
    ['automations', '定时任务', 'clock-outline'],
    ['memory', '长期记忆', 'personalization-outline'],
    ['knowledge', '企业知识', 'browse-outline'],
    ['connectors', '数据接入', 'globe-outline']
  ];
  function iconButton(name, label, action, extra, className) {
    return '<button class="icon-button' + (className ? ' ' + className : '') + '" type="button" title="' + E(label) + '" aria-label="' + E(label) + '" data-action="' + action + '" ' + (extra || '') + '>' + I(name, 16) + '</button>';
  }
  function sidebar() {
    var isMemory = productMode === 'memory';
    var startPage = isMemory ? 'memory-system.html' : 'index.html';
    var productName = 'mem-loop';
    var productFish = D.fish(28);
    return '<aside class="sidebar" aria-label="主导航"><div class="brand-row"><a class="brand" href="' + startPage + '" aria-label="' + productName + ' 首页">' + productFish + '<span class="redbear-brand-name">' + productName + '</span></a>'  + iconButton('panel-left', '收起侧边栏', 'sidebar-toggle') + '</div>' +
      '<a class="new-session" href="' + startPage + '" data-new-session>' + I('new-chat-outline', 16) + '<span>新建会话</span></a><nav class="panel-list" aria-label="全局面板">' +
      nav.map(function (item) { var active = pageKey === item[0] || (item[0] === 'application-center' && pageKey === 'application-run') || (item[0] === 'memory' && ['memory', 'memory-bear', 'memory-library', 'memory-profile'].indexOf(pageKey) >= 0); return '<a class="nav-item' + (active ? ' active' : '') + '" href="' + item[0] + '.html" title="' + item[1] + '"' + (active ? ' aria-current="page"' : '') + '>' + I(item[2], 16) + '<span class="nav-label">' + item[1] + '</span></a>'; }).join('') +
      '<button class="nav-item" type="button" data-action="navigation-more" aria-haspopup="menu" title="更多扩展">' + I('plugin-pinwheel-outline', 16) + '<span class="nav-label">更多扩展</span></button></nav>' +
      '<section class="workspace-browser" aria-label="工作区"><div class="workspace-heading"><span>工作区</span>' + iconButton('search', '搜索会话', 'session-search') + iconButton('sliders', '视图选项', 'view-options') + iconButton('project-add-outline', '添加工作区', 'workspace-add') + '</div>' +
      '<div class="workspace-search" hidden><input type="search" placeholder="搜索会话名称" aria-label="搜索会话名称" id="session-search"></div>' +
      '<div class="session-tree" aria-label="会话"><button class="workspace-folder open" data-action="workspace-fold" aria-expanded="true">' + I('folder-open-outline', 16) + '<span>' + E(workspace) + '</span>' + I('chevron-down-outline', 12) + '</button><div id="workspace-sessions"><a class="session-row' + (pageKey === 'index' ? ' active' : '') + '" href="index.html"><span class="session-name">新会话</span></a>' +
      '<a class="session-row' + (pageKey === 'chat' && !params.has('session') ? ' active' : '') + '" href="' + (D.read('dsh-replica.sb-active-id', '') ? 'chat.html?from=super-bear' : 'chat.html') + '"><span class="session-name" id="sidebar-chat-title">项目结构与开发方式</span><span class="session-age">今天</span></a>' +
      '<a class="session-row' + (pageKey === 'chat' && params.get('session') === 'greeting' ? ' active' : '') + '" href="chat.html?session=greeting"><span class="session-name">问候</span><span class="session-age">2天</span></a>' +
      '<a class="session-row' + (pageKey === 'chat' && params.get('session') === 'chinese' ? ' active' : '') + '" href="chat.html?session=chinese"><span class="session-name">中文问候交流</span><span class="session-age">6天</span></a>' +
      '<a class="session-row workspace-memory-link' + (pageKey === 'workspace-memory' ? ' active' : '') + '" href="workspace-memory.html">' + I('personalization-outline', 13) + '<span class="session-name">工作区记忆</span></a></div>' +
      '<button class="workspace-folder workspace-ungrouped" data-action="ungrouped-fold" aria-expanded="false">' + I('folder-close', 16) + '<span>未分组</span></button><div id="ungrouped-sessions" hidden><p class="demo-inline" style="padding-left:30px">暂无会话</p></div></div></section>' +
      (memorySystem ? memorySystem.sidebarHistory() : '') + (agentBuilder ? agentBuilder.historyLinks() : '') + '<footer class="sidebar-foot"><button class="nav-item" type="button" data-action="account-menu" aria-haspopup="menu" title="账号菜单">' + I('ellipsis-outline', 16) + '<span class="nav-label">更多</span></button></footer></aside>';
  }
  function composer(isChat) {
    var pinned = [];
    try { pinned = JSON.parse(D.read('dsh-v2-pinned-docs', '["jd","leave"]')) || []; } catch (e) { pinned = ['jd', 'leave']; }
    return '<form class="composer" data-composer-form><div class="composer-attachments" hidden></div><textarea id="composer-input" class="composer-input" aria-label="消息" placeholder="输入工作事项，或拖入简历、会议记录、业务表格直接处理…" rows="2"></textarea>' +
      '<div class="composer-controls"><div class="composer-controls-left">' + iconButton('plus', '添加附件或引用知识', 'composer-add', '', 'attach-button') +
      '<button type="button" class="v2-ref-trigger" data-action="right-toggle" aria-label="查看参考资料">' + I('folder-open-outline', 14) + '<span>参考资料 (' + pinned.length + ')</span></button></div>' +
      '<div class="composer-controls-right">' +
      '<button class="send-button" type="submit" title="发送消息" aria-label="发送消息" disabled>' + I('send-outline', 22) + '</button></div></div></form>' +
      (isChat ? '<div class="chat-stats"><span class="memory-dock">' + I('personalization-outline', 12) + '<button type="button" data-action="memory-toggle" aria-pressed="true">记忆已开启</button></span><span>对外发送通知与审批变更前需本人确认</span></div>' : '');
  }
  function home() {
    if (window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.render === 'function') {
      return window.DSH_SUPER_BEAR_ENTRY.render();
    }
    return '<section class="home-page"><div class="home-toolbar">' + iconButton('panel-right', '打开右侧边栏', 'right-toggle') + '</div><div class="hero-space"><div class="hero-stack"><div class="hero-mascot">' + D.fish(112, 'hero') + '</div><h1 class="hero-heading"><span class="hero-title-group"><span>让想法成为协作的智能体</span><span class="preview-badge">预览版</span></span></h1>' +
      composer(false) + (agentBuilder ? agentBuilder.homeEntry() : '') + '</div></div></section>';
  }
  function defaultAnswer() {
    return '<p>Super Bear 采用插件架构，主要由以下几部分组成：</p><ul><li><strong>apps/</strong>：命令行、Web 和桌面应用入口。</li><li><strong>packages/core/</strong>：智能体循环与会话管理。</li><li><strong>packages/client/</strong>：对话、侧栏、插件和设置等界面。</li><li><strong>packages/memory/</strong>：记忆服务、自动召回和保存。</li><li><strong>docs/</strong>：架构说明、开发指南和使用文档。</li></ul><p>在这个项目中，源代码位于 <code>代码文件/</code>，产品与开发文档位于 <code>文档/</code>。</p><p class="demo-inline">以上为展示页面布局的示例对话</p>';
  }
  function assistantMessage(content) {
    return '<article class="message assistant-message"><div class="assistant-identity">' + D.fish(22, 'assistant') + '<span>Super Bear</span></div><div class="assistant-content">' + content + '</div><div class="message-actions">' + iconButton('copy-outline', '复制回复', 'copy-message') + iconButton('like-outline', '赞同回复', 'like-message') + iconButton('dislike-outline', '反馈回复', 'dislike-message') + iconButton('refresh-outline', '重新生成', 'regenerate-message') + iconButton('ellipsis-outline', '更多操作', 'message-more') + '</div></article>';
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
      if (params.get('mode') === 'app-run') {
        var runApp = params.get('app') || '应用';
        var runNames = { 'customer-profile': '客户画像助手', 'operations-report': '运营报告助手', 'sales-lead-analysis': '销售线索分析', 'contract-review': '合同审阅助手', 'meeting-notes': '会议纪要整理', 'knowledge-qa': '知识问答助手' };
        var runName = runNames[runApp] || '应用';
        turns = [{ user: '打开' + runName, html: '<p>已进入 <strong>' + E(runName) + '</strong> 工作台。</p><p>请告诉我你想完成的任务，我会先在对话中确认范围，再整理成可执行的步骤。</p><div class="app-run-guide"><strong>可以这样开始</strong><ul><li>描述目标对象、时间范围和输出格式</li><li>补充需要使用的文件或数据来源</li><li>确认后再生成报告或结果</li></ul></div><p class="demo-inline">这是应用运行会话的本地演示</p>' }];
      } else if (params.get('mode') === 'app-builder') {
        turns = [{ user: '搭建一个企业应用', html: '<p>好的，我们开始搭建你的企业应用。</p><p>先用一句话描述应用要解决的问题和主要使用人群，我会据此生成第一版应用草案。</p><p class="demo-inline">例如：为销售团队搭建一个自动整理客户拜访记录的助手</p>' }];
      } else if (params.get('session') === 'greeting') turns = [{ user: '你好', html: '<p>你好！有什么我可以帮你的吗？</p><p class="demo-inline">示例对话</p>' }];
      else if (params.get('session') === 'chinese') turns = [{ user: '用中文介绍一下你自己。', html: '<p>你好，我是 Super Bear。可以帮你查看文件、编写代码、完成任务，并整理过程中产生的上下文。</p><p class="demo-inline">示例对话</p>' }];
      else turns = [{ user: '帮我梳理一下 Super Bear 项目的主要模块。', html: defaultAnswer() }];
    }
    var modeTitle = params.get('mode') === 'app-run' ? '应用运行 · ' + (modeNames[params.get('app')] || '应用') : params.get('mode') === 'app-builder' ? '搭建应用' : '项目结构与开发方式';
    return '<section class="chat-page"><header class="chat-header"><div class="chat-title-row"><button class="selector" data-action="workspace-menu">' + E(workspace) + '</button><span>/</span><span class="current" id="chat-title">' + E(modeTitle) + '</span>' + iconButton('ellipsis-outline', '会话菜单', 'session-menu') + iconButton('panel-right', '查看参考资料与依据', 'right-toggle') + '</div><nav class="chat-tabs" aria-label="会话视图"><button class="active" data-action="chat-view" data-view="conversation">对话</button><button data-action="chat-view" data-view="trajectory">处理步骤与依据</button><button data-action="chat-view" data-view="changes">交付结果</button></nav></header><div class="chat-transcript" id="chat-transcript">' +
      turns.map(function (turn) { return userMessage(turn.user, turn.attachments) + assistantMessage(turn.html); }).join('') + '</div><div class="chat-composer-dock">' + composer(true) + '</div></section>';
  }
  function skills() {
    var sops = [
      { title: '简历初筛核对规范', dept: '人事行政部', source: '《产品经理岗位说明书 v3》', agent: '招聘助理', rules: ['逐项核对岗位核心要求（B端项目经验、完整上线闭环与跨部门协作），每条推荐意见附简历原文摘录', '工作时间断档或职责描述不明确处，统一标注为「待面试核实」，不作主观推断', '初筛评分先记入《招聘评估》待审列表，发送面试邀请或拒信前由招聘负责人确认'], prompt: '请按照简历初筛核对规范，评估这批产品经理候选人简历并附上原文依据' },
      { title: '例会纪要与待办整理规范', dept: '人事行政部', source: '《部门例会管理细则》', agent: '会议秘书', rules: ['按议题结论、具体待办、负责人、截止日期四个字段整理会议记录', '讨论中未明确负责人或完成时间的事项，单独列为「待补充」提醒会议召集人指定', '待办清单同步至《会议待办与行政事务》后，发送群内提醒前需召集人确认'], prompt: '请按照例会纪要与待办整理规范，梳理本周例会记录并标出待补充负责人的事项' },
      { title: '商品咨询与售后答复规范', dept: '商城运营部', source: '《商品服务说明》·《售后补偿标准》', agent: '商城客服助手', rules: ['商品材质、规格与退换时效咨询，直接依据公开产品说明回复并附条款依据', '包装破损或退换协商时，内部参照《售后补偿标准》核算方案，不向买家展示内部成本与补偿上限', '涉及现金退款或特殊补偿的工单，生成回复草稿交由值班主管确认后发出'], prompt: '买家反馈收到的礼盒外箱压痕并询问补偿方案，请按售后答复规范拟定客服回复' },
      { title: '新员工入职准备规范', dept: '人事行政部', source: '《新员工入职指引 v2》', agent: '入职助理', rules: ['入职前 3 个工作日核对电脑、外设、门禁工牌与基础办公账号准备情况', '结合入职岗位整理首周五天熟悉流程与带教安排，同步直属负责人核对', '正式业务系统权限申请生成核对单，经部门主管与 IT 确认后开通'], prompt: '下周一有新产品经理入职，请按入职准备规范生成设备核对单与首周安排' }
    ];
    return '<section class="wb-page"><header class="wb-heading"><div><h1>工作规则</h1><p>管理各岗位日常事务的处理标准、核对要点与审批要求，供数字同事在协作时遵循</p></div><div class="wb-heading-actions"><a class="btn" href="agents.html?tab=templates">浏览场景方案</a></div></header><div class="wb-directory-toolbar"><label class="wb-search">' + I('search-outline', 16) + '<input type="search" placeholder="搜索规则名称、部门或适用同事…" aria-label="搜索工作规则" data-filter="skills"></label></div><div class="v2-rules-grid">' + sops.map(function (item) {
      return '<article class="v2-rule-panel skill-card" data-search="' + E(item.title + item.dept + item.source + item.agent + item.rules.join(' ')) + '"><div class="v2-rule-head"><h3>' + I('checklist-outline', 17) + E(item.title) + '</h3><span class="v2-tag v2-tag-blue">' + E(item.dept) + '</span></div><div class="v2-rule-meta"><span>参考制度：' + E(item.source) + '</span><span>适用同事：' + E(item.agent) + '</span></div><ol class="v2-rule-list">' + item.rules.map(function (r) { return '<li>' + E(r) + '</li>'; }).join('') + '</ol><div class="v2-rule-foot"><a href="agents.html" class="wb-link">查看适用同事 ' + I('right-up-outline', 13) + '</a><a href="index.html?prompt=' + encodeURIComponent(item.prompt) + '" class="btn wb-primary">在会话中试用</a></div></article>';
    }).join('') + '</div></section>';
  }
  function directory() {
    var entries = [['index','新建会话','new-chat-outline'],['chat','对话','new-chat-outline'],['workbench','今日工作','gauge-outline'],['agents','数字同事','agent-preset-outline'],['application-center','业务应用','apps-add-outline'],['automations','定时任务','clock-outline'],['memory','长期记忆','personalization-outline'],['workspace-memory','工作区记忆','folder-open-outline'],['knowledge','企业知识','browse-outline'],['connectors','数据接入','globe-outline'],['skills','工作规则','skill-outline'],['plugins','插件管理','plugin-pinwheel-outline'],['settings','通用设置','settings-outline']];
    return '<section class="page-content"><header class="page-head"><div><h1>页面目录</h1><p>浏览全部工作页面与功能模块</p></div><a class="btn btn-primary" href="index.html">返回新建会话</a></header><nav class="site-directory">' + entries.map(function (entry) { return '<a href="' + entry[0] + '.html">' + I(entry[2], 17) + '<span>' + entry[1] + '</span></a>'; }).join('') + '</nav></section>';
  }
  DSH_PAGES.index = { title: '新建会话', render: home };
  DSH_PAGES.chat = { title: '对话', render: chat };
  DSH_PAGES.skills = { title: '工作规则', render: skills };
  DSH_PAGES.pages = { title: '页面目录', render: directory };

  function rightPanel() {
    return '<button class="right-panel-backdrop" type="button" data-action="right-toggle" aria-label="关闭参考资料侧栏"></button><aside class="right-panel" id="right-panel" aria-label="参考资料与依据"><header class="right-header"><span>参考资料与依据</span>' + iconButton('x', '关闭侧栏', 'right-toggle') + '</header><nav class="right-tabs"><a href="#" data-action="right-tab" data-tab="files" class="active">参考文件</a><a href="#" data-action="right-tab" data-tab="memory">相关记忆</a><a href="#" data-action="right-tab" data-tab="tasks">处理步骤</a></nav><div class="right-content" id="right-content">' + rightFiles() + '</div></aside>';
  }
  function rightFiles() {
    var docs = [
      { id: 'jd', name: '产品经理岗位说明书 v3.pdf', dept: '人事行政部', tag: '可对外引用', tone: 'green' },
      { id: 'leave', name: '员工休假管理办法（2026版）.pdf', dept: '全员制度', tag: '可对外引用', tone: 'green' },
      { id: 'mall-cost', name: '商城售后补偿标准.xlsx', dept: '商城运营部', tag: '仅限内部参考', tone: 'amber' },
      { id: 'audio-raw', name: '人事行政周会记录_1127.md', dept: '会议录音同步', tag: '部门内部', tone: 'blue' }
    ];
    var pinned = [];
    try { pinned = JSON.parse(D.read('dsh-v2-pinned-docs', '["jd","leave"]')) || []; } catch (e) { pinned = ['jd', 'leave']; }
    return '<div class="v2-ref-drawer"><p class="v2-ref-lead">勾选本次对话需要重点核对的参考文件，回答时将优先依据所选原件：</p>' +
      docs.map(function (doc) {
        var checked = pinned.indexOf(doc.id) >= 0;
        return '<label class="v2-ref-item' + (checked ? ' is-pinned' : '') + '"><input type="checkbox" data-v2-pin-doc="' + doc.id + '"' + (checked ? ' checked' : '') + '><div><strong>' + E(doc.name) + '</strong><div class="v2-ref-item-meta"><span>' + E(doc.dept) + '</span><span>·</span><span class="v2-tag v2-tag-' + doc.tone + '">' + E(doc.tag) + '</span></div></div></label>';
      }).join('') +
      '<div class="v2-ref-actions"><a class="btn" href="knowledge.html">知识库权限</a><a class="btn" href="connectors.html">数据接入</a></div></div>';
  }
  function render() {
    routeProduct = memorySystem && typeof memorySystem.getProduct === 'function' ? memorySystem.getProduct() : productMode;
    var renderKey = routeProduct === 'memory' ? pageKey : (pageKey === 'memory-system' || pageKey === 'memory-session' ? 'index' : pageKey);
    var page = DSH_PAGES[renderKey] || DSH_PAGES.index;
    document.title = page.title + ' · mem-loop';
    document.body.classList.toggle('memory-system-mode', productMode === 'memory');
    var isSettings = page.settings || renderKey.indexOf('settings') === 0;
    var content = isSettings ? home() : page.render();
    var shellMemory = productMode === 'memory';
    var shellStart = shellMemory ? 'memory-system.html' : 'index.html';
    var shellName = 'mem-loop';
    var shellFish = D.fish(20);
    document.getElementById('app').innerHTML = '<div class="app-frame' + (D.read('dsh-replica-sidebar','expanded') === 'collapsed' ? ' sidebar-collapsed' : '') + '" id="app-frame">' + sidebar() + '<div class="mobile-backdrop" data-action="sidebar-toggle"></div><div class="main-column"><header class="mobile-header">' + iconButton('panel-left','展开侧边栏','sidebar-toggle') + '<a class="brand" href="' + shellStart + '">' + shellFish + '<span>' + shellName + '</span></a>' + iconButton('new-chat-outline','新建会话','new-session') + '</header><div class="main-scroll" id="main-content">' + content + '</div></div>' + rightPanel() + '</div>' + (isSettings ? page.render() : '') + '<input type="file" id="file-picker" multiple hidden>';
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
        D.save('dsh-replica-pending-message','');
        D.save('dsh-replica-pending-attachments','[]');
        submitChat(pending, sbTransferred);
        if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (ignoreSentHash) {} }
      }
    }
    document.querySelectorAll('.main-column [data-action="right-toggle"]').forEach(function (button) {
      button.setAttribute('aria-controls', 'right-panel');
      button.setAttribute('aria-expanded', 'false');
    });
    var sbLiveTitle = isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.getSessionTitle === 'function' ? window.DSH_SUPER_BEAR_ENTRY.getSessionTitle() : '';
    var sessionTitle = sbLiveTitle || (params.get('mode') === 'app-builder' ? '搭建应用' : params.get('mode') === 'app-run' ? (modeNames[params.get('app')] || '应用运行') : params.get('session') === 'greeting' ? '问候' : params.get('session') === 'chinese' ? '中文问候交流' : D.read('dsh-replica-chat-title', '项目结构与开发方式'));
    var chatTitle = document.getElementById('chat-title');
    if (chatTitle) chatTitle.textContent = sessionTitle;
    var sidebarTitle = document.getElementById('sidebar-chat-title');
    if (sidebarTitle) sidebarTitle.textContent = sbLiveTitle || D.read('dsh-replica-chat-title', '项目结构与开发方式');
    if (window.DSH_SETTINGS && typeof window.DSH_SETTINGS.bind === 'function') window.DSH_SETTINGS.bind();
    if (memorySystem) memorySystem.bind();
    if (agentBuilder) agentBuilder.bind();
    if (window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.bind === 'function') window.DSH_SUPER_BEAR_ENTRY.bind();
    if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
    if (window.DSH_APPLICATION_WORKBENCH && typeof window.DSH_APPLICATION_WORKBENCH.bind === 'function') window.DSH_APPLICATION_WORKBENCH.bind();
    if (window.DSH_APPLICATION_CENTER && typeof window.DSH_APPLICATION_CENTER.bind === 'function') window.DSH_APPLICATION_CENTER.bind();
    if (window.DSH_APPLICATION_RUN && typeof window.DSH_APPLICATION_RUN.bind === 'function') window.DSH_APPLICATION_RUN.bind();
  }
  function saveCurrentProductDraft() {
    if (productMode === 'agent') {
      var agentInput = document.getElementById('composer-input');
      if (agentInput) {
        storedDraft = agentInput.value;
        D.save(draftStorageKey(), storedDraft);
      }
      return;
    }
    if (memorySystem && typeof memorySystem.saveDraft === 'function' && document.getElementById('mb-composer-input')) {
      memorySystem.saveDraft();
    }
  }
  function productDestination(product, routePage) {
    if (product === 'memory') return 'memory-system.html';
    var targetPage = routePage || (productMode === 'memory' ? agentRoutePage : (document.body.dataset.page || pageKey));
    return targetPage === 'chat' ? 'chat.html' + agentRouteSearch : 'index.html';
  }
  function switchProduct(product, push, routePage) {
    if (!memorySystem || (product !== 'agent' && product !== 'memory')) return false;
    var main = document.getElementById('main-content');
    if (!main) return false;
    if (productTransition) return product === productMode;
    if (productMode === product && !routePage) {
      main.querySelectorAll('.product-mode-switch').forEach(function (tabs) { tabs.dataset.productActive = product; });
      return true;
    }
    var pageBefore = document.body.dataset.page || pageKey;
    var requestedPage = routePage || (product === 'agent' && productMode === 'memory' ? agentRoutePage : pageBefore);
    if (product === 'memory' && (requestedPage === 'chat' || requestedPage === 'index')) {
      agentRoutePage = requestedPage;
      agentRouteSearch = requestedPage === 'chat' ? location.search : '';
    } else if (product === 'agent' && routePage) {
      agentRoutePage = requestedPage;
      agentRouteSearch = requestedPage === 'chat' ? location.search : '';
    }
    var destination = productDestination(product, requestedPage);
    var targetPage = product === 'memory' ? 'memory-system' : (requestedPage === 'chat' ? 'chat' : 'index');
    var targetSearch = product === 'agent' && targetPage === 'chat' ? agentRouteSearch : '';
    var sameRoute = pageBefore === targetPage && params.toString() === new URLSearchParams(targetSearch).toString();
    if (productMode === product && sameRoute) {
      main.querySelectorAll('.product-mode-switch').forEach(function (tabs) { tabs.dataset.productActive = product; });
      if (push !== false && destination !== location.pathname.split('/').pop() + location.search) history.pushState({ page: pageBefore, product: product }, '', destination);
      return true;
    }

    saveCurrentProductDraft();
    var mode = memorySystem.setProduct ? memorySystem.setProduct(product) : product;
    targetPage = mode === 'memory' ? 'memory-system' : (requestedPage === 'chat' ? 'chat' : 'index');
    targetSearch = mode === 'agent' && targetPage === 'chat' ? agentRouteSearch : '';
    params = new URLSearchParams(targetSearch);
    var targetContent = mode === 'memory' ? memorySystem.renderHome() : (targetPage === 'chat' ? DSH_PAGES.chat.render() : DSH_PAGES.index.render());
    var targetTitle = mode === 'memory' ? '记忆熊工作台 · mem-loop' : (targetPage === 'chat' ? '对话 · mem-loop' : '新会话 · mem-loop');

    productMode = mode;
    productTransition = { mode: mode, targetPage: targetPage, targetContent: targetContent, targetTitle: targetTitle, destination: destination, pageBefore: pageBefore };
    main.setAttribute('aria-busy', 'true');
    main.classList.remove('product-switch-in');
    main.classList.add('product-switch-out');
    if (push !== false) history.pushState({ page: pageBefore, product: mode }, '', destination);

    var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var replace = function () {
      if (!productTransition) return;
      var transition = productTransition;
      productTransition = null;
      main.classList.remove('product-switch-out', 'product-switch-in');
      main.innerHTML = transition.targetContent;
      main.scrollTop = 0;
      document.body.dataset.page = transition.targetPage;
      document.body.classList.toggle('memory-system-mode', transition.mode === 'memory');
      document.title = transition.targetTitle;
      updateShellProduct(transition.mode);
      main.querySelectorAll('.product-mode-switch').forEach(function (tabs) {
        tabs.dataset.productActive = transition.mode;
        tabs.querySelectorAll('a[data-product]').forEach(function (link) {
          if (link.dataset.product === transition.mode) link.setAttribute('aria-current', 'true');
          else link.removeAttribute('aria-current');
        });
      });
      if (transition.mode === 'memory') memorySystem.bind();
      else {
        var input = document.getElementById('composer-input');
        if (input) { input.value = D.read(draftStorageKey(), ''); updateComposer(input); }
        var restoredChatTitle = params.get('session') === 'greeting' ? '问候' : params.get('session') === 'chinese' ? '中文问候交流' : D.read('dsh-replica-chat-title', '项目结构与开发方式');
        var restoredChatHeading = document.getElementById('chat-title');
        if (restoredChatHeading) restoredChatHeading.textContent = restoredChatTitle;
        if (agentBuilder && typeof agentBuilder.bind === 'function') agentBuilder.bind();
        if (window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.bind === 'function') window.DSH_SUPER_BEAR_ENTRY.bind();
      }
      main.setAttribute('aria-busy', 'false');
      if (!reduceMotion) {
        void main.offsetWidth;
        main.classList.add('product-switch-in');
      }
    };
    if (reduceMotion) replace();
    else setTimeout(replace, 145);
    return true;
  }
  function updateShellProduct(mode) {
    var memory = mode === 'memory';
    var start = memory ? 'memory-system.html' : 'index.html';
    var name = 'mem-loop';
    document.querySelectorAll('.sidebar .brand, .mobile-header .brand').forEach(function (brand) {
      brand.setAttribute('href', start);
      brand.setAttribute('aria-label', name + ' 首页');
      var mark = brand.querySelector('.brand-mark');
      if (mark) {
        mark.src = 'assets/brand/mem-loop-logo.png?v=mem-loop-3';
        mark.className = 'brand-mark workshop-mark workshop-logo mem-loop-logo';
      }
      var label = brand.querySelector('.redbear-brand-name') || brand.querySelector('span:last-child');
      if (label) label.textContent = name;
    });
    var newSession = document.querySelector('.new-session');
    if (newSession) newSession.setAttribute('href', start);
  }
  window.DSH_APP = { switchProduct: switchProduct };
  window.addEventListener('popstate', function () {
    var pathname = location.pathname.split('/').pop();
    if (productTransition) {
      var pendingPath = productTransition.destination.split('?')[0].split('/').pop();
      if (pendingPath === pathname) return;
    }
    /* A back/forward gesture can arrive during the short content fade. Drop
       the pending replacement so the route wins and the public shell remains
       mounted without leaving #main-content in its exit state. */
    if (productTransition) {
      productTransition = null;
      var transitioningMain = document.getElementById('main-content');
      if (transitioningMain) {
        transitioningMain.classList.remove('product-switch-out', 'product-switch-in');
        transitioningMain.setAttribute('aria-busy', 'false');
      }
    }
    if (pathname === 'index.html' || pathname === 'memory-system.html' || pathname === 'chat.html') {
      params = new URLSearchParams(location.search);
      var routePage = pathname === 'chat.html' ? 'chat' : pathname === 'index.html' ? 'index' : undefined;
      switchProduct(pathname === 'memory-system.html' ? 'memory' : 'agent', false, routePage);
    }
  });
  function updateWorkspace() {
    if (!document.querySelector('[data-composer-form], [data-mb-composer]')) { render(); return; }
    document.querySelectorAll('.product-workspace-selector').forEach(function (button) {
      button.title = workspace;
      button.querySelector('.selector-label').textContent = workspace;
    });
    var folder = document.querySelector('[data-action="workspace-fold"] > span');
    if (folder) folder.textContent = workspace;
    var chatWorkspace = document.querySelector('.chat-title-row [data-action="workspace-menu"]');
    if (chatWorkspace) chatWorkspace.textContent = workspace;
    if (document.querySelector('.right-tabs .active[data-tab="files"]')) document.getElementById('right-content').innerHTML = rightFiles();
  }
  function closePopup(returnFocus) {
    if (currentPopup) currentPopup.remove();
    currentPopup = null;
    if (popupTrigger) {
      popupTrigger.setAttribute('aria-expanded','false');
      if (returnFocus && popupTrigger.isConnected) popupTrigger.focus();
    }
    popupTrigger = null;
  }
  function menuItem(label, icon, action, extra) {
    return '<button type="button" role="menuitem" class="menu-item" data-action="' + action + '" ' + (extra || '') + '>' + (icon ? I(icon,16) : '') + '<span>' + label + '</span></button>';
  }
  function menuLink(label, icon, href, shortcut) {
    return '<a class="menu-item" role="menuitem" href="' + href + '">' + I(icon,16) + '<span>' + label + '</span>' + (shortcut ? '<span class="shortcut">' + shortcut + '</span>' : '') + '</a>';
  }
  function showMenu(trigger, content) {
    var same = popupTrigger === trigger;
    closePopup(false);
    if (same) return;
    popupTrigger = trigger; trigger.setAttribute('aria-expanded','true');
    currentPopup = document.createElement('div');
    currentPopup.className = 'popup-menu'; currentPopup.setAttribute('role','menu'); currentPopup.innerHTML = content;
    document.body.appendChild(currentPopup);
    var rect = trigger.getBoundingClientRect();
    var box = currentPopup.getBoundingClientRect();
    var left = Math.max(10, Math.min(rect.left, innerWidth - box.width - 10));
    var below = innerHeight - rect.bottom;
    var top = below >= box.height + 12 ? rect.bottom + 6 : Math.max(10, rect.top - box.height - 6);
    currentPopup.style.left = left + 'px'; currentPopup.style.top = top + 'px';
    var first = currentPopup.querySelector('button,a'); if (first) first.focus({preventScroll:true});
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
    var missingAgentValue = !isApplicationWorkbenchActive() && agentBuilder && agentBuilder.isIntent(input.value) && agentBuilder.hasMissing(input.value);
    if (button) button.disabled = !input.value.trim() || isReplying || Boolean(missingAgentValue);
    input.style.height = 'auto'; input.style.height = Math.min(210,Math.max(pageKey === 'chat' ? 36 : 56,input.scrollHeight)) + 'px';
  }
  function chatStorageKey() {
    if (isApplicationWorkbenchActive() && typeof window.DSH_APPLICATION_WORKBENCH.getStorageKey === 'function') return window.DSH_APPLICATION_WORKBENCH.getStorageKey();
    var session = params.get('session');
    if (params.get('mode') === 'app-run' || params.get('mode') === 'app-builder') return 'dsh-replica-chat-' + params.get('mode') + '-' + (params.get('app') || params.get('draft') || 'new');
    return 'dsh-replica-chat' + (session === 'greeting' || session === 'chinese' ? '-' + session : '');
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
    transcript.insertAdjacentHTML('beforeend',userMessage(message, attachments) + '<article class="message assistant-message" id="reply-pending"><div class="assistant-identity">' + D.fish(22, 'assistant') + '<span>Super Bear</span></div><p class="demo-inline">正在准备演示回复…</p></article>');
    transcript.scrollTop = transcript.scrollHeight;
    var input = document.getElementById('composer-input');
    input.value = ''; updateComposer(input); D.save(draftStorageKey(), '');
    setTimeout(function () {
      var answer = (sbContext && window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.formatChatReply === 'function')
        ? window.DSH_SUPER_BEAR_ENTRY.formatChatReply(message, sbContext)
        : (message.indexOf('目录') >= 0 || message.indexOf('模块') >= 0 || message.indexOf('结构') >= 0 ? defaultAnswer() : '<p>已收到你的消息：</p><p>' + E(message).replace(/\n/g,'<br>') + '</p><p>这个 HTML 版本复刻了 Super Bear 的页面和常用交互。你可以继续体验模型切换、插件配置、自动化任务和记忆管理。</p><p class="demo-inline">当前为本地演示回复，未调用模型服务</p>');
      turns.push({user:message,html:answer,attachments:attachments}); saveChat();
      var pending = document.getElementById('reply-pending'); if (pending) pending.outerHTML = assistantMessage(answer);
      isReplying = false; updateComposer(input);
      transcript.scrollTop = transcript.scrollHeight;
    }, 650);
  }

  document.addEventListener('click', function (event) {
    if (currentPopup && !currentPopup.contains(event.target) && (!popupTrigger || !popupTrigger.contains(event.target))) closePopup(false);
    if (event.target.classList.contains('generic-shade')) closeDialog();
    var newSession = event.target.closest('[data-new-session]');
    if (newSession && productMode !== 'memory') D.save(draftStorageKey(), '');
    var el = event.target.closest('[data-action]');
    if (!el || el.closest('.dsh-settings')) return;
    var action = el.dataset.action;
    if (action.indexOf('secondary-') === 0) return;
    if (action !== 'memory-save') event.preventDefault();
    if (action === 'sidebar-toggle') {
      var frame = document.getElementById('app-frame');
      if (innerWidth < 768) frame.classList.toggle('mobile-open');
      else if (innerWidth < 1024) frame.classList.toggle('sidebar-expanded');
      else { frame.classList.toggle('sidebar-collapsed'); D.save('dsh-replica-sidebar',frame.classList.contains('sidebar-collapsed') ? 'collapsed' : 'expanded'); }
    } else if (action === 'new-session') {
      if (productMode !== 'memory') D.save(draftStorageKey(), '');
      location.href=productMode === 'memory' ? 'memory-system.html' : 'index.html';
    } else if (action === 'navigation-more') {
      showMenu(el,menuLink('场景方案','agent-preset-outline','agents.html?tab=templates') + menuLink('工作规则','skill-outline','skills.html') + menuLink('插件管理','plugin-pinwheel-outline','plugins.html') + '<div class="menu-separator"></div>' + menuLink('页面目录','flat-list-outline','pages.html'));
    } else if (action === 'account-menu') {
      showMenu(el,menuLink('设置','settings','settings.html','⌘ ,') + menuItem('切换外观','sun','toggle-theme') + menuLink('快捷键','keyboard','settings.html?overlay=shortcuts','⌘ /') + '<div class="menu-separator"></div>' + menuLink('页面目录','flat-list-outline','pages.html') + menuLink('账号与余额','user','settings-account.html'));
    } else if (action === 'toggle-theme') {
      setTheme(document.body.hasAttribute('data-ds-dark-theme') ? 'light' : 'dark'); closePopup(true);
    } else if (action === 'workspace-fold' || action === 'ungrouped-fold') {
      var group = document.getElementById(action === 'workspace-fold' ? 'workspace-sessions' : 'ungrouped-sessions');
      group.hidden = !group.hidden; el.setAttribute('aria-expanded',String(!group.hidden));
    } else if (action === 'session-search') {
      var search = document.querySelector('.workspace-search'); search.hidden = !search.hidden;
      if (!search.hidden) search.querySelector('input').focus();
    } else if (action === 'view-options') {
      showMenu(el,'<div class="menu-heading">会话视图</div>' + menuItem('工作区','folder','view-select','data-value="workspace"') + menuItem('列表','list','view-select','data-value="list"') + '<div class="menu-separator"></div>' + menuItem('按最近更新排序','clock','view-select','data-value="updated"'));
    } else if (action === 'view-select') {
      closePopup(true); toast('已选择' + el.textContent.trim());
    } else if (action === 'workspace-add') {
      showDialog('添加工作区','<p>为工作区设置名称。此操作仅保存在当前浏览器。</p><label>名称<input class="field" name="workspace" placeholder="工作区名称" required maxlength="80"></label>','workspace-create','添加');
    } else if (action === 'workspace-menu') {
      showMenu(el,'<div class="menu-heading">工作区</div>' + workspaces.map(function (name) { return menuItem(E(name),'folder','workspace-select','data-value="' + E(name) + '"'); }).join('') + menuItem('添加工作区','project-add-outline','workspace-add'));
    } else if (action === 'workspace-select') {
      workspace = el.dataset.value; D.save('dsh-replica-workspace',workspace); closePopup(true);
      updateWorkspace();
    } else if (action === 'permission-menu') {
      showMenu(el,'<div class="menu-heading">访问模式</div>' + [['仅可查看','查看文件和信息'],['工作区内修改','在当前工作区内编辑文件'],['完全权限','允许执行工具操作']].map(function(item){return menuItem(E(item[0]),'shield','permission-choice','data-value="'+E(item[0])+'" title="'+E(item[1])+'"');}).join(''));
    } else if (action === 'permission-choice') {
      permission=el.dataset.value; D.save('dsh-replica-permission',permission); D.save('dsh-replica.setting.permission',permissionKeys[permission] || 'fullAccess'); var permissionLabel=document.getElementById('permission-label'); if(permissionLabel) permissionLabel.textContent=permission; closePopup(true);
    } else if (action === 'model-menu') {
      showMenu(el,'<div class="menu-heading">选择模型 · 本地预览</div>' + ['gpt-6.1-sol','DeepSeek V3.2','DeepSeek R1','Claude Sonnet 4.5'].map(function(value){return menuItem(E(value),'api-outline','model-choice','data-value="'+E(value)+'"');}).join('') + '<div class="menu-separator"></div>' + menuLink('管理模型','settings','settings-models.html'));
    } else if (action === 'model-choice') {
      model=el.dataset.value; D.save('dsh-replica-model',model); document.getElementById('model-label').textContent=model; closePopup(true);
    } else if (action === 'composer-add') {
      showMenu(el,menuItem('添加文件','paperclip-outline','choose-file') + menuLink('调用指令','skill-outline','skills.html') + menuItem('引用会话','new-chat-outline','reference-chat'));
    } else if (action === 'choose-file') {
      closePopup(true); document.getElementById('file-picker').click();
    } else if (action === 'reference-chat') {
      closePopup(false); var input=document.getElementById('composer-input'); input.value+='@项目结构与开发方式 '; input.focus(); updateComposer(input);
    } else if (action === 'attachment-remove') {
      pendingAttachments.splice(Number(el.dataset.index),1); renderAttachments();
    } else if (action === 'right-toggle') {
      var appFrame=document.getElementById('app-frame'); appFrame.classList.toggle('right-open');
      document.body.classList.toggle('right-drawer-open',appFrame.classList.contains('right-open'));
      document.querySelectorAll('[data-action="right-toggle"]').forEach(function(button){button.setAttribute('aria-expanded',String(appFrame.classList.contains('right-open')));button.setAttribute('aria-controls','right-panel');});
      if (appFrame.classList.contains('right-open') && isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab === 'function') {
        var activeRightTab = document.querySelector('.right-tabs a.active');
        document.getElementById('right-content').innerHTML = window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab(activeRightTab ? activeRightTab.dataset.tab : 'files', workspace);
      }
      if(appFrame.classList.contains('right-open') && innerWidth <= 1100) document.querySelector('.right-header button').focus();
    } else if (action === 'right-tab') {
      document.querySelectorAll('.right-tabs a').forEach(function(a){a.classList.toggle('active',a===el);});
      if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab === 'function') {
        document.getElementById('right-content').innerHTML = window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab(el.dataset.tab, workspace);
      } else {
        document.getElementById('right-content').innerHTML=el.dataset.tab==='files' ? rightFiles() : el.dataset.tab==='memory' ? '<h3>记忆</h3><p>查看与管理这个工作区的记忆。</p><a class="btn" href="workspace-memory.html">打开工作区记忆</a>' : '<h3>任务</h3><p>当前会话暂无待办任务</p><a class="btn" href="automations.html">查看定时任务</a>';
      }
    } else if (action === 'chat-view') {
      if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.switchChatView === 'function') {
        document.querySelectorAll('.chat-tabs button').forEach(function(b){b.classList.toggle('active',b===el);});
        window.DSH_SUPER_BEAR_ENTRY.switchChatView(el.dataset.view);
        return;
      }
      if (el.dataset.view==='conversation') { document.querySelectorAll('.chat-tabs button').forEach(function(b){b.classList.toggle('active',b===el);}); return; }
      showDialog(el.dataset.view==='trajectory'?'轨迹':'本轮代码差异','<p>此演示对话没有'+(el.dataset.view==='trajectory'?'工具调用记录':'代码修改')+'。</p>');
    } else if (action === 'copy-message') {
      var text=el.closest('.assistant-message').querySelector('.assistant-content').innerText;
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function(){toast('回复已复制');}).catch(function(){toast('浏览器无法访问剪贴板，请选择回复文字复制');});
      else toast('请选择回复文字复制');
    } else if (action === 'like-message' || action === 'dislike-message') {
      el.setAttribute('aria-pressed',el.getAttribute('aria-pressed')!=='true'?'true':'false'); toast('已记录本地反馈');
    } else if (action === 'regenerate-message') {
      toast('当前显示本地演示回复，可继续输入消息体验对话');
    } else if (action === 'message-more' || action === 'session-menu') {
      showMenu(el,menuItem('重命名会话','edit','rename-chat') + menuItem('导出会话','download','export-chat') + menuLink('工作区记忆','memory','workspace-memory.html'));
    } else if (action === 'rename-chat') {
      showDialog('重命名会话','<label>名称<input class="field" name="title" value="项目结构与开发方式" required maxlength="120"></label>','rename-chat','保存');
    } else if (action === 'export-chat') {
      var markdown=turns.map(function(turn){return '## 用户\n\n'+turn.user+'\n\n## 助手\n\n'+turn.html.replace(/<[^>]+>/g,' ')+'\n';}).join('\n');
      var blob=new Blob([markdown],{type:'text/markdown;charset=utf-8'}); var link=document.createElement('a'); link.href=URL.createObjectURL(blob); link.download='Super Bear-演示会话.md'; link.click(); setTimeout(function(){URL.revokeObjectURL(link.href);},1000); closePopup(true);
    } else if (action === 'memory-toggle') {
      var enabled=el.getAttribute('aria-pressed')!=='true'; el.setAttribute('aria-pressed',String(enabled)); el.textContent=enabled?'记忆已开启':'记忆已关闭';
    } else if (action === 'memory-refresh' || action === 'memory-profile-refresh') {
      var refreshButton = el;
      refreshButton.disabled = true;
      refreshButton.setAttribute('aria-busy', 'true');
      window.setTimeout(function () {
        if (refreshButton.isConnected) { refreshButton.disabled = false; refreshButton.removeAttribute('aria-busy'); }
        toast('演示数据已刷新');
      }, 480);
    } else if (action === 'dialog-close') closeDialog();
  });
  function renderAttachments() {
    var list=document.querySelector('.composer-attachments'); if(!list)return;
    list.hidden=!pendingAttachments.length;
    list.innerHTML=pendingAttachments.map(function(name,index){return '<span class="attachment-chip">'+I('paperclip-outline',13)+E(name)+'<button type="button" aria-label="移除附件" data-action="attachment-remove" data-index="'+index+'">'+I('x',10)+'</button></span>';}).join('');
  }
  function filterMemory() {
    var search=document.querySelector('[data-filter="memory"]');
    var kind=document.querySelector('select[data-memory-kind]');
    var query=search?search.value.toLowerCase():'';
    var items=Array.from(document.querySelectorAll('#memory-items [data-search]'));var count=0;
    items.forEach(function(item){item.hidden=item.dataset.search.toLowerCase().indexOf(query)<0||Boolean(kind&&kind.value&&item.dataset.memoryKind!==kind.value);if(!item.hidden)count++;});
    var countEl=document.getElementById('memory-count');if(countEl)countEl.textContent='显示 '+count+' / 共 '+items.length+' 条';
    var noMatches=document.getElementById('memory-no-matches');if(noMatches)noMatches.hidden=count>0;
  }
  document.addEventListener('input', function(event){
    var el=event.target;
    if(el.id==='composer-input' && !el.closest('[data-sb-composer]')){updateComposer(el);D.save(draftStorageKey(),el.value);}
    if(el.id==='session-search')document.querySelectorAll('.session-row').forEach(function(row){row.hidden=row.textContent.toLowerCase().indexOf(el.value.toLowerCase())<0;});
    if(el.hasAttribute('data-memory-input')){var button=el.form.querySelector('[data-action="memory-save"]');button.disabled=!el.value.trim();}
    if(el.dataset.filter==='memory')filterMemory();
    if(el.dataset.filter==='skills')document.querySelectorAll('.skill-card').forEach(function(item){item.hidden=item.dataset.search.toLowerCase().indexOf(el.value.toLowerCase())<0;});
  });
  document.addEventListener('change',function(event){
    if(event.target.hasAttribute('data-v2-pin-doc')){
      var docId=event.target.getAttribute('data-v2-pin-doc'),pinned=[];
      try{pinned=JSON.parse(D.read('dsh-v2-pinned-docs','["jd","leave"]'))||[];}catch(e){pinned=['jd','leave'];}
      if(event.target.checked&&pinned.indexOf(docId)<0)pinned.push(docId);
      else if(!event.target.checked)pinned=pinned.filter(function(x){return x!==docId;});
      D.save('dsh-v2-pinned-docs',JSON.stringify(pinned));
      event.target.closest('.v2-ref-item').classList.toggle('is-pinned',event.target.checked);
      document.querySelectorAll('.v2-ref-trigger span').forEach(function(s){s.textContent='参考资料 ('+pinned.length+')';});
      toast(event.target.checked?'已设为优先核对的参考文件':'已取消优先参考');
    }
    if(event.target.matches('select[data-memory-kind]'))filterMemory();if(event.target.id==='file-picker'){pendingAttachments=pendingAttachments.concat(Array.from(event.target.files).map(function(file){return file.name;}));renderAttachments();toast('已添加文件名预览，文件未上传');}
  });
  document.addEventListener('submit',function(event){
    var form=event.target;
    if(form.hasAttribute('data-composer-form')){
      event.preventDefault();var input=form.querySelector('textarea');var message=input.value.trim();if(!message||isReplying)return;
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
      if(agentBuilder && productMode !== 'memory' && agentBuilder.isIntent(message)){
        if(agentBuilder.hasMissing(message)){toast('请先替换输入框中【待填写】的内容');return;}
        agentBuilder.start(message);return;
      }
      if(pageKey!=='chat'){D.save('dsh-replica-pending-message',message);D.save('dsh-replica-pending-attachments',JSON.stringify(pendingAttachments));D.save(draftStorageKey(),'');var destination='chat.html?sent=1';if(location.protocol==='file:'){var transfer=new URLSearchParams();transfer.set('message',message);transfer.set('attachments',JSON.stringify(pendingAttachments));destination+='#'+transfer.toString();}location.href=destination;}
      else submitChat(message);
    }else if(form.hasAttribute('data-memory-form')){
      event.preventDefault();var memoryInput=form.querySelector('[data-memory-input]');var isWorkspace=form.dataset.workspace==='true';
      var success=false;
      if (isWorkspace) success=DSH_MEMORY.addMemory(memoryInput.value,true);
      else if (window.DSH_WORKBENCH) success=window.DSH_WORKBENCH.addMemory({title:memoryInput.value.trim().slice(0,48),content:memoryInput.value.trim()});
      else success=DSH_MEMORY.addMemory(memoryInput.value,false);
      var status=form.querySelector('.memory-save-status');status.hidden=false;status.textContent=success?'已保存到当前浏览器':'无法保存，请检查浏览器存储设置';
      if(success){memoryInput.value='';form.querySelector('[type="submit"]').disabled=true;var view=document.getElementById('memory-view');view.innerHTML=DSH_MEMORY.renderView(view.dataset.memoryView,isWorkspace);}
    }else if(form.hasAttribute('data-dialog-form')){
      event.preventDefault();var action=form.dataset.dialogForm;var data=new FormData(form);
      if(action==='workspace-create'){workspace=String(data.get('workspace')).trim();if(!workspace)return;if(workspaces.indexOf(workspace)<0)workspaces.push(workspace);D.save('dsh-replica-workspaces',JSON.stringify(workspaces));D.save('dsh-replica-workspace',workspace);closeDialog();updateWorkspace();toast('工作区已添加到本地预览');}
      else if(action==='rename-chat'){var title=String(data.get('title')).trim();if(!title)return;D.save('dsh-replica-chat-title',title);['chat-title','sidebar-chat-title'].forEach(function(id){var item=document.getElementById(id);if(item)item.textContent=title;});closeDialog();}
    }
  });
  document.addEventListener('keydown',function(event){
    if(event.target.closest('.dsh-settings'))return;
    if(event.key==='Escape'){closePopup(true);closeDialog();var frame=document.getElementById('app-frame');var wasRightOpen=frame.classList.contains('right-open');frame.classList.remove('mobile-open','right-open');document.body.classList.remove('right-drawer-open');document.querySelectorAll('[data-action="right-toggle"]').forEach(function(button){button.setAttribute('aria-expanded','false');});if(wasRightOpen){var rightTrigger=document.querySelector('.main-column [data-action="right-toggle"]');if(rightTrigger)rightTrigger.focus();}}
    if(currentPopup&&(event.key==='ArrowDown'||event.key==='ArrowUp')){event.preventDefault();var entries=Array.from(currentPopup.querySelectorAll('[role="menuitem"]'));var index=entries.indexOf(document.activeElement);entries[(index+(event.key==='ArrowDown'?1:entries.length-1))%entries.length].focus();}
    if(event.target.id==='composer-input'&&!event.target.closest('[data-sb-composer]')&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(event.target.value.trim()&&!isReplying)event.target.form.requestSubmit();}
    if((event.metaKey||event.ctrlKey)&&event.key===','){event.preventDefault();location.href='settings.html';}
    if((event.metaKey||event.ctrlKey)&&event.key==='/'){event.preventDefault();location.href='settings.html?overlay=shortcuts';}
    var modal=document.querySelector('.generic-shade .generic-dialog');
    if(modal&&event.key==='Tab'){var focusable=Array.from(modal.querySelectorAll('input,textarea,select,button,a[href]')).filter(function(node){return !node.disabled;});var first=focusable[0],last=focusable[focusable.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}
    if(event.key==='Tab'&&innerWidth<=1100&&document.getElementById('app-frame').classList.contains('right-open')){var rightFocus=Array.from(document.querySelectorAll('.right-panel button,.right-panel a[href]'));var rightFirst=rightFocus[0],rightLast=rightFocus[rightFocus.length-1];if(event.shiftKey&&document.activeElement===rightFirst){event.preventDefault();rightLast.focus();}else if(!event.shiftKey&&document.activeElement===rightLast){event.preventDefault();rightFirst.focus();}}
  });
  window.addEventListener('resize',function(){closePopup(false);});
  if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
  render();
}());
