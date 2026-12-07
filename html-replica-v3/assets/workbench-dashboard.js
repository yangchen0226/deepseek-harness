/* ==========================================================================
 * 待我确认 & 智能体进化日报 (workbench-dashboard.js)
 * 借鉴个人 AI 工作台（xuanqing）6 模块 28px Bento 骨架与组件形态，
 * 严格沿用 html-replica-v3 现有明暗配色与背景体系，承载「智能体进化日报」
 * 与「基于记忆的智能体进化」五步闭环，是「进化日报」的唯一权威页面。
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH, WB = window.DSH_WORKBENCH, UI = window.DSH_WB_UI;
  if (!D || !WB || !UI) return;
  var E = D.esc, I = D.icon, params = new URLSearchParams(window.location.search);
  var requestedTab = params.get('tab') || params.get('view');
  var tab = ['report', 'overview', 'orgmap'].indexOf(requestedTab) >= 0 ? requestedTab : 'report';
  var scope = WB.reportScopes[params.get('scope')] ? params.get('scope') : 'mine';
  var date = WB.reportFor(params.get('date'), scope).date;
  var checklistTab = 'review'; // 'review' | 'running' | 'done'
  var orgmapDeptFilter = 'all'; // 'all' | '人事' | '行政' | '商城'
  var pendingStorageRefresh = false;

  function selectedAgent(id) { return (WB.reportScopes[scope] || WB.reportScopes.mine).agents.indexOf(id) >= 0; }
  function actor(id) { return WB.agent(id) || { name: '智能体', scope: '', icon: 'agent-preset-outline', artwork: 'data', version: 'v1.0' }; }
  function button(label, action, id, primary, extra) { return UI.button(label, action, id, primary, extra); }

  function rsiReportUrl(id) {
    var qs = 'id=' + encodeURIComponent(id || '');
    if (tab !== 'report') qs += '&tab=' + encodeURIComponent(tab);
    if (scope !== 'mine') qs += '&scope=' + encodeURIComponent(scope);
    return 'rsi-report.html?' + qs;
  }

  function tasks(kind) {
    return WB.allTasks().filter(function (item) {
      if (!selectedAgent(item.agent)) return false;
      if (kind === 'review') return item.status === 'review';
      if (kind === 'complete') return item.status === 'complete';
      return item.status === 'running' || item.status === 'paused';
    });
  }

  function deliveries(selectedScope) {
    var activeScope = selectedScope || scope;
    var matches = function (item) { return (WB.reportScopes[activeScope] || WB.reportScopes.mine).agents.indexOf(item.agent) >= 0; };
    var archived = WB.allTasks().filter(function (item) { return item.status === 'complete' && matches(item); }).map(function (item) {
      var names = { 'recruit-review': '已确认面试名单', 'meeting-owners': '周会行动清单', 'policy-review': '已确认制度答复', 'mall-review': '已确认售后脱敏回复' };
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

  function refresh(focusSelector) {
    pendingStorageRefresh = false;
    if (window.DSH_WORKBENCH_PAGES && typeof window.DSH_WORKBENCH_PAGES.refresh === 'function') {
      window.DSH_WORKBENCH_PAGES.refresh();
    }
    if (typeof D.refreshPendingConfirmationCount === 'function') {
      D.refreshPendingConfirmationCount();
    }
    if (focusSelector) {
      var field = document.querySelector(focusSelector);
      if (field) field.focus({ preventScroll: true });
    }
  }

  function updateUrl() {
    if (document.body.dataset.page !== 'workbench') return;
    var url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    if (scope === 'mine') url.searchParams.delete('scope'); else url.searchParams.set('scope', scope);
    if (date === WB.reports[0].date) url.searchParams.delete('date'); else url.searchParams.set('date', date);
    window.history.replaceState(null, '', url);
  }

  function shortDateLabel(report, isLatest) {
    var m = String(report.date || '').match(/^\d{4}-(\d{2})-(\d{2})$/);
    var md = m ? (Number(m[1]) + '月' + Number(m[2]) + '日') : report.label;
    return isLatest ? ('今天 · ' + md) : (md + ' · ' + report.weekday);
  }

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

  function agentArtwork(person, size) {
    var iconName = (person && person.icon) || 'agent-preset-outline';
    var tone = agentTone(person && person.id);
    return '<span class="wbd-agent-avatar ' + tone + '" aria-hidden="true">' + I(iconName, size || 20) + '</span>';
  }

  // 把最后一个字符与 ↗ 绑在一起，杜绝行尾孤立箭头独自折到下一行
  function inlineArrowText(text, size) {
    var s = String(text || '');
    var arrow = I('right-up-outline', size || 12);
    if (!s) return arrow;
    var chars = Array.from(s);
    var last = chars.pop();
    return E(chars.join('')) + '<span class="wbd-nowrap-tail">' + E(last) + arrow + '</span>';
  }

  /* ---------- 顶栏：极简单行轻玻璃工作栏 ---------- */
  function viewTabsPill() {
    var pendingEvo = WB.evolutionsFor(scope).filter(function (item) { return item.status !== 'applied'; }).length;
    var pendingTasks = tasks('review').length;
    return '<nav class="wb-page-tabs is-pill" role="tablist" aria-label="工作台视图">' +
      [
        ['report', '进化日报', pendingEvo],
        ['overview', '工作总览', pendingTasks],
        ['orgmap', '团队省时', 0]
      ].map(function (item) {
        var badge = item[2] > 0 ? '<span class="wb-tab-badge">' + item[2] + '</span>' : '';
        return '<button type="button" role="tab" id="wbd-tab-' + item[0] + '" aria-controls="wbd-content" aria-selected="' + (tab === item[0]) + '" tabindex="' + (tab === item[0] ? '0' : '-1') + '" class="wb-page-tab' + (tab === item[0] ? ' active' : '') + '" data-wb-action="dashboard-tab" data-id="' + item[0] + '">' + item[1] + badge + '</button>';
      }).join('') +
    '</nav>';
  }

  function topHeader(report) {
    var reviewCount = tasks('review').length;
    var pendingEvoCount = WB.evolutionsFor(scope).filter(function (item) { return item.status !== 'applied'; }).length;
    var subtitleText = (reviewCount || pendingEvoCount)
      ? ('今日 ' + reviewCount + ' 项业务拍板与 ' + pendingEvoCount + ' 条智能体进化提案待你确认')
      : '今日待拍板事项与智能体进化提案均已处理完毕';
    var workspaceSelect = '<label class="wbd-workspace-control">' +
      '<span class="wbd-sr-only">选择工作区</span>' +
      '<select class="field wbd-workspace-select" aria-label="选择工作台" data-wbd-scope>' +
        Object.keys(WB.reportScopes).map(function (key) {
          return '<option value="' + key + '"' + (scope === key ? ' selected' : '') + '>' + E(WB.reportScopes[key].label) + '</option>';
        }).join('') +
      '</select>' +
    '</label>';
    return '<header class="wbd-head">' +
      '<div class="wbd-head-title">' +
        '<h1>待我确认</h1>' +
        '<p class="wbd-head-subtitle">' + E(subtitleText) + '</p>' +
      '</div>' +
      '<div class="wbd-head-actions">' +
        viewTabsPill() +
        workspaceSelect +
        '<button type="button" class="wbd-pill-cta" data-wb-action="create-agent">' +
          I('plus-outline', 14) + '<span>新建智能体</span>' +
        '</button>' +
      '</div>' +
    '</header>';
  }

  /* ---------- 通用弹窗行渲染（供「全部待确认 / 全部交付」弹窗复用） ---------- */
  function taskRow(item) {
    var person = actor(item.agent);
    var short = {
      'recruit-review': '初筛 36 份简历，推荐 3 人进初试',
      'meeting-owners': '6 项周会行动中有 2 项缺失负责人',
      'mall-review': '外箱挤压关怀券两段式脱敏草稿待核验',
      'policy-review': '附 2 处制度原文条款，需核对工龄'
    };
    return '<article class="wbd-task-row is-review" data-card-row="task">' +
      '<div class="wbd-task-head">' +
        '<span class="wbd-task-dot" aria-hidden="true"></span>' +
        '<h3>' + E(item.title) + '</h3>' +
        (item.time ? '<time class="wbd-task-time">' + E(item.time) + '</time>' : '') +
      '</div>' +
      '<p class="wbd-task-summary">' + E(short[item.id] || item.summary) + '</p>' +
      '<div class="wbd-task-foot">' +
        '<span class="wbd-agent-pill">' + I(person.icon, 13) + E(person.name) + '</span>' +
        '<button type="button" class="wbd-action-chip" data-wb-action="' + (item.id === 'meeting-owners' ? 'assign-task' : 'review-task') + '" data-id="' + E(item.id) + '">' + E(item.action) + I('right-up-outline', 12) + '</button>' +
      '</div>' +
    '</article>';
  }

  function deliveryRow(item) {
    var person = actor(item.agent);
    return '<button type="button" class="wbd-delivery-row" data-wb-action="delivery-detail" data-id="' + E(item.id) + '" aria-label="查看' + E(item.artifact || item.title) + '">' +
      UI.glyph(item.icon || 'deliver-doc', 16) +
      '<span class="wbd-delivery-body">' +
        '<span class="wbd-delivery-top">' +
          '<span class="wbd-delivery-title">' + E(item.artifact || item.title) + '</span>' +
          (item.count ? '<span class="wbd-count-pill">' + E(item.count) + '</span>' : '') +
        '</span>' +
        '<span class="wbd-delivery-meta">' + E(person.name + ' · ' + item.time) + '</span>' +
      '</span>' +
      '<span class="wbd-icon-go" aria-hidden="true">' + I('right-up-outline', 14) + '</span>' +
    '</button>';
  }

  /* ---------- L1：进化日报（对齐 xuanqing AI每日精选 杂志头条与专栏简讯语感） ---------- */
  function quickBreakdownList(report) {
    var rows = Array.isArray(report.breakdown) ? report.breakdown : [];
    if (!rows.length) {
      return '<div class="wbd-breakdown-empty"><p>当日暂无执行简讯</p></div>';
    }
    var editorialLine = function (row, person) {
      var raw = String(row.detail || '').replace(/(\d+)/g, ' $1 ').replace(/\s+/g, ' ').replace(/\s([，。、])/g, '$1').trim();
      var shortName = person.name === '商城售后助手' ? '商城售后' : person.name;
      if (raw) return shortName + ' · ' + raw;
      return person.name + ' · 完成 ' + row.tasks + ' 项任务，交付 ' + row.deliverables + ' 份成果';
    };
    return '<ol class="wbd-brief-quick" aria-label="执行简讯">' +
      rows.slice(0, 5).map(function (row, idx) {
        var person = actor(row.agent);
        var line = editorialLine(row, person);
        return '<li>' +
          '<button type="button" class="wbd-quick-item" data-wb-action="dashboard-full-report" title="' + E(line) + '">' +
            '<span class="wbd-quick-num" aria-hidden="true">' + (idx + 1) + '</span>' +
            '<span class="wbd-quick-title">' + E(line) + '</span>' +
            '<span class="wbd-quick-arrow" aria-hidden="true">' + I('right-up-outline', 12) + '</span>' +
          '</button>' +
        '</li>';
      }).join('') +
    '</ol>';
  }

  function dailyBannerCard(report, latest) {
    var idx = WB.reports.findIndex(function (r) { return r.date === report.date; });
    var hasOlder = idx >= 0 && idx < WB.reports.length - 1;
    var hasNewer = idx > 0;
    var dayWord = latest ? '今日' : '当日';
    var topicMap = { 'evidence-check': '简历溯源', 'meeting-clarify': '缺项追问', 'mall-desensitize': '售后脱敏' };
    var topics = (report.evolutions || []).map(function (ev) { return topicMap[ev.id] || String(ev.title || '').slice(0, 10); });
    var topicPhrase = topics.length
      ? topics.join('、')
      : '高频协作规则';
    var leadHeadline = report.suggestionCount
      ? (dayWord + ' ' + report.suggestionCount + ' 条进化')
      : (dayWord + ' ' + report.tasks + ' 项已完成');
    var summaryCopy = report.suggestionCount
      ? (report.deliverables + ' 份成果 · ' + topicPhrase)
      : (dayWord + ' ' + report.deliverables + ' 份成果已归档');
    return '<section class="wbd-bento-card wbd-news-banner" aria-label="智能体进化日报">' +
      '<header class="wbd-card-head wbd-news-head">' +
        '<div class="wbd-news-head-left">' +
          '<h2>进化日报</h2>' +
          '<div class="wbd-date-nav" role="group" aria-label="日报日期">' +
            '<button type="button" class="wbd-date-step" data-wb-action="report-date-prev" aria-label="前一天日报"' + (hasOlder ? '' : ' disabled') + '>' + I('chevron-left-outline', 13) + '</button>' +
            '<label class="wbd-date-select-wrap">' +
              '<span class="wbd-sr-only">选择历史日报</span>' +
              '<select class="wbd-date-select" aria-label="选择历史日报" data-wbd-date>' +
                WB.reports.map(function (item) {
                  var isItemLatest = item.date === WB.reports[0].date;
                  return '<option value="' + item.date + '"' + (report.date === item.date ? ' selected' : '') + '>' + E(shortDateLabel(item, isItemLatest)) + '</option>';
                }).join('') +
              '</select>' +
            '</label>' +
            '<button type="button" class="wbd-date-step" data-wb-action="report-date-next" aria-label="后一天日报"' + (hasNewer ? '' : ' disabled') + '>' + I('chevron-right-outline', 13) + '</button>' +
          '</div>' +
          '<span class="wbd-head-sep" aria-hidden="true"></span>' +
          (latest
            ? ''
            : '<button type="button" class="wbd-head-meta-link" data-wb-action="report-date-latest">回到最新</button>') +
          '<button type="button" class="wbd-head-meta-link" data-wb-action="dashboard-push-settings">推送设置</button>' +
        '</div>' +
        '<button type="button" class="wbd-head-action-link" data-wb-action="dashboard-full-report" aria-label="阅读完整日报">' +
          '<span>阅读全文</span>' + I('right-up-outline', 13) +
        '</button>' +
      '</header>' +
      '<div class="wbd-brief-layout">' +
        '<article class="wbd-brief-lead">' +
          '<div class="wbd-brief-copy">' +
            '<h3><button type="button" class="wbd-brief-title-btn" data-wb-action="dashboard-full-report">' + E(leadHeadline) + '</button></h3>' +
            '<p class="wbd-report-summary">' + E(summaryCopy) + '</p>' +
          '</div>' +
          '<div class="wbd-brief-media" aria-hidden="true">' +
            '<div class="wbd-brief-thumb">' +
              '<span class="wbd-brief-thumb-kicker">EVOLUTION · ' + E(report.date.slice(5)) + '</span>' +
              '<img class="wbd-report-art" src="assets/brand/execution-center/workbench-report-bear.png" alt="仔仔熊阅读运行报告" width="1024" height="768">' +
            '</div>' +
          '</div>' +
        '</article>' +
        quickBreakdownList(report) +
      '</div>' +
    '</section>';
  }

  /* ---------- L2：智能体自我进化（RSI）（3 张等高全宽横向霜化玻璃条卡，零残缺空洞） ---------- */
  function evolutionTileCard(item, report) {
    var person = actor(item.agent);
    var statusClass = 'is-' + E(item.status || 'pending');
    var headline = item.title || item.summary || '';
    var applied = item.status === 'applied';
    var versionText = applied ? (item.toVersion || person.version || '') : (item.fromVersion || person.version || '');
    var hasReport = report && typeof report === 'object';
    var recentDelivery = deliveries().find(function (d) { return d.agent === item.agent; });
    var breakdownRow = hasReport && Array.isArray(report.breakdown)
      ? report.breakdown.find(function (r) { return r.agent === item.agent; })
      : null;
    var lastText = recentDelivery
      ? (recentDelivery.artifact || recentDelivery.title)
      : ((breakdownRow && breakdownRow.detail) || '查看最新执行成果');
    var lastActionHtml = recentDelivery
      ? '<button type="button" class="wbd-rsi-last-link" data-wb-action="delivery-detail" data-id="' + E(recentDelivery.id) + '">' + inlineArrowText(lastText, 11) + '</button>'
      : '<button type="button" class="wbd-rsi-last-link" data-wb-action="dashboard-agent-summary" data-id="' + E(item.agent) + '">' + inlineArrowText(lastText, 11) + '</button>';
    var rightCta = applied
      ? '<button type="button" class="wbd-rsi-btn is-applied" data-wb-action="dashboard-evolution" data-id="' + E(item.id) + '"><span>已进化</span></button>'
      : '<button type="button" class="wbd-rsi-btn" data-wb-action="dashboard-confirm" data-id="' + E(item.id) + '"><span>确认进化</span><span class="wbd-rsi-arrow" aria-hidden="true">→</span></button>';
    return '<article class="wbd-assistant-card is-horizontal wbd-evolution-row ' + statusClass + '" data-card-row="evolution">' +
      agentArtwork(person, 20) +
      '<div class="wbd-rsi-main">' +
        '<div class="wbd-rsi-title-row">' +
          '<h3 class="wbd-assistant-name">' + E(person.name) + '</h3>' +
          (versionText ? '<span class="wbd-rsi-ver">' + E(versionText) + '</span>' : '') +
        '</div>' +
        '<button type="button" class="wbd-rsi-proposal wbd-outline" data-wb-action="dashboard-evolution" data-id="' + E(item.id) + '">' + E(headline) + '</button>' +
        '<div class="wbd-rsi-last-row"><span class="wbd-rsi-last-label">上次成果：</span>' + lastActionHtml + '</div>' +
      '</div>' +
      '<div class="wbd-rsi-cta-col">' + rightCta + '</div>' +
    '</article>';
  }

  function assistantCardEntries(report) {
    return (report.evolutions || []).map(function (item) { return evolutionTileCard(item, report); });
  }

  function assistantsGridCard(report, latest) {
    var allCards = assistantCardEntries(report);
    var visibleCards = allCards.slice(0, 3);
    var overflowCount = Math.max(0, allCards.length - 3);
    return '<section class="wbd-bento-card wbd-assistants-card" aria-label="智能体自我进化（RSI）">' +
      '<header class="wbd-card-head">' +
        '<div class="wbd-head-inline">' +
          '<h2>智能体自我进化（RSI）</h2>' +
          (allCards.length ? '<span class="wbd-head-pill">' + allCards.length + '</span>' : '') +
        '</div>' +
        '<div class="wbd-card-head-actions">' +
          (overflowCount > 0
            ? '<button type="button" class="wbd-more-pill" data-wb-action="dashboard-more-assistants" aria-label="查看更多 ' + overflowCount + ' 条进化提案">更多（' + overflowCount + '）</button>'
            : '') +
          '<button type="button" class="wbd-head-action-link" data-wb-action="dashboard-tab" data-id="overview" aria-label="查看今日工作总览">' +
            '<span>查看全部</span>' + I('right-up-outline', 13) +
          '</button>' +
        '</div>' +
      '</header>' +
      '<div class="wbd-evo-list wbd-assistants-grid wbd-rsi-stack">' +
        (visibleCards.length
          ? visibleCards.join('')
          : '<div class="wbd-quiet-state">' + I('check-circle-outline', 22) + '<div><strong>' + (latest ? '今日暂无待确认进化提案' : '当日暂无进化提案') + '</strong><p>人工纠偏反馈会结合已授权记忆，整理为可审核的进化建议</p></div></div>') +
      '</div>' +
    '</section>';
  }

  /* ---------- L3：近期交付（对齐 xuanqing 项目进展 3列极简卡；历史日报自动按当日归档过滤） ---------- */
  function deliveriesTilesCard(recent, report, latest) {
    var scopedList = latest
      ? recent
      : recent.filter(function (item) { return item.day === report.date; });
    var tiles = scopedList.slice(0, 3);
    var headingText = latest ? '近期交付' : '当日交付';
    return '<section class="wbd-bento-card wbd-projects-card" aria-label="' + headingText + '">' +
      '<header class="wbd-card-head">' +
        '<div class="wbd-head-inline">' +
          '<h2>' + headingText + '</h2>' +
        '</div>' +
        '<button type="button" class="wbd-card-icon-btn" data-wb-action="' + (latest ? 'all-deliveries' : 'dashboard-full-report') + '" aria-label="' + (latest ? '查看全部交付' : '查看当日完整日报') + '" title="' + (latest ? '查看全部交付' : '查看当日明细') + '">' +
          I(latest ? 'plus-outline' : 'right-up-outline', 15) +
        '</button>' +
      '</header>' +
      (tiles.length
        ? '<div class="wbd-projects-grid">' +
            tiles.map(function (item) {
              var person = actor(item.agent);
              return '<article class="wbd-project-tile" data-card-row="delivery">' +
                '<div class="wbd-project-head">' +
                  '<span class="wbd-agent-avatar is-compact" aria-hidden="true">' + I(item.icon || 'deliver-doc', 16) + '</span>' +
                  '<h3 class="wbd-project-title">' + E(item.artifact || item.title) + '</h3>' +
                  '<button type="button" class="wbd-tile-open wbd-outline" data-wb-action="delivery-detail" data-id="' + E(item.id) + '" aria-label="查看 ' + E(item.artifact || item.title) + '">' +
                    I('right-up-outline', 14) +
                  '</button>' +
                '</div>' +
                '<div class="wbd-assistant-status">' +
                  '<span class="wbd-state is-delivered">已交付</span>' +
                '</div>' +
                '<div class="wbd-project-field">' +
                  '<div class="wbd-field-head">' +
                    '<span class="wbd-field-label">最新成果</span>' +
                    '<span class="wbd-field-meta">' + E(item.count || '1 份') + '</span>' +
                  '</div>' +
                  '<p class="wbd-project-summary">' + E(item.summary || item.title) + '</p>' +
                '</div>' +
                '<div class="wbd-assistant-divider" aria-hidden="true"></div>' +
                '<div class="wbd-project-field is-bottom">' +
                  '<div class="wbd-field-head">' +
                    '<span class="wbd-field-label">归属助手</span>' +
                  '</div>' +
                  '<button type="button" class="wbd-field-link" data-wb-action="delivery-detail" data-id="' + E(item.id) + '">' + E(person.name) + I('right-up-outline', 12) + '</button>' +
                '</div>' +
              '</article>';
            }).join('') +
          '</div>'
        : '<div class="wbd-quiet-state">' + I('check-circle-outline', 20) + '<div><strong>' + E(report.label) + ' 的 ' + report.deliverables + ' 份交付已汇总归档</strong><p>点击右上角可查看当日分智能体完整交付明细</p></div></div>') +
    '</section>';
  }

  /* ---------- R1：你的小熊 陪着你（对齐 xuanqing 你的 Data 陪着你；历史日报切换为当日归档口径） ---------- */
  function companionCard(report, latest, review, pendingEvo) {
    var firstTask = review[0];
    var bannerText = !latest
      ? ('正在查看 ' + report.label + ' 归档，当日完成 ' + report.tasks + ' 项任务、交付 ' + report.deliverables + ' 份。')
      : review.length
        ? ('今天还有 ' + review.length + ' 件事等你拍板' + (pendingEvo ? '，' + pendingEvo + ' 份提案已备好。' : '。'))
        : (pendingEvo ? ('待办已清空，还有 ' + pendingEvo + ' 份进化提案等你点头。') : ('今天的事情都已确认完毕，' + report.pushedAt + ' 日报已归档。'));
    var quickAction = !latest
      ? '<button type="button" class="wbd-pet-action" data-wb-action="report-date-latest">回到今天 →</button>'
      : firstTask
        ? '<button type="button" class="wbd-pet-action" data-wb-action="' + (firstTask.id === 'meeting-owners' ? 'assign-task' : 'review-task') + '" data-id="' + E(firstTask.id) + '">去处理 →</button>'
        : '<button type="button" class="wbd-pet-action" data-wb-action="dashboard-full-report">看日报 →</button>';
    return '<section class="wbd-bento-card wbd-pet-card" aria-label="你的小熊助手">' +
      '<div class="wbd-pet-avatar" aria-hidden="true">' +
        '<img src="assets/brand/ip/ip-assistant.png" alt="" width="64" height="64">' +
      '</div>' +
      '<div class="wbd-pet-main">' +
        '<div class="wbd-pet-top">' +
          '<div class="wbd-pet-identity">' +
            '<strong>你的小熊</strong>' +
            '<span>陪着你</span>' +
          '</div>' +
          '<div class="wbd-pet-btns">' +
            '<a class="wbd-mini-pill" href="chat.html">聊聊</a>' +
            '<button type="button" class="wbd-mini-pill is-dark" data-wb-action="dashboard-push-settings">推送 ' + E(WB.pushSettings().time) + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="wbd-pet-bubble">' +
          '<span class="wbd-pet-bubble-text">' + E(bannerText) + '</span>' +
          quickAction +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ---------- R2：双数据微图卡（克制 22px 指标数字 + 极简标签） ---------- */
  function sparklineSvg(report) {
    var base = [2, 1, 2, 1, 3, 2, 4, 5, 8, 12, 18, 22, 19, 15, 21, 16, 11, 9, 7, 5, 4, 3, 2, 2];
    var scale = Math.max(0.45, Math.min(1.2, (Number(report.tasks) || 24) / 46));
    var lines = base.map(function (v, idx) {
      var h = Math.max(3, Math.round(v * scale * 1.65));
      var x = 6 + idx * 10;
      var y1 = 42 - h;
      var active = idx >= 7 && idx <= 17;
      return '<line x1="' + x + '" x2="' + x + '" y1="' + y1 + '" y2="42" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" class="' + (active ? 'is-peak' : 'is-quiet') + '"></line>';
    }).join('');
    return '<svg class="wbd-spark-svg" viewBox="0 0 246 44" preserveAspectRatio="none" role="img" aria-label="' + E(report.label) + '各时段执行任务分布">' + lines + '</svg>';
  }

  function metricsPairCards(report, latest, doneCount, totalReviewPool) {
    var ORG = window.DSH_ORG_V2;
    var coveragePct = 74;
    var savedHours = 202;
    if (ORG) {
      var packs = ORG.getAllPacks().filter(function (p) { return !p.isPersonal; });
      var packState = ORG.getPackState();
      var litSlots = packState.litSlots || {};
      var unlit = ORG.UNLIT_ROSTER_SLOTS || [];
      var litCount = packs.length + unlit.filter(function (slot) { return Boolean(litSlots[slot.id]); }).length;
      var totalSlots = packs.length + unlit.length;
      coveragePct = totalSlots ? Math.round((litCount / totalSlots) * 100) : 74;
      savedHours = Math.round(packs.reduce(function (s, p) { return s + (p.savedHoursWeek || 0) * 4; }, 0)) +
        unlit.reduce(function (s, slot) { return s + (litSlots[slot.id] ? slot.estHoursMonth : 0); }, 0);
    }
    var dayWord = latest ? '今日' : '当日';
    var dots = '<span class="wbd-card-dots" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="2" cy="8" r="1.2"></circle><circle cx="8" cy="8" r="1.2"></circle><circle cx="14" cy="8" r="1.2"></circle></svg></span>';
    return '<div class="wbd-metrics-pair">' +
      '<button type="button" class="wbd-bento-card wbd-metric-card is-spark" data-wb-action="dashboard-full-report" aria-label="' + dayWord + '完成 ' + report.tasks + ' 项任务，点击查看明细">' +
        '<span class="wbd-metric-head"><span>' + dayWord + '完成</span>' + dots + '</span>' +
        '<span class="wbd-metric-val-row"><strong>' + report.tasks + ' 项</strong></span>' +
        '<span class="wbd-spark-wrap">' +
          sparklineSvg(report) +
          '<span class="wbd-spark-axis" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></span>' +
        '</span>' +
      '</button>' +
      '<button type="button" class="wbd-bento-card wbd-metric-card is-donut" data-wb-action="dashboard-tab" data-id="orgmap" aria-label="省时覆盖 ' + coveragePct + '%，本月已省 ' + savedHours + ' 小时">' +
        '<span class="wbd-metric-head"><span>省时覆盖</span>' + dots + '</span>' +
        '<span class="wbd-donut-body">' +
          '<span class="wbd-donut-copy">' +
            '<strong>' + coveragePct + '%</strong>' +
            '<small>本月已省</small>' +
            '<small>' + savedHours + ' 小时</small>' +
          '</span>' +
          '<span class="wbd-ring-wrap" aria-hidden="true">' +
            '<svg viewBox="0 0 40 40" focusable="false">' +
              '<circle cx="20" cy="20" r="15.5" class="wbd-ring-track"></circle>' +
              '<circle cx="20" cy="20" r="15.5" pathLength="100" stroke-dasharray="' + coveragePct + ' 100" transform="rotate(-90 20 20)" class="wbd-ring-value"></circle>' +
            '</svg>' +
            '<span class="wbd-ring-icon">' + I('sparkle', 14) + '</span>' +
          '</span>' +
        '</span>' +
      '</button>' +
    '</div>';
  }

  /* ---------- R3：待你确认清单（对齐 xuanqing 今日计划 14px/22px 轻盈 1–2 行排布） ---------- */
  function planItemRow(item, kind) {
    var person = actor(item.agent);
    var short = {
      'recruit-review': '初筛 36 份简历，推荐 3 人进初试',
      'meeting-owners': '6 项周会行动里有 2 项还没定负责人',
      'mall-review': '20 元关怀券脱敏草稿已拟好，待核验发出',
      'policy-review': '附 2 处现行制度条款，核对工龄后可答复'
    };
    var softAction = {
      'recruit-review': '去审核',
      'meeting-owners': '去指派',
      'mall-review': '去核验',
      'policy-review': '去查看'
    };
    if (kind === 'done') {
      return '<div class="wbd-plan-row is-done">' +
        '<span class="wbd-plan-check is-checked" aria-hidden="true">' + I('check-outline', 11) + '</span>' +
        '<div class="wbd-plan-copy">' +
          '<p class="wbd-plan-text">' + E(item.title || item.artifact) + '</p>' +
        '</div>' +
      '</div>';
    }
    if (kind === 'running') {
      var steps = Array.isArray(item.steps) ? item.steps : [];
      var stepText = item.status === 'paused' ? '已暂停' : (steps.length ? '已完成 ' + (Number(item.step) || 0) + '/' + steps.length + ' 步' : '执行中');
      return '<div class="wbd-plan-row is-running" data-card-row="progress">' +
        '<button type="button" class="wbd-plan-check is-running" data-wb-action="progress-task" data-id="' + E(item.id) + '" aria-label="查看进度：' + E(item.title) + '"><span class="wbd-plan-dot"></span></button>' +
        '<div class="wbd-plan-copy">' +
          '<p class="wbd-plan-text">' + E(item.title) + '</p>' +
          '<p class="wbd-plan-sub">' + E(person.name + ' · ' + stepText) + '</p>' +
        '</div>' +
        '<button type="button" class="wbd-plan-right-link wbd-action-chip" data-wb-action="progress-task" data-id="' + E(item.id) + '"><span>看进度</span>' + I('right-up-outline', 12) + '</button>' +
      '</div>';
    }
    var actionName = item.id === 'meeting-owners' ? 'assign-task' : 'review-task';
    var inlineLabel = softAction[item.id] || item.action || '去确认';
    return '<div class="wbd-plan-row is-review" data-card-row="task">' +
      '<button type="button" class="wbd-plan-check" data-wb-action="' + actionName + '" data-id="' + E(item.id) + '" aria-label="处理待确认：' + E(item.title) + '"></button>' +
      '<div class="wbd-plan-copy">' +
        '<p class="wbd-plan-text">' + E(item.title) + '</p>' +
        '<p class="wbd-plan-sub">' + E(person.name + ' · ' + (short[item.id] || item.summary || (item.time || '刚刚'))) + '</p>' +
      '</div>' +
      '<button type="button" class="wbd-plan-right-link wbd-action-chip" data-wb-action="' + actionName + '" data-id="' + E(item.id) + '"><span>' + E(inlineLabel) + '</span>' + I('right-up-outline', 12) + '</button>' +
    '</div>';
  }

  function checklistCard(review, running, doneTasks, doneCount, totalReviewPool) {
    var reviewPct = totalReviewPool ? Math.round((doneCount / totalReviewPool) * 100) : 0;
    var activeContent = '';
    if (checklistTab === 'running') {
      activeContent = running.length
        ? '<div class="wbd-plan-group"><h3 class="wbd-plan-group-title">正在推进</h3>' +
            running.map(function (item) { return planItemRow(item, 'running'); }).join('') +
          '</div>'
        : '<div class="wbd-quiet-state"><p>当前没有进行中的任务</p></div>';
    } else if (checklistTab === 'done') {
      var doneItems = doneTasks.length ? doneTasks : deliveries().slice(0, 4);
      activeContent = '<div class="wbd-plan-group"><h3 class="wbd-plan-group-title">' + (doneTasks.length ? '已确认归档' : '近期已归档') + '</h3>' +
        doneItems.map(function (item) { return planItemRow(item, 'done'); }).join('') +
      '</div>';
    } else {
      var primary = review.slice(0, 2);
      var secondary = review.slice(2);
      var groups = [];
      if (doneTasks.length) {
        groups.push('<div class="wbd-plan-group"><h3 class="wbd-plan-group-title">已确认</h3>' +
          doneTasks.slice(0, 2).map(function (item) { return planItemRow(item, 'done'); }).join('') +
        '</div>');
      }
      if (primary.length) {
        groups.push('<div class="wbd-plan-group"><h3 class="wbd-plan-group-title">等你拍板</h3>' +
          primary.map(function (item) { return planItemRow(item, 'review'); }).join('') +
        '</div>');
      }
      if (secondary.length) {
        groups.push('<div class="wbd-plan-group"><h3 class="wbd-plan-group-title">顺手核对</h3>' +
          secondary.map(function (item) { return planItemRow(item, 'review'); }).join('') +
        '</div>');
      }
      if (running.length) {
        groups.push('<div class="wbd-plan-group"><h3 class="wbd-plan-group-title">正在推进</h3>' +
          running.slice(0, 1).map(function (item) { return planItemRow(item, 'running'); }).join('') +
        '</div>');
      }
      activeContent = groups.length
        ? groups.join('')
        : '<div class="wbd-quiet-state"><p>今天的事都确认完了，新结果会出现在这里</p></div>';
    }

    return '<section class="wbd-bento-card wbd-plan-card wbd-review-panel" aria-label="待你确认">' +
      '<header class="wbd-card-head wbd-plan-head">' +
        '<div class="wbd-head-inline">' +
          '<h2>待你确认</h2>' +
          '<button type="button" class="wbd-head-meta-link" data-wb-action="all-decisions">今天</button>' +
        '</div>' +
        '<div class="wbd-segmented" role="group" aria-label="清单视图">' +
          [
            ['review', '待审'],
            ['running', '推进'],
            ['done', '归档']
          ].map(function (seg) {
            return '<button type="button" class="wbd-seg-btn' + (checklistTab === seg[0] ? ' active' : '') + '" aria-pressed="' + (checklistTab === seg[0]) + '" data-wb-action="checklist-tab" data-id="' + seg[0] + '">' + seg[1] + '</button>';
          }).join('') +
        '</div>' +
      '</header>' +
      '<div class="wbd-review-progress">' +
        '<span>' + (doneCount > 0 ? ('已确认 ' + doneCount + ' / ' + totalReviewPool + ' 项') : (review.length + ' 项待确认')) + '</span>' +
        '<div class="wbd-progress-line" role="progressbar" aria-label="确认进度" aria-valuemin="0" aria-valuemax="' + totalReviewPool + '" aria-valuenow="' + doneCount + '"><span style="width:' + Math.max(reviewPct, doneCount > 0 ? 12 : 8) + '%"></span></div>' +
      '</div>' +
      '<div class="wbd-plan-body">' + activeContent + '</div>' +
    '</section>';
  }

  /* ---------- Tab 1：完整 2×2 行齐平轻玻璃 Bento 工作台 + 底部近期交付 ---------- */
  function reportPage() {
    var report = WB.reportFor(date, scope), latest = report.date === WB.reports[0].date;
    var review = tasks('review'), running = tasks('running'), doneTasks = tasks('complete'), recent = deliveries();
    var pendingEvo = report.evolutions.filter(function (item) { return item.status !== 'applied'; }).length;
    var doneCount = doneTasks.length;
    var totalReviewPool = review.length + doneCount;

    return '<div class="wbd-bento wbd-report-layout">' +
      '<div class="wbd-bento-row is-top">' +
        dailyBannerCard(report, latest) +
        '<div class="wbd-companion-stack">' +
          companionCard(report, latest, review, pendingEvo) +
          metricsPairCards(report, latest, doneCount, totalReviewPool) +
        '</div>' +
      '</div>' +
      '<div class="wbd-bento-row is-bottom">' +
        assistantsGridCard(report, latest) +
        checklistCard(review, running, doneTasks, doneCount, totalReviewPool) +
      '</div>' +
      deliveriesTilesCard(recent, report, latest) +
    '</div>';
  }

  /* ---------- Tab 3：团队省时总览（v4 双层轻玻璃 Bento + 多段柔光环形图） ---------- */
  function computeDeptPercentages(items, total) {
    if (!total) return items.map(function () { return 0; });
    var raw = items.map(function (it, idx) {
      var exact = (it.hours / total) * 100;
      var floor = Math.floor(exact);
      return { idx: idx, floor: floor, rem: exact - floor };
    });
    var sum = raw.reduce(function (s, r) { return s + r.floor; }, 0);
    var left = Math.max(0, 100 - sum);
    raw.slice().sort(function (a, b) { return b.rem - a.rem || a.idx - b.idx; }).slice(0, left).forEach(function (r) {
      raw[r.idx].floor += 1;
    });
    return raw.map(function (r) { return r.floor; });
  }

  function polarPoint(cx, cy, r, deg) {
    var rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function annularSectorPath(cx, cy, rOuter, rInner, startDeg, endDeg) {
    var sweep = endDeg - startDeg;
    var largeArc = sweep > 180 ? 1 : 0;
    var p1 = polarPoint(cx, cy, rOuter, startDeg);
    var p2 = polarPoint(cx, cy, rOuter, endDeg);
    var p3 = polarPoint(cx, cy, rInner, endDeg);
    var p4 = polarPoint(cx, cy, rInner, startDeg);
    return 'M ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2) +
      ' A ' + rOuter + ' ' + rOuter + ' 0 ' + largeArc + ' 1 ' + p2.x.toFixed(2) + ' ' + p2.y.toFixed(2) +
      ' L ' + p3.x.toFixed(2) + ' ' + p3.y.toFixed(2) +
      ' A ' + rInner + ' ' + rInner + ' 0 ' + largeArc + ' 0 ' + p4.x.toFixed(2) + ' ' + p4.y.toFixed(2) + ' Z';
  }

  function multiSegmentRingSvg(deptStats, totalHours, deptCount) {
    var cx = 98, cy = 98, rOuter = 90, rInner = 49, rLabel = 69.5;
    var active = deptStats.filter(function (d) { return d.hours > 0; });
    var defs =
      '<defs>' +
        '<linearGradient id="wbdOrgGradRoyal" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#2c5be0"></stop>' +
          '<stop offset="100%" stop-color="#1e40af"></stop>' +
        '</linearGradient>' +
        '<linearGradient id="wbdOrgGradSky" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#0270b8"></stop>' +
          '<stop offset="100%" stop-color="#035e9c"></stop>' +
        '</linearGradient>' +
        '<linearGradient id="wbdOrgGradTeal" x1="0" y1="1" x2="1" y2="0">' +
          '<stop offset="0%" stop-color="#077e62"></stop>' +
          '<stop offset="100%" stop-color="#066c5c"></stop>' +
        '</linearGradient>' +
        '<filter id="wbdOrgRingGlow" x="-14%" y="-14%" width="128%" height="128%">' +
          '<feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#1e40af" flood-opacity="0.16"></feDropShadow>' +
        '</filter>' +
      '</defs>';
    var gradMap = { royal: 'url(#wbdOrgGradRoyal)', sky: 'url(#wbdOrgGradSky)', teal: 'url(#wbdOrgGradTeal)' };
    var segsHtml = '';
    var labelsHtml = '';
    if (active.length === 1) {
      var only = active[0];
      segsHtml = '<circle cx="' + cx + '" cy="' + cy + '" r="' + rLabel + '" fill="none" stroke="' + gradMap[only.color] + '" stroke-width="' + (rOuter - rInner) + '"></circle>';
      labelsHtml = '<text x="' + cx + '" y="' + (cy - rLabel + 4.5) + '" text-anchor="middle" class="wbd-org-ring-pct">100%</text>';
    } else if (active.length > 1 && totalHours > 0) {
      var gap = 2.4;
      var cursor = 0;
      active.forEach(function (seg) {
        var span = (seg.hours / totalHours) * 360;
        var sDeg = cursor + gap / 2;
        var eDeg = cursor + span - gap / 2;
        if (eDeg > sDeg) {
          segsHtml += '<path d="' + annularSectorPath(cx, cy, rOuter, rInner, sDeg, eDeg) + '" fill="' + gradMap[seg.color] + '" class="wbd-org-ring-seg is-' + seg.color + '"></path>';
        }
        if (seg.pct >= 10) {
          var midDeg = cursor + span / 2;
          var lp = polarPoint(cx, cy, rLabel, midDeg);
          labelsHtml += '<text x="' + lp.x.toFixed(1) + '" y="' + (lp.y + 4.5).toFixed(1) + '" text-anchor="middle" class="wbd-org-ring-pct">' + seg.pct + '%</text>';
        }
        cursor += span;
      });
    }
    var ariaSummary = active.map(function (d) { return d.shortLabel + ' ' + d.pct + '%（' + d.hours + '小时）'; }).join('，');
    return '<div class="wbd-org-donut-box">' +
      '<svg class="wbd-org-donut-svg" viewBox="0 0 196 196" role="img" aria-label="各部门省时占比：' + E(ariaSummary) + '">' +
        defs +
        '<g filter="url(#wbdOrgRingGlow)">' + segsHtml + '</g>' +
        labelsHtml +
      '</svg>' +
      '<div class="wbd-org-donut-center" aria-hidden="true">' +
        '<span class="wbd-org-donut-spark">' + I('sparkle', 15) + '</span>' +
        '<strong>' + deptCount + ' 部门</strong>' +
      '</div>' +
    '</div>';
  }

  function openOrgPackDetail(itemId) {
    var ORG = window.DSH_ORG_V2;
    if (!ORG) return;
    var pack = ORG.getAllPacks().find(function (p) { return p.id === itemId; });
    if (pack) {
      var hm = Math.round((pack.savedHoursWeek || 0) * 4);
      var streak = (pack.trustStreak || 0) + '/' + (pack.trustTarget || 15);
      var wikis = (pack.grounding && pack.grounding.wikis) || [];
      var memories = (pack.grounding && pack.grounding.memories) || [];
      UI.open(pack.name,
        '<div class="wb-source-meta">' +
          UI.tag(pack.department || pack.pilot || '团队助手', 'blue') +
          '<span>负责人 ' + E(pack.owner || '管理员') + ' · ' + E(pack.version || 'v1.0') + ' · ' + E(pack.level || '运行中') + '</span>' +
        '</div>' +
        '<p class="wb-dialog-lead">' + E(pack.background || pack.summary || '') + '</p>' +
        '<div class="wbd-detail-grid">' +
          '<div class="wbd-fact"><span>月均省时</span><strong>' + hm + ' 小时</strong><small>周均 ' + E(pack.savedHoursWeek || 0) + ' 小时</small></div>' +
          '<div class="wbd-fact"><span>采纳准确率</span><strong>' + E(pack.accuracy || '95%') + '</strong><small>基于已确认交付统计</small></div>' +
          '<div class="wbd-fact"><span>连续直接通过</span><strong>' + E(streak) + '</strong><small>下一阶段：' + E(pack.nextLevel || '自动值守') + '</small></div>' +
        '</div>' +
        (pack.surfaces && pack.surfaces.schedule
          ? '<p class="wb-dialog-note">推送节律：' + E(pack.surfaces.imChannel ? (pack.surfaces.imChannel + ' · ' + pack.surfaces.schedule) : pack.surfaces.schedule) + '</p>'
          : '') +
        (wikis.length || memories.length
          ? '<h3 class="wb-dialog-subheading">依据来源与协作规矩</h3><ul class="wb-bullet-list">' +
              wikis.map(function (w) { return '<li>受控资料：《' + E(w.title) + '》（' + E(w.permLabel || '已授权') + '）</li>'; }).join('') +
              memories.map(function (m) { return '<li>协作规矩：' + E(m) + '</li>'; }).join('') +
            '</ul>'
          : ''),
        button('关闭', 'close-dialog') +
          '<a class="btn" href="agents.html?tab=agents">管理智能体</a>' +
          (pack.surfaces && pack.surfaces.boardUrl
            ? '<a class="btn wb-primary" href="' + E(pack.surfaces.boardUrl) + '">打开工作台账 →</a>'
            : ''),
        true
      );
      return;
    }
    var slot = (ORG.UNLIT_ROSTER_SLOTS || []).find(function (s) { return s.id === itemId; });
    if (!slot) return;
    UI.open(slot.name,
      '<div class="wb-source-meta">' +
        UI.tag(slot.pilot || '团队模板', 'blue') +
        '<span>已启用并纳入团队省时统计</span>' +
      '</div>' +
      '<p class="wb-dialog-lead">' + E(slot.summary || '') + '</p>' +
      '<div class="wbd-detail-grid">' +
        '<div class="wbd-fact"><span>预计月省</span><strong>' + E(slot.estHoursMonth) + ' 小时</strong><small>已计入部门省时总额</small></div>' +
        '<div class="wbd-fact"><span>所属部门</span><strong>' + E(slot.pilot) + '</strong><small>岗位预置模板</small></div>' +
        '<div class="wbd-fact"><span>运行状态</span><strong>运行中</strong><small>可前往智能体页调整规则</small></div>' +
      '</div>',
      button('关闭', 'close-dialog') + '<a class="btn wb-primary" href="agents.html?tab=agents">前往智能体页 →</a>'
    );
  }

  function renderTeamManagerOverview() {
    var ORG = window.DSH_ORG_V2;
    if (!ORG) return '';
    var packs = ORG.getAllPacks().filter(function (p) { return !p.isPersonal; });
    var packState = ORG.getPackState();
    var litSlots = packState.litSlots || {};
    var unlit = ORG.UNLIT_ROSTER_SLOTS || [];

    var enabledSlots = unlit.filter(function (slot) { return Boolean(litSlots[slot.id]); });
    var remainingSlots = unlit.filter(function (slot) { return !litSlots[slot.id]; });
    var litSlotCount = packs.length + enabledSlots.length;
    var baseHoursMonth = Math.round(packs.reduce(function (s, p) { return s + (p.savedHoursWeek || 0) * 4; }, 0));
    var extraHoursMonth = enabledSlots.reduce(function (s, slot) { return s + (slot.estHoursMonth || 0); }, 0);
    var remainingHours = remainingSlots.reduce(function (s, slot) { return s + (slot.estHoursMonth || 0); }, 0);
    var totalHoursMonth = baseHoursMonth + extraHoursMonth;
    var totalSlotCount = packs.length + unlit.length;
    var coveragePct = totalSlotCount ? Math.round((litSlotCount / totalSlotCount) * 100) : 0;
    var workDays = Math.round(totalHoursMonth / 8);

    // 固定 3 部门色彩与顺序对齐定稿图（宝蓝 人事招聘 / 天蓝 商城客服 / 碧青 行政协同）
    var departments = [
      { key: '人事', shortLabel: '人事招聘', color: 'royal', chip: '人事招聘' },
      { key: '商城', shortLabel: '商城客服', color: 'sky', chip: '商城客服' },
      { key: '行政', shortLabel: '行政协同', color: 'teal', chip: '行政协同' }
    ];
    var deptChipByKey = { '人事': '人事招聘', '商城': '商城客服', '行政': '行政协同' };
    var deptStats = departments.map(function (dept) {
      var deptPacks = packs.filter(function (p) { return p.pilot === dept.key; });
      var deptLit = enabledSlots.filter(function (s) { return s.pilot === dept.key; });
      var hours = Math.round(deptPacks.reduce(function (s, p) { return s + (p.savedHoursWeek || 0) * 4; }, 0)) +
        deptLit.reduce(function (s, slot) { return s + (slot.estHoursMonth || 0); }, 0);
      return { key: dept.key, shortLabel: dept.shortLabel, color: dept.color, hours: hours, pct: 0 };
    });
    var pcts = computeDeptPercentages(deptStats, totalHoursMonth);
    deptStats.forEach(function (d, idx) { d.pct = pcts[idx]; });

    var packMeta = {
      'pack-hr-recruit': { name: '招聘筛简历帮手', desc: '自动初筛简历并标出原文', tone: 'is-indigo', icon: 'users-outline', order: 1 },
      'pack-mall-service': { name: '商城售后答疑帮手', desc: '材质答疑与脱敏赔付草稿', tone: 'is-amber', icon: 'shield-outline', order: 2 },
      'pack-admin-meeting': { name: '会议纪要催办帮手', desc: '录音转纪要与到期前催办', tone: 'is-emerald', icon: 'checklist-outline', order: 3 },
      'pack-hr-onboard': { name: '新员工入职帮手', desc: '入职核对与首周带教日程', tone: 'is-sky', icon: 'user-outline', order: 4 }
    };
    var slotToneByDept = { '人事': 'is-indigo', '行政': 'is-emerald', '商城': 'is-amber' };
    var slotIconByDept = { '人事': 'calendar-outline', '行政': 'checklist-outline', '商城': 'shield-outline' };

    var runningItems = packs.map(function (p) {
      var m = packMeta[p.id] || {};
      return {
        id: p.id,
        pilot: p.pilot,
        name: m.name || p.name,
        desc: m.desc || p.background || p.summary || '',
        hoursMonth: Math.round((p.savedHoursWeek || 0) * 4),
        deptShort: deptChipByKey[p.pilot] || p.department || p.pilot,
        tone: m.tone || 'is-indigo',
        icon: m.icon || p.icon || 'agent-preset-outline',
        order: m.order || 50
      };
    }).sort(function (a, b) { return a.order - b.order; }).concat(enabledSlots.map(function (slot, idx) {
      return {
        id: slot.id,
        pilot: slot.pilot,
        name: slot.name,
        desc: slot.summary,
        hoursMonth: slot.estHoursMonth || 0,
        deptShort: deptChipByKey[slot.pilot] || slot.pilot,
        tone: slotToneByDept[slot.pilot] || 'is-sky',
        icon: slotIconByDept[slot.pilot] || 'check-outline',
        order: 100 + idx
      };
    }));

    var validFilter = ['all', '人事', '行政', '商城'].indexOf(orgmapDeptFilter) >= 0 ? orgmapDeptFilter : 'all';
    var filteredRunning = validFilter === 'all'
      ? runningItems
      : runningItems.filter(function (it) { return it.pilot === validFilter; });

    var capsulesHtml = [];
    for (var ci = 0; ci < totalSlotCount; ci++) {
      capsulesHtml.push('<span class="wbd-org-cap' + (ci < litSlotCount ? ' is-lit' : '') + '"></span>');
    }

    var filterTabs = [
      ['all', '全部'],
      ['人事', '人事'],
      ['行政', '行政'],
      ['商城', '商城']
    ];

    return '<div class="wbd-bento wbd-orgmap-layout">' +
      '<div class="wbd-bento-row is-org-top">' +
        '<section class="wbd-bento-card wbd-org-hero-card" aria-label="本月团队省时">' +
          '<header class="wbd-card-head"><div class="wbd-head-inline"><h2>本月团队省时</h2></div></header>' +
          '<div class="wbd-org-hero-body">' +
            '<div class="wbd-org-hero-stat">' +
              '<div class="wbd-org-hero-num-row">' +
                '<strong class="wbd-org-hero-num">' + totalHoursMonth + '</strong>' +
                '<span class="wbd-org-hero-unit">小时</span>' +
                '<span class="wbd-org-days-pill">约 ' + workDays + ' 人天</span>' +
              '</div>' +
              '<p class="wbd-org-hero-sub">' + litSlotCount + ' 个团队助手持续运行中</p>' +
            '</div>' +
            multiSegmentRingSvg(deptStats, totalHoursMonth, departments.length) +
            '<div class="wbd-org-legend" role="group" aria-label="各部门省时明细">' +
              deptStats.map(function (d) {
                var isActive = validFilter === d.key;
                return '<button type="button" class="wbd-org-legend-btn' + (isActive ? ' is-active' : '') + '" data-wb-action="orgmap-dept" data-dept-key="' + E(d.key) + '" data-id="' + E(isActive ? 'all' : d.key) + '" aria-pressed="' + isActive + '">' +
                  '<i class="wbd-org-dot is-' + d.color + '" aria-hidden="true"></i>' +
                  '<span class="wbd-org-leg-name">' + E(d.shortLabel) + '</span>' +
                  '<strong class="wbd-org-leg-val">' + d.hours + 'h</strong>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</section>' +
        '<div class="wbd-org-kpi-pair">' +
          '<section class="wbd-bento-card wbd-org-kpi-card" aria-label="运行中助手">' +
            '<span class="wbd-org-kpi-title">运行中助手</span>' +
            '<div class="wbd-org-kpi-num"><strong>' + litSlotCount + '</strong><small>/ ' + totalSlotCount + ' 个</small></div>' +
            '<div class="wbd-org-capsules" role="img" aria-label="已启用 ' + litSlotCount + ' / ' + totalSlotCount + ' 个团队助手">' + capsulesHtml.join('') + '</div>' +
            '<span class="wbd-org-kpi-foot">跨 ' + departments.length + ' 个部门</span>' +
          '</section>' +
          '<section class="wbd-bento-card wbd-org-kpi-card is-coverage" aria-label="省时覆盖">' +
            '<span class="wbd-org-kpi-title">省时覆盖</span>' +
            '<div class="wbd-org-cov-body">' +
              '<div class="wbd-org-cov-copy">' +
                '<strong>' + coveragePct + '%</strong>' +
                '<span>' + (remainingHours > 0 ? ('还可再省 ' + remainingHours + 'h') : '已全部启用') + '</span>' +
              '</div>' +
              '<span class="wbd-ring-wrap" aria-hidden="true">' +
                '<svg viewBox="0 0 40 40" focusable="false">' +
                  '<circle cx="20" cy="20" r="15.5" class="wbd-ring-track"></circle>' +
                  '<circle cx="20" cy="20" r="15.5" pathLength="100" stroke-dasharray="' + coveragePct + ' 100" transform="rotate(-90 20 20)" class="wbd-ring-value"></circle>' +
                '</svg>' +
                '<span class="wbd-ring-icon">' + I('sparkle', 14) + '</span>' +
              '</span>' +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>' +
      '<div class="wbd-bento-row is-org-bottom">' +
        '<section class="wbd-bento-card wbd-org-running-card" aria-label="运行中团队助手">' +
          '<header class="wbd-card-head">' +
            '<div class="wbd-head-inline"><h2>运行中团队助手</h2><span class="wbd-head-pill">' + runningItems.length + '</span></div>' +
            '<div class="wbd-seg" role="group" aria-label="按部门筛选团队助手">' +
              filterTabs.map(function (ft) {
                var active = validFilter === ft[0];
                return '<button type="button" class="wbd-seg-btn' + (active ? ' active' : '') + '" aria-pressed="' + active + '" data-wb-action="orgmap-dept" data-id="' + E(ft[0]) + '">' + E(ft[1]) + '</button>';
              }).join('') +
            '</div>' +
          '</header>' +
          '<div class="wbd-org-running-grid">' +
            (filteredRunning.length
              ? filteredRunning.map(function (it) {
                  return '<article class="wbd-org-pack-card" data-card-row="org-pack">' +
                    '<div class="wbd-org-pack-top">' +
                      '<div class="wbd-org-pack-id">' +
                        '<span class="wbd-agent-avatar is-sm ' + it.tone + '" aria-hidden="true">' + I(it.icon, 17) + '</span>' +
                        '<h3>' + E(it.name) + '</h3>' +
                      '</div>' +
                      '<span class="wbd-org-save-pill">月省 ' + it.hoursMonth + 'h</span>' +
                    '</div>' +
                    '<p class="wbd-org-pack-desc" title="' + E(it.desc) + '">' + E(it.desc) + '</p>' +
                    '<footer class="wbd-org-pack-foot">' +
                      '<span class="wbd-org-dept-chip">' + E(it.deptShort) + '</span>' +
                      '<button type="button" class="wbd-plan-right-link wbd-action-chip" data-wb-action="orgmap-pack-detail" data-id="' + E(it.id) + '">详情' + I('right-up-outline', 12) + '</button>' +
                    '</footer>' +
                  '</article>';
                }).join('')
              : '<div class="wbd-quiet-state">' + I('check-circle-outline', 22) + '<div><strong>该部门暂无运行中助手</strong><p>可从右侧模板一键启用</p></div></div>') +
          '</div>' +
        '</section>' +
        '<section class="wbd-bento-card wbd-org-unlock-card" aria-label="可一键启用">' +
          '<header class="wbd-card-head">' +
            '<div class="wbd-head-inline"><h2>可一键启用</h2></div>' +
            '<span class="wbd-org-potential-pill' + (remainingHours === 0 ? ' is-done' : '') + '">' + (remainingHours > 0 ? ('+' + remainingHours + 'h/月') : '已全部启用') + '</span>' +
          '</header>' +
          '<div class="wbd-org-slot-list">' +
            unlit.map(function (slot) {
              var isNowLit = Boolean(litSlots[slot.id]);
              return '<article class="wbd-org-slot-card ' + (isNowLit ? 'is-lit' : 'is-unlit') + '">' +
                '<span class="wbd-org-slot-icon' + (isNowLit ? ' is-lit' : '') + '" aria-hidden="true">' + I(isNowLit ? 'check-outline' : 'plus-outline', 17) + '</span>' +
                '<div class="wbd-org-slot-copy">' +
                  '<h3>' + E(slot.name) + '</h3>' +
                  '<p>' + (isNowLit ? '已纳入团队省时统计' : E(slot.pilot + ' · 预计省 ' + slot.estHoursMonth + 'h')) + '</p>' +
                '</div>' +
                (isNowLit
                  ? '<span class="wbd-org-enabled-pill">' + I('check-outline', 12) + '已启用</span>'
                  : '<button type="button" class="wbd-rsi-btn wbd-org-enable-btn" data-wb-action="light-roster-slot" data-id="' + E(slot.id) + '">启用</button>') +
              '</article>';
            }).join('') +
          '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  function render() {
    var report = WB.reportFor(date, scope);
    var bodyContent = tab === 'report'
      ? reportPage()
      : tab === 'orgmap'
        ? renderTeamManagerOverview()
        : (window.DSH_WORKBENCH_PAGES ? window.DSH_WORKBENCH_PAGES.overview(scope) : reportPage());
    var viewMod = tab === 'overview' ? ' wbd-overview' : tab === 'orgmap' ? ' wbd-orgmap' : '';
    return '<section class="page-content wb-page wb-workbench wb-dashboard" data-wb-page="workbench">' +
      topHeader(report) +
      '<div id="wbd-content" class="wbd-view' + viewMod + '" role="tabpanel" aria-labelledby="wbd-tab-' + tab + '">' +
        bodyContent +
      '</div>' +
      '<footer class="wbd-credit" aria-hidden="true"><span>—</span><span>mem-loop · AI 工作台</span><span>—</span></footer>' +
    '</section>';
  }

  function overviewSuggestions(selectedScope) {
    var items = WB.evolutionsFor(selectedScope), pending = items.filter(function (item) { return item.status !== 'applied'; }).length;
    var shortTitles = {
      'evidence-check': '推荐候选人附简历原话',
      'meeting-clarify': '缺负责人先追问发起人',
      'mall-desensitize': '外箱轻压发 20 元关怀券'
    };
    var shortNames = {
      'mall-agent': '商城售后'
    };
    return '<section class="wbd-bento-card wbd-ov-evo-card" aria-label="智能体进化提案">' +
      '<header class="wbd-card-head">' +
        '<div class="wbd-head-inline"><h2>智能体进化提案</h2>' + (pending ? '<span class="wbd-head-pill">' + pending + '</span>' : '') + '</div>' +
        '<button type="button" class="wbd-head-action-link" data-wb-action="dashboard-tab" data-id="report"><span>进化日报</span>' + I('right-up-outline', 13) + '</button>' +
      '</header>' +
      (items.length
        ? '<div class="wbd-ov-evo-list">' + items.slice(0, 3).map(function (item) {
            var person = actor(item.agent);
            var applied = item.status === 'applied';
            var fullHeadline = item.title || item.summary || '';
            var displayHeadline = shortTitles[item.id] || fullHeadline;
            var displayName = shortNames[item.agent] || person.name;
            return '<article class="wbd-ov-evo-item is-' + E(item.status || 'pending') + '" data-card-row="evolution">' +
              '<span class="wbd-agent-avatar is-sm ' + agentTone(item.agent) + '" aria-hidden="true">' + I(person.icon || 'agent-preset-outline', 17) + '</span>' +
              '<div class="wbd-ov-evo-copy">' +
                '<h3>' + E(displayName) + '</h3>' +
                '<button type="button" class="wbd-ov-evo-proposal wbd-outline" data-wb-action="dashboard-evolution" data-id="' + E(item.id) + '" title="' + E(fullHeadline) + '">' + E(displayHeadline) + '</button>' +
              '</div>' +
              (applied
                ? '<button type="button" class="wbd-rsi-btn is-applied wbd-ov-pill-cta" data-wb-action="dashboard-evolution" data-id="' + E(item.id) + '"><span>已进化</span></button>'
                : '<button type="button" class="wbd-rsi-btn wbd-ov-pill-cta" data-wb-action="dashboard-confirm" data-id="' + E(item.id) + '"><span>确认</span><span class="wbd-rsi-arrow" aria-hidden="true">→</span></button>') +
            '</article>';
          }).join('') + '</div>'
        : '<div class="wbd-quiet-state"><p>暂无进化建议，运行反馈会在这里汇总</p></div>') +
    '</section>';
  }

  /* ---------- 完整日报、进化报告、证据链、审批与回滚弹窗 ---------- */
  function fullReport() {
    var report = WB.reportFor(date, scope), sample = WB.deliveries.filter(function (item) { return selectedAgent(item.agent) && item.day === report.date; });
    UI.open(report.label + '智能体进化日报',
      '<div class="wb-source-meta">' + UI.tag(report.scopeLabel, 'blue') + '<span>' + E(report.date + ' · ' + report.weekday) + '</span></div>' +
      '<p class="wb-dialog-lead">' + E(report.summary) + '</p>' +
      '<div class="wbd-detail-grid">' +
        '<div class="wbd-fact"><span>完成任务</span><strong>' + report.tasks + '</strong><small>' + report.agentCount + ' 个智能体参与</small></div>' +
        '<div class="wbd-fact"><span>交付成果</span><strong>' + report.deliverables + '</strong><small>按成果归档时间统计</small></div>' +
        '<div class="wbd-fact"><span>人工反馈信号</span><strong>' + report.feedbackCount + '</strong><small>' + report.suggestionCount + ' 份进化提案</small></div>' +
      '</div>' +
      '<h3 class="wb-dialog-subheading">智能体运行明细（只增不改审计底座）</h3>' +
      '<div class="wbd-report-table" role="table" aria-label="智能体运行明细">' +
        '<div class="wbd-report-table-row" role="row"><span role="columnheader">智能体</span><span role="columnheader">执行回合</span><span role="columnheader">交付成果</span><span role="columnheader">纠偏信号</span></div>' +
        report.breakdown.map(function (row) {
          return '<div class="wbd-report-table-row" role="row"><span role="cell">' + E(actor(row.agent).name) + '</span><span role="cell">' + row.tasks + '</span><span role="cell">' + row.deliverables + '</span><span role="cell">' + row.feedback + '</span></div>';
        }).join('') +
      '</div>' +
      '<div class="wbd-evidence-list">' +
        report.breakdown.map(function (row) {
          return '<article><strong>' + E(actor(row.agent).name) + '</strong><p>' + E(row.detail) + '</p></article>';
        }).join('') +
      '</div>' +
      '<h3 class="wb-dialog-subheading">' + (sample.length === report.deliverables ? '当日交付' : '部分交付记录') + '</h3>' +
      '<div class="wb-related-list">' +
        (sample.length
          ? sample.map(function (item) {
              return '<button type="button" data-wb-action="delivery-detail" data-id="' + E(item.id) + '"><span>' + E(item.artifact + ' · ' + item.title) + '</span>' + I('right-up-outline', 13) + '</button>';
            }).join('')
          : '<p class="wb-muted">这一天的成果已汇总至运行明细</p>') +
      '</div>' +
      '<p class="wb-dialog-note">执行记录只保存度量、引用与纠偏信号，不复制私有会话转录内容</p>',
      button('关闭日报', 'close-dialog'),
      true
    );
  }

  function result(text, error) { return '<div class="wbd-result' + (error ? ' is-error' : '') + '" role="' + (error ? 'alert' : 'status') + '">' + I(error ? 'info-outline' : 'check-circle-outline', 17) + '<span>' + E(text) + '</span></div>'; }

  function pushDialog() {
    var settings = WB.pushSettings();
    UI.open('智能体进化日报推送设置',
      '<form id="wbd-push-form" class="wbd-settings-form" data-wbd-form="push">' +
        '<label class="wbd-check-row"><input type="checkbox" name="enabled"' + (settings.enabled ? ' checked' : '') + '><span>每天主动推送智能体进化日报</span></label>' +
        '<label class="wb-form-label">推送时间<input class="field" type="time" name="time" value="' + E(settings.time) + '" required' + (settings.enabled ? '' : ' disabled') + '></label>' +
        '<div class="wbd-detail-grid">' +
          '<div class="wbd-fact"><span>接收方式</span><small>' + E(settings.channelLabel) + '</small></div>' +
          '<div class="wbd-fact"><span>审批负责人</span><small>' + E(settings.recipientLabel) + '</small></div>' +
          '<div class="wbd-fact"><span>时区</span><small>北京时间</small></div>' +
        '</div>' +
        '<small>日报汇总当日执行记录、交付成果与记忆驱动的进化提案，进化操作须由负责人批准。</small>' +
      '</form>' +
      '<p class="wb-dialog-note">设置已保存在当前浏览器</p>',
      button('取消', 'close-dialog') + '<button type="submit" class="btn wb-primary" form="wbd-push-form">保存设置</button>'
    );
  }

  function allItems(kind) {
    var isDelivery = kind === 'all-deliveries', values = isDelivery ? deliveries() : tasks(kind === 'all-decisions' ? 'review' : 'running');
    var title = isDelivery ? '全部交付' : kind === 'all-decisions' ? '待我确认' : '正在推进';
    UI.open(title,
      '<div class="wb-source-meta">' + UI.tag(WB.reportScopes[scope].label, 'blue') + '<span>当前工作动态 · ' + values.length + ' 项</span></div>' +
      '<div class="wbd-all-list">' +
        (values.length
          ? values.map(function (item) {
              if (isDelivery) return deliveryRow(item);
              if (kind === 'all-decisions') return taskRow(item);
              var person = actor(item.agent);
              var steps = Array.isArray(item.steps) ? item.steps : [];
              var totalSteps = steps.length;
              var doneSteps = totalSteps ? Math.max(0, Math.min(Number(item.step) || 0, totalSteps)) : 0;
              var stepLabel = item.status === 'paused' ? '已暂停' : (totalSteps ? '已完成 ' + doneSteps + '/' + totalSteps + ' 步' : '执行中');
              var currentStep = (totalSteps && steps[doneSteps]) ? '当前步骤：' + steps[doneSteps] : (item.summary || '正在推进');
              return '<article class="wbd-task-row is-running" data-card-row="progress">' +
                '<div class="wbd-task-head">' +
                  '<span class="wbd-task-dot" aria-hidden="true"></span>' +
                  '<h3>' + E(item.title) + '</h3>' +
                  '<span class="wbd-count-pill">' + E(stepLabel) + '</span>' +
                '</div>' +
                '<p class="wbd-task-summary">' + E(currentStep) + '</p>' +
                '<div class="wbd-task-foot">' +
                  '<span class="wbd-agent-pill">' + I(person.icon, 13) + E(person.name) + '</span>' +
                  '<button type="button" class="wbd-action-chip" data-wb-action="progress-task" data-id="' + E(item.id) + '">查看进度' + I('right-up-outline', 12) + '</button>' +
                '</div>' +
              '</article>';
            }).join('')
          : UI.empty('没有待处理事项', '新的任务动态会在这里显示')) +
      '</div>' +
      (kind === 'all-decisions'
        ? '<form class="wbd-plan-form is-dialog" data-wbd-form="quick-task">' +
            '<input type="text" name="title" class="wbd-plan-input" placeholder="添加今天要确认的事..." aria-label="添加今天要确认的事" maxlength="60" required>' +
            '<button type="submit" class="wbd-plan-submit">添加</button>' +
          '</form>'
        : ''),
      button('返回工作台', 'close-dialog'),
      true
    );
  }

  function agentSummaryDialog(agentId) {
    var report = WB.reportFor(date, scope);
    var person = actor(agentId);
    var row = (Array.isArray(report.breakdown) ? report.breakdown : []).find(function (item) { return item.agent === agentId; });
    var agentDeliveries = deliveries().filter(function (d) { return d.agent === agentId; });
    var summaryLine = (row && row.detail) || (person.name + '已完成本周期协作记录归档');
    UI.open(person.name + ' · 当日执行成果',
      '<div class="wb-source-meta">' + UI.tag(report.scopeLabel, 'blue') + '<span>' + E(report.date + ' · ' + report.weekday) + '</span></div>' +
      '<p class="wb-dialog-lead">' + E(summaryLine) + '</p>' +
      (row
        ? '<div class="wbd-detail-grid">' +
            '<div class="wbd-fact"><span>执行回合</span><strong>' + row.tasks + '</strong><small>当日处理工单与协作任务</small></div>' +
            '<div class="wbd-fact"><span>产出成果</span><strong>' + row.deliverables + '</strong><small>已按规范整理草稿与记录</small></div>' +
            '<div class="wbd-fact"><span>人工纠偏</span><strong>' + row.feedback + '</strong><small>已沉淀为可审阅进化依据</small></div>' +
          '</div>'
        : '') +
      (agentDeliveries.length
        ? '<h3 class="wb-dialog-subheading">关联交付记录</h3><div class="wb-related-list">' +
            agentDeliveries.slice(0, 4).map(function (item) {
              return '<button type="button" data-wb-action="delivery-detail" data-id="' + E(item.id) + '"><span>' + E((item.artifact || item.title) + ' · ' + (item.time || '')) + '</span>' + I('right-up-outline', 13) + '</button>';
            }).join('') +
          '</div>'
        : '<p class="wb-dialog-note">该智能体当日成果已纳入进化日报运行明细，待核验单据请在「待你确认」清单中审阅发送</p>'),
      button('关闭', 'close-dialog') + '<button type="button" class="btn wb-primary" data-wb-action="dashboard-full-report">查看完整日报</button>',
      true
    );
  }

  function moreAssistantsDialog() {
    var report = WB.reportFor(date, scope);
    var overflowCards = assistantCardEntries(report).slice(3);
    UI.open('更多进化提案（RSI）',
      '<div class="wb-source-meta">' + UI.tag(report.scopeLabel, 'blue') + '<span>其余 ' + overflowCards.length + ' 条进化提案 · 首页固定展示前 3 条</span></div>' +
      (overflowCards.length
        ? '<div class="wbd-assistants-grid wbd-rsi-stack is-dialog">' + overflowCards.join('') + '</div>'
        : UI.empty('没有更多进化提案', '当前范围内的进化提案均已在首页展示')),
      button('关闭', 'close-dialog'),
      true
    );
  }

  function handle(action, el) {
    var id = el.dataset.id;
    var ORG = window.DSH_ORG_V2;
    if (action === 'dashboard-tab') {
      if (['overview', 'report', 'orgmap'].indexOf(id) >= 0) {
        if (document.body && document.body.dataset.page !== 'workbench') {
          var nextUrl = 'workbench.html?tab=' + encodeURIComponent(id) + (scope !== 'mine' ? '&scope=' + encodeURIComponent(scope) : '');
          window.location.href = nextUrl;
          return true;
        }
        if (tab !== id) {
          tab = id;
          updateUrl();
          refresh('[data-wb-action="dashboard-tab"][data-id="' + id + '"]');
        }
      }
      return true;
    }
    if (action === 'checklist-tab') {
      if (['review', 'running', 'done'].indexOf(id) >= 0 && checklistTab !== id) {
        checklistTab = id;
        refresh('[data-wb-action="checklist-tab"][data-id="' + id + '"]');
      }
      return true;
    }
    if (action === 'report-date-prev' || action === 'report-date-next' || action === 'report-date-latest') {
      var idx = WB.reports.findIndex(function (r) { return r.date === date; });
      var nextIdx = action === 'report-date-latest' ? 0 : action === 'report-date-prev' ? Math.min(WB.reports.length - 1, idx + 1) : Math.max(0, idx - 1);
      if (WB.reports[nextIdx] && WB.reports[nextIdx].date !== date) {
        date = WB.reports[nextIdx].date;
        updateUrl();
        refresh('[data-wbd-date]');
      }
      return true;
    }
    if (action === 'dashboard-full-report') { fullReport(); return true; }
    if (action === 'dashboard-agent-summary') { if (id) agentSummaryDialog(id); return true; }
    if (action === 'dashboard-more-assistants') { moreAssistantsDialog(); return true; }
    if (action === 'dashboard-evolution' || action === 'dashboard-confirm') {
      if (id) window.location.href = rsiReportUrl(id);
      return true;
    }
    if (action === 'dashboard-push-settings') { pushDialog(); return true; }
    if (['all-decisions', 'all-progress', 'all-deliveries'].indexOf(action) >= 0) { allItems(action); return true; }
    if (action === 'orgmap-dept') {
      var nextDept = ['all', '人事', '行政', '商城'].indexOf(id) >= 0 ? id : 'all';
      var legendKey = el && el.dataset ? el.dataset.deptKey : '';
      if (orgmapDeptFilter !== nextDept) {
        orgmapDeptFilter = nextDept;
        refresh(legendKey
          ? '.wbd-org-legend [data-dept-key="' + legendKey + '"]'
          : '.wbd-org-running-card [data-wb-action="orgmap-dept"][data-id="' + nextDept + '"]');
      }
      return true;
    }
    if (action === 'orgmap-pack-detail') {
      if (id) openOrgPackDetail(id);
      return true;
    }
    if (action === 'light-roster-slot' && ORG) {
      var currentState = ORG.getPackState();
      if (currentState && currentState.litSlots && currentState.litSlots[id]) return true;
      var lit = ORG.lightUpRosterSlot(id);
      refresh('.wbd-org-unlock-card .wbd-org-enable-btn');
      if (lit) D.toast('已启用「' + lit.name + '」');
      return true;
    }
    return false;
  }

  /* ---------- 点击与键盘事件代理 ---------- */
  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.target.closest('button, a, input, select, textarea, label, summary')) return;
    var selection = window.getSelection && window.getSelection();
    if (selection && String(selection).trim()) return;
    var row = event.target.closest('[data-card-row]');
    if (!row) return;
    var primaryBtn = row.querySelector('.wbd-outline, .wbd-action-chip, .wb-decision-cta');
    if (primaryBtn && !primaryBtn.disabled) {
      primaryBtn.focus({ preventScroll: true });
      primaryBtn.click();
    }
  });

  document.addEventListener('keydown', function (event) {
    var tabBtn = event.target && event.target.closest ? event.target.closest('[role="tablist"] [data-wb-action="dashboard-tab"]') : null;
    if (!tabBtn) return;
    var order = ['report', 'overview', 'orgmap'];
    var idx = order.indexOf(tabBtn.dataset.id);
    if (idx < 0) return;
    var nextIdx = -1;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % order.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + order.length) % order.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = order.length - 1;
    if (nextIdx < 0) return;
    event.preventDefault();
    var nextTab = order[nextIdx];
    if (tab !== nextTab) {
      tab = nextTab;
      updateUrl();
      refresh('[data-wb-action="dashboard-tab"][data-id="' + nextTab + '"]');
    } else {
      tabBtn.focus({ preventScroll: true });
    }
  });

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
    if (kind === 'quick-task') {
      var titleInput = form.elements.title;
      var text = String(titleInput ? titleInput.value : '').trim();
      if (!text) return;
      var scopeAgents = (WB.reportScopes[scope] || WB.reportScopes.mine).agents;
      var defaultAgent = scopeAgents[0] || 'recruiter';
      var ok = WB.addCustomTask({
        id: 'custom-review-' + Date.now(),
        title: text,
        summary: '由工作台快速录入，待核验处理',
        agent: defaultAgent,
        status: 'review',
        action: '去确认',
        time: '刚刚'
      });
      if (ok) {
        var inDialog = Boolean(form.closest('.wb-dialog'));
        checklistTab = 'review';
        refresh();
        if (inDialog) {
          allItems('all-decisions');
          var dialogInput = document.querySelector('.wb-dialog .wbd-plan-input');
          if (dialogInput) dialogInput.focus({ preventScroll: true });
        }
        D.toast('已添加到待我确认清单');
      }
      return;
    }
    if (kind === 'push') {
      var saved = WB.savePushSettings({ enabled: form.elements.enabled.checked, time: form.elements.time.value });
      if (!saved) {
        var error = form.querySelector('[role="alert"]');
        if (!error) form.insertAdjacentHTML('beforeend', result('设置未能保存，请检查时间后重试', true));
        return;
      }
      refresh();
      UI.close();
      D.toast('进化日报推送设置已保存');
    }
  });

  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      if (typeof WB.syncFromStorage === 'function') WB.syncFromStorage();
      refresh();
    }
  });

  window.addEventListener('storage', function () {
    if (typeof WB.syncFromStorage === 'function') WB.syncFromStorage();
    if (document.body && document.body.dataset.page === 'workbench') {
      if (document.querySelector('.wb-dialog')) {
        pendingStorageRefresh = true;
        return;
      }
      pendingStorageRefresh = false;
      refresh();
    }
  });

  window.addEventListener('wb-dialog-closed', function () {
    if (!pendingStorageRefresh) return;
    pendingStorageRefresh = false;
    if (typeof WB.syncFromStorage === 'function') WB.syncFromStorage();
    if (document.body && document.body.dataset.page === 'workbench' && !document.querySelector('.wb-dialog')) {
      refresh();
    }
  });

  window.DSH_DASHBOARD = {
    render: render,
    handle: handle,
    overviewSuggestions: overviewSuggestions,
    deliveries: deliveries,
    currentScope: function () { return scope; }
  };
  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES.workbench = { title: '待我确认与进化日报', render: render };
}());
