/* ==========================================================================
 * 业务应用中心 (application-center.js)
 * 与「智能体 (agents.html)」彻底分离：
 * - 智能体专注对话式智能体（我的智能体 / 官方内置 / 能力模板）
 * - 业务应用专注可视化业务系统、台账看板与流程工具（企业应用 / 个人应用 / 应用广场）
 * ========================================================================== */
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
  var tabKeys = ['enterprise', 'personal', 'square'];
  var tabLabels = {
    enterprise: '企业应用',
    personal: '个人应用',
    square: '应用广场'
  };
  var statusLabels = {
    published: '已启用',
    draft: '草稿'
  };

  var savedRolePilot = (function () {
    try {
      var prof = JSON.parse((D.read ? D.read('dsh-replica.apple-onboarding.v1', 'null') : 'null') || 'null');
      if (prof && prof.roleId === 'hr') return '人事';
      if (prof && prof.roleId === 'admin') return '行政';
      if (prof && prof.roleId === 'mall') return '商城';
    } catch (e) { /* ignore */ }
    return '';
  }());

  var state = {
    tab: tabKeys.indexOf(params.get('tab')) >= 0 ? params.get('tab') : 'enterprise',
    pilot: params.get('pilot') || savedRolePilot,
    status: '',
    query: '',
    sort: 'updated'
  };

  var bound = false;
  var dialogTrigger = null;
  var apps = [];

  function readJSON(key) {
    try {
      var value = D.read ? D.read(key, '[]') : '[]';
      var parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveJSON(key, list) {
    if (D.save) D.save(key, JSON.stringify(list));
  }

  function buildAppsList() {
    apps = (window.DSH_ENTERPRISE_CATALOG || []).map(function (app) {
      return Object.assign({}, app);
    });

    var ORG = window.DSH_ORG_V2;
    var packState = ORG ? ORG.getPackState() : {};
    var hasDesensitized = Boolean(
      packState &&
      ((packState.desensitizedPublished && Object.keys(packState.desensitizedPublished).length) || packState.sharedPersonal)
    );

    if (hasDesensitized) {
      apps.forEach(function (a) {
        if (a.id === 'personal-weekly-review') a.sharedToEnterprise = true;
      });
      if (!apps.some(function (a) { return a.id === 'enterprise-weekly-review'; })) {
        apps.unshift({
          id: 'enterprise-weekly-review',
          packId: 'pack-personal-weekly',
          catalog: 'enterprise',
          icon: 'layers-outline',
          tone: 'blue',
          name: '跨项目周会复盘与风险看板',
          description: '由张帆从个人应用脱敏发布：按核心结果、延期风险与跨部门支援三栏自动汇总部门周度复盘视图。',
          modules: ['结果-风险-支援三栏看板', '延期阻塞自动标黄', '已完成隐私脱敏'],
          businessObjects: ['部门例会记录', '项目周度进展', '跨部门支援单'],
          workflow: '汇总部门例会记录 → 按三栏结构提炼结果与风险 → 负责人确认后归档',
          creator: '张帆（个人脱敏贡献）',
          department: '人事行政部',
          pilot: '行政',
          version: 'v1.2.0',
          scope: '人事行政部全员',
          metrics: '个人脱敏贡献 · 部门周省 9.5h',
          status: 'published',
          updated: '刚刚',
          updatedAt: new Date().toISOString(),
          uiTemplate: 'admin-meeting-suite'
        });
      }
    }

    var installedSquareIds = readJSON('dsh-replica-installed-square-apps');
    installedSquareIds.forEach(function (sqId) {
      var sqApp = apps.find(function (a) { return a.id === sqId && a.catalog === 'square'; });
      if (sqApp) {
        sqApp.installedToPersonal = true;
        var cloneId = 'personal-' + sqApp.id;
        if (!apps.some(function (a) { return a.id === cloneId; })) {
          apps.unshift(Object.assign({}, sqApp, {
            id: cloneId,
            catalog: 'personal',
            department: '个人空间',
            scope: '仅自己可见',
            metrics: '从应用广场获取 · 已启用',
            creator: '张帆'
          }));
        }
      }
    });

    readJSON('dsh-replica-application-drafts')
      .concat(readJSON('dsh-replica-application-published'))
      .forEach(function (item) {
        if (!item || !item.id) return;
        var published = item.status === 'published';
        var record = {
          id: String(item.id),
          catalog: item.catalog || 'personal',
          icon: item.icon || 'apps-add-outline',
          tone: item.tone || 'blue',
          name: String(item.name || '未命名业务应用').replace(/能力包$/, '应用'),
          description: item.description || '通过自然语言搭建的结构化业务应用看板与流程台账。',
          modules: item.modules && item.modules.length ? item.modules : ['业务总览看板', '规则核验台账', '人工复核流转'],
          businessObjects: item.businessObjects && item.businessObjects.length ? item.businessObjects : ['业务主数据', '规则核验记录', '审批归档单'],
          workflow: item.workflow || '接入业务数据 → 按规则计算初筛 → 人工复核归档',
          creator: item.creator || '张帆',
          department: item.department || '个人空间',
          pilot: item.pilot || '人事',
          version: item.version || 'v1.0.0',
          scope: item.scope || '仅自己可见',
          metrics: published ? '个人自建 · 已启用' : '草稿调测中',
          status: published ? 'published' : 'draft',
          updated: item.updated || '刚刚',
          updatedAt: item.updatedAt || new Date().toISOString(),
          uiTemplate: item.uiTemplate || item.type || 'recruitment-suite',
          custom: true
        };
        var index = apps.findIndex(function (app) { return app.id === record.id; });
        if (index >= 0) apps[index] = Object.assign({}, apps[index], record);
        else apps.unshift(record);
      });
  }

  function countByTab(tabKey) {
    return apps.filter(function (a) { return a.catalog === tabKey; }).length;
  }

  function moduleChips(app) {
    if (!app.modules || !app.modules.length) return '';
    return (
      '<div class="application-modules" aria-label="包含模块">' +
        app.modules.map(function (module) {
          return '<span>' + E(module) + '</span>';
        }).join('') +
      '</div>'
    );
  }

  function page() {
    buildAppsList();
    return (
      '<section class="application-page" data-app-center-root>' +
        '<header class="application-head">' +
          '<div class="application-title-wrap">' +
            '<h1>业务应用</h1>' +
            '<p>从业务场景出发，使用和搭建带可视化看板、数据台账与审核流程的业务应用</p>' +
          '</div>' +
          '<div class="application-head-actions">' +
            '<button class="btn application-create" type="button" data-app-action="create-app">' +
              I('plus-outline', 16) +
              '<span>搭建应用</span>' +
            '</button>' +
          '</div>' +
        '</header>' +

        '<nav class="application-tabs" role="tablist" aria-label="业务应用空间">' +
          tabKeys.map(function (key) {
            var active = state.tab === key;
            return (
              '<button class="application-tab" type="button" role="tab" data-tab="' + key + '" aria-selected="' + String(active) + '">' +
                '<span>' + E(tabLabels[key]) + '</span>' +
                '<span class="application-tab-badge">' + countByTab(key) + '</span>' +
              '</button>'
            );
          }).join('') +
        '</nav>' +

        '<div class="application-toolbar">' +
          '<div class="application-filter-pills" role="group" aria-label="按业务领域筛选">' +
            [
              ['', '全部领域'],
              ['人事', '人事招聘'],
              ['行政', '行政协同'],
              ['商城', '商城售后'],
              ['通用', '研发与通用']
            ].map(function (cat) {
              var act = state.pilot === cat[0];
              return '<button type="button" class="application-pill' + (act ? ' is-active' : '') + '" data-app-pilot="' + E(cat[0]) + '">' + E(cat[1]) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="application-toolbar-right">' +
            '<label class="application-search" for="application-search">' +
              I('search-outline', 16) +
              '<input id="application-search" type="search" autocomplete="off" placeholder="搜索应用名称、模块或部门…" aria-label="搜索应用名称、模块或部门" value="' + E(state.query) + '">' +
            '</label>' +
            '<select class="application-select" id="application-status" aria-label="状态筛选">' +
              '<option value="">全部状态</option>' +
              '<option value="published">已启用</option>' +
              '<option value="draft">草稿</option>' +
            '</select>' +
          '</div>' +
        '</div>' +

        '<div class="application-summary">' +
          '<span id="application-summary-text"></span>' +
          '<select class="application-sort" id="application-sort" aria-label="排序">' +
            '<option value="updated">按最近更新</option>' +
            '<option value="name">按应用名称</option>' +
            '<option value="department">按所属部门</option>' +
          '</select>' +
        '</div>' +

        '<div id="application-grid" class="application-grid" aria-live="polite"></div>' +
        '<div class="application-empty" id="application-empty" hidden>' +
          I('search-outline', 28) +
          '<h2>没有找到匹配的业务应用</h2>' +
          '<p>试试切换上方分类或清除筛选条件</p>' +
        '</div>' +
      '</section>'
    );
  }

  function card(app) {
    var draft = app.status === 'draft';
    var featured = Boolean(app.featured && state.tab === 'enterprise' && !state.query && !state.pilot && !state.status);
    var primaryBtn = '';
    var secondaryBtn = '<button class="btn btn-outline" type="button" data-app-action="view-app" data-app-id="' + E(app.id) + '">查看详情</button>';

    if (draft) {
      primaryBtn = '<button class="btn btn-primary" type="button" data-app-action="continue-app" data-app-id="' + E(app.id) + '">继续搭建</button>';
    } else if (app.catalog === 'personal') {
      primaryBtn = '<button class="btn btn-primary" type="button" data-app-action="use-app" data-app-id="' + E(app.id) + '">打开应用</button>';
      if (!app.sharedToEnterprise && app.packId) {
        secondaryBtn = '<button class="btn btn-outline" type="button" data-ac-action="desensitize" data-app-action="share-enterprise" data-app-id="' + E(app.id) + '" data-pack-id="' + E(app.packId) + '">脱敏发布到企业</button>';
      }
    } else if (app.catalog === 'square') {
      primaryBtn = '<button class="btn btn-primary" type="button" data-app-action="use-app" data-app-id="' + E(app.id) + '">' + (app.installedToPersonal ? '打开应用' : '试用应用') + '</button>';
      if (!app.installedToPersonal) {
        secondaryBtn = '<button class="btn btn-outline" type="button" data-app-action="install-square" data-app-id="' + E(app.id) + '">添加到个人</button>';
      } else {
        secondaryBtn = '<button class="btn btn-outline" type="button" disabled>已添加到个人</button>';
      }
    } else {
      primaryBtn = '<button class="btn btn-primary" type="button" data-app-action="use-app" data-app-id="' + E(app.id) + '">打开应用</button>';
    }

    return (
      '<article class="application-card' + (featured ? ' is-featured' : '') + '" data-app-id="' + E(app.id) + '" data-app-catalog="' + E(app.catalog) + '">' +
        '<div class="application-card-head">' +
          '<span class="application-icon tone-' + E(app.tone || 'blue') + '">' + I(app.icon || 'apps-add-outline', 24) + '</span>' +
          '<div class="application-card-title">' +
            '<h2>' + E(app.name) + '</h2>' +
            '<span class="application-card-dept">' + E(app.department) + ' · ' + E(app.version) + '</span>' +
          '</div>' +
          '<span class="application-status' + (draft ? ' draft' : app.catalog === 'square' && !app.installedToPersonal ? ' is-featured' : '') + '">' + E(app.catalog === 'square' ? (app.installedToPersonal ? '已添加' : '官方精选') : statusLabels[app.status] || '已启用') + '</span>' +
        '</div>' +

        '<p class="application-description">' + E(app.description) + '</p>' +

        '<div class="application-meta">' +
          '<span><b>适用范围：</b>' + E(app.scope) + '</span>' +
          '<span><b>维护人：</b>' + E(app.creator) + '</span>' +
          '<span><b>运行成效：</b>' + E(app.metrics || ('最近更新 ' + app.updated)) + '</span>' +
        '</div>' +

        '<div class="application-actions">' +
          primaryBtn +
          secondaryBtn +
        '</div>' +
      '</article>'
    );
  }

  function visibleApps() {
    var list = apps.filter(function (app) {
      if (app.catalog !== state.tab) return false;
      if (state.pilot && app.pilot !== state.pilot) return false;
      if (state.status && app.status !== state.status) return false;
      if (state.query) {
        var hay = [
          app.name,
          app.description,
          app.creator,
          app.department,
          app.scope,
          (app.modules || []).join(' '),
          (app.businessObjects || []).join(' ')
        ].join(' ').toLowerCase();
        if (hay.indexOf(state.query.toLowerCase()) < 0) return false;
      }
      return true;
    });

    list.sort(function (first, second) {
      if (state.sort === 'name') return first.name.localeCompare(second.name, 'zh');
      if (state.sort === 'department') return first.department.localeCompare(second.department, 'zh');
      return new Date(second.updatedAt || 0).getTime() - new Date(first.updatedAt || 0).getTime();
    });
    return list;
  }

  function renderCards() {
    buildAppsList();
    var list = visibleApps();
    var grid = document.getElementById('application-grid');
    var empty = document.getElementById('application-empty');
    if (!grid || !empty) return;
    grid.innerHTML = list.map(card).join('');
    grid.hidden = list.length === 0;
    empty.hidden = list.length > 0;

    var summary = document.getElementById('application-summary-text');
    if (summary) {
      var spaceDesc = state.tab === 'enterprise'
        ? '部门正式启用的业务应用与数据台账，所有对外提交与拍板操作均保留人工复核节点'
        : state.tab === 'personal'
          ? '你个人搭建或从广场添加的业务应用，默认仅自己可见，成熟后可一键脱敏发布到企业'
          : '官方与行业标杆业务系统模板，支持在线试用或一键添加到你的个人应用空间';
      summary.textContent = spaceDesc;
    }

    document.querySelectorAll('.application-tab').forEach(function (tab) {
      var k = tab.dataset.tab;
      var active = k === state.tab;
      tab.setAttribute('aria-selected', String(active));
      tab.innerHTML =
        '<span>' + E(tabLabels[k]) + '</span>' +
        '<span class="application-tab-badge">' + countByTab(k) + '</span>';
    });

    document.querySelectorAll('[data-app-pilot]').forEach(function (pill) {
      pill.classList.toggle('is-active', (pill.dataset.appPilot || '') === state.pilot);
    });
  }

  function getApp(id) {
    return apps.find(function (app) { return app.id === id; });
  }

  function showDetails(app) {
    closeDialog(false);
    dialogTrigger = document.activeElement;
    var draft = app.status === 'draft';
    var dialog = document.createElement('div');
    dialog.id = 'application-dialog-backdrop';
    dialog.className = 'application-dialog-backdrop';
    dialog.innerHTML =
      '<section class="application-dialog" role="dialog" aria-modal="true" aria-labelledby="application-dialog-title">' +
        '<div class="application-dialog-head">' +
          '<span class="application-icon tone-' + E(app.tone || 'blue') + '">' + I(app.icon || 'apps-add-outline', 26) + '</span>' +
          '<div class="application-dialog-heading">' +
            '<h2 id="application-dialog-title">' + E(app.name) + '</h2>' +
            '<p>' + E(app.catalog === 'square' ? (app.installedToPersonal ? '已添加' : '官方精选') : statusLabels[app.status] || '已启用') + ' · ' + E(app.department) + ' · ' + E(app.version) + '</p>' +
          '</div>' +
          '<button type="button" class="icon-button application-dialog-close" aria-label="关闭详情" data-app-action="dialog-close">' + I('close-outline', 17) + '</button>' +
        '</div>' +
        '<div class="application-dialog-body">' +
          '<p>' + E(app.description) + '</p>' +
          '<dl class="application-detail-list">' +
            '<div><dt>维护人</dt><dd>' + E(app.creator) + '</dd></div>' +
            '<div><dt>所属空间</dt><dd>' + E(tabLabels[app.catalog] || app.department) + '</dd></div>' +
            '<div><dt>版本号</dt><dd>' + E(app.version) + '</dd></div>' +
            '<div><dt>适用范围</dt><dd>' + E(app.scope) + '</dd></div>' +
          '</dl>' +
          (app.modules && app.modules.length ? '<h3>业务功能模块</h3>' + moduleChips(app) : '') +
          (app.businessObjects && app.businessObjects.length ? '<h3>管理的业务数据</h3><p>' + E(app.businessObjects.join(' · ')) + '</p>' : '') +
          (app.workflow ? '<h3>业务流转流程</h3><p>' + E(app.workflow) + '</p>' : '') +
        '</div>' +
        '<div class="application-dialog-actions">' +
          '<button class="btn" type="button" data-app-action="dialog-close">关闭</button>' +
          '<button class="btn btn-primary" type="button" data-app-action="' + (draft ? 'continue-app' : 'use-app') + '" data-app-id="' + E(app.id) + '">' + (draft ? '继续搭建' : app.catalog === 'square' && !app.installedToPersonal ? '试用应用' : '打开应用') + '</button>' +
        '</div>' +
      '</section>';
    document.body.appendChild(dialog);
    document.body.classList.add('application-dialog-open');
    var closeBtn = dialog.querySelector('[data-app-action="dialog-close"]');
    if (closeBtn) closeBtn.focus();
  }

  function closeDialog(restoreFocus) {
    var dialog = document.getElementById('application-dialog-backdrop');
    if (dialog) dialog.remove();
    document.body.classList.remove('application-dialog-open');
    if (restoreFocus !== false && dialogTrigger && dialogTrigger.isConnected) dialogTrigger.focus();
    dialogTrigger = null;
  }

  function saveAppEditSnapshot(app) {
    if (!app || !app.id || !D.save) return;
    try {
      D.save('dsh-replica-app-edit-snapshot', JSON.stringify({
        id: String(app.id),
        name: app.name || '',
        description: app.description || '',
        modules: Array.isArray(app.modules) ? app.modules.slice() : [],
        businessObjects: Array.isArray(app.businessObjects) ? app.businessObjects.slice() : [],
        fields: Array.isArray(app.fields) ? app.fields.slice() : undefined,
        workflow: app.workflow || '',
        creator: app.creator || '',
        department: app.department || '',
        scope: app.scope || '',
        catalog: app.catalog || '',
        pilot: app.pilot || '',
        version: app.version || '',
        revision: Number(app.revision) || 1,
        status: app.status || 'draft',
        icon: app.icon || '',
        tone: app.tone || '',
        type: app.type || app.uiTemplate || '',
        uiTemplate: app.uiTemplate || app.type || ''
      }));
    } catch (e) { /* ignore storage fallback */ }
  }

  function openBuilder(app) {
    if (app && app.name) {
      saveAppEditSnapshot(app);
      var editPrompt = '@应用工匠 继续完善业务应用「' + app.name + '」的页面结构、数据字段与流转规则';
      var targetUrl = 'index.html?summon=build-app&from=apps' +
        (app.id ? '&draft=' + encodeURIComponent(app.id) : '') +
        '&prompt=' + encodeURIComponent(editPrompt);
      location.href = targetUrl;
      return;
    }
    location.href = 'index.html?summon=build-app&from=apps';
  }

  function useApp(app) {
    if (app.status === 'draft') {
      openBuilder(app);
      return;
    }
    var targetId = app.id || app.uiTemplate || 'recruitment-suite';
    location.href = 'application-run.html?app=' + encodeURIComponent(targetId) + '&return=apps';
  }

  function installFromSquare(app) {
    if (!app) return;
    var installed = readJSON('dsh-replica-installed-square-apps');
    if (installed.indexOf(app.id) < 0) {
      installed.push(app.id);
      saveJSON('dsh-replica-installed-square-apps', installed);
    }
    renderCards();
    if (D.toast) D.toast('已将「' + app.name + '」添加到「个人应用」');
  }

  function bind() {
    renderCards();
    if (bound) return;
    bound = true;

    document.addEventListener('click', function (event) {
      var tab = event.target.closest('.application-tab');
      if (tab && tab.dataset.tab) {
        state.tab = tab.dataset.tab;
        renderCards();
        return;
      }

      var pilotBtn = event.target.closest('[data-app-pilot]');
      if (pilotBtn) {
        state.pilot = pilotBtn.dataset.appPilot || '';
        renderCards();
        return;
      }

      var actionEl = event.target.closest('[data-app-action]');
      if (!actionEl) return;
      var action = actionEl.dataset.appAction;
      var app = getApp(actionEl.dataset.appId);

      if (action === 'dialog-close') {
        event.preventDefault();
        closeDialog();
        return;
      }
      if (action === 'view-app' && app) {
        event.preventDefault();
        showDetails(app);
        return;
      }
      if (action === 'use-app' && app) {
        event.preventDefault();
        closeDialog(false);
        useApp(app);
        return;
      }
      if (action === 'continue-app') {
        event.preventDefault();
        closeDialog(false);
        openBuilder(app);
        return;
      }
      if (action === 'create-app') {
        event.preventDefault();
        openBuilder(null);
        return;
      }
      if (action === 'share-enterprise' && window.DSH_ORG_V2) {
        event.preventDefault();
        window.DSH_ORG_V2.openDesensitizeModal(actionEl.dataset.packId || 'pack-personal-weekly', function () {
          state.tab = 'enterprise';
          renderCards();
        });
        return;
      }
      if (action === 'install-square' && app) {
        event.preventDefault();
        installFromSquare(app);
      }
    });

    document.addEventListener('click', function (event) {
      if (event.target && event.target.id === 'application-dialog-backdrop') closeDialog();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && document.getElementById('application-dialog-backdrop')) {
        event.preventDefault();
        closeDialog();
      }
    });

    document.addEventListener('input', function (event) {
      if (event.target && event.target.id === 'application-search') {
        state.query = event.target.value.trim();
        renderCards();
      }
    });

    document.addEventListener('change', function (event) {
      if (!event.target) return;
      if (event.target.id === 'application-status') {
        state.status = event.target.value;
        renderCards();
      }
      if (event.target.id === 'application-sort') {
        state.sort = event.target.value;
        renderCards();
      }
    });

    document.addEventListener('v3:pack-updated', renderCards);
  }

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES['application-center'] = {
    title: '业务应用',
    render: page
  };
  window.DSH_APPLICATION_CENTER = {
    bind: bind,
    refresh: renderCards
  };
}());
