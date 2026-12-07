(function () {
  'use strict';

  const pad = value => String(value).padStart(2, '0');
  const iso = value => new Date(value).toISOString();
  const seedId = number => 'ae84d103-7906-41e5-b7d8-' + number.toString(16).padStart(12, '0');
  const sources = ['Codex', 'Harness'];
  const projectNames = ['个人 AI 工作台', '团队知识库助手', '每日精选采集流'];
  const news = [
    ['让助手读懂项目，从一份可验证的任务清单开始', '一条模糊的需求，往往要经过几轮对话才能成为可交付的任务。\n本期把团队正在使用的交接清单拆成三个部分：目标、相关文件和验收方式。\n即使换一段新对话，接手的人也知道从哪里继续，以及怎样确认工作完成。', '模型选型笔记：何时需要推理，何时优先响应', '用浏览器快照复查交互细节', '把知识库引用放回答案旁边', '减少重复上下文的缓存实践', '值得收藏的开源评测工具'],
    ['从检索到引用，让知识库答案经得起回查', '当同一条规则出现在多份文档里，答案需要说明采用了哪一个版本。\n我们从三份真实格式的示例手册出发，比较按标题分段与按页分段的效果。\n附上一套回查步骤，用原文位置和发布日期核对每个结论。', '为长文档保留章节路径', '如何给检索结果做去重', '一份面向编辑的引用核对表', '把网页笔记同步到本地索引', '小规模测试集也能发现召回盲点'],
    ['用半小时读懂助手账单里的缓存与输出', '相同的总用量，可能来自频繁重复的输入，也可能来自一份很长的回答。\n我们把一天的请求按半小时拆开，分别标出缓存读取和新增处理。\n两条曲线放在一起，便能找出最值得缩短的上下文。', '从调用记录辨认重复输入', '代码评审如何控制上下文大小', '推理模型与日常对话的分工', '本地时区对日报统计的影响', '给项目命名，让用量有处可查'],
    ['把日报采集变成可回看的编辑流程', '从订阅列表收到的几十条链接，到早晨可以读完的一页简报，中间有四次选择。\n编辑先检查出处与时效，再合并讲同一件事的文章。\n这期保留了每条简讯的原文入口，也记录了从候选到定稿的顺序。', '订阅源的更新频率如何安排', '如何识别重复转载的文章', '日报归档里的日期与版本', '编辑可以复用的摘要模板', '用一份小清单完成发布前检查']
  ];
  const references = ['https://developers.openai.com/codex/', 'https://api-docs.deepseek.com/', 'https://playwright.dev/docs/snapshots', 'https://docs.github.com/en/copilot', 'https://platform.openai.com/docs/guides/prompt-caching', 'https://huggingface.co/docs/evaluate/'];

  function localDay(offsetDays = 0) {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function getBriefCover(date) {
    const label = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : localDay();
    const issue = Number(label.slice(-2));
    const palette = ['#27615d', '#3b676f', '#48675b', '#345967'][issue % 4];
    const bars = [13, 20, 16, 28, 24, 35, 29, 38].map((height, index) => `<rect x="${319 + index * 12}" y="${197 - height}" width="7" height="${height}" rx="2" opacity="${index % 2 ? '.8' : '.36'}"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" viewBox="0 0 480 280"><defs><pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse"><path d="M18 0H0V18" fill="none" stroke="#d9e0dd" stroke-width=".7"/></pattern></defs><rect width="480" height="280" fill="#eef2f0"/><rect width="480" height="280" fill="url(#grid)"/><g transform="rotate(-4 220 140)"><rect x="49" y="37" width="288" height="211" rx="7" fill="#dae2de"/><rect x="43" y="31" width="288" height="211" rx="7" fill="#fff" stroke="#bdcbc5"/><path d="M43 61h288" stroke="#dce5e0"/><g fill="${palette}" font-family="system-ui,sans-serif"><circle cx="60" cy="47" r="4"/><text x="73" y="51" font-size="10" letter-spacing="2">FIELD NOTES</text><text x="65" y="101" font-size="26" font-weight="650">AI 每日精选</text><text x="65" y="125" font-size="12" letter-spacing="1">${label.replace(/-/g, ' / ')}</text></g><g fill="#d3ddd8"><rect x="65" y="149" width="193" height="5" rx="2"/><rect x="65" y="162" width="161" height="5" rx="2"/><rect x="65" y="175" width="179" height="5" rx="2"/></g><path d="M65 202h214" stroke="#dbe2df"/><text x="65" y="220" font-family="monospace" font-size="9" fill="${palette}">EDITORIAL DESK  /  ${pad(issue)}</text></g><rect x="299" y="125" width="133" height="97" rx="7" fill="#dbe3df"/><rect x="295" y="121" width="133" height="97" rx="7" fill="#fbfdfc" stroke="#bfccc7"/><text x="310" y="143" fill="${palette}" font-family="monospace" font-size="10">SIGNALS</text><g fill="${palette}">${bars}</g><path d="M311 198h99" stroke="#cbd8d1"/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function makeEditions(now) {
    return news.map(([headline, summary, ...shorts], index) => {
      const date = localDay(-index);
      const updatedAt = iso(Math.min(now, +new Date(date + 'T08:30:00')));
      const items = [headline, ...shorts].map((title, position) => ({title, summary:position ? '' : summary, url:references[(position + index) % references.length]}));
      const url = items[0].url;
      return {date, title:'AI 每日精选 · ' + date, url, revision:1, updatedAt, items,
        leadImage:{revision:'a1b2c3d4e5f60708', archive:true, alt:`${date} 每日精选编辑手记与资料卡`},
        availability:'connected', publicationComplete:true, readerVerified:true, submissionComplete:true, deliveryScope:'external',
        channels:{wechat:'已发送', feishu:'已送达', xiaobot:'已发布'}, review:{key:'brief:' + date, date, title:headline, url, deliveredAt:updatedAt}};
    });
  }

  function makeTasks(now) {
    const clock = millis => { const date = new Date(millis); return pad(date.getHours()) + ':' + pad(date.getMinutes()); };
    const today = localDay();
    const start = now + 35 * 60000, end = start + 45 * 60000;
    const meeting = end < +new Date(localDay(1) + 'T00:00:00') ? `${clock(start)}-${clock(end)} 评审本周交付与体验走查（45m） https://vc.feishu.cn/j/884210935` : '整理本周交付与体验走查的评审意见（45m）';
    const themes = [ ['梳理用户访谈里的高频问题', '给新手指引补充操作截图'], ['核对工作台任务状态流转', '整理知识库检索反馈'], ['更新采集源与编辑清单', '回归检查日报归档'], ['整理下次发布说明', '核对移动端排版'], ['补充团队知识库示例问答', '整理试用反馈及优先级'], ['检查项目交付清单', '与编辑核对本周选题'], ['归档上周的需求决策', '复查助手交接流程'] ];
    const tasks = [];
    function add(date, slot, title, group, checked, more = {}) {
      tasks.push({id:seedId(date ? Number(date.replace(/-/g,'')) * 100 + slot : 600 + slot), title, dueDate:date,
        group, status:checked ? 'done' : 'todo', priority:'normal', owner:'human', link:null, source:'profile', canCheck:true,
        archived:false, revision:1, createdAt:now, updatedAt:now, ...more});
    }
    for (let offset = -6; offset <= 7; offset++) {
      const date = localDay(offset);
      const titles = offset === 0 ? ['阅读 AI 每日精选，标记两条参考资料', '完善工作台本周交付清单（30m）', meeting, '把知识库试用反馈整理到需求池', '回顾今日进展，准备明天的主线'] : themes[(offset + 7) % 7];
      titles.forEach((title, index) => add(date, index, title, index < (offset === 0 ? 2 : 1) ? '上午' : '下午', offset < 0 || (offset === 0 && index === 0),
        offset === 0 && index === 1 ? {note:'先核对本周承诺的三项交付，记录需要产品确认的边界。'} : {}));
    }
    for (const offset of [-3, 2]) add(localDay(offset), 90, offset < 0 ? '编辑流程试运行' : '知识库引用质量抽查', '下午', offset < 0, {endDate:localDay(offset + 1)});
    ['梳理下一期日报选题', '预留时间回访试用团队'].forEach((title, index) => add(null, index, title, '待安排', false, {weekOf:today}));
    return tasks;
  }

  function makeProjects(now) {
    const threads = [projectNames[0], projectNames[1], '工作台体验回访'].map((title,index) => ({id:seedId(20 + index), title, source:'harness'}));
    const codexThreads = [projectNames[2], '周报整理与代码巡检', '文档索引实验'].map((title,index) => ({id:seedId(30 + index), title, source:'codex', hostId:'local'}));
    const needs = [['支持跨日复制计划', '为项目需求增加优先级', '为额度视图增加最近更新提示'], ['按版本筛选知识条目', '答案旁展示段落引用'], ['日报采集增加重复链接检查', '保留刊期的原始配图']];
    const notes = {};
    const shortcuts = projectNames.map((title,index) => {
      const id = seedId(40 + index), thread = [threads[0], threads[1], codexThreads[0]][index];
      const version = ['0.8.8', '0.4.2', '1.1.0'][index];
      const progress = ['工作台布局与桌宠提醒已交付', '检索引用改版已送审', '采集去重规则已上线'][index];
      const row = {id, title, version, progress, threadId:thread.id, source:thread.source, revision:1, icon:index === 1 ? 'writing' : 'app'};
      notes[id] = {revision:1, progress, requirements:needs[index].map((title, order) => ({id:seedId(100 + 10 * index + order), title, done:index === 2 && order === 1, createdAt:now - order * 3600000}))};
      if (index === 1) {
        row.storeURL = 'https://chrome.google.com/webstore/devconsole/';
        row.store = {availability:'connected', checkedAt:iso(now), value:{stage:'PENDING_REVIEW', label:'商店审核中', attention:false, submittedVersions:[version], publishedVersions:['0.4.1'], history:[{id:'review', date:iso(now), label:'新版引用面板已送审', state:'Chrome 商店'}, {id:'published', date:iso(now - 4 * 86400000), label:'v0.4.1 已发布', state:'Chrome 商店'}]}};
      } else {
        row.repository = 'xuanqing-studio/' + (index ? 'daily-brief' : 'personal-workbench');
        const base = 'https://github.com/' + row.repository;
        row.githubURL = base;
        row.github = {availability:'connected', checkedAt:iso(now), value:{history:[progress, index ? '补充刊期归档索引' : '补齐周视图跨日任务', '更新使用说明与截图'].map((label, order) => {
          const sha = (index + 10 + order).toString(16).repeat(40);
          return {id:order ? 'commit:' + sha : 'release:v' + version, date:iso(now - (order + 1) * 7000000), label, state:order ? '代码已更新' : 'GitHub 已发布', url:base + (order ? '/commit/' + sha : '/releases/tag/v' + version)};
        }), pull:index ? null : {id:'pr:38', label:'补充计划卡的键盘操作', date:iso(now), state:'等待合并', url:base + '/pull/38'}}};
      }
      return row;
    });
    return {shortcuts, notes, threads, codexThreads};
  }

  function makeUsage(now) {
    function breakdown(source, names, totals, shares) {
      const remaining = {...totals};
      return names.map((name, index) => {
        const row = {name, source};
        for (const field of Object.keys(totals)) {
          row[field] = index === names.length - 1 ? remaining[field] : Math.floor(totals[field] * shares[index]);
          remaining[field] -= row[field];
        }
        row.total = row.input + row.output;
        return row;
      });
    }
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const history = Array.from({length:7}, (_, age) => {
      const date = localDay(-age), start = +new Date(date + 'T00:00:00'), end = +new Date(localDay(1 - age) + 'T00:00:00');
      const width = (end - start) / 48;
      const dailySources = sources.map((source, provider) => {
        const buckets = Array.from({length:48}, (_, slot) => {
          const at = start + slot * width, hour = slot / 2, future = at > now;
          const peak = Math.exp(-Math.pow((hour - 10.5) / 2.4, 2)) + .83 * Math.exp(-Math.pow((hour - 15.4) / 2.8, 2)) + .22 * Math.exp(-Math.pow((hour - 20) / 1.7, 2));
          const jitter = .72 + .28 * Math.sin(slot * 4.1 + provider * 3 + age * .87);
          const nonCached = future ? 0 : Math.round((90 + peak * (provider ? 11600 : 24300)) * jitter);
          const cached = Math.round(nonCached * (provider ? .35 : 1.16) * (1 + .25 * Math.cos(slot + age)));
          return {start:iso(at), end:iso(at + width), future, nonCached, cached, total:nonCached + cached};
        });
        const total = buckets.reduce((sum, row) => sum + row.total, 0), cached = buckets.reduce((sum, row) => sum + row.cached, 0);
        const output = Math.round((total - cached) * .27), totals = {input:total - output, output, cached, calls:Math.ceil(total / 4300)};
        return {source, state:'connected', buckets, total, sources:breakdown(source, [source], totals, [1]),
          models:breakdown(source, provider ? ['deepseek-chat','deepseek-reasoner'] : ['gpt-5.4','gpt-5.4-mini'], totals, [.73,.27]), projects:breakdown(source, projectNames, totals, [.53,.29,.18])};
      });
      return {date, timeZone, start:iso(start), end:iso(end), intervalMinutes:30, sources:dailySources};
    });
    function ranking(field) {
      const seen = new Map();
      for (const day of history) for (const entry of day.sources) for (const row of entry[field]) {
        const key = row.source + ':' + row.name;
        const aggregate = seen.get(key) || {name:row.name, source:row.source, input:0, output:0, cached:0, calls:0, total:0};
        for (const metric of ['input','output','cached','calls','total']) aggregate[metric] += row[metric];
        seen.set(key, aggregate);
      }
      return [...seen.values()].sort((left,right) => right.total - left.total);
    }
    return {day:history[0], history, state:'connected', checkedAt:iso(now), models:ranking('models'), projects:ranking('projects'), sources:ranking('sources'), coverage:sources.map(source => ({source, state:'connected'})),
      quotas:[{provider:'Codex', plan:'Plus', observedAt:iso(now), stale:false, windows:[{id:'primary', minutes:300, remaining:82, resetAt:iso(now + 10800000), expired:false}, {id:'secondary', minutes:10080, remaining:74, resetAt:iso(now + 4 * 86400000), expired:false}]}]};
  }

  function createInitialState() {
    const now = Date.now(), today = localDay(), projects = makeProjects(now), editions = makeEditions(now);
    const ai = {availability:'connected', items:projects.threads.slice(0,2).map((thread,index) => ({...thread, followed:true, running:false, queue:0, updatedAt:iso(now - index * 5400000), pendingInput:index ? [] : ['approval']}))};
    const friday = (5 - new Date().getDay() + 7) % 7;
    const nextFriday = localDay(friday === 0 && new Date().getHours() >= 17 ? 7 : friday);
    const automations = {availability:'connected', items:[
      {id:'daily-brief', source:'hermes', name:'日报助手', isDailyBrief:true, hermesNavigation:true, scheduleLabel:'每天 08:30', nextRunAt:iso(localDay(1) + 'T08:30:00'), status:'active', execution:{known:true,running:false}, lastRun:{status:'succeeded', startedAt:iso(Date.parse(editions[0].updatedAt) - 120000), finishedAt:editions[0].updatedAt}, result:editions[0].review},
      {id:'weekly-review', source:'codex', name:'周报整理与代码巡检', scheduleLabel:'每周五 17:00', nextRunAt:iso(nextFriday + 'T17:00:00'), status:'active', execution:{known:true,running:false}, lastRun:{status:'succeeded', finishedAt:iso(now - 5 * 86400000)}},
      {id:'knowledge-review', source:'harness', sessionId:projects.threads[1].id, name:'团队知识库助手', scheduleLabel:'每天 18:00', nextRunAt:iso(localDay(new Date().getHours() >= 18 ? 1 : 0) + 'T18:00:00'), status:'active', execution:{known:true,running:false}, lastRun:{status:'succeeded',finishedAt:iso(now - 86400000)},result:{text:'已复核近期条目的原文引用。',createdAt:iso(now - 86400000)}}]};
    const runs = ['running','done'].map((status,index) => ({id:seedId(301 + index), status, action_id:index ? 'xhs.original.image.generate' : 'xhs.original.text.generate', original_id:seedId(305 + index), result_id:index ? seedId(306) : null, created_at:iso(index ? now - 22 * 3600000 : now - 240000), updated_at:iso(index ? now - 20 * 3600000 : now - 60000), heartbeat_at:iso(index ? now - 20 * 3600000 : now - 60000)}));
    const details = Object.fromEntries(runs.map((run,index) => [run.original_id, {id:run.original_id, title:index ? '工作台的一天：从日报到交付清单' : '团队知识库试用手记', status:index ? 'done' : 'draft', image_urls:index ? [getBriefCover(today)] : []}]));
    return {today, editions, tasks:makeTasks(now), ...projects, ai, automations, usage:makeUsage(now), redflow:{connected:true, account:{id:seedId(300)}, runs, details},
      onboarding:{showExamples:false}, quotaConnections:{canConnectHarness:true, accounts:[]}, planConnection:{provider:null, canPick:true}, briefConnection:{provider:'brief', detail:'~/Documents/DailyBriefs', managed:false, lastReadAt:iso(now), canPick:true},
      assistant:{revision:1, prompt:'你是个人 AI 工作台中的 Data 助手。用简洁、自然的中文交流，先核对工作台里的项目和计划，再帮用户梳理下一步。'}, conversations:{}, retired:[]};
  }

  window.XUANQING_MOCK_DATA = {createInitialState, getBriefCover, localDay, makeUsage};
})();
