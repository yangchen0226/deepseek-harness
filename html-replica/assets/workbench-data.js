(function () {
  'use strict';
  var D = window.DSH;
  var key = 'dsh-replica.workbench.v2';
  var defaults = { decisions: {}, assignments: {}, feedback: false, added: [], edits: {}, shared: {}, accepted: [], activity: [], builtinAdded: [], evolutions: {}, reportPush: {}, paused: {} };
  var saved;
  try { saved = JSON.parse(D.read(key, '{}')); } catch (error) { saved = {}; }
  saved = Object.assign({}, defaults, saved && typeof saved === 'object' ? saved : {});
  ['added', 'accepted', 'activity', 'builtinAdded'].forEach(function (name) { if (!Array.isArray(saved[name])) saved[name] = []; });
  ['decisions', 'assignments', 'edits', 'shared', 'evolutions', 'reportPush', 'paused'].forEach(function (name) { if (!saved[name] || typeof saved[name] !== 'object' || Array.isArray(saved[name])) saved[name] = {}; });

  function commit(change) {
    var next = JSON.parse(JSON.stringify(saved));
    change(next);
    next.builtinAdded = normalizeBuiltinAdded(next.builtinAdded);
    if (!D.save(key, JSON.stringify(next))) {
      if (D.toast) D.toast('无法保存更改，请检查浏览器存储设置');
      return false;
    }
    saved = next;
    return true;
  }
  function log(next, title, detail) { next.activity.unshift({ id: 'event-' + Date.now(), title: title, detail: detail, time: new Date().toISOString() }); }
  var agents = [
    { id: 'recruiter', summary: '按岗位要求初筛简历，列明推荐依据', example: '按产品经理岗位要求筛选这批简历，列出评分依据', deliverable: '候选人清单 · 初筛报告', artwork: 'data', prompt: '请按【部门与岗位】的【岗位要求与筛选重点】初筛我提供的【简历材料】，列出候选人评分依据、推荐名单和待核实问题。结果由我本人确认后再用于后续招聘。', name: '招聘助理', icon: 'users-outline', scope: '人事行政部', status: 'review', description: '按岗位要求筛选简历，把评分依据和推荐名单交给你确认', skills: ['简历初筛', '面试安排'], source: '招聘初筛', measure: '本周初筛 86 份简历', version: 'v1.2' },
    { id: 'secretary', summary: '整理会议要点，跟进负责人和期限', example: '整理今天的项目例会，明确负责人和期限', deliverable: '会议纪要 · 行动清单', artwork: 'meeting', prompt: '请根据【会议记录】整理【会议主题】的纪要，提炼结论和行动项，明确负责人、截止时间与待确认问题。会议纪要和后续安排由我本人确认。', name: '会议秘书', icon: 'checklist-outline', scope: '人事行政部', status: 'running', description: '整理会议要点，跟进每个行动项的负责人和截止时间', skills: ['会议纪要', '行动跟进'], source: '会议秘书', measure: '本周整理 12 场会议', version: 'v1.1' },
    { id: 'onboarding', summary: '核对入职资料，准备新人的首周安排', example: '为下周入职的新同事准备材料和首周安排', deliverable: '入职清单 · 首周安排', artwork: 'document', prompt: '请为【部门与岗位】即将于【入职日期】入职的新同事核对【入职名单与资料】，整理缺失材料、设备准备清单和第一周安排。清单及安排由我本人确认。', name: '入职助理', icon: 'user-outline', scope: '人事行政部', status: 'running', description: '核对入职资料，为新同事准备清单与第一周安排', skills: ['入职准备', '资料核对'], source: '入职引导', measure: '本周准备 8 份入职清单', version: 'v1.0' },
    { id: 'policy', summary: '依据企业制度解答问题并附出处', example: '帮我查询年假申请条件，并附上制度出处', deliverable: '制度答复 · 原文引用', artwork: 'policy', prompt: '请依据【已授权的制度文件或知识库】回答【制度问题】，适用范围为【部门与人员范围】，附上原文出处和适用条件，资料不足时列出待确认事项。答复由我本人确认后使用。', name: '制度助手', icon: 'browse-outline', scope: '企业共享', status: 'idle', description: '结合现行制度回答员工问题，每个结论附上可核对的出处', skills: ['制度问答', '文档引用'], source: '制度问答', measure: '本周答复 32 个问题', version: 'v1.3' }
  ];
  var builtinAgents = [
    { id: 'builtin-research', summary: '查资料、核事实，形成有依据的结论', example: '帮我调研三家竞品，整理对比报告', deliverable: '研究报告 · 来源清单', artwork: 'research', name: '深度研究员', icon: 'globe-outline', description: '围绕研究问题检索和交叉核对资料，整理有来源的结论与待验证事项', skills: ['资料检索', '交叉验证', '研究报告'], version: 'v1.0', category: '研究分析', result: '研究报告 · 来源清单 · 待验证事项', inputs: ['研究主题与核心问题', '研究范围与时间要求', '已有资料或参考链接'], prompt: '请围绕【研究主题】开展深度研究，重点回答【核心问题】，范围限定为【研究范围与时间要求】。结合我提供的资料核对信息，整理研究结论、来源清单和待验证事项。' },
    { id: 'builtin-document', summary: '起草、改写和整理各类工作文档', example: '把这些材料整理成一份项目方案', deliverable: '文档草稿 · 修改建议', artwork: 'document', name: '文档助手', icon: 'deliver-doc', description: '根据目标整理文档结构，完成起草、润色与摘要，保留关键事实和引用', skills: ['文档起草', '内容润色', '摘要提炼'], version: 'v1.0', category: '办公协作', result: '文档草稿 · 内容摘要 · 修订建议', inputs: ['文档类型与用途', '目标读者与表达要求', '参考材料或待修改文档'], prompt: '请帮我完成一份【文档类型】，用于【文档用途】，面向【目标读者】。根据我提供的参考材料整理内容，采用【表达要求】的风格，先给出文档结构，再完成草稿。' },
    { id: 'builtin-data', summary: '从业务数据中找到变化与原因', example: '分析本月销售数据，找出增长机会', deliverable: '分析报告 · 指标图表', artwork: 'data', name: '数据分析师', icon: 'data-outline', description: '检查数据口径与质量，分析关键指标和变化原因，给出可核对的图表与建议', skills: ['数据整理', '指标分析', '图表解读'], version: 'v1.0', category: '数据分析', result: '分析报告 · 指标图表 · 数据问题清单', inputs: ['数据文件或已授权的数据源', '分析目标与指标口径', '时间范围与对比维度'], prompt: '请分析我提供的【数据文件或数据源】，重点查看【分析目标与指标】，时间范围为【时间范围】，按【对比维度】比较。先核对数据口径与缺失值，再输出分析结论、图表和需要确认的问题。' },
    { id: 'builtin-meeting', summary: '把会议记录整理成可跟进的行动', example: '整理这场周会，列出负责人和期限', deliverable: '会议纪要 · 行动清单', artwork: 'meeting', name: '会议纪要助手', icon: 'microphone-outline', description: '从会议记录中提取关键结论和行动项，明确负责人、截止时间与待确认问题', skills: ['会议摘要', '行动提取', '事项跟进'], version: 'v1.0', category: '办公协作', result: '会议纪要 · 行动清单 · 待确认问题', inputs: ['会议录音转写或文字记录', '会议主题与参会人员', '需要重点跟进的议题'], prompt: '请根据我提供的【会议记录】整理【会议主题】的会议纪要，参会人员为【参会人员】，重点关注【跟进议题】。提炼结论和行动项，列明负责人、截止时间，缺失的信息单独标为待确认。' },
    { id: 'builtin-policy', summary: '根据企业制度回答问题并附出处', example: '出差费用如何报销？需要哪些材料？', deliverable: '制度答复 · 原文引用', artwork: 'policy', name: '制度问答助手', icon: 'browse-outline', description: '依据已授权的有效制度回答问题，说明适用范围，附上原文出处和待确认条件', skills: ['制度检索', '引用溯源', '范围核对'], version: 'v1.0', category: '知识问答', result: '制度答复 · 原文引用 · 适用条件', inputs: ['需要解答的制度问题', '适用部门与人员范围', '已授权的制度文件或知识库'], prompt: '请依据【制度文件或知识库】回答【制度问题】，适用范围为【部门与人员范围】。优先引用当前有效制度，说明适用条件和原文出处；资料不足或存在冲突时，列出需要补充确认的信息。' },
    { id: 'builtin-writing', summary: '为不同受众和渠道创作文案', example: '帮我写一篇面向客户的新品介绍', deliverable: '文案草稿 · 标题备选', artwork: 'writing', name: '内容创作助手', icon: 'list-pen-outline', description: '结合目标受众和发布场景构思内容，整理结构与文案，支持多版本表达', skills: ['选题构思', '文案创作', '风格改写'], version: 'v1.0', category: '内容创作', result: '内容提纲 · 文案草稿 · 标题备选', inputs: ['创作主题与内容目标', '目标受众与发布渠道', '语气风格与长度要求'], prompt: '请围绕【创作主题】为【目标受众】创作一份用于【发布渠道】的内容，目标是【内容目标】，采用【语气风格】，长度控制在【长度要求】。先整理提纲，再提供文案草稿和标题备选。' }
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
  function allAgents() {
    var currentTasks = allTasks();
    return agents.map(function (item) {
      var related = currentTasks.filter(function (task) { return task.agent === item.id; });
      var status = related.some(function (task) { return task.status === 'review'; }) ? 'review' : related.some(function (task) { return task.status === 'running'; }) ? 'running' : 'idle';
      var evolution = evolutionSuggestions.find(function (suggestion) { return suggestion.agent === item.id && evolutionState(suggestion.id).status === 'applied'; });
      return Object.assign({}, item, { status: status, version: evolution ? evolution.toVersion : item.version });
    }).concat(normalizeBuiltinAdded(saved.builtinAdded).map(function (id) {
      return Object.assign({}, builtinAgent(id), { builtinId: id, scope: '当前工作区', status: 'idle', measure: '尚未执行任务', source: '官方内置' });
    }));
  }
  var tasks = [
    { id: 'recruit-review', title: '确认产品经理面试名单', agent: 'recruiter', status: 'review', summary: '已初筛 36 份简历，推荐 3 位候选人进入面试', action: '审核名单', time: '今天 10:40', icon: 'users-outline' },
    { id: 'meeting-owners', title: '补充周会行动项负责人', agent: 'secretary', status: 'review', summary: '已整理 6 项行动，其中 2 项还缺负责人', action: '分配负责人', time: '今天 10:25', icon: 'checklist-outline' },
    { id: 'policy-review', title: '确认年假制度答复', agent: 'policy', status: 'review', summary: '已整理答复和 2 处制度引用，请确认后使用', action: '审核答复', time: '今天 10:12', icon: 'browse-outline' },
    { id: 'onboarding-run', title: '准备下周新员工入职资料', agent: 'onboarding', status: 'running', summary: '核对入职资料', step: 2, steps: ['读取入职名单', '核对入职资料', '整理缺失材料', '生成入职清单'], time: '今天 10:35', icon: 'user-outline' },
    { id: 'meeting-run', title: '整理今天的项目例会', agent: 'secretary', status: 'running', summary: '整理会议要点', step: 1, steps: ['整理会议要点', '提取行动项', '生成会议纪要'], time: '今天 10:32', icon: 'checklist-outline' }
  ];
  var deliveries = [
    { id: 'recruit-report', title: '整理本周招聘进展', agent: 'recruiter', artifact: '招聘进展报告', count: '1 份', time: '今天 09:30', day: '2026-11-26', icon: 'deliver-doc', summary: '已汇总 3 个在招岗位的招聘漏斗、面试进展和后续安排', result: { heading: '本周招聘进展 · 示例', points: ['招聘漏斗：本周收到 86 份简历，完成初筛 68 份，安排 12 场面试。', '产品经理：完成 36 份简历初筛；面试名单在独立审核任务中确认。', '客服与运营：已分别归档初筛记录和候选人对比，面试反馈按岗位汇总。', '后续安排：招聘负责人周宁于 11 月 27 日复核各岗位面试排期，保持每周更新。'] } },
    { id: 'policy-answer', title: '解答员工假期问题', agent: 'policy', artifact: '制度答复', count: '附 2 处引用', time: '今天 09:18', day: '2026-11-26', icon: 'link-outline' },
    { id: 'onboarding-list', title: '生成入职准备清单', agent: 'onboarding', artifact: '入职准备清单', count: '8 项', time: '昨天 17:20', day: '2026-11-25', icon: 'checklist-outline' }
  ];
  [
    { id: 'delivery-0', title: '整理客服岗位初筛记录', agent: 'recruiter', artifact: '客服岗位初筛记录', summary: '已整理 18 份客服简历，归档 4 位建议进入沟通环节的候选人记录', result: { heading: '客服岗位初筛 · 示例', points: ['筛选范围：18 份客服岗位简历，重点核对服务经验、问题处理能力与排班匹配度。', '周可 · 88 分：有 2 年电商客服经验，售后工单处理案例完整。', '林雨 · 85 分：有在线咨询经验，能够清楚说明客诉分级与转交流程。', '孟安 · 82 分、沈禾 · 80 分：分别具备门店服务和热线服务经验，排班意向已记录。', '归档说明：以上均为虚构候选人；本次交付为初筛记录，后续面试由招聘负责人安排。'] } },
    { id: 'delivery-1', title: '汇总面试官反馈', agent: 'recruiter', artifact: '面试反馈摘要', summary: '已合并 3 位面试官的反馈，按岗位能力整理共识与分歧', result: { heading: '面试反馈摘要 · 示例', points: ['反馈范围：产品经理一面，3 位面试官的独立记录已汇总。', '共同结论：候选人的需求拆解和沟通表达达到一面预期，案例描述有明确背景。', '意见分歧：技术协作深度评价不一，已在二面提纲中单列追问问题。', '归档结果：反馈摘要与二面提纲已交付招聘负责人周宁；本记录不包含录用决定。'] } },
    { id: 'delivery-2', title: '整理设计评审纪要', agent: 'secretary', artifact: '设计评审纪要', summary: '已归档客户看板评审的 3 项设计结论和 2 项跟进行动', result: { heading: '客户看板设计评审 · 示例', points: ['评审结论：统一筛选入口，默认展示本月数据；空状态增加创建指引，关键数据保留来源说明。', '行动 1：陈晨负责更新交互稿，截止 2026-11-27。', '行动 2：林晓负责核对指标口径，截止 2026-11-28。', '归档结果：设计结论、行动负责人和截止日期均已写入纪要，供下一轮评审核对。'] } },
    { id: 'delivery-3', title: '生成访客接待制度指引', agent: 'policy', artifact: '访客接待制度指引', summary: '已整理预约、身份核验、陪同和离场的接待流程', result: { heading: '访客接待制度指引 · 示例', points: ['来访前：接待人登记来访单位、人数、访问时间与接待区域，将预约信息同步前台。', '到访时：前台核对预约与身份信息，发放访客证，并通知接待人到场。', '访问中：由接待人陪同进入预约区域，涉及受限区域时另行履行审批。', '离场时：前台回收访客证并记录离场时间；临时变更由接待人同步更新。'] } },
    { id: 'delivery-4', title: '核对新员工设备需求', agent: 'onboarding', artifact: '设备需求核对单', summary: '已核对 2 位新员工的电脑、外设和账号需求，并整理交接安排', source: 'onboard', result: { heading: '新员工设备需求 · 示例', points: ['产品岗：笔记本电脑 1 台、显示器 1 台、键鼠 1 套，已与岗位需求核对。', '运营岗：笔记本电脑 1 台、键鼠 1 套，办公软件与业务账号范围已列明。', '交接安排：IT 同事许行于 11 月 27 日准备设备；行政同事周宁在到岗当天协助领取。', '归档结果：设备型号、数量与领取安排已形成核对单，本次未执行采购或自动开通权限。'] } },
    { id: 'delivery-5', title: '整理员工制度问答', agent: 'policy', artifact: '员工制度问答汇编', summary: '已整理年假资格、申请路径和余额核对 3 类常见问题，并保留制度出处', source: 'leave', result: { heading: '员工制度问答 · 示例', points: ['年假资格：根据员工累计工作年限及公司现行制度确定资格与天数。', '申请路径：员工提交申请，由直属负责人确认工作安排后审批。', '余额核对：个案答复先核对累计工作年限与剩余假期，再由人事确认具体可休天数。', '归档结果：3 类问答均附现行休假办法出处，作为通用查询参考。'] } },
    { id: 'delivery-6', title: '汇总会议行动项', agent: 'secretary', artifact: '会议行动清单', summary: '已汇总 4 项跨团队行动，负责人、截止日期与进展均已记录', result: { heading: '会议行动清单 · 示例', points: ['更新需求清单：林晓负责，截止 2026-11-27，已确认范围。', '补充验收用例：陈晨负责，截止 2026-11-28，执行中。', '确认培训名单：周宁负责，截止 2026-11-27，已完成。', '发布周度进展：林晓负责，截止 2026-11-30，按计划推进。'] } },
    { id: 'delivery-7', title: '生成入职第一周安排', agent: 'onboarding', artifact: '入职首周计划', summary: '已形成从入职接待到周度回顾的 5 天安排，并明确每天的协作人', source: 'onboard', result: { heading: '入职第一周安排 · 示例', points: ['周一：行政周宁协助完成接待、设备领取与账号申请，直属负责人介绍岗位目标。', '周二至周三：导师林晓带领新人熟悉业务流程和现有项目，完成一项练习任务。', '周四：参与团队例会，与相关部门建立协作联系，了解需求和交付方式。', '周五：直属负责人组织首周回顾，确认下周目标，记录需要继续支持的事项。'] } },
    { id: 'delivery-8', title: '整理运营岗位候选人', agent: 'recruiter', artifact: '运营岗位候选人对比', summary: '已从 15 份运营简历中整理 2 位重点候选人的能力对比', result: { heading: '运营岗位候选人对比 · 示例', points: ['筛选重点：内容策划、活动执行、数据复盘与跨团队协作。', '秦禾 · 89 分：有从策划到复盘的完整活动经验，能结合转化数据解释调整。', '苏澄 · 84 分：擅长内容选题与渠道协同，有持续维护内容日历的经验。', '归档说明：候选人均为虚构示例；对比结果与各自的面试问题已交付招聘负责人。'] } },
    { id: 'delivery-9', title: '整理项目协调会议纪要', agent: 'secretary', artifact: '项目协调会议纪要', summary: '已记录上线范围、跨部门依赖和 2 项协调行动', result: { heading: '项目协调会议纪要 · 示例', points: ['会议结论：本轮上线范围以已确认需求清单为准，新增需求进入下一轮评估。', '产品对接：林晓于 2026-11-27 前同步接口字段与验收口径。', '设计对接：陈晨于 2026-11-28 前交付异常状态页面，研发并行补充联调用例。', '协作安排：次日例会核对接口与设计交付进度，纪要已同步项目成员。'] } },
    { id: 'delivery-10', title: '整理项目复盘纪要', agent: 'secretary', artifact: '项目复盘纪要', summary: '已归档本轮项目复盘的 2 项经验和 2 项改进行动', result: { heading: '项目复盘纪要 · 示例', points: ['保留做法：上线前统一验收口径，关键接口保留联调记录。', '改进重点：需求变更集中登记，跨部门依赖在排期前明确。', '行动 1：林晓于 2026-11-27 前更新需求变更模板。', '行动 2：陈晨于 2026-11-28 前补充异常状态检查表，供下轮项目复用。'] } },
    { id: 'delivery-11', title: '汇总试用期提醒', agent: 'onboarding', artifact: '试用期跟进清单', summary: '已整理 2 位员工的阶段回顾时间与直属负责人跟进安排', result: { heading: '试用期跟进清单 · 示例', points: ['员工 A：12 月 1 日进行阶段回顾，由直属负责人林晓确认岗位目标进展。', '员工 B：12 月 4 日进行阶段回顾，由直属负责人周宁收集导师反馈。', '沟通准备：已列出目标进度、培训支持与协作反馈 3 类沟通要点。', '归档说明：以上为匿名示例；清单仅提供跟进安排，转正决定由有权限的负责人完成。'] } },
    { id: 'delivery-12', title: '整理员工制度答复反馈', agent: 'policy', artifact: '制度答复反馈摘要', summary: '已汇总 6 条年假查询反馈，并提炼 2 项答复改进建议', source: 'leave', result: { heading: '员工制度答复反馈 · 示例', points: ['反馈范围：6 条年假查询反馈，其中 4 条评价出处清楚，2 条希望申请步骤更明确。', '改进建议 1：先给申请路径，再分别解释资格与具体天数的核对方式。', '改进建议 2：涉及个案时提醒核对累计工作年限与剩余假期，避免直接推断可休天数。', '归档结果：反馈摘要已交付制度负责人，本次未修改任何生效制度。'] } }
  ].forEach(function (item, i) {
    deliveries.push(Object.assign({ count: '1 份', time: i < 10 ? '今天 09:' + String(15 - i).padStart(2, '0') : '11月24日 16:20', day: i < 10 ? '2026-11-26' : '2026-11-24', icon: 'deliver-doc' }, item));
  });
  var templates = [
    { id: 'recruit', example: '为产品团队搭建简历初筛助手', artwork: 'data', name: '招聘初筛', scene: '人事', icon: 'users-outline', description: '从岗位要求出发，整理简历评分依据和推荐名单', result: '候选人看板 · 初筛报告', prompt: '我想创建一个招聘初筛助手，帮助【部门与岗位】按照【筛选重点】整理候选人推荐名单，所有名单由我确认。' },
    { id: 'meeting', example: '为每周例会搭建会议秘书', artwork: 'meeting', name: '会议秘书', scene: '行政', icon: 'checklist-outline', description: '把会议变成有负责人、有截止时间的行动清单', result: '会议纪要 · 行动清单', prompt: '我想创建一个会议秘书助手，帮助【团队名称】整理【会议类型】的纪要与行动项，缺失负责人和时间时提醒我补充。' },
    { id: 'shop', example: '为商城搭建商品知识问答助手', artwork: 'research', name: '商品知识问答', scene: '商城', icon: 'browse-outline', description: '依据商品资料回答问题，保留每个答案的来源', result: '问答页面 · 引用依据', prompt: '我想创建一个商品知识问答助手，帮助【服务对象】查询【商品类别】的产品信息，回答附来源，资料不足时明确说明。' },
    { id: 'onboard', example: '为新员工搭建入职引导助手', artwork: 'document', name: '入职引导', scene: '人事', icon: 'user-outline', description: '核对资料与设备需求，准备新同事第一周的安排', result: '准备清单 · 入职指引', prompt: '我想创建一个入职引导助手，帮助【公司或团队】为【新员工岗位】准备入职资料和第一周安排，计划由我确认。' },
    { id: 'rules', example: '为全体员工搭建制度问答助手', artwork: 'policy', name: '制度问答', scene: '行政', icon: 'shield-outline', description: '按适用范围引用现行制度，给出清楚可靠的答复', result: '制度答复 · 原文引用', prompt: '我想创建一个制度问答助手，为【使用对象】解答【制度范围】的问题，优先使用最新制度并保留引用。' }
  ];
  var documents = {
    jd: { title: '产品经理岗位说明书 v3', date: '2026年11月19日', scope: '人事行政部 · 已授权引用', paragraphs: ['岗位目标：负责 B 端产品规划与落地，推动业务流程和用户体验改善。', '重点考察：B 端项目经验、从需求到上线的完整项目闭环，以及跨部门协作能力。', '评分建议：项目经验 40%、需求判断 35%、协作表达 25%。此权重为本次招聘沟通建议，需由招聘负责人确认。'] },
    minutes: { title: '人事行政周会纪要', date: '2026年11月18日', scope: '人事行政部 · 已授权引用', paragraphs: ['议题：招聘进展、新员工入职准备和本周会议事项跟进。', '行动项统一记录事项、负责人、截止日期与进展；缺失字段在会后补齐。', '待补充：更新入职指引、核对会议室设备清单的负责人。'] },
    leave: { title: '员工休假管理办法', date: '2026年10月01日', scope: '企业共享 · 全员可见', paragraphs: ['年假资格与天数根据员工累计工作年限及公司现行制度确定。', '申请流程：员工提出申请，由直属负责人确认工作安排后审批。', '具体个案需核对累计工作年限和剩余假期，助手不代替人事作出最终判断。'] },
    onboard: { title: '新员工入职指引 v2', date: '2026年11月12日', scope: '人事行政部 · 已授权引用', paragraphs: ['入职前：核对已确认的入职名单、材料和设备需求。', '入职当天：安排接待、账号开通与制度说明。', '第一周：明确导师、岗位目标和必要的培训安排。'] },
    faq: { title: '商城商品服务说明', date: '2026年11月15日', scope: '企业共享 · 已授权引用', paragraphs: ['回答商品规格、使用方式和售后问题时，引用当前有效的产品说明。', '没有资料支持的交付时间和优惠承诺，需转交业务人员确认。'] }
  };
  var memories = [
    { id: 'p-1', scope: 'personal', kind: '工作背景', title: '产品经理岗位的初筛重点', content: '优先考察 B 端项目经验、完整项目闭环和跨部门协作能力', date: '2026-11-19', time: '16:20', hits: 12, weekHits: 12, source: '岗位需求沟通 · 11/19', doc: 'jd' },
    { id: 'p-2', scope: 'personal', kind: '工作习惯', title: '会议行动项的整理习惯', content: '每个行动项都写明负责人和截止时间，缺失的信息主动提醒补齐', date: '2026-11-18', time: '17:30', hits: 8, weekHits: 8, source: '人事行政周会 · 11/18', doc: 'minutes' },
    { id: 'p-3', scope: 'personal', kind: '沟通偏好', title: '汇报先给结论，再列风险与行动', content: '用简短结论开头，保留关键依据，把下一步行动单独列出', date: '2026-11-16', time: '09:10', hits: 26, weekHits: 26, source: '与助理的会话 · 11/16' }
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
    mine: { label: '我的工作台', agents: ['recruiter', 'secretary', 'onboarding', 'policy'] },
    department: { label: '人事行政部', agents: ['recruiter', 'secretary', 'onboarding'] },
    enterprise: { label: '企业共享', agents: ['policy'] }
  };
  var reports = [
    {
      date: '2026-11-26', label: '11月26日', weekday: '星期四', pushedAt: '18:00',
      summary: '招聘初筛、会议整理和入职准备已完成，改进建议集中在原文依据与行动项补全。',
      suggestionIds: ['evidence-check', 'meeting-clarify'],
      breakdown: [
        { agent: 'recruiter', tasks: 10, deliverables: 4, feedback: 2, detail: '初筛36份简历，整理4份候选人清单与招聘报告' },
        { agent: 'secretary', tasks: 8, deliverables: 3, feedback: 1, detail: '整理3场会议，生成纪要与行动清单' },
        { agent: 'onboarding', tasks: 6, deliverables: 2, feedback: 0, detail: '核对入职材料，完成2份入职准备清单' },
        { agent: 'policy', tasks: 8, deliverables: 3, feedback: 0, detail: '回答8个制度问题，整理3份可引用答复' }
      ]
    },
    {
      date: '2026-11-25', label: '11月25日', weekday: '星期三', pushedAt: '18:00',
      summary: '四个执行体完成常规协作任务，相关纠正已留在任务记录中。',
      suggestionIds: [],
      breakdown: [
        { agent: 'recruiter', tasks: 8, deliverables: 3, feedback: 1, detail: '完成8项招聘任务，交付3份候选人清单' },
        { agent: 'secretary', tasks: 6, deliverables: 2, feedback: 0, detail: '整理2场会议并跟进行动项' },
        { agent: 'onboarding', tasks: 5, deliverables: 2, feedback: 0, detail: '核对5项入职准备事项，完成2份清单' },
        { agent: 'policy', tasks: 7, deliverables: 3, feedback: 0, detail: '完成7项制度查询，交付3份答复' }
      ]
    },
    {
      date: '2026-11-24', label: '11月24日', weekday: '星期二', pushedAt: '18:00',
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
      id: 'evidence-check', agent: 'recruiter', scope: 'department', scopeLabel: '人事行政部',
      title: '评分前核对原文，让推荐理由有据可查', summary: '评分前核对原文，让推荐理由有据可查',
      feedbackCount: 2, memoryCount: 3, fromVersion: 'v1.2', toVersion: 'v1.3', date: '2026-11-26',
      description: '两次复核发现推荐理由缺少原文支持。建议在生成评分前核对简历证据，资料不足的项目标为待核实。',
      evidence: [
        { id: 'authorized-recruit-1', title: '简历评分保留原文依据', detail: '推荐理由应附对应简历原文，无法核实的经历标为待核实。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' },
        { id: 'authorized-recruit-2', title: '按现行岗位要求核对经历', detail: '核对B端项目经历、完整项目闭环与跨部门协作证据。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' },
        { id: 'authorized-recruit-3', title: '招聘结论由负责人复核', detail: '保留评分和推荐理由，资料缺失不推断为候选人已具备能力。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' }
      ],
      changes: ['评分前检查简历中的原文证据，并将出处附在推荐理由旁', '缺少支持材料时标记“待核实”，不补写候选人经历', '保留当前评分权重与负责人确认流程'],
      checks: ['20条历史简历回放全部完成', '原文依据标注覆盖20/20条', '评分结果与现行权重保持一致'],
      validation: { samples: 20, passed: 20, label: '20条历史简历回放通过' }
    },
    {
      id: 'meeting-clarify', agent: 'secretary', scope: 'department', scopeLabel: '人事行政部',
      title: '行动项信息不全时，先追问负责人和期限', summary: '行动项信息不全时，先追问负责人和期限',
      feedbackCount: 1, memoryCount: 1, fromVersion: 'v1.1', toVersion: 'v1.2', date: '2026-11-26',
      description: '一次会议复核发现行动项缺少负责人。建议在归档前检查负责人和期限，信息缺失时向发起人追问。',
      evidence: [
        { id: 'authorized-meeting-1', title: '会议行动项写明负责人和期限', detail: '每项行动须包含事项、负责人、截止日期；未明确的信息由发起人补充。', source: 'minutes', scope: 'department', authorization: '人事行政部 · 已授权' }
      ],
      changes: ['归档会议行动项前检查负责人和截止日期', '缺失时先向会议发起人追问，不猜测分配对象', '保留已确认的纪要内容与原始会话引用'],
      checks: ['12份历史会议纪要回放全部完成', '缺失负责人或期限的行动项均发起追问', '已确认的行动项未被覆盖'],
      validation: { samples: 12, passed: 12, label: '12份历史会议纪要回放通过' }
    }
  ];
  function scopeFor(scope) { return reportScopes[scope] || reportScopes.mine; }
  function evolutionState(id) {
    var item = saved.evolutions[id];
    if (!item || typeof item !== 'object' || ['pending', 'applied', 'rolled-back'].indexOf(item.status) < 0) return { status: 'pending' };
    return item;
  }
  function evolutionsFor(scope) {
    var selected = scopeFor(scope);
    return evolutionSuggestions.filter(function (item) { return selected.agents.indexOf(item.agent) >= 0; }).map(function (item) {
      var state = evolutionState(item.id);
      return Object.assign({}, item, state, { status: state.status, currentVersion: state.status === 'applied' ? item.toVersion : item.fromVersion });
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
  function applyEvolution(id) {
    var item = evolutionSuggestions.find(function (suggestion) { return suggestion.id === id; });
    if (!item || evolutionState(id).status === 'applied') return false;
    return commit(function (next) {
      var previous = evolutionState(id), now = new Date().toISOString();
      var history = Array.isArray(previous.history) ? previous.history.slice() : [];
      history.unshift({ action: 'applied', time: now, fromVersion: item.fromVersion, toVersion: item.toVersion });
      next.evolutions[id] = { status: 'applied', confirmedAt: now, appliedAt: now, confirmedBy: '当前负责人', history: history, validation: item.validation };
      logEvolution(next, '确认并完成执行体进化', item);
    });
  }
  function rollbackEvolution(id) {
    var item = evolutionSuggestions.find(function (suggestion) { return suggestion.id === id; });
    if (!item || evolutionState(id).status !== 'applied') return false;
    return commit(function (next) {
      var previous = evolutionState(id), now = new Date().toISOString();
      var history = Array.isArray(previous.history) ? previous.history.slice() : [];
      history.unshift({ action: 'rolled-back', time: now, fromVersion: item.toVersion, toVersion: item.fromVersion });
      next.evolutions[id] = Object.assign({}, previous, { status: 'rolled-back', rolledBackAt: now, history: history });
      logEvolution(next, '回退执行体版本', item, true);
    });
  }
  function logEvolution(next, title, item, rollback) {
    var actor = agents.find(function (value) { return value.id === item.agent; });
    log(next, title, actor.name + ' · ' + (rollback ? item.toVersion + ' → ' + item.fromVersion : item.fromVersion + ' → ' + item.toVersion) + ' · ' + item.title);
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
  function allTasks() {
    return tasks.map(function (task) { return Object.assign({}, task, { status: saved.decisions[task.id] ? 'complete' : task.status === 'running' && saved.paused[task.id] ? 'paused' : task.status }); });
  }
  function setTaskPaused(id, paused) {
    var task = tasks.find(function (item) { return item.id === id; });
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
    get agents() { return allAgents(); }, builtinAgents: builtinAgents, isBuiltinAdded: isBuiltinAdded, addBuiltinAgent: addBuiltinAgent,
    templates: templates, documents: documents, deliveries: deliveries,
    reports: reports, reportScopes: reportScopes, reportFor: reportFor,
    evolutionSuggestions: evolutionSuggestions, evolutionsFor: evolutionsFor, applyEvolution: applyEvolution, rollbackEvolution: rollbackEvolution,
    pushSettings: pushSettings, savePushSettings: savePushSettings,
    allTasks: allTasks, setTaskPaused: setTaskPaused, memories: allMemories, pendingMemories: pendingMemories, addMemory: addMemory,
    state: function () { return saved; }, commit: commit, log: log,
    findMemory: function (id) { return allMemories().find(function (item) { return item.id === id; }); },
    findTask: function (id) { return allTasks().concat(deliveries).find(function (item) { return item.id === id; }); },
    agent: function (id) { return allAgents().find(function (item) { return item.id === id; }); }
  };
}());
