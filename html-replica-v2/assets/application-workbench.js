(function () {
  'use strict';
  var D = window.DSH || {};
  var E = D.esc || function (value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var I = D.icon || function () { return ''; };
  var params = new URLSearchParams(location.search);
  var mode = params.get('mode');
  var active = mode === 'app-run' || mode === 'app-builder';
  var newDraftRequested = mode === 'app-builder' && params.get('draft') === 'new' && !params.get('draftId');
  var bound = false;
  var handling = false;
  var testing = {};
  var publishing = {};
  var systemTemplates = {
    'recruitment-suite': {
      name: '招聘评估系统', modules: ['招聘总览', '候选人', '岗位', '评分规则'], businessObjects: ['候选人档案', '简历附件', '岗位', '评估记录'],
      workflow: '上传简历 → 关联岗位 → 评分评估 → 人工复核 → 更新候选人状态',
      prompt: '搭建一个招聘评估系统，供招聘团队使用。包含招聘总览、候选人、岗位和评分规则；支持上传简历、按岗位评分、人工复核并持续跟踪候选人状态。',
      placeholder: '描述招聘岗位、简历评估规则和候选人流转流程', icon: 'deliver-doc', tone: 'purple'
    },
    'crm-suite': {
      name: '客户关系管理CRM', modules: ['销售总览', '客户', '商机', '跟进'], businessObjects: ['客户档案', '联系人', '商机', '跟进记录'],
      workflow: '新建客户 → 创建商机 → 记录跟进 → 推进销售阶段 → 查看销售汇总',
      prompt: '搭建一个客户关系管理CRM，供销售团队使用。包含销售总览、客户、商机和跟进模块；支持客户建档、商机阶段流转、跟进记录和销售数据汇总。',
      placeholder: '描述客户字段、商机阶段、跟进规则和销售报表', icon: 'target-outline', tone: 'blue'
    },
    'testing-platform': {
      name: '自动测试平台', modules: ['质量总览', '用例', '计划', '执行', '缺陷'], businessObjects: ['测试用例', '测试计划', '执行记录', '缺陷'],
      workflow: '维护用例 → 编排计划 → 选择环境并执行 → 查看报告 → 登记并跟踪缺陷',
      prompt: '搭建一个自动测试平台，供研发和测试团队使用。包含质量总览、用例、计划、执行和缺陷模块；支持编排测试计划、查看执行报告，并跟踪失败用例和缺陷。',
      placeholder: '描述测试对象、用例类型、执行流程和缺陷管理要求', icon: 'gauge-outline', tone: 'blue'
    }
  };
  var suggestedTemplate = systemTemplates[params.get('template')] ? params.get('template') : '';
  var appNames = {
    'customer-profile': { name: '客户画像助手', version: 'v1.4.0', description: '基于多源数据自动生成客户画像，支持分群与洞察。', scope: '市场与销售团队', tone: 'blue', icon: 'bear-outline' },
    'operations-report': { name: '运营报告助手', version: 'v1.3.2', description: '自动汇总关键运营数据，生成周报、月报等报告。', scope: '运营团队', tone: 'blue', icon: 'gauge-outline' },
    'sales-lead-analysis': { name: '销售线索分析', version: 'v1.2.1', description: '分析销售线索质量与转化趋势，辅助销售决策。', scope: '销售团队', tone: 'purple', icon: 'target-outline' },
    'contract-review': { name: '合同审阅助手', version: 'v1.1.0', description: '自动审阅合同文本，识别风险条款并给出建议。', scope: '全公司', tone: 'orange', icon: 'deliver-doc' },
    'meeting-notes': { name: '会议纪要整理', version: 'v1.1.6', description: '将会议录音或会议内容自动整理为结构化纪要。', scope: '全公司', tone: 'blue', icon: 'calendar-outline' },
    'knowledge-qa': { name: '知识问答助手', version: 'v0.9.0', description: '基于企业知识库提供精准问答与资料推荐。', scope: '知识管理团队', tone: 'purple', icon: 'browse-outline' }
  };
  var builtinDrafts = {
    'draft-recruitment-ops': { id: 'draft-recruitment-ops', name: '招聘评估系统·运营岗', description: '面向运营岗位的简历上传、岗位评分、人工复核与候选人流程管理。', version: 'v0.1.0', creator: '张帆', department: '市场部', scope: '人力资源团队', tone: 'purple', icon: 'deliver-doc', type: 'recruitment-suite', uiTemplate: 'recruitment-suite', modules: systemTemplates['recruitment-suite'].modules.slice(), businessObjects: systemTemplates['recruitment-suite'].businessObjects.slice(), workflow: systemTemplates['recruitment-suite'].workflow, revision: 1 },
    'draft-testing-mobile': { id: 'draft-testing-mobile', name: '移动端自动测试平台', description: '面向移动端业务的用例、测试计划、执行报告与缺陷协作系统。', version: 'v0.1.0', creator: '张帆', department: '研发效能部', scope: '质量保障团队', tone: 'blue', icon: 'gauge-outline', type: 'testing-platform', uiTemplate: 'testing-platform', modules: systemTemplates['testing-platform'].modules.slice(), businessObjects: systemTemplates['testing-platform'].businessObjects.slice(), workflow: systemTemplates['testing-platform'].workflow, revision: 1 },
    'knowledge-qa': { id: 'knowledge-qa', name: '知识问答助手', description: '基于企业知识库提供精准问答与资料推荐。', version: 'v0.9.0', creator: '张帆', department: '知识管理部', scope: '知识管理团队', tone: 'purple', icon: 'browse-outline', type: 'knowledge-qa' },
    'data-dictionary': { id: 'data-dictionary', name: '数据字典查询', description: '用自然语言查询业务指标、口径及数据来源。', version: 'v0.4.0', creator: '周启', department: '数据平台部', scope: '数据团队', tone: 'slate', icon: 'database-outline', type: 'data-dictionary' }
  };
  var chatKey = 'dsh-replica-chat-' + mode + '-' + (params.get('app') || params.get('draft') || 'new');
  var draftKey = 'dsh-replica-application-drafts';
  var publishedKey = 'dsh-replica-application-published';
  var currentDraftKey = 'dsh-replica-application-builder-current';
  var app = resolveApp(params.get('app'));
  var draftId = params.get('draftId') || (params.get('draft') && params.get('draft') !== 'new' ? params.get('draft') : null);
  var currentDraft = null;
  var builderStep = 'idea';

  function clone(value) { return value == null ? value : JSON.parse(JSON.stringify(value)); }
  function now() { return new Date().toISOString(); }
  function uid(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function readJSON(key, fallback) { try { var value = JSON.parse(D && D.read ? D.read(key, 'null') : 'null'); return Array.isArray(value) ? value : fallback; } catch (error) { return fallback; } }
  function writeJSON(key, value) {
    if (!D || typeof D.save !== 'function') return false;
    return D.save(key, JSON.stringify(value)) !== false;
  }
  function saveText(key, value) {
    if (!D || typeof D.save !== 'function') return false;
    return D.save(key, String(value == null ? '' : value)) !== false;
  }
  function publishedApp(id) {
    if (!id) return null;
    return readJSON(publishedKey, []).filter(function (item) { return item && String(item.id) === String(id); })[0] || null;
  }
  function resolveApp(id) {
    var preset = id && appNames[id] ? appNames[id] : null;
    var stored = publishedApp(id);
    var base = preset || { name: '企业应用', version: params.get('version') || 'v1.0.0', description: '通过 Chat 搭建、通过业务页面使用的企业数字化应用。', scope: '全公司', tone: 'blue', icon: 'apps-add-outline' };
    return Object.assign({}, base, stored || {}, { id: id || base.id || 'application' });
  }
  function readCurrentDraftId() {
    var value = D && D.read ? D.read(currentDraftKey, '') : '';
    if (!value) return null;
    try {
      var parsed = JSON.parse(value);
      return parsed && parsed.id ? String(parsed.id) : String(value);
    } catch (invalidMarker) { return String(value); }
  }
  function loadDraft() {
    if (mode !== 'app-builder' || newDraftRequested) return;
    var id = draftId || readCurrentDraftId();
    if (!id) return;
    var record = publishedApp(id) || readJSON(draftKey, []).filter(function (item) { return item && String(item.id) === String(id); })[0];
    if (!record && builtinDrafts[id]) record = Object.assign({}, builtinDrafts[id], { status: 'draft', tab: 'draft', tested: false, updatedAt: now(), chatKey: builderChatKey(id) });
    if (!record) return;
    currentDraft = clone(record);
    draftId = record.id;
    builderStep = record.status === 'published' ? 'published' : record.tested ? 'tested' : 'draft';
    chatKey = record.chatKey || builderChatKey(record.id);
  }
  loadDraft();
  function namedSystemType(value) {
    var text = String(value || '').toLowerCase();
    if (/recruitment-suite|招聘(?:评估|管理)?(?:系统|平台)|简历(?:评估|筛选)(?:系统|平台)/.test(text)) return 'recruitment-suite';
    if (/crm-suite|\bcrm\b|客户关系|(?:客户|销售)管理(?:系统|平台)/.test(text)) return 'crm-suite';
    if (/testing-platform|自动测试|测试(?:管理|执行|用例)?(?:平台|系统)/.test(text)) return 'testing-platform';
    return '';
  }
  function systemType(value) {
    var text = String(value || '').toLowerCase();
    var named = namedSystemType(text);
    if (named) return named;
    if (/简历|招聘|候选人/.test(text)) return 'recruitment-suite';
    if (/客户管理|销售管理|销售管道|商机/.test(text)) return 'crm-suite';
    if (/测试用例/.test(text)) return 'testing-platform';
    return '';
  }
  function legacyAppType(value) {
    var text = String(value || '').toLowerCase();
    if (/operations-report|运营报告|运营周报|运营|周报|月报/.test(text)) return 'operations-report';
    if (/sales-lead-analysis|销售线索|线索分析|销售/.test(text)) return 'sales-lead-analysis';
    if (/contract-review|合同审阅|合同|法务|条款/.test(text)) return 'contract-review';
    if (/meeting-notes|会议纪要|会议|录音/.test(text)) return 'meeting-notes';
    if (/knowledge-qa|知识问答|知识库|制度|资料/.test(text)) return 'knowledge-qa';
    if (/customer-profile|客户画像|画像|客户/.test(text)) return 'customer-profile';
    return '';
  }
  function appType(value) { return systemType(value) || legacyAppType(value); }
  function requestedSystemSwitch(value) {
    var text = String(value || '').toLowerCase();
    var target = text.match(/(?:切换(?:到|成|为)?|改成|改为|更换(?:为|成)?|替换(?:为|成)?|重新(?:搭建|创建|生成|做)|改做)(?:一个|一套|个)?\s*([^，。；;\n]+)/) || text.match(/^\s*(?:(?:请|帮我|现在)\s*)?(?:搭建|创建|生成)(?:一个|一套|个)?\s*([^，。；;\n]+)/);
    return target ? namedSystemType(target[1]) : '';
  }
  function typeForApp(record) {
    if (!record) return '';
    return appType(record.uiTemplate || record.type || record.kind || record.appType) || appType([record.id, record.name, record.description].join(' '));
  }
  function toast(text) { if (D.toast) D.toast(text); }
  function builderBusy() {
    return mode === 'app-builder' && (handling || Object.keys(testing).some(function (id) { return testing[id]; }) || Object.keys(publishing).some(function (id) { return publishing[id]; }));
  }
  function syncComposer() {
    if (mode !== 'app-builder') return;
    var input = document.getElementById('composer-input');
    var button = input && input.form && input.form.querySelector('.send-button');
    if (!button) return;
    var busy = builderBusy();
    button.disabled = busy || !input.value.trim();
    button.setAttribute('aria-busy', String(busy));
    button.setAttribute('aria-label', busy ? '正在处理系统草案' : '发送消息');
    button.title = busy ? '正在处理系统草案，可继续编辑' : '发送消息';
  }
  function appMark(size) {
    if (app.icon === 'bear-outline' && D.fish) return D.fish(size || 24, 'assistant');
    return I(app.icon, size || 17);
  }
  function contextHTML() {
    if (mode === 'app-builder') return '<div class="application-workbench-context" data-workbench-context><span class="application-workbench-mark">' + I('apps-add-outline', 17) + '</span><span><strong>' + E(currentDraft ? (currentDraft.status === 'published' ? '已发布 · ' : '继续搭建 · ') + currentDraft.name : '应用搭建工作台') + '</strong><span class="application-workbench-version"> · ' + E(currentDraft ? currentDraft.version : '新建草案') + '</span></span><a class="application-workbench-return" href="application-center.html">返回应用中心</a></div>';
    return '<div class="application-workbench-context" data-workbench-context><span class="application-workbench-mark">' + appMark(25) + '</span><span><strong>' + E(app.name) + '</strong><span class="application-workbench-version"> · ' + E(app.version) + '</span></span><a class="application-workbench-return" href="application-center.html">返回应用中心</a></div>';
  }
  function assistantHTML(html) { return '<article class="message assistant-message"><div class="assistant-identity">' + (D.fish ? D.fish(22, 'assistant') : I('apps-add-outline', 17)) + '<span>' + (mode === 'app-builder' ? '应用搭建助手' : E(app.name)) + '</span></div><div class="assistant-content">' + html + '</div><div class="message-actions">' + actionButton('copy-outline', '复制回复', 'copy-message') + '</div></article>'; }
  function userHTML(text, attachments) {
    if (!text && !(attachments && attachments.length)) return '';
    var files = attachments && attachments.length ? '<div class="sent-attachments">' + attachments.map(function (name) { return '<span>' + I('paperclip-outline', 12) + E(name) + '</span>'; }).join('') + '</div>' : '';
    return '<article class="message user-message"><div class="user-bubble">' + E(text).replace(/\n/g, '<br>') + files + '</div></article>';
  }
  function actionButton(icon, label, action) { return '<button class="icon-button" type="button" title="' + E(label) + '" aria-label="' + E(label) + '" data-workbench-action="' + action + '">' + I(icon, 16) + '</button>'; }
  function resultCard(title, body) { return '<div class="application-workbench-result"><h3>' + E(title) + '</h3>' + body + '</div>'; }
  function metrics(items) { return '<div class="workbench-metric-grid">' + items.map(function (item) { return '<div class="workbench-metric"><b>' + E(item[0]) + '</b><span>' + E(item[1]) + '</span></div>'; }).join('') + '</div>'; }
  function mockReply(type, text) {
    if (type === 'operations-report') return '<p>已按“' + E(text) + '”整理本周运营概览，先给你一版可编辑结果。</p>' + resultCard('运营周报 · 本地样例', '<p>本周活跃用户环比增长，线索转化和内容触达保持稳定。</p>' + metrics([['12,480', '活跃用户'], ['+18.6%', '线索转化'], ['86%', '目标完成度']]) + '<p class="application-workbench-notice">数据来自内置演示样例，未连接企业数据源</p>');
    if (type === 'sales-lead-analysis') return '<p>我先筛选了近 30 天线索，下面是需要销售团队优先跟进的样例。</p>' + resultCard('线索优先级', '<table><thead><tr><th>客户</th><th>阶段</th><th>建议</th></tr></thead><tbody><tr><td>华东零售集团</td><td>A 级</td><td>安排方案沟通</td></tr><tr><td>星河科技</td><td>B 级</td><td>补充行业案例</td></tr></tbody></table>');
    if (type === 'contract-review') return '<p>已完成合同文本的本地规则检查，发现 2 处需要人工确认的条款。</p>' + resultCard('审阅结果', '<ul><li>付款节点缺少逾期处理约定</li><li>服务范围定义较宽，建议补充验收标准</li></ul><p class="application-workbench-notice">结果仅供内部预审，不能替代法务意见</p>');
    if (type === 'meeting-notes') return '<p>已将会议内容整理为结构化纪要，重点事项和负责人如下。</p>' + resultCard('会议纪要 · 本地样例', '<ul><li>产品：下周完成应用中心筛选联调</li><li>运营：周五前补充数据口径</li><li>负责人：张帆 · 截止本周五</li></ul>');
    if (type === 'knowledge-qa') return '<p>我在当前演示知识库中找到 3 条相关资料，先汇总最相关的结论。</p>' + resultCard('知识库回答', '<p>应用发布需要先完成本地测试，并确认创建人、部门和适用范围后才能进入企业应用列表。</p><p class="application-workbench-notice">来源：应用发布规范 v2.1 · 知识库样例</p>');
    if (type === 'customer-profile') return '<p>已根据你的描述生成一份客户画像摘要。</p>' + resultCard('客户画像 · 本地样例', '<p>目标客户集中在华东地区的中型零售企业，近期关注销售效率和数据协同。</p>' + metrics([['126', '匹配客户'], ['68%', '高意向占比'], ['3', '推荐分群']]) + '<p class="application-workbench-notice">数据来自内置演示样例，未连接企业数据源</p>');
    return '';
  }
  function runReply(text) {
    var byApp = mockReply(typeForApp(app), text);
    return byApp || mockReply(appType(text), text) || mockReply('customer-profile', text);
  }
  function baseDraft(text) {
    var clean = text.replace(/[。！!]+$/, '');
    var type = namedSystemType(clean) || suggestedTemplate || systemType(clean) || legacyAppType(clean) || 'general';
    var template = systemTemplates[type];
    var names = { 'customer-profile': '客户画像助手', 'operations-report': '运营报告助手', 'sales-lead-analysis': '销售线索助手', 'contract-review': '合同审阅助手', 'meeting-notes': '会议纪要整理', 'knowledge-qa': '知识问答助手', general: '企业数字化应用' };
    if (template) names[type] = template.name;
    var name = names[type] || names.general;
    var description = clean.length > 58 ? clean.slice(0, 58) + '…' : clean;
    var id = uid('app');
    return { id: id, name: name, description: description || '通过会话搭建的企业数字化应用', creator: '张帆', department: '市场部', version: 'v1.0.0', scope: '全公司', status: 'draft', tab: 'draft', icon: template ? template.icon : 'apps-add-outline', tone: template ? template.tone : 'blue', type: type, uiTemplate: type, modules: template ? template.modules.slice() : [], businessObjects: template ? template.businessObjects.slice() : [], workflow: template ? template.workflow : '', requirements: clean, revision: 1, updatedAt: now(), tested: false, chatKey: builderChatKey(id) };
  }
  function builderChatKey(id) { return 'dsh-replica-chat-app-builder-' + id; }
  function updateBuilderRoute(id) {
    params.set('draft', id); params.delete('draftId');
    if (window.history && typeof window.history.replaceState === 'function') {
      try { window.history.replaceState(null, '', location.pathname + '?' + params.toString() + location.hash); } catch (unavailableHistory) { /* The saved draft remains available from the application center. */ }
    }
  }
  function saveDraft(record) {
    var previousHistory = history();
    var nextChatKey = record.chatKey || builderChatKey(record.id);
    if (chatKey !== nextChatKey && previousHistory.length && !writeJSON(nextChatKey, previousHistory)) return false;
    var previous = readJSON(draftKey, []);
    var list = previous.filter(function (item) { return item.id !== record.id; }); list.unshift(record);
    if (!writeJSON(draftKey, list.slice(0, 50))) return false;
    if (!saveText(currentDraftKey, record.id)) { writeJSON(draftKey, previous); return false; }
    currentDraft = clone(record); draftId = record.id; chatKey = nextChatKey; newDraftRequested = false;
    updateBuilderRoute(record.id); bindContext(); return true;
  }
  function savePublished(record) {
    var list = readJSON(publishedKey, []).filter(function (item) { return item.id !== record.id; }); list.unshift(record);
    return writeJSON(publishedKey, list.slice(0, 50));
  }
  function draftCard(record) {
    var tested = Boolean(record.tested);
    var published = record.status === 'published';
    var template = systemTemplates[typeForApp(record)];
    var summary = template ? '<p>系统模块：' + E((record.modules || template.modules).join(' / ')) + '</p><p>业务对象：' + E((record.businessObjects || template.businessObjects).join('、')) + '</p><p>主要流程：' + E(record.workflow || template.workflow) + '</p><p class="application-workbench-notice">独立业务系统 UI · 本地样例数据；文件解析、企业数据同步和自动执行服务尚未接入</p>' : '';
    var action = published ? '<a class="btn btn-primary" href="application-run.html?app=' + encodeURIComponent(record.id) + '&version=' + encodeURIComponent(record.version) + '">打开应用</a><span class="application-workbench-published-label">已发布到企业应用</span>' : tested ? '<button class="btn btn-primary" type="button" data-workbench-action="publish-draft" data-draft-id="' + E(record.id) + '">演示发布到企业应用</button><a class="btn btn-outline" href="application-run.html?draft=' + encodeURIComponent(record.id) + '&preview=1&version=' + encodeURIComponent(record.version) + '">预览系统页面</a>' : '<button class="btn btn-primary" type="button" data-workbench-action="test-draft" data-draft-id="' + E(record.id) + '">准备页面流程演示</button>';
    return '<div class="application-workbench-draft-card" data-workbench-draft-card="' + E(record.id) + '"><div class="workbench-draft-head"><span class="workbench-draft-icon">' + I(record.icon, 18) + '</span><div><h3>' + E(record.name) + '</h3><div class="workbench-draft-meta"><span><b>版本</b> ' + E(record.version) + '</span><span><b>创建人</b> ' + E(record.creator) + '</span><span><b>修订</b> r' + E(record.revision || 1) + '</span></div></div><span class="workbench-draft-status">' + (published ? '已发布' : tested ? '演示就绪' : '草稿') + '</span></div><p>' + E(record.description) + '</p>' + summary + '<div class="application-workbench-actions">' + action + '<a class="btn btn-outline" href="application-center.html' + (published ? '?tab=enterprise' : '?tab=draft') + '">' + (published ? '查看企业应用' : '查看我的草稿') + '</a></div></div>';
  }
  function builderReply(text) {
    if (builderStep === 'published' || (currentDraft && currentDraft.status === 'published')) {
      return '<p>这个应用已经发布到企业应用平台。如需继续迭代，请从应用中心创建一个新的草案。</p>' + resultCard('已发布应用', draftCard(currentDraft));
    }
    if (!currentDraft) {
      var created = baseDraft(text);
      if (!saveDraft(created)) return '<p class="application-workbench-save-warning">应用草案未能保存到当前浏览器，请检查存储空间后重试。</p>';
      builderStep = 'draft'; return '<p>已将需求整理为系统草案。请确认业务模块、数据对象和主要流程，再准备页面流程演示；需求仍可在下方继续补充。</p>' + resultCard('已生成系统草案', draftCard(currentDraft));
    }
    var updated = clone(currentDraft);
    var revisedType = requestedSystemSwitch(text);
    var revisedTemplate = systemTemplates[revisedType];
    if (revisedTemplate && revisedType !== typeForApp(updated)) {
      updated.type = revisedType; updated.uiTemplate = revisedType; updated.name = revisedTemplate.name;
      updated.modules = revisedTemplate.modules.slice(); updated.businessObjects = revisedTemplate.businessObjects.slice(); updated.workflow = revisedTemplate.workflow;
      updated.icon = revisedTemplate.icon; updated.tone = revisedTemplate.tone;
    }
    updated.requirements = (updated.requirements ? updated.requirements + '\n' : '') + text;
    updated.description = text.length > 58 ? text.slice(0, 58) + '…' : text; updated.updatedAt = now();
    updated.revision = (updated.revision || 1) + 1; updated.tested = false;
    if (!saveDraft(updated)) return '<p class="application-workbench-save-warning">草案更新未保存，请检查浏览器存储设置后重试。</p>';
    builderStep = 'draft';
    return '<p>已保存本轮需求并生成新修订。请重新准备页面流程演示，检查系统模块、业务记录和状态流转后再演示发布。</p>' + resultCard('系统草案已更新', draftCard(currentDraft));
  }
  function history() { if (newDraftRequested && !currentDraft) return []; var value = D.read(chatKey, ''); try { var list = JSON.parse(value); return Array.isArray(list) ? list : []; } catch (error) { return []; } }
  function saveHistory(list) { return writeJSON(chatKey, list); }
  function appendConversation(user, html, attachments) { var transcript = document.getElementById('chat-transcript'); if (!transcript) return; transcript.insertAdjacentHTML('beforeend', userHTML(user, attachments) + assistantHTML(html)); transcript.scrollTop = transcript.scrollHeight; }
  function restoreHistory() {
    var transcript = document.getElementById('chat-transcript');
    if (!transcript) return;
    var list = history();
    var customRun = mode === 'app-run' && !appNames[params.get('app')] && app.id !== 'application';
    if (list.length) transcript.innerHTML = list.map(function (turn) { return userHTML(turn.user, turn.attachments) + assistantHTML(turn.html); }).join('');
    else if (customRun) transcript.innerHTML = initialHistory().map(function (turn) { return userHTML(turn.user) + assistantHTML(turn.html); }).join('');
    else if (mode === 'app-builder') transcript.innerHTML = initialHistory().map(function (turn) { return userHTML(turn.user) + assistantHTML(turn.html); }).join('');
    if (mode === 'app-builder' && currentDraft) {
      var cards = transcript.querySelectorAll('[data-workbench-draft-card]');
      var restored = Array.prototype.some.call(cards, function (card) { return card.dataset.workbenchDraftCard === String(currentDraft.id); });
      if (!restored) {
        var message = currentDraft.status === 'published' ? '这个应用已完成本地演示发布，可以打开系统页面。' : currentDraft.tested ? '已恢复页面演示就绪的系统草案，可以预览业务流程并确认演示发布。' : '已恢复系统草案，可以继续补充模块、数据字段和操作流程。';
        transcript.insertAdjacentHTML('beforeend', assistantHTML('<p>' + message + '</p>' + resultCard(currentDraft.status === 'published' ? '已发布应用' : '已恢复草案', draftCard(currentDraft))));
      }
      refreshDraftCards(currentDraft);
    }
    transcript.scrollTop = transcript.scrollHeight;
  }
  function restoreAction(id) {
    document.querySelectorAll('[data-draft-id="' + E(id) + '"]').forEach(function (button) { button.disabled = false; button.removeAttribute('aria-busy'); });
  }
  function appendPending(user, label, attachments) {
    var transcript = document.getElementById('chat-transcript'); if (!transcript) return null;
    var id = 'workbench-pending-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    transcript.insertAdjacentHTML('beforeend', userHTML(user, attachments) + '<article class="message assistant-message" id="' + id + '"><div class="assistant-identity">' + (D.fish ? D.fish(22, 'assistant') : I('apps-add-outline', 17)) + '<span>' + (mode === 'app-builder' ? '应用搭建助手' : E(app.name)) + '</span></div><div class="assistant-content"><div class="application-workbench-loading" role="status"><span class="application-workbench-spinner" aria-hidden="true"></span>' + E(label) + '</div></div></article>');
    transcript.scrollTop = transcript.scrollHeight; return id;
  }
  function replacePending(id, html) {
    var pending = id && document.getElementById(id); if (pending) pending.outerHTML = assistantHTML(html);
    var transcript = document.getElementById('chat-transcript'); if (transcript) transcript.scrollTop = transcript.scrollHeight;
  }
  function refreshDraftCards(record) {
    document.querySelectorAll('[data-workbench-draft-card="' + E(record.id) + '"]').forEach(function (card) { card.outerHTML = draftCard(record); });
  }
  function historyWarning(html) { return html + '<p class="application-workbench-save-warning">这条会话未能保存，刷新后可能无法恢复；应用数据仍以实际保存结果为准。</p>'; }
  function builderIntroduction() {
    var template = systemTemplates[suggestedTemplate];
    var intro = '<p>在这里通过 Chat 搭建企业数字化系统。请描述使用者、业务模块、数据对象和操作流程；成品将拥有独立的总览、业务列表、表单与详情页面。</p>';
    if (template) intro += '<p>当前参考方向：<strong>' + E(template.name) + '</strong>。建议模块为' + E(template.modules.join('、')) + '，你可以调整后再发送需求。</p>';
    else intro += '<p>可以从以下系统开始，点击建议会将需求放入下方编辑框，你可以先修改再发送。</p>';
    var keys = template ? [suggestedTemplate] : Object.keys(systemTemplates);
    return intro + '<div class="application-workbench-actions">' + keys.map(function (type) { return '<button class="btn btn-outline" type="button" data-workbench-action="system-suggestion" data-system-template="' + type + '">' + E(systemTemplates[type].name) + '</button>'; }).join('') + '</div><p class="application-workbench-notice">本地原型演示页面与流程；上传文件不会被真实解析，也不会连接生产系统或执行自动化测试</p>';
  }
  function initialHistory() { if (mode === 'app-builder') return [{ user: '', html: builderIntroduction() }]; return [{ user: '打开' + app.name, html: '<p>已进入 <strong>' + E(app.name) + '</strong> 工作台，当前版本 ' + E(app.version) + '。</p><p>告诉我你想完成的任务，我会先用本地演示数据生成一版结果。</p>' }]; }
  function submit(message, attachments) {
    if (!active || handling || builderBusy()) return false;
    handling = true;
    var input = document.getElementById('composer-input'); if (input) { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); }
    syncComposer();
    var pendingId = appendPending(message, mode === 'app-builder' ? '正在生成应用草案…' : '正在整理结果…', attachments);
    window.setTimeout(function () {
      var list = history(); if (!list.length) list = initialHistory();
      var html = mode === 'app-builder' ? builderReply(message) : runReply(message);
      list.push({ user: message, html: html, attachments: attachments || [], at: now() });
      if (!saveHistory(list)) html = historyWarning(html);
      replacePending(pendingId, html); handling = false; syncComposer();
    }, 300);
    return true;
  }
  function testDraft(id) {
    if (testing[id] || publishing[id] || builderBusy()) { restoreAction(id); return; }
    var published = publishedApp(id);
    if (published) { currentDraft = clone(published); builderStep = 'published'; refreshDraftCards(currentDraft); bindContext(); return; }
    if (!currentDraft || currentDraft.id !== id) currentDraft = readJSON(draftKey, []).filter(function (item) { return item.id === id; })[0];
    if (!currentDraft || currentDraft.status === 'published') { restoreAction(id); return; }
    testing[id] = true;
    syncComposer();
    var pendingId = appendPending('准备页面流程演示', '正在准备系统页面与本地样例数据…');
    window.setTimeout(function () {
      var updated = clone(currentDraft); updated.tested = true; updated.updatedAt = now(); updated.status = 'draft';
      var html;
      if (!saveDraft(updated)) { html = '<p class="application-workbench-save-warning">页面流程演示未能保存，请稍后重试。</p>'; restoreAction(id); }
      else {
        builderStep = 'tested';
        var template = systemTemplates[typeForApp(currentDraft)];
        html = '<p>系统页面流程演示已准备好，请进入预览检查业务页面和操作状态。</p>' + resultCard('页面流程演示 · 本地 Mock', '<ul><li>页面模块：' + E(template ? template.modules.join(' / ') : '业务总览、记录与详情') + '</li><li>业务记录与状态：使用内置样例</li><li>数据修改：仅演示本地界面流程</li></ul><p class="application-workbench-notice">这一步没有执行真实模型测试、简历解析或自动测试任务，也没有连接生产环境。请点击“预览系统页面”，确认页面演示后再演示发布。</p>');
        refreshDraftCards(currentDraft); toast('页面流程演示已就绪');
      }
      var list = history(); list.push({ user: '准备页面流程演示', html: html, at: now() });
      if (!saveHistory(list)) html = historyWarning(html);
      replacePending(pendingId, html); testing[id] = false; syncComposer();
    }, 300);
  }
  function publishDraft(id) {
    if (testing[id] || publishing[id] || builderBusy()) { restoreAction(id); return; }
    var published = publishedApp(id);
    if (published) { currentDraft = clone(published); builderStep = 'published'; refreshDraftCards(currentDraft); bindContext(); toast('该应用已经发布'); return; }
    var list = readJSON(draftKey, []); var record = list.filter(function (item) { return item.id === id; })[0] || currentDraft;
    if (!record) { restoreAction(id); return; }
    if (record.status === 'published') { refreshDraftCards(record); toast('该应用已经发布'); return; }
    if (!record.tested) { toast('请先准备并预览页面流程演示'); restoreAction(id); return; }
    publishing[id] = true;
    syncComposer();
    var pendingId = appendPending('发布应用到企业应用', '正在发布应用…');
    window.setTimeout(function () {
      var previousPublished = readJSON(publishedKey, []);
      var previousDrafts = list.slice();
      var publishedRecord = clone(record); publishedRecord.status = 'published'; publishedRecord.tab = 'enterprise'; publishedRecord.version = publishedRecord.version || 'v1.0.0'; publishedRecord.updatedAt = now(); delete publishedRecord.tested;
      var html;
      if (!savePublished(publishedRecord) || !writeJSON(draftKey, list.filter(function (item) { return item.id !== id; })) || !saveText(currentDraftKey, '')) {
        writeJSON(publishedKey, previousPublished); writeJSON(draftKey, previousDrafts); saveText(currentDraftKey, id);
        html = '<p class="application-workbench-save-warning">应用发布未完成，保存失败；草案仍保留在当前工作台，请重试。</p>'; restoreAction(id);
      } else {
        currentDraft = publishedRecord; draftId = publishedRecord.id; builderStep = 'published'; bindContext();
        html = '<p>应用已通过演示发布，企业应用卡片已经生成。</p>' + resultCard('发布成功', '<p><strong>' + E(publishedRecord.name) + '</strong> · ' + E(publishedRecord.version) + '</p><p class="application-workbench-notice">创建人：' + E(publishedRecord.creator) + ' · 部门：' + E(publishedRecord.department) + ' · 适用范围：' + E(publishedRecord.scope) + '</p><div class="application-workbench-actions"><a class="btn btn-primary" href="application-run.html?app=' + encodeURIComponent(publishedRecord.id) + '&version=' + encodeURIComponent(publishedRecord.version) + '">打开应用</a><a class="btn btn-outline" href="application-center.html?tab=enterprise&app=' + encodeURIComponent(publishedRecord.id) + '">查看企业应用</a></div>');
        refreshDraftCards(currentDraft); toast('已发布到企业应用');
      }
      var historyList = history(); historyList.push({ user: '发布应用到企业应用', html: html, at: now() });
      if (!saveHistory(historyList)) html = historyWarning(html);
      replacePending(pendingId, html); publishing[id] = false; syncComposer();
    }, 300);
  }
  function bindContext() {
    var header = document.querySelector('.chat-header'); if (!header) return;
    var previous = header.querySelector('[data-workbench-context]');
    var context = document.createElement('div'); context.innerHTML = contextHTML();
    if (previous) previous.replaceWith(context.firstElementChild); else header.appendChild(context.firstElementChild);
    var input = document.getElementById('composer-input'); if (input) { input.placeholder = mode === 'app-builder' ? (systemTemplates[suggestedTemplate] ? systemTemplates[suggestedTemplate].placeholder : '描述系统模块、业务对象、操作流程和使用团队') : '描述你要查询的对象、时间范围和输出形式'; }
    syncComposer();
    if (mode === 'app-run') { var title = document.getElementById('chat-title'); if (title) title.textContent = '应用运行 · ' + app.name; }
  }
  function bind() {
    if (!active) return;
    bindContext();
    restoreHistory();
    if (bound) return;
    bound = true;
    document.addEventListener('submit', function (event) {
      if (!builderBusy() || !event.target.hasAttribute('data-composer-form')) return;
      event.preventDefault(); event.stopImmediatePropagation(); syncComposer();
    }, true);
    document.addEventListener('input', function (event) {
      if (event.target.id !== 'composer-input' || mode !== 'app-builder') return;
      window.setTimeout(syncComposer, 0);
    });
    document.addEventListener('click', function (event) {
      var el = event.target.closest('[data-workbench-action]'); if (!el) return;
      var action = el.dataset.workbenchAction;
      if (action === 'system-suggestion') {
        event.preventDefault();
        var template = systemTemplates[el.dataset.systemTemplate];
        var input = document.getElementById('composer-input');
        if (template && input) { suggestedTemplate = el.dataset.systemTemplate; input.value = template.prompt; input.placeholder = template.placeholder; input.dispatchEvent(new Event('input', { bubbles: true })); input.focus(); }
      }
      else if (action === 'test-draft') { event.preventDefault(); if (!testing[el.dataset.draftId]) { el.disabled = true; el.setAttribute('aria-busy', 'true'); testDraft(el.dataset.draftId); } }
      else if (action === 'publish-draft') { event.preventDefault(); if (!publishing[el.dataset.draftId]) { el.disabled = true; el.setAttribute('aria-busy', 'true'); publishDraft(el.dataset.draftId); } }
      else if (action === 'copy-message') { var message = el.closest('.assistant-message'); if (message && navigator.clipboard) navigator.clipboard.writeText(message.querySelector('.assistant-content').innerText).then(function () { toast('回复已复制'); }); }
    });
  }
  window.DSH_APPLICATION_WORKBENCH = {
    bind: bind,
    handleSubmit: submit,
    isActive: function () { return active; },
    getApp: function (id) { return clone(resolveApp(id)); },
    getDraft: function (id) {
      if (!id && currentDraft) return clone(currentDraft);
      if (!id && newDraftRequested) return null;
      var target = id || draftId || readCurrentDraftId();
      var record = publishedApp(target) || readJSON(draftKey, []).filter(function (item) { return item && String(item.id) === String(target); })[0];
      return clone(record || null);
    },
    getStorageKey: function () { return chatKey; }
  };
}());
