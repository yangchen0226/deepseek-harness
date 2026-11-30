(function () {
  'use strict';
  var D = window.DSH, WB = window.DSH_WORKBENCH, UI = window.DSH_WB_UI;
  var pages = window.DSH_WORKBENCH_PAGES;
  if (!D || !WB || !UI || !pages) return;
  var E = D.esc, I = D.icon, params = new URLSearchParams(window.location.search);
  var initialTab = params.get('tab');
  var tab = ['overview', 'report', 'orgmap'].indexOf(initialTab) >= 0 ? initialTab : 'overview';
  var scope = WB.reportScopes[params.get('scope')] ? params.get('scope') : 'mine';
  var date = WB.reportFor(params.get('date'), scope).date;
  var statusLabels = { pending: '待确认', applied: '已进化', 'rolled-back': '已回退' };

  function selectedAgent(id) { return scope === 'mine' || WB.reportScopes[scope].agents.indexOf(id) >= 0; }
  function actor(id) { return WB.agent(id) || { name: '执行体', scope: '', icon: 'agent-preset-outline' }; }
  function button(label, action, id, primary, extra) { return UI.button(label, action, id, primary, extra); }
  function link(label, action, id) { return UI.link(label, action, id); }
  function tasks(kind) {
    return WB.allTasks().filter(function (item) {
      return selectedAgent(item.agent) && (kind === 'review' ? item.status === 'review' : item.status === 'running' || item.status === 'paused');
    });
  }
  function deliveries(selectedScope) {
    var activeScope = selectedScope || scope;
    var matches = function (item) { return activeScope === 'mine' || WB.reportScopes[activeScope].agents.indexOf(item.agent) >= 0; };
    var archived = WB.allTasks().filter(function (item) { return item.status === 'complete' && matches(item); }).map(function (item) {
      var names = { 'recruit-review': '已确认面试名单', 'meeting-owners': '周会行动清单', 'policy-review': '已确认制度答复' };
      return Object.assign({}, item, { artifact: names[item.id] || item.title, time: '刚刚确认', day: WB.reports[0].date, count: '已归档', icon: 'deliver-doc' });
    });
    var history = WB.deliveries.filter(matches).slice().sort(function (left, right) {
      var byDay = right.day.localeCompare(left.day);
      if (byDay) return byDay;
      var leftTime = left.time.match(/\d{2}:\d{2}/), rightTime = right.time.match(/\d{2}:\d{2}/);
      return (rightTime ? rightTime[0] : '').localeCompare(leftTime ? leftTime[0] : '');
    });
    return archived.concat(history);
  }
  function stateBadge(item) { return '<span class="wbd-state ' + E(item.status) + '">' + statusLabels[item.status] + '</span>'; }
  function evolution(id) { return WB.evolutionsFor('mine').find(function (item) { return item.id === id; }); }
  function refresh(focusSelector) {
    pages.refresh();
    if (focusSelector) { var field = document.querySelector(focusSelector); if (field) field.focus({ preventScroll: true }); }
  }
  function updateUrl() {
    var url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    if (scope === 'mine') url.searchParams.delete('scope'); else url.searchParams.set('scope', scope);
    if (date === WB.reports[0].date) url.searchParams.delete('date'); else url.searchParams.set('date', date);
    window.history.replaceState(null, '', url);
  }
  function toolbar() {
    return '<div class="wbd-toolbar"><nav class="wb-page-tabs" role="tablist" aria-label="今日工作视图">' + [['overview', '待办与进展'], ['report', '每日汇总'], ['orgmap', '部门概览']].map(function (item) {
      return '<button type="button" role="tab" id="wbd-tab-' + item[0] + '" aria-controls="wbd-content" aria-selected="' + (tab === item[0]) + '" tabindex="' + (tab === item[0] ? '0' : '-1') + '" class="wb-page-tab' + (tab === item[0] ? ' active' : '') + '" data-wb-action="dashboard-tab" data-id="' + item[0] + '">' + item[1] + '</button>';
    }).join('') + '</nav><div class="wbd-workspace"><label><small>查看范围</small><select class="field" aria-label="选择查看范围" data-wbd-scope>' + Object.keys(WB.reportScopes).map(function (key) { return '<option value="' + key + '"' + (scope === key ? ' selected' : '') + '>' + E(WB.reportScopes[key].label) + '</option>'; }).join('') + '</select></label></div></div>';
  }
  function evolutionRow(item) {
    var person = actor(item.agent);
    return '<article class="wbd-evolution-row">' + UI.glyph(person.icon, 24) + '<div class="wbd-evolution-copy"><div class="wbd-evolution-identity"><h3>' + E(person.name) + '</h3><small>' + E(person.scope) + '</small>' + stateBadge(item) + '</div><p>' + E(item.summary) + '</p><div class="wbd-evidence"><span>' + item.feedbackCount + ' 次反馈</span><span>·</span>' + link(item.memoryCount + ' 条已授权记忆', 'dashboard-evidence', item.id) + '</div></div>' + button(item.status === 'applied' ? '查看结果 →' : '查看建议 →', 'dashboard-evolution', item.id, false).replace('class="btn"', 'class="btn wbd-outline"') + '</article>';
  }
  function taskRow(item) {
    var person = actor(item.agent);
    var short = { 'recruit-review': '36 份简历，推荐 3 人', 'meeting-owners': '2 项行动缺负责人', 'policy-review': '附 2 处制度引用' };
    return '<article class="wbd-task-row"><div><h3>' + E(item.title) + '</h3><p>' + E(person.name + ' · ' + (short[item.id] || item.summary)) + '</p></div>' + link(item.action, item.id === 'meeting-owners' ? 'assign-task' : 'review-task', item.id) + '</article>';
  }
  function deliveryRow(item) {
    return '<article class="wbd-delivery-row">' + UI.glyph(item.icon || 'deliver-doc', 19) + '<div><h3>' + E(item.artifact || item.title) + '</h3><p>' + E(actor(item.agent).name + ' · ' + item.time) + '</p></div><button type="button" class="wb-link" data-wb-action="delivery-detail" data-id="' + E(item.id) + '" aria-label="查看' + E(item.artifact || item.title) + '" title="查看' + E(item.artifact || item.title) + '">' + I('arrow-right', 17) + '</button></article>';
  }
  function reportPage() {
    var report = WB.reportFor(date, scope), latest = report.date === WB.reports[0].date, push = WB.pushSettings();
    var review = tasks('review'), recent = deliveries(), pending = report.evolutions.filter(function (item) { return item.status !== 'applied'; }).length;
    return '<div class="wbd-report-layout"><section class="wb-panel wbd-report" aria-label="运行日报"><div class="wbd-report-intro"><div class="wbd-report-copy"><div class="wbd-date">' + I('clock-outline', 19) + '<time datetime="' + report.date + '">' + E(report.label + ' · ' + report.weekday) + '</time></div><h2>' + (latest ? '今日运行日报' : E(report.label) + '运行日报') + '</h2><p class="wbd-report-summary">' + (scope === 'mine' ? '我负责的' : E(report.scopeLabel) + '的') + '<strong>' + report.agentCount + '</strong> 个执行体完成 <strong>' + report.tasks + '</strong> 项任务，<br>交付 <strong>' + report.deliverables + '</strong> 份成果' + (report.suggestionCount ? '，留下 <strong>' + report.suggestionCount + '</strong> 项改进建议' : '，运行记录已归档') + '</p><div class="wbd-push-line"><span>' + I('check-circle-outline', 16) + E(report.pushedAt) + ' 已自动推送</span>' + link('查看完整日报', 'dashboard-full-report') + '</div></div><label class="wbd-report-history"><span class="wbd-sr-only">选择历史日报</span><select class="field" aria-label="选择历史日报" data-wbd-date>' + WB.reports.map(function (item) { return '<option value="' + item.date + '"' + (report.date === item.date ? ' selected' : '') + '>' + (item.date === WB.reports[0].date ? '历史日报 · 今天' : item.label + ' · ' + item.weekday) + '</option>'; }).join('') + '</select></label><img class="wbd-report-art" src="assets/brand/execution-center/workbench-report-bear.png" alt="仔仔熊阅读运行报告" width="1024" height="768"></div><header class="wbd-evolution-heading"><h2>' + (pending ? '待确认的改进' : '执行体改进') + '<span class="wb-count">' + pending + '</span></h2><span>由负责人确认后进化</span></header>' + (report.evolutions.length ? report.evolutions.map(evolutionRow).join('') : '<div class="wbd-quiet-state">' + I('check-circle-outline', 23) + '<div><strong>' + (scope === 'enterprise' ? '暂无需要确认的改进' : '这一天没有新增改进建议') + '</strong><p>任务反馈会结合已授权记忆，整理为可确认的建议</p></div></div>') + '<footer class="wbd-report-footer"><span>' + I('clock-outline', 16) + (push.enabled ? '日报每天 ' + E(push.time) + ' 主动推送' : '日报主动推送已暂停') + '</span>' + link('推送设置', 'dashboard-push-settings') + '</footer></section><aside class="wbd-rail"><section class="wb-panel wbd-review-panel">' + UI.section('需要你确认', link('查看全部', 'all-decisions'), review.length) + (review.length ? review.slice(0, 3).map(taskRow).join('') : '<div class="wbd-quiet-state"><p>待办已处理完，新的结果会在这里等你确认</p></div>') + '</section><section class="wb-panel wbd-delivery-panel">' + UI.section('最近交付', link('全部', 'all-deliveries')) + '<p class="wbd-live-note">当前工作动态 · 与日报日期独立</p>' + recent.slice(0, 3).map(deliveryRow).join('') + '</section></aside></div>';
  }
  function orgMapPage() {
    var activated = WB.state().activatedSlots || [];
    var depts = [
      {
        name: '人事行政部',
        badge: '本周节省约 26.5 小时',
        tone: 'blue',
        activePosts: [
          { name: '招聘助理', status: '运行中', ledger: '招聘评估系统', app: 'recruitment-suite', note: '本周初筛 86 份简历，面试邀约经招聘负责人确认后发送' },
          { name: '会议秘书', status: '运行中', ledger: '会议待办与行政事务', app: 'admin-suite', note: '本周整理 12 场例会，自动跟进待办事项与截止日期' },
          { name: '入职助理', status: '运行中', ledger: '会议待办与行政事务', app: 'admin-suite', note: '本周核对 8 名新员工入职资料、设备领用与首周计划' },
          { name: '制度助手', status: '运行中', ledger: '企业制度知识库', app: 'admin-suite', note: '本周解答 32 次考勤与休假咨询，均附制度条款出处' }
        ],
        vacantPosts: [
          { id: 'slot-travel', name: '差旅与物资核对助手', saving: '预计每周节省 4.5 小时', recipe: '日常办公物资与差旅标准核对' }
        ]
      },
      {
        name: '商城运营部',
        badge: '常规咨询直答率 84%',
        tone: 'green',
        activePosts: [
          { name: '商城客服助手', status: '运行中', ledger: '商品咨询与售后工单', app: 'mall-suite', note: '本周处理 142 单咨询与售后，退款与补偿经值班主管审批' }
        ],
        vacantPosts: [
          { id: 'slot-mall-triage', name: '大促售后工单分流助手', saving: '预计高峰响应提速 3 倍', recipe: '按退换原因自动归类并预填处理建议' },
          { id: 'slot-mall-audit', name: '商品详情说明核对助手', saving: '预计每周节省 3 小时', recipe: '上架前核对规格参数与服务说明一致性' }
        ]
      }
    ];
    return (
      '<div class="v2-dept-stack">' +
        UI.stats([
          ['在岗数字同事', String(5 + activated.length) + ' 位', 'running'],
          ['关联业务应用', '3 个'],
          ['本周节省工时', (42.5 + activated.length * 4.5).toFixed(1) + ' 小时'],
          ['常规事项自动处理率', '78%', 'complete']
        ]) +
        depts.map(function (d) {
          return (
            '<section class="wb-panel">' +
              UI.section(d.name, '<span class="v2-tag v2-tag-' + d.tone + '">' + E(d.badge) + '</span>') +
              '<div class="v2-dept-grid">' +
                d.activePosts.map(function (p) {
                  return '<article class="v2-post-card"><div class="v2-post-head"><strong>' + UI.dot('complete') + E(p.name) + '</strong><span class="v2-tag v2-tag-green">' + E(p.status) + '</span></div><p>' + E(p.note) + '</p><div class="v2-post-foot"><a href="application-run.html?app=' + E(p.app) + '">关联：' + E(p.ledger) + ' →</a></div></article>';
                }).join('') +
                d.vacantPosts.map(function (v) {
                  var isLit = activated.indexOf(v.id) >= 0;
                  return isLit
                    ? '<article class="v2-post-card"><div class="v2-post-head"><strong>' + UI.dot('running') + E(v.name) + '</strong><span class="v2-tag v2-tag-blue">刚启用</span></div><p>已完成默认工作规则与记录表配置，可在「在岗同事」中随时微调。</p></article>'
                    : '<article class="v2-post-card is-vacant"><div class="v2-post-head"><strong>' + UI.dot('idle') + E(v.name) + '</strong><span class="v2-tag">可启用</span></div><p>' + E(v.recipe) + '（' + E(v.saving) + '）</p><div class="v2-post-foot"><span>推荐方案</span><button type="button" class="btn" style="min-height:28px;padding:3px 10px;font-size:12px" data-wb-action="activate-org-slot" data-id="' + E(v.id) + '">启用方案</button></div></article>';
                }).join('') +
              '</div>' +
            '</section>'
          );
        }).join('') +
        '<div class="ent-note" style="margin:0">' + I('info-outline', 15) + '<span>其他部门说明：销售跟进场景正在梳理标准流程模板；财务收付款与账务处理涉及资金安全，当前保持纯人工审批流程。</span></div>' +
      '</div>'
    );
  }

  function render() {
    return '<section class="page-content wb-page wb-workbench wb-dashboard" data-wb-page="workbench">' + UI.heading('今日工作', '集中处理待确认事项，查看团队任务进展与每日汇总', '<a class="btn" href="agents.html?tab=templates">场景方案</a>' + button('＋ 新建任务', 'create-agent', null, true)) + toolbar() + '<div id="wbd-content" class="wbd-view ' + (tab === 'overview' ? 'wbd-overview' : '') + '" role="tabpanel" aria-labelledby="wbd-tab-' + tab + '">' + (tab === 'orgmap' ? orgMapPage() : tab === 'report' ? reportPage() : pages.overview(scope)) + '</div></section>';
  }
  function overviewSuggestions(selectedScope) {
    var items = WB.evolutionsFor(selectedScope), pending = items.filter(function (item) { return item.status !== 'applied'; }).length;
    var curCases = WB.state().caseCount || 2;
    var caseBanner = '<div class="v2-adjust-summary"><div class="v2-adjust-head"><strong>近期审核调整记录</strong><span class="v2-tag">' + Math.min(curCases, 3) + ' / 3 次</span></div><p>单次调整仅作用于当前事项；同类调整累计满 3 次并经历史记录试跑验证后，会自动汇总为规则优化建议。</p>' + (curCases < 3 ? '<button type="button" class="wb-link" data-wb-action="simulate-third-case">模拟新增一次同类调整 ' + I('right-up-outline', 13) + '</button>' : '<span style="color:var(--blue);font-size:12px">已汇总生成新建议（见下方列表）</span>') + '</div>';
    var rejectedHtml = (WB.rejectedOverfits || []).map(function (r) {
      return '<div class="v2-unadopted-note"><strong>' + E(r.title) + '</strong><span>' + E(r.reason) + '</span></div>';
    }).join('');
    return '<section class="wb-panel wbd-overview-suggestions">' + UI.section('规则优化建议', '', pending) + caseBanner + (items.length ? items.map(evolutionRow).join('') : '<div class="wbd-quiet-state"><p>暂无待确认的规则建议</p></div>') + rejectedHtml + '</section>';
  }
  function fullReport() {
    var report = WB.reportFor(date, scope), sample = WB.deliveries.filter(function (item) { return selectedAgent(item.agent) && item.day === report.date; });
    UI.open(report.label + '运行日报', '<div class="wb-source-meta">' + UI.tag(report.scopeLabel, 'blue') + '<span>' + E(report.date + ' · ' + report.weekday) + '</span></div><p class="wb-dialog-lead">' + E(report.summary) + '</p><div class="wbd-detail-grid"><div class="wbd-fact"><span>完成任务</span><strong>' + report.tasks + '</strong><small>' + report.agentCount + ' 个执行体参与</small></div><div class="wbd-fact"><span>交付成果</span><strong>' + report.deliverables + '</strong><small>按成果归档时间统计</small></div><div class="wbd-fact"><span>人工反馈</span><strong>' + report.feedbackCount + '</strong><small>' + report.suggestionCount + ' 项改进建议</small></div></div><h3 class="wb-dialog-subheading">执行体运行明细</h3><div class="wbd-report-table" role="table" aria-label="执行体运行明细"><div class="wbd-report-table-row" role="row"><span role="columnheader">执行体</span><span role="columnheader">任务</span><span role="columnheader">成果</span><span role="columnheader">反馈</span></div>' + report.breakdown.map(function (row) { return '<div class="wbd-report-table-row" role="row"><span role="cell">' + E(actor(row.agent).name) + '</span><span role="cell">' + row.tasks + '</span><span role="cell">' + row.deliverables + '</span><span role="cell">' + row.feedback + '</span></div>'; }).join('') + '</div><div class="wbd-evidence-list">' + report.breakdown.map(function (row) { return '<article><strong>' + E(actor(row.agent).name) + '</strong><p>' + E(row.detail) + '</p></article>'; }).join('') + '</div><h3 class="wb-dialog-subheading">' + (sample.length === report.deliverables ? '当日交付' : '部分交付记录') + '</h3><div class="wb-related-list">' + (sample.length ? sample.map(function (item) { return '<button type="button" data-wb-action="delivery-detail" data-id="' + E(item.id) + '"><span>' + E(item.artifact + ' · ' + item.title) + '</span>' + I('right-up-outline', 13) + '</button>'; }).join('') : '<p class="wb-muted">这一天的示例成果已汇总至运行明细</p>') + '</div><p class="wb-dialog-note">日报为当日运行快照；当前待办和后续确认不会重写历史汇总</p>', button('关闭日报', 'close-dialog'), true);
  }
  function list(items) { return '<ul class="wbd-change-list">' + items.map(function (text) { return '<li>' + E(text) + '</li>'; }).join('') + '</ul>'; }
  function result(text, error) { return '<div class="wbd-result' + (error ? ' is-error' : '') + '" role="' + (error ? 'alert' : 'status') + '">' + I(error ? 'info-outline' : 'check-circle-outline', 17) + '<span>' + E(text) + '</span></div>'; }
  function evolutionDetail(id) {
    var item = evolution(id); if (!item) return;
    var person = actor(item.agent), applied = item.status === 'applied';
    var feedback = applied ? result('本地模拟验证已完成，当前运行版本为 ' + item.toVersion + '。更新记录已保存，可随时回退。') : item.status === 'rolled-back' ? result('已回退至 ' + item.fromVersion + '。建议和依据仍保留，可以重新确认。') : '';
    var history = (item.history || []).slice(0, 4).map(function (entry) { return '<p class="wb-dialog-note">' + E(entry.action === 'applied' ? '确认进化' : '回退版本') + ' · ' + E(entry.fromVersion + ' → ' + entry.toVersion) + ' · ' + E(new Date(entry.time).toLocaleString('zh-CN', { hour12: false })) + '</p>'; }).join('');
    var cf = item.counterfactual ? '<div class="wb-review-box" style="margin:12px 0"><h3>历史记录试跑对比</h3><div class="wb-dialog-facts" style="margin:8px 0"><div><span>改善偏差</span><strong>' + item.counterfactual.improved + ' 条</strong></div><div><span>原合格记录不受影响</span><strong>' + item.counterfactual.preservedGood + ' 条</strong></div><div><span>异常误判</span><strong>' + item.counterfactual.falsePositive + ' 条</strong></div></div><p class="wb-dialog-note">' + E(item.counterfactual.note) + '</p></div>' : '';
    UI.open(person.name + '的规则优化建议', '<div class="wb-source-meta">' + stateBadge(item) + '<span>' + E(item.scopeLabel) + '</span><span>依据多次审核调整汇总</span></div><h3 class="wbd-dialog-title">' + E(item.title) + '</h3><p class="wb-dialog-lead">' + E(item.description) + '</p><div class="wbd-version"><span>当前版本</span><strong>' + E(item.currentVersion) + '</strong><span>' + (applied ? '已启用新版本' : '确认后更新为 ' + item.toVersion) + '</span></div>' + cf + '<h3 class="wb-dialog-subheading">规则调整内容</h3>' + list(item.changes) + '<h3 class="wb-dialog-subheading">整理依据</h3><p class="wb-dialog-lead">汇总自 ' + item.feedbackCount + ' 次人工审核调整与 ' + item.memoryCount + ' 条部门记忆</p>' + link('查看参考依据', 'dashboard-evidence', id) + '<h3 class="wb-dialog-subheading">核对结果</h3>' + list(item.checks) + feedback + history, button('稍后处理', 'close-dialog') + button(applied ? '恢复上一版本' : item.status === 'rolled-back' ? '重新启用' : '确认更新规则', applied ? 'dashboard-rollback' : 'dashboard-confirm', id, !applied), true);
  }
  function evidenceDetail(id) {
    var item = evolution(id); if (!item) return;
    UI.open('改进建议的授权依据', '<p class="wb-dialog-lead">以下依据已由' + E(item.scopeLabel) + '授权，仅用于当前执行体的业务范围。</p><div class="wbd-evidence-list">' + item.evidence.map(function (entry) { return '<article><h3>' + E(entry.title) + '</h3><p>' + E(entry.detail) + '</p><div class="wb-source-meta">' + UI.tag(entry.authorization, 'blue') + '</div>' + link('核对引用原文', 'dashboard-evidence-source', id + ':' + entry.source) + '</article>'; }).join('') + '</div><p class="wb-dialog-note">个人记忆需单独授权后才能用于部门或企业执行体</p>', button('返回建议', 'dashboard-evolution', id), true);
  }
  function evidenceSource(value) {
    var parts = value.split(':'), item = evolution(parts[0]);
    var doc = WB.documents[parts[1]];
    if (!item || !doc || !item.evidence.some(function (entry) { return entry.source === parts[1]; })) return;
    UI.open(doc.title, '<div class="wb-source-meta">' + UI.tag('授权原文', 'blue') + '<span>' + E(doc.scope) + '</span></div><article class="wb-document">' + doc.paragraphs.map(function (text) { return '<p>' + E(text) + '</p>'; }).join('') + '</article><p class="wb-dialog-note">' + E(doc.date) + ' · 仅展示本次建议引用的示例片段</p>', button('返回授权依据', 'dashboard-evidence', item.id), true);
  }
  function confirmEvolution(id) {
    var item = evolution(id); if (!item || item.status === 'applied') return;
    UI.open('确认这次执行体进化', '<p class="wb-dialog-lead">' + E(actor(item.agent).name) + '将从 ' + E(item.currentVersion) + ' 更新至 ' + E(item.toVersion) + '。确认后先模拟回放验证，通过后保存新版本。</p>' + list(item.changes) + '<form id="wbd-confirm-form" class="wbd-settings-form" data-wbd-form="confirm" data-id="' + E(id) + '"><label class="wbd-check-row"><input type="checkbox" name="approved" required><span>我已核对调整内容与授权依据，同意在' + E(item.scopeLabel) + '的执行体中应用</span></label></form><p class="wb-dialog-note">验证过程中关闭窗口会取消本次操作，当前版本保持有效</p>', button('返回建议', 'dashboard-evolution', id) + '<button type="submit" class="btn wb-primary" form="wbd-confirm-form">确认并进化</button>', true);
  }
  function runEvolution(id) {
    var item = evolution(id); if (!item || item.status === 'applied') return;
    UI.open('正在验证改进', '<div class="wbd-validation" data-wbd-run="' + E(id) + '" aria-live="polite"><p class="wb-dialog-lead">正在回放历史样本，验证通过后应用新版本</p><ol class="wb-progress-steps">' + ['核对授权依据', '回放 ' + item.validation.samples + ' 条历史样本', '检查规则并保存 ' + item.toVersion].map(function (text, index) { return '<li class="' + (index === 0 ? 'current' : '') + '"><span>' + (index + 1) + '</span><div><strong>' + E(text) + '</strong><small>' + (index === 0 ? '正在处理' : '等待上一项完成') + '</small></div></li>'; }).join('') + '</ol><p class="wb-dialog-note">本地模拟 · 关闭窗口可取消</p></div>', button('取消本次进化', 'close-dialog'), true);
    var run = document.querySelector('[data-wbd-run]'), stage = 0;
    function advance() {
      if (!run || !run.isConnected) return;
      var rows = run.querySelectorAll('.wb-progress-steps li');
      rows[stage].className = 'done'; rows[stage].querySelector('small').textContent = '已通过';
      stage++;
      if (stage < rows.length) { rows[stage].className = 'current'; rows[stage].querySelector('small').textContent = '正在处理'; window.setTimeout(advance, 650); return; }
      if (!WB.applyEvolution(id)) { run.insertAdjacentHTML('beforeend', result('无法保存本次进化，请检查浏览器存储设置后重试', true)); document.querySelector('.wb-dialog-footer').innerHTML = button('返回建议', 'dashboard-evolution', id); return; }
      refresh(); evolutionDetail(id); D.toast('进化已完成，' + actor(item.agent).name + '已更新至 ' + item.toVersion);
    }
    window.setTimeout(advance, 650);
  }
  function rollbackDialog(id) {
    var item = evolution(id); if (!item || item.status !== 'applied') return;
    UI.open('回退执行体版本', '<p class="wb-dialog-lead">' + E(actor(item.agent).name) + '将从 ' + E(item.toVersion) + ' 回退至 ' + E(item.fromVersion) + '。本次建议、授权依据和操作记录会继续保留。</p>', button('保留当前版本', 'dashboard-evolution', id) + button('确认回退', 'dashboard-rollback-confirm', id));
  }
  function pushDialog() {
    var settings = WB.pushSettings();
    UI.open('日报推送设置', '<form id="wbd-push-form" class="wbd-settings-form" data-wbd-form="push"><label class="wbd-check-row"><input type="checkbox" name="enabled"' + (settings.enabled ? ' checked' : '') + '><span>每天主动推送运行日报</span></label><label class="wb-form-label">推送时间<input class="field" type="time" name="time" value="' + E(settings.time) + '" required' + (settings.enabled ? '' : ' disabled') + '></label><div class="wbd-detail-grid"><div class="wbd-fact"><span>接收方式</span><small>' + E(settings.channelLabel) + '</small></div><div class="wbd-fact"><span>接收人</span><small>' + E(settings.recipientLabel) + '</small></div><div class="wbd-fact"><span>时区</span><small>北京时间</small></div></div><small>日报汇总任务、交付和改进建议，进化操作由负责人确认。</small></form><p class="wb-dialog-note">演示设置保存在当前浏览器，未连接真实通知服务</p>', button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="wbd-push-form">保存设置</button>');
  }
  function allItems(kind) {
    var isDelivery = kind === 'all-deliveries', values = isDelivery ? deliveries() : tasks(kind === 'all-decisions' ? 'review' : 'running');
    var title = isDelivery ? '全部交付' : kind === 'all-decisions' ? '待我确认' : '正在推进';
    UI.open(title, '<div class="wb-source-meta">' + UI.tag(WB.reportScopes[scope].label, 'blue') + '<span>当前工作动态 · ' + values.length + ' 项</span></div><div class="wbd-all-list">' + (values.length ? values.map(function (item) {
      if (isDelivery) return deliveryRow(item);
      if (kind === 'all-decisions') return taskRow(item);
      return '<article class="wbd-task-row"><div><h3>' + E(item.title) + '</h3><p>' + E(actor(item.agent).name + ' · ' + (item.status === 'paused' ? '已暂停' : '已完成 ' + item.step + '/' + item.steps.length + ' 步')) + '</p></div>' + link('查看进度', 'progress-task', item.id) + '</article>';
    }).join('') : UI.empty('没有待处理事项', '新的任务动态会在这里显示')) + '</div>', button('返回工作台', 'close-dialog'), true);
  }
  function handle(action, el) {
    var id = el.dataset.id;
    if (action === 'dashboard-tab') { if (tab !== id && ['overview', 'report', 'orgmap'].indexOf(id) >= 0) { tab = id; updateUrl(); refresh('[data-wb-action="dashboard-tab"][data-id="' + id + '"]'); } return true; }
    if (action === 'simulate-third-case') { WB.recordExceptionCase('模拟第3次跨行业ToB经验折算判例'); refresh(); D.toast('已满 3/3 条同类判例！完成 20 单防误伤回测并生成新 SOP 提案'); return true; }
    if (action === 'activate-org-slot') { WB.activateOrgSlot(id); refresh(); D.toast('已按标准能力包配方点亮该数字岗位（账本与同事已就绪）'); return true; }
    if (action === 'dashboard-full-report') { fullReport(); return true; }
    if (action === 'dashboard-evolution') { evolutionDetail(id); return true; }
    if (action === 'dashboard-evidence') { evidenceDetail(id); return true; }
    if (action === 'dashboard-evidence-source') { evidenceSource(id); return true; }
    if (action === 'dashboard-confirm') { confirmEvolution(id); return true; }
    if (action === 'dashboard-rollback') { rollbackDialog(id); return true; }
    if (action === 'dashboard-rollback-confirm') {
      if (!WB.rollbackEvolution(id)) { document.querySelector('.wb-dialog-body').insertAdjacentHTML('beforeend', result('未能保存回退结果，请重试', true)); return true; }
      refresh(); evolutionDetail(id); D.toast('已回退至 ' + evolution(id).fromVersion); return true;
    }
    if (action === 'dashboard-push-settings') { pushDialog(); return true; }
    if (['all-decisions', 'all-progress', 'all-deliveries'].indexOf(action) >= 0) { allItems(action); return true; }
    return false;
  }
  document.addEventListener('change', function (event) {
    var target = event.target;
    if (target.matches('[data-wbd-scope]')) { scope = WB.reportScopes[target.value] ? target.value : 'mine'; updateUrl(); refresh('[data-wbd-scope]'); }
    if (target.matches('[data-wbd-date]')) { date = WB.reportFor(target.value, scope).date; updateUrl(); refresh('[data-wbd-date]'); }
    if (target.matches('[data-wbd-form="push"] [name="enabled"]')) { target.form.elements.time.disabled = !target.checked; }
  });
  document.addEventListener('submit', function (event) {
    var form = event.target, kind = form.dataset.wbdForm;
    if (!kind) return;
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (kind === 'confirm') { if (form.elements.approved.checked) runEvolution(form.dataset.id); return; }
    if (kind === 'push') {
      var saved = WB.savePushSettings({ enabled: form.elements.enabled.checked, time: form.elements.time.value });
      if (!saved) { var error = form.querySelector('[role="alert"]'); if (!error) form.insertAdjacentHTML('beforeend', result('设置未能保存，请检查时间后重试', true)); return; }
      refresh(); UI.close(); D.toast('日报推送设置已保存');
    }
  });
  document.addEventListener('keydown', function (event) {
    var target = event.target.closest('[data-wb-action="dashboard-tab"]');
    if (!target || ['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(event.key) < 0) return;
    event.preventDefault();
    tab = event.key === 'Home' ? 'overview' : event.key === 'End' ? 'report' : tab === 'report' ? 'overview' : 'report';
    updateUrl(); refresh('[data-wb-action="dashboard-tab"][data-id="' + tab + '"]');
  });
  window.DSH_DASHBOARD = { render: render, handle: handle, overviewSuggestions: overviewSuggestions, deliveries: deliveries };
  window.DSH_PAGES.workbench = { title: '工作台', render: render };
}());
