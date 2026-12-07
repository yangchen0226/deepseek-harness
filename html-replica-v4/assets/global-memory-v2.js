(function () {
  'use strict';

  var D = window.DSH;
  var WB = window.DSH_WORKBENCH;
  var UI = window.DSH_WB_UI;
  if (!D || !UI) return;
  var E = D.esc;
  var I = D.icon;

  var STORAGE_KEY = 'dsh-replica.global-memory.v2';
  var LEGACY_AGENT_NAME_TO_ID = {
    'Super Bear': 'super-bear',
    '文档助手': 'builtin-document',
    '招聘助理': 'recruiter',
    '会议秘书': 'secretary',
    '入职助理': 'onboarding',
    '制度助手': 'policy',
    '商城售后助手': 'mall-agent',
    '数据分析师': 'builtin-data',
    '深度研究员': 'builtin-research'
  };
  var DEFAULT_AGENT_OPTIONS = [
    { id: 'super-bear', name: 'Super Bear' },
    { id: 'builtin-document', name: '文档助手' },
    { id: 'recruiter', name: '招聘助理' },
    { id: 'secretary', name: '会议秘书' },
    { id: 'policy', name: '制度助手' },
    { id: 'mall-agent', name: '商城售后助手' }
  ];

  function emIcon(name, size) {
    var s = Number(size) || 18;
    var paths = {
      bear: '<circle cx="6.2" cy="5.8" r="2.1"/><circle cx="17.8" cy="5.8" r="2.1"/><path d="M5.5 11.4c0-3.3 2.8-5.9 6.5-5.9s6.5 2.6 6.5 5.9c0 3.7-2.8 6.8-6.5 6.8s-6.5-3.1-6.5-6.8Z"/><circle cx="9.6" cy="11.2" r="0.9" fill="currentColor" stroke="none"/><circle cx="14.4" cy="11.2" r="0.9" fill="currentColor" stroke="none"/><path d="M10.4 14.1c.5.5 1.1.8 1.6.8s1.1-.3 1.6-.8"/>',
      layers: '<path d="m12 3 8.5 4.2L12 11.4 3.5 7.2 12 3Z"/><path d="m3.5 12 8.5 4.2L20.5 12"/><path d="m3.5 16.8 8.5 4.2 8.5-4.2"/>',
      project: '<path d="M12 2.8 19.6 7.2v9.6L12 21.2 4.4 16.8V7.2L12 2.8Z"/><path d="m4.8 7.5 7.2 4.1 7.2-4.1M12 11.6V21"/>',
      lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7"/>'
    };
    return '<svg class="icon em-svg-icon" aria-hidden="true" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths.layers) + '</svg>';
  }

  function normalizeAgentPermId(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (s === 'onboarding-spec') return 'onboarding';
    return LEGACY_AGENT_NAME_TO_ID[s] || s;
  }

  function normalizeAllowedAgentIds(list) {
    if (!Array.isArray(list)) return null;
    var out = [];
    list.forEach(function (entry) {
      var id = normalizeAgentPermId(entry);
      if (id && out.indexOf(id) < 0) out.push(id);
    });
    return out;
  }

  function getDynamicAgentOptions() {
    var list = [{ id: 'super-bear', name: 'Super Bear' }];
    var seen = { 'super-bear': true };
    var wb = window.DSH_WORKBENCH || WB;
    if (wb) {
      var owned = Array.isArray(wb.agents) ? wb.agents : [];
      var builtins = Array.isArray(wb.builtinAgents) ? wb.builtinAgents : [];
      owned.concat(builtins).forEach(function (a) {
        if (!a || !a.id || seen[a.id]) return;
        seen[a.id] = true;
        list.push({ id: a.id, name: a.name || a.id });
      });
    }
    if (list.length <= 1) return DEFAULT_AGENT_OPTIONS.slice();
    return list;
  }

  function resolveAgentLabel(idOrName) {
    var normId = normalizeAgentPermId(idOrName);
    var opts = getDynamicAgentOptions();
    for (var i = 0; i < opts.length; i++) {
      if (opts[i].id === normId) return opts[i].name;
    }
    return String(idOrName || '智能体');
  }

  function formatAllowedAgentLabels(list) {
    var ids = normalizeAllowedAgentIds(list);
    if (!ids) return ['Super Bear'];
    if (!ids.length) return [];
    return ids.map(resolveAgentLabel);
  }

  var SEED_ORG = [
    {
      id: 'org-redline-1',
      layer: 'org',
      scope: 'org',
      kind: '企业红线',
      status: 'confirmed',
      title: '客诉赔付底线严禁对外暴露',
      content: '商城客诉补偿档位与成本核销底线仅供内部判断，对外答复强制脱敏，禁止暴露原文条款',
      quote: '涉及客诉赔付底线和成本价时，智能体只能在内部推理判断档位，对外回复绝对不能出现内部底线原文。',
      source: '客诉赔付红线评审',
      doc: 'faq',
      sourceTime: '2026-11-26 18:20',
      dateLabel: '昨天 18:20',
      hits: 14,
      project: '制度与红线',
      scopeNote: '全企业受控推理 · 严禁原文外露',
      allowedAgents: ['Super Bear', '商城售后助手'],
      lastUsed: { time: '今天 10:15', summary: '商城售后助手用于「云感人体工学椅客诉答复」', workbenchUrl: 'workbench.html' }
    },
    {
      id: 'gm-4',
      layer: 'org',
      scope: 'org',
      kind: '部门规范',
      status: 'pending',
      title: '会议行动项写明负责人和期限',
      content: '跨部门周会行动项统一记录事项、负责人与截止日期，确认后自动用于后续纪要整理',
      quote: '每次周会整理行动项，记得把负责人和截止日期都列清楚。',
      source: '周会复盘',
      doc: 'minutes',
      sourceTime: '2026-11-27 09:48',
      dateLabel: '今天 09:48',
      hits: 0,
      project: '人事行政部',
      scopeNote: '部门待核对规范 · 确认后自动启用',
      allowedAgents: ['Super Bear', '会议秘书'],
      lastUsed: null
    },
    {
      id: 'gm-6',
      layer: 'org',
      scope: 'org',
      kind: '企业制度',
      status: 'conflict',
      docChanged: true,
      title: '年假答复需先核对累计工龄与剩余天数',
      content: '关联制度文档《员工休假管理办法》已更新，请核对摘要是否继续适用',
      quote: '涉及员工年假具体天数时，先核对工龄与剩余额度，助手不直接作最终判断。',
      source: '员工休假管理办法',
      doc: 'leave',
      sourceTime: '2026-11-24 11:00',
      dateLabel: '2026-11-24',
      hits: 6,
      project: '制度与红线',
      scopeNote: '来源制度已更新 · 核对后恢复调用',
      allowedAgents: ['Super Bear', '制度助手'],
      lastUsed: { time: '昨天 09:18', summary: '制度助手用于「员工假期咨询答复」', workbenchUrl: 'workbench.html' }
    }
  ];

  var SEED_PROJECT = [
    {
      id: 'gm-3',
      layer: 'project',
      scope: 'project',
      kind: '项目约定',
      status: 'confirmed',
      title: '招聘初筛要保留原文依据',
      content: '建议附简历原文，缺少证据时标记待核实，推荐名单由用人负责人最终确认',
      quote: '推荐理由都要附上简历里的原文依据，没写清楚的标成待核实。',
      source: '招聘复盘',
      doc: 'jd',
      sourceTime: '2026-11-25 16:40',
      dateLabel: '2026-11-25',
      hits: 9,
      project: 'Q4 产品招聘',
      scopeNote: '仅在 Q4 产品招聘项目与授权智能体中生效',
      allowedAgents: ['Super Bear', '招聘助理'],
      lastUsed: { time: '今天 10:40', summary: '招聘助理用于「产品经理简历初筛」', workbenchUrl: 'workbench.html' }
    },
    {
      id: 'gm-8',
      layer: 'project',
      scope: 'project',
      kind: '项目约定',
      status: 'confirmed',
      title: '商城售后回复优先核对公开商品服务说明',
      content: '回复商品规格与售后咨询时优先引用公开服务说明并附出处；涉及内部赔付底线仅作内部判断，严禁向买家外露原文',
      quote: '商城售后答复先核对公开商品服务说明，内部阶梯赔付底线只做内部判断，绝对不能把底价原文直接发给买家。',
      source: '商城售后复盘',
      doc: 'faq',
      sourceTime: '2026-11-26 15:10',
      dateLabel: '昨天 15:10',
      hits: 11,
      project: '商城大促售后',
      scopeNote: '仅在商城大促售后项目与授权智能体中生效',
      allowedAgents: ['Super Bear', '商城售后助手'],
      lastUsed: { time: '今天 10:15', summary: '商城售后助手用于「云感人体工学椅客诉答复」', workbenchUrl: 'workbench.html' }
    },
    {
      id: 'gm-7',
      layer: 'project',
      scope: 'project',
      kind: '工作经验',
      status: 'pending',
      title: '面试记录按项目经历、依据、待核实三栏整理',
      content: '从招聘复盘会话新提取，确认后可供招聘助理调用',
      quote: '面试评价统一按项目经历、判断依据、待核实问题三块写，方便横向对比。',
      source: '招聘复盘会话',
      doc: 'jd',
      sourceTime: '2026-11-27 09:15',
      dateLabel: '今天 09:15',
      hits: 0,
      project: 'Q4 产品招聘',
      scopeNote: '待确认后才可被智能体调用',
      allowedAgents: ['Super Bear', '招聘助理'],
      lastUsed: null
    }
  ];

  var SEED_PERSONAL = [
    {
      id: 'gm-1',
      layer: 'personal',
      scope: 'personal',
      kind: '沟通偏好',
      status: 'confirmed',
      title: '汇报先给结论，再列风险与行动',
      content: '先说明结论，随后列出主要风险与下一步行动',
      quote: '先把结论说清楚，再告诉我风险和下一步。',
      source: '项目复盘会话',
      sourceTime: '2026-11-27 10:20',
      dateLabel: '今天 10:20',
      hits: 18,
      project: '汇报习惯',
      scopeNote: '仅用于本人发起的任务',
      allowedAgents: ['Super Bear', '文档助手'],
      lastUsed: { time: '今天 10:40', summary: '文档助手用于「产品方案汇报」' }
    },
    {
      id: 'gm-5',
      layer: 'personal',
      scope: 'personal',
      kind: '沟通偏好',
      status: 'conflict',
      title: '周报使用简版还是详细版',
      content: '发现两次不同表述，请选择当前适用规则',
      quote: '内部例会用简版三点结论；月度经营复盘需要附完整指标明细。',
      source: '2 次会话',
      sourceTime: '2026-11-26 17:30',
      dateLabel: '昨天 17:30',
      hits: 4,
      project: '汇报习惯',
      scopeNote: '核对冲突前暂停自动调用',
      allowedAgents: ['Super Bear', '文档助手'],
      conflicts: [
        { key: 'concise', label: '表述 A（最近）', text: '周报控制在 3 条核心进展与风险，不贴原始长表', meta: '部门周会会话 · 昨天 17:30' },
        { key: 'detailed', label: '表述 B（较早）', text: '周报需附完整数据表与各项目阶段明细', meta: '经营复盘会话 · 2026-11-19 18:10' }
      ],
      lastUsed: { time: '2026-11-22 17:50', summary: '文档助手用于「产品团队周报汇总」' }
    },
    {
      id: 'gm-2',
      layer: 'personal',
      scope: 'personal',
      kind: '工作背景',
      status: 'confirmed',
      title: '我负责产品设计与跨部门协作',
      content: '负责企业 AI 产品设计，主要协作对象为研发和运营',
      quote: '我主要负责企业 AI 产品设计，日常和研发、运营一起推进项目。',
      source: '个人介绍',
      sourceTime: '2026-11-20 14:15',
      dateLabel: '2026-11-20',
      hits: 12,
      project: '仅本人可见',
      scopeNote: '仅用于本人发起的任务',
      allowedAgents: ['Super Bear', '文档助手', '会议秘书'],
      lastUsed: { time: '昨天 16:10', summary: 'Super Bear 用于「跨部门评审提纲整理」' }
    }
  ];

  var DOC_TO_KNOWLEDGE = {
    jd: {
      library: '人事招聘岗位 JD 与入职制度库',
      docTitle: '产品经理岗位说明书 v3（含五维评分标准）',
      permLabel: '仅指定部门角色可见'
    },
    minutes: {
      library: '行政休假差旅与例会督办制度库',
      docTitle: '跨部门例会行动项督办与差旅标准细则',
      permLabel: '允许对外原文引用'
    },
    leave: {
      library: '行政休假差旅与例会督办制度库',
      docTitle: '员工休假与考勤管理办法（2026现行版）',
      permLabel: '允许对外原文引用'
    },
    onboard: {
      library: '人事招聘岗位 JD 与入职制度库',
      docTitle: '新员工入职办理与首周带教指引 v2',
      permLabel: '仅指定部门角色可见'
    },
    faq: {
      library: '商城商品规格与公开售后库',
      docTitle: '云感人体工学椅 Pro 公开规格说明',
      permLabel: '允许对外原文引用'
    }
  };

  var LAYER_META = {
    org: {
      key: 'org',
      label: '公司与部门',
      accent: 'blue',
      icon: 'layers',
      branches: ['制度与红线', '人事行政部'],
      emptyText: '当前没有匹配的公司与部门记忆'
    },
    project: {
      key: 'project',
      label: '项目记忆',
      accent: 'teal',
      icon: 'project',
      branches: ['Q4 产品招聘', '商城大促售后'],
      emptyText: '当前没有匹配的项目记忆'
    },
    personal: {
      key: 'personal',
      label: '个人记忆',
      accent: 'amber',
      icon: 'lock',
      branches: ['汇报习惯', '仅本人可见'],
      emptyText: '当前没有匹配的个人记忆'
    }
  };

  function loadStore() {
    var fallback = {
      overrides: {},
      added: [],
      forgotten: [],
      sharedRecords: [
        { id: 'share-init-1', memoryId: 'gm-3', title: '招聘初筛要保留原文依据', kind: '部门共享', targetScope: 'department', targetLabel: '人事行政部', sharedAt: '2026-11-25 17:00', revoked: false }
      ],
      agentGlobalAllow: {
        'Super Bear': true,
        '文档助手': true,
        '招聘助理': true,
        '会议秘书': true,
        '数据分析师': false
      },
      profileOverrides: {},
      logs: []
    };
    try {
      var parsed = JSON.parse(D.read(STORAGE_KEY, '{}') || '{}');
      return Object.assign(fallback, parsed && typeof parsed === 'object' ? parsed : {});
    } catch (err) {
      return fallback;
    }
  }

  var store = loadStore();

  function saveStore() {
    var raw = JSON.stringify(store);
    try {
      localStorage.setItem((D.storagePrefix || 'ml-v4:') + STORAGE_KEY, raw);
    } catch (err) {
      D.toast('浏览器本地存储空间不足，暂未能保存更改');
      return false;
    }
    try {
      window.dispatchEvent(new CustomEvent('memory-data-change'));
    } catch (ignoreEvt) {}
    return true;
  }

  function commitStore(mutator, logEntry) {
    var snapshot = JSON.stringify(store);
    mutator(store);
    if (logEntry) {
      var now = new Date();
      var hh = String(now.getHours()).padStart(2, '0');
      var mm = String(now.getMinutes()).padStart(2, '0');
      if (!Array.isArray(store.logs)) store.logs = [];
      store.logs.unshift({
        id: 'log-' + Date.now(),
        kind: logEntry.kind,
        time: '刚刚 ' + hh + ':' + mm,
        memoryId: logEntry.memoryId || '',
        memoryTitle: logEntry.memoryTitle || '企业记忆',
        detail: logEntry.detail
      });
    }
    if (!saveStore()) {
      store = JSON.parse(snapshot);
      return false;
    }
    return true;
  }

  var uiState = {
    view: 'panorama', // panorama | org | project | personal | hybrid | review
    returnView: 'panorama',
    focusCluster: 'project', // org | project | personal
    graphZoom: 1,
    search: '',
    branchFilter: '',
    kindFilter: '',
    statusFilter: 'all', // all | review
    sort: 'updated',
    page: 1,
    pageSize: 6,
    selectedId: '',
    detailOpen: true,
    hmRecallQuery: '报销',
    hmOutboxTab: 'pending', // pending | synced | local
    hmCaptureScope: 'personal', // personal | workspace | bot
    hmCaptureDraft: '',
    hmLastGateResult: null
  };
  var isSelfMutatingHybrid = false;

  function getActiveUserRole() {
    try {
      var prof = JSON.parse(D.read('dsh-replica.apple-onboarding.v1', 'null') || 'null');
      return prof && prof.roleId ? prof.roleId : '';
    } catch (e) { return ''; }
  }

  function adaptGm2ForRole(item) {
    if (item.id !== 'gm-2') return item;
    var roleId = getActiveUserRole();
    if (roleId === 'hr') {
      return Object.assign({}, item, {
        title: '我负责人事招聘与入职协同',
        content: '负责岗位简历筛选、面试排期评估与新员工入职跟进，常与各用人部门配合',
        quote: '我平时主要负责公司招聘和新人入职协同，日常和各用人主管一起推进面试。',
        allowedAgents: ['Super Bear', '招聘助理', '文档助手'],
        lastUsed: { time: '昨天 16:10', summary: '招聘助理用于「候选人初筛评估汇总」' }
      });
    }
    if (roleId === 'admin') {
      return Object.assign({}, item, {
        title: '我负责行政运营与跨部门例会督办',
        content: '负责公司例会纪要跟进、差旅考勤制度答疑与日常办公保障',
        quote: '我主要负责行政运营和跨部门周会行动项跟进，经常解答同事的制度问题。',
        allowedAgents: ['Super Bear', '会议秘书', '文档助手'],
        lastUsed: { time: '昨天 16:10', summary: '会议秘书用于「跨部门周会纪要整理」' }
      });
    }
    if (roleId === 'mall') {
      return Object.assign({}, item, {
        title: '我负责电商运营与售后客户服务',
        content: '负责商品咨询解答、售后补偿方案审核与店铺高频问题整理',
        quote: '我日常负责商城客服与售后工单处理，既要回复及时又要守住内部赔付底线。',
        allowedAgents: ['Super Bear', '商城售后助手', '文档助手'],
        lastUsed: { time: '昨天 16:10', summary: '用于「本周高频售后问题复盘」' }
      });
    }
    return item;
  }

  function normalizeItemLayer(scope) {
    if (scope === 'org' || scope === 'enterprise' || scope === 'department') return 'org';
    if (scope === 'project') return 'project';
    return 'personal';
  }

  function buildLayerMemories(layer) {
    var list = [];
    var wb = window.DSH_WORKBENCH || WB;

    if (layer === 'org') {
      var customOrg = (store.added || []).filter(function (m) {
        return normalizeItemLayer(m.layer || m.scope) === 'org';
      }).map(function (m) {
        return Object.assign({ layer: 'org', scope: 'org' }, m);
      });
      var sharedOrg = (store.sharedRecords || []).filter(function (s) {
        return !s.revoked;
      }).map(function (s) {
        return {
          id: 'shared-' + s.id,
          layer: 'org',
          scope: 'org',
          kind: s.kind || '部门规范',
          status: 'confirmed',
          title: s.title,
          content: '由团队成员授权共享至' + s.targetLabel + '，供授权范围内协作复用',
          quote: s.title,
          source: '团队授权共享',
          sourceTime: s.sharedAt,
          dateLabel: String(s.sharedAt || '').split(' ')[0],
          hits: 5,
          project: s.targetLabel || '人事行政部',
          scopeNote: (s.targetLabel || '部门') + '可见 · 经负责人确认',
          allowedAgents: ['Super Bear', '文档助手'],
          lastUsed: { time: '本周', summary: (s.targetLabel || '部门') + '成员在协作任务中引用' }
        };
      });
      var wbEnterprise = wb && typeof wb.memories === 'function'
        ? wb.memories('enterprise').slice(0, 11).map(function (item) {
          return {
            id: 'wb-' + item.id,
            layer: 'org',
            scope: 'org',
            kind: '企业制度',
            status: 'confirmed',
            title: item.title,
            content: item.content,
            quote: item.content,
            source: item.source || '企业制度整理',
            doc: item.doc || 'leave',
            sourceTime: item.date + ' 09:30',
            dateLabel: item.date.slice(5).replace('-', '月') + '日',
            hits: item.hits || 6,
            project: '制度与红线',
            scopeNote: '企业授权共享 · 仅使用已确认条目',
            allowedAgents: ['Super Bear', '制度助手'],
            lastUsed: { time: '本周', summary: '全员协作任务按权限引用' }
          };
        })
        : [];
      var wbDept = wb && typeof wb.memories === 'function'
        ? wb.memories('department').slice(0, 21).map(function (item) {
          return {
            id: 'wb-' + item.id,
            layer: 'org',
            scope: 'org',
            kind: '部门规范',
            status: 'confirmed',
            title: item.title,
            content: item.content,
            quote: item.content,
            source: item.source || '人事行政部整理',
            doc: item.doc || 'minutes',
            sourceTime: item.date + ' 09:30',
            dateLabel: item.date.slice(5).replace('-', '月') + '日',
            hits: item.hits || 5,
            project: '人事行政部',
            scopeNote: '人事行政部可见 · 经负责人确认',
            allowedAgents: ['Super Bear', '会议秘书'],
            lastUsed: { time: '本周', summary: '部门例会与协同任务按权限引用' }
          };
        })
        : [];
      list = customOrg.concat(SEED_ORG, sharedOrg, wbEnterprise, wbDept);
    } else if (layer === 'project') {
      var customProj = (store.added || []).filter(function (m) {
        return normalizeItemLayer(m.layer || m.scope) === 'project';
      }).map(function (m) {
        return Object.assign({ layer: 'project', scope: 'project' }, m);
      });
      var projNames = ['Q4 产品招聘', '商城大促售后', '跨部门周会督办'];
      var wbProj = wb && typeof wb.memories === 'function'
        ? wb.memories('personal').slice(3, 15).map(function (item, idx) {
          var proj = projNames[idx % projNames.length];
          return {
            id: 'wb-' + item.id,
            layer: 'project',
            scope: 'project',
            kind: item.kind || '项目约定',
            status: 'confirmed',
            title: item.title,
            content: item.content,
            quote: item.content,
            source: item.source || (proj + '协作会话'),
            doc: item.doc || (proj === '商城大促售后' ? 'faq' : 'jd'),
            sourceTime: item.date + ' ' + (item.time || '14:20'),
            dateLabel: item.date.slice(5).replace('-', '月') + '日',
            hits: item.hits || (3 + (idx % 6)),
            project: proj,
            scopeNote: '仅在「' + proj + '」项目工作区内生效',
            allowedAgents: proj === '商城大促售后' ? ['Super Bear', '商城售后助手'] : proj === 'Q4 产品招聘' ? ['Super Bear', '招聘助理'] : ['Super Bear', '会议秘书'],
            lastUsed: { time: '近期协作', summary: '在「' + proj + '」任务中按需参考' }
          };
        })
        : [];
      list = customProj.concat(SEED_PROJECT, wbProj);
    } else {
      var customPersonal = (store.added || []).filter(function (m) {
        return normalizeItemLayer(m.layer || m.scope) === 'personal';
      }).map(function (m) {
        return Object.assign({ layer: 'personal', scope: 'personal' }, m);
      });
      var curatedPersonal = SEED_PERSONAL.map(adaptGm2ForRole);
      var wbPersonal = wb && typeof wb.memories === 'function'
        ? wb.memories('personal').slice(15, 20).map(function (item, idx) {
          return {
            id: 'wb-' + item.id,
            layer: 'personal',
            scope: 'personal',
            kind: item.kind || '工作习惯',
            status: 'confirmed',
            title: item.title,
            content: item.content,
            quote: item.content,
            source: item.source || '历史协作会话',
            doc: item.doc || '',
            sourceTime: item.date + ' ' + (item.time || '14:20'),
            dateLabel: item.date.slice(5).replace('-', '月') + '日',
            hits: item.hits || (2 + (idx % 5)),
            project: idx % 2 === 0 ? '汇报习惯' : '仅本人可见',
            scopeNote: '仅用于本人发起的任务',
            allowedAgents: ['Super Bear', '文档助手'],
            lastUsed: { time: '近期协作', summary: 'Super Bear 在个人任务中按需参考' }
          };
        })
        : [];
      list = customPersonal.concat(curatedPersonal, wbPersonal);
    }

    return list.filter(function (item) {
      return (store.forgotten || []).indexOf(item.id) < 0;
    }).map(function (item) {
      var ov = store.overrides && store.overrides[item.id];
      return ov ? Object.assign({}, item, ov) : item;
    });
  }

  function isReviewNeeded(item) {
    return item.status === 'pending' || item.status === 'conflict';
  }

  function buildAllData() {
    var org = buildLayerMemories('org');
    var project = buildLayerMemories('project');
    var personal = buildLayerMemories('personal');
    var all = org.concat(project, personal);
    var reviewList = all.filter(isReviewNeeded);
    return {
      org: org,
      project: project,
      personal: personal,
      all: all,
      reviewList: reviewList,
      counts: {
        total: all.length,
        review: reviewList.length,
        org: org.length,
        project: project.length,
        personal: personal.length
      }
    };
  }

  function getCounts() {
    return buildAllData().counts;
  }

  function findItemById(id) {
    var bundle = buildAllData();
    for (var i = 0; i < bundle.all.length; i++) {
      if (bundle.all[i].id === id) return bundle.all[i];
    }
    return null;
  }

  function isItemPaused(item) {
    return Boolean(item && (item.paused || item.status === 'paused'));
  }

  function updateItem(id, patch, logEntry) {
    return commitStore(function (s) {
      s.overrides[id] = Object.assign({}, s.overrides[id] || {}, patch);
    }, logEntry);
  }

  function getWikiRefForMemory(item) {
    if (!item) return null;
    if (item.doc && DOC_TO_KNOWLEDGE[item.doc]) return DOC_TO_KNOWLEDGE[item.doc];
    return null;
  }

  function statusBadge(item) {
    if (isItemPaused(item)) {
      return '<span class="gm2-status-pill is-paused"><i class="gm2-dot"></i>已暂停</span>';
    }
    if (item.status === 'pending') {
      return '<span class="gm2-status-pill is-review"><i class="gm2-dot"></i>待核对</span>';
    }
    if (item.status === 'conflict') {
      var label = item.docChanged ? '待核对 · 制度更新' : '待核对';
      return '<span class="gm2-status-pill is-review"><i class="gm2-dot"></i>' + label + '</span>';
    }
    return '<span class="gm2-status-pill is-confirmed"><i class="gm2-dot"></i>已确认</span>';
  }

  function kindClass(kind) {
    if (kind === '沟通偏好' || kind === '企业红线' || kind === '企业制度') return 'gm2-type-blue';
    if (kind === '工作背景' || kind === '工作经验') return 'gm2-type-amber';
    return 'gm2-type-slate';
  }

  function layerBadgeLabel(layer) {
    return (LAYER_META[layer] && LAYER_META[layer].label) || '个人记忆';
  }

  function renderKmHubBar(counts) {
    var ORG = window.DSH_ORG_V2;
    var reviewActive = uiState.view === 'review';
    var reviewBtn = counts.review > 0
      ? '<button type="button" class="km-btn em-review-action-btn' + (reviewActive ? ' is-active' : '') + '" data-gm2-action="toggle-review" aria-pressed="' + String(reviewActive) + '"><span>待核对</span><strong>' + counts.review + '</strong></button>'
      : '<span class="em-all-checked-pill">' + I('check-circle-fill', 14) + '<span>全部已核对</span></span>';
    var actions =
      reviewBtn +
      '<button type="button" class="km-btn km-btn-primary" data-gm2-action="open-add">' + I('plus-outline', 15) + '<span>记一条</span></button>';
    if (ORG && typeof ORG.renderKmShellTop === 'function') {
      return ORG.renderKmShellTop({
        activeTab: 'memory',
        subtitle: '沉淀公司经验、项目上下文与个人习惯',
        counts: { memTotal: counts.total, memReview: counts.review },
        actionsHtml: actions
      });
    }
    return '';
  }

  function renderTopToolbar() {
    var searching = Boolean(uiState.search.trim());
    var activeTab = searching ? '' : uiState.view;
    var navItems = [
      ['panorama', '全景图谱'],
      ['org', '公司与部门'],
      ['project', '项目记忆'],
      ['personal', '个人记忆'],
      ['hybrid', '本地同步与召回']
    ];
    return (
      '<div class="em-toolbar">' +
        '<nav class="em-view-pills" role="tablist" aria-label="企业记忆分层视图">' +
          navItems.map(function (it) {
            var isActive = activeTab === it[0];
            return '<button type="button" role="tab" aria-selected="' + String(isActive) + '" class="em-toolbar-pill' + (isActive ? ' is-active' : '') + '" data-gm2-action="switch-view" data-view="' + it[0] + '">' + it[1] + '</button>';
          }).join('') +
        '</nav>' +
        '<label class="km-search-capsule em-search-capsule">' +
          I('search-outline', 14) +
          '<input type="search" placeholder="搜索记忆…" aria-label="搜索企业记忆" value="' + E(uiState.search) + '" data-gm2-search>' +
          '<button type="button" class="em-search-clear" data-gm2-action="clear-search" aria-label="清空搜索"' + (searching ? '' : ' hidden') + '>' + I('close-outline', 13) + '</button>' +
        '</label>' +
      '</div>'
    );
  }

  var HM_RECALL_CHIPS = [
    { query: '报销', badge: '2 字' },
    { query: '红熊', badge: '2 字' },
    { query: '发票抬头', badge: '4 字' },
    { query: '华东仓', badge: '3 字' }
  ];

  var HM_CAPTURE_PRESETS = {
    secret: {
      scope: 'personal',
      text: '调试配置同步：上游临时密钥 sk-live-9x8a7b6c5d4e3f2a 写入本地备忘，切勿上传至远端记忆熊。'
    },
    pii: {
      scope: 'workspace',
      text: '华东仓值班负责人林晓手机 13912345678，内网巡检节点 10.24.8.15，本机归档路径 /Users/linxiao/ops-notes，邮箱 linxiao@redbear.cn。'
    },
    clean: {
      scope: 'workspace',
      text: 'Q4 商城大促售后约定：外箱轻微压瘪优先赠送 20 元无门槛关怀券并免费补寄配件，24 小时内回访确认。'
    }
  };

  function getHybridApi() {
    return window.DSH_V4 && window.DSH_V4.memory ? window.DSH_V4.memory : null;
  }

  function getHybridBuckets(st) {
    var outbox = Array.isArray(st && st.outbox) ? st.outbox : [];
    var items = Array.isArray(st && st.items) ? st.items : [];
    var pendingRows = outbox.filter(function (r) {
      return r.state === 'pending' || r.state === 'retry_wait';
    });
    var uncertainRows = outbox.filter(function (r) {
      return r.state === 'uncertain';
    });
    var activeOutboxRows = uncertainRows.concat(pendingRows);
    var syncedItems = items.filter(function (it) {
      return it.syncTier === 'synced';
    });
    var localOnlyItems = items.filter(function (it) {
      return it.syncTier === 'local-only';
    });
    var outboxByItemId = {};
    outbox.forEach(function (r) {
      if (r && r.itemId && !outboxByItemId[r.itemId]) outboxByItemId[r.itemId] = r;
    });
    return {
      pendingRows: pendingRows,
      uncertainRows: uncertainRows,
      activeOutboxRows: activeOutboxRows,
      syncedItems: syncedItems,
      localOnlyItems: localOnlyItems,
      outboxByItemId: outboxByItemId
    };
  }

  function hmHighlight(text, query) {
    var raw = String(text || '');
    var q = String(query || '').trim();
    if (!q) return E(raw);
    var rawLower = raw.toLowerCase();
    var qLower = q.toLowerCase();
    var out = '';
    var cursor = 0;
    var idx = rawLower.indexOf(qLower, cursor);
    while (idx >= 0) {
      out += E(raw.slice(cursor, idx));
      out += '<mark class="hm-hl">' + E(raw.slice(idx, idx + q.length)) + '</mark>';
      cursor = idx + q.length;
      idx = rawLower.indexOf(qLower, cursor);
    }
    out += E(raw.slice(cursor));
    return out;
  }

  function hmScopeBadgeText(scopeKind, scopeId) {
    if (scopeKind === 'workspace') return '工作区 · ' + (scopeId || 'workspace');
    if (scopeKind === 'bot') return 'Bot 私有 · ' + (scopeId || 'local');
    return '个人记忆 · personal';
  }

  function hmTierClass(tierText) {
    var s = String(tierText || '');
    if (s.indexOf('L0') >= 0) return 'is-l0';
    if (s.indexOf('L2') >= 0) return 'is-l2';
    return 'is-l1';
  }

  function renderHybridStatusStrip() {
    var memApi = getHybridApi();
    if (!memApi) return '';
    var st = memApi.getState();
    var b = getHybridBuckets(st);
    var online = Boolean(st.remoteOnline);
    var policyVer = st.policyVersion || 'redact-v2.4';

    return (
      '<section class="hm-status-strip gm2-card-surface" data-hm-status-strip aria-label="本地记忆同步与脱敏引擎实时状态">' +
        '<div class="hm-strip-left">' +
          '<span class="hm-engine-chip">' +
            I('database-outline', 14) +
            '<span>独立 node:sqlite (WAL) + RedactionGate (' + E(policyVer) + ')</span>' +
          '</span>' +
          '<span class="hm-remote-pill ' + (online ? 'is-online' : 'is-offline') + '">' +
            '<i class="hm-status-dot" aria-hidden="true"></i>' +
            '<span>' + (online ? '远端在线' : '离线模式 · partial') + '</span>' +
          '</span>' +
          '<button type="button" class="hm-toggle-remote-btn' + (online ? '' : ' is-offline') + '" data-hm-action="toggle-remote">' +
            (online ? '模拟断网' : '恢复在线') +
          '</button>' +
        '</div>' +
        '<div class="hm-strip-stats" role="group" aria-label="混合记忆同步统计快捷切换">' +
          '<button type="button" class="hm-stat-pill' + (uiState.view === 'hybrid' && uiState.hmOutboxTab === 'pending' ? ' is-current' : '') + '" data-hm-action="open-hybrid-pane" data-tab="pending">' +
            '<span>待上云</span><strong>' + b.pendingRows.length + '</strong>' +
          '</button>' +
          '<button type="button" class="hm-stat-pill is-uncertain' + (b.uncertainRows.length > 0 ? ' has-alert' : '') + '" data-hm-action="open-hybrid-pane" data-tab="pending">' +
            '<span>uncertain</span><strong>' + b.uncertainRows.length + '</strong>' +
          '</button>' +
          '<button type="button" class="hm-stat-pill is-synced' + (uiState.view === 'hybrid' && uiState.hmOutboxTab === 'synced' ? ' is-current' : '') + '" data-hm-action="open-hybrid-pane" data-tab="synced">' +
            '<span>已上云</span><strong>' + b.syncedItems.length + '</strong>' +
          '</button>' +
          '<button type="button" class="hm-stat-pill is-local' + (uiState.view === 'hybrid' && uiState.hmOutboxTab === 'local' ? ' is-current' : '') + '" data-hm-action="open-hybrid-pane" data-tab="local">' +
            '<span>仅本机</span><strong>' + b.localOnlyItems.length + '</strong>' +
          '</button>' +
        '</div>' +
      '</section>'
    );
  }

  function renderHybridRecallOutput(memApi, st) {
    var query = String(uiState.hmRecallQuery || '');
    var qTrim = query.trim();
    var res = memApi.recall(query);
    var engineCls = !qTrim ? 'is-all' : (qTrim.length <= 2 ? 'is-like' : 'is-fts');

    var offlineBanner = res.remoteDegraded
      ? '<div class="hm-offline-banner" role="status" data-hm-offline-banner>' +
          '<div class="hm-offline-banner-head">' +
            I('warning-triangle-outline', 15) +
            '<strong>partial: true · remoteDegraded: true — 离线模式：仅命中本机缓存，云端组织记忆暂不可达</strong>' +
          '</div>' +
          '<p>degraded: false · 已完整保留以下 ' + res.items.length + ' 条 L0 / L1 本机命中结果（不吞结果），恢复联网后自动补齐 L2 远端 RRF 融合。</p>' +
        '</div>'
      : '';

    var traceHtml = (res.trace || []).map(function (t) {
      var cls = t.ok ? 'is-ok' : 'is-partial';
      return (
        '<span class="hm-trace-pill ' + cls + '" title="' + E(t.note || 'OK') + '">' +
          '<i class="hm-status-dot" aria-hidden="true"></i>' +
          '<code class="hm-mono">' + E(t.stage) + '</code>' +
          '<span>' + E(String(t.ms)) + 'ms</span>' +
          (t.note ? '<em class="hm-trace-note">' + E(t.note) + '</em>' : '') +
        '</span>'
      );
    }).join('');

    var itemsHtml = res.items.length
      ? '<div class="hm-recall-list">' +
          res.items.map(function (it) {
            return (
              '<article class="hm-recall-item">' +
                '<div class="hm-recall-item-head">' +
                  '<span class="hm-tier-pill ' + hmTierClass(it.hitTier) + '">' + E(it.hitTier) + '</span>' +
                  '<span class="hm-meta-chip">' + E(hmScopeBadgeText(it.scopeKind, it.scopeId)) + '</span>' +
                  '<span class="hm-meta-muted">' + E(it.source) + '</span>' +
                  '<span class="hm-meta-muted hm-align-end">' + E(it.createdAt) + '</span>' +
                '</div>' +
                '<p class="hm-recall-text">' + hmHighlight(it.redactedText, qTrim) + '</p>' +
                (it.taskId
                  ? '<div class="hm-recall-item-foot"><span class="hm-mono-tag">data.task_id: ' + E(it.taskId) + '</span><span class="hm-mono-tag">' + E(it.policyVersion || st.policyVersion) + '</span></div>'
                  : '') +
              '</article>'
            );
          }).join('') +
        '</div>'
      : '<div class="hm-empty-box">未在本机缓存中命中「' + E(qTrim) + '」，可尝试切换上方实测词或通过右侧 RedactionGate 写入一条新记忆。</div>';

    return (
      '<div class="hm-recall-meta">' +
        '<span class="hm-engine-badge ' + engineCls + '">' + E(res.matchEngine) + '</span>' +
        '<div class="hm-recall-kpis">' +
          '<span class="hm-kpi-pill">延迟 <strong>' + E(String(res.latencyMs)) + 'ms</strong></span>' +
          '<span class="hm-kpi-pill">命中 <strong>' + res.items.length + '</strong> 条</span>' +
          '<span class="hm-kpi-pill is-contract">degraded: false</span>' +
        '</div>' +
      '</div>' +
      offlineBanner +
      '<div class="hm-trace-row" aria-label="三阶段召回 Trace">' + traceHtml + '</div>' +
      itemsHtml
    );
  }

  function renderGateFeedbackCard(entry) {
    if (!entry || !entry.result) return '';
    var r = entry.result;
    var gate = r.gate || {};
    var rules = Array.isArray(gate.rules) ? gate.rules : [];

    if (r.blocked) {
      return (
        '<div class="hm-gate-result is-blocked" role="status" data-hm-gate-result>' +
          '<div class="hm-gate-result-head">' +
            I('warning-triangle-outline', 15) +
            '<strong>Fail-Closed 阻断 · 命中密钥规则 ' + E(rules.join(' · ') || 'SEC-BLOCK') + '</strong>' +
          '</div>' +
          '<p>已拒绝明文落盘与上云：敏感凭据未写入业务 L0 缓存，也未进入 Outbox 队列；已在「仅本机私有」留存脱敏拦截审计记录。</p>' +
          '<div class="hm-gate-audit-line">' + E(gate.redactedText || '') + '</div>' +
        '</div>'
      );
    }

    var localOnly = entry.scopeKind === 'bot';
    if (gate.masked) {
      return (
        '<div class="hm-gate-result is-masked" role="status" data-hm-gate-result>' +
          '<div class="hm-gate-result-head">' +
            I('shield-outline', 15) +
            '<strong>脱敏掩码后放行 · 命中规则 ' + E(rules.join(' · ')) + '</strong>' +
          '</div>' +
          '<div class="hm-diff-grid">' +
            '<div class="hm-diff-box"><span>脱敏前原文摘要</span><p>' + E(entry.rawText) + '</p></div>' +
            '<div class="hm-diff-box is-after"><span>脱敏后落盘文本</span><p>' + E(gate.redactedText) + '</p></div>' +
          '</div>' +
          '<p class="hm-gate-foot">' +
            (localOnly
              ? '已写入 Bot 私有本地 WAL（永不出机，不入 Outbox）。'
              : ('已单事务写入本地 L0 WAL 并入 Outbox 待上云队列（' + E(r.outbox ? r.outbox.idempotencyKey : '') + '）。')) +
          '</p>' +
        '</div>'
      );
    }

    return (
      '<div class="hm-gate-result is-clean" role="status" data-hm-gate-result>' +
        '<div class="hm-gate-result-head">' +
          I('check-circle-fill', 15) +
          '<strong>清洁文本放行 · 0 条高危/敏感规则命中</strong>' +
        '</div>' +
        '<p>' +
          (localOnly
            ? '已落盘至 Bot 私有本地 WAL（永不出机，不入 Outbox），可立即在左侧 L1 本地召回。'
            : ('已单事务落本地 L0 缓冲并入异步 Outbox（' + E(r.outbox ? r.outbox.idempotencyKey : '') + '），本地立即可召回，等待后台异步同步至远端记忆熊。')) +
        '</p>' +
      '</div>'
    );
  }

  function renderHybridOutboxPane(st, buckets) {
    var tab = uiState.hmOutboxTab || 'pending';

    if (tab === 'pending') {
      if (!buckets.activeOutboxRows.length) {
        return '<div class="hm-empty-box">待上云 Outbox 队列已清空，所有记录均已同步或核对完毕。可在上方写入器添加新记忆继续演练。</div>';
      }
      return (
        '<div class="hm-outbox-list">' +
          buckets.activeOutboxRows.map(function (row) {
            var isUncertain = row.state === 'uncertain';
            var isRetry = row.state === 'retry_wait';
            var stateLabel = isUncertain
              ? 'uncertain · 严禁自动重试'
              : (isRetry ? 'retry_wait · 断网退避' : 'pending · 待推送');
            var stateCls = isUncertain ? 'is-uncertain' : (isRetry ? 'is-retry' : 'is-pending');

            return (
              '<article class="hm-outbox-row ' + stateCls + '" data-outbox-id="' + E(row.id) + '">' +
                '<div class="hm-outbox-row-head">' +
                  '<span class="hm-outbox-state ' + stateCls + '"><i class="hm-status-dot" aria-hidden="true"></i>' + stateLabel + '</span>' +
                  '<span class="hm-meta-chip">' + E(row.scopeLabel || '个人记忆') + '</span>' +
                  '<span class="hm-mono-tag">Idempotency-Key: ' + E(row.idempotencyKey || '—') + '</span>' +
                  '<span class="hm-mono-tag">' + E(row.policyVersion || st.policyVersion) + '</span>' +
                  '<span class="hm-meta-muted hm-align-end">尝试 ' + E(String(row.attempts || 0)) + ' 次 · ' + E(row.updatedAt || '') + '</span>' +
                '</div>' +
                '<p class="hm-outbox-preview">' + E(row.preview || '') + '</p>' +
                (isUncertain
                  ? '<div class="hm-uncertain-alert" role="alert">' +
                      '<div class="hm-uncertain-alert-copy">' +
                        I('warning-triangle-outline', 15) +
                        '<div>' +
                          '<strong>发包后超时失联 · 严禁自动重试（防止旧服务端非幂等制造不可删重复记忆）</strong>' +
                          '<p>' + E(row.lastError || 'POST /v1/memory/write 发包后响应超时') + '</p>' +
                        '</div>' +
                      '</div>' +
                      '<div class="hm-row-actions">' +
                        '<button type="button" class="hm-btn hm-btn-ok" data-hm-action="reconcile-acked" data-outbox-id="' + E(row.id) + '">人工核对已入库</button>' +
                        '<button type="button" class="hm-btn hm-btn-ghost" data-hm-action="reconcile-discard" data-outbox-id="' + E(row.id) + '">放弃同步仅留本机</button>' +
                        (st.idempotencyUpgrade
                          ? '<button type="button" class="hm-btn hm-btn-primary" data-hm-action="reconcile-replay" data-outbox-id="' + E(row.id) + '">按 Idempotency-Key 安全核对重放</button>'
                          : '<span class="hm-locked-hint">开启 V2 Idempotency-Key 开关可解锁安全核对重放</span>') +
                      '</div>' +
                    '</div>'
                  : '<div class="hm-outbox-note">' +
                      '<span>' + E(row.nextAt || '待异步推送') + '</span>' +
                      (row.lastError ? '<span class="hm-outbox-err">' + E(row.lastError) + '</span>' : '') +
                    '</div>') +
              '</article>'
            );
          }).join('') +
        '</div>'
      );
    }

    if (tab === 'synced') {
      if (!buckets.syncedItems.length) {
        return '<div class="hm-empty-box">暂无已上云同步的记录。</div>';
      }
      return (
        '<div class="hm-outbox-list">' +
          buckets.syncedItems.map(function (it) {
            var ob = buckets.outboxByItemId[it.id] || null;
            var taskId = it.taskId || (ob && ob.receiptTaskId) || 'mb-task-synced';
            var receiptNote = (ob && ob.nextAt) || '远端已受理（单值 data.task_id 兼容解码）';
            return (
              '<article class="hm-outbox-row is-acked">' +
                '<div class="hm-outbox-row-head">' +
                  '<span class="hm-outbox-state is-acked"><i class="hm-status-dot" aria-hidden="true"></i>已上云同步</span>' +
                  '<span class="hm-meta-chip">' + E(hmScopeBadgeText(it.scopeKind, it.scopeId)) + '</span>' +
                  '<span class="hm-mono-tag is-task">data.task_id: ' + E(taskId) + '</span>' +
                  '<span class="hm-mono-tag">policyVersion: ' + E(it.policyVersion || st.policyVersion) + '</span>' +
                  '<span class="hm-meta-muted hm-align-end">' + E(it.createdAt || '') + '</span>' +
                '</div>' +
                '<p class="hm-outbox-preview">' + E(it.redactedText || '') + '</p>' +
                '<div class="hm-outbox-note">' +
                  '<span>' + E(it.source || '') + ' · ' + E(receiptNote) + '</span>' +
                  (ob && ob.idempotencyKey ? '<span class="hm-mono-tag">' + E(ob.idempotencyKey) + '</span>' : '') +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</div>'
      );
    }

    if (!buckets.localOnlyItems.length) {
      return '<div class="hm-empty-box">暂无仅本机私有条目或拦截审计记录。</div>';
    }
    return (
      '<div class="hm-outbox-list">' +
        buckets.localOnlyItems.map(function (it) {
          var isBlocked = Boolean(it.blockedReason);
          var isBot = it.scopeKind === 'bot';
          var kindLabel = isBlocked
            ? 'RedactionGate 拦截审计'
            : (isBot ? ('Bot 私有 MEMORY.md · ' + (it.scopeId || 'bot')) : '已放弃上云 · 仅留本机副本');
          var kindCls = isBlocked ? 'is-blocked' : (isBot ? 'is-bot' : 'is-local');

          return (
            '<article class="hm-outbox-row ' + kindCls + '">' +
              '<div class="hm-outbox-row-head">' +
                '<span class="hm-local-forever-badge">' + emIcon('lock', 12) + '<span>永不出机</span></span>' +
                '<span class="hm-outbox-state ' + kindCls + '">' + E(kindLabel) + '</span>' +
                '<span class="hm-mono-tag">' + E(it.policyVersion || st.policyVersion) + '</span>' +
                (Array.isArray(it.rules) && it.rules.length ? '<span class="hm-mono-tag">' + E(it.rules.join(' · ')) + '</span>' : '') +
                '<span class="hm-meta-muted hm-align-end">' + E(it.createdAt || '') + '</span>' +
              '</div>' +
              '<p class="hm-outbox-preview">' + E(it.redactedText || '') + '</p>' +
              '<div class="hm-outbox-note">' +
                '<span>' + E(it.source || '仅本机 SQLite 存储') + ' · 绝不写入远端 Outbox</span>' +
              '</div>' +
            '</article>'
          );
        }).join('') +
      '</div>'
    );
  }

  function renderHybridView() {
    var memApi = getHybridApi();
    if (!memApi) {
      return '<section class="hm-card gm2-card-surface"><p class="hm-empty-box">Hybrid Memory 运行时尚未就绪。</p></section>';
    }
    var st = memApi.getState();
    var buckets = getHybridBuckets(st);
    var online = Boolean(st.remoteOnline);
    var qTrim = String(uiState.hmRecallQuery || '').trim();
    var outboxTab = uiState.hmOutboxTab || 'pending';
    var scopeVal = uiState.hmCaptureScope || 'personal';

    return (
      '<div class="hm-view" data-hm-view>' +
        '<div class="hm-top-grid">' +
          '<section class="hm-card gm2-card-surface hm-recall-card" aria-label="双层中文召回实测区">' +
            '<header class="hm-card-head">' +
              '<div class="hm-card-title-group">' +
                '<h2>双层中文召回实测（L0 + L1 ∥ L2）</h2>' +
                '<p class="hm-card-sub">验证 1-2 字受权 LIKE 兜底、≥3 字 FTS5 trigram 与远端离线 partial 降级不丢结果</p>' +
              '</div>' +
              '<button type="button" class="hm-btn ' + (online ? 'hm-btn-warn-ghost' : 'hm-btn-ok') + '" data-hm-action="toggle-remote">' +
                (online ? '模拟远端记忆熊离线' : '恢复远端记忆熊在线') +
              '</button>' +
            '</header>' +

            '<div class="hm-recall-controls">' +
              '<label class="hm-recall-input-wrap">' +
                I('search-outline', 14) +
                '<input type="search" value="' + E(uiState.hmRecallQuery) + '" placeholder="输入中文关键词实测 L0+L1∥L2 召回…" aria-label="双层中文召回实测输入框" data-hm-recall-input>' +
                '<button type="button" class="em-search-clear" data-hm-action="clear-recall" aria-label="清空召回词"' + (qTrim ? '' : ' hidden') + '>' + I('close-outline', 13) + '</button>' +
              '</label>' +
              '<div class="hm-chip-row" role="group" aria-label="一键实测词">' +
                '<span class="hm-chip-label">一键实测：</span>' +
                HM_RECALL_CHIPS.map(function (c) {
                  var active = qTrim === c.query;
                  return (
                    '<button type="button" class="hm-chip' + (active ? ' is-active' : '') + '" data-hm-action="set-recall" data-query="' + E(c.query) + '">' +
                      '<span>' + E(c.query) + '</span><small>' + E(c.badge) + '</small>' +
                    '</button>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +

            '<div class="hm-recall-output" data-hm-recall-output>' +
              renderHybridRecallOutput(memApi, st) +
            '</div>' +
          '</section>' +

          '<section class="hm-card gm2-card-surface hm-capture-card" aria-label="写前 Fail-Closed 脱敏门禁写入器">' +
            '<header class="hm-card-head">' +
              '<div class="hm-card-title-group">' +
                '<h2>写前 Fail-Closed 脱敏门禁（RedactionGate）</h2>' +
                '<p class="hm-card-sub">所有待写入记忆离开业务线程前先过脱敏门禁：密钥直接阻断，PII/内网地址掩码后落盘</p>' +
              '</div>' +
              '<span class="hm-mono-tag">' + E(st.policyVersion || 'redact-v2.4') + '</span>' +
            '</header>' +

            '<div class="hm-preset-row" role="group" aria-label="脱敏门禁测试用例填充">' +
              '<button type="button" class="hm-preset-btn is-danger" data-hm-action="fill-capture" data-preset="secret">测试含 sk- 密钥（触发阻断）</button>' +
              '<button type="button" class="hm-preset-btn is-pii" data-hm-action="fill-capture" data-preset="pii">测试含手机号/内网IP（触发掩码）</button>' +
              '<button type="button" class="hm-preset-btn" data-hm-action="fill-capture" data-preset="clean">测试正常业务约定</button>' +
            '</div>' +

            '<form class="hm-capture-form" data-hm-capture-form>' +
              '<textarea class="hm-textarea" name="text" rows="3" placeholder="输入拟写入本地记忆库的文本，测试 Fail-Closed 密钥拦截、PII 掩码或单事务 L0 + Outbox 写入…" aria-label="脱敏门禁测试写入内容" data-hm-capture-input>' + E(uiState.hmCaptureDraft) + '</textarea>' +
              '<div class="hm-capture-foot">' +
                '<div class="hm-scope-group" role="radiogroup" aria-label="记忆写入域">' +
                  [
                    ['personal', '个人记忆'],
                    ['workspace', '工作区记忆'],
                    ['bot', 'Bot 私有仅本机']
                  ].map(function (opt) {
                    var checked = scopeVal === opt[0];
                    return (
                      '<label class="hm-scope-pill' + (checked ? ' is-active' : '') + '">' +
                        '<input type="radio" name="scopeKind" value="' + opt[0] + '"' + (checked ? ' checked' : '') + ' data-hm-capture-scope>' +
                        '<span>' + opt[1] + '</span>' +
                      '</label>'
                    );
                  }).join('') +
                '</div>' +
                '<button type="submit" class="hm-btn hm-btn-primary">通过 RedactionGate 写入本地 WAL</button>' +
              '</div>' +
            '</form>' +

            renderGateFeedbackCard(uiState.hmLastGateResult) +
          '</section>' +
        '</div>' +

        '<section class="hm-card gm2-card-surface hm-outbox-card" data-hm-outbox aria-label="异步 Outbox 三视图分栏">' +
          '<header class="hm-outbox-bar">' +
            '<div class="hm-outbox-tabs" role="tablist" aria-label="Outbox 同步状态分栏">' +
              '<button type="button" role="tab" aria-selected="' + String(outboxTab === 'pending') + '" class="hm-outbox-tab' + (outboxTab === 'pending' ? ' is-active' : '') + '" data-hm-action="switch-outbox-tab" data-tab="pending">' +
                '<span>待上云 Outbox</span>' +
                '<em class="hm-tab-count' + (buckets.uncertainRows.length > 0 ? ' is-alert' : '') + '">' + buckets.activeOutboxRows.length + '</em>' +
              '</button>' +
              '<button type="button" role="tab" aria-selected="' + String(outboxTab === 'synced') + '" class="hm-outbox-tab' + (outboxTab === 'synced' ? ' is-active' : '') + '" data-hm-action="switch-outbox-tab" data-tab="synced">' +
                '<span>已上云同步</span>' +
                '<em class="hm-tab-count">' + buckets.syncedItems.length + '</em>' +
              '</button>' +
              '<button type="button" role="tab" aria-selected="' + String(outboxTab === 'local') + '" class="hm-outbox-tab' + (outboxTab === 'local' ? ' is-active' : '') + '" data-hm-action="switch-outbox-tab" data-tab="local">' +
                '<span>仅本机私有</span>' +
                '<em class="hm-tab-count">' + buckets.localOnlyItems.length + '</em>' +
              '</button>' +
            '</div>' +
            '<div class="hm-outbox-actions">' +
              '<button type="button" class="hm-btn hm-btn-primary" data-hm-action="flush">推送待传队列</button>' +
              '<button type="button" class="hm-btn hm-btn-warn-ghost" data-hm-action="flush-timeout">模拟发包后超时（进 uncertain）</button>' +
              '<button type="button" class="hm-idem-toggle' + (st.idempotencyUpgrade ? ' is-on' : '') + '" role="switch" aria-checked="' + String(Boolean(st.idempotencyUpgrade)) + '" data-hm-action="toggle-idem">' +
                '<span class="hm-idem-dot" aria-hidden="true"></span>' +
                '<span>V2 服务端 Idempotency-Key 增强：' + (st.idempotencyUpgrade ? '已开启' : '未开启') + '</span>' +
              '</button>' +
            '</div>' +
          '</header>' +

          '<div class="hm-outbox-body" data-hm-outbox-body>' +
            renderHybridOutboxPane(st, buckets) +
          '</div>' +
        '</section>' +
      '</div>'
    );
  }

  function clusterPopoverMeta(clusterKey, bundle) {
    if (clusterKey === 'org') {
      var orgRev = bundle.org.filter(isReviewNeeded).length;
      return {
        posClass: 'is-pos-org',
        text: orgRev > 0 ? ('公司与部门 · 含 ' + orgRev + ' 条待核对') : ('公司与部门 · 已同步 ' + bundle.org.length + ' 条规范'),
        cta: '进入查看 →'
      };
    }
    if (clusterKey === 'personal') {
      var persRev = bundle.personal.filter(isReviewNeeded).length;
      return {
        posClass: 'is-pos-personal',
        text: persRev > 0 ? ('个人记忆 · 仅本人可见 · ' + persRev + ' 条待核对') : '个人记忆 · 仅本人可见',
        cta: '进入查看 →'
      };
    }
    return {
      posClass: 'is-pos-project',
      text: '项目记忆 · 已关联 3 个智能体',
      cta: '进入查看 →'
    };
  }

  function renderPanoramaView(bundle) {
    var counts = bundle.counts;
    var focus = LAYER_META[uiState.focusCluster] ? uiState.focusCluster : 'project';
    var pop = clusterPopoverMeta(focus, bundle);
    var zoom = Math.max(0.85, Math.min(1.2, uiState.graphZoom || 1));

    var cards = [
      { key: 'org', items: bundle.org },
      { key: 'project', items: bundle.project },
      { key: 'personal', items: bundle.personal }
    ];

    return (
      '<section class="em-panorama-card gm2-card-surface" aria-label="企业记忆全景图谱">' +
        '<header class="em-panorama-head">' +
          '<div class="em-panorama-title">' +
            '<h2>企业记忆全景图谱</h2>' +
            '<span class="em-panorama-count">' + counts.total + ' 条活跃</span>' +
          '</div>' +
          '<div class="em-zoom-controls" aria-label="图谱缩放控制">' +
            '<button type="button" class="em-zoom-btn" data-gm2-action="graph-zoom" data-dir="in" aria-label="放大图谱" title="放大">+</button>' +
            '<button type="button" class="em-zoom-btn" data-gm2-action="graph-zoom" data-dir="out" aria-label="缩小图谱" title="缩小">−</button>' +
            '<button type="button" class="em-zoom-btn is-reset" data-gm2-action="graph-zoom" data-dir="reset">复位</button>' +
          '</div>' +
        '</header>' +

        '<div class="em-graph-viewport">' +
          '<div class="em-graph-stage" style="--em-zoom:' + zoom.toFixed(2) + '">' +
            '<svg class="em-graph-svg" viewBox="0 0 1000 320" preserveAspectRatio="none" aria-hidden="true">' +
              '<defs>' +
                '<linearGradient id="em-line-org" x1="100%" y1="50%" x2="0%" y2="50%"><stop offset="0%" stop-color="#3b82f6" stop-opacity="0.72"/><stop offset="100%" stop-color="#60a5fa" stop-opacity="0.45"/></linearGradient>' +
                '<linearGradient id="em-line-project" x1="0%" y1="60%" x2="100%" y2="40%"><stop offset="0%" stop-color="#2563eb" stop-opacity="0.62"/><stop offset="100%" stop-color="#14b8a6" stop-opacity="0.72"/></linearGradient>' +
                '<linearGradient id="em-line-personal" x1="0%" y1="40%" x2="100%" y2="60%"><stop offset="0%" stop-color="#60a5fa" stop-opacity="0.52"/><stop offset="100%" stop-color="#f59e0b" stop-opacity="0.70"/></linearGradient>' +
              '</defs>' +
              '<path class="em-edge is-org' + (focus === 'org' ? ' is-active' : '') + '" d="M 438 164 C 402 164, 386 146, 354 146" stroke="url(#em-line-org)"/>' +
              '<path class="em-edge is-leaf is-org" d="M 250 146 C 214 146, 206 106, 174 106"/>' +
              '<path class="em-edge is-leaf is-org" d="M 250 146 C 214 146, 206 196, 174 196"/>' +
              '<path class="em-edge is-project' + (focus === 'project' ? ' is-active' : '') + '" d="M 562 152 C 600 132, 622 108, 668 108" stroke="url(#em-line-project)"/>' +
              '<path class="em-edge is-leaf is-project" d="M 786 108 C 818 108, 824 78, 852 78"/>' +
              '<path class="em-edge is-leaf is-project" d="M 786 108 C 818 108, 824 144, 852 144"/>' +
              '<path class="em-edge is-personal' + (focus === 'personal' ? ' is-active' : '') + '" d="M 562 182 C 600 202, 620 228, 668 228" stroke="url(#em-line-personal)"/>' +
              '<path class="em-edge is-leaf is-personal" d="M 782 228 C 814 228, 822 198, 850 198"/>' +
              '<path class="em-edge is-leaf is-personal" d="M 782 228 C 814 228, 822 262, 850 262"/>' +
            '</svg>' +

            '<div class="em-graph-popover ' + pop.posClass + '" role="status">' +
              '<span>' + E(pop.text) + '</span>' +
              '<span class="em-pop-dot" aria-hidden="true">·</span>' +
              '<button type="button" class="em-pop-link" data-gm2-action="switch-view" data-view="' + focus + '">' + E(pop.cta) + '</button>' +
            '</div>' +

            '<button type="button" class="em-node-center" data-gm2-action="graph-focus" data-cluster="project" aria-label="企业记忆中枢，共 ' + counts.total + ' 条活跃记忆">' +
              '<span class="em-center-halo" aria-hidden="true"></span>' +
              '<span class="em-center-bear" aria-hidden="true">' + emIcon('bear', 28) + '</span>' +
              '<strong>企业记忆</strong>' +
              '<small>' + counts.total + ' 条</small>' +
            '</button>' +

            '<button type="button" class="em-node-cluster is-org' + (focus === 'org' ? ' is-active' : '') + '" data-gm2-action="graph-focus" data-cluster="org" aria-pressed="' + String(focus === 'org') + '">' +
              '<span>公司与部门 · ' + counts.org + '</span>' +
            '</button>' +
            '<button type="button" class="em-leaf-node is-org-1" data-gm2-action="open-branch" data-view="org" data-branch="制度与红线">制度与红线</button>' +
            '<button type="button" class="em-leaf-node is-org-2" data-gm2-action="open-branch" data-view="org" data-branch="人事行政部">人事行政部</button>' +

            '<button type="button" class="em-node-cluster is-project' + (focus === 'project' ? ' is-active' : '') + '" data-gm2-action="graph-focus" data-cluster="project" aria-pressed="' + String(focus === 'project') + '">' +
              '<span>项目记忆 · ' + counts.project + '</span>' +
            '</button>' +
            '<button type="button" class="em-leaf-node is-proj-1" data-gm2-action="open-branch" data-view="project" data-branch="Q4 产品招聘">Q4 产品招聘</button>' +
            '<button type="button" class="em-leaf-node is-proj-2" data-gm2-action="open-branch" data-view="project" data-branch="商城大促售后">商城大促售后</button>' +

            '<button type="button" class="em-node-cluster is-personal' + (focus === 'personal' ? ' is-active' : '') + '" data-gm2-action="graph-focus" data-cluster="personal" aria-pressed="' + String(focus === 'personal') + '">' +
              '<span class="em-cluster-lock" aria-hidden="true">' + emIcon('lock', 14) + '</span>' +
              '<span>个人记忆 · ' + counts.personal + '</span>' +
            '</button>' +
            '<button type="button" class="em-leaf-node is-pers-1" data-gm2-action="open-branch" data-view="personal" data-branch="汇报习惯">汇报习惯</button>' +
            '<button type="button" class="em-leaf-node is-pers-2" data-gm2-action="open-branch" data-view="personal" data-branch="仅本人可见">仅本人可见</button>' +
          '</div>' +

          '<div class="em-graph-mobile-stack" aria-label="移动端企业记忆分层导览">' +
            '<div class="em-mobile-hub">' +
              '<span class="em-mobile-orb">' + emIcon('bear', 22) + '</span>' +
              '<div><strong>企业记忆中枢</strong><small>共 ' + counts.total + ' 条活跃记忆 · 点击下方任意分层深入查看</small></div>' +
            '</div>' +
            ['org', 'project', 'personal'].map(function (k) {
              var meta = LAYER_META[k];
              var c = counts[k];
              return (
                '<div class="em-mobile-cluster is-' + meta.key + (focus === k ? ' is-active' : '') + '">' +
                  '<button type="button" class="em-mobile-cluster-head" data-gm2-action="switch-view" data-view="' + meta.key + '">' +
                    '<span class="em-mobile-cluster-name">' + emIcon(meta.icon, 15) + '<strong>' + meta.label + '</strong><em>' + c + ' 条</em></span>' +
                    '<span class="em-mobile-cluster-go">进入 →</span>' +
                  '</button>' +
                  '<div class="em-mobile-branches">' +
                    meta.branches.map(function (b) {
                      return '<button type="button" class="em-mobile-branch-chip" data-gm2-action="open-branch" data-view="' + meta.key + '" data-branch="' + E(b) + '">' + E(b) + '</button>';
                    }).join('') +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="em-layer-grid" aria-label="企业记忆分层概览">' +
        cards.map(function (entry) {
          var meta = LAYER_META[entry.key];
          var preview = entry.items.slice(0, 2);
          return (
            '<article class="em-layer-card gm2-card-surface" data-em-layer="' + meta.key + '">' +
              '<header class="em-layer-card-head">' +
                '<span class="em-layer-icon is-' + meta.accent + '" aria-hidden="true">' + emIcon(meta.icon, 18) + '</span>' +
                '<h3>' + meta.label + '</h3>' +
                '<span class="em-layer-count">' + entry.items.length + ' 条</span>' +
              '</header>' +
              '<div class="em-layer-rows">' +
                (preview.length
                  ? preview.map(function (m) {
                    var review = isReviewNeeded(m);
                    var paused = isItemPaused(m);
                    var dotCls = paused ? 'is-paused' : review ? 'is-review' : 'is-confirmed';
                    var dotTxt = paused ? '已暂停' : review ? '待核对' : '已确认';
                    return (
                      '<button type="button" class="em-layer-row" data-gm2-action="open-item" data-view="' + meta.key + '" data-id="' + E(m.id) + '">' +
                        '<span class="em-layer-row-title">' + E(m.title) + '</span>' +
                        '<span class="em-layer-row-status ' + dotCls + '"><i></i>' + dotTxt + '</span>' +
                      '</button>'
                    );
                  }).join('')
                  : '<p class="em-layer-empty">暂无条目</p>') +
              '</div>' +
              '<footer class="em-layer-card-foot">' +
                '<button type="button" class="em-layer-all-link" data-gm2-action="switch-view" data-view="' + meta.key + '">查看全部 →</button>' +
              '</footer>' +
            '</article>'
          );
        }).join('') +
      '</section>'
    );
  }

  function renderDetailPanel(selected) {
    if (!selected || !uiState.detailOpen) return '';
    var paused = isItemPaused(selected);
    var reviewBanner = '';
    var wikiRef = getWikiRefForMemory(selected);

    if (selected.status === 'pending') {
      reviewBanner =
        '<div class="gm2-review-card">' +
          '<div class="gm2-review-card-head">' + I('sparkle', 14) + '<strong>待确认启用</strong></div>' +
          '<p>这条记忆由近期会话自动提取，在你确认前不会被智能体自动调用。</p>' +
          '<div class="gm2-review-actions">' +
            '<button type="button" class="btn wb-primary" data-gm2-action="confirm-item" data-id="' + E(selected.id) + '">确认启用</button>' +
            '<button type="button" class="btn" data-gm2-action="edit-item" data-id="' + E(selected.id) + '">修改后确认</button>' +
          '</div>' +
        '</div>';
    } else if (selected.status === 'conflict' && selected.conflicts) {
      reviewBanner =
        '<div class="gm2-review-card is-conflict">' +
          '<div class="gm2-review-card-head">' + I('warning-triangle-outline', 14) + '<strong>发现两次不同表述，请确认适用规则</strong></div>' +
          '<div class="gm2-conflict-grid">' +
            selected.conflicts.map(function (c) {
              return (
                '<div class="gm2-conflict-option">' +
                  '<span>' + E(c.label) + '</span>' +
                  '<p>' + E(c.text) + '</p>' +
                  '<small>' + E(c.meta) + '</small>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<div class="gm2-review-actions">' +
            '<button type="button" class="btn wb-primary" data-gm2-action="resolve-conflict" data-id="' + E(selected.id) + '" data-mode="split">分场景保留</button>' +
            '<button type="button" class="btn" data-gm2-action="resolve-conflict" data-id="' + E(selected.id) + '" data-mode="concise">统一采用简版</button>' +
            '<button type="button" class="btn" data-gm2-action="resolve-conflict" data-id="' + E(selected.id) + '" data-mode="defer">暂缓处理</button>' +
          '</div>' +
        '</div>';
    } else if (selected.status === 'conflict' && selected.docChanged) {
      reviewBanner =
        '<div class="gm2-review-card">' +
          '<div class="gm2-review-card-head">' + I('warning-triangle-outline', 14) + '<strong>关联企业制度已更新，请核对摘要</strong></div>' +
          '<p>关联文档《' + E(selected.source) + '》近期发生版本更新，确认无误后将恢复自动引用。</p>' +
          '<div class="gm2-review-actions">' +
            '<button type="button" class="btn wb-primary" data-gm2-action="confirm-item" data-id="' + E(selected.id) + '">核对无误，继续启用</button>' +
            '<button type="button" class="btn" data-gm2-action="open-source" data-id="' + E(selected.id) + '">查看最新制度原文 ↗</button>' +
          '</div>' +
        '</div>';
    }

    var allowedAgents = formatAllowedAgentLabels(selected.allowedAgents);
    var agentChips = allowedAgents.length
      ? allowedAgents.map(function (a) {
        return '<span class="gm2-agent-chip">' + I(a === 'Super Bear' ? 'sparkle' : 'agent-preset-outline', 12) + E(a) + '</span>';
      }).join('')
      : '<span class="gm2-muted-inline">暂未授权任何智能体</span>';

    var detailMetaParts = [layerBadgeLabel(selected.layer), selected.project || '', selected.kind || ''].filter(Boolean);

    return (
      '<aside class="gm2-detail-panel" aria-label="记忆详情">' +
        '<header class="gm2-detail-head">' +
          '<div class="gm2-detail-brand">' +
            '<span class="gm2-detail-bear-mark">' + emIcon('bear', 18) + '</span>' +
            '<span class="gm2-detail-heading-label">记忆详情</span>' +
            statusBadge(selected) +
          '</div>' +
          '<button type="button" class="icon-button gm2-detail-close" data-gm2-action="close-detail" aria-label="关闭记忆详情" title="关闭详情">' + I('close-outline', 15) + '</button>' +
        '</header>' +
        '<div class="gm2-detail-body">' +
          '<h2 class="gm2-detail-title">' + E(selected.title) + '</h2>' +
          (selected.content ? '<p class="em-detail-desc">' + E(selected.content) + '</p>' : '') +
          reviewBanner +
          '<div class="gm2-detail-blocks">' +
            '<div class="gm2-info-card">' +
              '<div class="gm2-info-card-title">原始依据与关联出处</div>' +
              '<p class="gm2-quote-text">“' + E(selected.quote || selected.content) + '”</p>' +
              '<div class="gm2-source-inline">' +
                '<button type="button" class="gm2-source-btn" data-gm2-action="open-source" data-id="' + E(selected.id) + '">' +
                  E(selected.source) + ' ↗' +
                '</button>' +
                '<span class="gm2-dot-sep">·</span>' +
                '<span class="gm2-meta-time">' + E(selected.sourceTime || selected.dateLabel) + '</span>' +
              '</div>' +
              (wikiRef
                ? '<div class="gm2-wiki-hop">' +
                    '<a href="knowledge.html?library=' + encodeURIComponent(wikiRef.library) + '&doc=' + encodeURIComponent(wikiRef.docTitle) + '">' +
                      I('link-outline', 12) + '<span>已关联资料库：《' + E(wikiRef.docTitle) + '》 ↗</span>' +
                    '</a>' +
                  '</div>'
                : '') +
            '</div>' +
            '<div class="gm2-info-card gm2-info-split">' +
              '<div class="gm2-info-col">' +
                '<span class="gm2-info-k">归属层级与范围</span>' +
                '<p class="gm2-info-v">' + E(detailMetaParts.join(' · ')) + '</p>' +
                '<small class="em-detail-sub">' + E(selected.scopeNote || '按授权边界受控调用') + '</small>' +
              '</div>' +
              '<div class="gm2-info-col">' +
                '<span class="gm2-info-k">最近调用</span>' +
                (selected.lastUsed
                  ? '<p class="gm2-info-v">' + E(selected.lastUsed.time) + ' · ' + E(selected.lastUsed.summary) + '</p>'
                  : '<p class="gm2-info-v is-muted">尚未在任务中调用</p>') +
              '</div>' +
            '</div>' +
            '<div class="gm2-info-card">' +
              '<div class="gm2-info-head-between">' +
                '<span class="gm2-info-card-title">授权智能体</span>' +
                '<button type="button" class="gm2-text-link" data-gm2-action="manage-agents" data-id="' + E(selected.id) + '">管理权限</button>' +
              '</div>' +
              '<div class="gm2-agent-chips">' + agentChips + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<footer class="gm2-detail-footer">' +
          '<div class="gm2-detail-actions">' +
            '<button type="button" class="km-btn km-btn-primary-sm" data-gm2-action="edit-item" data-id="' + E(selected.id) + '">' + I('edit-outline', 13) + '<span>编辑</span></button>' +
            '<button type="button" class="km-btn km-btn-ghost-sm" data-gm2-action="toggle-pause" data-id="' + E(selected.id) + '">' + I(paused ? 'play-outline' : 'pause-outline', 13) + '<span>' + (paused ? '恢复使用' : '暂停使用') + '</span></button>' +
            '<button type="button" class="km-btn km-btn-ghost-sm" data-gm2-action="share-item" data-id="' + E(selected.id) + '">' + I('share-outline', 13) + '<span>分享</span></button>' +
            '<button type="button" class="km-btn km-btn-ghost-sm is-danger-hover" data-gm2-action="forget-item" data-id="' + E(selected.id) + '">' + I('trash-outline', 13) + '<span>遗忘</span></button>' +
          '</div>' +
        '</footer>' +
      '</aside>'
    );
  }

  function filteredLayerItems(bundle) {
    var searching = Boolean(uiState.search.trim());
    var base;
    var heading;
    if (searching) {
      base = (uiState.view === 'org' || uiState.view === 'project' || uiState.view === 'personal')
        ? bundle[uiState.view]
        : bundle.all;
      heading = '搜索结果';
    } else if (uiState.view === 'review') {
      base = bundle.reviewList;
      heading = '待核对企业记忆';
    } else if (uiState.view === 'org' || uiState.view === 'project' || uiState.view === 'personal') {
      base = bundle[uiState.view];
      heading = LAYER_META[uiState.view].label;
    } else {
      base = bundle.all;
      heading = '全部企业记忆';
    }

    var q = uiState.search.trim().toLowerCase();
    var list = base.filter(function (item) {
      if (uiState.branchFilter && item.project !== uiState.branchFilter) return false;
      if (uiState.kindFilter && item.kind !== uiState.kindFilter) return false;
      if (uiState.statusFilter === 'review' && !isReviewNeeded(item)) return false;
      if (q) {
        var hay = (item.title + ' ' + item.content + ' ' + (item.kind || '') + ' ' + (item.source || '') + ' ' + (item.project || '') + ' ' + layerBadgeLabel(item.layer)).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    if (uiState.sort === 'hits') {
      list = list.slice().sort(function (a, b) { return (b.hits || 0) - (a.hits || 0); });
    }
    return { base: base, list: list, heading: heading };
  }

  function renderLayerListView(bundle) {
    var res = filteredLayerItems(bundle);
    var list = res.list;
    var totalPages = Math.max(1, Math.ceil(list.length / uiState.pageSize));
    if (renderPage._focusHydratedId) {
      var targetIdx = -1;
      for (var ti = 0; ti < list.length; ti++) {
        if (list[ti].id === renderPage._focusHydratedId) { targetIdx = ti; break; }
      }
      if (targetIdx >= 0) {
        uiState.page = Math.floor(targetIdx / uiState.pageSize) + 1;
      }
      renderPage._focusHydratedId = null;
    }
    if (uiState.page > totalPages) uiState.page = totalPages;
    var startIdx = (uiState.page - 1) * uiState.pageSize;
    var pageItems = list.slice(startIdx, startIdx + uiState.pageSize);

    var selected = pageItems.filter(function (m) { return m.id === uiState.selectedId; })[0] || pageItems[0] || null;
    if (selected && uiState.selectedId !== selected.id) uiState.selectedId = selected.id;

    var layerMeta = LAYER_META[uiState.view] || null;
    var branchChips = layerMeta
      ? '<div class="em-subfilter-chips">' +
          '<button type="button" class="em-sub-chip' + (!uiState.branchFilter ? ' is-active' : '') + '" data-gm2-action="set-branch" data-branch="">全部</button>' +
          layerMeta.branches.map(function (b) {
            return '<button type="button" class="em-sub-chip' + (uiState.branchFilter === b ? ' is-active' : '') + '" data-gm2-action="set-branch" data-branch="' + E(b) + '">' + E(b) + '</button>';
          }).join('') +
        '</div>'
      : '';

    var pageButtons = [];
    var maxPageButtons = Math.min(totalPages, 4);
    for (var p = 1; p <= maxPageButtons; p++) {
      pageButtons.push('<button type="button" class="gm2-page-btn' + (uiState.page === p ? ' active' : '') + '" data-gm2-action="goto-page" data-page="' + p + '">' + p + '</button>');
    }
    if (totalPages > 4) {
      pageButtons.push('<span style="padding:0 4px">…</span>');
      pageButtons.push('<button type="button" class="gm2-page-btn' + (uiState.page === totalPages ? ' active' : '') + '" data-gm2-action="goto-page" data-page="' + totalPages + '">' + totalPages + '</button>');
    }

    return (
      '<div class="gm2-master-detail' + (!selected || !uiState.detailOpen ? ' is-detail-closed' : '') + '">' +
        '<section class="gm2-list-panel" aria-label="企业记忆列表">' +
          '<header class="gm2-list-head">' +
            '<div class="em-list-head-left">' +
              '<span class="gm2-list-summary"><strong>' + E(res.heading) + '</strong> · 共 <strong>' + list.length + '</strong> 条</span>' +
              branchChips +
            '</div>' +
            '<select class="gm2-capsule-select gm2-sort-capsule" aria-label="排序方式" data-gm2-sort>' +
              '<option value="updated"' + (uiState.sort === 'updated' ? ' selected' : '') + '>最近更新</option>' +
              '<option value="hits"' + (uiState.sort === 'hits' ? ' selected' : '') + '>调用次数</option>' +
            '</select>' +
          '</header>' +
          (pageItems.length
            ? ('<div class="gm2-list">' +
                pageItems.map(function (item) {
                  var isSelected = selected && selected.id === item.id;
                  var metaLabel = item.project || item.source || '';
                  return (
                    '<article class="gm2-row' + (isSelected ? ' is-selected' : '') + '" data-gm2-action="select-row" data-id="' + E(item.id) + '" tabindex="0">' +
                      '<span class="gm2-type-pill ' + kindClass(item.kind) + '">' + E(item.kind || '记忆') + '</span>' +
                      '<div class="gm2-row-body">' +
                        '<h3 class="gm2-row-title">' + E(item.title) + '</h3>' +
                        '<div class="gm2-row-meta">' +
                          '<button type="button" class="gm2-source-btn" data-gm2-action="open-source" data-id="' + E(item.id) + '">' +
                            E(item.source) + ' ↗' +
                          '</button>' +
                          (metaLabel && metaLabel !== item.source ? '<span class="gm2-dot-sep">·</span><span>' + E(metaLabel) + '</span>' : '') +
                          '<span class="gm2-dot-sep">·</span>' +
                          '<span>' + (item.hits > 0 ? '调用 ' + item.hits + ' 次' : E(item.dateLabel)) + '</span>' +
                        '</div>' +
                      '</div>' +
                      '<div class="gm2-row-end">' +
                        statusBadge(item) +
                        '<button type="button" class="gm2-more-btn" data-gm2-action="row-more" data-id="' + E(item.id) + '" aria-label="更多操作" title="更多操作">' +
                          I('ellipsis-outline', 15) +
                        '</button>' +
                      '</div>' +
                    '</article>'
                  );
                }).join('') +
              '</div>' +
              (list.length > uiState.pageSize
                ? '<footer class="gm2-list-footer">' +
                    '<span class="gm2-page-info">显示 ' + (startIdx + 1) + '–' + Math.min(startIdx + uiState.pageSize, list.length) + ' 条，共 ' + list.length + ' 条</span>' +
                    '<div class="gm2-pagination">' +
                      '<button type="button" class="gm2-page-btn" data-gm2-action="goto-page" data-page="' + Math.max(1, uiState.page - 1) + '"' + (uiState.page <= 1 ? ' disabled' : '') + '>‹</button>' +
                      pageButtons.join('') +
                      '<button type="button" class="gm2-page-btn" data-gm2-action="goto-page" data-page="' + Math.min(totalPages, uiState.page + 1) + '"' + (uiState.page >= totalPages ? ' disabled' : '') + '>›</button>' +
                    '</div>' +
                  '</footer>'
                : ''))
            : UI.empty('没有匹配的记忆', '尝试清空搜索词，或返回全景图谱查看其他分层', '<button type="button" class="km-btn km-btn-ghost-sm" data-gm2-action="reset-filters">返回全景图谱</button>')) +
        '</section>' +
        renderDetailPanel(selected) +
      '</div>'
    );
  }

  var VALID_VIEWS = ['panorama', 'org', 'project', 'personal', 'hybrid', 'review'];

  function hydrateFromQuery(rawSearch, initialView) {
    var params = new URLSearchParams(rawSearch || '');
    var queryView = params.get('view');
    var queryFilter = params.get('filter');
    var queryScope = params.get('scope');
    var queryId = params.get('id');
    var queryPane = params.get('pane');

    uiState.search = '';
    uiState.branchFilter = '';
    uiState.kindFilter = '';
    uiState.page = 1;
    uiState.statusFilter = 'all';
    renderPage._focusHydratedId = null;

    if (queryPane === 'pending' || queryPane === 'synced' || queryPane === 'local') {
      uiState.hmOutboxTab = queryPane;
    }

    if (queryId) {
      var found = findItemById(queryId);
      if (found) {
        uiState.view = found.layer || 'personal';
        uiState.focusCluster = found.layer || 'project';
        uiState.selectedId = found.id;
        uiState.detailOpen = true;
        renderPage._focusHydratedId = found.id;
        return;
      }
    }

    if (queryFilter === 'review') {
      uiState.view = 'review';
      uiState.statusFilter = 'review';
      uiState.detailOpen = true;
      return;
    }

    if (queryView && VALID_VIEWS.indexOf(queryView) >= 0) {
      uiState.view = queryView;
      if (queryView === 'review') uiState.statusFilter = 'review';
      if (LAYER_META[queryView]) uiState.focusCluster = queryView;
      uiState.detailOpen = true;
      return;
    }

    if (queryScope) {
      var mapped = normalizeItemLayer(queryScope);
      uiState.view = mapped;
      uiState.focusCluster = mapped;
      uiState.detailOpen = true;
      return;
    }

    uiState.view = initialView && VALID_VIEWS.indexOf(initialView) >= 0
      ? initialView
      : 'panorama';
  }

  function renderPage(initialView) {
    if (!renderPage._hydratedQuery) {
      var rawSearch = typeof renderPage._customSearch === 'string' ? renderPage._customSearch : location.search;
      renderPage._customSearch = null;
      hydrateFromQuery(rawSearch, initialView);
      renderPage._hydratedQuery = true;
    }

    var bundle = buildAllData();
    var searching = Boolean(uiState.search.trim());
    var showHybrid = uiState.view === 'hybrid' && !searching;
    var showPanorama = uiState.view === 'panorama' && !searching;

    return (
      '<main class="gm2-page km-bento-page em-page" id="gm2-page" data-gm2-root>' +
        renderKmHubBar(bundle.counts) +
        renderTopToolbar() +
        renderHybridStatusStrip() +
        '<div class="em-content-body" data-em-body>' +
          (showHybrid ? renderHybridView() : (showPanorama ? renderPanoramaView(bundle) : renderLayerListView(bundle))) +
        '</div>' +
      '</main>'
    );
  }

  function rerender(preserveFocusSelector) {
    var root = document.getElementById('gm2-page');
    if (!root) return;
    root.outerHTML = renderPage();
    if (preserveFocusSelector) {
      var target = document.querySelector(preserveFocusSelector);
      if (target) target.focus({ preventScroll: true });
    }
  }

  function rerenderHybridRecall() {
    var root = document.getElementById('gm2-page');
    var memApi = getHybridApi();
    if (!root || !memApi) return;
    var outBox = root.querySelector('[data-hm-recall-output]');
    if (!outBox) return;
    var st = memApi.getState();
    outBox.innerHTML = renderHybridRecallOutput(memApi, st);
    var qTrim = String(uiState.hmRecallQuery || '').trim();
    root.querySelectorAll('[data-hm-action="set-recall"]').forEach(function (chip) {
      chip.classList.toggle('is-active', chip.dataset.query === qTrim);
    });
    var clearBtn = root.querySelector('[data-hm-action="clear-recall"]');
    if (clearBtn) clearBtn.hidden = !qTrim;
  }

  function rerenderBody() {
    var root = document.getElementById('gm2-page');
    var body = root && root.querySelector('[data-em-body]');
    if (!body) { rerender(); return; }
    var bundle = buildAllData();
    var searching = Boolean(uiState.search.trim());
    var showHybrid = uiState.view === 'hybrid' && !searching;
    var showPanorama = uiState.view === 'panorama' && !searching;
    body.innerHTML = showHybrid ? renderHybridView() : (showPanorama ? renderPanoramaView(bundle) : renderLayerListView(bundle));
    var activeTab = searching ? '' : uiState.view;
    root.querySelectorAll('.em-toolbar-pill').forEach(function (btn) {
      var active = btn.dataset.view === activeTab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    var clearBtn = root.querySelector('[data-gm2-action="clear-search"]');
    if (clearBtn) clearBtn.hidden = !searching;
  }

  var openMenuNode = null;
  function closeRowMenu() {
    if (openMenuNode) openMenuNode.remove();
    openMenuNode = null;
  }

  function openRowMenu(trigger, itemId) {
    var item = findItemById(itemId);
    if (!item) return;
    closeRowMenu();
    var rect = trigger.getBoundingClientRect();
    var menu = document.createElement('div');
    menu.className = 'gm2-row-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML =
      '<button type="button" role="menuitem" data-gm2-action="edit-item" data-id="' + E(item.id) + '">' + I('edit-outline', 14) + '编辑这条记忆</button>' +
      '<button type="button" role="menuitem" data-gm2-action="manage-agents" data-id="' + E(item.id) + '">' + I('shield-outline', 14) + '管理调用权限</button>' +
      '<button type="button" role="menuitem" data-gm2-action="share-item" data-id="' + E(item.id) + '">' + I('share-outline', 14) + '分享给团队</button>' +
      '<button type="button" role="menuitem" data-gm2-action="toggle-pause" data-id="' + E(item.id) + '">' + I(isItemPaused(item) ? 'play-outline' : 'pause-outline', 14) + (isItemPaused(item) ? '恢复使用' : '暂停使用') + '</button>' +
      '<hr>' +
      '<button type="button" role="menuitem" class="is-danger" data-gm2-action="forget-item" data-id="' + E(item.id) + '">' + I('trash-outline', 14) + '遗忘</button>';
    document.body.appendChild(menu);
    var mRect = menu.getBoundingClientRect();
    var left = Math.max(12, Math.min(rect.right - mRect.width, window.innerWidth - mRect.width - 12));
    var top = rect.bottom + 6 + mRect.height > window.innerHeight ? Math.max(12, rect.top - mRect.height - 6) : rect.bottom + 6;
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
    openMenuNode = menu;
  }

  function openAddDialog() {
    var defaultLayer = (uiState.view === 'org' || uiState.view === 'project' || uiState.view === 'personal') ? uiState.view : 'personal';
    UI.open(
      '记一条企业记忆',
      '<form class="wb-form" id="gm2-add-form" data-gm2-form="add">' +
        '<label class="wb-form-label">归属层级<select class="field" name="layer">' +
          '<option value="personal"' + (defaultLayer === 'personal' ? ' selected' : '') + '>个人记忆 · 仅本人可见</option>' +
          '<option value="project"' + (defaultLayer === 'project' ? ' selected' : '') + '>项目记忆 · 按项目隔离</option>' +
          '<option value="org"' + (defaultLayer === 'org' ? ' selected' : '') + '>公司与部门 · 组织受控共享</option>' +
        '</select></label>' +
        '<label class="wb-form-label">记忆类型<select class="field" name="kind">' +
          '<option value="项目约定">项目约定</option><option value="沟通偏好">沟通偏好</option><option value="部门规范">部门规范</option><option value="企业红线">企业红线</option><option value="工作经验">工作经验</option>' +
        '</select></label>' +
        '<label class="wb-form-label">记忆标题<input class="field" name="title" required placeholder="例如：客户报价方案先列核心 ROI 与风险提示"></label>' +
        '<label class="wb-form-label">详细说明<textarea class="field" name="content" rows="3" required placeholder="写清适用场景、判断标准或希望智能体遵守的规则"></textarea></label>' +
        '<label class="wb-form-label">关联项目 / 分类<input class="field" name="project" placeholder="例如：Q4 产品招聘、人事行政部、汇报习惯"></label>' +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-add-form">保存记忆</button>'
    );
  }

  function openEditDialog(item) {
    if (!item) return;
    UI.open(
      '编辑记忆',
      '<form class="wb-form" id="gm2-edit-form" data-gm2-form="edit">' +
        '<input type="hidden" name="id" value="' + E(item.id) + '">' +
        '<label class="wb-form-label">记忆标题<input class="field" name="title" required value="' + E(item.title) + '"></label>' +
        '<label class="wb-form-label">内容说明<textarea class="field" name="content" rows="3" required>' + E(item.content) + '</textarea></label>' +
        '<label class="wb-form-label">关联项目 / 分组<input class="field" name="project" value="' + E(item.project || '') + '"></label>' +
        '<p class="wb-dialog-note">保存后会同步更新对应分层的企业记忆与调用依据</p>' +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-edit-form">保存修改</button>'
    );
  }

  function openAgentsDialog(item) {
    if (!item) return;
    var agentOptions = getDynamicAgentOptions();
    var currentIds = normalizeAllowedAgentIds(item.allowedAgents) || ['super-bear'];
    UI.open(
      '管理智能体调用权限',
      '<p class="wb-dialog-lead">选择允许调用「' + E(item.title) + '」的智能体。调整许可不会扩大该记忆的原始可见层级。</p>' +
      '<form class="wb-form" id="gm2-agents-form" data-gm2-form="agents">' +
        '<input type="hidden" name="id" value="' + E(item.id) + '">' +
        '<div class="gm2-check-list">' +
          agentOptions.map(function (opt) {
            var checked = currentIds.indexOf(opt.id) >= 0;
            return (
              '<label class="wb-check-label">' +
                '<input type="checkbox" name="agent" value="' + E(opt.id) + '"' + (checked ? ' checked' : '') + '>' +
                '<span>' + E(opt.name) + '</span>' +
              '</label>'
            );
          }).join('') +
        '</div>' +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-agents-form">保存权限</button>'
    );
  }

  function openShareDialog(item) {
    if (!item) return;
    UI.open(
      '分享到公司与部门',
      '<form class="wb-form" id="gm2-share-form" data-gm2-form="share">' +
        '<input type="hidden" name="id" value="' + E(item.id) + '">' +
        '<div class="wb-share-preview"><span>将授权共享的记忆</span><h3>' + E(item.title) + '</h3><p>' + E(item.content) + '</p></div>' +
        '<label class="wb-form-label">目标共享范围<select class="field" name="targetScope"><option value="department">人事行政部（部门成员可见）</option><option value="enterprise">全企业共享（受控引用）</option></select></label>' +
        '<label class="wb-check-label"><input type="checkbox" name="confirm" required> <span>我确认已去除敏感个人信息，允许所选范围在协作中引用</span></label>' +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-share-form">确认授权</button>'
    );
  }

  function openForgetDialog(item) {
    if (!item) return;
    var wikiRef = getWikiRefForMemory(item);
    var evolutionImpactMap = {
      'gm-3': { agent: '招聘助理', proposal: 'v1.2 → v1.3 进化提案（简历未写明经历统一标待核实）', trait: '结果核对与边界 · 保留结果出处' },
      'gm-7': { agent: '招聘助理', proposal: 'v1.2 → v1.3 进化提案（面试记录按项目经历、依据、待核实三栏结构化整理）', trait: '工作背景与重点 · 招聘面试记录规范' },
      'gm-4': { agent: '会议秘书', proposal: 'v1.1 → v1.2 进化提案（纪要行动项缺失负责人自动挂起追问）', trait: '工作背景与重点 · 会议行动项规范' },
      'gm-8': { agent: '商城售后助手', proposal: 'v1.1 → v1.2 进化提案（公开参数直引 + 内部底线敏感字段脱敏）', trait: '结果核对与边界 · 两段式权限边界' }
    };
    var forgetAgentLabels = formatAllowedAgentLabels(item.allowedAgents);
    var impact = evolutionImpactMap[item.id] || {
      agent: forgetAgentLabels[0] || '智能体',
      proposal: '近期进化日报中的规则微调提案（引用此记忆作为依据）',
      trait: layerBadgeLabel(item.layer) + ' · ' + (item.kind || '记忆条目')
    };
    UI.open(
      '遗忘这条记忆（含影响预览）',
      '<p class="wb-dialog-lead">确定要遗忘「' + E(item.title) + '」吗？</p>' +
      '<div class="km-impact-box">' +
        '<strong>遗忘影响评估（Impact Preview）</strong>' +
        '<ul class="km-impact-list">' +
          '<li><strong>受影响的智能体进化提案：</strong>' + E(impact.agent) + ' · ' + E(impact.proposal) + '（<a href="workbench.html?tab=report" style="color:#b45309;text-decoration:underline">查看进化日报 ↗</a>）</li>' +
          '<li><strong>受影响的记忆层级：</strong>' + E(impact.trait) + '</li>' +
          (wikiRef ? '<li><strong>资料库关联解除：</strong>不再通过此记忆指向《' + E(wikiRef.docTitle) + '》，不会删除企业资料库原文档</li>' : '<li><strong>历史成果保留：</strong>不会删除知识中心原始文档或已归档交付物</li>') +
        '</ul>' +
      '</div>',
      UI.button('取消', 'close-dialog') + '<button type="button" class="btn gm2-danger-action" data-gm2-action="confirm-forget" data-id="' + E(item.id) + '">确认遗忘并解除引用</button>'
    );
  }

  function openSourceModal(item) {
    if (!item) return;
    var wb = window.DSH_WORKBENCH || WB;
    var doc = item.doc && wb && wb.documents && wb.documents[item.doc];
    var wikiRef = getWikiRefForMemory(item);
    var wikiHref = wikiRef ? ('knowledge.html?library=' + encodeURIComponent(wikiRef.library) + '&doc=' + encodeURIComponent(wikiRef.docTitle)) : '';
    if (doc) {
      UI.open(
        doc.title,
        '<div class="wb-source-meta">' +
          '<span>来源文档</span><span>更新于 ' + E(doc.date) + '</span><span>' + E(doc.scope) + '</span>' +
          (wikiRef ? '<span class="km-perm-pill is-restricted">' + E(wikiRef.permLabel) + '</span>' : '') +
        '</div>' +
        '<div class="wb-doc-body">' + doc.paragraphs.map(function (p) { return '<p>' + E(p) + '</p>'; }).join('') + '</div>' +
        '<p class="wb-dialog-note">关联引用机制：智能体先命中企业记忆「' + E(item.title) + '」，再按权限策略关联调取企业资料库完整条款。</p>',
        UI.button('关闭', 'close-dialog') +
        (wikiHref ? '<a class="btn wb-primary" href="' + E(wikiHref) + '">在企业资料库中打开完整文档 ↗</a>' : ''),
        true
      );
    } else {
      UI.open(
        '原始依据 · ' + item.source,
        '<div class="wb-source-meta"><span>原始出处</span><span>' + E(item.sourceTime || item.dateLabel) + '</span><span>' + E(layerBadgeLabel(item.layer)) + '</span></div>' +
        '<div class="wb-doc-body"><p>原文摘录：“' + E(item.quote || item.content) + '”</p><p>归纳内容：' + E(item.content) + '</p></div>' +
        '<p class="wb-dialog-note">企业记忆仅保存背景摘要与出处索引，不会泄露未授权的原始私聊内容。</p>',
        UI.button('关闭', 'close-dialog')
      );
    }
  }

  var boundGlobalEvents = false;
  function bindEvents() {
    if (boundGlobalEvents) return;
    boundGlobalEvents = true;

    document.addEventListener('click', function (ev) {
      if (openMenuNode && !openMenuNode.contains(ev.target) && !ev.target.closest('[data-gm2-action="row-more"]')) {
        closeRowMenu();
      }
      var el = ev.target.closest('[data-gm2-action]');
      if (!el) return;
      var action = el.dataset.gm2Action;
      var id = el.dataset.id;

      if (action === 'switch-view') {
        var nextView = el.dataset.view || 'panorama';
        uiState.view = nextView;
        if (LAYER_META[nextView]) uiState.focusCluster = nextView;
        uiState.statusFilter = nextView === 'review' ? 'review' : 'all';
        uiState.branchFilter = '';
        uiState.search = '';
        uiState.page = 1;
        uiState.detailOpen = true;
        rerender();
      } else if (action === 'toggle-review') {
        if (uiState.view === 'review') {
          uiState.view = 'panorama';
          uiState.statusFilter = 'all';
        } else {
          uiState.view = 'review';
          uiState.statusFilter = 'review';
          uiState.branchFilter = '';
          uiState.search = '';
          uiState.page = 1;
          uiState.detailOpen = true;
        }
        rerender();
      } else if (action === 'graph-focus') {
        var cluster = el.dataset.cluster;
        if (LAYER_META[cluster]) {
          uiState.focusCluster = cluster;
          rerender();
        }
      } else if (action === 'graph-zoom') {
        var dir = el.dataset.dir;
        if (dir === 'in') uiState.graphZoom = Math.min(1.2, Number(((uiState.graphZoom || 1) + 0.1).toFixed(2)));
        else if (dir === 'out') uiState.graphZoom = Math.max(0.85, Number(((uiState.graphZoom || 1) - 0.1).toFixed(2)));
        else uiState.graphZoom = 1;
        rerender();
      } else if (action === 'open-branch') {
        var bView = el.dataset.view || 'org';
        var bVal = el.dataset.branch || '';
        uiState.view = LAYER_META[bView] ? bView : 'org';
        uiState.focusCluster = uiState.view;
        uiState.branchFilter = bVal;
        uiState.statusFilter = 'all';
        uiState.search = '';
        uiState.page = 1;
        uiState.detailOpen = true;
        rerender();
      } else if (action === 'set-branch') {
        uiState.branchFilter = el.dataset.branch || '';
        uiState.page = 1;
        rerender();
      } else if (action === 'open-item') {
        var targetItem = findItemById(id);
        var itemView = el.dataset.view || (targetItem && targetItem.layer) || 'personal';
        uiState.view = LAYER_META[itemView] ? itemView : 'personal';
        uiState.focusCluster = uiState.view;
        uiState.branchFilter = '';
        uiState.statusFilter = 'all';
        uiState.search = '';
        uiState.selectedId = id || '';
        uiState.detailOpen = true;
        renderPage._focusHydratedId = id || null;
        rerender();
      } else if (action === 'clear-search') {
        uiState.search = '';
        uiState.page = 1;
        var searchEl = document.querySelector('[data-gm2-search]');
        if (searchEl) {
          searchEl.value = '';
          rerenderBody();
          searchEl.focus({ preventScroll: true });
        } else {
          rerender('[data-gm2-search]');
        }
      } else if (action === 'reset-filters') {
        uiState.view = 'panorama';
        uiState.search = '';
        uiState.branchFilter = '';
        uiState.kindFilter = '';
        uiState.statusFilter = 'all';
        uiState.page = 1;
        rerender();
      } else if (action === 'goto-page') {
        uiState.page = Number(el.dataset.page || 1);
        rerender();
      } else if (action === 'select-row') {
        if (ev.target.closest('button')) return;
        uiState.selectedId = id;
        uiState.detailOpen = true;
        rerender();
      } else if (action === 'close-detail') {
        uiState.detailOpen = false;
        rerender();
      } else if (action === 'open-source') {
        ev.stopPropagation();
        openSourceModal(findItemById(id));
      } else if (action === 'open-add') {
        openAddDialog();
      } else if (action === 'edit-item') {
        closeRowMenu();
        openEditDialog(findItemById(id));
      } else if (action === 'confirm-item') {
        var cItem = findItemById(id);
        if (!cItem) return;
        if (!updateItem(
          id,
          { paused: false, status: 'confirmed', docChanged: false, scopeNote: cItem.layer === 'personal' ? '仅用于本人发起的任务' : '已确认 · 按权限受控调用' },
          { kind: '确认', memoryId: id, memoryTitle: cItem.title, detail: '已确认启用该条企业记忆' }
        )) return;
        D.toast('已确认启用「' + cItem.title + '」');
        rerender();
      } else if (action === 'resolve-conflict') {
        var rItem = findItemById(id);
        var mode = el.dataset.mode;
        if (!rItem) return;
        if (mode === 'split') {
          if (!updateItem(
            id,
            { paused: false, status: 'confirmed', title: '例会用简版周报，月度复盘附明细表', content: '周会汇报采用 3 条核心结论简版；月度经营复盘附完整指标明细表', conflicts: null, scopeNote: '已按场景拆分启用' },
            { kind: '修正', memoryId: id, memoryTitle: '例会用简版周报，月度复盘附明细表', detail: '已分场景保留两条规则' }
          )) return;
          D.toast('已按场景分别保留');
        } else if (mode === 'concise') {
          if (!updateItem(
            id,
            { paused: false, status: 'confirmed', title: '周报统一采用简版三点结论', content: '周报控制在 3 条核心进展与风险，不贴原始长表', conflicts: null, scopeNote: '已统一采用简版规则' },
            { kind: '修正', memoryId: id, memoryTitle: '周报统一采用简版三点结论', detail: '已统一采用简版周报规则' }
          )) return;
          D.toast('已统一采用简版规则');
        } else {
          var prevDeferStatus = (rItem.status && rItem.status !== 'paused') ? rItem.status : (rItem.pausedPrevStatus || 'conflict');
          if (!updateItem(
            id,
            { paused: true, status: 'paused', pausedPrevStatus: prevDeferStatus },
            { kind: '修正', memoryId: id, memoryTitle: rItem.title, detail: '暂缓冲突处理并暂停调用' }
          )) return;
          D.toast('已暂缓处理，调用前保持暂停');
        }
        rerender();
      } else if (action === 'manage-agents') {
        closeRowMenu();
        openAgentsDialog(findItemById(id));
      } else if (action === 'toggle-pause') {
        closeRowMenu();
        var pItem = findItemById(id);
        if (!pItem) return;
        var nextPaused = !isItemPaused(pItem);
        var pausePatch = nextPaused
          ? { paused: true, status: 'paused', pausedPrevStatus: (pItem.status && pItem.status !== 'paused') ? pItem.status : (pItem.pausedPrevStatus || 'confirmed') }
          : { paused: false, status: pItem.pausedPrevStatus || 'confirmed' };
        if (!updateItem(
          id,
          pausePatch,
          { kind: '修正', memoryId: id, memoryTitle: pItem.title, detail: nextPaused ? '暂停智能体调用该条记忆' : '恢复智能体调用该条记忆' }
        )) return;
        D.toast(nextPaused ? '已暂停使用该条记忆' : '已恢复使用该条记忆');
        rerender();
      } else if (action === 'row-more') {
        ev.stopPropagation();
        openRowMenu(el, id);
      } else if (action === 'share-item') {
        closeRowMenu();
        openShareDialog(findItemById(id));
      } else if (action === 'forget-item') {
        closeRowMenu();
        openForgetDialog(findItemById(id));
      } else if (action === 'confirm-forget') {
        var fItem = findItemById(id);
        if (!fItem) return;
        if (!commitStore(
          function (s) {
            if (s.forgotten.indexOf(id) < 0) s.forgotten.push(id);
          },
          { kind: '遗忘', memoryId: id, memoryTitle: fItem.title, detail: '已遗忘该条企业记忆并停止全部智能体调用' }
        )) return;
        UI.close();
        D.toast('已遗忘该条记忆');
        rerender();
      }
    });

    function runHybridMutation(fn) {
      isSelfMutatingHybrid = true;
      try {
        return fn();
      } finally {
        isSelfMutatingHybrid = false;
      }
    }

    document.addEventListener('click', function (ev) {
      var hmEl = ev.target.closest('[data-hm-action]');
      if (!hmEl) return;
      var memApi = getHybridApi();
      if (!memApi) return;
      var act = hmEl.dataset.hmAction;

      if (act === 'toggle-remote') {
        var curSt = memApi.getState();
        var nextOnline = !curSt.remoteOnline;
        runHybridMutation(function () { memApi.setRemoteOnline(nextOnline); });
        D.toast(nextOnline
          ? '已恢复远端记忆熊在线（L0 + L1 ∥ L2 融合召回）'
          : '已切换为离线模式（partial: true · 仅命中本机缓存，不吞结果）');
        rerender();
      } else if (act === 'open-hybrid-pane') {
        var tab = hmEl.dataset.tab || 'pending';
        uiState.view = 'hybrid';
        uiState.search = '';
        uiState.hmOutboxTab = (tab === 'synced' || tab === 'local') ? tab : 'pending';
        rerender();
        requestAnimationFrame(function () {
          var box = document.querySelector('[data-hm-outbox]');
          if (box && typeof box.scrollIntoView === 'function') {
            box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      } else if (act === 'set-recall') {
        uiState.hmRecallQuery = hmEl.dataset.query || '';
        var rInput = document.querySelector('[data-hm-recall-input]');
        if (rInput) rInput.value = uiState.hmRecallQuery;
        rerenderHybridRecall();
      } else if (act === 'clear-recall') {
        uiState.hmRecallQuery = '';
        var rInput2 = document.querySelector('[data-hm-recall-input]');
        if (rInput2) {
          rInput2.value = '';
          rerenderHybridRecall();
          rInput2.focus({ preventScroll: true });
        } else {
          rerenderHybridRecall();
        }
      } else if (act === 'fill-capture') {
        var preset = HM_CAPTURE_PRESETS[hmEl.dataset.preset || ''];
        if (!preset) return;
        uiState.hmCaptureDraft = preset.text;
        uiState.hmCaptureScope = preset.scope;
        var ta = document.querySelector('[data-hm-capture-input]');
        if (ta) {
          ta.value = preset.text;
          document.querySelectorAll('[data-hm-capture-scope]').forEach(function (radio) {
            var match = radio.value === preset.scope;
            radio.checked = match;
            if (radio.parentElement) radio.parentElement.classList.toggle('is-active', match);
          });
          ta.focus({ preventScroll: true });
        } else {
          rerender('[data-hm-capture-input]');
        }
      } else if (act === 'switch-outbox-tab') {
        var nextOutTab = hmEl.dataset.tab || 'pending';
        uiState.hmOutboxTab = (nextOutTab === 'synced' || nextOutTab === 'local') ? nextOutTab : 'pending';
        rerender();
      } else if (act === 'flush') {
        var beforeFlush = memApi.getState();
        var fRes = runHybridMutation(function () { return memApi.flushOutbox(); });
        if (!fRes || fRes.touched === 0) {
          D.toast('待传队列为空，可在上方 RedactionGate 写入器先写入一条新记忆');
        } else if (!beforeFlush.remoteOnline) {
          D.toast('远端离线（发包前断网）：' + fRes.touched + ' 条已进入 retry_wait，恢复在线后可安全重发');
        } else {
          D.toast('已推送 ' + fRes.touched + ' 条至远端记忆熊并收到 data.task_id 回执');
        }
        rerender();
      } else if (act === 'flush-timeout') {
        var curBeforeTimeout = memApi.getState();
        if (!curBeforeTimeout.remoteOnline) {
          D.toast('当前处于离线模式（发包前断网只会进入 retry_wait）；请先恢复远端在线再模拟发包后超时');
          return;
        }
        var tRes = runHybridMutation(function () { return memApi.flushOutbox({ simulateTimeout: true }); });
        if (!tRes || tRes.touched === 0) {
          D.toast('待传队列为空，请先写入一条非私有记忆再模拟发包后超时');
        } else {
          uiState.hmOutboxTab = 'pending';
          D.toast('已模拟发包后超时：' + tRes.touched + ' 条进入 uncertain（严禁自动重试）');
        }
        rerender();
      } else if (act === 'toggle-idem') {
        var idemSt = runHybridMutation(function () { return memApi.toggleIdempotencyUpgrade(); });
        D.toast(idemSt && idemSt.idempotencyUpgrade
          ? '已开启 V2 服务端 Idempotency-Key 增强，uncertain 条目已解锁安全核对重放'
          : '已关闭 V2 服务端 Idempotency-Key 增强');
        rerender();
      } else if (act === 'reconcile-acked') {
        var obIdAck = hmEl.dataset.outboxId || '';
        var ackRes = runHybridMutation(function () { return memApi.reconcileUncertain(obIdAck, 'mark-acked'); });
        if (ackRes && ackRes.ok) D.toast('已人工核对确认入库，记录已移至「已上云同步」');
        rerender();
      } else if (act === 'reconcile-discard') {
        var obIdDis = hmEl.dataset.outboxId || '';
        var disRes = runHybridMutation(function () { return memApi.reconcileUncertain(obIdDis, 'discard'); });
        if (disRes && disRes.ok) D.toast('已放弃远端同步，记录保留在「仅本机私有」');
        rerender();
      } else if (act === 'reconcile-replay') {
        var obIdRep = hmEl.dataset.outboxId || '';
        var repRes = runHybridMutation(function () { return memApi.reconcileUncertain(obIdRep, 'idempotent-replay'); });
        if (repRes && repRes.ok) {
          D.toast('已按 Idempotency-Key 安全核对重放并收到 data.task_id 回执');
        } else if (repRes && repRes.reason === 'remote_offline') {
          D.toast('远端记忆熊当前离线，请恢复在线后再按 Idempotency-Key 核对重放');
        } else {
          D.toast('请先开启 V2 服务端 Idempotency-Key 增强开关');
        }
        rerender();
      }
    });

    document.addEventListener('dblclick', function (ev) {
      var clusterBtn = ev.target.closest('[data-gm2-action="graph-focus"]');
      if (!clusterBtn) return;
      var cluster = clusterBtn.dataset.cluster;
      if (LAYER_META[cluster]) {
        uiState.view = cluster;
        uiState.focusCluster = cluster;
        uiState.branchFilter = '';
        uiState.statusFilter = 'all';
        uiState.page = 1;
        uiState.detailOpen = true;
        rerender();
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && openMenuNode) closeRowMenu();
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('gm2-row')) {
        ev.preventDefault();
        uiState.selectedId = ev.target.dataset.id;
        uiState.detailOpen = true;
        rerender();
      }
    });

    var isComposingSearch = false;
    var isComposingRecall = false;
    document.addEventListener('compositionstart', function (ev) {
      if (ev.target && ev.target.matches && ev.target.matches('[data-gm2-search]')) {
        isComposingSearch = true;
      } else if (ev.target && ev.target.matches && ev.target.matches('[data-hm-recall-input]')) {
        isComposingRecall = true;
      }
    });
    document.addEventListener('compositionend', function (ev) {
      if (ev.target && ev.target.matches && ev.target.matches('[data-gm2-search]')) {
        isComposingSearch = false;
        uiState.search = ev.target.value;
        uiState.page = 1;
        rerenderBody();
      } else if (ev.target && ev.target.matches && ev.target.matches('[data-hm-recall-input]')) {
        isComposingRecall = false;
        uiState.hmRecallQuery = ev.target.value;
        rerenderHybridRecall();
      }
    });
    document.addEventListener('input', function (ev) {
      if (ev.target.matches('[data-gm2-search]')) {
        if (isComposingSearch || ev.isComposing) return;
        uiState.search = ev.target.value;
        uiState.page = 1;
        rerenderBody();
      } else if (ev.target.matches('[data-hm-recall-input]')) {
        if (isComposingRecall || ev.isComposing) return;
        uiState.hmRecallQuery = ev.target.value;
        rerenderHybridRecall();
      } else if (ev.target.matches('[data-hm-capture-input]')) {
        uiState.hmCaptureDraft = ev.target.value;
      }
    });

    document.addEventListener('change', function (ev) {
      if (ev.target.matches('[data-gm2-sort]')) {
        uiState.sort = ev.target.value;
        rerender();
      } else if (ev.target.matches('[data-hm-capture-scope]')) {
        uiState.hmCaptureScope = ev.target.value || 'personal';
        var group = ev.target.closest('.hm-scope-group');
        if (group) {
          group.querySelectorAll('.hm-scope-pill').forEach(function (lbl) {
            var input = lbl.querySelector('input');
            lbl.classList.toggle('is-active', Boolean(input && input.checked));
          });
        }
      }
    });

    document.addEventListener('submit', function (ev) {
      var hmForm = ev.target.closest('[data-hm-capture-form]');
      if (hmForm) {
        ev.preventDefault();
        var memApi = getHybridApi();
        if (!memApi) return;
        var hmFd = new FormData(hmForm);
        var rawText = String(hmFd.get('text') || '').trim();
        var scopeKind = String(hmFd.get('scopeKind') || uiState.hmCaptureScope || 'personal');
        if (!rawText) {
          D.toast('请先输入测试内容或点击上方一键填充按钮');
          return;
        }
        var captureRes = runHybridMutation(function () {
          return memApi.capture({
            text: rawText,
            scopeKind: scopeKind,
            scopeId: scopeKind === 'bot' ? 'bot-recruit-guard' : (scopeKind === 'workspace' ? '人事行政与商城试点' : 'local'),
            source: scopeKind === 'bot' ? 'Bot 私有 MEMORY.md（不自动上云）' : 'RedactionGate 手动实测写入（本地 WAL）'
          });
        });
        uiState.hmCaptureScope = scopeKind;
        uiState.hmLastGateResult = {
          rawText: rawText,
          scopeKind: scopeKind,
          result: captureRes
        };
        if (captureRes && captureRes.ok) {
          uiState.hmCaptureDraft = '';
          if (scopeKind === 'bot') {
            uiState.hmOutboxTab = 'local';
            D.toast('已通过 RedactionGate 落盘至 Bot 私有本地 WAL（永不出机）');
          } else {
            uiState.hmOutboxTab = 'pending';
            D.toast(captureRes.gate && captureRes.gate.masked
              ? '已脱敏掩码并单事务写入本地 L0 + Outbox 队列'
              : '已单事务写入本地 L0 缓冲并入 Outbox 待上云队列');
          }
        } else {
          uiState.hmCaptureDraft = rawText;
          uiState.hmOutboxTab = 'local';
          D.toast('RedactionGate 阻断：检测到高危密钥，已拒绝明文落盘与上云');
        }
        rerender();
        return;
      }

      var form = ev.target.closest('[data-gm2-form]');
      if (!form) return;
      ev.preventDefault();
      var kind = form.dataset.gm2Form;
      var fd = new FormData(form);
      if (kind === 'add') {
        var title = String(fd.get('title') || '').trim();
        var content = String(fd.get('content') || '').trim();
        var layer = normalizeItemLayer(String(fd.get('layer') || 'personal'));
        if (!title || !content) return;
        var projectVal = String(fd.get('project') || '').trim() || (layer === 'project' ? 'Q4 产品招聘' : layer === 'org' ? '制度与红线' : '汇报习惯');
        var newItem = {
          id: 'gm-custom-' + Date.now(),
          layer: layer,
          scope: layer,
          kind: String(fd.get('kind') || '项目约定'),
          status: 'confirmed',
          title: title,
          content: content,
          quote: content,
          source: '手动录入',
          sourceTime: '刚刚',
          dateLabel: '刚刚',
          hits: 0,
          project: projectVal,
          scopeNote: layer === 'personal' ? '仅用于本人发起的任务' : layer === 'project' ? ('仅在「' + projectVal + '」项目中生效') : '组织受控共享',
          allowedAgents: ['Super Bear', '文档助手'],
          lastUsed: null
        };
        if (!commitStore(
          function (s) { s.added.unshift(newItem); },
          { kind: '新增', memoryId: newItem.id, memoryTitle: newItem.title, detail: '手动录入至' + layerBadgeLabel(layer) }
        )) return;
        uiState.view = layer;
        uiState.focusCluster = layer;
        uiState.branchFilter = '';
        uiState.search = '';
        uiState.statusFilter = 'all';
        uiState.selectedId = newItem.id;
        uiState.detailOpen = true;
        uiState.page = 1;
        UI.close();
        D.toast('已保存至' + layerBadgeLabel(layer));
        rerender();
      } else if (kind === 'edit') {
        var editId = String(fd.get('id') || '');
        var editTitle = String(fd.get('title') || '').trim();
        var editContent = String(fd.get('content') || '').trim();
        var editProject = String(fd.get('project') || '').trim();
        if (!editId || !editTitle || !editContent) return;
        if (!updateItem(
          editId,
          { paused: false, title: editTitle, content: editContent, project: editProject || undefined, status: 'confirmed', conflicts: null, docChanged: false },
          { kind: '修正', memoryId: editId, memoryTitle: editTitle, detail: '手动编辑并更新了记忆内容' }
        )) return;
        UI.close();
        D.toast('已更新记忆内容');
        rerender();
      } else if (kind === 'agents') {
        var agId = String(fd.get('id') || '');
        var checkedAgents = normalizeAllowedAgentIds(fd.getAll('agent')) || [];
        var agItem = findItemById(agId);
        if (!agItem) return;
        var checkedLabels = formatAllowedAgentLabels(checkedAgents);
        if (!updateItem(
          agId,
          { allowedAgents: checkedAgents },
          { kind: '授权', memoryId: agId, memoryTitle: agItem.title, detail: '已更新调用智能体：' + (checkedLabels.length ? checkedLabels.join('、') : '已全部暂停') }
        )) return;
        UI.close();
        D.toast('已更新智能体调用权限');
        rerender();
      } else if (kind === 'share') {
        var sId = String(fd.get('id') || '');
        var targetScope = String(fd.get('targetScope') || 'department');
        var sItem = findItemById(sId);
        if (!sItem) return;
        var targetLabel = targetScope === 'enterprise' ? '全企业共享' : '人事行政部';
        var rec = {
          id: 'share-' + Date.now(),
          memoryId: sItem.id,
          title: sItem.title,
          kind: targetScope === 'enterprise' ? '企业制度' : '部门规范',
          targetScope: targetScope,
          targetLabel: targetLabel,
          sharedAt: '刚刚',
          revoked: false
        };
        if (!commitStore(
          function (s) { s.sharedRecords.unshift(rec); },
          { kind: '授权', memoryId: sItem.id, memoryTitle: sItem.title, detail: '授权共享至' + targetLabel }
        )) return;
        UI.close();
        D.toast('已授权共享至' + targetLabel);
        rerender();
      }
    });

    window.addEventListener('storage', function (ev) {
      if (!ev || !ev.key || ev.key.indexOf(STORAGE_KEY) >= 0) {
        store = loadStore();
        rerender();
      }
    });

    window.addEventListener('v4-runtime-change', function () {
      if (isSelfMutatingHybrid) return;
      var root = document.getElementById('gm2-page');
      if (!root) return;
      if (document.body && document.body.dataset.page && document.body.dataset.page !== 'memory') return;
      var active = document.activeElement;
      if (active && root.contains(active)) {
        var tag = String(active.tagName || '').toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable) {
          return;
        }
      }
      rerender();
    });
  }

  bindEvents();

  window.DSH_PAGES = Object.assign(window.DSH_PAGES || {}, {
    memory: { title: '资料与记忆 · 企业记忆', render: function () { return renderPage('panorama'); } }
  });

  window.DSH_GLOBAL_MEMORY_V2 = {
    render: renderPage,
    rerender: rerender,
    getCounts: getCounts,
    applyQuery: function (searchStr) {
      renderPage._customSearch = searchStr || '';
      renderPage._hydratedQuery = false;
    }
  };
}());
