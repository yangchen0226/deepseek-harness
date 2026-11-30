(function () {
  'use strict';
  var D = window.DSH;
  var key = 'dsh-replica.workbench.v2';
  var defaults = { decisions: {}, assignments: {}, feedback: false, added: [], edits: {}, shared: {}, accepted: [], activity: [], builtinAdded: [], evolutions: {}, reportPush: {}, paused: {}, caseCount: 2, activatedSlots: [] };
  var saved;
  try { saved = JSON.parse(D.read(key, '{}')); } catch (error) { saved = {}; }
  saved = Object.assign({}, defaults, saved && typeof saved === 'object' ? saved : {});
  ['added', 'accepted', 'activity', 'builtinAdded', 'activatedSlots'].forEach(function (name) { if (!Array.isArray(saved[name])) saved[name] = []; });
  if (typeof saved.caseCount !== 'number') saved.caseCount = 2;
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
    { id: 'recruiter', ledgerId: 'recruitment-suite', ledgerName: '招聘评估系统', sopName: '简历初筛核对规范', ruleHint: '初筛结果自动记入评估表 · 面试邀约需负责人确认后发出', summary: '对照岗位要求初筛简历并附原文依据，结果同步至招聘评估表', example: '按产品经理岗位要求筛选这批简历，列出评分依据', deliverable: '候选人评估记录 · 初筛摘要', artwork: 'data', prompt: '请对照《产品经理岗位说明书 v3》初筛候选人简历，附上原文依据并记入招聘评估系统，面试通知由我确认后发送。', name: '招聘助理', icon: 'users-outline', scope: '人事行政部', status: 'review', description: '按岗位要求核对候选人经历与原文依据，将推荐名单同步至招聘评估系统供你复核', skills: ['简历初筛', '依据核对'], source: '招聘初筛', measure: '本周初筛 86 份 · 节省约 14 小时', version: 'v1.2' },
    { id: 'secretary', ledgerId: 'admin-suite', ledgerName: '会议待办与行政事务', sopName: '例会纪要与待办整理规范', ruleHint: '自动提取会议决议与待办 · 缺少负责人时提醒召集人补充', summary: '整理会议录音与纪要，提取待办事项并跟进完成进度', example: '整理今天的项目例会记录，明确负责人和完成时间', deliverable: '会议纪要 · 待办事项清单', artwork: 'meeting', prompt: '请整理最新同步的周会记录，提取会议决议、具体待办、负责人与截止日期，未明确负责人的事项单独提醒我补充。', name: '会议秘书', icon: 'checklist-outline', scope: '人事行政部', status: 'running', description: '从会议记录中提取决议与待办事项，同步至部门待办表并按期提醒跟进', skills: ['纪要整理', '待办跟进'], source: '会议秘书', measure: '本周整理 12 场 · 待办按期率 94%', version: 'v1.1' },
    { id: 'mall', ledgerId: 'mall-suite', ledgerName: '商品咨询与售后工单', sopName: '商品咨询与售后答复规范', ruleHint: '常规参数直接引用回复 · 内部补偿标准不对外展示 · 退款需主管审批', summary: '解答买家商品咨询，参照售后标准拟定客诉处理与补偿方案', example: '买家反馈礼盒外箱挤压变形，拟定售后处理回复', deliverable: '客服回复草稿 · 售后工单记录', artwork: 'research', prompt: '买家反馈收到的保温杯礼盒外箱压痕并询问补偿方案，请结合公开服务说明与内部补偿标准拟定回复草稿。', name: '商城客服助手', icon: 'browse-outline', scope: '商城运营部', status: 'review', description: '常规商品规格咨询自动附说明回复；退换与补偿工单参照内部标准生成回复草稿，经主管审批后发出', skills: ['商品答疑', '售后工单'], source: '商城售后', measure: '本周处理 142 单 · 常规咨询直答率 84%', version: 'v1.0' },
    { id: 'onboarding', ledgerId: 'admin-suite', ledgerName: '会议待办与行政事务', sopName: '新员工入职准备规范', ruleHint: '自动生成设备与材料核对单 · 权限开通提交主管与 IT 审批', summary: '核对新员工入职资料与办公设备，生成首周熟悉与带教安排', example: '为下周入职的新同事准备材料核对单和首周安排', deliverable: '入职核对单 · 首周带教计划', artwork: 'document', prompt: '请为下周一入职的产品经理核对设备需求、基础账号范围并生成首周五天融入安排。', name: '入职助理', icon: 'user-outline', scope: '人事行政部', status: 'running', description: '衔接人事入职名单、行政设备准备与部门首周带教计划，减少跨部门沟通遗漏', skills: ['入职准备', '设备核对'], source: '入职引导', measure: '本周准备 8 份入职清单', version: 'v1.0' },
    { id: 'policy', ledgerId: 'admin-suite', ledgerName: '企业制度知识库', sopName: '制度答复引用规范', ruleHint: '回答附现行制度原文出处 · 个人额度由人事核实确认', summary: '依据公司现行制度解答员工日常咨询，并附上对应条款出处', example: '帮我查询年假申请条件，并附上制度出处', deliverable: '制度答复 · 条款引用', artwork: 'policy', prompt: '请依据《员工休假管理办法》解答年假申请条件与审批流程，附上原文条款并说明需人事核实的个人工龄事项。', name: '制度助手', icon: 'browse-outline', scope: '全公司共享', status: 'idle', description: '结合现行有效制度解答考勤、休假与行政流程问题，每条结论附条款出处便于核对', skills: ['制度解答', '条款引用'], source: '制度问答', measure: '本周解答 32 次咨询', version: 'v1.3' }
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
    { id: 'recruit-review', tagText: '外发待批', tagTone: 'red', title: '确认产品经理一面名单并发送邀约', agent: 'recruiter', status: 'review', summary: '已完成 36 份简历初筛并记入评估表，推荐 3 位候选人进入一面，发送面试邀请前请确认', action: '审核名单', time: '今天 10:40', icon: 'users-outline' },
    { id: 'mall-refund', tagText: '售后审批', tagTone: 'red', title: '审核订单 #M-8821 包装破损补偿回复', agent: 'mall', status: 'review', summary: '已参照内部售后补偿标准拟定「补寄礼盒或 15 元关怀券」回复草稿，请确认后向买家发送', action: '审核方案', time: '今天 10:36', icon: 'browse-outline' },
    { id: 'blind-audit', tagText: '例行抽检', tagTone: 'blue', title: '复核客服岗自动归档简历（抽检 2 份）', agent: 'recruiter', status: 'review', summary: '从本周自动归档的未通过简历中按 5% 比例随机抽取，核对初筛标准是否准确一致', action: '抽检复核', time: '今天 10:30', icon: 'shield-outline' },
    { id: 'meeting-owners', tagText: '待补信息', tagTone: 'amber', title: '指定周会纪要中尚未明确负责人的 2 项待办', agent: 'secretary', status: 'review', summary: '已整理 6 项周会待办记入部门事务表，其中 2 项在会议讨论中未明确负责人', action: '指定负责人', time: '今天 10:25', icon: 'checklist-outline' },
    { id: 'policy-review', tagText: '制度核对', tagTone: 'amber', title: '核对新版休假制度的答复口径', agent: 'policy', status: 'review', summary: '《员工休假管理办法》修订后首次引用，已整理答复与 2 处条款出处供人事核对', action: '核对答复', time: '今天 10:12', icon: 'browse-outline' },
    { id: 'onboarding-run', title: '准备下周新员工入职资料与设备清单', agent: 'onboarding', status: 'running', summary: '核对入职资料并同步设备准备单', step: 2, steps: ['读取入职名单', '核对入职资料', '生成设备领用单', '整理首周带教安排'], time: '今天 10:35', icon: 'user-outline' },
    { id: 'meeting-run', title: '整理今日商城选品例会录音与待办', agent: 'secretary', status: 'running', summary: '转写会议记录并提取待办事项', step: 1, steps: ['同步会议录音转写', '提取决议与待办', '记入部门待办表'], time: '今天 10:32', icon: 'checklist-outline' }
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
    { id: 'recruit', ledgerId: 'recruitment-suite', ledgerName: '招聘评估系统', workerName: '招聘助理', metric: '初筛耗时减少约 68%', example: '包含：招聘助理 + 简历初筛规范 + 招聘评估表', artwork: 'data', name: '招聘简历初筛与评估', scene: '人事', icon: 'users-outline', description: '自动对照岗位要求初筛简历并记入招聘评估表，HR 可随时在表格中调整评分与推进面试', result: '招聘评估表 · 初筛评分依据 · 每日汇总', prompt: '请为部门启用招聘简历初筛方案，对照岗位要求整理推荐名单记入评估表，面试通知由我确认后发出。' },
    { id: 'meeting', ledgerId: 'admin-suite', ledgerName: '会议待办与行政事务', workerName: '会议秘书', metric: '待办按期完成率 94%', example: '包含：会议秘书 + 纪要整理规范 + 部门待办表', artwork: 'meeting', name: '例会纪要与待办跟进', scene: '行政', icon: 'checklist-outline', description: '自动从会议录音或文字记录中提取决议与待办事项，缺少负责人时提醒召集人补充', result: '会议纪要 · 部门待办表 · 到期提醒', prompt: '请启用例会纪要与待办跟进方案，自动提取会议决议与待办负责人，缺失信息提醒我补充。' },
    { id: 'shop', ledgerId: 'mall-suite', ledgerName: '商品咨询与售后工单', workerName: '商城客服助手', metric: '常规咨询直答率 84%', example: '包含：商城客服助手 + 售后答复规范 + 售后工单表', artwork: 'research', name: '商品咨询与售后工单处理', scene: '商城', icon: 'browse-outline', description: '公开产品参数直接引用回复，售后退换参照内部补偿标准生成回复草稿，不对外展示内部底线', result: '售后工单表 · 客服回复草稿 · 补偿审批', prompt: '请启用商城商品咨询与售后工单方案，区分公开产品说明与内部补偿标准，退款补偿交值班主管确认。' },
    { id: 'onboard', ledgerId: 'admin-suite', ledgerName: '会议待办与行政事务', workerName: '入职助理', metric: '入职准备零遗漏', example: '包含：入职助理 + 入职准备规范 + 设备领用清单', artwork: 'document', name: '新员工入职与首周安排', scene: '人事', icon: 'user-outline', description: '联动入职名单、办公设备准备与导师首周带教计划，到岗前自动核对准备进度', result: '入职材料核对单 · 设备领用单 · 首周计划', prompt: '请启用新员工入职准备方案，自动核对设备与账号需求并整理首周五天安排。' },
    { id: 'rules', ledgerId: 'admin-suite', ledgerName: '企业制度知识库', workerName: '制度助手', metric: '重复咨询减少约 70%', example: '包含：制度助手 + 条款引用规范 + 制度变更核对', artwork: 'policy', name: '员工制度日常答疑', scene: '行政', icon: 'shield-outline', description: '依据现行有效制度解答休假、考勤与报销流程咨询，每条答复附具体条款出处', result: '带条款出处的制度答复 · 制度更新提醒', prompt: '请启用员工制度日常答疑方案，优先引用最新有效制度并标明需人事核实的个案条件。' }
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
    mine: { label: '全部负责事项', agents: ['recruiter', 'secretary', 'mall', 'onboarding', 'policy'] },
    department: { label: '人事行政部', agents: ['recruiter', 'secretary', 'onboarding'] },
    mall: { label: '商城运营部', agents: ['mall', 'policy'] },
    enterprise: { label: '公共制度服务', agents: ['policy'] }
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
      title: '初筛推荐理由须附上简历原文摘录', summary: '汇总近期 4 次审核调整 · 20 份历史简历试跑验证通过',
      feedbackCount: 4, memoryCount: 3, fromVersion: 'v1.2', toVersion: 'v1.3', date: '2026-11-26',
      counterfactual: { improved: 4, preservedGood: 16, falsePositive: 0, note: '使用最近 20 份真实候选人简历试跑对比：修正了 4 份缺少原文依据的评分，其余 16 位进入复试的合格候选人结果保持不变。' },
      description: '近期审核中累计 4 次退回“缺少简历原文支撑”的推荐说明。建议将“附简历原文摘录，信息不全处标为待面试核实”写入初筛规则。',
      evidence: [
        { id: 'authorized-recruit-1', title: '简历评分保留原文依据', detail: '推荐理由应附对应简历原文，无法核实的经历标为待核实。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' },
        { id: 'authorized-recruit-2', title: '按现行岗位要求核对经历', detail: '核对B端项目经历、完整项目闭环与跨部门协作证据。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' },
        { id: 'authorized-recruit-3', title: '招聘结论由负责人复核', detail: '保留评分和推荐理由，资料缺失不推断为候选人已具备能力。', source: 'jd', scope: 'department', authorization: '人事行政部 · 已授权' }
      ],
      changes: ['生成初筛推荐意见时附上对应的简历原文段落', '经历描述不完整时标记为「待面试核实」，不作主观补全', '保持现有岗位评分权重与面试通知人工确认流程不变'],
      checks: ['最近 20 份历史简历试跑对比完成（改善 4 份偏差）', '16 位原合格候选人评估结论无影响', '原文摘录覆盖全部试跑样本'],
      validation: { samples: 20, passed: 20, label: '20份历史简历试跑对比通过' }
    },
    {
      id: 'meeting-clarify', agent: 'secretary', scope: 'department', scopeLabel: '人事行政部',
      title: '会议未明确负责人时留空并提醒召集人指定', summary: '汇总近期 3 次纪要修改 · 12 场历史会议记录试跑通过',
      feedbackCount: 3, memoryCount: 1, fromVersion: 'v1.1', toVersion: 'v1.2', date: '2026-11-26',
      counterfactual: { improved: 3, preservedGood: 9, falsePositive: 0, note: '使用最近 12 场例会记录试跑对比：3 项未点名负责人的待办准确标为待补充，其余 9 场已明确分工的纪要未受影响。' },
      description: '近期 3 次周会复核中，发现讨论未点名负责人时默认归给发言人会导致误派。建议改为留空负责人并提醒会议召集人指定。',
      evidence: [
        { id: 'authorized-meeting-1', title: '会议行动项写明负责人和期限', detail: '每项行动须包含事项、负责人、截止日期；未明确的信息由发起人补充。', source: 'minutes', scope: 'department', authorization: '人事行政部 · 已授权' }
      ],
      changes: ['整理会议待办前核对记录中是否明确指定了负责人与截止日期', '未明确时在待办表中标为「待指定」，不按发言人自动指派', '保留已确认的会议结论与录音时间点定位'],
      checks: ['最近 12 场历史会议记录试跑完成', '未明确负责人的事项均准确提示补充', '已明确分工的事项保持原样'],
      validation: { samples: 12, passed: 12, label: '12份历史会议记录试跑通过' }
    }
  ];

  var dynamicCaseProposal = {
    id: 'case-clustered-b2b', agent: 'recruiter', scope: 'department', scopeLabel: '人事行政部',
    title: '跨行业企业软件完整项目经历纳入初筛评估',
    summary: '近期同类人工调整已满 3 次 · 20 份历史简历试跑通过',
    feedbackCount: 3, memoryCount: 2, fromVersion: 'v1.2', toVersion: 'v1.2.1', date: '2026-11-26',
    counterfactual: { improved: 3, preservedGood: 17, falsePositive: 0, note: '使用最近 20 份历史简历试跑对比：补充保留了 3 位具备跨行业 B 端软件上线经验的候选人，其余 17 份样本筛选结论一致。' },
    description: '你在简历复核与例行抽检中已累计 3 次将“跨垂直行业但有完整企业级软件交付经验”的候选人调整为推荐沟通，系统据此整理为规则更新建议。',
    evidence: [
      { id: 'authorized-recruit-2', title: '重点考察完整项目闭环能力', detail: '具备从需求调研到上线交付完整闭环的企业服务经验可跨细分行业参考。', source: 'jd', scope: 'department', authorization: '人事行政部 · 审核记录汇总' }
    ],
    changes: ['对具备完整企业软件交付闭环但细分行业不同的候选人予以保留推荐', '在评估表备注栏自动提示「建议一面核实行业业务熟悉速度」'],
    checks: ['同类人工调整记录累计达 3 次', '20 份历史简历试跑对比无异常影响'],
    validation: { samples: 20, passed: 20, label: '20份历史简历试跑通过' }
  };

  function syncDynamicProposal() {
    var exists = evolutionSuggestions.some(function (s) { return s.id === 'case-clustered-b2b'; });
    if (saved.caseCount >= 3 && !exists) {
      evolutionSuggestions.unshift(dynamicCaseProposal);
      if (reports[0].suggestionIds.indexOf('case-clustered-b2b') < 0) {
        reports[0].suggestionIds.unshift('case-clustered-b2b');
      }
    }
  }
  syncDynamicProposal();

  function recordExceptionCase(note) {
    var ok = commit(function (next) {
      next.caseCount = (next.caseCount || 2) + 1;
      log(next, '记录审核调整原因', (note || '跨行业企业软件经验折算评估') + '（累计 ' + next.caseCount + ' 次）');
    });
    syncDynamicProposal();
    return ok;
  }

  function activateOrgSlot(slotId) {
    return commit(function (next) {
      if (next.activatedSlots.indexOf(slotId) < 0) next.activatedSlots.push(slotId);
      log(next, '启用部门场景方案', slotId);
    });
  }

  var rejectedOverfits = [
    { title: '未建议启用：近两年换工作两次直接淘汰', agent: '招聘助理', reason: '单次审核退回触发历史样本试跑，结果显示该条件会筛掉 3 位目前已转正且绩效优秀的运营骨干，系统未将其纳入规则更新建议。' }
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
    recordExceptionCase: recordExceptionCase, activateOrgSlot: activateOrgSlot, rejectedOverfits: rejectedOverfits,
    pushSettings: pushSettings, savePushSettings: savePushSettings,
    allTasks: allTasks, setTaskPaused: setTaskPaused, memories: allMemories, pendingMemories: pendingMemories, addMemory: addMemory,
    state: function () { return saved; }, commit: commit, log: log,
    findMemory: function (id) { return allMemories().find(function (item) { return item.id === id; }); },
    findTask: function (id) { return allTasks().concat(deliveries).find(function (item) { return item.id === id; }); },
    agent: function (id) { return allAgents().find(function (item) { return item.id === id; }); }
  };
}());
