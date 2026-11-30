(function () {
  'use strict';

  var registry = window.DSH_ENTERPRISE_APPS = window.DSH_ENTERPRISE_APPS || {};
  var session = null;
  var state = freshState();
  var stages = ['需求确认', '方案沟通', '商务谈判', '合同签约', '赢单', '输单'];
  var customerStatuses = ['潜在客户', '意向客户', '合作客户', '暂缓跟进'];
  var owners = ['张帆', '李婷', '王磊', '陈敏'];
  var industries = ['零售消费', '科技互联网', '智能制造', '金融服务', '专业服务', '医疗健康'];

  function C() { return window.DSH_ENTERPRISE_CORE; }
  function E(value) { return C().E(value); }
  function I(name, size) { return C().I(name, size || 16); }
  function freshState() { return { view: 'overview', customerId: '', customerQuery: '', industry: '', customerStatus: '', customerOwner: '', dealQuery: '', dealOwner: '', dealStage: '', pipelineView: 'board', taskFilter: 'open', taskOwner: '' }; }
  function uid(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function now() { return new Date().toISOString(); }
  function today() { var date = new Date(); return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0'); }
  function dateText(value) { if (!value) return '未设置'; var date = new Date(String(value).length === 10 ? value + 'T12:00:00' : value); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }); }
  function datetimeText(value) { var date = new Date(value); return Number.isNaN(date.getTime()) ? value : date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }); }
  function money(value) { return '¥' + Number(value || 0).toLocaleString('zh-CN', { maximumFractionDigits: 0 }); }
  function moneyShort(value) { return Number(value || 0) >= 10000 ? '¥' + (Number(value) / 10000).toLocaleString('zh-CN', { maximumFractionDigits: 1 }) + '万' : money(value); }
  function isOpen(deal) { return deal.stage !== '赢单' && deal.stage !== '输单'; }
  function customer(id) { return session.data.customers.filter(function (item) { return item.id === id; })[0]; }
  function opportunity(id) { return session.data.opportunities.filter(function (item) { return item.id === id; })[0]; }
  function task(id) { return session.data.tasks.filter(function (item) { return item.id === id; })[0]; }
  function tasksFor(id) { return session.data.tasks.filter(function (item) { return item.customerId === id; }); }
  function dealsFor(id) { return session.data.opportunities.filter(function (item) { return item.customerId === id; }); }
  function statusTone(value) { return value === '合作客户' || value === '赢单' ? 'green' : value === '暂缓跟进' || value === '输单' ? 'slate' : value === '合同签约' || value === '商务谈判' ? 'purple' : value === '意向客户' || value === '方案沟通' ? 'orange' : 'blue'; }
  function badge(text, tone) { return C().badge(text, tone || statusTone(text)); }
  function action(label, name, extra, primary) { return '<button type="button" class="ent-button' + (primary ? ' ent-button-primary' : '') + '" data-crm-action="' + name + '" ' + (extra || '') + '>' + label + '</button>'; }
  function link(label, name, id) { return '<button type="button" class="ent-link ent-crm-link" data-crm-action="' + name + '" data-id="' + E(id) + '">' + E(label) + '</button>'; }
  function optionList(options, selected, empty) { return (empty == null ? '' : '<option value="">' + E(empty) + '</option>') + options.map(function (option) { var value = typeof option === 'object' ? option.value : option; var label = typeof option === 'object' ? option.label : option; return '<option value="' + E(value) + '"' + (String(value) === String(selected) ? ' selected' : '') + '>' + E(label) + '</option>'; }).join(''); }
  function customerOptions() { return session.data.customers.map(function (item) { return { value: item.id, label: item.name }; }); }
  function addActivity(data, customerId, title, content, type, opportunityId) { data.activities.unshift({ id: uid('activity'), customerId: customerId, opportunityId: opportunityId || '', title: title, content: content || '', type: type || 'note', at: now(), owner: '张帆' }); }
  function commit(mutator, success) {
    var previous = JSON.parse(JSON.stringify(session.data));
    mutator(session.data);
    if (C().save(session.key, session.data) === false) { session.data = previous; return false; }
    if (success) C().toast(success);
    return true;
  }
  function rerender(selector) { session.ctx.rerender(selector); }
  function finish(mutator, success) { if (!commit(mutator, success)) return false; C().closeModal(); rerender(); return true; }
  function formError(form, text) { var node = form.querySelector('.ent-form-error'); if (node) { node.hidden = false; node.textContent = text; } return false; }
  function textarea(label, name, value, placeholder, required) { return '<label class="ent-field ent-crm-textarea">' + E(label) + '<textarea class="field" name="' + E(name) + '" rows="3" maxlength="2000" ' + (required ? 'required ' : '') + 'placeholder="' + E(placeholder || '') + '">' + E(value || '') + '</textarea></label>'; }

  function initialData() {
    var rows = [
      ['华东零售集团', '零售消费', '上海', '500–1000人', '合作客户', '张帆', 'A级', '通过连锁门店数字化项目认识，关注会员运营与数据协同', ['零售连锁', '数字化转型']],
      ['星河科技', '科技互联网', '杭州', '100–500人', '意向客户', '王磊', 'A级', '正在评估 AI 客服和企业知识检索方案', ['AI 应用', '高意向']],
      ['远景智能制造', '智能制造', '苏州', '1000人以上', '意向客户', '张帆', 'A级', '希望打通售后知识与生产现场问题处理流程', ['知识管理', '多工厂']],
      ['云帆金融', '金融服务', '深圳', '500–1000人', '潜在客户', '陈敏', 'B级', '关注数据权限、合规审查和私有化部署', ['合规要求', '私有部署']],
      ['青禾品牌管理', '专业服务', '上海', '50–100人', '合作客户', '李婷', 'B级', '已签约运营分析产品，正在沟通续费与扩容', ['已签约', '续费机会']],
      ['明远医疗', '医疗健康', '北京', '100–500人', '潜在客户', '陈敏', 'B级', '初步了解客户服务与院内知识管理场景', ['知识库', '需求调研']],
      ['森屿生活', '零售消费', '成都', '100–500人', '意向客户', '李婷', 'B级', '拟先在电商客服团队试点，再扩展至门店', ['电商客服', '试点中']],
      ['北辰数据', '科技互联网', '北京', '50–100人', '暂缓跟进', '王磊', 'C级', '预算调整，约定下季度重新评估', ['预算待定']]
    ];
    var contacts = [['徐敏', '数字化负责人'], ['陈澄', '客户服务总监'], ['赵海', '信息化经理'], ['吴卓', '采购经理'], ['林蕾', '运营负责人'], ['周祺', '信息科主任'], ['何嘉', '电商负责人'], ['许文', 'CEO']];
    var customers = rows.map(function (row, index) { return { id: 'crm-customer-' + (index + 1), name: row[0], industry: row[1], city: row[2], size: row[3], status: row[4], owner: row[5], level: row[6], notes: row[7], tags: row[8], website: '', source: index % 2 ? '活动获客' : '客户转介绍', createdAt: '2026-10-' + String(index + 10).padStart(2, '0') + 'T09:00:00Z', contacts: [{ id: 'contact-' + index, name: contacts[index][0], role: contacts[index][1], phone: '1380000' + String(1000 + index), email: 'contact' + (index + 1) + '@example.com', primary: true }] }; });
    var deals = [
      [0, '会员运营智能化平台', '商务谈判', 380000, 75, '2026-12-15', '张帆', '企业应用平台', '方案已获业务负责人认可，等待采购确认预算'],
      [1, 'AI 客服与知识服务试点', '方案沟通', 180000, 50, '2026-12-20', '王磊', '企业知识服务', '需要提供客服场景演示及验收口径'],
      [2, '多工厂售后知识协同', '需求确认', 560000, 30, '2027-01-20', '张帆', '企业知识服务', '安排工厂调研，确定首期范围与部署方式'],
      [3, '合规审阅工作台', '需求确认', 260000, 25, '2027-01-15', '陈敏', '企业应用平台', '需核实数据隔离与审计要求'],
      [4, '运营分析平台年度续费', '合同签约', 120000, 90, '2026-11-30', '李婷', '运营分析服务', '客户已确认续费，法务审核合同中'],
      [6, '电商客服流程改造', '方案沟通', 150000, 45, '2026-12-25', '李婷', '企业应用平台', '已完成试点调研，等待反馈'],
      [4, '运营分析平台首期建设', '赢单', 220000, 100, '2026-10-25', '李婷', '运营分析服务', '已完成首期签约与交付']
    ];
    var opportunities = deals.map(function (row, index) { return { id: 'crm-deal-' + (index + 1), customerId: customers[row[0]].id, name: row[1], stage: row[2], amount: row[3], probability: row[4], closeDate: row[5], owner: row[6], product: row[7], notes: row[8], createdAt: '2026-11-01T09:00:00Z' }; });
    var taskRows = [
      [0, 0, '确认采购流程与付款节点', '2026-11-25', '张帆', '高', '电话沟通', '待完成', '与徐敏确认采购节点和合同主体'],
      [1, 1, '发送客服场景演示方案', '2026-11-26', '王磊', '高', '方案演示', '待完成', '补充知识引用与人工转接流程'],
      [2, 2, '预约工厂需求调研', '2026-11-27', '张帆', '中', '客户拜访', '待完成', '安排现场及线上调研两种方式'],
      [4, 4, '跟进续费合同审核', '2026-11-24', '李婷', '高', '商务跟进', '待完成', '法务审核意见待回收'],
      [3, 3, '整理合规与安全需求清单', '2026-11-28', '陈敏', '中', '需求调研', '待完成', ''],
      [6, 5, '完成客服试点复盘', '2026-11-22', '李婷', '中', '客户拜访', '已完成', '试点反馈良好，进入方案沟通']
    ];
    var tasks = taskRows.map(function (row, index) { return { id: 'crm-task-' + (index + 1), customerId: customers[row[0]].id, opportunityId: opportunities[row[1]].id, title: row[2], dueDate: row[3], owner: row[4], priority: row[5], type: row[6], status: row[7], notes: row[8] }; });
    var activities = [
      { id: 'crm-activity-1', customerId: customers[0].id, opportunityId: opportunities[0].id, title: '完成方案沟通', content: '客户认可会员分群与数据协同方案，采购阶段重点关注付款周期和上线计划', type: 'meeting', at: '2026-11-24T07:30:00Z', owner: '张帆' },
      { id: 'crm-activity-2', customerId: customers[1].id, opportunityId: opportunities[1].id, title: '客户需求访谈', content: '客服团队约 30 人，需要对接现有知识库并保留原始资料引用', type: 'note', at: '2026-11-23T03:00:00Z', owner: '王磊' },
      { id: 'crm-activity-3', customerId: customers[4].id, opportunityId: opportunities[4].id, title: '收到续费意向确认', content: '客户确认年度续费范围，申请增加 20 个使用席位', type: 'deal', at: '2026-11-23T02:00:00Z', owner: '李婷' },
      { id: 'crm-activity-4', customerId: customers[6].id, opportunityId: opportunities[5].id, title: '已完成：客服试点复盘', content: '试点反馈良好，进入方案沟通', type: 'task', at: '2026-11-22T08:30:00Z', owner: '李婷' }
    ];
    return { schema: 1, customers: customers, opportunities: opportunities, tasks: tasks, activities: activities };
  }
  function ensure(ctx) {
    var key = 'dsh-enterprise-crm-' + (ctx.app.id || 'crm-suite') + (ctx.preview ? '-preview' : '');
    if (!session || session.key !== key) { var data = C().load(key, initialData()); if (!data || !Array.isArray(data.customers) || !Array.isArray(data.opportunities) || !Array.isArray(data.tasks) || !Array.isArray(data.activities)) data = initialData(); session = { key: key, data: data, ctx: ctx }; state = freshState(); }
    session.ctx = ctx;
  }

  function overview() {
    var data = session.data;
    var openDeals = data.opportunities.filter(isOpen);
    var pipelineAmount = openDeals.reduce(function (sum, item) { return sum + item.amount; }, 0);
    var weighted = openDeals.reduce(function (sum, item) { return sum + item.amount * item.probability / 100; }, 0);
    var won = data.opportunities.filter(function (item) { return item.stage === '赢单'; }).reduce(function (sum, item) { return sum + item.amount; }, 0);
    var openTasks = data.tasks.filter(function (item) { return item.status !== '已完成'; }).sort(function (a, b) { return a.dueDate.localeCompare(b.dueDate); });
    return '<div class="ent-toolbar"><div><h2>销售总览</h2><p>从客户关系到成交进展，掌握团队的每一个销售机会</p></div><div class="ent-actions">' + action(I('plus-outline') + ' 新增客户', 'new-customer') + action(I('goal-outline') + ' 新建商机', 'new-deal', '', true) + '</div></div>' +
      '<div class="ent-metrics">' + C().metric('活跃商机总额', moneyShort(pipelineAmount), openDeals.length + ' 个推进中的商机', 'blue') + C().metric('加权预计收入', moneyShort(weighted), '按商机金额 × 成交概率计算', 'purple') + C().metric('已赢单金额', moneyShort(won), data.opportunities.filter(function (item) { return item.stage === '赢单'; }).length + ' 个已成交商机', 'green') + C().metric('待完成任务', String(openTasks.length), openTasks.filter(function (item) { return item.dueDate < today(); }).length + ' 项已逾期 · ' + data.customers.length + ' 家客户', 'orange') + '</div>' +
      '<div class="ent-grid-2"><section class="ent-panel"><div class="ent-panel-head"><h3>商机阶段金额</h3>' + action('查看管道 ' + I('chevron-right-outline', 13), 'view-pipeline') + '</div><div class="ent-crm-stage-chart">' + stages.slice(0, 4).map(function (stage, index) { var group = openDeals.filter(function (item) { return item.stage === stage; }); var amount = group.reduce(function (sum, item) { return sum + item.amount; }, 0); return '<button type="button" data-crm-action="filter-stage" data-stage="' + stage + '"><span>' + stage + '<small>' + group.length + ' 个商机</small></span><i><em style="width:' + Math.max(2, amount / Math.max(1, pipelineAmount) * 100) + '%;--crm-stage-index:' + index + '"></em></i><b>' + moneyShort(amount) + '</b></button>'; }).join('') + '</div><div class="ent-crm-chart-foot"><span>总管道金额 ' + money(pipelineAmount) + '</span><span>仅统计推进中的商机</span></div></section>' +
      '<section class="ent-panel"><div class="ent-panel-head"><h3>近期跟进任务</h3>' + action('查看全部 ' + I('chevron-right-outline', 13), 'view-tasks') + '</div><div class="ent-crm-task-preview">' + (openTasks.length ? openTasks.slice(0, 4).map(taskRow).join('') : C().empty('跟进任务已全部完成', '新增任务，安排下一次客户沟通')) + '</div></section></div>' +
      '<section class="ent-panel"><div class="ent-panel-head"><h3>重点商机</h3><span class="ent-muted">按预计成交金额排序</span></div>' + dealTable(openDeals.slice().sort(function (a, b) { return b.amount - a.amount; }).slice(0, 5)) + '</section><section class="ent-panel"><div class="ent-panel-head"><h3>最近客户动态</h3><span class="ent-muted">客户、商机与任务的最新进展</span></div>' + timeline(data.activities.slice(0, 5), true) + '</section>';
  }
  function filteredCustomers() { return session.data.customers.filter(function (item) { return (!state.customerQuery || [item.name, item.city, item.industry, item.owner].concat(item.contacts.map(function (contact) { return contact.name; })).join(' ').toLowerCase().indexOf(state.customerQuery.toLowerCase()) >= 0) && (!state.industry || item.industry === state.industry) && (!state.customerStatus || item.status === state.customerStatus) && (!state.customerOwner || item.owner === state.customerOwner); }); }
  function customerList() {
    var list = filteredCustomers();
    return '<div class="ent-toolbar"><div><h2>客户管理</h2><p>沉淀企业资料、关键联系人与完整跟进历史</p></div>' + action(I('plus-outline') + ' 新增客户', 'new-customer', '', true) + '</div><section class="ent-panel"><div class="ent-filter-bar"><label class="ent-search ent-crm-search">' + I('search-outline') + '<input id="crm-customer-search" data-ent-input="crm-customer-search" type="search" data-crm-input="customerQuery" placeholder="搜索客户、联系人、城市" aria-label="搜索客户" value="' + E(state.customerQuery) + '"></label><select class="ent-select" data-crm-filter="industry" aria-label="筛选客户行业">' + optionList(industries, state.industry, '全部行业') + '</select><select class="ent-select" data-crm-filter="customerStatus" aria-label="筛选客户状态">' + optionList(customerStatuses, state.customerStatus, '全部状态') + '</select><select class="ent-select" data-crm-filter="customerOwner" aria-label="筛选客户负责人">' + optionList(owners, state.customerOwner, '全部负责人') + '</select>' + action('重置', 'reset-customers') + '</div>' +
      (list.length ? '<div class="ent-table-wrap"><table class="ent-table ent-crm-customer-table"><thead><tr><th>客户名称</th><th>行业 / 所在地</th><th>客户状态</th><th>主要联系人</th><th>活跃商机金额</th><th>负责人</th><th>操作</th></tr></thead><tbody>' + list.map(function (item) { var contact = item.contacts.filter(function (person) { return person.primary; })[0] || item.contacts[0]; var amount = dealsFor(item.id).filter(isOpen).reduce(function (sum, deal) { return sum + deal.amount; }, 0); return '<tr><td><div class="ent-person"><span class="ent-avatar">' + E(item.name.slice(0, 1)) + '</span><div>' + link(item.name, 'customer-detail', item.id) + '<small>' + E(item.level + ' · ' + item.size) + '</small></div></div></td><td>' + E(item.industry) + '<small>' + E(item.city) + '</small></td><td>' + badge(item.status) + '</td><td>' + E(contact ? contact.name : '待添加') + '<small>' + E(contact ? contact.role : '') + '</small></td><td class="ent-crm-money">' + money(amount) + '</td><td>' + E(item.owner) + '</td><td><div class="ent-inline">' + action('查看', 'customer-detail', 'data-id="' + E(item.id) + '"') + action('编辑', 'edit-customer', 'data-id="' + E(item.id) + '"') + '</div></td></tr>'; }).join('') + '</tbody></table></div>' : C().empty('没有符合条件的客户', '调整搜索条件，或新增客户开始跟进')) + '<div class="ent-crm-table-footer"><span>共 ' + list.length + ' 家客户</span><span>客户、联系人与销售活动统一关联</span></div></section>';
  }
  function timeline(items, showCustomer) {
    if (!items.length) return '<div class="ent-crm-blank"><p>暂无跟进记录</p><span>添加跟进记录，沉淀客户沟通与决策信息</span></div>';
    return '<div class="ent-crm-timeline">' + items.map(function (item) { var company = customer(item.customerId); return '<article><span class="ent-crm-timeline-icon">' + I(item.type === 'task' ? 'check-outline' : item.type === 'deal' ? 'goal-outline' : item.type === 'contact' ? 'user-outline' : 'new-chat-outline', 13) + '</span><div><div class="ent-crm-timeline-heading"><b>' + E(item.title) + '</b><time>' + E(datetimeText(item.at)) + '</time></div>' + (item.content ? '<p>' + E(item.content) + '</p>' : '') + '<small>' + E(item.owner) + (showCustomer && company ? ' · ' + E(company.name) : '') + '</small></div></article>'; }).join('') + '</div>';
  }
  function customerDetail(id) {
    var item = customer(id);
    if (!item) { state.customerId = ''; return customerList(); }
    var deals = dealsFor(id);
    var activities = session.data.activities.filter(function (entry) { return entry.customerId === id; });
    var tasks = tasksFor(id).filter(function (entry) { return entry.status !== '已完成'; });
    var primary = item.contacts.filter(function (person) { return person.primary; })[0] || item.contacts[0];
    return '<button type="button" class="ent-crm-back" data-crm-action="back-customers">' + I('chevron-left-outline', 14) + ' 返回客户管理</button><div class="ent-toolbar ent-crm-customer-heading"><div class="ent-person"><span class="ent-avatar ent-crm-company-avatar">' + E(item.name.slice(0, 1)) + '</span><div><h2>' + E(item.name) + '</h2><p>' + E(item.industry + ' · ' + item.city + ' · ' + item.size) + '</p></div>' + badge(item.status) + '</div><div class="ent-actions">' + action(I('edit-outline') + ' 编辑客户', 'edit-customer', 'data-id="' + E(id) + '"') + action(I('plus-outline') + ' 添加跟进', 'new-activity', 'data-id="' + E(id) + '"', true) + '</div></div>' +
      '<div class="ent-metrics">' + C().metric('活跃商机', String(deals.filter(isOpen).length), moneyShort(deals.filter(isOpen).reduce(function (sum, deal) { return sum + deal.amount; }, 0)), 'blue') + C().metric('已成交金额', moneyShort(deals.filter(function (deal) { return deal.stage === '赢单'; }).reduce(function (sum, deal) { return sum + deal.amount; }, 0)), '持续经营客户关系', 'green') + C().metric('关键联系人', String(item.contacts.length), primary ? '主要联系人 ' + primary.name : '待添加联系人', 'purple') + C().metric('待跟进任务', String(tasks.length), '客户负责人 ' + item.owner, 'orange') + '</div>' +
      '<div class="ent-grid-main"><div><section class="ent-panel"><div class="ent-panel-head"><h3>关联商机</h3>' + action(I('plus-outline', 13) + ' 新建商机', 'new-deal', 'data-customer-id="' + E(id) + '"') + '</div>' + (deals.length ? dealTable(deals) : C().empty('暂无关联商机', '新建商机，记录客户需求与预计成交信息')) + '</section><section class="ent-panel"><div class="ent-panel-head"><h3>跟进时间线</h3>' + action('添加跟进记录', 'new-activity', 'data-id="' + E(id) + '"') + '</div>' + timeline(activities, false) + '</section></div><aside><section class="ent-panel"><div class="ent-panel-head"><h3>客户资料</h3>' + badge(item.level, 'slate') + '</div><dl class="ent-crm-profile-fields"><div><dt>客户负责人</dt><dd>' + E(item.owner) + '</dd></div><div><dt>获客来源</dt><dd>' + E(item.source) + '</dd></div><div><dt>企业网站</dt><dd>' + E(item.website || '未填写') + '</dd></div><div><dt>创建时间</dt><dd>' + E(dateText(item.createdAt)) + '</dd></div></dl><div class="ent-crm-tags">' + item.tags.map(function (tag) { return badge(tag, 'blue'); }).join('') + '</div><p class="ent-crm-profile-note">' + E(item.notes || '暂无客户备注') + '</p></section><section class="ent-panel"><div class="ent-panel-head"><h3>联系人</h3>' + action(I('plus-outline', 13) + ' 添加', 'new-contact', 'data-id="' + E(id) + '"') + '</div><div class="ent-crm-contacts">' + (item.contacts.length ? item.contacts.map(function (person) { return '<div><span class="ent-avatar">' + E(person.name.slice(0, 1)) + '</span><div><b>' + E(person.name) + (person.primary ? ' <span class="ent-crm-primary-contact">主要</span>' : '') + '</b><small>' + E(person.role || '职务未填写') + '</small><span>' + E(person.phone || '电话未填写') + '</span><span>' + E(person.email || '') + '</span></div></div>'; }).join('') : '<p class="ent-muted">暂无联系人</p>') + '</div></section><section class="ent-panel"><div class="ent-panel-head"><h3>待办任务</h3>' + action(I('plus-outline', 13) + ' 新增', 'new-task', 'data-customer-id="' + E(id) + '"') + '</div>' + (tasks.length ? tasks.map(taskRow).join('') : '<p class="ent-muted">暂无待完成任务</p>') + '</section></aside></div>';
  }
  function dealTable(list) {
    return '<div class="ent-table-wrap"><table class="ent-table ent-crm-deal-table"><thead><tr><th>商机名称</th><th>客户</th><th>阶段</th><th>预计金额</th><th>成交概率</th><th>预计成交</th><th>负责人</th><th>操作</th></tr></thead><tbody>' + list.map(function (item) { var company = customer(item.customerId); return '<tr><td>' + link(item.name, 'deal-detail', item.id) + '<small>' + E(item.product) + '</small></td><td>' + E(company ? company.name : '未关联客户') + '</td><td>' + badge(item.stage) + '</td><td class="ent-crm-money">' + money(item.amount) + '</td><td><span class="ent-crm-probability"><i><em style="width:' + item.probability + '%"></em></i>' + item.probability + '%</span></td><td>' + E(dateText(item.closeDate)) + '</td><td>' + E(item.owner) + '</td><td>' + action('详情 / 更新', 'deal-detail', 'data-id="' + E(item.id) + '"') + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function filteredDeals() { return session.data.opportunities.filter(function (item) { var company = customer(item.customerId); return (!state.dealQuery || [item.name, company ? company.name : '', item.product].join(' ').toLowerCase().indexOf(state.dealQuery.toLowerCase()) >= 0) && (!state.dealOwner || item.owner === state.dealOwner) && (!state.dealStage || item.stage === state.dealStage); }); }
  function pipeline() {
    var list = filteredDeals();
    return '<div class="ent-toolbar"><div><h2>商机管道</h2><p>以销售阶段推进机会，持续更新金额、成交概率与预计成交时间</p></div><div class="ent-actions"><div class="ent-crm-switch" aria-label="管道视图"><button type="button" data-crm-action="pipeline-board" aria-pressed="' + (state.pipelineView === 'board') + '">' + I('apps-add-outline', 14) + ' 看板</button><button type="button" data-crm-action="pipeline-list" aria-pressed="' + (state.pipelineView === 'list') + '">' + I('flat-list-outline', 14) + ' 列表</button></div>' + action(I('plus-outline') + ' 新建商机', 'new-deal', '', true) + '</div></div><div class="ent-filter-bar"><label class="ent-search ent-crm-search">' + I('search-outline') + '<input id="crm-deal-search" data-ent-input="crm-deal-search" data-crm-input="dealQuery" type="search" placeholder="搜索商机名称或客户" aria-label="搜索商机" value="' + E(state.dealQuery) + '"></label><select class="ent-select" data-crm-filter="dealOwner" aria-label="筛选商机负责人">' + optionList(owners, state.dealOwner, '全部负责人') + '</select><select class="ent-select" data-crm-filter="dealStage" aria-label="筛选商机阶段">' + optionList(stages, state.dealStage, '全部阶段') + '</select><span class="ent-muted ent-crm-filter-summary">' + list.length + ' 个商机 · ' + moneyShort(list.reduce(function (sum, item) { return sum + item.amount; }, 0)) + '</span></div>' +
      (state.pipelineView === 'list' ? '<section class="ent-panel">' + (list.length ? dealTable(list) : C().empty('没有符合条件的商机', '调整筛选条件，或新建商机')) + '</section>' : '<div class="ent-crm-kanban-wrap"><div class="ent-crm-kanban">' + stages.map(function (stage, index) { var group = list.filter(function (item) { return item.stage === stage; }); return '<section class="ent-crm-lane" style="--crm-lane-index:' + index + '"><header><span><i></i>' + stage + '<small>' + group.length + '</small></span><b>' + moneyShort(group.reduce(function (sum, item) { return sum + item.amount; }, 0)) + '</b></header><div>' + (group.length ? group.map(function (item) { var company = customer(item.customerId); return '<button type="button" class="ent-crm-deal-card" data-crm-action="deal-detail" data-id="' + E(item.id) + '"><span class="ent-crm-deal-card-title">' + E(item.name) + '</span><small>' + E(company ? company.name : '未关联客户') + '</small><b>' + money(item.amount) + '</b><span class="ent-crm-deal-card-meta"><span>' + E(item.owner) + '</span><span>' + item.probability + '% 概率</span></span><span class="ent-crm-deal-card-date">' + I('clock-outline', 12) + ' ' + E(dateText(item.closeDate)) + ' 预计成交</span></button>'; }).join('') : '<div class="ent-crm-lane-empty">暂无商机</div>') + '</div></section>'; }).join('') + '</div></div>');
  }
  function taskRow(item) {
    var company = customer(item.customerId);
    var overdue = item.status !== '已完成' && item.dueDate < today();
    return '<div class="ent-crm-task-row"><button type="button" class="ent-crm-complete' + (item.status === '已完成' ? ' is-done' : '') + '" data-crm-action="complete-task" data-id="' + E(item.id) + '" aria-label="' + (item.status === '已完成' ? '任务已完成' : '完成任务：' + E(item.title)) + '"' + (item.status === '已完成' ? ' disabled' : '') + '>' + I('check-outline', 12) + '</button><div><button type="button" class="ent-crm-task-title" data-crm-action="task-detail" data-id="' + E(item.id) + '">' + E(item.title) + '</button><small>' + E(company ? company.name : '') + ' · ' + E(item.owner) + '</small></div><span class="ent-crm-task-due' + (overdue ? ' is-overdue' : '') + '">' + (overdue ? '逾期 ' : '') + E(dateText(item.dueDate)) + '</span></div>';
  }
  function taskList() {
    var pending = session.data.tasks.filter(function (item) { return item.status !== '已完成'; });
    var list = session.data.tasks.filter(function (item) { return (state.taskFilter === 'all' || state.taskFilter === 'done' && item.status === '已完成' || state.taskFilter === 'open' && item.status !== '已完成' || state.taskFilter === 'overdue' && item.status !== '已完成' && item.dueDate < today()) && (!state.taskOwner || item.owner === state.taskOwner); }).sort(function (a, b) { return a.dueDate.localeCompare(b.dueDate); });
    return '<div class="ent-toolbar"><div><h2>跟进任务</h2><p>把客户承诺转成可追踪的行动，完成后自动沉淀跟进记录</p></div>' + action(I('plus-outline') + ' 新建任务', 'new-task', '', true) + '</div><div class="ent-metrics">' + C().metric('待完成', String(pending.length), '按计划推进客户跟进', 'blue') + C().metric('今天到期', String(pending.filter(function (item) { return item.dueDate === today(); }).length), '及时处理今日待办', 'orange') + C().metric('已逾期', String(pending.filter(function (item) { return item.dueDate < today(); }).length), '需要优先关注', 'red') + C().metric('已完成', String(session.data.tasks.length - pending.length), '完成记录同步客户时间线', 'green') + '</div><section class="ent-panel"><div class="ent-filter-bar"><div class="ent-crm-task-filters">' + [{ id: 'open', label: '待完成' }, { id: 'overdue', label: '已逾期' }, { id: 'done', label: '已完成' }, { id: 'all', label: '全部' }].map(function (filter) { return '<button type="button" data-crm-action="task-filter" data-filter="' + filter.id + '" aria-pressed="' + (state.taskFilter === filter.id) + '">' + filter.label + '</button>'; }).join('') + '</div><select class="ent-select" data-crm-filter="taskOwner" aria-label="筛选任务负责人">' + optionList(owners, state.taskOwner, '全部负责人') + '</select><span class="ent-muted ent-crm-filter-summary">共 ' + list.length + ' 项任务</span></div>' +
      (list.length ? '<div class="ent-table-wrap"><table class="ent-table ent-crm-task-table"><thead><tr><th>任务</th><th>关联客户 / 商机</th><th>类型</th><th>优先级</th><th>截止日期</th><th>负责人</th><th>状态</th><th>操作</th></tr></thead><tbody>' + list.map(function (item) { var company = customer(item.customerId); var deal = opportunity(item.opportunityId); var overdue = item.status !== '已完成' && item.dueDate < today(); return '<tr><td>' + link(item.title, 'task-detail', item.id) + '</td><td>' + (company ? link(company.name, 'customer-detail', company.id) : '未关联客户') + '<small>' + E(deal ? deal.name : '未关联商机') + '</small></td><td>' + E(item.type) + '</td><td>' + badge(item.priority, item.priority === '高' ? 'red' : item.priority === '中' ? 'orange' : 'slate') + '</td><td class="' + (overdue ? 'ent-color-red' : '') + '">' + E(item.dueDate) + (overdue ? '<small class="ent-color-red">已逾期</small>' : '') + '</td><td>' + E(item.owner) + '</td><td>' + badge(item.status, item.status === '已完成' ? 'green' : 'blue') + '</td><td><div class="ent-inline">' + action('详情', 'task-detail', 'data-id="' + E(item.id) + '"') + (item.status === '已完成' ? '' : action('完成', 'complete-task', 'data-id="' + E(item.id) + '"')) + '</div></td></tr>'; }).join('') + '</tbody></table></div>' : C().empty('当前没有任务', '调整状态筛选，或新增客户跟进任务')) + '</section>';
  }
  function render(ctx) {
    ensure(ctx);
    return '<section class="ent-crm" data-ent-crm>' + C().tabs([{ id: 'overview', label: '销售总览' }, { id: 'customers', label: '客户管理', count: session.data.customers.length }, { id: 'pipeline', label: '商机管道', count: session.data.opportunities.filter(isOpen).length }, { id: 'tasks', label: '跟进任务', count: session.data.tasks.filter(function (item) { return item.status !== '已完成'; }).length }], state.view) + '<div class="ent-crm-content">' + (state.view === 'customers' ? state.customerId ? customerDetail(state.customerId) : customerList() : state.view === 'pipeline' ? pipeline() : state.view === 'tasks' ? taskList() : overview()) + '</div></section>';
  }

  function customerForm(id) {
    var existing = customer(id);
    var item = existing || { name: '', industry: industries[0], city: '', size: '100–500人', status: '潜在客户', owner: owners[0], level: 'B级', source: '主动拓展', website: '', notes: '', tags: [] };
    C().modal({ title: existing ? '编辑客户资料' : '新增客户', wide: true, submitLabel: existing ? '保存客户' : '创建客户', body: '<div class="ent-form-grid">' + C().field('客户名称', 'name', item.name, 'text', 'required maxlength="80" placeholder="请输入企业全称或常用名称"') + C().select('所属行业', 'industry', industries, item.industry) + C().field('所在城市', 'city', item.city, 'text', 'required maxlength="40"') + C().select('企业规模', 'size', ['50人以下', '50–100人', '100–500人', '500–1000人', '1000人以上'], item.size) + C().select('客户状态', 'status', customerStatuses, item.status) + C().select('客户负责人', 'owner', owners, item.owner) + C().select('客户等级', 'level', ['A级', 'B级', 'C级'], item.level) + C().select('获客来源', 'source', ['主动拓展', '客户转介绍', '活动获客', '官网咨询', '合作伙伴'], item.source) + C().field('企业网站（选填）', 'website', item.website, 'url', 'maxlength="200" placeholder="https://"') + C().field('标签（选填，逗号分隔）', 'tags', item.tags.join('，'), 'text', 'maxlength="160" placeholder="例如：重点客户，续费机会"') + '</div>' + textarea('客户备注', 'notes', item.notes, '记录业务背景、需求与合作信息'), onSubmit: function (form, element) {
      var name = String(form.get('name') || '').trim(); var city = String(form.get('city') || '').trim();
      if (!name || !city) return formError(element, '请填写客户名称与所在城市');
      if (session.data.customers.some(function (entry) { return entry.name === name && entry.id !== id; })) return formError(element, '客户名称已存在，请检查后再保存');
      var record = Object.assign({}, existing || {}, { id: existing ? existing.id : uid('customer'), name: name, industry: String(form.get('industry')), city: city, size: String(form.get('size')), status: String(form.get('status')), owner: String(form.get('owner')), level: String(form.get('level')), source: String(form.get('source')), website: String(form.get('website') || '').trim(), notes: String(form.get('notes') || '').trim(), tags: String(form.get('tags') || '').split(/[,，]/).map(function (tag) { return tag.trim(); }).filter(Boolean), createdAt: existing ? existing.createdAt : now(), contacts: existing ? existing.contacts : [] });
      return finish(function (data) { if (existing) data.customers = data.customers.map(function (entry) { return entry.id === id ? record : entry; }); else data.customers.unshift(record); addActivity(data, record.id, existing ? '更新客户资料' : '创建客户档案', '负责人：' + record.owner + ' · 客户状态：' + record.status, 'customer'); state.view = 'customers'; state.customerId = record.id; }, existing ? '客户资料已保存' : '客户已创建，可添加联系人和商机');
    } });
  }
  function contactForm(customerId) {
    var company = customer(customerId); if (!company) return;
    C().modal({ title: '添加联系人 · ' + company.name, submitLabel: '保存联系人', body: '<div class="ent-form-grid">' + C().field('联系人姓名', 'name', '', 'text', 'required maxlength="40"') + C().field('职位 / 角色', 'role', '', 'text', 'required maxlength="60"') + C().field('联系电话（选填）', 'phone', '', 'tel', 'maxlength="40"') + C().field('电子邮箱（选填）', 'email', '', 'email', 'maxlength="100"') + '</div><label class="ent-crm-checkbox"><input type="checkbox" name="primary" value="yes"' + (!company.contacts.length ? ' checked' : '') + '> 设为主要联系人</label>', onSubmit: function (form, element) {
      var name = String(form.get('name') || '').trim(); var role = String(form.get('role') || '').trim();
      if (!name || !role) return formError(element, '请填写联系人姓名与职位');
      var record = { id: uid('contact'), name: name, role: role, phone: String(form.get('phone') || '').trim(), email: String(form.get('email') || '').trim(), primary: form.get('primary') === 'yes' || !customer(customerId).contacts.length };
      return finish(function (data) { var target = data.customers.filter(function (entry) { return entry.id === customerId; })[0]; if (record.primary) target.contacts.forEach(function (entry) { entry.primary = false; }); target.contacts.push(record); addActivity(data, customerId, '添加联系人：' + name, role + (record.primary ? ' · 主要联系人' : ''), 'contact'); }, '联系人已保存');
    } });
  }
  function activityForm(customerId) {
    var company = customer(customerId); if (!company) return;
    var deals = [{ value: '', label: '不关联具体商机' }].concat(dealsFor(customerId).map(function (deal) { return { value: deal.id, label: deal.name }; }));
    C().modal({ title: '添加跟进记录 · ' + company.name, submitLabel: '保存跟进记录', body: '<div class="ent-form-grid">' + C().select('沟通方式', 'type', ['电话沟通', '客户拜访', '线上会议', '邮件沟通', '商务跟进', '其他'], '电话沟通') + C().select('关联商机', 'opportunityId', deals, '') + '</div>' + C().field('本次跟进主题', 'title', '', 'text', 'required maxlength="120" placeholder="例如：确认试点范围与上线时间"') + textarea('沟通内容与下一步', 'content', '', '记录客户反馈、关键决策和后续安排', true), onSubmit: function (form, element) {
      var title = String(form.get('title') || '').trim(); var content = String(form.get('content') || '').trim();
      if (!title || !content) return formError(element, '请填写跟进主题和沟通内容');
      return finish(function (data) { addActivity(data, customerId, String(form.get('type')) + ' · ' + title, content, 'note', String(form.get('opportunityId') || '')); }, '跟进记录已同步客户时间线');
    } });
  }
  function dealForm(id, customerId) {
    var existing = opportunity(id);
    if (!session.data.customers.length) { C().toast('请先创建客户'); return; }
    var item = existing || { name: '', customerId: customerId || session.data.customers[0].id, stage: stages[0], amount: '', probability: 30, closeDate: today(), owner: owners[0], product: '企业应用平台', notes: '' };
    var overlay = C().modal({ title: existing ? '商机详情与更新' : '新建商机', wide: true, submitLabel: existing ? '保存商机' : '创建商机', body: (existing ? '<div class="ent-crm-deal-modal-summary">' + badge(item.stage) + '<strong>' + money(item.amount) + '</strong><span class="ent-muted">加权金额 ' + money(item.amount * item.probability / 100) + '</span></div>' : '') + '<div class="ent-form-grid">' + C().field('商机名称', 'name', item.name, 'text', 'required maxlength="100"') + C().select('关联客户', 'customerId', customerOptions(), item.customerId) + C().select('销售阶段', 'stage', stages, item.stage) + C().field('预计成交金额（元）', 'amount', item.amount, 'number', 'required min="0" max="10000000000" step="1"') + C().field('成交概率（%）', 'probability', item.probability, 'number', 'required min="0" max="100" step="1"') + C().field('预计成交日期', 'closeDate', item.closeDate, 'date', 'required') + C().select('商机负责人', 'owner', owners, item.owner) + C().select('产品 / 服务', 'product', ['企业应用平台', '企业知识服务', '运营分析服务', '咨询与实施服务', '其他'], item.product) + '</div>' + textarea('商机背景与推进计划', 'notes', item.notes, '记录需求、预算、决策链与下一步计划'), onSubmit: function (form, element) {
      var name = String(form.get('name') || '').trim(); var amount = Number(form.get('amount')); var probability = Number(form.get('probability')); var stage = String(form.get('stage')); var companyId = String(form.get('customerId'));
      if (!name || !customer(companyId)) return formError(element, '请填写商机名称并选择有效客户');
      if (!Number.isFinite(amount) || amount < 0 || !Number.isFinite(probability) || probability < 0 || probability > 100) return formError(element, '金额须大于等于 0，成交概率须在 0–100 之间');
      if (stage === '赢单') probability = 100; if (stage === '输单') probability = 0;
      var record = { id: existing ? id : uid('deal'), name: name, customerId: companyId, stage: stage, amount: amount, probability: probability, closeDate: String(form.get('closeDate')), owner: String(form.get('owner')), product: String(form.get('product')), notes: String(form.get('notes') || '').trim(), createdAt: existing ? existing.createdAt : now(), updatedAt: now() };
      return finish(function (data) {
        if (existing) data.opportunities = data.opportunities.map(function (entry) { return entry.id === id ? record : entry; }); else data.opportunities.unshift(record);
        if (existing && existing.customerId !== record.customerId) { data.tasks.forEach(function (entry) { if (entry.opportunityId === id) entry.customerId = record.customerId; }); addActivity(data, existing.customerId, '商机调整关联客户', existing.name + ' 已关联至 ' + customer(record.customerId).name, 'deal', id); }
        if (stage === '赢单') data.customers.filter(function (entry) { return entry.id === record.customerId; })[0].status = '合作客户';
        addActivity(data, record.customerId, (existing ? '更新商机：' : '创建商机：') + record.name, record.stage + ' · ' + money(record.amount) + ' · ' + record.probability + '% 成交概率', 'deal', record.id);
      }, existing ? '商机已更新，销售概览已同步' : '商机已创建');
    } });
    overlay.querySelector('select[name="stage"]').addEventListener('change', function (event) { if (event.target.value === '赢单') overlay.querySelector('input[name="probability"]').value = '100'; else if (event.target.value === '输单') overlay.querySelector('input[name="probability"]').value = '0'; });
  }
  function taskForm(id, customerId, dealId) {
    var existing = task(id);
    if (!session.data.customers.length) { C().toast('请先创建客户'); return; }
    var item = existing || { title: '', customerId: customerId || session.data.customers[0].id, opportunityId: dealId || '', dueDate: today(), owner: owners[0], priority: '中', type: '电话沟通', notes: '', status: '待完成' };
    var dealOptions = function (companyId) { return [{ value: '', label: '不关联具体商机' }].concat(dealsFor(companyId).map(function (deal) { return { value: deal.id, label: deal.name }; })); };
    var overlay = C().modal({ title: existing ? '跟进任务详情' : '新建跟进任务', wide: true, submitLabel: existing ? '保存任务' : '创建任务', body: '<div class="ent-form-grid">' + C().field('任务名称', 'title', item.title, 'text', 'required maxlength="120"') + C().select('关联客户', 'customerId', customerOptions(), item.customerId) + C().select('关联商机', 'opportunityId', dealOptions(item.customerId), item.opportunityId) + C().field('截止日期', 'dueDate', item.dueDate, 'date', 'required') + C().select('负责人', 'owner', owners, item.owner) + C().select('优先级', 'priority', ['高', '中', '低'], item.priority) + C().select('跟进类型', 'type', ['电话沟通', '客户拜访', '方案演示', '商务跟进', '需求调研', '邮件沟通', '其他'], item.type) + (existing ? C().select('任务状态', 'status', ['待完成', '已完成'], item.status) : '') + '</div>' + textarea('任务说明', 'notes', item.notes, '填写沟通目标、准备材料或完成标准'), onSubmit: function (form, element) {
      var title = String(form.get('title') || '').trim(); var companyId = String(form.get('customerId')); var opportunityId = String(form.get('opportunityId') || '');
      if (!title || !customer(companyId)) return formError(element, '请填写任务名称并选择有效客户');
      if (opportunityId && (!opportunity(opportunityId) || opportunity(opportunityId).customerId !== companyId)) return formError(element, '请选择该客户关联的商机');
      var record = { id: existing ? id : uid('task'), title: title, customerId: companyId, opportunityId: opportunityId, dueDate: String(form.get('dueDate')), owner: String(form.get('owner')), priority: String(form.get('priority')), type: String(form.get('type')), notes: String(form.get('notes') || '').trim(), status: String(form.get('status') || '待完成'), createdAt: existing ? existing.createdAt || now() : now() };
      if (record.status === '已完成') record.completedAt = existing && existing.completedAt || now();
      return finish(function (data) { if (existing) data.tasks = data.tasks.map(function (entry) { return entry.id === id ? record : entry; }); else data.tasks.unshift(record); addActivity(data, record.customerId, record.status === '已完成' && (!existing || existing.status !== '已完成') ? '已完成任务：' + title : (existing ? '更新跟进任务：' : '创建跟进任务：') + title, record.notes || record.type + ' · 截止 ' + record.dueDate, 'task', record.opportunityId); }, existing ? '跟进任务已保存' : '跟进任务已创建');
    } });
    overlay.querySelector('select[name="customerId"]').addEventListener('change', function (event) { overlay.querySelector('select[name="opportunityId"]').innerHTML = optionList(dealOptions(event.target.value), '', null); });
  }
  function completeTask(id) {
    var item = task(id); if (!item || item.status === '已完成') return;
    if (commit(function (data) { var target = data.tasks.filter(function (entry) { return entry.id === id; })[0]; target.status = '已完成'; target.completedAt = now(); addActivity(data, target.customerId, '已完成任务：' + target.title, target.notes || target.type + ' · ' + target.owner, 'task', target.opportunityId); }, '任务已完成，并写入客户跟进时间线')) rerender();
  }
  function searchInput(event) {
    var input = event.target;
    if (!input.matches('[data-crm-input]')) return;
    state[input.dataset.crmInput] = input.value;
    if (!event.isComposing) rerender('#' + input.id);
  }
  function bind(ctx) {
    ensure(ctx);
    var main = document.getElementById('main-content');
    var root = main && main.querySelector('[data-ent-crm]');
    if (!root || root.dataset.crmBound === 'true') return;
    root.dataset.crmBound = 'true';
    root.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-ent-view]');
      if (tab && root.contains(tab)) { state.view = tab.dataset.entView; state.customerId = ''; rerender('[data-ent-view="' + state.view + '"]'); return; }
      var target = event.target.closest('[data-crm-action]');
      if (!target || !root.contains(target)) return;
      var name = target.dataset.crmAction;
      if (name === 'new-customer') customerForm();
      else if (name === 'edit-customer') customerForm(target.dataset.id);
      else if (name === 'customer-detail') { state.view = 'customers'; state.customerId = target.dataset.id; rerender(); }
      else if (name === 'back-customers') { state.customerId = ''; rerender(); }
      else if (name === 'new-contact') contactForm(target.dataset.id);
      else if (name === 'new-activity') activityForm(target.dataset.id);
      else if (name === 'new-deal') dealForm('', target.dataset.customerId);
      else if (name === 'deal-detail') dealForm(target.dataset.id);
      else if (name === 'new-task') taskForm('', target.dataset.customerId, target.dataset.dealId);
      else if (name === 'task-detail') taskForm(target.dataset.id);
      else if (name === 'complete-task') completeTask(target.dataset.id);
      else if (name === 'view-pipeline') { state.view = 'pipeline'; state.dealStage = ''; rerender(); }
      else if (name === 'filter-stage') { state.view = 'pipeline'; state.dealStage = target.dataset.stage; rerender(); }
      else if (name === 'view-tasks') { state.view = 'tasks'; state.taskFilter = 'open'; rerender(); }
      else if (name === 'reset-customers') { state.customerQuery = ''; state.industry = ''; state.customerStatus = ''; state.customerOwner = ''; rerender('#crm-customer-search'); }
      else if (name === 'pipeline-board' || name === 'pipeline-list') { state.pipelineView = name === 'pipeline-board' ? 'board' : 'list'; rerender(); }
      else if (name === 'task-filter') { state.taskFilter = target.dataset.filter; rerender(); }
    });
    root.addEventListener('input', searchInput);
    root.addEventListener('compositionend', function (event) { if (event.target.matches('[data-crm-input]')) { state[event.target.dataset.crmInput] = event.target.value; rerender('#' + event.target.id); } });
    root.addEventListener('change', function (event) { if (event.target.matches('[data-crm-filter]')) { state[event.target.dataset.crmFilter] = event.target.value; rerender(); } });
  }

  registry['crm-suite'] = { render: render, bind: bind };
}());
