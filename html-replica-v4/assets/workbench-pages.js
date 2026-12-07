(function () {
  'use strict';
  var D = window.DSH, E = D.esc, I = D.icon;
  var WB = window.DSH_WORKBENCH, UI = window.DSH_WB_UI;
  if (!WB || !UI) return;
  var requestedAgentTab = new URLSearchParams(window.location.search).get('tab');
  var agentTab = ['agents', 'builtin', 'templates'].indexOf(requestedAgentTab) >= 0 ? requestedAgentTab : 'agents';
  var ownedSearch = '';
  var ownedStatus = '';
  var builtinSearch = '';
  var builtinCategory = '';
  var templateSearch = '';
  var templateScene = '';
  var inflightBotTickets = {};

  function actionButton(label, action, id, primary) { return UI.button(label, action, id, primary); }
  function actionLink(label, action, id) { return UI.link(label, action, id); }
  function agent(id) { return WB.agent(id) || { name: '未知智能体', scope: '—', icon: 'agent-preset-outline' }; }
  function statusText(status) { return { review: '待确认', running: '运行中', paused: '已暂停', idle: '待命', complete: '已完成' }[status] || status; }
  function statusBadge(status) { return '<span class="wb-status wb-status-' + status + '">' + UI.dot(status === 'paused' ? 'idle' : status) + statusText(status) + '</span>'; }
  function taskAction(task) {
    if (task.status === 'complete') return 'delivery-detail';
    if (task.status === 'review') return task.id === 'meeting-owners' ? 'assign-task' : 'review-task';
    return 'progress-task';
  }
  function panel(cls, content) { return '<section class="wb-panel' + (cls ? ' ' + cls : '') + '">' + content + '</section>'; }

  function agentTone(agentId) {
    var tones = {
      recruiter: 'is-indigo',
      secretary: 'is-emerald',
      'mall-agent': 'is-amber',
      onboarding: 'is-sky',
      policy: 'is-teal'
    };
    return tones[agentId] || 'is-indigo';
  }
  function agentAvatar(actorObj, size, extraCls) {
    var iconName = (actorObj && actorObj.icon) || 'agent-preset-outline';
    var tone = agentTone(actorObj && actorObj.id);
    return '<span class="wbd-agent-avatar ' + tone + (extraCls ? ' ' + extraCls : '') + '" aria-hidden="true">' + I(iconName, size || 18) + '</span>';
  }
  function scopeIncludes(id, scope) { return (WB.reportScopes[scope || 'mine'] || WB.reportScopes.mine).agents.indexOf(id) >= 0; }
  function agentList(scope) {
    var list = WB.agents.filter(function (item) { return scopeIncludes(item.id, scope); });
    return '<div class="wbd-ov-agents-list">' + list.map(function (item) {
      return '<button type="button" class="wbd-ov-agent-pill" data-wb-action="agent-detail" data-id="' + E(item.id) + '">' +
        agentAvatar(item, 15, 'is-xs') +
        '<span class="wbd-ov-agent-name">' + E(item.name) + '</span>' +
        statusBadge(item.status) +
      '</button>';
    }).join('') + '</div>';
  }
  function decisionRow(task) {
    var actor = agent(task.agent);
    var done = Boolean(WB.state().decisions[task.id] || task.status === 'complete');
    var shortCopy = {
      'recruit-review': '36 份简历初筛完成',
      'meeting-owners': '待指派后推送提醒',
      'mall-review': '20 元券脱敏草稿',
      'policy-review': '已附 2 处条款出处'
    };
    var shortCta = {
      'recruit-review': '审核',
      'meeting-owners': '指派',
      'mall-review': '核验',
      'policy-review': '查看'
    };
    var subtitle = task.source === 'bot-ticket'
      ? ((task.botName || actor.name) + ' · ' + (task.roomTitle || task.target || task.summary || 'Bot 外发审批'))
      : (actor.name + ' · ' + (shortCopy[task.id] || task.summary || '待核验处理'));
    var ctaLabel = task.source === 'bot-ticket'
      ? '审批'
      : (shortCta[task.id] || (task.action && task.action.length <= 3 ? task.action : '确认'));
    var doneLabel = task.source === 'bot-ticket' && task.ticketState === 'rejected' ? '已驳回' : '已确认';
    return '<article class="wbd-ov-decision-item' + (done ? ' is-complete' : ' is-pending') + '" data-card-row="decision">' +
      agentAvatar(actor, 19) +
      '<div class="wbd-ov-decision-copy">' +
        '<h3>' + E(task.title) + '</h3>' +
        '<p title="' + E(task.summary || subtitle) + '">' + E(subtitle) + '</p>' +
      '</div>' +
      '<div class="wbd-ov-decision-action">' +
        (done
          ? '<span class="wb-confirmed">' + I('check-outline', 13) + E(doneLabel) + '</span>'
          : '<button type="button" class="wbd-rsi-btn wb-decision-cta wbd-ov-pill-cta" data-wb-action="' + (task.id === 'meeting-owners' ? 'assign-task' : 'review-task') + '" data-id="' + E(task.id) + '"><span>' + E(ctaLabel) + '</span><span class="wbd-rsi-arrow" aria-hidden="true">→</span></button>') +
      '</div>' +
    '</article>';
  }
  function progressRow(task) {
    var actor = agent(task.agent);
    var steps = Array.isArray(task.steps) ? task.steps : [];
    var totalSteps = steps.length || 3;
    var doneSteps = steps.length ? Math.max(0, Math.min(Number(task.step) || 0, totalSteps)) : 1;
    var paused = task.status === 'paused';
    var stepPillText = paused
      ? ('已暂停 · ' + doneSteps + '/' + totalSteps + ' 步')
      : (doneSteps + '/' + totalSteps + ' 步');
    var shortTitles = {
      'onboarding-run': '下周新员工入职与电脑准备',
      'meeting-run': '今日跨部门例会录音纪要'
    };
    var shortSteps = {
      '同步办公设备与门禁申请': '同步设备与门禁',
      '提取拍板决议与行动项': '提取拍板与行动项'
    };
    var fullStep = (steps.length && steps[doneSteps]) ? steps[doneSteps] : (task.summary || '正在推进');
    var displayStep = (paused ? '已暂停：' : '') + (shortSteps[fullStep] || fullStep);
    var segs = [];
    for (var idx = 0; idx < totalSteps; idx++) {
      segs.push('<span class="wbd-ov-seg' + (idx < doneSteps ? ' is-filled' : '') + (paused && idx < doneSteps ? ' is-paused' : '') + '"></span>');
    }
    return '<article class="wbd-ov-progress-tile' + (paused ? ' is-paused' : '') + '" data-card-row="progress">' +
      '<div class="wbd-ov-prog-top">' +
        '<div class="wbd-ov-prog-actor">' + agentAvatar(actor, 16, 'is-sm') + '<span>' + E(actor.name) + '</span></div>' +
        '<span class="wbd-ov-step-pill' + (paused ? ' is-paused' : '') + '">' + E(stepPillText) + '</span>' +
      '</div>' +
      '<h3 class="wbd-ov-prog-title" title="' + E(task.title) + '">' + E(shortTitles[task.id] || task.title) + '</h3>' +
      '<div class="wbd-ov-segments" role="progressbar" aria-label="任务进度" aria-valuemin="0" aria-valuemax="' + totalSteps + '" aria-valuenow="' + doneSteps + '">' + segs.join('') + '</div>' +
      '<footer class="wbd-ov-prog-foot">' +
        '<span class="wbd-ov-prog-step" title="' + E(fullStep) + '">' + E(displayStep) + '</span>' +
        '<button type="button" class="wbd-plan-right-link wbd-action-chip" data-wb-action="progress-task" data-id="' + E(task.id) + '">看进度' + I('right-up-outline', 12) + '</button>' +
      '</footer>' +
    '</article>';
  }
  function overviewPulseCard(reviewCount, runningCount, deliveryCount) {
    var headline = reviewCount === 0 && runningCount === 0
      ? '今日事项已清零'
      : reviewCount === 0
        ? '今日拍板已清零'
        : '今日运转顺畅';
    var waveSvg =
      '<svg class="wbd-ov-pulse-svg" viewBox="0 0 320 78" preserveAspectRatio="none" role="img" aria-label="今日协作节奏趋势">' +
        '<defs>' +
          '<linearGradient id="wbdOvWaveStroke" x1="0" y1="0" x2="1" y2="0">' +
            '<stop offset="0%" stop-color="#3b6ef6"></stop>' +
            '<stop offset="56%" stop-color="#3898ff"></stop>' +
            '<stop offset="100%" stop-color="#22c7e8"></stop>' +
          '</linearGradient>' +
          '<linearGradient id="wbdOvWaveFill" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="rgba(56, 178, 248, 0.34)"></stop>' +
            '<stop offset="72%" stop-color="rgba(59, 130, 246, 0.08)"></stop>' +
            '<stop offset="100%" stop-color="rgba(59, 130, 246, 0.0)"></stop>' +
          '</linearGradient>' +
        '</defs>' +
        '<path class="wbd-ov-wave-area" d="M 8 56 C 48 48, 66 26, 102 32 C 134 38, 146 50, 174 36 C 202 22, 220 18, 248 26 C 274 34, 290 18, 310 11 L 310 76 L 8 76 Z" fill="url(#wbdOvWaveFill)"></path>' +
        '<path class="wbd-ov-wave-line" d="M 8 56 C 48 48, 66 26, 102 32 C 134 38, 146 50, 174 36 C 202 22, 220 18, 248 26 C 274 34, 290 18, 310 11" fill="none" stroke="url(#wbdOvWaveStroke)" stroke-width="2.6" stroke-linecap="round"></path>' +
        '<circle class="wbd-ov-wave-glow" cx="310" cy="11" r="7" fill="rgba(34, 199, 232, 0.22)"></circle>' +
        '<circle class="wbd-ov-wave-dot" cx="310" cy="11" r="3.4" fill="#18b6dc" stroke="#ffffff" stroke-width="1.6"></circle>' +
      '</svg>';
    return '<section class="wbd-bento-card wbd-ov-pulse-card" aria-label="今日协作脉搏">' +
      '<header class="wbd-card-head is-ov-pulse">' +
        '<div class="wbd-head-inline"><h2>今日协作脉搏</h2></div>' +
      '</header>' +
      '<div class="wbd-ov-pulse-stage">' +
        '<div class="wbd-ov-pulse-top">' +
          '<div class="wbd-ov-pulse-identity">' +
            '<span class="wbd-ov-bear-avatar" aria-hidden="true"><img src="assets/brand/ip/ip-assistant.png" alt="" width="40" height="40"></span>' +
            '<strong>' + E(headline) + '</strong>' +
          '</div>' +
          '<button type="button" class="wbd-head-action-link" data-wb-action="all-deliveries"><span>' + deliveryCount + ' 份成果</span>' + I('right-up-outline', 12) + '</button>' +
        '</div>' +
        '<div class="wbd-ov-pulse-chart">' + waveSvg + '</div>' +
        '<div class="wbd-ov-pulse-pills">' +
          '<button type="button" class="wbd-ov-pulse-pill" data-wb-action="all-decisions"><i class="wbd-ov-dot is-amber" aria-hidden="true"></i><span>' + reviewCount + ' 待拍板</span></button>' +
          '<button type="button" class="wbd-ov-pulse-pill" data-wb-action="all-progress"><i class="wbd-ov-dot is-blue" aria-hidden="true"></i><span>' + runningCount + ' 推进中</span></button>' +
          '<button type="button" class="wbd-ov-pulse-pill" data-wb-action="all-deliveries"><i class="wbd-ov-dot is-green" aria-hidden="true"></i><span>' + deliveryCount + ' 已交付</span></button>' +
        '</div>' +
      '</div>' +
    '</section>';
  }
  function deliveryRow(item) {
    var actor = agent(item.agent);
    return '<article class="wb-delivery-row wbd-ov-delivery-tile" data-card-row="delivery">' +
      '<div class="wb-delivery-head-row">' +
        '<div class="wb-delivery-title-group">' +
          agentAvatar(actor, 16, 'is-sm') +
          '<button type="button" class="wb-artifact-link wbd-outline" data-wb-action="delivery-detail" data-id="' + E(item.id) + '">' + E(item.artifact || item.title) + '</button>' +
        '</div>' +
        (item.count ? '<span class="wbd-count-pill">' + E(item.count) + '</span>' : '') +
      '</div>' +
      '<div class="wb-delivery-body">' +
        '<strong class="wb-delivery-task-title">' + E(item.title) + '</strong>' +
        (item.summary ? '<p class="wb-delivery-excerpt">' + E(item.summary) + '</p>' : '') +
      '</div>' +
      '<footer class="wb-delivery-foot">' +
        '<span class="wb-delivery-meta">' + E(actor.name + ' · ' + item.time) + '</span>' +
        '<button type="button" class="wbd-plan-right-link wbd-action-chip" data-wb-action="delivery-detail" data-id="' + E(item.id) + '">查看成果' + I('right-up-outline', 12) + '</button>' +
      '</footer>' +
    '</article>';
  }
  function templateStrip() {
    return '<div class="wb-template-strip"><span>从智能体模板开始：</span>' + WB.templates.slice(0, 3).map(function (item) { return '<button type="button" data-wb-action="template-detail" data-id="' + item.id + '">' + E(item.name) + I('right-up-outline', 13) + '</button>'; }).join('') + '</div>';
  }
  function workbenchOverview(scope) {
    var tasks = WB.allTasks().filter(function (task) { return scopeIncludes(task.agent, scope); });
    var review = tasks.filter(function (task) { return task.status === 'review'; });
    var running = tasks.filter(function (task) { return task.status === 'running' || task.status === 'paused'; });
    var scopedAgents = WB.agents.filter(function (item) { return scopeIncludes(item.id, scope); });
    var deliveries = window.DSH_DASHBOARD && typeof window.DSH_DASHBOARD.deliveries === 'function' ? window.DSH_DASHBOARD.deliveries(scope) : WB.deliveries.filter(function (item) { return scopeIncludes(item.agent, scope); });
    return '<div class="wbd-bento wbd-overview-layout">' +
      '<div class="wbd-bento-row is-ov-top">' +
        '<section class="wbd-bento-card wbd-ov-decisions-card" aria-label="需要你确认">' +
          '<header class="wbd-card-head">' +
            '<div class="wbd-head-inline"><h2>需要你确认</h2>' + (review.length ? '<span class="wbd-head-pill">' + review.length + '</span>' : '') + '</div>' +
            '<button type="button" class="wbd-head-action-link" data-wb-action="all-decisions"><span>查看全部</span>' + I('right-up-outline', 13) + '</button>' +
          '</header>' +
          (review.length
            ? '<div class="wbd-ov-decisions-list">' + review.map(decisionRow).join('') + '</div>'
            : '<div class="wbd-quiet-state">' + I('check-circle-outline', 22) + '<div><strong>没有待确认事项</strong><p>新的任务结果会在这里等待你的决定</p></div></div>') +
        '</section>' +
        '<div class="wbd-ov-top-right">' +
          overviewPulseCard(review.length, running.length, deliveries.length) +
          '<section class="wbd-bento-card wbd-ov-agents-card" aria-label="我的智能体">' +
            '<header class="wbd-card-head">' +
              '<div class="wbd-head-inline"><h2>我的智能体</h2><span class="wbd-head-pill">' + scopedAgents.length + '</span></div>' +
              '<a class="wbd-head-action-link" href="agents.html?tab=agents"><span>全部</span>' + I('right-up-outline', 13) + '</a>' +
            '</header>' +
            agentList(scope) +
          '</section>' +
        '</div>' +
      '</div>' +
      '<div class="wbd-bento-row is-ov-bottom">' +
        '<section class="wbd-bento-card wbd-ov-progress-card" aria-label="正在推进">' +
          '<header class="wbd-card-head">' +
            '<div class="wbd-head-inline"><h2>正在推进</h2>' + (running.length ? '<span class="wbd-head-pill">' + running.length + '</span>' : '') + '</div>' +
            '<button type="button" class="wbd-head-action-link" data-wb-action="all-progress"><span>查看全部</span>' + I('right-up-outline', 13) + '</button>' +
          '</header>' +
          (running.length
            ? '<div class="wbd-ov-progress-grid">' + running.map(progressRow).join('') + '</div>'
            : '<div class="wbd-quiet-state">' + I('check-circle-outline', 22) + '<div><strong>当前没有运行中的任务</strong><p>从智能体模板开始一个任务吧</p></div></div>') +
        '</section>' +
        (window.DSH_DASHBOARD ? window.DSH_DASHBOARD.overviewSuggestions(scope) : '') +
      '</div>' +
      '<section class="wbd-bento-card wbd-projects-card wbd-ov-deliveries-card" aria-label="最近交付">' +
        '<header class="wbd-card-head">' +
          '<div class="wbd-head-inline"><h2>最近交付</h2><span class="wbd-head-pill">' + deliveries.length + '</span></div>' +
          '<button type="button" class="wbd-head-action-link" data-wb-action="all-deliveries"><span>查看全部</span>' + I('right-up-outline', 13) + '</button>' +
        '</header>' +
        '<div class="wb-delivery-grid wbd-ov-delivery-grid">' + deliveries.slice(0, 3).map(deliveryRow).join('') + '</div>' +
        templateStrip() +
      '</section>' +
    '</div>';
  }
  function agentsPage() {
    return '<section class="page-content wb-page wb-agents" data-wb-page="agents">' +
      UI.heading('智能体', '把重复任务交给智能体协同执行', actionButton('＋ 创建智能体', 'create-agent', null, true)) +
      '<nav class="wb-page-tabs" aria-label="智能体视图">' + [['agents', '我的智能体'], ['builtin', '官方智能体'], ['templates', '智能体模板']].map(function (item) {
        return '<button type="button" class="wb-page-tab' + (agentTab === item[0] ? ' active' : '') + '" aria-current="' + (agentTab === item[0] ? 'page' : 'false') + '" data-wb-action="agent-tab" data-id="' + item[0] + '">' + item[1] + '</button>';
      }).join('') + '</nav>' +
      '<div class="ec-tab-content">' + (agentTab === 'agents' ? agentDirectory() : agentTab === 'builtin' ? builtinDirectory() : templateDirectory()) + '</div></section>';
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
      var reviewAction = (document.body.dataset.page === 'agents' && task.source !== 'bot-ticket') ? 'open-review-chat' : taskAction(task);
      return '<button type="button" class="ec-btn-clean ' + (isReview ? 'primary' : 'ghost') + '" data-wb-action="' + E(isReview ? reviewAction : taskAction(task)) + '" data-id="' + E(task.id) + '">' + (isReview ? '处理待确认' : '查看进度') + '</button>';
    }
    var action = item.builtinId ? 'use-builtin' : 'use-agent';
    var targetId = item.builtinId || item.id;
    return '<button type="button" class="ec-btn-clean ghost" data-wb-action="' + E(action) + '" data-id="' + E(targetId) + '">运行智能体 →</button>';
  }
  function getAgentDutyState(agentItem) {
    var botsApi = window.DSH_V4 && window.DSH_V4.bots;
    var bot = (botsApi && agentItem && typeof botsApi.findByAgentRef === 'function')
      ? botsApi.findByAgentRef(agentItem.id)
      : null;
    var room = (bot && typeof botsApi.findRoomForBot === 'function')
      ? botsApi.findRoomForBot(bot.id)
      : null;
    var isAlwaysOn = Boolean(bot && bot.status !== 'paused');
    var pendingTickets = (bot && typeof botsApi.getPendingTickets === 'function')
      ? botsApi.getPendingTickets().filter(function (t) { return t.botId === bot.id; }).length
      : 0;
    var roomHref = room
      ? ('chat.html?room=' + encodeURIComponent(room.id) + '&bot=' + encodeURIComponent(bot.id))
      : (bot ? ('chat.html?bot=' + encodeURIComponent(bot.id)) : '');
    return {
      bot: bot,
      room: room,
      isAlwaysOn: isAlwaysOn,
      isPaused: Boolean(bot && bot.status === 'paused'),
      pendingTickets: pendingTickets,
      roomHref: roomHref
    };
  }
  function agentDirectory() {
    var items = WB.agents;
    return executionHero('让专属智能体持续协同执行', '接着推进手头任务，或直接 @ 智能体派发新任务', ['选智能体', '派任务', '核结果']) +
      '<div class="ec-search-row"><label class="wb-search ec-search">' + I('search-outline', 17) + '<input type="search" placeholder="搜索智能体名称、@ 标识或核心能力" aria-label="搜索智能体名称或能力" value="' + E(ownedSearch) + '" data-wb-filter="agents"></label><span class="ec-catalog-count" data-wb-agent-count aria-live="polite">' + items.length + ' 个智能体</span></div>' +
      '<div class="ec-categories" role="group" aria-label="筛选智能体状态">' + [['', '全部'], ['running', '运行中'], ['review', '待确认'], ['idle', '待命'], ['always-on', '常驻值守']].map(function (entry) {
        var count = !entry[0]
          ? items.length
          : (entry[0] === 'always-on'
              ? items.filter(function (item) { return getAgentDutyState(item).isAlwaysOn; }).length
              : items.filter(function (item) { return item.status === entry[0]; }).length);
        return '<button type="button" class="ec-category' + (ownedStatus === entry[0] ? ' active' : '') + '" aria-pressed="' + (ownedStatus === entry[0]) + '" data-wb-action="owned-status" data-id="' + entry[0] + '">' + (entry[0] ? UI.dot(entry[0]) : '') + entry[1] + '<span class="ec-filter-count">' + count + '</span></button>';
      }).join('') + '</div><div class="ec-card-grid ec-owned-cards">' + items.map(function (item) {
        var duty = getAgentDutyState(item);
        var metricHtml = item.statNum
          ? '<span class="ec-metric-left">' + E(item.statLabel) + ' <strong>' + E(item.statNum) + '</strong> ' + E(item.statUnit) + '</span>'
          : '<span class="ec-metric-left">' + E(item.measure) + '</span>';
        var searchHaystack = [
          item.name, item.atHandle || '', item.scope || '', item.description || '', item.summary || '',
          item.example || '', item.deliverable || '', item.trigger || '', item.executionMode || '',
          (item.skills || []).join(' '), (item.tools || []).join(' '), (item.knowledgeBases || []).join(' '),
          duty.isAlwaysOn ? '常驻值守' : '',
          duty.room ? (duty.room.title || '') : '',
          duty.bot ? ((duty.bot.name || '') + ' ' + (duty.bot.handle || '')) : ''
        ].join(' ').toLowerCase();
        var identitySub = (item.atHandle ? item.atHandle + ' · ' : '') + (item.scope || '当前工作区');
        var dutyMetaText = duty.isAlwaysOn
          ? ((duty.pendingTickets > 0 || (duty.bot && duty.bot.status === 'waiting')) ? '有待批' : '值守中')
          : '按需 @ 召唤';
        var dutyBarHtml =
          '<div class="ec-duty-bar' + (duty.isAlwaysOn ? ' is-on' : '') + '">' +
            '<div class="ec-duty-left">' +
              '<button type="button" class="ec-duty-switch' + (duty.isAlwaysOn ? ' is-on' : '') + '" role="switch" aria-checked="' + String(duty.isAlwaysOn) + '" data-wb-action="toggle-always-on" data-id="' + E(item.id) + '" aria-label="切换 ' + E(item.name) + ' 常驻值守">' +
                '<span class="ec-duty-track" aria-hidden="true"><i></i></span>' +
                '<span>常驻值守</span>' +
              '</button>' +
              '<span class="ec-duty-meta' + (duty.isAlwaysOn ? ' is-on' : '') + '">' +
                (duty.isAlwaysOn ? '<span class="ec-duty-dot" aria-hidden="true"></span>' : '') +
                E(dutyMetaText) +
              '</span>' +
            '</div>' +
            (duty.isAlwaysOn && duty.roomHref
              ? '<a class="ec-duty-link" href="' + duty.roomHref + '">进入值守间 →</a>'
              : '') +
          '</div>';
        return '<article class="ec-card ec-owned-card ec-slim-card" data-agent-search="' + E(searchHaystack) + '" data-agent-status="' + E(item.status) + '" data-agent-always-on="' + String(duty.isAlwaysOn) + '">' +
          '<header class="ec-card-heading">' +
            '<img class="ec-card-icon" src="assets/brand/execution-center/icon-' + E(item.artwork) + '.png" alt="" width="54" height="54">' +
            '<div class="ec-card-identity"><h3><button type="button" class="ec-card-title-btn" data-wb-action="agent-detail" data-id="' + E(item.id) + '">' + E(item.name) + '</button></h3><span>' + E(identitySub) + '</span></div>' +
            '<span class="ec-card-state" style="padding:0;background:transparent">' + slimStatusBadge(item.status) + '</span>' +
          '</header>' +
          '<p class="ec-card-purpose">' + E(item.summary) + '</p>' +
          slimPromptPill(item.example) +
          dutyBarHtml +
          '<footer>' +
            metricHtml +
            ownedAgentAction(item) +
          '</footer></article>';
      }).join('') + '</div><div data-wb-agent-empty hidden>' + UI.empty('没有找到匹配的智能体', '试试其他关键词，或清除状态条件', actionButton('清除筛选', 'clear-owned-filter')) + '</div>';
  }
  function builtinDirectory() {
    var categories = Array.from(new Set(WB.builtinAgents.map(function (item) { return item.category; })));
    return executionHero('选择开箱即用的官方智能体', '选定智能体，补充业务目标与资料，即可在会话中直接运行', ['选智能体', '派任务', '核结果']) +
      '<div class="ec-search-row"><label class="wb-search ec-search">' + I('search-outline', 17) + '<input type="search" placeholder="你想交由智能体完成什么任务？" aria-label="搜索官方智能体" value="' + E(builtinSearch) + '" data-wb-builtin-search></label><span class="ec-catalog-count" data-wb-builtin-count aria-live="polite">' + WB.builtinAgents.length + ' 个官方智能体</span></div>' +
      '<div class="ec-categories" role="group" aria-label="筛选官方智能体分类">' + [''].concat(categories).map(function (category) { return '<button type="button" class="ec-category' + (builtinCategory === category ? ' active' : '') + '" aria-pressed="' + (builtinCategory === category) + '" data-wb-action="builtin-category" data-id="' + E(category) + '">' + E(category || '全部') + '</button>'; }).join('') + '</div>' +
      '<div class="ec-card-grid ec-builtin-cards">' + WB.builtinAgents.map(function (item) {
        var added = WB.isBuiltinAdded(item.id);
        var builtinHaystack = [
          item.name, item.atHandle || '', item.category || '', item.description || '', item.summary || '',
          item.example || '', (item.skills || []).join(' '), (item.tools || []).join(' ')
        ].join(' ').toLowerCase();
        var builtinSub = (item.atHandle ? item.atHandle + ' · ' : '') + item.category;
        return '<article class="ec-card ec-builtin-card ec-slim-card" data-builtin-search="' + E(builtinHaystack) + '" data-builtin-category="' + E(item.category) + '">' +
          '<header class="ec-card-heading">' +
            '<img class="ec-card-icon" src="assets/brand/execution-center/icon-' + E(item.artwork) + '.png" alt="" width="54" height="54">' +
            '<div class="ec-card-identity"><h3><button type="button" class="ec-card-title-btn" data-wb-action="builtin-detail" data-id="' + E(item.id) + '">' + E(item.name) + '</button></h3><span>' + E(builtinSub) + '</span></div>' +
            '<span class="ec-official-tag' + (added ? ' is-added' : '') + '">' + (added ? I('check-outline', 13) + '已有智能体' : '官方') + '</span>' +
          '</header>' +
          '<p class="ec-card-purpose">' + E(item.summary) + '</p>' +
          slimPromptPill(item.example) +
          '<footer>' +
            actionLink('查看详情', 'builtin-detail', item.id) +
            '<button type="button" class="ec-btn-clean ' + (added ? 'ghost' : 'secondary') + '" data-wb-action="' + (added ? 'use-builtin' : 'add-builtin') + '" data-id="' + E(item.id) + '">' + (added ? '运行智能体 →' : '添加到我的智能体') + '</button>' +
          '</footer></article>';
      }).join('') + '</div><div data-wb-builtin-empty hidden>' + UI.empty('没有找到匹配的官方智能体', '试试其他关键词，或清除分类条件', actionButton('清除筛选', 'clear-builtin-filter')) + '</div>';
  }
  function templateDirectory() {
    var scenes = Array.from(new Set(WB.templates.map(function (item) { return item.scene; })));
    return executionHero('从业务模板，快速构建你的智能体', '选定模板，配置知识、工具与安全边界，沙盒验证后即可发布', ['选模板', '配规则', '测效果']) +
      '<div class="ec-search-row"><label class="wb-search ec-search">' + I('search-outline', 17) + '<input type="search" placeholder="你想为哪项业务创建智能体？" aria-label="搜索智能体模板" value="' + E(templateSearch) + '" data-wb-template-search></label><span class="ec-catalog-count" data-wb-template-count aria-live="polite">' + WB.templates.length + ' 个智能体模板</span></div>' +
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
      }).join('') + '</div><div data-wb-template-empty hidden>' + UI.empty('没有找到匹配的智能体模板', '试试其他业务关键词，或清除场景条件', actionButton('清除筛选', 'clear-template-filter')) + '</div>';
  }
  function rerenderPage() {
    var node = document.querySelector('[data-wb-page]');
    if (!node) return;
    var focused = document.activeElement, action = node.contains(focused) && focused.dataset.wbAction, id = focused.dataset.id;
    var page = node.dataset.wbPage;
    node.outerHTML = page === 'workbench' ? window.DSH_DASHBOARD.render() : agentsPage();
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
    if (item.source === 'bot-ticket') {
      var argsJson = '';
      try { argsJson = JSON.stringify(item.args || {}, null, 2); } catch (ignoreArgs) { argsJson = '{}'; }
      var roomHref = 'chat.html' + (item.roomId ? ('?room=' + encodeURIComponent(item.roomId) + (item.botId ? '&bot=' + encodeURIComponent(item.botId) : '')) : '?room=room-hr-ops');
      var tkStateLabel = item.ticketState === 'approved' ? '已批准执行' : item.ticketState === 'rejected' ? '已驳回' : '待我确认';
      return '<div class="wb-dialog-facts">' +
        '<div><span>Bot 来源</span><strong>' + E((item.botName || item.botId || 'Bot') + (item.botId ? ' (' + item.botId + ')' : '')) + '</strong></div>' +
        '<div><span>所在房间</span><strong>' + E(item.roomTitle || item.roomId || '—') + '</strong></div>' +
        '<div><span>来源 Epoch</span><strong style="font-family:var(--ds-font-family-code)">' + E((item.sourceEpochNo ? 'Epoch #' + item.sourceEpochNo + ' · ' : '') + (item.sourceSessionId || '—')) + '</strong></div>' +
        '<div><span>动作类型</span><strong style="font-family:var(--ds-font-family-code)">' + E(item.ticketAction || item.action || '—') + '</strong></div>' +
        '<div><span>执行目标</span><strong>' + E(item.target || '—') + '</strong></div>' +
        '<div><span>当前状态</span><strong>' + E(tkStateLabel + (item.decisionAt ? ' · ' + item.decisionAt : '')) + '</strong></div>' +
        (item.resultRef ? '<div><span>执行回执</span><strong>' + E(item.resultRef) + '</strong></div>' : '') +
      '</div>' +
      '<div class="wb-review-box">' +
        '<h3>冻结参数 JSON（执行器只读快照）</h3>' +
        '<pre style="margin:8px 0 0;padding:10px 12px;border-radius:8px;border:1px solid var(--line);background:var(--surface);font-family:var(--ds-font-family-code);font-size:11.5px;line-height:1.55;overflow-x:auto;white-space:pre-wrap;overflow-wrap:anywhere">' + E(argsJson) + '</pre>' +
      '</div>' +
      '<div style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">' +
        '<a class="wb-link" href="' + roomHref + '">进入所在值守协作间 →</a>' +
      '</div>';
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
    if (task.source === 'bot-ticket') {
      var liveTk = (window.DSH_V4 && window.DSH_V4.bots && typeof window.DSH_V4.bots.getTickets === 'function')
        ? window.DSH_V4.bots.getTickets().find(function (t) { return t.id === id; })
        : null;
      var tk = liveTk || task;
      var tkState = tk.state || task.ticketState || 'pending';
      var isPending = tkState === 'pending';
      var argsJson = '';
      try { argsJson = JSON.stringify(tk.args || task.args || {}, null, 2); } catch (ignoreArgs) { argsJson = '{}'; }
      var roomId = tk.roomId || task.roomId || '';
      var botId = tk.botId || task.botId || '';
      var roomHref = 'chat.html' + (roomId ? ('?room=' + encodeURIComponent(roomId) + (botId ? '&bot=' + encodeURIComponent(botId) : '')) : '?room=room-hr-ops');
      var epochLabel = (tk.sourceEpochNo ? 'Epoch #' + tk.sourceEpochNo + ' · ' : '') + (tk.sourceSessionId || task.sourceSessionId || '—');
      var body =
        '<div class="wb-dialog-summary">' +
          '<div class="wb-dialog-status">' +
            statusBadge(isPending ? 'review' : 'complete') +
            '<span>' + E(tk.botName || task.botName || '常驻 Bot') + ' · ' + E(tk.roomTitle || task.roomTitle || '协作房间') + '</span>' +
          '</div>' +
          '<p>' + E(tk.summary || task.summary || '') + '</p>' +
        '</div>' +
        '<div class="wb-dialog-facts">' +
          '<div><span>工单编号</span><strong style="font-family:var(--ds-font-family-code)">' + E(tk.id) + '</strong></div>' +
          '<div><span>Bot 来源</span><strong>' + E((tk.botName || task.botName || 'Bot') + (botId ? ' (' + botId + ')' : '')) + '</strong></div>' +
          '<div><span>所在房间</span><strong>' + E(tk.roomTitle || task.roomTitle || '—') + '</strong></div>' +
          '<div><span>来源 Epoch</span><strong style="font-family:var(--ds-font-family-code)">' + E(epochLabel) + '</strong></div>' +
          '<div><span>动作类型</span><strong style="font-family:var(--ds-font-family-code)">' + E(tk.action || task.ticketAction || task.action || '—') + '</strong></div>' +
          '<div><span>执行目标</span><strong>' + E(tk.target || task.target || '—') + '</strong></div>' +
        '</div>' +
        '<div class="wb-review-box">' +
          '<h3>冻结参数 JSON（CAS 批准后按此只读参数执行）</h3>' +
          '<pre class="wb-bot-args-pre">' + E(argsJson) + '</pre>' +
        '</div>' +
        '<p class="wb-bot-ticket-meta">' +
          '非阻塞锁释放说明：Bot 调用 <code>bot_request_action</code> 创建工单后已立即执行 <code>concludeTurn()</code> 释放房间会话锁，审批期间同房间消息流不受阻塞。裁决通过 CAS 幂等校验后，执行回执将以 <code>agent.followup</code> 定向投递至当前活动 Epoch。' +
        '</p>' +
        (isPending
          ? '<label class="wb-form-label">审批备注 / 驳回原因（选填，将随回执写入值守协作间）' +
              '<input class="field" id="v3-andon-note" name="andonNote" placeholder="例如：已核对脱敏草稿，准予按冻结参数外发">' +
            '</label>'
          : '<div class="wb-review-box"><h3>已裁决回执（' + (tkState === 'approved' ? '已批准执行' : '已驳回') + '）</h3><ul>' +
              '<li>' + E(tk.resultRef || '已完成裁决') + '</li>' +
              (tk.decisionNote ? '<li>备注：' + E(tk.decisionNote) + '</li>' : '') +
              (tk.decisionAt ? '<li>裁决时间：' + E(tk.decisionAt) + '</li>' : '') +
            '</ul></div>') +
        '<div style="margin-top:12px">' +
          '<a class="wb-link" href="' + roomHref + '">进入所在值守协作间 →</a>' +
        '</div>';
      var footer = isPending
        ? actionButton('稍后看', 'close-dialog') +
          '<button type="button" class="btn" data-wb-action="reject-bot-ticket" data-id="' + E(id) + '" style="color:var(--xg-rose-ink,var(--v3-rose,#b91c1c));border-color:color-mix(in srgb,var(--xg-rose-ink,var(--v3-rose,#b91c1c)) 32%,transparent)">驳回外发</button>' +
          actionButton('CAS 批准并执行', 'confirm-task', id, true)
        : actionButton('关闭', 'close-dialog');
      UI.open(tk.title || task.title, body, footer, true, { eyebrow: 'Bot 异步审批工单' });
      return;
    }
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
      actionButton('稍后看', 'close-dialog') + actionButton('没问题，发吧', 'confirm-task', id, true),
      false,
      { eyebrow: '智能体协同' }
    );
  }
  function assignDialog(id) {
    var task = WB.findTask(id);
    if (!task) return;
    UI.open(task.title, '<p class="wb-dialog-lead">已从 会议拾音工牌录音整理 6 项行动，其中 2 项原声未提负责人。指派负责人后将同步推送企业微信督办卡。</p><form data-wb-form="assign-task"><input type="hidden" name="taskId" value="' + E(id) + '"><label class="wb-form-label">负责人<select class="field" name="owner" required><option value="周宁">周宁 · 人事</option><option value="刘洋">刘洋 · 行政</option><option value="林晓">林晓 · 产品</option></select></label><label class="wb-form-label">截止时间<input class="field" name="due" type="text" data-iso-date placeholder="YYYY-MM-DD" inputmode="numeric" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" maxlength="10" value="2026-11-29" required></label><label class="wb-form-label">备注<textarea class="field" name="note" rows="2" placeholder="补充行动项的完成标准"></textarea></label>' + renderAndonCordBox('行动项缺失负责人时，会后5分钟内自动向会议发起人推送企微补齐卡') + '</form>', actionButton('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="wb-assign-form">保存负责人并推企微卡</button>', false, { eyebrow: '智能体协同' });
    var form = document.querySelector('.wb-dialog form[data-wb-form="assign-task"]'); if (form) form.id = 'wb-assign-form';
  }
  function progressDialog(id) {
    var task = WB.findTask(id);
    if (!task) return;
    var actor = agent(task.agent);
    var paused = task.status === 'paused';
    var steps = Array.isArray(task.steps) && task.steps.length ? task.steps : [task.summary || '任务正在推进'];
    var doneSteps = Math.max(0, Math.min(Number(task.step) || 0, steps.length));
    UI.open(task.title, '<div class="wb-dialog-status">' + statusBadge(paused ? 'paused' : 'running') + '<span>' + E(actor.name + ' · ' + actor.scope) + '</span></div><ol class="wb-progress-steps">' + steps.map(function (step, index) { return '<li class="' + (index < doneSteps ? 'done' : index === doneSteps ? 'current' : '') + '"><span>' + (index < doneSteps ? I('check-outline', 13) : index + 1) + '</span><div><strong>' + E(step) + '</strong><small>' + (index < doneSteps ? '已完成' : index === doneSteps ? (paused ? '暂停中' : '正在处理') : '等待上一项完成') + '</small></div></li>'; }).join('') + '</ol><p class="wb-dialog-note">任务进度与暂停状态已保存</p>', actionButton('关闭', 'close-dialog') + actionButton(paused ? '恢复任务' : '暂停任务', paused ? 'resume-task' : 'pause-task', id), false, { eyebrow: '智能体协同' });
  }
  function deliveryDialog(id) {
    var item = WB.findTask(id) || WB.deliveries.find(function (value) { return value.id === id; });
    if (!item) return;
    var actor = agent(item.agent), source = resultSource(item), doc = WB.documents[source];
    var confirmedSummaries = { 'recruit-review': '已确认 3 位候选人的面试名单，评分依据与面试核实项已归档', 'meeting-owners': '已保存会议行动项的负责人、截止日期与备注，更新后的清单已归档', 'policy-review': '制度答复已确认归档，适用条件与两处制度引用已保留' };
    var summary = item.status === 'complete' && confirmedSummaries[item.id] ? confirmedSummaries[item.id] : item.summary || '本次任务的关键结论与交付记录整理如下。';
    UI.open(item.artifact || item.title, '<div class="wb-delivery-detail-head">' + UI.glyph(item.icon || 'deliver-doc', 22) + '<div><strong>' + E(item.artifact || item.title) + '</strong><span>' + E(actor.name + ' · ' + item.time) + '</span></div></div><div class="wb-delivery-preview"><h3>' + E(item.title) + '</h3><p>' + E(summary) + '</p>' + resultContent(item) + (doc ? '<div class="wb-source-snippet">' + I('link-outline', 13) + E(doc.title) + ' ↗</div>' : '') + '</div><p class="wb-dialog-note">' + (doc ? '可打开来源核对任务依据' : '归档内容对应本次任务记录') + '</p>', actionButton(document.body.dataset.page === 'workbench' ? '返回待我确认' : '返回智能体', 'close-dialog') + (doc ? actionButton('打开来源', 'source', source) : ''), false, { eyebrow: '智能体交付' });
  }
  function renderAgentSpecFacts(item, weekSummary, versionText, dutyText) {
    var tools = Array.isArray(item.tools) && item.tools.length ? item.tools : (Array.isArray(item.plugins) && item.plugins.length ? item.plugins : ['安全审查护栏']);
    var kbs = Array.isArray(item.knowledgeBases)
      ? (item.knowledgeBases.length ? item.knowledgeBases : ['未挂载外部知识库（仅使用当前会话上下文）'])
      : ['当前会话资料与授权上下文'];
    var skills = Array.isArray(item.skills) && item.skills.length ? item.skills : ['任务协同'];
    return '<div class="wb-dialog-facts">' +
      (dutyText ? '<div><span>常驻值守</span><strong>' + E(dutyText) + '</strong></div>' : '') +
      '<div><span>执行模式</span><strong>' + E(item.executionMode || '受控执行（外发前需人工确认）') + '</strong></div>' +
      '<div><span>触发方式</span><strong>' + E(item.trigger || '手动 @ 召唤') + '</strong></div>' +
      '<div><span>核心技能</span><strong>' + skills.map(E).join(' · ') + '</strong></div>' +
      '<div><span>已挂载工具</span><strong>' + tools.map(E).join(' · ') + '</strong></div>' +
      '<div><span>已挂载知识库</span><strong>' + kbs.map(E).join(' · ') + '</strong></div>' +
      '<div><span>安全边界</span><strong>' + E(item.guardrails || '按既定规则执行，外发与高风险操作前须人工确认') + '</strong></div>' +
      '<div><span>本周运行情况</span><strong>' + E(weekSummary) + '</strong></div>' +
      '<div><span>当前版本</span><strong>' + E(versionText) + '</strong></div>' +
    '</div>';
  }
  function agentDialog(id) {
    var item = WB.agent(id), related = WB.allTasks().filter(function (task) { return task.agent === id; });
    if (!item) return;
    var duty = getAgentDutyState(item);
    var dutyStatusText = duty.isAlwaysOn
      ? ('运行中 · ' + (duty.room ? duty.room.title : (duty.bot ? duty.bot.name : '值守协作间')))
      : (duty.isPaused ? '已暂停（保留 SOUL/MEMORY）' : '未开启（在普通会话中按需 @ 召唤）');
    var identityLine = (item.atHandle ? item.atHandle + ' · ' : '') + (item.scope || '当前工作区');
    var versionText = (item.version || 'v1.0') + (item.builtinId ? ' · 官方智能体' : item.source ? ' · ' + item.source : '');
    var dutyActionButtons = actionButton(duty.isAlwaysOn ? '暂停常驻值守' : '开启常驻值守', 'toggle-always-on', item.id) +
      (duty.isAlwaysOn && duty.roomHref ? '<a class="btn ec-dialog-duty-link" href="' + duty.roomHref + '">进入值守间</a>' : '');
    UI.open(
      item.name,
      '<div class="wb-agent-dialog-head" data-wb-agent-dialog="' + E(item.id) + '">' + UI.glyph(item.icon, 25) + '<div><span>' + statusBadge(item.status) + '</span><strong>' + E(identityLine) + '</strong></div></div>' +
      '<p class="wb-dialog-lead">' + E(item.description || item.summary || '') + '</p>' +
      renderAgentSpecFacts(item, item.measure || '待命中', versionText, dutyStatusText) +
      '<h3 class="wb-dialog-subheading">最近任务</h3><div class="wb-related-list">' +
      (related.length ? related.slice(0, 3).map(function (task) {
        var relatedAction = task.status === 'review' && document.body.dataset.page === 'agents' && task.source !== 'bot-ticket' ? 'open-review-chat' : taskAction(task);
        return '<button type="button" data-wb-action="' + relatedAction + '" data-id="' + task.id + '"><span>' + E(task.title) + '</span>' + statusBadge(task.status) + '</button>';
      }).join('') : '<p class="wb-muted">还没有相关任务</p>') +
      '</div>',
      actionButton('关闭', 'close-dialog') +
      dutyActionButtons +
      actionButton('配置智能体', 'configure-agent', item.id) +
      actionButton('运行智能体', item.builtinId ? 'use-builtin' : 'use-agent', item.builtinId || item.id, true),
      true,
      { eyebrow: '智能体详情' }
    );
  }
  function builtinDialog(id) {
    var item = WB.builtinAgents.find(function (value) { return value.id === id; });
    if (!item) return;
    var added = WB.isBuiltinAdded(id);
    var related = WB.allTasks().filter(function (task) { return task.agent === id; });
    var headerMeta = '官方智能体 · ' + (item.atHandle ? item.atHandle + ' · ' : '') + item.category + ' · ' + item.version;
    var weekSummary = added ? (item.measure || '已添加到我的智能体，待命中') : '尚未添加到我的智能体';
    var versionText = (item.version || 'v1.0') + ' · 官方智能体';
    UI.open(
      item.name,
      '<div class="wb-template-dialog-icon">' + UI.glyph(item.icon, 26) + '<span>' + E(headerMeta) + '</span></div>' +
      '<p class="wb-dialog-lead">' + E(item.description) + '</p>' +
      renderAgentSpecFacts(item, weekSummary, versionText) +
      '<div class="wb-template-dialog-result"><span>标准交付产物</span><strong>' + E(item.result) + '</strong></div>' +
      '<h3 class="wb-dialog-subheading">开始前请准备</h3><ul class="wb-dialog-list">' + item.inputs.map(function (input) { return '<li>' + E(input) + '</li>'; }).join('') + '</ul>' +
      '<h3 class="wb-dialog-subheading">最近任务</h3><div class="wb-related-list">' +
      (related.length ? related.slice(0, 3).map(function (task) {
        var relatedAction = task.status === 'review' && document.body.dataset.page === 'agents' && task.source !== 'bot-ticket' ? 'open-review-chat' : taskAction(task);
        return '<button type="button" data-wb-action="' + relatedAction + '" data-id="' + task.id + '"><span>' + E(task.title) + '</span>' + statusBadge(task.status) + '</button>';
      }).join('') : '<p class="wb-muted">' + (added ? '还没有相关任务' : '添加到我的智能体后，运行记录会显示在这里') + '</p>') +
      '</div>' +
      '<p class="wb-dialog-note">' + (added ? '已添加到我的智能体，可在会话中直接 @ 召唤并运行' : '添加后可在「我的智能体」中查看、配置并直接运行') + '</p>',
      actionButton('关闭', 'close-dialog') +
      (added ? actionButton('配置智能体', 'configure-agent', id) : '') +
      actionButton(added ? '运行智能体' : '添加到我的智能体', added ? 'use-builtin' : 'add-builtin', id, true),
      true,
      { eyebrow: '官方智能体详情' }
    );
  }
  function templateDialog(id) {
    var item = WB.templates.find(function (value) { return value.id === id; });
    if (!item) return;
    UI.open(item.name, '<div class="wb-template-dialog-icon">' + UI.glyph(item.icon, 26) + '<span>' + E(item.scene + '智能体模板') + '</span></div><p class="wb-dialog-lead">' + E(item.description) + '</p><div class="wb-template-dialog-result"><span>会得到</span><strong>' + E(item.result) + '</strong></div><h3 class="wb-dialog-subheading">构建时会先确认</h3><ul class="wb-dialog-list"><li>智能体定位、服务对象与触发方式</li><li>需要挂载的知识库、工具连接器与人工确认边界</li><li>交付产物形式与后续迭代规则</li></ul>', actionButton('返回模板', 'close-dialog') + actionButton('使用这个模板', 'use-template', id, true), false, { eyebrow: '智能体模板' });
  }
  function bindFilters() {
    var search = document.querySelector('[data-wb-filter="agents"]');
    function filterOwned() {
      ownedSearch = search ? search.value : '';
      var query = ownedSearch.trim().toLowerCase(), visible = 0;
      document.querySelectorAll('[data-agent-search]').forEach(function (card) {
        var statusMismatch = ownedStatus === 'always-on'
          ? card.dataset.agentAlwaysOn !== 'true'
          : Boolean(ownedStatus && card.dataset.agentStatus !== ownedStatus);
        card.hidden = !!((query && card.dataset.agentSearch.indexOf(query) < 0) || statusMismatch);
        if (!card.hidden) visible++;
      });
      var count = document.querySelector('[data-wb-agent-count]'), empty = document.querySelector('[data-wb-agent-empty]');
      if (count) count.textContent = query || ownedStatus ? '找到 ' + visible + ' 个智能体' : visible + ' 个智能体';
      if (empty) empty.hidden = visible > 0;
    }
    if (search) { search.addEventListener('input', filterOwned); filterOwned(); }
    var builtinField = document.querySelector('[data-wb-builtin-search]');
    function filterBuiltin() {
      builtinSearch = builtinField ? builtinField.value : '';
      var query = builtinSearch.trim().toLowerCase(), visible = 0;
      document.querySelectorAll('[data-builtin-search]').forEach(function (card) { card.hidden = !!((query && card.dataset.builtinSearch.indexOf(query) < 0) || (builtinCategory && card.dataset.builtinCategory !== builtinCategory)); if (!card.hidden) visible++; });
      var count = document.querySelector('[data-wb-builtin-count]'), empty = document.querySelector('[data-wb-builtin-empty]');
      if (count) count.textContent = query || builtinCategory ? '找到 ' + visible + ' 个官方智能体' : visible + ' 个官方智能体';
      if (empty) empty.hidden = visible > 0;
    }
    if (builtinField) { builtinField.addEventListener('input', filterBuiltin); filterBuiltin(); }
    var templateField = document.querySelector('[data-wb-template-search]');
    function filterTemplates() {
      templateSearch = templateField ? templateField.value : '';
      var query = templateSearch.trim().toLowerCase(), visible = 0;
      document.querySelectorAll('[data-template-search]').forEach(function (card) { card.hidden = !!((query && card.dataset.templateSearch.indexOf(query) < 0) || (templateScene && card.dataset.templateScene !== templateScene)); if (!card.hidden) visible++; });
      var count = document.querySelector('[data-wb-template-count]'), empty = document.querySelector('[data-wb-template-empty]');
      if (count) count.textContent = query || templateScene ? '找到 ' + visible + ' 个智能体模板' : visible + ' 个智能体模板';
      if (empty) empty.hidden = visible > 0;
    }
    if (templateField) { templateField.addEventListener('input', filterTemplates); filterTemplates(); }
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
    if (action === 'open-review-chat') {
      if (!id) return;
      window.location.href = 'chat.html?from=super-bear&sbSession=' + encodeURIComponent('wb-task-' + id) + '&task=' + encodeURIComponent(id);
      return;
    }
    if (action === 'review-task') { decisionDialog(id); return; }
    if (action === 'assign-task') { assignDialog(id); return; }
    if (action === 'progress-task') { progressDialog(id); return; }
    if (action === 'delivery-detail') { deliveryDialog(id); return; }
    if (action === 'agent-detail') { agentDialog(id); return; }
    if (action === 'toggle-always-on') {
      if (!id) return;
      var dutyTarget = WB.agent(id);
      if (!dutyTarget) { D.toast('未找到对应的智能体'); return; }
      if (!window.DSH_V4 || !window.DSH_V4.bots || typeof window.DSH_V4.bots.setAgentAlwaysOn !== 'function') {
        D.toast('常驻值守运行时未就绪，请刷新页面后重试');
        return;
      }
      var currentDuty = getAgentDutyState(dutyTarget);
      var enableNext = !currentDuty.isAlwaysOn;
      var toggleRes = window.DSH_V4.bots.setAgentAlwaysOn(dutyTarget, enableNext);
      if (!toggleRes || !toggleRes.ok) {
        D.toast((toggleRes && toggleRes.message) || '切换常驻值守状态失败，请重试');
        return;
      }
      var dialogMarker = document.querySelector('.wb-dialog [data-wb-agent-dialog]');
      var reopenId = dialogMarker ? dialogMarker.getAttribute('data-wb-agent-dialog') : '';
      pendingV4Refresh = false;
      rerenderPage();
      if (reopenId) agentDialog(reopenId);
      if (D && typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
      if (enableNext) {
        D.toast('已为「' + dutyTarget.name + '」开启常驻值守，并加入左侧「常驻值守」分栏');
      } else {
        D.toast('已暂停「' + dutyTarget.name + '」常驻值守，规则与私有记忆已保留');
      }
      return;
    }
    if (action === 'configure-agent') {
      if (!id) return;
      var targetAgent = WB.agent(id) || WB.builtinAgents.find(function (item) { return item.id === id; });
      var agentName = targetAgent ? targetAgent.name : '这个智能体';
      var cfgPrompt = '@智能体构建师 帮我调整「' + agentName + '」的配置（挂载资料、工具权限、触发方式或人工确认边界）';
      window.location.href = 'index.html?summon=build-partner&from=agents&editAgent=' + encodeURIComponent(id) + '&prompt=' + encodeURIComponent(cfgPrompt);
      return;
    }
    if (action === 'use-agent') { var owned = WB.agent(id); if (owned) window.location.href = 'index.html?agent=' + encodeURIComponent(owned.id) + '&prompt=' + encodeURIComponent(owned.prompt || ''); return; }
    if (action === 'builtin-detail') { builtinDialog(id); return; }
    if (action === 'clear-owned-filter') { ownedSearch = ''; ownedStatus = ''; rerenderPage(); return; }
    if (action === 'clear-builtin-filter') { builtinSearch = ''; builtinCategory = ''; rerenderPage(); return; }
    if (action === 'clear-template-filter') { templateSearch = ''; templateScene = ''; rerenderPage(); return; }
    if (action === 'add-builtin') {
      if (WB.isBuiltinAdded(id)) { D.toast('已有智能体：该官方智能体已在我的智能体中'); return; }
      if (!WB.addBuiltinAgent(id)) { D.toast('添加失败，浏览器未能保存，请重试'); return; }
      var showingDetail = !!document.querySelector('.wb-dialog');
      rerenderPage();
      if (showingDetail) builtinDialog(id);
      D.toast('已添加到我的智能体，可在会话中直接运行');
      return;
    }
    if (action === 'use-builtin') {
      var builtin = WB.builtinAgents.find(function (item) { return item.id === id; });
      if (builtin) window.location.href = 'index.html?agent=' + encodeURIComponent(builtin.id) + '&prompt=' + encodeURIComponent(builtin.prompt || '');
      return;
    }
    if (action === 'template-detail') { templateDialog(id); return; }
    if (action === 'suggestion-detail') { UI.open('改进建议', '<div class="wb-suggestion-dialog"><span class="wb-suggestion-dialog-icon">' + I('light-outline', 24) + '</span><h3>为招聘初筛补充评分依据</h3><p>本周 2 次人工纠正都集中在“B 端项目经验”和“跨部门协作”上，建议将两项补充为评分依据。</p><div class="wb-suggestion-evidence"><span>来自任务：确认产品经理面试名单</span><span>涉及 2 次人工纠正</span></div></div>', actionButton('稍后处理', 'close-dialog') + actionButton('确认这条建议', 'accept-suggestion', 'recruit-score', true), false, { eyebrow: '智能体进化建议' }); return; }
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
      if (task.source === 'bot-ticket') {
        if (inflightBotTickets[id]) return;
        if (!window.DSH_V4 || !window.DSH_V4.bots || typeof window.DSH_V4.bots.decideTicket !== 'function') {
          showActionError('Bot 运行时未就绪，请刷新页面后重试');
          return;
        }
        inflightBotTickets[id] = true;
        Promise.resolve(window.DSH_V4.bots.decideTicket(id, 'approved', andonNote)).then(function (approveRes) {
          delete inflightBotTickets[id];
          if (approveRes && approveRes.error === 'storage_write_failed') {
            showActionError(approveRes.message || '存储空间不足，未能保存审批结果，请重试');
            return;
          }
          UI.close();
          rerenderPage();
          if (approveRes && approveRes.alreadyDecided) {
            D.toast('CAS 幂等拦截：工单 ' + id + ' 已处于「' + (approveRes.state === 'approved' ? '已批准执行' : '已驳回') + '」状态，未重复执行');
          } else if (approveRes && approveRes.ok) {
            D.toast('已 CAS 批准并执行 Bot 工单 ' + id + '，回执已同步投递至「' + (task.roomTitle || '值守协作间') + '」');
          } else {
            D.toast('工单 ' + id + ' 未找到或状态已变更');
          }
        }, function () {
          delete inflightBotTickets[id];
        });
        return;
      }
      if (!WB.commit(function (next) { next.decisions[id] = true; WB.log(next, '确认任务结果', task.title); })) { showActionError('未能保存确认结果，请重试；当前内容已保留'); return; }
      if (andonMode === 'evolve' && window.DSH_ORG_V2) {
        window.DSH_ORG_V2.addSediment('反馈沉淀（安灯绳纠偏）', task.title + (andonNote ? ' → 沉淀规则：「' + andonNote + '」' : ' → 已记入进化回路'), '待 Builder 更新 SOP');
      }
      UI.close();
      D.toast(andonMode === 'evolve' ? '已确认交付，并将该规则记入「反馈沉淀层」供能力包进化！' : '已按本次特例确认交付（未修改常规 SOP）');
      rerenderPage();
      return;
    }
    if (action === 'reject-bot-ticket') {
      if (inflightBotTickets[id]) return;
      var rejectTask = WB.findTask(id);
      if (!rejectTask || rejectTask.source !== 'bot-ticket') { showActionError('未找到该 Bot 工单，请关闭详情后刷新工作台'); return; }
      if (!window.DSH_V4 || !window.DSH_V4.bots || typeof window.DSH_V4.bots.decideTicket !== 'function') {
        showActionError('Bot 运行时未就绪，请刷新页面后重试');
        return;
      }
      var rejectNoteEl = document.getElementById('v3-andon-note');
      var rejectNote = rejectNoteEl ? rejectNoteEl.value.trim() : '';
      inflightBotTickets[id] = true;
      Promise.resolve(window.DSH_V4.bots.decideTicket(id, 'rejected', rejectNote)).then(function (rejectRes) {
        delete inflightBotTickets[id];
        if (rejectRes && rejectRes.error === 'storage_write_failed') {
          showActionError(rejectRes.message || '存储空间不足，未能保存驳回结果，请重试');
          return;
        }
        UI.close();
        rerenderPage();
        if (rejectRes && rejectRes.alreadyDecided) {
          D.toast('CAS 幂等拦截：工单 ' + id + ' 已处于「' + (rejectRes.state === 'approved' ? '已批准执行' : '已驳回') + '」状态，未重复执行');
        } else if (rejectRes && rejectRes.ok) {
          D.toast('已驳回 Bot 工单 ' + id + '，取消外发回执已同步投递至「' + (rejectTask.roomTitle || '值守协作间') + '」');
        } else {
          D.toast('工单 ' + id + ' 未找到或状态已变更');
        }
      }, function () {
        delete inflightBotTickets[id];
      });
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
    if (action === 'use-template') { var template = WB.templates.find(function (item) { return item.id === id; }); if (template) { window.location.href = 'index.html?summon=build-partner&prompt=' + encodeURIComponent(template.prompt || ''); } return; }
    if (action === 'workspace-select') { D.toast('当前为默认工作台'); return; }
  }
  document.addEventListener('click', function (event) { var control = event.target.closest('[data-wb-action]'); if (!control) return; var action = control.dataset.wbAction; if (action === 'source') { event.preventDefault(); UI.source(control.dataset.id); return; } if (action === 'close-dialog') { event.preventDefault(); UI.close(); return; } event.preventDefault(); handle(action, control); });
  document.addEventListener('submit', function (event) {
    var form = event.target, kind = form.dataset.wbForm;
    if (!kind) return;
    event.preventDefault();
    var data = new FormData(form);
    if (kind === 'assign-task') {
      if (!form.reportValidity()) return;
      var taskId = String(data.get('taskId') || 'meeting-owners'), task = WB.findTask(taskId);
      var owner = String(data.get('owner') || '').trim(), due = String(data.get('due') || '').trim();
      if (!task) { showActionError('未找到这项任务，请关闭详情后刷新工作台'); return; }
      if (!owner || !/^\d{4}-\d{2}-\d{2}$/.test(due)) { showActionError('请填写负责人和截止时间'); return; }
      if (!WB.commit(function (next) { next.assignments[taskId] = { owner: owner, due: due, note: String(data.get('note') || '') }; next.decisions[taskId] = true; WB.log(next, '补充会议行动项负责人', owner); })) { showActionError('未能保存负责人，请重试；填写的内容已保留'); return; }
      UI.close(); D.toast('负责人已保存到本地预览'); rerenderPage();
    }
  });
  window.DSH_PAGES = Object.assign(window.DSH_PAGES || {}, {
    agents: { title: '智能体', render: agentsPage }
  });
  window.DSH_SECONDARY = window.DSH_SECONDARY || {};
  window.DSH_SECONDARY.bind = function () { bindFilters(); };
  var pendingV4Refresh = false;
  window.addEventListener('v4-runtime-change', function () {
    if (document.querySelector('.wb-dialog')) {
      pendingV4Refresh = true;
      return;
    }
    pendingV4Refresh = false;
    rerenderPage();
  });
  window.addEventListener('wb-dialog-closed', function () {
    if (!pendingV4Refresh) return;
    pendingV4Refresh = false;
    if (!document.querySelector('.wb-dialog')) rerenderPage();
  });
  window.addEventListener('storage', function (ev) {
    if (!ev || !ev.key || ev.key.indexOf('dsh-replica.workbench') >= 0) {
      if (document.querySelector('.wb-dialog')) return;
      if (WB && typeof WB.reloadFromStorage === 'function') WB.reloadFromStorage();
      rerenderPage();
    }
  });
  window.DSH_WORKBENCH_PAGES = { overview: workbenchOverview, refresh: rerenderPage };
}());
