(function () {
  'use strict';
  var aliases = {
    puzzle: 'plugin-pinwheel-outline', plugin: 'plugin-pinwheel-outline', clock: 'clock-outline',
    plus: 'plus-outline', search: 'search-outline', more: 'ellipsis-outline', refresh: 'refresh-outline',
    list: 'flat-list-outline', check: 'check-outline', x: 'close-outline', close: 'close-outline',
    'arrow-right': 'chevron-right-outline', 'arrow-left': 'chevron-left-outline',
    'chevron-down': 'chevron-down-outline', 'chevron-right': 'chevron-right-outline',
    folder: 'folder-open-outline', globe: 'globe-outline', shield: 'shield-outline',
    terminal: 'code-outline', brain: 'personalization-outline', memory: 'personalization-outline',
    settings: 'settings-outline', user: 'user-outline', database: 'database-outline',
    sun: 'light-outline', moon: 'dark-outline', monitor: 'followsystem-outline',
    keyboard: 'wrap-lines-outline', download: 'download-outline', edit: 'edit-outline',
    trash: 'trash-outline', book: 'browse-outline', layers: 'layers-outline',
    'panel-left': 'panel-left-outline', 'panel-right': 'panel-left-outline',
    send: 'send-outline', info: 'info-outline', agent: 'agent-preset-outline',
    sliders: 'sliders-two-outline', bolt: 'sparkle', activity: 'gauge-outline'
  };
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }
  function icon(name, size) {
    size = Number(size) || 16;
    if (name === 'bear-outline') return '<span class="icon memory-bear-icon" aria-hidden="true" style="width:' + size + 'px;height:' + size + 'px"></span>';
    var key = aliases[name] || name;
    var svg = window.DSH_ICONS[key] || window.DSH_ICONS[key + '-outline'] || window.DSH_ICONS['layers-outline'];
    return svg.replace('<svg ', '<svg class="icon" aria-hidden="true" width="' + size + '" height="' + size + '" ');
  }
  function fish(size, scene) {
    size = Number(size) || 28;
    if (!scene || scene === 'logo') {
      return '<img class="brand-mark workshop-mark workshop-logo mem-loop-logo" src="assets/brand/mem-loop-logo.png?v=mem-loop-3" alt="" aria-hidden="true" width="' + size + '" height="' + size + '" draggable="false">';
    }
    var variant = scene === 'hero' ? 'creator' : scene === 'assistant' ? 'assistant' : 'logo';
    if (scene === 'memory-logo') variant = 'memory-logo';
    if (scene === 'memory-hero') variant = 'memory-hero-v2';
    if (scene === 'memory-assistant') variant = 'memory-assistant';
    return '<img class="brand-mark workshop-mark workshop-' + variant + '" src="assets/brand/ip/ip-' + variant + '.png" alt="" aria-hidden="true" width="' + size + '" height="' + size + '" draggable="false">';
  }
  var artId = 0;
  function artwork(name, size) {
    var art = (window.DSH_PLUGIN_ARTWORK || {})[name] || (window.DSH_PLUGIN_ARTWORK || {}).default;
    if (!art) return icon(name, size);
    var prefix = 'replica-art-' + (++artId) + '-';
    return art.replace(/width="36" height="36"/, 'width="' + (size || 36) + '" height="' + (size || 36) + '"').replace(/dsh_plugin_art_R0/g, prefix);
  }
  function read(key, fallback) {
    try { return localStorage.getItem('ml-v2:' + key) || fallback; } catch (storageUnavailable) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('ml-v2:' + key, value); return true; } catch (storageUnavailable) { return false; }
  }
  window.DSH = { esc: esc, icon: icon, fish: fish, artwork: artwork, read: read, save: save };
  window.DSH_PAGES = window.DSH_PAGES || {};
}());
