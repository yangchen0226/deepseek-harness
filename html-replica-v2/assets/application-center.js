(function () {
  'use strict';

  var D = window.DSH || {};
  var E = D.esc || function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  };
  var I = D.icon || function () { return ''; };
  var params = new URLSearchParams(location.search);
  var tabKeys = ['official', 'enterprise', 'draft', 'reserved'];
  var tabLabels = { official: '推荐应用', enterprise: '部门在用', draft: '我的草稿', reserved: '更多模板' };
  var statusLabels = { published: '已发布', draft: '草稿' };
  var state = {
    tab: tabKeys.indexOf(params.get('tab')) >= 0 ? params.get('tab') : 'official',
    range: '', query: '', department: '', status: '', sort: 'updated'
  };
  var bound = false;
  var dialogTrigger = null;
  var apps = (window.DSH_ENTERPRISE_CATALOG || []).map(function (app) { return Object.assign({}, app); });

  function readJSON(key) {
    try {
      var value = D.read ? D.read(key, '[]') : '[]';
      var parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) { return []; }
  }

  function mergeStoredApps() {
    readJSON('dsh-replica-application-drafts').concat(readJSON('dsh-replica-application-published')).forEach(function (item) {
      if (!item || !item.id) return;
      var published = item.status === 'published';
      var record = {
        id: String(item.id), catalog: published ? 'enterprise' : 'draft', name: item.name || '未命名应用',
        description: item.description || '通过会话搭建的企业应用。', icon: item.icon || 'apps-add-outline', tone: item.tone || 'blue',
        creator: item.creator || '张帆', department: item.department || '市场部', version: item.version || 'v1.0.0',
        scope: item.scope || '全公司', status: published ? 'published' : 'draft', updated: item.updated || '刚刚', updatedAt: item.updatedAt || new Date().toISOString(),
        type: item.type || item.appType || item.kind || '', appType: item.appType || item.type || item.kind || '', uiTemplate: item.uiTemplate || '', modules: item.modules || [], businessObjects: item.businessObjects || [], workflow: item.workflow || '', custom: true
      };
      var index = apps.findIndex(function (app) { return app.id === record.id; });
      if (index >= 0) apps[index] = Object.assign({}, apps[index], record); else apps.push(record);
    });
  }

  function page() {
    return '<section class="application-page"><header class="application-head"><div class="application-title-wrap"><h1>业务应用</h1><p>集中管理招聘评估、部门会议待办与客户服务记录，支持人工随时编辑并关联数字同事协助处理</p></div><button class="btn application-create" type="button" data-app-action="create-app">' + I('plus-outline', 17) + '<span>新建应用</span></button></header>' +
      '<nav class="application-tabs" role="tablist" aria-label="应用分类">' + tabKeys.map(function (key) { return '<button class="application-tab" type="button" role="tab" data-tab="' + key + '" aria-selected="' + String(state.tab === key) + '">' + tabLabels[key] + '</button>'; }).join('') + '</nav>' +
      '<div class="application-toolbar"><label class="application-search" for="application-search">' + I('search-outline', 18) + '<input id="application-search" type="search" autocomplete="off" placeholder="搜索应用名称、功能或创建人" aria-label="搜索应用名称、功能或创建人" value="' + E(state.query) + '"></label><select class="application-select" id="application-kind" aria-label="应用范围"><option value="">全部分类</option><option value="official">推荐应用</option><option value="enterprise">部门在用</option><option value="draft">我的草稿</option><option value="reserved">更多模板</option></select><select class="application-select" id="application-department" aria-label="部门"><option value="">全部部门</option><option value="人事行政部">人事行政部</option><option value="商城运营部">商城运营部</option><option value="销售部">销售部</option><option value="研发效能部">研发效能部</option><option value="市场部">市场部</option><option value="运营部">运营部</option><option value="法务部">法务部</option></select><select class="application-select" id="application-status" aria-label="状态"><option value="">全部状态</option><option value="published">已发布</option><option value="draft">草稿</option></select></div>' +
      '<div class="application-summary"><span id="application-summary-text"></span><select class="application-sort" id="application-sort" aria-label="排序"><option value="updated">最近更新</option><option value="name">按名称</option><option value="created">按创建人</option></select></div><div id="application-grid" class="application-grid" aria-live="polite"></div><div class="application-empty" id="application-empty" hidden>' + I('search-outline', 32) + '<h2>没有找到匹配的应用</h2><p>试试更换关键词或清除筛选条件</p></div></section>';
  }

  function moduleChips(app) { return app.modules && app.modules.length ? '<div class="application-modules">' + app.modules.map(function (module) { return '<span>' + E(module) + '</span>'; }).join('') + '</div>' : ''; }

  function appIcon(app, size) { return app.id === 'customer-profile' && D.fish ? D.fish(size || 42, 'assistant') : I(app.icon, size || 26); }

  function card(app) {
    var featured = app.id === 'recruitment-suite' && state.tab === 'official' && !state.query && !state.department && !state.status;
    var draft = app.status === 'draft';
    var thirdLabel = app.metaLabel || '版本';
    var thirdValue = app.metaLabel ? app.scope : app.version;
    var workerRel = app.workerName ? '<div class="v2-card-rel"><span>协作同事：' + E(app.workerName) + '</span>' + (app.workerId ? '<a href="agents.html?tab=agents">同事设置</a>' : '') + '</div>' : '';
    return '<article class="application-card' + (featured ? ' is-featured' : '') + '" data-app-id="' + E(app.id) + '"><div class="application-card-head"><span class="application-icon tone-' + E(app.tone) + '">' + appIcon(app, 42) + '</span><div class="application-card-title"><h2>' + E(app.name) + '</h2></div><span class="application-status' + (draft ? ' draft' : '') + '">' + E(statusLabels[app.status]) + '</span></div><p class="application-description">' + E(app.description) + '</p>' + moduleChips(app) + workerRel + '<div class="application-meta"><span><b>创建人：</b>' + E(app.creator) + '</span><span><b>部门：</b>' + E(app.department) + '</span><span><b>' + E(thirdLabel) + '：</b>' + E(thirdValue) + '</span></div><div class="application-actions"><button class="btn btn-primary" type="button" data-app-action="' + (draft ? 'continue-app' : 'use-app') + '" data-app-id="' + E(app.id) + '">' + (draft ? '继续编辑' : '打开应用') + '</button><button class="btn btn-outline" type="button" data-app-action="view-app" data-app-id="' + E(app.id) + '">详情</button></div></article>';
  }

  function visibleApps() {
    var list = apps.filter(function (app) {
      if (state.tab === 'official' && app.catalog !== 'official') return false;
      if (state.tab === 'enterprise' && app.catalog !== 'enterprise') return false;
      if (state.tab === 'reserved' && app.catalog !== 'reserved') return false;
      if (state.tab === 'draft' && app.status !== 'draft') return false;
      if (state.range && app.catalog !== state.range) return false;
      if (state.department && app.department !== state.department) return false;
      if (state.status && app.status !== state.status) return false;
      if (state.query && [app.name, app.description, app.creator, app.department, app.scope, (app.modules || []).join(' ')].join(' ').toLowerCase().indexOf(state.query.toLowerCase()) < 0) return false;
      return true;
    });
    list.sort(function (first, second) {
      if (state.tab === 'official' && state.sort === 'updated' && !state.query && !state.range && !state.department && !state.status) return apps.indexOf(first) - apps.indexOf(second);
      if (state.sort === 'name') return first.name.localeCompare(second.name, 'zh');
      if (state.sort === 'created') return first.creator.localeCompare(second.creator, 'zh');
      return new Date(second.updatedAt || 0).getTime() - new Date(first.updatedAt || 0).getTime();
    });
    return list;
  }

  function renderCards() {
    var list = visibleApps();
    var grid = document.getElementById('application-grid'); var empty = document.getElementById('application-empty');
    if (!grid || !empty) return;
    grid.innerHTML = list.map(card).join(''); grid.hidden = list.length === 0; empty.hidden = list.length > 0;
    var published = apps.filter(function (app) { return app.status === 'published'; }).length;
    var draft = apps.filter(function (app) { return app.status === 'draft'; }).length;
    var summary = document.getElementById('application-summary-text');
    if (summary) summary.innerHTML = '已发布 <strong>' + published + '</strong> 个应用&nbsp; · &nbsp;当前分类 <strong>' + list.length + '</strong> 个&nbsp; · &nbsp;我的草稿 <strong>' + draft + '</strong> 个' + (state.query || state.range || state.department || state.status ? '<span class="application-filter-count">（当前显示 ' + list.length + ' 个）</span>' : '');
  }

  function updateControls() {
    document.querySelectorAll('.application-tab').forEach(function (tab) { var active = tab.dataset.tab === state.tab; tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1; });
    var kind = document.getElementById('application-kind'); if (kind) kind.value = state.range;
    var department = document.getElementById('application-department'); if (department) department.value = state.department;
    var status = document.getElementById('application-status'); if (status) status.value = state.status;
    var sort = document.getElementById('application-sort'); if (sort) sort.value = state.sort;
  }

  function getApp(id) { return apps.find(function (app) { return app.id === id; }); }
  function showDetails(app) {
    closeDialog(false); dialogTrigger = document.activeElement;
    var draft = app.status === 'draft'; var dialog = document.createElement('div'); dialog.id = 'application-dialog-backdrop'; dialog.className = 'application-dialog-backdrop';
    dialog.innerHTML = '<section class="application-dialog" role="dialog" aria-modal="true" aria-labelledby="application-dialog-title"><div class="application-dialog-head"><span class="application-icon tone-' + E(app.tone) + '">' + appIcon(app, 44) + '</span><div class="application-dialog-heading"><h2 id="application-dialog-title">' + E(app.name) + '</h2><p>' + E(statusLabels[app.status]) + ' · 最近更新 ' + E(app.updated) + '</p></div><button type="button" class="icon-button application-dialog-close" aria-label="关闭详情" data-app-action="dialog-close">' + I('close-outline', 17) + '</button></div><div class="application-dialog-body"><p>' + E(app.description) + '</p><dl class="application-detail-list"><div><dt>创建人</dt><dd>' + E(app.creator) + '</dd></div><div><dt>所属部门</dt><dd>' + E(app.department) + '</dd></div><div><dt>版本</dt><dd>' + E(app.version) + '</dd></div><div><dt>适用人群</dt><dd>' + E(app.scope) + '</dd></div></dl>' + (app.modules && app.modules.length ? '<h3>业务模块</h3>' + moduleChips(app) : '') + (app.businessObjects && app.businessObjects.length ? '<h3>业务数据</h3><p>' + E(app.businessObjects.join(' · ')) + '</p>' : '') + (app.workflow ? '<h3>业务流程</h3><p>' + E(app.workflow) + '</p>' : '') + '</div><div class="application-dialog-actions"><button class="btn" type="button" data-app-action="dialog-close">关闭</button><button class="btn btn-primary" type="button" data-app-action="' + (draft ? 'continue-app' : 'use-app') + '" data-app-id="' + E(app.id) + '">' + (draft ? '继续搭建' : '使用应用') + '</button></div></section>';
    document.body.appendChild(dialog); document.body.classList.add('application-dialog-open'); dialog.querySelector('[data-app-action="dialog-close"]').focus();
  }
  function closeDialog(restoreFocus) { var dialog = document.getElementById('application-dialog-backdrop'); if (dialog) dialog.remove(); document.body.classList.remove('application-dialog-open'); if (restoreFocus !== false && dialogTrigger && dialogTrigger.isConnected) dialogTrigger.focus(); dialogTrigger = null; }
  function openBuilder(id) { location.href = 'chat.html?mode=app-builder&draft=' + encodeURIComponent(id || 'new') + '&return=apps'; }
  function useApp(app) {
    if (app.status !== 'published') { openBuilder(app.id); return; }
    /* Published applications are delivered as a versioned business UI. Chat
       remains the construction/testing surface; it is not the runtime shell. */
    location.href = 'application-run.html?app=' + encodeURIComponent(app.id) + '&version=' + encodeURIComponent(app.version) + '&return=apps';
  }

  function bind() {
    if (bound) return; bound = true; mergeStoredApps(); updateControls(); renderCards();
    document.addEventListener('click', function (event) {
      var tab = event.target.closest('.application-tab');
      if (tab) { state.tab = tab.dataset.tab; state.range = ''; state.department = ''; state.status = ''; updateControls(); renderCards(); return; }
      var actionEl = event.target.closest('[data-app-action]'); if (!actionEl) return;
      var action = actionEl.dataset.appAction;
      if (action === 'dialog-close') { event.preventDefault(); closeDialog(); return; }
      if (action === 'view-app') { event.preventDefault(); var detail = getApp(actionEl.dataset.appId); if (detail) showDetails(detail); return; }
      if (action === 'use-app' || action === 'continue-app') { event.preventDefault(); var app = getApp(actionEl.dataset.appId); if (app) action === 'continue-app' ? openBuilder(app.id) : useApp(app); return; }
      if (action === 'create-app') { event.preventDefault(); openBuilder('new'); }
    });
    document.addEventListener('click', function (event) { if (event.target.id === 'application-dialog-backdrop') closeDialog(); });
    document.addEventListener('keydown', function (event) {
      var dialog = document.querySelector('#application-dialog-backdrop .application-dialog');
      if (event.key === 'Escape' && dialog) { event.preventDefault(); closeDialog(); return; }
      if (event.key === 'Tab' && dialog) { var focusable = Array.prototype.slice.call(dialog.querySelectorAll('button, a[href], input, select, textarea')).filter(function (node) { return !node.disabled && node.offsetParent !== null; }); if (!focusable.length) return; var first = focusable[0]; var last = focusable[focusable.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } }
    });
    document.addEventListener('input', function (event) { if (event.target.id === 'application-search') { state.query = event.target.value.trim(); renderCards(); } });
    document.addEventListener('change', function (event) {
      if (event.target.id === 'application-department') state.department = event.target.value;
      if (event.target.id === 'application-status') state.status = event.target.value;
      if (event.target.id === 'application-kind') {
        state.range = event.target.value;
        /* The range selector is the compact equivalent of the three tabs. Keep
           both controls in sync so a filter can never silently produce an
           empty result by combining two different catalog scopes. */
        if (state.range && tabKeys.indexOf(state.range) >= 0) state.tab = state.range;
      }
      if (event.target.id === 'application-sort') state.sort = event.target.value;
      if (event.target.matches('.application-select') || event.target.id === 'application-sort') {
        updateControls();
        renderCards();
      }
    });
  }

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES['application-center'] = { title: '业务应用', render: page };
  window.DSH_APPLICATION_CENTER = { bind: bind, refresh: function () { mergeStoredApps(); renderCards(); } };
}());
