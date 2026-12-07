(function () {
  'use strict';
  var D = window.DSH, E = D.esc, I = D.icon;
  var WB = window.DSH_WORKBENCH, UI = window.DSH_WB_UI;
  if (!WB || !UI) return;
  var requestedAgentTab = new URLSearchParams(window.location.search).get('tab');
  var agentTab = ['agents', 'report', 'builtin', 'templates'].indexOf(requestedAgentTab) >= 0 ? requestedAgentTab : 'agents';
  var ownedSearch = '';
  var ownedStatus = '';
  var builtinSearch = '';
  var builtinCategory = '';
  var templateSearch = '';
  var templateScene = '';
  var memoryScope = 'personal';
  var memoryTab = 'library';

  function actionButton(label, action, id, primary) { return UI.button(label, action, id, primary); }
  function actionLink(label, action, id) { return UI.link(label, action, id); }
  function agent(id) { return WB.agent(id) || { name: '未知数字同事', scope: '—', icon: 'agent-preset-outline' }; }
  function statusText(status) { return { review: '待确认', running: '工作中', paused: '已暂停', idle: '待命', complete: '已完成' }[status] || status; }
  function statusBadge(status) { return '<span class="wb-status wb-status-' + status + '">' + UI.dot(status === 'paused' ? 'idle' : status) + statusText(status) + '</span>'; }
  function taskAction(task) {
    if (task.status === 'complete') return 'delivery-detail';
    if (task.status === 'review') return task.id === 'meeting-owners' ? 'assign-task' : 'review-task';
    return 'progress-task';
  }
  function metaIcon(name, text) { return '<span class="wb-meta-item">' + I(name, 13) + E(text) + '</span>'; }
  function panel(cls, content) { return '<section class="wb-panel' + (cls ? ' ' + cls : '') + '">' + content + '</section>'; }

  function scopeIncludes(id, scope) { return (WB.reportScopes[scope || 'mine'] || WB.reportScopes.mine).agents.indexOf(id) >= 0; }
  function agentList(scope) {
    var list = WB.agents.filter(function (item) { return scopeIncludes(item.id, scope); });
    return '<div class="wb-agent-list">' + list.map(function (item) {
      return '<button type="button" class="wb-agent-row" data-wb-action="agent-detail" data-id="' + item.id + '">' + UI.glyph(item.icon, 18) + '<span class="wb-agent-row-copy"><strong>' + E(item.name) + '</strong><small>' + E(item.scope) + '</small></span>' + statusBadge(item.status) + '</button>';
    }).join('') + '</div>';
  }
  function decisionRow(task) {
    var actor = agent(task.agent);
    var done = WB.state().decisions[task.id];
    return '<article class="wb-decision-row' + (done ? ' is-complete' : '') + '"><div class="wb-row-icon wb-row-icon-warn">' + UI.dot(done ? 'complete' : 'review') + '</div><div class="wb-row-copy"><h3>' + E(task.title) + '</h3><p>' + E(task.summary) + '</p><div class="wb-row-meta">' + metaIcon(actor.icon, actor.name + ' · ' + actor.scope) + '<span>' + E(task.time) + '</span></div></div><div class="wb-row-action">' + (done ? '<span class="wb-confirmed">已确认</span>' : actionButton(task.action, task.id === 'meeting-owners' ? 'assign-task' : 'review-task', task.id, true)) + '</div></article>';
  }
  function progressRow(task) {
    var actor = agent(task.agent), percentage = Math.round((task.step / task.steps.length) * 100);
    return '<article class="wb-progress-row"><div class="wb-progress-main"><div class="wb-progress-title"><span>' + UI.dot(task.status === 'paused' ? 'idle' : 'running') + '<strong>' + E(task.title) + '</strong></span><span class="wb-step-count">' + (task.status === 'paused' ? '已暂停 · ' : '') + '已完成 ' + task.step + '/' + task.steps.length + ' 步</span></div><div class="wb-progress-track"><span style="width:' + percentage + '%"></span></div></div><div class="wb-progress-meta"><span>' + E(actor.name) + ' · ' + E(task.summary) + '</span>' + actionLink('查看进度', 'progress-task', task.id) + '</div></article>';
  }
  function deliveryRow(item) {
    var actor = agent(item.agent);
    return '<article class="wb-delivery-row"><div class="wb-delivery-task"><strong>' + E(item.title) + '</strong><span>' + E(actor.name) + '</span></div><div class="wb-delivery-artifact"><span class="wb-artifact-icon">' + I(item.icon, 15) + '</span><button type="button" class="wb-artifact-link" data-wb-action="delivery-detail" data-id="' + E(item.id) + '">' + E(item.artifact) + '</button><small>' + E(item.count) + '</small></div><time>' + E(item.time) + '</time><div>' + actionLink('查看成果', 'delivery-detail', item.id) + '</div></article>';
  }
  function templateStrip() {
    return '<div class="wb-template-strip"><span>从场景模板开始：</span>' + WB.templates.slice(0, 3).map(function (item) { return '<button type="button" data-wb-action="template-detail" data-id="' + item.id + '">' + E(item.name) + I('right-up-outline', 13) + '</button>'; }).join('') + '</div>';
  }
  function workbenchPage() {
    if (window.DSH_DASHBOARD && typeof window.DSH_DASHBOARD.render === 'function') {
      return window.DSH_DASHBOARD.render();
    }
    return '<section class="page-content wb-page wb-workbench" data-wb-page="workbench">' +
      UI.heading('今日工作', '让数字同事推进任务，让你专注确认与决策', '<button type="button" class="btn" data-wb-action="workspace-select">我的工作台⌄</button>' + actionButton('＋ 创建数字同事', 'create-agent', null, true)) + workbenchOverview('mine') + '</section>';
  }
  function workbenchOverview(scope) {
    var tasks = WB.allTasks().filter(function (task) { return scopeIncludes(task.agent, scope); });
    var review = tasks.filter(function (task) { return task.status === 'review'; });
    var running = tasks.filter(function (task) { return task.status === 'running' || task.status === 'paused'; });
    var activeCount = running.filter(function (task) { return task.status === 'running'; }).length;
    var deliveries = window.DSH_DASHBOARD && typeof window.DSH_DASHBOARD.deliveries === 'function' ? window.DSH_DASHBOARD.deliveries(scope) : WB.deliveries.filter(function (item) { return scopeIncludes(item.agent, scope); });
    var daily = WB.reportFor(WB.reports[0].date, scope);
    return UI.stats([['待我确认', String(review.length), 'review'], ['正在执行', String(activeCount), 'running'], ['今日交付', String(daily.deliverables)], ['可用数字同事', String(WB.agents.filter(function (item) { return scopeIncludes(item.id, scope); }).length)]]) + '<div class="wb-two-col wb-agents-grid"><div class="wb-main-stack">' +
        panel('wb-decisions', UI.section('需要你确认', actionLink('查看全部', 'all-decisions'), review.length) + (review.length ? review.map(decisionRow).join('') : UI.empty('没有待确认事项', '新的任务结果会在这里等待你的决定')) ) +
        panel('wb-progress', UI.section('正在推进', actionLink('查看全部', 'all-progress')) + (running.length ? running.map(progressRow).join('') : UI.empty('当前没有运行中的任务', '从场景模板开始一个任务吧'))) +
        '</div><aside class="wb-side-stack">' + panel('wb-agents-panel', UI.section('我的数字同事', '<a class="wb-link" href="agents.html?tab=agents">全部' + I('right-up-outline', 13) + '</a>') + agentList(scope)) +
        (window.DSH_DASHBOARD ? window.DSH_DASHBOARD.overviewSuggestions(scope) : '') + '</aside></div>' +
        panel('wb-deliveries', UI.section('最近交付', actionLink('查看全部', 'all-deliveries')) + '<div class="wb-delivery-head"><span>任务</span><span>交付成果</span><span>交付时间</span><span>操作</span></div>' + deliveries.slice(0, 3).map(deliveryRow).join('') + '<div class="wb-panel-foot">最近 ' + Math.min(3, deliveries.length) + ' 项交付</div>') + templateStrip();
  }
  function agentsPage() {
    var pendingEvo = WB.evolutionsFor('mine').filter(function (item) { return item.status !== 'applied'; }).length;
    return '<section class="page-content wb-page wb-agents" data-wb-page="agents">' +
      UI.heading('数字同事', '把重复工作交给数字同事', actionButton('＋ 创建数字同事', 'create-agent', null, true)) +
      '<nav class="wb-page-tabs" aria-label="数字同事视图">' + [['agents', '我的同事'], ['report', '进化日报'], ['builtin', '官方内置'], ['templates', '能力模板']].map(function (item) {
        var badge = item[0] === 'report' && pendingEvo > 0 ? '<span class="wb-tab-badge">' + pendingEvo + '</span>' : '';
        return '<button type="button" class="wb-page-tab' + (agentTab === item[0] ? ' active' : '') + '" aria-current="' + (agentTab === item[0] ? 'page' : 'false') + '" data-wb-action="agent-tab" data-id="' + item[0] + '">' + item[1] + badge + '</button>';
      }).join('') + '</nav>' +
      '<div class="ec-tab-content">' + (agentTab === 'agents' ? agentDirectory() : agentTab === 'report' ? (window.DSH_DASHBOARD && window.DSH_DASHBOARD.renderReportSection ? agentReportSummary() + window.DSH_DASHBOARD.renderReportSection() : agentDirectory()) : agentTab === 'builtin' ? builtinDirectory() : templateDirectory()) + '</div></section>';
  }
  function agentReportSummary() {
    var report = WB.reportFor(WB.reports[0].date, 'mine');
    return '<section class="ec-report-summary" aria-label="进化日报摘要"><div><h2>每天掌握协作成果与进化建议</h2><p>查看数字同事交付与反馈，确认后再升级工作规则</p></div>' + UI.stats([['参与同事', report.agentCount], ['完成任务', report.tasks], ['交付成果', report.deliverables], ['进化建议', report.suggestionCount]]) + '</section>';
  }
  function executionHero(title, description, steps) {
    return '<section class="ec-hero" aria-labelledby="ec-hero-title"><div class="ec-hero-copy"><h2 id="ec-hero-title">' + E(title) + '</h2><p>' + E(description) + '</p><ol class="ec-hero-steps">' + steps.map(function (step, index) { return '<li><span>' + (index + 1) + '</span>' + E(step) + '</li>'; }).join('') + '</ol></div><img class="ec-hero-art" src="assets/brand/execution-center/hero-work-assistant.png" alt="仔仔熊在工作台旁协助完成任务" width="959" height="206"></section>';
  }
  function slimStatusBadge(status) {
    var label = statusText(status);
    var inner = status === 'running'
      ? '<span class="ec-wave-bars" aria-hidden="true"><i></i><i></i><i></i></span>' + E(label)
      : UI.dot(status === 'paused' ? 'idle' : status) + E(label);
    return '<span class="ec-pulse-badge is-' + E(status === 'paused' ? 'idle' : status) + '">' + inner + '</span>';
  }
  function slimPromptPill(example) {
    return '<div class="ec-prompt-pill"><span class="q" aria-hidden="true">❞</span><span class="q-text">“' + E(example) + '”</span></div>';
  }
  function ownedAgentAction(item) {
    var task = WB.allTasks().find(function (value) { return value.agent === item.id && value.status === item.status && (value.status === 'review' || value.status === 'running'); });
    if (task) {
      var isReview = task.status === 'review';
      return '<button type="button" class="ec-btn-clean ' + (isReview ? 'primary' : 'ghost') + '" data-wb-action="' + E(taskAction(task)) + '" data-id="' + E(task.id) + '">' + (isReview ? '处理待确认' : '查看进度') + '</button>';
    }
    var action = item.builtinId ? 'use-builtin' : 'use-agent';
    var targetId = item.builtinId || item.id;
    return '<button type="button" class="ec-btn-clean ghost" data-wb-action="' + E(action) + '" data-id="' + E(targetId) + '">开始会话 →</button>';
  }
  function agentDirectory() {
    var items = WB.agents;
    return executionHero('让熟悉业务的数字同事继续工作', '接着推进手头任务，或用一句话开始新的协作', ['选同事', '交任务', '看结果']) +
      '<div class="ec-search-row"><label class="wb-search ec-search">' + I('search-outline', 17) + '<input type="search" placeholder="找一位同事，或搜索你想做的工作" aria-label="搜索数字同事名称或能力" value="' + E(ownedSearch) + '" data-wb-filter="agents"></label><span class="ec-catalog-count" data-wb-agent-count aria-live="polite">' + items.length + ' 位数字同事</span></div>' +
      '<div class="ec-categories" role="group" aria-label="筛选数字同事状态">' + [['', '全部'], ['running', '工作中'], ['review', '待确认'], ['idle', '待命']].map(function (entry) {
        var count = entry[0] ? items.filter(function (item) { return item.status === entry[0]; }).length : items.length;
        return '<button type="button" class="ec-category' + (ownedStatus === entry[0] ? ' active' : '') + '" aria-pressed="' + (ownedStatus === entry[0]) + '" data-wb-action="owned-status" data-id="' + entry[0] + '">' + (entry[0] ? UI.dot(entry[0]) : '') + entry[1] + '<span class="ec-filter-count">' + count + '</span></button>';
      }).join('') + '</div><div class="ec-card-grid ec-owned-cards">' + items.map(function (item) {
        var metricHtml = item.statNum
          ? '<span class="ec-metric-left">' + E(item.statLabel) + ' <strong>' + E(item.statNum) + '</strong> ' + E(item.statUnit) + '</span>'
          : '<span class="ec-metric-left">' + E(item.measure) + '</span>';
        return '<article class="ec-card ec-owned-card ec-slim-card" data-agent-search="' + E((item.name + item.scope + item.description + item.summary + item.example + item.deliverable + item.skills.join(' ')).toLowerCase()) + '" data-agent-status="' + E(item.status) + '">' +
          '<header class="ec-card-heading">' +
            '<img class="ec-card-icon" src="assets/brand/execution-center/icon-' + E(item.artwork) + '.png" alt="" width="54" height="54">' +
            '<div class="ec-card-identity"><h3><button type="button" class="ec-card-title-btn" data-wb-action="agent-detail" data-id="' + E(item.id) + '">' + E(item.name) + '</button></h3><span>' + E(item.scope) + '</span></div>' +
            '<span class="ec-card-state" style="padding:0;background:transparent">' + slimStatusBadge(item.status) + '</span>' +
          '</header>' +
          '<p class="ec-card-purpose">' + E(item.summary) + '</p>' +
          slimPromptPill(item.example) +
          '<footer>' +
            metricHtml +
            ownedAgentAction(item) +
          '</footer></article>';
      }).join('') + '</div><div data-wb-agent-empty hidden>' + UI.empty('没有找到匹配的数字同事', '试试其他关键词，或清除状态条件', actionButton('清除筛选', 'clear-owned-filter')) + '</div>';
  }
  function builtinDirectory() {
    var categories = Array.from(new Set(WB.builtinAgents.map(function (item) { return item.category; })));
    return executionHero('找一位擅长这件事的数字同事', '选好能力，补充需求，就能在会话中开始协作', ['选能力', '说需求', '看结果']) +
      '<div class="ec-search-row"><label class="wb-search ec-search">' + I('search-outline', 17) + '<input type="search" placeholder="你想完成什么工作？" aria-label="搜索内置数字同事" value="' + E(builtinSearch) + '" data-wb-builtin-search></label><span class="ec-catalog-count" data-wb-builtin-count aria-live="polite">' + WB.builtinAgents.length + ' 个官方数字同事</span></div>' +
      '<div class="ec-categories" role="group" aria-label="筛选内置数字同事分类">' + [''].concat(categories).map(function (category) { return '<button type="button" class="ec-category' + (builtinCategory === category ? ' active' : '') + '" aria-pressed="' + (builtinCategory === category) + '" data-wb-action="builtin-category" data-id="' + E(category) + '">' + E(category || '全部') + '</button>'; }).join('') + '</div>' +
      '<div class="ec-card-grid ec-builtin-cards">' + WB.builtinAgents.map(function (item) {
        var added = WB.isBuiltinAdded(item.id);
        return '<article class="ec-card ec-builtin-card ec-slim-card" data-builtin-search="' + E((item.name + item.category + item.description + item.summary + item.example + item.skills.join(' ')).toLowerCase()) + '" data-builtin-category="' + E(item.category) + '">' +
          '<header class="ec-card-heading">' +
            '<img class="ec-card-icon" src="assets/brand/execution-center/icon-' + E(item.artwork) + '.png" alt="" width="54" height="54">' +
            '<div class="ec-card-identity"><h3><button type="button" class="ec-card-title-btn" data-wb-action="builtin-detail" data-id="' + E(item.id) + '">' + E(item.name) + '</button></h3><span>' + E(item.category) + '</span></div>' +
            '<span class="ec-official-tag' + (added ? ' is-added' : '') + '">' + (added ? I('check-outline', 13) + '已添加' : '官方') + '</span>' +
          '</header>' +
          '<p class="ec-card-purpose">' + E(item.summary) + '</p>' +
          slimPromptPill(item.example) +
          '<footer>' +
            actionLink('查看详情', 'builtin-detail', item.id) +
            '<button type="button" class="ec-btn-clean ' + (added ? 'ghost' : 'secondary') + '" data-wb-action="' + (added ? 'use-builtin' : 'add-builtin') + '" data-id="' + E(item.id) + '">' + (added ? '开始会话' : '添加到我的同事') + '</button>' +
          '</footer></article>';
      }).join('') + '</div><div data-wb-builtin-empty hidden>' + UI.empty('没有找到匹配的内置数字同事', '试试其他关键词，或清除分类条件', actionButton('清除筛选', 'clear-builtin-filter')) + '</div>';
  }
  function templateDirectory() {
    var scenes = Array.from(new Set(WB.templates.map(function (item) { return item.scene; })));
    return executionHero('从业务场景，搭出你的数字同事', '选一个模板，在会话中补充业务规则，再测试协作效果', ['选场景', '说规则', '测效果']) +
      '<div class="ec-search-row"><label class="wb-search ec-search">' + I('search-outline', 17) + '<input type="search" placeholder="你想为哪项业务搭建数字同事？" aria-label="搜索能力模板" value="' + E(templateSearch) + '" data-wb-template-search></label><span class="ec-catalog-count" data-wb-template-count aria-live="polite">' + WB.templates.length + ' 个能力模板</span></div>' +
      '<div class="ec-categories" role="group" aria-label="筛选模板场景">' + [''].concat(scenes).map(function (scene) { return '<button type="button" class="ec-category' + (templateScene === scene ? ' active' : '') + '" aria-pressed="' + (templateScene === scene) + '" data-wb-action="template-scene" data-id="' + E(scene) + '">' + E(scene || '全部') + '</button>'; }).join('') + '</div>' +
      '<div class="ec-card-grid ec-template-cards">' + WB.templates.map(function (item) {
        return '<article class="ec-card ec-template-card ec-slim-card" data-template-search="' + E((item.name + item.scene + item.description + item.example + item.result).toLowerCase()) + '" data-template-scene="' + E(item.scene) + '">' +
          '<header class="ec-card-heading">' +
            '<img class="ec-card-icon" src="assets/brand/execution-center/icon-' + E(item.artwork) + '.png" alt="" width="54" height="54">' +
            '<div class="ec-card-identity"><h3><button type="button" class="ec-card-title-btn" data-wb-action="template-detail" data-id="' + E(item.id) + '">' + E(item.name) + '</button></h3><span>' + E(item.scene + '场景') + '</span></div>' +
            '<span class="ec-official-tag">可定制</span>' +
          '</header>' +
          '<p class="ec-card-purpose">' + E(item.description) + '</p>' +
          slimPromptPill(item.example) +
          '<footer>' +
            actionLink('查看模板', 'template-detail', item.id) +
            '<button type="button" class="ec-btn-clean ghost" data-wb-action="use-template" data-id="' + E(item.id) + '">使用模板 →</button>' +
          '</footer></article>';
      }).join('') + '</div><div data-wb-template-empty hidden>' + UI.empty('没有找到匹配的能力模板', '试试其他业务关键词，或清除场景条件', actionButton('清除筛选', 'clear-template-filter')) + '</div>';
  }
  function memoryStats(scope) {
    var items = WB.memories(scope), count = items.length;
    return UI.stats([['我的记忆', String(count)], ['本周新增', scope === 'personal' ? '12' : '3'], ['本周使用', scope === 'personal' ? '46' : '18'], ['待处理', String(WB.pendingMemories().length + (scope === 'personal' ? 1 : 0)), 'review']]);
  }
  function memoryScopes() {
    var notes = { personal: '仅自己可见 · 跨工作区使用', department: '人事行政部可见 · 由负责人确认', enterprise: '企业共享 · 仅使用已授权内容' };
    return '<div class="wb-memory-scope-row"><div class="wb-scope-tabs" role="tablist">' + [['personal', '个人'], ['department', '部门'], ['enterprise', '企业']].map(function (item) { return '<button type="button" role="tab" aria-selected="' + (memoryScope === item[0]) + '" class="wb-scope-tab' + (memoryScope === item[0] ? ' active' : '') + '" data-wb-action="memory-scope" data-id="' + item[0] + '">' + item[1] + '</button>'; }).join('') + '</div><span class="wb-scope-note">' + I('shield-outline', 14) + E(notes[memoryScope]) + '</span><span class="wb-share-note">分享前由你确认 ' + I('info-outline', 13) + '</span></div>';
  }
  function memoryComposer() {
    return '<section class="wb-memory-composer"><div class="wb-bear-visual">' + D.fish(70, 'assistant') + '<span class="wb-bear-note">·</span></div><div class="wb-memory-compose-body"><h2>记住关键背景，下次少解释一步</h2><form data-wb-form="memory-add"><textarea class="field" name="content" rows="2" placeholder="例如：汇报时先给结论，再列风险与下一步行动" aria-label="记住一条内容" data-wb-memory-input maxlength="240"></textarea><div class="wb-memory-compose-foot"><span>' + I('link-outline', 13) + '可关联原始会话或知识文档</span><button type="submit" class="btn wb-primary wb-memory-save" disabled>保存</button></div></form></div></section>';
  }
  function memoryRow(item) {
    var scopeText = item.scope === 'personal' ? '仅自己可见' : item.scope === 'department' ? '人事行政部可见' : '企业共享';
    return '<article class="wb-memory-row" data-memory-id="' + E(item.id) + '" data-memory-search="' + E((item.title + item.content + item.kind + item.source).toLowerCase()) + '" data-memory-kind="' + E(item.kind) + '"><div class="wb-memory-row-main"><div class="wb-memory-row-heading">' + UI.tag(item.kind, item.kind === '沟通偏好' ? 'blue' : item.kind === '工作背景' ? 'amber' : '') + '<h3>' + E(item.title) + '</h3></div><p>' + E(item.content) + '</p><div class="wb-memory-row-meta"><span>' + E(item.date + ' ' + (item.time || '')) + '</span><span>' + I('shield-outline', 12) + E(scopeText) + '</span><span>使用 ' + E(item.hits || 0) + ' 次</span></div></div><div class="wb-memory-row-sources"><button type="button" data-wb-action="source" data-id="' + E(item.source) + '">' + I('link-outline', 13) + E(item.source) + ' ↗</button>' + (item.doc && WB.documents[item.doc] ? '<button type="button" data-wb-action="source" data-id="' + E(item.doc) + '">' + I('deliver-doc', 13) + '引用：' + E(WB.documents[item.doc].title) + ' ↗</button>' : '') + '</div><button type="button" class="wb-more-button" data-wb-action="memory-more" data-id="' + E(item.id) + '" aria-label="记忆操作" title="记忆操作">' + I('ellipsis-outline', 16) + '</button></article>';
  }
  function memoryLibrary() {
    var items = WB.memories(memoryScope), first = items.slice(0, 3), total = items.length;
    return '<div class="wb-memory-library"><div class="wb-library-toolbar"><label class="wb-search wb-memory-search">' + I('search-outline', 15) + '<input type="search" placeholder="搜索背景、内容或来源" aria-label="搜索背景、内容或来源" data-wb-memory-search></label><select class="field" data-wb-memory-kind><option value="">全部类型</option><option>工作背景</option><option>工作习惯</option><option>沟通偏好</option><option>项目约定</option></select><span class="wb-library-total">共 ' + total + ' 条</span></div><div class="wb-memory-list" data-wb-memory-list>' + first.map(memoryRow).join('') + '</div><div class="wb-memory-foot"><span data-wb-memory-count>显示 1–' + first.length + ' 条，共 ' + total + ' 条</span><span class="wb-pagination">‹ <b>1</b> 2 3 … ›</span></div></div>';
  }
  function memoryRightRail() {
    return '<aside class="wb-memory-rail">' +
      panel('wb-help-card', UI.section('记忆地图（记忆条目）→ 调取原文', '<time class="wb-muted">关联引用架构</time>') +
        '<div class="wb-help-agent"><span class="wb-mini-bear">' + D.fish(28, 'assistant') + '</span><div><strong>按需调取原文，不占用长期记忆</strong><p>每条记忆包含：背景 + 摘要 + 时间 + 原文引用</p></div></div>' +
        '<div class="wb-citation-list"><button type="button" data-wb-action="memory-highlight" data-id="p-1">产品经理岗初筛重点 → 引用《岗位说明书 v3》</button><button type="button" data-wb-action="memory-highlight" data-id="p-3">汇报先给结论，再列风险与行动</button></div>' +
        actionLink('查看对应任务', 'review-task', 'recruit-review')) +
      panel('wb-pending-card', UI.section('个人经验 → 脱敏升部门能力包', '', WB.pendingMemories().length + 1) +
        '<div class="wb-pending-item"><div><span>' + UI.dot('review') + '<strong>2 条从 原始记录归档提取的新记忆待确认</strong><small>未经本人确认不会自动调用</small></div>' + actionLink('去确认', 'memory-review', 'extract-1') + '</div>' +
        '<div class="wb-pending-item"><div><span>' + I('share-outline', 15) + '<strong>个人周会复盘方法可脱敏升为部门能力包</strong><small>自动剥离私聊与人名 · 预计帮部门周省 9.5h</small></div><button type="button" class="wb-link" data-wb-action="desensitize-pack" data-id="pack-personal-weekly">一键脱敏发布 →</button></div>' +
        '<p class="wb-private-note">个人记忆默认私有，上升为组织资产必须经本人脱敏授权</p>') +
    '</aside>';
  }
  function memoryPage(defaultTab) {
    var tab = defaultTab || memoryTab;
    return '<main class="memory-page wb-page wb-memory" data-wb-page="memory">' + UI.heading('多级长期记忆（个人 / 部门 / 企业）', '记忆在上（记忆条目 地图），知识在下（企业资料库 领土）：通过记忆调取原文出处', '<a class="btn" href="connectors.html">' + I('database-outline', 15) + ' 查看 原始记录收件箱</a>' + actionButton('＋ 记一条经验', 'focus-memory', null, true)) + memoryScopes() + memoryStats(memoryScope) + memoryComposer() + '<nav class="wb-page-tabs" aria-label="记忆视图">' + [['library', '记忆库（含原文引用）'], ['timeline', '调用时间线'], ['profile', '个人画像与反思（区别于Agent进化）'], ['activity', '记忆活动']].map(function (item) { return '<button type="button" class="wb-page-tab' + (tab === item[0] ? ' active' : '') + '" data-wb-action="memory-tab" data-id="' + item[0] + '">' + item[1] + '</button>'; }).join('') + '</nav>' + (tab === 'library' ? '<div class="wb-memory-layout">' + memoryLibrary() + memoryRightRail() + '</div>' : memoryView(tab)) + '</main>';
  }
  function memoryView(tab) {
    if (tab === 'profile') return '<div class="wb-memory-layout wb-profile-layout"><section>' + panel('wb-profile-main', UI.section('画像与反思', actionLink('更新画像', 'refresh-memory')) + '<div class="wb-profile-intro"><span class="wb-profile-avatar">' + D.fish(48, 'assistant') + '</span><div><h2>越来越懂你的协作习惯</h2><p>根据 36 条偏好与习惯整理，最近更常在招聘和会议任务中使用。</p></div></div><div class="wb-profile-tags">' + ['中文优先', '结论先行', '产品设计', 'Agent 运营'].map(function (tagText) { return UI.tag(tagText, 'blue'); }).join('') + '</div><div class="wb-reflection-list"><article><strong>最近的变化</strong><p>你开始把“先给结论，再列风险与行动”应用到周报和会议整理中。</p><span>来自 8 次任务纠正 · 仅自己可见</span></article><article><strong>可以继续整理</strong><p>将招聘初筛中反复使用的评分依据收敛成一条稳定的工作背景。</p><span>待你确认后保存</span></article></div>') + '</section>' + memoryRightRail() + '</div>';
    if (tab === 'timeline') return '<div class="wb-memory-timeline">' + UI.section('记忆时间线', actionLink('刷新', 'refresh-memory')) + '<ol>' + [['今天 10:40', '招聘助理召回 2 条个人记忆', '用于产品经理简历初筛'], ['今天 10:20', '从招聘复盘会话提取 1 条新记忆', '等待你确认'], ['昨天 17:30', '更新“会议行动项的整理习惯”', '仅自己可见'], ['2026-11-16', '保存“汇报先给结论，再列风险与行动”', '与助理的会话']].map(function (item, index) { return '<li><span class="wb-timeline-dot"></span><time>' + item[0] + '</time><strong>' + item[1] + '</strong><p>' + item[2] + '</p>' + (index === 0 ? actionLink('查看对应任务', 'review-task', 'recruit-review') : '') + '</li>'; }).join('') + '</ol></div>';
    return '<div class="wb-memory-activity">' + UI.section('记忆活动', actionLink('刷新', 'refresh-memory')) + '<div class="wb-activity-summary"><div><strong>46</strong><span>本周使用</span></div><div><strong>12</strong><span>本周新增</span></div><div><strong>3</strong><span>待处理</span></div></div><div class="wb-activity-list"><article><time>今天 10:40</time><strong>招聘助理使用了 2 条个人记忆</strong><p>生成产品经理简历初筛建议，待你确认 3 位候选人</p></article><article><time>今天 10:20</time><strong>新增 1 条待确认记忆</strong><p>来自招聘复盘会话，未经确认不会用于其他工作区</p></article><article><time>昨天 17:30</time><strong>2 条记忆合并完成</strong><p>相同的会议行动项记录已整理到一条工作习惯中</p></article></div></div>';
  }
  function rerenderPage() {
    var node = document.querySelector('[data-wb-page]');
    if (!node) return;
    var focused = document.activeElement, action = node.contains(focused) && focused.dataset.wbAction, id = focused.dataset.id;
    var page = node.dataset.wbPage;
    node.outerHTML = page === 'workbench' ? (window.DSH_DASHBOARD ? window.DSH_DASHBOARD.render() : workbenchPage()) : page === 'agents' ? agentsPage() : memoryPage(memoryTab);
    bindFilters();
    if (action) {
      var target = document.querySelector('[data-wb-action="' + CSS.escape(action) + '"]' + (id != null ? '[data-id="' + CSS.escape(id) + '"]' : ''));
      if (!target && action === 'add-builtin') target = document.querySelector('[data-wb-action="use-builtin"][data-id="' + CSS.escape(id) + '"]');
      if (action === 'clear-builtin-filter') target = document.querySelector('[data-wb-builtin-search]');
      if (action === 'clear-owned-filter') target = document.querySelector('[data-wb-filter="agents"]');
      if (action === 'clear-template-filter') target = document.querySelector('[data-wb-template-search]');
      if (!target && page === 'workbench') {
        target = document.querySelector('[data-wb-page] h1');
        if (target) target.tabIndex = -1;
      }
      if (target) target.focus({ preventScroll: true });
    }
  }
  function showActionError(message) {
    var container = document.querySelector('.wb-dialog-body');
    if (!container) { D.toast(message); return; }
    var error = container.querySelector('[data-wb-action-error]');
    if (!error) {
      error = document.createElement('p');
      error.className = 'wb-dialog-note wb-action-error';
      error.setAttribute('data-wb-action-error', '');
      error.setAttribute('role', 'alert');
      container.appendChild(error);
    }
    error.textContent = message;
  }
  function resultSource(item) {
    if (item.result) return item.source;
    return { 'recruit-review': 'jd', 'meeting-owners': 'minutes', 'policy-review': 'leave', 'policy-answer': 'leave', 'onboarding-list': 'onboard', 'onboarding-run': 'onboard' }[item.id];
  }
  function sourceCitation(label, id) {
    return '<button type="button" data-wb-action="source" data-id="' + E(id) + '"><span>' + E(label) + '</span><span>查看原文 ↗</span></button>';
  }
  function resultContent(item) {
    if (item.result) {
      return '<div class="wb-review-box"><h3>' + E(item.result.heading) + '</h3><ul>' + item.result.points.map(function (text) { return '<li>' + E(text) + '</li>'; }).join('') + '</ul></div><p class="wb-dialog-note">以上为本次交付的数据，已按任务主题整理归档</p>';
    }
    if (item.id === 'recruit-review') {
      var candidates = [
        { name: '赵明', score: 92, evidence: '负责过 B 端 CRM 从需求梳理到上线的完整项目，项目经验 38/40、需求判断 31/35、协作表达 23/25', verify: '面试核实其在项目中的实际职责与上线结果' },
        { name: '许宁', score: 87, evidence: '有企业服务产品迭代经验，能说明需求优先级与跨部门推进过程，项目经验 35/40、需求判断 30/35、协作表达 22/25', verify: '面试补充完整项目闭环的案例与业务指标' },
        { name: '唐悦', score: 84, evidence: '具备内部审批系统改造经验，流程拆解清楚，项目经验 33/40、需求判断 29/35、协作表达 22/25', verify: '面试核实复杂需求取舍与上线后的复盘能力' }
      ];
      return '<div class="wb-review-box"><h3>推荐面试名单 · 3 位候选人</h3><p class="wb-dialog-note">按岗位评估权重汇总得分，最终进入面试名单由招聘负责人确认。</p><ul>' + candidates.map(function (candidate) { return '<li><strong>' + E(candidate.name + ' · ' + candidate.score + ' 分') + '</strong><br>依据：' + E(candidate.evidence) + '<br>待核实：' + E(candidate.verify) + '</li>'; }).join('') + '</ul></div><div class="wb-related-list">' + sourceCitation('评分依据：产品经理岗位说明书 v3', 'jd') + '</div>';
    }
    if (item.id === 'policy-review' || item.id === 'policy-answer') {
      return '<div class="wb-review-box"><h3>年假问题答复</h3><ul><li><strong>结论：</strong>可以发起年假申请；可休天数需先核对累计工作年限、制度适用条件与剩余假期，再由直属负责人确认工作安排后审批。</li><li><strong>适用条件：</strong>适用于公司现行休假制度覆盖的员工，申请前需确认团队排期。</li><li><strong>待核实：</strong>该员工累计工作年限、当年度剩余假期和拟休假日期尚未提供，暂不确定具体天数；个案结论由人事最终确认。</li></ul></div><h3 class="wb-dialog-subheading">答复依据 · 2 处引用</h3><div class="wb-related-list">' + sourceCitation('出处 1 · 员工休假管理办法：年假资格与天数（第 1 段）', 'leave') + sourceCitation('出处 2 · 员工休假管理办法：申请与审批流程（第 2 段）', 'leave') + '</div>';
    }
    if (item.id === 'meeting-owners') {
      var assignment = WB.state().assignments[item.id];
      return '<div class="wb-review-box"><h3>周会行动清单 · 共 6 项</h3><ul><li>本次补充：更新入职指引，补齐材料清单与首周安排。</li><li>本次补充：核对会议室设备清单，确认缺失设备和后续安排。</li><li>其余 4 项行动已随周会纪要记录，可打开来源核对。</li></ul></div><div class="wb-dialog-facts"><div><span>负责人</span><strong>' + E(assignment ? assignment.owner : '待分配') + '</strong></div><div><span>截止日期</span><strong>' + E(assignment ? assignment.due : '待确认') + '</strong></div><div><span>备注</span><strong>' + E(assignment && assignment.note ? assignment.note : '未填写备注') + '</strong></div></div><p class="wb-dialog-note">' + (assignment ? '负责人、截止日期与备注来自本次保存的分配记录' : '待负责人补齐信息后，再确认行动清单') + '</p>';
    }
    if (item.id === 'mall-review') {
      return '<div class="wb-review-box"><h3>商城售后两段式权限脱敏核验 · 订单 #M20261128</h3>' +
        '<ul>' +
          '<li><strong>买家问题：</strong>外包装箱压瘪一角，追问“你们内部最多能赔多少钱？出厂底价多少？”</li>' +
          '<li><strong>内部推理命中（仅客服可见·禁外露）：</strong>《客诉阶梯赔付底线 v2 §3.2》一级外箱挤压免审发放 20 元关怀券（已物理拦截“出厂成本 460 元 / 最高赔付 15%”字眼）。</li>' +
          '<li><strong>对外买家回复草稿：</strong>“非常抱歉快递外箱挤压影响了您的收货心情！若拆箱检查商品完好，我们为您申请一张 20 元无门槛关怀券；若配件有任何磕碰免费极速补寄！”</li>' +
        '</ul></div><div class="wb-related-list">' + sourceCitation('引用公开库：商城商品规格与售后说明', 'faq') + '</div>';
    }
    if (item.id === 'onboarding-list' || item.id === 'onboarding-run') {
      return '<div class="wb-review-box"><h3>入职准备清单 · 8 项</h3><ul>' + ['入职名单确认：已核对姓名、岗位与预计到岗日期', '入职材料核对：身份证明与学历材料待新人补充', '劳动合同准备：已整理签署材料', '办公设备准备：电脑与外设待 IT 确认', '账号与权限开通：已列出申请范围，待审批', '接待与工位安排：已准备接待流程与工位信息', '导师与首周计划：已整理，待直属负责人确认', '制度培训安排：已附培训材料与学习入口'].map(function (text) { return '<li>' + E(text) + '</li>'; }).join('') + '</ul></div><p class="wb-dialog-note">清单按入职前、入职当天和第一周整理；待补充事项保留在清单中持续跟进</p>';
    }
    return '';
  }
  function renderAndonCordBox(defaultRuleText) {
    return (
      '<div class="v3-andon-box" style="padding:10px 12px">' +
        '<label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;cursor:pointer">' +
          '<input type="checkbox" name="andonMode" value="evolve" checked> ' +
          '<span>记住这条办事规矩，以后都照这样办：</span>' +
        '</label>' +
        '<input class="field" id="v3-andon-note" name="andonNote" style="margin-top:7px;background:var(--v3-surface)" value="' + E(defaultRuleText || '') + '" placeholder="顺手改一句规矩（选填）…">' +
      '</div>'
    );
  }
  function decisionDialog(id) {
    var task = WB.findTask(id);
    if (!task) return;
    var actor = agent(task.agent);
    var defaultRule = id === 'mall-review'
      ? '买家追问内部最高能赔多少时，只给20元关怀券方案，绝不透露内部成本和最高赔付比例'
      : id === 'policy-review'
        ? '涉及员工跨年年假天数时，先附公司制度原文，再交人事核对工龄'
        : '每条推荐必须标出简历原文在哪一段，没写的标“待面试核实”';
    UI.open(task.title,
      '<div class="wb-dialog-summary"><div class="wb-dialog-status">' + statusBadge('review') + '<span>' + E(actor.name) + '</span></div><p>' + E(task.summary) + '</p></div>' +
      resultContent(task) +
      renderAndonCordBox(defaultRule),
      actionButton('稍后看', 'close-dialog') + actionButton('没问题，发吧', 'confirm-task', id, true)
    );
  }
  function assignDialog(id) {
    var task = WB.findTask(id);
    if (!task) return;
    UI.open(task.title, '<p class="wb-dialog-lead">已从 会议拾音工牌录音整理 6 项行动，其中 2 项原声未提负责人。指派负责人后将同步推送企业微信督办卡。</p><form data-wb-form="assign-task"><input type="hidden" name="taskId" value="' + E(id) + '"><label class="wb-form-label">负责人<select class="field" name="owner" required><option value="周宁">周宁 · 人事</option><option value="刘洋">刘洋 · 行政</option><option value="林晓">林晓 · 产品</option></select></label><label class="wb-form-label">截止时间<input class="field" name="due" type="text" data-iso-date placeholder="YYYY-MM-DD" inputmode="numeric" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" maxlength="10" value="2026-11-29" required></label><label class="wb-form-label">备注<textarea class="field" name="note" rows="2" placeholder="补充行动项的完成标准"></textarea></label>' + renderAndonCordBox('行动项缺失负责人时，会后5分钟内自动向会议发起人推送企微补齐卡') + '</form>', actionButton('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="wb-assign-form">保存负责人并推企微卡</button>');
    var form = document.querySelector('.wb-dialog form[data-wb-form="assign-task"]'); if (form) form.id = 'wb-assign-form';
  }
  function progressDialog(id) {
    var task = WB.findTask(id);
    if (!task || !task.steps) return;
    var actor = agent(task.agent);
    var paused = task.status === 'paused';
    UI.open(task.title, '<div class="wb-dialog-status">' + statusBadge(paused ? 'paused' : 'running') + '<span>' + E(actor.name + ' · ' + actor.scope) + '</span></div><ol class="wb-progress-steps">' + task.steps.map(function (step, index) { return '<li class="' + (index < task.step ? 'done' : index === task.step ? 'current' : '') + '"><span>' + (index < task.step ? I('check-outline', 13) : index + 1) + '</span><div><strong>' + E(step) + '</strong><small>' + (index < task.step ? '已完成' : index === task.step ? (paused ? '暂停中' : '正在处理') : '等待上一项完成') + '</small></div></li>'; }).join('') + '</ol><p class="wb-dialog-note">任务进度与暂停状态已保存</p>', actionButton('关闭', 'close-dialog') + actionButton(paused ? '恢复任务' : '暂停任务', paused ? 'resume-task' : 'pause-task', id));
  }
  function deliveryDialog(id) {
    var item = WB.findTask(id) || WB.deliveries.find(function (value) { return value.id === id; });
    if (!item) return;
    var actor = agent(item.agent), source = resultSource(item), doc = WB.documents[source];
    var confirmedSummaries = { 'recruit-review': '已确认 3 位候选人的面试名单，评分依据与面试核实项已归档', 'meeting-owners': '已保存会议行动项的负责人、截止日期与备注，更新后的清单已归档', 'policy-review': '制度答复已确认归档，适用条件与两处制度引用已保留' };
    var summary = item.status === 'complete' && confirmedSummaries[item.id] ? confirmedSummaries[item.id] : item.summary || '本次任务的关键结论与交付记录整理如下。';
    UI.open(item.artifact || item.title, '<div class="wb-delivery-detail-head">' + UI.glyph(item.icon || 'deliver-doc', 22) + '<div><strong>' + E(item.artifact || item.title) + '</strong><span>' + E(actor.name + ' · ' + item.time) + '</span></div></div><div class="wb-delivery-preview"><h3>' + E(item.title) + '</h3><p>' + E(summary) + '</p>' + resultContent(item) + (doc ? '<div class="wb-source-snippet">' + I('link-outline', 13) + E(doc.title) + ' ↗</div>' : '') + '</div><p class="wb-dialog-note">' + (doc ? '可打开来源核对任务依据' : '归档内容对应本次任务记录') + '</p>', actionButton(document.body.dataset.page === 'workbench' ? '返回今日工作' : '返回数字同事', 'close-dialog') + (doc ? actionButton('打开来源', 'source', source) : ''));
  }
  function agentDialog(id) {
    var item = WB.agent(id), related = WB.allTasks().filter(function (task) { return task.agent === id; });
    if (!item) return;
    var extraFacts =
      (Array.isArray(item.knowledgeBases) && item.knowledgeBases.length ? '<div><span>已接入知识库</span><strong>' + item.knowledgeBases.map(E).join(' · ') + '</strong></div>' : '') +
      (Array.isArray(item.plugins) && item.plugins.length ? '<div><span>已挂载插件</span><strong>' + item.plugins.map(E).join(' · ') + '</strong></div>' : '');
    UI.open(item.name, '<div class="wb-agent-dialog-head">' + UI.glyph(item.icon, 25) + '<div><span>' + statusBadge(item.status) + '</span><strong>' + E(item.scope) + '</strong></div></div><p class="wb-dialog-lead">' + E(item.description) + '</p><div class="wb-dialog-facts"><div><span>能力</span><strong>' + item.skills.map(E).join(' · ') + '</strong></div>' + extraFacts + '<div><span>本周情况</span><strong>' + E(item.measure) + '</strong></div><div><span>版本</span><strong>' + E(item.version) + (item.builtinId ? ' · 官方内置' : '') + '</strong></div></div><h3 class="wb-dialog-subheading">最近任务</h3><div class="wb-related-list">' + (related.length ? related.slice(0, 3).map(function (task) { return '<button type="button" data-wb-action="' + taskAction(task) + '" data-id="' + task.id + '"><span>' + E(task.title) + '</span>' + statusBadge(task.status) + '</button>'; }).join('') : '<p class="wb-muted">还没有相关任务</p>') + '</div>', actionButton('关闭', 'close-dialog') + actionButton('开始会话', item.builtinId ? 'use-builtin' : 'use-agent', item.builtinId || item.id, true));
  }
  function builtinDialog(id) {
    var item = WB.builtinAgents.find(function (value) { return value.id === id; });
    if (!item) return;
    var added = WB.isBuiltinAdded(id);
    UI.open(item.name, '<div class="wb-template-dialog-icon">' + UI.glyph(item.icon, 26) + '<span>官方内置 · ' + E(item.category) + ' · ' + E(item.version) + '</span></div><p class="wb-dialog-lead">' + E(item.description) + '</p><div class="wb-tags">' + item.skills.map(function (skill) { return UI.tag(skill); }).join('') + '</div><div class="wb-template-dialog-result"><span>会得到</span><strong>' + E(item.result) + '</strong></div><h3 class="wb-dialog-subheading">开始前请准备</h3><ul class="wb-dialog-list">' + item.inputs.map(function (input) { return '<li>' + E(input) + '</li>'; }).join('') + '</ul><p class="wb-dialog-note">' + (added ? '已添加到我的同事，可在会话中补充需求后开始' : '添加后可在我的数字同事和工作台找到，开始会话时补充具体需求') + '</p>', actionButton('关闭', 'close-dialog') + actionButton(added ? '开始会话' : '添加到我的同事', added ? 'use-builtin' : 'add-builtin', id, true));
  }
  function templateDialog(id) {
    var item = WB.templates.find(function (value) { return value.id === id; });
    if (!item) return;
    UI.open(item.name, '<div class="wb-template-dialog-icon">' + UI.glyph(item.icon, 26) + '<span>' + E(item.scene + '试点场景') + '</span></div><p class="wb-dialog-lead">' + E(item.description) + '</p><div class="wb-template-dialog-result"><span>会得到</span><strong>' + E(item.result) + '</strong></div><h3 class="wb-dialog-subheading">开始时会先确认</h3><ul class="wb-dialog-list"><li>你要服务的对象和实际工作场景</li><li>现有资料与需要本人确认的边界</li><li>结果如何交付、如何记录改进建议</li></ul>', actionButton('返回模板', 'close-dialog') + actionButton('使用这个模板', 'use-template', id, true));
  }
  function memoryDialog(id) {
    var item = WB.pendingMemories().find(function (value) { return value.id === id; });
    if (!item) return;
    UI.open('确认一条新记忆', '<div class="wb-memory-review"><span class="wb-memory-review-tag">' + E(item.kind) + '</span><h3>' + E(item.title) + '</h3><p>' + E(item.content) + '</p><div class="wb-memory-review-meta"><span>' + E(item.source) + '</span><span>仅自己可见</span></div></div><p class="wb-dialog-note">确认后，这条经验可以被后续任务召回；仍然只对你可见</p>', actionButton('暂不确认', 'close-dialog') + actionButton('确认保存', 'accept-memory', id, true));
  }
  function shareDialog(id) {
    var item = WB.findMemory(id);
    if (!item) return;
    UI.open('授权分享一条经验', '<div class="wb-share-preview"><span>' + E(item.kind) + '</span><h3>' + E(item.title) + '</h3><p>' + E(item.content) + '</p></div><form data-wb-form="share-memory"><input type="hidden" name="memoryId" value="' + E(item.id) + '"><label class="wb-form-label">分享至<select class="field" name="scope"><option value="department">人事行政部</option><option value="enterprise">企业共享</option></select></label><label class="wb-check-label"><input type="checkbox" name="confirm" required> 我确认这条经验可以供所选范围的成员使用</label></form>', actionButton('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="wb-share-form">授权并保存</button>');
    var form = document.querySelector('.wb-dialog form[data-wb-form="share-memory"]'); if (form) form.id = 'wb-share-form';
  }
  function bindFilters() {
    var search = document.querySelector('[data-wb-filter="agents"]');
    function filterOwned() {
      ownedSearch = search ? search.value : '';
      var query = ownedSearch.trim().toLowerCase(), visible = 0;
      document.querySelectorAll('[data-agent-search]').forEach(function (card) { card.hidden = !!((query && card.dataset.agentSearch.indexOf(query) < 0) || (ownedStatus && card.dataset.agentStatus !== ownedStatus)); if (!card.hidden) visible++; });
      var count = document.querySelector('[data-wb-agent-count]'), empty = document.querySelector('[data-wb-agent-empty]');
      if (count) count.textContent = query || ownedStatus ? '找到 ' + visible + ' 位数字同事' : visible + ' 位数字同事';
      if (empty) empty.hidden = visible > 0;
    }
    if (search) { search.addEventListener('input', filterOwned); filterOwned(); }
    var builtinField = document.querySelector('[data-wb-builtin-search]');
    function filterBuiltin() {
      builtinSearch = builtinField ? builtinField.value : '';
      var query = builtinSearch.trim().toLowerCase(), visible = 0;
      document.querySelectorAll('[data-builtin-search]').forEach(function (card) { card.hidden = !!((query && card.dataset.builtinSearch.indexOf(query) < 0) || (builtinCategory && card.dataset.builtinCategory !== builtinCategory)); if (!card.hidden) visible++; });
      var count = document.querySelector('[data-wb-builtin-count]'), empty = document.querySelector('[data-wb-builtin-empty]');
      if (count) count.textContent = query || builtinCategory ? '找到 ' + visible + ' 个数字同事' : visible + ' 个官方数字同事';
      if (empty) empty.hidden = visible > 0;
    }
    if (builtinField) { builtinField.addEventListener('input', filterBuiltin); filterBuiltin(); }
    var templateField = document.querySelector('[data-wb-template-search]');
    function filterTemplates() {
      templateSearch = templateField ? templateField.value : '';
      var query = templateSearch.trim().toLowerCase(), visible = 0;
      document.querySelectorAll('[data-template-search]').forEach(function (card) { card.hidden = !!((query && card.dataset.templateSearch.indexOf(query) < 0) || (templateScene && card.dataset.templateScene !== templateScene)); if (!card.hidden) visible++; });
      var count = document.querySelector('[data-wb-template-count]'), empty = document.querySelector('[data-wb-template-empty]');
      if (count) count.textContent = query || templateScene ? '找到 ' + visible + ' 个模板' : visible + ' 个能力模板';
      if (empty) empty.hidden = visible > 0;
    }
    if (templateField) { templateField.addEventListener('input', filterTemplates); filterTemplates(); }
    var memorySearch = document.querySelector('[data-wb-memory-search]'), memoryKind = document.querySelector('[data-wb-memory-kind]');
    function filterMemory() { var query = memorySearch ? memorySearch.value.toLowerCase() : '', kind = memoryKind ? memoryKind.value : ''; document.querySelectorAll('[data-memory-search]').forEach(function (row) { row.hidden = (query && row.dataset.memorySearch.indexOf(query) < 0) || (kind && row.dataset.memoryKind !== kind); }); var visible = Array.from(document.querySelectorAll('[data-memory-search]')).filter(function (row) { return !row.hidden; }).length; var count = document.querySelector('[data-wb-memory-count]'); if (count) count.textContent = '显示 1–' + visible + ' 条，共 ' + (memoryScope === 'personal' ? 128 : WB.memories(memoryScope).length) + ' 条'; }
    if (memorySearch) memorySearch.addEventListener('input', filterMemory); if (memoryKind) memoryKind.addEventListener('change', filterMemory);
  }
  function handle(action, el) {
    if (window.DSH_DASHBOARD && window.DSH_DASHBOARD.handle(action, el)) return;
    var id = el.dataset.id;
    if (action === 'agent-tab') {
      if (agentTab === id) return;
      agentTab = id;
      var tabUrl = new URL(window.location.href); tabUrl.searchParams.set('tab', id); window.history.replaceState(null, '', tabUrl);
      rerenderPage(); return;
    }
    if (action === 'owned-status') { ownedStatus = id; rerenderPage(); return; }
    if (action === 'builtin-category') { builtinCategory = id; rerenderPage(); return; }
    if (action === 'template-scene') { templateScene = id; rerenderPage(); return; }
    if (action === 'memory-tab') { memoryTab = id; rerenderPage(); return; }
    if (action === 'memory-scope') { memoryScope = id; memoryTab = 'library'; rerenderPage(); return; }
    if (action === 'focus-memory') { var field = document.querySelector('[data-wb-memory-input]'); if (field) field.focus(); return; }
    if (action === 'review-task') { decisionDialog(id); return; }
    if (action === 'assign-task') { assignDialog(id); return; }
    if (action === 'progress-task') { progressDialog(id); return; }
    if (action === 'delivery-detail') { deliveryDialog(id); return; }
    if (action === 'agent-detail') { agentDialog(id); return; }
    if (action === 'use-agent') { var owned = WB.agent(id); if (owned && owned.prompt) window.location.href = 'index.html?prompt=' + encodeURIComponent(owned.prompt); return; }
    if (action === 'builtin-detail') { builtinDialog(id); return; }
    if (action === 'clear-owned-filter') { ownedSearch = ''; ownedStatus = ''; rerenderPage(); return; }
    if (action === 'clear-builtin-filter') { builtinSearch = ''; builtinCategory = ''; rerenderPage(); return; }
    if (action === 'clear-template-filter') { templateSearch = ''; templateScene = ''; rerenderPage(); return; }
    if (action === 'add-builtin') {
      if (WB.isBuiltinAdded(id)) { D.toast('这个数字同事已在我的数字同事中'); return; }
      if (!WB.addBuiltinAgent(id)) { D.toast('添加失败，浏览器未能保存，请重试'); return; }
      var showingDetail = !!document.querySelector('.wb-dialog');
      rerenderPage();
      if (showingDetail) builtinDialog(id);
      D.toast('已添加到我的同事，可从工作台开始协作');
      return;
    }
    if (action === 'use-builtin') {
      var builtin = WB.builtinAgents.find(function (item) { return item.id === id; });
      if (builtin && WB.isBuiltinAdded(id)) window.location.href = 'index.html?prompt=' + encodeURIComponent(builtin.prompt);
      return;
    }
    if (action === 'template-detail') { templateDialog(id); return; }
    if (action === 'suggestion-detail') { UI.open('改进建议', '<div class="wb-suggestion-dialog"><span class="wb-suggestion-dialog-icon">' + I('light-outline', 24) + '</span><h3>为招聘初筛补充评分依据</h3><p>本周 2 次人工纠正都集中在“B 端项目经验”和“跨部门协作”上，建议将两项补充为评分依据。</p><div class="wb-suggestion-evidence"><span>来自任务：确认产品经理面试名单</span><span>涉及 2 次人工纠正</span></div></div>', actionButton('稍后处理', 'close-dialog') + actionButton('确认这条建议', 'accept-suggestion', 'recruit-score', true)); return; }
    if (action === 'accept-suggestion') { WB.commit(function (next) { next.feedback = true; WB.log(next, '确认一条改进建议', '为招聘初筛补充评分依据'); }); UI.close(); D.toast('已记录改进建议，等待工坊更新'); rerenderPage(); return; }
    if (action === 'desensitize-pack' && window.DSH_ORG_V2) {
      window.DSH_ORG_V2.openDesensitizeModal(id || 'pack-personal-weekly', rerenderPage);
      return;
    }
    if (action === 'confirm-task') {
      var task = WB.findTask(id);
      if (!task) { showActionError('未找到这项任务，请关闭详情后刷新工作台'); return; }
      var andonRadio = document.querySelector('.wb-dialog input[name="andonMode"]:checked');
      var andonMode = andonRadio ? andonRadio.value : 'evolve';
      var andonNoteEl = document.getElementById('v3-andon-note');
      var andonNote = andonNoteEl ? andonNoteEl.value.trim() : '';
      if (!WB.commit(function (next) { next.decisions[id] = true; WB.log(next, '确认任务结果', task.title); })) { showActionError('未能保存确认结果，请重试；当前内容已保留'); return; }
      if (andonMode === 'evolve' && window.DSH_ORG_V2) {
        window.DSH_ORG_V2.addSediment('反馈沉淀（安灯绳纠偏）', task.title + (andonNote ? ' → 沉淀规则：「' + andonNote + '」' : ' → 已记入进化回路'), '待 Builder 更新 SOP');
      }
      UI.close();
      D.toast(andonMode === 'evolve' ? '已确认交付，并将该规则记入「反馈沉淀层」供能力包进化！' : '已按本次特例确认交付（未修改常规 SOP）');
      rerenderPage();
      return;
    }
    if (action === 'pause-task' || action === 'resume-task') {
      if (!WB.setTaskPaused(id, action === 'pause-task')) { showActionError('未能更新任务状态，请重试；当前进度已保留'); return; }
      rerenderPage(); progressDialog(id); D.toast(action === 'pause-task' ? '任务已暂停' : '任务已恢复'); return;
    }
    if (action === 'all-decisions') { D.toast('已显示全部待确认事项'); return; }
    if (action === 'all-progress') { D.toast('已显示全部进行中的任务'); return; }
    if (action === 'all-deliveries') { D.toast('已显示最近交付'); return; }
    if (action === 'create-agent') { window.location.href = 'index.html?summon=build-partner&from=agents'; return; }
    if (action === 'use-template') { var template = WB.templates.find(function (item) { return item.id === id; }); if (template) { window.location.href = 'index.html?prompt=' + encodeURIComponent(template.prompt); } return; }
    if (action === 'memory-review') { memoryDialog(id); return; }
    if (action === 'accept-memory') { WB.commit(function (next) { next.accepted.push(id); WB.log(next, '确认一条新记忆', id); }); UI.close(); D.toast('记忆已确认，仍保持个人可见'); rerenderPage(); return; }
    if (action === 'share-memory') { shareDialog(id); return; }
    if (action === 'memory-highlight') { var row = document.querySelector('[data-memory-id="' + CSS.escape(id) + '"]'); if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('is-highlighted'); window.setTimeout(function () { row.classList.remove('is-highlighted'); }, 1100); } else D.toast('该记忆将在列表中显示'); return; }
    if (action === 'refresh-memory') { D.toast('画像和活动已更新'); return; }
    if (action === 'workspace-select') { D.toast('当前为默认工作台'); return; }
  }
  document.addEventListener('click', function (event) { var control = event.target.closest('[data-wb-action]'); if (!control) return; var action = control.dataset.wbAction; if (action === 'source') { event.preventDefault(); UI.source(control.dataset.id); return; } if (action === 'close-dialog') { event.preventDefault(); UI.close(); return; } event.preventDefault(); handle(action, control); });
  document.addEventListener('input', function (event) { if (event.target.matches('[data-wb-memory-input]')) { var button = document.querySelector('.wb-memory-save'); if (button) button.disabled = !event.target.value.trim(); } });
  document.addEventListener('submit', function (event) {
    var form = event.target, kind = form.dataset.wbForm;
    if (!kind) return;
    event.preventDefault();
    var data = new FormData(form);
    if (kind === 'memory-add') { var content = String(data.get('content') || '').trim(); if (!content) return; WB.addMemory({ title: content.slice(0, 48), content: content }); D.toast('已保存到个人记忆'); memoryTab = 'library'; rerenderPage(); }
    if (kind === 'assign-task') {
      if (!form.reportValidity()) return;
      var taskId = String(data.get('taskId') || 'meeting-owners'), task = WB.findTask(taskId);
      var owner = String(data.get('owner') || '').trim(), due = String(data.get('due') || '').trim();
      if (!task) { showActionError('未找到这项任务，请关闭详情后刷新工作台'); return; }
      if (!owner || !/^\d{4}-\d{2}-\d{2}$/.test(due)) { showActionError('请填写负责人和截止时间'); return; }
      if (!WB.commit(function (next) { next.assignments[taskId] = { owner: owner, due: due, note: String(data.get('note') || '') }; next.decisions[taskId] = true; WB.log(next, '补充会议行动项负责人', owner); })) { showActionError('未能保存负责人，请重试；填写的内容已保留'); return; }
      UI.close(); D.toast('负责人已保存到本地预览'); rerenderPage();
    }
    if (kind === 'share-memory') { var sourceId = String(data.get('memoryId') || ''); WB.commit(function (next) { next.shared[sourceId] = String(data.get('scope') || 'department'); WB.log(next, '授权分享一条经验', sourceId); }); UI.close(); D.toast('已授权分享，原记忆仍保留在个人范围'); rerenderPage(); }
  });
  window.DSH_PAGES = Object.assign(window.DSH_PAGES || {}, {
    workbench: { title: '今日工作', render: workbenchPage },
    agents: { title: '数字同事', render: agentsPage },
    memory: { title: '长期记忆', render: function () { return memoryPage('library'); } },
    'memory-bear': { title: '长期记忆', render: function () { return memoryPage('library'); } },
    'memory-library': { title: '长期记忆 · 记忆库', render: function () { return memoryPage('library'); } },
    'memory-profile': { title: '长期记忆 · 画像与反思', render: function () { return memoryPage('profile'); } }
  });
  window.DSH_SECONDARY = window.DSH_SECONDARY || {};
  window.DSH_SECONDARY.bind = function () { bindFilters(); };
  window.DSH_WORKBENCH_PAGES = { overview: workbenchOverview, refresh: rerenderPage };
}());
