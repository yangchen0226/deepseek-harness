(function () {
  'use strict';
  var D = window.DSH;
  var E = D.esc;
  var I = D.icon;
  var ORG = window.DSH_ORG_V2;
  var pageKey = document.body.dataset.page || 'index';
  // 「资料与记忆」是同一个页面的三个页签，统一由 knowledge.html?tab= 承载
  var KM_TABS = ['knowledge', 'memory', 'connectors'];
  var KM_TAB_TITLES = {
    knowledge: '资料与记忆 · 企业资料库',
    memory: '资料与记忆 · 企业记忆',
    connectors: '资料与记忆 · 消息与录音接入'
  };
  function kmTabFromSearch(search) {
    var key = new URLSearchParams(String(search || '')).get('tab');
    return KM_TABS.indexOf(key) >= 0 ? key : 'knowledge';
  }
  // 直接打开 knowledge.html?tab=memory|connectors 时，用当前页签替换 data-page，让页签级样式与无障碍语义从首帧就正确
  if (pageKey === 'knowledge' && kmTabFromSearch(location.search) !== 'knowledge') {
    document.body.dataset.page = kmTabFromSearch(location.search);
  }
  var currentPopup = null;
  var popupTrigger = null;
  var dialogTrigger = null;
  var toastTimer;
  var params = new URLSearchParams(location.search);
  function kmTabHref(tabKey, search) {
    var query = new URLSearchParams(String(search || ''));
    query.delete('tab');
    if (tabKey !== 'knowledge') query.set('tab', tabKey);
    var rest = query.toString();
    return 'knowledge.html' + (rest ? '?' + rest : '');
  }
  function applyKmTabQuery(tabKey, search) {
    if (tabKey === 'memory' && window.DSH_GLOBAL_MEMORY_V2 && typeof window.DSH_GLOBAL_MEMORY_V2.applyQuery === 'function') {
      window.DSH_GLOBAL_MEMORY_V2.applyQuery(String(search || ''));
    }
    if (tabKey === 'knowledge' && window.DSH_SECONDARY && typeof window.DSH_SECONDARY.applyQuery === 'function') {
      window.DSH_SECONDARY.applyQuery(String(search || ''));
    }
  }
  function closeAllTransientOverlays() {
    closePopup(false);
    closeDialog(false);
    if (window.DSH_WB_UI && typeof window.DSH_WB_UI.close === 'function') {
      window.DSH_WB_UI.close(false);
    }
    if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.closeModal === 'function') {
      window.DSH_SECONDARY.closeModal(false);
    }
    document.querySelectorAll('.wb-dialog-backdrop, .secondary-modal-overlay, .generic-shade').forEach(function (node) {
      node.remove();
    });
  }
  function renderKmTab(tabKey) {
    var main = document.getElementById('main-content');
    if (!main || !DSH_PAGES[tabKey]) return false;
    closeAllTransientOverlays();
    var frame = document.getElementById('app-frame');
    if (frame) frame.classList.remove('mobile-open');
    if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
    if (window.DSH_CONNECTORS && typeof window.DSH_CONNECTORS.bind === 'function') window.DSH_CONNECTORS.bind();
    document.body.dataset.page = tabKey;
    document.title = KM_TAB_TITLES[tabKey] + ' · mem-loop';
    main.innerHTML = DSH_PAGES[tabKey].render();
    main.scrollTop = 0;
    return true;
  }
  function switchKmTab(tabKey, search, pushHistory) {
    if (KM_TABS.indexOf(tabKey) < 0 || !document.getElementById('main-content')) return false;
    applyKmTabQuery(tabKey, search);
    if (pushHistory !== false) {
      var href = kmTabHref(tabKey, search);
      try { history.pushState({ kmTab: tabKey }, '', href); } catch (ignoreHistory) {}
    }
    return renderKmTab(tabKey);
  }
  window.addEventListener('popstate', function () {
    if (document.body.dataset.page && KM_TABS.indexOf(document.body.dataset.page) >= 0) {
      var tabKey = kmTabFromSearch(location.search);
      applyKmTabQuery(tabKey, location.search);
      renderKmTab(tabKey);
    }
  });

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
  function isBotRoomActive() {
    if (window.DSH_BOTS && typeof window.DSH_BOTS.isActiveOnCurrentPage === 'function') {
      return window.DSH_BOTS.isActiveOnCurrentPage();
    }
    if (pageKey === 'bots') return true;
    if (pageKey !== 'chat') return false;
    var liveParams = new URLSearchParams(location.search);
    return Boolean(liveParams.get('room') || liveParams.get('bot') || liveParams.get('newBot') === '1');
  }
  function isSuperBearSessionActive() {
    if (isBotRoomActive()) return false;
    return window.DSH_SUPER_BEAR_ENTRY &&
      typeof window.DSH_SUPER_BEAR_ENTRY.isSessionActive === 'function' &&
      window.DSH_SUPER_BEAR_ENTRY.isSessionActive();
  }
  function draftStorageKey() {
    var liveParams = new URLSearchParams(location.search);
    var mode = liveParams.get('mode');
    if (mode === 'app-run') {
      return 'dsh-replica-draft-' + mode + '-' + (liveParams.get('app') || 'new');
    }
    return 'dsh-replica-draft';
  }
  var storedDraft = D.read(draftStorageKey(), '');
  var theme = setting('theme', D.read('dsh-replica-theme', 'light'));
  var pendingAttachments = [];
  var turns = [];
  var isReplying = false;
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
    ['agents', '智能体', 'agent-preset-outline'],
    ['application-center', '业务应用', 'apps-add-outline'],
    ['knowledge', '资料与记忆', 'browse-outline']
  ];

  function iconButton(name, label, action, extra, className) {
    return '<button class="icon-button' + (className ? ' ' + className : '') + '" type="button" title="' + E(label) + '" aria-label="' + E(label) + '" data-action="' + action + '" ' + (extra || '') + '>' + I(name, 16) + '</button>';
  }

  function readOnboardingProfile() {
    try {
      var prof = JSON.parse(D.read('dsh-replica.apple-onboarding.v1', 'null') || 'null');
      return prof && typeof prof === 'object' ? prof : null;
    } catch (e) {
      return null;
    }
  }

  function getRecentSessionsForRole() {
    var prof = readOnboardingProfile();
    var roleId = prof && prof.roleId ? prof.roleId : '';
    var activeHref = D.read('dsh-replica.sb-active-id', '') ? 'chat.html?from=super-bear' : 'chat.html';
    if (roleId === 'hr') {
      return [
        { title: '初筛高级产品经理候选人简历', age: '今天', href: activeHref, key: '' },
        { title: '核对下周拟入职新同事材料', age: '今天', href: 'chat.html?session=hr-onboarding', key: 'hr-onboarding' },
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

  function readWorkbenchTaskRecentRows() {
    var rows = [];
    var seen = {};
    var wb = window.DSH_WORKBENCH;
    function pushTaskRow(taskId, fallbackTitle) {
      if (!taskId || seen[taskId]) return;
      if (String(taskId).indexOf('tk-bot-') === 0) return;
      if (window.DSH_V4 && window.DSH_V4.bots && window.DSH_V4.bots.isBotSession(taskId)) return;
      var task = wb && typeof wb.findTask === 'function' ? wb.findTask(taskId) : null;
      if (task && task.source === 'bot-ticket') return;
      if (wb && typeof wb.findTask === 'function' && !task) return;
      seen[taskId] = true;
      var isPending = task ? task.status === 'review' : true;
      var title = (task && task.title) || fallbackTitle || '待确认任务会话';
      rows.push({
        title: title,
        age: isPending ? '待确认' : '已确认',
        ageClass: isPending ? 'is-pending-review' : 'is-confirmed-review',
        href: 'chat.html?from=super-bear&sbSession=' + encodeURIComponent('wb-task-' + taskId) + '&task=' + encodeURIComponent(taskId),
        key: '',
        sbTaskId: taskId
      });
    }
    var urlTask = params.get('task') || '';
    var urlSb = params.get('sbSession') || '';
    if (urlTask) pushTaskRow(urlTask, '');
    else if (urlSb.indexOf('wb-task-') === 0) pushTaskRow(urlSb.slice(8), '');

    try {
      var all = JSON.parse(D.read('dsh-replica.sb-sessions.v1', '{}') || '{}');
      if (all && typeof all === 'object') {
        Object.keys(all)
          .map(function (k) { return all[k]; })
          .filter(function (s) { return s && s.kind === 'workbench-task' && s.taskId; })
          .sort(function (a, b) { return String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')); })
          .slice(0, 3)
          .forEach(function (s) { pushTaskRow(s.taskId, s.title); });
      }
    } catch (e) { /* ignore malformed session store */ }
    return rows;
  }

  function renderRecentSessionRows() {
    var taskRows = readWorkbenchTaskRecentRows();
    var recents = getRecentSessionsForRole();
    var activeTaskId = '';
    if (pageKey === 'chat') {
      if (params.get('task')) activeTaskId = params.get('task');
      else if ((params.get('sbSession') || '').indexOf('wb-task-') === 0) activeTaskId = params.get('sbSession').slice(8);
      else if (params.get('from') === 'super-bear' && !params.has('session')) {
        var storedActiveSb = D.read('dsh-replica.sb-active-id', '');
        if (storedActiveSb.indexOf('wb-task-') === 0) activeTaskId = storedActiveSb.slice(8);
      }
    }
    var combined = taskRows.concat(recents).filter(function (r) {
      return !(window.DSH_V4 && window.DSH_V4.bots && window.DSH_V4.bots.isBotSession(r.key || r.sbTaskId));
    }).slice(0, Math.max(3, taskRows.length + 2));
    var inBotRoom = isBotRoomActive();
    return combined.map(function (r) {
      var isAct = false;
      var isPrimaryTitleTarget = false;
      if (r.sbTaskId) {
        isAct = pageKey === 'chat' && !inBotRoom && activeTaskId === r.sbTaskId;
        isPrimaryTitleTarget = isAct;
      } else {
        isAct = pageKey === 'chat' && !inBotRoom && !activeTaskId && (r.key ? params.get('session') === r.key : !params.has('session'));
        isPrimaryTitleTarget = !inBotRoom && !activeTaskId && !r.key;
      }
      return '<a class="session-row' + (isAct ? ' active' : '') + '" href="' + r.href + '"><span class="session-name"' + (isPrimaryTitleTarget ? ' id="sidebar-chat-title"' : '') + '>' + E(r.title) + '</span><span class="session-age' + (r.ageClass ? ' ' + r.ageClass : '') + '">' + E(r.age) + '</span></a>';
    }).join('');
  }
  D.refreshSidebarRecents = function () {
    var wb = window.DSH_WORKBENCH;
    if (wb && typeof wb.reloadFromStorage === 'function') wb.reloadFromStorage();
    var box = document.getElementById('workspace-sessions');
    if (box) box.innerHTML = renderRecentSessionRows();
  };

  function pendingConfirmationCount() {
    var wb = window.DSH_WORKBENCH;
    if (wb && typeof wb.allTasks === 'function') {
      var list = wb.allTasks().filter(function (task) { return task.status === 'review'; });
      if (document.body && document.body.dataset.page === 'workbench' && wb.reportScopes) {
        var activeScope = (window.DSH_DASHBOARD && typeof window.DSH_DASHBOARD.currentScope === 'function')
          ? window.DSH_DASHBOARD.currentScope()
          : (new URLSearchParams(window.location.search).get('scope') || 'mine');
        var scopeDef = wb.reportScopes[activeScope];
        if (scopeDef && Array.isArray(scopeDef.agents)) {
          list = list.filter(function (task) { return scopeDef.agents.indexOf(task.agent) >= 0; });
        }
      }
      return list.length;
    }
    var stored = Number(D.read('dsh-replica.pending-confirmations', '4'));
    return Number.isFinite(stored) && stored >= 0 ? stored : 4;
  }
  D.refreshPendingConfirmationCount = function () {
    var wb = window.DSH_WORKBENCH;
    if (wb && typeof wb.reloadFromStorage === 'function') wb.reloadFromStorage();
    var count = pendingConfirmationCount();
    document.querySelectorAll('[data-pending-confirmation-count]').forEach(function (node) { node.textContent = String(count); });
  };
  function readSidebarFoldedFolders() {
    try {
      var raw = JSON.parse(D.read('dsh-replica.v4.sidebar-folded-folders', '{}') || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (e) {
      return {};
    }
  }
  function saveSidebarFoldedFolders(map) {
    D.save('dsh-replica.v4.sidebar-folded-folders', JSON.stringify(map || {}));
  }
  function renderSidebarBotsList() {
    var v4 = window.DSH_V4;
    if (!v4 || !v4.bots) return '';
    var bots = v4.bots.getBots();
    var rooms = v4.bots.getRooms();
    var pendingTickets = v4.bots.getPendingTickets();
    var foldedFolders = readSidebarFoldedFolders();
    var inBotView = isBotRoomActive();
    var liveParams = new URLSearchParams(window.location.search);
    var activeRoomParam = inBotView ? (liveParams.get('room') || '') : '';
    var activeBotParam = inBotView ? (liveParams.get('bot') || '') : '';
    if (inBotView && !activeRoomParam && !activeBotParam && rooms.length) {
      activeRoomParam = rooms[0].id;
    }

    var folderOrder = [];
    var folderBuckets = {};
    function ensureFolder(name) {
      var key = String(name || '业务协同').trim() || '业务协同';
      if (!folderBuckets[key]) {
        folderBuckets[key] = { multiRooms: [], bots: [] };
        folderOrder.push(key);
      }
      return folderBuckets[key];
    }

    rooms.forEach(function (room) {
      if ((room.members || []).length >= 2) {
        ensureFolder(room.folder).multiRooms.push(room);
      }
    });
    bots.forEach(function (bot) {
      ensureFolder(bot.folder).bots.push(bot);
    });

    if (!folderOrder.length) {
      return '<div class="sidebar-bots-empty">暂无常驻值守智能体，可在「智能体」中开启</div>';
    }

    return folderOrder.map(function (folderName) {
      var bucket = folderBuckets[folderName];
      var isFolded = Boolean(foldedFolders[folderName]);
      var multiRoomRows = bucket.multiRooms.map(function (room) {
        var roomPending = pendingTickets.filter(function (t) { return t.roomId === room.id; }).length;
        var hasActiveMember = (room.members || []).some(function (mid) {
          var b = bots.find(function (x) { return x.id === mid; });
          return b && b.status !== 'paused';
        });
        var dotCls = roomPending > 0 ? 'is-waiting' : (hasActiveMember ? 'is-running' : 'is-paused');
        var isAct = inBotView && activeRoomParam === room.id && !activeBotParam;
        var href = 'chat.html?room=' + encodeURIComponent(room.id);
        var metaHtml = roomPending > 0
          ? '<span class="sidebar-bot-ticket">' + roomPending + '待批</span>'
          : '<span class="sidebar-bot-room-badge">' + (room.members || []).length + '位协作</span>';
        return '<a class="sidebar-bot-row is-room' + (isAct ? ' active' : '') + '" href="' + href + '" data-sidebar-bot-link="1" data-room-id="' + E(room.id) + '" title="' + E(room.title + ' · 多智能体协作间') + '">' +
          '<span class="sidebar-bot-dot ' + dotCls + '" aria-hidden="true"></span>' +
          '<span class="sidebar-bot-name">' + E(room.title) + '</span>' +
          metaHtml +
        '</a>';
      }).join('');

      var botRows = bucket.bots.map(function (bot) {
        var room = rooms.find(function (r) { return r.primaryBotId === bot.id || (r.members || []).indexOf(bot.id) >= 0; }) || null;
        var isSingleMemberRoom = Boolean(room && (room.members || []).length <= 1);
        var href = 'chat.html' + (room ? ('?room=' + encodeURIComponent(room.id) + '&bot=' + encodeURIComponent(bot.id)) : ('?bot=' + encodeURIComponent(bot.id)));
        var tkCount = pendingTickets.filter(function (t) { return t.botId === bot.id; }).length;
        var isPaused = bot.status === 'paused';
        var isAct = inBotView && (activeBotParam === bot.id || (!activeBotParam && isSingleMemberRoom && room && activeRoomParam === room.id));
        var dotCls = isPaused ? 'is-paused' : (tkCount > 0 || bot.status === 'waiting' ? 'is-waiting' : (bot.status === 'running' ? 'is-running' : 'is-idle'));
        var stateText = isPaused ? '已暂停' : (bot.status === 'running' ? '值守中' : (bot.status === 'waiting' ? '待批' : '空闲'));
        var tooltip = bot.name + (room ? ' · ' + room.title : '') + ' · ' + stateText;
        return '<a class="sidebar-bot-row' + (isAct ? ' active' : '') + (isPaused ? ' is-paused' : '') + '" href="' + href + '" data-sidebar-bot-link="1" data-room-id="' + E(room ? room.id : '') + '" data-bot-id="' + E(bot.id) + '" title="' + E(tooltip) + '">' +
          '<span class="sidebar-bot-dot ' + dotCls + '" aria-hidden="true"></span>' +
          '<span class="sidebar-bot-name">' + E(bot.name) + '</span>' +
          (tkCount > 0 && !isPaused ? '<span class="sidebar-bot-ticket">' + tkCount + '待批</span>' : '<span class="sidebar-bot-state ' + dotCls + '">' + E(stateText) + '</span>') +
        '</a>';
      }).join('');

      return '<div class="sidebar-bots-folder" data-folder="' + E(folderName) + '">' +
        '<button type="button" class="sidebar-bots-folder-btn" data-action="sidebar-folder-fold" data-folder="' + E(folderName) + '" aria-expanded="' + String(!isFolded) + '">' +
          I(isFolded ? 'chevron-right-outline' : 'chevron-down-outline', 11) +
          '<span>' + E(folderName) + '</span>' +
        '</button>' +
        '<div class="sidebar-bots-folder-items"' + (isFolded ? ' hidden' : '') + '>' +
          multiRoomRows + botRows +
        '</div>' +
      '</div>';
    }).join('');
  }
  D.refreshSidebarBots = function () {
    var box = document.getElementById('sidebar-bots-list');
    if (box) box.innerHTML = renderSidebarBotsList();
    var v4 = window.DSH_V4;
    if (v4 && v4.bots) {
      var activeCount = v4.bots.getBots().filter(function (b) { return b.status === 'running' || b.status === 'waiting'; }).length;
      document.querySelectorAll('[data-bots-active-count]').forEach(function (node) { node.textContent = String(activeCount); });
    }
  };
  function syncSidebarFromExternalChange() {
    D.refreshPendingConfirmationCount();
    D.refreshSidebarRecents();
    D.refreshSidebarBots();
  }
  window.addEventListener('workbench-data-change', syncSidebarFromExternalChange);
  window.addEventListener('v4-runtime-change', syncSidebarFromExternalChange);
  window.addEventListener('storage', syncSidebarFromExternalChange);
  window.addEventListener('focus', syncSidebarFromExternalChange);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) syncSidebarFromExternalChange();
  });

  function sidebar() {
    var startPage = 'index.html';
    var productName = 'mem-loop';
    var productFish = D.fish(28);
    var v4 = window.DSH_V4;
    var activeBotsCount = (v4 && v4.bots) ? v4.bots.getBots().filter(function (b) { return b.status === 'running' || b.status === 'waiting'; }).length : 0;
    var botsFolded = D.read('dsh-replica.v4.sidebar-bots-folded', 'false') === 'true';
    return '<aside class="sidebar" aria-label="主导航"><div class="brand-row"><a class="brand" href="' + startPage + '" aria-label="' + productName + ' 首页">' + productFish + '<span class="redbear-brand-name">' + productName + '</span></a>' + iconButton('panel-left', '收起侧边栏', 'sidebar-toggle') + '</div>' +
      '<a class="new-session" href="' + startPage + '" title="找小熊办事" data-new-session>' + I('new-chat-outline', 16) + '<span>找小熊办事</span></a><nav class="panel-list" aria-label="全局面板">' +
      nav.map(function (item) {
        var rsiFrom = pageKey === 'rsi-report' ? params.get('from') : '';
        var active = pageKey === item[0] ||
          (item[0] === 'workbench' && pageKey === 'rsi-report' && rsiFrom !== 'agents') ||
          (item[0] === 'agents' && (pageKey === 'agents' || (pageKey === 'rsi-report' && rsiFrom === 'agents'))) ||
          (item[0] === 'application-center' && pageKey === 'application-run') ||
          (item[0] === 'knowledge' && ['knowledge', 'memory', 'connectors'].indexOf(pageKey) >= 0);
        var badge = '';
        if (item[0] === 'workbench') {
          badge = '<span data-pending-confirmation-count style="margin-left:auto;padding:1px 7px;border-radius:999px;background:var(--v3-amber-soft);color:var(--v3-amber);font-size:11px;font-weight:500">' + pendingConfirmationCount() + '</span>';
        }
        return '<a class="nav-item' + (active ? ' active' : '') + '" href="' + item[0] + '.html" title="' + item[1] + '"' + (active ? ' aria-current="page"' : '') + '>' + I(item[2], 16) + '<span class="nav-label">' + item[1] + '</span>' + badge + '</a>';
      }).join('') +
      '</nav>' +
      '<div class="sidebar-scroll-split">' +
      (v4 && v4.bots
        ? '<section class="sidebar-bots-section" aria-label="常驻值守">' +
            '<div class="sidebar-bots-head-row">' +
              '<button type="button" class="sidebar-bots-head" data-action="sidebar-bots-fold" aria-expanded="' + String(!botsFolded) + '"><span>常驻值守</span>' + (activeBotsCount > 0 ? '<span class="sidebar-bots-count" data-bots-active-count>' + activeBotsCount + '</span>' : '') + I(botsFolded ? 'chevron-right-outline' : 'chevron-down-outline', 12) + '</button>' +
              '<button type="button" class="sidebar-bots-add" data-action="sidebar-new-bot" title="新建常驻值守智能体" aria-label="新建常驻值守智能体">' + I('plus-outline', 13) + '</button>' +
            '</div>' +
            '<div class="sidebar-bots-list" id="sidebar-bots-list"' + (botsFolded ? ' hidden' : '') + '>' + renderSidebarBotsList() + '</div>' +
          '</section>'
        : '') +
      '<section class="workspace-browser" aria-label="最近办过的事"><div class="workspace-heading"><span>最近办过的事</span></div>' +
      '<div class="session-tree" aria-label="近期记录"><div id="workspace-sessions">' +
      renderRecentSessionRows() +
      '</div></div></section>' +
      '</div>' +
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
    if (!p || !ORG) return '<p>已为你准备好「招聘初筛与候选人评估」工作流，直接上传简历或补充筛选要求即可开始。</p>';
    return '<p>已围绕<strong>「' + E(p.name) + '」</strong>为你调取对应的业务知识、处理规则与协作看板：</p>' +
      ORG.renderFourLayerPackHtml(p) +
      '<p class="demo-inline">你可以直接在下方用日常语言调整筛选重点、推送时间或外发确认边界。</p>';
  }

  var RECENT_SESSION_PRESETS = {
    'hr-onboarding': {
      title: '核对下周拟入职新同事材料',
      packId: 'pack-hr-onboard',
      user: '核对下周 3 位拟入职新同事的报到材料、背调确认件和工位申请，标出缺漏项并起草补交提醒。',
      html: '<p>已对照<strong>《新员工入职材料齐套核对清单》</strong>完成下周 3 位拟入职同事的资料核查：</p>' +
        '<ul>' +
          '<li><strong>林致远（产品经理 · 周一报到）</strong>：身份证、学历证明、体检报告与背调确认件已齐备；工位与 MacBook 已通过行政审批。</li>' +
          '<li><strong>陈思琪（视觉设计 · 周二报到）</strong>：缺<strong>上家单位离职证明扫描件</strong>，已在待补交清单标黄。</li>' +
          '<li><strong>周明轩（后端开发 · 周三报到）</strong>：材料已齐全，IT 账号将于报到前 1 个工作日自动开通。</li>' +
        '</ul>' +
        '<p class="demo-inline">已为陈思琪起草温和的离职证明补交提醒话术，确认后即可发送，或点击右侧「透明依据与产物柜」打开入职引导看板。</p>'
    },
    'hr-feedback': {
      title: '汇总一面面试官评估反馈',
      packId: 'pack-hr-recruit',
      user: '汇总本周高级产品经理岗位 4 位候选人的一面面试官评估表，标出共识优势与二面重点追问项。',
      html: '<p>已汇总本周 4 位高级产品经理候选人的一面记录，按岗位核心维度整理如下：</p>' +
        '<ul>' +
          '<li><strong>赵明（强烈推荐 · 92分）</strong>：B 端复杂流程拆解清晰，有 0→1 落地案例；二面建议深挖跨部门推进受阻时的取舍方法。</li>' +
          '<li><strong>林晓（推荐推进 · 86分）</strong>：数据指标体系扎实，方案文档结构清楚；二面建议核实主导项目的实际留存提升口径。</li>' +
          '<li><strong>苏晨（待定复核 · 74分）</strong>：简历提及大厂项目但一面未给出独立决策边界，建议先与用人经理确认是否进入二面。</li>' +
          '<li><strong>吴桐（暂不推进 · 65分）</strong>：偏 C 端活动运营背景，与当前企业级工作台岗位匹配度偏低。</li>' +
        '</ul>' +
        '<p class="demo-inline">所有面试推进与淘汰通知均保持「先交你确认、绝不自动外发」，需要我直接起草二面追问清单吗？</p>'
    },
    'meeting-demo': {
      title: '整理周会录音决议与待办清单',
      packId: 'pack-admin-meeting',
      user: '把今天人事行政周会的拾音工牌录音整理成纪要，区分已拍板决议与待办清单，并生成企微催办卡片草稿。',
      html: null
    },
    'admin-policy': {
      title: '解答员工差旅住宿与报销标准',
      packId: 'pack-admin-meeting',
      user: '同事下周去上海出差 3 天，请按现行《差旅与报销管理制度》核对住宿上限、交通标准和超标事前说明口径。',
      html: '<p>已核对现行有效版本<strong>《差旅与报销管理制度（2026 修订版）》</strong>，上海属于一线城市，标准如下：</p>' +
        '<ul>' +
          '<li><strong>住宿上限</strong>：一线城市 <strong>600 元/晚</strong>（含税），3 天行程建议按 2 晚核算（上限 1,200 元）。</li>' +
          '<li><strong>城际交通</strong>：高铁二等座实报实销；单程超 4 小时或机票低于二等座价格时可选经济舱。</li>' +
          '<li><strong>市内交通与餐补</strong>：按行程单实报实销市内打车费，每日补贴 80 元随报销单合并发放。</li>' +
          '<li><strong>超标审批边界</strong>：若因展会/客户驻点导致房价超标，需在出发前提交<strong>事前书面说明</strong>并经部门负责人审批，否则超出部分不予报销。</li>' +
        '</ul>' +
        '<p class="demo-inline">需要我直接为你起草一段发给同事的简洁答复，或生成一份超标住宿事前审批说明草稿吗？</p>'
    },
    'mall-demo': {
      title: '拟定订单外箱破损售后补偿回复',
      packId: 'pack-mall-service',
      user: '买家反馈收到冬季冲锋衣外箱挤压破损并询问补偿方案，请按公开售后条款和内部底线规则起草对外安抚回复。',
      html: null
    },
    'mall-faq': {
      title: '汇总本周高频售后咨询问题',
      packId: 'pack-mall-service',
      user: '汇总本周商城客服高频咨询 Top 3 问题，提炼可直接复用的标准答复口径，同时保持内部赔付底线不外泄。',
      html: '<p>已汇总本周商城客服 146 条售后咨询记录，最高频的 3 类问题与建议回复口径如下：</p>' +
        '<ul>' +
          '<li><strong>1. 外箱物流挤压破损（占比 38%）</strong>：先致歉并核实商品本体是否完好；仅外箱破损优先引导发放 20 元无门槛关怀券，严禁在对外话术中提及内部赔付上限。</li>' +
          '<li><strong>2. 冬季新品尺码退换（占比 31%）</strong>：直接引用《公开商品规格与售后库》尺码对照表，7 天无理由退换且运费险自动生效。</li>' +
          '<li><strong>3. 企业采购专票开具（占比 19%）</strong>：确认收货后 3 个工作日内推送电子专票至预留邮箱，开票抬头修改需人工复核。</li>' +
        '</ul>' +
        '<p class="demo-inline">以上 3 条口径已通过两段式保密校验（内部成本与赔付上限 0 外露），是否同步沉淀到客服标准答复库？</p>'
    },
    'product-review': {
      title: '汇总版本验收问题与跟进清单',
      packId: 'pack-personal-weekly',
      user: '整理本周版本验收会记录的 5 项遗留问题，按优先级排好责任人、回归时间点与阻塞风险。',
      html: '<p>已按优先级整理本周版本验收遗留问题与跟进排期：</p>' +
        '<ul>' +
          '<li><strong>P0 · 页面重复入口与路由串台</strong>（负责人：前端组 · 今日收口）：收拢多余历史页面并统一入口跳转，阻塞下周全员演示。</li>' +
          '<li><strong>P1 · 召唤智能体流式思考与状态同步</strong>（负责人：产品研发 · 已完成回归）：流式输出、跨 Tab 切换与待我确认同步已闭环。</li>' +
          '<li><strong>P1 · 移动端侧边栏收起与返回焦点</strong>（负责人：前端组 · 周四前回归）：窄屏切换面板后保持焦点与滚动位置。</li>' +
          '<li><strong>P2 · 业务应用卡片空态与筛选项联动</strong>（负责人：业务应用组 · 周五前回归）：无匹配结果时提供一键重置筛选。</li>' +
          '<li><strong>P2 · 周会纪要导出 Markdown 排版微调</strong>（负责人：文档组 · 下周一顺带优化）：非阻塞项。</li>' +
        '</ul>' +
        '<p class="demo-inline">你可以直接告诉我需要催办哪一项，或把这份清单同步到「待我确认」工作台。</p>'
    }
  };

  function resolveSessionPackId(sessionKey) {
    var preset = sessionKey && RECENT_SESSION_PRESETS[sessionKey];
    if (preset && preset.packId) return preset.packId;
    return 'pack-hr-recruit';
  }

  function assistantMessage(content) {
    return '<article class="message assistant-message"><div class="assistant-identity">' + D.fish(22, 'assistant') + '<span>Super Bear · 组织能力顾问</span></div><div class="assistant-content">' + content + '</div><div class="message-actions">' + iconButton('copy-outline', '复制回复', 'copy-message') + iconButton('like-outline', '采纳', 'like-message') + iconButton('dislike-outline', '纠偏反馈（记入沉淀层）', 'dislike-message') + iconButton('refresh-outline', '重新整理', 'regenerate-message') + '</div></article>';
  }
  function userMessage(content, attachments) {
    return '<article class="message user-message"><div class="user-bubble">' + E(content) + (attachments && attachments.length ? '<div class="sent-attachments">' + attachments.map(function (name) { return '<span>' + I('paperclip-outline', 12) + E(name) + '</span>'; }).join('') + '</div>' : '') + '</div></article>';
  }

  function resolveChatModeTitle() {
    var sessionKey = params.get('session');
    if (sessionKey && RECENT_SESSION_PRESETS[sessionKey]) return RECENT_SESSION_PRESETS[sessionKey].title;
    if (params.get('mode') === 'app-run') return modeNames[params.get('app')] || '业务应用协作';
    return '产品岗简历初筛协同';
  }

  function chat() {
    if (isBotRoomActive() && window.DSH_BOTS && typeof window.DSH_BOTS.renderUnifiedCanvas === 'function') {
      return window.DSH_BOTS.renderUnifiedCanvas(true);
    }
    if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderChatShell === 'function') {
      return window.DSH_SUPER_BEAR_ENTRY.renderChatShell(workspace, composer(true));
    }
    var saved = D.read(chatStorageKey(), '');
    try { turns = JSON.parse(saved) || []; } catch (invalidSavedChat) { turns = []; }
    if (!Array.isArray(turns)) turns = [];
    var sessionKey = params.get('session');
    if (!turns.length) {
      var preset = sessionKey && RECENT_SESSION_PRESETS[sessionKey];
      if (preset) {
        var presetHtml = preset.html || defaultPilotAnswer(ORG ? ORG.getPackById(preset.packId) : null);
        turns = [{ user: preset.user, html: presetHtml }];
      } else if (params.get('mode') === 'app-run') {
        var runApp = params.get('app') || 'recruitment-suite';
        var runName = modeNames[runApp] || '业务应用';
        turns = [{ user: '进入 ' + runName + ' 协作模式', html: '<p>已关联 <strong>' + E(runName) + '</strong> 的授权记忆与业务处理规则。直接告诉我本次要处理的业务资料或想调整的规则即可。</p>' }];
      } else {
        turns = [{ user: '帮我按《高级产品经理岗位说明书》整理本批候选人简历初筛意见，每条结论附上简历原文出处。', html: defaultPilotAnswer(ORG ? ORG.getPackById('pack-hr-recruit') : null) }];
      }
    }
    var modeTitle = resolveChatModeTitle();

    return '<section class="chat-page"><header class="chat-header"><div class="chat-title-row"><button class="selector" data-action="workspace-menu">' + E(workspace) + '</button><span>/</span><span class="current" id="chat-title">' + E(modeTitle) + '</span>' + iconButton('ellipsis-outline', '更多会话操作', 'session-menu') + '<button class="v3-role-pill-btn" type="button" data-action="right-toggle" style="margin-left:auto">' + I('shield-outline', 14) + '<span>透明依据与产物柜</span></button></div>' +
      '<nav class="chat-tabs" aria-label="会话视图"><button class="active" data-action="chat-view" data-view="conversation">协作对话</button><button data-action="chat-view" data-view="pack-layers">业务规则与知识配置</button><button data-action="chat-view" data-view="trajectory">执行与核验记录</button></nav></header><div class="chat-transcript" id="chat-transcript">' +
      turns.map(function (turn) { return userMessage(turn.user, turn.attachments) + assistantMessage(turn.html); }).join('') + '</div><div class="chat-composer-dock">' + composer(true) + '</div></section>';
  }

  DSH_PAGES.index = { title: '找小熊办事', render: home };
  DSH_PAGES.chat = { title: '协作会话', render: chat };

  function rightEvidenceCabinet(tab) {
    var role = ORG ? ORG.getRole() : { name: '人事专员' };
    var packId = resolveSessionPackId(params.get('session'));
    var pack = ORG ? (ORG.getPackById(packId) || ORG.getPackById('pack-hr-recruit')) : null;
    if (!pack) return '<p>暂无关联依据</p>';

    if (tab === 'outlets') {
      return '<div class="v3-drawer-section">' +
        '<h3>交付渠道与主动推送</h3>' +
        '<div class="v3-im-push-card">' +
          '<div class="v3-im-push-header"><span>' + E(pack.surfaces.imChannel) + '</span><span>主动提醒</span></div>' +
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
          '<strong>当前协作状态：稳态伴飞确认中</strong>' +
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
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn" href="knowledge.html?tab=memory">管理记忆</a><a class="btn" href="knowledge.html">两层保密与引用权限</a></div>' +
    '</div>';
  }

  function rightPanel() {
    if (isBotRoomActive() && window.DSH_BOTS && typeof window.DSH_BOTS.renderRightPanelMarkup === 'function') {
      var bm = window.DSH_BOTS.renderRightPanelMarkup();
      return '<button class="right-panel-backdrop" type="button" data-action="right-toggle" aria-label="关闭值守检查器"></button>' +
        '<aside class="right-panel is-bot-inspector is-bots-inspector" id="right-panel" aria-label="' + E((bm && bm.ariaLabel) || '值守检查器') + '" data-rendered-bot-id="' + E((bm && bm.botId) || '') + '" data-rendered-room-id="' + E((bm && bm.roomId) || '') + '">' +
          '<header class="right-header">' + ((bm && bm.headerHtml) || ('<span>值守检查器</span>' + iconButton('x', '关闭值守检查器', 'right-toggle'))) + '</header>' +
          '<nav class="right-tabs" aria-label="值守检查器视图">' + ((bm && bm.tabsHtml) || '') + '</nav>' +
          '<div class="right-content" id="right-content">' + ((bm && bm.bodyHtml) || '') + '</div>' +
          '<footer class="right-footer" id="right-footer"' + (bm && bm.footerHtml ? '' : ' hidden') + '>' + ((bm && bm.footerHtml) || '') + '</footer>' +
        '</aside>';
    }
    if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab === 'function') {
      return '<button class="right-panel-backdrop" type="button" data-action="right-toggle" aria-label="关闭右侧边栏"></button>' +
        '<aside class="right-panel" id="right-panel" aria-label="透明依据与产物柜">' +
          '<header class="right-header"><span>透明依据与产物柜</span>' + iconButton('x', '关闭右侧边栏', 'right-toggle') + '</header>' +
          '<nav class="right-tabs">' +
            '<a href="#" data-action="right-tab" data-tab="files" class="active">会话资料</a>' +
            '<a href="#" data-action="right-tab" data-tab="tasks">协同步骤</a>' +
            '<a href="#" data-action="right-tab" data-tab="memory">记忆上下文</a>' +
          '</nav>' +
          '<div class="right-content" id="right-content">' + window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab('files', workspace) + '</div>' +
          '<footer class="right-footer" id="right-footer" hidden></footer>' +
        '</aside>';
    }
    return '<button class="right-panel-backdrop" type="button" data-action="right-toggle" aria-label="关闭右侧边栏"></button><aside class="right-panel" id="right-panel" aria-label="透明依据与产物柜"><header class="right-header"><span>透明依据与产物柜</span>' + iconButton('x', '关闭右侧边栏', 'right-toggle') + '</header><nav class="right-tabs"><a href="#" data-action="right-tab" data-tab="files" class="active">调用依据</a><a href="#" data-action="right-tab" data-tab="outlets">产物与出口</a><a href="#" data-action="right-tab" data-tab="trust">伴飞与沉淀</a></nav><div class="right-content" id="right-content">' + rightEvidenceCabinet('files') + '</div><footer class="right-footer" id="right-footer" hidden></footer></aside>';
  }

  function setRightPanelOpen(open) {
    var appFrame = document.getElementById('app-frame');
    if (!appFrame) return;
    var nextOpen = Boolean(open);
    appFrame.classList.toggle('right-open', nextOpen);
    document.body.classList.toggle('right-drawer-open', nextOpen);
    document.querySelectorAll('[data-action="right-toggle"]').forEach(function (button) {
      button.setAttribute('aria-expanded', String(nextOpen));
      button.setAttribute('aria-controls', 'right-panel');
    });
    if (nextOpen) {
      if (isBotRoomActive() && window.DSH_BOTS && typeof window.DSH_BOTS.syncRightPanel === 'function') {
        window.DSH_BOTS.syncRightPanel();
      } else {
        var activeRightTab = document.querySelector('.right-tabs a.active');
        var tabKey = activeRightTab ? activeRightTab.dataset.tab : 'files';
        var rightContent = document.getElementById('right-content');
        if (rightContent) {
          if (isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab === 'function') {
            rightContent.innerHTML = window.DSH_SUPER_BEAR_ENTRY.renderRightPanelTab(tabKey, workspace);
          } else {
            rightContent.innerHTML = rightEvidenceCabinet(tabKey);
          }
        }
      }
    }
  }
  if (typeof window.matchMedia === 'function') {
    var narrowDrawerMq = window.matchMedia('(max-width: 1100px)');
    var onNarrowDrawerChange = function (ev) {
      if (ev.matches) {
        var frame = document.getElementById('app-frame');
        if (frame && frame.classList.contains('right-open')) {
          setRightPanelOpen(false);
        }
      }
    };
    if (typeof narrowDrawerMq.addEventListener === 'function') narrowDrawerMq.addEventListener('change', onNarrowDrawerChange);
    else if (typeof narrowDrawerMq.addListener === 'function') narrowDrawerMq.addListener(onNarrowDrawerChange);
  }

  function render() {
    var page = DSH_PAGES[pageKey] || DSH_PAGES.index;
    var kmTab = pageKey === 'knowledge' ? kmTabFromSearch(location.search) : '';
    if (kmTab) {
      page = DSH_PAGES[kmTab] || page;
      document.title = KM_TAB_TITLES[kmTab] + ' · mem-loop';
      document.body.dataset.page = kmTab;
      applyKmTabQuery(kmTab, location.search);
    } else if (isBotRoomActive() && window.DSH_BOTS && typeof window.DSH_BOTS.getPageTitle === 'function') {
      document.title = window.DSH_BOTS.getPageTitle() + ' · mem-loop';
    } else {
      document.title = page.title + ' · mem-loop';
    }
    var isSettings = page.settings || pageKey === 'settings';
    var content = isSettings ? home() : page.render();
    var shellStart = 'index.html';
    var shellName = 'mem-loop';
    var shellFish = D.fish(20);
    var botFrameCls = isBotRoomActive() ? ' is-bot-inspector' : '';
    document.getElementById('app').innerHTML = '<div class="app-frame' + (D.read('dsh-replica-sidebar', 'expanded') === 'collapsed' ? ' sidebar-collapsed' : '') + botFrameCls + '" id="app-frame">' + sidebar() + '<div class="mobile-backdrop" data-action="sidebar-toggle"></div><div class="main-column"><header class="mobile-header">' + iconButton('panel-left', '展开侧边栏', 'sidebar-toggle') + '<a class="brand" href="' + shellStart + '">' + shellFish + '<span>' + shellName + '</span></a>' + iconButton('new-chat-outline', '新建协作', 'new-session') + '</header><div class="main-scroll" id="main-content">' + content + '</div></div>' + rightPanel() + '</div>' + (isSettings ? page.render() : '') + '<input type="file" id="file-picker" multiple hidden>';
    var composerInput = document.getElementById('composer-input');
    if (composerInput && !composerInput.closest('[data-sb-composer]')) {
      composerInput.value = params.get('prompt') || storedDraft;
      updateComposer(composerInput);
    }
    if (pageKey === 'chat' && isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.mountChatSession === 'function') {
      window.DSH_SUPER_BEAR_ENTRY.mountChatSession();
      if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (ignoreHashReplace) {} }
    } else if (pageKey === 'chat' && params.get('sent') === '1') {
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
    if (!isBotRoomActive()) {
      var sbLiveTitle = isSuperBearSessionActive() && typeof window.DSH_SUPER_BEAR_ENTRY.getSessionTitle === 'function' ? window.DSH_SUPER_BEAR_ENTRY.getSessionTitle() : '';
      var savedSessionTitle = D.read('dsh-replica-chat-title:' + chatStorageKey(), '');
      var sessionTitle = sbLiveTitle || savedSessionTitle || resolveChatModeTitle();
      var chatTitle = document.getElementById('chat-title');
      if (chatTitle) chatTitle.textContent = sessionTitle;
      var sidebarTitle = document.getElementById('sidebar-chat-title');
      if (sidebarTitle && sbLiveTitle) sidebarTitle.textContent = sbLiveTitle;
    }
    if (window.DSH_SETTINGS && typeof window.DSH_SETTINGS.bind === 'function') window.DSH_SETTINGS.bind();
    if (window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.bind === 'function') window.DSH_SUPER_BEAR_ENTRY.bind();
    if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
    if (window.DSH_APPLICATION_CENTER && typeof window.DSH_APPLICATION_CENTER.bind === 'function') window.DSH_APPLICATION_CENTER.bind();
    if (window.DSH_APPLICATION_RUN && typeof window.DSH_APPLICATION_RUN.bind === 'function') window.DSH_APPLICATION_RUN.bind();
    if (window.DSH_CONNECTORS && typeof window.DSH_CONNECTORS.bind === 'function') window.DSH_CONNECTORS.bind();
    if (window.DSH_BOTS && typeof window.DSH_BOTS.bind === 'function') window.DSH_BOTS.bind();
    if (D.guide && typeof D.guide.resume === 'function') D.guide.resume();
  }

  window.DSH_APP = { rerenderShell: render, setRightPanelOpen: setRightPanelOpen, isBotRoomActive: isBotRoomActive };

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
  function closeDialog(returnFocus) {
    var overlay = document.querySelector('.generic-shade'); if (overlay) overlay.remove();
    if (returnFocus !== false && dialogTrigger && dialogTrigger.isConnected) dialogTrigger.focus();
    dialogTrigger = null;
  }
  function updateComposer(input) {
    var button = input.form && input.form.querySelector('.send-button');
    if (button) button.disabled = !input.value.trim() || isReplying;
    input.style.height = 'auto'; input.style.height = Math.min(210, Math.max(pageKey === 'chat' ? 36 : 56, input.scrollHeight)) + 'px';
  }
  function chatStorageKey() {
    var session = params.get('session');
    if (params.get('mode') === 'app-run') return 'dsh-replica-chat-app-run-' + (params.get('app') || 'new');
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

  document.addEventListener('click', function (event) {
    if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      var kmLink = event.target.closest && event.target.closest('a[href]');
      if (kmLink && KM_TABS.indexOf(document.body.dataset.page) >= 0) {
        var rawHref = kmLink.getAttribute('href') || '';
        var baseFile = rawHref.split('?')[0].split('#')[0];
        if (baseFile === 'knowledge.html') {
          var queryPart = rawHref.split('#')[0].split('?')[1] || '';
          var nextTab = kmTabFromSearch(queryPart);
          if (switchKmTab(nextTab, queryPart, true)) {
            event.preventDefault();
            return;
          }
        }
      }
    }
    if (currentPopup && !currentPopup.contains(event.target) && (!popupTrigger || !popupTrigger.contains(event.target))) closePopup(false);
    if (event.target.classList.contains('generic-shade') && !event.target.classList.contains('v3-pack-modal-shade')) closeDialog();
    var newSession = event.target.closest('[data-new-session]');
    if (newSession) D.save(draftStorageKey(), '');
    var botSidebarLink = event.target.closest('[data-sidebar-bot-link="1"]');
    if (botSidebarLink && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      if (pageKey === 'chat' && isBotRoomActive() && window.DSH_BOTS && typeof window.DSH_BOTS.openRoom === 'function') {
        event.preventDefault();
        var mobileFrame = document.getElementById('app-frame');
        if (mobileFrame) mobileFrame.classList.remove('mobile-open');
        window.DSH_BOTS.openRoom(botSidebarLink.dataset.roomId || '', botSidebarLink.dataset.botId || '', {
          openInspector: Boolean(botSidebarLink.dataset.botId && innerWidth > 1100)
        });
        return;
      }
    }
    var el = event.target.closest('[data-action]');
    if (!el || el.closest('.dsh-settings')) return;
    var action = el.dataset.action;
    if (action.indexOf('secondary-') === 0) return;
    event.preventDefault();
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
    } else if (action === 'account-menu') {
      showMenu(el,
        menuLink('通用设置与外观', 'settings', 'settings.html', '⌘ ,') +
        menuLink('本地记忆配置', 'personalization-outline', 'settings.html?tab=local-memory') +
        menuLink('模型网关', 'data-outline', 'settings.html?tab=models') +
        menuLink('记忆引擎诊断（管理员）', 'activity', 'settings.html?tab=memory-ops') +
        menuItem('切换浅色 / 深色外观', 'sun', 'toggle-theme')
      );
    } else if (action === 'sidebar-bots-fold') {
      var bList = document.getElementById('sidebar-bots-list');
      if (bList) {
        var nextHidden = !bList.hidden;
        bList.hidden = nextHidden;
        el.setAttribute('aria-expanded', String(!nextHidden));
        D.save('dsh-replica.v4.sidebar-bots-folded', String(nextHidden));
        var ico = el.querySelector('svg');
        if (ico) ico.outerHTML = I(nextHidden ? 'chevron-right-outline' : 'chevron-down-outline', 12);
      }
    } else if (action === 'sidebar-folder-fold') {
      var folderKey = el.dataset.folder || '';
      if (folderKey) {
        var fMap = readSidebarFoldedFolders();
        fMap[folderKey] = !fMap[folderKey];
        saveSidebarFoldedFolders(fMap);
        D.refreshSidebarBots();
      }
    } else if (action === 'sidebar-new-bot') {
      if (window.DSH_BOTS && typeof window.DSH_BOTS.openNewBotModal === 'function') {
        window.DSH_BOTS.openNewBotModal();
      } else {
        location.href = 'chat.html?newBot=1';
      }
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
      showMenu(el, menuItem('上传业务文档 / 表格 / 录音', 'paperclip-outline', 'choose-file') + menuLink('核对企业资料库', 'browse-outline', 'knowledge.html') + menuLink('引用企业记忆', 'personalization-outline', 'knowledge.html?tab=memory'));
    } else if (action === 'choose-file') {
      closePopup(true); document.getElementById('file-picker').click();
    } else if (action === 'attachment-remove') {
      pendingAttachments.splice(Number(el.dataset.index), 1); renderAttachments();
    } else if (action === 'right-toggle') {
      var appFrame = document.getElementById('app-frame');
      if (appFrame) setRightPanelOpen(!appFrame.classList.contains('right-open'));
    } else if (action === 'right-tab') {
      if (isBotRoomActive()) return;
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
        var targetPack = ORG.getPackById(resolveSessionPackId(params.get('session'))) || ORG.getPackById('pack-hr-recruit');
        transcriptEl.innerHTML = '<div style="padding:18px">' + ORG.renderFourLayerPackHtml(targetPack) + '</div>';
      } else {
        transcriptEl.innerHTML = '<div style="padding:18px" class="v3-drawer-section"><h3>执行核验与沉淀审计日志</h3>' + (ORG ? ORG.getSediments().map(function (s) { return '<div class="v3-evidence-card"><strong>' + E(s.layer) + ' · ' + E(s.tag) + '</strong><small>' + E(s.title) + '（' + E(s.time) + '）</small></div>'; }).join('') : '') + '</div>';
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
      toast('已按最新授权记忆与业务规则刷新当前结论');
    } else if (action === 'message-more' || action === 'session-menu') {
      showMenu(el, menuItem('重命名协作', 'edit', 'rename-chat') + menuItem('导出协作纪要', 'download', 'export-chat') + menuLink('升级为常驻值守智能体', 'cordis-plugin-outline', 'agents.html?tab=agents') + menuLink('打开业务应用中心', 'apps-add-outline', 'application-center.html'));
    } else if (action === 'rename-chat') {
      var currentChatTitle = (document.getElementById('chat-title') && document.getElementById('chat-title').textContent) || resolveChatModeTitle();
      showDialog('重命名协作', '<label>名称<input class="field" name="title" value="' + E(currentChatTitle) + '" required maxlength="120"></label>', 'rename-chat', '保存');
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
      if (pageKey === 'chat' && window.DSH_SUPER_BEAR_ENTRY && typeof window.DSH_SUPER_BEAR_ENTRY.promoteChatToSession === 'function') {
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
    } else if (form.hasAttribute('data-dialog-form')) {
      event.preventDefault(); var action = form.dataset.dialogForm; var data = new FormData(form);
      if (action === 'workspace-create') { workspace = String(data.get('workspace')).trim(); if (!workspace) return; if (workspaces.indexOf(workspace) < 0) workspaces.push(workspace); D.save('dsh-replica-workspaces', JSON.stringify(workspaces)); D.save('dsh-replica-workspace', workspace); closeDialog(); updateWorkspace(); toast('业务空间已创建'); }
      else if (action === 'rename-chat') { var title = String(data.get('title')).trim(); if (!title) return; D.save('dsh-replica-chat-title:' + chatStorageKey(), title); var titleNode = document.getElementById('chat-title'); if (titleNode) titleNode.textContent = title; if (!params.has('session')) { var sbNode = document.getElementById('sidebar-chat-title'); if (sbNode) sbNode.textContent = title; } closeDialog(); }
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.target.closest('.dsh-settings')) return;
    if (event.key === 'Escape') {
      closePopup(true);
      closeDialog();
      if (document.querySelector('[data-bots-modal], [data-bots-popover]')) return;
      var frame = document.getElementById('app-frame');
      if (frame) {
        var wasRightOpen = frame.classList.contains('right-open');
        frame.classList.remove('mobile-open', 'right-open');
        document.body.classList.remove('right-drawer-open');
        document.querySelectorAll('[data-action="right-toggle"]').forEach(function (button) { button.setAttribute('aria-expanded', 'false'); });
        if (wasRightOpen) {
          var rightTrigger = document.querySelector('.main-column [data-action="right-toggle"]');
          if (rightTrigger) rightTrigger.focus();
        }
      }
    }
    if (currentPopup && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) { event.preventDefault(); var entries = Array.from(currentPopup.querySelectorAll('[role="menuitem"]')); var index = entries.indexOf(document.activeElement); entries[(index + (event.key === 'ArrowDown' ? 1 : entries.length - 1)) % entries.length].focus(); }
    if (event.target.id === 'composer-input' && !event.target.closest('[data-sb-composer]') && event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); if (event.target.value.trim() && !isReplying) event.target.form.requestSubmit(); }
    if ((event.metaKey || event.ctrlKey) && event.key === ',') { event.preventDefault(); location.href = 'settings.html'; }
    if ((event.metaKey || event.ctrlKey) && event.key === '/') { event.preventDefault(); location.href = 'settings.html?overlay=shortcuts'; }
  });
  window.addEventListener('resize', function () { closePopup(false); });
  /* ==========================================================================
   * 跨页真实页面分步聚光灯引导引擎 (window.DSH.guide)
   * 信息收集完成后触发，覆盖 5 步真实界面（仅跨 2 次页面跳转：首页 → 资料与记忆 → 智能体）
   * ========================================================================== */
  (function initLivePageGuide() {
    var SESSION_KEY = 'ml-v4:guide-state';
    var PROFILE_KEY = 'dsh-replica.apple-onboarding.v1';
    var TTL_MS = 30 * 60 * 1000;
    var memGuideState = null;

    var runtime = {
      active: false,
      stepIndex: 0,
      entered: 'survey',
      sessionId: '',
      layerEl: null,
      ringEl: null,
      backdropEl: null,
      cardEl: null,
      targetEl: null,
      rafId: 0,
      mountRafId: 0,
      placeRafId: 0,
      pollTimer: 0,
      watchdogTimer: 0,
      drawerTimer: 0,
      scrollSettleTimer: 0,
      resizeObs: null,
      previousFocus: null,
      openedMobileDrawer: false,
      listenersAttached: false,
      mountSeq: 0
    };

    function createSessionId() {
      return 'g-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    }

    function readSession() {
      var raw;
      try {
        raw = window.sessionStorage.getItem(SESSION_KEY);
      } catch (e) {
        return memGuideState;
      }
      if (!raw) {
        memGuideState = null;
        return null;
      }
      try {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      } catch (parseErr) {
        /* fall through to purge corrupted entry */
      }
      writeSession(null);
      return null;
    }

    function writeSession(data) {
      memGuideState = data;
      try {
        if (data) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
        else window.sessionStorage.removeItem(SESSION_KEY);
      } catch (e) { /* ignore storage restrictions */ }
    }

    function sanitizeEntered(val, fallback) {
      if (val === 'survey' || val === 'menu' || val === 'url') return val;
      return fallback || 'url';
    }

    function buildTourUrl(stepObj, idx, entered) {
      var base = stepObj.url + '?onboarding=tour&step=' + (idx + 1);
      if (entered === 'survey' || entered === 'menu') {
        base += '&src=' + encodeURIComponent(entered);
      }
      return base;
    }

    function readHistoryGuideSessionId() {
      try {
        var st = window.history.state;
        return (st && typeof st === 'object' && typeof st.dshGuideSessionId === 'string') ? st.dshGuideSessionId : '';
      } catch (e) {
        return '';
      }
    }

    function updateHistoryGuideState(sessionId, stripUrl) {
      try {
        var prev = window.history.state;
        var nextState = (prev && typeof prev === 'object') ? Object.assign({}, prev) : {};
        var changed = false;
        if (sessionId) {
          if (nextState.dshGuideSessionId !== sessionId) {
            nextState.dshGuideSessionId = sessionId;
            changed = true;
          }
        } else if ('dshGuideSessionId' in nextState) {
          delete nextState.dshGuideSessionId;
          changed = true;
        }
        var u = new URL(window.location.href);
        if (stripUrl && u.searchParams.get('onboarding') === 'tour') {
          u.searchParams.delete('onboarding');
          u.searchParams.delete('step');
          u.searchParams.delete('src');
          changed = true;
        }
        if (changed) {
          window.history.replaceState(nextState, '', u.pathname + u.search + u.hash);
        }
      } catch (e) { /* ignore */ }
    }

    function readValidSession(clearIfInvalid) {
      var saved = readSession();
      if (!saved || typeof saved !== 'object') return null;
      var validV = saved.v === 1;
      var validTime = typeof saved.startedAt === 'number' && Number.isFinite(saved.startedAt);
      var age = validTime ? (Date.now() - saved.startedAt) : -1;
      var notExpired = validTime && age >= 0 && age <= TTL_MS;
      var validStep = typeof saved.step === 'number' && Number.isInteger(saved.step) && saved.step >= 0 && saved.step < GUIDE_STEPS.length;
      var validPage = validStep && typeof saved.page === 'string' && GUIDE_STEPS[saved.step].page === saved.page;
      if (!validV || !notExpired || !validStep || !validPage) {
        if (clearIfInvalid) writeSession(null);
        return null;
      }
      return saved;
    }

    function hasExplicitNonTourIntent(liveParams, validSaved) {
      var mode = liveParams.get('onboarding');
      if (mode === 'survey') return true;
      if (document.getElementById('sb-apple-guide-backdrop')) return true;
      var hasTaskParam = Boolean(liveParams.get('agent') || liveParams.get('summon') || liveParams.get('prompt'));
      if (hasTaskParam) {
        var histSid = readHistoryGuideSessionId();
        if (validSaved && validSaved.sessionId && histSid && histSid === validSaved.sessionId) {
          return false;
        }
        return true;
      }
      return false;
    }

    function isReducedMotion() {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function markGuideDoneInProfile() {
      try {
        var prof = readOnboardingProfile();
        if (prof && prof.completed) {
          prof.guideDone = true;
          prof.guideCompletedAt = new Date().toISOString();
          D.save(PROFILE_KEY, JSON.stringify(prof));
        }
      } catch (e) { /* ignore */ }
    }

    function stripTourUrlParams() {
      updateHistoryGuideState(runtime.sessionId, true);
    }

    var GUIDE_STEPS = [
      {
        id: 'home-composer',
        page: 'index',
        url: 'index.html',
        selectors: ['#sb-composer', '#sb-quick-box-wrap', '.sb-capability-tabs', '#sb-entry-page'],
        buildCopy: function (prof) {
          var roleId = prof && prof.roleId ? prof.roleId : '';
          var jtbdId = prof && prof.jtbdId ? prof.jtbdId : '';
          var roleBody = {
            hr: '已为你切到「人事与招聘」工作台。直接在这里说“初筛这批产品经理简历并附原文出处”，或点下方「添加资料 / 召唤智能体」即可开始。',
            admin: '已为你切到「行政与综合运营」工作台。把会议记录粘贴进来即可拆出决议与待办，也可点击下方「添加资料 / 召唤智能体」精准指派。',
            mall: '已为你切到「电商与客户服务」工作台。直接输入买家问题或拖入商品规格表，系统会自动引用公开说明并严守内部赔付底线。',
            product: '已为你切到「产品与业务管理」工作台。说出周会复盘或台账需求，系统会自动调度对应智能体帮你推进。'
          };
          var jtbdTip = {
            'summon-mentor': '刚才已为你预选 @智能体构建师，引导结束后即可直接开始对话搭建。',
            'summon-architect': '刚才已为你预选 @应用工匠，引导结束后就能预览定制业务台账。',
            'summon-curator': '刚才已为你预选 @知识馆长，引导结束后即可创建分级资料库。',
            'super-master': '输入 @ 可随时唤出全部专属与官方智能体清单。'
          };
          return {
            badge: '首页统一入口',
            title: '一句话交办任务，或直接 @ 召唤智能体',
            body: roleBody[roleId] || '在这里用自然语言描述目标，点击下方「添加资料」附上文件，或点「召唤智能体」指定专属帮手处理。',
            tip: jtbdTip[jtbdId] || '点击下方「添加资料」还可直接勾选个人记忆与岗位制度作为引用依据。'
          };
        }
      },
      {
        id: 'sidebar-nav',
        page: 'index',
        url: 'index.html',
        openMobileDrawer: true,
        selectors: ['.sidebar .panel-list', '.sidebar', '.mobile-header [data-action="sidebar-toggle"]'],
        buildCopy: function (prof) {
          var roleId = prof && prof.roleId ? prof.roleId : '';
          var nextHint = roleId === 'mall'
            ? '下一步先带你去「资料与记忆」，看看公开参数与内部底线是怎么分开保护的。'
            : '下一步我们直接进入「资料与记忆」真实页面，看看刚保存的偏好与资料分层。';
          return {
            badge: '全局工作区导航',
            title: '四个核心工作区，随时一键切换',
            body: '「待我确认」集中拍板与审批，「智能体」管理全部专属与官方智能体，「业务应用」打开结构化台账，「资料与记忆」管好知识权限与个人习惯。',
            tip: nextHint
          };
        }
      },
      {
        id: 'knowledge-vault',
        page: 'knowledge',
        url: 'knowledge.html',
        selectors: ['.km-bento-overview-grid', '.km-lib-bento-grid', '.km-hub-tabs', '#main-content'],
        buildCopy: function (prof) {
          var ctxId = prof && prof.contextId ? prof.contextId : '';
          var ctxBody = {
            'scale-500': '你选择了「含内部底价与保密资料」。每座资料库都严格区分「公开可引用」与「仅内部参考、严禁外传」，对外答复自动巡检防泄密。',
            'personal-pro': '你选择了「个人独立办公为主」。这里保存的个人资料与工作习惯默认仅自己可见，未经本人授权不会共享给团队。',
            'scale-50': '你选择了「小团队快速协同」。会议纪要、项目资料与团队约定集中归档，每条引用都可一键溯源原文。'
          };
          return {
            badge: '资料与记忆',
            title: '资料按权限分级，个人习惯自动记牢',
            body: ctxBody[ctxId] || '这里统一管理企业共享、部门与个人资料库，清晰区分公开可引用条款与内部参考资料，回答自动附原文出处。',
            tip: '你刚设置的协作偏好已自动写入顶部「个人记忆」，随时可查看、编辑、暂停或撤回。'
          };
        }
      },
      {
        id: 'agents-roster',
        page: 'agents',
        url: 'agents.html',
        preStep: function () {
          var agentsTabBtn = document.querySelector('[data-wb-action="agent-tab"][data-id="agents"]');
          if (agentsTabBtn && !agentsTabBtn.classList.contains('active')) {
            agentsTabBtn.click();
          }
        },
        selectors: ['.ec-owned-cards', '.wb-page-tabs', '#main-content'],
        buildCopy: function (prof) {
          var roleLabel = prof && prof.roleLabel ? prof.roleLabel : '当前工作台';
          return {
            badge: '智能体中心',
            title: '你的专属智能体，已配齐知识与边界',
            body: '已按「' + roleLabel + '」为你筛出常用智能体。点击任意卡片即可查看挂载的知识库、工具连接器与安全边界，随时配置或直接运行。',
            tip: '点「下一步」带你去「待我确认」里的进化日报，看看智能体如何根据你的反馈持续升级。'
          };
        }
      },
      {
        id: 'evolution-report',
        page: 'workbench',
        url: 'workbench.html',
        selectors: ['.wbd-evo-list', '.wbd-review-panel', '.wb-page-tabs', '#main-content'],
        buildCopy: function (prof) {
          var roleId = prof && prof.roleId ? prof.roleId : '';
          var roleTip = roleId === 'hr'
            ? '例如你在简历初筛中补充的评分要求，经 20 条历史简历回放验证后，会在这里等你批准升级。'
            : '日常待拍板事项与团队省时总览，也可随时在左侧「待我确认」中一并查看。';
          return {
            badge: '进化日报与人工确认',
            title: '每次修改沉淀为提案，由你确认才升级',
            body: '你在审核草稿时补充的每一条纠偏，都会结合授权记忆整理成进化提案；先经历史样本回放验证稳妥，再由你在这里亲自批准升级或一键回滚。',
            tip: roleTip
          };
        }
      }
    ];

    function clearTimers() {
      if (runtime.rafId) { cancelAnimationFrame(runtime.rafId); runtime.rafId = 0; }
      if (runtime.mountRafId) { cancelAnimationFrame(runtime.mountRafId); runtime.mountRafId = 0; }
      if (runtime.placeRafId) { cancelAnimationFrame(runtime.placeRafId); runtime.placeRafId = 0; }
      if (runtime.pollTimer) { clearTimeout(runtime.pollTimer); runtime.pollTimer = 0; }
      if (runtime.watchdogTimer) { clearTimeout(runtime.watchdogTimer); runtime.watchdogTimer = 0; }
      if (runtime.drawerTimer) { clearTimeout(runtime.drawerTimer); runtime.drawerTimer = 0; }
      if (runtime.scrollSettleTimer) { clearTimeout(runtime.scrollSettleTimer); runtime.scrollSettleTimer = 0; }
    }

    function restoreMobileDrawerIfNeeded() {
      if (!runtime.openedMobileDrawer) return;
      runtime.openedMobileDrawer = false;
      var frame = document.getElementById('app-frame');
      if (frame) frame.classList.remove('mobile-open');
    }

    function disconnectObserver() {
      if (runtime.resizeObs) {
        try { runtime.resizeObs.disconnect(); } catch (e) { /* ignore */ }
        runtime.resizeObs = null;
      }
    }

    function isVisibleElement(el) {
      if (!el || !el.isConnected || el.hidden) return false;
      var style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return false;
      var rect = el.getBoundingClientRect();
      return rect.width > 4 && rect.height > 4 && rect.right > 0 && rect.left < window.innerWidth;
    }

    function resolveTarget(step) {
      var list = Array.isArray(step.selectors) ? step.selectors : [];
      for (var i = 0; i < list.length; i++) {
        var el = document.querySelector(list[i]);
        if (isVisibleElement(el)) return el;
      }
      return null;
    }

    function clampRect(rect, vw, vh) {
      var pad = 8;
      var isMobile = vw <= 767;
      var top = Math.max(8, rect.top - pad);
      var left = Math.max(8, rect.left - pad);
      var right = Math.min(vw - 8, rect.right + pad);
      var bottom = Math.min(vh - 8, rect.bottom + pad);
      var width = Math.max(24, right - left);
      var height = Math.max(24, bottom - top);
      var maxSpotlightH = isMobile
        ? Math.max(150, Math.min(Math.round(vh * 0.44), vh - 330))
        : Math.max(180, Math.round(vh * 0.46));
      if (height > maxSpotlightH) {
        height = maxSpotlightH;
        bottom = Math.min(vh - 8, top + height);
      }
      return { top: top, left: left, right: left + width, bottom: bottom, width: width, height: height };
    }

    function intersects(a, b) {
      return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
    }

    function positionCardAndRing(targetEl, fallbackCentered) {
      if (!runtime.layerEl || !runtime.cardEl || !runtime.ringEl || !runtime.backdropEl) return;
      var vw = window.innerWidth;
      var vh = window.innerHeight;
      var isMobile = vw <= 767;
      var card = runtime.cardEl;
      var ring = runtime.ringEl;
      var backdrop = runtime.backdropEl;

      if (!targetEl || fallbackCentered) {
        ring.hidden = true;
        backdrop.hidden = false;
        card.classList.toggle('is-mobile-sheet', isMobile);
        card.classList.toggle('is-centered', !isMobile);
        if (!isMobile) {
          card.style.left = '';
          card.style.top = '';
          card.style.right = '';
          card.style.bottom = '';
        }
        card.style.visibility = 'visible';
        return;
      }

      var rawRect = targetEl.getBoundingClientRect();
      var tooHuge = rawRect.width > vw * 0.94 && rawRect.height > vh * 0.72;
      if (tooHuge && !isMobile) {
        ring.hidden = true;
        backdrop.hidden = false;
        card.classList.remove('is-mobile-sheet');
        card.classList.add('is-centered');
        card.style.left = '';
        card.style.top = '';
        card.style.right = '';
        card.style.bottom = '';
        card.style.visibility = 'visible';
        return;
      }

      var box = clampRect(rawRect, vw, vh);
      var computedRadius = parseFloat(window.getComputedStyle(targetEl).borderRadius) || 12;
      var clampedRadius = Math.max(8, Math.min(20, computedRadius + 2));

      backdrop.hidden = true;
      ring.hidden = false;
      ring.style.top = Math.round(box.top) + 'px';
      ring.style.left = Math.round(box.left) + 'px';
      ring.style.width = Math.round(box.width) + 'px';
      ring.style.height = Math.round(box.height) + 'px';
      ring.style.borderRadius = clampedRadius + 'px';

      card.classList.remove('is-centered');
      if (isMobile) {
        card.classList.add('is-mobile-sheet');
        card.style.left = '';
        card.style.top = '';
        card.style.right = '';
        card.style.bottom = '';
        card.style.visibility = 'visible';
        return;
      }

      card.classList.remove('is-mobile-sheet');
      var cardRect = card.getBoundingClientRect();
      var cw = cardRect.width || 376;
      var ch = cardRect.height || 210;
      var margin = 14;
      var gap = 14;

      var candidates = box.right < vw * 0.36
        ? [
            { left: box.right + gap, top: box.top },
            { left: box.right + gap, top: box.top + (box.height - ch) / 2 },
            { left: box.left, top: box.bottom + gap },
            { left: box.left + (box.width - cw) / 2, top: box.bottom + gap },
            { left: box.right - cw, top: box.bottom + gap },
            { left: box.left, top: box.top - ch - gap }
          ]
        : [
            { left: box.left, top: box.bottom + gap },
            { left: box.left + (box.width - cw) / 2, top: box.bottom + gap },
            { left: box.right - cw, top: box.bottom + gap },
            { left: box.left, top: box.top - ch - gap },
            { left: box.left + (box.width - cw) / 2, top: box.top - ch - gap },
            { left: box.right - cw, top: box.top - ch - gap },
            { left: box.right + gap, top: box.top },
            { left: box.right + gap, top: box.top + (box.height - ch) / 2 },
            { left: box.left - cw - gap, top: box.top },
            { left: box.left - cw - gap, top: box.top + (box.height - ch) / 2 }
          ];

      var chosen = null;
      for (var i = 0; i < candidates.length; i++) {
        var c = candidates[i];
        var clampedL = Math.max(margin, Math.min(vw - cw - margin, c.left));
        var clampedT = Math.max(margin, Math.min(vh - ch - margin, c.top));
        var placed = { left: clampedL, top: clampedT, right: clampedL + cw, bottom: clampedT + ch };
        if (!intersects(placed, box)) {
          chosen = placed;
          break;
        }
      }

      if (!chosen) {
        var fallL = Math.max(margin, Math.min(vw - cw - margin, (vw - cw) / 2));
        var fallT = Math.max(margin, vh - ch - 20);
        chosen = { left: fallL, top: fallT };
      }

      card.style.left = Math.round(chosen.left) + 'px';
      card.style.top = Math.round(chosen.top) + 'px';
      card.style.right = 'auto';
      card.style.bottom = 'auto';
      card.style.visibility = 'visible';
    }

    function syncPositionNow(forceResolve) {
      if (!runtime.active || !runtime.layerEl) return;
      var step = GUIDE_STEPS[runtime.stepIndex];
      if (!step) return;
      if (step.openMobileDrawer) {
        var frame = document.getElementById('app-frame');
        var isMob = window.innerWidth <= 767;
        if (isMob) {
          if (frame && !frame.classList.contains('mobile-open')) {
            frame.classList.add('mobile-open');
            runtime.openedMobileDrawer = true;
            if (runtime.drawerTimer) clearTimeout(runtime.drawerTimer);
            var activeSeq = runtime.mountSeq;
            runtime.drawerTimer = window.setTimeout(function () {
              runtime.drawerTimer = 0;
              if (!runtime.active || runtime.mountSeq !== activeSeq) return;
              syncPositionNow(true);
            }, 250);
          }
        } else if (runtime.openedMobileDrawer) {
          restoreMobileDrawerIfNeeded();
          forceResolve = true;
        }
      }
      if (forceResolve || !runtime.targetEl || !isVisibleElement(runtime.targetEl)) {
        var nextTarget = resolveTarget(step);
        if (nextTarget !== runtime.targetEl) {
          runtime.targetEl = nextTarget;
          observeTarget(nextTarget);
        }
      }
      positionCardAndRing(runtime.targetEl, !runtime.targetEl);
    }

    function scheduleSync() {
      if (!runtime.active || runtime.rafId) return;
      runtime.rafId = requestAnimationFrame(function () {
        runtime.rafId = 0;
        syncPositionNow();
      });
    }

    function handleGuideKeydown(event) {
      if (!runtime.active || !runtime.cardEl) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        stop({ keepPage: true });
        return;
      }
      var tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
      var inField = tag === 'input' || tag === 'textarea' || tag === 'select';
      if (event.key === 'ArrowRight' && !inField) {
        event.preventDefault();
        event.stopPropagation();
        next();
        return;
      }
      if (event.key === 'ArrowLeft' && !inField) {
        event.preventDefault();
        event.stopPropagation();
        prev();
        return;
      }
      if (event.key === 'Tab') {
        var focusables = Array.from(runtime.cardEl.querySelectorAll('button:not([disabled]), a[href]'));
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (!runtime.cardEl.contains(document.activeElement) || document.activeElement === runtime.cardEl) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handleGuideClick(event) {
      if (!runtime.active || !runtime.layerEl) return;
      var actBtn = event.target.closest('[data-ds-guide-action]');
      if (!actBtn) return;
      event.preventDefault();
      event.stopPropagation();
      var act = actBtn.dataset.dsGuideAction;
      if (act === 'next') next();
      else if (act === 'prev') prev();
      else if (act === 'finish') finish();
      else if (act === 'close') stop({ keepPage: true });
      else if (act === 'jump') {
        var idx = Number(actBtn.dataset.step);
        if (Number.isInteger(idx) && idx >= 0 && idx < GUIDE_STEPS.length) goToStep(idx);
      }
    }

    function attachGlobalListeners() {
      if (runtime.listenersAttached) return;
      runtime.listenersAttached = true;
      document.addEventListener('keydown', handleGuideKeydown, true);
      document.addEventListener('scroll', scheduleSync, true);
      window.addEventListener('resize', scheduleSync);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', scheduleSync);
    }

    function detachGlobalListeners() {
      if (!runtime.listenersAttached) return;
      runtime.listenersAttached = false;
      document.removeEventListener('keydown', handleGuideKeydown, true);
      document.removeEventListener('scroll', scheduleSync, true);
      window.removeEventListener('resize', scheduleSync);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', scheduleSync);
    }

    function ensureLayer() {
      if (runtime.layerEl && runtime.layerEl.isConnected) return;
      var old = document.getElementById('ds-guide-layer');
      if (old) old.remove();

      var layer = document.createElement('div');
      layer.id = 'ds-guide-layer';
      layer.className = 'ds-guide-layer';
      layer.innerHTML =
        '<div class="ds-guide-backdrop" hidden></div>' +
        '<div class="ds-guide-ring" aria-hidden="true" hidden></div>' +
        '<section class="ds-guide-card" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="ds-guide-title" aria-describedby="ds-guide-desc"></section>';
      layer.addEventListener('click', handleGuideClick);
      document.body.appendChild(layer);

      runtime.layerEl = layer;
      runtime.backdropEl = layer.querySelector('.ds-guide-backdrop');
      runtime.ringEl = layer.querySelector('.ds-guide-ring');
      runtime.cardEl = layer.querySelector('.ds-guide-card');
    }

    function renderCardContent(step, idx) {
      if (!runtime.cardEl) return;
      var prof = readOnboardingProfile();
      var copy = step.buildCopy(prof);
      var total = GUIDE_STEPS.length;
      var isFirst = idx === 0;
      var isLast = idx === total - 1;
      var dotsHtml = GUIDE_STEPS.map(function (_, i) {
        return '<button type="button" class="ds-guide-dot' + (i === idx ? ' is-active' : i < idx ? ' is-done' : '') + '" data-ds-guide-action="jump" data-step="' + i + '" aria-label="前往第 ' + (i + 1) + ' 步" aria-current="' + (i === idx ? 'step' : 'false') + '"></button>';
      }).join('');

      runtime.cardEl.style.visibility = 'hidden';
      runtime.cardEl.innerHTML =
        '<div class="ds-guide-card-head">' +
          '<span class="ds-guide-step-badge">' +
            '<span class="ds-guide-step-num">' + (idx + 1) + ' / ' + total + '</span>' +
            '<span>' + E(copy.badge) + '</span>' +
          '</span>' +
          '<button type="button" class="ds-guide-close" data-ds-guide-action="close" aria-label="退出页面引导" title="退出引导">' + I('close-outline', 14) + '</button>' +
        '</div>' +
        '<h3 class="ds-guide-title" id="ds-guide-title" aria-live="polite">' + E(copy.title) + '</h3>' +
        '<p class="ds-guide-desc" id="ds-guide-desc">' + E(copy.body) + '</p>' +
        (copy.tip ? '<p class="ds-guide-tip">' + I('sparkle', 13) + '<span>' + E(copy.tip) + '</span></p>' : '') +
        '<footer class="ds-guide-foot">' +
          '<div class="ds-guide-dots" role="group" aria-label="引导进度">' + dotsHtml + '</div>' +
          '<div class="ds-guide-actions">' +
            (isFirst
              ? '<button type="button" class="ds-guide-btn ds-guide-btn-ghost" data-ds-guide-action="close">跳过引导</button>'
              : '<button type="button" class="ds-guide-btn ds-guide-btn-ghost" data-ds-guide-action="prev">上一步</button>') +
            (isLast
              ? '<button type="button" class="ds-guide-btn ds-guide-btn-primary" data-ds-guide-action="finish">完成引导，回到首页</button>'
              : '<button type="button" class="ds-guide-btn ds-guide-btn-primary" data-ds-guide-action="next">下一步 →</button>') +
          '</div>' +
        '</footer>';
    }

    function observeTarget(targetEl) {
      disconnectObserver();
      if (typeof window.ResizeObserver !== 'function') return;
      runtime.resizeObs = new window.ResizeObserver(function () { scheduleSync(); });
      if (targetEl) runtime.resizeObs.observe(targetEl);
      var scroller = document.getElementById('main-content');
      if (scroller) runtime.resizeObs.observe(scroller);
    }

    function focusPrimaryButton() {
      if (!runtime.cardEl) return;
      if (typeof runtime.cardEl.focus === 'function') {
        runtime.cardEl.focus({ preventScroll: true });
      }
    }

    function mountStepOnCurrentPage(idx, instantScroll) {
      var step = GUIDE_STEPS[idx];
      if (!step) return;
      var seq = ++runtime.mountSeq;
      clearTimers();
      disconnectObserver();
      if (!step.openMobileDrawer) restoreMobileDrawerIfNeeded();

      runtime.active = true;
      runtime.stepIndex = idx;
      if (!runtime.sessionId) runtime.sessionId = createSessionId();
      writeSession({
        v: 1,
        sessionId: runtime.sessionId,
        step: idx,
        page: step.page,
        startedAt: Date.now(),
        entered: runtime.entered
      });
      updateHistoryGuideState(runtime.sessionId, false);

      ensureLayer();
      attachGlobalListeners();
      renderCardContent(step, idx);

      if (typeof step.preStep === 'function') {
        try { step.preStep(); } catch (e) { /* ignore */ }
      }

      var needDrawerDelay = Boolean(step.openMobileDrawer && window.innerWidth <= 767);
      if (needDrawerDelay) {
        var frame = document.getElementById('app-frame');
        if (frame && !frame.classList.contains('mobile-open')) {
          frame.classList.add('mobile-open');
          runtime.openedMobileDrawer = true;
        }
      }

      var startedPoll = Date.now();
      runtime.watchdogTimer = window.setTimeout(function () {
        if (!runtime.active || runtime.mountSeq !== seq) return;
        if (runtime.cardEl && runtime.cardEl.style.visibility === 'hidden') {
          runtime.targetEl = null;
          positionCardAndRing(null, true);
          focusPrimaryButton();
        }
      }, 1500);

      function locateAndPlace() {
        if (!runtime.active || runtime.mountSeq !== seq) return;
        var el = resolveTarget(step);
        if (!el && Date.now() - startedPoll < 1200) {
          runtime.pollTimer = window.setTimeout(locateAndPlace, 60);
          return;
        }
        runtime.targetEl = el;
        if (el) {
          var rect = el.getBoundingClientRect();
          var vh = window.innerHeight;
          var isMob = window.innerWidth <= 767;
          var didScroll = false;
          if (isMob && !step.openMobileDrawer) {
            var mobCardH = (runtime.cardEl && runtime.cardEl.getBoundingClientRect().height) || 296;
            var safeTop = 64;
            var safeBottom = Math.max(220, vh - mobCardH - 24);
            if (rect.top < safeTop || rect.bottom > safeBottom) {
              var scroller = document.getElementById('main-content');
              var scrollDelta = rect.top - (safeTop + 10);
              if (scroller && scroller.scrollHeight > scroller.clientHeight + 8) {
                scroller.scrollTo({
                  top: Math.max(0, scroller.scrollTop + scrollDelta),
                  behavior: (instantScroll || isReducedMotion()) ? 'auto' : 'smooth'
                });
              } else {
                window.scrollTo({
                  top: Math.max(0, window.scrollY + scrollDelta),
                  behavior: (instantScroll || isReducedMotion()) ? 'auto' : 'smooth'
                });
              }
              didScroll = true;
            }
          } else {
            var isTall = rect.height > vh * 0.56;
            var outOfView = rect.top < 16 || rect.bottom > vh - 16;
            if (outOfView || isTall) {
              try {
                el.scrollIntoView({
                  block: isTall ? 'start' : 'center',
                  inline: 'nearest',
                  behavior: (instantScroll || isReducedMotion()) ? 'auto' : 'smooth'
                });
              } catch (e) { /* ignore */ }
              didScroll = true;
            }
          }
          observeTarget(el);
          var waitMs = (instantScroll || isReducedMotion() || !didScroll) ? 32 : 240;
          runtime.scrollSettleTimer = window.setTimeout(function () {
            runtime.scrollSettleTimer = 0;
            if (!runtime.active || runtime.mountSeq !== seq) return;
            runtime.placeRafId = requestAnimationFrame(function () {
              runtime.placeRafId = 0;
              if (!runtime.active || runtime.mountSeq !== seq) return;
              positionCardAndRing(runtime.targetEl, !isVisibleElement(runtime.targetEl));
              focusPrimaryButton();
            });
          }, waitMs);
        } else {
          positionCardAndRing(null, true);
          focusPrimaryButton();
        }
      }

      if (needDrawerDelay) {
        runtime.drawerTimer = window.setTimeout(function () {
          runtime.drawerTimer = 0;
          locateAndPlace();
        }, 250);
      } else {
        runtime.mountRafId = requestAnimationFrame(function () {
          runtime.mountRafId = 0;
          locateAndPlace();
        });
      }
    }

    function goToStep(idx) {
      var clamped = Math.max(0, Math.min(GUIDE_STEPS.length - 1, idx));
      var targetStep = GUIDE_STEPS[clamped];
      if (!targetStep) return;
      if (targetStep.page === pageKey) {
        mountStepOnCurrentPage(clamped, false);
        return;
      }
      if (!runtime.sessionId) runtime.sessionId = createSessionId();
      var nextEntered = sanitizeEntered(runtime.entered, 'url');
      var nextSid = runtime.sessionId;
      teardown();
      writeSession({
        v: 1,
        sessionId: nextSid,
        step: clamped,
        page: targetStep.page,
        startedAt: Date.now(),
        entered: nextEntered
      });
      location.href = buildTourUrl(targetStep, clamped, nextEntered);
    }

    function start(options) {
      options = options || {};
      var startIdx = typeof options.step === 'number'
        ? Math.max(0, Math.min(GUIDE_STEPS.length - 1, options.step))
        : 0;
      runtime.entered = sanitizeEntered(options.entered, 'menu');
      runtime.sessionId = createSessionId();
      runtime.previousFocus = document.activeElement;
      var targetStep = GUIDE_STEPS[startIdx];
      if (targetStep.page !== pageKey) {
        writeSession({
          v: 1,
          sessionId: runtime.sessionId,
          step: startIdx,
          page: targetStep.page,
          startedAt: Date.now(),
          entered: runtime.entered
        });
        location.href = buildTourUrl(targetStep, startIdx, runtime.entered);
        return;
      }
      mountStepOnCurrentPage(startIdx, false);
    }

    function isBlockedBySeenOnly(validSaved) {
      var prof = readOnboardingProfile();
      if (!(prof && prof.seenOnly && !prof.completed)) return false;
      var histSid = readHistoryGuideSessionId();
      if (validSaved && validSaved.entered === 'menu' && validSaved.sessionId && histSid && histSid === validSaved.sessionId) {
        return false;
      }
      return true;
    }

    function clearSession() {
      runtime.sessionId = '';
      if (runtime.active) teardown();
      writeSession(null);
      updateHistoryGuideState('', false);
    }

    function next() {
      if (!runtime.active) return;
      if (runtime.stepIndex >= GUIDE_STEPS.length - 1) {
        finish();
        return;
      }
      goToStep(runtime.stepIndex + 1);
    }

    function prev() {
      if (!runtime.active) return;
      if (runtime.stepIndex <= 0) return;
      goToStep(runtime.stepIndex - 1);
    }

    function teardown() {
      clearTimers();
      disconnectObserver();
      detachGlobalListeners();
      restoreMobileDrawerIfNeeded();
      runtime.active = false;
      runtime.targetEl = null;
      if (runtime.layerEl && runtime.layerEl.isConnected) runtime.layerEl.remove();
      runtime.layerEl = null;
      runtime.ringEl = null;
      runtime.backdropEl = null;
      runtime.cardEl = null;
    }

    function stop(options) {
      options = options || {};
      var returnFocusEl = runtime.previousFocus;
      runtime.previousFocus = null;
      runtime.sessionId = '';
      teardown();
      writeSession(null);
      markGuideDoneInProfile();
      updateHistoryGuideState('', true);
      if (returnFocusEl && returnFocusEl.isConnected && typeof returnFocusEl.focus === 'function') {
        try { returnFocusEl.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
      }
      if (!options.silent) {
        toast('已退出页面引导，随时可在首页右上角「功能导览」重看');
      }
    }

    function finish() {
      var enteredSource = runtime.entered;
      var prof = readOnboardingProfile();
      runtime.sessionId = '';
      teardown();
      writeSession(null);
      markGuideDoneInProfile();
      updateHistoryGuideState('', true);
      if (pageKey !== 'index') {
        var returnUrl = 'index.html';
        if (enteredSource === 'survey' && prof && prof.tabId && /^[a-z0-9-]+$/i.test(prof.tabId)) {
          returnUrl = 'index.html?summon=' + encodeURIComponent(prof.tabId);
        }
        location.href = returnUrl;
      } else {
        toast('页面引导已完成，现在就可以直接开始使用');
      }
    }

    function hasPendingSession() {
      var liveParams = new URLSearchParams(window.location.search);
      if (liveParams.get('onboarding') === 'tour') return true;
      var validSaved = readValidSession(true);
      if (hasExplicitNonTourIntent(liveParams, validSaved)) return false;
      if (isBlockedBySeenOnly(validSaved)) return false;
      return Boolean(validSaved && validSaved.page === pageKey);
    }

    function resume() {
      var liveParams = new URLSearchParams(window.location.search);
      var urlMode = liveParams.get('onboarding');
      var urlStepRaw = liveParams.get('step');
      var urlSrcRaw = liveParams.get('src');
      var whitelistedUrlSrc = (urlSrcRaw === 'survey' || urlSrcRaw === 'menu') ? urlSrcRaw : '';
      var validSaved = readValidSession(true);

      if (urlMode === 'tour') {
        var idx = 0;
        if (urlStepRaw && /^\d+$/.test(urlStepRaw)) {
          var parsedIdx = Number(urlStepRaw) - 1;
          if (parsedIdx >= 0 && parsedIdx < GUIDE_STEPS.length) {
            idx = parsedIdx;
          }
        } else if (!urlStepRaw && validSaved && validSaved.page === pageKey) {
          idx = validSaved.step;
        }
        var targetStep = GUIDE_STEPS[idx];
        var nextSid = (validSaved && validSaved.sessionId) || createSessionId();
        var nextEntered = sanitizeEntered(whitelistedUrlSrc || (validSaved && validSaved.entered), 'url');
        if (targetStep.page !== pageKey) {
          writeSession({
            v: 1,
            sessionId: nextSid,
            step: idx,
            page: targetStep.page,
            startedAt: Date.now(),
            entered: nextEntered
          });
          location.replace(buildTourUrl(targetStep, idx, nextEntered));
          return;
        }
        runtime.sessionId = nextSid;
        runtime.entered = nextEntered;
        stripTourUrlParams();
        mountStepOnCurrentPage(idx, true);
        return;
      }

      if (hasExplicitNonTourIntent(liveParams, validSaved)) return;
      if (!validSaved) return;
      if (isBlockedBySeenOnly(validSaved)) return;
      if (validSaved.page !== pageKey) return;

      runtime.sessionId = validSaved.sessionId || createSessionId();
      runtime.entered = sanitizeEntered(validSaved.entered, 'survey');
      mountStepOnCurrentPage(validSaved.step, true);
    }

    window.addEventListener('pagehide', function () {
      if (runtime.active) teardown();
    });

    window.addEventListener('pageshow', function (event) {
      if (event.persisted) resume();
    });

    D.guide = {
      start: start,
      resume: resume,
      next: next,
      prev: prev,
      stop: stop,
      finish: finish,
      clearSession: clearSession,
      isActive: function () { return runtime.active; },
      hasPendingSession: hasPendingSession,
      stepCount: GUIDE_STEPS.length
    };
  }());

  if (window.DSH_SECONDARY && typeof window.DSH_SECONDARY.bind === 'function') window.DSH_SECONDARY.bind();
  render();
}());
