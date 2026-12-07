(function () {
  'use strict';
  var D = window.DSH;
  var M = window.DSH_MEMORY_DATA;
  var E = D.esc;
  var I = D.icon;
  var params = new URLSearchParams(location.search);
  var pageKey = document.body.dataset.page;
  var storageKey = 'dsh-replica.memory-system.sessions';
  var activeSession = null;
  var busy = false;
  var runTimer = null;
  var runningTurn = null;
  var freshTurns = typeof WeakSet === 'function' ? new WeakSet() : null;
  var composerTask = null;
  var composerNotice = '';
  var composerMotionTimer = null;
  var productMotionKey = 'dsh-replica.product-transition';
  var productMotion = matchMedia('(prefers-reduced-motion: reduce)');
  var currentProduct = pageKey === 'memory-system' || pageKey === 'memory-session' ? 'memory' : 'agent';
  var productNavigation = null;
  var productExitTimer = null;
  var productEntryTimer = null;
  try {
    var arrival = JSON.parse(sessionStorage.getItem(productMotionKey) || 'null');
    sessionStorage.removeItem(productMotionKey);
    if (arrival && arrival.href === location.href && Date.now() - arrival.at < 5000 && !productMotion.matches) {
      document.documentElement.dataset.productEntering = currentProduct;
      productEntryTimer = setTimeout(function () { delete document.documentElement.dataset.productEntering; }, 460);
    }
  } catch (unavailableProductMotion) { /* Normal page links work without session storage. */ }
  var scenes = [
    { id: 'profile', title: '查询用户画像', description: '从记忆中了解一个人，找到偏好、兴趣与行为线索。', example: '林晓是一个怎样的用户？', icon: 'user-outline', category: '用户与画像', result: '画像卡片 · 记忆依据', prompt: '查询用户 U10086 的画像，整理偏好与最近的行为。', placeholder: '输入用户 ID、姓名，或继续追问用户偏好…' },
    { id: 'overview', title: '查看记忆总览', description: '看清记忆规模、类型分布，以及最近发生的变化。', example: '我们积累了哪些记忆？', icon: 'database-outline', category: '记忆与检索', result: '数据总览 · 记忆分布', prompt: '查看当前工作区的记忆总览和类型分布。', placeholder: '继续了解某一类记忆、增长情况或数据分布…' },
    { id: 'report', title: '生成运营报告', description: '把活跃、增长与使用趋势，整理成可读的运营报告。', example: '帮我总结近 7 天的运营表现', icon: 'gauge-outline', category: '运营与系统', result: '趋势图表 · 运营建议', prompt: '生成近 7 天的运营报告，分析活跃、增长和使用趋势。', placeholder: '调整报告周期，或追问某一项运营指标…' },
    { id: 'inspection', title: '开始系统巡检', description: '检查记忆写入、检索与同步链路，定位需要关注的环节。', example: '记忆系统运行得怎么样？', icon: 'shield-outline', category: '运营与系统', result: '健康检查 · 异常诊断', prompt: '对记忆系统进行一次巡检，列出异常与处理建议。', placeholder: '追问异常原因、处理建议，或重新运行巡检…' },
    { id: 'trace', title: '追踪记忆链路', description: '沿着来源、提取、入库和召回，追溯一条记忆的来历。', example: '这条记忆是怎么产生的？', icon: 'layers-outline', category: '记忆与检索', result: '链路时间线 · 来源追溯', prompt: '追踪记忆 M-20261120-001 的完整处理链路。', placeholder: '输入记忆 ID，或继续追问链路中的某一步…' },
    { id: 'recall', title: '分析召回效果', description: '查看问题命中了哪些记忆，理解排序与关联依据。', example: '为什么会召回这些记忆？', icon: 'search-outline', category: '记忆与检索', result: '匹配结果 · 相关度分析', prompt: '分析“林晓偏好的沟通方式是什么？”的记忆召回效果。', placeholder: '输入一个问题，查看命中的记忆与相关度…' }
  ];
  var users = M.users;
  function sceneFor(id) { return scenes.filter(function (scene) { return scene.id === id; })[0] || scenes[0]; }
  function readSessions() {
    try {
      var value = JSON.parse(D.read(storageKey, '[]'));
      return Array.isArray(value) ? value.filter(function (session) { return session && typeof session.id === 'string' && Array.isArray(session.turns); }) : [];
    } catch (invalidSessions) { return []; }
  }
  var sessions = readSessions();
  function storeSessions() {
    var stored = readSessions();
    var merged = stored.slice();
    sessions.forEach(function (session) {
      var index = merged.findIndex(function (item) { return item.id === session.id; });
      if (index < 0) merged.push(session);
      else if (session === activeSession) merged[index] = session;
    });
    sessions = merged;
    var saved = D.save(storageKey, JSON.stringify(sessions));
    var warning = document.getElementById('mb-save-warning');
    if (warning) warning.hidden = saved;
    return saved;
  }
  function makeId() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function sessionHref(session) { return 'memory-session.html?scene=' + encodeURIComponent(session.scene) + '&id=' + encodeURIComponent(session.id); }
  function modeSwitch(current, withWorkspace) {
    var workspace = D.read('dsh-replica-workspace', '默认工作区');
    var selector = withWorkspace ? '<button class="selector product-workspace-selector" type="button" data-action="workspace-menu" aria-label="选择工作区" aria-haspopup="menu" aria-expanded="false" title="' + E(workspace) + '">' + I('folder-open-outline', 16) + '<span class="selector-label" id="workspace-label">' + E(workspace) + '</span>' + I('chevron-down-outline', 12) + '</button>' : '';
    return '<div class="product-mode-row">' + selector + '<nav class="product-mode-switch" data-product-active="' + current + '" aria-label="切换工作台"><a href="index.html" data-product="agent"' + (current !== 'memory' ? ' aria-current="true"' : '') + '>' + I('agent-preset-outline', 14) + '<span>Agent 工坊</span></a><a href="memory-system.html" data-product="memory"' + (current === 'memory' ? ' aria-current="true"' : '') + '>' + D.fish(18, 'memory-logo') + '<span>记忆熊</span></a></nav></div>';
  }
  function resetProductMotion() {
    clearTimeout(productExitTimer);
    clearTimeout(productEntryTimer);
    productNavigation = null;
    delete document.documentElement.dataset.productLeaving;
    delete document.documentElement.dataset.productEntering;
    document.querySelectorAll('.product-mode-switch').forEach(function (tabs) {
      tabs.dataset.productActive = currentProduct;
    });
  }
  function finishProductNavigation() {
    if (!productNavigation) return;
    var destination = productNavigation.href;
    clearTimeout(productExitTimer);
    productNavigation = null;
    try {
      sessionStorage.setItem(productMotionKey, JSON.stringify({ href: destination, at: Date.now() }));
    } catch (unavailableProductMotion) { /* Navigation also works when storage is blocked. */ }
    location.assign(destination);
  }
  document.addEventListener('click', function (event) {
    var link = event.target.closest('.product-mode-switch a[data-product]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.href === location.href) {
      event.preventDefault();
      resetProductMotion();
      return;
    }
    /* Opening a static HTML file is a supported preview path. In that mode
       let the browser follow the relative href directly instead of relying
       on the mounted app shell and history API. The same fallback also keeps
       a broken shell from swallowing the navigation. */
    if (location.protocol === 'file:') {
      event.preventDefault();
      location.assign(link.getAttribute('href'));
      return;
    }
    if (window.DSH_APP && ['index', 'memory-system', 'chat'].indexOf(document.body.dataset.page) >= 0) {
      var switched = window.DSH_APP.switchProduct(link.dataset.product, true);
      if (switched) event.preventDefault();
      return;
    }
    if (productMotion.matches) return;
    event.preventDefault();
    if (productNavigation && productNavigation.href === link.href) return;
    resetProductMotion();
    var agentInput = document.getElementById('composer-input');
    if (agentInput) D.save('dsh-replica-draft', agentInput.value);
    if (document.getElementById('mb-composer-input')) saveComposerState();
    productNavigation = { href: link.href };
    link.closest('.product-mode-switch').dataset.productActive = link.dataset.product;
    document.documentElement.dataset.productLeaving = link.dataset.product;
    productExitTimer = setTimeout(finishProductNavigation, 180);
  });
  window.addEventListener('pageshow', function (event) { if (event.persisted) resetProductMotion(); });
  productMotion.addEventListener('change', function () {
    if (productMotion.matches && productNavigation) finishProductNavigation();
    else if (productMotion.matches) resetProductMotion();
  });
  function sidebarSessionList(earlier) {
    var recent = sessions.slice().sort(function (a, b) { return b.updatedAt - a.updatedAt; });
    recent = earlier ? recent.slice(4) : recent.slice(0, 4);
    return recent.map(function (session) {
      return '<a class="session-row' + (activeSession && activeSession.id === session.id ? ' active' : '') + '" href="' + sessionHref(session) + '"><span class="session-name">' + E(session.title) + '</span></a>';
    }).join('');
  }
  function sidebarHistory() {
    var list = sidebarSessionList(false);
    var earlier = sessions.length > 4 ? '<details class="mb-sidebar-earlier"><summary>更早的会话<span>' + (sessions.length - 4) + '</span>' + I('chevron-down-outline', 12) + '</summary><div class="mb-sidebar-earlier-list">' + sidebarSessionList(true) + '</div></details>' : '';
    return list ? '<section class="mb-sidebar-history" aria-label="记忆熊会话"><div class="mb-sidebar-heading">记忆熊会话</div><div id="mb-sidebar-sessions">' + list + '</div>' + earlier + '</section>' : '';
  }
  function composer(isSession) {
    var scene = activeSession ? sceneFor(activeSession.scene) : null;
    return modeSwitch('memory', !isSession) + '<form class="composer mb-composer" data-mb-composer novalidate><div class="mb-composer-task" id="mb-composer-task" hidden></div><textarea id="mb-composer-input" class="composer-input" rows="2" aria-label="记忆熊消息" aria-describedby="mb-composer-help" placeholder="' + E(scene ? scene.placeholder : '告诉记忆熊，你想了解哪位用户、哪一段记忆或哪一项数据…') + '"></textarea><div class="mb-request-editor" id="mb-request-editor" role="group" hidden></div><div class="mb-composer-help" id="mb-composer-help" aria-live="polite" hidden></div><div class="composer-controls"><span class="mb-composer-scope">' + I('database-outline', 14) + '<span>当前工作区</span><span class="mb-readonly">本地模拟</span></span><div class="composer-controls-right"><span class="mb-enter-hint">Enter 发送</span><button class="send-button" type="submit" aria-label="发送给记忆熊" title="发送给记忆熊" disabled>' + I('send-outline', 22) + '</button></div></div></form>' + (isSession ? '<div class="mb-composer-note">业务数据用于体验场景，会话保存在当前浏览器</div>' : '');
  }
  function sceneShortcut(scene) {
    var labels = { profile: '用户画像', overview: '记忆总览', report: '运营报告', inspection: '系统巡检', trace: '记忆链路', recall: '召回分析' };
    return '<button class="mb-scene-shortcut" type="button" data-mb-action="compose" data-scene="' + scene.id + '" aria-label="' + scene.title + '" aria-pressed="false">' + I(scene.icon, 16) + '<span>' + labels[scene.id] + '</span></button>';
  }
  function home() {
    return '<section class="home-page mb-page mb-home"><div class="home-toolbar"><button class="icon-button" type="button" data-action="right-toggle" aria-label="打开右侧边栏" title="打开右侧边栏">' + I('panel-right', 16) + '</button></div><div class="hero-space"><div class="hero-stack"><div class="hero-mascot"><span class="mb-hero-mascot-wrap">' + D.fish(112, 'memory-hero') + '</span></div><h1 class="hero-heading"><span class="hero-title-group"><span class="mb-home-title"><span>让每一段记忆，</span><span>都有用武之地</span></span><span class="preview-badge">预览版</span></span></h1>' + composer(false) + '<div class="mb-scene-shortcuts" role="group" aria-label="记忆熊快捷场景">' + scenes.map(sceneShortcut).join('') + '</div><p class="mb-home-note">业务数据 · 会话保存在当前浏览器</p></div></div></section>';
  }
  function inferScene(prompt) {
    if (/巡检|健康|异常|故障|同步任务/.test(prompt)) return 'inspection';
    if (/链路|追踪|追溯|M-\d/i.test(prompt)) return 'trace';
    if (/召回|命中|相关度|检索/.test(prompt)) return 'recall';
    if (/运营|报告|活跃|留存|增长|周报|月报/.test(prompt)) return 'report';
    if (/总览|概览|记忆分布|记忆规模|多少.*记忆/.test(prompt)) return 'overview';
    return 'profile';
  }
  function optionsFor(sceneId, prompt, previous, provided) {
    var options = Object.assign({}, previous || {}, provided || {});
    options.action = provided ? provided.action : undefined;
    if (sceneId === 'profile') {
      var idMatch = prompt.match(/U\d+/i);
      var nameMatch = users.filter(function (user) { return prompt.indexOf(user.name) >= 0; })[0];
      var unknownName = prompt.match(/用户\s*([^\s，。：“”【】]{1,12})\s*的画像/);
      options.user = idMatch ? idMatch[0].toUpperCase() : nameMatch ? nameMatch.id : unknownName ? unknownName[1] : options.user || '';
      if (/查询用户\s*的画像/.test(prompt)) options.user = '';
    }
    if (sceneId === 'report' || sceneId === 'overview') {
      options.days = /30\s*天|月报|一个月/.test(prompt) ? 30 : /7\s*天|周报|一周/.test(prompt) ? 7 : Number(options.days) || 7;
      options.workspace = /新建工作区|空工作区/.test(prompt) ? 'empty' : /当前工作区|当前工作区/.test(prompt) ? 'current' : options.workspace || 'current';
    }
    if (sceneId === 'overview') {
      options.type = /全部/.test(prompt) ? 'all' : /偏好/.test(prompt) ? 'preference' : /事实/.test(prompt) ? 'fact' : /事件/.test(prompt) ? 'event' : options.type || 'all';
    }
    if (sceneId === 'report') options.focus = /综合/.test(prompt) ? 'all' : /用户留存|留存报告/.test(prompt) ? 'retention' : /用户增长|增长报告/.test(prompt) ? 'growth' : options.focus || 'all';
    if (sceneId === 'inspection') {
      var namedChecks = M.checks.filter(function (check) { return prompt.indexOf(check.title) >= 0; }).map(function (check) { return check.id; });
      options.checks = provided && provided.checks ? provided.checks.slice() : /全部链路|所有链路|全部检查/.test(prompt) ? M.checks.map(function (check) { return check.id; }) : namedChecks.length ? namedChecks : options.checks || M.checks.map(function (check) { return check.id; });
      options.environment = /维护环境/.test(prompt) ? 'offline' : /测试环境/.test(prompt) ? 'staging' : /生产环境/.test(prompt) ? 'production' : options.environment || 'production';
      options.repaired = options.action === 'repair' || options.environment === 'staging' || Boolean(activeSession && (activeSession.repairedEnvironment === options.environment || activeSession.repaired && options.environment === 'production'));
      if (!provided && /重新|再次|巡检/.test(prompt)) options.action = 'inspect';
    }
    if (sceneId === 'trace') {
      var memoryId = prompt.match(/M-[\w-]+/i);
      options.memory = memoryId ? memoryId[0].toUpperCase() : options.memory || '';
      if (/追踪记忆\s*的/.test(prompt)) options.memory = '';
    }
    if (sceneId === 'recall') {
      var quoted = prompt.match(/[“「"](.*?)[”」"]/);
      options.query = quoted ? quoted[1] : provided && provided.query ? provided.query : /为什么|依据|排序|解释/.test(prompt) && options.query ? options.query : prompt;
      var recallUser = users.filter(function (user) { return prompt.indexOf(user.name) >= 0 || prompt.indexOf(user.id) >= 0; })[0];
      var recallId = prompt.match(/U\d+/i);
      var explicitUser = prompt.match(/查询用户\s*([^，。“”【】]+?)\s*，/);
      var explicitValue = explicitUser && explicitUser[1].trim();
      var explicitRecord = explicitValue && M.userFor(explicitValue);
      options.user = provided && provided.user ? provided.user : explicitValue ? explicitRecord ? explicitRecord.id : explicitValue : recallId ? recallId[0].toUpperCase() : recallUser ? recallUser.id : options.user || 'U10086';
      if (/查询用户\s*，/.test(prompt)) options.user = '';
      var countMatch = prompt.match(/(?:返回\s*|top\s*)([1-9]\d*)/i);
      var thresholdMatch = prompt.match(/(?:门槛|阈值)\s*(1(?:\.0+)?|0(?:\.[0-9]+)?)(?![\d.])/);
      options.topK = countMatch ? Number(countMatch[1]) : Number(options.topK) || 3;
      options.threshold = thresholdMatch ? Number(thresholdMatch[1]) : options.threshold == null ? .7 : Number(options.threshold);
    }
    if (provided) ['user', 'memory', 'query', 'days', 'workspace', 'type', 'focus', 'checks', 'environment', 'topK', 'threshold'].forEach(function (key) {
      if (Object.prototype.hasOwnProperty.call(provided, key)) options[key] = provided[key];
    });
    return options;
  }
  function startSession(sceneId, prompt, options) {
    var scene = sceneFor(sceneId);
    var id = makeId();
    var session = { id: id, scene: scene.id, title: scene.title, createdAt: Date.now(), updatedAt: Date.now(), turns: [], pendingPrompt: prompt || '', pendingOptions: options || null, setup: options || {} };
    sessions.push(session);
    if (!storeSessions()) {
      location.href = 'memory-session.html?scene=' + scene.id + '#prompt=' + encodeURIComponent(prompt || '');
      return;
    }
    location.href = sessionHref(session);
  }
  function ensureSession() {
    var id = params.get('id');
    activeSession = sessions.filter(function (session) { return session.id === id; })[0] || null;
    if (activeSession) return;
    var scene = sceneFor(params.get('scene'));
    var transfer = new URLSearchParams(location.hash.slice(1));
    var prompt = transfer.get('prompt') || '';
    activeSession = { id: makeId(), scene: scene.id, title: scene.title, createdAt: Date.now(), updatedAt: Date.now(), turns: [], pendingPrompt: prompt, setup: {} };
    sessions.push(activeSession);
    storeSessions();
    history.replaceState(null, '', sessionHref(activeSession));
  }
  function badge(text, kind) { return '<span class="mb-status' + (kind ? ' mb-status-' + kind : '') + '">' + E(text) + '</span>'; }
  function panelHead(title, subtitle, extra) { return '<div class="mb-result-head"><div><h2>' + E(title) + '</h2><p>' + E(subtitle) + '</p></div>' + (extra || '') + '</div>'; }
  function metric(label, value, detail) { return '<div class="mb-metric"><span>' + E(label) + '</span><strong>' + E(value) + '</strong><small>' + E(detail) + '</small></div>'; }
  function resultFooter(text) { return '<div class="mb-result-foot">' + I('database-outline', 13) + '<span>' + E(text || '当前工作区 · 数据快照 2026-11-20 09:42') + '</span></div>'; }
  function actionButton(action, label, attrs, primary) {
    return '<button class="btn' + (primary ? ' mb-primary' : '') + '" type="button" data-mb-action="' + action + '" ' + (attrs || '') + '>' + label + '</button>';
  }
  function assistantIdentity() { return '<div class="assistant-identity">' + D.fish(26, 'memory-assistant') + '<span>记忆熊</span><span class="mb-agent-skill">' + sceneFor(activeSession.scene).title + '</span></div>'; }
  function sentenceFor(sceneId, values, withSlots) {
    var options = optionsFor(sceneId, '', null, values || {});
    var user = options.user || (withSlots ? '【用户 ID 或姓名】' : '');
    var workspace = options.workspace === 'empty' ? '新建工作区' : '当前工作区';
    if (sceneId === 'profile') return '查询用户 ' + user + ' 的画像，整理偏好与最近的行为。';
    if (sceneId === 'overview') return '查看' + workspace + '近 ' + options.days + ' 天的' + (options.type === 'all' || !options.type ? '全部记忆' : M.types[options.type]) + '总览，并汇总类型分布。';
    if (sceneId === 'report') return '生成' + workspace + '近 ' + options.days + ' 天的' + ({ all: '综合运营', growth: '用户增长', retention: '用户留存' }[options.focus || 'all']) + '报告。';
    if (sceneId === 'inspection') {
      var scope = options.checks.length === M.checks.length ? '全部链路' : options.checks.length ? M.checks.filter(function (check) { return options.checks.indexOf(check.id) >= 0; }).map(function (check) { return check.title; }).join('、') : '【检查范围】';
      return '对' + ({ production: '生产环境', staging: '测试环境', offline: '维护环境' }[options.environment]) + '进行巡检，检查' + scope + '并给出处理建议。';
    }
    if (sceneId === 'trace') return '追踪记忆 ' + (options.memory || (withSlots ? '【记忆 ID】' : '')) + ' 的完整处理链路。';
    return '查询用户 ' + user + '，分析“' + (options.query || (withSlots ? '【查询问题】' : '')) + '”的记忆召回效果，最多返回 ' + options.topK + ' 条，相关度门槛 ' + Number(options.threshold).toFixed(2) + '。';
  }
  function composerStateKey() { return draftKey() + '.task'; }
  function saveComposerState() {
    var input = document.getElementById('mb-composer-input');
    if (!input) return false;
    D.save(draftKey(), input.value);
    return D.save(composerStateKey(), JSON.stringify(composerTask));
  }
  function fieldTokens(value) { return value.match(/【[^】]+】/g) || []; }
  function taskValues(sceneId, seed) {
    var values = Object.assign({ user: '', memory: '', query: '', workspace: 'current', days: 7, type: 'all', focus: 'all', environment: 'production', checks: M.checks.map(function (check) { return check.id; }), topK: 3, threshold: .7 }, seed || {});
    ['user', 'memory', 'query'].forEach(function (key) {
      values[key] = String(values[key] == null ? '' : values[key]);
    });
    values.checks = Array.isArray(values.checks) ? values.checks.slice() : M.checks.map(function (check) { return check.id; });
    delete values.action;
    delete values.repaired;
    return values;
  }
  function composerOptions() {
    if (!composerTask) return {};
    /* A shortcut only selects the scene. The request itself stays in the
       single composer textarea, so parse that text while retaining any
       options already established by the session. */
    var input = document.getElementById('mb-composer-input');
    var seed = Object.assign({}, composerTask.values || {}, activeSession && activeSession.setup || {});
    var values = optionsFor(composerTask.scene, input ? input.value.trim() : '', seed);
    var user = M.userFor(values.user);
    values.user = user ? user.id : values.user.trim();
    values.memory = values.memory.trim().toUpperCase();
    values.query = values.query.trim();
    values.days = Number(values.days);
    values.topK = String(values.topK).trim() ? Number(values.topK) : NaN;
    values.threshold = String(values.threshold).trim() ? Number(values.threshold) : NaN;
    return optionsFor(composerTask.scene, '', null, values);
  }
  function composerErrors() {
    /* Validation is performed after the user sends the sentence. Keeping
       this empty prevents a shortcut from turning the composer into a form. */
    return [];
  }
  function requestInput(key, label, placeholder, attributes) {
    return '<input class="mb-request-field mb-field-' + key + '" data-mb-field="' + key + '" name="' + key + '" aria-label="' + E(label) + '" aria-describedby="mb-composer-help" placeholder="' + E(placeholder) + '" value="' + E(composerTask.values[key]) + '" autocomplete="off" ' + (attributes || 'type="text"') + ' required>';
  }
  function requestSelect(key, label, choices) {
    return '<select class="mb-request-field mb-field-' + key + '" data-mb-field="' + key + '" name="' + key + '" aria-label="' + E(label) + '" aria-describedby="mb-composer-help">' + choices.map(function (choice) {
      return '<option value="' + E(choice[0]) + '"' + (String(composerTask.values[key]) === String(choice[0]) ? ' selected' : '') + '>' + E(choice[1]) + '</option>';
    }).join('') + '</select>';
  }
  function requestLine(content) { return '<div class="mb-request-line">' + content + '</div>'; }
  function requestCopy(content) { return '<span>' + content + '</span>'; }
  function requestMarkup() {
    var sceneId = composerTask.scene;
    var user = requestInput('user', '用户 ID 或姓名', '填写用户 ID 或姓名');
    var workspace = requestSelect('workspace', '工作区', [['current', '当前工作区'], ['empty', '新建工作区']]);
    var days = requestSelect('days', '时间范围', [[7, '7 天'], [30, '30 天']]);
    if (sceneId === 'profile') return requestLine(requestCopy('查询用户') + user + requestCopy('的画像，整理偏好与最近的行为。'));
    if (sceneId === 'overview') return requestLine(requestCopy('查看') + workspace + requestCopy('近') + days + requestCopy('的') + requestSelect('type', '记忆类型', [['all', '全部记忆'], ['preference', M.types.preference], ['fact', M.types.fact], ['event', M.types.event]]) + requestCopy('总览，并汇总类型分布。'));
    if (sceneId === 'report') return requestLine(requestCopy('生成') + workspace + requestCopy('近') + days + requestCopy('的') + requestSelect('focus', '报告重点', [['all', '综合运营'], ['growth', '用户增长'], ['retention', '用户留存']]) + requestCopy('报告。'));
    if (sceneId === 'inspection') return requestLine(requestCopy('对') + requestSelect('environment', '巡检环境', [['production', '生产环境'], ['staging', '测试环境'], ['offline', '维护环境']]) + requestCopy('进行巡检，检查以下链路并给出处理建议。')) + '<fieldset class="mb-request-checks" aria-describedby="mb-composer-help"><legend>检查范围</legend><div>' + M.checks.map(function (check) {
      return '<label><input type="checkbox" data-mb-field="checks" name="checks" value="' + check.id + '"' + (composerTask.values.checks.indexOf(check.id) >= 0 ? ' checked' : '') + '><span>' + E(check.title) + '</span></label>';
    }).join('') + '</div></fieldset>';
    if (sceneId === 'trace') return requestLine(requestCopy('追踪记忆') + requestInput('memory', '记忆 ID', '填写记忆 ID', 'type="text" spellcheck="false"') + requestCopy('的完整处理链路。'));
    return requestLine(requestCopy('查询用户') + user + requestCopy('，分析')) + '<textarea class="mb-request-field mb-request-query" data-mb-field="query" name="query" rows="1" aria-label="查询问题" aria-describedby="mb-composer-help" placeholder="填写要查询的问题" required>' + E(composerTask.values.query) + '</textarea>' + requestLine(requestCopy('的记忆召回效果，') + '<span class="mb-request-clause">最多返回' + requestInput('topK', '最多返回条数', '条数', 'type="number" min="1" step="1" inputmode="numeric"') + '条，</span><span class="mb-request-clause">相关度门槛' + requestInput('threshold', '相关度门槛', '0–1', 'type="number" min="0" max="1" step="any" inputmode="decimal"') + '。</span>');
  }
  function updateComposerContext() {
    var input = document.getElementById('mb-composer-input');
    var task = document.getElementById('mb-composer-task');
    var editor = document.getElementById('mb-request-editor');
    var help = document.getElementById('mb-composer-help');
    var errors = composerErrors();
    task.hidden = !composerTask;
    /* Shortcuts select a scene, but the user always writes in this one
       textarea. No inline fields or nested editors are rendered. */
    editor.hidden = true;
    input.hidden = false;
    input.disabled = false;
    input.form.classList.toggle('has-task', Boolean(composerTask));
    if (composerTask) {
      var scene = sceneFor(composerTask.scene);
      if (task.dataset.scene !== scene.id) {
        task.innerHTML = '<span>' + I(scene.icon, 14) + E(scene.title) + '</span><button type="button" data-mb-action="clear-composer-task" title="退出任务编辑" aria-label="退出任务编辑">' + I('close-outline', 14) + '</button>';
        task.dataset.scene = scene.id;
      }
      input.placeholder = scene.example;
    } else {
      input.placeholder = activeSession ? sceneFor(activeSession.scene).placeholder : '告诉记忆熊，你想了解哪位用户、哪一段记忆或哪一项数据…';
    }
    help.hidden = !composerNotice;
    help.classList.toggle('needs-input', Boolean(errors.length || composerNotice));
    help.textContent = composerNotice || '';
    document.querySelectorAll('.mb-scene-shortcut').forEach(function (button) { button.setAttribute('aria-pressed', String(Boolean(composerTask && button.dataset.scene === composerTask.scene))); });
  }
  function focusComposerField(key) {
    var input = document.getElementById('mb-composer-input');
    if (input) input.focus({ preventScroll: true });
  }
  function composeTask(sceneId, values, notice) {
    if (busy) return;
    var input = document.getElementById('mb-composer-input');
    if (!composerTask) D.save(draftKey() + '.before-task', input.value);
    composerTask = { scene: sceneFor(sceneId).id, values: taskValues(sceneId, values) };
    composerNotice = notice || '';
    /* Selecting a shortcut starts a fresh sentence so its example can be
       shown as a translucent placeholder. Preserve an existing draft for
       the close action and keep text when it is being validated. */
    if (!notice) input.value = '';
    var editor = document.getElementById('mb-request-editor');
    if (editor) editor.dataset.scene = '';
    if (activeSession) { activeSession.setupOpen = true; activeSession.setup = composerOptions(); storeSessions(); }
    updateComposer();
    saveComposerState();
    input.form.classList.remove('mb-composer-prepared');
    void input.form.offsetWidth;
    input.form.classList.add('mb-composer-prepared');
    clearTimeout(composerMotionTimer);
    composerMotionTimer = setTimeout(function () { input.form.classList.remove('mb-composer-prepared'); }, 620);
    if (!matchMedia('(pointer: coarse)').matches) focusComposerField();
  }
  function memoryDetail(memory) {
    var user = M.userFor(memory.user);
    return '<details class="mb-memory-detail"><summary>' + I('browse-outline', 14) + E(memory.text) + I('chevron-down-outline', 13) + '</summary><div><div class="mb-memory-meta"><span>' + memory.id + '</span><span>' + E(user.name) + ' · ' + M.types[memory.type] + ' · ' + memory.date + '</span></div><blockquote>“' + E(memory.quote) + '”</blockquote><p>来源对话 ' + memory.source + ' · 保留提取记录与用户关联</p>' + actionButton('related-trace', '追踪这条记忆', 'data-memory="' + memory.id + '"') + '</div></details>';
  }
  function profileResult(turn) {
    var user = M.userFor(turn.options.user);
    var evidence = M.recordsFor({ user: user.id, days: 30 });
    if (turn.options.action === 'communication' || turn.options.action === 'activity') {
      var communication = turn.options.action === 'communication';
      return '<section class="mb-result">' + panelHead(communication ? user.name + '的沟通偏好' : user.name + '最近的行为线索', '结合当前用户的来源记忆继续分析', badge('有据可查', 'ok')) + '<p class="mb-answer-text">' + E(communication ? user.summary : user.activity + '。以下记录按时间排列，可以展开查看原话。') + '</p><div class="mb-tags">' + user.tags.map(function (tag) { return '<span>' + tag + '</span>'; }).join('') + '</div><div class="mb-evidence-list">' + evidence.map(memoryDetail).join('') + '</div></section>';
    }
    return '<section class="mb-result mb-profile-result">' + panelHead('用户画像', '按用户关联记忆整理，支持继续查看来源', badge(evidence.length + ' 条关联依据')) + '<div class="mb-profile-identity"><div class="mb-user-avatar">' + user.name[0] + '</div><div><h3>' + user.name + '<span>' + user.id + '</span></h3><p>' + user.role + ' · 近 7 天活跃</p></div>' + badge('画像已整理', 'ok') + '</div><div class="mb-metrics mb-metrics-three">' + metric('关联记忆', user.memories, '完整空间的示例统计') + metric('近 7 天会话', user.conversations, '次互动') + metric('已陪伴', user.days + ' 天', '持续积累上下文') + '</div><div class="mb-profile-detail"><div><h3>一句话了解 TA</h3><p>' + user.summary + '</p><h3>偏好与兴趣</h3><div class="mb-tags">' + user.tags.map(function (tag) { return '<span>' + tag + '</span>'; }).join('') + '</div></div><div class="mb-profile-activity"><h3>最近的关注点</h3><p>' + user.activity + '</p><span>最近一次会话 · ' + evidence[0].date + '</span></div></div><details class="mb-evidence"><summary>' + I('browse-outline', 15) + '查看记忆依据<span>' + evidence.length + ' 条可展开记录</span></summary><div class="mb-evidence-list">' + evidence.map(memoryDetail).join('') + '</div></details><div class="mb-followup-row">' + actionButton('profile-followup', '分析沟通偏好', 'data-kind="communication" data-user="' + user.id + '"') + actionButton('profile-followup', '最近的行为线索', 'data-kind="activity" data-user="' + user.id + '"') + '</div>' + resultFooter() + '</section>';
  }
  function overviewResult(turn) {
    var overview = M.overview(turn.options);
    var types = overview.types;
    var label = M.types[turn.options.type] || M.types.all;
    return '<section class="mb-result mb-overview-result">' + panelHead('记忆总览', (turn.options.workspace === 'empty' ? '新建工作区' : '当前工作区') + ' · 近 ' + (Number(turn.options.days) || 7) + ' 天 · ' + label, badge('可下钻样本')) + '<div class="mb-metrics">' + metric('当前记忆', overview.total, '条符合筛选条件') + metric('今日新增', overview.today, '条写入记录') + metric('关联用户', overview.users, '位用户') + metric('来源对话', overview.rows.length, '个可追溯来源') + '</div>' + ('<div class="mb-overview-columns"><div class="mb-subpanel"><h3>记忆类型分布</h3><div class="mb-stacked-bar" role="img" aria-label="' + E(types.map(function (type) { return type.label + type.count + '条'; }).join('，')) + '">' + types.map(function (type) { return '<span style="width:' + type.count / overview.total * 100 + '%"></span>'; }).join('') + '</div><div class="mb-distribution">' + types.map(function (type, index) { return '<button type="button" data-mb-action="overview-type" data-type="' + type.id + '"><span><i class="mb-dot mb-dot-' + index + '"></i>' + type.label + '</span><strong>' + type.count + '</strong><small>' + Math.round(type.count / overview.total * 100) + '%</small>' + I('chevron-right-outline', 12) + '</button>'; }).join('') + '</div></div><div class="mb-subpanel"><h3>关联用户</h3>' + users.map(function (user) { var count = overview.rows.filter(function (row) { return row.user === user.id; }).length; return '<button class="mb-flow-stat mb-flow-user" type="button" data-mb-action="related-profile" data-user="' + user.id + '"><span>' + user.name + ' · ' + user.role + '</span><strong>' + count + '</strong>' + I('chevron-right-outline', 13) + '</button>'; }).join('') + '<p class="mb-small-note">当前总览只统计可交互的 9 条示例记忆</p></div></div><div class="mb-table-head"><h3>记忆明细</h3>' + actionButton('export-data', '导出 CSV') + '</div><div class="mb-overview-records">' + overview.rows.map(memoryDetail).join('') + '</div>') + resultFooter('筛选条件与明细保持一致 · 可展开原话或继续追踪链路') + '</section>';
  }
  function reportResult(turn) {
    var longPeriod = Number(turn.options.days) === 30;
    var focus = turn.options.focus || 'all';
    if (turn.options.action === 'breakdown') {
      var total = longPeriod ? 3862 : 1284;
      var segments = [['回访用户', longPeriod ? 2626 : 873, '完善画像与偏好，提升连续使用体验'], ['新增用户', longPeriod ? 1236 : 411, '引导保存第一条记忆，观察次日回访']];
      return '<section class="mb-result">' + panelHead('活跃用户拆解', '近 ' + (longPeriod ? 30 : 7) + ' 天 · ' + total.toLocaleString('zh-CN') + ' 位活跃用户') + '<div class="mb-segment-list">' + segments.map(function (row) { return '<div><h3>' + row[0] + '<strong>' + row[1].toLocaleString('zh-CN') + '<small>人 · ' + Math.round(row[1] / total * 100) + '%</small></strong></h3><div class="mb-segment-track"><i style="width:' + row[1] / total * 100 + '%"></i></div><p>' + row[2] + '</p></div>'; }).join('') + '</div>' + resultFooter('分组人数合计等于报告活跃人数 · 运营汇总示例') + '</section>';
    }
    var rows = longPeriod ? [9200, 14800, 17600, 22400] : [2410, 2860, 3120, 2950, 3810, 4250, 5280];
    var labels = longPeriod ? ['第 1 周', '第 2 周', '第 3 周', '第 4 周'] : ['2026-11-14', '2026-11-15', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'];
    var maximum = Math.max.apply(Math, rows);
    var title = focus === 'growth' ? '用户增长报告' : focus === 'retention' ? '用户留存报告' : '运营报告';
    var insight = focus === 'retention' ? '回访用户占活跃用户的 68%，可继续关注连续使用与记忆复用。' : focus === 'growth' ? '新增用户占活跃用户的 32%，首次保存记忆是下一步的观察重点。' : '使用热度持续上升，记忆召回正成为用户的日常习惯。';
    return '<section class="mb-result mb-report-result">' + panelHead(title, longPeriod ? '2026-10-22 — 2026-11-20 · 最近 30 天' : '2026-11-14 — 2026-11-20 · 最近 7 天', '<div class="mb-period-switch" aria-label="报告周期"><button type="button" data-mb-action="period" data-days="7" aria-pressed="' + !longPeriod + '">近 7 天</button><button type="button" data-mb-action="period" data-days="30" aria-pressed="' + longPeriod + '">近 30 天</button></div>') + '<div class="mb-report-summary">' + I('gauge-outline', 18) + '<p>' + insight + '<span>报告来自运营汇总样本，支持切换周期和拆解用户分层。</span></p></div><div class="mb-metrics">' + metric('活跃用户', longPeriod ? '3,862' : '1,284', '较上一周期 +12.8%') + metric('请求量', rows.reduce(function (sum, value) { return sum + value; }, 0).toLocaleString('zh-CN'), '较上一周期 +18.6%') + metric(focus === 'retention' ? '回访用户' : '新增记忆', focus === 'retention' ? (longPeriod ? '2,626' : '873') : (longPeriod ? '8,526' : '2,341'), focus === 'retention' ? '占活跃用户 68%' : '较上一周期 +9.2%') + metric('请求成功率', '98.6%', '较上一周期 +0.4%') + '</div><div class="mb-chart-panel"><div class="mb-table-head"><h3>请求量趋势</h3><span class="mb-chart-legend"><i></i>请求次数</span></div><div class="mb-bar-chart" role="img" aria-label="请求量：' + rows.join('、') + '">' + rows.map(function (value, index) { return '<div class="mb-chart-column"><span>' + value.toLocaleString('zh-CN') + '</span><div class="mb-chart-track"><i style="height:' + Math.round(value / maximum * 100) + '%"></i></div><small>' + labels[index] + '</small></div>'; }).join('') + '</div></div><div class="mb-report-insights"><h3>下一步建议</h3><div><span>01</span><p><strong>' + (focus === 'retention' ? '观察回访用户的记忆复用' : '完善首次保存与再次召回的引导') + '</strong><small>按新增与回访用户分组，持续比较使用深度。</small></p></div><div><span>02</span><p><strong>检查高峰期的同步任务</strong><small>示例中存在 2 条延迟任务，可进入巡检继续诊断。</small></p></div></div><div class="mb-followup-row">' + actionButton('report-breakdown', '拆解活跃用户') + actionButton('launch', '检查系统运行状态', 'data-scene="inspection"') + actionButton('export-turn', '下载这份报告') + '</div>' + resultFooter('运营汇总示例 · 报告周期、趋势合计和用户分组相互对应') + '</section>';
  }
  function inspectionResult(turn) {
    var checks = M.inspection(turn.options);
    var warnings = checks.filter(function (check) { return check.warning; }).length;
    if (turn.options.action === 'diagnose') return '<section class="mb-result">' + panelHead('同步延迟诊断', (turn.options.environment === 'staging' ? '测试环境' : '生产环境') + ' · SYNC-018、SYNC-021', badge(turn.options.repaired ? '已恢复' : '连接超时', turn.options.repaired ? 'ok' : 'warning')) + '<div class="mb-diagnostic-log"><div><time>09:35:12</time><span>向目标服务发起同步请求</span></div><div><time>09:35:42</time><span>30 秒未收到响应，任务进入等待队列</span></div><div><time>09:40:18</time><span>目标服务健康检查恢复，等待手动重试</span></div></div><p class="mb-answer-text">' + (turn.options.repaired ? '这两个任务已在本次模拟中完成，可以重新巡检确认状态。' : '记忆写入与检索正常，影响范围为 2 条待同步任务。模拟服务已恢复，可以重试这两个任务。') + '</p><div class="mb-followup-row">' + actionButton(turn.options.repaired ? 'rerun' : 'prepare-repair', turn.options.repaired ? '重新巡检' : '模拟重试这 2 条任务', '', true) + '</div>' + resultFooter('本地模拟诊断 · 不连接或修改真实任务') + '</section>';
    if (turn.options.action === 'confirm-repair' && turn.repairDecision) return '<section class="mb-result">' + panelHead(turn.repairDecision === 'confirmed' ? '已确认模拟重试' : '已暂缓处理', turn.repairDecision === 'confirmed' ? '处理结果见后续会话' : '任务保持等待状态，可在诊断结果中重新发起') + '</section>';
    if (turn.options.action === 'confirm-repair') return '<section class="mb-result mb-repair-confirm">' + panelHead('确认模拟重试', '仅处理本次会话关联的任务', badge('待确认', 'warning')) + '<div class="mb-repair-tasks"><span>SYNC-018</span><span>SYNC-021</span></div><p class="mb-answer-text">模拟恢复服务连接，重新发送 2 条延迟任务，然后检查队列状态。</p><div class="mb-followup-row">' + actionButton('perform-repair', '确认模拟重试', '', true) + actionButton('dismiss-repair', '暂不处理') + '</div>' + resultFooter('此操作仅更新当前会话中的模拟状态') + '</section>';
    return '<section class="mb-result mb-inspection-result">' + panelHead(turn.options.action === 'repair' ? '重试完成，已自动复检' : '系统巡检报告', (turn.options.environment === 'staging' ? '测试环境' : '生产环境') + ' · ' + checks.length + ' 项检查', badge(warnings ? '有 ' + warnings + ' 项需关注' : '全部通过', warnings ? 'warning' : 'ok')) + '<div class="mb-inspection-summary' + (!warnings ? ' mb-inspection-healthy' : '') + '"><span class="mb-health-symbol">' + I('shield-outline', 30) + '</span><div><h3>' + (warnings ? '主要链路正常，同步队列需要关注' : '检查范围内的链路均正常') + '</h3><p>已完成 ' + checks.length + ' 项检查 · ' + (checks.length - warnings) + ' 项通过 · ' + warnings + ' 项需关注</p></div></div><div class="mb-check-list">' + checks.map(function (check) { return '<div class="mb-check-row"><span class="mb-check-symbol' + (check.warning ? ' attention' : '') + '">' + I(check.warning ? 'info-outline' : 'check-outline', 15) + '</span><div><h3>' + check.title + '</h3><p>' + check.detail + '</p></div>' + badge(check.warning ? '需关注' : '通过', check.warning ? 'warning' : 'ok') + '</div>'; }).join('') + '</div>' + (turn.options.action === 'repair' ? '<div class="mb-repair-receipt">' + I('check-outline', 16) + '<span>SYNC-018 与 SYNC-021 已完成，队列积压从 2 条降为 0 条</span></div>' : '') + '<div class="mb-followup-row">' + (warnings ? actionButton('diagnose', '查看同步异常', '', true) : '') + actionButton('rerun', '重新巡检') + actionButton('edit-setup', '调整检查范围') + '</div>' + resultFooter('可操作的模拟巡检 · 不连接真实系统探针') + '</section>';
  }
  function traceResult(turn) {
    var memory = M.memoryFor(turn.options.memory);
    var user = M.userFor(memory.user);
    var steps = [['原始对话', user.name + '在 ' + memory.source + ' 中提供信息', '“' + memory.quote + '”'], ['提取与理解', '整理为' + M.types[memory.type], '关联用户：' + user.id + ' · 提取内容：' + memory.text], ['冲突与去重', '与已有记录进行比对', '未发现矛盾记录，保留来源关联'], ['写入记忆库', '保存为 ' + memory.id, '保留原话、用户与对话索引'], ['更新用户画像', '更新' + user.name + '的长期上下文', '该记录成为画像依据，可从画像反向追踪'], ['被会话召回', '在相关问题中作为回答依据', '可进入召回分析，查看筛选和排序过程']];
    return '<section class="mb-result mb-trace-result">' + panelHead('记忆链路追踪', memory.id + ' · ' + user.name, badge('6 个处理节点')) + '<div class="mb-memory-quote"><span>' + M.types[memory.type] + ' · ' + memory.date + '</span><p>' + E(memory.text) + '</p><small>点击处理节点可以查看细节</small></div><ol class="mb-trace-timeline">' + steps.map(function (step, index) { return '<li><span class="mb-trace-node">' + (index + 1) + '</span><details' + (index === 0 ? ' open' : '') + '><summary><h3>' + step[0] + '</h3>' + I('chevron-down-outline', 13) + '</summary><p>' + E(step[1]) + '</p><div class="mb-trace-node-detail">' + E(step[2]) + '</div></details></li>'; }).join('') + '</ol><div class="mb-followup-row">' + actionButton('related-profile', '查看关联用户画像', 'data-user="' + user.id + '"') + actionButton('related-recall', '验证记忆召回', 'data-user="' + user.id + '" data-query="' + E(memory.keys.slice(0, 2).join('和')) + '相关的记忆"') + '</div>' + resultFooter() + '</section>';
  }
  function recallResult(turn) {
    var matches = M.recall(turn.options);
    var user = M.userFor(turn.options.user) || users[0];
    return '<section class="mb-result mb-recall-result">' + panelHead('记忆召回分析', user.name + ' · “' + turn.options.query + '”', badge(matches.length ? '命中 ' + matches.length + ' 条' : '暂无匹配')) + '<div class="mb-recall-summary"><span>检索样本 <strong>' + M.recordsFor({ user: user.id, days: 30 }).length + ' 条</strong></span><span>最多返回 <strong>Top ' + (turn.options.topK || 3) + '</strong></span><span>相关度门槛 <strong>' + Number(turn.options.threshold == null ? .7 : turn.options.threshold).toFixed(2) + '</strong></span></div>' + ('<div class="mb-recall-matches">' + matches.map(function (match, index) { return '<article class="mb-recall-match"><div class="mb-match-rank">0' + (index + 1) + '</div><div class="mb-match-content"><div class="mb-match-meta"><span>' + match.memory.id + '</span>' + badge(M.types[match.memory.type]) + '</div><h3>' + E(match.memory.text) + '</h3><p>匹配线索：' + match.matches.join('、') + '</p><div class="mb-match-score"><span>相关度</span><div><i style="width:' + match.score * 100 + '%"></i></div><strong>' + match.score.toFixed(2) + '</strong></div><details class="mb-match-basis"><summary>查看匹配依据</summary><blockquote>“' + E(match.memory.quote) + '”</blockquote><p>先限定' + user.name + '，再按问题与记忆的关键词重合度排序，低于门槛的记录被排除。</p>' + actionButton('related-trace', '追踪来源', 'data-memory="' + match.memory.id + '"') + '</details></div></article>'; }).join('') + '</div><div class="mb-recall-explanation"><h3>本次筛选过程</h3><p>限定用户 → 对比问题线索 → 计算示例相关度 → 按门槛过滤 → 返回前 ' + (turn.options.topK || 3) + ' 条。调整条件会重新计算。</p></div>') + '<div class="mb-followup-row">' + actionButton('edit-setup', '调整问题与门槛') + actionButton('export-data', '导出召回结果') + '</div>' + resultFooter('本地关键词匹配模拟 · 相关度不代表真实向量模型输出') + '</section>';
  }
  function resultFor(turn) {
    var sceneId = activeSession.scene;
    if (sceneId === 'overview') return overviewResult(turn);
    if (sceneId === 'report') return reportResult(turn);
    if (sceneId === 'inspection') return inspectionResult(turn);
    if (sceneId === 'trace') return traceResult(turn);
    if (sceneId === 'recall') return recallResult(turn);
    return profileResult(turn);
  }
  function taskSteps(sceneId, options) {
    if (sceneId === 'inspection') {
      if (options.action === 'repair') return ['重新建立服务连接', '重试 SYNC-018 与 SYNC-021', '检查同步队列并复检'];
      if (options.action === 'diagnose') return ['读取延迟任务', '比对请求与重试日志', '定位原因和处理方式'];
      return M.inspection(options).map(function (check) { return '检查' + check.title; });
    }
    return {
      profile: ['查找用户及关联对话', '整理偏好与行为线索', '核对记忆来源，生成画像'],
      overview: ['读取所选范围的记忆', '统计类型分布与关联用户', '整理可追溯的记忆明细'],
      report: ['读取周期内的运营指标', '计算趋势与用户分层', '整理报告和行动建议'],
      trace: ['定位记忆与来源对话', '还原提取、去重和入库记录', '关联画像与召回过程'],
      recall: ['限定用户并读取记忆', '匹配问题线索，计算相关度', '应用门槛并整理排序依据']
    }[sceneId];
  }
  function progressMarkup(turn, completed) {
    var steps = taskSteps(activeSession.scene, turn.options);
    var step = completed ? steps.length : Number(turn.step) || 0;
    var stopped = turn.status === 'cancelled' || turn.status === 'paused';
    var failed = turn.status === 'failed';
    var done = completed || turn.status === 'complete';
    return '<section class="mb-task-progress' + (done ? ' is-complete' : '') + '" aria-label="任务执行进度"><div class="mb-progress-title"><span>' + (done ? I('check-outline', 15) : stopped || failed ? I('info-outline', 15) : '<span class="mb-loading-dot"></span>') + '<strong>' + (done ? '已完成 · ' + steps.length + ' 个步骤' : failed ? '未能完成本次任务' : stopped ? (turn.status === 'paused' ? '执行已暂停' : '已停止本次执行') : steps[step] || '正在整理结果') + '</strong></span>' + (done ? '' : stopped || failed ? actionButton('retry-run', failed ? '重试' : '继续执行', 'data-turn="' + turn.id + '"') : actionButton('cancel-run', '停止执行')) + '</div>' + (failed ? '<p class="mb-run-error">维护环境暂时无法连接。可以重试，或调整条件切换到其他环境。</p>' : '') + '<ol class="mb-progress-steps">' + steps.map(function (label, index) { var state = index < step ? 'done' : index === step && !done ? 'current' : ''; return '<li class="' + state + '"><span>' + (index < step ? I('check-outline', 12) : index + 1) + '</span>' + E(label) + '<small>' + (index < step ? '完成' : index === step && !done ? (stopped ? '待继续' : failed ? '连接失败' : '进行中') : '等待') + '</small></li>'; }).join('') + '</ol>' + (stopped || failed ? '<div class="mb-progress-footer">' + actionButton('edit-setup', '调整条件') + '<span>已保留输入条件，可以继续或重新设置</span></div>' : '') + '</section>';
  }
  function textReply(message, detail) {
    return '<div class="mb-text-reply"><p class="mb-reply-lead" tabindex="-1">' + E(message) + '</p>' + (detail ? '<p>' + E(detail) + '</p>' : '') + '<button class="mb-inline-edit" type="button" data-mb-action="edit-setup">修改查询</button></div>';
  }
  function plainResult(turn) {
    var sceneId = activeSession.scene;
    if (turn.kind === 'clarification') return textReply('可以继续告诉我具体的查询条件。', sceneFor(sceneId).placeholder.replace(/…$/, '') + '。点击“修改查询”可以回到输入框填写。');
    if (sceneId === 'profile' && !M.userFor(turn.options.user)) return textReply('没有找到用户 ' + turn.options.user + ' 的相关记忆，暂时无法整理画像。', '请核对用户 ID 或姓名。当前可以试试林晓（U10086）、陈晨（U10087）或周宁（U10088）。');
    if (sceneId === 'trace' && !M.memoryFor(turn.options.memory)) return textReply('没有找到记忆 ' + turn.options.memory + '。', '请核对记忆 ID，也可以从记忆总览中选择一条记录继续追踪。');
    if (sceneId === 'overview' && !M.overview(turn.options).total) return textReply('当前范围没有找到记忆。', '可以切换到当前工作区，或扩大查询周期后再试。');
    if (sceneId === 'report' && turn.options.workspace === 'empty') return textReply('这个工作区还没有运营记录，暂时无法生成报告。', '切换到当前工作区后，可以继续查看报告与用户分层。');
    if (sceneId === 'recall' && !M.recall(turn.options).length) return textReply('没有找到符合这次查询条件的记忆。', '可以降低相关度门槛，或换一个与当前用户相关的问题。');
    return '';
  }
  function turnMarkup(turn) {
    turn.options = Object.assign(optionsFor(activeSession.scene, turn.prompt || '', null, turn.options), turn.options || {});
    if (!turn.status) turn.status = 'complete';
    if (turn.status === 'running' && !busy) turn.status = 'paused';
    var plain = turn.status === 'complete' ? plainResult(turn) : '';
    var result = turn.status === 'complete' ? plain || resultFor(turn) : '';
    var thinking = turn.status === 'complete' && turn.thinking && turn.thinking.length && window.DSH_STREAM && typeof window.DSH_STREAM.thinkingMarkup === 'function'
      ? window.DSH_STREAM.thinkingMarkup(turn.thinking)
      : '';
    return '<div class="mb-conversation-turn" data-turn-id="' + E(turn.id) + '"><article class="message user-message"><div class="user-bubble">' + E(turn.prompt) + '</div></article><article class="mb-assistant-message">' + assistantIdentity() + thinking + (turn.status === 'complete' ? (plain || turn.options.action === 'confirm-repair' ? '' : '<details class="mb-completed-task"><summary>' + I('check-outline', 13) + '已完成 · 查看执行过程' + I('chevron-down-outline', 12) + '</summary>' + progressMarkup(turn, true) + '</details>') + result + (plain ? '' : '<div class="mb-result-actions">' + actionButton('edit-setup', '调整条件') + actionButton('rerun', '重新执行') + '</div>') : progressMarkup(turn, false)) + '</article></div>';
  }
  function sessionPage() {
    ensureSession();
    var scene = sceneFor(activeSession.scene);
    return '<section class="mb-page mb-session-page" data-scene="' + scene.id + '"><header class="mb-session-header"><div class="mb-session-title"><a class="mb-back-home" href="memory-system.html" aria-label="返回记忆熊工作台" title="返回记忆熊工作台">' + I('chevron-left-outline', 17) + '</a><span class="mb-session-scene-icon"><img src="assets/brand/ip/ip-memory-assistant.png" alt="" aria-hidden="true" width="36" height="36" draggable="false"></span><div><h1>' + scene.title + '</h1><p>记忆熊 <span> / </span> ' + scene.category + '</p></div></div><div class="mb-session-actions"><span class="mb-demo-badge">模拟会话</span><button class="icon-button" type="button" data-mb-action="export" aria-label="导出记忆熊会话" title="导出记忆熊会话">' + I('download-outline', 16) + '</button><button class="btn" type="button" data-mb-action="launch" data-scene="' + scene.id + '">' + I('plus-outline', 14) + '新会话</button></div></header><div class="mb-session-context"><span>' + I('database-outline', 13) + '业务数据</span><span>' + I('shield-outline', 13) + '本地模拟</span><span>' + I('new-chat-outline', 13) + '支持多轮操作与恢复</span></div><p class="mb-save-warning" id="mb-save-warning" role="alert" hidden>浏览器暂时无法保存会话，请导出记录后再离开</p><div class="mb-transcript" id="mb-transcript" aria-label="记忆熊会话记录"><div class="mb-transcript-inner">' + activeSession.turns.map(turnMarkup).join('') + '</div></div><div class="mb-session-composer">' + composer(true) + '</div></section>';
  }
  function draftKey() { return 'dsh-replica.memory-system.draft.' + (activeSession ? activeSession.id : 'home'); }
  function updateComposer() {
    var input = document.getElementById('mb-composer-input');
    if (!input) return;
    updateComposerContext();
    input.style.height = 'auto';
    input.style.height = Math.min(160, Math.max(activeSession ? 40 : 56, input.scrollHeight)) + 'px';
    input.readOnly = busy;
    input.form.querySelector('[type="submit"]').disabled = busy || !input.value.trim() || fieldTokens(input.value).length > 0;
  }
  function syncHistory() {
    var section = document.querySelector('.mb-sidebar-history');
    if (section) section.outerHTML = sidebarHistory();
  }
  function scrollToMessage(element) {
    var transcript = document.getElementById('mb-transcript');
    transcript.scrollTop = Math.max(0, transcript.scrollTop + element.getBoundingClientRect().top - transcript.getBoundingClientRect().top - 18);
  }
  function showSetup(options, notice) {
    composeTask(activeSession.scene, options || activeSession.setup || {}, notice);
  }
  function setBusy(value) {
    busy = value;
    var transcript = document.getElementById('mb-transcript');
    if (value) transcript.setAttribute('aria-busy', 'true'); else transcript.removeAttribute('aria-busy');
    document.querySelectorAll('.mb-session-page button[data-mb-action]').forEach(function (button) {
      if (button.dataset.mbAction !== 'cancel-run') button.disabled = value;
    });
    updateComposer();
  }
  function replaceTurn(turn) {
    var element = document.querySelector('[data-turn-id="' + turn.id + '"]');
    if (element) element.outerHTML = turnMarkup(turn);
  }
  function streamTurnResult(turn, onDone) {
    if (!freshTurns || !freshTurns.has(turn)) return false;
    freshTurns.delete(turn);
    if (!window.DSH_STREAM || typeof window.DSH_STREAM.streamInto !== 'function') return false;
    if (typeof window.DSH_STREAM.prefersReducedMotion === 'function' && window.DSH_STREAM.prefersReducedMotion()) return false;
    var root = document.querySelector('[data-turn-id="' + turn.id + '"]');
    if (!root) return false;
    var target = root.querySelector('.mb-result') || root.querySelector('.mb-text-reply');
    if (!target) return false;
    var transcript = document.getElementById('mb-transcript');
    if (transcript) transcript.scrollTop = transcript.scrollHeight;
    var steps = turn.status === 'complete' && turn.kind === 'clarification'
      ? ['理解你的查询条件', '检查可用数据范围与权限', '组织回复']
      : [];
    if (steps.length) {
      turn.thinking = steps.slice();
      storeSessions();
    }
    window.DSH_STREAM.streamInto(target, {
      html: target.innerHTML,
      scroll: transcript,
      thinkMs: steps.length ? 0 : 120,
      thinking: steps,
      onDone: onDone,
      onCancel: onDone
    });
    return true;
  }
  function completeRun(turn) {
    turn.status = 'complete';
    turn.step = taskSteps(activeSession.scene, turn.options).length;
    activeSession.updatedAt = Date.now();
    activeSession.setup = Object.assign({}, turn.options, { action: undefined });
    if (turn.options.action === 'repair') activeSession.repairedEnvironment = turn.options.environment;
    runningTurn = null;
    replaceTurn(turn);
    storeSessions();
    syncHistory();
    var result = document.querySelector('[data-turn-id="' + turn.id + '"] .mb-result,[data-turn-id="' + turn.id + '"] .mb-text-reply');
    if (!result) {
      setBusy(false);
      return;
    }
    var settle = function () {
      setBusy(false);
      result.classList.add('mb-result-enter');
      scrollToMessage(result.closest('.mb-conversation-turn'));
      var heading = result.querySelector('h2,.mb-reply-lead');
      if (heading) { heading.tabIndex = -1; heading.setAttribute('data-dsh-automatic-focus', ''); heading.focus({ preventScroll: true }); }
    };
    if (!streamTurnResult(turn, settle)) settle();
  }
  function beginRun(turn, resume) {
    runningTurn = turn;
    turn.status = 'running';
    if (freshTurns) freshTurns.add(turn);
    if (!resume) turn.step = 0;
    setBusy(true);
    replaceTurn(turn);
    storeSessions();
    scrollToMessage(document.querySelector('[data-turn-id="' + turn.id + '"]'));
    function advance() {
      if (!busy || runningTurn !== turn) return;
      if (activeSession.scene === 'inspection' && turn.options.environment === 'offline') {
        turn.status = 'failed';
        runningTurn = null;
        setBusy(false);
        replaceTurn(turn);
        storeSessions();
        return;
      }
      turn.step += 1;
      if (turn.step >= taskSteps(activeSession.scene, turn.options).length) { completeRun(turn); return; }
      var element = document.querySelector('[data-turn-id="' + turn.id + '"] .mb-task-progress');
      if (element) element.outerHTML = progressMarkup(turn, false);
      storeSessions();
      runTimer = setTimeout(advance, 620);
    }
    runTimer = setTimeout(advance, 620);
  }
  function stopRun() {
    if (!runningTurn) return;
    clearTimeout(runTimer);
    var turn = runningTurn;
    turn.status = 'cancelled';
    runningTurn = null;
    setBusy(false);
    replaceTurn(turn);
    storeSessions();
    document.querySelector('[data-turn-id="' + turn.id + '"] [data-mb-action="retry-run"]').focus({ preventScroll: true });
  }
  function bind() {
    composerTask = null;
    composerNotice = '';
    clearTimeout(composerMotionTimer);
    var input = document.getElementById('mb-composer-input');
    if (!input) return;
    var taskPanel = document.getElementById('mb-composer-task');
    var requestEditor = document.getElementById('mb-request-editor');
    if (taskPanel) delete taskPanel.dataset.scene;
    if (requestEditor) delete requestEditor.dataset.scene;
    input.value = D.read(draftKey(), '');
    try {
      var savedTask = JSON.parse(D.read(composerStateKey(), 'null'));
      if (savedTask && scenes.some(function (scene) { return scene.id === savedTask.scene; })) {
        var values = savedTask.values;
        if (!values) {
          values = optionsFor(savedTask.scene, input.value, activeSession && activeSession.setup);
          if (input.value.indexOf('【用户 ID 或姓名】') >= 0) values.user = '';
          if (input.value.indexOf('【记忆 ID】') >= 0) values.memory = '';
          if (input.value.indexOf('【查询问题】') >= 0) values.query = '';
        }
        composerTask = { scene: savedTask.scene, values: taskValues(savedTask.scene, values) };
        saveComposerState();
      }
    } catch (invalidTask) { composerTask = null; }
    updateComposer();
    if (!activeSession) return;
    syncHistory();
    storeSessions();
    if (activeSession.pendingPrompt) {
      var prompt = activeSession.pendingPrompt;
      var pendingOptions = activeSession.pendingOptions;
      activeSession.pendingPrompt = '';
      activeSession.pendingOptions = null;
      submitTurn(prompt, pendingOptions || undefined);
    } else {
      if (!composerTask && (!activeSession.turns.length || activeSession.setupOpen) && !input.value.trim()) composeTask(activeSession.scene, activeSession.setup);
      if (activeSession.turns.length) scrollToMessage(document.querySelector('.mb-conversation-turn:last-child'));
    }
  }
  function latestOptions() {
    if (composerTask && composerTask.scene === activeSession.scene) return composerOptions();
    if (activeSession.setupOpen) {
      var input = document.getElementById('mb-composer-input');
      return optionsFor(activeSession.scene, input ? input.value : '', activeSession.setup);
    }
    var latest = activeSession.turns[activeSession.turns.length - 1];
    return latest ? latest.options : activeSession.setup || {};
  }
  function promptFor(options) { return sentenceFor(activeSession.scene, options, false); }
  function missingConditions(sceneId, options) {
    if (sceneId === 'profile' && !options.user) return '请在输入框中补充用户 ID 或姓名';
    if (sceneId === 'trace' && !options.memory) return '请在输入框中补充要追踪的记忆 ID';
    if (sceneId === 'recall' && (!options.user || !options.query)) return !options.user && !options.query ? '请在输入框中补充查询用户和问题' : !options.user ? '请在输入框中补充查询用户' : '请在输入框中补充要查询的问题';
    if (sceneId === 'inspection' && !options.checks.length) return '请补充检查范围，例如数据库读取、同步队列或全部链路';
    return '';
  }
  function clearComposerTask() {
    composerTask = null;
    composerNotice = '';
    var editor = document.getElementById('mb-request-editor');
    if (editor) editor.dataset.scene = '';
    D.save(composerStateKey(), 'null');
  }
  function submitTurn(prompt, provided) {
    if (!activeSession || busy || !prompt.trim()) return;
    var sceneId = activeSession.scene;
    var options = optionsFor(sceneId, prompt, latestOptions(), provided);
    var input = document.getElementById('mb-composer-input');
    var missing = missingConditions(sceneId, options);
    if (!provided && fieldTokens(prompt).length || missing) {
      showSetup(options, missing || '请先补齐标记的内容后发送');
      return;
    }
    var standardize = composerTask && composerTask.scene === sceneId || !activeSession.turns.length;
    input.value = '';
    clearComposerTask();
    D.save(draftKey(), '');
    if (!provided && !standardize && sceneId === 'profile') {
      if (/沟通|表达|偏好/.test(prompt) && activeSession.turns.length) options.action = 'communication';
      if (/行为|最近|关注/.test(prompt) && !/画像|查询用户/.test(prompt)) options.action = 'activity';
    }
    if (!provided && !standardize && sceneId === 'report' && /拆解|分层|回访|新增用户/.test(prompt)) options.action = 'breakdown';
    if (!provided && !standardize && sceneId === 'inspection' && /诊断|原因/.test(prompt)) options.action = 'diagnose';
    if (!provided && !standardize && sceneId === 'inspection' && /重试|处理/.test(prompt) && !options.repaired) options.action = 'confirm-repair';
    var known = provided || sceneId === 'recall' || /查询|画像|用户|U\d|林晓|陈晨|周宁|偏好|行为|关注|沟通|表达|总览|记忆|报告|运营|增长|留存|周期|天|巡检|检查|异常|原因|重试|诊断|链路|召回|命中|为什么|依据|检索/.test(prompt);
    var turn = { id: makeId(), prompt: standardize && known ? promptFor(options) : prompt, options: options, status: known ? 'running' : 'complete', step: 0, kind: known ? 'result' : 'clarification' };
    if (freshTurns) freshTurns.add(turn);
    activeSession.setupOpen = false;
    activeSession.turns.push(turn);
    activeSession.updatedAt = Date.now();
    document.querySelector('.mb-transcript-inner').insertAdjacentHTML('beforeend', turnMarkup(turn));
    storeSessions();
    syncHistory();
    if (known && options.action !== 'confirm-repair') beginRun(turn, false);
    else {
      turn.status = 'complete';
      replaceTurn(turn);
      updateComposer();
      streamTurnResult(turn, function () {
        scrollToMessage(document.querySelector('[data-turn-id="' + turn.id + '"]'));
      });
    }
    document.querySelector('[data-turn-id="' + turn.id + '"]').classList.add('mb-turn-enter');
  }
  function turnForElement(element) {
    var container = element.closest('[data-turn-id]');
    return container ? activeSession.turns.filter(function (turn) { return turn.id === container.dataset.turnId; })[0] : null;
  }
  function downloadFile(filename, text, type) {
    var blob = new Blob([text], { type: type || 'text/markdown;charset=utf-8' });
    var link = document.createElement('a');
    link.href = URL.createObjectURL(blob); link.download = filename; link.click();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }
  function exportData(turn) {
    if (!turn) return;
    var rows;
    if (activeSession.scene === 'overview') rows = [['记忆 ID', '所属用户', '记忆类型', '记忆内容', '来源对话']].concat(M.overview(turn.options).rows.map(function (memory) { return [memory.id, M.userFor(memory.user).name, M.types[memory.type], memory.text, memory.source]; }));
    else rows = [['排名', '记忆 ID', '记忆内容', '相关度', '匹配线索']].concat(M.recall(turn.options).map(function (match, index) { return [index + 1, match.memory.id, match.memory.text, match.score, match.matches.join('、')]; }));
    var csv = '\uFEFF' + rows.map(function (row) { return row.map(function (value) { return '"' + String(value).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
    downloadFile('记忆熊-' + sceneFor(activeSession.scene).title + '.csv', csv, 'text/csv;charset=utf-8');
    D.toast('已导出当前筛选结果');
  }
  document.addEventListener('click', function (event) {
    var el = event.target.closest('[data-mb-action]');
    if (!el || el.disabled) return;
    var action = el.dataset.mbAction;
    if (action === 'compose') { composeTask(el.dataset.scene); return; }
    if (action === 'launch') { startSession(el.dataset.scene); return; }
    if (action === 'clear-composer-task') {
      var editor = document.getElementById('mb-composer-input');
      editor.value = D.read(draftKey() + '.before-task', '');
      D.save(draftKey() + '.before-task', '');
      clearComposerTask();
      saveComposerState();
      if (activeSession) { activeSession.setupOpen = false; storeSessions(); }
      updateComposer();
      if (!matchMedia('(pointer: coarse)').matches) editor.focus({ preventScroll: true });
      return;
    }
    if (!activeSession) return;
    if (action === 'cancel-run') { stopRun(); return; }
    if (busy && action !== 'export') return;
    var source = turnForElement(el);
    var options = source ? Object.assign({}, source.options) : Object.assign({}, latestOptions());
    if (action === 'edit-setup') showSetup(options);
    if (action === 'rerun') { options.action = activeSession.scene === 'inspection' ? 'inspect' : undefined; submitTurn(promptFor(options), options); }
    if (action === 'retry-run') {
      var retry = activeSession.turns.filter(function (turn) { return turn.id === el.dataset.turn; })[0];
      if (retry && ['cancelled', 'paused', 'failed'].indexOf(retry.status) >= 0) beginRun(retry, retry.status !== 'failed');
    }
    if (action === 'profile-followup') submitTurn((el.dataset.kind === 'communication' ? '分析' : '查看') + M.userFor(el.dataset.user).name + (el.dataset.kind === 'communication' ? '的沟通偏好' : '最近的行为线索'), { user: el.dataset.user, action: el.dataset.kind });
    if (action === 'period') submitTurn('生成近 ' + el.dataset.days + ' 天的运营报告。', Object.assign(options, { days: Number(el.dataset.days), action: undefined }));
    if (action === 'report-breakdown') submitTurn('拆解这份报告的活跃用户分层。', Object.assign(options, { action: 'breakdown' }));
    if (action === 'overview-type') submitTurn('查看' + M.types[el.dataset.type] + '明细。', Object.assign(options, { type: el.dataset.type }));
    if (action === 'diagnose') submitTurn('诊断这次巡检发现的同步异常。', Object.assign(options, { action: 'diagnose' }));
    if (action === 'prepare-repair') submitTurn('准备模拟重试这两条延迟任务。', Object.assign(options, { action: 'confirm-repair' }));
    if (action === 'perform-repair') {
      if (source.repairDecision) return;
      source.repairDecision = 'confirmed';
      replaceTurn(source);
      submitTurn('确认模拟重试 SYNC-018、SYNC-021，并复检同步队列。', Object.assign(options, { action: 'repair', repaired: true }));
    }
    if (action === 'dismiss-repair') {
      if (source.repairDecision) return;
      source.repairDecision = 'declined';
      replaceTurn(source);
      storeSessions();
    }
    if (action === 'related-profile') startSession('profile', '查询用户 ' + el.dataset.user + ' 的画像。');
    if (action === 'related-trace') startSession('trace', '追踪记忆 ' + el.dataset.memory + ' 的完整处理链路。');
    if (action === 'related-recall') startSession('recall', '查询用户 ' + el.dataset.user + '，分析“' + el.dataset.query + '”的召回效果。');
    if (action === 'export-data') exportData(source);
    if (action === 'export-turn') downloadFile('记忆熊-运营报告.md', '# 记忆熊运营报告\n\n业务数据\n\n' + el.closest('.mb-result').innerText);
    if (action === 'export') {
      if (busy || (window.DSH_STREAM && typeof window.DSH_STREAM.isStreaming === 'function' && window.DSH_STREAM.isStreaming())) {
        if (D.toast) D.toast('回复正在生成中，完成后即可导出完整会话');
        return;
      }
      downloadFile('记忆熊-' + activeSession.title + '.md', '# 记忆熊 · ' + activeSession.title + '\n\n工作区会话记录\n\n' + document.getElementById('mb-transcript').innerText);
    }
  });
  function handleComposerInput(event) {
    var field = event.target;
    if (field.id !== 'mb-composer-input' && !field.hasAttribute('data-mb-field')) return;
    if (field.hasAttribute('data-mb-field')) {
      if (!composerTask || busy) return;
      var key = field.dataset.mbField;
      composerTask.values[key] = key === 'checks' ? Array.from(document.querySelectorAll('[data-mb-field="checks"]:checked')).map(function (check) { return check.value; }) : field.value;
    }
    composerNotice = '';
    if (activeSession && composerTask) {
      activeSession.setup = composerOptions();
      storeSessions();
    }
    updateComposer();
    saveComposerState();
  }
  document.addEventListener('input', handleComposerInput);
  document.addEventListener('change', function (event) {
    if (event.target.matches('select[data-mb-field], input[type="checkbox"][data-mb-field]')) handleComposerInput(event);
  });
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form.hasAttribute('data-mb-composer')) return;
    event.preventDefault();
    var input = document.getElementById('mb-composer-input');
    if (busy) return;
    var options = composerTask ? composerOptions() : null;
    var errors = composerErrors();
    if (errors.length) {
      composerNotice = errors.map(function (error) { return error.message; }).join('；');
      updateComposer();
      focusComposerField();
      return;
    }
    var prompt = input.value.trim();
    if (!prompt) return;
    if (!composerTask && fieldTokens(prompt).length) {
      composerNotice = '请先补齐标记的内容后发送';
      updateComposer();
      return;
    }
    if (activeSession) submitTurn(prompt, options || undefined);
    else {
      var sceneId = composerTask ? composerTask.scene : inferScene(prompt);
      options = options || optionsFor(sceneId, prompt, null);
      var missing = missingConditions(sceneId, options);
      if (missing) { composeTask(sceneId, options, missing); return; }
      var standard = composerTask ? sentenceFor(sceneId, options, false) : prompt;
      clearComposerTask();
      D.save(draftKey(), '');
      startSession(sceneId, standard, options);
    }
  });
  document.addEventListener('keydown', function (event) {
    if ((event.target.id === 'mb-composer-input' || event.target.matches('input[data-mb-field]:not([type="checkbox"]), textarea[data-mb-field]')) && event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!busy && event.target.value.trim()) event.target.form.requestSubmit();
    }
  });
  window.addEventListener('pagehide', function () {
    clearTimeout(runTimer);
    clearTimeout(composerMotionTimer);
    if (runningTurn) {
      var turn = runningTurn;
      turn.status = 'paused';
      runningTurn = null;
      setBusy(false);
      replaceTurn(turn);
      storeSessions();
    }
  });
  DSH_PAGES['memory-system'] = { title: '记忆熊工作台', render: home };
  DSH_PAGES['memory-session'] = { title: '记忆熊场景会话', render: sessionPage };
  var publicApi = {
    modeSwitch: modeSwitch,
    sidebarHistory: sidebarHistory,
    bind: bind,
    renderHome: home,
    saveDraft: saveComposerState,
    saveComposer: saveComposerState,
    getProduct: function () { return currentProduct; },
    setProduct: function (product) {
      currentProduct = product === 'memory' ? 'memory' : 'agent';
      return currentProduct;
    }
  };
  Object.defineProperty(publicApi, 'isSystem', {
    enumerable: true,
    get: function () { return currentProduct === 'memory'; }
  });
  window.DSH_MEMORY_SYSTEM = publicApi;
}());
