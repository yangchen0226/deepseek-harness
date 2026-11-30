(function () {
  'use strict';

  var sessions = {};
  var environments = [
    { value: 'sit', label: 'SIT 集成环境（模拟）' },
    { value: 'uat', label: 'UAT 预发布环境（模拟）' },
    { value: 'staging', label: 'Staging 灰度环境（模拟）' }
  ];
  var defectStatuses = ['新建', '处理中', '待验证', '已关闭'];
  var caseModules = ['账号与认证', '客户管理', '订单中心', '库存管理', '数据看板', '权限管理', '报表中心'];

  function C() { return window.DSH_ENTERPRISE_CORE; }
  function E(value) { return C().E(value); }
  function I(name, size) { return C().I(name, size || 16); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function now() { return new Date().toISOString(); }
  function dated(days, hour) { var d = new Date(); d.setDate(d.getDate() - days); d.setHours(hour || 10, 24, 0, 0); return d.toISOString(); }
  function dateText(value) { var d = new Date(value); return isNaN(d.getTime()) ? '—' : (d.getMonth() + 1) + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function envName(value) { var item = environments.filter(function (e) { return e.value === value; })[0]; return item ? item.label : value; }
  function nextId(data, kind, prefix) { data.sequence[kind] += 1; return prefix + '-' + String(data.sequence[kind]).padStart(3, '0'); }
  function button(label, action, id, primary, disabled) { return '<button type="button" class="ent-button' + (primary ? ' ent-button-primary' : '') + '" data-testing-action="' + action + '"' + (id ? ' data-testing-id="' + E(id) + '"' : '') + (disabled ? ' disabled' : '') + '>' + label + '</button>'; }
  function linkButton(label, action, id) { return '<button type="button" class="testing-link" data-testing-action="' + action + '" data-testing-id="' + E(id) + '">' + E(label) + '</button>'; }
  function statusLabel(status) { return ({ pending: '待执行', running: '模拟运行中', passed: '通过', failed: '失败', queued: '排队中', completed: '已完成' })[status] || '未执行'; }
  function tone(status) { return ({ passed: 'green', failed: 'red', running: 'blue', queued: 'orange', completed: 'green', 新建: 'orange', 处理中: 'blue', 待验证: 'purple', 已关闭: 'slate' })[status] || 'slate'; }
  function resultBadge(status) { return C().badge(statusLabel(status), tone(status)); }
  function activeRun(data) { return data.runs.filter(function (r) { return r.status === 'queued' || r.status === 'running'; })[0]; }
  function getCase(data, id) { return data.cases.filter(function (item) { return item.id === id; })[0]; }
  function getPlan(data, id) { return data.plans.filter(function (item) { return item.id === id; })[0]; }
  function getRun(data, id) { return data.runs.filter(function (item) { return item.id === id; })[0]; }
  function summary(run) {
    var passed = run.results.filter(function (r) { return r.status === 'passed'; }).length;
    var failed = run.results.filter(function (r) { return r.status === 'failed'; }).length;
    return { passed: passed, failed: failed, finished: passed + failed, total: run.results.length, percent: run.results.length ? Math.round((passed + failed) / run.results.length * 100) : 0 };
  }
  function latestResult(data, caseId) {
    for (var i = 0; i < data.runs.length; i += 1) {
      var match = data.runs[i].results.filter(function (item) { return item.caseId === caseId && (item.status === 'passed' || item.status === 'failed'); })[0];
      if (match) return { result: match, run: data.runs[i] };
    }
    return null;
  }
  function snapshot(testCase) {
    return { caseId: testCase.id, name: testCase.name, type: testCase.type, module: testCase.module, priority: testCase.priority, address: testCase.address, status: 'pending', duration: 0, failStep: testCase.failStep || 0, failureActual: testCase.failureActual || '', steps: testCase.steps.map(function (step) { return { action: step.action, expected: step.expected, status: 'pending', actual: '', assertions: [] }; }), logs: [] };
  }
  function finishResult(result, stamp) {
    var failStep = result.failStep ? Math.min(result.failStep, result.steps.length) : 0;
    result.status = failStep ? 'failed' : 'passed';
    result.duration = (result.type === 'API' ? 1.2 : 4.3) + result.steps.length * 0.4;
    result.steps.forEach(function (step, index) {
      var fail = index + 1 === failStep;
      step.status = fail ? 'failed' : 'passed';
      step.actual = fail ? result.failureActual || '固定失败样例：实际返回值与预期不一致' : '固定通过样例：' + step.expected;
      step.assertions = [{ name: '步骤 ' + (index + 1) + ' 预期校验', expected: step.expected, actual: step.actual, passed: !fail }];
    });
    result.logs = [
      '[' + dateText(stamp) + '] MOCK 开始用例 ' + result.caseId + ' · ' + result.type,
      '[' + dateText(stamp) + '] MOCK 使用本地固定响应，未发送网络请求或启动浏览器',
      '[' + dateText(stamp) + '] MOCK ' + result.steps.length + ' 个步骤 / ' + result.steps.length + ' 个断言',
      '[' + dateText(stamp) + '] MOCK 结果 ' + (failStep ? 'FAIL · 第 ' + failStep + ' 步断言不匹配' : 'PASS · 所有样例断言匹配')
    ];
    return result;
  }
  function initialData() {
    var specs = [
      ['TC-001', '账号密码登录并获取令牌', 'API', 'P0', '账号与认证', 'POST /api/v1/auth/login', '使用已启用的测试账号 qa.demo', [['提交正确账号与密码', '返回 HTTP 200'], ['校验响应 token 字段', 'token 为非空字符串'], ['携带 token 访问个人信息', '返回当前测试账号资料']]],
      ['TC-002', '客户列表分页与字段校验', 'API', 'P0', '客户管理', 'GET /api/v1/customers?page=1&limit=20', '已准备 48 条客户样例数据', [['请求客户列表第一页', '返回 HTTP 200 与 items 数组'], ['校验分页信息', 'page=1，limit=20，total=48'], ['校验客户基础字段', '每条记录均含 id、name、owner']]],
      ['TC-003', '创建订单与金额计算', 'API', 'P0', '订单中心', 'POST /api/v1/orders', '测试客户可用，商品价格为 199 元', [['提交两件商品的订单', '返回订单创建成功'], ['检查订单应付金额', 'totalAmount=398.00'], ['检查订单初始状态', 'status=PENDING_PAYMENT']]],
      ['TC-004', '订单详情与关联客户一致性', 'API', 'P1', '订单中心', 'GET /api/v1/orders/ORD-2048', '存在订单样例 ORD-2048', [['按订单编号查询', '返回 HTTP 200'], ['校验订单与客户关联', 'customerId 与下单客户一致'], ['检查商品明细', '商品数量、单价与订单快照一致']]],
      ['TC-005', '库存预占不足时拒绝下单', 'API', 'P0', '库存管理', 'POST /api/v1/inventory/reserve', '商品可用库存为 3，申请预占数量为 5', [['读取商品库存', 'available=3'], ['提交预占 5 件申请', '返回库存不足错误码 STOCK_NOT_ENOUGH'], ['检查库存记录未被修改', 'available 仍为 3，reserved=0']], 2, '固定失败样例：返回 HTTP 200，reserved=5，未阻止超量预占'],
      ['TC-006', '登录页校验与成功跳转', 'UI', 'P0', '账号与认证', '/login', '测试浏览器样例使用 1440×900 视口', [['空表单点击登录', '显示必填字段提示'], ['填写正确测试账号', '登录按钮可提交'], ['提交登录表单', '跳转工作台并显示用户名称']]],
      ['TC-007', '客户详情展示与负责人信息', 'UI', 'P1', '客户管理', '/crm/customers/CUS-10284', '存在华东零售集团客户样例', [['打开客户列表并搜索名称', '显示华东零售集团'], ['进入客户详情', '显示联系人、行业与客户阶段'], ['检查负责人展示', '负责人显示为张帆']]],
      ['TC-008', '普通成员不可导出客户资料', 'UI', 'P0', '权限管理', '/crm/customers', '使用角色为普通成员的测试账号', [['使用普通成员身份进入客户页', '可查看已授权客户'], ['检查列表工具栏', '导出客户按钮不可见'], ['直接访问导出地址', '显示无权访问提示']], 2, '固定失败样例：普通成员仍可看到“导出客户”按钮'],
      ['TC-009', '订单列表状态与时间联合筛选', 'UI', 'P1', '订单中心', '/orders', '存在多个状态的订单样例', [['选择待付款状态', '仅展示待付款订单'], ['限定最近七天', '仅展示七天内待付款订单'], ['清空筛选条件', '恢复默认列表并清除选中值']]],
      ['TC-010', '运营看板周期切换', 'UI', 'P2', '数据看板', '/analytics/overview', '存在本周与本月运营样例', [['查看默认本周看板', '指标、趋势与周期标识一致'], ['切换为本月', '全部图表同步更新为本月数据'], ['返回本周', '恢复本周指标且无重复图表']]],
      ['TC-011', '报表导出文件名称与表头', 'API', 'P1', '报表中心', 'GET /api/v1/reports/sales/export', '具备报表导出权限的测试角色', [['请求本月销售报表', '返回文件样例与正确内容类型'], ['检查文件命名', '文件名包含报表名称和统计月份'], ['检查表头与字段', '包含客户、金额、状态与负责人']]],
      ['TC-012', '客户新增表单必填与去重', 'UI', 'P1', '客户管理', '/crm/customers/new', '样例中已存在客户“星河科技”', [['空表单保存', '提示客户名称与负责人必填'], ['填写重复客户名称', '显示客户已存在提示'], ['填写唯一名称并保存', '返回列表且新增记录可检索']]]
    ];
    var data = { sequence: { case: 12, plan: 3, run: 3, defect: 2 }, cases: specs.map(function (row) { return { id: row[0], name: row[1], type: row[2], priority: row[3], module: row[4], address: row[5], precondition: row[6], steps: row[7].map(function (step) { return { action: step[0], expected: step[1] }; }), failStep: row[8] || 0, failureActual: row[9] || '', owner: '张帆', updatedAt: dated(1, 15) }; }), plans: [
      { id: 'PLAN-001', name: '核心链路冒烟测试', description: '登录、客户查询、订单创建与界面入口的发布前检查', environment: 'sit', caseIds: ['TC-001', 'TC-002', 'TC-003', 'TC-006'], owner: '张帆', updatedAt: dated(1, 14) },
      { id: 'PLAN-002', name: '企业业务全量回归', description: '覆盖 API 与 UI 的全量固定样例，含库存和权限失败场景', environment: 'uat', caseIds: specs.map(function (row) { return row[0]; }), owner: '陈宁', updatedAt: dated(0, 9) },
      { id: 'PLAN-003', name: '前端交互与权限验收', description: '客户、订单、看板与成员权限的页面交互检查', environment: 'staging', caseIds: ['TC-006', 'TC-007', 'TC-008', 'TC-009', 'TC-010', 'TC-012'], owner: '李婷', updatedAt: dated(2, 16) }
    ], runs: [], defects: [] };
    [0, 1, 2].forEach(function (index) {
      var plan = data.plans[index], stamp = dated(2 - index, 11);
      data.runs.unshift({ id: 'RUN-' + String(index + 1).padStart(3, '0'), planId: plan.id, planName: plan.name, environment: plan.environment, status: 'completed', startedAt: stamp, completedAt: stamp, initiator: ['张帆', '陈宁', '李婷'][index], results: plan.caseIds.map(function (caseId) { return finishResult(snapshot(getCase(data, caseId)), stamp); }) });
    });
    data.defects = [
      { id: 'BUG-002', title: '普通成员可见客户导出入口', caseId: 'TC-008', runId: 'RUN-003', sourceRuns: ['RUN-003'], module: '权限管理', priority: 'P0', status: '处理中', assignee: '王磊', description: '普通成员身份下导出入口未按权限隐藏，需要同步检查页面与接口访问限制。', expected: '导出客户按钮不可见', actual: '普通成员仍可看到导出客户按钮', assertion: 'TC-008:2', createdAt: dated(0, 11), updatedAt: dated(0, 14) },
      { id: 'BUG-001', title: '订单创建金额精度显示异常', caseId: 'TC-003', runId: 'RUN-001', sourceRuns: ['RUN-001'], module: '订单中心', priority: 'P1', status: '已关闭', assignee: '赵晴', description: '历史样例缺陷，订单金额显示已修复并完成回归。', expected: 'totalAmount=398.00', actual: '历史样例曾显示 398.0000', assertion: 'TC-003:2', createdAt: dated(5, 9), updatedAt: dated(2, 15) }
    ];
    return data;
  }
  function session(ctx) {
    var key = 'dsh-enterprise-testing-' + (ctx.preview ? 'preview-' : '') + ctx.app.id + '-' + (ctx.app.version || 'v1');
    if (!sessions[key]) {
      var fallback = initialData();
      var data = C().load(key, fallback);
      if (!data || !Array.isArray(data.cases) || !Array.isArray(data.plans) || !Array.isArray(data.runs) || !Array.isArray(data.defects)) data = fallback;
      data.sequence = data.sequence || fallback.sequence;
      sessions[key] = { key: key, data: data, view: 'overview', query: '', type: '', module: '', priority: '', result: '', planQuery: '', runQuery: '', runStatus: '', defectQuery: '', defectStatus: '', timer: null, ctx: ctx };
    }
    sessions[key].ctx = ctx;
    return sessions[key];
  }
  function persist(s, successMessage) { var ok = C().save(s.key, s.data); if (ok === false) C().toast('浏览器存储不可用，变更仅在当前页面有效，刷新后不会保留'); else if (successMessage) C().toast(successMessage); return ok; }
  function refresh(s, focus) { s.ctx.rerender(focus); }
  function searchInput(value, name, placeholder) { return '<label class="testing-search">' + I('search-outline', 16) + '<input type="search" id="testing-' + name + '" data-ent-input="testing-' + name + '" data-testing-input="' + name + '" aria-label="' + E(placeholder) + '" placeholder="' + E(placeholder) + '" value="' + E(value) + '"></label>'; }
  function filterSelect(name, label, options, value) { return '<label class="testing-filter"><span class="testing-sr-only">' + E(label) + '</span><select data-testing-filter="' + name + '" aria-label="' + E(label) + '">' + options.map(function (item) { var v = typeof item === 'string' ? item : item.value; var l = typeof item === 'string' ? item : item.label; return '<option value="' + E(v) + '"' + (v === value ? ' selected' : '') + '>' + E(l) + '</option>'; }).join('') + '</select></label>'; }
  function progressCard(data) {
    var run = activeRun(data); if (!run) return '';
    var totals = summary(run), current = run.results.filter(function (result) { return result.status === 'running'; })[0];
    return '<section class="ent-panel testing-live" aria-live="polite"><div class="ent-panel-head"><div><span class="testing-live-dot"></span><h3>' + E(run.planName) + '</h3>' + resultBadge(run.status) + '</div>' + button('查看报告', 'run-detail', run.id) + '</div><div class="testing-live-copy"><span>' + (run.status === 'queued' ? '已加入本地模拟队列，即将开始' : current ? '当前用例：' + E(current.name) : '正在准备下一条固定样例') + '</span><b>' + totals.finished + ' / ' + totals.total + ' 已完成</b></div><div class="testing-progress" role="progressbar" aria-label="模拟执行进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + totals.percent + '"><span style="width:' + totals.percent + '%"></span></div><small>模拟执行，未连接 CI 或真实环境。页面刷新后将继续本地模拟进度。</small></section>';
  }
  function runTable(runs, compact) {
    if (!runs.length) return C().empty('暂无执行记录', '从测试计划启动一次模拟执行，结果会保存在当前浏览器');
    return '<div class="ent-table-wrap"><table class="ent-table testing-table"><thead><tr><th>执行编号 / 计划</th><th>环境</th><th>结果</th>' + (!compact ? '<th>发起人</th>' : '') + '<th>开始时间</th><th>状态</th><th>操作</th></tr></thead><tbody>' + runs.map(function (run) { var totals = summary(run); return '<tr><td><b>' + E(run.id) + '</b><small>' + E(run.planName) + '</small></td><td>' + E(envName(run.environment).replace('（模拟）', '')) + '</td><td><span class="testing-result-count"><i class="is-pass">' + totals.passed + ' 通过</i><i class="is-fail">' + totals.failed + ' 失败</i></span><small>' + totals.finished + ' / ' + totals.total + ' 完成</small></td>' + (!compact ? '<td>' + E(run.initiator) + '</td>' : '') + '<td>' + dateText(run.startedAt) + '</td><td>' + resultBadge(run.status) + '</td><td>' + linkButton('查看报告', 'run-detail', run.id) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function overview(s) {
    var data = s.data, completed = data.runs.filter(function (run) { return run.status === 'completed'; }), results = [];
    completed.forEach(function (run) { results = results.concat(run.results); });
    var passed = results.filter(function (result) { return result.status === 'passed'; }).length;
    var open = data.defects.filter(function (defect) { return defect.status !== '已关闭'; });
    return '<div class="testing-metrics">' + C().metric('测试用例', data.cases.length, data.cases.filter(function (item) { return item.type === 'API'; }).length + ' API · ' + data.cases.filter(function (item) { return item.type === 'UI'; }).length + ' UI', 'blue') + C().metric('已完成模拟执行', completed.length, '全部为本地固定样例', 'purple') + C().metric('样例通过率', (results.length ? Math.round(passed / results.length * 100) : 0) + '%', passed + ' / ' + results.length + ' 条执行结果通过', 'green') + C().metric('待处理缺陷', open.length, open.filter(function (item) { return item.priority === 'P0'; }).length + ' 个 P0 优先级', 'orange') + '</div><div class="testing-overview-grid"><section class="ent-panel"><div class="ent-panel-head"><h3>常用测试计划</h3>' + button('管理计划', 'go-plans') + '</div>' + data.plans.slice(0, 3).map(function (plan) { return '<div class="testing-plan-row"><span class="testing-plan-mark">' + I('flat-list-outline', 18) + '</span><div><b>' + E(plan.name) + '</b><small>' + E(envName(plan.environment)) + ' · ' + plan.caseIds.length + ' 条用例</small></div>' + button(I('play-outline', 14) + ' 模拟执行', 'run-plan', plan.id, false, Boolean(activeRun(data))) + '</div>'; }).join('') + '</section><section class="ent-panel"><div class="ent-panel-head"><h3>模块覆盖</h3><span class="ent-muted">' + caseModules.length + ' 个业务模块</span></div><div class="testing-module-bars">' + caseModules.map(function (module) { var count = data.cases.filter(function (item) { return item.module === module; }).length; return '<div><span>' + E(module) + '</span><i><em style="width:' + Math.max(6, count / data.cases.length * 200) + '%"></em></i><b>' + count + '</b></div>'; }).join('') + '</div></section></div><section class="ent-panel"><div class="ent-panel-head"><h3>最近执行</h3>' + button('全部执行记录', 'go-runs') + '</div>' + runTable(data.runs.slice(0, 5), true) + '</section>';
  }
  function casesView(s) {
    var rows = s.data.cases.filter(function (item) {
      var last = latestResult(s.data, item.id), result = last ? last.result.status : 'pending';
      return (!s.query || [item.id, item.name, item.module, item.owner, item.address].join(' ').toLowerCase().indexOf(s.query.toLowerCase()) >= 0) && (!s.type || item.type === s.type) && (!s.module || item.module === s.module) && (!s.priority || item.priority === s.priority) && (!s.result || result === s.result);
    });
    return '<section class="ent-panel"><div class="ent-toolbar"><div class="ent-actions">' + searchInput(s.query, 'case-search', '搜索用例名称、编号或接口') + filterSelect('type', '用例类型', [{ value: '', label: '全部类型' }, 'API', 'UI'], s.type) + filterSelect('module', '业务模块', [{ value: '', label: '全部模块' }].concat(caseModules), s.module) + filterSelect('priority', '用例优先级', [{ value: '', label: '全部优先级' }, 'P0', 'P1', 'P2'], s.priority) + filterSelect('result', '最近结果', [{ value: '', label: '全部结果' }, { value: 'passed', label: '通过' }, { value: 'failed', label: '失败' }, { value: 'pending', label: '未执行' }], s.result) + '</div>' + button(I('plus-outline', 15) + ' 新增用例', 'new-case', '', true) + '</div><div class="testing-list-summary">共 ' + rows.length + ' 条用例 · 最近结果取各用例最新一次已完成的固定样例</div>' + (rows.length ? '<div class="ent-table-wrap"><table class="ent-table testing-table"><thead><tr><th>用例编号 / 名称</th><th>类型</th><th>业务模块</th><th>优先级</th><th>最近结果</th><th>维护人 / 更新</th><th>操作</th></tr></thead><tbody>' + rows.map(function (item) { var last = latestResult(s.data, item.id); return '<tr><td>' + linkButton(item.id, 'case-detail', item.id) + '<b>' + E(item.name) + '</b><small class="testing-address">' + E(item.address) + '</small></td><td>' + C().badge(item.type, item.type === 'API' ? 'blue' : 'purple') + '</td><td>' + E(item.module) + '</td><td>' + C().badge(item.priority, item.priority === 'P0' ? 'red' : item.priority === 'P1' ? 'orange' : 'slate') + '</td><td>' + (last ? resultBadge(last.result.status) + '<small>' + E(last.run.id) + '</small>' : C().badge('未执行', 'slate')) + '</td><td>' + E(item.owner) + '<small>' + dateText(item.updatedAt) + '</small></td><td><div class="ent-actions">' + linkButton('详情', 'case-detail', item.id) + linkButton('编辑', 'edit-case', item.id) + '</div></td></tr>'; }).join('') + '</tbody></table></div>' : C().empty('没有找到匹配的用例', '调整关键词、模块、类型或优先级后重试')) + '</section>';
  }
  function plansView(s) {
    var plans = s.data.plans.filter(function (plan) { return !s.planQuery || [plan.name, plan.id, plan.description].join(' ').toLowerCase().indexOf(s.planQuery.toLowerCase()) >= 0; });
    return '<section class="ent-panel"><div class="ent-toolbar">' + searchInput(s.planQuery, 'plan-search', '搜索计划名称或编号') + button(I('plus-outline', 15) + ' 新增计划', 'new-plan', '', true) + '</div>' + (plans.length ? '<div class="ent-table-wrap"><table class="ent-table testing-table"><thead><tr><th>计划编号 / 名称</th><th>模拟环境</th><th>关联用例</th><th>最近执行</th><th>负责人</th><th>操作</th></tr></thead><tbody>' + plans.map(function (plan) { var last = s.data.runs.filter(function (run) { return run.planId === plan.id; })[0]; var api = plan.caseIds.filter(function (caseId) { var item = getCase(s.data, caseId); return item && item.type === 'API'; }).length; return '<tr><td><b>' + E(plan.name) + '</b><small>' + E(plan.id) + ' · ' + E(plan.description) + '</small></td><td>' + E(envName(plan.environment)) + '</td><td><b>' + plan.caseIds.length + ' 条</b><small>' + api + ' API / ' + (plan.caseIds.length - api) + ' UI</small></td><td>' + (last ? resultBadge(last.status) + '<small>' + dateText(last.startedAt) + '</small>' : '<span class="ent-muted">尚未执行</span>') + '</td><td>' + E(plan.owner) + '</td><td><div class="ent-actions">' + button('模拟执行', 'run-plan', plan.id, true, Boolean(activeRun(s.data))) + linkButton('详情', 'plan-detail', plan.id) + linkButton('编辑', 'edit-plan', plan.id) + '</div></td></tr>'; }).join('') + '</tbody></table></div>' : C().empty('没有找到测试计划', '调整关键词，或为当前业务创建新的测试计划')) + '</section>';
  }
  function runsView(s) {
    var rows = s.data.runs.filter(function (run) { return (!s.runQuery || [run.id, run.planName, envName(run.environment)].join(' ').toLowerCase().indexOf(s.runQuery.toLowerCase()) >= 0) && (!s.runStatus || run.status === s.runStatus); });
    return '<section class="ent-panel"><div class="ent-toolbar"><div class="ent-actions">' + searchInput(s.runQuery, 'run-search', '搜索执行编号或计划名称') + filterSelect('runStatus', '执行状态', [{ value: '', label: '全部状态' }, { value: 'queued', label: '排队中' }, { value: 'running', label: '模拟运行中' }, { value: 'completed', label: '已完成' }], s.runStatus) + '</div><span class="ent-muted">共 ' + rows.length + ' 条本地记录</span></div>' + runTable(rows, false) + '</section>';
  }
  function defectsView(s) {
    var rows = s.data.defects.filter(function (defect) { return (!s.defectQuery || [defect.id, defect.title, defect.caseId, defect.assignee].join(' ').toLowerCase().indexOf(s.defectQuery.toLowerCase()) >= 0) && (!s.defectStatus || defect.status === s.defectStatus); });
    return '<section class="ent-panel"><div class="ent-toolbar"><div class="ent-actions">' + searchInput(s.defectQuery, 'defect-search', '搜索缺陷、用例或处理人') + filterSelect('defectStatus', '缺陷状态', [{ value: '', label: '全部状态' }].concat(defectStatuses), s.defectStatus) + '</div><span class="ent-muted">从失败用例报告登记缺陷，自动合并重复问题</span></div>' + (rows.length ? '<div class="ent-table-wrap"><table class="ent-table testing-table"><thead><tr><th>缺陷编号 / 标题</th><th>关联用例 / 模块</th><th>优先级</th><th>状态</th><th>处理人</th><th>最近更新</th><th>操作</th></tr></thead><tbody>' + rows.map(function (defect) { return '<tr><td>' + linkButton(defect.id, 'defect-detail', defect.id) + '<b>' + E(defect.title) + '</b><small>来源 ' + E(defect.runId) + '</small></td><td>' + E(defect.caseId) + '<small>' + E(defect.module) + '</small></td><td>' + C().badge(defect.priority, defect.priority === 'P0' ? 'red' : 'orange') + '</td><td>' + C().badge(defect.status, tone(defect.status)) + '</td><td>' + E(defect.assignee) + '</td><td>' + dateText(defect.updatedAt) + '</td><td>' + linkButton('处理缺陷', 'defect-detail', defect.id) + '</td></tr>'; }).join('') + '</tbody></table></div>' : C().empty('没有匹配的缺陷', '调整筛选条件，或在失败执行报告中创建缺陷')) + '</section>';
  }
  function render(ctx) {
    var s = session(ctx), views = { overview: overview, cases: casesView, plans: plansView, runs: runsView, defects: defectsView };
    return '<div class="enterprise-testing"><div class="ent-toolbar testing-page-heading"><div><h2>自动化质量工作台</h2><p>用例管理、计划编排、模拟执行与缺陷跟踪</p></div><div class="ent-actions">' + button(I('plus-outline', 15) + ' 新增用例', 'new-case') + button(I('play-outline', 15) + ' 执行计划', 'choose-plan', '', true, Boolean(activeRun(s.data))) + '</div></div><div class="testing-mock-notice">' + I('info-outline', 16) + '<span><b>模拟执行，未连接 CI 或真实环境</b> · 环境、断言与日志均使用本地固定样例，结果保存在当前浏览器。</span></div>' + C().tabs([{ id: 'overview', label: '总览' }, { id: 'cases', label: '测试用例', count: s.data.cases.length }, { id: 'plans', label: '测试计划', count: s.data.plans.length }, { id: 'runs', label: '执行记录', count: s.data.runs.length }, { id: 'defects', label: '缺陷', count: s.data.defects.filter(function (d) { return d.status !== '已关闭'; }).length }], s.view) + progressCard(s.data) + (views[s.view] || overview)(s) + '</div>';
  }
  function stepsTable(steps, result) { return '<div class="ent-table-wrap"><table class="ent-table testing-steps"><thead><tr><th>步骤</th><th>操作</th><th>预期结果</th>' + (result ? '<th>实际样例 / 断言</th><th>结果</th>' : '') + '</tr></thead><tbody>' + steps.map(function (step, index) { return '<tr><td>' + (index + 1) + '</td><td>' + E(step.action) + '</td><td>' + E(step.expected) + '</td>' + (result ? '<td>' + E(step.actual || '等待模拟执行') + (step.assertions && step.assertions.length ? step.assertions.map(function (assertion) { return '<small>' + E(assertion.name) + '：' + (assertion.passed ? '匹配' : '不匹配') + '</small>'; }).join('') : '') + '</td><td>' + resultBadge(step.status) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  function caseForm(s, item) {
    var existing = item && clone(item);
    var value = existing || { name: '', type: 'API', module: '客户管理', priority: 'P1', address: '', precondition: '', steps: [], owner: '张帆' };
    C().modal({ title: existing ? '编辑测试用例 · ' + existing.id : '新增测试用例', wide: true, submitLabel: '保存用例', body: '<div class="testing-form"><div class="ent-form-grid">' + C().field('用例名称', 'name', value.name, 'text', 'required maxlength="80"') + C().select('用例类型', 'type', ['API', 'UI'], value.type) + C().select('业务模块', 'module', caseModules, value.module) + C().select('优先级', 'priority', ['P0', 'P1', 'P2'], value.priority) + C().field('请求地址 / 页面路径', 'address', value.address, 'text', 'required maxlength="180" placeholder="例如：GET /api/v1/customers 或 /crm/customers"') + C().field('维护人', 'owner', value.owner, 'text', 'required maxlength="30"') + '</div><label class="testing-form-field"><span>前置条件</span><textarea name="precondition" rows="2" maxlength="500" placeholder="账号、测试数据与业务状态">' + E(value.precondition) + '</textarea></label><label class="testing-form-field"><span>测试步骤与预期结果</span><textarea name="steps" rows="6" required maxlength="3000" placeholder="每行一个步骤：操作内容 | 预期结果">' + E(value.steps.map(function (step) { return step.action + ' | ' + step.expected; }).join('\n')) + '</textarea><small>每行填写“操作内容 | 预期结果”，最多 12 步。保存为用例定义，执行仍使用本地固定样例。</small></label></div>', onSubmit: function (form) {
      var name = String(form.get('name') || '').trim(), address = String(form.get('address') || '').trim(), owner = String(form.get('owner') || '').trim();
      var lines = String(form.get('steps') || '').split('\n').map(function (line) { return line.trim(); }).filter(Boolean);
      if (!name || !address || !owner || !lines.length) { C().toast('请补全名称、地址、维护人和测试步骤'); return false; }
      if (lines.length > 12 || lines.some(function (line) { var parts = line.split(/[|｜]/); return parts.length < 2 || !parts[0].trim() || !parts.slice(1).join('|').trim(); })) { C().toast('每行请填写“操作 | 预期结果”，最多 12 步'); return false; }
      var record = Object.assign({}, existing || {}, { id: existing ? existing.id : nextId(s.data, 'case', 'TC'), name: name, type: String(form.get('type')), module: String(form.get('module')), priority: String(form.get('priority')), address: address, owner: owner, precondition: String(form.get('precondition') || '').trim(), steps: lines.map(function (line) { var parts = line.split(/[|｜]/); return { action: parts.shift().trim(), expected: parts.join('|').trim() }; }), updatedAt: now() });
      if (existing) s.data.cases[s.data.cases.findIndex(function (testCase) { return testCase.id === existing.id; })] = record; else s.data.cases.unshift(record);
      persist(s, existing ? '用例定义已更新，下次模拟执行使用新版步骤' : '测试用例已保存'); s.view = 'cases'; C().closeModal(); refresh(s, '[data-testing-action="edit-case"][data-testing-id="' + record.id + '"]');
    } });
  }
  function caseDetail(s, id) {
    var item = getCase(s.data, id); if (!item) return;
    var last = latestResult(s.data, id);
    C().modal({ title: item.id + ' · ' + item.name, wide: true, submitLabel: '编辑用例', body: '<div class="testing-detail-meta">' + C().badge(item.type, 'blue') + C().badge(item.priority, 'orange') + '<span>' + E(item.module) + '</span><span>维护人 ' + E(item.owner) + '</span>' + (last ? resultBadge(last.result.status) : C().badge('未执行', 'slate')) + '</div><dl class="testing-details"><div><dt>请求地址 / 页面</dt><dd><code>' + E(item.address) + '</code></dd></div><div><dt>前置条件</dt><dd>' + E(item.precondition || '无额外前置条件') + '</dd></div><div><dt>最近执行</dt><dd>' + (last ? E(last.run.id) + ' · ' + dateText(last.run.startedAt) + ' · ' + E(envName(last.run.environment)) : '尚未加入模拟执行') + '</dd></div></dl><h3 class="testing-modal-section-title">步骤与预期</h3>' + stepsTable(item.steps, false), onSubmit: function () { C().closeModal(); caseForm(s, item); } });
  }
  function planForm(s, plan) {
    var value = plan || { name: '', description: '', environment: 'sit', owner: '张帆', caseIds: [] };
    C().modal({ title: plan ? '编辑测试计划 · ' + plan.id : '新增测试计划', wide: true, submitLabel: '保存计划', body: '<div class="testing-form"><div class="ent-form-grid">' + C().field('计划名称', 'name', value.name, 'text', 'required maxlength="80"') + C().select('模拟环境', 'environment', environments, value.environment) + C().field('负责人', 'owner', value.owner, 'text', 'required maxlength="30"') + C().field('计划说明', 'description', value.description, 'text', 'maxlength="160"') + '</div><div class="testing-form-field"><span>关联测试用例</span><small>选择至少一条用例，执行时将保存当前步骤快照；所有环境均为模拟标识。</small><div class="testing-case-picker">' + s.data.cases.map(function (item) { return '<label><input type="checkbox" name="caseIds" value="' + E(item.id) + '"' + (value.caseIds.indexOf(item.id) >= 0 ? ' checked' : '') + '><span><b>' + E(item.id) + ' · ' + E(item.name) + '</b><small>' + E(item.module) + ' · ' + E(item.type) + ' · ' + E(item.priority) + '</small></span></label>'; }).join('') + '</div></div></div>', onSubmit: function (form) {
      var name = String(form.get('name') || '').trim(), owner = String(form.get('owner') || '').trim(), ids = form.getAll('caseIds').filter(function (caseId) { return Boolean(getCase(s.data, String(caseId))); }).map(String);
      if (!name || !owner || !ids.length) { C().toast('请填写计划名称、负责人并选择至少一条用例'); return false; }
      var record = { id: plan ? plan.id : nextId(s.data, 'plan', 'PLAN'), name: name, description: String(form.get('description') || '').trim(), environment: String(form.get('environment')), owner: owner, caseIds: ids, updatedAt: now() };
      if (plan) s.data.plans[s.data.plans.findIndex(function (item) { return item.id === plan.id; })] = record; else s.data.plans.unshift(record);
      persist(s, '测试计划已保存'); s.view = 'plans'; C().closeModal(); refresh(s, '[data-testing-action="run-plan"][data-testing-id="' + record.id + '"]');
    } });
  }
  function planDetail(s, id) {
    var plan = getPlan(s.data, id); if (!plan) return;
    C().modal({ title: plan.name, wide: true, submitLabel: activeRun(s.data) ? undefined : '模拟执行此计划', body: '<div class="testing-detail-meta"><span>' + E(plan.id) + '</span><span>' + E(envName(plan.environment)) + '</span><span>负责人 ' + E(plan.owner) + '</span></div><p>' + E(plan.description) + '</p><div class="testing-mock-notice">模拟执行，未连接 CI 或真实环境。采用当前用例定义与本地固定响应。</div><div class="ent-table-wrap"><table class="ent-table testing-table"><thead><tr><th>用例</th><th>类型</th><th>模块</th><th>优先级</th><th>步骤</th></tr></thead><tbody>' + plan.caseIds.map(function (caseId) { var item = getCase(s.data, caseId); return item ? '<tr><td><b>' + E(item.id) + '</b><small>' + E(item.name) + '</small></td><td>' + E(item.type) + '</td><td>' + E(item.module) + '</td><td>' + E(item.priority) + '</td><td>' + item.steps.length + '</td></tr>' : ''; }).join('') + '</tbody></table></div>', onSubmit: activeRun(s.data) ? undefined : function () { C().closeModal(); startRun(s, plan.id); } });
  }
  function schedule(s) {
    if (s.timer || !activeRun(s.data)) return;
    s.timer = window.setTimeout(function () {
      s.timer = null;
      var run = activeRun(s.data); if (!run) return;
      if (run.status === 'queued') run.status = 'running';
      else {
        var running = run.results.filter(function (result) { return result.status === 'running'; })[0];
        if (running) finishResult(running, now());
      }
      var next = run.results.filter(function (result) { return result.status === 'pending'; })[0];
      if (next) next.status = 'running';
      else if (!run.results.some(function (result) { return result.status === 'running'; })) { run.status = 'completed'; run.completedAt = now(); }
      var totals = summary(run);
      persist(s, run.status === 'completed' ? '模拟执行完成：' + totals.passed + ' 通过，' + totals.failed + ' 失败' : ''); refresh(s);
      if (run.status !== 'completed') schedule(s);
    }, 850);
  }
  function startRun(s, planId) {
    if (activeRun(s.data)) { C().toast('已有模拟执行正在进行，请等待完成'); return; }
    var plan = getPlan(s.data, planId); if (!plan) return;
    var cases = plan.caseIds.map(function (caseId) { return getCase(s.data, caseId); }).filter(Boolean);
    if (!cases.length) { C().toast('请先为计划关联测试用例'); return; }
    var run = { id: nextId(s.data, 'run', 'RUN'), planId: plan.id, planName: plan.name, environment: plan.environment, status: 'queued', startedAt: now(), completedAt: '', initiator: '张帆', results: cases.map(snapshot) };
    s.data.runs.unshift(run); persist(s); s.view = 'runs'; s.runQuery = ''; s.runStatus = ''; refresh(s); schedule(s);
  }
  function choosePlan(s) {
    C().modal({ title: '选择测试计划', submitLabel: '加入模拟队列', body: '<p>模拟执行使用本地样例，不会请求真实接口或启动浏览器。</p>' + C().select('测试计划', 'plan', s.data.plans.map(function (plan) { return { value: plan.id, label: plan.name + ' · ' + plan.caseIds.length + ' 用例 · ' + envName(plan.environment) }; }), s.data.plans[0] && s.data.plans[0].id), onSubmit: function (form) { C().closeModal(); startRun(s, String(form.get('plan'))); } });
  }
  function linkedDefect(data, run, result) {
    var assertion = result.caseId + ':' + result.failStep;
    return data.defects.filter(function (defect) { return defect.caseId === result.caseId && ((defect.sourceRuns || [defect.runId]).indexOf(run.id) >= 0 || (defect.status !== '已关闭' && defect.assertion === assertion)); })[0];
  }
  function createDefect(s, run, caseId) {
    var result = run.results.filter(function (item) { return item.caseId === caseId && item.status === 'failed'; })[0];
    if (!result) { C().toast('请选择已完成且失败的用例'); return false; }
    var existing = linkedDefect(s.data, run, result);
    if (existing) {
      existing.sourceRuns = existing.sourceRuns || [existing.runId];
      if (existing.sourceRuns.indexOf(run.id) < 0) existing.sourceRuns.push(run.id);
      persist(s, '已关联现有缺陷 ' + existing.id + '，没有重复创建'); return existing;
    }
    var step = result.steps.filter(function (item) { return item.status === 'failed'; })[0];
    var defect = { id: nextId(s.data, 'defect', 'BUG'), title: result.name + ' · 断言失败', caseId: result.caseId, runId: run.id, sourceRuns: [run.id], module: result.module, priority: result.priority, status: '新建', assignee: '未分配', description: '来自 ' + run.id + ' 的固定失败样例。请根据步骤、预期和实际样例跟踪问题；此记录不代表真实环境存在缺陷。', expected: step.expected, actual: step.actual, assertion: result.caseId + ':' + result.failStep, createdAt: now(), updatedAt: now() };
    s.data.defects.unshift(defect); persist(s, '已创建缺陷 ' + defect.id); return defect;
  }
  function runReport(s, id) {
    var run = getRun(s.data, id); if (!run) return;
    var totals = summary(run), failures = run.results.filter(function (result) { return result.status === 'failed'; });
    var choices = failures.filter(function (result) { return !linkedDefect(s.data, run, result); });
    var body = '<div class="testing-detail-meta"><span>' + E(run.id) + '</span><span>' + E(run.planName) + '</span>' + resultBadge(run.status) + '<span>' + E(envName(run.environment)) + '</span></div><div class="testing-mock-notice"><b>模拟执行报告</b> · 未连接 CI 或真实环境，以下步骤、断言与日志均为固定演示数据。</div><div class="testing-report-metrics">' + C().metric('总用例', totals.total, totals.finished + ' 已完成', 'blue') + C().metric('通过', totals.passed, '固定通过样例', 'green') + C().metric('失败', totals.failed, '可登记缺陷', 'orange') + '</div><div class="testing-list-summary">开始 ' + dateText(run.startedAt) + ' · ' + (run.completedAt ? '完成 ' + dateText(run.completedAt) : '本地模拟进行中，关闭后可查看进度') + ' · 发起人 ' + E(run.initiator) + '</div><div class="testing-report-cases">' + run.results.map(function (result) { var defect = linkedDefect(s.data, run, result); return '<details class="testing-report-case"' + (result.status === 'failed' ? ' open' : '') + '><summary><span><b>' + E(result.caseId) + ' · ' + E(result.name) + '</b><small>' + E(result.type) + ' · ' + E(result.module) + (result.duration ? ' · 样例耗时 ' + result.duration.toFixed(1) + 's' : '') + '</small></span>' + resultBadge(result.status) + '</summary><div class="testing-report-body">' + (defect ? '<p class="testing-existing-defect">已关联 ' + E(defect.id) + ' · ' + E(defect.status) + ' · ' + E(defect.assignee) + '</p>' : result.status === 'failed' ? '<p class="testing-existing-defect">尚未登记缺陷，可在报告底部选择这条失败用例创建。</p>' : '') + stepsTable(result.steps, true) + '<h4>模拟执行日志</h4><pre>' + E((result.logs.length ? result.logs : ['MOCK 等待本地模拟执行，尚无步骤结果']).join('\n')) + '</pre></div></details>'; }).join('') + '</div>' + (choices.length ? '<div class="testing-defect-create">' + C().select('从失败用例创建缺陷', 'failedCase', choices.map(function (result) { return { value: result.caseId, label: result.caseId + ' · ' + result.name }; }), choices[0].caseId) + '<small>同一次失败或相同未关闭问题会关联现有缺陷，避免重复创建。</small></div>' : failures.length ? '<p class="testing-existing-defect">全部失败用例均已关联缺陷，可在“缺陷”页更新处理状态。</p>' : '');
    C().modal({ title: '执行报告 · ' + run.id, wide: true, body: body, submitLabel: choices.length ? '创建缺陷' : undefined, onSubmit: choices.length ? function (form) { var created = createDefect(s, run, String(form.get('failedCase'))); if (!created) return false; C().closeModal(); s.view = 'defects'; s.defectQuery = ''; s.defectStatus = ''; refresh(s, '[data-testing-action="defect-detail"][data-testing-id="' + created.id + '"]'); } : undefined });
  }
  function defectDetail(s, id) {
    var defect = s.data.defects.filter(function (item) { return item.id === id; })[0]; if (!defect) return;
    C().modal({ title: defect.id + ' · ' + defect.title, wide: true, submitLabel: '保存处理状态', body: '<div class="testing-detail-meta">' + C().badge(defect.priority, 'red') + '<span>' + E(defect.module) + '</span><span>用例 ' + E(defect.caseId) + '</span><span>来源 ' + E((defect.sourceRuns || [defect.runId]).join('、')) + '</span></div><div class="ent-form-grid">' + C().select('处理状态', 'status', defectStatuses, defect.status) + C().field('处理人', 'assignee', defect.assignee, 'text', 'required maxlength="30"') + '</div><dl class="testing-details"><div><dt>问题说明</dt><dd>' + E(defect.description) + '</dd></div><div><dt>预期结果</dt><dd>' + E(defect.expected) + '</dd></div><div><dt>实际固定样例</dt><dd>' + E(defect.actual) + '</dd></div><div><dt>创建 / 更新</dt><dd>' + dateText(defect.createdAt) + ' / ' + dateText(defect.updatedAt) + '</dd></div></dl><p class="ent-muted">此缺陷来自本地模拟执行，用于验证问题登记、指派与关闭流程。</p>', onSubmit: function (form) { var assignee = String(form.get('assignee') || '').trim(); if (!assignee) { C().toast('请填写处理人'); return false; } defect.status = String(form.get('status')); defect.assignee = assignee; defect.updatedAt = now(); persist(s, '缺陷处理状态已保存'); C().closeModal(); refresh(s, '[data-testing-action="defect-detail"][data-testing-id="' + defect.id + '"]'); } });
  }
  function bind(ctx) {
    var s = session(ctx), main = document.getElementById('main-content'); if (!main) return;
    var root = main.querySelector('.enterprise-testing'); if (!root || root.dataset.testingBound) { schedule(s); return; }
    root.dataset.testingBound = 'true';
    root.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-ent-view]');
      if (tab && root.contains(tab)) { s.view = tab.dataset.entView; refresh(s, '[data-ent-view="' + s.view + '"]'); return; }
      var target = event.target.closest('[data-testing-action]'); if (!target || !root.contains(target)) return;
      var action = target.dataset.testingAction, id = target.dataset.testingId;
      if (action === 'new-case') caseForm(s);
      else if (action === 'edit-case') caseForm(s, getCase(s.data, id));
      else if (action === 'case-detail') caseDetail(s, id);
      else if (action === 'new-plan') planForm(s);
      else if (action === 'edit-plan') planForm(s, getPlan(s.data, id));
      else if (action === 'plan-detail') planDetail(s, id);
      else if (action === 'choose-plan') choosePlan(s);
      else if (action === 'run-plan') startRun(s, id);
      else if (action === 'run-detail') runReport(s, id);
      else if (action === 'defect-detail') defectDetail(s, id);
      else if (action === 'go-plans' || action === 'go-runs') { s.view = action === 'go-plans' ? 'plans' : 'runs'; refresh(s, '[data-ent-view="' + s.view + '"]'); }
    });
    function updateSearch(event) {
      var names = { 'case-search': 'query', 'plan-search': 'planQuery', 'run-search': 'runQuery', 'defect-search': 'defectQuery' }, target = event.target;
      if (event.isComposing || !target.dataset.testingInput || !names[target.dataset.testingInput]) return;
      s[names[target.dataset.testingInput]] = target.value; refresh(s);
    }
    root.addEventListener('input', updateSearch);
    root.addEventListener('compositionend', updateSearch);
    root.addEventListener('change', function (event) { var key = event.target.dataset.testingFilter; if (['type', 'module', 'priority', 'result', 'runStatus', 'defectStatus'].indexOf(key) < 0) return; s[key] = event.target.value; refresh(s, '[data-testing-filter="' + key + '"]'); });
    schedule(s);
  }
  window.DSH_ENTERPRISE_APPS = window.DSH_ENTERPRISE_APPS || {};
  window.DSH_ENTERPRISE_APPS['testing-platform'] = { render: render, bind: bind };
}());
