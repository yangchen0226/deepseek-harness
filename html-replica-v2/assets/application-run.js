(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var preview = params.get('preview') === '1' || Boolean(params.get('draft'));
  var id = params.get('app') || params.get('draft') || 'crm-suite';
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
  (window.DSH_ENTERPRISE_CATALOG || []).forEach(function (record) { presets[record.id] = record; });
  var state = { selectedCustomer: 0, leadFilter: '全部', note: 0, contract: 0, query: '', knowledgeQuery: '', range: '本周' };
  var appError = '';

  function readJSON(key, fallback) { try { var raw = D.read ? D.read(key, 'null') : 'null'; var value = JSON.parse(raw); return Array.isArray(value) ? value : fallback; } catch (error) { return fallback; } }
  function findApp() {
    var base = presets[id];
    var published = readJSON('dsh-replica-application-published', []).filter(function (item) { return item && String(item.id) === String(id) && item.status === 'published'; })[0];
    var draft = readJSON('dsh-replica-application-drafts', []).filter(function (item) { return item && String(item.id) === String(id); })[0];
    var record = preview ? draft || (!published && base && base.status === 'draft' ? base : null) : published || (base && base.status !== 'draft' ? base : null);
    if (!record) appError = preview ? '没有找到这个应用草案，草案可能已经发布或移除' : ((base && base.status === 'draft') || draft) ? '这个应用尚未发布，请先在搭建工作台完成测试与发布' : '没有找到这个应用，请返回应用中心重新选择';
    if (record && version && version !== record.version) appError = '没有找到版本 ' + version + '，当前可用版本为 ' + (record.version || '—');
    var app = Object.assign({ description: '通过会话搭建的企业数字化应用。', creator: '张帆', department: '市场部', scope: '全公司', icon: 'apps-add-outline', tone: 'blue' }, base || {}, record || {});
    app.id = app.id || id;
    app.name = app.name || '应用暂不可用';
    app.version = app.version || 'v1.0.0';
    app.type = record && (record.uiTemplate || record.type || record.appType || record.kind) || inferType([app.id, app.name, app.description].join(' '));
    return app;
  }
  function inferType(text) {
    text = String(text || '').toLowerCase();
    if (/简历|招聘|候选人|recruitment|resume/.test(text)) return 'recruitment-suite';
    if (/admin-suite|行政|会议行动|物资申领|首周融入/.test(text)) return 'admin-suite';
    if (/mall-suite|商城|售后工单|商品问答|客诉/.test(text)) return 'mall-suite';
    if (/crm|客户关系|销售管理/.test(text)) return 'crm-suite';
    if (/自动测试|测试平台|测试用例|testing-platform/.test(text)) return 'testing-platform';
    if (/运营|周报|月报|operations/.test(text)) return 'operations-report';
    if (/线索|销售|lead/.test(text)) return 'sales-lead-analysis';
    if (/合同|法务|条款|contract/.test(text)) return 'contract-review';
    if (/会议|纪要|meeting/.test(text)) return 'meeting-notes';
    if (/知识|问答|制度|资料|knowledge/.test(text)) return 'knowledge-qa';
    if (/客户|画像|customer/.test(text)) return 'customer-profile';
    if (/入职|人力|onboarding/.test(text)) return 'hr-onboarding';
    if (/字典|口径|dictionary/.test(text)) return 'data-dictionary';
    return 'general';
  }
  var app = findApp();
  function enterpriseModule() { return (window.DSH_ENTERPRISE_APPS || {})[app.type]; }
  function enterpriseContext() { return { app: app, preview: preview, rerender: rerender }; }
  var dataKey = 'dsh-replica-business-' + (preview ? 'preview-' : '') + id + '-' + app.version;
  var saved = {};
  try { saved = JSON.parse(D.read(dataKey, '{}')) || {}; } catch (invalidData) { saved = {}; }
  var customers = [
    ['华东零售集团', 'CUS-10284', '高意向', '最近关注门店数字化和会员运营', '华东 · 零售', '3小时前', '林嘉'],
    ['星河科技', 'CUS-09821', '跟进中', '已下载产品白皮书，等待技术交流', '华南 · SaaS', '昨天', '周宇'],
    ['远山制造', 'CUS-08716', '培育中', '对数据协同方案有初步兴趣', '华北 · 制造', '3天前', '陈明'],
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
  function topbar() {
    var enterprise = Boolean(enterpriseModule());
    var builderUrl = 'chat.html?mode=app-builder&draft=' + (preview ? encodeURIComponent(app.id) : 'new&template=' + encodeURIComponent(app.type)) + '&return=apps';
    var bindingHtml = app.workerName ? '<div class="v2-collab-strip"><div class="v2-collab-strip-main"><span>协作同事：<strong>' + E(app.workerName) + '</strong></span><span>适用规范：《' + E(app.sopName || '工作规范') + '》</span>' + (app.ruleHint ? '<span>' + E(app.ruleHint) + '</span>' : '') + '</div>' + (app.workerId ? '<a class="ent-link" href="agents.html?tab=agents">查看同事设置 →</a>' : '') + '</div>' : '';
    return '<header class="runtime-header"><div class="runtime-heading"><span class="runtime-app-icon tone-' + E(app.tone || 'blue') + '">' + icon(app.icon, 28) + '</span><div><div class="runtime-eyebrow"><span class="runtime-status' + (preview ? ' is-preview' : '') + '">' + (preview ? '草稿预览' : '已启用') + '</span><span>' + (enterprise ? E(app.department || '业务应用') : '应用编号 · ' + E(app.id)) + '</span></div><h1>' + E(app.name) + '</h1><p>' + E(app.description) + '</p></div></div><div class="runtime-header-actions"><a class="btn" href="application-center.html">' + I('arrow-left', 15) + ' 业务应用</a><a class="btn btn-subtle" href="' + builderUrl + '">' + I('apps-add-outline', 15) + ' ' + (preview ? '继续编辑' : '调整字段与视图') + '</a></div></header>' +
      bindingHtml +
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
    return '<div class="runtime-layout customer-layout"><section class="runtime-main"><div class="runtime-toolbar"><div><h2>客户查询</h2><p>按名称、编号或联系人查找统一客户画像</p></div><label class="runtime-search">' + I('search-outline', 17) + '<input type="search" aria-label="搜索客户" data-runtime-input="customer-search" placeholder="搜索客户名称或客户编号" value="' + E(state.query) + '"></label></div><div class="customer-stats">' + metric('可识别客户', '2,486', '较上月 +8.4%', 'blue') + metric('高意向客户', '126', '需优先跟进', 'green') + metric('画像完整度', '92%', '数据源正常', 'purple') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>' + (state.query ? '搜索结果' : '最近访问') + '</h3><span>' + matches.length + ' 条演示记录</span></div><div class="customer-list">' + (list || empty('没有找到匹配的客户', '试试客户名称、CUS-10284 或联系人林嘉')) + '</div></div></section><aside class="runtime-side">' + detail + '</aside></div>';
  }
  function operationsPage() {
    var p = periods[state.range];
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>运营总览</h2><p>查看关键业务指标，沉淀为可分享的运营报告</p></div><div class="toolbar-actions"><div class="segmented" role="group" aria-label="统计周期">' + Object.keys(periods).map(function (label) { return '<button class="' + (state.range === label ? 'active' : '') + '" aria-pressed="' + (state.range === label) + '" type="button" data-runtime-action="range" data-value="' + label + '">' + label + '</button>'; }).join('') + '</div><button class="btn btn-primary" data-runtime-action="export-report">' + I('download', 15) + ' 导出报告</button></div></div><div class="customer-stats">' + metric('活跃用户', p.users, '环比 ' + p.growth, 'blue') + metric('线索转化率', p.conversion, '目标完成 86%', 'green') + metric('内容触达', p.reach, state.range + '累计触达', 'purple') + metric('待处理事项', p.pending, '待团队跟进', 'orange') + '</div><div class="runtime-panel chart-panel"><div class="panel-heading"><div><h3>核心指标趋势</h3><span>' + state.range + ' · 相对指数</span></div><span class="chart-legend"><i></i>活跃度</span></div><div class="bar-chart" role="img" aria-label="' + state.range + '活跃度趋势：' + p.bars.join('、') + '">' + p.bars.map(function (value, index) { return '<div class="bar-column"><span style="height:' + value + '%" title="' + p.labels[index] + ' · ' + value + '"></span><small>' + p.labels[index] + '</small></div>'; }).join('') + '</div></div><div class="runtime-grid-2"><div class="runtime-panel"><div class="panel-heading"><h3>渠道表现</h3><button class="text-button" data-runtime-action="channel-details">查看明细</button></div>' + ['内容营销', '销售转介绍', '活动获客'].map(function (label, index) { return '<div class="progress-row"><span>' + label + '</span><b>' + p.channels[index] + '%</b><i><em style="width:' + p.channels[index] + '%"></em></i></div>'; }).join('') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>本期报告</h3><span class="status-dot">已更新</span></div><div class="report-item"><span class="report-icon">报</span><div><b>' + p.title + '</b><small>李婷 · 今天 10:24</small></div><button class="text-button" data-runtime-action="report-detail">查看报告</button></div><p class="runtime-help">周期筛选同步更新指标、趋势与报告内容</p></div></div></section></div>';
  }
  function leadsPage() {
    var filtered = leads.map(function (row, index) { return { row: row, index: index }; }).filter(function (entry) { return state.leadFilter === '全部' || entry.row[1] === state.leadFilter; });
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>销售线索</h2><p>按优先级筛选线索，安排销售团队的下一步行动</p></div><div class="toolbar-actions"><select class="runtime-select" aria-label="线索优先级" data-runtime-select="lead-filter">' + ['全部', 'A', 'B', 'C'].map(function (value) { return '<option' + (value === state.leadFilter ? ' selected' : '') + '>' + value + '</option>'; }).join('') + '</select><button class="btn btn-primary" data-runtime-action="new-lead">' + I('plus-outline', 15) + ' 新建线索</button></div></div><div class="customer-stats">' + metric('有效线索', '328', '近 30 天', 'blue') + metric('A 级线索', '42', '占比 12.8%', 'orange') + metric('本周转化', '18', '较上周 +5', 'green') + '</div><div class="runtime-panel table-panel"><div class="panel-heading"><h3>线索列表</h3><span>' + filtered.length + ' 条演示记录</span></div><div class="runtime-table-wrap"><table class="runtime-table"><thead><tr><th>客户</th><th>优先级</th><th>当前阶段</th><th>负责人</th><th>最近更新</th><th>操作</th></tr></thead><tbody>' + filtered.map(function (entry) { var row = entry.row; return '<tr><td><b>' + E(row[0]) + '</b><small>企业销售线索</small></td><td><span class="priority priority-' + row[1].toLowerCase() + '">' + row[1] + ' 级</span></td><td>' + E(row[2]) + '</td><td>' + E(row[3]) + '</td><td>' + E(row[4]) + '</td><td><button class="text-button" data-runtime-action="lead-detail" data-index="' + entry.index + '">查看</button></td></tr>'; }).join('') + '</tbody></table></div>' + (!filtered.length ? empty('没有符合条件的线索', '选择其他优先级，或新建一条线索') : '') + '</div></section></div>';
  }
  function contractPage() {
    var c = contracts[state.contract] || contracts[0];
    var reviewed = c && c.sample;
    var summary = reviewed ? '<div class="review-score"><strong>' + c.score + '</strong><span>/ 100<br>样例合规评分</span></div><div class="risk-line"><span class="risk-badge risk-mid">需确认</span><b>' + c.risks + '</b><span>处条款</span></div><p class="runtime-help">' + (c.demo ? '此结果是固定样例，不代表所选文件的实际内容' : '内置合同的固定演示结果，供体验审阅流程') + '</p><button class="btn btn-primary full" data-runtime-action="contract-detail">查看完整审阅结果</button>' : '<div class="empty-runtime compact"><span>' + I('deliver-doc', 24) + '</span><h3>文件已选择</h3><p>原型不解析文件内容，可加载样例体验审阅界面</p></div><button class="btn btn-primary full" data-runtime-action="review-demo">运行样例审阅</button>';
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>合同审阅</h2><p>管理合同与审阅结果，追踪需要人工确认的条款</p></div><button class="btn btn-primary" data-runtime-action="pick-contract">' + I('paperclip-outline', 15) + ' 选择合同</button><input id="contract-file" type="file" hidden accept=".pdf,.doc,.docx"></div><button class="contract-drop" data-runtime-action="pick-contract"><span class="contract-drop-icon">' + I('deliver-doc', 28) + '</span><h3>选择合同文件</h3><p>支持 PDF、DOC、DOCX，最大 20 MB · 文件保留在本机</p><span class="btn">选择文件</span></button><div class="runtime-grid-2 contract-results"><div class="runtime-panel"><div class="panel-heading"><h3>最近审阅</h3><span>' + contracts.length + ' 份合同</span></div>' + contracts.map(function (item, index) { return '<button class="document-row' + (index === state.contract ? ' selected' : '') + '" data-runtime-action="select-contract" data-index="' + index + '"><span class="document-icon' + (/\.pdf$/i.test(item.name) ? '' : ' doc') + '">' + (/\.pdf$/i.test(item.name) ? 'PDF' : 'DOC') + '</span><div><b>' + E(item.name) + '</b><small>' + E(item.meta) + '</small></div><span class="risk-badge ' + (item.sample ? item.risks ? 'risk-mid' : 'risk-low' : 'intent-low') + '">' + (item.sample ? item.risks ? item.risks + ' 项风险' : '低风险' : '待审阅') + '</span></button>'; }).join('') + '</div><div class="runtime-panel review-summary"><div class="panel-heading"><h3>审阅摘要</h3><span class="status-dot">' + (reviewed ? '样例已就绪' : '待审阅') + '</span></div><p class="runtime-help">' + E(c.name) + '</p>' + summary + '</div></div></section></div>';
  }
  function notesPage() {
    var n = notes[state.note] || notes[0];
    return '<div class="runtime-layout notes-layout"><section class="runtime-main"><div class="runtime-toolbar"><div><h2>会议纪要</h2><p>整理会议结论，跟踪负责人和下一步行动</p></div><button class="btn btn-primary" data-runtime-action="new-note">' + I('plus-outline', 15) + ' 新建纪要</button></div><div class="runtime-panel notes-list">' + notes.map(function (item, index) { return '<button class="note-row' + (index === state.note ? ' selected' : '') + '" data-runtime-action="select-note" data-index="' + index + '"><span class="note-date">' + E(item.date.split(' ')[0]) + '</span><span><b>' + E(item.name) + '</b><small>' + E(item.attendees) + ' · ' + E(item.summary) + '</small></span>' + I('chevron-right-outline', 15) + '</button>'; }).join('') + '</div></section><aside class="runtime-side"><div class="runtime-panel note-detail"><div class="note-detail-head"><span class="note-date large">纪要</span><div><h3>' + E(n.name) + '</h3><p>' + E(n.date) + ' · ' + E(n.attendees) + '</p></div><button class="text-button" data-runtime-action="export-note">导出</button></div><div class="note-section"><h4>会议结论</h4><p>' + E(n.summary) + '</p></div><div class="note-section"><h4>待办事项 <span>' + n.tasks.filter(function (task) { return !task[2]; }).length + '</span></h4>' + (n.tasks.map(function (task, index) { return '<label class="check-row"><input type="checkbox" data-runtime-task="' + index + '"' + (task[2] ? ' checked' : '') + '> ' + E(task[0]) + '<small>' + E(task[1]) + '</small></label>'; }).join('') || '<p class="runtime-help">暂无待办事项</p>') + '</div></div></aside></div>';
  }
  var knowledgeEntries = [
    { match: /发布|版本/, title: '应用发布与版本', text: '在 Chat 中生成应用草案，完成 Mock 测试并预览业务界面。确认结果及创建人、部门、可见范围后，可演示发布到企业应用。发布后的“打开应用”进入带 UI 的业务页面；继续搭建需使用新的草案。', source: '应用发布规范 v2.1 · 第 4 节' },
    { match: /数据源|授权|权限|访问/, title: '数据源与访问范围', text: '应用只访问当前使用者已获得授权的数据源。创建人的个人权限不会随应用发布继承。此 HTML 原型使用本地固定样例，没有连接企业数据源。', source: '企业应用治理说明 · 数据授权' },
    { match: /找不到|没有|匹配|空结果/, title: '查询空结果', text: '没有匹配数据时，页面保留搜索与筛选入口，显示空结果提示。请调整关键词或授权范围后重试；系统不会补造业务记录。', source: '企业应用规范 · 查询行为' }
  ];
  function knowledgePage() {
    var q = state.knowledgeQuery;
    var entry = q && knowledgeEntries.filter(function (item) { return item.match.test(q); })[0];
    var answer = !q ? '<div class="runtime-panel">' + empty('查找企业知识', '输入问题或选择下方推荐问题，查看回答与引用') + '</div>' : !entry ? '<div class="runtime-panel" role="status">' + empty('没有找到相关知识', '当前样例覆盖应用发布、数据授权与查询空结果，请尝试更具体的问题') + '</div>' : '<div class="answer-card"><div class="answer-head"><span class="answer-avatar">' + icon('bear-outline', 24) + '</span><div><b>知识问答助手</b><small>检索本地演示知识集合</small></div></div><h3>' + E(q) + '</h3><p>' + E(entry.text) + '</p><div class="answer-sources"><span>引用来源</span><button data-runtime-action="knowledge-source" data-index="' + knowledgeEntries.indexOf(entry) + '">' + E(entry.source) + '</button></div></div>';
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>知识问答</h2><p>从已授权的企业知识集合中查找答案，并查看引用来源</p></div></div><form class="knowledge-query" data-runtime-query>' + I('search-outline', 19) + '<input aria-label="知识查询问题" data-runtime-input="knowledge-query" placeholder="例如：应用发布需要哪些步骤？" value="' + E(state.query) + '"><button class="btn btn-primary" type="submit">查询</button></form>' + answer + '<div class="runtime-grid-2"><div class="runtime-panel"><div class="panel-heading"><h3>推荐问题</h3></div>' + ['应用发布需要哪些步骤？', '哪些数据源可以被应用访问？', '找不到匹配数据时会怎样？'].map(function (value) { return '<button class="suggested-question" data-runtime-action="suggest" data-value="' + value + '">' + value + '</button>'; }).join('') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>知识集合</h3><span>2 个演示集合</span></div><div class="knowledge-source"><span class="source-dot blue"></span><div><b>企业应用规范</b><small>发布规范 · 查询行为</small></div></div><div class="knowledge-source"><span class="source-dot purple"></span><div><b>企业应用治理说明</b><small>访问权限 · 数据授权</small></div></div></div></div></section></div>';
  }
  function onboardingPage() {
    var items = [['填写基本资料', '确认联系信息与紧急联系人', '赵晴 · 人力资源部'], ['领取办公设备', '电脑、门禁卡与办公用品', '行政服务'], ['开通企业账号', '邮箱、业务系统与数据权限', 'IT 服务台'], ['完成入职培训', '制度学习与安全课程', '直属负责人']];
    var count = onboarding.filter(Boolean).length;
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>我的入职计划</h2><p>按清单完成入职事项，查看负责人与所需资料</p></div></div><div class="customer-stats">' + metric('当前进度', Math.round(count / items.length * 100) + '%', '入职首周', 'blue') + metric('已完成', count + ' 项', '共 4 项入职任务', 'green') + metric('待办理', (items.length - count) + ' 项', '完成后勾选清单', 'orange') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>入职办理清单</h3><span>张帆 · 市场部</span></div>' + items.map(function (item, index) { return '<label class="onboarding-row"><input type="checkbox" data-onboarding="' + index + '"' + (onboarding[index] ? ' checked' : '') + '><span><b>' + item[0] + '</b><small>' + item[1] + '</small></span><span>' + item[2] + '</span></label>'; }).join('') + '</div></section></div>';
  }
  function dictionaryPage() {
    var rows = [['活跃用户', '统计周期内至少产生一次有效访问的去重用户数', 'count(distinct user_id)', '用户行为数仓'], ['线索转化率', '进入商机阶段的线索数 ÷ 有效线索数', 'opportunities / valid_leads', 'CRM 线索表'], ['内容触达', '统计周期内内容的去重曝光人数', 'count(distinct viewer_id)', '内容分析平台']].filter(function (row) { return row.join(' ').toLowerCase().indexOf(state.query.trim().toLowerCase()) >= 0; });
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>指标数据字典</h2><p>查询业务定义、计算口径和数据来源</p></div><label class="runtime-search">' + I('search-outline', 17) + '<input aria-label="搜索指标" data-runtime-input="dictionary-search" placeholder="搜索指标或数据来源" value="' + E(state.query) + '"></label></div><div class="runtime-panel"><div class="panel-heading"><h3>业务指标</h3><span>' + rows.length + ' 条匹配</span></div>' + (rows.map(function (row) { return '<div class="dictionary-entry"><h3>' + row[0] + '</h3><p>' + row[1] + '</p><code>' + row[2] + '</code><small>来源 · ' + row[3] + '</small></div>'; }).join('') || empty('没有找到这个指标', '试试活跃用户、线索转化率或内容触达')) + '</div></section></div>';
  }
  function generalPage() {
    return '<div class="runtime-layout"><section class="runtime-main wide"><div class="runtime-toolbar"><div><h2>业务工作台</h2><p>创建业务任务，在记录列表中查看执行状态与结果</p></div><button class="btn btn-primary" data-runtime-action="new-run">' + I('plus-outline', 15) + ' 新建任务</button></div><div class="customer-stats">' + metric('本地任务', runs.length, '当前应用版本', 'blue') + metric('已完成', runs.length, '演示流程', 'green') + metric('待处理', '0', '当前无待办', 'orange') + '</div><div class="runtime-panel"><div class="panel-heading"><h3>业务任务记录</h3><span>本地演示数据</span></div>' + (runs.map(function (run, index) { return '<div class="report-item"><span class="report-icon">任</span><div><b>' + E(run.title) + '</b><small>' + E(run.owner) + ' · 刚刚 · 已完成演示</small></div><button class="text-button" data-runtime-action="run-detail" data-index="' + index + '">查看结果</button></div>'; }).join('') || empty('创建第一个业务任务', '填写任务名称与业务要求，运行后在列表中查看结果')) + '</div></section></div>';
  }
  function page() {
    if (appError) return '<section class="application-runtime"><div class="runtime-unavailable">' + empty('应用暂不可用', appError) + '<a class="btn btn-primary" href="application-center.html">返回应用中心</a></div></section>';
    var views = { 'customer-profile': customerPage, 'operations-report': operationsPage, 'sales-lead-analysis': leadsPage, 'contract-review': contractPage, 'meeting-notes': notesPage, 'knowledge-qa': knowledgePage, 'hr-onboarding': onboardingPage, 'data-dictionary': dictionaryPage };
    var module = enterpriseModule();
    if (module) return '<section class="application-runtime enterprise-runtime">' + topbar() + '<div class="enterprise-app">' + module.render(enterpriseContext()) + '</div><p class="runtime-demo-note">本地演示数据 · 操作保存在当前浏览器</p></section>';
    return '<section class="application-runtime">' + topbar() + (views[app.type] || generalPage)() + '<p class="runtime-demo-note">' + (preview ? '草案 UI 预览 · ' : '已发布应用的业务 UI · ') + '本地演示数据，未连接企业服务 · 操作保存于当前浏览器 · ' + E(app.version) + '</p></section>';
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
    main.innerHTML = page(); bindRuntime(); main.scrollTop = scroll;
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
    notice(persisted ? '已保存到当前浏览器' : '操作已完成，浏览器存储不可用，刷新后不会保留');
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
    state.contract = 0; var persisted = saveData(); rerender(); notice(persisted ? '已在本机添加文件记录，尚未分析内容' : '已添加文件记录，刷新后不会保留');
  }
  function bindRuntime() {
    var root = document.querySelector('.application-runtime'); if (!root || root.dataset.bound) return; root.dataset.bound = 'true';
    var module = enterpriseModule();
    if (!appError && module) { module.bind(enterpriseContext()); return; }
    root.addEventListener('click', function (event) {
      var el = event.target.closest('[data-runtime-action]'); if (!el) return;
      var action = el.dataset.runtimeAction, index = Number(el.dataset.index) || 0, p = periods[state.range];
      if (action === 'select-customer') { state.selectedCustomer = index; rerender('[data-runtime-action="select-customer"][data-index="' + index + '"]'); }
      else if (action === 'select-note') { state.note = index; rerender('[data-runtime-action="select-note"][data-index="' + index + '"]'); }
      else if (action === 'select-contract') { state.contract = index; rerender('[data-runtime-action="select-contract"][data-index="' + index + '"]'); }
      else if (action === 'range') { state.range = el.dataset.value; rerender('[data-runtime-action="range"][data-value="' + state.range + '"]'); }
      else if (action === 'new-task') openModal('创建跟进任务', '<p>' + E(customers[state.selectedCustomer][0]) + ' · 任务保存到本地演示记录</p>' + field('任务名称', 'title', '安排客户方案沟通') + field('负责人', 'owner', '张帆') + field('截止日期', 'date', '2026-11-27', 'date'), 'task', '创建任务');
      else if (action === 'new-lead') openModal('新建销售线索', '<p>填写客户与负责人信息</p>' + field('客户名称', 'name') + '<label>优先级<select class="field" name="priority"><option>A</option><option selected>B</option><option>C</option></select></label>' + field('负责人', 'owner', '张帆'), 'lead', '创建线索');
      else if (action === 'lead-detail') { var row = leads[index]; openModal('线索详情 · ' + row[0], '<dl class="runtime-detail-fields"><div><dt>优先级</dt><dd>' + row[1] + ' 级</dd></div><div><dt>当前阶段</dt><dd>' + E(row[2]) + '</dd></div><div><dt>负责人</dt><dd>' + E(row[3]) + '</dd></div><div><dt>最近更新</dt><dd>' + E(row[4]) + '</dd></div></dl><div class="profile-insight"><p>建议先确认业务需求与预算，再安排方案沟通。此建议为本地固定样例。</p></div>'); }
      else if (action === 'report-detail') openModal(p.title, '<p>统计周期：' + state.range + ' · 来源：本地运营样例</p><div class="customer-stats">' + metric('活跃用户', p.users, '环比 ' + p.growth) + metric('线索转化率', p.conversion, '本期转化') + '</div><h3>业务表现</h3><p>本期内容触达 ' + p.reach + ' 人，内容营销表现领先。建议优先跟进高意向线索，并处理 ' + p.pending + ' 项运营待办。</p><h3>下一步行动</h3><p>复盘内容营销投放，检查线索分配效率，完成渠道数据核对。</p>');
      else if (action === 'channel-details') openModal(state.range + '渠道表现', '<div class="runtime-detail-fields">' + ['内容营销', '销售转介绍', '活动获客'].map(function (label, i) { return '<div><dt>' + label + '</dt><dd>目标完成率 ' + p.channels[i] + '%</dd></div>'; }).join('') + '</div><p>统计口径：本期已达成渠道目标占比 · 本地演示数据</p>');
      else if (action === 'export-report') download(p.title + '.csv', '指标,数值,统计周期\n活跃用户,"' + p.users + '",' + state.range + '\n线索转化率,' + p.conversion + ',' + state.range + '\n内容触达,"' + p.reach + '",' + state.range + '\n待处理事项,' + p.pending + ',' + state.range + '\n数据说明,本地演示样例,未连接企业数据源', 'text/csv;charset=utf-8');
      else if (action === 'pick-contract') { var file = document.getElementById('contract-file'); if (file) file.click(); }
      else if (action === 'review-demo') { contracts[state.contract].sample = true; contracts[state.contract].demo = true; contracts[state.contract].score = 82; contracts[state.contract].risks = 2; saveData(); rerender('[data-runtime-action="contract-detail"]'); }
      else if (action === 'contract-detail') { var c = contracts[state.contract]; openModal('审阅结果 · ' + c.name, '<p>以下为固定演示结果，不代表上传文件的真实条款，也不能替代法务意见</p><div class="runtime-detail-fields"><div><dt>样例合规评分</dt><dd>' + c.score + ' / 100</dd></div><div><dt>需人工确认</dt><dd>' + c.risks + ' 项</dd></div></div>' + (c.risks ? '<div class="risk-detail"><h3>付款节点 · 中风险</h3><p>样例第 5.2 条缺少逾期处理约定，建议补充付款时限与违约责任。</p></div><div class="risk-detail"><h3>服务范围 · 中风险</h3><p>样例第 3.1 条未定义验收标准，建议补充交付物与验收条件。</p></div>' : '<p>样例常规条款检查完成，仍建议由法务进行最终确认。</p>')); }
      else if (action === 'new-note') openModal('新建会议纪要', field('会议名称', 'name') + field('参与人员', 'attendees', '产品、运营、销售') + '<label>会议结论<textarea class="field" name="summary" rows="4" maxlength="800" required placeholder="记录已确认的决定与结论"></textarea></label><label>待办事项（选填）<input class="field" name="task" maxlength="100" placeholder="下一步要完成的事项"></label>', 'note', '保存纪要');
      else if (action === 'export-note') { var n = notes[state.note]; download(n.name + '.md', '# ' + n.name + '\n\n' + n.date + ' · ' + n.attendees + '\n\n## 会议结论\n\n' + n.summary + '\n\n## 待办事项\n\n' + n.tasks.map(function (task) { return '- [' + (task[2] ? 'x' : ' ') + '] ' + task[0] + ' · ' + task[1]; }).join('\n')); }
      else if (action === 'suggest') { state.query = el.dataset.value; state.knowledgeQuery = state.query; rerender('[data-runtime-input="knowledge-query"]'); }
      else if (action === 'knowledge-source') { var entry = knowledgeEntries[index]; openModal(entry.source, '<p>引用摘录 · ' + entry.title + '</p><div class="source-excerpt">' + E(entry.text) + '</div><p>来源为本地演示文档，用于验证引用交互。</p>'); }
      else if (action === 'new-run') openModal('新建业务任务', field('任务名称', 'title') + '<label>业务要求<textarea class="field" name="requirements" rows="4" maxlength="800" required placeholder="描述任务目标与输出要求"></textarea></label>', 'run', '运行演示');
      else if (action === 'run-detail') { var run = runs[index]; openModal(run.title, '<dl class="runtime-detail-fields"><div><dt>负责人</dt><dd>' + E(run.owner) + '</dd></div><div><dt>状态</dt><dd>已完成演示</dd></div></dl><h3>业务要求</h3><p>' + E(run.requirements) + '</p><div class="profile-insight"><p>演示流程已完成：接收要求 → 创建任务 → 保存结果。此应用尚未接入实际业务执行服务。</p></div>'); }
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
