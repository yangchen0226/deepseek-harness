(function () {
  'use strict';
  var D = window.DSH;
  var key = 'dsh-replica.workbench.v2';
  var defaults = { decisions: {}, assignments: {}, feedback: false, added: [], edits: {}, shared: {}, accepted: [], activity: [], builtinAdded: [], customAgents: [], customTasks: [], evolutions: {}, reportPush: {}, paused: {}, agentOverrides: {} };
  function normalizeSaved(raw) {
    var next = Object.assign({}, defaults, raw && typeof raw === 'object' ? raw : {});
    ['added', 'accepted', 'activity', 'builtinAdded', 'customAgents', 'customTasks'].forEach(function (name) { if (!Array.isArray(next[name])) next[name] = []; });
    ['decisions', 'assignments', 'edits', 'shared', 'evolutions', 'reportPush', 'paused', 'agentOverrides'].forEach(function (name) { if (!next[name] || typeof next[name] !== 'object' || Array.isArray(next[name])) next[name] = {}; });
    return next;
  }
  var saved;
  try { saved = JSON.parse(D.read(key, '{}')); } catch (error) { saved = {}; }
  saved = normalizeSaved(saved);

  function commit(change) {
    var next = JSON.parse(JSON.stringify(saved));
    change(next);
    next.builtinAdded = normalizeBuiltinAdded(next.builtinAdded);
    if (!D.save(key, JSON.stringify(next))) {
      if (D.toast) D.toast('无法保存更改，请检查浏览器存储设置');
      return false;
    }
    saved = normalizeSaved(next);
    D.save('dsh-replica.pending-confirmations', String(allTasks().filter(function (task) { return task.status === 'review'; }).length));
    window.dispatchEvent(new Event('workbench-data-change'));
    return true;
  }
  function reloadFromStorage() {
    try { saved = normalizeSaved(JSON.parse(D.read(key, '{}'))); return true; } catch (error) { return false; }
  }
  function syncFromStorage() {
    if (!reloadFromStorage()) return false;
    window.dispatchEvent(new Event('workbench-data-change'));
    return true;
  }
  window.addEventListener('storage', syncFromStorage);
  function log(next, title, detail) { next.activity.unshift({ id: 'event-' + Date.now(), title: title, detail: detail, time: new Date().toISOString() }); }
  var agents = [
    {
      id: 'recruiter', packId: 'pack-hr-recruit', atHandle: '@招聘助理',
      trigger: '手动 @ 召唤 · 工作日 10:00 定时巡检',
      executionMode: '受控执行（外发前需人工确认）',
      knowledgeBases: ['人事招聘岗位 JD 与入职制度库', '关联我的长期记忆（记忆条目）'],
      tools: ['钉钉连接器', '批量并发解析', '安全审查护栏'],
      guardrails: '每项评分须附简历原文段落出处；未写明指标标为待核实；推荐与淘汰名单外发前须经招聘负责人确认',
      summary: '按岗位要求初筛简历，列明评分与原文依据',
      example: '初筛这批产品岗简历，列出推荐名单',
      deliverable: '候选人评估看板 · 钉钉初筛卡', artwork: 'data',
      prompt: '我们是 200 人企业的人事团队，请帮我按高级产品经理岗位要求初筛简历，附上原文依据并生成待确认名单',
      name: '招聘助理', icon: 'users-outline', scope: '人事行政部', status: 'review',
      description: '按岗位评分 SOP 初筛简历，保留原文出处，把推荐名单交给你确认',
      skills: ['简历初筛', '原文溯源', '面试推荐'], source: '企业自建',
      measure: '本周初筛 86 份', statLabel: '本周初筛', statNum: '86', statUnit: '份', version: 'v1.2'
    },
    {
      id: 'secretary', packId: 'pack-admin-meeting', atHandle: '@会议秘书',
      trigger: '会议录音归档自动触发 · 到期前 1 天 10:00 巡检',
      executionMode: '受控执行（催办外发前需人工确认）',
      knowledgeBases: ['行政休假差旅与例会督办制度库', '关联我的长期记忆（记忆条目）'],
      tools: ['拾音工牌录音转写', '企业微信连接器', '安全审查护栏'],
      guardrails: '决议与行动项须附录音时间戳出处；未明确负责人或截止期标为待指派，禁止随机挂名；催办消息外发前须人工确认',
      summary: '从会议录音提炼决议，跟进行动项与期限',
      example: '整理今日周会录音，标出待指派事项',
      deliverable: '会议纪要台账 · 企微催办卡', artwork: 'meeting',
      prompt: '请根据今日人事行政周会的录音转写提炼决议与行动项，未明确负责人的标待补齐并生成督办清单',
      name: '会议秘书', icon: 'checklist-outline', scope: '人事行政部', status: 'review',
      description: '提炼会议决议与行动项负责人，缺失信息主动提醒补齐并到期跟进',
      skills: ['纪要提炼', '缺项追问', '行动跟进'], source: '企业自建',
      measure: '本周整理 12 场', statLabel: '本周整理', statNum: '12', statUnit: '场', version: 'v1.1'
    },
    {
      id: 'onboarding', packId: 'pack-hr-onboard', atHandle: '@入职助理',
      trigger: '手动 @ 召唤 · 新员工到岗前 3 天定时核查',
      executionMode: '受控执行（提醒与领用单外发前需人工确认）',
      knowledgeBases: ['人事招聘岗位 JD 与入职制度库', '关联我的长期记忆（记忆条目）'],
      tools: ['钉钉连接器', '桌面表单协同', '安全审查护栏'],
      guardrails: '仅核查已授权入职名单与材料齐套率；不自动执行采购或越权开通系统权限；补交提醒与首周安排须经负责人确认',
      summary: '核对新人入职材料与设备，生成首周计划',
      example: '核对下周 2 位新员工的材料与电脑',
      deliverable: '入职核对看板 · 首周带教表', artwork: 'document',
      prompt: '请核对下周拟入职新员工的材料齐套率、IT 办公设备清单与首周导师带教安排，交我确认后推送提醒',
      name: '入职助理', icon: 'user-outline', scope: '人事行政部', status: 'running',
      description: '到岗前核查材料与 IT 设备清单，生成首周 5 天导师带教日程',
      skills: ['材料核查', '设备协同', '首周计划'], source: '企业自建',
      measure: '本周服务 8 人', statLabel: '本周服务', statNum: '8', statUnit: '人', version: 'v1.0'
    },
    {
      id: 'policy', packId: 'pack-admin-policy', atHandle: '@制度助手',
      trigger: '手动 @ 召唤 · 制度知识库更新实时同步',
      executionMode: '只读检索（附原文出处，零外发）',
      knowledgeBases: ['行政休假差旅与例会督办制度库', '企业现行制度共享库'],
      tools: ['制度条款精准检索', '安全审查护栏'],
      guardrails: '优先引用现行有效制度并标注原文条款出处；不代替人事审批个案折算，资料不足或存在冲突时转人工确认',
      summary: '依据现行行政制度解答休假与差旅问题',
      example: '查询年假申请条件并附制度条款出处',
      deliverable: '制度答复 · 原文条款引用', artwork: 'policy',
      prompt: '请依据现行有效的员工休假与差旅管理办法解答问题，逐条附上制度原文出处，涉及个案折算转人事确认',
      name: '制度助手', icon: 'browse-outline', scope: '全员共享', status: 'idle',
      description: '结合现行有效行政制度解答休假、差旅与物资申领咨询，每项结论附条款出处',
      skills: ['制度检索', '原文引用', '个案转人工'], source: '企业自建',
      measure: '本周答疑 32 次', statLabel: '本周答疑', statNum: '32', statUnit: '次', version: 'v1.3'
    },
    {
      id: 'mall-agent', packId: 'pack-mall-service', atHandle: '@商城售后助手',
      trigger: '售后工单进入实时拟稿 · 每日 17:30 汇总客诉',
      executionMode: '受控执行（敏感赔付脱敏拦截，超额转人工确认）',
      knowledgeBases: ['商城商品规格与公开售后库', '商城客诉阶梯赔付内部底线库', '关联我的长期记忆（记忆条目）'],
      tools: ['企业微信连接器', '安全审查护栏'],
      guardrails: '公开商品参数允许原文引用；内部阶梯赔付底线与成本价仅供内部推理严禁外露；现金退赔超 100 元自动挂起转售后主管',
      summary: '商品公开参数直引，内部赔付底线脱敏辅助',
      example: '买家反馈外箱压瘪，生成脱敏补偿回复',
      deliverable: '两段式脱敏回复 · 售后工单看板', artwork: 'research',
      prompt: '帮商城客服处理买家售后咨询：公开商品参数允许原文引用，内部阶梯赔付底线仅供内部推理严禁外露原文',
      name: '商城售后助手', icon: 'shield-outline', scope: '商城项目组', status: 'review',
      description: '商品规格原文外引，内部赔付底线仅内部推理辅助客服、严禁向买家外露',
      skills: ['参数直引', '脱敏推理', '底线拦截'], source: '企业自建',
      measure: '本周辅助 142 单', statLabel: '本周辅助', statNum: '142', statUnit: '单', version: 'v1.1'
    }
  ];
  var builtinAgents = [
    {
      id: 'builtin-research', atHandle: '@深度研究员',
      trigger: '手动 @ 召唤 · 按研究主题即时执行',
      executionMode: '只读检索（附来源清单，零外发）',
      knowledgeBases: ['企业公开资料库', '外部公开网页检索源'],
      tools: ['网页搜索与抓取', '批量并发解析', '安全审查护栏'],
      guardrails: '每项研究结论须附可核查来源出处；无法交叉验证的信息单列待确认，严禁编造数据与结论',
      summary: '查资料、核事实，形成有依据的结论', example: '帮我调研三家竞品，整理对比报告',
      deliverable: '研究报告 · 来源清单', artwork: 'research', name: '深度研究员', icon: 'globe-outline',
      description: '围绕研究问题检索和交叉核对资料，整理有来源的结论与待验证事项',
      skills: ['资料检索', '交叉验证', '研究报告'], version: 'v1.0', category: '研究分析',
      result: '研究报告 · 来源清单 · 待验证事项',
      inputs: ['研究主题与核心问题', '研究范围与时间要求', '已有资料或参考链接'],
      prompt: '请围绕【研究主题】开展深度研究，重点回答【核心问题】，范围限定为【研究范围与时间要求】。结合我提供的资料核对信息，整理研究结论、来源清单和待验证事项。'
    },
    {
      id: 'builtin-document', atHandle: '@文档助手',
      trigger: '手动 @ 召唤 · 上传参考材料时触发',
      executionMode: '受控执行（仅生成草稿与修订建议，不覆盖原稿）',
      knowledgeBases: ['当前会话参考文档', '关联我的长期记忆（记忆条目）'],
      tools: ['桌面表单协同', '安全审查护栏'],
      guardrails: '起草与改写保留原始事实与引用出处，仅输出可编辑草稿与修订建议，不自动对外发送或覆盖原文档',
      summary: '起草、改写和整理各类工作文档', example: '把这些材料整理成一份项目方案',
      deliverable: '文档草稿 · 修改建议', artwork: 'document', name: '文档助手', icon: 'deliver-doc',
      description: '根据目标整理文档结构，完成起草、润色与摘要，保留关键事实和引用',
      skills: ['文档起草', '内容润色', '摘要提炼'], version: 'v1.0', category: '办公协作',
      result: '文档草稿 · 内容摘要 · 修订建议',
      inputs: ['文档类型与用途', '目标读者与表达要求', '参考材料或待修改文档'],
      prompt: '请帮我完成一份【文档类型】，用于【文档用途】，面向【目标读者】。根据我提供的参考材料整理内容，采用【表达要求】的风格，先给出文档结构，再完成草稿。'
    },
    {
      id: 'builtin-data', atHandle: '@数据分析师',
      trigger: '手动 @ 召唤 · 上传数据文件或授权数据源时触发',
      executionMode: '只读检索（先核口径，零写入业务库）',
      knowledgeBases: ['已授权业务指标口径库', '当前上传数据文件'],
      tools: ['批量并发解析', '安全审查护栏'],
      guardrails: '分析前优先核对指标口径、缺失值与异常值；所有图表附计算口径说明，不直接修改生产业务数据',
      summary: '从业务数据中找到变化与原因', example: '分析本月销售数据，找出增长机会',
      deliverable: '分析报告 · 指标图表', artwork: 'data', name: '数据分析师', icon: 'data-outline',
      description: '检查数据口径与质量，分析关键指标和变化原因，给出可核对的图表与建议',
      skills: ['数据整理', '指标分析', '图表解读'], version: 'v1.0', category: '数据分析',
      result: '分析报告 · 指标图表 · 数据问题清单',
      inputs: ['数据文件或已授权的数据源', '分析目标与指标口径', '时间范围与对比维度'],
      prompt: '请分析我提供的【数据文件或数据源】，重点查看【分析目标与指标】，时间范围为【时间范围】，按【对比维度】比较。先核对数据口径与缺失值，再输出分析结论、图表和需要确认的问题。'
    },
    {
      id: 'builtin-meeting', atHandle: '@会议纪要助手',
      trigger: '手动 @ 召唤 · 导入会议录音或文字记录触发',
      executionMode: '受控执行（草稿输出，派发前需人工确认）',
      knowledgeBases: ['历史会议纪要模板库', '关联我的长期记忆（记忆条目）'],
      tools: ['拾音工牌录音转写', '企业微信连接器', '安全审查护栏'],
      guardrails: '严格区分已拍板决议、行动项与待讨论议题；未明确负责人或期限的信息单列待确认，不自动派单',
      summary: '把会议记录整理成可跟进的行动', example: '整理这场周会，列出负责人和期限',
      deliverable: '会议纪要 · 行动清单', artwork: 'meeting', name: '会议纪要助手', icon: 'microphone-outline',
      description: '从会议记录中提取关键结论和行动项，明确负责人、截止时间与待确认问题',
      skills: ['会议摘要', '行动提取', '事项跟进'], version: 'v1.0', category: '办公协作',
      result: '会议纪要 · 行动清单 · 待确认问题',
      inputs: ['会议录音转写或文字记录', '会议主题与参会人员', '需要重点跟进的议题'],
      prompt: '请根据我提供的【会议记录】整理【会议主题】的会议纪要，参会人员为【参会人员】，重点关注【跟进议题】。提炼结论和行动项，列明负责人、截止时间，缺失的信息单独标为待确认。'
    },
    {
      id: 'builtin-policy', atHandle: '@制度问答助手',
      trigger: '手动 @ 召唤 · 按授权制度范围实时检索',
      executionMode: '只读检索（附原文出处，零外发）',
      knowledgeBases: ['已授权企业制度知识库'],
      tools: ['制度条款精准检索', '安全审查护栏'],
      guardrails: '仅引用已授权的现行有效制度并说明适用条件与原文出处；资料不足或存在制度冲突时转人工确认',
      summary: '根据企业制度回答问题并附出处', example: '出差费用如何报销？需要哪些材料？',
      deliverable: '制度答复 · 原文引用', artwork: 'policy', name: '制度问答助手', icon: 'browse-outline',
      description: '依据已授权的有效制度回答问题，说明适用范围，附上原文出处和待确认条件',
      skills: ['制度检索', '引用溯源', '范围核对'], version: 'v1.0', category: '知识问答',
      result: '制度答复 · 原文引用 · 适用条件',
      inputs: ['需要解答的制度问题', '适用部门与人员范围', '已授权的制度文件或知识库'],
      prompt: '请依据【制度文件或知识库】回答【制度问题】，适用范围为【部门与人员范围】。优先引用当前有效制度，说明适用条件和原文出处；资料不足或存在冲突时，列出需要补充确认的信息。'
    },
    {
      id: 'builtin-writing', atHandle: '@内容创作助手',
      trigger: '手动 @ 召唤 · 指定受众与发布渠道时触发',
      executionMode: '受控执行（仅生成多版本草稿，发布前需人工确认）',
      knowledgeBases: ['品牌表达规范与参考素材库', '关联我的长期记忆（记忆条目）'],
      tools: ['网页搜索与抓取', '安全审查护栏'],
      guardrails: '输出内容提纲、文案草稿与备选标题；涉及对外价格、交付承诺与资质声明须经业务负责人审核，不自动发布',
      summary: '为不同受众和渠道创作文案', example: '帮我写一篇面向客户的新品介绍',
      deliverable: '文案草稿 · 标题备选', artwork: 'writing', name: '内容创作助手', icon: 'list-pen-outline',
      description: '结合目标受众和发布场景构思内容，整理结构与文案，支持多版本表达',
      skills: ['选题构思', '文案创作', '风格改写'], version: 'v1.0', category: '内容创作',
      result: '内容提纲 · 文案草稿 · 标题备选',
      inputs: ['创作主题与内容目标', '目标受众与发布渠道', '语气风格与长度要求'],
      prompt: '请围绕【创作主题】为【目标受众】创作一份用于【发布渠道】的内容，目标是【内容目标】，采用【语气风格】，长度控制在【长度要求】。先整理提纲，再提供文案草稿和标题备选。'
    }
  ];
  function builtinAgent(id) { return builtinAgents.find(function (item) { return item.id === id; }); }
  function normalizeBuiltinAdded(values) {
    var ids = new Set();
    return (Array.isArray(values) ? values : []).filter(function (id) {
      if (!builtinAgent(id) || ids.has(id)) return false;
      ids.add(id);
      return true;
    });
  }
  saved.builtinAdded = normalizeBuiltinAdded(saved.builtinAdded);
  function isBuiltinAdded(id) { return !!builtinAgent(id) && saved.builtinAdded.indexOf(id) >= 0; }
  function addBuiltinAgent(id) {
    if (!builtinAgent(id) || isBuiltinAdded(id)) return false;
    return commit(function (next) { next.builtinAdded.push(id); });
  }
  function currentUserRole() {
    try {
      var prof = JSON.parse(D.read('dsh-replica.apple-onboarding.v1', 'null') || 'null');
      return prof && prof.roleId ? prof.roleId : '';
    } catch (e) { return ''; }
  }
  var RESERVED_AT_HANDLES = ['@智能体构建师', '@同事导师', '@应用工匠', '@知识馆长'];
  function normalizeHandleKey(raw) {
    var clean = String(raw || '').trim().replace(/^@+/, '');
    return clean ? ('@' + clean).toLowerCase() : '';
  }
  function findHandleConflict(handleOrName, excludeId) {
    var norm = normalizeHandleKey(handleOrName);
    if (!norm) return null;
    for (var r = 0; r < RESERVED_AT_HANDLES.length; r++) {
      if (RESERVED_AT_HANDLES[r].toLowerCase() === norm) {
        return { reserved: true, atHandle: RESERVED_AT_HANDLES[r], name: RESERVED_AT_HANDLES[r].slice(1) };
      }
    }
    var customList = Array.isArray(saved.customAgents) ? saved.customAgents : [];
    var pool = customList.concat(agents, builtinAgents);
    for (var i = 0; i < pool.length; i++) {
      var item = applyAgentOverride(pool[i]);
      if (!item || !item.id || item.id === excludeId) continue;
      var itemNorm = normalizeHandleKey(item.atHandle || item.name);
      if (itemNorm === norm) {
        return { reserved: false, id: item.id, name: item.name, atHandle: item.atHandle || ('@' + item.name) };
      }
    }
    return null;
  }
  function addCustomAgent(record, logTitle, logDetail) {
    if (!record || !record.id) return false;
    var candidateHandle = record.atHandle || record.name;
    if (candidateHandle && findHandleConflict(candidateHandle, record.id)) return false;
    return commit(function (next) {
      if (!Array.isArray(next.customAgents)) next.customAgents = [];
      next.customAgents = next.customAgents.filter(function (item) { return item && item.id !== record.id; });
      next.customAgents.unshift(record);
      if (logTitle) {
        log(next, logTitle, logDetail || record.name || record.id);
      }
    });
  }
  function updateAgent(id, patch) {
    if (!id || !patch || typeof patch !== 'object') return false;
    var candidateHandle = patch.atHandle || patch.name;
    if (candidateHandle && findHandleConflict(candidateHandle, id)) return false;
    return commit(function (next) {
      if (!Array.isArray(next.customAgents)) next.customAgents = [];
      if (!next.agentOverrides || typeof next.agentOverrides !== 'object' || Array.isArray(next.agentOverrides)) next.agentOverrides = {};
      var customIdx = next.customAgents.findIndex(function (item) { return item && item.id === id; });
      if (customIdx >= 0) {
        next.customAgents[customIdx] = Object.assign({}, next.customAgents[customIdx], patch, { id: id });
      } else {
        var prev = next.agentOverrides[id] && typeof next.agentOverrides[id] === 'object' && !Array.isArray(next.agentOverrides[id]) ? next.agentOverrides[id] : {};
        next.agentOverrides[id] = Object.assign({}, prev, patch);
      }
      var existing = customIdx >= 0 ? next.customAgents[customIdx] : agents.concat(builtinAgents).find(function (item) { return item.id === id; });
      log(next, '更新智能体配置', (patch.name || (existing && existing.name) || id));
    });
  }
  function applyAgentOverride(item) {
    if (!item || !item.id) return item;
    var override = saved.agentOverrides && saved.agentOverrides[item.id];
    var merged = override && typeof override === 'object' && !Array.isArray(override)
      ? Object.assign({}, item, override)
      : Object.assign({}, item);
    if (!merged.atHandle && merged.name) merged.atHandle = '@' + String(merged.name).replace(/^@+/, '');
    if (!Array.isArray(merged.tools)) {
      merged.tools = Array.isArray(merged.plugins) ? merged.plugins.slice() : ['安全审查护栏'];
    }
    if (!Array.isArray(merged.knowledgeBases)) merged.knowledgeBases = [];
    return merged;
  }
  function roleAllowedAgentIds() {
    var r = currentUserRole();
    var base = r === 'hr' ? ['recruiter', 'onboarding', 'policy']
      : r === 'admin' ? ['secretary', 'policy']
      : r === 'mall' ? ['mall-agent', 'policy']
      : r === 'product' ? ['secretary', 'recruiter', 'policy']
      : ['recruiter', 'secretary', 'onboarding', 'policy', 'mall-agent'];
    var customIds = (Array.isArray(saved.customAgents) ? saved.customAgents : []).map(function (c) { return c && c.id; }).filter(Boolean);
    var addedBuiltinIds = normalizeBuiltinAdded(saved.builtinAdded);
    return customIds.concat(base, addedBuiltinIds);
  }
  function computeAgentStatus(id, currentTasks) {
    var related = currentTasks.filter(function (task) { return task.agent === id; });
    if (related.some(function (task) { return task.status === 'review'; })) return 'review';
    if (related.some(function (task) { return task.status === 'running'; })) return 'running';
    return 'idle';
  }
  function roleMineLabel() {
    var r = currentUserRole();
    if (r === 'hr') return '我的工作台 · 人事与招聘';
    if (r === 'admin') return '我的工作台 · 行政与运营';
    if (r === 'mall') return '我的工作台 · 电商与客服';
    if (r === 'product') return '我的工作台 · 产品与业务';
    return '我的工作台';
  }
  function allAgents() {
    var currentTasks = allTasks();
    var allowedIds = roleAllowedAgentIds();
    var customList = (Array.isArray(saved.customAgents) ? saved.customAgents : []).filter(function (item) {
      return item && item.id && item.name;
    }).map(function (item) {
      return applyAgentOverride(Object.assign({
        icon: 'agent-preset-outline',
        artwork: 'data',
        atHandle: '@' + String(item.name).replace(/^@+/, ''),
        trigger: '手动 @ 召唤',
        executionMode: '受控执行（外发前需人工确认）',
        knowledgeBases: [],
        tools: Array.isArray(item.tools) ? item.tools.slice() : (Array.isArray(item.plugins) ? item.plugins.slice() : ['安全审查护栏']),
        guardrails: '按已确认规则执行，涉及外发与高风险操作前须经人工确认',
        skills: ['原文溯源', '缺项兜底', '受控确认'],
        measure: '已完成沙盒验证后发布',
        version: 'v1.0',
        source: '对话共创'
      }, item, { status: computeAgentStatus(item.id, currentTasks) }));
    });
    return customList.concat(agents.filter(function (item) {
      return allowedIds.indexOf(item.id) >= 0;
    }).map(function (item) {
      var status = computeAgentStatus(item.id, currentTasks);
      var evolution = evolutionSuggestions.find(function (suggestion) { return suggestion.agent === item.id && evolutionState(suggestion.id).status === 'applied'; });
      return applyAgentOverride(Object.assign({}, item, { status: status, version: evolution ? evolution.toVersion : item.version }));
    }), normalizeBuiltinAdded(saved.builtinAdded).map(function (id) {
      var status = computeAgentStatus(id, currentTasks);
      return applyAgentOverride(Object.assign({}, builtinAgent(id), { builtinId: id, scope: '当前工作区', status: status, measure: status === 'idle' ? '尚未执行任务' : '有任务正在推进或待确认', source: '官方智能体' }));
    }));
  }
  var tasks = [
    { id: 'recruit-review', title: '确认产品经理初试推荐名单（3人）', agent: 'recruiter', status: 'review', summary: '已按岗位评分标准初筛 36 份简历，推荐赵明等 3 人进入初试（附简历原文段落出处）', action: '审核并裁决', time: '今天 10:40', icon: 'users-outline' },
    { id: 'meeting-owners', title: '补齐周会行动项缺失负责人（2项）', agent: 'secretary', status: 'review', summary: '从会议录音提炼 6 项行动，其中 2 项原声未明确负责人，请指派后推送提醒卡', action: '指派负责人', time: '今天 10:25', icon: 'checklist-outline' },
    { id: 'mall-review', title: '确认商城订单 #M20261128 售后补偿回复', agent: 'mall-agent', status: 'review', summary: '对照内部标准建议发放 20 元关怀券，回复草稿已隐藏内部最高赔付上限与成本底价', action: '核验并发送', time: '今天 10:18', icon: 'shield-outline' },
    { id: 'policy-review', title: '确认跨年年假折算制度答复', agent: 'policy', status: 'review', summary: '已引用《员工休假管理办法》2 处原文条款，涉及员工个案工龄核对请确认后发送', action: '审核答复', time: '今天 10:12', icon: 'browse-outline' },
    { id: 'onboarding-run', title: '核对下周 2 位新员工入职材料与电脑准备进度', agent: 'onboarding', status: 'running', summary: '核对入职材料与电脑准备进度', step: 2, steps: ['读取拟入职名单', '核对学历与离职证明齐套率', '同步办公设备与门禁申请', '生成首周导师带教日程'], time: '今天 10:35', icon: 'user-outline' },
    { id: 'meeting-run', title: '从今日会议录音提炼跨部门例会纪要', agent: 'secretary', status: 'running', summary: '整理拍板决议与行动项清单', step: 1, steps: ['归档原始会议录音', '提取拍板决议与行动项', '生成待办提醒草稿'], time: '今天 10:32', icon: 'checklist-outline' }
  ];
  var deliveries = [
    { id: 'recruit-report', title: '整理本周招聘进展', agent: 'recruiter', artifact: '招聘进展报告', count: '1 份', time: '今天 09:30', day: '2026-11-26', icon: 'deliver-doc', summary: '已汇总 3 个在招岗位的招聘漏斗、面试进展和后续安排', result: { heading: '本周招聘进展', points: ['招聘漏斗：本周收到 86 份简历，完成初筛 68 份，安排 12 场面试。', '产品经理：完成 36 份简历初筛；面试名单在独立审核任务中确认。', '客服与运营：已分别归档初筛记录和候选人对比，面试反馈按岗位汇总。', '后续安排：招聘负责人周宁于 11 月 27 日复核各岗位面试排期，保持每周更新。'] } },
    { id: 'policy-answer', title: '解答员工假期问题', agent: 'policy', artifact: '制度答复', count: '附 2 处引用', time: '今天 09:18', day: '2026-11-26', icon: 'link-outline', summary: '已依据现行《员工休假管理办法》整理年假折算口径，并附 2 处原文条款出处' },
    { id: 'onboarding-list', title: '生成入职准备清单', agent: 'onboarding', artifact: '入职准备清单', count: '8 项', time: '昨天 17:20', day: '2026-11-25', icon: 'checklist-outline', summary: '已核对新员工入职资料、电脑配置与导师首周安排，生成 8 项准备清单' }
  ];
  [
    { id: 'delivery-0', title: '整理客服岗位初筛记录', agent: 'recruiter', artifact: '客服岗位初筛记录', summary: '已整理 18 份客服简历，归档 4 位建议进入沟通环节的候选人记录', result: { heading: '客服岗位初筛', points: ['筛选范围：18 份客服岗位简历，重点核对服务经验、问题处理能力与排班匹配度。', '周可 · 88 分：有 2 年电商客服经验，售后工单处理案例完整。', '林雨 · 85 分：有在线咨询经验，能够清楚说明客诉分级与转交流程。', '孟安 · 82 分、沈禾 · 80 分：分别具备门店服务和热线服务经验，排班意向已记录。', '归档说明：本次交付为初筛记录，后续面试由招聘负责人安排。'] } },
    { id: 'delivery-1', title: '汇总面试官反馈', agent: 'recruiter', artifact: '面试反馈摘要', summary: '已合并 3 位面试官的反馈，按岗位能力整理共识与分歧', result: { heading: '面试反馈摘要', points: ['反馈范围：产品经理一面，3 位面试官的独立记录已汇总。', '共同结论：候选人的需求拆解和沟通表达达到一面预期，案例描述有明确背景。', '意见分歧：技术协作深度评价不一，已在二面提纲中单列追问问题。', '归档结果：反馈摘要与二面提纲已交付招聘负责人周宁；本记录不包含录用决定。'] } },
    { id: 'delivery-2', title: '整理设计评审纪要', agent: 'secretary', artifact: '设计评审纪要', summary: '已归档客户看板评审的 3 项设计结论和 2 项跟进行动', result: { heading: '客户看板设计评审', points: ['评审结论：统一筛选入口，默认展示本月数据；空状态增加创建指引，关键数据保留来源说明。', '行动 1：陈晨负责更新交互稿，截止 2026-11-27。', '行动 2：林晓负责核对指标口径，截止 2026-11-28。', '归档结果：设计结论、行动负责人和截止日期均已写入纪要，供下一轮评审核对。'] } },
    { id: 'delivery-3', title: '生成访客接待制度指引', agent: 'policy', artifact: '访客接待制度指引', summary: '已整理预约、身份核验、陪同和离场的接待流程', result: { heading: '访客接待制度指引', points: ['来访前：接待人登记来访单位、人数、访问时间与接待区域，将预约信息同步前台。', '到访时：前台核对预约与身份信息，发放访客证，并通知接待人到场。', '访问中：由接待人陪同进入预约区域，涉及受限区域时另行履行审批。', '离场时：前台回收访客证并记录离场时间；临时变更由接待人同步更新。'] } },
    { id: 'delivery-4', title: '核对新员工设备需求', agent: 'onboarding', artifact: '设备需求核对单', summary: '已核对 2 位新员工的电脑、外设和账号需求，并整理交接安排', source: 'onboard', result: { heading: '新员工设备需求', points: ['产品岗：笔记本电脑 1 台、显示器 1 台、键鼠 1 套，已与岗位需求核对。', '运营岗：笔记本电脑 1 台、键鼠 1 套，办公软件与业务账号范围已列明。', '交接安排：IT 同事许行于 11 月 27 日准备设备；行政同事周宁在到岗当天协助领取。', '归档结果：设备型号、数量与领取安排已形成核对单，本次未执行采购或自动开通权限。'] } },
    { id: 'delivery-5', title: '整理员工制度问答', agent: 'policy', artifact: '员工制度问答汇编', summary: '已整理年假资格、申请路径和余额核对 3 类常见问题，并保留制度出处', source: 'leave', result: { heading: '员工制度问答', points: ['年假资格：根据员工累计工作年限及公司现行制度确定资格与天数。', '申请路径：员工提交申请，由直属负责人确认工作安排后审批。', '余额核对：个案答复先核对累计工作年限与剩余假期，再由人事确认具体可休天数。', '归档结果：3 类问答均附现行休假办法出处，作为通用查询参考。'] } },
    { id: 'delivery-6', title: '汇总会议行动项', agent: 'secretary', artifact: '会议行动清单', summary: '已汇总 4 项跨团队行动，负责人、截止日期与进展均已记录', result: { heading: '会议行动清单', points: ['更新需求清单：林晓负责，截止 2026-11-27，已确认范围。', '补充验收用例：陈晨负责，截止 2026-11-28，执行中。', '确认培训名单：周宁负责，截止 2026-11-27，已完成。', '发布周度进展：林晓负责，截止 2026-11-30，按计划推进。'] } },
    { id: 'delivery-7', title: '生成入职第一周安排', agent: 'onboarding', artifact: '入职首周计划', summary: '已形成从入职接待到周度回顾的 5 天安排，并明确每天的协作人', source: 'onboard', result: { heading: '入职第一周安排', points: ['周一：行政周宁协助完成接待、设备领取与账号申请，直属负责人介绍岗位目标。', '周二至周三：导师林晓带领新人熟悉业务流程和现有项目，完成一项练习任务。', '周四：参与团队例会，与相关部门建立协作联系，了解需求和交付方式。', '周五：直属负责人组织首周回顾，确认下周目标，记录需要继续支持的事项。'] } },
    { id: 'delivery-8', title: '整理运营岗位候选人', agent: 'recruiter', artifact: '运营岗位候选人对比', summary: '已从 15 份运营简历中整理 2 位重点候选人的能力对比', result: { heading: '运营岗位候选人对比', points: ['筛选重点：内容策划、活动执行、数据复盘与跨团队协作。', '秦禾 · 89 分：有从策划到复盘的完整活动经验，能结合转化数据解释调整。', '苏澄 · 84 分：擅长内容选题与渠道协同，有持续维护内容日历的经验。', '归档说明：对比结果与各自的面试问题已交付招聘负责人。'] } },
    { id: 'delivery-9', title: '整理项目协调会议纪要', agent: 'secretary', artifact: '项目协调会议纪要', summary: '已记录上线范围、跨部门依赖和 2 项协调行动', result: { heading: '项目协调会议纪要', points: ['会议结论：本轮上线范围以已确认需求清单为准，新增需求进入下一轮评估。', '产品对接：林晓于 2026-11-27 前同步接口字段与验收口径。', '设计对接：陈晨于 2026-11-28 前交付异常状态页面，研发并行补充联调用例。', '协作安排：次日例会核对接口与设计交付进度，纪要已同步项目成员。'] } },
    { id: 'delivery-10', title: '整理项目复盘纪要', agent: 'secretary', artifact: '项目复盘纪要', summary: '已归档本轮项目复盘的 2 项经验和 2 项改进行动', result: { heading: '项目复盘纪要', points: ['保留做法：上线前统一验收口径，关键接口保留联调记录。', '改进重点：需求变更集中登记，跨部门依赖在排期前明确。', '行动 1：林晓于 2026-11-27 前更新需求变更模板。', '行动 2：陈晨于 2026-11-28 前补充异常状态检查表，供下轮项目复用。'] } },
    { id: 'delivery-11', title: '汇总试用期提醒', agent: 'onboarding', artifact: '试用期跟进清单', summary: '已整理 2 位员工的阶段回顾时间与直属负责人跟进安排', result: { heading: '试用期跟进清单', points: ['员工 A：12 月 1 日进行阶段回顾，由直属负责人林晓确认岗位目标进展。', '员工 B：12 月 4 日进行阶段回顾，由直属负责人周宁收集导师反馈。', '沟通准备：已列出目标进度、培训支持与协作反馈 3 类沟通要点。', '归档说明：清单提供跟进安排，转正决定由有权限的负责人完成。'] } },
    { id: 'delivery-12', title: '整理员工制度答复反馈', agent: 'policy', artifact: '制度答复反馈摘要', summary: '已汇总 6 条年假查询反馈，并提炼 2 项答复改进建议', source: 'leave', result: { heading: '员工制度答复反馈', points: ['反馈范围：6 条年假查询反馈，其中 4 条评价出处清楚，2 条希望申请步骤更明确。', '改进建议 1：先给申请路径，再分别解释资格与具体天数的核对方式。', '改进建议 2：涉及个案时提醒核对累计工作年限与剩余假期，避免直接推断可休天数。', '归档结果：反馈摘要已交付制度负责人，本次未修改任何生效制度。'] } }
  ].forEach(function (item, i) {
    deliveries.push(Object.assign({ count: '1 份', time: i < 10 ? '今天 09:' + String(15 - i).padStart(2, '0') : '2026-11-24 16:20', day: i < 10 ? '2026-11-26' : '2026-11-24', icon: 'deliver-doc' }, item));
  });
  var templates = [
    { id: 'recruit', example: '为产品团队搭建简历初筛助手', artwork: 'data', name: '招聘初筛', scene: '人事', icon: 'users-outline', description: '从岗位要求出发，整理简历评分依据和推荐名单', result: '候选人看板 · 初筛报告', prompt: '我想创建一个招聘初筛助手，帮助【部门与岗位】按照【筛选重点】整理候选人推荐名单，所有名单由我确认。' },
    { id: 'meeting', example: '为每周例会搭建会议秘书', artwork: 'meeting', name: '会议秘书', scene: '行政', icon: 'checklist-outline', description: '把会议变成有负责人、有截止时间的行动清单', result: '会议纪要 · 行动清单', prompt: '我想创建一个会议秘书助手，帮助【团队名称】整理【会议类型】的纪要与行动项，缺失负责人和时间时提醒我补充。' },
    { id: 'shop', example: '为商城搭建商品知识问答助手', artwork: 'research', name: '商品知识问答', scene: '商城', icon: 'browse-outline', description: '依据商品资料回答问题，保留每个答案的来源', result: '问答页面 · 引用依据', prompt: '我想创建一个商品知识问答助手，帮助【服务对象】查询【商品类别】的产品信息，回答附来源，资料不足时明确说明。' },
    { id: 'onboard', example: '为新员工搭建入职引导助手', artwork: 'document', name: '入职引导', scene: '人事', icon: 'user-outline', description: '核对资料与设备需求，准备新员工第一周的安排', result: '准备清单 · 入职指引', prompt: '我想创建一个入职引导助手，帮助【公司或团队】为【新员工岗位】准备入职资料和第一周安排，计划由我确认。' },
    { id: 'rules', example: '为全体员工搭建制度问答助手', artwork: 'policy', name: '制度问答', scene: '行政', icon: 'shield-outline', description: '按适用范围引用现行制度，给出清楚可靠的答复', result: '制度答复 · 原文引用', prompt: '我想创建一个制度问答助手，为【使用对象】解答【制度范围】的问题，优先使用最新制度并保留引用。' }
  ];
  var documents = {
    jd: { title: '产品经理岗位说明书 v3', date: '2026-11-19', scope: '人事行政部 · 已授权引用', paragraphs: ['岗位目标：负责 B 端产品规划与落地，推动业务流程和用户体验改善。', '重点考察：B 端项目经验、从需求到上线的完整项目闭环，以及跨部门协作能力。', '评分建议：项目经验 40%、需求判断 35%、协作表达 25%。此权重为本次招聘沟通建议，需由招聘负责人确认。'] },
    minutes: { title: '人事行政周会纪要', date: '2026-11-18', scope: '人事行政部 · 已授权引用', paragraphs: ['议题：招聘进展、新员工入职准备和本周会议事项跟进。', '行动项统一记录事项、负责人、截止日期与进展；缺失字段在会后补齐。', '待补充：更新入职指引、核对会议室设备清单的负责人。'] },
    leave: { title: '员工休假管理办法', date: '2026-10-01', scope: '企业共享 · 全员可见', paragraphs: ['年假资格与天数根据员工累计工作年限及公司现行制度确定。', '申请流程：员工提出申请，由直属负责人确认工作安排后审批。', '具体个案需核对累计工作年限和剩余假期，助手不代替人事作出最终判断。'] },
    onboard: { title: '新员工入职指引 v2', date: '2026-11-12', scope: '人事行政部 · 已授权引用', paragraphs: ['入职前：核对已确认的入职名单、材料和设备需求。', '入职当天：安排接待、账号开通与制度说明。', '第一周：明确导师、岗位目标和必要的培训安排。'] },
    faq: { title: '商城商品服务说明', date: '2026-11-15', scope: '企业共享 · 已授权引用', paragraphs: ['回答商品规格、使用方式和售后问题时，引用当前有效的产品说明。', '没有资料支持的交付时间和优惠承诺，需转交业务人员确认。'] }
  };
  var memories = [
    { id: 'p-1', scope: 'personal', kind: '工作背景', title: '产品经理岗位的初筛重点', content: '优先考察 B 端项目经验、完整项目闭环和跨部门协作能力', date: '2026-11-19', time: '16:20', hits: 12, weekHits: 12, source: '岗位需求沟通 · 2026-11-19', doc: 'jd' },
    { id: 'p-2', scope: 'personal', kind: '工作习惯', title: '会议行动项的整理习惯', content: '每个行动项都写明负责人和截止时间，缺失的信息主动提醒补齐', date: '2026-11-18', time: '17:30', hits: 8, weekHits: 8, source: '人事行政周会 · 2026-11-18', doc: 'minutes' },
    { id: 'p-3', scope: 'personal', kind: '沟通偏好', title: '汇报先给结论，再列风险与行动', content: '用简短结论开头，保留关键依据，把下一步行动单独列出', date: '2026-11-16', time: '09:10', hits: 26, weekHits: 26, source: '与助理的会话 · 2026-11-16' }
  ];
  var topics = ['产品经理招聘', '客服岗位招聘', '运营岗位招聘', '新员工入职', '人事行政周会', '项目例会', '员工制度问答', '会议设备准备', '访客接待', '商品知识问答', '新人第一周安排', '招聘渠道复盘', '试用期跟进', '培训材料整理', '供应商沟通', '部门周报'];
  var patterns = [
    ['准备背景', '工作背景', '先核对当前需求、相关人员和预计完成时间，再安排后续步骤', 'onboard'],
    ['结果核对方式', '工作习惯', '保留结果依据，将需要本人决定的事项单独列出', 'minutes'],
    ['汇报表达偏好', '沟通偏好', '优先使用简洁中文，重点说明结论、风险和下一步行动', ''],
    ['资料使用约定', '项目约定', '优先引用已授权的最新文档，资料不足时明确说明', 'jd'],
    ['行动项记录方法', '工作习惯', '为行动项记录负责人和截止时间，不确定的字段待确认后补齐', 'minutes'],
    ['协作边界', '项目约定', '对外发布、涉及个人信息和最终人事判断的结果，先交由负责人确认', 'leave'],
    ['复盘关注点', '工作背景', '记录本次采用的方法和人工纠正，供下次任务参考', ''],
    ['引用整理偏好', '沟通偏好', '每项主要结论标明来源，长文档通过链接引用', 'faq']
  ];
  for (var i = 0; i < 125; i++) {
    var pattern = patterns[Math.floor(i / topics.length)];
    memories.push({ id: 'p-' + (i + 4), scope: 'personal', kind: pattern[1], title: topics[i % topics.length] + '的' + pattern[0], content: pattern[2], date: i < 9 ? '2026-11-' + String(14 + i % 7).padStart(2, '0') : '2026-' + (i < 63 ? '11-' + String(1 + i % 13).padStart(2, '0') : '10-' + String(1 + i % 28).padStart(2, '0')), time: '14:20', hits: i % 7, weekHits: 0, source: topics[i % topics.length] + ' · 工作记录', doc: pattern[3] });
  }
  ['department', 'enterprise'].forEach(function (scope) {
    var count = scope === 'department' ? 24 : 12;
    for (var j = 0; j < count; j++) {
      var p = patterns[Math.floor(j / topics.length)];
      memories.push({ id: scope + '-' + j, scope: scope, kind: j % 2 ? '项目约定' : '工作方式', title: topics[j % topics.length] + (scope === 'department' ? '的部门协作约定' : '的通用办理指引'), content: p[2], date: '2026-11-' + String(1 + j % 20).padStart(2, '0'), time: '09:30', hits: 5 + j, weekHits: j < 3 ? 8 : 0, source: scope === 'department' ? '人事行政部 · 经验整理' : '企业共享 · 制度整理', doc: j % 2 ? 'minutes' : 'onboard', author: '已由负责人确认' });
    }
  });
  var extracted = [
    { id: 'extract-1', scope: 'personal', kind: '工作习惯', title: '面试记录采用结构化模板', content: '面试记录分别填写项目经历、判断依据、待核实问题，便于后续比较', source: '招聘复盘会话 · 今天', date: '2026-11-20', time: '10:20', hits: 0, weekHits: 0 },
    { id: 'extract-2', scope: 'personal', kind: '工作方式', title: '入职时间变更先同步负责人', content: '入职日期调整时，先同步直属负责人，再更新资料和设备准备安排', source: '入职准备会话 · 今天', doc: 'onboard', date: '2026-11-20', time: '10:08', hits: 0, weekHits: 0 }
  ];
  var reportScopes = {
    get mine() { return { label: roleMineLabel(), agents: roleAllowedAgentIds() }; },
    department: { label: '人事行政部', agents: ['recruiter', 'secretary', 'onboarding', 'policy'] },
    enterprise: { label: '商城与全员共享', agents: ['mall-agent', 'policy'] }
  };
  var reports = [
    {
      date: '2026-11-26', label: '2026-11-26', weekday: '星期四', pushedAt: '09:00',
      summary: '智能体已完成近期常规协作，并根据你的审核修改整理出新的工作规则升级建议。',
      suggestionIds: ['evidence-check', 'meeting-clarify', 'mall-desensitize'],
      breakdown: [
        { agent: 'recruiter', tasks: 10, deliverables: 4, feedback: 2, detail: '初筛36份简历，整理4份候选人清单与招聘报告' },
        { agent: 'secretary', tasks: 8, deliverables: 3, feedback: 1, detail: '整理3场会议，生成纪要与行动清单' },
        { agent: 'onboarding', tasks: 6, deliverables: 2, feedback: 0, detail: '核对入职材料，完成2份入职准备清单' },
        { agent: 'policy', tasks: 8, deliverables: 3, feedback: 0, detail: '回答8个制度问题，整理3份可引用答复' },
        { agent: 'mall-agent', tasks: 14, deliverables: 5, feedback: 1, detail: '拟定14单售后补偿回复草稿，0次透露内部底价' }
      ]
    },
    {
      date: '2026-11-25', label: '2026-11-25', weekday: '星期三', pushedAt: '18:00',
      summary: '四个智能体完成常规协作任务，相关纠正已留在任务记录中。',
      suggestionIds: [],
      breakdown: [
        { agent: 'recruiter', tasks: 8, deliverables: 3, feedback: 1, detail: '完成8项招聘任务，交付3份候选人清单' },
        { agent: 'secretary', tasks: 6, deliverables: 2, feedback: 0, detail: '整理2场会议并跟进行动项' },
        { agent: 'onboarding', tasks: 5, deliverables: 2, feedback: 0, detail: '核对5项入职准备事项，完成2份清单' },
        { agent: 'policy', tasks: 7, deliverables: 3, feedback: 0, detail: '完成7项制度查询，交付3份答复' }
      ]
    },
    {
      date: '2026-11-24', label: '2026-11-24', weekday: '星期二', pushedAt: '18:00',
      summary: '完成本周首批招聘、会议和制度查询任务，交付成果均已归档。',
      suggestionIds: [],
      breakdown: [
        { agent: 'recruiter', tasks: 7, deliverables: 3, feedback: 0, detail: '完成7项招聘准备与初筛任务' },
        { agent: 'secretary', tasks: 5, deliverables: 2, feedback: 1, detail: '整理2场会议，补齐1项人工反馈' },
        { agent: 'onboarding', tasks: 4, deliverables: 1, feedback: 0, detail: '完成4项资料核对，交付1份入职清单' },
        { agent: 'policy', tasks: 6, deliverables: 2, feedback: 0, detail: '完成6项制度查询，归档2份答复' }
      ]
    }
  ];
  var evolutionSuggestions = [
    {
      id: 'evidence-check', agent: 'recruiter', scope: 'department', scopeLabel: '人事行政部', defaultTarget: 'personal',
      title: '推荐候选人时，自动附上简历原话', summary: '推荐候选人时，自动附上简历原话',
      feedbackCount: 2, memoryCount: 3, fromVersion: 'v1.2', toVersion: 'v1.3', date: '2026-11-26',
      description: '招聘助理主动总结了你最近 2 次修改意见，已完成自测，提交本次进化请你确认。',
      docName: '《产品经理岗位要求》',
      beforePoints: [
        '写推荐理由时，偶尔漏掉简历原文',
        '遇到简历没写清的经历，容易自己推测'
      ],
      afterPoints: [
        '每条推荐理由旁，自动附上简历原话',
        '简历没写的直接标「待面试核实」，绝不瞎猜',
        '评分标准和你的复核流程保持不变'
      ],
      trigger: {
        task: '产品经理简历初筛复核',
        feedbackLabel: '2 次修改',
        subtitle: '招聘助理主动总结了你最近 2 次修改意见，已完成自测，提交本次进化请你确认。'
      },
      source: {
        logsCount: 20,
        privateReads: 0
      },
      evidence: [
        { id: 'authorized-recruit-1', title: '推荐理由须附简历原文', detail: '每条推荐理由都附上对应的简历原话，方便用人主管直接核对。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' },
        { id: 'authorized-recruit-2', title: '重点核对 B 端项目闭环', detail: '对照岗位要求，重点核查 B 端项目完整闭环与跨部门协作经历。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' },
        { id: 'authorized-recruit-3', title: '资料缺失不自行推测', detail: '简历未写明的指标或空窗期统一标为「待面试核实」，不替候选人补写。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' }
      ],
      changes: ['每条推荐理由旁，自动附上简历原话', '简历没写的直接标「待面试核实」，绝不瞎猜', '评分标准和你的复核流程保持不变'],
      checks: ['20 份历史简历试跑全部准确', '20/20 条推荐理由均附上简历原话', '评分权重与负责人复核流程不变'],
      validation: { samples: 20, passed: 20, label: '已用 20 份历史简历试跑，全部准确' }
    },
    {
      id: 'meeting-clarify', agent: 'secretary', scope: 'department', scopeLabel: '人事行政部', defaultTarget: 'personal',
      title: '行动项缺负责人或期限时，先追问发起人', summary: '行动项缺负责人或期限时，先追问发起人',
      feedbackCount: 1, memoryCount: 2, fromVersion: 'v1.1', toVersion: 'v1.2', date: '2026-11-26',
      description: '会议秘书主动总结了你最近 1 次补充意见，已完成自测，提交本次进化请你确认。',
      docName: '《例会纪要与督办规范》',
      beforePoints: [
        '会议没点名负责人时，容易直接带着空缺归档',
        '发起人需要事后翻纪要逐条手动补齐'
      ],
      afterPoints: [
        '归档前自动检查每条行动项的负责人和截止时间',
        '信息不全时先向会议发起人追问，绝不乱指派',
        '已拍板决议和原始会议记录保持原样不动'
      ],
      trigger: {
        task: '周会纪要行动项复核',
        feedbackLabel: '1 次补充',
        subtitle: '会议秘书主动总结了你最近 1 次补充意见，已完成自测，提交本次进化请你确认。'
      },
      source: {
        logsCount: 12,
        privateReads: 0
      },
      evidence: [
        { id: 'authorized-meeting-1', title: '行动项须写明负责人和期限', detail: '每条待办都要有明确事项、责任人与截止日期，便于到期前自动提醒。', source: 'minutes', scope: 'department', authorization: '人事行政部 · 已授权' },
        { id: 'authorized-meeting-2', title: '缺项先向发起人确认', detail: '遇到未明确责任人或期限的议题，先向会议发起人确认，不猜测分配。', source: 'minutes', scope: 'department', authorization: '人事行政部 · 已授权' }
      ],
      changes: ['归档前自动检查每条行动项的负责人和截止时间', '信息不全时先向会议发起人追问，绝不乱指派', '已拍板决议和原始会议记录保持原样不动'],
      checks: ['12 份历史会议纪要试跑全部准确', '缺项行动项 100% 提前触发追问', '已确认决议内容零改动'],
      validation: { samples: 12, passed: 12, label: '已用 12 份历史会议纪要试跑，全部准确' }
    },
    {
      id: 'mall-desensitize', agent: 'mall-agent', scope: 'enterprise', scopeLabel: '商城项目组', defaultTarget: 'enterprise',
      title: '外箱轻压统一发 20 元关怀券，绝不提内部底价', summary: '外箱轻压统一发 20 元关怀券，绝不提内部底价',
      feedbackCount: 1, memoryCount: 2, fromVersion: 'v1.1', toVersion: 'v1.2', date: '2026-11-26',
      description: '商城售后助手主动总结了高频售后修改意见，已完成自测，提交本次进化请你确认。',
      docName: '《商城售后补偿标准》',
      beforePoints: [
        '遇到外箱轻微压痕时，每次需要客服手动调整安抚方案',
        '引用内部标准核算时，需人工反复检查避免带出敏感数字'
      ],
      afterPoints: [
        '识别外箱轻压且商品完好，自动拟定 20 元关怀券方案',
        '发出前自动屏蔽出厂成本和最高赔付比例，内部底线零外露',
        '单笔现金退赔超 100 元继续转主管人工把关'
      ],
      trigger: {
        task: '商城售后草稿复核',
        feedbackLabel: '1 次修改',
        subtitle: '商城售后助手主动总结了高频售后修改意见，已完成自测，提交本次进化请你确认。'
      },
      source: {
        logsCount: 25,
        privateReads: 0
      },
      evidence: [
        { id: 'authorized-mall-1', title: '外箱轻压优先发 20 元关怀券', detail: '快递外箱轻压但商品完好时，优先提供 20 元关怀券温和安抚买家。', source: 'faq', scope: 'enterprise', authorization: '商城项目组 · 已授权' },
        { id: 'authorized-mall-2', title: '公开说明直引，内部底线零外露', detail: '内部补偿档位仅供核算参考，对外回复绝不出现成本价与赔付上限。', source: 'faq', scope: 'enterprise', authorization: '商城项目组 · 已授权' }
      ],
      changes: ['识别外箱轻压且商品完好，自动拟定 20 元关怀券方案', '发出前自动屏蔽出厂成本和最高赔付比例，内部底线零外露', '单笔现金退赔超 100 元继续转主管人工把关'],
      checks: ['25 单历史售后工单试跑全部准确', '内部底价与最高赔付比例 0 外露', '超额退赔 100% 转主管确认'],
      validation: { samples: 25, passed: 25, label: '已用 25 单历史售后工单试跑，全部准确' }
    }
  ];
  function scopeFor(scope) { return reportScopes[scope] || reportScopes.mine; }
  function evolutionState(id) {
    var item = saved.evolutions[id];
    if (!item || typeof item !== 'object' || ['pending', 'applied', 'rolled-back'].indexOf(item.status) < 0) return { status: 'pending' };
    return item;
  }
  function resolveEvolutionTarget(item, state) {
    if (state && (state.target === 'enterprise' || state.target === 'personal')) return state.target;
    return item && item.defaultTarget === 'enterprise' ? 'enterprise' : 'personal';
  }
  function evolutionsFor(scope) {
    var selected = scopeFor(scope);
    return evolutionSuggestions.filter(function (item) { return selected.agents.indexOf(item.agent) >= 0; }).map(function (item) {
      var state = evolutionState(item.id);
      return Object.assign({}, item, state, {
        status: state.status,
        target: resolveEvolutionTarget(item, state),
        currentVersion: state.status === 'applied' ? item.toVersion : item.fromVersion
      });
    });
  }
  function reportFor(date, scope) {
    var item = reports.find(function (report) { return report.date === date; }) || reports[0];
    var selected = scopeFor(scope), values = item.breakdown.filter(function (row) { return selected.agents.indexOf(row.agent) >= 0; });
    var suggestions = evolutionsFor(scope).filter(function (suggestion) { return item.suggestionIds.indexOf(suggestion.id) >= 0; });
    var completed = values.reduce(function (total, row) { return total + row.tasks; }, 0);
    var scopeSummaries = {
      department: '招聘初筛、会议整理与入职准备已汇总，相关交付成果和人工反馈已留在任务记录中。',
      enterprise: '制度查询与答复任务已汇总，相关制度引用与交付成果已归档。'
    };
    return Object.assign({}, item, {
      scope: reportScopes[scope] ? scope : 'mine', scopeLabel: selected.label, agentCount: values.length,
      summary: scopeSummaries[scope] || item.summary,
      tasks: completed, completed: completed,
      deliverables: values.reduce(function (total, row) { return total + row.deliverables; }, 0),
      feedbackCount: values.reduce(function (total, row) { return total + row.feedback; }, 0),
      suggestionCount: suggestions.length, pendingCount: suggestions.filter(function (suggestion) { return suggestion.status === 'pending'; }).length,
      breakdown: values.map(function (row) { return Object.assign({}, row); }), evolutions: suggestions,
      suggestionIds: suggestions.map(function (suggestion) { return suggestion.id; })
    });
  }
  function isPositiveFiniteCount(value) {
    if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim())) return false;
    var n = Number(value);
    return Number.isInteger(n) && n > 0;
  }
  function hasValidEvolutionValidation(record) {
    if (!record || !record.validation || typeof record.validation !== 'object') return false;
    if (!isPositiveFiniteCount(record.validation.samples) || !isPositiveFiniteCount(record.validation.passed)) return false;
    var samples = Number(record.validation.samples);
    var passed = Number(record.validation.passed);
    return Boolean(typeof record.validation.label === 'string' && record.validation.label.trim()) && passed === samples;
  }
  function evolutionById(id) {
    var item = evolutionSuggestions.find(function (suggestion) { return suggestion.id === id; });
    if (!item) return null;
    var state = evolutionState(item.id);
    return Object.assign({}, item, state, {
      status: state.status,
      target: resolveEvolutionTarget(item, state),
      currentVersion: state.status === 'applied' ? item.toVersion : item.fromVersion
    });
  }
  function applyEvolution(id, options) {
    var item = evolutionSuggestions.find(function (suggestion) { return suggestion.id === id; });
    var previous = evolutionState(id);
    if (!item || previous.status === 'applied') return false;
    var merged = Object.assign({}, item, previous);
    if (!hasValidEvolutionValidation(merged)) return false;
    var requestedTarget = options && typeof options === 'object' ? options.target : null;
    var target = requestedTarget === 'enterprise' ? 'enterprise' : requestedTarget === 'personal' ? 'personal' : (previous.target || item.defaultTarget || 'personal');
    return commit(function (next) {
      var prev = evolutionState(id), now = new Date().toISOString();
      var history = Array.isArray(prev.history) ? prev.history.slice() : [];
      history.unshift({ action: 'applied', time: now, fromVersion: item.fromVersion, toVersion: item.toVersion, target: target });
      next.evolutions[id] = { status: 'applied', target: target, confirmedAt: now, appliedAt: now, confirmedBy: '当前负责人', history: history, validation: merged.validation };
      logEvolution(next, '确认并完成智能体进化', item, false, target);
    });
  }
  function rollbackEvolution(id) {
    var item = evolutionSuggestions.find(function (suggestion) { return suggestion.id === id; });
    if (!item || evolutionState(id).status !== 'applied') return false;
    return commit(function (next) {
      var previous = evolutionState(id), now = new Date().toISOString();
      var history = Array.isArray(previous.history) ? previous.history.slice() : [];
      var target = previous.target || item.defaultTarget || 'personal';
      history.unshift({ action: 'rolled-back', time: now, fromVersion: item.toVersion, toVersion: item.fromVersion, target: target });
      next.evolutions[id] = Object.assign({}, previous, { status: 'rolled-back', target: target, rolledBackAt: now, history: history });
      logEvolution(next, '回退智能体版本', item, true, target);
    });
  }
  function logEvolution(next, title, item, rollback, target) {
    var actor = agents.find(function (value) { return value.id === item.agent; });
    var scopeTag = target === 'enterprise' ? '企业共享记忆' : '个人副本';
    log(next, title, (actor ? actor.name : '智能体') + ' · ' + (rollback ? item.toVersion + ' → ' + item.fromVersion : item.fromVersion + ' → ' + item.toVersion) + ' · ' + scopeTag + ' · ' + item.title);
  }
  function pushSettings() {
    var value = saved.reportPush;
    return {
      enabled: typeof value.enabled === 'boolean' ? value.enabled : true,
      time: /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(value.time || '')) ? value.time : '18:00',
      channel: 'in-app', recipient: 'owner', channelLabel: '站内通知', recipientLabel: '当前负责人', updatedAt: value.updatedAt || null
    };
  }
  function savePushSettings(fields) {
    fields = fields || {};
    var current = pushSettings(), time = fields.time == null ? current.time : String(fields.time);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return false;
    var enabled = fields.enabled == null ? current.enabled : fields.enabled === true;
    return commit(function (next) {
      next.reportPush = { enabled: enabled, time: time, channel: 'in-app', recipient: 'owner', updatedAt: new Date().toISOString() };
      log(next, '更新日报推送设置', enabled ? '每天' + time + '通过站内通知推送给当前负责人' : '已暂停日报主动推送');
    });
  }
  function allMemories(scope) {
    var legacy = (window.DSH_MEMORY ? window.DSH_MEMORY.getItems(false) : []).filter(function (item) { return item.local; }).map(function (item) { return Object.assign({}, item, { scope: 'personal', title: item.title || item.content.slice(0, 36), source: item.source || '手动添加', kind: item.kind || '手动保存' }); });
    var values = saved.added.concat(legacy, memories).map(function (item) { return Object.assign({}, item, saved.edits[item.id] || {}); });
    Object.keys(saved.shared).forEach(function (id) {
      if (saved.shared[id]) {
        var item = values.find(function (value) { return value.id === id; });
        if (item) values.push(Object.assign({}, item, { id: 'shared-' + id, scope: 'department', author: '本人已授权 · 人事行政部', sharedFrom: id }));
      }
    });
    var ids = new Set();
    return values.filter(function (item) { if (ids.has(item.id)) return false; ids.add(item.id); return !scope || item.scope === scope; });
  }
  function addCustomTask(record) {
    if (!record || !record.id || !record.title) return false;
    return commit(function (next) {
      if (!Array.isArray(next.customTasks)) next.customTasks = [];
      next.customTasks = next.customTasks.filter(function (item) { return item && item.id !== record.id; });
      next.customTasks.unshift(Object.assign({
        agent: 'recruiter',
        status: 'review',
        action: '审核并裁决',
        time: '刚刚',
        icon: 'checklist-outline'
      }, record));
      log(next, '写入待我确认工作台', record.title);
    });
  }
  function botTicketTasks() {
    if (!window.DSH_V4 || !window.DSH_V4.bots || typeof window.DSH_V4.bots.getTickets !== 'function') return [];
    var tickets = window.DSH_V4.bots.getTickets();
    if (!Array.isArray(tickets)) return [];
    return tickets.map(function (tk) {
      return {
        id: tk.id,
        source: 'bot-ticket',
        agent: tk.agentRef || 'recruiter',
        title: tk.title,
        summary: tk.summary,
        status: tk.state === 'pending' ? 'review' : 'complete',
        ticketState: tk.state,
        botId: tk.botId,
        botName: tk.botName,
        roomId: tk.roomId,
        roomTitle: tk.roomTitle,
        sourceSessionId: tk.sourceSessionId,
        sourceEpochNo: tk.sourceEpochNo,
        callId: tk.callId,
        target: tk.target,
        ticketAction: tk.action,
        action: '去审批',
        args: tk.args,
        time: tk.createdAt,
        decidedBy: tk.decidedBy,
        decisionAt: tk.decisionAt,
        decisionNote: tk.decisionNote,
        executionKey: tk.executionKey,
        resultRef: tk.resultRef,
        icon: 'cordis-plugin-outline'
      };
    });
  }
  function allTasks() {
    var botTasks = botTicketTasks();
    var extras = (Array.isArray(saved.customTasks) ? saved.customTasks : []).filter(function (item) { return item && item.id && item.title; });
    var regular = extras.concat(tasks).map(function (task) { return Object.assign({}, task, { status: saved.decisions[task.id] ? 'complete' : task.status === 'running' && saved.paused[task.id] ? 'paused' : task.status }); });
    return botTasks.concat(regular);
  }
  window.addEventListener('v4-runtime-change', function () {
    D.save('dsh-replica.pending-confirmations', String(allTasks().filter(function (task) { return task.status === 'review'; }).length));
  });
  function setTaskPaused(id, paused) {
    var extras = (Array.isArray(saved.customTasks) ? saved.customTasks : []).filter(function (item) { return item && item.id && item.title; });
    var task = extras.concat(tasks).find(function (item) { return item.id === id; });
    if (!task || task.status !== 'running' || saved.decisions[id] || !!saved.paused[id] === !!paused) return false;
    return commit(function (next) {
      if (paused) next.paused[id] = true;
      else delete next.paused[id];
      log(next, paused ? '暂停任务' : '恢复任务', task.title);
    });
  }
  function pendingMemories() { return extracted.filter(function (item) { return saved.accepted.indexOf(item.id) < 0; }); }
  function addMemory(fields) {
    return commit(function (next) { next.added.unshift(Object.assign({ id: 'memory-' + Date.now(), scope: 'personal', kind: '手动保存', date: new Date().toLocaleDateString('sv-SE'), time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }), hits: 0, weekHits: 0, source: '手动添加', local: true }, fields)); log(next, '新增一条记忆', fields.title || fields.content); });
  }
  window.DSH_WORKBENCH = {
    get agents() { return allAgents(); },
    get builtinAgents() { return builtinAgents.map(function (item) { return applyAgentOverride(Object.assign({}, item)); }); },
    isBuiltinAdded: isBuiltinAdded, addBuiltinAgent: addBuiltinAgent, addCustomAgent: addCustomAgent, updateAgent: updateAgent, findHandleConflict: findHandleConflict,
    templates: templates, documents: documents, deliveries: deliveries,
    reports: reports, reportScopes: reportScopes, reportFor: reportFor,
    evolutionSuggestions: evolutionSuggestions, evolutionsFor: evolutionsFor, evolutionById: evolutionById, hasValidEvolutionValidation: hasValidEvolutionValidation, applyEvolution: applyEvolution, rollbackEvolution: rollbackEvolution,
    syncFromStorage: syncFromStorage,
    reloadFromStorage: reloadFromStorage,
    pushSettings: pushSettings, savePushSettings: savePushSettings,
    allTasks: allTasks, addCustomTask: addCustomTask, setTaskPaused: setTaskPaused, memories: allMemories, pendingMemories: pendingMemories, addMemory: addMemory,
    state: function () { return saved; }, commit: commit, log: log,
    findMemory: function (id) { return allMemories().find(function (item) { return item.id === id; }); },
    findTask: function (id) { return allTasks().concat(deliveries).find(function (item) { return item.id === id; }); },
    agent: function (id) {
      var found = allAgents().find(function (item) { return item.id === id; });
      if (found) return found;
      var base = agents.concat(builtinAgents).find(function (item) { return item.id === id; });
      return base ? applyAgentOverride(Object.assign({}, base)) : undefined;
    }
  };
}());
