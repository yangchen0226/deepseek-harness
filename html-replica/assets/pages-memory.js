(function () {
  'use strict';

  var pages = window.DSH_PAGES = window.DSH_PAGES || {};
  var esc = function (text) { return window.DSH.esc(String(text)); };
  var icon = function (name, size) { return window.DSH.icon(name, size || 16); };
  var storageKey = function (workspace) { return workspace ? 'dsh-replica-workspace-memory.' + window.DSH.read('dsh-replica-workspace', '默认工作区') : 'dsh-replica-memory'; };
  var examples = [
    { id: 'example-1', content: '回答时优先使用中文，说明保持简洁，涉及操作时给出具体步骤。', kind: '偏好', date: '2026-11-20', hits: 3 },
    { id: 'example-2', content: '项目使用 TypeScript，界面样式沿用现有的颜色、字体和间距。', kind: '事实', date: '2026-11-20', hits: 2 },
    { id: 'example-3', content: '完成界面修改后，检查桌面与窄屏下的布局和交互。', kind: '工作方式', date: '2026-11-19', hits: 1 }
  ];
  var workspaceExamples = [
    { id: 'workspace-1', content: '当前工作区用于 Super Bear 页面复刻。', kind: '事实', date: '2026-11-20', hits: 2 },
    { id: 'workspace-2', content: '页面之间通过独立 HTML 文件跳转，公用样式与图标保持一致。', kind: '项目约定', date: '2026-11-20', hits: 1 },
    { id: 'workspace-3', content: '新增文件放在独立目录，保留现有项目内容。', kind: '工作方式', date: '2026-11-19', hits: 1 }
  ];

  function getItems(workspace) {
    var saved = [];
    try {
      saved = JSON.parse(localStorage.getItem(storageKey(workspace)) || '[]');
      if (!Array.isArray(saved)) saved = [];
    } catch (unavailableLocalStorage) {
      saved = [];
    }
    return saved.concat(workspace ? workspaceExamples : examples);
  }

  function addMemory(content, workspace) {
    var text = String(content || '').trim();
    if (!text) return false;
    var saved = getItems(workspace).filter(function (item) { return item.local; });
    saved.unshift({ id: 'local-' + Date.now(), content: text, kind: '手动保存', date: new Date().toLocaleDateString('sv-SE'), hits: 0, local: true });
    try {
      localStorage.setItem(storageKey(workspace), JSON.stringify(saved));
      return true;
    } catch (unavailableLocalStorage) {
      return false;
    }
  }

  function tabs(view, workspace) {
    var items = [ ['activity', '记忆活动'], ['timeline', '时间线'], ['library', '记忆库'], ['profile', '画像'] ];
    return '<nav class="memory-tabs" aria-label="记忆视图">' + items.map(function (item) {
      var href;
      if (workspace) href = 'workspace-memory.html' + (item[0] === 'activity' ? '' : '?view=' + item[0]);
      else href = item[0] === 'library' ? 'memory-library.html' : item[0] === 'profile' ? 'memory-profile.html' : 'memory.html' + (item[0] === 'timeline' ? '?view=timeline' : '');
      return '<a href="' + href + '" class="memory-tab' + (view === item[0] ? ' active' : '') + '"' + (view === item[0] ? ' aria-current="page"' : '') + '>' + item[1] + '</a>';
    }).join('') + '</nav>';
  }

  function renderActivity(workspace) {
    var items = getItems(workspace);
    var recent = items.slice(0, 2);
    return '<div class="memory-activities">' +
      '<div class="memory-activity-intro"><button class="btn memory-ghost" data-action="memory-refresh">刷新</button>' +
      '<p>已接收表示服务接受了写入请求，提取和画像更新可能稍后完成。可刷新记忆库核对内容。</p></div>' +
      '<section class="memory-activity-section"><h2>最近一次召回</h2>' +
      '<article class="memory-activity-entry"><p class="memory-entry-date"><time datetime="2026-11-20T10:28:34+08:00">2026/11/20 10:28:34</time> · 已召回</p>' +
      '<p>自动记忆</p><p>检索问题：' + (workspace ? '这个工作区有哪些项目约定和工作方式？' : '有哪些需要遵循的回答偏好和项目约定？') + '</p>' +
      recent.map(function (item) { return '<p>' + esc(item.content) + '</p>'; }).join('') + '</article></section>' +
      '<section class="memory-activity-section"><h2>最近一次写入</h2>' +
      '<article class="memory-activity-entry"><p class="memory-entry-date"><time datetime="2026-11-20T10:26:12+08:00">2026/11/20 10:26:12</time> · 已提交，等待记忆服务处理</p>' +
      '<p>手动保存</p><p>' + esc(items[0].content) + '</p></article>' +
      '<article class="memory-activity-entry"><p class="memory-entry-date"><time datetime="2026-11-19T16:42:08+08:00">2026/11/19 16:42:08</time> · 已提交，等待记忆服务处理</p>' +
      '<p>自动记忆</p><p>' + esc(items[2] ? items[2].content : items[0].content) + '</p></article></section></div>';
  }

  function renderTimeline(workspace) {
    var items = getItems(workspace);
    return '<div class="memory-timeline"><div class="memory-timeline-toolbar"><button class="btn memory-ghost" data-action="memory-refresh">刷新</button></div>' +
      '<section class="memory-day-group"><h2>2026/11/20</h2><ol class="memory-timeline-list">' +
      '<li class="memory-timeline-entry"><div class="memory-timeline-meta"><time>10:28:34</time><span>召回</span><span class="memory-timeline-status">已召回</span><span>自动记忆</span></div><p>有哪些需要遵循的' + (workspace ? '项目约定和工作方式' : '回答偏好和项目约定') + '？</p><ul>' + items.slice(0, 2).map(function (item) { return '<li>' + esc(item.content) + '</li>'; }).join('') + '</ul></li>' +
      '<li class="memory-timeline-entry"><div class="memory-timeline-meta"><time>10:26:12</time><span>写入</span><span class="memory-timeline-status">已提交，等待记忆服务处理</span><span>手动保存</span></div><ul><li>' + esc(items[0].content) + '</li></ul></li>' +
      '</ol></section><section class="memory-day-group"><h2>2026/11/19</h2><ol class="memory-timeline-list"><li class="memory-timeline-entry"><div class="memory-timeline-meta"><time>16:42:08</time><span>写入</span><span class="memory-timeline-status">已提交，等待记忆服务处理</span><span>自动记忆</span></div><ul><li>' + esc(items[2] ? items[2].content : items[0].content) + '</li></ul></li></ol></section></div>';
  }

  function renderLibrary(workspace) {
    var items = getItems(workspace);
    var kinds = items.map(function (item) { return item.kind; }).filter(function (kind, index, values) { return values.indexOf(kind) === index; });
    return '<section class="memory-library"><div class="memory-library-filters"><label class="memory-search">' + icon('search-outline', 14) + '<input class="field" type="search" placeholder="筛选当前页记忆" aria-label="筛选当前页记忆" data-filter="memory" data-target="memory-items"></label>' +
      (workspace ? '' : '<label class="memory-kind-filter"><span>类型</span><select class="field" aria-label="记忆类型" data-memory-kind><option value="">全部类型</option>' + kinds.map(function (kind) { return '<option value="' + esc(kind) + '">' + esc(kind) + '</option>'; }).join('') + '</select></label>') + '</div>' +
      '<p class="memory-hint">筛选当前页；翻页可查看更早的记忆</p>' +
      '<div class="memory-library-toolbar"><button class="btn memory-ghost" data-action="memory-refresh">刷新</button><button class="btn memory-ghost" disabled>上一页</button><span>第 1 页</span><button class="btn memory-ghost" disabled>下一页</button></div>' +
      '<p class="memory-hint memory-count" id="memory-count">显示 ' + items.length + ' / 共 ' + items.length + ' 条</p>' +
      '<ul class="memory-library-list" id="memory-items">' + items.map(function (item) {
        return '<li class="memory-library-entry" data-search="' + esc(item.content) + '" data-memory-kind="' + esc(item.kind) + '" data-memory-id="' + esc(item.id) + '"><div class="memory-entry-body"><span class="memory-entry-text">' + esc(item.content) + '</span><span class="memory-entry-meta"><span class="memory-tag">' + esc(item.kind) + '</span><time>' + esc(item.date) + '</time>' + (item.hits ? '<span>被召回 ' + item.hits + ' 次</span>' : '') + (item.local ? '<span>本地保存</span>' : '') + '</span></div></li>';
      }).join('') + '</ul><p class="memory-hint memory-no-matches" id="memory-no-matches" hidden>没有匹配的记忆</p></section>';
  }

  function renderProfile(workspace) {
    var sections = workspace ? [
      ['工作区摘要', ['Super Bear 多页面 HTML 复刻项目。']],
      ['项目主题', ['界面布局、页面导航和常用交互。']],
      ['工作方式', ['沿用现有样式，检查桌面与窄屏的显示效果。']],
      ['约定与原则', ['在独立目录保存交付文件，保留现有项目内容。']]
    ] : [
      ['基础信息', ['使用 Super Bear 管理对话与工作区。']],
      ['偏好', ['优先使用中文，回答简洁，操作步骤明确。']],
      ['习惯与做法', ['界面修改沿用现有设计，并检查实际显示和交互。']]
    ];
    return '<div class="memory-profile"><div class="memory-profile-toolbar"><button class="btn memory-ghost" data-action="memory-profile-refresh">更新画像</button></div>' + sections.map(function (section) {
      return '<section class="memory-profile-section"><h3>' + section[0] + '</h3><ul>' + section[1].map(function (line) { return '<li>' + line + '</li>'; }).join('') + '</ul></section>';
    }).join('') + '</div>';
  }

  function renderView(view, workspace) {
    return view === 'library' ? renderLibrary(workspace) : view === 'profile' ? renderProfile(workspace) : view === 'timeline' ? renderTimeline(workspace) : renderActivity(workspace);
  }

  function renderPage(defaultView, workspace) {
    var view = defaultView;
    try {
      var requested = new URLSearchParams(location.search).get('view');
      if (['activity', 'timeline', 'library', 'profile'].indexOf(requested) >= 0) view = requested;
    } catch (invalidSearchParameters) {
      view = defaultView;
    }
    return '<main class="memory-page" data-memory-scope="' + (workspace ? 'workspace' : 'global') + '"><header class="memory-page-header"><div><h1>' + (workspace ? '工作区记忆' : '长期记忆') + '</h1><p>' + (workspace ? '仅属于这个工作区的事实、偏好和画像' : '跨工作区共享的个人记忆') + '</p></div><span class="memory-demo-label">演示数据</span></header>' +
      '<p class="memory-health"><span class="memory-health-dot"></span>本地 HTML 预览<span class="memory-health-separator">·</span>未连接记忆服务</p>' +
      (workspace ? '' : '<section class="bear-welcome" aria-labelledby="memory-welcome-title"><div class="bear-avatar">' + icon('bear-outline', 40) + '</div><div><h2 id="memory-welcome-title">把值得记住的事，留在这里</h2><p>你的偏好、习惯和项目约定，都可以在这里保存和查找。</p><span>跨工作区共享 · 保存在当前浏览器</span></div></section>') +
      '<form class="memory-composer' + (workspace ? '' : ' memory-composer-expanded') + '" data-memory-form data-workspace="' + workspace + '"><label for="memory-draft">' + (workspace ? '在此保存项目约定，仅供当前工作区使用' : '想要记住什么？') + '</label>' +
      (workspace ? '<div class="memory-composer-row"><input id="memory-draft" class="field" name="memory" maxlength="8192" placeholder="输入需要长期记住的事实或偏好" aria-label="输入需要长期记住的事实或偏好" data-memory-input><button class="btn memory-save" type="submit" data-action="memory-save" disabled>保存记忆</button></div>' : '<textarea id="memory-draft" class="field" name="memory" rows="3" maxlength="8192" placeholder="例如：回答时优先使用中文，涉及操作时给出具体步骤。" aria-label="输入需要长期记住的事实或偏好" data-memory-input></textarea><div class="memory-composer-footer"><span>保存后可在记忆库中搜索和筛选</span><button class="btn memory-save" type="submit" data-action="memory-save" disabled>保存记忆</button></div>') + '<p class="memory-save-status" role="status" hidden></p></form>' +
      tabs(view, workspace) + '<section class="memory-page-content" id="memory-view" data-memory-view="' + view + '">' + renderView(view, workspace) + '</section></main>';
  }

  pages.memory = { title: '长期记忆', render: function () { return renderPage('activity', false); } };
  pages['memory-bear'] = pages.memory;
  pages['memory-library'] = { title: '长期记忆 · 记忆库', render: function () { return renderPage('library', false); } };
  pages['memory-profile'] = { title: '长期记忆 · 画像', render: function () { return renderPage('profile', false); } };
  pages['workspace-memory'] = { title: '工作区记忆', render: function () { return renderPage('activity', true); } };
  window.DSH_MEMORY = { getItems: getItems, addMemory: addMemory, renderPage: renderPage, renderView: renderView, renderLibrary: renderLibrary };
}());
