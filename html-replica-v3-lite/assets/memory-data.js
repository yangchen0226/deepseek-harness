(function () {
  'use strict';
  var users = [
    { id: 'U10086', name: '林晓', role: '产品设计师', memories: 126, conversations: 18, days: 42, tags: ['简洁的中文表达', '关注产品体验', '偏好可视化', '先结论后细节'], summary: '关注产品设计与团队协作，习惯先看结论，再查看依据。沟通时偏好简洁的中文和直观的图表。', activity: '最近讨论了智能体工作台和记忆管理流程' },
    { id: 'U10087', name: '陈晨', role: '研发工程师', memories: 89, conversations: 12, days: 31, tags: ['关注实现细节', '喜欢代码示例', '重视性能', '偏好分步说明'], summary: '主要围绕系统架构与开发效率展开讨论。偏好有代码示例的分步说明，决策时关注性能和维护成本。', activity: '最近讨论了记忆检索的延迟与索引优化' },
    { id: 'U10088', name: '周宁', role: '用户运营', memories: 104, conversations: 24, days: 56, tags: ['关注用户增长', '偏好数据对比', '重视留存', '需要行动建议'], summary: '关注用户增长、活跃与留存，通过周期对比观察趋势。希望分析结论同时给出清晰、可执行的下一步。', activity: '最近查看了活跃用户分层与召回使用趋势' }
  ];
  var memories = [
    { id: 'M-20261120-001', user: 'U10086', type: 'preference', text: '用户偏好先看结论，再了解具体细节', quote: '先给我一个清晰的结论，再展开细节。', date: '2026-11-20 09:18', age: 0, source: 'C-0318', keys: ['偏好', '沟通', '表达', '结论', '顺序'] },
    { id: 'M-20261118-024', user: 'U10086', type: 'preference', text: '讨论复杂方案时，倾向使用图表辅助理解', quote: '这个流程可以画成图吗？我想直观地看一下。', date: '2026-11-18 15:30', age: 2, source: 'C-0304', keys: ['偏好', '图表', '可视化', '方案', '沟通'] },
    { id: 'M-20261116-008', user: 'U10086', type: 'fact', text: '习惯使用简洁的中文进行产品讨论', quote: '产品说明用中文，表达尽量简洁。', date: '2026-11-16 11:06', age: 4, source: 'C-0282', keys: ['中文', '表达', '沟通', '产品', '简洁'] },
    { id: 'M-20261120-002', user: 'U10087', type: 'fact', text: '正在优化向量索引的更新策略', quote: '今天先处理索引增量更新，目标是降低检索延迟。', date: '2026-11-20 09:12', age: 0, source: 'C-0317', keys: ['性能', '索引', '检索', '延迟', '优化'] },
    { id: 'M-20261117-012', user: 'U10087', type: 'preference', text: '技术方案需要附上可运行的代码示例', quote: '给我一个可以运行的示例，再分步说明。', date: '2026-11-17 14:05', age: 3, source: 'C-0291', keys: ['代码', '示例', '偏好', '技术', '分步'] },
    { id: 'M-20261105-006', user: 'U10087', type: 'event', text: '在架构评审中比较了两种检索方案', quote: '我们比较一下这两种方案的资源占用和响应时间。', date: '2026-11-05 10:20', age: 15, source: 'C-0210', keys: ['性能', '架构', '检索', '方案', '资源'] },
    { id: 'M-20261120-003', user: 'U10088', type: 'event', text: '本周关注活跃用户的分层变化', quote: '按新增和回访用户拆开，看看本周活跃变化。', date: '2026-11-20 08:56', age: 0, source: 'C-0315', keys: ['活跃', '用户', '增长', '分层', '本周'] },
    { id: 'M-20261119-009', user: 'U10088', type: 'preference', text: '运营分析需要周期对比和行动建议', quote: '和上一周相比有什么变化？最后给我下一步建议。', date: '2026-11-19 16:40', age: 1, source: 'C-0309', keys: ['运营', '报告', '对比', '建议', '偏好'] },
    { id: 'M-20261102-003', user: 'U10088', type: 'fact', text: '负责新用户留存与召回活动', quote: '这个月我来负责新用户留存和召回活动。', date: '2026-11-02 10:12', age: 18, source: 'C-0198', keys: ['留存', '运营', '用户', '召回', '活动'] }
  ];
  var types = { all: '全部类型', fact: '事实记忆', preference: '偏好记忆', event: '事件记忆' };
  var checks = [
    { id: 'database', title: '数据库读取', detail: '读取成功 · 12 ms' },
    { id: 'write', title: '记忆写入链路', detail: '提取、去重与入库步骤完整' },
    { id: 'search', title: '向量检索', detail: '检索成功 · 86 ms' },
    { id: 'profile', title: '用户画像', detail: '画像与来源记忆关联正常' },
    { id: 'sync', title: '同步队列', detail: '2 条任务等待超过 5 分钟' },
    { id: 'consistency', title: '数据一致性', detail: '抽样记录未发现关联缺失' }
  ];
  function userFor(value) {
    value = String(value || '').trim();
    return users.filter(function (user) { return user.id === value.toUpperCase() || user.name === value; })[0];
  }
  function memoryFor(value) { return memories.filter(function (memory) { return memory.id === String(value || '').trim().toUpperCase(); })[0]; }
  function recordsFor(options) {
    var days = Number(options.days) || 30;
    return memories.filter(function (memory) {
      return (!options.user || options.user === 'all' || memory.user === options.user) &&
        (!options.type || options.type === 'all' || memory.type === options.type) && memory.age < days;
    });
  }
  function recall(options) {
    var query = String(options.query || '').toLowerCase();
    var threshold = options.threshold == null ? .7 : Number(options.threshold);
    return recordsFor({ user: options.user || 'U10086', days: 30 }).map(function (memory, index) {
      var matches = memory.keys.filter(function (key) { return query.indexOf(key) >= 0; });
      var score = matches.length ? Math.min(.99, .76 + matches.length * .06 - index * .005) : 0;
      return { memory: memory, score: Math.round(score * 100) / 100, matches: matches };
    }).filter(function (item) { return item.matches.length && item.score >= threshold; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, Number(options.topK) || 3);
  }
  function overview(options) {
    var rows = options.workspace === 'empty' ? [] : recordsFor(options);
    return { rows: rows, total: rows.length, users: new Set(rows.map(function (row) { return row.user; })).size,
      today: rows.filter(function (row) { return row.age === 0; }).length,
      types: ['fact', 'preference', 'event'].map(function (type) { return { id: type, label: types[type], count: rows.filter(function (row) { return row.type === type; }).length }; }) };
  }
  function inspection(options) {
    var selected = options.checks || checks.map(function (check) { return check.id; });
    return checks.filter(function (check) { return selected.indexOf(check.id) >= 0; }).map(function (check) {
      return Object.assign({}, check, { warning: check.id === 'sync' && !options.repaired,
        detail: check.id === 'sync' && options.repaired ? (options.environment === 'staging' ? '同步响应正常 · 队列无积压' : '2 条延迟任务已完成 · 队列无积压') : check.detail });
    });
  }
  window.DSH_MEMORY_DATA = { users: users, memories: memories, types: types, checks: checks, userFor: userFor, memoryFor: memoryFor, recordsFor: recordsFor, recall: recall, overview: overview, inspection: inspection };
}());
