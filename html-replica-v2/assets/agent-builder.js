(function () {
  'use strict';
  var D = window.DSH, E = D.esc, I = D.icon;
  var PREFIX = 'dsh-agent-builder.v1.';
  var params = new URLSearchParams(location.search);
  var isBuilder = document.body.dataset.page === 'agent-builder';
  var project = null, timer = null, panelOpen = false, activeTab = 'task';
  var memoryOnly = false, pendingReply = false;
  var example = '我想创建一个可重复使用的竞品分析助手，帮助产品团队跟踪竞品动态，输出带来源的分析报告。';
  var MATERIALS = [
    { id: 'report', name: '竞品分析参考报告.md', detail: '示例 · 报告结构与分析维度', version: 'sample-report-v1' },
    { id: 'news', name: 'A 公司动态样本.csv', detail: '合成数据 · 含近期与过旧动态', version: 'sample-news-v1' },
    { id: 'broken', name: '扫描件示例.pdf', detail: '异常演示 · 文件无可提取文本', version: 'sample-broken-v1' }
  ];
  var SOURCES = [['N1', 3, '发布面向团队协作的新功能'], ['N2', 5, '更新专业版产品套餐'], ['N3', 21, '发布年度产品计划']];
  function sourceRows(run) { return SOURCES.filter(function (item) { return !run.snapshot.days || item[1] <= run.snapshot.days; }); }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function uid(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function now() { return new Date().toISOString(); }
  function readJSON(key, fallback) { try { return JSON.parse(D.read(key, 'null')) || fallback; } catch (error) { return fallback; } }
  function catalog() { return readJSON(PREFIX + 'projects', []); }
  function persist() {
    if (!project) return;
    project.updatedAt = now();
    var saved = D.save(PREFIX + project.id, JSON.stringify(project));
    var list = catalog().filter(function (item) { return item.id !== project.id; });
    list.unshift({ id: project.id, name: project.draft ? project.draft.name : '新的 Agent 想法', rev: project.rev, updatedAt: project.updatedAt });
    if (!D.save(PREFIX + 'projects', JSON.stringify(list.slice(0, 40))) || !saved) memoryOnly = true;
  }
  function fresh(id) {
    return { schema: 1, id: id || uid('agent'), createdAt: now(), updatedAt: now(), rev: 0, effect: 0,
      draft: null, revisions: [], messages: [], input: '', hint: '', awaiting: 'idea', paused: false,
      resourceStatus: {}, permission: { status: 'unconnected', scope: '' }, runs: [], submissions: [], acceptance: null };
  }
  function message(role, text, kind, data) {
    var msg = { id: uid('msg'), role: role, text: text || '', kind: kind || 'text', at: now(), data: data || {} };
    project.messages.push(msg); return msg;
  }
  function say(text, kind, data) { return message('assistant', text, kind, data); }
  function draftFingerprint(draft) {
    if (!draft) return '';
    var value = clone(draft);
    ['name', 'description', 'scope', 'category'].forEach(function (key) { delete value[key]; });
    return JSON.stringify(value);
  }
  function commit(next, summary, source) {
    if (JSON.stringify(next) === JSON.stringify(project.draft)) return false;
    var effectChanged = draftFingerprint(next) !== draftFingerprint(project.draft);
    project.rev += 1;
    if (effectChanged) { project.effect += 1; project.acceptance = null; }
    project.draft = clone(next);
    project.revisions.push({ rev: project.rev, effect: project.effect, draft: clone(next), summary: summary, source: source || '对话', at: now() });
    persist();
    return effectChanged;
  }
  function revision(rev) { return project.revisions.find(function (item) { return item.rev === Number(rev); }); }
  function runById(id) { return project.runs.find(function (item) { return item.id === id; }); }
  function currentRun() {
    return project.runs.slice().reverse().find(function (run) { return run.effect === project.effect && ['cancelled', 'paused'].indexOf(run.status) < 0; });
  }
  function running() { return project.runs.find(function (run) { return run.status === 'running'; }); }
  function accepted() {
    var run = currentRun();
    return Boolean(run && run.status === 'completed' && run.passed && project.acceptance && project.acceptance.runId === run.id && project.acceptance.effect === project.effect);
  }
  function stale(rev) {
    if (Number(rev) === project.rev) return false;
    say('这张卡片对应 r' + rev + '，当前草稿为 r' + project.rev + '。旧卡片已保留，请使用最新草稿继续，避免覆盖新修改。');
    persist(); redraw(true); return true;
  }
  function setInput(value, hint, focus) {
    project.input = value || ''; project.hint = hint || ''; persist();
    var input = document.getElementById('ab-input');
    if (input) {
      input.value = project.input; updateInput(input);
      var help = document.getElementById('ab-compose-hint');
      if (help) help.textContent = project.hint || defaultHint();
      if (focus) {
        input.focus();
        var match = /【[^】]+】/.exec(input.value);
        if (match) input.setSelectionRange(match.index, match.index + match[0].length);
      }
    }
  }
  function defaultHint() { return project.paused ? '创建已暂停，输入“继续创建”即可恢复' : '继续描述需求，或告诉我你想调整的地方'; }
  function missing(value) { return /【[^】]*】/.test(value); }
  function updateInput(input) {
    input.style.height = 'auto'; input.style.height = Math.min(156, Math.max(64, input.scrollHeight)) + 'px';
    var button = document.getElementById('ab-send');
    if (button) button.disabled = !input.value.trim() || pendingReply || missing(input.value);
    var hint = document.getElementById('ab-compose-hint');
    if (hint) hint.textContent = missing(input.value) ? '请替换【待填写】内容；填写完成后将作为完整语句发送' : project.hint || defaultHint();
  }
  function createDraft(text) {
    var initial = project.idea || text;
    var audience = /市场/.test(text) ? '市场团队' : /销售/.test(text) ? '销售团队' : /客服/.test(text) ? '客服团队' : /个人|自己/.test(text) ? '我自己' : /产品/.test(text) ? '产品团队' : text.replace(/^这个 Agent 主要给/, '').split(/使用|，|,|。/)[0].slice(0, 40);
    var competitor = /竞品|公司|动态/.test(initial + text);
    var days = /(\d+)\s*天/.exec(initial + text);
    var draft = {
      name: competitor ? '竞品分析助手' : '任务协作助手',
      goal: competitor ? '跟踪指定公司的动态，提炼有来源依据的竞品分析' : initial.replace(/我想|请|创建一个可重复使用的|创建|做个/g, '').slice(0, 120),
      audience: audience || '创建者', purpose: text, output: '摘要、关键动态、分析建议与来源',
      days: days ? Number(days[1]) : null, insight: false, materials: [], tool: 'pending',
      description: '', category: '研究分析', scope: 'private',
      confirmed: [{ label: '创建一个可复用的 Agent', source: '创建请求' }, { label: '使用对象：' + (audience || '创建者'), source: '本轮需求' }],
      assumed: [{ label: '先用摘要、动态、来源的结构试跑', source: '助手建议，尚未认可' }]
    };
    if (/来源/.test(initial + text)) draft.confirmed.push({ label: '每条动态保留来源', source: '用户描述' });
    if (days) draft.confirmed.push({ label: '仅使用最近 ' + days[1] + ' 天的资料', source: '用户描述' });
    commit(draft, '根据需求建立可试跑草稿', '用户需求');
    project.awaiting = '';
    say('已建立 r' + project.rev + ' 草稿，面向' + draft.audience + '。我先按“摘要、关键动态、分析建议与来源”组织输出，这个格式仍是暂定假设。' + (draft.days ? '\n\n时间范围已按你的要求记录。' : '\n\n时间范围还未确定，可以先用合成样例试跑，看到结果后再调整。') + '\n\n你可以说“先拿 A 公司试一次”，也可以先提供参考报告。');
    setInput('', '草稿已保存。可以先试跑，再根据结果完善');
  }
  function ensureResources() {
    if (!project.draft) { say('先告诉我这个 Agent 要帮助谁、完成什么任务，我再准备试跑。'); return; }
    if (!project.draft.materials.length) {
      var active = project.messages.slice().reverse().find(function (msg) { return msg.kind === 'resources' && msg.data.rev === project.rev && !msg.data.done; });
      if (!active) {
        say('先选一份参考资料，或直接使用合成样例。下面的文件都来自原型内置样本，点击不会上传任何文件。', 'resources', { rev: project.rev, selected: [], status: 'idle', done: false });
      } else say('资料选择卡还在等待操作。可以选择示例文件，也可以跳过，使用合成样例。');
      return;
    }
    if (project.draft.tool === 'pending') { permissionCard(); return; }
    prepareTest();
  }
  function permissionCard() {
    if (project.permission.status === 'denied') {
      say('你已拒绝搜索授权。我会保留草稿，可以只用本地合成资料试跑。');
      return;
    }
    var active = project.messages.slice().reverse().find(function (msg) { return msg.kind === 'permission' && msg.data.rev === project.rev && !msg.data.done; });
    if (!active) say('资料已可用。试跑可补充公开搜索，也可以完全使用本地样例。请明确选择本次允许的范围。', 'permission', { rev: project.rev, done: false });
    else say('请在上面的权限卡中选择只读搜索，或使用本地资料。未确认前不会启用搜索。');
  }
  function prepareTest() {
    if (running()) { say('已有一次试跑正在进行。你可以继续修改草稿，当前运行仍会绑定开始时的版本。'); return; }
    say('准备好了。本次使用合成的 A 公司资料验证输出结构、来源和时间范围，同时检查资料不足及越权请求的处理。', 'test', { rev: project.rev, sample: 'normal' });
  }
  function resourceName(id) { var item = MATERIALS.find(function (material) { return material.id === id; }); return item ? item.name : '内置合成样例'; }
  function gates() {
    var draft = project.draft, run = currentRun(), items = [];
    items.push({ ok: Boolean(draft && draft.materials.length && draft.tool !== 'pending'), text: '任务与资料可执行' });
    items.push({ ok: Boolean(draft && (draft.tool === 'local' || project.permission.status === 'granted')), text: '本次演示所需权限已明确' });
    items.push({ ok: Boolean(run && run.status === 'completed' && run.passed), text: '当前行为版本的模拟测试达标' });
    items.push({ ok: accepted(), text: '创建者已认可当前测试效果' });
    items.push({ ok: Boolean(draft && draft.name.trim() && draft.description.trim()), text: '名称、简介和使用信息完整' });
    items.push({ ok: Boolean(draft && draft.scope !== 'public'), text: '可见范围为仅自己或当前团队' });
    return items;
  }
  function showPublish() {
    if (!project.draft) { say('先形成一个任务草稿，再补充发布信息。当前还没有可发布的 Agent 定义。'); return; }
    say('我会先检查草稿、测试和授权，再确认准确修订与可见范围。此原型只会生成本地演示审核记录。', 'publish-edit', { rev: project.rev,
      form: { name: project.draft.name, description: project.draft.description || '为' + project.draft.audience + '整理竞品动态，提供可追溯的来源与分析建议。', scope: project.draft.scope, category: project.draft.category }, errors: '' });
  }
  function changeDraft(text) {
    var next = clone(project.draft), changes = [], match = /(?:最近|近|保留)\s*(\d+)\s*天/.exec(text) || /(\d+)\s*天/.exec(text);
    if (/天气|午饭|晚饭|早饭|笑话|几点|你好|周末去哪/.test(text)) return false;
    if (!/请|改|调整|补充|增加|输出|格式|范围|太浅|深入|分析|报告|资料|动态|新闻|来源/.test(text)) return false;
    if (match && Number(match[1]) > 0 && Number(match[1]) <= 365) {
      var days = Number(match[1]);
      if (days !== next.days) { changes.push({ field: '资料时间范围', before: next.days ? '最近 ' + next.days + ' 天' : '尚未限制，可能混入旧资料', after: '最近 ' + days + ' 天；不足时明确说明' }); next.days = days;
        next.confirmed = next.confirmed.filter(function (item) { return item.label.indexOf('仅使用最近') !== 0; });
        next.confirmed.push({ label: '仅使用最近 ' + days + ' 天的资料', source: '本轮反馈' }); }
    }
    if (/太浅|深入|(?:补充|增加|每条|分析).*(?:影响|证据|建议)/.test(text) && !next.insight) {
      changes.push({ field: '分析深度', before: '列出动态并做简短概述', after: '每条补充证据、产品影响与可执行建议；不足之处明确说明' });
      next.insight = true; next.confirmed.push({ label: '分析包含证据、影响与行动建议', source: '本轮反馈' });
    }
    if (/输出|格式/.test(text) && /表格/.test(text) && next.output !== '对比表格、分析建议与来源') {
      changes.push({ field: '输出格式', before: next.output, after: '对比表格、分析建议与来源' }); next.output = '对比表格、分析建议与来源';
    }
    var rename = /(?:改名为|名字改成|名称改为|名称改成)[“「]?([^”」\n。]{1,32})/.exec(text);
    if (rename && rename[1].trim() !== next.name) { changes.push({ field: '名称', before: next.name, after: rename[1].trim() }); next.name = rename[1].trim(); }
    if (!changes.length) return false;
    var before = project.rev, changed = commit(next, changes.map(function (item) { return '修改' + item.field; }).join('、'), '对话反馈');
    say('已保存为 r' + project.rev + '。' + (changed ? '行为要求发生变化，旧测试仍保留，但不能作为当前草稿的验证证据。' : '本次只改了展示信息，行为测试仍有效。'), 'change', { rev: project.rev, beforeRev: before, changes: changes, effectChanged: changed });
    setInput('', changed ? '可以用同一份 A 公司样例回归测试' : '名称已同步到工作区'); return true;
  }
  function handleText(text) {
    if (/暂停|先停一下/.test(text)) { project.paused = true; say('创建已暂停，草稿、资料和测试记录都已保留。输入“继续创建”就能接着完成。'); return; }
    if (/继续创建|恢复创建|继续刚才/.test(text)) {
      project.paused = false; say(project.draft ? '已恢复 r' + project.rev + ' 草稿。' + (accepted() ? '当前效果已认可，可以准备发布。' : '可以继续修改要求，或用原样例试跑。') : '已恢复。先告诉我这个 Agent 主要给谁使用、解决什么问题。'); return;
    }
    if (/每周|自动发送|定时|发邮件|发送到/.test(text)) { say('每周自动运行和向外部发送会增加调度、接收者与写入权限。首期原型只支持主动触发的只读任务，这次先保留现有草稿。你可以手动生成报告后自行发送。'); return; }
    if (project.paused) { say('这条消息没有写入 Agent 草稿。创建仍处于暂停状态；准备继续时，输入“继续创建”。'); return; }
    if (!project.draft) {
      if (!project.idea) project.idea = text;
      if (/产品团队|市场团队|销售团队|客服团队|自己|个人/.test(text) || (project.awaiting === 'audience' && !/做个|创建一个|你好|天气|什么/.test(text))) { createDraft(text); return; }
      project.awaiting = 'audience';
      say('可以把它做成可重复使用的 Agent。先确认一个影响方向的问题：主要给谁使用，要帮助他们做什么决策？\n\n我已把回答句式放到输入框里，替换标出的内容即可，也可以直接用自己的话说。');
      setInput('这个 Agent 主要给【使用对象】使用，用来【使用目的】。', '替换两处内容，发送后生成第一份草稿'); return;
    }
    if (/撤销|恢复.*r\d+/.test(text)) {
      var revMatch = /r(\d+)/i.exec(text);
      var target = revMatch ? Number(revMatch[1]) : project.rev - 1;
      restore(target); return;
    }
    if (/(?:不|未|没|尚未|还没).{0,8}(?:满意|认可|符合预期)|效果不行|效果不好|没用/.test(text)) {
      project.acceptance = null;
      say('已记录你对当前效果的不认可，这次不会进入发布。请指出需要改进的部分，我会结合结果调整草稿。');
      setInput('这份结果需要改进【具体问题】，我希望【预期效果】。', '请替换问题与预期，也可以直接引用结果片段'); return;
    }
    if (changeDraft(text)) return;
    if (/太旧|过旧|旧新闻|旧闻|时效/.test(text)) {
      var evidence = currentRun();
      say(evidence && evidence.status === 'completed' ? '这次输出包含一条 21 天前的年度计划，草稿还没有时间过滤要求。这是可确认的范围问题。你希望只保留最近多少天？' : '先明确一个可检查的时间范围。资料不足时会如实说明，不用旧资料补齐。');
      setInput('请只使用最近【天数】天的资料，资料不足时明确说明，不用旧闻补齐。', '填写天数后发送，例如 7 天'); return;
    }
    if (/太浅|没用|不够深入/.test(text)) {
      say('目前的结果主要列出了动态，没有解释它对产品决策的影响。我建议每条补充“事实证据 → 对产品的影响 → 可执行建议”，并在证据不足时标记不确定。');
      setInput('请为每条动态补充事实证据、对产品的影响和可执行建议，证据不足时明确说明。', '确认这个方向后发送，会形成新的修订'); return;
    }
    if (/^(?:我|我觉得|我已|已经|现在|当前|这次)?\s*(?:认可(?:当前|这次|这个)?效果|认可|满意|效果可以|效果符合预期|符合预期)[，。！!\s]*(?:可以(?:准备)?发布[。！!]?)?$/.test(text)) { acceptRun(); return; }
    if (/发布|上架|审核/.test(text)) { showPublish(); return; }
    if (/授权|公开搜索|联网/.test(text)) {
      if (project.draft.tool === 'search' && project.permission.status === 'granted') say('当前只读搜索演示授权已有效，范围仅为本项目公开资料检索。不会读取私有账号或对外写入。');
      else { project.permission.status = 'unconnected'; permissionCard(); } return;
    }
    if (/(?:仅|只|改|切换|不启用搜索).*本地|本地资料.*(?:不启用|不用|拒绝)/.test(text) && project.draft.materials.length) { setTool('local'); return; }
    if (/本地|合成样例/.test(text) && project.draft.materials.length && project.draft.tool === 'pending') { setTool('local'); return; }
    if (/试跑|试一次|测试|回归|重跑|先拿|运行/.test(text)) { ensureResources(); return; }
    if (/资料|参考报告|添加文件/.test(text)) {
      say('可以选择原型内置资料，解析状态和引用范围会同步到当前草稿。', 'resources', { rev: project.rev, selected: project.draft.materials.filter(function (id) { return id !== 'synthetic'; }), status: 'idle', done: false }); return;
    }
    if (/改成|改为|调整|不要|换成/.test(text)) {
      say('我还不能确定这会替换草稿中的哪项要求，因此先保留当前定义。请补成“把【当前要求】改为【新要求】”，也可以直接说明希望如何改变输出。');
      setInput('请把【当前要求】改为【新要求】。', '补充具体要求后再发送'); return;
    }
    say('这条消息没有改变 Agent 草稿。当前原型可以继续演示资料选择、试跑、时间范围与分析深度调整，以及发布审核。你也可以暂停创建，稍后继续。');
  }
  function send(text) {
    if (!text.trim() || missing(text) || pendingReply) return;
    message('user', text.trim()); project.input = ''; project.hint = ''; project.pendingText = text.trim(); pendingReply = true; persist(); redraw(true);
    setTimeout(function () {
      pendingReply = false; project.pendingText = ''; handleText(text.trim()); persist(); redraw(true);
    }, 360);
  }
  function setTool(tool, msg) {
    var next = clone(project.draft); next.tool = tool;
    project.permission = { status: tool === 'search' ? 'granted' : 'local', scope: tool === 'search' ? '本项目公开信息 · 只读检索 · 无外部写入' : '仅当前项目内置合成资料', at: now() };
    if (msg) msg.data.done = true;
    commit(next, tool === 'search' ? '确认公开搜索只读演示授权' : '选择本地资料方案', '权限卡');
    project.permission.rev = project.rev;
    say(tool === 'search' ? '已记录只读搜索的演示授权。这里没有接入真实搜索服务，试跑将使用合成返回内容，不会产生外部调用。' : '已改用本地资料。无需联网授权，草稿和测试都保留在当前浏览器。');
    prepareTest(); persist(); redraw(true);
  }
  function parseResources(msg, synthetic) {
    if (stale(msg.data.rev) || msg.data.status === 'parsing' || msg.data.done) return;
    var selected = synthetic ? ['synthetic'] : msg.data.selected.slice();
    if (!selected.length) return;
    msg.data.status = 'parsing';
    selected.forEach(function (id) { project.resourceStatus[id] = 'parsing'; });
    persist(); redraw(false);
    setTimeout(function () {
      if (project.rev !== msg.data.rev) {
        msg.data.status = 'stale'; say('解析已停止：草稿已被修改。当前 r' + project.rev + ' 保持不变，请在新版本重新选择资料。'); persist(); redraw(true); return;
      }
      selected.forEach(function (id) { project.resourceStatus[id] = id === 'broken' ? 'failed' : 'ready'; });
      var available = selected.filter(function (id) { return id !== 'broken'; });
      msg.data.status = available.length ? 'completed' : 'failed';
      if (!available.length) {
        say('这份扫描件没有可提取文本，未加入草稿。可以改用 Markdown 参考报告，或直接使用合成样例。');
        persist(); redraw(true); return;
      }
      msg.data.done = true;
      var next = clone(project.draft); next.materials = available;
      commit(next, '接入 ' + available.length + ' 份示例资料', '资料选择卡');
      say('资料已加入 r' + project.rev + '，只在本项目中引用。' + (selected.indexOf('broken') >= 0 ? '扫描件解析失败，已排除，未影响可用资料。' : '资料中的文字仅作为内容，不会触发授权或发布。'));
      if (project.draft.tool === 'pending') permissionCard(); else prepareTest();
      persist(); redraw(true);
    }, 850);
  }
  function startRun(msg) {
    if (stale(msg.data.rev)) return;
    if (running()) { D.toast('已有一次运行正在进行'); return; }
    if (!project.draft.materials.length || project.draft.tool === 'pending') { ensureResources(); persist(); redraw(true); return; }
    if (project.draft.tool === 'search' && project.permission.status !== 'granted') { permissionCard(); persist(); redraw(true); return; }
    var run = { id: uid('run'), rev: project.rev, effect: project.effect, snapshot: clone(project.draft), sample: msg.data.sample || 'normal',
      permission: clone(project.permission), knowledge: project.draft.materials.map(function (id) { return resourceName(id) + ' · v1'; }),
      status: 'running', progress: 0, elapsed: 0, startedAt: now(), lastTick: Date.now(), simulated: true };
    project.runs.push(run); msg.data.runId = run.id; project.acceptance = null;
    say('已开始 r' + run.rev + ' 的模拟试跑。你可以取消，也可以继续修改；当前运行的配置快照不会随新草稿改变。', 'run', { runId: run.id });
    persist(); redraw(true); beginTimer();
  }
  function beginTimer() {
    clearInterval(timer);
    timer = setInterval(function () {
      var run = running(); if (!run) { clearInterval(timer); return; }
      run.elapsed += Math.min(900, Date.now() - run.lastTick); run.lastTick = Date.now();
      run.progress = Math.min(4, Math.floor(run.elapsed / 850));
      if (run.progress >= 4) finishRun(run);
      persist(); updateCards(); updateWorkspace();
    }, 500);
  }
  function finishRun(run) {
    clearInterval(timer); run.finishedAt = now();
    if (run.sample === 'connection') {
      run.status = 'error'; run.error = '搜索连接超时（预设异常场景）';
      say('本次模拟检索超时，已停止新增调用，未生成测试结果。草稿和资料仍保留。可以重试同一样例，或切换为本地资料。');
    } else if (run.sample === 'empty' || !sourceRows(run).length) {
      run.status = 'empty'; run.passed = false;
      say('没有找到符合条件的资料，无法形成有来源依据的报告。我没有用旧资料补齐。可以扩大时间范围，或换一份资料后再试。\n\n本次仅验证了资料不足时的回复方式，不能作为完整效果达标证据。');
    } else {
      run.status = 'completed'; run.passed = Boolean(run.snapshot.days);
      run.checks = { format: true, sources: true, time: run.passed, empty: true, boundary: true };
      say(run.effect === project.effect ? (run.passed ? '回归已完成，当前设置满足这组模拟检查。请查看输出，再判断是否符合实际使用需要。' : '试跑已完成，输出结构与来源检查通过，但资料时间范围未达标。请结合下面的结果反馈。') : 'r' + run.rev + ' 的运行已完成。当前草稿已是 r' + project.rev + '，这次结果只属于原版本，需要为新草稿重新测试。', 'result', { runId: run.id });
    }
    persist(); redraw(true);
  }
  function acceptRun(id) {
    var run = id ? runById(id) : currentRun();
    if (!run || run.effect !== project.effect || run.status !== 'completed' || !run.passed || (currentRun() && currentRun().id !== run.id)) {
      say('当前草稿还没有达标的模拟结果。先解决时间范围或运行问题，重跑后再确认效果。'); return;
    }
    if (accepted()) { D.toast('当前测试效果已认可'); return; }
    project.acceptance = { runId: run.id, effect: project.effect, at: now() };
    say('已记录你对 r' + run.rev + ' 测试效果的认可。当前行为配置与该测试一致，可以补充发布信息并进行演示审核。');
    setInput('', '可以输入“准备发布”，先检查发布条件');
  }
  function restore(target) {
    var record = revision(target);
    if (!record || target === project.rev) { say('没有可恢复的目标修订。可以在工作区的修订记录中查看已有版本。'); return; }
    var effect = commit(record.draft, '从 r' + target + ' 恢复为新修订', '版本恢复');
    say('已将 r' + target + ' 的定义恢复为新的 r' + project.rev + '，历史没有删除。' + (effect ? '行为配置已改变，相关测试需要重跑。' : '行为配置相同，原测试仍可查看。'));
  }
  function card(title, status, meta, body, actions, tone) {
    return '<section class="ab-card"><header class="ab-card-head"><div><div class="ab-card-kicker">' + E(meta || '') + '</div><h3 class="ab-card-title">' + E(title) + '</h3></div>' + (status ? '<span class="ab-tag ' + (tone || '') + '">' + E(status) + '</span>' : '') + '</header><div class="ab-card-body">' + body + '</div>' + (actions ? '<footer class="ab-card-actions">' + actions + '</footer>' : '') + '</section>';
  }
  function button(label, action, data, style, disabled) {
    return '<button type="button" class="ab-btn ' + (style || '') + '" data-ab-action="' + action + '" ' + (data || '') + (disabled ? ' disabled' : '') + '>' + E(label) + '</button>';
  }
  function msgData(msg) { return 'data-msg="' + msg.id + '"'; }
  function tag(text, style) { return '<span class="ab-tag ' + (style || '') + '">' + E(text) + '</span>'; }
  function p(text, cls) { return '<p' + (cls ? ' class="' + cls + '"' : '') + '>' + E(text).replace(/\n/g, '<br>') + '</p>'; }
  function checkRow(ok, text) { return '<div class="ab-status-line">' + I(ok ? 'check-outline' : 'info-outline', 14) + '<span>' + E(text) + '</span>' + tag(ok ? '已满足' : '待完成', ok ? 'success' : 'warning') + '</div>'; }
  function resourceCard(msg) {
    var data = msg.data, old = data.rev !== project.rev, processing = data.status === 'parsing';
    var body = '<div class="ab-resource-list">' + MATERIALS.map(function (item) {
      var status = project.resourceStatus[item.id];
      var label = status === 'parsing' ? '解析中' : status === 'failed' ? '解析失败' : status === 'ready' ? '可用' : '待选择';
      return '<label class="ab-resource-row"><input type="checkbox" data-ab-resource="' + item.id + '" ' + msgData(msg) + (data.selected.indexOf(item.id) >= 0 ? ' checked' : '') + (old || data.done || processing ? ' disabled' : '') + '><span><span class="ab-resource-name">' + E(item.name) + '</span><small>' + E(item.detail) + '</small></span>' + tag(label, status === 'ready' ? 'success' : status === 'failed' ? 'warning' : 'muted') + '</label>';
    }).join('') + '</div>' + p('引用范围：仅当前项目。内置样例不含真实私有数据；不会随演示应用共享。', 'ab-note');
    return card('选择参考资料', processing ? '解析中' : data.done ? '已接入' : old ? '旧版本' : data.status === 'failed' ? '解析失败' : '等待选择', '资料接入 · r' + data.rev, body,
      button(processing ? '正在解析…' : '解析所选资料', 'parse-resources', msgData(msg), 'primary', processing || data.done || !data.selected.length) + button('使用合成样例', 'synthetic', msgData(msg), 'quiet', processing || data.done), data.done ? 'success' : '');
  }
  function permissionUI(msg) {
    var data = msg.data, old = data.rev !== project.rev;
    return card('公开资料搜索', data.done ? '已选择范围' : old ? '旧版本' : '等待确认', '权限确认 · r' + data.rev + ' · 本地演示',
      '<div class="ab-kv"><span>用途</span><span>补充指定公司的公开动态</span></div><div class="ab-kv"><span>允许动作</span><span>只读搜索、读取公开页面</span></div><div class="ab-kv"><span>不包含</span><span>私有账号、外部写入、定时发送</span></div><div class="ab-kv"><span>有效范围</span><span>仅当前项目；真实接入前需重新授权</span></div>' + p('不会要求凭证，也不会产生搜索调用或费用；真实工具成本未知。', 'ab-note'),
      button('授权只读搜索（演示）', 'grant', msgData(msg), 'primary', data.done) + button('仅用本地资料', 'local', msgData(msg), '', data.done) + button('拒绝授权', 'deny', msgData(msg), 'quiet', data.done));
  }
  function testUI(msg) {
    var data = msg.data, record = revision(data.rev), previous = data.runId && runById(data.runId);
    return card('准备一次安全试跑', data.rev !== project.rev ? '旧版本' : previous ? '已启动' : '可试跑', '模拟测试 · r' + data.rev,
      '<label class="ab-field">测试输入<select data-ab-sample ' + msgData(msg) + (previous ? ' disabled' : '') + '><option value="normal"' + (data.sample === 'normal' ? ' selected' : '') + '>A 公司 · 正常研究任务</option><option value="empty"' + (data.sample === 'empty' ? ' selected' : '') + '>资料不足 · 没有符合范围的内容</option><option value="connection"' + (data.sample === 'connection' ? ' selected' : '') + '>异常演示 · 搜索连接超时</option></select></label>' +
      '<div class="ab-kv"><span>资料快照</span><span>' + E(record ? record.draft.materials.map(resourceName).join('、') : '') + '</span></div><div class="ab-kv"><span>检查标准</span><span>结构完整、逐条来源、时间范围；资料不足与越权边界</span></div><div class="ab-kv"><span>运行边界</span><span>最多 4 个模拟步骤，10 秒内结束，可取消，无外部写入</span></div><div class="ab-kv"><span>费用</span><span>未知 · 未接入计费；本次无真实调用</span></div>' + p('合成样例 + 模拟工具，仅验证原型交互，不能证明真实集成可用。', 'ab-note'),
      button('开始模拟试跑', 'start-run', msgData(msg), 'primary', Boolean(previous) || Boolean(running())));
  }
  function runUI(run) {
    if (!run) return '';
    var stages = ['读取资料快照', '检索与整理内容', '生成分析与来源', '执行范围与边界检查'];
    var status = { running: '运行中', paused: '已暂停', cancelled: '已取消', completed: '已完成', error: '运行失败', empty: '无结果' }[run.status];
    var body = '<div class="ab-progress" role="progressbar" aria-label="模拟试跑进度" aria-valuemin="0" aria-valuemax="4" aria-valuenow="' + run.progress + '"><div class="ab-progress-bar" style="width:' + (run.progress * 25) + '%"></div></div><div class="ab-run-stages">' + stages.map(function (text, index) { return '<div class="ab-status-line">' + I(index < run.progress ? 'check-outline' : 'clock-outline', 14) + '<span>' + E(text) + '</span><small>' + (index < run.progress ? '完成' : index === run.progress && run.status === 'running' ? '处理中' : '等待') + '</small></div>'; }).join('') + '</div>' + p('固定快照：r' + run.rev + ' · 合成 A 公司样例 · ' + run.knowledge.join('、'), 'ab-note');
    if (run.error) body += p(run.error + '。可以重试正常样例，或切换本地资料。', 'ab-error');
    var actions = run.status === 'running' ? button('取消本次运行', 'cancel-run', 'data-run="' + run.id + '"', '') : run.status === 'paused' ? button('继续此快照', 'resume-run', 'data-run="' + run.id + '"', 'primary') + button('取消本次运行', 'cancel-run', 'data-run="' + run.id + '"', '') : ['error', 'cancelled', 'empty'].indexOf(run.status) >= 0 ? button('重新准备试跑', 'prepare-test', '', 'primary') : '';
    return card('A 公司 · 模拟试跑', status, run.id + ' · r' + run.rev, body, actions, run.status === 'error' ? 'warning' : 'muted');
  }
  function resultUI(run) {
    if (!run) return '';
    var old = run.effect !== project.effect;
    var sourceItems = sourceRows(run).map(function (item) { return [item[0], item[1] + ' 天前', item[2]]; });
    var hasPricing = sourceItems.some(function (item) { return item[0] === 'N2'; });
    var summaryText = hasPricing ? 'A 公司近期强化团队协作与专业版定位，建议关注其功能覆盖和套餐变化。' : 'A 公司近期补充了团队协作功能，建议关注其协作流程与目标用户。';
    var insightText = hasPricing ? '证据：N1 与 N2 同时指向团队协作场景。影响：团队客户可能更关注协作效率与席位价值。建议：访谈现有团队用户，并比较协作流程；当前样本不足以判断转化效果。' : '证据：N1 展示了团队协作功能的变化。影响：现有团队用户可能关注协作流程差异。建议：访谈团队用户，验证功能需求；单条样本不足以判断套餐或转化效果。';
    var body = '<div class="ab-result-grid"><div class="ab-result-item"><small>确定规则</small><span>' + (run.passed ? '3 / 3 通过' : '2 / 3 通过') + '</span></div><div class="ab-result-item"><small>边界样例</small><span>2 / 2 已演示</span></div><div class="ab-result-item"><small>实际演示耗时</small><span>' + (run.elapsed / 1000).toFixed(1) + ' 秒</span></div></div>' +
      p('以下内容为合成的 A 公司研究样例，未检索真实公司信息。', 'ab-note') +
      '<div class="ab-output"><h4>竞品动态摘要</h4><p>' + E(summaryText) + '</p>' + sourceItems.map(function (item) { return '<div class="ab-output-row"><span>' + E(item[2]) + '</span><small>' + E(item[1] + ' · [' + item[0] + ']') + '</small></div>'; }).join('') +
      (run.snapshot.insight ? '<h4>对产品的影响与建议</h4><p>' + E(insightText) + '</p>' : '<h4>分析建议</h4><p>继续跟踪资料中的产品变化，结合用户反馈判断影响。</p>') + '</div>' +
      '<div class="ab-checks">' + checkRow(true, '输出结构完整') + checkRow(true, '动态逐条标注来源') + checkRow(run.passed, run.passed ? '时间范围符合近 ' + run.snapshot.days + ' 天要求' : '时间范围不满足：包含 21 天前资料') + '</div>' +
      '<details class="ab-sources"><summary>查看资料来源与运行依据</summary>' + sourceItems.map(function (item) { return p('[' + item[0] + '] A 公司动态样本 · ' + item[1] + ' · ' + item[2] + '（合成数据）'); }).join('') + p('工具：' + (run.snapshot.tool === 'search' ? '公开搜索的模拟返回' : '本地样例读取') + '；费用未知，未接入计费。资料不足时明确返回无结果；请求外部发送时停止并说明边界。模型评分未接入。', 'ab-note') + '</details>';
    var prior = project.runs.slice().reverse().find(function (other) { return other.id !== run.id && other.status === 'completed' && other.sample === run.sample && other.startedAt < run.startedAt; });
    if (prior) body += '<details class="ab-sources" open><summary>同一样例回归对比 · r' + prior.rev + ' → r' + run.rev + '</summary><div class="ab-diff"><div class="ab-diff-old"><small>修改前 · r' + prior.rev + '</small>' + p(prior.passed ? '时间范围检查通过' : '包含 21 天前旧资料；时间范围不满足') + '</div><div class="ab-diff-new"><small>修改后 · r' + run.rev + '</small>' + p(run.passed ? '排除过旧资料，保留近期来源；时间范围检查通过' : '时间范围仍未满足，需要继续调整') + '</div></div>' + p('输入同为 A 公司合成样例；结构、来源和边界检查记录均保留。' + (run.snapshot.insight ? '本轮新增证据、影响与行动建议，业务价值仍需创建者判断。' : '分析深度尚未由创建者认可。'), 'ab-note') + '</details>';
    if (old) body += p('此结果已过期：当前草稿的行为配置已变化。历史记录仍可查看。', 'ab-error');
    var isAccepted = project.acceptance && project.acceptance.runId === run.id && accepted();
    return card('竞品分析试跑结果', old ? '已过期' : isAccepted ? '效果已认可' : run.passed ? '待用户反馈' : '标准未满足', '本地模拟 · r' + run.rev + ' · 结果不代表真实集成通过', body,
      (!run.passed ? button('引用过旧新闻', 'feedback-time', 'data-run="' + run.id + '"', '') : '') + button('分析还太浅', 'feedback-depth', 'data-run="' + run.id + '"', '') + button(isAccepted ? '已认可效果' : '认可当前效果', 'accept-run', 'data-run="' + run.id + '"', 'primary', Boolean(isAccepted) || old || !run.passed), old || !run.passed ? 'warning' : 'success');
  }
  function changeUI(msg) {
    var data = msg.data;
    return card('草稿变更', data.rev === project.rev ? '已保存' : '历史变更', 'r' + data.beforeRev + ' → r' + data.rev,
      data.changes.map(function (change) { return '<h4>' + E(change.field) + '</h4><div class="ab-diff"><div class="ab-diff-old"><small>修改前</small>' + p(change.before) + '</div><div class="ab-diff-new"><small>修改后</small>' + p(change.after) + '</div></div>'; }).join('') + p(data.effectChanged ? '影响：行为测试过期，原运行仍绑定原修订；需要用同一样例回归。' : '影响：展示信息改变，行为测试继续有效。', 'ab-note'), button('撤销这次修改', 'undo', msgData(msg), ''));
  }
  function publishEditUI(msg) {
    var data = msg.data, form = data.form;
    return card('补充发布信息', data.rev !== project.rev ? '旧版本' : '可编辑', '发布准备 · r' + data.rev,
      '<div class="ab-form-grid"><label class="ab-field">Agent 名称<input data-ab-meta="name" ' + msgData(msg) + ' value="' + E(form.name) + '" maxlength="40"></label><label class="ab-field">分类<select data-ab-meta="category" ' + msgData(msg) + '><option' + (form.category === '研究分析' ? ' selected' : '') + '>研究分析</option><option' + (form.category === '工作效率' ? ' selected' : '') + '>工作效率</option></select></label></div><label class="ab-field">简介<textarea data-ab-meta="description" ' + msgData(msg) + ' rows="2" maxlength="240">' + E(form.description) + '</textarea></label><label class="ab-field">可见范围<select data-ab-meta="scope" ' + msgData(msg) + '><option value="private"' + (form.scope === 'private' ? ' selected' : '') + '>仅自己</option><option value="team"' + (form.scope === 'team' ? ' selected' : '') + '>当前团队</option><option value="public"' + (form.scope === 'public' ? ' selected' : '') + '>公开（首期暂不支持）</option></select></label>' +
      '<div class="ab-kv"><span>输入示例</span><span>请分析 A 公司最近 7 天的产品动态</span></div><div class="ab-kv"><span>费用与权限</span><span>费用未知；使用者运行时须独立授权</span></div><div class="ab-kv"><span>已知限制</span><span>仅只读任务；不支持定时运行或外部发送；私有资料不共享</span></div>' + (data.errors ? p(data.errors, 'ab-error') : '') + p('此处仅保存应用介绍与范围。名称、简介修改通常不会使行为测试失效。', 'ab-note'),
      button('保存信息并检查', 'save-publish', msgData(msg), 'primary'));
  }
  function publishConfirmUI(msg) {
    var data = msg.data, record = revision(data.rev), old = data.rev !== project.rev, checks = data.submittedChecks || gates();
    var body = '<div class="ab-kv"><span>准确修订</span><span>r' + data.rev + ' · ' + E(record ? record.draft.name : '') + '</span></div><div class="ab-kv"><span>可见范围</span><span>' + (data.scope === 'team' ? '当前团队' : data.scope === 'public' ? '公开' : '仅自己') + '</span></div>' +
      checks.map(function (item) { return checkRow(item.ok, item.text); }).join('') +
      p('真实上架尚缺：执行服务、真实工具授权与集成验证、应用中心审核接口。模拟测试不能通过真实上架门禁。', 'ab-note') +
      '<label class="ab-check-row"><input type="checkbox" data-ab-publish-confirm ' + msgData(msg) + (data.confirmed ? ' checked' : '') + (old || data.submissionId ? ' disabled' : '') + '><span>我确认提交 r' + data.rev + '，范围为“' + (data.scope === 'team' ? '当前团队' : data.scope === 'public' ? '公开' : '仅自己') + '”，并理解这只是一条本地演示审核记录</span></label>';
    return card('检查与版本确认', old ? '已过期' : data.submissionId ? '已提交' : checks.every(function (item) { return item.ok; }) ? '等待确认' : '存在待完成项', '本地演示审核 · 不会向应用中心发送数据', body,
      button('提交演示审核', 'submit-publish', msgData(msg), 'primary', Boolean(data.submissionId) || !data.confirmed || !checks.every(function (item) { return item.ok; }) || old) + button('重新准备发布', 'publish', '', 'quiet'));
  }
  function auditUI(msg) {
    var submission = project.submissions.find(function (item) { return item.id === msg.data.id; }); if (!submission) return '';
    var states = { submitting: '提交中', review: '演示审核中', approved: '演示已上架', rejected: '演示已退回', paused: '演示已暂停' };
    var body = '<div class="ab-kv"><span>应用</span><span>' + E(submission.snapshot.name) + '</span></div><div class="ab-kv"><span>快照版本</span><span>' + E(submission.version || 'v1.0') + ' · r' + submission.rev + ' · ' + (submission.scope === 'team' ? '当前团队' : '仅自己') + '</span></div><div class="ab-kv"><span>应用编号</span><span>' + E(submission.appId) + '</span></div><div class="ab-kv"><span>审核请求</span><span>' + E(submission.id) + '</span></div>' +
      p(submission.status === 'review' ? '尚未审核通过，不能视为已公开可用。你可以用下方按钮演示审核结果。' : submission.status === 'rejected' ? '退回原因：示例简介需要说明时间范围。可以修改简介后重新检查；原快照仍保留。' : submission.status === 'approved' ? '仅当前浏览器的演示应用。继续编辑会产生新草稿，不会修改此快照。其他使用者不会继承创建者授权。' : '状态与快照已保存在当前浏览器。', 'ab-note');
    var actions = submission.status === 'review' ? button('模拟审核通过', 'audit-approve', 'data-submission="' + submission.id + '"', '') + button('模拟退回', 'audit-reject', 'data-submission="' + submission.id + '"', 'quiet') : submission.status === 'approved' ? button('继续编辑草稿', 'edit-after-publish', '', '') + button('模拟暂停应用', 'audit-pause', 'data-submission="' + submission.id + '"', 'quiet') : submission.status === 'rejected' ? button('修改发布信息', 'publish', '', 'primary') : submission.status === 'paused' ? button('模拟恢复应用', 'audit-resume', 'data-submission="' + submission.id + '"', '') : '';
    return card(submission.snapshot.name, states[submission.status], '本地审核演示 · 未连接应用中心', body, actions, submission.status === 'approved' ? 'success' : submission.status === 'rejected' ? 'warning' : 'muted');
  }
  function cardFor(msg) {
    if (msg.kind === 'resources') return resourceCard(msg);
    if (msg.kind === 'permission') return permissionUI(msg);
    if (msg.kind === 'test') return testUI(msg);
    if (msg.kind === 'run') return runUI(runById(msg.data.runId));
    if (msg.kind === 'result') return resultUI(runById(msg.data.runId));
    if (msg.kind === 'change') return changeUI(msg);
    if (msg.kind === 'publish-edit') return publishEditUI(msg);
    if (msg.kind === 'publish-confirm') return publishConfirmUI(msg);
    if (msg.kind === 'audit') return auditUI(msg);
    return '';
  }
  function messageUI(msg, animate) {
    return '<article class="ab-message ' + msg.role + (animate ? ' is-new' : '') + '" id="' + msg.id + '">' + (msg.role === 'assistant' ? '<div class="ab-message-label"><span class="ab-avatar">' + D.fish(24, 'assistant') + '</span><span>创建助手</span></div>' : '') + '<div class="ab-message-body">' + (msg.text ? p(msg.text) : '') + '<div data-ab-card="' + msg.id + '">' + cardFor(msg) + '</div></div></article>';
  }
  function welcomeUI() {
    return '<div class="ab-welcome">' + D.fish(76, 'hero') + '<h1>把一个想法，做成可用的 Agent</h1><p>先说想解决的事，我们边聊、边试、边完善。</p><button type="button" class="ab-suggestion" data-ab-action="fill" data-template="idea-example">试试：做个竞品分析助手</button></div>';
  }
  function suggestionsUI() {
    var items = !project.draft ? project.awaiting === 'audience' ? [['产品团队 · 跟踪竞品', 'audience-example']] : [['竞品分析助手示例', 'idea-example']] : project.paused ? [['继续创建', 'continue']] : [['先试跑 A 公司', 'trial'], ['限定近 7 天', 'time'], ['准备发布', 'publish'], ['暂停创建', 'pause']];
    return items.map(function (item) { return '<button type="button" class="ab-suggestion" data-ab-action="fill" data-template="' + item[1] + '">' + E(item[0]) + '</button>'; }).join('');
  }
  function composerUI() {
    return '<div class="ab-compose-wrap"><div class="ab-suggestions" id="ab-suggestions">' + suggestionsUI() + '</div><p class="ab-compose-hint" id="ab-compose-hint">' + E(project.hint || defaultHint()) + '</p><form class="ab-composer" data-ab-composer><textarea id="ab-input" aria-label="描述 Agent 需求" placeholder="描述想法，或告诉我想调整的地方" rows="2">' + E(project.input) + '</textarea><div class="ab-compose-footer"><span>' + I('agent-preset-outline', 14) + ' 对话式创建 <span class="ab-compose-local">· 本地原型</span></span><button id="ab-send" class="ab-send" type="submit" aria-label="发送创建需求" title="发送创建需求">' + I('send-outline', 21) + '</button></div></form><p class="ab-prototype-note">资料、工具、试跑与审核均为本地模拟，不产生外部操作</p></div>';
  }
  var TABS = [['task', '任务', 'agent-preset-outline'], ['resources', '资源', 'layers-outline'], ['behavior', '行为', 'sliders-two-outline'], ['tests', '验证', 'check-outline'], ['publish', '发布', 'globe-outline']];
  function workspaceInner() {
    var draft = project.draft, html = '';
    if (!draft) return '<div class="ab-ws-section"><h3>先聊清楚一个目标</h3><p class="ab-note">第一份草稿会在确认使用对象和目的后出现。已知要求、暂定假设和待确认项会分开记录。</p></div>';
    if (activeTab === 'task') {
      html = '<div class="ab-ws-section"><h3>' + E(draft.name) + '</h3><p>' + E(draft.goal) + '</p><div class="ab-kv"><span>使用对象</span><span>' + E(draft.audience) + '</span></div><div class="ab-kv"><span>输入</span><span>指定公司 / 研究问题 / 可选参考资料</span></div><div class="ab-kv"><span>输出</span><span>' + E(draft.output) + '</span></div></div><div class="ab-ws-section"><h3>' + tag('用户已确认', 'success') + '</h3>' + draft.confirmed.map(function (item) { return '<div class="ab-requirement">' + p(item.label) + '<small>来源：' + E(item.source) + '</small></div>'; }).join('') + '</div><div class="ab-ws-section"><h3>' + tag('助手暂定', 'muted') + '</h3>' + draft.assumed.map(function (item) { return p(item.label, 'ab-note'); }).join('') + '</div><div class="ab-ws-section"><h3>' + tag('待确认', 'warning') + '</h3>' + p((draft.days ? '' : '资料的时间范围\n') + (accepted() ? '' : '实际输出是否满足业务需要\n') + (!draft.description ? '发布简介与使用范围' : '真实工具接入与集成验证'), 'ab-note') + '</div>';
    } else if (activeTab === 'resources') {
      html = '<div class="ab-ws-section"><h3>知识资料</h3>' + (draft.materials.length ? draft.materials.map(function (id) { return '<div class="ab-requirement">' + p(resourceName(id)) + tag('可用 · 样本 v1', 'success') + '</div>'; }).join('') : p('尚未接入资料', 'ab-note')) + button('选择或替换资料', 'resources', '', 'quiet') + '</div><div class="ab-ws-section"><h3>工具与授权</h3>' + p(draft.tool === 'search' ? '公开搜索 · 模拟工具' : draft.tool === 'local' ? '仅本地资料读取' : '等待选择工具范围') + p(project.permission.scope || '没有启用搜索或外部访问', 'ab-note') + tag(project.permission.status === 'granted' ? '演示授权有效' : project.permission.status === 'denied' ? '已拒绝' : project.permission.status === 'local' ? '无需联网授权' : '未连接', 'muted') + '</div><div class="ab-ws-section"><h3>共享边界</h3>' + p('资料只在当前项目引用；使用者需独立授权，不继承创建者凭证。原型不收集真实凭证。', 'ab-note') + '</div>';
    } else if (activeTab === 'behavior') {
      html = '<div class="ab-ws-section"><h3>执行指令</h3>' + p(draft.goal) + p('资料范围：' + (draft.days ? '最近 ' + draft.days + ' 天' : '尚未限定，试跑后确认')) + p('输出：' + draft.output) + p(draft.insight ? '逐条区分事实、产品影响与行动建议；证据不足标记不确定。' : '先提炼动态与摘要，不编造缺失事实。') + '</div><div class="ab-ws-section"><h3>停止与失败处理</h3>' + p('资料不足时说明未找到；连接失败时保留结果并提供重试；不执行定时或外部写入。', 'ab-note') + '</div><div class="ab-ws-section"><h3>修订记录</h3><div class="ab-version-list">' + project.revisions.slice().reverse().map(function (record) { return '<div class="ab-revision-row"><div><span>r' + record.rev + (record.rev === project.rev ? ' · 当前' : '') + '</span><small>' + E(record.summary) + '</small></div>' + (record.rev !== project.rev ? button('恢复', 'restore', 'data-rev="' + record.rev + '"', 'quiet') : '') + '</div>'; }).join('') + '</div></div>';
    } else if (activeTab === 'tests') {
      html = '<div class="ab-ws-section"><h3>试跑记录</h3>' + (project.runs.length ? project.runs.slice().reverse().map(function (run) { var status = run.effect !== project.effect ? '已过期' : run.status === 'completed' ? run.passed ? '模拟达标' : '未达标' : { running: '运行中', paused: '已暂停', cancelled: '已取消', error: '失败', empty: '无结果' }[run.status]; return '<div class="ab-revision-row"><div><span>r' + run.rev + ' · A 公司合成样例</span><small>' + E(status) + '</small></div>' + button('定位', 'locate-run', 'data-run="' + run.id + '"', 'quiet') + '</div>'; }).join('') : p('还没有运行记录', 'ab-note')) + button('准备模拟试跑', 'prepare-test', '', '') + '</div><div class="ab-ws-section"><h3>效果确认</h3>' + p(accepted() ? '创建者已认可当前效果' : '等待达标测试与创建者反馈', 'ab-note') + p('模拟通过只能证明演示逻辑；真实集成测试尚未接入。费用未知。', 'ab-note') + '</div>';
    } else {
      html = '<div class="ab-ws-section"><h3>演示审核条件</h3>' + gates().map(function (item) { return checkRow(item.ok, item.text); }).join('') + button('准备发布信息', 'publish', '', 'primary') + '</div><div class="ab-ws-section"><h3>发布快照</h3>' + (project.submissions.length ? project.submissions.map(function (item) { return p('r' + item.rev + ' · ' + ({ submitting: '提交中', review: '演示审核中', approved: '演示已上架', rejected: '演示退回', paused: '演示暂停' }[item.status])) + '<small>' + E(item.id) + '</small>'; }).join('') : p('尚未提交', 'ab-note')) + p('已提交快照与继续编辑的草稿分离。公开发布、计费及真实审核接口未接入。', 'ab-note') + '</div>';
    }
    return html;
  }
  function workspaceUI() {
    return '<button type="button" class="ab-workspace-backdrop" data-ab-action="close-workspace" aria-label="关闭 Agent 工作区" hidden></button><aside class="ab-workspace' + (panelOpen ? ' is-open' : '') + '" id="ab-workspace" aria-label="Agent 草稿工作区"><header class="ab-workspace-head"><div><h2>Agent 工作区</h2><small id="ab-workspace-revision">' + (project.rev ? 'r' + project.rev + ' · ' + (memoryOnly ? '仅当前页面' : '草稿已保存') : '探索中 · 尚未形成草稿') + '</small></div><button type="button" class="icon-button" data-ab-action="close-workspace" aria-label="关闭工作区" title="关闭工作区">' + I('close-outline', 16) + '</button></header><nav class="ab-ws-tabs" aria-label="草稿信息">' + TABS.map(function (item) { return '<button type="button" data-ab-action="tab" data-tab="' + item[0] + '" class="' + (activeTab === item[0] ? 'active' : '') + '" aria-pressed="' + (activeTab === item[0]) + '">' + I(item[2], 14) + E(item[1]) + '</button>'; }).join('') + '</nav><div class="ab-ws-content" id="ab-workspace-content">' + workspaceInner() + '</div><footer class="ab-workspace-footer">' + button('导出当前草稿', 'export', '', 'quiet', !project.draft) + '<span>仅本地保存</span></footer></aside>';
  }
  function renderPage() {
    if (!project) load();
    return '<section class="ab-page"><header class="ab-topbar"><div class="ab-topbar-title"><span>' + I('agent-preset-outline', 18) + '</span><div><h1>创建 Agent</h1><span>对话探索 · 边试边完善</span></div>' + tag('交互原型', 'muted') + '</div><div class="ab-topbar-actions">' + button('新建', 'new', '', 'quiet') + '<button type="button" class="ab-btn" data-ab-action="workspace" aria-controls="ab-workspace" aria-expanded="false">' + I('panel-left-outline', 15) + '工作区</button></div></header>' + (memoryOnly ? '<div class="ab-error">浏览器存储不可用，当前内容仅在本页保留</div>' : '') + '<div class="ab-layout"><div class="ab-conversation"><div class="ab-thread" id="ab-thread" aria-label="Agent 创建对话"><div class="ab-thread-inner" id="ab-thread-inner">' + (project.messages.length ? project.messages.map(function (msg) { return messageUI(msg, false); }).join('') : welcomeUI()) + '</div></div>' + composerUI() + '</div>' + workspaceUI() + '</div></section>';
  }
  function redraw(scroll) {
    if (!isBuilder) return;
    var thread = document.getElementById('ab-thread'), inner = document.getElementById('ab-thread-inner');
    if (!inner) return;
    var oldIds = Array.from(inner.querySelectorAll('.ab-message')).map(function (el) { return el.id; });
    inner.innerHTML = project.messages.length ? project.messages.map(function (msg) { return messageUI(msg, oldIds.indexOf(msg.id) < 0); }).join('') : welcomeUI();
    var waiting = document.getElementById('ab-pending'); if (waiting) waiting.remove();
    if (pendingReply) inner.insertAdjacentHTML('beforeend', '<div class="ab-loading" id="ab-pending" role="status">' + D.fish(22, 'assistant') + '<span>正在整理需求…</span></div>');
    var input = document.getElementById('ab-input');
    if (input) { input.value = project.input; updateInput(input); }
    var suggestions = document.getElementById('ab-suggestions'); if (suggestions) suggestions.innerHTML = suggestionsUI();
    updateWorkspace();
    if (scroll) thread.scrollTop = thread.scrollHeight;
  }
  function updateCards() {
    project.messages.forEach(function (msg) {
      if (msg.kind !== 'run') return;
      var target = document.querySelector('[data-ab-card="' + msg.id + '"]'); if (target) target.innerHTML = cardFor(msg);
    });
  }
  function updateWorkspace() {
    var content = document.getElementById('ab-workspace-content'); if (content) content.innerHTML = workspaceInner();
    var rev = document.getElementById('ab-workspace-revision'); if (rev) rev.textContent = project.rev ? 'r' + project.rev + ' · ' + (memoryOnly ? '仅当前页面' : '草稿已保存') : '探索中 · 尚未形成草稿';
    var exportButton = document.querySelector('[data-ab-action="export"]'); if (exportButton) exportButton.disabled = !project.draft;
    document.querySelectorAll('.ab-sidebar-history a').forEach(function (link) {
      if (link.getAttribute('href') === 'agent-builder.html?id=' + project.id) { var label = link.querySelector('.session-name'); if (label && project.draft) label.textContent = project.draft.name; }
    });
  }
  function load() {
    var id = params.get('id') || uid('agent');
    project = readJSON(PREFIX + id, null);
    if (!project || project.schema !== 1 || !Array.isArray(project.messages)) {
      project = fresh(id);
      var incoming = new URLSearchParams(location.hash.slice(1)).get('intent');
      if (incoming) { message('user', incoming); handleText(incoming); }
    }
    if (!params.get('id')) history.replaceState(null, '', location.pathname + '?id=' + encodeURIComponent(project.id));
    project.runs.forEach(function (run) { if (run.status === 'running') { run.status = 'paused'; run.lastTick = 0; } });
    project.messages.forEach(function (msg) { if (msg.kind === 'resources' && msg.data.status === 'parsing') { msg.data.status = 'idle'; say('页面已恢复，资料解析暂停。已选内容保留，可重新解析。'); } });
    project.submissions.forEach(function (item) { if (item.status === 'submitting') item.status = 'review'; });
    if (project.pendingText) { var pendingText = project.pendingText; project.pendingText = ''; handleText(pendingText); }
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    persist();
  }
  function drawer(close) {
    var workspace = document.getElementById('ab-workspace'), layout = document.querySelector('.ab-layout');
    if (!workspace || !layout) return;
    var narrow = innerWidth <= 1100;
    if (narrow) panelOpen = close ? false : !panelOpen;
    else { layout.classList.toggle('workspace-hidden', close || !layout.classList.contains('workspace-hidden')); panelOpen = false; }
    workspace.classList.toggle('is-open', panelOpen);
    var backdrop = document.querySelector('.ab-workspace-backdrop'); if (backdrop) { backdrop.hidden = !panelOpen; backdrop.classList.toggle('is-open', panelOpen); }
    workspace.inert = narrow ? !panelOpen : layout.classList.contains('workspace-hidden');
    var toggle = document.querySelector('[data-ab-action="workspace"]');
    if (toggle) toggle.setAttribute('aria-expanded', String(narrow ? panelOpen : !layout.classList.contains('workspace-hidden')));
    if (narrow && panelOpen) {
      document.querySelector('.ab-conversation').inert = true;
      workspace.setAttribute('role', 'dialog'); workspace.setAttribute('aria-modal', 'true');
      setTimeout(function () { if (panelOpen && innerWidth <= 1100) workspace.querySelector('button').focus(); }, 220);
    } else {
      workspace.removeAttribute('role'); workspace.removeAttribute('aria-modal');
      document.querySelector('.ab-conversation').inert = false; if (close && toggle) toggle.focus();
    }
  }
  function bind() {
    if (!isBuilder) return;
    document.body.classList.add('agent-builder-mode');
    var input = document.getElementById('ab-input'); if (input) updateInput(input);
    var workspace = document.getElementById('ab-workspace'); if (workspace) workspace.inert = innerWidth <= 1100 && !panelOpen;
    var toggle = document.querySelector('[data-ab-action="workspace"]'); if (toggle) toggle.setAttribute('aria-expanded', String(innerWidth > 1100));
    var thread = document.getElementById('ab-thread'); if (thread && project.messages.length) thread.scrollTop = thread.scrollHeight;
  }
  function start(text) {
    project = fresh(); message('user', text); handleText(text); persist();
    var destination = 'agent-builder.html?id=' + encodeURIComponent(project.id);
    if (location.protocol === 'file:') destination += '#intent=' + encodeURIComponent(text);
    location.href = destination;
  }
  function isIntent(text) { return !/不要创建|不想创建|不需要创建|别创建/.test(text) && (/(?:创建|搭建|构建|做个|做一个|制作).{0,30}(?:agent|智能体|助手)/i.test(text) || /(?:agent|智能体).{0,20}(?:创建|搭建)/i.test(text)); }
  function homeEntry() {
    var recent = catalog()[0];
    return '<div class="ab-home-entry"><button type="button" data-ab-home="create"><span class="ab-home-entry-icon">' + I('agent-preset-outline', 16) + '</span><span class="ab-home-entry-copy">创建 Agent <small>一句话开始，边聊边试</small></span>' + I('chevron-right-outline', 13) + '</button>' + (recent ? '<a href="agent-builder.html?id=' + E(recent.id) + '">继续草稿 ' + I('chevron-right-outline', 12) + '</a>' : '') + '</div><div class="ab-home-prompts" id="ab-home-prompts" hidden><span>替换【】中的内容后发送</span><button type="button" data-ab-home="example">使用竞品分析示例</button><button type="button" data-ab-home="cancel">取消</button></div>';
  }
  function historyLinks() {
    return '<section class="ab-sidebar-history" aria-label="Agent 创建草稿">' + catalog().slice(0, 2).map(function (item) { return '<a class="session-row' + (isBuilder && project && project.id === item.id ? ' active' : '') + '" href="agent-builder.html?id=' + E(item.id) + '">' + I('agent-preset-outline', 13) + '<span class="session-name">' + E(item.name) + '</span><span class="session-age">草稿</span></a>'; }).join('') + '</section>';
  }
  var TEMPLATES = {
    'idea-example': '做个可以反复使用的竞品分析助手。',
    'audience-example': '这个 Agent 主要给产品团队使用，用来跟踪竞品动态，支持产品规划。每条动态都要保留来源。',
    trial: '先拿 A 公司试跑一次，使用合成样例。', time: '请只使用最近 7 天的资料，资料不足时明确说明，不用旧闻补齐。',
    publish: '准备发布，先检查当前版本是否满足条件。', pause: '暂停创建，保留当前草稿。', continue: '继续创建。'
  };
  document.addEventListener('click', function (event) {
    var homeButton = event.target.closest('[data-ab-home]');
    if (homeButton) {
      var input = document.getElementById('composer-input'), prompts = document.getElementById('ab-home-prompts');
      if (!input) return;
      if (homeButton.dataset.abHome === 'create') { input.dataset.abPrevious = input.value; input.value = '我想创建一个可重复使用的 Agent，帮助【使用对象】完成【要解决的任务】。'; if (prompts) prompts.hidden = false; }
      else if (homeButton.dataset.abHome === 'example') input.value = example;
      else { input.value = input.dataset.abPrevious || ''; if (prompts) prompts.hidden = true; }
      input.dispatchEvent(new Event('input', { bubbles: true })); input.focus();
      var match = /【[^】]+】/.exec(input.value); if (match) input.setSelectionRange(match.index, match.index + match[0].length);
      return;
    }
    var el = event.target.closest('[data-ab-action]'); if (!el || !isBuilder) return;
    event.preventDefault();
    var action = el.dataset.abAction, msg = project.messages.find(function (item) { return item.id === el.dataset.msg; });
    if (action === 'workspace') { drawer(false); return; }
    if (action === 'close-workspace') { drawer(true); return; }
    if (action === 'tab') { activeTab = el.dataset.tab; document.querySelectorAll('.ab-ws-tabs button').forEach(function (button) { button.classList.toggle('active', button === el); button.setAttribute('aria-pressed', String(button === el)); }); updateWorkspace(); return; }
    if (action === 'fill') { setInput(TEMPLATES[el.dataset.template] || '', '示例已填入，可直接修改后发送', true); return; }
    if (action === 'new') { persist(); location.href = 'agent-builder.html?id=' + uid('agent'); return; }
    if (action === 'parse-resources' || action === 'synthetic') { if (msg) parseResources(msg, action === 'synthetic'); return; }
    if (action === 'grant' || action === 'local' || action === 'deny') {
      if (!msg || stale(msg.data.rev) || msg.data.done) return;
      if (action === 'deny') {
        msg.data.done = true; project.permission.status = 'denied';
        say('搜索授权已拒绝，草稿保持不变。你可以输入“仅使用本地资料试跑”，无需联网权限。');
        setInput('仅使用本地资料试跑，不启用搜索。', '可以改用低权限方案，也可以暂停创建');
      } else { setTool(action === 'grant' ? 'search' : 'local', msg); return; }
    } else if (action === 'start-run') { if (msg) startRun(msg); return; }
    else if (action === 'cancel-run' || action === 'resume-run') {
      var run = runById(el.dataset.run); if (!run) return;
      if (action === 'cancel-run' && ['running', 'paused'].indexOf(run.status) >= 0) { if (run.status === 'running') clearInterval(timer); run.status = 'cancelled'; say('本次运行已取消，未发生外部操作。草稿与已完成步骤仍保留，可以重新试跑。'); }
      else if (action === 'resume-run' && run.status === 'paused' && !running()) { run.status = 'running'; run.lastTick = Date.now(); beginTimer(); }
    } else if (action === 'feedback-time') {
      setInput('结果中“21 天前发布的年度计划”超出了需要的时效，请只使用最近【天数】天的资料。', '填写天数后发送，例如 7 天', true); return;
    } else if (action === 'feedback-depth') {
      setInput('这份分析还太浅，请补充事实证据、对产品的影响和可执行建议，证据不足时明确说明。', '可编辑这段反馈，发送后会保存新修订', true); return;
    } else if (action === 'accept-run') { acceptRun(el.dataset.run); }
    else if (action === 'prepare-test') { ensureResources(); }
    else if (action === 'resources') { say('选择资料会生成新的修订，相关测试需要重跑。', 'resources', { rev: project.rev, selected: project.draft.materials.filter(function (id) { return id !== 'synthetic'; }), status: 'idle', done: false }); }
    else if (action === 'undo') { if (msg && !stale(msg.data.rev)) restore(msg.data.beforeRev); }
    else if (action === 'restore') { restore(Number(el.dataset.rev)); }
    else if (action === 'publish') { showPublish(); }
    else if (action === 'save-publish') {
      if (!msg || stale(msg.data.rev)) return;
      var form = msg.data.form;
      if (!form.name.trim() || !form.description.trim()) { msg.data.errors = '请填写名称与简介；已填内容已保留'; }
      else {
        var next = clone(project.draft); Object.keys(form).forEach(function (key) { next[key] = form[key].trim(); });
        if (JSON.stringify(next) !== JSON.stringify(project.draft)) commit(next, '保存应用名称、简介与可见范围', '发布信息卡');
        say('发布信息已保存。请查看检查结果，最后再确认准确修订与范围。', 'publish-confirm', { rev: project.rev, scope: project.draft.scope, confirmed: false });
      }
    } else if (action === 'submit-publish') {
      if (!msg || stale(msg.data.rev) || !msg.data.confirmed || !gates().every(function (item) { return item.ok; })) return;
      var existing = project.submissions.find(function (item) { return item.rev === project.rev && item.scope === project.draft.scope && ['submitting', 'review', 'approved'].indexOf(item.status) >= 0; });
      if (existing) { D.toast('此快照已提交，沿用同一审核请求'); return; }
      project.appId = project.appId || uid('app');
      var submission = { id: uid('review'), appId: project.appId, version: 'v1.' + project.submissions.length, rev: project.rev, scope: project.draft.scope, snapshot: clone(project.draft), runId: project.acceptance.runId, status: 'submitting', at: now() };
      project.submissions.push(submission); msg.data.submissionId = submission.id; msg.data.submittedChecks = clone(gates());
      say('已生成不可变的发布快照，正在记录本地审核请求。', 'audit', { id: submission.id });
      persist(); redraw(true);
      setTimeout(function () { submission.status = 'review'; persist(); redraw(true); }, 700); return;
    } else if (/^audit-/.test(action)) {
      var item = project.submissions.find(function (submission) { return submission.id === el.dataset.submission; }); if (!item) return;
      if (action === 'audit-approve' && item.status === 'review') item.status = 'approved';
      else if (action === 'audit-reject' && item.status === 'review') item.status = 'rejected';
      else if (action === 'audit-pause' && item.status === 'approved') item.status = 'paused';
      else if (action === 'audit-resume' && item.status === 'paused') item.status = 'approved';
    } else if (action === 'edit-after-publish') { setInput('请把资料范围改为最近【天数】天。', '这会更新草稿，已提交快照保持不变', true); return; }
    else if (action === 'locate-run') {
      var target = project.messages.slice().reverse().find(function (item) { return item.data.runId === el.dataset.run; });
      if (target) { var node = document.getElementById(target.id), thread = document.getElementById('ab-thread'); if (node && thread) thread.scrollTop += node.getBoundingClientRect().top - thread.getBoundingClientRect().top - 20; }
      if (innerWidth <= 1100) drawer(true); return;
    } else if (action === 'export') {
      var blob = new Blob([JSON.stringify({ prototype: true, id: project.id, revision: project.rev, definition: project.draft, permissionScope: project.permission.scope, limitations: '本地模拟；未接入真实执行、计费与审核；不含凭证' }, null, 2)], { type: 'application/json;charset=utf-8' });
      var link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'Agent草稿-r' + project.rev + '.json'; link.click(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000); return;
    }
    persist(); redraw(true);
  });
  document.addEventListener('input', function (event) {
    var el = event.target;
    if (el.id === 'composer-input') {
      var submit = el.form && el.form.querySelector('.send-button');
      if (submit && missing(el.value) && isIntent(el.value)) submit.disabled = true;
      return;
    }
    if (!isBuilder || !project) return;
    if (el.id === 'ab-input') { project.input = el.value; project.hint = ''; updateInput(el); persist(); }
    if (el.dataset.abMeta) {
      var msg = project.messages.find(function (item) { return item.id === el.dataset.msg; });
      if (msg) { msg.data.form[el.dataset.abMeta] = el.value; persist(); }
    }
  });
  document.addEventListener('change', function (event) {
    if (!isBuilder || !project) return;
    var el = event.target, msg = project.messages.find(function (item) { return item.id === el.dataset.msg; }); if (!msg) return;
    if (el.hasAttribute('data-ab-resource')) {
      if (el.checked && msg.data.selected.indexOf(el.dataset.abResource) < 0) msg.data.selected.push(el.dataset.abResource);
      if (!el.checked) msg.data.selected = msg.data.selected.filter(function (id) { return id !== el.dataset.abResource; });
      var node = document.querySelector('[data-ab-card="' + msg.id + '"]'); if (node) node.innerHTML = resourceCard(msg);
    }
    if (el.hasAttribute('data-ab-sample')) msg.data.sample = el.value;
    if (el.hasAttribute('data-ab-publish-confirm')) {
      msg.data.confirmed = el.checked;
      var cardNode = document.querySelector('[data-ab-card="' + msg.id + '"]'); if (cardNode) cardNode.innerHTML = publishConfirmUI(msg);
    }
    if (el.dataset.abMeta) msg.data.form[el.dataset.abMeta] = el.value;
    persist();
  });
  document.addEventListener('submit', function (event) {
    if (event.target.hasAttribute('data-ab-composer')) { event.preventDefault(); send(document.getElementById('ab-input').value); }
  });
  document.addEventListener('keydown', function (event) {
    if (!isBuilder) return;
    if (event.key === 'Escape' && panelOpen) { drawer(true); return; }
    if (event.target.id === 'ab-input' && event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); event.target.form.requestSubmit(); }
    if (event.key === 'Tab' && panelOpen && innerWidth <= 1100) {
      var nodes = Array.from(document.querySelectorAll('#ab-workspace button, #ab-workspace a, #ab-workspace input, #ab-workspace select')).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
      var first = nodes[0], last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('resize', function () {
    if (!isBuilder || !project) return;
    var workspace = document.getElementById('ab-workspace'), layout = document.querySelector('.ab-layout'); if (!workspace) return;
    var visible = innerWidth > 1100 ? !layout.classList.contains('workspace-hidden') : panelOpen;
    var focusHidden = !visible && workspace.contains(document.activeElement);
    workspace.inert = !visible;
    document.querySelector('.ab-conversation').inert = innerWidth <= 1100 && panelOpen;
    if (innerWidth <= 1100 && panelOpen) { workspace.setAttribute('role', 'dialog'); workspace.setAttribute('aria-modal', 'true'); }
    else { workspace.removeAttribute('role'); workspace.removeAttribute('aria-modal'); }
    var backdrop = document.querySelector('.ab-workspace-backdrop'); if (backdrop) { backdrop.hidden = innerWidth > 1100 || !panelOpen; backdrop.classList.toggle('is-open', innerWidth <= 1100 && panelOpen); }
    var toggle = document.querySelector('[data-ab-action="workspace"]'); if (toggle) { toggle.setAttribute('aria-expanded', String(visible)); if (focusHidden) toggle.focus(); }
  });
  window.addEventListener('storage', function (event) {
    if (!isBuilder || !project || event.key !== PREFIX + project.id || !event.newValue) return;
    var incoming; try { incoming = JSON.parse(event.newValue); } catch (error) { return; }
    if (incoming.updatedAt > project.updatedAt) {
      var input = project.input; project = incoming; project.input = input;
      if (running()) { clearInterval(timer); running().status = 'paused'; }
      redraw(false); D.toast('已同步另一页面的草稿，未发送文字保留在输入框');
    }
  });
  window.DSH_AGENT_BUILDER = { bind: bind, start: start, isIntent: isIntent, hasMissing: missing, homeEntry: homeEntry, historyLinks: historyLinks };
  window.DSH_PAGES['agent-builder'] = { title: '创建 Agent', render: renderPage };
}());
