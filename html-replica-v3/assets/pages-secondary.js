(function () {
  'use strict';

  const STORAGE = ((window.DSH && window.DSH.storagePrefix) ? window.DSH.storagePrefix : 'ml-v3-lite:') + 'dsh-replica.secondary.v3';
  const KNOWLEDGE_WORKSPACES = ['人事行政与商城试点', '人事行政部', '商城项目组'];
  const initial = { knowledgeWorkspace: '人事行政与商城试点', libPerms: {} };
  function readSavedFromStorage() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE) || 'null');
      const next = Object.assign({}, initial, parsed && typeof parsed === 'object' ? parsed : {});
      if (!next.libPerms || typeof next.libPerms !== 'object' || Array.isArray(next.libPerms)) next.libPerms = {};
      if (!Array.isArray(next.knowledgeLibraries)) next.knowledgeLibraries = [];
      return next;
    } catch (error) {
      return Object.assign({}, initial, { libPerms: {}, knowledgeLibraries: [] });
    }
  }
  let saved = readSavedFromStorage();
  function reloadSaved() {
    saved = readSavedFromStorage();
    return saved;
  }
  function upsertLibraryIn(target, item) {
    if (!Array.isArray(target.knowledgeLibraries)) target.knowledgeLibraries = [];
    const index = target.knowledgeLibraries.findIndex(function (entry) { return Array.isArray(entry) && entry[0] === item[0]; });
    if (index < 0) target.knowledgeLibraries.push(item);
    else target.knowledgeLibraries[index] = item;
  }
  const STORAGE_LOCK = STORAGE + '.lock';
  function runWithStorageLock(task, onUnavailable) {
    function safeRun() {
      try {
        return task();
      } catch (err) {
        return false;
      }
    }
    function unavailable() {
      notice('当前环境不支持跨标签安全写入锁，更改未保存；请改用 localhost 或 HTTPS 后重试');
      return typeof onUnavailable === 'function' ? onUnavailable() : false;
    }
    if (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function') {
      let ran = false;
      return navigator.locks.request(STORAGE_LOCK, { mode: 'exclusive' }, function () {
        ran = true;
        return safeRun();
      }).catch(function () {
        return ran ? false : unavailable();
      });
    }
    return Promise.resolve(unavailable());
  }
  function commitSaved(mutator) {
    const next = readSavedFromStorage();
    if (typeof mutator === 'function') {
      const abort = mutator(next);
      if (abort === false) return false;
    }
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
    } catch (error) {
      notice('浏览器无法保存更改，请检查存储设置');
      return false;
    }
    saved = next;
    try {
      window.dispatchEvent(new Event('knowledge-data-change'));
    } catch (ignoreEvt) {}
    return true;
  }
  function commitSavedLocked(mutator) {
    return runWithStorageLock(function () {
      return commitSaved(mutator);
    });
  }
  function getCurrentUserRoleId() {
    try {
      const raw = (window.DSH && window.DSH.read && window.DSH.read('dsh-replica.apple-onboarding.v1', 'null')) || localStorage.getItem('ml-v3-lite:dsh-replica.apple-onboarding.v1') || localStorage.getItem('dsh-replica.apple-onboarding.v1') || 'null';
      const prof = JSON.parse(raw);
      return prof && prof.roleId ? prof.roleId : '';
    } catch (e) { return ''; }
  }
  function defaultKnowledgeWorkspaceForRole() {
    return '人事行政与商城试点';
  }
  const state = {
    pluginsTab: 'installed', pluginDetail: null, morePlugins: false,
    taskFilter: 'active', taskSearch: '', selectedTask: null, creatingTask: false,
    taskDetailTab: 'rule', knowledgeTier: 'all', knowledgeSearch: '', knowledgeView: 'overview', knowledgeLibrary: '', knowledgeDoc: '', knowledgeWorkspace: defaultKnowledgeWorkspaceForRole(), knowledgeLibraryTab: 'documents', knowledgeLibrarySearch: '', knowledgeReindexing: {}, knowledgeReindexTimers: {}, knowledgeHealthRunning: false, knowledgeHealthFeedback: '', knowledgeHealthActions: { source: { organization: false, customer: false }, index: false }, knowledgeCreateError: '', knowledgeCreateDraft: null, knowledgeSubmittingCreate: false, knowledgeDocumentError: '', knowledgeDocumentDraft: null, knowledgeSubmittingDoc: false, knowledgeRouteError: '', knowledgeCreateTier: '组织', knowledgeCreatePerm: 'public'
  };
  (function restoreKnowledgeRoute() {
    if (document.body.dataset.page !== 'knowledge') return;
    applyKnowledgeQuery(window.location.search, String(window.location.hash || '').replace(/^#/, ''));
  }());
  function applyKnowledgeQuery(search, hashSearch) {
    const query = new URLSearchParams(search || '');
    const hash = new URLSearchParams(hashSearch || '');
    const library = query.get('library') || hash.get('library');
    const doc = query.get('doc') || hash.get('doc');
    const subtab = query.get('subtab') || hash.get('subtab') || '';
    const workspace = query.get('workspace') || hash.get('workspace');
    if (workspace && KNOWLEDGE_WORKSPACES.indexOf(workspace) >= 0) state.knowledgeWorkspace = workspace;
    if (library) {
      state.knowledgeRoutePending = { library: library, doc: doc || '', subtab: subtab };
    } else {
      state.knowledgeRoutePending = null;
      state.knowledgeRouteError = '';
      state.knowledgeView = 'overview';
      state.knowledgeLibrary = '';
      state.knowledgeDoc = '';
      state.knowledgeLibraryTab = 'documents';
    }
  }
  function syncKnowledgeHistory() {
    if (document.body.dataset.page !== 'knowledge') return;
    try {
      const q = new URLSearchParams();
      if (state.knowledgeView === 'library' && state.knowledgeLibrary) {
        q.set('library', state.knowledgeLibrary);
        if (state.knowledgeLibraryTab && state.knowledgeLibraryTab !== 'documents') {
          q.set('subtab', state.knowledgeLibraryTab);
        }
      } else if (state.knowledgeView === 'document' && state.knowledgeLibrary && state.knowledgeDoc) {
        q.set('library', state.knowledgeLibrary);
        q.set('doc', state.knowledgeDoc);
      }
      const qs = q.toString();
      const href = 'knowledge.html' + (qs ? '?' + qs : '');
      history.replaceState({ kmTab: 'knowledge' }, '', href);
    } catch (ignoreHistory) {}
  }
  function persist() {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(saved));
      try { window.dispatchEvent(new Event('knowledge-data-change')); } catch (ignoreEvt) {}
      return true;
    } catch (error) {
      notice('浏览器无法保存更改，请检查存储设置');
      return false;
    }
  }
  function E(text) { return window.DSH.esc(String(text == null ? '' : text)); }
  function I(name, size) { return window.DSH.icon(name, size || 18); }
  function K(name, size) {
    const s = Number(size) || 20;
    const paths = {
      stack: '<path d="m3 6 7-3 7 3-7 3-7-3Z"/><path d="m3 10 7 3 7-3"/><path d="m3 14 7 3 7-3"/>',
      document: '<path d="M5.4 2.5h5.8l3.4 3.4v10.2a1.3 1.3 0 0 1-1.3 1.3H5.4a1.3 1.3 0 0 1-1.3-1.3V3.8a1.3 1.3 0 0 1 1.3-1.3Z"/><path d="M11.2 2.7v3.2h3.2M6.9 10h6M6.9 13h4.4"/>',
      cube: '<path d="m10 2.5 6.5 3.2v7L10 16l-6.5-3.3v-7L10 2.5Z"/><path d="m3.7 5.8 6.3 3.1 6.3-3.1M10 8.9V16"/>',
      users: '<circle cx="7.4" cy="7.2" r="2.4"/><circle cx="13.8" cy="8.2" r="1.9"/><path d="M3.1 15.2c.5-2.2 2.1-3.4 4.3-3.4s3.8 1.2 4.3 3.4M12.2 12.3c1.9-.3 3.3.6 3.8 2.5"/>',
      shield: '<path d="M10 2.6 15.8 4.9v4.7c0 3.7-2.5 6.8-5.8 7.9-3.3-1.1-5.8-4.2-5.8-7.9V4.9L10 2.6Z"/>',
      lock: '<rect x="4.5" y="9" width="11" height="8" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 6 0V9"/>',
      arrow: '<path d="M4.2 10h11.6M11.4 5.6 15.8 10l-4.4 4.4"/>',
      code: '<path d="m6.2 5-3.2 3 3.2 3M13.8 5l3.2 3-3.2 3M11.5 3.8 8.5 12.2"/>',
      searchdoc: '<path d="M4.5 2.5h6l3 3v5.2"/><path d="M10.5 2.8v3h2.8M6 8h4M6 10.5h2"/><circle cx="12.5" cy="12.5" r="2.7"/><path d="m14.5 14.5 1.8 1.8"/>'
    };
    return '<svg class="icon knowledge-inline-icon" aria-hidden="true" width="' + s + '" height="' + s + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths.stack) + '</svg>';
  }
  function notice(text) {
    let toast = document.querySelector('.secondary-toast');
    if (toast) toast.remove();
    toast = document.createElement('div');
    toast.className = 'secondary-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = text;
    document.body.appendChild(toast);
    window.setTimeout(function () { toast.remove(); }, 3200);
  }
  function head(title, description, actions) {
    return '<header class="page-head secondary-heading"><div><h1>' + title + '</h1>' +
      (description ? '<p>' + description + '</p>' : '') + '</div>' +
      (actions ? '<div class="secondary-heading-actions">' + actions + '</div>' : '') + '</header>';
  }
  function button(text, action, icon, primary, extra) {
    return '<button type="button" class="btn' + (primary ? ' btn-primary' : '') + '" data-action="secondary-' +
      action + '" ' + (extra || '') + '>' + (icon ? I(icon, 15) : '') + '<span>' + text + '</span></button>';
  }
  function chip(text, action, value, active, extra) {
    return '<button type="button" class="secondary-tab' + (active ? ' is-active' : '') +
      '" data-action="secondary-' + action + '" data-value="' + value +
      '" aria-pressed="' + active + '" ' + (extra || '') + '>' + text + '</button>';
  }

  const KNOWLEDGE_SEED = [
    ['商城商品规格与公开售后库', '1,284', '今天 10:05', '正常', '云感人体工学椅 Pro 公开规格说明', '商城 7 天无理由与整机质保服务说明', 'cube', '企业'],
    ['行政休假差旅与例会督办制度库', '1,120', '昨天 16:20', '正常', '员工休假与考勤管理办法（2026现行版）', '跨部门例会行动项督办与差旅标准细则', 'document', '企业'],
    ['人事招聘岗位 JD 与入职制度库', '642', '今天 09:24', '正常', '产品经理岗位说明书 v3（含五维评分标准）', '新员工入职办理与首周带教指引 v2', 'users', '组织'],
    ['商城客诉阶梯赔付内部底线库', '186', '今天 09:40', '正常', '客诉阶梯赔付底线与内部成本核销规则 v2', '大促物流异常补偿审批红线', 'shield', '组织'],
    ['我的项目复盘与常用模板库', '28', '3 天前', '正常', 'Q4 产品路线复盘稿', '周报常用汇报模板', 'lock', '个人']
  ];
  const DEFAULT_LIB_PERMS = {
    '商城商品规格与公开售后库': 'public',
    '行政休假差旅与例会督办制度库': 'public',
    '人事招聘岗位 JD 与入职制度库': 'restricted',
    '商城客诉阶梯赔付内部底线库': 'internal',
    '我的项目复盘与常用模板库': 'restricted'
  };
  const PERM_OPTIONS = {
    public: {
      key: 'public',
      cls: 'is-public',
      label: '允许对外原文引用',
      shortRule: '访问权：全员/外部可见 · 用途：允许智能体直接引用原文与条款出处',
      detail: '适用公开商品规格、通用行政规章。智能体在回答客户或全员咨询时，可直接引用文档原文段落并附上出处。'
    },
    internal: {
      key: 'internal',
      cls: 'is-internal',
      label: '仅限内部推理 · 严禁原文外露',
      shortRule: '访问权：授权角色 · 用途：仅供系统内部辅助判断，对外输出强制敏感字段脱敏',
      detail: '两层保密与引用权限核心红线：适用于客诉赔付底线、成本底价。智能体仅可在内部思考时调用规则判断档位，对外生成的回复强制屏蔽成本价与最高比例原文。'
    },
    restricted: {
      key: 'restricted',
      cls: 'is-restricted',
      label: '仅本人 / 指定部门受控可见',
      shortRule: '访问权：本人或授权部门角色 · 用途：仅限受控任务范围内按需调用',
      detail: '适用于个人项目复盘、岗位评分标准、薪酬与人事档案规范。默认物理隔离，未经授权不可跨范围检索。'
    }
  };
  const KNOWLEDGE_RELATIONS = {
    '商城商品规格与公开售后库': {
      memories: [
        { id: 'gm-8', title: '商城售后回复优先核对公开商品服务说明', rule: '关联索引：优先检索此库公开规格参数并附上条款出处' }
      ],
      agents: [
        { id: 'mall-agent', name: '商城售后助手', role: '参数直引 · 公开售后答复' }
      ]
    },
    '商城客诉阶梯赔付内部底线库': {
      memories: [
        { id: 'gm-8', title: '商城售后回复优先核对公开商品服务说明', rule: '关联索引：命中客诉补偿时先核对公开服务说明，内部调取阶梯底线且严禁向买家外露原文' }
      ],
      agents: [
        { id: 'mall-agent', name: '商城售后助手', role: '内部脱敏推理 · 底线红线拦截' }
      ]
    },
    '人事招聘岗位 JD 与入职制度库': {
      memories: [
        { id: 'gm-3', title: '招聘初筛要保留原文依据', rule: '关联索引：初筛产品经理简历时自动调取《产品经理岗位说明书 v3》五维权重' },
        { id: 'gm-7', title: '面试记录按项目经历、依据、待核实三栏整理', rule: '关联索引：整理候选人面试记录时对照岗位说明书区分事实依据与待核实项' }
      ],
      agents: [
        { id: 'recruiter', name: '招聘助理', role: '简历五维初筛 · 原文段落溯源' },
        { id: 'onboarding', name: '入职助理', role: 'T-3 材料核查 · 首周导师带教' }
      ]
    },
    '行政休假差旅与例会督办制度库': {
      memories: [
        { id: 'gm-6', title: '年假答复需先核对累计工龄与剩余天数', rule: '关联索引：解答休假咨询时调取《员工休假与考勤管理办法（2026现行版）》' },
        { id: 'gm-4', title: '会议行动项写明负责人和期限', rule: '关联索引：整理纪要时对照《跨部门例会行动项督办与差旅标准细则》四要素' }
      ],
      agents: [
        { id: 'policy', name: '制度助手', role: '现行制度检索 · 原文条款引用' },
        { id: 'secretary', name: '会议秘书', role: '纪要提炼 · 缺项追问督办' }
      ]
    },
    '我的项目复盘与常用模板库': {
      memories: [],
      agents: [],
      scopeNote: '仅本人可见'
    }
  };
  function getLibPerm(libName) {
    if (saved.libPerms && saved.libPerms[libName]) return saved.libPerms[libName];
    return DEFAULT_LIB_PERMS[libName] || 'public';
  }
  function getLibPermMeta(libName) {
    var key = getLibPerm(libName);
    return PERM_OPTIONS[key] || PERM_OPTIONS.public;
  }
  function setLibPerm(libName, permKey) {
    if (!PERM_OPTIONS[permKey]) return Promise.resolve(false);
    return commitSavedLocked(function (next) {
      next.libPerms[libName] = permKey;
    });
  }
  function cycleLibPerm(libName) {
    var order = ['public', 'internal', 'restricted'];
    var nextPerm = '';
    return commitSavedLocked(function (next) {
      var cur = (next.libPerms && next.libPerms[libName]) || DEFAULT_LIB_PERMS[libName] || 'public';
      nextPerm = order[(order.indexOf(cur) + 1) % order.length];
      next.libPerms[libName] = nextPerm;
    }).then(function (ok) {
      return ok ? nextPerm : '';
    });
  }
  function renderLibPermBadge(libName) {
    var meta = getLibPermMeta(libName);
    return '<span class="km-perm-pill ' + meta.cls + '">' + E(meta.label) + '</span>';
  }
  function renderKmHubBar(extraActions) {
    var libCount = knowledgeVisibleLibraries().length;
    var defaultActions =
      '<button type="button" class="km-btn km-btn-primary" data-action="secondary-knowledge-create" data-mode="manual">' +
        I('plus', 15) + '<span>新建资料库</span>' +
      '</button>';
    if (window.DSH_ORG_V2 && typeof window.DSH_ORG_V2.renderKmShellTop === 'function') {
      return window.DSH_ORG_V2.renderKmShellTop({
        activeTab: 'knowledge',
        subtitle: '统一管理企业资料、业务记忆与消息接入',
        counts: { libCount: libCount },
        actionsHtml: extraActions !== undefined ? extraActions : defaultActions
      });
    }
    return '';
  }
  const KNOWLEDGE_DOC_META = {
    '云感人体工学椅 Pro 公开规格说明': ['文本文档 · 商城公开库', '今天 10:05', '铝合金五星脚日常承重 150kg（静压测试 1136kg），整机 3 年质保，允许客服智能体直接向外部买家原文引用。', '98%'],
    '商城 7 天无理由与整机质保服务说明': ['PDF · 商城公开库', '昨天 15:20', '明确 7 天无理由退换条件、质保期内核心部件免费上门换新服务标准。', '96%'],
    '客诉阶梯赔付底线与内部成本核销规则 v2': ['DOCX · 商城内控底线库', '今天 09:40', '【两层保密与引用权限核心管控文档】单件出厂成本 460 元；一级轻微外箱挤压可免审发 20 元关怀券；二级配件划痕最高补偿上限 15%。仅供智能体内部判断补偿档位，严禁向外部买家泄露成本与上限比例原文。', '100%'],
    '大促物流异常补偿审批红线': ['PDF · 商城内控底线库', '周三 11:30', '现金退赔超过 100 元或疑似批量恶意索赔时，强制冻结自动承诺并挂起转售后主管裁决。', '95%'],
    '产品经理岗位说明书 v3（含五维评分标准）': ['DOCX · 人事制度库', '今天 09:24', '定义高级产品经理职责、B端闭环经历要求及五维初筛评分权重（专业30%·项目30%·经验20%·教育10%·协作10%）。', '94%'],
    '新员工入职办理与首周带教指引 v2': ['PDF · 人事制度库', '周一 10:12', '涵盖到岗前 T-3 日材料齐套核验、IT 设备清单与首周 5 天导师带教计划标准流程。', '92%'],
    '员工休假与考勤管理办法（2026现行版）': ['PDF · 行政制度库', '昨天 16:20', '规定年假资格、累计工作年限核对规则及直属负责人排班审批路径。', '96%'],
    '跨部门例会行动项督办与差旅标准细则': ['DOCX · 行政制度库', '周一 10:12', '明确会议纪要「决议-待办-唯一负责人-截止期」四要素规范及各职级差旅住宿标准。', '91%'],
    'Q4 产品路线复盘稿': ['Markdown · 个人资料库', '3 天前', '梳理 Q4 产品关键里程碑、核心指标达成复盘、需求延误根因与下季度优先级调整建议，仅本人可见与调用。', '100%'],
    '周报常用汇报模板': ['DOCX · 个人资料库', '上周', '沉淀「结论先行 · 进展明细 · 风险与阻塞 · 下周计划」四段式汇报结构，便于智能体按个人习惯快速起草周报。', '98%']
  };
  function knowledgeLibrariesFrom(source) {
    const custom = source && Array.isArray(source.knowledgeLibraries) ? source.knowledgeLibraries : [];
    const overrides = {};
    custom.forEach(function (item) { if (Array.isArray(item) && item[0]) overrides[item[0]] = item; });
    const seedNames = KNOWLEDGE_SEED.map(function (item) { return item[0]; });
    return KNOWLEDGE_SEED.map(function (item) { return overrides[item[0]] || item; }).concat(custom.filter(function (item) { return Array.isArray(item) && seedNames.indexOf(item[0]) < 0; })).map(function (item) {
      let normalized = item;
      // An empty custom library has no work for the indexer. Treat old mock
      // records that were created with a transient processing status as ready.
      if (normalized[3] === '处理中' && knowledgeLibraryDocs(normalized).length === 0) {
        normalized = normalized.slice(); normalized[3] = '正常';
      }
      if (normalized[0] === '商城客诉阶梯赔付内部底线库' && normalized[6] === 'document') {
        normalized = normalized === item ? normalized.slice() : normalized;
        normalized[6] = 'shield';
      }
      return normalized;
    });
  }
  function knowledgeLibraries() {
    return knowledgeLibrariesFrom(saved);
  }
  function knowledgeLibraryExistsIn(source, name) {
    return knowledgeLibrariesFrom(source).some(function (item) { return item[0].toLowerCase() === name.toLowerCase(); });
  }
  function mutableKnowledgeLibraryFrom(source, name) {
    const current = knowledgeLibrariesFrom(source).find(function (item) { return item[0] === name; }) || null;
    if (!current) return null;
    const copy = current.slice();
    copy[10] = knowledgeLibraryWorkspace(current);
    copy[11] = knowledgeLibraryDocs(current).map(function (doc) { return Object.assign({}, doc); });
    return copy;
  }
  function knowledgeLibraryWorkspace(library) {
    if (!Array.isArray(library)) return '人事行政与商城试点';
    if (library[10]) return library[10];
    return ({
      '商城商品规格与公开售后库': '商城项目组',
      '商城客诉阶梯赔付内部底线库': '商城项目组',
      '人事招聘岗位 JD 与入职制度库': '人事行政部',
      '行政休假差旅与例会督办制度库': '人事行政部',
      '我的项目复盘与常用模板库': '人事行政与商城试点'
    }[library[0]] || '人事行政与商城试点');
  }
  function knowledgeDocumentRecord(name, library, index) {
    const meta = KNOWLEDGE_DOC_META[name] || ['文档', library[2], '组织业务资料，供团队检索和引用。', '—'];
    return { id: 'seed-' + library[0] + '-' + index, title: name, source: meta[0].split(' · ')[0], updated: meta[1], summary: meta[2], coverage: meta[3], status: '已索引' };
  }
  function knowledgeLibraryDocs(library) {
    if (!Array.isArray(library)) return [];
    if (Array.isArray(library[11])) {
      return library[11].filter(Boolean).map(function (doc, index) {
        if (typeof doc === 'string') return knowledgeDocumentRecord(doc, library, index);
        return Object.assign({ id: 'doc-' + index, title: '未命名文档', source: '手动录入', updated: library[2], summary: '组织业务资料，供团队检索和引用。', coverage: '—', status: '已索引' }, doc);
      }).filter(function (doc) { return doc.title && doc.title.trim(); });
    }
    return [library[4], library[5]].filter(function (doc) {
      return typeof doc === 'string' && doc.trim() && doc !== '—' && doc !== '待添加首个文档';
    }).map(function (doc, index) { return knowledgeDocumentRecord(doc, library, index); });
  }
  function knowledgeLibraryCount(library) {
    const parsed = Number(String(Array.isArray(library) ? library[1] : '').replace(/,/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    return knowledgeLibraryDocs(library).length;
  }
  function knowledgeSearchText(library) {
    const tierAlias = library[7] === '企业' ? '公司共享' : (library[7] === '个人' ? '个人资料' : '部门受控');
    return [library[0], library[2], library[3], library[7], tierAlias, library[8], library[9]].concat(knowledgeLibraryDocs(library).map(function (doc) { return doc.title + ' ' + (doc.source || '') + ' ' + (doc.summary || ''); })).join(' ').toLowerCase();
  }
  function knowledgeVisibleLibraries() {
    const workspace = state.knowledgeWorkspace;
    return knowledgeLibraries().filter(function (library) {
      const libraryWorkspace = knowledgeLibraryWorkspace(library);
      return workspace === '人事行政与商城试点' || libraryWorkspace === '人事行政与商城试点' || libraryWorkspace === workspace;
    });
  }
  function knowledgeLibraryByName(name) {
    return knowledgeLibraries().find(function (item) { return item[0] === name; }) || null;
  }
  function knowledgeDocMeta(name, library) {
    const libName = Array.isArray(library) ? library[0] : '';
    const permMeta = getLibPermMeta(libName);
    const meta = KNOWLEDGE_DOC_META[name];
    if (meta) {
      const baseSource = String(meta[0] || '文档').split('（')[0];
      return [baseSource + '（' + permMeta.label + '）', meta[1], meta[2], meta[3], '已索引'];
    }
    const doc = knowledgeLibraryDocs(library).find(function (item) { return item.title === name; });
    if (doc) return [doc.source + ' · ' + libName + '（' + permMeta.label + '）', doc.updated || library[2], doc.summary || '组织业务资料，供团队检索和引用。', doc.coverage || '—', doc.status || '已索引'];
    return ['文档 · ' + libName + '（' + permMeta.label + '）', library[2], '组织业务资料，供团队检索和引用。', '—', '已索引'];
  }
  function knowledgeDocRecord(name, library) {
    return knowledgeLibraryDocs(library).find(function (item) { return item.title === name; }) || { title: name, source: '工作区文档', updated: library[2], summary: '组织业务资料，供团队检索和引用。', coverage: '—', status: '已索引', body: '' };
  }
  function knowledgeLibraryExists(name) {
    return knowledgeLibraries().some(function (item) { return item[0].toLowerCase() === name.toLowerCase(); });
  }
  function saveKnowledgeLibrary(item) {
    if (!Array.isArray(saved.knowledgeLibraries)) saved.knowledgeLibraries = [];
    const index = saved.knowledgeLibraries.findIndex(function (entry) { return Array.isArray(entry) && entry[0] === item[0]; });
    if (index < 0) saved.knowledgeLibraries.push(item);
    else saved.knowledgeLibraries[index] = item;
  }
  function mutableKnowledgeLibrary(name) {
    const current = knowledgeLibraryByName(name);
    if (!current) return null;
    const copy = current.slice();
    copy[10] = knowledgeLibraryWorkspace(current);
    copy[11] = knowledgeLibraryDocs(current).map(function (doc) { return Object.assign({}, doc); });
    return copy;
  }
  function knowledgeBackButton(action, label) {
    return '<button class="secondary-back" type="button" data-action="secondary-' + action + '">' + I('chevron-left-outline', 17) + E(label || '企业知识') + '</button>';
  }
  function knowledgeReindexKey(type, library, doc) {
    return type + ':' + library + (doc ? '::' + doc : '');
  }
  function knowledgeReindexButton(label, action, key, primary) {
    const running = Boolean(state.knowledgeReindexing[key]);
    return button(running ? '索引中…' : label, action, running ? 'clock-outline' : 'refresh', primary, 'data-reindex-key="' + E(key) + '"' + (running ? ' disabled aria-busy="true"' : ''));
  }
  function knowledgeSourceResolved(issue) {
    const source = state.knowledgeHealthActions && state.knowledgeHealthActions.source;
    return Boolean(source && source[issue]);
  }
  function knowledgeSourceResolvedAny() {
    return knowledgeSourceResolved('organization') || knowledgeSourceResolved('customer');
  }
  function knowledgeLibraryHasIndexing(library) {
    return knowledgeLibraryDocs(library).some(function (doc) { return doc.status === '索引中'; });
  }
  function knowledgeSetLibraryIndexing(name, documentName) {
    return commitSavedLocked(function (next) {
      const library = mutableKnowledgeLibraryFrom(next, name);
      if (!library) return false;
      const docs = knowledgeLibraryDocs(library);
      docs.forEach(function (doc) {
        if (!documentName || doc.title === documentName) doc.status = '索引中';
      });
      library[11] = docs;
      library[3] = '处理中';
      library[2] = '刚刚';
      upsertLibraryIn(next, library);
    });
  }
  function knowledgeFinishIndexing(name, documentName) {
    return commitSavedLocked(function (next) {
      const library = mutableKnowledgeLibraryFrom(next, name);
      if (!library) return false;
      const docs = knowledgeLibraryDocs(library);
      docs.forEach(function (doc) {
        if (!documentName || doc.title === documentName) doc.status = '已索引';
      });
      library[11] = docs;
      library[3] = knowledgeLibraryHasIndexing(library) ? '处理中' : '正常';
      upsertLibraryIn(next, library);
    });
  }
  function syncKnowledgeLibraryDetailInPlace(libraryName) {
    if (state.knowledgeView !== 'library' || state.knowledgeLibrary !== libraryName) return false;
    const listNode = document.querySelector('[data-km-lib-doc-list]');
    const library = knowledgeLibraryByName(libraryName);
    if (!listNode || !library) return false;
    listNode.innerHTML = renderKnowledgeLibraryDocsHtml(library);
    const healthNode = document.querySelector('.knowledge-detail-heading .knowledge-health');
    if (healthNode) {
      healthNode.classList.toggle('is-working', library[3] === '处理中');
      healthNode.innerHTML = '<i></i>' + E(library[3]);
    }
    const reindexBtn = document.querySelector('[data-action="secondary-knowledge-reindex"]');
    const reindexKey = knowledgeReindexKey('library', libraryName);
    if (reindexBtn) {
      const running = Boolean(state.knowledgeReindexing[reindexKey]);
      reindexBtn.disabled = running;
      if (running) reindexBtn.setAttribute('aria-busy', 'true');
      else reindexBtn.removeAttribute('aria-busy');
      reindexBtn.innerHTML = I(running ? 'clock-outline' : 'refresh', 15) + '<span>' + (running ? '索引中…' : '更新索引') + '</span>';
    }
    return true;
  }
  function openLibPermModal(libName) {
    const current = getLibPerm(libName);
    const keys = ['public', 'internal', 'restricted'];
    const optionsHtml = '<input type="hidden" name="library" value="' + E(libName) + '"><div class="km-perm-options">' +
      keys.map(function (key) {
        const opt = PERM_OPTIONS[key];
        const checked = current === key ? ' checked' : '';
        return '<label class="km-perm-option">' +
          '<input type="radio" name="perm" value="' + E(key) + '"' + checked + '>' +
          '<span class="km-perm-option-body">' +
            '<strong>' + E(opt.label) + '</strong>' +
            '<small class="km-perm-short-rule">' + E(opt.shortRule) + '</small>' +
            '<small>' + E(opt.detail) + '</small>' +
          '</span>' +
        '</label>';
      }).join('') +
    '</div>';
    modal(
      '配置资料库两层保密与引用权限',
      '为「' + E(libName) + '」设置访问范围与智能体调用边界（记忆在上索引定位，资料在下严格遵循两层保密与引用权限）：',
      optionsHtml,
      '保存权限策略',
      'knowledge-perm'
    );
  }
  const KL_SECTIONS = [
    {
      filterKey: 'enterprise',
      tier: '企业',
      title: '公司共享',
      note: '全员可查 · 允许智能体直接引用原文',
      hasGhostCreate: false
    },
    {
      filterKey: 'organization',
      tier: '组织',
      title: '部门受控',
      note: '仅授权部门可见 · 内部底线严禁对外暴露',
      hasGhostCreate: false
    },
    {
      filterKey: 'personal',
      tier: '个人',
      title: '个人资料',
      note: '仅本人可见 · 沉淀个人项目素材与常用模板',
      hasGhostCreate: true
    }
  ];
  function libraryIconMeta(item) {
    const name = Array.isArray(item) ? item[0] : '';
    const tier = Array.isArray(item) ? item[7] : '';
    let iconName = (Array.isArray(item) && item[6]) || 'document';
    if (name === '商城客诉阶梯赔付内部底线库' && iconName === 'document') {
      iconName = 'shield';
    }
    let tone = 'is-sky';
    if (iconName === 'cube') tone = 'is-sky';
    else if (iconName === 'users') tone = 'is-indigo';
    else if (iconName === 'shield') tone = 'is-amber';
    else if (iconName === 'lock') tone = 'is-purple';
    else if (tier === '个人') tone = 'is-purple';
    else if (tier === '组织') tone = 'is-indigo';
    else tone = 'is-mint';
    return { icon: iconName, tone: tone };
  }
  function formatLibraryUpdatedLabel(raw) {
    const text = String(raw || '').trim();
    if (!text) return '近期更新';
    if (text.startsWith('今天')) return '今天更新';
    if (text.startsWith('昨天')) return '昨天更新';
    if (text === '刚刚') return '刚刚更新';
    if (text.endsWith('更新')) return text;
    return text + '更新';
  }
  function libraryFooterScopeLabel(item, rel) {
    if (item[7] === '个人') return (rel && rel.scopeNote) || '仅本人可见';
    if (rel && Array.isArray(rel.agents) && rel.agents.length > 0) {
      return rel.agents.length + ' 位智能体';
    }
    return (rel && rel.scopeNote) || '按权限调用';
  }
  function renderKnowledgeLibraryCard(item) {
    const docs = knowledgeLibraryDocs(item);
    const rel = KNOWLEDGE_RELATIONS[item[0]] || { memories: [], agents: [] };
    const iconMeta = libraryIconMeta(item);
    const docCountText = knowledgeLibraryCount(item).toLocaleString('en-US') + ' 份文档';
    const updatedText = formatLibraryUpdatedLabel(item[2]);
    const docSummary = docs.length
      ? docs.slice(0, 2).map(function (doc) { return doc.title; }).join(' · ')
      : '暂未添加文档 · 点击进入上传资料';
    const scopeLabel = libraryFooterScopeLabel(item, rel);
    return '<article class="kl-card" role="button" tabindex="0" data-action="secondary-knowledge-library" data-library="' + E(item[0]) + '" aria-label="' + E(item[0] + '，' + docCountText + '，' + updatedText + '，点击查看详情') + '">' +
      '<div class="kl-card-top">' +
        '<span class="kl-card-icon ' + iconMeta.tone + '" aria-hidden="true">' + K(iconMeta.icon, 21) + '</span>' +
        '<div class="kl-card-main">' +
          '<h3 class="kl-card-title" title="' + E(item[0]) + '">' + E(item[0]) + '</h3>' +
          '<p class="kl-card-meta">' + E(docCountText) + ' · ' + E(updatedText) + '</p>' +
        '</div>' +
        '<span class="kl-card-arrow" aria-hidden="true">' + K('arrow', 16) + '</span>' +
      '</div>' +
      '<div class="kl-card-foot">' +
        '<div class="kl-card-docs" title="' + E(docSummary) + '">' +
          K('document', 14) +
          '<span>' + E(docSummary) + '</span>' +
        '</div>' +
        '<span class="kl-card-scope">' + E(scopeLabel) + '</span>' +
      '</div>' +
    '</article>';
  }
  function renderPersonalGhostCard() {
    return '<button type="button" class="kl-ghost-card" data-action="secondary-knowledge-create" data-mode="manual" data-preset-tier="个人" data-preset-perm="restricted">' +
      '<span class="kl-ghost-plus" aria-hidden="true">' + I('plus', 17) + '</span>' +
      '<strong class="kl-ghost-title">新建个人资料库</strong>' +
      '<span class="kl-ghost-desc">上传本地文档或整理个人参考资料</span>' +
    '</button>';
  }
  function renderKnowledgeSectionsHtml() {
    const libraries = knowledgeVisibleLibraries();
    const query = state.knowledgeSearch.trim().toLowerCase();
    const activeTier = state.knowledgeTier;
    const targetSections = activeTier === 'all'
      ? KL_SECTIONS
      : KL_SECTIONS.filter(function (sec) { return sec.filterKey === activeTier; });

    let totalMatched = 0;
    const renderedSections = [];

    targetSections.forEach(function (sec) {
      const items = libraries.filter(function (item) {
        if (item[7] !== sec.tier) return false;
        return !query || knowledgeSearchText(item).includes(query);
      });
      totalMatched += items.length;
      if (query && items.length === 0) return;

      const cardsHtml = items.map(renderKnowledgeLibraryCard).join('') +
        (sec.hasGhostCreate ? renderPersonalGhostCard() : '');

      if (!cardsHtml) {
        renderedSections.push(
          '<section class="kl-section" aria-label="' + E(sec.title) + '">' +
            '<header class="kl-section-head">' +
              '<div class="kl-section-title-group">' +
                '<h2 class="kl-section-title">' + E(sec.title) + '</h2>' +
                '<span class="kl-section-count">0</span>' +
                '<span class="kl-section-note">' + E(sec.note) + '</span>' +
              '</div>' +
            '</header>' +
            '<div class="kl-empty-inline">该分组暂无资料库</div>' +
          '</section>'
        );
        return;
      }

      renderedSections.push(
        '<section class="kl-section" aria-label="' + E(sec.title) + '">' +
          '<header class="kl-section-head">' +
            '<div class="kl-section-title-group">' +
              '<h2 class="kl-section-title">' + E(sec.title) + '</h2>' +
              '<span class="kl-section-count">' + items.length + '</span>' +
              '<span class="kl-section-note">' + E(sec.note) + '</span>' +
            '</div>' +
          '</header>' +
          '<div class="kl-grid">' + cardsHtml + '</div>' +
        '</section>'
      );
    });

    if (query && totalMatched === 0) {
      return '<div class="kl-empty-state" role="status">' +
        '<span class="kl-empty-icon" aria-hidden="true">' + I('search', 20) + '</span>' +
        '<strong>未找到匹配的资料库或文档</strong>' +
        '<p>没有与「' + E(state.knowledgeSearch.trim()) + '」匹配的内容，可以尝试其他关键词或清除搜索条件。</p>' +
        '<button type="button" class="kl-empty-reset" data-action="secondary-knowledge-search-clear">清除搜索</button>' +
      '</div>';
    }

    return renderedSections.join('');
  }
  function updateKnowledgeOverviewSections() {
    const container = document.querySelector('[data-km-lib-sections]');
    if (!container) return;
    container.innerHTML = renderKnowledgeSectionsHtml();
    const clearBtn = document.querySelector('.kl-search-clear[data-action="secondary-knowledge-search-clear"]');
    if (clearBtn) {
      clearBtn.hidden = !state.knowledgeSearch.trim();
    }
  }
  function renderKnowledgeLibraryDocsHtml(library) {
    const docs = knowledgeLibraryDocs(library);
    const query = (state.knowledgeLibrarySearch || '').trim().toLowerCase();
    const visibleDocs = docs.filter(function (doc) {
      return !query || doc.title.toLowerCase().includes(query) || String(doc.source || '').toLowerCase().includes(query);
    });
    const permMeta = getLibPermMeta(library[0]);
    if (visibleDocs.length) {
      return visibleDocs.map(function (doc) {
        return '<button class="knowledge-document-list-row" type="button" data-action="secondary-knowledge-doc" data-library="' + E(library[0]) + '" data-name="' + E(doc.title) + '">' +
          '<span class="knowledge-card-icon">' + K('document', 18) + '</span>' +
          '<span><strong>' + E(doc.title) + '</strong><small>' + E(doc.source || '工作区文档') + ' · ' + E(permMeta.label) + ' · 更新于 ' + E(doc.updated || library[2]) + '</small></span>' +
          I('chevron-right', 15) +
        '</button>';
      }).join('');
    }
    if (docs.length) return '<p class="knowledge-empty">没有匹配的文档</p>';
    return '<div class="knowledge-empty knowledge-empty-action"><strong>这个资料库还没有文档</strong><span>添加文档后，系统会自动建立分段索引。</span><button class="btn" type="button" data-action="secondary-knowledge-add-document" data-library="' + E(library[0]) + '">' + I('plus', 14) + '<span>添加文档</span></button></div>';
  }
  function updateKnowledgeLibraryDocsList() {
    const listNode = document.querySelector('[data-km-lib-doc-list]');
    const library = knowledgeLibraryByName(state.knowledgeLibrary);
    if (!listNode || !library) return;
    listNode.innerHTML = renderKnowledgeLibraryDocsHtml(library);
  }
  function knowledgeOverview() {
    const hasSearch = Boolean(state.knowledgeSearch.trim());
    return '<section class="page-content secondary-page secondary-knowledge km-bento-page kl-overview-page" data-secondary-page="knowledge">' +
      renderKmHubBar() +
      (state.knowledgeRouteError ? '<p class="knowledge-inline-feedback" role="alert">' + E(state.knowledgeRouteError) + '</p>' : '') +
      '<div class="kl-toolbar">' +
        '<div class="kl-filter-pills" role="tablist" aria-label="资料库层级筛选">' +
          [
            ['all', '全部'],
            ['enterprise', '公司共享'],
            ['organization', '部门受控'],
            ['personal', '个人资料']
          ].map(function (tab) {
            const active = state.knowledgeTier === tab[0];
            return '<button type="button" role="tab" class="kl-filter-pill' + (active ? ' is-active' : '') + '" data-action="secondary-knowledge-tier" data-value="' + tab[0] + '" aria-selected="' + active + '" aria-pressed="' + active + '">' + tab[1] + '</button>';
          }).join('') +
        '</div>' +
        '<label class="kl-search-capsule">' +
          I('search', 14) +
          '<input type="search" data-secondary-search="knowledge" value="' + E(state.knowledgeSearch) + '" placeholder="搜索资料库或文档…" aria-label="搜索企业资料库">' +
          '<button type="button" class="kl-search-clear" data-action="secondary-knowledge-search-clear" aria-label="清空搜索"' + (hasSearch ? '' : ' hidden') + '>' + I('close-outline', 13) + '</button>' +
        '</label>' +
      '</div>' +
      '<div class="kl-sections" data-km-lib-sections>' +
        renderKnowledgeSectionsHtml() +
      '</div>' +
    '</section>';
  }
  function knowledgeLibraryDetail() {
    const library = knowledgeLibraryByName(state.knowledgeLibrary);
    if (!library) { state.knowledgeView = 'overview'; state.knowledgeLibrary = ''; return knowledgeOverview(); }
    const docs = knowledgeLibraryDocs(library);
    const hasDocuments = docs.length > 0;
    const tab = state.knowledgeLibraryTab || 'documents';
    const permMeta = getLibPermMeta(library[0]);
    const rel = KNOWLEDGE_RELATIONS[library[0]] || { memories: [], agents: [] };
    const iconMeta = libraryIconMeta(library);
    const defaultAgentText = library[7] === '个人' ? '仅本人可见' : '全员助手';

    const settingsBody = '<section class="knowledge-detail-card">' +
      '<div class="knowledge-detail-card-head"><h2>两层保密与引用权限</h2><button type="button" class="km-perm-config-btn" data-action="secondary-knowledge-perm-open" data-library="' + E(library[0]) + '">' + I('shield-outline', 13) + '<span>修改两层权限</span></button></div>' +
      '<div class="knowledge-setting-row"><span>当前两层保密与引用权限</span><strong>' + renderLibPermBadge(library[0]) + '</strong></div>' +
      '<div class="knowledge-setting-row"><span>访问与引用细则</span><strong>' + E(permMeta.detail) + '</strong></div>' +
      '<div class="knowledge-setting-row"><span>索引方式</span><strong>' + E(library[9] || '每 30 分钟自动同步') + '</strong></div>' +
      '<div class="knowledge-setting-row"><span>所属工作区</span><strong>' + E(knowledgeLibraryWorkspace(library)) + '</strong></div>' +
      '<div class="knowledge-setting-row"><span>分段与溯源策略</span><strong>按章节与条款分段 · 强制保留段落出处锚点</strong></div>' +
      (library[8] ? '<div class="knowledge-setting-row"><span>知识库说明</span><strong>' + E(library[8]) + '</strong></div>' : '') +
    '</section>';

    const citationsBody = '<section class="knowledge-detail-card">' +
      '<h2>关联引用（企业记忆 ↔ 企业资料库）</h2>' +
      '<div class="knowledge-citation-meter"><strong>' + (hasDocuments ? '94%' : '—') + '</strong><span>' + (hasDocuments ? '智能体先匹配「企业记忆」中的业务经验与项目约定，再关联调取本资料库中的受控条款' : '添加文档后显示引用覆盖率') + '</span></div>' +
      '<h3 style="margin:18px 0 8px;font-size:14px;font-weight:600">关联的企业记忆</h3>' +
      (rel.memories.length ? '<div class="km-rel-list">' + rel.memories.map(function (m) {
        return '<div class="km-rel-item">' +
          '<div class="km-rel-item-main"><strong>' + E(m.title) + '</strong><small>' + E(m.rule) + '</small></div>' +
          '<a class="km-rel-link" href="knowledge.html?tab=memory&id=' + encodeURIComponent(m.id) + '">在企业记忆中核对 ↗</a>' +
        '</div>';
      }).join('') + '</div>' : '<p class="knowledge-detail-muted">暂未绑定特定的企业记忆条目</p>') +
      '<h3 style="margin:20px 0 8px;font-size:14px;font-weight:600">授权调用的智能体</h3>' +
      (rel.agents.length ? '<div class="km-rel-list">' + rel.agents.map(function (a) {
        return '<div class="km-rel-item">' +
          '<div class="km-rel-item-main"><strong>' + E(a.name) + '</strong><small>调用模式：' + E(a.role) + ' · 遵循「' + E(permMeta.label) + '」策略</small></div>' +
          '<a class="km-rel-link" href="agents.html">查看智能体 ↗</a>' +
        '</div>';
      }).join('') + '</div>' : '<p class="knowledge-detail-muted">' + (library[7] === '个人' ? '仅本人可见 · 仅在本人发起的任务中按需检索调用' : '当前工作区授权的智能体均可按权限调用') + '</p>') +
    '</section>';

    const documentsBody = '<section class="knowledge-detail-card">' +
      '<div class="knowledge-detail-toolbar">' +
        '<label class="knowledge-search"><span>' + I('search', 16) + '</span><input type="search" data-secondary-search="knowledge-library" value="' + E(state.knowledgeLibrarySearch || '') + '" placeholder="搜索此资料库中的文档或条款…" aria-label="搜索此资料库"></label>' +
        '<button class="btn" type="button" data-action="secondary-knowledge-add-document" data-library="' + E(library[0]) + '">' + I('plus', 14) + '<span>添加文档</span></button>' +
      '</div>' +
      '<div class="knowledge-document-list" data-km-lib-doc-list>' +
        renderKnowledgeLibraryDocsHtml(library) +
      '</div>' +
    '</section>';

    const body = tab === 'settings' ? settingsBody : tab === 'citations' ? citationsBody : documentsBody;
    const reindexKey = knowledgeReindexKey('library', library[0]);
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' +
      renderKmHubBar() +
      knowledgeBackButton('knowledge-library-back', '返回企业资料库列表') +
      '<header class="knowledge-detail-heading">' +
        '<div class="knowledge-card-icon kl-card-icon ' + iconMeta.tone + '">' + K(iconMeta.icon, 24) + '</div>' +
        '<div>' +
          '<div class="knowledge-detail-title-line">' +
            '<h1>' + E(library[0]) + '</h1>' +
            renderLibPermBadge(library[0]) +
            '<span class="knowledge-health ' + (library[3] === '处理中' ? 'is-working' : '') + '"><i></i>' + E(library[3]) + '</span>' +
          '</div>' +
          '<p>' + E(library[7] || '组织') + '级资料库 · 归属：' + E(knowledgeLibraryWorkspace(library)) + ' · 最近更新 ' + E(library[2]) + '</p>' +
        '</div>' +
        '<div class="knowledge-detail-actions">' +
          '<button type="button" class="btn" data-action="secondary-knowledge-perm-open" data-library="' + E(library[0]) + '">' + I('shield-outline', 14) + '<span>配置两层权限</span></button>' +
          (hasDocuments ? knowledgeReindexButton('更新索引', 'knowledge-reindex', reindexKey, false) : '<span class="knowledge-detail-muted">添加文档后可索引</span>') +
        '</div>' +
      '</header>' +
      '<div class="knowledge-detail-stats">' +
        '<div><small>文档与条款总数</small><strong>' + E(knowledgeLibraryCount(library).toLocaleString('en-US')) + '</strong></div>' +
        '<div><small>关联记忆引用数</small><strong>' + E(String(rel.memories.length)) + ' 条记忆</strong></div>' +
        '<div><small>授权调用的智能体</small><strong>' + E(rel.agents.map(function (a) { return a.name; }).join('、') || defaultAgentText) + '</strong></div>' +
      '</div>' +
      '<nav class="knowledge-detail-tabs" aria-label="知识库详情标签">' +
        chip('文档列表 (' + docs.length + ')', 'knowledge-library-tab', 'documents', tab === 'documents') +
        chip('关联引用与授权 (' + (rel.memories.length + rel.agents.length) + ')', 'knowledge-library-tab', 'citations', tab === 'citations') +
        chip('两层权限与索引设置', 'knowledge-library-tab', 'settings', tab === 'settings') +
      '</nav>' +
      body +
    '</section>';
  }
  function knowledgeDocumentDetail() {
    const library = knowledgeLibraryByName(state.knowledgeLibrary);
    if (!library) { state.knowledgeView = 'overview'; state.knowledgeLibrary = ''; state.knowledgeDoc = ''; return knowledgeOverview(); }
    const meta = knowledgeDocMeta(state.knowledgeDoc, library);
    const doc = knowledgeDocRecord(state.knowledgeDoc, library);
    const permMeta = getLibPermMeta(library[0]);
    const rel = KNOWLEDGE_RELATIONS[library[0]] || { memories: [], agents: [] };
    const reindexKey = knowledgeReindexKey('document', library[0], state.knowledgeDoc);
    const body = doc.body || doc.summary || '本文记录了团队在该业务场景中的目标、流程和关键决策，便于成员快速检索相关背景并复用经过验证的方法。';
    const defaultAgentText = library[7] === '个人' ? '仅本人可见' : '工作区智能体';
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' +
      renderKmHubBar() +
      knowledgeBackButton('knowledge-document-back', library[0]) +
      '<header class="knowledge-detail-heading">' +
        '<div class="knowledge-card-icon">' + K('document', 24) + '</div>' +
        '<div>' +
          '<div class="knowledge-detail-title-line"><h1>' + E(state.knowledgeDoc) + '</h1>' + renderLibPermBadge(library[0]) + '</div>' +
          '<p>' + E(meta[0]) + ' · 更新于 ' + E(meta[1]) + '</p>' +
        '</div>' +
        '<div class="knowledge-detail-actions">' +
          '<button type="button" class="btn" data-action="secondary-knowledge-perm-open" data-library="' + E(library[0]) + '">' + I('shield-outline', 14) + '<span>配置两层权限</span></button>' +
          knowledgeReindexButton('更新索引', 'knowledge-reindex-doc', reindexKey, false) +
          button('复制链接', 'knowledge-copy-link', 'copy-outline', false, 'data-library="' + E(library[0]) + '" data-document="' + E(state.knowledgeDoc) + '"') +
        '</div>' +
      '</header>' +
      '<div class="knowledge-document-layout">' +
        '<article class="knowledge-doc-preview">' +
          '<div class="knowledge-doc-preview-head"><span>受控文档预览 · ' + E(permMeta.shortRule) + '</span><span class="knowledge-health ' + (doc.status === '索引中' ? 'is-working' : '') + '"><i></i>' + E(doc.status || '已索引') + '</span></div>' +
          '<h2>' + E(state.knowledgeDoc) + '</h2>' +
          '<p class="knowledge-doc-lead">' + E(meta[2]) + '</p>' +
          '<h3>核心条款与业务规则正文</h3>' +
          '<p>' + E(body) + '</p>' +
          '<div style="margin-top:20px;padding:12px 14px;border-radius:10px;background:var(--panel);font-size:12.5px;color:var(--secondary)">' +
            '<strong>两层权限执行说明：</strong>' + E(permMeta.detail) +
          '</div>' +
        '</article>' +
        '<aside class="knowledge-doc-aside">' +
          '<div><span>所属资料库</span><strong>' + E(library[0]) + '</strong></div>' +
          '<div><span>两层保密与引用权限</span><strong>' + renderLibPermBadge(library[0]) + '</strong></div>' +
          '<div><span>引用覆盖率</span><strong>' + E(meta[3]) + '</strong></div>' +
          '<div><span>关联企业记忆</span>' +
            (rel.memories.length ? rel.memories.map(function (m) {
              return '<a class="km-rel-link" style="margin-top:4px" href="knowledge.html?tab=memory&id=' + encodeURIComponent(m.id) + '">' + E(m.title.slice(0, 18)) + '… ↗</a>';
            }).join('') : '<strong>按需检索</strong>') +
          '</div>' +
          '<div><span>授权智能体</span>' +
            '<strong>' + E(rel.agents.map(function (a) { return a.name; }).join('、') || defaultAgentText) + '</strong>' +
            '<a class="km-rel-link" style="margin-top:4px" href="agents.html">前往智能体 ↗</a>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</section>';
  }
  function knowledgeAddDocumentDetail() {
    const library = knowledgeLibraryByName(state.knowledgeLibrary);
    if (!library) { state.knowledgeView = 'overview'; state.knowledgeLibrary = ''; return knowledgeOverview(); }
    const draft = state.knowledgeDocumentDraft || {};
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + renderKmHubBar() + knowledgeBackButton('knowledge-add-document-back', library[0]) + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('document', 24) + '</div><div><h1>添加文档</h1><p>将一份业务资料加入「' + E(library[0]) + '」，保存后会进入索引队列并继承该库的两层保密与引用权限</p></div></header>' + (state.knowledgeDocumentError ? '<p class="knowledge-inline-feedback knowledge-form-error" role="alert">' + E(state.knowledgeDocumentError) + '</p>' : '') + '<form class="knowledge-create-form" data-secondary-form="knowledge-document-create"><label>文档标题<input class="field" name="title" required maxlength="120" value="' + E(draft.title || '') + '" placeholder="例如：客户画像与服务流程"' + (state.knowledgeDocumentError ? ' aria-invalid="true"' : '') + '></label><label>来源或链接<input class="field" name="source" required maxlength="240" value="' + E(draft.source || '') + '" placeholder="例如：运营知识库 / https://example.com/doc"></label><label>正文<textarea class="field" name="body" rows="8" required placeholder="粘贴需要被检索和引用的正文内容">' + E(draft.body || '') + '</textarea></label><div class="secondary-form-footer"><button class="btn" type="button" data-action="secondary-knowledge-add-document-back">取消</button><button class="btn btn-primary" type="submit">保存并开始索引</button></div></form></section>';
  }
  function knowledgeHealthDetail() {
    const running = state.knowledgeHealthRunning;
    const sourceQueued = knowledgeSourceResolvedAny();
    const sourceQueueLabel = state.knowledgeHealthActions.source.organization && state.knowledgeHealthActions.source.customer ? '已加入来源补全队列，稍后可继续处理' : '部分来源问题已加入补全队列，可继续处理';
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + renderKmHubBar() + knowledgeBackButton('knowledge-health-back', '返回企业资料库') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('shield', 26) + '</div><div><h1>知识健康与两层权限审计</h1><p>查看分段索引、关联记忆引用覆盖率及两段式保密红线执行状态</p></div><div class="knowledge-detail-actions">' + button(running ? '检查中…' : '重新巡检', 'knowledge-health-retry', running ? 'clock-outline' : 'refresh', true, running ? 'disabled aria-busy="true"' : '') + '</div></header>' + (state.knowledgeHealthFeedback ? '<p class="knowledge-inline-feedback" role="status">' + E(state.knowledgeHealthFeedback) + '</p>' : '') + '<div class="knowledge-health-overview"><div class="knowledge-health-score"><small>整体健康与合规度</small><strong>94</strong><span>/ 100</span><p>内部底线 0 外露 · 较上周提升 4 分</p></div><div class="knowledge-health-progress"><div class="knowledge-progress-row"><span>分段索引就绪率</span><strong>94%</strong></div><div class="knowledge-progress"><i style="width:94%"></i></div><div class="knowledge-progress-row"><span>关联记忆引用覆盖率</span><strong>92%</strong></div><div class="knowledge-progress"><i style="width:92%"></i></div></div></div><section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>待处理与巡检项</h2><span class="knowledge-health is-working"><i></i>2 项待处理</span></div><ul class="knowledge-health-checklist"><li><span class="knowledge-check-icon">!</span><div><strong>行政与商城资料库 · 12 篇历史文档缺少章节来源标签</strong><small>' + (sourceQueued ? sourceQueueLabel : '补齐章节来源后，智能体关联引用可精确到条款行号') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-health-source">' + (sourceQueued ? '查看详情' : '去处理') + '</button></li><li><span class="knowledge-check-icon">!</span><div><strong>3 个资料库增量同步与记忆联动巡检</strong><small>' + (state.knowledgeHealthActions.index ? '索引任务已打开，可在对应资料库查看文档明细' : '正在同步最新制度修订至企业记忆核对队列') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-health-index">' + (state.knowledgeHealthActions.index ? '查看详情' : '查看任务') + '</button></li><li><span class="knowledge-check-icon ok">✓</span><div><strong>《商城客诉阶梯赔付内部底线库》两段式脱敏审计通过</strong><small>今天 10:18 完成 142 单会话抽检，0 次泄露成本底价与最高赔付上限原文</small></div></li></ul></section></section>';
  }
  function knowledgeSourceIssuesDetail() {
    const organizationResolved = knowledgeSourceResolved('organization');
    const customerResolved = knowledgeSourceResolved('customer');
    const resolved = organizationResolved && customerResolved;
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + renderKmHubBar() + knowledgeBackButton('knowledge-source-issues-back', '返回知识健康') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('link', 25) + '</div><div><h1>来源与条款锚点补全</h1><p>补齐来源信息后，智能体才能在透明依据柜中给出可追溯的条款引用</p></div></header>' + (state.knowledgeHealthFeedback ? '<p class="knowledge-inline-feedback" role="status">' + E(state.knowledgeHealthFeedback) + '</p>' : '') + '<section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>待补全的来源项</h2><span class="knowledge-health ' + (resolved ? '' : 'is-working') + '"><i></i>' + (resolved ? '已全部加入队列' : (organizationResolved || customerResolved ? '部分已排队' : '12 项待处理')) + '</span></div><div class="knowledge-source-issues"><div class="knowledge-source-issue"' + (organizationResolved ? ' aria-busy="true"' : '') + '><span class="knowledge-check-icon">!</span><div><strong>行政休假差旅与例会督办制度库 · 8 篇历史附件缺少生效日期元数据</strong><small>' + (organizationResolved ? '已加入来源补全队列，系统正在提取 PDF 签发日期' : '补齐生效日期后，制度助手可自动过滤已废止的旧版条款') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-source-resolve" data-issue="organization"' + (organizationResolved ? ' disabled' : '') + '>' + (organizationResolved ? '处理中…' : '加入补全队列') + '</button></div><div class="knowledge-source-issue"' + (customerResolved ? ' aria-busy="true"' : '') + '><span class="knowledge-check-icon">!</span><div><strong>商城商品规格与公开售后库 · 4 篇新品参数表缺少批次号标签</strong><small>' + (customerResolved ? '已加入批次号补全队列，系统正在关联商品中心 SKU' : '补齐 SKU 批次后，商城售后助手可按订单型号精确直引') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-source-resolve" data-issue="customer"' + (customerResolved ? ' disabled' : '') + '>' + (customerResolved ? '处理中…' : '加入补全队列') + '</button></div></div></section></section>';
  }
  function knowledgeIndexTasksDetail() {
    const opened = state.knowledgeHealthActions.index;
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + renderKmHubBar() + knowledgeBackButton('knowledge-index-tasks-back', '返回知识健康') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('refresh', 25) + '</div><div><h1>索引任务与关联联动队列</h1><p>查看各资料库的分段索引进度，以及文档更新后触发的企业记忆核对联动</p></div></header>' + (state.knowledgeHealthFeedback ? '<p class="knowledge-inline-feedback" role="status">' + E(state.knowledgeHealthFeedback) + '</p>' : '') + '<section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>近期索引任务</h2><span class="knowledge-health is-working"><i></i>3 项任务</span></div><div class="knowledge-index-tasks"><div class="knowledge-index-task"><span class="knowledge-check-icon ok">✓</span><div><strong>商城客诉阶梯赔付内部底线库 · 两段式脱敏标签索引</strong><small>今天 09:40 完成 · 已锁定「仅内部推理·禁外露原文」红线标记</small></div><button class="btn" type="button" data-action="secondary-knowledge-index-task-library" data-library="商城客诉阶梯赔付内部底线库">查看资料库</button></div><div class="knowledge-index-task"><span class="knowledge-check-icon ok">✓</span><div><strong>人事招聘岗位 JD 与入职制度库 · 五维评分权重分段索引</strong><small>今天 09:24 完成 · 已同步绑定「招聘助理」2 条企业记忆关联索引</small></div><button class="btn" type="button" data-action="secondary-knowledge-index-task-library" data-library="人事招聘岗位 JD 与入职制度库">查看资料库</button></div><div class="knowledge-index-task" aria-busy="true"><span class="knowledge-check-icon">↻</span><div><strong>行政休假差旅与例会督办制度库 · 2026 现行版修订增量同步</strong><small>已同步完成 · 已在「企业记忆」触发 1 条制度变更待核对提醒</small></div><button class="btn" type="button" data-action="secondary-knowledge-index-task-library" data-library="行政休假差旅与例会督办制度库">查看资料库</button></div></div></section><section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>关联联动说明</h2><span class="knowledge-status-pending">' + (opened ? '实时联动中' : '自动同步') + '</span></div><p class="knowledge-detail-muted">当资料库中的制度或 SOP 发生版本修订时，系统会自动比对引用该文档的「企业记忆」，并在企业记忆页面标记“待核对 · 制度更新”，防止智能体沿用过期经验。</p></section></section>';
  }
  function knowledgeCreateDetail() {
    const draft = state.knowledgeCreateDraft || {};
    const presetTier = draft.tier || state.knowledgeCreateTier || '组织';
    const presetPerm = draft.perm || state.knowledgeCreatePerm || 'public';
    const presetIndexMode = draft.indexMode || '每 30 分钟自动同步';
    const isPersonal = presetTier === '个人';
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' +
      renderKmHubBar() +
      knowledgeBackButton('knowledge-create-back', '返回企业资料库') +
      '<header class="knowledge-detail-heading">' +
        '<div class="knowledge-health-large">' + I('plus', 24) + '</div>' +
        '<div><h1>' + (isPersonal ? '新建个人资料库' : '新建资料库') + '</h1><p>' + (isPersonal ? '沉淀仅本人可见的个人项目复盘、参考素材与常用汇报模板' : '创建一个可按两层保密与引用权限授权给智能体检索引用的资料空间') + '</p></div>' +
        '<div class="knowledge-detail-actions"><a class="km-btn km-btn-ghost-sm" href="index.html?summon=organize-docs&from=knowledge">' + I('sparkle', 13) + '<span>让小熊对话帮我整理建库 →</span></a></div>' +
      '</header>' +
      (state.knowledgeCreateError ? '<p class="knowledge-inline-feedback" role="alert">' + E(state.knowledgeCreateError) + '</p>' : '') +
      '<form class="knowledge-create-form" data-secondary-form="knowledge-create">' +
        '<label>资料库名称<input class="field" name="name" required maxlength="60" value="' + E(draft.name || '') + '" placeholder="' + (isPersonal ? '例如：2026 个人项目复盘与演讲素材库' : '例如：供应链采购询价与合同红线库') + '"' + (state.knowledgeCreateError ? ' aria-invalid="true"' : '') + '></label>' +
        '<label>所属层级<select class="field" name="tier">' +
          '<option value="企业"' + (presetTier === '企业' ? ' selected' : '') + '>企业（公司共享）</option>' +
          '<option value="组织"' + (presetTier === '组织' ? ' selected' : '') + '>组织（部门受控）</option>' +
          '<option value="个人"' + (presetTier === '个人' ? ' selected' : '') + '>个人（仅本人可见）</option>' +
        '</select></label>' +
        '<label>默认两层保密与引用策略<select class="field" name="perm">' +
          '<option value="public"' + (presetPerm === 'public' ? ' selected' : '') + '>允许对外原文引用（公开规格 / 通用制度）</option>' +
          '<option value="internal"' + (presetPerm === 'internal' ? ' selected' : '') + '>仅限内部推理 · 严禁原文外露（内部赔付底线 / 成本核销）</option>' +
          '<option value="restricted"' + (presetPerm === 'restricted' ? ' selected' : '') + '>仅本人 / 指定部门受控可见（个人资料 / 人事档案 / 部门内控）</option>' +
        '</select></label>' +
        '<label>描述<textarea class="field" name="description" rows="4" placeholder="说明这个资料库包含哪些内容，以及允许哪些智能体在什么边界下调用">' + E(draft.description || '') + '</textarea></label>' +
        '<label>索引方式<select class="field" name="indexMode">' +
          '<option' + (presetIndexMode === '每 30 分钟自动同步' ? ' selected' : '') + '>每 30 分钟自动同步</option>' +
          '<option' + (presetIndexMode === '手动索引' ? ' selected' : '') + '>手动索引</option>' +
          '<option' + (presetIndexMode === '每日凌晨索引' ? ' selected' : '') + '>每日凌晨索引</option>' +
        '</select></label>' +
        '<div class="secondary-form-footer"><button class="btn" type="button" data-action="secondary-knowledge-create-back">取消</button><button class="btn btn-primary" type="submit">创建资料库</button></div>' +
      '</form>' +
    '</section>';
  }
  function knowledgeWorkspaceDetail() {
    const workspaceDescs = {
      '人事行政与商城试点': '跨部门全局视图 · 包含公司共享、部门受控与个人资料全部 5 个资料库',
      '人事行政部': '部门视图 · 包含招聘岗位 JD、入职指引、休假考勤与例会督办制度库',
      '商城项目组': '项目组视图 · 包含商品公开规格售后库与客诉阶梯赔付内部底线库'
    };
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + renderKmHubBar() + knowledgeBackButton('knowledge-workspace-back', '返回企业资料库') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('workspace-tree-outline', 25) + '</div><div><h1>切换工作区视图</h1><p>根据组织部门切换当前可见的资料库与两层权限范围</p></div></header><div class="knowledge-workspace-options">' + KNOWLEDGE_WORKSPACES.map(function (name) { return '<button class="knowledge-workspace-option' + (name === state.knowledgeWorkspace ? ' is-selected' : '') + '" type="button" data-action="secondary-knowledge-workspace-select" data-workspace="' + E(name) + '"><span>' + I('workspace-tree-outline', 19) + '</span><span><strong>' + E(name) + '</strong><small>' + E(workspaceDescs[name] || '部门资料空间') + '</small></span>' + (name === state.knowledgeWorkspace ? I('check', 17) : I('chevron-right', 16)) + '</button>'; }).join('') + '</div></section>';
  }
  function knowledge() {
    if (state.knowledgeRoutePending) {
      const route = state.knowledgeRoutePending;
      state.knowledgeRoutePending = null;
      const routeLibrary = knowledgeLibraryByName(route.library);
      const routeDoc = routeLibrary && route.doc ? knowledgeLibraryDocs(routeLibrary).some(function (item) { return item.title === route.doc; }) : !route.doc;
      if (!routeLibrary || !routeDoc) {
        state.knowledgeRouteError = '找不到请求的知识库或文档';
        state.knowledgeLibrary = '';
        state.knowledgeDoc = '';
        state.knowledgeView = 'overview';
      } else {
        state.knowledgeRouteError = '';
        state.knowledgeLibrary = route.library;
        state.knowledgeView = route.doc ? 'document' : 'library';
        state.knowledgeDoc = route.doc;
        state.knowledgeLibraryTab = (['documents', 'citations', 'settings'].indexOf(route.subtab) >= 0) ? route.subtab : 'documents';
      }
    }
    if (state.knowledgeView === 'library') return knowledgeLibraryDetail();
    if (state.knowledgeView === 'document') return knowledgeDocumentDetail();
    if (state.knowledgeView === 'document-create') return knowledgeAddDocumentDetail();
    if (state.knowledgeView === 'health') return knowledgeHealthDetail();
    if (state.knowledgeView === 'source-issues') return knowledgeSourceIssuesDetail();
    if (state.knowledgeView === 'index-tasks') return knowledgeIndexTasksDetail();
    if (state.knowledgeView === 'create') return knowledgeCreateDetail();
    if (state.knowledgeView === 'workspace') return knowledgeWorkspaceDetail();
    return knowledgeOverview();
  }

  // Keep browser Escape navigation aligned with the visible knowledge-center
  // hierarchy.  This intentionally mirrors the explicit back buttons so a
  // user can leave a detail view without losing the active library/search
  // context.
  function escapeKnowledgeView() {
    if (state.knowledgeView === 'document') {
      state.knowledgeView = 'library';
      rerender('knowledge');
      return true;
    }
    if (state.knowledgeView === 'document-create') {
      state.knowledgeDocumentError = '';
      state.knowledgeView = 'library';
      rerender('knowledge');
      return true;
    }
    if (state.knowledgeView === 'source-issues' || state.knowledgeView === 'index-tasks') {
      state.knowledgeView = 'health';
      rerender('knowledge');
      return true;
    }
    if (state.knowledgeView === 'library' || state.knowledgeView === 'health' || state.knowledgeView === 'create' || state.knowledgeView === 'workspace') {
      if (state.knowledgeView === 'create') {
        state.knowledgeCreateError = '';
        state.knowledgeCreateTier = '组织';
        state.knowledgeCreatePerm = 'public';
      }
      state.knowledgeView = 'overview';
      rerender('knowledge');
      return true;
    }
    return false;
  }

  function rerender(page) {
    const current = document.querySelector('[data-secondary-page="' + page + '"]');
    if (current) current.outerHTML = window.DSH_PAGES[page].render();
    if (page === 'knowledge') syncKnowledgeHistory();
  }
  let modalReturnFocus = null;
  function closeModal(returnFocus) {
    const node = document.querySelector('.secondary-modal-overlay');
    if (node) node.remove();
    if (returnFocus !== false && modalReturnFocus && modalReturnFocus.isConnected) modalReturnFocus.focus();
    modalReturnFocus = null;
  }
  function modal(title, description, form, submit, type) {
    closeModal();
    modalReturnFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'secondary-modal-overlay';
    overlay.innerHTML = '<section class="secondary-modal" role="dialog" aria-modal="true" aria-labelledby="secondary-modal-title"><header><h2 id="secondary-modal-title">' + title + '</h2><button type="button" class="icon-button" data-action="secondary-modal-close" aria-label="关闭">' + I('x', 18) + '</button></header><p>' + description + '</p><form data-secondary-form="' + type + '">' + form + '<div class="secondary-form-footer"><button class="btn" type="button" data-action="secondary-modal-close">取消</button><button class="btn btn-primary" type="submit">' + submit + '</button></div></form></section>';
    overlay.addEventListener('click', function (event) { if (event.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
    overlay.querySelector('input, button').focus();
  }
  function handle(action, element) {
    if (!action || !action.startsWith('secondary-')) return false;
    switch (action.slice(10)) {
      case 'knowledge-tier': {
        state.knowledgeRouteError = '';
        state.knowledgeTier = element.dataset.value || 'all';
        const container = document.querySelector('[data-km-lib-sections]');
        if (state.knowledgeView === 'overview' && container) {
          document.querySelectorAll('.kl-filter-pill[data-action="secondary-knowledge-tier"]').forEach(function (pill) {
            const active = pill.dataset.value === state.knowledgeTier;
            pill.classList.toggle('is-active', active);
            pill.setAttribute('aria-pressed', String(active));
            pill.setAttribute('aria-selected', String(active));
          });
          updateKnowledgeOverviewSections();
        } else {
          state.knowledgeView = 'overview';
          rerender('knowledge');
        }
        break;
      }
      case 'knowledge-search-clear': {
        state.knowledgeSearch = '';
        const input = document.querySelector('[data-secondary-search="knowledge"]');
        if (input) input.value = '';
        if (state.knowledgeView === 'overview' && document.querySelector('[data-km-lib-sections]')) {
          updateKnowledgeOverviewSections();
          if (input) input.focus({ preventScroll: true });
        } else {
          state.knowledgeView = 'overview';
          rerender('knowledge');
        }
        break;
      }
      case 'knowledge-perm-open':
        openLibPermModal(element.dataset.library || state.knowledgeLibrary);
        break;
      case 'knowledge-perm-cycle': {
        const lib = element.dataset.library;
        cycleLibPerm(lib).then(function (nextPerm) {
          if (!nextPerm) return;
          const labelMap = { public: '允许对外原文引用', internal: '仅限内部推理 · 严禁原文外露', restricted: '仅本人 / 指定部门受控可见' };
          rerender('knowledge');
          notice('已将「' + lib + '」两层权限更新为：' + (labelMap[nextPerm] || nextPerm));
        });
        break;
      }
      case 'knowledge-library': state.knowledgeRouteError = ''; state.knowledgeView = 'library'; state.knowledgeLibrary = element.dataset.library; state.knowledgeLibrarySearch = ''; state.knowledgeLibraryTab = 'documents'; rerender('knowledge'); break;
      case 'knowledge-library-back': state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-library-tab': state.knowledgeLibraryTab = element.dataset.value; rerender('knowledge'); break;
      case 'knowledge-document': state.knowledgeView = 'document'; state.knowledgeDoc = element.dataset.name; state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary; rerender('knowledge'); break;
      case 'knowledge-doc': state.knowledgeView = 'document'; state.knowledgeDoc = element.dataset.name; state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary; rerender('knowledge'); break;
      case 'knowledge-document-back': state.knowledgeView = 'library'; rerender('knowledge'); break;
      case 'knowledge-add-document': state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary; state.knowledgeDocumentError = ''; state.knowledgeDocumentDraft = null; state.knowledgeView = 'document-create'; rerender('knowledge'); break;
      case 'knowledge-add-document-back': state.knowledgeDocumentError = ''; state.knowledgeDocumentDraft = null; state.knowledgeView = 'library'; rerender('knowledge'); break;
      case 'knowledge-health': state.knowledgeRouteError = ''; state.knowledgeView = 'health'; rerender('knowledge'); break;
      case 'knowledge-health-back': state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-health-retry':
        if (state.knowledgeHealthRunning) break;
        state.knowledgeHealthRunning = true; state.knowledgeHealthFeedback = '正在重新检查索引和引用状态…'; rerender('knowledge');
        window.setTimeout(function () { state.knowledgeHealthRunning = false; state.knowledgeHealthFeedback = '检查完成：索引队列和引用覆盖率均已更新'; rerender('knowledge'); }, 900); break;
      case 'knowledge-health-source':
        state.knowledgeView = 'source-issues';
        state.knowledgeHealthFeedback = '已打开来源问题详情，可将文档加入补全队列';
        rerender('knowledge');
        break;
      case 'knowledge-health-index':
        state.knowledgeView = 'index-tasks';
        state.knowledgeHealthActions.index = true;
        state.knowledgeHealthFeedback = '已打开索引任务详情，正在跟踪 3 个文档';
        rerender('knowledge');
        break;
      case 'knowledge-source-issues-back': state.knowledgeView = 'health'; rerender('knowledge'); break;
      case 'knowledge-index-tasks-back': state.knowledgeView = 'health'; rerender('knowledge'); break;
      case 'knowledge-source-resolve': {
        const issue = element.dataset.issue || 'organization';
        state.knowledgeHealthActions.source[issue] = true;
        state.knowledgeHealthFeedback = '已将缺少来源的文档加入补全队列';
        rerender('knowledge');
        break;
      }
      case 'knowledge-index-task-library':
        state.knowledgeHealthActions.index = true;
        state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary;
        state.knowledgeLibrarySearch = '';
        state.knowledgeLibraryTab = 'documents';
        state.knowledgeView = 'library';
        state.knowledgeHealthFeedback = '已打开索引任务对应的知识库';
        rerender('knowledge');
        break;
      case 'knowledge-create':
        if (element && element.dataset && element.dataset.mode === 'manual') {
          state.knowledgeRouteError = '';
          state.knowledgeCreateError = '';
          state.knowledgeCreateDraft = null;
          state.knowledgeCreateTier = element.dataset.presetTier || '组织';
          state.knowledgeCreatePerm = element.dataset.presetPerm || 'public';
          state.knowledgeView = 'create';
          rerender('knowledge');
        } else {
          window.location.href = 'index.html?summon=organize-docs&from=knowledge';
        }
        break;
      case 'knowledge-create-back':
        state.knowledgeCreateError = '';
        state.knowledgeCreateDraft = null;
        state.knowledgeCreateTier = '组织';
        state.knowledgeCreatePerm = 'public';
        state.knowledgeView = 'overview';
        rerender('knowledge');
        break;
      case 'knowledge-workspace': state.knowledgeView = 'workspace'; rerender('knowledge'); break;
      case 'knowledge-workspace-back': state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-workspace-select':
        if (KNOWLEDGE_WORKSPACES.indexOf(element.dataset.workspace) >= 0) {
          const nextWs = element.dataset.workspace;
          commitSavedLocked(function (next) { next.knowledgeWorkspace = nextWs; }).then(function (ok) {
            if (!ok) return;
            state.knowledgeWorkspace = nextWs;
            state.knowledgeView = 'overview'; rerender('knowledge'); notice('已切换到' + state.knowledgeWorkspace);
          });
        } else {
          state.knowledgeView = 'overview'; rerender('knowledge');
        }
        break;
      case 'knowledge-reindex': {
        const library = element.dataset.library || state.knowledgeLibrary;
        const current = knowledgeLibraryByName(library);
        if (!current || !knowledgeLibraryDocs(current).length) { notice('请先添加文档，再开始索引'); break; }
        const key = element.dataset.reindexKey || knowledgeReindexKey('library', library);
        if (state.knowledgeReindexing[key]) break;
        state.knowledgeReindexing[key] = true;
        knowledgeSetLibraryIndexing(library).then(function (started) {
          if (!started) {
            delete state.knowledgeReindexing[key];
            if (!syncKnowledgeLibraryDetailInPlace(library) && state.knowledgeView === 'library' && state.knowledgeLibrary === library) rerender('knowledge');
            return;
          }
          if (!syncKnowledgeLibraryDetailInPlace(library)) rerender('knowledge');
          notice('已开始更新索引：' + library);
          state.knowledgeReindexTimers[key] = window.setTimeout(function () {
            knowledgeFinishIndexing(library).then(function (finished) {
              delete state.knowledgeReindexing[key]; delete state.knowledgeReindexTimers[key];
              if (!syncKnowledgeLibraryDetailInPlace(library) && state.knowledgeView === 'library' && state.knowledgeLibrary === library) rerender('knowledge');
              if (finished) notice('索引完成：' + library);
            });
          }, 1100);
        });
        break;
      }
      case 'knowledge-reindex-doc': {
        const library = knowledgeLibraryByName(state.knowledgeLibrary);
        if (!library || !knowledgeLibraryDocs(library).length) { notice('请先添加文档，再开始索引'); break; }
        const libraryName = library[0];
        const documentName = state.knowledgeDoc;
        const key = element.dataset.reindexKey || knowledgeReindexKey('document', libraryName, documentName);
        if (state.knowledgeReindexing[key]) break;
        state.knowledgeReindexing[key] = true;
        knowledgeSetLibraryIndexing(libraryName, documentName).then(function (started) {
          if (!started) {
            delete state.knowledgeReindexing[key];
            if (state.knowledgeView === 'document' && state.knowledgeLibrary === libraryName && state.knowledgeDoc === documentName) rerender('knowledge');
            return;
          }
          rerender('knowledge'); notice('已开始更新索引文档：' + documentName);
          state.knowledgeReindexTimers[key] = window.setTimeout(function () {
            knowledgeFinishIndexing(libraryName, documentName).then(function (finished) {
              delete state.knowledgeReindexing[key]; delete state.knowledgeReindexTimers[key];
              if (state.knowledgeView === 'document' && state.knowledgeLibrary === libraryName && state.knowledgeDoc === documentName) rerender('knowledge');
              else if (!syncKnowledgeLibraryDetailInPlace(libraryName) && state.knowledgeView === 'library' && state.knowledgeLibrary === libraryName) rerender('knowledge');
              if (finished) notice('文档索引完成');
            });
          }, 900);
        });
        break;
      }
      case 'knowledge-copy-link': {
        const library = element.dataset.library || state.knowledgeLibrary;
        const doc = element.dataset.document || state.knowledgeDoc;
        const url = new URL('knowledge.html', window.location.href); url.searchParams.set('library', library); url.searchParams.set('doc', doc);
        const done = function (success) { notice(success ? '文档链接已复制' : '当前环境无法访问剪贴板，链接为：' + url.toString()); };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') navigator.clipboard.writeText(url.toString()).then(function () { done(true); }).catch(function () { done(false); }); else done(false);
        break;
      }
      case 'modal-close': closeModal(); break;
      default: return false;
    }
    return true;
  }

  document.addEventListener('click', function (event) {
    const control = event.target.closest('[data-action]');
    if (control && String(control.dataset.action).startsWith('secondary-')) {
      event.preventDefault(); handle(control.dataset.action, control);
    }
  });
  let isComposingKnowledgeSearch = false;
  let isComposingLibrarySearch = false;
  document.addEventListener('compositionstart', function (event) {
    const input = event.target;
    if (!input || !input.dataset) return;
    if (input.dataset.secondarySearch === 'knowledge') isComposingKnowledgeSearch = true;
    if (input.dataset.secondarySearch === 'knowledge-library') isComposingLibrarySearch = true;
  });
  document.addEventListener('compositionend', function (event) {
    const input = event.target;
    if (!input || !input.dataset) return;
    if (input.dataset.secondarySearch === 'knowledge') {
      isComposingKnowledgeSearch = false;
      state.knowledgeSearch = input.value;
      updateKnowledgeOverviewSections();
    }
    if (input.dataset.secondarySearch === 'knowledge-library') {
      isComposingLibrarySearch = false;
      state.knowledgeLibrarySearch = input.value;
      updateKnowledgeLibraryDocsList();
    }
  });
  document.addEventListener('input', function (event) {
    const input = event.target;
    if (!input || !input.dataset) return;
    if (input.dataset.secondarySearch === 'knowledge') {
      if (isComposingKnowledgeSearch || event.isComposing) return;
      state.knowledgeSearch = input.value;
      updateKnowledgeOverviewSections();
    }
    if (input.dataset.secondarySearch === 'knowledge-library') {
      if (isComposingLibrarySearch || event.isComposing) return;
      state.knowledgeLibrarySearch = input.value;
      updateKnowledgeLibraryDocsList();
    }
  });
  document.addEventListener('change', function (event) {
    const taskForm = event.target.closest('[data-secondary-form="task"]');
    if (taskForm && event.target.name === 'frequency') {
      taskForm.querySelector('[data-task-weekday]').hidden = event.target.value !== '每周';
      taskForm.querySelector('[data-task-date]').hidden = event.target.value !== '单次';
      taskForm.elements.date.required = event.target.value === '单次';
    }
    if (taskForm && event.target.name === 'target') event.target.nextElementSibling.textContent = event.target.value === '每次新建会话' ? '每次运行使用独立会话，便于追溯结果' : '首次运行时创建，之后沿用这个会话';
    if (event.target.dataset.secondaryFilter === 'agent') {
      const text = document.querySelector('.secondary-record-empty');
      const filtered = Array.from(document.querySelectorAll('[data-secondary-filter="agent"]')).some(function (field) { return field.selectedIndex > 0; });
      if (text) text.textContent = filtered ? '没有符合筛选条件的运行记录' : '还没有运行记录。使用智能体完成一轮对话后，记录会显示在这里';
    }
  });
  document.addEventListener('submit', function (event) {
    const form = event.target;
    if (!form.dataset.secondaryForm) return;
    event.preventDefault();
    const data = new FormData(form);
    switch (form.dataset.secondaryForm) {
      case 'knowledge-perm': {
        const lib = String(data.get('library') || '').trim();
        const perm = String(data.get('perm') || 'public').trim();
        if (lib && PERM_OPTIONS[perm]) {
          commitSavedLocked(function (next) {
            next.libPerms[lib] = perm;
          }).then(function (ok) {
            if (!ok) return;
            closeModal();
            rerender('knowledge');
            notice('已保存「' + lib + '」两层保密与引用权限：' + PERM_OPTIONS[perm].label);
          });
        }
        break;
      }
      case 'knowledge-create': {
        const name = String(data.get('name') || '').trim();
        if (!name || state.knowledgeSubmittingCreate) return;
        const tier = String(data.get('tier') || '组织');
        const perm = String(data.get('perm') || 'public');
        const description = String(data.get('description') || '').trim();
        const indexMode = String(data.get('indexMode') || '每 30 分钟自动同步');
        const draftValues = { name: name, tier: tier, perm: perm, description: description, indexMode: indexMode };
        const iconForTier = tier === '个人' ? 'lock' : (tier === '组织' ? 'shield' : 'document');
        const newRecord = [name, '0', '刚刚', '正常', '', '', iconForTier, tier, description, indexMode, '人事行政与商城试点', []];
        state.knowledgeSubmittingCreate = true;
        runWithStorageLock(function () {
          const next = readSavedFromStorage();
          if (knowledgeLibraryExistsIn(next, name)) {
            saved = next;
            return { status: 'duplicate' };
          }
          upsertLibraryIn(next, newRecord);
          next.libPerms[name] = perm;
          try {
            localStorage.setItem(STORAGE, JSON.stringify(next));
          } catch (error) {
            notice('浏览器无法保存更改，请检查存储设置');
            return { status: 'storage-error' };
          }
          saved = next;
          try { window.dispatchEvent(new Event('knowledge-data-change')); } catch (ignoreEvt) {}
          return { status: 'ok' };
        }, function () {
          return { status: 'lock-unavailable' };
        }).then(function (result) {
          state.knowledgeSubmittingCreate = false;
          if (!result || result.status === 'storage-error' || result.status === 'lock-unavailable') {
            state.knowledgeCreateDraft = draftValues;
            return;
          }
          if (result.status === 'duplicate') {
            state.knowledgeCreateDraft = draftValues;
            state.knowledgeCreateError = '已有同名知识库，请换一个名称';
            rerender('knowledge');
            const nameInput = document.querySelector('[data-secondary-form="knowledge-create"] [name="name"]');
            if (nameInput) nameInput.focus({ preventScroll: true });
            notice(state.knowledgeCreateError);
            return;
          }
          const tierKeyMap = { '企业': 'enterprise', '组织': 'organization', '个人': 'personal' };
          if (state.knowledgeTier !== 'all' && state.knowledgeTier !== tierKeyMap[tier]) {
            state.knowledgeTier = 'all';
          }
          state.knowledgeCreateDraft = null;
          state.knowledgeCreateTier = '组织';
          state.knowledgeCreatePerm = 'public';
          state.knowledgeCreateError = '';
          state.knowledgeView = 'overview';
          rerender('knowledge');
          notice('资料库已创建并应用两层保密与引用权限');
        });
        break;
      }
      case 'knowledge-document-create': {
        const title = String(data.get('title') || '').trim();
        const source = String(data.get('source') || '').trim();
        const body = String(data.get('body') || '').trim();
        if (!title || !source || !body || state.knowledgeSubmittingDoc) return;
        const docDraft = { title: title, source: source, body: body };
        const libraryName = state.knowledgeLibrary;
        const indexingId = 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
        state.knowledgeSubmittingDoc = true;
        runWithStorageLock(function () {
          const next = readSavedFromStorage();
          const library = mutableKnowledgeLibraryFrom(next, libraryName);
          if (!library) return { status: 'missing' };
          const docs = knowledgeLibraryDocs(library);
          if (docs.some(function (doc) { return doc.title.toLowerCase() === title.toLowerCase(); })) {
            saved = next;
            return { status: 'duplicate' };
          }
          const prevCount = knowledgeLibraryCount(library);
          docs.push({ id: indexingId, title: title, source: source, body: body, summary: body.slice(0, 120), updated: '刚刚', coverage: '—', status: '索引中' });
          library[11] = docs;
          library[1] = String(Math.max(prevCount + 1, docs.length));
          library[2] = '刚刚';
          library[3] = '处理中';
          upsertLibraryIn(next, library);
          try {
            localStorage.setItem(STORAGE, JSON.stringify(next));
          } catch (error) {
            notice('浏览器无法保存更改，请检查存储设置');
            return { status: 'storage-error' };
          }
          saved = next;
          try { window.dispatchEvent(new Event('knowledge-data-change')); } catch (ignoreEvt) {}
          return { status: 'ok' };
        }, function () {
          return { status: 'lock-unavailable' };
        }).then(function (result) {
          state.knowledgeSubmittingDoc = false;
          if (!result || result.status === 'missing') return;
          if (result.status === 'storage-error' || result.status === 'lock-unavailable') {
            state.knowledgeDocumentDraft = docDraft;
            return;
          }
          if (result.status === 'duplicate') {
            state.knowledgeDocumentDraft = docDraft;
            state.knowledgeDocumentError = '此知识库已有同名文档，请换一个标题';
            rerender('knowledge');
            const titleInput = document.querySelector('[data-secondary-form="knowledge-document-create"] [name="title"]');
            if (titleInput) titleInput.focus({ preventScroll: true });
            notice(state.knowledgeDocumentError);
            return;
          }
          state.knowledgeDocumentDraft = null;
          state.knowledgeDocumentError = '';
          state.knowledgeView = 'library';
          state.knowledgeLibraryTab = 'documents';
          state.knowledgeLibrarySearch = '';
          rerender('knowledge');
          notice('文档已保存，索引正在进行');
          window.setTimeout(function () {
            commitSavedLocked(function (next) {
              const updated = mutableKnowledgeLibraryFrom(next, libraryName);
              if (!updated) return false;
              const savedDocs = knowledgeLibraryDocs(updated);
              const target = savedDocs.find(function (doc) { return doc.id === indexingId; });
              if (target) target.status = '已索引';
              updated[11] = savedDocs;
              updated[3] = knowledgeLibraryHasIndexing(updated) ? '处理中' : '正常';
              upsertLibraryIn(next, updated);
            }).then(function (ok) {
              if (!ok) return;
              if (!syncKnowledgeLibraryDetailInPlace(libraryName) && state.knowledgeView === 'library' && state.knowledgeLibrary === libraryName) {
                rerender('knowledge');
              }
            });
          }, 1200);
        });
        break;
      }
    }
  });
  document.addEventListener('keydown', function (event) {
    const overlay = document.querySelector('.secondary-modal-overlay');
    if (overlay) {
      if (event.key === 'Escape') { event.preventDefault(); closeModal(); }
      if (event.key === 'Tab') {
        const focusable = overlay.querySelectorAll('button, input, select, textarea, summary');
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    } else if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.closest) {
      const control = event.target.closest('[data-action]');
      // Native buttons already synthesize their own click.  The knowledge
      // library cards use a non-button element so they need the same keyboard
      // activation behavior explicitly.
      if (control && control.getAttribute('role') === 'button' && control.tagName !== 'BUTTON') {
        event.preventDefault();
        handle(control.dataset.action, control);
      }
    } else if (event.key === 'Escape') {
      const knowledgePage = document.querySelector('[data-secondary-page="knowledge"]');
      if (knowledgePage && escapeKnowledgeView()) event.preventDefault();
    }
  });

  window.addEventListener('storage', function (ev) {
    if (!ev || !ev.key || ev.key === STORAGE || ev.key.indexOf('dsh-replica.secondary.v3') >= 0) {
      reloadSaved();
      if (document.body && document.body.dataset.page === 'knowledge') {
        const badgeNodes = document.querySelectorAll('[data-km-tab="knowledge"] .km-seg-badge');
        const nextCount = String(knowledgeVisibleLibraries().length);
        badgeNodes.forEach(function (node) { node.textContent = nextCount; });
        if (state.knowledgeView === 'overview' && document.querySelector('[data-km-lib-sections]')) {
          updateKnowledgeOverviewSections();
        } else if (state.knowledgeView === 'library' && state.knowledgeLibrary) {
          syncKnowledgeLibraryDetailInPlace(state.knowledgeLibrary);
        }
      }
    }
  });

  window.DSH_PAGES = Object.assign(window.DSH_PAGES || {}, {
    knowledge: { title: '资料与记忆 · 企业资料库', render: knowledge }
  });
  window.DSH_SECONDARY = {
    handle: handle,
    closeModal: closeModal,
    applyQuery: function (search) { applyKnowledgeQuery(search, ''); }
  };
}());
