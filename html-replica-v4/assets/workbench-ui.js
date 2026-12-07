(function () {
  'use strict';
  var D = window.DSH, E = D.esc, I = D.icon;
  var returnTarget = null;
  function button(label, action, id, primary, extra) {
    return '<button type="button" class="btn' + (primary ? ' wb-primary' : '') + '" data-wb-action="' + action + '"' + (id ? ' data-id="' + E(id) + '"' : '') + (extra ? ' ' + extra : '') + '>' + E(label) + '</button>';
  }
  function link(label, action, id) { return '<button type="button" class="wb-link" data-wb-action="' + action + '"' + (id ? ' data-id="' + E(id) + '"' : '') + '>' + E(label) + I('right-up-outline', 13) + '</button>'; }
  function glyph(name, size) { return '<span class="wb-glyph">' + I(name, size || 19) + '</span>'; }
  function tag(text, kind) { return '<span class="wb-tag' + (kind ? ' wb-tag-' + kind : '') + '">' + E(text) + '</span>'; }
  function dot(status) { return '<span class="wb-dot wb-dot-' + status + '" aria-hidden="true"></span>'; }
  function stats(items) { return '<div class="wb-stats">' + items.map(function (item) { return '<div class="wb-stat"><span>' + (item[2] ? dot(item[2]) : '') + E(item[0]) + '</span><strong>' + E(item[1]) + '</strong></div>'; }).join('') + '</div>'; }
  function heading(title, subtitle, actions) { return '<header class="wb-heading"><div><h1>' + E(title) + '</h1><p>' + E(subtitle) + '</p></div><div class="wb-heading-actions">' + actions + '</div></header>'; }
  function section(title, action, count) { return '<header class="wb-section-heading"><h2>' + E(title) + (count != null ? '<span class="wb-count">' + count + '</span>' : '') + '</h2>' + (action || '') + '</header>'; }
  function close(focus) {
    var overlay = document.querySelector('.wb-dialog-backdrop');
    var hadOverlay = Boolean(overlay);
    if (overlay) overlay.remove();
    if (focus !== false && returnTarget) {
      var target = returnTarget.node.isConnected ? returnTarget.node : returnTarget.action && document.querySelector('[data-wb-action="' + returnTarget.action + '"]' + (returnTarget.id ? '[data-id="' + CSS.escape(returnTarget.id) + '"]' : ''));
      if (target && target.closest) {
        var closedDetails = target.closest('details:not([open])');
        if (closedDetails && target.tagName !== 'SUMMARY') {
          target = closedDetails.querySelector('summary') || document.querySelector('.wb-page h1');
        }
      }
      if (!target) target = document.querySelector('.wb-page h1');
      if (target) { if (target.tagName === 'H1') target.tabIndex = -1; target.focus({ preventScroll: true }); }
    }
    returnTarget = null;
    if (hadOverlay && focus !== false) {
      try { window.dispatchEvent(new Event('wb-dialog-closed')); } catch (ignoreEvt) {}
    }
  }
  function open(title, content, footer, wide, options) {
    var opts = options || {};
    var eyebrows = { memory: '企业记忆管理', knowledge: '企业资料库', connectors: '消息与录音接入', workbench: '智能体协同', agents: '智能体协同' };
    var eyebrow = opts.eyebrow || eyebrows[document.body.dataset.page] || '业务详情';
    var size = opts.size || (wide ? 'medium' : 'narrow');
    var previous = returnTarget;
    var active = document.activeElement;
    close(false);
    returnTarget = previous || { node: active, action: active.dataset && active.dataset.wbAction, id: active.dataset && active.dataset.id };
    var overlay = document.createElement('div');
    overlay.className = 'wb-dialog-backdrop';
    overlay.innerHTML = '<section class="wb-dialog' + (size === 'wide' ? ' wb-dialog-wide' : size === 'medium' ? ' wb-dialog-medium' : '') + '" role="dialog" aria-modal="true" aria-labelledby="wb-dialog-title" tabindex="-1"><header class="wb-dialog-heading"><div><span class="wb-eyebrow">' + E(eyebrow) + '</span><h2 id="wb-dialog-title">' + E(title) + '</h2></div><button type="button" class="icon-button" data-wb-action="close-dialog" aria-label="关闭详情" title="关闭详情">' + I('close-outline', 18) + '</button></header><div class="wb-dialog-body">' + content + '</div>' + (footer ? '<footer class="wb-dialog-footer">' + footer + '</footer>' : '') + '</section>';
    document.body.appendChild(overlay);
    overlay.querySelector('.wb-dialog').focus({ preventScroll: true });
  }
  function empty(title, detail, action) { return '<div class="wb-empty">' + I('search-outline', 24) + '<h3>' + E(title) + '</h3><p>' + E(detail) + '</p>' + (action || '') + '</div>'; }
  function source(id) {
    var doc = window.DSH_WORKBENCH.documents[id];
    var memory = !doc && window.DSH_WORKBENCH.memories().find(function (item) { return item.source === id; });
    if (!doc && memory && memory.doc) doc = window.DSH_WORKBENCH.documents[memory.doc];
    if (!doc) {
      var sourceMemory = memory || window.DSH_WORKBENCH.memories().find(function (item) {
        return item.title === id || item.content === id;
      });
      if (!sourceMemory) {
        if (D.toast) D.toast('这条来源暂时没有可查看的原文');
        return;
      }
      open('会话来源', '<div class="wb-source-meta">' + tag('会话记录') + '<span>' + E(sourceMemory.date + ' ' + (sourceMemory.time || '')) + '</span><span>' + I('shield-outline', 13) + '仅自己可见</span></div><article class="wb-document"><p>' + E(sourceMemory.content) + '</p></article><p class="wb-note">这是记忆提取时保留的摘要；原始会话由工作区管理</p>', button('返回', 'close-dialog'));
      return;
    }
    open(doc.title, '<div class="wb-source-meta">' + tag('业务文档') + '<span>' + E(doc.date) + '</span><span>' + I('shield-outline', 13) + E(doc.scope) + '</span></div><article class="wb-document">' + doc.paragraphs.map(function (p) { return '<p>' + E(p) + '</p>'; }).join('') + '</article><p class="wb-note">此处展示记忆引用的原文片段，原始文档由知识中心管理</p>', button('返回', 'close-dialog'));
  }
  document.addEventListener('click', function (event) {
    if (event.target.classList.contains('wb-dialog-backdrop')) close();
    var el = event.target.closest('[data-wb-action]');
    if (!el) return;
    if (el.dataset.wbAction === 'close-dialog') close();
  });
  document.addEventListener('keydown', function (event) {
    var modal = document.querySelector('.wb-dialog');
    if (!modal) return;
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key === 'Tab') {
      var nodes = Array.from(modal.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled):not([type="hidden"]),textarea:not(:disabled),select:not(:disabled),[tabindex="0"]')).filter(function (node) { return node.getClientRects().length; });
      if (!nodes.length) return;
      var first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === modal)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || document.activeElement === modal)) { event.preventDefault(); first.focus(); }
    }
  });
  window.DSH_WB_UI = { button: button, link: link, glyph: glyph, tag: tag, dot: dot, stats: stats, heading: heading, section: section, open: open, close: close, empty: empty, source: source };
}());
