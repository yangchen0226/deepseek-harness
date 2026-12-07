(function () {
  'use strict';

  var D = window.DSH;
  var WB = window.DSH_WORKBENCH;
  var UI = window.DSH_WB_UI;
  if (!D || !UI) return;
  var E = D.esc;
  var I = D.icon;

  var STORAGE_KEY = 'dsh-replica.global-memory.v2';
  var ALL_AGENTS = ['Super Bear', '文档助手', '招聘助理', '会议秘书', '数据分析师'];

  var SEED_PERSONAL = [
    {
      id: 'gm-1',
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
      project: '跨工作区',
      scopeNote: '仅用于本人发起的任务',
      allowedAgents: ['Super Bear', '文档助手'],
      lastUsed: { time: '今天 10:40', summary: '文档助手用于「产品方案汇报」' }
    },
    {
      id: 'gm-2',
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
      project: '跨工作区',
      scopeNote: '仅用于本人发起的任务',
      allowedAgents: ['Super Bear', '文档助手', '会议秘书'],
      lastUsed: { time: '昨天 16:10', summary: 'Super Bear 用于「跨部门评审提纲整理」' }
    },
    {
      id: 'gm-3',
      scope: 'personal',
      kind: '项目约定',
      status: 'confirmed',
      title: '招聘初筛要保留原文依据',
      content: '建议附简历原文，缺少证据时标记待核实',
      quote: '推荐理由都要附上简历里的原文依据，没写清楚的标成待核实。',
      source: '招聘复盘',
      doc: 'jd',
      sourceTime: '2026-11-25 16:40',
      dateLabel: '2026-11-25',
      hits: 9,
      project: '适用于招聘项目',
      scopeNote: '仅在招聘相关工作区与任务中生效',
      allowedAgents: ['Super Bear', '招聘助理'],
      lastUsed: { time: '今天 10:40', summary: '招聘助理用于「产品经理简历初筛」', workbenchUrl: 'workbench.html' }
    },
    {
      id: 'gm-4',
      scope: 'personal',
      kind: '工作经验',
      status: 'pending',
      title: '会议行动项写明负责人和期限',
      content: '从最近会话整理，确认后才用于后续任务',
      quote: '每次周会整理行动项，记得把负责人和截止日期都列清楚。',
      source: '周会复盘',
      doc: 'minutes',
      sourceTime: '2026-11-27 09:48',
      dateLabel: '今天 09:48',
      hits: 0,
      project: '跨工作区',
      scopeNote: '待确认后才可被数字同事调用',
      allowedAgents: ['Super Bear', '会议秘书'],
      lastUsed: null
    },
    {
      id: 'gm-5',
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
      project: '跨工作区',
      scopeNote: '核对冲突前暂停自动调用',
      allowedAgents: ['Super Bear', '文档助手'],
      conflicts: [
        { key: 'concise', label: '表述 A（最近）', text: '周报控制在 3 条核心进展与风险，不贴原始长表', meta: '部门周会会话 · 昨天 17:30' },
        { key: 'detailed', label: '表述 B（较早）', text: '周报需附完整数据表与各项目阶段明细', meta: '经营复盘会话 · 2026-11-19 18:10' }
      ],
      lastUsed: { time: '2026-11-22 17:50', summary: '文档助手用于「产品团队周报汇总」' }
    },
    {
      id: 'gm-6',
      scope: 'personal',
      kind: '项目约定',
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
      project: '适用于人事制度答复',
      scopeNote: '来源文档变更，核对后恢复调用',
      allowedAgents: ['Super Bear'],
      lastUsed: { time: '昨天 09:18', summary: '制度助手用于「员工假期咨询答复」', workbenchUrl: 'workbench.html' }
    },
    {
      id: 'gm-7',
      scope: 'personal',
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
      project: '适用于招聘项目',
      scopeNote: '待确认后才可被数字同事调用',
      allowedAgents: ['Super Bear', '招聘助理'],
      lastUsed: null
    }
  ];

  var SEED_PROFILE = [
    {
      id: 'prof-1',
      category: '沟通与汇报习惯',
      title: '结论先行，随后列明关键风险与下一步行动',
      detail: '在项目复盘、方案汇报与纪要整理中优先输出清晰结论，避免冗长铺垫。',
      memoryIds: ['gm-1'],
      active: true
    },
    {
      id: 'prof-2',
      category: '角色与工作背景',
      title: '企业 AI 产品设计负责人，常与研发、运营跨团队协作',
      detail: '关注界面体验一致性、业务边界清晰度与可验证的交付标准。',
      memoryIds: ['gm-2'],
      active: true
    },
    {
      id: 'prof-3',
      category: '业务核验原则',
      title: '涉及简历筛选与制度答复时必须保留原文出处，缺失项标为待核实',
      detail: '避免无依据推断候选人经历或个案假期额度，关键结果由本人最终确认。',
      memoryIds: ['gm-3', 'gm-6'],
      active: true
    }
  ];

  var SEED_LOGS = [
    { id: 'log-1', kind: '召回', time: '今天 10:40', memoryId: 'gm-1', memoryTitle: '汇报先给结论，再列风险与行动', detail: '文档助手在「产品方案汇报」中调用该记忆生成结构化结论摘要', workbenchUrl: 'workbench.html' },
    { id: 'log-2', kind: '召回', time: '今天 10:40', memoryId: 'gm-3', memoryTitle: '招聘初筛要保留原文依据', detail: '招聘助理在「产品经理简历初筛」中附上了候选人简历原文出处', workbenchUrl: 'workbench.html' },
    { id: 'log-3', kind: '新增', time: '今天 09:48', memoryId: 'gm-4', memoryTitle: '会议行动项写明负责人和期限', detail: '从「周会复盘」自动提取为待确认记忆，确认前不会自动调用' },
    { id: 'log-4', kind: '修正', time: '昨天 17:30', memoryId: 'gm-5', memoryTitle: '周报使用简版还是详细版', detail: '检测到与 2026-11-19表述不一致，已标记为「需核对」等待确认适用场景' },
    { id: 'log-5', kind: '授权', time: '2026-11-25 16:45', memoryId: 'gm-3', memoryTitle: '招聘初筛要保留原文依据', detail: '允许「招聘助理」在本人发起的招聘项目任务中调用；记忆本身仍保持个人私有' }
  ];

  function loadStore() {
    var fallback = {
      overrides: {},
      added: [],
      forgotten: [],
      sharedRecords: [
        { id: 'share-init-1', memoryId: 'gm-3', title: '招聘初筛要保留原文依据', kind: '项目约定', targetScope: 'department', targetLabel: '人事行政部', sharedAt: '2026-11-25 17:00', revoked: false }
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
    D.save(STORAGE_KEY, JSON.stringify(store));
  }

  function appendLog(kind, memoryId, memoryTitle, detail) {
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, '0');
    var mm = String(now.getMinutes()).padStart(2, '0');
    store.logs.unshift({
      id: 'log-' + Date.now(),
      kind: kind,
      time: '刚刚 ' + hh + ':' + mm,
      memoryId: memoryId || '',
      memoryTitle: memoryTitle || '记忆设置',
      detail: detail
    });
    saveStore();
  }

  var uiState = {
    view: 'library', // library | profile | usage | permissions
    scope: 'personal', // personal | department | enterprise
    search: '',
    kindFilter: '',
    statusFilter: 'all', // all | review
    sort: 'updated',
    page: 1,
    pageSize: 5,
    selectedId: 'gm-1',
    detailOpen: true,
    usageFilter: '全部',
    usageMemoryFilter: ''
  };

  function getActiveUserRole() {
    try {
      var prof = JSON.parse(D.read('dsh-replica.apple-onboarding.v1', 'null') || 'null');
      return prof && prof.roleId ? prof.roleId : '';
    } catch (e) { return ''; }
  }

  function roleAdaptedSeeds() {
    var roleId = getActiveUserRole();
    return SEED_PERSONAL.filter(function (item) {
      if (roleId === 'hr') return ['gm-1', 'gm-2', 'gm-3', 'gm-6', 'gm-7'].indexOf(item.id) >= 0;
      if (roleId === 'admin') return ['gm-1', 'gm-2', 'gm-4', 'gm-5', 'gm-6'].indexOf(item.id) >= 0;
      if (roleId === 'mall') return ['gm-1', 'gm-2', 'gm-5'].indexOf(item.id) >= 0;
      return true;
    }).map(function (item) {
      if (item.id === 'gm-2') {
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
            allowedAgents: ['Super Bear', '文档助手'],
            lastUsed: { time: '昨天 16:10', summary: '用于「本周高频售后问题复盘」' }
          });
        }
      }
      return item;
    });
  }

  function buildScopeMemories(scope) {
    var list = [];
    if (scope === 'personal') {
      var custom = (store.added || []).filter(function (m) { return m.scope === 'personal'; });
      var roleId = getActiveUserRole();
      var workbenchExtra = (!roleId && WB) ? WB.memories('personal').slice(3, 18).map(function (item, idx) {
        return {
          id: 'wb-' + item.id,
          scope: 'personal',
          kind: item.kind || '工作背景',
          status: 'confirmed',
          title: item.title,
          content: item.content,
          quote: item.content,
          source: item.source || '历史协作会话',
          doc: item.doc || '',
          sourceTime: item.date + ' ' + (item.time || '14:20'),
          dateLabel: item.date.slice(5).replace('-', '月') + '日',
          hits: item.hits || (idx % 6),
          project: '跨工作区',
          scopeNote: '仅用于本人发起的任务',
          allowedAgents: ['Super Bear', '文档助手'],
          lastUsed: { time: '近期协作', summary: 'Super Bear 在相关工作区任务中按需参考' }
        };
      }) : [];
      list = custom.concat(roleAdaptedSeeds(), workbenchExtra);
    } else {
      var customScoped = (store.added || []).filter(function (m) { return m.scope === scope; });
      var sharedIntoScope = (store.sharedRecords || []).filter(function (s) { return !s.revoked && s.targetScope === scope; }).map(function (s) {
        return {
          id: 'shared-' + s.id,
          scope: scope,
          kind: s.kind || '项目约定',
          status: 'confirmed',
          title: s.title,
          content: '由本人明确授权共享至' + s.targetLabel + '，供授权范围内协作复用',
          quote: s.title,
          source: '本人授权共享',
          sourceTime: s.sharedAt,
          dateLabel: s.sharedAt.split(' ')[0],
          hits: 5,
          project: s.targetLabel,
          scopeNote: s.targetLabel + '成员可见 · 可随时在共享与授权中撤回',
          allowedAgents: ['Super Bear', '文档助手'],
          lastUsed: { time: '本周', summary: s.targetLabel + '成员在协作任务中引用' }
        };
      });
      var wbScoped = WB ? WB.memories(scope).map(function (item) {
        return {
          id: 'wb-' + item.id,
          scope: scope,
          kind: item.kind === '工作方式' ? '工作经验' : (item.kind || '项目约定'),
          status: 'confirmed',
          title: item.title,
          content: item.content,
          quote: item.content,
          source: item.source || (scope === 'department' ? '人事行政部整理' : '企业制度整理'),
          doc: item.doc || '',
          sourceTime: item.date + ' 09:30',
          dateLabel: item.date.slice(5).replace('-', '月') + '日',
          hits: item.hits || 6,
          project: scope === 'department' ? '人事行政部' : '全企业通用',
          scopeNote: scope === 'department' ? '人事行政部可见 · 经负责人确认' : '企业授权共享 · 仅使用已确认条目',
          allowedAgents: ['Super Bear', '制度助手'],
          lastUsed: { time: '本周', summary: '部门协作任务按权限引用' }
        };
      }) : [];
      list = customScoped.concat(sharedIntoScope, wbScoped);
    }

    return list.filter(function (item) {
      return store.forgotten.indexOf(item.id) < 0;
    }).map(function (item) {
      var ov = store.overrides[item.id];
      return ov ? Object.assign({}, item, ov) : item;
    });
  }

  function isReviewNeeded(item) {
    return item.status === 'pending' || item.status === 'conflict';
  }

  function filteredMemories() {
    var all = buildScopeMemories(uiState.scope);
    var q = uiState.search.trim().toLowerCase();
    var list = all.filter(function (item) {
      if (uiState.kindFilter && item.kind !== uiState.kindFilter) return false;
      if (uiState.statusFilter === 'review' && !isReviewNeeded(item)) return false;
      if (q) {
        var hay = (item.title + ' ' + item.content + ' ' + item.kind + ' ' + item.source + ' ' + (item.project || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (uiState.sort === 'hits') {
      list = list.slice().sort(function (a, b) { return (b.hits || 0) - (a.hits || 0); });
    }
    return { all: all, list: list };
  }

  function kindTagClass(kind) {
    if (kind === '沟通偏好') return 'gm2-type-blue';
    if (kind === '工作背景') return 'gm2-type-amber';
    return 'gm2-type-slate';
  }

  function kindIconName(kind) {
    if (kind === '沟通偏好') return 'new-chat-outline';
    if (kind === '工作背景') return 'user-outline';
    if (kind === '项目约定') return 'goal-outline';
    return 'layers-outline';
  }

  function statusBadgeHtml(item) {
    if (item.status === 'pending' || item.status === 'conflict') {
      var label = item.docChanged ? '待核对 · 制度更新' : '待核对';
      return '<span class="gm2-status-pill is-review"><span class="gm2-dot gm2-dot-pending"></span>' + E(label) + '</span>';
    }
    if (item.status === 'paused') {
      return '<span class="gm2-status-pill is-paused"><span class="gm2-dot gm2-dot-paused"></span>已暂停</span>';
    }
    return '<span class="gm2-status-pill is-confirmed"><span class="gm2-dot gm2-dot-confirmed"></span>已确认</span>';
  }

  function crystalSvg() {
    return (
      '<svg class="gm2-banner-crystal" viewBox="0 0 40 40" fill="none" aria-hidden="true">' +
        '<polygon points="20,4 33,15 20,35 7,15" fill="url(#gm2CrystalGrad)" stroke="#7AA2FF" stroke-width="1.2"/>' +
        '<polyline points="7,15 20,19 33,15" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="1.1"/>' +
        '<line x1="20" y1="4" x2="20" y2="35" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1"/>' +
        '<defs><linearGradient id="gm2CrystalGrad" x1="7" y1="4" x2="33" y2="35" gradientUnits="userSpaceOnUse">' +
          '<stop stop-color="#DCE8FF"/><stop offset="0.52" stop-color="#8AB0FF"/><stop offset="1" stop-color="#5878E6"/>' +
        '</linearGradient></defs>' +
      '</svg>'
    );
  }

  function renderBanner(allItems) {
    var total = allItems.length;
    var weekAdded = uiState.scope === 'personal' ? 12 + (store.added || []).filter(function (m) { return m.scope === 'personal'; }).length : (uiState.scope === 'department' ? 4 : 2);
    var weekUsed = uiState.scope === 'personal' ? 46 : (uiState.scope === 'department' ? 19 : 31);
    return (
      '<section class="gm2-banner" aria-label="记忆概览">' +
        '<div class="gm2-banner-copy">' +
          '<h2>把值得记住的事，留给下一次协作</h2>' +
          '<p class="gm2-banner-stats">' + total + ' 条记忆 · ' + weekAdded + ' 条本周新增 · ' + weekUsed + ' 次本周使用</p>' +
        '</div>' +
        '<div class="gm2-banner-art" aria-hidden="true">' +
          crystalSvg() +
          '<img class="gm2-banner-bear" src="assets/brand/ip/ip-memory-hero.png" alt="" width="82" height="82" draggable="false">' +
        '</div>' +
      '</section>'
    );
  }

  function renderDetailPanel(selected) {
    if (!selected || !uiState.detailOpen) return '';
    var allowed = selected.allowedAgents && selected.allowedAgents.length ? selected.allowedAgents : ['Super Bear'];
    var paused = selected.status === 'paused';
    var wikiRef = getWikiRefForMemory(selected);

    var specialBox = '';
    if (selected.status === 'pending') {
      specialBox = (
        '<div class="gm2-conflict-box">' +
          '<strong>这条新提取的记忆尚未生效</strong>' +
          '<p class="gm2-sub-note">确认内容无误后，才允许所选数字同事在后续任务中调用。</p>' +
          '<div class="gm2-conflict-actions">' +
            '<button type="button" class="btn wb-primary" data-gm2-action="confirm-item" data-id="' + E(selected.id) + '">确认启用</button>' +
            '<button type="button" class="btn" data-gm2-action="edit-item" data-id="' + E(selected.id) + '">修改后确认</button>' +
          '</div>' +
        '</div>'
      );
    } else if (selected.status === 'conflict' && selected.conflicts) {
      specialBox = (
        '<div class="gm2-conflict-box">' +
          '<strong>发现不同表述，请选择适用规则</strong>' +
          '<div class="gm2-conflict-grid">' +
            selected.conflicts.map(function (c) {
              return (
                '<div class="gm2-conflict-option">' +
                  '<strong>' + E(c.label) + '</strong>' +
                  '<p>' + E(c.text) + '</p>' +
                  '<span>' + E(c.meta) + '</span>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
          '<div class="gm2-conflict-actions">' +
            '<button type="button" class="btn wb-primary" data-gm2-action="resolve-conflict" data-id="' + E(selected.id) + '" data-mode="split">分场景保留</button>' +
            '<button type="button" class="btn" data-gm2-action="resolve-conflict" data-id="' + E(selected.id) + '" data-mode="concise">统一采用简版</button>' +
            '<button type="button" class="btn" data-gm2-action="resolve-conflict" data-id="' + E(selected.id) + '" data-mode="defer">暂缓处理</button>' +
          '</div>' +
        '</div>'
      );
    } else if (selected.status === 'conflict' && selected.docChanged) {
      specialBox = (
        '<div class="gm2-conflict-box">' +
          '<strong>关联知识文档已更新</strong>' +
          '<p class="gm2-sub-note">《员工休假管理办法》近期有修订，请核对这条记忆摘要与新制度是否一致。</p>' +
          '<div class="gm2-conflict-actions">' +
            '<button type="button" class="btn wb-primary" data-gm2-action="confirm-item" data-id="' + E(selected.id) + '">核对无误，继续启用</button>' +
            '<button type="button" class="btn" data-gm2-action="open-source" data-id="' + E(selected.id) + '">查看最新制度原文 ↗</button>' +
          '</div>' +
        '</div>'
      );
    }

    var scopeTitle = uiState.scope === 'personal'
      ? ('个人 · ' + (selected.project && selected.project !== '跨工作区' ? selected.project : '仅本人任务'))
      : (uiState.scope === 'department' ? '人事行政部 · 部门共享' : '企业共享 · 全员受控引用');

    var shortLastUsed = selected.lastUsed
      ? (selected.lastUsed.time + ' ' + String(selected.lastUsed.summary || '').replace(/^.*用于「|」$/g, ''))
      : '';

    return (
      '<aside class="gm2-detail-panel" aria-label="记忆详情">' +
        '<div class="gm2-detail-top">' +
          '<div class="gm2-detail-brand">' +
            D.fish(26) +
            '<span class="gm2-detail-heading-label">记忆详情</span>' +
            statusBadgeHtml(selected) +
          '</div>' +
          '<button type="button" class="icon-button gm2-detail-close" data-gm2-action="close-detail" aria-label="关闭记忆详情" title="关闭详情">' + I('x', 15) + '</button>' +
        '</div>' +
        '<h2 class="gm2-detail-title">' + E(selected.title) + '</h2>' +
        specialBox +
        '<div class="gm2-detail-blocks">' +
          '<div class="gm2-info-card">' +
            '<div class="gm2-info-card-title">原始依据与关联出处</div>' +
            '<div class="gm2-quote-text">“' + E(selected.quote || selected.content) + '”</div>' +
            '<div class="gm2-quote-meta">' +
              '<button type="button" class="gm2-source-btn" data-gm2-action="open-source" data-id="' + E(selected.id) + '">' +
                '<span>' + E(selected.source) + ' ↗</span>' +
              '</button>' +
              '<span>· ' + E(selected.sourceTime || selected.dateLabel) + '</span>' +
            '</div>' +
            (wikiRef
              ? '<div class="gm2-wiki-hop">' +
                  '<span>关联资料：《' + E(wikiRef.docTitle) + '》</span>' +
                  '<a class="gm2-text-link" href="knowledge.html?library=' + encodeURIComponent(wikiRef.library) + '&doc=' + encodeURIComponent(wikiRef.docTitle) + '">在资料库打开 ↗</a>' +
                '</div>'
              : '') +
          '</div>' +

          '<div class="gm2-info-card gm2-info-split">' +
            '<div class="gm2-info-col">' +
              '<span class="gm2-info-k">生效范围：</span>' +
              '<strong class="gm2-info-v">' + E(scopeTitle) + '</strong>' +
            '</div>' +
            '<div class="gm2-info-col">' +
              '<span class="gm2-info-k">最近调用：</span>' +
              (selected.lastUsed
                ? ('<strong class="gm2-info-v">' + E(shortLastUsed) + '</strong>' +
                   '<div class="gm2-mini-links">' +
                     '<button type="button" class="gm2-text-link" data-gm2-action="view-item-usage" data-id="' + E(selected.id) + '">使用记录 ↗</button>' +
                     (selected.lastUsed.workbenchUrl ? '<a class="gm2-text-link" href="' + E(selected.lastUsed.workbenchUrl) + '">关联任务 ↗</a>' : '') +
                   '</div>')
                : '<strong class="gm2-info-v is-muted">尚未在协作任务中调用</strong>') +
            '</div>' +
          '</div>' +

          '<div class="gm2-info-card">' +
            '<div class="gm2-info-head-between">' +
              '<span class="gm2-info-k">授权数字同事：</span>' +
              '<button type="button" class="gm2-text-link" data-gm2-action="manage-agents" data-id="' + E(selected.id) + '">管理权限</button>' +
            '</div>' +
            '<div class="gm2-agent-chips">' +
              allowed.map(function (ag) {
                var ic = ag === 'Super Bear' ? 'sparkle' : 'deliver-doc';
                return '<span class="gm2-agent-chip">' + I(ic, 12) + '<span>' + E(ag) + '</span></span>';
              }).join('') +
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

  function renderLibraryView(data) {
    var all = data.all;
    var list = data.list;
    var totalPages = Math.max(1, Math.ceil(list.length / uiState.pageSize));
    if (uiState.page > totalPages) uiState.page = totalPages;
    var startIdx = (uiState.page - 1) * uiState.pageSize;
    var pageItems = list.slice(startIdx, startIdx + uiState.pageSize);

    var selected = list.filter(function (m) { return m.id === uiState.selectedId; })[0] || pageItems[0] || null;
    if (selected && uiState.selectedId !== selected.id) uiState.selectedId = selected.id;

    var scopeName = uiState.scope === 'personal' ? '个人' : uiState.scope === 'department' ? '部门' : '企业';
    var weekUsed = uiState.scope === 'personal' ? 46 : (uiState.scope === 'department' ? 19 : 31);

    var pageButtons = [];
    var maxPageButtons = Math.min(totalPages, 3);
    for (var p = 1; p <= maxPageButtons; p++) {
      pageButtons.push('<button type="button" class="gm2-page-btn' + (uiState.page === p ? ' active' : '') + '" data-gm2-action="goto-page" data-page="' + p + '">' + p + '</button>');
    }
    if (totalPages > 3) {
      pageButtons.push('<span style="padding:0 4px">…</span>');
      pageButtons.push('<button type="button" class="gm2-page-btn' + (uiState.page === totalPages ? ' active' : '') + '" data-gm2-action="goto-page" data-page="' + totalPages + '">' + totalPages + '</button>');
    }

    return (
      '<div class="gm2-master-detail' + (!selected || !uiState.detailOpen ? ' is-detail-closed' : '') + '">' +
        '<section class="gm2-list-panel" aria-label="记忆列表">' +
          '<header class="gm2-list-head">' +
            '<span class="gm2-list-summary">共 <strong>' + all.length + '</strong> 条' + scopeName + '记忆 · 本周调用 <strong>' + weekUsed + '</strong> 次</span>' +
            '<select class="gm2-capsule-select gm2-sort-capsule" aria-label="排序方式" data-gm2-sort>' +
              '<option value="updated"' + (uiState.sort === 'updated' ? ' selected' : '') + '>最近更新</option>' +
              '<option value="hits"' + (uiState.sort === 'hits' ? ' selected' : '') + '>使用次数</option>' +
            '</select>' +
          '</header>' +
          (pageItems.length
            ? ('<div class="gm2-list">' +
                pageItems.map(function (item) {
                  var isSelected = selected && selected.id === item.id && uiState.detailOpen;
                  var tailMeta = item.hits
                    ? ('使用 ' + item.hits + ' 次')
                    : (item.project && item.project !== '跨工作区' ? E(item.project) : E(item.dateLabel || '刚刚'));
                  return (
                    '<article class="gm2-row' + (isSelected ? ' is-selected' : '') + '" data-gm2-action="select-row" data-id="' + E(item.id) + '" tabindex="0">' +
                      '<div class="gm2-row-tag-col">' +
                        '<span class="gm2-type-tag ' + kindTagClass(item.kind) + '">' + E(item.kind) + '</span>' +
                      '</div>' +
                      '<div class="gm2-row-body">' +
                        '<h3 class="gm2-row-title">' + E(item.title) + '</h3>' +
                        '<div class="gm2-row-meta">' +
                          '<button type="button" class="gm2-source-btn" data-gm2-action="open-source" data-id="' + E(item.id) + '">' +
                            '<span>' + E(item.source) + ' ↗</span>' +
                          '</button>' +
                          (tailMeta ? '<span>· ' + tailMeta + '</span>' : '') +
                        '</div>' +
                      '</div>' +
                      '<div class="gm2-row-right">' +
                        statusBadgeHtml(item) +
                        '<button type="button" class="gm2-more-btn" data-gm2-action="row-more" data-id="' + E(item.id) + '" aria-label="更多操作" title="更多操作">' +
                          I('ellipsis-outline', 15) +
                        '</button>' +
                      '</div>' +
                    '</article>'
                  );
                }).join('') +
              '</div>' +
              (totalPages > 1
                ? ('<footer class="gm2-list-footer">' +
                    '<span>显示 ' + (startIdx + 1) + '–' + (startIdx + pageItems.length) + ' 条，共 ' + list.length + ' 条</span>' +
                    '<nav class="gm2-pagination" aria-label="记忆分页">' +
                      '<button type="button" class="gm2-page-btn" data-gm2-action="goto-page" data-page="' + Math.max(1, uiState.page - 1) + '"' + (uiState.page <= 1 ? ' disabled' : '') + '>‹</button>' +
                      pageButtons.join('') +
                      '<button type="button" class="gm2-page-btn" data-gm2-action="goto-page" data-page="' + Math.min(totalPages, uiState.page + 1) + '"' + (uiState.page >= totalPages ? ' disabled' : '') + '>›</button>' +
                    '</nav>' +
                  '</footer>')
                : ''))
            : UI.empty('没有匹配的记忆', '尝试更换关键词，或切换筛选条件查看其他条目', '<button type="button" class="km-btn km-btn-ghost-sm" data-gm2-action="reset-filters">清除筛选条件</button>')) +
        '</section>' +
        renderDetailPanel(selected) +
      '</div>'
    );
  }

  function renderProfileView(allItems) {
    var traits = SEED_PROFILE.map(function (p) {
      return Object.assign({}, p, store.profileOverrides[p.id] || {});
    });
    var reviewItems = allItems.filter(isReviewNeeded);

    return (
      '<div class="gm2-section-grid">' +
        '<section class="gm2-card-surface">' +
          '<header class="gm2-card-head">' +
            '<h2>协作画像（每项均关联有效记忆）</h2>' +
            '<span class="gm2-sub-note">遗忘或停用底层记忆会自动更新画像</span>' +
          '</header>' +
          traits.map(function (trait) {
            var activeMems = trait.memoryIds.map(function (id) {
              return allItems.filter(function (m) { return m.id === id && m.status !== 'paused'; })[0];
            }).filter(Boolean);
            var enabled = trait.active && activeMems.length > 0;
            return (
              '<article class="gm2-profile-item' + (!enabled ? ' is-disabled' : '') + '">' +
                '<div class="gm2-item-main">' +
                  '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">' +
                    '<span class="gm2-type-tag gm2-type-blue">' + E(trait.category) + '</span>' +
                    '<span class="gm2-status-text"><span class="gm2-dot ' + (enabled ? 'gm2-dot-confirmed' : 'gm2-dot-paused') + '"></span>' + (enabled ? '生效中' : '已停用') + '</span>' +
                  '</div>' +
                  '<h3>' + E(trait.title) + '</h3>' +
                  '<p>' + E(trait.detail) + '</p>' +
                  '<div class="gm2-item-links">' +
                    '<span>关联有效记忆：</span>' +
                    (activeMems.length
                      ? activeMems.map(function (m) {
                          return '<button type="button" class="gm2-source-btn" data-gm2-action="jump-memory" data-id="' + E(m.id) + '">' + I('link-outline', 12) + E(m.title) + '</button>';
                        }).join('')
                      : '<span>底层记忆已停用或遗忘</span>') +
                  '</div>' +
                '</div>' +
                '<div class="gm2-item-actions">' +
                  '<button type="button" class="btn" data-gm2-action="edit-profile" data-id="' + E(trait.id) + '">纠正</button>' +
                  '<button type="button" class="btn" data-gm2-action="toggle-profile" data-id="' + E(trait.id) + '">' + (trait.active ? '停用' : '启用') + '</button>' +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</section>' +
        '<aside class="gm2-card-surface">' +
          '<header class="gm2-card-head">' +
            '<h2>反思与待核对提醒</h2>' +
          '</header>' +
          (reviewItems.length
            ? reviewItems.map(function (item) {
                return (
                  '<article class="gm2-profile-item">' +
                    '<div class="gm2-item-main">' +
                      '<div style="display:flex;align-items:center;gap:6px;margin-bottom:3px">' + statusBadgeHtml(item) + '</div>' +
                      '<h3>' + E(item.title) + '</h3>' +
                      '<p>' + E(item.content) + '</p>' +
                      '<div class="gm2-item-links">' +
                        '<button type="button" class="gm2-text-link" data-gm2-action="jump-memory" data-id="' + E(item.id) + '">前往记忆库处理 →</button>' +
                      '</div>' +
                    '</div>' +
                  '</article>'
                );
              }).join('')
            : '<div style="padding:20px 18px;color:var(--muted)">当前所有提取与变更记忆均已核对完毕</div>') +
        '</aside>' +
      '</div>'
    );
  }

  function renderUsageView() {
    var logs = (store.logs || []).concat(SEED_LOGS);
    var cats = ['全部', '新增', '修正', '授权', '召回'];
    var filtered = logs.filter(function (row) {
      if (uiState.usageFilter !== '全部' && row.kind !== uiState.usageFilter) return false;
      if (uiState.usageMemoryFilter && row.memoryId !== uiState.usageMemoryFilter) return false;
      return true;
    });

    return (
      '<div class="gm2-toolbar">' +
        '<div class="gm2-filter-pills" role="group" aria-label="使用记录类型">' +
          cats.map(function (cat) {
            return '<button type="button" class="gm2-pill' + (uiState.usageFilter === cat ? ' active' : '') + '" data-gm2-action="usage-filter" data-filter="' + E(cat) + '">' + E(cat) + '</button>';
          }).join('') +
        '</div>' +
        (uiState.usageMemoryFilter
          ? '<button type="button" class="btn" data-gm2-action="clear-usage-mem">查看全部记忆记录 ×</button>'
          : '') +
      '</div>' +
      '<section class="gm2-card-surface" aria-label="使用记录列表">' +
        (filtered.length
          ? filtered.map(function (row) {
              var badgeCls = row.kind === '召回' ? 'gm2-type-blue' : row.kind === '授权' ? 'gm2-type-amber' : 'gm2-type-slate';
              return (
                '<article class="gm2-usage-row">' +
                  '<div class="gm2-item-main">' +
                    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">' +
                      '<span class="gm2-type-tag ' + badgeCls + '">' + E(row.kind) + '</span>' +
                      '<time style="color:var(--muted);font-size:12px">' + E(row.time) + '</time>' +
                    '</div>' +
                    '<h3>' + E(row.memoryTitle) + '</h3>' +
                    '<p>' + E(row.detail) + '</p>' +
                    '<div class="gm2-item-links">' +
                      (row.memoryId ? '<button type="button" class="gm2-text-link" data-gm2-action="jump-memory" data-id="' + E(row.memoryId) + '">定位记忆详情</button>' : '') +
                      (row.workbenchUrl ? '<a class="gm2-text-link" href="' + E(row.workbenchUrl) + '">前往今日工作查看关联任务 ↗</a>' : '') +
                    '</div>' +
                  '</div>' +
                '</article>'
              );
            }).join('')
          : UI.empty('暂无匹配的使用记录', '切换筛选类型查看其他新增、修正、授权或召回记录')) +
      '</section>'
    );
  }

  function renderPermissionsView(allPersonal) {
    return (
      '<div class="gm2-section-grid">' +
        '<section class="gm2-card-surface">' +
          '<header class="gm2-card-head">' +
            '<h2>私有记忆的数字同事调用许可</h2>' +
            '<span class="gm2-sub-note">允许调用不等于公开分享；记忆仍仅本人可见</span>' +
          '</header>' +
          ALL_AGENTS.map(function (ag) {
            var enabled = store.agentGlobalAllow[ag] !== false;
            var count = allPersonal.filter(function (m) {
              return m.status === 'confirmed' && (!m.allowedAgents || m.allowedAgents.indexOf(ag) >= 0);
            }).length;
            return (
              '<article class="gm2-perm-row">' +
                '<div class="gm2-item-main">' +
                  '<h3>' + E(ag) + '</h3>' +
                  '<p>' + (enabled ? ('可在你本人发起的任务中按需调用已授权私有记忆（当前关联 ' + count + ' 条）') : '已禁止该数字同事自动调用你的私有记忆') + '</p>' +
                '</div>' +
                '<div class="gm2-item-actions">' +
                  '<button type="button" class="btn' + (enabled ? '' : ' wb-primary') + '" data-gm2-action="toggle-global-agent" data-agent="' + E(ag) + '">' +
                    (enabled ? '暂停调用许可' : '开启调用许可') +
                  '</button>' +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</section>' +
        '<section class="gm2-card-surface">' +
          '<header class="gm2-card-head">' +
            '<h2>部门与企业共享授权</h2>' +
            '<button type="button" class="btn" data-gm2-action="open-share-picker">＋ 新增共享授权</button>' +
          '</header>' +
          ((store.sharedRecords || []).length
            ? store.sharedRecords.map(function (rec) {
                return (
                  '<article class="gm2-perm-row">' +
                    '<div class="gm2-item-main">' +
                      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">' +
                        '<span class="gm2-type-tag gm2-type-slate">' + E(rec.targetLabel) + '</span>' +
                        '<span class="gm2-status-text"><span class="gm2-dot ' + (rec.revoked ? 'gm2-dot-paused' : 'gm2-dot-confirmed') + '"></span>' + (rec.revoked ? '已撤回（历史保留）' : '已授权共享') + '</span>' +
                      '</div>' +
                      '<h3>' + E(rec.title) + '</h3>' +
                      '<p>授权时间：' + E(rec.sharedAt) + (rec.revoked ? ' · 已停止后续共享调用' : ' · 供所选范围成员协作复用') + '</p>' +
                    '</div>' +
                    '<div class="gm2-item-actions">' +
                      (rec.revoked
                        ? '<button type="button" class="btn" data-gm2-action="restore-share" data-id="' + E(rec.id) + '">重新授权</button>'
                        : '<button type="button" class="btn" data-gm2-action="revoke-share" data-id="' + E(rec.id) + '">撤回共享</button>') +
                    '</div>' +
                  '</article>'
                );
              }).join('')
            : '<div style="padding:20px 18px;color:var(--muted)">尚未向部门或企业共享任何个人记忆</div>') +
        '</section>' +
      '</div>'
    );
  }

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

  function getWikiRefForMemory(item) {
    if (!item) return null;
    if (item.doc && DOC_TO_KNOWLEDGE[item.doc]) return DOC_TO_KNOWLEDGE[item.doc];
    return null;
  }

  function renderKmHubBar(personalItems) {
    var ORG = window.DSH_ORG_V2;
    var items = personalItems || [];
    var reviewCount = items.filter(isReviewNeeded).length;
    var actions =
      '<a class="km-btn km-btn-ghost" href="connectors.html"><span>查看原始消息与录音</span></a>' +
      '<button type="button" class="km-btn km-btn-primary" data-gm2-action="open-add">' + I('plus', 15) + '<span>记一条</span></button>';
    if (ORG && typeof ORG.renderKmShellTop === 'function') {
      return ORG.renderKmShellTop({
        activeTab: 'memory',
        subtitle: '管理你的企业资料、长期记忆与消息记录，让小熊更懂你、配合更顺畅',
        counts: { memTotal: items.length, memReview: reviewCount },
        actionsHtml: actions
      });
    }
    return '';
  }

  function renderUnifiedToolbar(data) {
    var all = data.all;
    var reviewCount = all.filter(isReviewNeeded).length;
    var kinds = ['沟通偏好', '工作背景', '项目约定', '工作经验', '工作习惯'];
    var isLib = uiState.view === 'library';

    return (
      '<div class="gm2-unified-bar">' +
        '<nav class="gm2-subview-pills" role="tablist" aria-label="记忆管理视图">' +
          [
            ['library', '记忆库'],
            ['profile', '画像与反思'],
            ['usage', '使用记录'],
            ['permissions', '共享与授权']
          ].map(function (tab) {
            var active = uiState.view === tab[0];
            return '<button type="button" role="tab" aria-selected="' + String(active) + '" class="km-filter-pill' + (active ? ' is-active' : '') + '" data-gm2-action="switch-view" data-view="' + tab[0] + '">' + tab[1] + '</button>';
          }).join('') +
        '</nav>' +
        (isLib
          ? ('<span class="gm2-bar-sep" aria-hidden="true"></span>' +
             '<div class="gm2-inline-status-filters" role="group" aria-label="核对状态筛选">' +
               '<button type="button" class="gm2-inline-stat-btn' + (uiState.statusFilter === 'all' ? ' is-active' : '') + '" data-gm2-action="status-filter" data-filter="all" aria-pressed="' + (uiState.statusFilter === 'all') + '">全部 <span class="gm2-filter-count">' + all.length + '</span></button>' +
               '<button type="button" class="gm2-inline-stat-btn' + (uiState.statusFilter === 'review' ? ' is-active' : '') + '" data-gm2-action="status-filter" data-filter="review" aria-pressed="' + (uiState.statusFilter === 'review') + '">待核对 <span class="gm2-filter-count">' + reviewCount + '</span></button>' +
             '</div>')
          : '') +
        '<div class="gm2-bar-right">' +
          (isLib
            ? ('<label class="km-search-capsule gm2-search-capsule">' +
                 I('search-outline', 14) +
                 '<input type="search" placeholder="搜索记忆或来源…" aria-label="搜索记忆或来源" value="' + E(uiState.search) + '" data-gm2-search>' +
               '</label>' +
               '<select class="gm2-capsule-select" aria-label="记忆类型" data-gm2-kind>' +
                 '<option value="">全部类型</option>' +
                 kinds.map(function (k) { return '<option value="' + E(k) + '"' + (uiState.kindFilter === k ? ' selected' : '') + '>' + E(k) + '</option>'; }).join('') +
               '</select>')
            : '') +
          '<select class="gm2-capsule-select" aria-label="记忆可见范围" data-gm2-scope>' +
            '<option value="personal"' + (uiState.scope === 'personal' ? ' selected' : '') + '>个人 · 仅自己可见</option>' +
            '<option value="department"' + (uiState.scope === 'department' ? ' selected' : '') + '>部门 · 人事行政部可见</option>' +
            '<option value="enterprise"' + (uiState.scope === 'enterprise' ? ' selected' : '') + '>企业 · 全员受控引用</option>' +
          '</select>' +
        '</div>' +
      '</div>'
    );
  }

  function renderPage(initialView) {
    if (initialView) uiState.view = initialView;
    if (!renderPage._hydratedQuery) {
      var rawSearch = typeof renderPage._customSearch === 'string' ? renderPage._customSearch : location.search;
      renderPage._customSearch = null;
      var params = new URLSearchParams(rawSearch);
      var queryView = params.get('view');
      if (['library', 'profile', 'usage', 'permissions'].indexOf(queryView) >= 0) {
        uiState.view = queryView;
      }
      var queryFilter = params.get('filter');
      if (queryFilter === 'review' || queryFilter === 'all') {
        uiState.statusFilter = queryFilter;
      }
      var queryScope = params.get('scope');
      if (['personal', 'department', 'enterprise'].indexOf(queryScope) >= 0) {
        uiState.scope = queryScope;
      }
      var queryId = params.get('id');
      if (queryId) {
        var found = findItemById(queryId);
        if (found) {
          uiState.scope = found.scope || 'personal';
          uiState.selectedId = found.id;
          uiState.detailOpen = true;
        }
      }
      renderPage._hydratedQuery = true;
    }

    var data = filteredMemories();
    var personalAll = uiState.scope === 'personal' ? data.all : buildScopeMemories('personal');

    return (
      '<main class="gm2-page km-bento-page" id="gm2-page" data-gm2-root>' +
        renderKmHubBar(personalAll) +
        renderUnifiedToolbar(data) +
        (uiState.view === 'library'
          ? renderLibraryView(data)
          : uiState.view === 'profile'
            ? renderProfileView(personalAll)
            : uiState.view === 'usage'
              ? renderUsageView()
              : renderPermissionsView(personalAll)) +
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

  function findItemById(id) {
    var scopes = ['personal', 'department', 'enterprise'];
    for (var i = 0; i < scopes.length; i++) {
      var hit = buildScopeMemories(scopes[i]).filter(function (m) { return m.id === id; })[0];
      if (hit) return hit;
    }
    return null;
  }

  function updateItem(id, patch) {
    store.overrides[id] = Object.assign({}, store.overrides[id] || {}, patch);
    saveStore();
  }

  /* ---- Dialogs & Row Menus ---- */
  var rowPopup = null;
  var rowTrigger = null;

  function closeRowPopup() {
    if (rowPopup) rowPopup.remove();
    rowPopup = null;
    if (rowTrigger) rowTrigger.setAttribute('aria-expanded', 'false');
    rowTrigger = null;
  }

  function openRowMenu(trigger, item) {
    var same = rowTrigger === trigger;
    closeRowPopup();
    if (same || !item) return;
    rowTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    var paused = item.status === 'paused';
    var menu = document.createElement('div');
    menu.className = 'popup-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML =
      '<button type="button" role="menuitem" class="menu-item" data-gm2-action="edit-item" data-id="' + E(item.id) + '">' + I('edit-outline', 15) + '<span>编辑内容与范围</span></button>' +
      '<button type="button" role="menuitem" class="menu-item" data-gm2-action="manage-agents" data-id="' + E(item.id) + '">' + I('agent-preset-outline', 15) + '<span>管理调用许可</span></button>' +
      '<button type="button" role="menuitem" class="menu-item" data-gm2-action="share-item" data-id="' + E(item.id) + '">' + I('share-outline', 15) + '<span>授权分享至部门/企业…</span></button>' +
      '<button type="button" role="menuitem" class="menu-item" data-gm2-action="toggle-pause" data-id="' + E(item.id) + '">' + I(paused ? 'play-outline' : 'pause-outline', 15) + '<span>' + (paused ? '恢复使用' : '暂停使用') + '</span></button>' +
      '<div class="menu-separator"></div>' +
      '<button type="button" role="menuitem" class="menu-item gm2-danger-action" data-gm2-action="forget-item" data-id="' + E(item.id) + '">' + I('archive-off-outline', 15) + '<span>遗忘这条记忆…</span></button>';
    document.body.appendChild(menu);
    rowPopup = menu;
    var rect = trigger.getBoundingClientRect();
    var box = menu.getBoundingClientRect();
    menu.style.left = Math.max(10, Math.min(rect.right - box.width, window.innerWidth - box.width - 10)) + 'px';
    menu.style.top = (window.innerHeight - rect.bottom >= box.height + 12 ? rect.bottom + 6 : Math.max(10, rect.top - box.height - 6)) + 'px';
  }

  function openAddDialog() {
    UI.open(
      '记一条长期记忆',
      '<form id="gm2-add-form" data-gm2-form="add">' +
        '<label class="wb-form-label">记忆标题<input class="field" name="title" placeholder="例如：对外方案统一附数据口径说明" required maxlength="80"></label>' +
        '<label class="wb-form-label">详细说明与适用规则<textarea class="field" name="content" rows="3" placeholder="说明希望记住的偏好、背景或项目约定" required maxlength="320"></textarea></label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">' +
          '<label class="wb-form-label" style="margin-top:0">类型<select class="field" name="kind"><option>沟通偏好</option><option>工作背景</option><option>项目约定</option><option>工作经验</option></select></label>' +
          '<label class="wb-form-label" style="margin-top:0">可见范围<select class="field" name="scope"><option value="personal">个人（仅自己可见）</option><option value="department">人事行政部</option><option value="enterprise">企业共享</option></select></label>' +
        '</div>' +
        '<label class="wb-form-label">适用项目或场景<input class="field" name="project" value="跨工作区" maxlength="40"></label>' +
        '<p class="wb-dialog-note">手动保存的记忆默认允许 Super Bear 与文档助手在本人发起的任务中按需调用，可在详情中随时调整</p>' +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-add-form">保存记忆</button>'
    );
  }

  function openEditDialog(item) {
    if (!item) return;
    UI.open(
      '编辑记忆',
      '<form id="gm2-edit-form" data-gm2-form="edit">' +
        '<input type="hidden" name="id" value="' + E(item.id) + '">' +
        '<label class="wb-form-label">标题<input class="field" name="title" value="' + E(item.title) + '" required maxlength="80"></label>' +
        '<label class="wb-form-label">摘要内容<textarea class="field" name="content" rows="3" required maxlength="320">' + E(item.content) + '</textarea></label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">' +
          '<label class="wb-form-label" style="margin-top:0">类型<select class="field" name="kind">' +
            ['沟通偏好', '工作背景', '项目约定', '工作经验', '工作习惯'].map(function (k) {
              return '<option' + (item.kind === k ? ' selected' : '') + '>' + k + '</option>';
            }).join('') +
          '</select></label>' +
          '<label class="wb-form-label" style="margin-top:0">适用项目范围<input class="field" name="project" value="' + E(item.project || '跨工作区') + '" maxlength="40"></label>' +
        '</div>' +
        '<p class="wb-dialog-note">修改内容会同步记录到「使用记录 · 修正」中</p>' +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-edit-form">保存修改</button>'
    );
  }

  function openManageAgentsDialog(item) {
    if (!item) return;
    var current = item.allowedAgents || ['Super Bear'];
    UI.open(
      '管理数字同事调用许可',
      '<p class="wb-dialog-lead">选择允许在<strong>本人发起的任务</strong>中调用「' + E(item.title) + '」的数字同事。开启调用许可不会将该记忆公开给其他成员。</p>' +
      '<form id="gm2-agents-form" data-gm2-form="agents">' +
        '<input type="hidden" name="id" value="' + E(item.id) + '">' +
        ALL_AGENTS.map(function (ag) {
          var checked = current.indexOf(ag) >= 0;
          return '<label class="wb-check-label"><input type="checkbox" name="agents" value="' + E(ag) + '"' + (checked ? ' checked' : '') + '> <span>' + E(ag) + '</span></label>';
        }).join('') +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-agents-form">保存许可</button>'
    );
  }

  function openShareDialog(item) {
    var candidates = buildScopeMemories('personal').filter(function (m) { return m.status === 'confirmed'; });
    var chosen = item || candidates[0];
    if (!chosen) {
      D.toast('暂无已确认的个人记忆可供分享');
      return;
    }
    UI.open(
      '授权分享记忆',
      '<form id="gm2-share-form" data-gm2-form="share">' +
        (item
          ? ('<input type="hidden" name="memoryId" value="' + E(item.id) + '"><div class="wb-share-preview"><span>' + E(item.kind) + '</span><h3>' + E(item.title) + '</h3><p>' + E(item.content) + '</p></div>')
          : ('<label class="wb-form-label">选择已确认的个人记忆<select class="field" name="memoryId">' +
              candidates.slice(0, 12).map(function (c) { return '<option value="' + E(c.id) + '">' + E(c.title) + '</option>'; }).join('') +
            '</select></label>')) +
        '<label class="wb-form-label">授权共享范围<select class="field" name="targetScope"><option value="department">人事行政部（部门成员可见）</option><option value="enterprise">企业共享（全员受控引用）</option></select></label>' +
        '<label class="wb-check-label"><input type="checkbox" name="confirm" required> <span>我确认已去除敏感个人信息，允许所选范围在协作中引用</span></label>' +
        '<p class="wb-dialog-note">授权后可随时在「共享与授权」中撤回；撤回会立即阻止后续使用，历史记录仍真实保留</p>' +
      '</form>',
      UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-share-form">确认授权</button>'
    );
  }

  function openForgetDialog(item) {
    if (!item) return;
    var wikiRef = getWikiRefForMemory(item);
    var evolutionImpactMap = {
      'gm-3': { agent: '招聘助理', proposal: 'v1.2 → v1.3 进化提案（简历未写明经历统一标待核实）', trait: '结果核对与边界 · 保留结果出处' },
      'gm-8': { agent: '招聘助理', proposal: 'v1.2 → v1.3 进化提案（候选人近三年完整项目闭环加权）', trait: '工作背景与重点 · 招聘初筛重点' },
      'gm-2': { agent: '会议秘书', proposal: 'v1.1 → v1.2 进化提案（纪要行动项缺失负责人自动挂起追问）', trait: '工作背景与重点 · 会议行动项规范' },
      'gm-7': { agent: '商城售后助手', proposal: 'v1.1 → v1.2 进化提案（公开参数直引 + 内部底线敏感字段脱敏）', trait: '结果核对与边界 · 两段式权限边界' }
    };
    var impact = evolutionImpactMap[item.id] || {
      agent: (item.allowedAgents && item.allowedAgents[0]) || '数字同事',
      proposal: '近期进化日报中的规则微调提案（引用此记忆作为习惯依据）',
      trait: '个人协作画像 · ' + (item.kind || '沟通偏好')
    };
    UI.open(
      '遗忘这条记忆（含影响预览）',
      '<p class="wb-dialog-lead">确定要遗忘「' + E(item.title) + '」吗？</p>' +
      '<div class="km-impact-box">' +
        '<strong>遗忘影响评估（Impact Preview）</strong>' +
        '<ul class="km-impact-list">' +
          '<li><strong>受影响的数字同事进化提案：</strong>' + E(impact.agent) + ' · ' + E(impact.proposal) + '（<a href="agents.html?tab=report" style="color:#b45309;text-decoration:underline">查看进化日报 ↗</a>）</li>' +
          '<li><strong>受影响的协作画像维度：</strong>' + E(impact.trait) + '（将从画像依据链中移除）</li>' +
          (wikiRef ? '<li><strong>关联资料库关联解除：</strong>不再通过此记忆自动指向《' + E(wikiRef.docTitle) + '》，但不会删除企业资料库中的原始文档</li>' : '<li><strong>历史成果保留：</strong>不会删除知识中心原始文档或已归档的历史业务交付物</li>') +
        '</ul>' +
      '</div>' +
      '<div class="wb-review-box" style="margin-top:10px"><ul>' +
        '<li>立即停止所有数字同事（' + E((item.allowedAgents || ['Super Bear']).join('、')) + '）在后续任务中召回该记忆</li>' +
        '<li>本次遗忘操作会记入「使用记录 · 修正」审计日志</li>' +
      '</ul></div>',
      UI.button('取消', 'close-dialog') + '<button type="button" class="btn gm2-danger-action" data-gm2-action="confirm-forget" data-id="' + E(item.id) + '">确认遗忘并解除引用</button>'
    );
  }

  function openSourceModal(item) {
    if (!item) return;
    var wikiRef = getWikiRefForMemory(item);
    var doc = item.doc && WB && WB.documents && WB.documents[item.doc] ? WB.documents[item.doc] : null;
    if (doc && wikiRef) {
      var jumpHref = 'knowledge.html?library=' + encodeURIComponent(wikiRef.library) + '&doc=' + encodeURIComponent(wikiRef.docTitle);
      UI.open(
        '关联引用原文 · ' + wikiRef.docTitle,
        '<div class="wb-source-meta">' +
          UI.tag('企业资料库文档') +
          '<span>' + E(doc.date) + '</span>' +
          '<span>' + I('shield-outline', 13) + E(wikiRef.library + ' · ' + wikiRef.permLabel) + '</span>' +
        '</div>' +
        '<article class="wb-document">' + doc.paragraphs.map(function (p) { return '<p>' + E(p) + '</p>'; }).join('') + '</article>' +
        '<p class="wb-note">关联引用机制：数字同事先命中长期记忆「' + E(item.title) + '」，再调取企业资料库中的上述受控条款。</p>',
        UI.button('关闭', 'close-dialog') + '<a class="btn wb-primary" href="' + E(jumpHref) + '">在企业资料库中打开完整文档 ↗</a>'
      );
      return;
    }
    UI.open(
      '原始依据 · ' + item.source,
      '<div class="wb-source-meta">' +
        UI.tag(item.source.indexOf('原始记录') >= 0 ? '原始记录归档出处' : '会话出处') +
        '<span>' + E(item.sourceTime || item.dateLabel) + '</span>' +
        '<span>' + I('shield-outline', 13) + '仅自己可见</span>' +
      '</div>' +
      '<article class="wb-document"><p>“' + E(item.quote || item.content) + '”</p></article>' +
      '<p class="wb-note">长期记忆仅保存背景摘要与出处索引，原始记录保存在 原始记录归档或对应工作区会话中</p>',
      UI.button('关闭', 'close-dialog') + (item.source.indexOf('原始记录') >= 0 ? '<a class="btn wb-primary" href="connectors.html">前往 原始记录归档查看原件 ↗</a>' : '')
    );
  }

  var boundGlobalEvents = false;

  function bindEvents() {
    if (boundGlobalEvents) return;
    boundGlobalEvents = true;

    document.addEventListener('click', function (event) {
      if (rowPopup && !rowPopup.contains(event.target) && (!rowTrigger || !rowTrigger.contains(event.target))) {
        closeRowPopup();
      }
      var el = event.target.closest('[data-gm2-action]');
      if (!el) return;
      var action = el.dataset.gm2Action;

      // Prevent outer row selection when clicking nested buttons
      if (action !== 'select-row') event.stopPropagation();
      event.preventDefault();

      var id = el.dataset.id;
      var item = id ? findItemById(id) : null;

      if (action === 'switch-view') {
        uiState.view = el.dataset.view || 'library';
        rerender();
      } else if (action === 'status-filter') {
        uiState.statusFilter = el.dataset.filter || 'all';
        uiState.page = 1;
        rerender();
      } else if (action === 'reset-filters') {
        uiState.search = '';
        uiState.kindFilter = '';
        uiState.statusFilter = 'all';
        uiState.page = 1;
        rerender('[data-gm2-search]');
      } else if (action === 'goto-page') {
        uiState.page = Math.max(1, Number(el.dataset.page) || 1);
        rerender();
      } else if (action === 'select-row') {
        uiState.selectedId = id;
        uiState.detailOpen = true;
        rerender();
        if (window.innerWidth <= 960) {
          var detail = document.querySelector('.gm2-detail-panel');
          if (detail) detail.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } else if (action === 'close-detail') {
        uiState.detailOpen = false;
        rerender();
      } else if (action === 'open-source') {
        openSourceModal(item);
      } else if (action === 'open-add') {
        openAddDialog();
      } else if (action === 'edit-item') {
        closeRowPopup();
        openEditDialog(item);
      } else if (action === 'confirm-item' && item) {
        updateItem(item.id, {
          status: 'confirmed',
          docChanged: false,
          content: item.status === 'pending' ? item.quote.replace(/[。.]$/, '') : item.content,
          scopeNote: '已确认启用 · 仅用于本人发起的任务'
        });
        appendLog('修正', item.id, item.title, '已核对并确认启用该记忆，允许授权数字同事后续调用');
        D.toast('记忆已确认启用');
        rerender();
      } else if (action === 'resolve-conflict' && item) {
        var mode = el.dataset.mode;
        if (mode === 'defer') {
          D.toast('已暂缓处理，核对前该记忆不会自动调用');
          return;
        }
        var nextContent = mode === 'split'
          ? '内部例会周报控制在 3 条核心进展与风险；月度经营复盘附完整指标表与项目明细'
          : '周报统一采用简版，控制在 3 条核心进展与风险，不贴原始长表';
        updateItem(item.id, {
          status: 'confirmed',
          content: nextContent,
          project: mode === 'split' ? '分场景（内部周会 / 经营复盘）' : '跨工作区',
          scopeNote: mode === 'split' ? '按会议类型自动匹配对应规则' : '仅用于本人发起的任务'
        });
        appendLog('修正', item.id, item.title, mode === 'split' ? '合并冲突表述为分场景规则并启用' : '统一采用最新简版表述并启用');
        D.toast('已更新适用规则并恢复调用');
        rerender();
      } else if (action === 'manage-agents') {
        closeRowPopup();
        openManageAgentsDialog(item);
      } else if (action === 'toggle-pause' && item) {
        closeRowPopup();
        var nextStatus = item.status === 'paused' ? 'confirmed' : 'paused';
        updateItem(item.id, { status: nextStatus });
        appendLog('修正', item.id, item.title, nextStatus === 'paused' ? '暂停该记忆的自动调用' : '恢复该记忆的自动调用');
        D.toast(nextStatus === 'paused' ? '已暂停使用该记忆' : '已恢复使用该记忆');
        rerender();
      } else if (action === 'row-more' || action === 'detail-more') {
        openRowMenu(el, item);
      } else if (action === 'share-item' || action === 'open-share-picker') {
        closeRowPopup();
        openShareDialog(item);
      } else if (action === 'forget-item') {
        closeRowPopup();
        openForgetDialog(item);
      } else if (action === 'confirm-forget' && item) {
        if (store.forgotten.indexOf(item.id) < 0) store.forgotten.push(item.id);
        appendLog('修正', item.id, item.title, '已遗忘该记忆并停止后续召回，关联画像已同步更新');
        UI.close();
        D.toast('已遗忘该记忆，后续不再召回');
        rerender();
      } else if (action === 'view-item-usage' && item) {
        uiState.view = 'usage';
        uiState.usageFilter = '全部';
        uiState.usageMemoryFilter = item.id;
        rerender();
      } else if (action === 'usage-filter') {
        uiState.usageFilter = el.dataset.filter || '全部';
        rerender();
      } else if (action === 'clear-usage-mem') {
        uiState.usageMemoryFilter = '';
        rerender();
      } else if (action === 'jump-memory') {
        uiState.scope = 'personal';
        uiState.view = 'library';
        uiState.statusFilter = 'all';
        uiState.search = '';
        uiState.kindFilter = '';
        uiState.page = 1;
        uiState.selectedId = id;
        uiState.detailOpen = true;
        rerender();
      } else if (action === 'toggle-profile') {
        var trait = SEED_PROFILE.filter(function (p) { return p.id === id; })[0];
        if (!trait) return;
        var curActive = (store.profileOverrides[id] ? store.profileOverrides[id].active : trait.active) !== false;
        store.profileOverrides[id] = Object.assign({}, store.profileOverrides[id] || {}, { active: !curActive });
        appendLog('修正', '', trait.title, !curActive ? '重新启用该条协作画像' : '停用该条协作画像');
        D.toast(!curActive ? '画像条目已启用' : '画像条目已停用');
        rerender();
      } else if (action === 'edit-profile') {
        var tItem = SEED_PROFILE.filter(function (p) { return p.id === id; })[0];
        if (!tItem) return;
        var merged = Object.assign({}, tItem, store.profileOverrides[id] || {});
        UI.open(
          '纠正画像描述',
          '<form id="gm2-profile-form" data-gm2-form="profile">' +
            '<input type="hidden" name="id" value="' + E(merged.id) + '">' +
            '<label class="wb-form-label">画像归纳<input class="field" name="title" value="' + E(merged.title) + '" required maxlength="90"></label>' +
            '<label class="wb-form-label">补充说明<textarea class="field" name="detail" rows="3" required maxlength="240">' + E(merged.detail) + '</textarea></label>' +
          '</form>',
          UI.button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="gm2-profile-form">保存纠正</button>'
        );
      } else if (action === 'toggle-global-agent') {
        var ag = el.dataset.agent;
        var nextAllow = store.agentGlobalAllow[ag] === false;
        store.agentGlobalAllow[ag] = nextAllow;
        appendLog('授权', '', ag + ' 调用许可', nextAllow ? ('允许「' + ag + '」在本人发起的任务中调用已授权私有记忆') : ('暂停「' + ag + '」调用私有记忆'));
        D.toast(nextAllow ? ('已开启 ' + ag + ' 调用许可') : ('已暂停 ' + ag + ' 调用许可'));
        rerender();
      } else if (action === 'revoke-share' || action === 'restore-share') {
        var rec = (store.sharedRecords || []).filter(function (r) { return r.id === id; })[0];
        if (!rec) return;
        rec.revoked = action === 'revoke-share';
        appendLog('授权', rec.memoryId, rec.title, rec.revoked ? ('已撤回向「' + rec.targetLabel + '」的共享授权，停止后续调用') : ('重新开启向「' + rec.targetLabel + '」的共享授权'));
        D.toast(rec.revoked ? '已撤回共享，历史使用记录继续保留' : '已重新开启共享授权');
        rerender();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && rowPopup) closeRowPopup();
      if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.matches('.gm2-row[data-gm2-action="select-row"]')) {
        event.preventDefault();
        uiState.selectedId = event.target.dataset.id;
        uiState.detailOpen = true;
        rerender('.gm2-row[data-id="' + CSS.escape(uiState.selectedId) + '"]');
      }
    });

    document.addEventListener('input', function (event) {
      if (event.target && event.target.hasAttribute('data-gm2-search')) {
        uiState.search = event.target.value;
        uiState.page = 1;
        var pos = event.target.selectionStart;
        rerender('[data-gm2-search]');
        var nextInput = document.querySelector('[data-gm2-search]');
        if (nextInput && typeof pos === 'number') nextInput.setSelectionRange(pos, pos);
      }
    });

    document.addEventListener('change', function (event) {
      var t = event.target;
      if (!t) return;
      if (t.hasAttribute('data-gm2-scope')) {
        uiState.scope = t.value;
        uiState.page = 1;
        uiState.selectedId = '';
        rerender('[data-gm2-scope]');
      } else if (t.hasAttribute('data-gm2-kind')) {
        uiState.kindFilter = t.value;
        uiState.page = 1;
        rerender('[data-gm2-kind]');
      } else if (t.hasAttribute('data-gm2-sort')) {
        uiState.sort = t.value;
        uiState.page = 1;
        rerender('[data-gm2-sort]');
      }
    });

    document.addEventListener('submit', function (event) {
      var form = event.target;
      if (!form || !form.dataset || !form.dataset.gm2Form) return;
      event.preventDefault();
      var kind = form.dataset.gm2Form;
      var fd = new FormData(form);

      if (kind === 'add') {
        var title = String(fd.get('title') || '').trim();
        var content = String(fd.get('content') || '').trim();
        var memScope = String(fd.get('scope') || 'personal');
        var memKind = String(fd.get('kind') || '沟通偏好');
        var project = String(fd.get('project') || '跨工作区').trim() || '跨工作区';
        if (!title || !content) return;
        var newId = 'gm-local-' + Date.now();
        store.added.unshift({
          id: newId,
          scope: memScope,
          kind: memKind,
          status: 'confirmed',
          title: title,
          content: content,
          quote: content,
          source: '手动记录',
          sourceTime: '刚刚',
          dateLabel: '刚刚',
          hits: 0,
          project: project,
          scopeNote: memScope === 'personal' ? '仅用于本人发起的任务' : (memScope === 'department' ? '人事行政部可见' : '企业授权共享'),
          allowedAgents: ['Super Bear', '文档助手'],
          lastUsed: null
        });
        appendLog('新增', newId, title, '手动添加至「' + (memScope === 'personal' ? '个人' : memScope === 'department' ? '部门' : '企业') + '」范围，适用场景：' + project);
        uiState.scope = memScope;
        uiState.view = 'library';
        uiState.page = 1;
        uiState.selectedId = newId;
        uiState.detailOpen = true;
        UI.close();
        D.toast('已保存新记忆');
        rerender();
      } else if (kind === 'edit') {
        var editId = String(fd.get('id') || '');
        var editTitle = String(fd.get('title') || '').trim();
        var editContent = String(fd.get('content') || '').trim();
        var editKind = String(fd.get('kind') || '沟通偏好');
        var editProject = String(fd.get('project') || '跨工作区').trim() || '跨工作区';
        if (!editId || !editTitle || !editContent) return;
        updateItem(editId, {
          title: editTitle,
          content: editContent,
          kind: editKind,
          project: editProject,
          status: 'confirmed',
          docChanged: false
        });
        appendLog('修正', editId, editTitle, '更新了记忆摘要与适用范围（' + editProject + '）');
        UI.close();
        D.toast('记忆修改已保存');
        rerender();
      } else if (kind === 'agents') {
        var agId = String(fd.get('id') || '');
        var target = findItemById(agId);
        var chosen = fd.getAll('agents').map(String);
        if (!chosen.length) chosen = ['Super Bear'];
        updateItem(agId, { allowedAgents: chosen });
        appendLog('授权', agId, target ? target.title : '记忆条目', '更新允许调用的数字同事：' + chosen.join('、'));
        UI.close();
        D.toast('调用许可已更新');
        rerender();
      } else if (kind === 'share') {
        var shareMemId = String(fd.get('memoryId') || '');
        var targetScope = String(fd.get('targetScope') || 'department');
        var srcItem = findItemById(shareMemId);
        if (!srcItem) return;
        var targetLabel = targetScope === 'department' ? '人事行政部' : '企业共享';
        store.sharedRecords.unshift({
          id: 'share-' + Date.now(),
          memoryId: srcItem.id,
          title: srcItem.title,
          kind: srcItem.kind,
          targetScope: targetScope,
          targetLabel: targetLabel,
          sharedAt: '刚刚',
          revoked: false
        });
        appendLog('授权', srcItem.id, srcItem.title, '明确授权分享至「' + targetLabel + '」，原个人记忆仍保留');
        UI.close();
        D.toast('已授权分享至' + targetLabel);
        rerender();
      } else if (kind === 'profile') {
        var profId = String(fd.get('id') || '');
        var profTitle = String(fd.get('title') || '').trim();
        var profDetail = String(fd.get('detail') || '').trim();
        if (!profId || !profTitle) return;
        store.profileOverrides[profId] = Object.assign({}, store.profileOverrides[profId] || {}, {
          title: profTitle,
          detail: profDetail,
          active: true
        });
        appendLog('修正', '', profTitle, '手动纠正了协作画像归纳');
        UI.close();
        D.toast('画像已更新');
        rerender();
      }
    });
  }

  bindEvents();

  window.DSH_PAGES = Object.assign(window.DSH_PAGES || {}, {
    memory: { title: '长期记忆', render: function () { return renderPage('library'); } },
    'memory-bear': { title: '长期记忆', render: function () { return renderPage('library'); } },
    'memory-library': { title: '长期记忆 · 记忆库', render: function () { return renderPage('library'); } },
    'memory-profile': { title: '长期记忆 · 画像与反思', render: function () { return renderPage('profile'); } }
  });

  window.DSH_GLOBAL_MEMORY_V2 = {
    render: renderPage,
    rerender: rerender,
    applyQuery: function (searchStr) {
      renderPage._customSearch = searchStr || '';
      renderPage._hydratedQuery = false;
    }
  };
}());
