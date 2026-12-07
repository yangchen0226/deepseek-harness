(function () {
  'use strict';
  var D = window.DSH;
  var E = D.esc;
  var modalTrigger = null;
  var modalTriggerSelector = '';
  function load(key, fallback) {
    try { var value = JSON.parse(D.read(key, 'null')); return value == null ? JSON.parse(JSON.stringify(fallback)) : value; }
    catch (error) { return JSON.parse(JSON.stringify(fallback)); }
  }
  function save(key, value) {
    var ok = D.save(key, JSON.stringify(value));
    if (!ok && D.toast) D.toast('本次修改未保存，浏览器存储不可用');
    return ok;
  }
  function badge(text, tone) { return '<span class="ent-badge ent-badge-' + E(tone || 'slate') + '">' + E(text) + '</span>'; }
  function metric(label, value, note, tone) { return '<div class="ent-metric"><span>' + E(label) + '</span><strong>' + E(value) + '</strong><small class="ent-color-' + E(tone || 'slate') + '">' + E(note || '') + '</small></div>'; }
  function empty(title, description) { return '<div class="ent-empty">' + D.icon('search-outline', 26) + '<h3>' + E(title) + '</h3><p>' + E(description || '调整筛选条件后重试') + '</p></div>'; }
  function tabs(items, active) { return '<nav class="ent-tabs" aria-label="应用模块">' + items.map(function (item) { return '<button type="button" data-ent-view="' + E(item.id) + '" class="ent-tab' + (item.id === active ? ' is-active' : '') + '" aria-pressed="' + String(item.id === active) + '">' + E(item.label) + (item.count == null ? '' : '<span>' + E(item.count) + '</span>') + '</button>'; }).join('') + '</nav>'; }
  function field(label, name, value, type, extra) {
    var date = type === 'date';
    var control = '<input class="field" name="' + E(name) + '" type="' + E(date ? 'text' : type || 'text') + '" value="' + E(value == null ? '' : value) + '" ' + (extra == null ? 'required maxlength="160"' : extra) + (date ? ' data-iso-date placeholder="YYYY-MM-DD" inputmode="numeric" pattern="[0-9]{4}-[0-9]{2}-[0-9]{2}" maxlength="10" aria-label="' + E(label) + '（YYYY-MM-DD）"' : '') + '>';
    return '<label class="ent-field">' + E(label) + (date ? '<span class="ent-date-control">' + control + D.icon('calendar-outline', 16) + '</span>' : control) + '</label>';
  }
  function select(label, name, options, value) { return '<label class="ent-field">' + E(label) + '<select class="field" name="' + E(name) + '">' + options.map(function (option) { var v = typeof option === 'object' ? option.value : option; var text = typeof option === 'object' ? option.label : option; return '<option value="' + E(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + E(text) + '</option>'; }).join('') + '</select></label>'; }
  function closeModal() {
    var overlay = document.querySelector('[data-ent-overlay]');
    if (overlay) overlay.remove();
    if (modalTrigger && modalTrigger.isConnected) modalTrigger.focus({ preventScroll: true });
    else if (modalTriggerSelector) { var replacement = document.querySelector(modalTriggerSelector); if (replacement) replacement.focus({ preventScroll: true }); }
    modalTrigger = null; modalTriggerSelector = '';
  }
  function modal(options) {
    closeModal(); modalTrigger = document.activeElement;
    if (modalTrigger && modalTrigger.attributes) {
      var action = Array.prototype.find.call(modalTrigger.attributes, function (attr) { return /^data-(crm|recruit|testing)-action$/.test(attr.name); });
      if (action) modalTriggerSelector = '[' + action.name + '="' + action.value + '"]';
    }
    var overlay = document.createElement('div'); overlay.className = 'ent-overlay'; overlay.setAttribute('data-ent-overlay', '');
    overlay.innerHTML = '<form class="generic-dialog ent-dialog' + (options.wide ? ' ent-dialog-wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="ent-dialog-title"><div class="ent-dialog-head"><h2 id="ent-dialog-title">' + E(options.title) + '</h2><button class="icon-button" type="button" data-ent-close aria-label="关闭">' + D.icon('close-outline', 18) + '</button></div><div class="ent-dialog-body">' + options.body + '</div><p class="ent-form-error" role="alert" hidden></p><div class="dialog-actions"><button class="btn" type="button" data-ent-close>' + (options.submitLabel ? '取消' : '关闭') + '</button>' + (options.submitLabel ? '<button class="btn btn-primary" type="submit">' + E(options.submitLabel) + '</button>' : '') + '</div></form>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', function (event) { if (event.target === overlay || event.target.closest('[data-ent-close]')) closeModal(); });
    overlay.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeModal(); return; }
      if (event.key !== 'Tab') return;
      var controls = Array.prototype.filter.call(overlay.querySelectorAll('button,a[href],input,select,textarea,[tabindex="0"]'), function (node) { return !node.disabled && node.offsetParent !== null; });
      var first = controls[0], last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    overlay.addEventListener('submit', function (event) { event.preventDefault(); if (options.onSubmit) options.onSubmit(new FormData(event.target), event.target); });
    var target = overlay.querySelector('input:not([type="checkbox"]),textarea,select') || overlay.querySelector('[data-ent-close]');
    if (target) target.focus({ preventScroll: true });
    return overlay;
  }
  function download(name, text, mime) {
    var blob = new Blob(['\uFEFF' + text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob); var link = document.createElement('a'); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  window.DSH_ENTERPRISE_APPS = window.DSH_ENTERPRISE_APPS || {};
  window.DSH_ENTERPRISE_CORE = { E: E, I: D.icon, load: load, save: save, toast: function (text) { if (D.toast) D.toast(text); }, badge: badge, metric: metric, empty: empty, tabs: tabs, field: field, select: select, modal: modal, closeModal: closeModal, download: download };
}());
