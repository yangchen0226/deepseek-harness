/* ==========================================================================
 * 智能体自我进化确认页 (rsi-report.js)
 * 面向企业普通员工的一屏极简毛玻璃布局：
 * 身份与版本 → 4 步自我进化闭环条 → 「以前 → ✦ 进化后」双对比卡 →
 * 「✦ 参考了 N 条工作记忆」依据区（可点击查看记忆与原件/试跑明细） →
 * 零阻力底部拍板栏（谁能用上 + 随时可撤回 + 确认进化 / 两步撤回）。
 * 完整保留跨标签版本保护、存储异常处理、键盘无障碍与移动端适配。
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH, WB = window.DSH_WORKBENCH, UI = window.DSH_WB_UI;
  if (!D || !WB || !UI) return;

  var E = D.esc, I = D.icon;
  var params = new URLSearchParams(window.location.search);
  var proposalId = String(params.get('id') || '').trim();
  var tabRaw = String(params.get('tab') || '').trim();
  var fromTab = ['report', 'overview', 'orgmap'].indexOf(tabRaw) >= 0 ? tabRaw : 'report';
  var scopeRaw = String(params.get('scope') || '').trim();
  var validScope = (WB.reportScopes && WB.reportScopes[scopeRaw] && scopeRaw !== 'mine') ? scopeRaw : '';

  var backUrl = 'workbench.html?tab=' + encodeURIComponent(fromTab) +
    (validScope ? '&scope=' + encodeURIComponent(validScope) : '');
  var backLabel = '返回进化日报';

  var uiState = {
    target: null,
    applying: false,
    storageBlocked: false,
    confirmRollbackToken: null,
    showChecks: false,
    externalNotice: '',
    error: ''
  };

  function appliedRevisionKey(item) {
    if (!item || item.status !== 'applied') return '';
    var latest = Array.isArray(item.history) && item.history[0] ? item.history[0] : null;
    return [
      item.appliedAt || '',
      item.target || '',
      Array.isArray(item.history) ? item.history.length : 0,
      latest ? (latest.action + '@' + latest.time + '@' + (latest.target || '')) : ''
    ].join('|');
  }

  function currentProposal() {
    if (!proposalId) return null;
    if (typeof WB.evolutionById === 'function') return WB.evolutionById(proposalId);
    var list = WB.evolutionsFor ? WB.evolutionsFor('mine') : [];
    return list.find(function (item) { return item.id === proposalId; }) || null;
  }

  function actor(id) {
    return WB.agent(id) || { name: '智能体', scope: '', icon: 'agent-preset-outline', version: 'v1.0' };
  }

  function activeTarget(item) {
    if (!item) return 'personal';
    if (item.status === 'applied') return item.target === 'enterprise' ? 'enterprise' : 'personal';
    if (uiState.target === 'enterprise' || uiState.target === 'personal') return uiState.target;
    if (item.target === 'enterprise' || item.target === 'personal') return item.target;
    return item.defaultTarget === 'enterprise' ? 'enterprise' : 'personal';
  }

  function targetLabel(target) {
    return target === 'enterprise' ? '团队一起用' : '只给我用';
  }

  function formatHistoryTime(iso) {
    if (!iso) return '';
    try {
      var d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
      return String(iso).slice(0, 10) + ' ' + d.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return String(iso).slice(0, 16);
    }
  }

  function evoStatusBadge(item) {
    if (item.status === 'applied') {
      return '<span class="rsi-evo-pill is-applied">' + I('check-outline', 13) + '<span>已进化 · ' + E(item.toVersion) + '</span></span>';
    }
    if (item.status === 'rolled-back') {
      return '<span class="rsi-evo-pill is-rolled">' + I('refresh-outline', 13) + '<span>已撤回 · ' + E(item.fromVersion) + '</span></span>';
    }
    return '<span class="rsi-evo-pill is-pending">' + I('sparkle', 13) + '<span>自我进化 · ' + E(item.fromVersion + ' → ' + item.toVersion) + '</span></span>';
  }

  function renderEmptyState() {
    return '<section class="page-content wb-page rsi-page" data-rsi-page>' +
      '<div class="rsi-topbar">' +
        '<a class="rsi-back-link" href="' + E(backUrl) + '">' + I('chevron-left-outline', 14) + '<span>' + E(backLabel) + '</span></a>' +
      '</div>' +
      '<section class="rsi-bento-card rsi-empty-card" aria-label="未找到进化报告">' +
        '<span class="rsi-empty-icon" aria-hidden="true">' + I('info-outline', 24) + '</span>' +
        '<h1>未找到对应的进化报告</h1>' +
        '<p>该提案编号不存在或已失效，请返回重新选择。</p>' +
        '<a class="rsi-primary-link" href="' + E(backUrl) + '">' + I('chevron-left-outline', 14) + '<span>' + E(backLabel) + '</span></a>' +
      '</section>' +
    '</section>';
  }

  function renderLoopBar(item, validReplay, evidenceCount) {
    var applied = item.status === 'applied';
    var samples = item.validation ? Number(item.validation.samples) || 0 : 0;
    var passed = item.validation ? Number(item.validation.passed) || 0 : 0;
    var fbText = (item.trigger && item.trigger.feedbackLabel) || ((item.feedbackCount || 1) + ' 次修改');
    var replayText = validReplay ? (passed + '/' + samples + ' 通过') : '待完成自测';

    var step4 = applied
      ? '<span class="rsi-loop-active is-done">' + I('check-circle-outline', 14) + '<span>已生效</span></span>'
      : uiState.applying
        ? '<span class="rsi-loop-active"><span class="rsi-spinner is-tiny" aria-hidden="true"></span><span>正在生效…</span></span>'
        : '<span class="rsi-loop-active"><span class="rsi-pulse-dot" aria-hidden="true"></span><span>等你拍板</span></span>';

    return '<ol class="rsi-loop-bar" aria-label="自我进化步骤">' +
      '<li class="rsi-loop-step is-done">' +
        '<span class="rsi-loop-icon" aria-hidden="true">' + I('check-circle-outline', 15) + '</span>' +
        '<span class="rsi-loop-copy"><strong>发现问题</strong><small>' + E(fbText) + '</small></span>' +
      '</li>' +
      '<li class="rsi-loop-line" aria-hidden="true"></li>' +
      '<li class="rsi-loop-step is-done">' +
        '<span class="rsi-loop-icon" aria-hidden="true">' + I('check-circle-outline', 15) + '</span>' +
        '<span class="rsi-loop-copy"><strong>结合记忆</strong><small>' + E(evidenceCount + ' 条授权') + '</small></span>' +
      '</li>' +
      '<li class="rsi-loop-line" aria-hidden="true"></li>' +
      '<li class="rsi-loop-step ' + (validReplay ? 'is-done' : 'is-warn') + '">' +
        '<span class="rsi-loop-icon" aria-hidden="true">' + I(validReplay ? 'check-circle-outline' : 'info-outline', 15) + '</span>' +
        '<span class="rsi-loop-copy"><strong>自己试跑</strong><small>' + E(replayText) + '</small></span>' +
      '</li>' +
      '<li class="rsi-loop-line" aria-hidden="true"></li>' +
      '<li class="rsi-loop-step is-final">' + step4 + '</li>' +
    '</ol>';
  }

  function renderComparison(item) {
    var beforePoints = Array.isArray(item.beforePoints) && item.beforePoints.length
      ? item.beforePoints
      : ['处理同类事项时，偶尔遗漏人工复核要点'];
    var afterPoints = Array.isArray(item.afterPoints) && item.afterPoints.length
      ? item.afterPoints
      : (Array.isArray(item.changes) ? item.changes : []);

    return '<div class="rsi-compare-grid" aria-label="进化前后对比">' +
      '<div class="rsi-inner-card rsi-compare-card is-before">' +
        '<span class="rsi-compare-badge">以前</span>' +
        '<ul class="rsi-before-list">' +
          beforePoints.map(function (line) {
            return '<li><span class="rsi-bullet" aria-hidden="true">•</span><span>' + E(line) + '</span></li>';
          }).join('') +
        '</ul>' +
      '</div>' +
      '<span class="rsi-compare-arrow" aria-hidden="true">→</span>' +
      '<div class="rsi-inner-card rsi-compare-card is-after">' +
        '<span class="rsi-compare-badge is-evo">' + I('sparkle', 12) + '<span>进化后</span></span>' +
        '<ul class="rsi-after-list">' +
          afterPoints.map(function (line) {
            return '<li>' + I('check-outline', 14) + '<span>' + E(line) + '</span></li>';
          }).join('') +
        '</ul>' +
      '</div>' +
    '</div>';
  }

  function renderMemoryCard(item, validReplay) {
    var evidenceList = Array.isArray(item.evidence) ? item.evidence : [];
    var authLabel = (evidenceList[0] && evidenceList[0].authorization) || (item.scopeLabel + ' · 已授权');
    var firstDocKey = '';
    for (var i = 0; i < evidenceList.length; i++) {
      if (evidenceList[i].source && WB.documents && WB.documents[evidenceList[i].source]) {
        firstDocKey = evidenceList[i].source;
        break;
      }
    }
    var docName = item.docName || (firstDocKey && WB.documents[firstDocKey] ? ('《' + WB.documents[firstDocKey].title + '》') : '部门授权制度');
    var replayLabel = validReplay && item.validation && item.validation.label
      ? item.validation.label
      : '历史样本试跑尚未通过';
    var checks = Array.isArray(item.checks) ? item.checks : [];

    return '<section class="rsi-inner-card rsi-memory-card" aria-label="参考的工作记忆">' +
      '<div class="rsi-memory-head">' +
        '<div class="rsi-memory-title">' +
          I('sparkle', 15) +
          '<strong>参考了 ' + E(String(evidenceList.length)) + ' 条工作记忆</strong>' +
          '<span class="rsi-auth-chip">' + E(authLabel) + '</span>' +
        '</div>' +
        '<button type="button" class="rsi-link-btn" data-rsi-action="open-memories">' +
          '<span>查看记忆与原件</span>' + I('right-up-outline', 12) +
        '</button>' +
      '</div>' +
      (evidenceList.length
        ? '<div class="rsi-memory-chips">' +
            evidenceList.map(function (entry, idx) {
              return '<button type="button" class="rsi-memory-chip" data-rsi-action="memory-detail" data-idx="' + idx + '">' +
                E(entry.title) +
              '</button>';
            }).join('') +
          '</div>'
        : '') +
      '<div class="rsi-proof-row">' +
        '<button type="button" class="rsi-proof-item is-toggle' + (validReplay ? '' : ' is-warn') + '" data-rsi-action="toggle-checks" aria-expanded="' + Boolean(uiState.showChecks) + '">' +
          I(validReplay ? 'check-circle-outline' : 'info-outline', 14) +
          '<span>' + E(replayLabel) + '</span>' +
        '</button>' +
        '<span class="rsi-proof-sep" aria-hidden="true"></span>' +
        (firstDocKey
          ? '<button type="button" class="rsi-proof-item is-doc" data-rsi-action="source-doc" data-source="' + E(firstDocKey) + '">' +
              I('deliver-doc', 14) + '<span>依据' + E(docName) + '</span>' +
            '</button>'
          : '<span class="rsi-proof-item">' + I('deliver-doc', 14) + '<span>依据' + E(docName) + '</span></span>') +
        '<span class="rsi-proof-sep" aria-hidden="true"></span>' +
        '<span class="rsi-proof-item">' +
          I('shield-outline', 14) + '<span>仅用授权工作记忆，不看个人私聊</span>' +
        '</span>' +
      '</div>' +
      (uiState.showChecks && checks.length
        ? '<ul class="rsi-checks-drawer" aria-label="试跑校验明细">' +
            checks.map(function (c) {
              return '<li>' + I('check-outline', 13) + '<span>' + E(c) + '</span></li>';
            }).join('') +
          '</ul>'
        : '') +
    '</section>';
  }

  function renderActionBar(item, validReplay) {
    var applied = item.status === 'applied';
    var rolledBack = item.status === 'rolled-back';
    var target = activeTarget(item);
    var rollbackArmed = Boolean(applied && uiState.confirmRollbackToken && uiState.confirmRollbackToken === appliedRevisionKey(item));
    var history = Array.isArray(item.history) ? item.history.slice(0, 3) : [];

    var rightControls = '';
    if (uiState.applying) {
      rightControls = '<div class="rsi-progress-inline" role="status" aria-live="polite">' +
        '<span class="rsi-spinner" aria-hidden="true"></span>' +
        '<span>正在应用至' + E(targetLabel(target)) + '…</span>' +
      '</div>';
    } else if (applied) {
      rightControls = '<span class="rsi-applied-pill" role="status">' +
          I('check-circle-outline', 14) +
          '<span>已进化 · ' + E(item.toVersion) + '（' + E(targetLabel(target)) + '）</span>' +
        '</span>' +
        '<button type="button" class="rsi-rollback-btn" data-rsi-action="rollback-arm"' + (rollbackArmed ? ' aria-expanded="true"' : '') + '>' +
          I('refresh-outline', 13) + '<span>撤回至 ' + E(item.fromVersion) + '</span>' +
        '</button>';
    } else {
      rightControls = '<span class="rsi-safe-note">随时可撤回</span>' +
        '<button type="button" class="rsi-primary-btn" data-rsi-action="apply"' + (validReplay && !uiState.storageBlocked ? '' : ' disabled') + '>确认进化</button>';
    }

    var alerts = '';
    if (uiState.externalNotice) {
      alerts += '<div class="rsi-inline-alert is-notice" role="status">' + I('info-outline', 15) + '<span>' + E(uiState.externalNotice) + '</span></div>';
    }
    if (uiState.error) {
      alerts += '<div class="rsi-inline-alert is-error" role="alert" tabindex="-1">' + I('info-outline', 15) + '<span>' + E(uiState.error) + '</span></div>';
    } else if (!applied && !validReplay) {
      alerts += '<div class="rsi-inline-alert is-error" role="alert">' + I('info-outline', 15) + '<span>历史样本试跑尚未通过，完成自测前暂不可确认进化。</span></div>';
    } else if (rolledBack && !uiState.externalNotice) {
      alerts += '<div class="rsi-inline-alert" role="status">' + I('info-outline', 15) + '<span>已撤回至 ' + E(item.fromVersion) + '，随时可重新确认进化。</span></div>';
    }

    var rollbackBox = rollbackArmed
      ? '<div class="rsi-rollback-confirm" role="region" aria-label="确认撤回版本">' +
          '<p>确定撤回至 <strong>' + E(item.fromVersion) + '</strong>？本次进化方案仍会保留，随时可重新启用。</p>' +
          '<div class="rsi-rollback-actions">' +
            '<button type="button" class="rsi-ghost-btn" data-rsi-action="rollback-cancel">继续使用 ' + E(item.toVersion) + '</button>' +
            '<button type="button" class="rsi-danger-btn" data-rsi-action="rollback-confirm">确认撤回 ' + E(item.fromVersion) + '</button>' +
          '</div>' +
        '</div>'
      : '';

    var historyStrip = history.length
      ? '<div class="rsi-history-strip">' +
          '<span class="rsi-history-label">操作记录</span>' +
          '<div class="rsi-history-items">' +
            history.map(function (entry) {
              var isApply = entry.action === 'applied';
              var scopeText = entry.target === 'enterprise' ? '团队一起用' : '只给我用';
              return '<span class="rsi-history-chip">' +
                E((isApply ? '确认进化 ' : '撤回至 ') + (isApply ? entry.toVersion : entry.fromVersion) + ' · ' + scopeText + ' · ' + formatHistoryTime(entry.time)) +
              '</span>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    return '<footer class="rsi-action-footer" id="rsi-decision-card">' +
      '<div class="rsi-action-row">' +
        '<div class="rsi-scope-group">' +
          '<span class="rsi-scope-label" id="rsi-scope-label">谁能用上</span>' +
          '<div class="rsi-scope-switch" role="radiogroup" aria-labelledby="rsi-scope-label">' +
            '<button type="button" role="radio" class="rsi-scope-opt' + (target === 'personal' ? ' is-active' : '') + '" aria-checked="' + (target === 'personal') + '" data-rsi-action="select-target" data-target="personal"' + (applied || uiState.applying ? ' disabled' : '') + '>只给我用</button>' +
            '<button type="button" role="radio" class="rsi-scope-opt' + (target === 'enterprise' ? ' is-active' : '') + '" aria-checked="' + (target === 'enterprise') + '" data-rsi-action="select-target" data-target="enterprise"' + (applied || uiState.applying ? ' disabled' : '') + '>团队一起用</button>' +
          '</div>' +
        '</div>' +
        '<div class="rsi-cta-group">' + rightControls + '</div>' +
      '</div>' +
      alerts +
      rollbackBox +
      historyStrip +
    '</footer>';
  }

  function renderMobileBar(item, validReplay) {
    var applied = item.status === 'applied';
    var target = activeTarget(item);
    var metaText = applied
      ? ('已进化 · ' + item.toVersion + ' · ' + targetLabel(target))
      : (item.fromVersion + ' → ' + item.toVersion + ' · ' + targetLabel(target));
    var rightCta = applied
      ? '<a class="rsi-mobile-cta is-applied" href="' + E(backUrl) + '">' + I('check-outline', 13) + '<span>已进化 · 返回</span></a>'
      : uiState.applying
        ? '<button type="button" class="rsi-mobile-cta" disabled>正在生效…</button>'
        : '<button type="button" class="rsi-mobile-cta" data-rsi-action="apply"' + (validReplay && !uiState.storageBlocked ? '' : ' disabled') + '>确认进化</button>';

    return '<div class="rsi-mobile-bar" role="region" aria-label="底部操作栏">' +
      '<span class="rsi-mobile-meta">' + E(metaText) + '</span>' +
      rightCta +
    '</div>';
  }

  function render() {
    var item = currentProposal();
    if (!item) return renderEmptyState();
    var person = actor(item.agent);
    var validReplay = typeof WB.hasValidEvolutionValidation === 'function' ? WB.hasValidEvolutionValidation(item) : false;
    var subtitle = (item.trigger && item.trigger.subtitle) || item.description || '';
    var evidenceCount = Array.isArray(item.evidence) ? item.evidence.length : 0;

    return '<section class="page-content wb-page rsi-page" data-rsi-page>' +
      '<div class="rsi-topbar">' +
        '<a class="rsi-back-link" href="' + E(backUrl) + '">' + I('chevron-left-outline', 14) + '<span>' + E(backLabel) + '</span></a>' +
        '<span class="rsi-meta-chip">' + E(item.scopeLabel) + '</span>' +
      '</div>' +
      '<article class="rsi-bento-card rsi-stage-card" aria-label="智能体自我进化确认">' +
        '<header class="rsi-stage-head">' +
          '<div class="rsi-eyebrow">' +
            '<span class="rsi-agent-avatar" aria-hidden="true">' + I(person.icon || 'agent-preset-outline', 17) + '</span>' +
            '<span class="rsi-agent-name">' + E(person.name) + '</span>' +
            evoStatusBadge(item) +
          '</div>' +
          '<h1 class="rsi-hero-title">' + E(item.title) + '</h1>' +
          '<p class="rsi-hero-sub">' + E(subtitle) + '</p>' +
        '</header>' +
        renderLoopBar(item, validReplay, evidenceCount) +
        renderComparison(item) +
        renderMemoryCard(item, validReplay) +
        renderActionBar(item, validReplay) +
      '</article>' +
      renderMobileBar(item, validReplay) +
    '</section>';
  }

  function openMemoriesModal(item, focusIndex) {
    var evidenceList = Array.isArray(item.evidence) ? item.evidence : [];
    var firstDocKey = '';
    for (var i = 0; i < evidenceList.length; i++) {
      if (evidenceList[i].source && WB.documents && WB.documents[evidenceList[i].source]) {
        firstDocKey = evidenceList[i].source;
        break;
      }
    }
    var authLabel = (evidenceList[0] && evidenceList[0].authorization) || (item.scopeLabel + ' · 已授权');
    var listHtml = evidenceList.map(function (entry, idx) {
      var picked = typeof focusIndex === 'number' && focusIndex === idx;
      return '<article class="rsi-modal-mem' + (picked ? ' is-picked' : '') + '">' +
        '<strong>' + E(entry.title) + '</strong>' +
        '<p>' + E(entry.detail) + '</p>' +
      '</article>';
    }).join('');
    var footer = (firstDocKey
      ? '<button type="button" class="btn" data-rsi-action="source-doc" data-source="' + E(firstDocKey) + '">查看原件' + I('right-up-outline', 13) + '</button>'
      : '') + UI.button('关闭', 'close-dialog', '', true);
    UI.open('本次进化参考的工作记忆',
      '<div class="wb-source-meta">' + UI.tag(authLabel, 'blue') + '<span>仅使用已授权工作记忆，不读取个人私聊</span></div>' +
      '<div class="rsi-modal-mem-list">' + listHtml + '</div>',
      footer,
      true
    );
  }

  function rerender(focusSelector) {
    var node = document.querySelector('[data-rsi-page]');
    if (!node) return;
    var scrollParent = document.getElementById('main-content');
    var prevScroll = scrollParent ? scrollParent.scrollTop : 0;
    node.outerHTML = render();
    if (scrollParent) scrollParent.scrollTop = prevScroll;
    if (focusSelector) {
      var el = document.querySelector(focusSelector);
      if (el) el.focus({ preventScroll: true });
    }
  }

  function startApply() {
    var item = currentProposal();
    if (!item || uiState.applying || uiState.storageBlocked || item.status === 'applied') return;
    var validReplay = typeof WB.hasValidEvolutionValidation === 'function' ? WB.hasValidEvolutionValidation(item) : false;
    if (!validReplay) return;

    var chosenTarget = activeTarget(item);
    var person = actor(item.agent);
    uiState.applying = true;
    uiState.error = '';
    uiState.externalNotice = '';
    rerender();

    window.setTimeout(function () {
      if (typeof WB.syncFromStorage === 'function') WB.syncFromStorage();
      var latest = currentProposal();
      if (latest && latest.status === 'applied') {
        uiState.applying = false;
        uiState.storageBlocked = false;
        uiState.confirmRollbackToken = null;
        uiState.target = null;
        rerender();
        D.toast(person.name + ' 已在其他标签页完成进化');
        return;
      }
      var ok = WB.applyEvolution(item.id, { target: chosenTarget });
      uiState.applying = false;
      if (!ok) {
        uiState.storageBlocked = true;
        uiState.error = '浏览器存储空间不足，暂无法保存进化结果，请清理空间后刷新重试。';
        rerender('.rsi-inline-alert.is-error');
        return;
      }
      uiState.storageBlocked = false;
      uiState.confirmRollbackToken = null;
      uiState.target = chosenTarget;
      rerender('[data-rsi-action="rollback-arm"]');
      D.toast(person.name + ' 已进化至 ' + item.toVersion);
    }, 320);
  }

  document.addEventListener('click', function (event) {
    if (document.body.dataset.page !== 'rsi-report') return;
    var el = event.target.closest('[data-rsi-action]');
    if (!el) return;
    var action = el.dataset.rsiAction;
    var item = currentProposal();

    if (action === 'select-target') {
      if (!item || item.status === 'applied' || uiState.applying) return;
      var nextTarget = el.dataset.target === 'enterprise' ? 'enterprise' : 'personal';
      uiState.externalNotice = '';
      if (activeTarget(item) !== nextTarget) {
        uiState.target = nextTarget;
        rerender('[data-rsi-action="select-target"][data-target="' + nextTarget + '"]');
      }
      return;
    }

    if (action === 'open-memories') {
      if (item) openMemoriesModal(item);
      return;
    }

    if (action === 'memory-detail') {
      if (item) openMemoriesModal(item, Number(el.dataset.idx));
      return;
    }

    if (action === 'source-doc') {
      var sourceKey = el.dataset.source;
      if (sourceKey) UI.source(sourceKey);
      return;
    }

    if (action === 'toggle-checks') {
      uiState.showChecks = !uiState.showChecks;
      rerender('[data-rsi-action="toggle-checks"]');
      return;
    }

    if (action === 'apply') {
      startApply();
      return;
    }

    if (action === 'rollback-arm') {
      if (typeof WB.syncFromStorage === 'function') WB.syncFromStorage();
      item = currentProposal();
      if (!item || item.status !== 'applied') {
        uiState.confirmRollbackToken = null;
        rerender();
        return;
      }
      uiState.externalNotice = '';
      uiState.error = '';
      uiState.confirmRollbackToken = appliedRevisionKey(item);
      rerender('[data-rsi-action="rollback-confirm"]');
      return;
    }

    if (action === 'rollback-cancel') {
      uiState.confirmRollbackToken = null;
      rerender('[data-rsi-action="rollback-arm"]');
      return;
    }

    if (action === 'rollback-confirm') {
      var expectedToken = uiState.confirmRollbackToken;
      if (typeof WB.syncFromStorage === 'function') WB.syncFromStorage();
      item = currentProposal();
      if (!item || item.status !== 'applied' || !expectedToken || expectedToken !== appliedRevisionKey(item)) {
        uiState.confirmRollbackToken = null;
        uiState.target = null;
        uiState.externalNotice = '该进化记录已在其他标签页更新，原撤回确认已取消，请重新核对当前状态。';
        rerender(item && item.status === 'applied' ? '[data-rsi-action="rollback-arm"]' : '#rsi-decision-card [data-rsi-action="apply"]');
        D.toast('该进化记录已在其他标签页更新，原撤回确认已取消');
        return;
      }
      var ok = WB.rollbackEvolution(item.id);
      uiState.confirmRollbackToken = null;
      if (!ok) {
        uiState.error = '撤回未能保存，请检查浏览器存储空间后重试。';
        rerender();
        return;
      }
      uiState.target = null;
      uiState.error = '';
      uiState.externalNotice = '';
      rerender('#rsi-decision-card [data-rsi-action="apply"]');
      D.toast('已撤回至 ' + item.fromVersion);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (document.body.dataset.page !== 'rsi-report') return;
    var radio = event.target && event.target.closest ? event.target.closest('[role="radiogroup"] [data-rsi-action="select-target"]') : null;
    if (!radio || radio.disabled) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    var nextTarget = radio.dataset.target === 'personal' ? 'enterprise' : 'personal';
    uiState.target = nextTarget;
    rerender('[data-rsi-action="select-target"][data-target="' + nextTarget + '"]');
  });

  function syncExternalChange() {
    if (typeof WB.syncFromStorage === 'function') WB.syncFromStorage();
    uiState.storageBlocked = false;
    var item = currentProposal();
    var disarmed = Boolean(uiState.confirmRollbackToken && uiState.confirmRollbackToken !== appliedRevisionKey(item));
    if (disarmed) {
      uiState.confirmRollbackToken = null;
      uiState.externalNotice = '该进化记录已在其他标签页更新，原撤回确认已取消，请重新核对当前状态。';
    }
    if (item && item.status === 'applied') {
      uiState.target = null;
    }
    var focusSel = disarmed
      ? (item && item.status === 'applied' ? '[data-rsi-action="rollback-arm"]' : '#rsi-decision-card [data-rsi-action="apply"]')
      : null;
    rerender(focusSel);
    if (disarmed) {
      if (focusSel && document.activeElement === document.body) {
        var fallback = document.querySelector('.rsi-hero-title');
        if (fallback) { fallback.tabIndex = -1; fallback.focus({ preventScroll: true }); }
      }
      D.toast('该进化记录已在其他标签页更新，原撤回确认已取消');
    }
  }

  window.addEventListener('pageshow', function (event) {
    if (document.body.dataset.page !== 'rsi-report') return;
    if (event.persisted) syncExternalChange();
  });

  window.addEventListener('storage', function () {
    if (document.body.dataset.page !== 'rsi-report') return;
    syncExternalChange();
  });

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES['rsi-report'] = { title: '智能体自我进化', render: render };
}());
