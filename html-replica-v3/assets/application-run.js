(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var preview = params.get('preview') === '1' || Boolean(params.get('draft'));
  var id = params.get('app') || params.get('draft') || 'recruitment-suite';
  var version = params.get('version') || '';
  var D = window.DSH || {};
  var E = D.esc || function (value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var I = D.icon || function () { return ''; };
  var presets = {
    'customer-profile': { name: '客户画像助手', description: '快速查询客户档案、偏好和近期互动，帮助团队做出更准确的跟进判断。', type: 'customer-profile', version: 'v1.4.0', creator: '张帆', department: '市场部', scope: '市场与销售团队', icon: 'bear-outline', tone: 'blue' },
    'operations-report': { name: '运营报告助手', description: '汇总关键运营数据，查看趋势并生成可分享的周报和月报。', type: 'operations-report', version: 'v1.3.2', creator: '李婷', department: '运营部', scope: '运营团队', icon: 'gauge-outline', tone: 'blue' },
    'sales-lead-analysis': { name: '销售线索分析', description: '统一查看线索质量、跟进阶段和转化趋势，安排下一步行动。', type: 'sales-lead-analysis', version: 'v1.2.1', creator: '王磊', department: '销售部', scope: '销售团队', icon: 'target-outline', tone: 'purple' },
    'contract-review': { name: '合同审阅助手', description: '上传合同并查看风险条款、缺失信息与审阅建议。', type: 'contract-review', version: 'v1.1.0', creator: '陈敏', department: '法务部', scope: '全公司', icon: 'deliver-doc', tone: 'orange' },
    'meeting-notes': { name: '会议纪要整理', description: '将会议内容整理为结构化纪要，跟踪决定、负责人和截止时间。', type: 'meeting-notes', version: 'v1.1.6', creator: '刘洋', department: '综合管理部', scope: '全公司', icon: 'calendar-outline', tone: 'blue' },
    'knowledge-qa': { name: '知识问答助手', description: '从企业知识集合中查找制度和资料，并保留可核验的引用来源。', type: 'knowledge-qa', version: 'v0.9.0', creator: '张帆', department: '知识管理部', scope: '知识管理团队', icon: 'browse-outline', tone: 'purple', status: 'draft' },
    'hr-onboarding': { name: '员工入职向导', description: '统一办理新员工入职事项，跟踪资料、工具与培训的完成进度。', type: 'hr-onboarding', version: 'v1.0.3', creator: '赵晴', department: '人力资源部', scope: '全公司', icon: 'user-outline', tone: 'green' },
    'data-dictionary': { name: '数据字典查询', description: '查询业务指标的定义、计算口径和数据来源。', type: 'data-dictionary', version: 'v0.4.0', creator: '周启', department: '数据平台部', scope: '数据团队', icon: 'database-outline', tone: 'slate', status: 'draft' }
  };
  (window.DSH_ENTERPRISE_CATALOG || []).forEach(function (record) {
    presets[record.id] = record;
    if (record.uiTemplate && !presets[record.uiTemplate]) {
      presets[record.uiTemplate] = record;
    }
  });
  var state = { selectedCustomer: 0, leadFilter: '全部', note: 0, contract: 0, query: '', knowledgeQuery: '', range: '本周' };
  var appError = '';

  function readJSON(key, fallback) { try { var raw = D.read ? D.read(key, 'null') : 'null'; var value = JSON.parse(raw); return Array.isArray(value) ? value : fallback; } catch (error) { return fallback; } }
  function findApp() {
    var lookupId = String(id || '').replace(/^personal-/, '');
    var base = presets[id] || presets[lookupId];
    if (!base && id === 'enterprise-weekly-review') {
      base = {
        id: 'enterprise-weekly-review',
        name: '跨项目周会复盘与风险看板',
        description: '按核心结果、延期风险与跨部门支援三栏汇总部门周度复盘事项与责任跟进。',
        uiTemplate: 'admin-meeting-suite',
        version: 'v1.2.0',
        creator: '张帆',
        department: '人事行政部',
        scope: '人事行政部全员',
        icon: 'layers-outline',
        tone: 'blue',
        modules: ['周度复盘总览', '行动项督办表', '跨部门支援单'],
        businessObjects: ['部门例会记录', '项目周度进展', '跨部门支援单'],
        workflow: '汇总部门例会记录 → 提炼结果与风险项 → 责任人跟进确认归档'
      };
    }
    var published = readJSON('dsh-replica-application-published', []).filter(function (item) { return item && String(item.id) === String(id); })[0];
    var draft = readJSON('dsh-replica-application-drafts', []).filter(function (item) { return item && String(item.id) === String(id); })[0];
    if (preview && published && !draft) {
      preview = false;
    }
    var record = preview ? (draft || published || base || null) : (published || draft || base || null);
    if (!record) {
      appError = '未找到对应的业务应用，请返回业务应用中心重新选择';
    }
    var resolved = Object.assign({
      description: '面向业务团队的结构化数据台账与流程协同应用。',
      creator: '张帆',
      department: '人事行政部',
      scope: '部门授权成员',
      icon: 'apps-add-outline',
      tone: 'blue'
    }, base || {}, record || {});
    resolved.id = resolved.id || id;
    resolved.name = String(resolved.name || '业务应用').replace(/能力包$/, '系统');
    resolved.version = resolved.version || version || 'v1.0.0';
    resolved.type = (record && (record.uiTemplate || record.type || record.appType || record.kind)) || (base && (base.uiTemplate || base.type)) || inferType([resolved.id, resolved.name, resolved.description].join(' '));
    if (String(id).indexOf('personal-') === 0 && id !== 'personal-weekly-review' && id !== 'personal-candidate-compare' && id !== 'personal-mall-promo-draft') {
      resolved.department = '个人空间';
      resolved.scope = '仅本人可见';
    }
    if (resolved.status === 'draft') preview = true;
    return resolved;
  }
  function inferType(text) {
    text = String(text || '').toLowerCase();
    if (/简历|招聘|候选人|recruitment|resume/.test(text)) return 'recruitment-suite';
    if (/入职|新人|onboarding/.test(text)) return 'onboarding-suite';
    if (/会议|例会|录音|督办|admin-meeting/.test(text)) return 'admin-meeting-suite';
    if (/商城|商品|售后|赔付|mall/.test(text)) return 'mall-service-suite';
    if (/知识|问答|制度|资料|knowledge/.test(text)) return 'knowledge-qa';
    return 'recruitment-suite';
  }
  var app = findApp();
  function enterpriseModule() { return (window.DSH_ENTERPRISE_APPS || {})[app.type]; }
  function enterpriseContext() { return { app: app, preview: preview, rerender: rerender }; }
  var dataKey = 'dsh-replica-business-' + (preview ? 'preview-' : '') + id + '-' + app.version;
  var saved = {};
  try { saved = JSON.parse(D.read(dataKey, '{}')) || {}; } catch (invalidData) { saved = {}; }
  var customers = [
    ['华东零售集团', 'CUS-10284', '高意向', '最近关注门店数字化和会员运营', '华东 · 零售', '3小时前', '林嘉'],
    ['星河科技', 'CUS-09821', '跟进中', '已下载产品方案手册，等待商务沟通', '华南 · 企业服务', '昨天', '周宇'],
    ['远山制造', 'CUS-08716', '培育中', '对多厂区协同方案有初步兴趣', '华北 · 制造', '3天前', '陈明'],
    ['蓝海医疗', 'CUS-07403', '已签约', '续约窗口将在 14 天后开启', '华东 · 医疗', '上周', '李悦']
  ];
  var leads = Array.isArray(saved.leads) ? saved.leads : [['华东零售集团', 'A', '方案沟通', '张帆', '今天'], ['星河科技', 'B', '需求确认', '王磊', '昨天'], ['远山制造', 'B', '首次联系', '赵晴', '3天前'], ['蓝海医疗', 'C', '待分配', '—', '上周'], ['新岸物流', 'A', '报价中', '王磊', '上周']];
  var notes = Array.isArray(saved.notes) ? saved.notes : [
    { name: '产品应用中心评审会', date: '今天 10:30', attendees: '8 位参与者', summary: '确定应用运行页一期模板与发布流程', tasks: [['完成应用运行页的交互验收', '张帆 · 周五', true], ['补充销售团队测试数据', '王磊 · 下周一', false], ['发布内部试用通知', '李婷 · 下周一', false]] },
    { name: '市场部周会', date: '昨天 16:00', attendees: '6 位参与者', summary: '确认 12 月内容投放和客户分群计划', tasks: [['确认内容投放排期', '李婷 · 周五', false], ['更新重点客户分群', '张帆 · 下周一', false]] },
    { name: '客户成功复盘', date: '11 月 21 日', attendees: '4 位参与者', summary: '跟进三家重点客户的续约风险', tasks: [['联系续约负责人', '王磊 · 周四', true]] }
  ];
  var contracts = Array.isArray(saved.contracts) ? saved.contracts : [
    { name: '华东零售服务合同.pdf', meta: '今天 · 2.4 MB', risks: 2, score: 82, sample: true },
    { name: '星河科技合作协议.docx', meta: '昨天 · 1.8 MB', risks: 0, score: 96, sample: true },
    { name: '供应商补充协议.doc', meta: '3天前 · 960 KB', risks: 4, score: 67, sample: true }
  ];
  var tasks = Array.isArray(saved.tasks) ? saved.tasks : [];
  var runs = Array.isArray(saved.runs) ? saved.runs : [];
  var onboarding = Array.isArray(saved.onboarding) ? saved.onboarding : [true, true, false, false];
  var periods = {
    '本周': { users: '12,480', conversion: '18.6%', reach: '86,240', pending: '24', growth: '+18.6%', title: '运营周报 · 第 47 周', labels: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'], bars: [48, 62, 58, 81, 73, 91, 100], channels: [82, 68, 54] },
    '本月': { users: '48,620', conversion: '21.4%', reach: '324,800', pending: '36', growth: '+12.2%', title: '运营月报 · 11 月', labels: ['第1周', '第2周', '第3周', '第4周'], bars: [58, 72, 86, 100], channels: [86, 72, 61] },
    '本季度': { users: '136,280', conversion: '23.1%', reach: '962,400', pending: '52', growth: '+24.8%', title: '运营季报 · 第 4 季度', labels: ['10月', '11月', '12月'], bars: [67, 82, 100], channels: [91, 76, 66] }
  };
  function saveData() {
    saved = { leads: leads, notes: notes, contracts: contracts, tasks: tasks, runs: runs, onboarding: onboarding };
    return D.save(dataKey, JSON.stringify(saved));
  }
  function notice(text) { if (D.toast) D.toast(text); }
  function icon(name, size) { return name === 'bear-outline' && D.fish ? D.fish(size || 28, 'assistant') : I(name, size || 20); }
  function metric(label, value, note, tone) { return '<div class="runtime-metric ' + (tone ? 'tone-' + tone : '') + '"><span>' + E(label) + '</span><strong>' + E(value) + '</strong><small>' + E(note || '') + '</small></div>'; }
  function openAppSpecModal() {
    var modules = app.modules && app.modules.length ? app.modules : ['业务总览看板', '数据核验台账', '审批与通知记录'];
    var objects = app.businessObjects && app.businessObjects.length ? app.businessObjects : ['业务主记录', '规则核对单', '处理归档记录'];
    var workflow = app.workflow || '业务数据接入 → 标准规则核验 → 负责人复核确认后归档';
    openModal(
      app.name + ' · 应用架构与权限说明',
      '<dl class="runtime-detail-fields">' +
        '<div><dt>所属部门</dt><dd>' + E(app.department || '人事行政部') + '</dd></div>' +
        '<div><dt>业务负责人</dt><dd>' + E(app.creator || '周宁') + '</dd></div>' +
        '<div><dt>访问与操作范围</dt><dd>' + E(app.scope || '部门授权成员') + '</dd></div>' +
        '<div><dt>当前版本</dt><dd>' + E(app.version || 'v1.0.0') + '</dd></div>' +
      '</dl>' +
      '<h3>包含功能模块</h3>' +
      '<div class="profile-tags" style="margin:8px 0 14px">' + modules.map(function (m) { return '<span>' + E(m) + '</span>'; }).join('') + '</div>' +
      '<h3>管理的业务对象</h3>' +
      '<p style="margin:0 0 14px;color:var(--secondary);font-size:13px">' + E(objects.join(' · ')) + '</p>' +
      '<h3>标准业务流转流程</h3>' +
      '<div class="risk-detail"><p style="margin:0;font-size:13px">' + E(workflow) + '</p></div>'
    );
  }

  function saveAppEditSnapshot() {
    if (!preview || !app || !app.id || !D.save) return;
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

  function topbar() {
    var enterprise = Boolean(enterpriseModule());
    var appPrompt = preview
      ? ('@应用工匠 继续完善业务应用「' + app.name + '」的页面模块与业务流转规则')
      : ('@应用工匠 参考「' + app.name + '」为我搭建一个同类业务应用，并先确认核心模块与数据口径');
    var builderUrl = 'index.html?summon=build-app&from=apps' +
      (preview && app && app.id ? '&draft=' + encodeURIComponent(app.id) : '') +
      '&prompt=' + encodeURIComponent(appPrompt);
    return '<header class="runtime-header"><div class="runtime-heading"><span class="runtime-app-icon tone-' + E(app.tone || 'blue') + '">' + icon(app.icon, 28) + '</span><div><div class="runtime-eyebrow"><span class="runtime-status' + (preview ? ' is-preview' : '') + '">' + (preview ? '草稿预览' : '已启用') + '</span><span>' + (enterprise ? E(app.department || '企业业务应用') : '应用编号 · ' + E(app.id)) + '</span></div><h1>' + E(app.name) + '</h1><p>' + E(app.description) + '</p></div></div><div class="runtime-header-actions"><a class="btn" href="application-center.html">' + I('arrow-left', 15) + ' 业务应用</a><a class="btn btn-subtle" href="' + builderUrl + '"' + (preview ? ' data-app-continue-builder="1"' : '') + '>' + I('apps-add-outline', 15) + ' ' + (preview ? '继续搭建' : '搭建同类应用') + '</a></div></header>' +
      '<div class="runtime-meta"><span>' + (preview ? '草稿版本' : '当前版本') + ' <b>' + E(app.version) + '</b></span><span>负责人 <b>' + E(app.creator || '张帆') + '</b></span><span>所属部门 <b>' + E(app.department || '—') + '</b></span><span>适用范围 <b>' + E(app.scope || '全公司') + '</b></span>' + (preview ? '<span class="runtime-snapshot">独立预览数据</span>' : '') + '</div>';
  }
  function empty(title, description) {
    return '<div class="empty-runtime"><span>' + I('search-outline', 25) + '</span><h3>' + E(title) + '</h3><p>' + E(description) + '</p></div>';
  }
  function customerPage() {
    var matches = customers.map(function (item, index) { return { item: item, index: index }; }).filter(function (entry) { return entry.item.join(' ').toLowerCase().indexOf(state.query.trim().toLowerCase()) >= 0; });
    var selected = matches.filter(function (entry) { return entry.index === state.selectedCustomer; })[0] || matches[0];
    if (selected) state.selectedCustomer = selected.index;
    var c = selected && selected.item;
    var list = matches.map(function (entry) {
      var item = entry.item;
      return '<button class="customer-row' + (entry.index === state.selectedCustomer ? ' selected' : '') + '" type="button" data-runtime-action="select-customer" data-index="' + entry.index + '"><span class="customer-avatar">' + E(item[0].slice(0, 1)) + '</span><span class="customer-row-name"><b>' + E(item[0]) + '</b><small>' + E(item[1]) + ' · ' + E(item[4]) + '</small></span><span class="customer-intent intent-' + (entry.index === 0 ? 'high' : entry.index === 1 ? 'mid' : 'low') + '">' + E(item[2]) + '</span>' + I('chevron-right-outline', 15) + '</button>';
    }).join('');
    var customerTasks = c ? tasks.filter(function (task) { return task.customer === c[0]; }) : [];
    var detail = c ? '<div class="profile-card"><div class="profile-card-heading"><span class="customer-avatar large">' + E(c[0].slice(0, 1)) + '</span><div><h3>' + E(c[0]) + '</h3><p>' + E(c[1]) + ' · ' + E(c[4]) + '</p></div><span class="customer-intent intent-high">' + E(c[2]) + '</span></div><div class="profile-tags"><span>' + E(c[2]) + '</span><span>数据协同</span></div><dl class="profile-fields"><div><dt>最近互动</dt><dd>' + E(c[5]) + '</dd></div><div><dt>联系人</dt><dd>' + E(c[6]) + ' · 业务负责人</dd></div><div><dt>生命周期</dt><dd>' + (c[2] === '已签约' ? '客户维护期' : '方案评估期') + '</dd></div><div><dt>待跟进任务</dt><dd>' + customerTasks.length + ' 项</dd></div></dl><div class="profile-insight"><span>' + I('sparkle', 15) + ' 画像洞察</span><p>' + E(c[3]) + '。可结合近期互动准备下一次沟通。</p></div><button class="btn btn-primary full" data-runtime-action="new-task">创建跟进任务</button></div><div class="runtime-panel timeline"><div class="panel-heading"><h3>互动与任务</h3><span>最近 30 天</span></div>' + customerTasks.map(function (task) { return '<div class="timeline-item"><i></i><div><b>' + E(task.title) + '</b><small>' + E(task.owner) + ' · 截止 ' + E(task.date) + ' · 待完成</small></div></div>'; }).join('') + '<div class="timeline-item"><i></i><div><b>查看客户资料</b><small>张帆 · 今天 09:42</small></div></div><div class="timeline-item"><i></i><div><b>更新客户标签</b><small>系统 · 3天前</small></div></div></div>' : '<div class="runtime-panel">' + empty('暂无客户画像', '搜索到客户后，在这里查看详情与跟进事项') + '</div>';
    return '<div class="runtime-layout customer-layout"><section class="runtime-main"><div class="runtime-toolbar"><div><h2>客户查询</h2><p>按名称、编号或联系人查找统一客户画像</p></div><label class="runtime-search">' + I('search-outline', 17) + '<input type="search" aria-label="搜索客户" data-runtime-input="customer-search" placeholder="搜索客户名称或客户编号" value="' + E(state.query) + '"></label></div><div class="customer-stats">' + metric('可识别客户', '2,486', '较上月 +8.4%', 'blue') + metric('高意向客户', '126', '需优先跟进', 'green') + metric('档案完整度', '92%', '业务台账已同步', 'purple') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>' + (state.query ? '搜索结果' : '最近跟进客户') + '</h3><span>共 ' + matches.length + ' 家客户</span></div><div class="customer-list">' + (list || empty('没有找到匹配的客户', '试试客户名称、CUS-10284 或联系人林嘉')) + '</div></div></section><aside class="runtime-side">' + detail + '</aside></div>';
  }
  function operationsPage() {
    var p = periods[state.range];
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>运营总览</h2><p>查看关键业务指标，沉淀为可分享的运营周报与复盘纪要</p></div><div class="toolbar-actions"><div class="segmented" role="group" aria-label="统计周期">' + Object.keys(periods).map(function (label) { return '<button class="' + (state.range === label ? 'active' : '') + '" aria-pressed="' + (state.range === label) + '" type="button" data-runtime-action="range" data-value="' + label + '">' + label + '</button>'; }).join('') + '</div><button class="btn btn-primary" data-runtime-action="export-report">' + I('download', 15) + ' 导出报告</button></div></div><div class="customer-stats">' + metric('活跃用户', p.users, '环比 ' + p.growth, 'blue') + metric('线索转化率', p.conversion, '目标完成 86%', 'green') + metric('内容触达', p.reach, state.range + '累计触达', 'purple') + metric('待处理事项', p.pending, '待团队跟进', 'orange') + '</div><div class="runtime-panel chart-panel"><div class="panel-heading"><div><h3>核心指标趋势</h3><span>' + state.range + ' · 业务活跃指数</span></div><span class="chart-legend"><i></i>活跃度</span></div><div class="bar-chart" role="img" aria-label="' + state.range + '活跃度趋势：' + p.bars.join('、') + '">' + p.bars.map(function (value, index) { return '<div class="bar-column"><span style="height:' + value + '%" title="' + p.labels[index] + ' · ' + value + '"></span><small>' + p.labels[index] + '</small></div>'; }).join('') + '</div></div><div class="runtime-grid-2"><div class="runtime-panel"><div class="panel-heading"><h3>渠道表现</h3><button class="text-button" data-runtime-action="channel-details">查看明细</button></div>' + ['内容营销', '销售转介绍', '活动获客'].map(function (label, index) { return '<div class="progress-row"><span>' + label + '</span><b>' + p.channels[index] + '%</b><i><em style="width:' + p.channels[index] + '%"></em></i></div>'; }).join('') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>本期报告</h3><span class="status-dot">已更新</span></div><div class="report-item"><span class="report-icon">报</span><div><b>' + p.title + '</b><small>李婷 · 今天 10:24</small></div><button class="text-button" data-runtime-action="report-detail">查看报告</button></div><p class="runtime-help">切换统计周期可同步查看对应阶段的渠道完成率与报告正文</p></div></div></section></div>';
  }
  function leadsPage() {
    var filtered = leads.map(function (row, index) { return { row: row, index: index }; }).filter(function (entry) { return state.leadFilter === '全部' || entry.row[1] === state.leadFilter; });
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>销售线索</h2><p>按优先级筛选线索，安排销售团队的下一步行动</p></div><div class="toolbar-actions"><select class="runtime-select" aria-label="线索优先级" data-runtime-select="lead-filter">' + ['全部', 'A', 'B', 'C'].map(function (value) { return '<option' + (value === state.leadFilter ? ' selected' : '') + '>' + value + '</option>'; }).join('') + '</select><button class="btn btn-primary" data-runtime-action="new-lead">' + I('plus-outline', 15) + ' 新建线索</button></div></div><div class="customer-stats">' + metric('有效线索', '328', '近 30 天', 'blue') + metric('A 级线索', '42', '占比 12.8%', 'orange') + metric('本周转化', '18', '较上周 +5', 'green') + '</div><div class="runtime-panel table-panel"><div class="panel-heading"><h3>线索列表</h3><span>共 ' + filtered.length + ' 条销售线索</span></div><div class="runtime-table-wrap"><table class="runtime-table"><thead><tr><th>客户</th><th>优先级</th><th>当前阶段</th><th>负责人</th><th>最近更新</th><th>操作</th></tr></thead><tbody>' + filtered.map(function (entry) { var row = entry.row; return '<tr><td><b>' + E(row[0]) + '</b><small>企业销售线索</small></td><td><span class="priority priority-' + row[1].toLowerCase() + '">' + row[1] + ' 级</span></td><td>' + E(row[2]) + '</td><td>' + E(row[3]) + '</td><td>' + E(row[4]) + '</td><td><button class="text-button" data-runtime-action="lead-detail" data-index="' + entry.index + '">查看</button></td></tr>'; }).join('') + '</tbody></table></div>' + (!filtered.length ? empty('没有符合条件的线索', '选择其他优先级，或新建一条线索') : '') + '</div></section></div>';
  }
  function contractPage() {
    var c = contracts[state.contract] || contracts[0];
    var reviewed = c && c.sample;
    var summary = reviewed ? '<div class="review-score"><strong>' + c.score + '</strong><span>/ 100<br>条款合规评分</span></div><div class="risk-line"><span class="risk-badge risk-mid">需复核</span><b>' + c.risks + '</b><span>处重点条款</span></div><p class="runtime-help">常规条款核对已完成，涉及付款与违约责任的条款请法务复核确认</p><button class="btn btn-primary full" data-runtime-action="contract-detail">查看完整审阅意见</button>' : '<div class="empty-runtime compact"><span>' + I('deliver-doc', 24) + '</span><h3>合同已登记</h3><p>点击下方按钮执行标准条款核查并生成风险清单</p></div><button class="btn btn-primary full" data-runtime-action="review-demo">执行条款核查</button>';
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>合同审阅台账</h2><p>管理待签合同与条款核查意见，追踪需要法务与业务确认的事项</p></div><button class="btn btn-primary" data-runtime-action="pick-contract">' + I('paperclip-outline', 15) + ' 上传合同</button><input id="contract-file" type="file" hidden accept=".pdf,.doc,.docx"></div><button class="contract-drop" data-runtime-action="pick-contract"><span class="contract-drop-icon">' + I('deliver-doc', 28) + '</span><h3>上传待审合同文本</h3><p>支持 PDF、DOC、DOCX，单份不超过 20 MB</p><span class="btn">选择文件</span></button><div class="runtime-grid-2 contract-results"><div class="runtime-panel"><div class="panel-heading"><h3>最近审阅</h3><span>' + contracts.length + ' 份合同</span></div>' + contracts.map(function (item, index) { return '<button class="document-row' + (index === state.contract ? ' selected' : '') + '" data-runtime-action="select-contract" data-index="' + index + '"><span class="document-icon' + (/\.pdf$/i.test(item.name) ? '' : ' doc') + '">' + (/\.pdf$/i.test(item.name) ? 'PDF' : 'DOC') + '</span><div><b>' + E(item.name) + '</b><small>' + E(item.meta) + '</small></div><span class="risk-badge ' + (item.sample ? item.risks ? 'risk-mid' : 'risk-low' : 'intent-low') + '">' + (item.sample ? item.risks ? item.risks + ' 项待复核' : '常规通过' : '待核查') + '</span></button>'; }).join('') + '</div><div class="runtime-panel review-summary"><div class="panel-heading"><h3>审阅摘要</h3><span class="status-dot">' + (reviewed ? '已完成初审' : '待核查') + '</span></div><p class="runtime-help">' + E(c.name) + '</p>' + summary + '</div></div></section></div>';
  }
  function notesPage() {
    var n = notes[state.note] || notes[0];
    return '<div class="runtime-layout notes-layout"><section class="runtime-main"><div class="runtime-toolbar"><div><h2>会议纪要</h2><p>整理会议结论，跟踪负责人和下一步行动</p></div><button class="btn btn-primary" data-runtime-action="new-note">' + I('plus-outline', 15) + ' 新建纪要</button></div><div class="runtime-panel notes-list">' + notes.map(function (item, index) { return '<button class="note-row' + (index === state.note ? ' selected' : '') + '" data-runtime-action="select-note" data-index="' + index + '"><span class="note-date">' + E(item.date.split(' ')[0]) + '</span><span><b>' + E(item.name) + '</b><small>' + E(item.attendees) + ' · ' + E(item.summary) + '</small></span>' + I('chevron-right-outline', 15) + '</button>'; }).join('') + '</div></section><aside class="runtime-side"><div class="runtime-panel note-detail"><div class="note-detail-head"><span class="note-date large">纪要</span><div><h3>' + E(n.name) + '</h3><p>' + E(n.date) + ' · ' + E(n.attendees) + '</p></div><button class="text-button" data-runtime-action="export-note">导出</button></div><div class="note-section"><h4>会议结论</h4><p>' + E(n.summary) + '</p></div><div class="note-section"><h4>待办事项 <span>' + n.tasks.filter(function (task) { return !task[2]; }).length + '</span></h4>' + (n.tasks.map(function (task, index) { return '<label class="check-row"><input type="checkbox" data-runtime-task="' + index + '"' + (task[2] ? ' checked' : '') + '> ' + E(task[0]) + '<small>' + E(task[1]) + '</small></label>'; }).join('') || '<p class="runtime-help">暂无待办事项</p>') + '</div></div></aside></div>';
  }
  var knowledgeEntries = [
    { match: /发布|版本|上线/, title: '业务应用上线与变更审批', text: '部门业务应用在正式启用前需明确维护负责人、适用部门与访问范围。涉及审批规则或补偿标准调整时，由部门负责人确认后发布新版本。', source: '《企业业务系统管理规范》第 4 节' },
    { match: /权限|授权|访问|范围/, title: '角色权限与资料保密管理', text: '员工仅可查阅本人岗位职责范围内的业务台账与制度文档；涉及成本底线、薪酬预算等内部保密规则，严禁向外部客户展示原文。', source: '《企业信息分级与授权制度》第 2 节' },
    { match: /找不到|没有|匹配|空结果/, title: '制度条款缺失时的升级流程', text: '若现行制度目录未覆盖特殊业务情形，请勿自行口头承诺，应通过部门主管发起一事一议审批，归档后再更新制度条款。', source: '《人事行政服务台工作细则》第 6 节' }
  ];
  function knowledgePage() {
    var q = state.knowledgeQuery;
    var entry = q && knowledgeEntries.filter(function (item) { return item.match.test(q); })[0];
    var answer = !q ? '<div class="runtime-panel">' + empty('查找企业制度与规范', '输入关键词或点击下方常见问题，查看现行条款与制度出处') + '</div>' : !entry ? '<div class="runtime-panel" role="status">' + empty('未找到匹配的制度条款', '请尝试更具体的业务关键词，或联系制度维护人补充登记') + '</div>' : '<div class="answer-card"><div class="answer-head"><span class="answer-avatar">' + icon('book-outline', 20) + '</span><div><b>制度条款核查结果</b><small>已核对现行有效版本</small></div></div><h3>' + E(q) + '</h3><p>' + E(entry.text) + '</p><div class="answer-sources"><span>条款依据</span><button data-runtime-action="knowledge-source" data-index="' + knowledgeEntries.indexOf(entry) + '">' + E(entry.source) + '</button></div></div>';
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>企业制度查询</h2><p>检索现行有效的公司管理规范，所有答复均附带正式制度章节出处</p></div></div><form class="knowledge-query" data-runtime-query>' + I('search-outline', 19) + '<input aria-label="制度查询问题" data-runtime-input="knowledge-query" placeholder="例如：业务系统上线需要哪些审批步骤？" value="' + E(state.query) + '"><button class="btn btn-primary" type="submit">查询</button></form>' + answer + '<div class="runtime-grid-2"><div class="runtime-panel"><div class="panel-heading"><h3>高频咨询问题</h3></div>' + ['业务应用上线需要哪些审批？', '哪些业务资料属于内部保密范围？', '遇到制度未覆盖的特殊情况如何处理？'].map(function (value) { return '<button class="suggested-question" data-runtime-action="suggest" data-value="' + value + '">' + value + '</button>'; }).join('') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>已收录制度目录</h3><span>2 册现行制度</span></div><div class="knowledge-source"><span class="source-dot blue"></span><div><b>企业业务系统管理规范</b><small>版本管理 · 变更留痕</small></div></div><div class="knowledge-source"><span class="source-dot purple"></span><div><b>企业信息分级与授权制度</b><small>岗位权限 · 保密边界</small></div></div></div></div></section></div>';
  }
  function onboardingPage() {
    var items = [['填写基本资料', '确认联系信息与紧急联系人', '赵晴 · 人力资源部'], ['领取办公设备', '电脑、门禁卡与办公用品', '行政服务'], ['开通企业账号', '邮箱、业务系统与部门权限', '办公支持组'], ['完成入职培训', '公司制度学习与保密规范培训', '直属负责人']];
    var count = onboarding.filter(Boolean).length;
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>我的入职计划</h2><p>按清单完成入职事项，查看对接人与所需资料</p></div></div><div class="customer-stats">' + metric('当前进度', Math.round(count / items.length * 100) + '%', '入职首周', 'blue') + metric('已完成', count + ' 项', '共 4 项入职事项', 'green') + metric('待办理', (items.length - count) + ' 项', '完成后勾选确认', 'orange') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>入职办理清单</h3><span>张帆 · 市场部</span></div>' + items.map(function (item, index) { return '<label class="onboarding-row"><input type="checkbox" data-onboarding="' + index + '"' + (onboarding[index] ? ' checked' : '') + '><span><b>' + item[0] + '</b><small>' + item[1] + '</small></span><span>' + item[2] + '</span></label>'; }).join('') + '</div></section></div>';
  }
  function dictionaryPage() {
    var rows = [['活跃用户', '统计周期内至少产生一次有效业务操作的去重人数', '周期内有效访问人数（按账号去重）', '运营统计月报'], ['线索转化率', '进入商机立项阶段的线索数量占当期有效线索总数的比例', '立项商机数 ÷ 当期有效线索总数', '销售管理台账'], ['内容触达', '统计周期内品牌与活动内容累计覆盖的独立受众人数', '各渠道独立阅读与报名人数汇总', '市场活动台账']].filter(function (row) { return row.join(' ').toLowerCase().indexOf(state.query.trim().toLowerCase()) >= 0; });
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>经营指标口径字典</h2><p>统一各部门周报与复盘指标的业务定义、核算公式和责任台账</p></div><label class="runtime-search">' + I('search-outline', 17) + '<input aria-label="搜索指标" data-runtime-input="dictionary-search" placeholder="搜索指标名称或责任台账" value="' + E(state.query) + '"></label></div><div class="runtime-panel"><div class="panel-heading"><h3>标准经营指标</h3><span>共 ' + rows.length + ' 项指标</span></div>' + (rows.map(function (row) { return '<div class="dictionary-entry"><h3>' + row[0] + '</h3><p>' + row[1] + '</p><code>核算公式：' + row[2] + '</code><small>数据来源 · ' + row[3] + '</small></div>'; }).join('') || empty('没有找到匹配的指标', '试试活跃用户、线索转化率或内容触达')) + '</div></section></div>';
  }
  function generalPage() {
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>业务事项台账</h2><p>登记业务处理事项，集中跟踪责任人与办理状态</p></div><button class="btn btn-primary" data-runtime-action="new-run">' + I('plus-outline', 15) + ' 新建事项</button></div><div class="customer-stats">' + metric('累计登记事项', runs.length, '当前版本记录', 'blue') + metric('已办结', runs.length, '按流程归档', 'green') + metric('待复核', '0', '当前无积压待办', 'orange') + metric('流程合规率', '100%', '关键节点留痕', 'purple') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>业务处理记录</h3><span>共 ' + runs.length + ' 条记录</span></div>' + (runs.map(function (run, index) { return '<div class="report-item"><span class="report-icon">单</span><div><b>' + E(run.title) + '</b><small>' + E(run.owner) + ' · 刚刚 · 已归档</small></div><button class="text-button" data-runtime-action="run-detail" data-index="' + index + '">查看详情</button></div>'; }).join('') || empty('暂无业务处理记录', '点击右上角「新建事项」登记第一条业务记录')) + '</div></section></div>';
  }
  function page() {
    if (appError) return '<section class="application-runtime"><div class="runtime-unavailable">' + empty('应用暂不可用', appError) + '<a class="btn btn-primary" href="application-center.html">返回应用中心</a></div></section>';
    var views = { 'customer-profile': customerPage, 'operations-report': operationsPage, 'sales-lead-analysis': leadsPage, 'contract-review': contractPage, 'meeting-notes': notesPage, 'knowledge-qa': knowledgePage, 'hr-onboarding': onboardingPage, 'data-dictionary': dictionaryPage };
    var module = enterpriseModule();
    if (module) return '<section class="application-runtime enterprise-runtime">' + topbar() + '<div class="enterprise-app">' + module.render(enterpriseContext()) + '</div></section>';
    return '<section class="application-runtime">' + topbar() + (views[app.type] || generalPage)() + '</section>';
  }
  function rerender(focusSelector) {
    var main = document.getElementById('main-content');
    if (!main) return;
    var scroll = main.scrollTop;
    var active = document.activeElement;
    var inputName = active && active.dataset && active.dataset.runtimeInput;
    var entInput = active && active.dataset && active.dataset.entInput;
    var inputId = active && main.contains(active) && /^(INPUT|TEXTAREA)$/.test(active.tagName) && active.id;
    var start = active && active.selectionStart;
    var end = active && active.selectionEnd;
    var module = !appError && enterpriseModule();
    var entBox = module && main.querySelector('.enterprise-app');
    if (entBox) {
      entBox.innerHTML = module.render(enterpriseContext());
      module.bind(enterpriseContext());
    } else {
      main.innerHTML = page();
      bindRuntime();
    }
    main.scrollTop = scroll;
    var next = focusSelector ? main.querySelector(focusSelector) : inputName ? main.querySelector('[data-runtime-input="' + inputName + '"]') : entInput ? main.querySelector('[data-ent-input="' + entInput + '"]') : inputId ? document.getElementById(inputId) : null;
    if (next) { next.focus({ preventScroll: true }); if (typeof start === 'number' && next.setSelectionRange && /^(text|search|url|tel|password|)$/.test(next.type || '')) next.setSelectionRange(start, end); }
  }
  var dialogTrigger = null;
  function closeModal() {
    var overlay = document.querySelector('.runtime-overlay'); if (overlay) overlay.remove();
    if (dialogTrigger && dialogTrigger.isConnected) dialogTrigger.focus({ preventScroll: true });
    dialogTrigger = null;
  }
  function openModal(title, content, formKind, submitLabel) {
    closeModal(); dialogTrigger = document.activeElement;
    var overlay = document.createElement('div'); overlay.className = 'runtime-overlay';
    overlay.innerHTML = '<form class="generic-dialog runtime-dialog" role="dialog" aria-modal="true" aria-label="' + E(title) + '" data-runtime-form="' + (formKind || '') + '"><div class="runtime-dialog-heading"><h2>' + E(title) + '</h2><button class="icon-button" type="button" data-runtime-close aria-label="关闭">' + I('close-outline', 17) + '</button></div>' + content + '<div class="dialog-actions"><button type="button" class="btn" data-runtime-close>' + (formKind ? '取消' : '关闭') + '</button>' + (formKind ? '<button class="btn btn-primary" type="submit">' + E(submitLabel || '保存') + '</button>' : '') + '</div></form>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (event) { if (event.target === overlay || event.target.closest('[data-runtime-close]')) closeModal(); });
    overlay.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.stopPropagation(); closeModal(); }
      if (event.key === 'Tab') {
        var list = Array.prototype.slice.call(overlay.querySelectorAll('input,textarea,select,button,a[href]')).filter(function (node) { return !node.disabled; });
        var first = list[0], last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    overlay.addEventListener('submit', function (event) { event.preventDefault(); if (formKind) submitModal(formKind, new FormData(event.target)); });
    var first = overlay.querySelector('input,textarea') || overlay.querySelector('button'); if (first) first.focus();
  }
  function field(label, name, value, type) { return '<label>' + E(label) + '<input class="field" name="' + name + '" type="' + (type || 'text') + '" value="' + E(value || '') + '" maxlength="100" required></label>'; }
  function submitModal(kind, form) {
    var value = function (name) { return String(form.get(name) || '').trim(); };
    if (kind === 'task') {
      if (!value('title') || !value('owner') || !value('date')) return;
      tasks.unshift({ title: value('title'), owner: value('owner'), date: value('date'), customer: customers[state.selectedCustomer][0] });
    } else if (kind === 'lead') {
      if (!value('name') || !value('owner')) return;
      leads.unshift([value('name'), value('priority'), '待跟进', value('owner'), '刚刚']); state.leadFilter = '全部';
    } else if (kind === 'note') {
      if (!value('name') || !value('summary')) return;
      notes.unshift({ name: value('name'), date: '今天', attendees: value('attendees'), summary: value('summary'), tasks: value('task') ? [[value('task'), '张帆 · 待安排', false]] : [] }); state.note = 0;
    } else if (kind === 'run') {
      if (!value('title') || !value('requirements')) return;
      runs.unshift({ title: value('title'), owner: '张帆', requirements: value('requirements') });
    }
    var persisted = saveData();
    var action = dialogTrigger && dialogTrigger.dataset.runtimeAction;
    closeModal(); rerender(action ? '[data-runtime-action="' + action + '"]' : null);
    notice(persisted ? '业务变更已保存' : '操作已完成，当前存储空间不可用');
  }
  function download(name, text, mime) {
    var url = URL.createObjectURL(new Blob(['\uFEFF', text], { type: mime || 'text/plain;charset=utf-8' }));
    var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  function addContract(file) {
    if (!file) return;
    if (!/\.(pdf|docx?)$/i.test(file.name)) { notice('请选择 PDF、DOC 或 DOCX 文件'); return; }
    if (file.size > 20 * 1024 * 1024) { notice('文件超过 20 MB，请选择较小的合同'); return; }
    contracts.unshift({ name: file.name, meta: '刚刚 · ' + (file.size / 1024 / 1024).toFixed(2) + ' MB', sample: false });
    state.contract = 0; var persisted = saveData(); rerender(); notice(persisted ? '合同文本已登记，可点击「执行条款核查」' : '合同已登记');
  }
  function bindRuntime() {
    var root = document.querySelector('.application-runtime'); if (!root || root.dataset.bound) return; root.dataset.bound = 'true';
    root.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-app-continue-builder]')) {
        saveAppEditSnapshot();
        return;
      }
      if (ev.target.closest('[data-app-spec-open]')) {
        ev.preventDefault();
        openAppSpecModal();
      }
    });
    var module = enterpriseModule();
    if (!appError && module) { module.bind(enterpriseContext()); return; }
    root.addEventListener('click', function (event) {
      var el = event.target.closest('[data-runtime-action]'); if (!el) return;
      var action = el.dataset.runtimeAction, index = Number(el.dataset.index) || 0, p = periods[state.range];
      if (action === 'select-customer') { state.selectedCustomer = index; rerender('[data-runtime-action="select-customer"][data-index="' + index + '"]'); }
      else if (action === 'select-note') { state.note = index; rerender('[data-runtime-action="select-note"][data-index="' + index + '"]'); }
      else if (action === 'select-contract') { state.contract = index; rerender('[data-runtime-action="select-contract"][data-index="' + index + '"]'); }
      else if (action === 'range') { state.range = el.dataset.value; rerender('[data-runtime-action="range"][data-value="' + state.range + '"]'); }
      else if (action === 'new-task') openModal('创建跟进任务', '<p>' + E(customers[state.selectedCustomer][0]) + ' · 同步至客户跟进台账</p>' + field('任务名称', 'title', '安排客户方案沟通') + field('负责人', 'owner', '张帆') + field('截止日期', 'date', '2026-11-27', 'date'), 'task', '创建任务');
      else if (action === 'new-lead') openModal('新建销售线索', '<p>填写客户与负责人信息</p>' + field('客户名称', 'name') + '<label>优先级<select class="field" name="priority"><option>A</option><option selected>B</option><option>C</option></select></label>' + field('负责人', 'owner', '张帆'), 'lead', '创建线索');
      else if (action === 'lead-detail') { var row = leads[index]; openModal('线索详情 · ' + row[0], '<dl class="runtime-detail-fields"><div><dt>优先级</dt><dd>' + row[1] + ' 级</dd></div><div><dt>当前阶段</dt><dd>' + E(row[2]) + '</dd></div><div><dt>负责人</dt><dd>' + E(row[3]) + '</dd></div><div><dt>最近更新</dt><dd>' + E(row[4]) + '</dd></div></dl><div class="profile-insight"><p>跟进建议：先与采购及业务方确认预算范围与立项节点，再安排正式商务沟通。</p></div>'); }
      else if (action === 'report-detail') openModal(p.title, '<p>统计周期：' + state.range + ' · 责任部门：运营部</p><div class="customer-stats">' + metric('活跃用户', p.users, '环比 ' + p.growth) + metric('线索转化率', p.conversion, '本期转化') + '</div><h3>经营复盘摘要</h3><p>本期累计内容触达 ' + p.reach + ' 人，内容营销渠道贡献突出。建议优先跟进高意向商机，并闭环 ' + p.pending + ' 项团队待办。</p><h3>下周重点动作</h3><p>复盘各渠道投放产出比，核对重点客户分配时效。</p>');
      else if (action === 'channel-details') openModal(state.range + '渠道表现明细', '<div class="runtime-detail-fields">' + ['内容营销', '销售转介绍', '活动获客'].map(function (label, i) { return '<div><dt>' + label + '</dt><dd>目标完成率 ' + p.channels[i] + '%</dd></div>'; }).join('') + '</div><p>核算说明：按当期各获客渠道有效商机立项占比统计</p>');
      else if (action === 'export-report') download(p.title + '.csv', '指标,数值,统计周期\n活跃用户,"' + p.users + '",' + state.range + '\n线索转化率,' + p.conversion + ',' + state.range + '\n内容触达,"' + p.reach + '",' + state.range + '\n待处理事项,' + p.pending + ',' + state.range, 'text/csv;charset=utf-8');
      else if (action === 'pick-contract') { var file = document.getElementById('contract-file'); if (file) file.click(); }
      else if (action === 'review-demo') { contracts[state.contract].sample = true; contracts[state.contract].demo = true; contracts[state.contract].score = 82; contracts[state.contract].risks = 2; saveData(); rerender('[data-runtime-action="contract-detail"]'); }
      else if (action === 'contract-detail') { var c = contracts[state.contract]; openModal('合同条款核查意见 · ' + c.name, '<p>以下为初审条款比对意见，正式签署前请由法务与业务负责人共同复核确认</p><div class="runtime-detail-fields"><div><dt>条款合规评分</dt><dd>' + c.score + ' / 100</dd></div><div><dt>待人工确认项</dt><dd>' + c.risks + ' 项</dd></div></div>' + (c.risks ? '<div class="risk-detail"><h3>第 5.2 条 付款节点 · 需重点复核</h3><p>条款未明确逾期付款违约金比例与宽限期，建议补充付款时限及逾期责任。</p></div><div class="risk-detail"><h3>第 3.1 条 交付验收 · 需重点复核</h3><p>条款未列明阶段交付物清单与书面验收时限，建议补充具体验收标准。</p></div>' : '<p>常规商务条款核对通过，可提交法务用印审批。</p>')); }
      else if (action === 'new-note') openModal('新建会议纪要', field('会议名称', 'name') + field('参与人员', 'attendees', '产品、运营、销售') + '<label>会议结论<textarea class="field" name="summary" rows="4" maxlength="800" required placeholder="记录已确认的决定与结论"></textarea></label><label>待办事项（选填）<input class="field" name="task" maxlength="100" placeholder="下一步要完成的事项"></label>', 'note', '保存纪要');
      else if (action === 'export-note') { var n = notes[state.note]; download(n.name + '.md', '# ' + n.name + '\n\n' + n.date + ' · ' + n.attendees + '\n\n## 会议结论\n\n' + n.summary + '\n\n## 待办事项\n\n' + n.tasks.map(function (task) { return '- [' + (task[2] ? 'x' : ' ') + '] ' + task[0] + ' · ' + task[1]; }).join('\n')); }
      else if (action === 'suggest') { state.query = el.dataset.value; state.knowledgeQuery = state.query; rerender('[data-runtime-input="knowledge-query"]'); }
      else if (action === 'knowledge-source') { var entry = knowledgeEntries[index]; openModal(entry.source, '<p>条款原文摘录 · ' + entry.title + '</p><div class="source-excerpt">' + E(entry.text) + '</div><p>归档状态：现行有效 · 企业制度库受控文件</p>'); }
      else if (action === 'new-run') openModal('登记业务事项', field('事项名称', 'title') + '<label>办理说明与要求<textarea class="field" name="requirements" rows="4" maxlength="800" required placeholder="填写事项背景、责任人与计划办结时间"></textarea></label>', 'run', '确认登记');
      else if (action === 'run-detail') { var run = runs[index]; openModal(run.title, '<dl class="runtime-detail-fields"><div><dt>登记人</dt><dd>' + E(run.owner) + '</dd></div><div><dt>当前状态</dt><dd>已归档办结</dd></div></dl><h3>办理说明</h3><p>' + E(run.requirements) + '</p><div class="profile-insight"><p>流程记录：事项登记 → 责任人核办 → 结果归档留痕。</p></div>'); }
    });
    root.addEventListener('submit', function (event) { if (event.target.matches('[data-runtime-query]')) { event.preventDefault(); state.knowledgeQuery = state.query.trim(); rerender('[data-runtime-input="knowledge-query"]'); } });
    root.addEventListener('input', function (event) {
      var name = event.target.dataset.runtimeInput;
      if (!name) return;
      state.query = event.target.value;
      if (!event.isComposing && (name === 'customer-search' || name === 'dictionary-search')) rerender();
    });
    root.addEventListener('compositionend', function (event) { if (/^(customer|dictionary)-search$/.test(event.target.dataset.runtimeInput || '')) { state.query = event.target.value; rerender(); } });
    root.addEventListener('change', function (event) {
      var target = event.target;
      if (target.dataset.runtimeSelect === 'lead-filter') { state.leadFilter = target.value; rerender('[data-runtime-select="lead-filter"]'); }
      if (target.id === 'contract-file' && target.files) addContract(target.files[0]);
      if (target.hasAttribute('data-runtime-task')) { notes[state.note].tasks[Number(target.dataset.runtimeTask)][2] = target.checked; saveData(); rerender('[data-runtime-task="' + target.dataset.runtimeTask + '"]'); }
      if (target.hasAttribute('data-onboarding')) { onboarding[Number(target.dataset.onboarding)] = target.checked; saveData(); rerender('[data-onboarding="' + target.dataset.onboarding + '"]'); }
    });
  }
  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES['application-run'] = { title: app.name + ' · 应用', render: page };
  window.DSH_APPLICATION_RUN = { bind: bindRuntime, getApp: function () { return app; } };
}());
