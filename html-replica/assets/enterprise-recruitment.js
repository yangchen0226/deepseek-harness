(function () {
  'use strict';

  var registry = window.DSH_ENTERPRISE_APPS = window.DSH_ENTERPRISE_APPS || {};
  var current = null;
  var state = { view: 'overview', query: '', job: '', stage: '', targetJob: 'job-product', selected: [], scoring: false, ruleJob: 'job-product' };
  var dimensions = [
    { id: 'professional', name: '专业能力', help: '岗位技能、方法论与专业深度' },
    { id: 'projects', name: '项目经历', help: '相关项目的复杂度、职责与结果' },
    { id: 'seniority', name: '经验匹配', help: '工作年限、行业与岗位相关性' },
    { id: 'education', name: '教育背景', help: '相关专业与学习能力' },
    { id: 'communication', name: '协作表达', help: '简历中可核对的跨团队协作经历' }
  ];
  var stages = ['待筛选', '初试', '复试', '待录用', '已录用', '不匹配'];
  var sampleNames = ['林晓', '陈泽', '王悦', '周宁', '刘思远', '赵可欣', '徐晨', '何佳'];
  var samplePoints = [[92, 90, 88, 85, 87], [85, 91, 86, 80, 84], [88, 82, 79, 90, 92], [78, 75, 82, 86, 80], [94, 92, 95, 88, 83], [86, 88, 80, 84, 90], [81, 77, 76, 89, 85], [90, 87, 84, 82, 91]];

  function C() { return window.DSH_ENTERPRISE_CORE; }
  function E(value) { return C().E(value); }
  function I(name, size) { return C().I(name, size || 16); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function timestamp() { return new Date().toISOString(); }
  function dateText(value) { var date = new Date(value); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }); }
  function storeKey(ctx) { return 'dsh-enterprise-recruitment-' + (ctx.app.id || 'recruitment-suite') + (ctx.preview ? '-preview' : ''); }
  function initialData() {
    var jobs = [
      { id: 'job-product', name: '高级产品经理', department: '产品中心', headcount: 2, location: '上海', salary: '25–35K · 16薪', owner: '李文', years: '5 年以上', status: '招聘中', responsibilities: ['负责企业 AI 产品的需求研究、产品规划与迭代落地', '协同设计、研发与运营，推动关键业务指标持续提升', '沉淀业务场景、产品规范及客户反馈闭环'], requirements: ['5 年以上 B 端产品经验，熟悉 SaaS 或企业服务', '能独立完成复杂流程及数据产品设计', '具备跨团队协作能力，有 AI 应用经验优先'], weights: [30, 30, 20, 10, 10] },
      { id: 'job-engineer', name: '前端开发工程师', department: '技术中心', headcount: 3, location: '上海 / 杭州', salary: '22–32K · 15薪', owner: '张凯', years: '3 年以上', status: '招聘中', responsibilities: ['负责企业应用的前端架构、页面开发与交互实现', '建设组件库及工程化体系，优化性能和使用体验', '与产品、后端共同交付稳定的业务系统'], requirements: ['熟练使用 TypeScript、React / Vue 与现代前端工程工具', '具有复杂业务系统交付经验及性能优化经验', '有良好的代码质量意识和沟通能力'], weights: [35, 30, 15, 10, 10] },
      { id: 'job-operations', name: '用户运营经理', department: '运营中心', headcount: 1, location: '北京', salary: '18–26K · 14薪', owner: '吴雨', years: '3 年以上', status: '招聘中', responsibilities: ['制定用户分层、激活与留存策略', '跟踪运营指标，组织专项活动并复盘效果', '联动销售与产品，推动企业客户持续使用'], requirements: ['3 年以上用户运营经验，熟悉 B 端用户增长', '具备数据分析、活动策划与内容组织能力', '能独立推进跨部门项目并沉淀运营方法'], weights: [25, 25, 20, 10, 20] }
    ];
    var records = [
      ['高级产品经理', '上海', 7, '上海交通大学', '硕士', 'job-product', '复试', 'B 端产品 · 企业服务'],
      ['产品经理', '杭州', 5, '浙江大学', '本科', 'job-product', '初试', 'SaaS 产品 · 数据分析'],
      ['用户运营经理', '北京', 6, '中国人民大学', '硕士', 'job-operations', '初试', '用户增长 · 生命周期运营'],
      ['产品经理', '上海', 4, '同济大学', '本科', 'job-product', '待筛选', '业务流程 · 项目协同'],
      ['高级前端工程师', '杭州', 8, '电子科技大学', '硕士', 'job-engineer', '复试', 'React · 工程化 · 性能优化'],
      ['前端开发工程师', '上海', 4, '华东师范大学', '本科', 'job-engineer', '待筛选', 'TypeScript · 组件库'],
      ['运营专员', '北京', 3, '北京邮电大学', '本科', 'job-operations', '待筛选', '内容运营 · 数据看板'],
      ['产品负责人', '上海', 6, '复旦大学', '本科', 'job-product', '待录用', 'AI 应用 · 跨团队管理']
    ];
    var candidates = records.map(function (row, index) {
      var item = { id: 'candidate-' + (index + 1), name: sampleNames[index], title: row[0], city: row[1], years: row[2], school: row[3], degree: row[4], jobId: row[5], stage: row[6], skills: row[7], source: index % 2 ? '内推样例' : '招聘平台样例', sourceType: 'sample', appliedAt: '2026-11-' + (25 - index) + 'T09:00:00.000Z', scoreStatus: index === 3 || index === 5 || index === 6 ? '待评分' : '已评分', preset: samplePoints[index], conclusion: row[6] === '待录用' ? '建议录用' : '待人工确认', notes: '', resume: { name: sampleNames[index] + '_简历样例.pdf', size: 218400 + index * 14300, type: 'application/pdf' } };
      if (item.scoreStatus === '已评分') item.assessment = makeAssessment(item, jobs.filter(function (job) { return job.id === item.jobId; })[0]);
      return item;
    });
    return { schema: 1, jobs: jobs, candidates: candidates, sampleBatch: 0, activity: [{ id: 'activity-initial', text: '已载入 8 份候选人样例与 3 个招聘岗位', at: '2026-11-25T09:00:00.000Z' }] };
  }
  function makeAssessment(candidate, job) {
    var points = candidate.preset || samplePoints[0];
    var evidence = [
      '样例简历列出“' + candidate.skills + '”等相关技能，需在面试中核实实际熟练程度',
      '样例经历包含 2 个完整项目，描述了个人职责与业务结果，可追问具体贡献',
      '样例工作经历为 ' + candidate.years + ' 年；当前岗位要求 ' + job.years,
      candidate.school + ' · ' + candidate.degree + '，信息来自内置样例',
      '样例项目包含产品、研发与业务协同经历，沟通表现仍需面试验证'
    ];
    return { at: timestamp(), jobId: job.id, jobName: job.name, total: Math.round(points.reduce(function (sum, point, index) { return sum + point * job.weights[index] / 100; }, 0)), dimensions: dimensions.map(function (dimension, index) { return { id: dimension.id, name: dimension.name, score: points[index], weight: job.weights[index], evidence: evidence[index] }; }), source: '预设样例评分', ruleSnapshot: job.weights.slice() };
  }
  function ensure(ctx) {
    var key = storeKey(ctx);
    if (!current || current.key !== key) {
      var fallback = initialData();
      var loaded = C().load(key, fallback);
      if (!loaded || !Array.isArray(loaded.jobs) || !Array.isArray(loaded.candidates)) loaded = fallback;
      current = { key: key, data: loaded, ctx: ctx };
      state = { view: 'overview', query: '', job: '', stage: '', targetJob: loaded.jobs[0].id, selected: [], scoring: false, ruleJob: loaded.jobs[0].id };
    }
    current.ctx = ctx;
    return current.data;
  }
  function persist() {
    if (C().save(current.key, current.data) === false) { C().toast('保存失败，请检查浏览器存储空间'); return false; }
    return true;
  }
  function rerender(selector) { current.ctx.rerender(selector); }
  function jobById(id) { return current.data.jobs.filter(function (job) { return job.id === id; })[0]; }
  function candidateById(id) { return current.data.candidates.filter(function (candidate) { return candidate.id === id; })[0]; }
  function activity(text) { current.data.activity.unshift({ id: 'activity-' + Date.now(), text: text, at: timestamp() }); current.data.activity = current.data.activity.slice(0, 15); }
  function button(text, action, extra, primary) { return '<button type="button" class="ent-button' + (primary ? ' ent-button-primary' : '') + '" data-recruit-action="' + action + '" ' + (extra || '') + '>' + text + '</button>'; }
  function badge(text, tone) { return C().badge(text, tone || 'neutral'); }
  function stageBadge(value) { return badge(value, value === '不匹配' ? 'neutral' : value === '已录用' || value === '待录用' ? 'green' : value === '复试' ? 'purple' : 'blue'); }
  function scoreBadge(candidate) { return candidate.assessment ? '<span class="ent-recruit-score">' + E(candidate.assessment.total) + '<small> / 100</small></span>' : badge(candidate.scoreStatus, candidate.sourceType === 'upload' ? 'orange' : 'neutral'); }
  function jobOptions() { return current.data.jobs.map(function (job) { return '<option value="' + E(job.id) + '"' + (state.targetJob === job.id ? ' selected' : '') + '>' + E(job.name) + '</option>'; }).join(''); }
  function filtered() {
    return current.data.candidates.filter(function (candidate) {
      return (!state.job || candidate.jobId === state.job) && (!state.stage || candidate.stage === state.stage) && (!state.query || [candidate.name, candidate.title, candidate.city, candidate.school, candidate.skills, candidate.resume.name].join(' ').toLowerCase().indexOf(state.query.toLowerCase()) >= 0);
    });
  }
  function tabs() {
    return C().tabs([{ id: 'overview', label: '招聘总览' }, { id: 'candidates', label: '候选人', count: current.data.candidates.length }, { id: 'jobs', label: '招聘岗位', count: current.data.jobs.length }, { id: 'rules', label: '评分规则' }], state.view);
  }
  function candidateTable(list, compact) {
    if (!list.length) return C().empty('没有符合条件的候选人', '调整筛选条件，或上传简历与导入内置样例');
    return '<div class="ent-table-wrap"><table class="ent-table ent-recruit-table"><thead><tr>' + (compact ? '' : '<th class="ent-recruit-check"><input type="checkbox" data-recruit-select-all aria-label="选择当前列表全部候选人"' + (list.every(function (candidate) { return state.selected.indexOf(candidate.id) >= 0; }) ? ' checked' : '') + '></th>') + '<th>候选人</th><th>应聘岗位</th><th>综合评分</th><th>招聘阶段</th><th>来源 / 投递时间</th><th>操作</th></tr></thead><tbody>' + list.map(function (candidate) {
      var job = jobById(candidate.jobId);
      return '<tr>' + (compact ? '' : '<td><input type="checkbox" data-recruit-select="' + E(candidate.id) + '" aria-label="选择' + E(candidate.name) + '"' + (state.selected.indexOf(candidate.id) >= 0 ? ' checked' : '') + '></td>') + '<td><div class="ent-recruit-person"><span class="ent-recruit-avatar">' + E(candidate.name.slice(0, 1)) + '</span><div><button type="button" class="ent-recruit-link" data-recruit-action="candidate-detail" data-id="' + E(candidate.id) + '">' + E(candidate.name) + '</button><small>' + E(candidate.sourceType === 'upload' ? candidate.resume.name : candidate.years + ' 年经验 · ' + candidate.degree + ' · ' + candidate.city) + '</small></div></div></td><td>' + E(job ? job.name : '待选择岗位') + '</td><td>' + scoreBadge(candidate) + '</td><td>' + stageBadge(candidate.stage) + '</td><td><span>' + E(candidate.source) + '</span><small class="ent-recruit-cell-note">' + E(dateText(candidate.appliedAt)) + '</small></td><td><div class="ent-inline">' + button('查看详情', 'candidate-detail', 'data-id="' + E(candidate.id) + '"') + '</div></td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function overview() {
    var data = current.data;
    var pending = data.candidates.filter(function (candidate) { return !candidate.assessment; });
    var interviewing = data.candidates.filter(function (candidate) { return ['初试', '复试'].indexOf(candidate.stage) >= 0; });
    var offers = data.candidates.filter(function (candidate) { return ['待录用', '已录用'].indexOf(candidate.stage) >= 0; });
    return '<div class="ent-toolbar"><div><h2>招聘进展，一目了然</h2><p class="ent-muted">聚合招聘岗位、候选人评估和待办，推动每一次招聘决策</p></div><div class="ent-actions">' + button(I('download-outline') + ' 导入内置样例', 'import-samples') + button(I('plus-outline') + ' 上传简历', 'upload', '', true) + '</div></div>' +
      '<div class="ent-recruit-metrics">' + C().metric('在招岗位', String(data.jobs.length), '计划招聘 ' + data.jobs.reduce(function (sum, job) { return sum + job.headcount; }, 0) + ' 人', 'blue') + C().metric('候选人', String(data.candidates.length), pending.length + ' 份待处理 / 待评分', 'purple') + C().metric('面试进行中', String(interviewing.length), '初试与复试阶段', 'blue') + C().metric('待录用 / 已录用', String(offers.length), '人工确认招聘结论', 'green') + '</div>' +
      '<div class="ent-recruit-overview-grid"><section class="ent-panel"><div class="ent-panel-head"><h3>招聘阶段分布</h3><span class="ent-muted">全部候选人</span></div><div class="ent-recruit-funnel">' + stages.slice(0, 5).map(function (stage, index) { var count = data.candidates.filter(function (candidate) { return candidate.stage === stage; }).length; return '<button type="button" data-recruit-action="filter-stage" data-stage="' + stage + '"><span class="ent-recruit-funnel-bar"><i style="width:' + Math.max(8, Math.round(count / Math.max(1, data.candidates.length) * 100)) + '%;--recruit-bar-index:' + index + '"></i></span><span>' + stage + '</span><b>' + count + '</b></button>'; }).join('') + '</div></section><section class="ent-panel"><div class="ent-panel-head"><h3>今日待办</h3><span class="ent-muted">按流程推进</span></div><div class="ent-recruit-todos"><button type="button" data-recruit-action="show-pending"><span class="ent-recruit-todo-icon">' + I('deliver-doc', 18) + '</span><span><b>处理简历与候选人评估</b><small>上传文件等待处理，样例可执行演示评分</small></span><em>' + pending.length + '</em>' + I('chevron-right-outline', 14) + '</button><button type="button" data-recruit-action="filter-stage" data-stage="复试"><span class="ent-recruit-todo-icon purple">' + I('user-outline', 18) + '</span><span><b>确认复试候选人结论</b><small>核对评估证据并填写人工结论</small></span><em>' + data.candidates.filter(function (candidate) { return candidate.stage === '复试'; }).length + '</em>' + I('chevron-right-outline', 14) + '</button><button type="button" data-recruit-action="view-rules"><span class="ent-recruit-todo-icon green">' + I('sliders-two-outline', 18) + '</span><span><b>维护岗位评分规则</b><small>按岗位设置评估维度与权重</small></span>' + I('chevron-right-outline', 14) + '</button></div></section></div>' +
      '<section class="ent-panel"><div class="ent-panel-head"><h3>优先关注的候选人</h3>' + button('查看全部候选人 ' + I('chevron-right-outline', 13), 'view-candidates') + '</div>' + candidateTable(data.candidates.filter(function (candidate) { return ['复试', '待录用'].indexOf(candidate.stage) >= 0; }).slice(0, 4), true) + '</section>' +
      '<section class="ent-panel"><div class="ent-panel-head"><h3>最近动态</h3><span class="ent-muted">当前应用操作记录</span></div><div class="ent-recruit-activity">' + data.activity.slice(0, 4).map(function (item) { return '<div><i></i><span>' + E(item.text) + '</span><time>' + E(dateText(item.at)) + '</time></div>'; }).join('') + '</div></section>';
  }
  function candidates() {
    var list = filtered();
    return '<div class="ent-toolbar"><div><h2>候选人管理</h2><p class="ent-muted">从简历收集、岗位评估到录用决策，在同一流程中协作</p></div><div class="ent-actions">' + button(I('download-outline') + ' 导入内置样例', 'import-samples') + button(I('plus-outline') + ' 上传简历', 'upload', '', true) + '</div></div>' +
      '<section class="ent-panel"><div class="ent-recruit-filters"><label class="ent-recruit-search">' + I('search-outline', 16) + '<input id="recruit-candidate-search" data-ent-input="recruit-search" type="search" placeholder="搜索姓名、技能、学校或文件名" aria-label="搜索候选人" value="' + E(state.query) + '"></label><select class="ent-recruit-select" data-recruit-filter="job" aria-label="筛选招聘岗位"><option value="">全部岗位</option>' + current.data.jobs.map(function (job) { return '<option value="' + E(job.id) + '"' + (state.job === job.id ? ' selected' : '') + '>' + E(job.name) + '</option>'; }).join('') + '</select><select class="ent-recruit-select" data-recruit-filter="stage" aria-label="筛选招聘阶段"><option value="">全部阶段</option>' + stages.map(function (stage) { return '<option' + (state.stage === stage ? ' selected' : '') + '>' + stage + '</option>'; }).join('') + '</select>' + button('重置', 'reset-filters') + '</div>' +
      '<div class="ent-recruit-bulk"><span>已选择 <b data-recruit-selected-count>' + state.selected.length + '</b> 人</span><label>评分岗位 <select class="ent-recruit-select" data-recruit-target-job aria-label="选择评分岗位"' + (state.scoring ? ' disabled' : '') + '>' + jobOptions() + '</select></label>' + button(state.scoring ? '<span class="ent-recruit-spinner"></span> 正在评分' : I('sparkle') + ' 执行演示评分', 'score', (state.scoring ? 'disabled aria-busy="true"' : ''), true) + button('分配岗位', 'assign-job', state.scoring ? 'disabled' : '') + '<span class="ent-recruit-bulk-note">评分使用预设样例，上传文件保留待处理状态</span></div>' +
      candidateTable(list, false) + '<div class="ent-recruit-list-foot"><span>共 ' + list.length + ' 位候选人</span><span>上传简历仅保存文件元数据；当前未连接解析服务</span></div></section>';
  }
  function jobs() {
    return '<div class="ent-toolbar"><div><h2>招聘岗位</h2><p class="ent-muted">统一岗位职责、任职要求和评估标准，跟踪每个岗位的招聘进度</p></div>' + button(I('plus-outline') + ' 新增岗位', 'create-job', '', true) + '</div><div class="ent-recruit-jobs">' + current.data.jobs.map(function (job) {
      var related = current.data.candidates.filter(function (candidate) { return candidate.jobId === job.id; });
      return '<article class="ent-panel ent-recruit-job-card"><div class="ent-panel-head"><span class="ent-recruit-job-mark">' + I('agent-preset-outline', 21) + '</span>' + badge(job.status, 'green') + '</div><h3>' + E(job.name) + '</h3><p class="ent-muted">' + E(job.department) + ' · ' + E(job.location) + '</p><p class="ent-recruit-salary">' + E(job.salary) + '</p><div class="ent-recruit-job-counts"><span><b>' + related.length + '</b><small>候选人</small></span><span><b>' + related.filter(function (candidate) { return ['初试', '复试'].indexOf(candidate.stage) >= 0; }).length + '</b><small>面试中</small></span><span><b>' + job.headcount + '</b><small>招聘名额</small></span></div><div class="ent-recruit-job-footer"><span class="ent-muted">负责人 ' + E(job.owner) + '</span>' + button('岗位详情', 'job-detail', 'data-id="' + E(job.id) + '"') + '</div></article>';
    }).join('') + '</div>';
  }
  function rules() {
    var job = jobById(state.ruleJob) || current.data.jobs[0];
    return '<div class="ent-toolbar"><div><h2>岗位评分规则</h2><p class="ent-muted">分岗位设置评估维度，规则变更后需要重新执行评分才会影响已有结果</p></div></div><div class="ent-recruit-rule-layout"><aside class="ent-panel ent-recruit-rule-nav"><h3>选择招聘岗位</h3>' + current.data.jobs.map(function (item) { return '<button type="button" class="' + (job.id === item.id ? 'active' : '') + '" data-recruit-action="rule-job" data-id="' + E(item.id) + '"><span>' + E(item.name) + '<small>' + E(item.department) + '</small></span>' + I('chevron-right-outline', 13) + '</button>'; }).join('') + '</aside><section class="ent-panel"><div class="ent-panel-head"><div><h3>' + E(job.name) + ' · 评分权重</h3><p class="ent-muted">每个维度按 0–100 分评估，再依照权重汇总</p></div>' + badge('合计 ' + job.weights.reduce(function (sum, weight) { return sum + Number(weight); }, 0) + '%', 'blue') + '</div><form data-recruit-rules-form><div class="ent-table-wrap"><table class="ent-table ent-recruit-weight-table"><thead><tr><th>评分维度</th><th>评估说明</th><th>权重</th></tr></thead><tbody>' + dimensions.map(function (dimension, index) { return '<tr><td>' + E(dimension.name) + '</td><td class="ent-muted">' + E(dimension.help) + '</td><td><label class="ent-recruit-weight-input"><input type="number" name="weight-' + dimension.id + '" min="0" max="100" step="1" required value="' + job.weights[index] + '" aria-label="' + E(dimension.name) + '权重"><span>%</span></label></td></tr>'; }).join('') + '</tbody></table></div><div class="ent-recruit-rule-note"><span>权重合计 <b data-recruit-weight-total>100%</b>，须等于 100%</span><span data-recruit-rule-error role="alert"></span></div><div class="ent-actions ent-recruit-rule-actions"><button type="button" class="ent-button" data-recruit-action="reset-weights">恢复默认权重</button><button class="ent-button ent-button-primary" type="submit">保存评分规则</button></div></form><div class="ent-recruit-sample-note">' + I('info-outline', 15) + '<span>演示评分展示预设维度结果，不代表对真实候选人的自动判断。招聘结论由负责人核实证据后填写。</span></div></section></div>';
  }
  function render(ctx) {
    ensure(ctx);
    return '<section class="ent-recruitment" data-ent-recruitment>' + tabs() + '<div class="ent-recruit-view">' + ({ overview: overview, candidates: candidates, jobs: jobs, rules: rules }[state.view] || overview)() + '</div><input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" multiple data-recruit-file hidden></section>';
  }
  function candidateDetail(id) {
    var candidate = candidateById(id);
    if (!candidate) return;
    var job = jobById(candidate.jobId);
    var assessment = candidate.assessment;
    var body = '<div class="ent-recruit-detail-head"><span class="ent-recruit-avatar large">' + E(candidate.name.slice(0, 1)) + '</span><div><h3>' + E(candidate.name) + '</h3><p class="ent-muted">' + E(candidate.sourceType === 'upload' ? candidate.resume.name : candidate.title + ' · ' + candidate.years + ' 年经验 · ' + candidate.city) + '</p></div>' + scoreBadge(candidate) + '</div><dl class="ent-recruit-detail-fields"><div><dt>应聘岗位</dt><dd>' + E(job ? job.name : '待选择岗位') + '</dd></div><div><dt>简历来源</dt><dd>' + E(candidate.source) + '</dd></div><div><dt>教育背景</dt><dd>' + E(candidate.sourceType === 'upload' ? '待解析' : candidate.school + ' · ' + candidate.degree) + '</dd></div><div><dt>简历文件</dt><dd>' + E(candidate.resume.name) + ' · ' + Math.max(1, Math.round(candidate.resume.size / 1024)) + ' KB</dd></div></dl>';
    if (assessment) body += '<div class="ent-recruit-section-head"><h3>多维评估</h3>' + badge('预设样例评分', 'orange') + '</div><p class="ent-muted">评分岗位：' + E(assessment.jobName) + ' · ' + E(dateText(assessment.at)) + ' · 以下证据来自内置简历样例</p><div class="ent-recruit-dimensions">' + assessment.dimensions.map(function (dimension) { return '<article><div><h4>' + E(dimension.name) + '<small>权重 ' + dimension.weight + '%</small></h4><b>' + dimension.score + '<small> / 100</small></b></div><span class="ent-recruit-dimension-bar"><i style="width:' + dimension.score + '%"></i></span><p>' + E(dimension.evidence) + '</p></article>'; }).join('') + '</div>';
    else body += '<div class="ent-recruit-pending-note">' + I('info-outline', 17) + '<div><b>' + (candidate.sourceType === 'upload' ? '文件已登记，等待简历解析' : '这位候选人尚未评分') + '</b><p>' + (candidate.sourceType === 'upload' ? '本地原型只保留文件名、大小和类型，未读取或解析文件内容，也未生成分数。可用内置样例体验完整评估流程。' : '在候选人列表勾选此人，选择岗位后执行演示评分。') + '</p></div></div>';
    body += '<div class="ent-recruit-section-head"><h3>人工评估与流程</h3></div><div class="ent-form-grid">' + C().select('招聘阶段', 'stage', stages, candidate.stage) + C().select('人工结论', 'conclusion', ['待人工确认', '建议进入下一轮', '建议录用', '保留观察', '不建议录用'], candidate.conclusion) + '</div><label class="ent-recruit-textarea-label">评估备注<textarea name="notes" rows="3" placeholder="记录面试核实情况、业务判断或下一步安排">' + E(candidate.notes) + '</textarea></label>';
    C().modal({ title: '候选人详情', body: body, submitLabel: '保存评估与阶段', wide: true, onSubmit: function (form) { candidate.stage = String(form.get('stage')); candidate.conclusion = String(form.get('conclusion')); candidate.notes = String(form.get('notes') || ''); activity('更新 ' + candidate.name + ' 的招聘阶段为「' + candidate.stage + '」'); if (!persist()) return false; C().closeModal(); C().toast('候选人评估已保存'); rerender(); } });
  }
  function jobDetail(id) {
    var job = jobById(id);
    if (!job) return;
    var related = current.data.candidates.filter(function (candidate) { return candidate.jobId === id; });
    C().modal({ title: job.name, wide: true, body: '<div class="ent-recruit-job-detail-meta">' + badge(job.status, 'green') + '<span>' + E(job.department) + ' · ' + E(job.location) + ' · ' + E(job.years) + '</span></div><div class="ent-recruit-job-detail-counts">' + C().metric('计划招聘', String(job.headcount) + ' 人', '负责人 ' + job.owner, 'blue') + C().metric('关联候选人', String(related.length), job.salary, 'purple') + '</div><h3>岗位职责</h3><ul class="ent-recruit-job-list">' + job.responsibilities.map(function (text) { return '<li>' + E(text) + '</li>'; }).join('') + '</ul><h3>任职要求</h3><ul class="ent-recruit-job-list">' + job.requirements.map(function (text) { return '<li>' + E(text) + '</li>'; }).join('') + '</ul><h3>关联候选人</h3><div class="ent-recruit-related">' + (related.length ? related.map(function (candidate) { return '<div><span class="ent-recruit-avatar">' + E(candidate.name.slice(0, 1)) + '</span><span>' + E(candidate.name) + '</span><span class="ent-muted">' + E(candidate.title) + '</span>' + stageBadge(candidate.stage) + scoreBadge(candidate) + '</div>'; }).join('') : '<p class="ent-muted">暂无候选人，可在候选人页面分配岗位</p>') + '</div>' });
  }
  function createJob() {
    C().modal({ title: '新增招聘岗位', wide: true, submitLabel: '创建岗位', body: '<div class="ent-form-grid">' + C().field('岗位名称', 'name', '', 'text', 'required maxlength="40" placeholder="例如：客户成功经理"') + C().field('所属部门', 'department', '', 'text', 'required maxlength="30"') + C().field('招聘人数', 'headcount', '1', 'number', 'required min="1" max="100"') + C().field('工作地点', 'location', '', 'text', 'required maxlength="40"') + C().field('薪酬范围', 'salary', '', 'text', 'required placeholder="例如：18–25K · 14薪"') + C().field('招聘负责人', 'owner', '', 'text', 'required maxlength="30"') + '</div><label class="ent-recruit-textarea-label">岗位职责<textarea name="responsibilities" rows="3" required placeholder="每行一条岗位职责"></textarea></label><label class="ent-recruit-textarea-label">任职要求<textarea name="requirements" rows="3" required placeholder="每行一条任职要求"></textarea></label>', onSubmit: function (form) { var job = { id: 'job-' + Date.now(), name: String(form.get('name')).trim(), department: String(form.get('department')).trim(), headcount: Number(form.get('headcount')), location: String(form.get('location')).trim(), salary: String(form.get('salary')).trim(), owner: String(form.get('owner')).trim(), years: '按岗位要求', responsibilities: String(form.get('responsibilities')).split('\n').filter(function (text) { return text.trim(); }), requirements: String(form.get('requirements')).split('\n').filter(function (text) { return text.trim(); }), weights: [30, 25, 20, 10, 15], status: '招聘中' }; if (!job.name || !job.department || !job.owner) { C().toast('请填写岗位名称、部门和负责人'); return false; } current.data.jobs.push(job); activity('创建招聘岗位「' + job.name + '」'); if (!persist()) return false; C().closeModal(); C().toast('招聘岗位已创建，可继续设置评分规则'); rerender(); } });
  }
  function importSamples() {
    var batch = ++current.data.sampleBatch;
    var additions = [
      { name: '唐嘉', title: '产品经理', years: 5, city: '上海', school: '南京大学', degree: '硕士', skills: '企业产品 · 数据分析', preset: [88, 86, 85, 90, 87] },
      { name: '顾言', title: '前端工程师', years: 4, city: '杭州', school: '武汉大学', degree: '本科', skills: 'React · TypeScript · 自动化测试', preset: [91, 87, 82, 85, 84] }
    ].map(function (item, index) { return Object.assign({}, item, { id: 'sample-' + batch + '-' + Date.now() + '-' + index, name: item.name + (batch > 1 ? ' · 样例' + batch : ''), jobId: state.targetJob, stage: '待筛选', source: '内置简历样例', sourceType: 'sample', appliedAt: timestamp(), scoreStatus: '待评分', conclusion: '待人工确认', notes: '', resume: { name: item.name + '_简历样例.pdf', size: 256800 + index * 32000, type: 'application/pdf' } }); });
    current.data.candidates = additions.concat(current.data.candidates); state.selected = additions.map(function (item) { return item.id; }); state.view = 'candidates'; state.query = ''; state.job = ''; state.stage = ''; activity('导入 2 份内置简历样例，已加入待评分列表'); if (persist()) C().toast('已导入 2 位样例候选人，选择评分岗位后可执行演示评分'); rerender();
  }
  function uploadFiles(input) {
    var files = Array.prototype.slice.call(input.files || []);
    if (!files.length) return;
    var valid = files.filter(function (file) { return /\.(pdf|docx|txt)$/i.test(file.name); });
    if (!valid.length) { C().toast('请选择 PDF、DOCX 或 TXT 文件'); input.value = ''; return; }
    var additions = valid.map(function (file, index) { return { id: 'upload-' + Date.now() + '-' + index, name: file.name.replace(/\.[^.]+$/, '').slice(0, 40), title: '简历待解析', city: '待解析', years: 0, school: '', degree: '', jobId: state.targetJob, stage: '待筛选', skills: '', source: '本地上传 · 待处理', sourceType: 'upload', appliedAt: timestamp(), scoreStatus: '待处理', conclusion: '待人工确认', notes: '', resume: { name: file.name, size: file.size, type: file.type || '未知类型', lastModified: file.lastModified } }; });
    current.data.candidates = additions.concat(current.data.candidates); state.view = 'candidates'; state.query = ''; state.job = ''; state.stage = ''; state.selected = []; activity('登记 ' + valid.length + ' 份上传简历，仅保存文件元数据'); if (persist()) C().toast('已登记 ' + valid.length + ' 份简历，等待处理' + (valid.length < files.length ? '；已跳过不支持的格式' : '')); else C().toast('简历暂存于本次页面，刷新后不会保留'); rerender();
  }
  function scoreSelected() {
    if (state.scoring) return;
    var chosen = state.selected.map(candidateById).filter(Boolean);
    if (!chosen.length) { C().toast('请先勾选需要评分的候选人'); return; }
    var samples = chosen.filter(function (candidate) { return candidate.sourceType === 'sample'; });
    if (!samples.length) { C().toast('上传简历尚未解析，请导入内置样例体验评分'); return; }
    var job = jobById(state.targetJob);
    state.scoring = true; rerender();
    window.setTimeout(function () {
      samples.forEach(function (candidate) { candidate.jobId = job.id; candidate.assessment = makeAssessment(candidate, job); candidate.scoreStatus = '已评分'; }); state.scoring = false; activity('按「' + job.name + '」规则完成 ' + samples.length + ' 位候选人的演示评分'); if (persist()) C().toast('已完成 ' + samples.length + ' 位样例评分' + (chosen.length > samples.length ? '；上传简历仍为待处理' : '')); else C().toast('评分结果仅保留于本次页面，刷新后不会保留'); rerender('[data-recruit-action="score"]');
    }, 650);
  }
  function assignJob() {
    if (state.scoring) { C().toast('评分进行中，请完成后再分配岗位'); return; }
    if (!state.selected.length) { C().toast('请先勾选需要分配岗位的候选人'); return; }
    var changed = 0;
    state.selected.map(candidateById).filter(Boolean).forEach(function (candidate) { if (candidate.jobId !== state.targetJob) { candidate.jobId = state.targetJob; delete candidate.assessment; candidate.scoreStatus = candidate.sourceType === 'upload' ? '待处理' : '待评分'; changed++; } });
    activity('为 ' + state.selected.length + ' 位候选人分配岗位「' + jobById(state.targetJob).name + '」'); if (persist()) C().toast(changed ? '岗位已分配，已有评分已清除，需按新岗位重新评估' : '所选候选人已在该岗位'); rerender();
  }
  function updateWeightTotal(form) {
    var values = dimensions.map(function (dimension) { return Number(form.elements['weight-' + dimension.id].value); });
    var total = values.reduce(function (sum, value) { return sum + value; }, 0);
    var target = form.querySelector('[data-recruit-weight-total]');
    if (target) { target.textContent = total + '%'; target.classList.toggle('is-invalid', total !== 100); }
    var error = form.querySelector('[data-recruit-rule-error]'); if (error) error.textContent = total === 100 ? '' : '请将权重合计调整为 100%';
    return values;
  }
  function bind(ctx) {
    ensure(ctx);
    var main = document.getElementById('main-content');
    var root = main && main.querySelector('[data-ent-recruitment]');
    if (!root || root.dataset.recruitBound === 'true') return;
    root.dataset.recruitBound = 'true';
    root.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-ent-view]');
      if (tab && root.contains(tab)) { state.view = tab.dataset.entView; rerender('[data-ent-view="' + state.view + '"]'); return; }
      var trigger = event.target.closest('[data-recruit-action]');
      if (!trigger || !root.contains(trigger)) return;
      var action = trigger.dataset.recruitAction;
      if (action === 'upload') root.querySelector('[data-recruit-file]').click();
      else if (action === 'import-samples') importSamples();
      else if (action === 'candidate-detail') candidateDetail(trigger.dataset.id);
      else if (action === 'job-detail') jobDetail(trigger.dataset.id);
      else if (action === 'create-job') createJob();
      else if (action === 'score') scoreSelected();
      else if (action === 'assign-job') assignJob();
      else if (action === 'reset-filters') { state.query = ''; state.job = ''; state.stage = ''; rerender('#recruit-candidate-search'); }
      else if (action === 'filter-stage') { state.view = 'candidates'; state.stage = trigger.dataset.stage; state.query = ''; state.job = ''; rerender(); }
      else if (action === 'show-pending' || action === 'view-candidates') { state.view = 'candidates'; state.query = ''; state.job = ''; state.stage = action === 'show-pending' ? '待筛选' : ''; rerender(); }
      else if (action === 'view-rules') { state.view = 'rules'; rerender(); }
      else if (action === 'rule-job') { state.ruleJob = trigger.dataset.id; rerender(); }
      else if (action === 'reset-weights') { var defaults = { 'job-product': [30, 30, 20, 10, 10], 'job-engineer': [35, 30, 15, 10, 10], 'job-operations': [25, 25, 20, 10, 20] }; var weights = defaults[state.ruleJob] || [30, 25, 20, 10, 15]; var form = root.querySelector('[data-recruit-rules-form]'); dimensions.forEach(function (dimension, index) { form.elements['weight-' + dimension.id].value = weights[index]; }); updateWeightTotal(form); }
    });
    root.addEventListener('input', function (event) {
      if (event.target.matches('[data-ent-input="recruit-search"]')) { state.query = event.target.value; if (!event.isComposing) rerender('#recruit-candidate-search'); }
      if (event.target.closest('[data-recruit-rules-form]')) updateWeightTotal(event.target.form);
    });
    root.addEventListener('compositionend', function (event) { if (event.target.matches('[data-ent-input="recruit-search"]')) { state.query = event.target.value; rerender('#recruit-candidate-search'); } });
    root.addEventListener('change', function (event) {
      var input = event.target;
      if (input.matches('[data-recruit-file]')) { uploadFiles(input); return; }
      if (input.matches('[data-recruit-filter]')) { state[input.dataset.recruitFilter] = input.value; rerender(); return; }
      if (input.matches('[data-recruit-target-job]')) { if (!state.scoring) state.targetJob = input.value; return; }
      if (input.matches('[data-recruit-select-all]')) { var ids = filtered().map(function (candidate) { return candidate.id; }); state.selected = input.checked ? Array.from(new Set(state.selected.concat(ids))) : state.selected.filter(function (id) { return ids.indexOf(id) < 0; }); rerender(); return; }
      if (input.matches('[data-recruit-select]')) { var id = input.dataset.recruitSelect; state.selected = state.selected.filter(function (item) { return item !== id; }); if (input.checked) state.selected.push(id); var count = root.querySelector('[data-recruit-selected-count]'); if (count) count.textContent = String(state.selected.length); var all = root.querySelector('[data-recruit-select-all]'); if (all) all.checked = filtered().every(function (candidate) { return state.selected.indexOf(candidate.id) >= 0; }); }
    });
    root.addEventListener('submit', function (event) {
      var form = event.target.closest('[data-recruit-rules-form]');
      if (!form) return;
      event.preventDefault();
      var values = updateWeightTotal(form);
      if (values.some(function (value) { return !Number.isInteger(value) || value < 0 || value > 100; }) || values.reduce(function (sum, value) { return sum + value; }, 0) !== 100) { form.querySelector('[data-recruit-rule-error]').textContent = '每项须为 0–100 的整数，权重合计须为 100%'; return; }
      var job = jobById(state.ruleJob); job.weights = values; activity('更新「' + job.name + '」的评分权重'); if (persist()) C().toast('评分规则已保存，已有评分保留评估时的规则快照'); rerender();
    });
  }

  registry['recruitment-suite'] = { render: render, bind: bind };
}());
