/* Plugin artwork and the automation illustration are copied from Agent 工坊 (MIT).
 * The Computer Use pointer is adapted from Lucide's mouse-pointer-click (ISC):
 * Copyright (c) 2026 Lucide Icons and Contributors.
 * Permission to use, copy, modify, and/or distribute this software for any purpose
 * with or without fee is hereby granted, provided that the above copyright notice
 * and this permission notice appear in all copies.
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
 * REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY
 * AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
 * INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM
 * LOSS OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR
 * OTHER TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR
 * PERFORMANCE OF THIS SOFTWARE.
 */
(function () {
  'use strict';

  const STORAGE = 'dsh-replica.secondary.v1';
  const KNOWLEDGE_WORKSPACES = ['红熊科技集团', '产品研发部', '客户成功部'];
  const initial = { plugins: {}, pluginConfig: {}, installed: [], sources: [], tasks: [], knowledgeWorkspace: '红熊科技集团' };
  let saved = initial;
  try {
    saved = Object.assign({}, initial, JSON.parse(localStorage.getItem(STORAGE) || 'null') || {});
  } catch (error) {
    saved = initial;
  }
  function automationDay(date) {
    return new Date(date.getTime() + 8 * 3600000).toISOString().slice(0, 10);
  }
  function alignAutomationRuns(task, now) {
    let latest = now.getTime();
    task.runs = (task.runs || []).map(function (run) {
      let scheduled = new Date(run.date + 'T' + run.time + ':00+08:00');
      if (scheduled.getTime() > latest) scheduled = new Date(automationDay(new Date(latest)) + 'T' + run.time + ':00+08:00');
      while (true) {
        const weekday = new Date(scheduled.getTime() + 8 * 3600000).getUTCDay();
        const matches = task.frequency !== '周一至周五' || weekday > 0 && weekday < 6;
        const weeklyMatch = task.frequency !== '每周' || weekday === Number(task.weekday || 1);
        if (scheduled.getTime() <= latest && matches && weeklyMatch) break;
        scheduled = new Date(scheduled.getTime() - 86400000);
      }
      latest = scheduled.getTime() - 86400000;
      return Object.assign({}, run, { date: automationDay(scheduled) });
    });
    return task;
  }
  function automationDemoTasks() {
    function record(id, day, time, result, duration, summary, artifact, details) {
      const date = new Date(Date.now() - day * 86400000);
      return { id: id, date: automationDay(date), time: time, result: result, duration: duration, summary: summary, artifact: artifact, details: details };
    }
    function task(id, name, agent, department, owner, frequency, time, status, instruction, runs, extra) {
      return alignAutomationRuns(Object.assign({ id: 'demo-auto-' + id, name: name, agent: agent, department: department, owner: owner, frequency: frequency, time: time, status: status, instruction: instruction, target: '每次新建会话', workspace: '默认工作区', runs: runs, demo: true }, extra || {}), new Date());
    }
    return [
      task('crm', '重点客户跟进提醒', '客户经营助手', '销售部', '林悦', '周一至周五', '09:00', 'active', '检查 CRM 中 7 天未跟进的重点商机，结合最近沟通记录整理风险和下一步行动。生成跟进清单交给销售负责人确认。', [
        record('crm-1', 0, '09:00', 'success', '1分42秒', '检查 42 个商机，识别 6 项待跟进事项', '重点客户跟进清单', ['华辰制造 · 方案评估：8 天未跟进，建议林悦今天确认试点范围。', '远航物流 · 商务谈判：报价有效期剩余 3 天，建议陈晨补充采购时间表。', '星河零售 · 需求确认：客户新增 2 个门店场景，建议周航预约需求复核。', '另有 3 项常规跟进已列入清单，等待销售负责人确认后处理。']),
        record('crm-2', 1, '09:00', 'success', '1分36秒', '检查 40 个商机，整理 4 项跟进建议', '客户跟进清单 · 上一期', ['4 项跟进建议均已生成。', '风险分布：报价到期 1 项、需求待确认 2 项、试点反馈 1 项。'])
      ]),
      task('resume', '新增简历初筛', '招聘助理', '人事行政部', '陈可', '周一至周五', '10:00', 'active', '读取招聘收件箱内新增的产品经理简历，按已确认的岗位要求评分。每项评分附简历原文依据，生成候选人名单，由招聘负责人审核后再安排面试。', [
        record('resume-1', 0, '10:00', 'success', '3分18秒', '完成 18 份简历初筛，推荐 5 位候选人', '产品经理候选人初筛报告', ['推荐面试 5 人、待补充信息 3 人、暂不匹配 10 人。', '候选人 C-018：86 分，具备 B 端产品交付经验，项目案例与岗位要求相符。', '候选人 C-012：82 分，数据分析能力较强，管理经验需在面试中确认。', '评分依据摘录：C-018「主导 3 个企业 SaaS 项目，从需求到上线完整交付」；面试名单待陈可确认。']),
        record('resume-2', 1, '10:00', 'success', '2分46秒', '完成 12 份简历初筛，推荐 3 位候选人', '产品经理初筛报告 · 上一期', ['推荐面试 3 人、暂不匹配 9 人。', '候选人名单已交招聘负责人审核。'])
      ]),
      task('regression', '企业应用夜间回归测试', '测试工程师', '产品研发部', '周航', '每天', '02:00', 'active', '在测试环境对 CRM 应用运行登录、客户管理、商机流转和报表导出用例。汇总失败步骤和截图，生成测试报告并标注需要研发跟进的问题。', [
        record('regression-1', 0, '02:00', 'attention', '8分24秒', '运行 128 条用例，126 条通过、2 条未通过', 'CRM 回归测试报告', ['本次测试已完成，通过率 98.4%。', '用例 CRM-042：修改客户联系人并保存，返回列表后仍显示旧联系人；刷新页面后恢复。', '用例 CRM-117：大范围导出商机报表时超过 30 秒。建议检查导出任务分页策略。', '测试任务执行正常，2 个应用问题待周航确认后安排修复。']),
        record('regression-2', 1, '02:00', 'success', '7分52秒', '128 条回归用例全部通过', 'CRM 回归测试报告 · 上一期', ['登录、客户管理、商机流转和报表导出均通过。', '测试环境版本：CRM v2.8.4。'])
      ]),
      task('sales', '销售周报汇总', '数据分析师', '销售部', '林悦', '每周', '17:30', 'active', '每周五汇总本周 CRM 商机变化、签约金额和重点客户进展，与上周比较，生成销售周报草稿供销售负责人确认。', [
        record('sales-1', 0, '17:30', 'success', '2分15秒', '汇总 3 个销售团队，生成周报草稿', '销售周报', ['本周新增商机 24 个，签约金额 186 万元。', '商机转化率 18.6%，较上周提升 2.1 个百分点。', '下周重点：推进 3 个试点验收，复核 2 个延期采购项目。', '统计范围为销售部已授权 CRM 数据，周报草稿待林悦确认。'])
      ], { weekday: '5' }),
      task('competitor', '竞品动态周报', '行业研究员', '市场部', '苏敏', '每周', '09:30', 'paused', '跟踪 5 家重点竞品的官网、产品更新和公开新闻，提炼新功能、定价变化与市场动作，所有结论附原始链接。', [
        record('competitor-1', 3, '09:30', 'success', '4分06秒', '整理 12 条公开动态，提炼 3 项重要变化', '竞品动态周报', ['2 家竞品更新企业版权限管理，1 家调整公开套餐价格。', '建议关注：审批流配置、企业 SSO 和用量计费。', '研究范围为竞品官网、更新日志和公开套餐页，结论待市场部复核后使用。'])
      ], { weekday: '1', pauseReason: '竞品名单调整中，由苏敏恢复后继续执行' }),
      task('contract', '合同到期检查', '合同助手', '法务部', '赵宁', '每天', '08:30', 'paused', '读取合同台账，检查未来 30 天内到期的客户合同，整理续签负责人、合同金额和需要确认的风险条款。', [
        record('contract-1', 2, '08:30', 'failed', '24秒', '合同台账连接已过期，本次未完成检查', '', ['未能读取合同台账，没有生成到期清单。', '处理建议：由台账管理员重新连接数据源，再恢复任务。', '已保留上次成功结果，可在下方运行记录查看。']),
        record('contract-2', 3, '08:30', 'success', '1分18秒', '检查 86 份合同，发现 4 份将在 30 天内到期', '合同到期清单', ['4 份合同将在未来 30 天到期，涉及合同金额 72 万元。', '华辰制造：剩余 12 天，续签负责人林悦。', '远航物流：剩余 19 天，续签负责人陈晨。', '另外 2 份合同已进入法务复核。'])
      ], { pauseReason: '台账连接已过期，重新连接后可恢复' }),
      task('release', 'CRM v2.8 发布验收', '测试工程师', '产品研发部', '周航', '单次', '14:00', 'ended', '在 CRM v2.8 发布前完成核心流程验收，检查客户导入、商机审批和销售报表，生成可交付的验收记录。', [
        record('release-1', 4, '14:00', 'success', '6分38秒', '36 项验收检查通过，已生成验收记录', 'CRM v2.8 发布验收记录', ['客户导入：10 项通过。', '商机审批：14 项通过。', '销售报表：12 项通过。', '验收结论：核心业务流程满足发布条件，最终发布由产品负责人确认。'])
      ])
    ];
  }
  function ensureAutomationSamples() {
    if (saved.automationSamplesVersion === 2) return;
    const tasks = Array.isArray(saved.tasks) ? saved.tasks : [];
    if (saved.automationSamplesVersion === 1) {
      saved.tasks = tasks.map(function (task) { return task.demo ? alignAutomationRuns(task, new Date()) : task; });
    } else {
      saved.tasks = tasks.concat(automationDemoTasks().filter(function (task) { return !tasks.some(function (existing) { return existing.id === task.id; }); }));
    }
    saved.automationSamplesVersion = 2;
    persist();
  }
  const state = {
    pluginsTab: 'installed', pluginDetail: null, morePlugins: false,
    taskFilter: 'active', taskSearch: '', selectedTask: null, creatingTask: false,
    taskDetailTab: 'rule', knowledgeTier: 'all', knowledgeSearch: '', knowledgeView: 'overview', knowledgeLibrary: '', knowledgeDoc: '', knowledgeWorkspace: KNOWLEDGE_WORKSPACES.indexOf(saved.knowledgeWorkspace) >= 0 ? saved.knowledgeWorkspace : '红熊科技集团', knowledgeLibraryTab: 'documents', knowledgeLibrarySearch: '', knowledgeReindexing: {}, knowledgeReindexTimers: {}, knowledgeHealthRunning: false, knowledgeHealthFeedback: '', knowledgeHealthActions: { source: { organization: false, customer: false }, index: false }, knowledgeCreateError: '', knowledgeDocumentError: '', knowledgeRouteError: ''
  };
  (function restoreKnowledgeRoute() {
    if (document.body.dataset.page !== 'knowledge') return;
    const query = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(String(window.location.hash || '').replace(/^#/, ''));
    const library = query.get('library') || hash.get('library');
    const doc = query.get('doc') || hash.get('doc');
    const workspace = query.get('workspace') || hash.get('workspace');
    if (workspace && KNOWLEDGE_WORKSPACES.indexOf(workspace) >= 0) state.knowledgeWorkspace = workspace;
    if (library) {
      state.knowledgeRoutePending = { library: library, doc: doc || '' };
    }
  }());
  const artwork = {"computer-use": "<svg aria-hidden=\"true\" width=\"36\" height=\"36\" viewBox=\"0 0 36 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n  \n  <g transform=\"translate(4.036 4.036) scale(1.2201)\">\n    <path d=\"M9.037 9.69a.498.498 0 0 1 .653-.653l11 4.5a.5.5 0 0 1-.074.949l-4.349 1.041a1 1 0 0 0-.74.739l-1.04 4.35a.5.5 0 0 1-.95.074z\" fill=\"url(#secondary-computer-use-g)\" stroke=\"url(#secondary-computer-use-g)\" stroke-width=\"2\" stroke-linejoin=\"round\" />\n    <path d=\"M14 4.1 12 6\" stroke=\"#51CFDB\" stroke-width=\"2\" stroke-linecap=\"round\" />\n    <path d=\"m5.1 8-2.9-.8\" stroke=\"#51CFDB\" stroke-width=\"2\" stroke-linecap=\"round\" />\n    <path d=\"m6 12-1.9 2\" stroke=\"#51CFDB\" stroke-width=\"2\" stroke-linecap=\"round\" />\n    <path d=\"M7.2 2.2 8 5.1\" stroke=\"#51CFDB\" stroke-width=\"2\" stroke-linecap=\"round\" />\n  </g>\n  <defs>\n    <linearGradient id=\"secondary-computer-use-g\" x1=\"9\" y1=\"9\" x2=\"21\" y2=\"21\" gradientUnits=\"userSpaceOnUse\">\n      <stop stop-color=\"#86B8F5\" />\n      <stop offset=\"1\" stop-color=\"#5269E1\" />\n    </linearGradient>\n  </defs>\n</svg>", "voice-input": "<svg aria-hidden=\"true\" width=\"36\" height=\"36\" viewBox=\"0 0 36 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n  <path d=\"M23.7324 8.77148V27.2295L21.2324 27.2285V8.77051L23.7324 8.77148ZM14.6797 10.7715L14.6787 25.2295L12.1787 25.2285L12.1797 10.7705L14.6797 10.7715ZM19.3926 22.4131H16.8926V13.5859H19.3926V22.4131ZM10.0625 20.708H7.5625V15.291H10.0625V20.708ZM28.4375 20.708H25.9375V15.291H28.4375V20.708Z\" fill=\"url(#secondary-voice-input-paint0_linear_3371_85203)\" />\n  <defs>\n    <linearGradient id=\"secondary-voice-input-paint0_linear_3371_85203\" x1=\"8.24602\" y1=\"16.4083\" x2=\"32.5611\" y2=\"22.9699\" gradientUnits=\"userSpaceOnUse\">\n      <stop stop-color=\"#67C7FE\" />\n      <stop offset=\"1\" stop-color=\"#3F77D8\" />\n    </linearGradient>\n  </defs>\n</svg>", "session-titles": "<svg aria-hidden=\"true\" width=\"36\" height=\"36\" viewBox=\"0 0 36 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n  <rect x=\"11.5\" y=\"8\" width=\"17\" height=\"14\" rx=\"2.5\" fill=\"#7CB7FF\" fill-opacity=\"0.55\" />\n  <path d=\"M10 12H23C24.3807 12 25.5 13.1193 25.5 14.5V23.5C25.5 24.8807 24.3807 26 23 26H14.5L10.4 30.1Q10 30.5 10 29.93V26C8.61929 26 7.5 24.8807 7.5 23.5V14.5C7.5 13.1193 8.61929 12 10 12Z\" fill=\"url(#secondary-session-titles-session-title-bubble)\" />\n  <path d=\"M13 16H20M16.5 16V22\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" />\n  <defs>\n    <linearGradient id=\"secondary-session-titles-session-title-bubble\" x1=\"9\" y1=\"12\" x2=\"24\" y2=\"28\" gradientUnits=\"userSpaceOnUse\">\n      <stop stop-color=\"#6FB2EE\" />\n      <stop offset=\"1\" stop-color=\"#3E58D6\" />\n    </linearGradient>\n  </defs>\n</svg>", "plugin-market": "<svg aria-hidden=\"true\" width=\"36\" height=\"36\" viewBox=\"0 0 36 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n  <path d=\"M8 9.5C8 8.67157 8.67157 8 9.5 8H15.5C16.3284 8 17 8.67157 17 9.5V15.5C17 16.3284 16.3284 17 15.5 17H9.5C8.67157 17 8 16.3284 8 15.5V9.5ZM19 9.5C19 8.67157 19.6716 8 20.5 8H26.5C27.3284 8 28 8.67157 28 9.5V15.5C28 16.3284 27.3284 17 26.5 17H20.5C19.6716 17 19 16.3284 19 15.5V9.5ZM8 20.5C8 19.6716 8.67157 19 9.5 19H15.5C16.3284 19 17 19.6716 17 20.5V26.5C17 27.3284 16.3284 28 15.5 28H9.5C8.67157 28 8 27.3284 8 26.5V20.5ZM22.25 19H24.75V22.25H28V24.75H24.75V28H22.25V24.75H19V22.25H22.25V19Z\" fill=\"url(#secondary-plugin-market-paint0_linear_plugin_market)\" />\n  <defs>\n    <linearGradient id=\"secondary-plugin-market-paint0_linear_plugin_market\" x1=\"8.5\" y1=\"10\" x2=\"30\" y2=\"26\" gradientUnits=\"userSpaceOnUse\">\n      <stop stop-color=\"#67C7FE\" />\n      <stop offset=\"1\" stop-color=\"#3F77D8\" />\n    </linearGradient>\n  </defs>\n</svg>", "auto-review": "<svg aria-hidden=\"true\" width=\"36\" height=\"36\" viewBox=\"0 0 36 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n  <g transform=\"translate(1.5 1.5) scale(0.9166666667)\">\n    <path d=\"M18 6L28.5 9.5V17.2C28.5 23.1 24.08 28.4 18 30C11.92 28.4 7.5 23.1 7.5 17.2V9.5L18 6Z\" fill=\"url(#secondary-auto-review-a)\" fill-opacity=\"0.8\" />\n    <path d=\"M14.2 18L16.84 20.63L22.2 15.27\" stroke=\"#FFFFFF\" stroke-width=\"2.2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" />\n  </g>\n  <defs>\n    <linearGradient id=\"secondary-auto-review-a\" x1=\"18\" y1=\"6\" x2=\"18\" y2=\"30\" gradientUnits=\"userSpaceOnUse\">\n      <stop stop-color=\"#7AC2FF\" />\n      <stop offset=\"1\" stop-color=\"#4A65E8\" />\n    </linearGradient>\n  </defs>\n</svg>", "forge": "<svg aria-hidden=\"true\" width=\"36\" height=\"36\" viewBox=\"0 0 36 36\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\">\n  <rect x=\"7\" y=\"7\" width=\"22\" height=\"22\" rx=\"4\" fill=\"url(#secondary-forge-forge-bundle-card)\" fill-opacity=\"0.85\" />\n  <circle cx=\"13\" cy=\"12.5\" r=\"1.9\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" />\n  <circle cx=\"13\" cy=\"23.5\" r=\"1.9\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" />\n  <circle cx=\"23\" cy=\"23.5\" r=\"1.9\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" />\n  <path d=\"M13 14.4V21.6M23 21.6V16.2C23 14.3 21.7 13 19.8 13H18\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" />\n  <path d=\"M20 11L18 13L20 15\" stroke=\"#FFFFFF\" stroke-width=\"1.6\" stroke-linejoin=\"round\" />\n  <defs>\n    <linearGradient id=\"secondary-forge-forge-bundle-card\" x1=\"18\" y1=\"7\" x2=\"18\" y2=\"29\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#69B9FF\" /><stop offset=\"1\" stop-color=\"#324DE2\" /></linearGradient>\n  </defs>\n</svg>"};
  const scheduleArtwork = "<svg class=\"secondary-schedule-art\" width=\"170\" height=\"170\" viewBox=\"0 0 170 170\" fill=\"none\" aria-hidden=\"true\">\n      <path d=\"M163.819 97.9382C163.819 126.572 144.48 135.329 115.847 135.329C87.2129 135.329 60.1276 126.572 60.1276 97.9382C60.1276 69.3047 101.003 46.0927 129.637 46.0927C158.27 46.0927 163.819 69.3047 163.819 97.9382Z\" fill=\"var(--dsw-alias-illustration-background)\" />\n      <path d=\"M9.49521 88.6735C20.8278 111.218 39.5801 110.429 62.2137 99.0519C84.8474 87.6748 102.791 70.018 91.4589 47.4731C80.1263 24.9282 38.6291 22.8935 15.9955 34.2706C-6.63818 45.6478 -1.83735 66.1286 9.49521 88.6735Z\" fill=\"var(--dsw-alias-illustration-background)\" />\n      <path d=\"M25.2636 34.442C24.727 29.8132 28.0445 25.6258 32.6733 25.0893L101.373 17.126C106.002 16.5895 110.189 19.9069 110.726 24.5358L120.107 105.466C120.643 110.095 117.326 114.282 112.697 114.818L43.9972 122.782C39.3684 123.318 35.181 120.001 34.6445 115.372L25.2636 34.442Z\" fill=\"var(--dsw-alias-illustration-backing)\" />\n      <path d=\"M40.169 25.1368C40.169 20.477 43.9466 16.6995 48.6064 16.6995H117.766C122.426 16.6995 126.204 20.477 126.204 25.1368V106.609C126.204 111.268 122.426 115.046 117.766 115.046H48.6064C43.9466 115.046 40.169 111.268 40.169 106.609V25.1368Z\" fill=\"var(--dsw-alias-illustration-surface)\" />\n      <path d=\"M110.258 44.9883V50.3516H72.0831V44.9883H110.258Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M110.258 63.2803V68.6436H72.0831V63.2803H110.258Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M91.171 81.5713V86.9346H72.0831V81.5713H91.171Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M56.1124 43.4998H64.0964V51.4838H56.1124V43.4998Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M56.1124 61.97H64.0964V69.954H56.1124V61.97Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M56.1124 80.2607H64.0964V88.2448H56.1124V80.2607Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M126.205 148.002C126.205 149.615 105.321 150.923 79.5592 150.923C53.7973 150.923 32.9132 149.615 32.9132 148.002C32.9132 146.388 53.7973 145.08 79.5592 145.08C105.321 145.08 126.205 146.388 126.205 148.002Z\" fill=\"var(--dsw-alias-illustration-shadow)\" />\n      <path d=\"M13.1544 119.318C14.7101 119.318 16.2657 119.43 17.8214 119.656C17.9942 119.682 18.1671 119.709 18.3399 119.737V120.238C18.1671 120.266 17.9942 120.293 17.8214 120.319C16.2657 120.545 14.7101 120.657 13.1544 120.657C11.5986 120.657 10.0423 120.545 8.48643 120.319C8.31357 120.293 8.14073 120.266 7.96787 120.238V119.737C8.14073 119.709 8.31357 119.682 8.48643 119.656C10.0423 119.43 11.5986 119.318 13.1544 119.318Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M125.197 2.96338C126.287 2.96338 127.378 3.076 128.468 3.30225C128.589 3.32738 128.71 3.3544 128.831 3.38232V3.88428C128.71 3.9122 128.589 3.93922 128.468 3.96436C127.378 4.1906 126.287 4.30322 125.197 4.30322C124.108 4.30319 123.018 4.19057 121.928 3.96436C121.807 3.93922 121.686 3.91221 121.565 3.88428V3.38232C121.686 3.3544 121.807 3.32738 121.928 3.30225C123.018 3.07603 124.108 2.96341 125.197 2.96338Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M145.187 32.6399C146.742 32.6399 148.298 32.7525 149.854 32.9788C150.026 33.0039 150.199 33.0309 150.372 33.0588V33.5608C150.199 33.5887 150.026 33.6157 149.854 33.6409C148.298 33.8671 146.742 33.9797 145.187 33.9797C143.631 33.9797 142.074 33.8671 140.519 33.6409C140.346 33.6157 140.173 33.5887 140 33.5608V33.0588C140.173 33.0309 140.346 33.0039 140.519 32.9788C142.074 32.7525 143.631 32.6399 145.187 32.6399Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M12.4776 119.987C12.4777 118.431 12.5903 116.875 12.8165 115.32C12.8416 115.147 12.8687 114.974 12.8966 114.801H13.3985C13.4265 114.974 13.4535 115.147 13.4786 115.32C13.7048 116.875 13.8175 118.431 13.8175 119.987C13.8175 121.542 13.7049 123.099 13.4786 124.654C13.4535 124.827 13.4265 125 13.3985 125.173H12.8966C12.8687 125 12.8416 124.827 12.8165 124.654C12.5903 123.099 12.4776 121.542 12.4776 119.987Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M124.522 3.63379C124.522 2.54381 124.634 1.45326 124.86 0.363281C124.886 0.242199 124.913 0.121083 124.941 2.19411e-08L125.442 0C125.47 0.121082 125.497 0.242199 125.523 0.363281C125.749 1.45326 125.861 2.54381 125.861 3.63379C125.861 4.72362 125.749 5.81349 125.523 6.90332C125.497 7.02442 125.47 7.1455 125.442 7.2666H124.941C124.913 7.1455 124.886 7.02442 124.86 6.90332C124.634 5.81349 124.522 4.72362 124.522 3.63379Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M144.509 33.3101C144.509 31.7544 144.622 30.1987 144.848 28.6431C144.873 28.4702 144.9 28.2974 144.928 28.1245H145.43C145.458 28.2974 145.485 28.4702 145.51 28.6431C145.736 30.1987 145.849 31.7544 145.849 33.3101C145.849 34.8659 145.736 36.4222 145.51 37.978C145.485 38.1509 145.458 38.3237 145.43 38.4966H144.928C144.9 38.3237 144.873 38.1509 144.848 37.978C144.622 36.4222 144.509 34.8659 144.509 33.3101Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M149.05 98.8527C149.05 112.66 137.857 123.853 124.05 123.853C110.242 123.853 99.0496 112.66 99.0496 98.8527C99.0496 85.0455 110.242 73.8527 124.05 73.8527C137.857 73.8527 149.05 85.0455 149.05 98.8527Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n      <path d=\"M144.192 98.8529C144.192 109.978 135.174 118.997 124.049 118.997C112.923 118.997 103.905 109.978 103.905 98.8529C103.905 87.7278 112.923 78.709 124.049 78.709C135.174 78.709 144.192 87.7278 144.192 98.8529Z\" fill=\"var(--dsw-alias-illustration-inset)\" />\n      <path d=\"M125.124 86.7281L125.123 99.2824L134.923 104.132L132.824 108.375L122.76 103.395C121.309 102.677 120.39 101.197 120.39 99.5782L120.389 86.7275L125.124 86.7281Z\" fill=\"var(--dsw-alias-illustration-detail)\" />\n    </svg>";

  function persist() {
    try { localStorage.setItem(STORAGE, JSON.stringify(saved)); }
    catch (error) { notice('浏览器无法保存更改，请检查存储设置'); }
  }
  function E(text) { return window.DSH.esc(String(text == null ? '' : text)); }
  function I(name, size) { return window.DSH.icon(name, size || 18); }
  function K(name, size) {
    const s = Number(size) || 20;
    const paths = {
      stack: '<path d="m3 6 7-3 7 3-7 3-7-3Z"/><path d="m3 10 7 3 7-3"/><path d="m3 14 7 3 7-3"/>',
      document: '<path d="M5 2.5h6l3 3v8.9a1.1 1.1 0 0 1-1.1 1.1H5a1.1 1.1 0 0 1-1.1-1.1V3.6A1.1 1.1 0 0 1 5 2.5Z"/><path d="M11 2.8v3h2.8M6.5 9h5M6.5 12h5"/>',
      cube: '<path d="m10 2.5 6.5 3.2v7L10 16l-6.5-3.3v-7L10 2.5Z"/><path d="m3.7 5.8 6.3 3.1 6.3-3.1M10 8.9V16"/>',
      users: '<circle cx="7" cy="7" r="2.5"/><circle cx="13.5" cy="8" r="2"/><path d="M2.8 14.8c.5-2.2 2-3.4 4.2-3.4s3.7 1.2 4.2 3.4M11.8 12c1.9-.3 3.3.6 3.8 2.4"/>',
      code: '<path d="m6.2 5-3.2 3 3.2 3M13.8 5l3.2 3-3.2 3M11.5 3.8 8.5 12.2"/>',
      searchdoc: '<path d="M4.5 2.5h6l3 3v5.2"/><path d="M10.5 2.8v3h2.8M6 8h4M6 10.5h2"/><circle cx="12.5" cy="12.5" r="2.7"/><path d="m14.5 14.5 1.8 1.8"/>'
    };
    return '<svg class="icon knowledge-inline-icon" aria-hidden="true" width="' + s + '" height="' + s + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths.stack) + '</svg>';
  }
  function A(name) {
    if (artwork[name]) return artwork[name];
    return window.DSH.artwork ? window.DSH.artwork(name, 36) : I('puzzle', 30);
  }
  function notice(text) {
    let toast = document.querySelector('.secondary-toast');
    if (toast) toast.remove();
    toast = document.createElement('div');
    toast.className = 'secondary-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = text;
    document.body.appendChild(toast);
    window.setTimeout(function () { toast.remove(); }, 3200);
  }
  function head(title, description, actions) {
    return '<header class="page-head secondary-heading"><div><h1>' + title + '</h1>' +
      (description ? '<p>' + description + '</p>' : '') + '</div>' +
      (actions ? '<div class="secondary-heading-actions">' + actions + '</div>' : '') + '</header>';
  }
  function button(text, action, icon, primary, extra) {
    return '<button type="button" class="btn' + (primary ? ' btn-primary' : '') + '" data-action="secondary-' +
      action + '" ' + (extra || '') + '>' + (icon ? I(icon, 15) : '') + '<span>' + text + '</span></button>';
  }
  function chip(text, action, value, active, extra) {
    return '<button type="button" class="secondary-tab' + (active ? ' is-active' : '') +
      '" data-action="secondary-' + action + '" data-value="' + value +
      '" aria-pressed="' + active + '" ' + (extra || '') + '>' + text + '</button>';
  }

  const builtins = [
    { id: 'subagent', name: '子智能体', icon: 'subagent', description: '设置子智能体的递归层级、数量和模型。' },
    { id: 'search', name: '网页搜索与获取', icon: 'search', description: '选择网页搜索与网页获取使用的提供方。' },
    { id: 'loop', name: 'Agent 循环', icon: 'loop', description: '控制 Agent 派发工具调用的方式。' },
    { id: 'shell', name: '终端', icon: 'terminal', description: '限制每条命令最多能跑多久、最多输出多少内容。' }
  ];
  const experiments = [
    { id: 'voice-input', name: '语音输入', icon: 'voice-input', description: '在本机使用 SenseVoice 转写录音，首次使用需安装依赖。' },
    { id: 'plugin-market', name: '自定义插件索引', icon: 'plugin-market', description: '在插件页添加“发现”标签页，从你添加的插件索引中浏览和安装插件。' },
    { id: 'auto-review', name: '自动授权审查', icon: 'auto-review', description: '提供“自动审查”访问模式：每次工具调用前，由模型对照你的要求检查，获准的调用立即运行，被拒绝的调用等你审批。' },
    { id: 'forge', name: '变更请求与工作树', icon: 'forge', description: '在会话侧栏集中跟踪关联的 GitHub PR：查看检查状态、评审意见与代码差异，并把修改建议交给智能体继续处理。' },
    { id: 'computer-use', name: 'Computer Use', icon: 'computer-use', description: '在 macOS 和 Windows 上操作应用。通过 npm 安装 DSH 的 Windows 用户需要单独配置 helper。' },
    { id: 'session-titles', name: '随对话更新的标题', icon: 'session-titles', description: '根据你的所有消息生成会话标题，并在主要任务变化时更新，而不是只根据第一条消息生成。' }
  ];
  function pluginRow(plugin, builtin) {
    const enabled = Boolean(saved.plugins[plugin.id]);
    return '<li class="secondary-plugin-row"><button type="button" class="secondary-plugin-main" data-action="secondary-plugin-detail" data-plugin="' + plugin.id +
      '"><span class="secondary-plugin-art">' + A(plugin.icon) + '</span><span class="secondary-plugin-copy"><span class="secondary-plugin-title">' + E(plugin.name) +
      (!builtin ? '<span class="secondary-badge">实验性</span>' : '') + '</span><span class="secondary-plugin-description">' + E(plugin.description) + '</span></span></button>' +
      (builtin ? '<button type="button" class="icon-button secondary-plugin-chevron" data-action="secondary-plugin-detail" data-plugin="' + plugin.id + '" title="配置 ' + E(plugin.name) + '" aria-label="配置 ' + E(plugin.name) + '">' + I('chevron-right', 16) + '</button>' :
        '<button type="button" role="switch" class="secondary-switch" aria-checked="' + enabled + '" aria-label="启用 ' + E(plugin.name) + '" data-action="secondary-plugin-toggle" data-plugin="' + plugin.id + '"><span></span></button>') + '</li>';
  }
  function plugins() {
    if (state.pluginDetail) return pluginDetail();
    return '<section class="page-content secondary-page secondary-plugins" data-secondary-page="plugins">' +
      head('插件', '安装、启用和配置插件 <span class="secondary-info" tabindex="0" title="在这里配置官方插件，安装和管理其他插件。内置插件列表及运行状态可在「设置 → 内置插件」中查看">' + I('info', 12) + '</span>',
        '<button type="button" class="icon-button" title="刷新" aria-label="刷新插件" data-action="secondary-refresh">' + I('refresh', 16) + '</button>' + button('添加插件', 'plugin-add', 'plus', true)) +
      (saved.plugins['plugin-market'] ? '<div class="secondary-segmented" aria-label="插件视图">' +
        chip('已安装', 'plugin-tab', 'installed', state.pluginsTab === 'installed') + chip('发现', 'plugin-tab', 'discover', state.pluginsTab === 'discover') + '</div>' : '') +
      (state.pluginsTab === 'discover' && saved.plugins['plugin-market'] ? discover() : '<div class="secondary-plugin-groups">' +
        '<section><div class="secondary-group-head"><h2>内置插件配置</h2></div><ul class="secondary-plugin-list">' + builtins.map(function (p) { return pluginRow(p, true); }).join('') + '</ul></section>' +
        '<section><div class="secondary-group-head"><h2>实验性插件</h2><button class="secondary-text-button" type="button" data-action="secondary-plugin-more">' + (state.morePlugins ? '收起' : '更多') + I(state.morePlugins ? 'chevron-down' : 'chevron-right', 14) + '</button></div><ul class="secondary-plugin-list">' +
        experiments.filter(function (p, index) { return state.morePlugins || index < 4 || saved.plugins[p.id]; }).map(function (p) { return pluginRow(p, false); }).join('') + '</ul></section>' +
        (saved.installed.length ? '<section><div class="secondary-group-head"><h2>已安装插件</h2></div><ul class="secondary-plugin-list">' + saved.installed.map(function (name) {
          return '<li class="secondary-plugin-row"><div class="secondary-plugin-main"><span class="secondary-plugin-art">' + A('default') + '</span><span class="secondary-plugin-copy"><span class="secondary-plugin-title">' + E(name) + '</span><span class="secondary-plugin-description">本地预览</span></span></div><span class="secondary-badge">已添加</span></li>';
        }).join('') + '</ul></section>' : '') + '</div>') + '</section>';
  }
  function discover() {
    return '<section class="secondary-discover"><div class="secondary-discover-tools"><span class="secondary-market-name">自定义插件索引</span><button class="icon-button" type="button" data-action="secondary-source-add" aria-label="管理索引源" title="管理索引源">' + I('more', 18) + '</button></div>' +
      (saved.sources.length ? '<div class="secondary-source-list">' + saved.sources.map(function (url) { return '<div>' + I('globe', 17) + '<span>' + E(url) + '</span><span class="secondary-badge">已保存</span></div>'; }).join('') + '<p class="secondary-muted">索引源已保存在此浏览器中</p></div>' : '') +
      '<div class="empty-state secondary-discover-empty">' + I('puzzle', 34) + '<h2>还没有插件索引</h2><p>添加一个插件索引，即可在这里浏览和安装其中的插件</p>' + button('添加索引源', 'source-add', 'plus', false) + '</div></section>';
  }
  function configRow(title, description, control) {
    return '<label class="secondary-config-row"><span><span>' + title + '</span>' + (description ? '<small>' + description + '</small>' : '') + '</span>' + control + '</label>';
  }
  function numberField(name, value, min) { return '<input class="field secondary-number" type="number" name="' + name + '" min="' + min + '" required value="' + E(value) + '">'; }
  function pluginDetail() {
    const plugin = builtins.concat(experiments).find(function (item) { return item.id === state.pluginDetail; });
    if (!plugin) { state.pluginDetail = null; return plugins(); }
    const config = saved.pluginConfig[plugin.id] || {};
    const builtin = builtins.indexOf(plugin) !== -1;
    let fields = '';
    if (plugin.id === 'subagent') {
      fields = '<h2>运行限制</h2>' + configRow('最大递归深度', '限制 Agent 创建子智能体的递归层级', numberField('depth', config.depth || 3, 0)) +
        configRow('子智能体并行数量上限', '同一主 Agent 下，同时存活的子智能体总数', numberField('parallelism', config.parallelism || 4, 1)) +
        '<h2>模型选择</h2>' + configRow('允许 Agent 为子智能体选择模型', '仅影响新会话', '<input type="checkbox" name="allowModels"' + (config.allowModels ? ' checked' : '') + '>');
    } else if (plugin.id === 'search') {
      fields = '<h2>网页搜索</h2>' + configRow('提供方', '', '<select class="field" name="searchProvider"><option>DeepSeek Search API</option><option>Messages API（旧版）</option></select>') +
        configRow('搜索结果数量', '', numberField('count', config.count || 5, 1)) + '<h2>网页获取</h2>' + configRow('提供方', '', '<select class="field" name="fetchProvider"><option>本地获取</option><option>DeepSeek Fetch API</option></select>');
    } else if (plugin.id === 'loop') {
      fields = configRow('最大并行工具调用数', '控制同一步中并行运行的工具调用数量', numberField('maxParallel', config.maxParallel || 8, 1));
    } else if (plugin.id === 'shell') {
      fields = configRow('命令超时（毫秒）', '单条命令最多运行的时间', numberField('timeoutMs', config.timeoutMs || 120000, 1)) +
        configRow('单流输出上限（字节）', '每个输出流最多保留的内容', numberField('maxOutputBytes', config.maxOutputBytes || 65536, 1));
    }
    return '<section class="page-content secondary-page secondary-plugin-detail" data-secondary-page="plugins"><button class="secondary-back" type="button" data-action="secondary-plugin-back">' + I('chevron-left-outline', 18) + '插件</button>' +
      '<div class="secondary-detail-heading"><span class="secondary-plugin-art secondary-plugin-art-large">' + A(plugin.icon) + '</span><div><h1>' + E(plugin.name) + '</h1><p>' + E(plugin.description) + '</p></div>' +
      (!builtin ? '<button type="button" role="switch" class="secondary-switch" aria-checked="' + Boolean(saved.plugins[plugin.id]) + '" aria-label="启用 ' + E(plugin.name) + '" data-action="secondary-plugin-toggle" data-plugin="' + plugin.id + '"><span></span></button>' : '') + '</div>' +
      (builtin ? '<form class="secondary-config" data-secondary-form="plugin-config" data-plugin="' + plugin.id + '">' + fields + '<div class="secondary-form-footer"><button type="button" class="btn" data-action="secondary-plugin-back">取消</button><button type="submit" class="btn btn-primary">保存</button></div></form>' :
        '<section class="secondary-package-info"><h2>来源信息</h2><dl><dt>代码来源</dt><dd>内置</dd><dt>当前版本</dt><dd>0.2.2-rc.2</dd><dt>状态</dt><dd>' + (saved.plugins[plugin.id] ? '运行中' : '未运行') + '</dd></dl><h2>包含的组件</h2><p>' + E(plugin.name) + '</p><small class="secondary-muted">随 DSH 提供的实验性插件</small></section>') + '</section>';
  }

  function taskLabel(status) { return { active: '已开启', paused: '已暂停', ended: '已结束', all: '全部' }[status] || '已开启'; }
  function taskFrequency(task) {
    if (task.frequency === '每周') return '每周' + ['日', '一', '二', '三', '四', '五', '六'][Number(task.weekday || 1)];
    return task.frequency;
  }
  function taskNextRun(task) {
    if (task.status === 'paused') return '已暂停，恢复后继续调度';
    if (task.status === 'ended') return '单次任务已完成';
    const now = new Date();
    const today = automationDay(now);
    let next = new Date((task.frequency === '单次' && task.date ? task.date : today) + 'T' + (task.time || '09:00') + ':00+08:00');
    if (task.frequency === '单次') {
      if (next <= now) return '等待运行';
    } else {
      if (next <= now) next = new Date(next.getTime() + 86400000);
      for (let i = 0; i < 7; i++) {
        const weekday = new Date(next.getTime() + 8 * 3600000).getUTCDay();
        if (task.frequency === '周一至周五' && (weekday === 0 || weekday === 6) || task.frequency === '每周' && weekday !== Number(task.weekday || 1)) next = new Date(next.getTime() + 86400000);
        else break;
      }
    }
    const label = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(next);
    return '下次 ' + label;
  }
  function runLabel(result) { return { success: '已完成', attention: '有待处理项', failed: '运行失败' }[result] || '已完成'; }
  function automations() {
    ensureAutomationSamples();
    const query = state.taskSearch.trim().toLowerCase();
    const matching = saved.tasks.filter(function (task) { return !query || [task.name, task.instruction, task.agent, task.department, task.owner].join(' ').toLowerCase().includes(query); });
    const tasks = matching.filter(function (task) { return state.taskFilter === 'all' || task.status === state.taskFilter; });
    const title = query ? '没有匹配的自动化任务' : { active: '没有已开启的自动化任务', paused: '没有已暂停的自动化任务', ended: '没有已结束的自动化任务', all: '还没有自动化任务，在会话中创建的任务会显示在这里' }[state.taskFilter];
    return '<section class="secondary-automation-layout" data-secondary-page="automations"><div class="page-content secondary-page secondary-automations' + (state.selectedTask || state.creatingTask ? ' secondary-task-selected' : '') + '">' +
      head('定时任务', '安排重复工作，按时交付结果', '<span class="secondary-demo-label">演示数据</span><span class="secondary-create-group">' + button('新建', 'task-new-chat', 'plus', true) + '<button type="button" class="btn btn-primary secondary-create-more" title="选择创建方式" aria-label="选择创建方式" data-action="secondary-task-create-menu">' + I('chevron-down', 12) + '</button></span>') +
      '<div class="secondary-filter-tabs" aria-label="任务状态">' + ['active', 'paused', 'ended', 'all'].map(function (value) { const count = matching.filter(function (task) { return value === 'all' || task.status === value; }).length; return chip(taskLabel(value) + '<span class="secondary-task-count">' + count + '</span>', 'task-filter', value, state.taskFilter === value); }).join('') + '</div>' +
      '<div class="secondary-search-field">' + I('search', 17) + '<input type="search" class="search-input" data-secondary-search="tasks" placeholder="搜索任务、执行体或负责人" aria-label="搜索自动化任务" value="' + E(state.taskSearch) + '"></div>' +
      '<div data-secondary-task-results>' + (tasks.length ? '<div class="secondary-task-list">' + tasks.map(taskRow).join('') + '</div>' :
        '<div class="empty-state secondary-schedule-empty">' + scheduleArtwork + '<h2>' + title + '</h2>' + button('新建自动化任务', 'task-new-chat', 'plus', false) + '</div>') + '</div><p class="secondary-automation-note">时间按 Asia/Shanghai 显示 · 样例任务仅用于体验，不会实际触发</p></div>' +
      (state.creatingTask || state.selectedTask ? taskDetail() : '') + '</section>';
  }
  function taskRow(task) {
    const last = Array.isArray(task.runs) ? task.runs[0] : null;
    return '<button type="button" class="secondary-task-row' + (task.id === state.selectedTask ? ' is-selected' : '') + '" data-action="secondary-task-open" data-id="' + E(task.id) + '"><span class="secondary-task-glyph">' + I('clock', 20) + '</span><span class="secondary-task-copy"><span>' + E(task.name) + '</span><small>' + E(task.agent || '默认执行体') + ' · ' + E(task.department || task.workspace || '默认工作区') + (task.owner ? ' · ' + E(task.owner) : '') + '</small><small>' + E(taskFrequency(task)) + ' ' + E(task.time) + ' · ' + E(taskNextRun(task)) + '</small>' + (last ? '<small class="secondary-task-last" data-result="' + E(last.result) + '">' + E(runLabel(last.result)) + ' · ' + E(last.summary) + '</small>' : '<small>尚未运行</small>') + '</span><span class="secondary-task-status" data-status="' + E(task.status) + '">' + taskLabel(task.status) + '</span>' + I('chevron-right', 15) + '</button>';
  }
  function taskRunRecords(task) {
    const runs = Array.isArray(task.runs) ? task.runs : [];
    if (!runs.length) return '<div class="empty-state secondary-task-records">' + I('clock', 26) + '<p>暂无任务运行记录</p></div>';
    return '<div class="secondary-task-run-list"><div class="secondary-task-run-heading"><h3>' + E(task.name) + '</h3><p>最近 ' + runs.length + ' 次运行 · Asia/Shanghai</p></div>' + runs.map(function (run) {
      return '<article class="secondary-task-run"><div class="secondary-task-run-top"><span class="secondary-run-status" data-result="' + E(run.result) + '">' + E(runLabel(run.result)) + '</span><span>' + E(run.duration) + '</span></div><time>' + E(run.date + ' ' + run.time) + '</time><p>' + E(run.summary) + '</p><details class="secondary-task-result"><summary>' + I(run.artifact ? 'browse-outline' : 'info', 16) + '<span>' + E(run.artifact || '查看原因与处理建议') + '</span>' + I('chevron-down', 14) + '</summary><div class="secondary-task-result-content">' + (run.details || []).map(function (text) { return '<p>' + E(text) + '</p>'; }).join('') + '</div></details></article>';
    }).join('') + '</div>';
  }
  function taskOptions(options, current) {
    return options.map(function (value) { return '<option' + (value === current ? ' selected' : '') + '>' + E(value) + '</option>'; }).join('');
  }
  function taskDetail() {
    const task = saved.tasks.find(function (item) { return item.id === state.selectedTask; });
    const isNew = state.creatingTask || !task;
    const item = task || { name: '', instruction: '', frequency: '每天', time: '09:00' };
    const isRecords = !isNew && state.taskDetailTab === 'records';
    const workspaceOptions = ['默认工作区', '未分组'];
    if (item.workspace && workspaceOptions.indexOf(item.workspace) < 0) workspaceOptions.push(item.workspace);
    return '<aside class="secondary-task-detail" aria-label="自动化任务详情"><div class="secondary-task-detail-head"><div class="secondary-task-detail-tabs">' + chip(isNew ? '新建自动化任务' : '规则', 'task-detail-tab', 'rule', !isRecords) + (!isNew ? chip('任务运行记录', 'task-detail-tab', 'records', isRecords) : '') + '</div><button class="icon-button" type="button" data-action="secondary-task-close" aria-label="关闭详情" title="关闭详情">' + I('x', 17) + '</button></div>' +
      (isRecords ? taskRunRecords(item) : '<form class="secondary-task-form" data-secondary-form="task"><div class="secondary-task-form-body">' +
        (!isNew && item.agent ? '<div class="secondary-task-owner"><span>' + E(item.agent) + '</span><small>' + E(item.department + ' · ' + item.owner) + '</small><span class="secondary-task-status" data-status="' + E(item.status) + '">' + taskLabel(item.status) + '</span>' + (item.status === 'paused' && item.pauseReason ? '<p>' + E(item.pauseReason) + '</p>' : '') + '</div>' : '') +
        '<label>自动化任务名称<input name="name" class="field" placeholder="例如：每日阅读摘要" required maxlength="120" value="' + E(item.name) + '"></label>' +
        '<label>自动化任务指令<textarea name="instruction" class="field" rows="5" placeholder="描述任务和期望的结果。&#10;例如：总结我的阅读清单，并附上来源链接。" required>' + E(item.instruction) + '</textarea></label>' +
        '<section><h3>运行时间</h3><div class="secondary-rule-card">' + configRow('重复', '', '<select name="frequency" aria-label="重复">' + taskOptions(['每天', '周一至周五', '每周', '单次'], item.frequency) + '</select>') +
        '<div data-task-weekday' + (item.frequency === '每周' ? '' : ' hidden') + '>' + configRow('星期', '', '<select name="weekday" aria-label="星期">' + ['日', '一', '二', '三', '四', '五', '六'].map(function (day, index) { return '<option value="' + index + '"' + (String(index) === String(item.weekday || '1') ? ' selected' : '') + '>星期' + day + '</option>'; }).join('') + '</select>') + '</div>' +
        '<div data-task-date' + (item.frequency === '单次' ? '' : ' hidden') + '>' + configRow('日期', '', '<input type="date" name="date" aria-label="运行日期"' + (item.frequency === '单次' ? ' required' : '') + ' value="' + E(item.date || item.runs && item.runs[0] && item.runs[0].date || '') + '">') + '</div>' +
        configRow('时间', '', '<input type="time" name="time" aria-label="运行时间" required value="' + E(item.time) + '">') + configRow('时区', '', '<span class="secondary-muted">Asia/Shanghai</span>') + '</div></section><section><h3>执行位置</h3><select class="field" name="target" aria-label="执行位置">' + taskOptions(['新建会话并复用', '每次新建会话'], item.target || '新建会话并复用') + '</select><p class="secondary-muted">' + (item.target === '每次新建会话' ? '每次运行使用独立会话，便于追溯结果' : '首次运行时创建，之后沿用这个会话') + '</p></section>' +
        '<section><h3>关联工作区</h3><select class="field" name="workspace" aria-label="关联工作区">' + taskOptions(workspaceOptions, item.workspace || '默认工作区') + '</select></section>' +
        (!isNew ? '<div class="secondary-task-controls">' + (task.status !== 'ended' ? button(task.status === 'paused' ? '恢复任务' : '暂停任务', 'task-pause', task.status === 'paused' ? 'play' : 'pause', false, 'data-id="' + E(task.id) + '"') : '') + button('删除任务', 'task-delete', 'trash', false, 'data-id="' + E(task.id) + '"') + '</div>' : '') +
        '</div><div class="secondary-form-footer"><button type="button" class="btn" data-action="secondary-task-close">' + (isNew ? '取消' : '放弃更改') + '</button><button type="submit" class="btn btn-primary">' + (isNew ? '创建' : '保存更改') + '</button></div></form>') + '</aside>';
  }

  function agents() {
    return '<section class="page-content secondary-page secondary-agents" data-secondary-page="agents">' +
      head('执行体中心', '查看执行体、执行记录和来源；回合结束不代表任务已确认完成') +
      '<section class="secondary-plaza"><h2>执行体广场</h2><div class="secondary-search-field">' + I('search', 16) + '<input type="search" class="search-input" placeholder="搜索执行体" aria-label="搜索执行体" data-secondary-search="agents"></div><p class="secondary-muted" data-secondary-agent-empty>没有匹配的执行体</p></section>' +
      '<div class="secondary-agent-filters">' + selectFilter('执行体', 'agent', ['全部']) + selectFilter('结果', 'outcome', ['全部', '回合已结束，结果待确认', '失败', '已中断']) + selectFilter('触发方式', 'trigger', ['全部', '用户发起', '子代理']) + selectFilter('时间窗口', 'time', ['全部', '最近七天']) + button('刷新', 'refresh', '', false) + '</div>' +
      '<p class="secondary-record-empty">还没有执行记录。使用执行体完成一轮对话后，记录会显示在这里</p></section>';
  }
  function selectFilter(label, name, options) {
    return '<label class="secondary-agent-filter"><span>' + label + '</span><select class="field" name="' + name + '" data-secondary-filter="agent">' + options.map(function (value) { return '<option>' + value + '</option>'; }).join('') + '</select></label>';
  }
  const KNOWLEDGE_SEED = [
    ['组织制度库', '2,348', '今天 09:24', '正常', '员工手册（2025 版）', '考勤管理制度', 'document', '组织'],
    ['产品知识库', '1,272', '昨天 16:20', '正常', 'RedPilot 产品功能说明书', '产品更新公告（v2.8）', 'cube', '企业'],
    ['客户成功案例', '856', '昨天 13:45', '处理中', '某制造业客户案例', '某零售客户案例', 'users', '个人'],
    ['研发文档库', '1,950', '周三 11:30', '正常', '技术架构设计文档', 'API 接口文档 v3.2', 'code', '企业']
  ];
  const KNOWLEDGE_DOC_META = {
    '员工手册（2025 版）': ['PDF · 组织制度库', '今天 09:24', '组织与员工行为规范的统一说明，包含入职、考勤、福利和离职流程。', '92%'],
    '考勤管理制度': ['DOCX · 组织制度库', '周一 10:12', '记录工作时间、请假、出差和异常考勤的处理规则。', '88%'],
    'RedPilot 产品功能说明书': ['PDF · 产品知识库', '昨天 16:20', 'RedPilot 产品能力、套餐边界和常见使用流程的最新说明。', '96%'],
    '产品更新公告（v2.8）': ['网页 · 产品知识库', '周一 10:12', 'v2.8 版本更新内容、影响范围和迁移提示。', '84%'],
    '某制造业客户案例': ['PDF · 客户成功案例', '昨天 13:45', '制造业客户从试点到规模化部署的实施过程与结果复盘。', '79%'],
    '某零售客户案例': ['PPTX · 客户成功案例', '周一 10:12', '零售客户在会员运营和智能客服场景中的落地经验。', '82%'],
    '技术架构设计文档': ['Markdown · 研发文档库', '周三 11:30', '服务分层、数据流、权限模型及可观测性设计。', '94%'],
    'API 接口文档 v3.2': ['Markdown · 研发文档库', '周一 10:12', '公开 API 的请求参数、响应结构和错误码参考。', '91%']
  };
  function knowledgeLibraries() {
    const custom = Array.isArray(saved.knowledgeLibraries) ? saved.knowledgeLibraries : [];
    const overrides = {};
    custom.forEach(function (item) { if (Array.isArray(item) && item[0]) overrides[item[0]] = item; });
    const seedNames = KNOWLEDGE_SEED.map(function (item) { return item[0]; });
    return KNOWLEDGE_SEED.map(function (item) { return overrides[item[0]] || item; }).concat(custom.filter(function (item) { return Array.isArray(item) && seedNames.indexOf(item[0]) < 0; })).map(function (item) {
      // An empty custom library has no work for the indexer. Treat old mock
      // records that were created with a transient processing status as ready.
      if (item[3] === '处理中' && knowledgeLibraryDocs(item).length === 0) {
        const normalized = item.slice(); normalized[3] = '正常'; return normalized;
      }
      return item;
    });
  }
  function knowledgeLibraryWorkspace(library) {
    if (!Array.isArray(library)) return '红熊科技集团';
    if (library[10]) return library[10];
    return ({ '产品知识库': '产品研发部', '研发文档库': '产品研发部', '客户成功案例': '客户成功部' }[library[0]] || '红熊科技集团');
  }
  function knowledgeDocumentRecord(name, library, index) {
    const meta = KNOWLEDGE_DOC_META[name] || ['文档', library[2], '组织业务资料，供团队检索和引用。', '—'];
    return { id: 'seed-' + library[0] + '-' + index, title: name, source: meta[0].split(' · ')[0], updated: meta[1], summary: meta[2], coverage: meta[3], status: '已索引' };
  }
  function knowledgeLibraryDocs(library) {
    if (!Array.isArray(library)) return [];
    if (Array.isArray(library[11])) {
      return library[11].filter(Boolean).map(function (doc, index) {
        if (typeof doc === 'string') return knowledgeDocumentRecord(doc, library, index);
        return Object.assign({ id: 'doc-' + index, title: '未命名文档', source: '手动录入', updated: library[2], summary: '组织业务资料，供团队检索和引用。', coverage: '—', status: '已索引' }, doc);
      }).filter(function (doc) { return doc.title && doc.title.trim(); });
    }
    return [library[4], library[5]].filter(function (doc) {
      return typeof doc === 'string' && doc.trim() && doc !== '—' && doc !== '待添加首个文档';
    }).map(function (doc, index) { return knowledgeDocumentRecord(doc, library, index); });
  }
  function knowledgeLibraryCount(library) {
    const parsed = Number(String(Array.isArray(library) ? library[1] : '').replace(/,/g, ''));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    return knowledgeLibraryDocs(library).length;
  }
  function knowledgeSearchText(library) {
    return [library[0], library[2], library[3], library[7], library[8], library[9], knowledgeLibraryWorkspace(library)].concat(knowledgeLibraryDocs(library).map(function (doc) { return doc.title + ' ' + (doc.source || '') + ' ' + (doc.summary || ''); })).join(' ').toLowerCase();
  }
  function knowledgeVisibleLibraries() {
    const workspace = state.knowledgeWorkspace;
    return knowledgeLibraries().filter(function (library) {
      const libraryWorkspace = knowledgeLibraryWorkspace(library);
      return workspace === '红熊科技集团' || libraryWorkspace === '红熊科技集团' || libraryWorkspace === workspace;
    });
  }
  function knowledgeLibraryByName(name) {
    return knowledgeLibraries().find(function (item) { return item[0] === name; }) || null;
  }
  function knowledgeDocMeta(name, library) {
    const meta = KNOWLEDGE_DOC_META[name];
    if (meta) return meta;
    const doc = knowledgeLibraryDocs(library).find(function (item) { return item.title === name; });
    if (doc) return [doc.source + ' · ' + library[0], doc.updated || library[2], doc.summary || '组织业务资料，供团队检索和引用。', doc.coverage || '—', doc.status || '已索引'];
    return ['文档 · ' + library[0], library[2], '组织业务资料，供团队检索和引用。', '—', '已索引'];
  }
  function knowledgeDocRecord(name, library) {
    return knowledgeLibraryDocs(library).find(function (item) { return item.title === name; }) || { title: name, source: '工作区文档', updated: library[2], summary: '组织业务资料，供团队检索和引用。', coverage: '—', status: '已索引', body: '' };
  }
  function knowledgeLibraryExists(name) {
    return knowledgeLibraries().some(function (item) { return item[0].toLowerCase() === name.toLowerCase(); });
  }
  function saveKnowledgeLibrary(item) {
    if (!Array.isArray(saved.knowledgeLibraries)) saved.knowledgeLibraries = [];
    const index = saved.knowledgeLibraries.findIndex(function (entry) { return Array.isArray(entry) && entry[0] === item[0]; });
    if (index < 0) saved.knowledgeLibraries.push(item);
    else saved.knowledgeLibraries[index] = item;
  }
  function mutableKnowledgeLibrary(name) {
    const current = knowledgeLibraryByName(name);
    if (!current) return null;
    const copy = current.slice();
    copy[10] = knowledgeLibraryWorkspace(current);
    copy[11] = knowledgeLibraryDocs(current).map(function (doc) { return Object.assign({}, doc); });
    return copy;
  }
  function knowledgeBackButton(action, label) {
    return '<button class="secondary-back" type="button" data-action="secondary-' + action + '">' + I('chevron-left-outline', 17) + E(label || '企业知识') + '</button>';
  }
  function knowledgeReindexKey(type, library, doc) {
    return type + ':' + library + (doc ? '::' + doc : '');
  }
  function knowledgeReindexButton(label, action, key, primary) {
    const running = Boolean(state.knowledgeReindexing[key]);
    return button(running ? '索引中…' : label, action, running ? 'clock-outline' : 'refresh', primary, 'data-reindex-key="' + E(key) + '"' + (running ? ' disabled aria-busy="true"' : ''));
  }
  function knowledgeSourceResolved(issue) {
    const source = state.knowledgeHealthActions && state.knowledgeHealthActions.source;
    return Boolean(source && source[issue]);
  }
  function knowledgeSourceResolvedAny() {
    return knowledgeSourceResolved('organization') || knowledgeSourceResolved('customer');
  }
  function knowledgeLibraryHasIndexing(library) {
    return knowledgeLibraryDocs(library).some(function (doc) { return doc.status === '索引中'; });
  }
  function knowledgeSetLibraryIndexing(name, documentName) {
    const library = mutableKnowledgeLibrary(name);
    if (!library) return null;
    const docs = knowledgeLibraryDocs(library);
    docs.forEach(function (doc) {
      if (!documentName || doc.title === documentName) doc.status = '索引中';
    });
    library[11] = docs;
    library[3] = '处理中';
    library[2] = '刚刚';
    saveKnowledgeLibrary(library);
    persist();
    return library;
  }
  function knowledgeFinishIndexing(name, documentName) {
    const library = mutableKnowledgeLibrary(name);
    if (!library) return;
    const docs = knowledgeLibraryDocs(library);
    docs.forEach(function (doc) {
      if (!documentName || doc.title === documentName) doc.status = '已索引';
    });
    library[11] = docs;
    library[3] = knowledgeLibraryHasIndexing(library) ? '处理中' : '正常';
    saveKnowledgeLibrary(library);
    persist();
  }
  function knowledgeOverview() {
    const libraries = knowledgeVisibleLibraries();
    const query = state.knowledgeSearch.trim().toLowerCase();
    const tier = state.knowledgeTier;
    const filtered = libraries.filter(function (item) {
      const matchesQuery = !query || knowledgeSearchText(item).includes(query);
      const matchesTier = tier === 'all' || item[7] === ({ organization: '组织', enterprise: '企业', personal: '个人' }[tier] || tier);
      return matchesQuery && matchesTier;
    });
    const hero = '<img class="knowledge-hero-art" src="assets/brand/knowledge/knowledge-hero-transparent.png" alt="" aria-hidden="true">';
    const twoStageMap = saved.twoStagePerms || {};
    const defaultTwoStage = function (libName) {
      if (twoStageMap[libName]) return twoStageMap[libName];
      if (/客户|售后|底线|薪酬|产品/.test(libName)) return 'reason-only';
      return 'public-cite';
    };
    const cards = filtered.map(function (item) {
      const docs = knowledgeLibraryDocs(item);
      const permMode = defaultTwoStage(item[0]);
      const permSelect = '<div class="v2-kb-perm"><span>引用范围</span><select aria-label="设置知识库引用范围" data-v2-twostage="' + E(item[0]) + '">' +
        '<option value="public-cite"' + (permMode === 'public-cite' ? ' selected' : '') + '>可对外引用原文</option>' +
        '<option value="reason-only"' + (permMode === 'reason-only' ? ' selected' : '') + '>仅限内部参考（不对外展示）</option>' +
        '<option value="dept-only"' + (permMode === 'dept-only' ? ' selected' : '') + '>仅本部门成员可见</option>' +
      '</select></div>';
      const empty = '<div class="knowledge-card-empty"><span>' + I('document', 17) + '</span><div><strong>还没有文档</strong><small>添加文档后即可开始索引和引用</small></div><button class="btn" type="button" data-action="secondary-knowledge-add-document" data-library="' + E(item[0]) + '">' + I('plus', 14) + '<span>添加文档</span></button></div>';
      return '<article class="knowledge-library-card"><div class="knowledge-card-head"><span class="knowledge-card-icon">' + K(item[6], 22) + '</span><div><h3>' + E(item[0]) + '</h3><p>' + E(knowledgeLibraryCount(item).toLocaleString('en-US')) + ' 篇文档 · 最近更新：' + E(item[2]) + '</p></div><span class="knowledge-health ' + (item[3] === '处理中' ? 'is-working' : '') + '"><i></i>' + E(item[3]) + '</span></div>' + permSelect + '<div class="knowledge-card-rule"></div>' + (docs.length ? '<p class="knowledge-recent-label">最近更新：</p>' + docs.map(function (doc, index) { return '<button class="knowledge-doc-row" type="button" data-action="secondary-knowledge-doc" data-library="' + E(item[0]) + '" data-name="' + E(doc.title) + '">' + K('document', 15) + '<span>' + E(doc.title) + '</span><time>' + E(index ? '周一 10:12' : (doc.updated || item[2])) + '</time></button>'; }).join('') : empty) + '<button class="knowledge-card-open" type="button" data-action="secondary-knowledge-library" data-library="' + E(item[0]) + '">查看知识库 ' + I('chevron-right', 13) + '</button></article>';
    }).join('');
    return '<section class="page-content secondary-page secondary-knowledge" data-secondary-page="knowledge"><header class="knowledge-hero"><div class="knowledge-title"><h1>企业知识</h1><p>集中管理公司制度、产品说明与业务资料，支持按知识库设置对外引用范围</p></div><div class="knowledge-head-actions"><a class="btn" href="application-run.html?app=mall-suite&amp;tab=sandbox">查看客服回复示例</a><button class="knowledge-workspace" type="button" data-action="secondary-knowledge-workspace">' + I('workspace-tree-outline', 17) + E(state.knowledgeWorkspace) + I('chevron-down', 13) + '</button>' + button('新建知识库', 'knowledge-create', 'plus', true) + '</div></header>' + (state.knowledgeRouteError ? '<p class="knowledge-inline-feedback" role="alert">' + E(state.knowledgeRouteError) + '</p>' : '') +
      '<section class="knowledge-metrics"><div><span class="knowledge-metric-icon">' + K('stack', 22) + '</span><span><small>知识库</small><strong>' + libraries.length + '</strong></span></div><div><span class="knowledge-metric-icon">' + K('searchdoc', 22) + '</span><span><small>已索引</small><strong>' + E(libraries.reduce(function (sum, library) { return sum + knowledgeLibraryCount(library); }, 0).toLocaleString('en-US')) + '</strong></span></div><div><span class="knowledge-metric-icon">' + I('clock-outline', 22) + '</span><span><small>本周更新</small><strong>36</strong></span></div><div class="knowledge-metrics-bear">' + hero + '</div></section>' +
      '<div class="knowledge-toolbar"><label class="knowledge-search">' + I('search', 18) + '<input type="search" data-secondary-search="knowledge" value="' + E(state.knowledgeSearch) + '" placeholder="搜索知识、文档或主题…" aria-label="搜索知识、文档或主题"></label><nav class="secondary-knowledge-tabs" aria-label="层级">' + [['all', '全部'], ['organization', '组织'], ['enterprise', '企业'], ['personal', '个人']].map(function (item) { return '<button class="knowledge-filter' + ((state.knowledgeTier === item[0]) ? ' is-active' : '') + '" type="button" data-action="secondary-knowledge-tier" data-value="' + item[0] + '">' + item[1] + '</button>'; }).join('') + '</nav></div>' +
      '<div class="knowledge-content-grid"><div class="knowledge-library-grid">' + (cards || '<div class="knowledge-empty">没有匹配的知识库</div>') + '</div><aside class="knowledge-health-panel"><div class="knowledge-panel-title">' + I('shield', 20) + '<h2>知识健康</h2></div><div class="knowledge-progress-row"><span>索引进度</span><strong>78%</strong></div><div class="knowledge-progress"><i></i></div><div class="knowledge-health-stat"><span>引用覆盖率</span><strong>86% <em>↑ 2%</em></strong></div><div class="knowledge-health-stat"><span>待处理</span><strong>3 <b>›</b></strong></div><button class="knowledge-health-link" type="button" data-action="secondary-knowledge-health">查看健康详情 ' + I('chevron-right', 14) + '</button></aside></div></section>';
  }
  function knowledgeLibraryDetail() {
    const library = knowledgeLibraryByName(state.knowledgeLibrary);
    if (!library) { state.knowledgeView = 'overview'; state.knowledgeLibrary = ''; return knowledgeOverview(); }
    const docs = knowledgeLibraryDocs(library);
    const query = (state.knowledgeLibrarySearch || '').trim().toLowerCase();
    const visibleDocs = docs.filter(function (doc) { return !query || doc.title.toLowerCase().includes(query) || String(doc.source || '').toLowerCase().includes(query); });
    const hasDocuments = docs.length > 0;
    const tab = state.knowledgeLibraryTab || 'documents';
    const body = tab === 'settings' ? '<section class="knowledge-detail-card"><h2>索引设置</h2><div class="knowledge-setting-row"><span>索引方式</span><strong>' + E(library[9] || '增量索引 · 每 30 分钟') + '</strong></div><div class="knowledge-setting-row"><span>来源</span><strong>工作区文档与手动上传</strong></div><div class="knowledge-setting-row"><span>分段策略</span><strong>按标题和段落自动分段</strong></div>' + (library[8] ? '<div class="knowledge-setting-row"><span>描述</span><strong>' + E(library[8]) + '</strong></div>' : '') + '</section>' : tab === 'citations' ? '<section class="knowledge-detail-card"><h2>引用覆盖</h2><div class="knowledge-citation-meter"><strong>' + (hasDocuments ? '86%' : '—') + '</strong><span>' + (hasDocuments ? '已有内容可以被 Agent 准确引用' : '添加文档后显示引用覆盖率') + '</span></div><div class="knowledge-setting-row"><span>高覆盖文档</span><strong>' + (hasDocuments ? '1,874 篇' : '—') + '</strong></div><div class="knowledge-setting-row"><span>待补充元数据</span><strong>' + (hasDocuments ? '24 篇' : '—') + '</strong></div></section>' : '<section class="knowledge-detail-card"><div class="knowledge-detail-toolbar"><label class="knowledge-search"><span>' + I('search', 16) + '</span><input type="search" data-secondary-search="knowledge-library" value="' + E(state.knowledgeLibrarySearch || '') + '" placeholder="搜索此知识库" aria-label="搜索此知识库"></label><button class="btn" type="button" data-action="secondary-knowledge-add-document" data-library="' + E(library[0]) + '">' + I('plus', 14) + '<span>添加文档</span></button></div><div class="knowledge-document-list">' + (visibleDocs.length ? visibleDocs.map(function (doc) { return '<button class="knowledge-document-list-row" type="button" data-action="secondary-knowledge-doc" data-library="' + E(library[0]) + '" data-name="' + E(doc.title) + '"><span class="knowledge-card-icon">' + K('document', 18) + '</span><span><strong>' + E(doc.title) + '</strong><small>' + E(doc.source || '工作区文档') + ' · 更新于 ' + E(doc.updated || library[2]) + '</small></span>' + I('chevron-right', 15) + '</button>'; }).join('') : (docs.length ? '<p class="knowledge-empty">没有匹配的文档</p>' : '<div class="knowledge-empty knowledge-empty-action"><strong>这个知识库还没有文档</strong><span>添加文档后，系统会自动建立索引。</span><button class="btn" type="button" data-action="secondary-knowledge-add-document" data-library="' + E(library[0]) + '">' + I('plus', 14) + '<span>添加文档</span></button></div>')) + '</div></section>';
    const reindexKey = knowledgeReindexKey('library', library[0]);
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-library-back', '企业知识') + '<header class="knowledge-detail-heading"><div class="knowledge-card-icon">' + K(library[6], 24) + '</div><div><div class="knowledge-detail-title-line"><h1>' + E(library[0]) + '</h1><span class="knowledge-health ' + (library[3] === '处理中' ? 'is-working' : '') + '"><i></i>' + E(library[3]) + '</span></div><p>' + E(library[7] || '组织') + ' · 最近更新 ' + E(library[2]) + '</p></div><div class="knowledge-detail-actions">' + (hasDocuments ? knowledgeReindexButton('重新索引', 'knowledge-reindex', reindexKey, false) : '<span class="knowledge-detail-muted">添加文档后可索引</span>') + '</div></header><div class="knowledge-detail-stats"><div><small>文档总数</small><strong>' + E(knowledgeLibraryCount(library).toLocaleString('en-US')) + '</strong></div><div><small>引用覆盖率</small><strong>' + (hasDocuments ? '86%' : '—') + '</strong></div><div><small>最近索引</small><strong>' + (hasDocuments ? '今天 09:24' : '—') + '</strong></div></div><nav class="knowledge-detail-tabs" aria-label="知识库详情标签">' + chip('文档', 'knowledge-library-tab', 'documents', tab === 'documents') + chip('索引设置', 'knowledge-library-tab', 'settings', tab === 'settings') + chip('引用', 'knowledge-library-tab', 'citations', tab === 'citations') + '</nav>' + body + '</section>';
  }
  function knowledgeDocumentDetail() {
    const library = knowledgeLibraryByName(state.knowledgeLibrary);
    if (!library) { state.knowledgeView = 'overview'; state.knowledgeLibrary = ''; state.knowledgeDoc = ''; return knowledgeOverview(); }
    const meta = knowledgeDocMeta(state.knowledgeDoc, library);
    const doc = knowledgeDocRecord(state.knowledgeDoc, library);
    const reindexKey = knowledgeReindexKey('document', library[0], state.knowledgeDoc);
    const body = doc.body || doc.summary || '本文记录了团队在该业务场景中的目标、流程和关键决策，便于成员快速检索相关背景并复用经过验证的方法。';
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-document-back', library[0]) + '<header class="knowledge-detail-heading"><div class="knowledge-card-icon">' + K('document', 24) + '</div><div><h1>' + E(state.knowledgeDoc) + '</h1><p>' + E(meta[0]) + ' · 更新于 ' + E(meta[1]) + '</p></div><div class="knowledge-detail-actions">' + knowledgeReindexButton('重新索引', 'knowledge-reindex-doc', reindexKey, false) + button('复制链接', 'knowledge-copy-link', 'copy-outline', false, 'data-library="' + E(library[0]) + '" data-document="' + E(state.knowledgeDoc) + '"') + '</div></header><div class="knowledge-document-layout"><article class="knowledge-doc-preview"><div class="knowledge-doc-preview-head"><span>文档预览</span><span class="knowledge-health ' + (doc.status === '索引中' ? 'is-working' : '') + '"><i></i>' + E(doc.status || '已索引') + '</span></div><h2>' + E(state.knowledgeDoc) + '</h2><p class="knowledge-doc-lead">' + E(meta[2]) + '</p><h3>正文</h3><p>' + E(body) + '</p></article><aside class="knowledge-doc-aside"><div><span>所属知识库</span><strong>' + E(library[0]) + '</strong></div><div><span>引用覆盖率</span><strong>' + E(meta[3]) + '</strong></div><div><span>来源</span><strong>' + E(doc.source || '工作区文档') + '</strong></div><div><span>文档类型</span><strong>' + E(meta[0].split(' · ')[0]) + '</strong></div></aside></div></section>';
  }
  function knowledgeAddDocumentDetail() {
    const library = knowledgeLibraryByName(state.knowledgeLibrary);
    if (!library) { state.knowledgeView = 'overview'; state.knowledgeLibrary = ''; return knowledgeOverview(); }
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-add-document-back', library[0]) + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('document', 24) + '</div><div><h1>添加文档</h1><p>将一份业务资料加入「' + E(library[0]) + '」，保存后会进入索引队列</p></div></header>' + (state.knowledgeDocumentError ? '<p class="knowledge-inline-feedback knowledge-form-error" role="alert">' + E(state.knowledgeDocumentError) + '</p>' : '') + '<form class="knowledge-create-form" data-secondary-form="knowledge-document-create"><label>文档标题<input class="field" name="title" required maxlength="120" placeholder="例如：客户画像与服务流程"' + (state.knowledgeDocumentError ? ' aria-invalid="true"' : '') + '></label><label>来源或链接<input class="field" name="source" required maxlength="240" placeholder="例如：运营知识库 / https://example.com/doc"></label><label>正文<textarea class="field" name="body" rows="8" required placeholder="粘贴需要被检索和引用的正文内容"></textarea></label><div class="secondary-form-footer"><button class="btn" type="button" data-action="secondary-knowledge-add-document-back">取消</button><button class="btn btn-primary" type="submit">保存并开始索引</button></div></form></section>';
  }
  function knowledgeHealthDetail() {
    const running = state.knowledgeHealthRunning;
    const sourceQueued = knowledgeSourceResolvedAny();
    const sourceQueueLabel = state.knowledgeHealthActions.source.organization && state.knowledgeHealthActions.source.customer ? '已加入来源补全队列，稍后可继续处理' : '部分来源问题已加入补全队列，可继续处理';
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-health-back', '企业知识') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('shield', 26) + '</div><div><h1>知识健康</h1><p>查看索引、引用和待处理内容的整体状态</p></div><div class="knowledge-detail-actions">' + button(running ? '检查中…' : '重新检查', 'knowledge-health-retry', running ? 'clock-outline' : 'refresh', true, running ? 'disabled aria-busy="true"' : '') + '</div></header>' + (state.knowledgeHealthFeedback ? '<p class="knowledge-inline-feedback" role="status">' + E(state.knowledgeHealthFeedback) + '</p>' : '') + '<div class="knowledge-health-overview"><div class="knowledge-health-score"><small>整体健康度</small><strong>86</strong><span>/ 100</span><p>较上周提升 4 分</p></div><div class="knowledge-health-progress"><div class="knowledge-progress-row"><span>索引进度</span><strong>78%</strong></div><div class="knowledge-progress"><i></i></div><div class="knowledge-progress-row"><span>引用覆盖率</span><strong>86%</strong></div><div class="knowledge-progress"><i style="width:86%"></i></div></div></div><section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>待处理问题</h2><span class="knowledge-health is-working"><i></i>3 项待处理</span></div><ul class="knowledge-health-checklist"><li><span class="knowledge-check-icon">!</span><div><strong>24 篇文档缺少来源信息</strong><small>' + (sourceQueued ? sourceQueueLabel : '补充来源后，引用可信度会提升') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-health-source">' + (sourceQueued ? '查看详情' : '处理') + '</button></li><li><span class="knowledge-check-icon">!</span><div><strong>3 个文档正在重新索引</strong><small>' + (state.knowledgeHealthActions.index ? '索引任务已打开，可在知识库详情查看进度' : '预计还需要 5 分钟') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-health-index">' + (state.knowledgeHealthActions.index ? '查看详情' : '查看') + '</button></li><li><span class="knowledge-check-icon ok">✓</span><div><strong>最近一次索引任务已完成</strong><small>今天 09:24 完成，未发现错误</small></div></li></ul></section></section>';
  }
  function knowledgeSourceIssuesDetail() {
    const organizationResolved = knowledgeSourceResolved('organization');
    const customerResolved = knowledgeSourceResolved('customer');
    const resolved = organizationResolved && customerResolved;
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-source-issues-back', '知识健康') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('link', 25) + '</div><div><h1>来源问题</h1><p>补齐来源信息后，Agent 才能给出可追溯的引用</p></div></header>' + (state.knowledgeHealthFeedback ? '<p class="knowledge-inline-feedback" role="status">' + E(state.knowledgeHealthFeedback) + '</p>' : '') + '<section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>待补全的来源</h2><span class="knowledge-health ' + (resolved ? '' : 'is-working') + '"><i></i>' + (resolved ? '已加入队列' : (organizationResolved || customerResolved ? '部分已排队' : '24 项待处理')) + '</span></div><div class="knowledge-source-issues"><div class="knowledge-source-issue"' + (organizationResolved ? ' aria-busy="true"' : '') + '><span class="knowledge-check-icon">!</span><div><strong>组织制度库 · 24 篇文档缺少来源信息</strong><small>' + (organizationResolved ? '已加入来源补全队列，系统会在后台逐项检查原始链接' : '缺少原始链接或上传来源，当前引用可信度会降低') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-source-resolve" data-issue="organization"' + (organizationResolved ? ' disabled' : '') + '>' + (organizationResolved ? '处理中…' : '加入补全队列') + '</button></div><div class="knowledge-source-issue"' + (customerResolved ? ' aria-busy="true"' : '') + '><span class="knowledge-check-icon">!</span><div><strong>客户成功案例 · 8 篇文档缺少归属标签</strong><small>' + (customerResolved ? '已加入归属标签补全队列，系统会在后台逐项检查业务线和客户阶段' : '补齐业务线和客户阶段后，可按场景筛选引用') + '</small></div><button class="btn" type="button" data-action="secondary-knowledge-source-resolve" data-issue="customer"' + (customerResolved ? ' disabled' : '') + '>' + (customerResolved ? '处理中…' : '加入补全队列') + '</button></div></div></section></section>';
  }
  function knowledgeIndexTasksDetail() {
    const opened = state.knowledgeHealthActions.index;
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-index-tasks-back', '知识健康') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('refresh', 25) + '</div><div><h1>索引任务</h1><p>查看正在处理和最近完成的知识库索引任务</p></div></header>' + (state.knowledgeHealthFeedback ? '<p class="knowledge-inline-feedback" role="status">' + E(state.knowledgeHealthFeedback) + '</p>' : '') + '<section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>进行中的任务</h2><span class="knowledge-health is-working"><i></i>3 项运行中</span></div><div class="knowledge-index-tasks"><div class="knowledge-index-task" aria-busy="true"><span class="knowledge-check-icon">↻</span><div><strong>客户成功案例 · 增量索引</strong><small>已处理 68% · 预计还需要 5 分钟</small></div><button class="btn" type="button" data-action="secondary-knowledge-index-task-library" data-library="客户成功案例">查看知识库</button></div><div class="knowledge-index-task" aria-busy="true"><span class="knowledge-check-icon">↻</span><div><strong>产品知识库 · 重新索引</strong><small>已处理 42% · 正在更新产品更新公告</small></div><button class="btn" type="button" data-action="secondary-knowledge-index-task-library" data-library="产品知识库">查看知识库</button></div><div class="knowledge-index-task"><span class="knowledge-check-icon ok">✓</span><div><strong>研发文档库 · 最近一次索引</strong><small>今天 09:24 完成，未发现错误</small></div><button class="btn" type="button" data-action="secondary-knowledge-index-task-library" data-library="研发文档库">查看知识库</button></div></div></section><section class="knowledge-detail-card"><div class="knowledge-detail-card-head"><h2>任务说明</h2><span class="knowledge-status-pending">' + (opened ? '已打开任务详情' : '自动索引') + '</span></div><p class="knowledge-detail-muted">系统会按知识库设置定期增量索引；手动重新索引会优先处理最近更新的文档。</p></section></section>';
  }
  function knowledgeCreateDetail() {
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-create-back', '企业知识') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('plus', 24) + '</div><div><h1>新建知识库</h1><p>创建一个可搜索、可引用的组织知识空间</p></div></header>' + (state.knowledgeCreateError ? '<p class="knowledge-inline-feedback" role="alert">' + E(state.knowledgeCreateError) + '</p>' : '') + '<form class="knowledge-create-form" data-secondary-form="knowledge-create"><label>知识库名称<input class="field" name="name" required maxlength="60" placeholder="例如：客户成功知识库"></label><label>所属层级<select class="field" name="tier"><option>组织</option><option>企业</option><option>个人</option></select></label><label>描述<textarea class="field" name="description" rows="4" placeholder="说明这个知识库包含哪些内容，以及谁会使用它"></textarea></label><label>索引方式<select class="field" name="indexMode"><option>增量索引 · 每 30 分钟</option><option>手动索引</option><option>每日凌晨索引</option></select></label><div class="secondary-form-footer"><button class="btn" type="button" data-action="secondary-knowledge-create-back">取消</button><button class="btn btn-primary" type="submit">创建知识库</button></div></form></section>';
  }
  function knowledgeWorkspaceDetail() {
    const options = ['红熊科技集团', '产品研发部', '客户成功部'];
    return '<section class="page-content secondary-page secondary-knowledge knowledge-detail" data-secondary-page="knowledge">' + knowledgeBackButton('knowledge-workspace-back', '企业知识') + '<header class="knowledge-detail-heading"><div class="knowledge-health-large">' + I('workspace-tree-outline', 25) + '</div><div><h1>选择工作区</h1><p>知识中心会根据工作区切换可见的知识库和文档</p></div></header><div class="knowledge-workspace-options">' + options.map(function (name) { return '<button class="knowledge-workspace-option' + (name === state.knowledgeWorkspace ? ' is-selected' : '') + '" type="button" data-action="secondary-knowledge-workspace-select" data-workspace="' + E(name) + '"><span>' + I('workspace-tree-outline', 19) + '</span><span><strong>' + E(name) + '</strong><small>' + (name === '红熊科技集团' ? '全部组织知识' : '当前部门知识') + '</small></span>' + (name === state.knowledgeWorkspace ? I('check', 17) : I('chevron-right', 16)) + '</button>'; }).join('') + '</div></section>';
  }
  function knowledge() {
    if (state.knowledgeRoutePending) {
      const route = state.knowledgeRoutePending;
      state.knowledgeRoutePending = null;
      const routeLibrary = knowledgeLibraryByName(route.library);
      const routeDoc = routeLibrary && route.doc ? knowledgeLibraryDocs(routeLibrary).some(function (item) { return item.title === route.doc; }) : !route.doc;
      if (!routeLibrary || !routeDoc) {
        state.knowledgeRouteError = '找不到请求的知识库或文档';
        state.knowledgeLibrary = '';
        state.knowledgeDoc = '';
        state.knowledgeView = 'overview';
      } else {
        state.knowledgeRouteError = '';
        state.knowledgeLibrary = route.library;
        state.knowledgeView = route.doc ? 'document' : 'library';
        state.knowledgeDoc = route.doc;
      }
    }
    if (state.knowledgeView === 'library') return knowledgeLibraryDetail();
    if (state.knowledgeView === 'document') return knowledgeDocumentDetail();
    if (state.knowledgeView === 'document-create') return knowledgeAddDocumentDetail();
    if (state.knowledgeView === 'health') return knowledgeHealthDetail();
    if (state.knowledgeView === 'source-issues') return knowledgeSourceIssuesDetail();
    if (state.knowledgeView === 'index-tasks') return knowledgeIndexTasksDetail();
    if (state.knowledgeView === 'create') return knowledgeCreateDetail();
    if (state.knowledgeView === 'workspace') return knowledgeWorkspaceDetail();
    return knowledgeOverview();
  }

  // Keep browser Escape navigation aligned with the visible knowledge-center
  // hierarchy.  This intentionally mirrors the explicit back buttons so a
  // user can leave a detail view without losing the active library/search
  // context.
  function escapeKnowledgeView() {
    if (state.knowledgeView === 'document') {
      state.knowledgeView = 'library';
      rerender('knowledge');
      return true;
    }
    if (state.knowledgeView === 'document-create') {
      state.knowledgeDocumentError = '';
      state.knowledgeView = 'library';
      rerender('knowledge');
      return true;
    }
    if (state.knowledgeView === 'source-issues' || state.knowledgeView === 'index-tasks') {
      state.knowledgeView = 'health';
      rerender('knowledge');
      return true;
    }
    if (state.knowledgeView === 'library' || state.knowledgeView === 'health' || state.knowledgeView === 'create' || state.knowledgeView === 'workspace') {
      if (state.knowledgeView === 'create') state.knowledgeCreateError = '';
      state.knowledgeView = 'overview';
      rerender('knowledge');
      return true;
    }
    return false;
  }

  function rerender(page) {
    const current = document.querySelector('[data-secondary-page="' + page + '"]');
    if (current) current.outerHTML = window.DSH_PAGES[page].render();
  }
  let modalReturnFocus = null;
  function closeModal() {
    const node = document.querySelector('.secondary-modal-overlay');
    if (node) node.remove();
    if (modalReturnFocus && modalReturnFocus.isConnected) modalReturnFocus.focus();
    modalReturnFocus = null;
  }
  function modal(title, description, form, submit, type) {
    closeModal();
    modalReturnFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'secondary-modal-overlay';
    overlay.innerHTML = '<section class="secondary-modal" role="dialog" aria-modal="true" aria-labelledby="secondary-modal-title"><header><h2 id="secondary-modal-title">' + title + '</h2><button type="button" class="icon-button" data-action="secondary-modal-close" aria-label="关闭">' + I('x', 18) + '</button></header><p>' + description + '</p><form data-secondary-form="' + type + '">' + form + '<div class="secondary-form-footer"><button class="btn" type="button" data-action="secondary-modal-close">取消</button><button class="btn btn-primary" type="submit">' + submit + '</button></div></form></section>';
    overlay.addEventListener('click', function (event) { if (event.target === overlay) closeModal(); });
    document.body.appendChild(overlay);
    overlay.querySelector('input, button').focus();
  }
  function startChatTask() {
    try { localStorage.setItem('dsh-replica.new-task-prompt', '请根据需求创建一个自动化任务。'); } catch (error) { /* The form remains reachable when storage is unavailable. */ }
    window.location.href = 'index.html?prompt=' + encodeURIComponent('请根据需求创建一个自动化任务。');
  }
  function handle(action, element) {
    if (!action || !action.startsWith('secondary-')) return false;
    switch (action.slice(10)) {
      case 'refresh': notice('已刷新'); break;
      case 'plugin-detail': state.pluginDetail = element.dataset.plugin; rerender('plugins'); break;
      case 'plugin-back': state.pluginDetail = null; rerender('plugins'); break;
      case 'plugin-more': state.morePlugins = !state.morePlugins; rerender('plugins'); break;
      case 'plugin-toggle':
        saved.plugins[element.dataset.plugin] = !saved.plugins[element.dataset.plugin];
        if (!saved.plugins['plugin-market']) state.pluginsTab = 'installed';
        persist(); rerender('plugins'); break;
      case 'plugin-tab': state.pluginsTab = element.dataset.value; rerender('plugins'); break;
      case 'plugin-add':
        modal('添加插件', '输入插件的包名、GitHub 仓库地址或本地目录路径。', '<label class="secondary-modal-field">包名或地址<input class="field" name="spec" required placeholder="例如 dsh-plugin-whale-pet" autocomplete="off"></label><details class="secondary-install-guide"><summary>插件安装引导和示例</summary><p>填入插件 npm 包名，或 Git 仓库地址、本地目录的实际路径。</p></details>', '添加到预览', 'plugin-install'); break;
      case 'source-add':
        modal('索引源', '插件索引以一个索引文件的 URL 提供，「发现」从这里列出的索引浏览插件', '<label class="secondary-modal-field">索引 URL<input class="field" type="url" name="url" required placeholder="https://example.com/index.json"></label>', '添加', 'plugin-source'); break;
      case 'task-new-chat': startChatTask(); break;
      case 'task-create-menu':
        modal('新建自动化任务', '选择创建方式', '<div class="secondary-create-options">' + button('在会话中创建', 'task-new-chat', 'new-chat-outline', false) + button('手动创建', 'task-new-manual', 'edit', false) + '</div>', '手动创建', 'task-method'); break;
      case 'task-new-manual': closeModal(); state.selectedTask = null; state.creatingTask = true; state.taskDetailTab = 'rule'; rerender('automations'); break;
      case 'task-filter': state.taskFilter = element.dataset.value; rerender('automations'); break;
      case 'task-open': state.selectedTask = element.dataset.id; state.creatingTask = false; state.taskDetailTab = 'rule'; rerender('automations'); break;
      case 'task-close': state.selectedTask = null; state.creatingTask = false; rerender('automations'); break;
      case 'task-detail-tab': state.taskDetailTab = element.dataset.value; rerender('automations'); break;
      case 'task-pause': {
        const task = saved.tasks.find(function (item) { return item.id === element.dataset.id; });
        if (task && task.status !== 'ended') { task.status = task.status === 'paused' ? 'active' : 'paused'; state.taskFilter = task.status; }
        persist(); rerender('automations'); break;
      }
      case 'task-delete':
        modal('删除此自动化任务？', '删除后将停止触发，并移除本地预览中的任务及运行记录。', '<input type="hidden" name="id" value="' + E(element.dataset.id) + '">', '确认删除', 'task-delete'); break;
      case 'knowledge-tier': state.knowledgeRouteError = ''; state.knowledgeTier = element.dataset.value; state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-library': state.knowledgeRouteError = ''; state.knowledgeView = 'library'; state.knowledgeLibrary = element.dataset.library; state.knowledgeLibrarySearch = ''; state.knowledgeLibraryTab = 'documents'; rerender('knowledge'); break;
      case 'knowledge-library-back': state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-library-tab': state.knowledgeLibraryTab = element.dataset.value; rerender('knowledge'); break;
      case 'knowledge-document': state.knowledgeView = 'document'; state.knowledgeDoc = element.dataset.name; state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary; rerender('knowledge'); break;
      case 'knowledge-doc': state.knowledgeView = 'document'; state.knowledgeDoc = element.dataset.name; state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary; rerender('knowledge'); break;
      case 'knowledge-document-back': state.knowledgeView = 'library'; rerender('knowledge'); break;
      case 'knowledge-add-document': state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary; state.knowledgeDocumentError = ''; state.knowledgeView = 'document-create'; rerender('knowledge'); break;
      case 'knowledge-add-document-back': state.knowledgeDocumentError = ''; state.knowledgeView = 'library'; rerender('knowledge'); break;
      case 'knowledge-health': state.knowledgeRouteError = ''; state.knowledgeView = 'health'; rerender('knowledge'); break;
      case 'knowledge-health-back': state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-health-retry':
        if (state.knowledgeHealthRunning) break;
        state.knowledgeHealthRunning = true; state.knowledgeHealthFeedback = '正在重新检查索引和引用状态…'; rerender('knowledge');
        window.setTimeout(function () { state.knowledgeHealthRunning = false; state.knowledgeHealthFeedback = '检查完成：索引队列和引用覆盖率均已更新'; rerender('knowledge'); }, 900); break;
      case 'knowledge-health-source':
        state.knowledgeView = 'source-issues';
        state.knowledgeHealthFeedback = '已打开来源问题详情，可将文档加入补全队列';
        rerender('knowledge');
        break;
      case 'knowledge-health-index':
        state.knowledgeView = 'index-tasks';
        state.knowledgeHealthActions.index = true;
        state.knowledgeHealthFeedback = '已打开索引任务详情，正在跟踪 3 个文档';
        rerender('knowledge');
        break;
      case 'knowledge-source-issues-back': state.knowledgeView = 'health'; rerender('knowledge'); break;
      case 'knowledge-index-tasks-back': state.knowledgeView = 'health'; rerender('knowledge'); break;
      case 'knowledge-source-resolve': {
        const issue = element.dataset.issue || 'organization';
        state.knowledgeHealthActions.source[issue] = true;
        state.knowledgeHealthFeedback = '已将缺少来源的文档加入补全队列';
        rerender('knowledge');
        break;
      }
      case 'knowledge-index-task-library':
        state.knowledgeHealthActions.index = true;
        state.knowledgeLibrary = element.dataset.library || state.knowledgeLibrary;
        state.knowledgeLibrarySearch = '';
        state.knowledgeLibraryTab = 'documents';
        state.knowledgeView = 'library';
        state.knowledgeHealthFeedback = '已打开索引任务对应的知识库';
        rerender('knowledge');
        break;
      case 'knowledge-create': state.knowledgeRouteError = ''; state.knowledgeCreateError = ''; state.knowledgeView = 'create'; rerender('knowledge'); break;
      case 'knowledge-create-back': state.knowledgeCreateError = ''; state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-workspace': state.knowledgeView = 'workspace'; rerender('knowledge'); break;
      case 'knowledge-workspace-back': state.knowledgeView = 'overview'; rerender('knowledge'); break;
      case 'knowledge-workspace-select':
        if (KNOWLEDGE_WORKSPACES.indexOf(element.dataset.workspace) >= 0) {
          state.knowledgeWorkspace = element.dataset.workspace;
          saved.knowledgeWorkspace = state.knowledgeWorkspace;
          persist();
        }
        state.knowledgeView = 'overview'; rerender('knowledge'); notice('已切换到' + state.knowledgeWorkspace); break;
      case 'knowledge-reindex': {
        const library = element.dataset.library || state.knowledgeLibrary;
        const current = knowledgeLibraryByName(library);
        if (!current || !knowledgeLibraryDocs(current).length) { notice('请先添加文档，再开始索引'); break; }
        const key = element.dataset.reindexKey || knowledgeReindexKey('library', library);
        if (state.knowledgeReindexing[key]) break;
        state.knowledgeReindexing[key] = true;
        knowledgeSetLibraryIndexing(library);
        rerender('knowledge'); notice('已开始重新索引：' + library);
        state.knowledgeReindexTimers[key] = window.setTimeout(function () {
          delete state.knowledgeReindexing[key]; delete state.knowledgeReindexTimers[key];
          knowledgeFinishIndexing(library);
          rerender('knowledge'); notice('索引完成：' + library);
        }, 1100); break;
      }
      case 'knowledge-reindex-doc': {
        const library = knowledgeLibraryByName(state.knowledgeLibrary);
        if (!library || !knowledgeLibraryDocs(library).length) { notice('请先添加文档，再开始索引'); break; }
        const libraryName = library[0];
        const documentName = state.knowledgeDoc;
        const key = element.dataset.reindexKey || knowledgeReindexKey('document', libraryName, documentName);
        if (state.knowledgeReindexing[key]) break;
        state.knowledgeReindexing[key] = true;
        knowledgeSetLibraryIndexing(libraryName, documentName);
        rerender('knowledge'); notice('已开始重新索引文档：' + state.knowledgeDoc);
        state.knowledgeReindexTimers[key] = window.setTimeout(function () {
          delete state.knowledgeReindexing[key]; delete state.knowledgeReindexTimers[key];
          knowledgeFinishIndexing(libraryName, documentName);
          rerender('knowledge'); notice('文档索引完成');
        }, 900); break;
      }
      case 'knowledge-copy-link': {
        const library = element.dataset.library || state.knowledgeLibrary;
        const doc = element.dataset.document || state.knowledgeDoc;
        const url = new URL('knowledge.html', window.location.href); url.searchParams.set('library', library); url.searchParams.set('doc', doc);
        const done = function (success) { notice(success ? '文档链接已复制' : '当前环境无法访问剪贴板，链接为：' + url.toString()); };
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') navigator.clipboard.writeText(url.toString()).then(function () { done(true); }).catch(function () { done(false); }); else done(false);
        break;
      }
      case 'modal-close': closeModal(); break;
      default: return false;
    }
    return true;
  }

  document.addEventListener('click', function (event) {
    const control = event.target.closest('[data-action]');
    if (control && String(control.dataset.action).startsWith('secondary-')) {
      event.preventDefault(); handle(control.dataset.action, control);
    }
  });
  document.addEventListener('input', function (event) {
    const input = event.target;
    if (input.dataset.secondarySearch === 'tasks') {
      state.taskSearch = input.value;
      const caret = input.selectionStart;
      rerender('automations');
      const replacement = document.querySelector('[data-secondary-search="tasks"]');
      replacement.focus();
        replacement.setSelectionRange(caret, caret);
    }
    if (input.dataset.secondarySearch === 'knowledge') {
      state.knowledgeSearch = input.value;
      const caret = input.selectionStart;
      rerender('knowledge');
      const replacement = document.querySelector('[data-secondary-search="knowledge"]');
      if (replacement) { replacement.focus(); replacement.setSelectionRange(caret, caret); }
    }
    if (input.dataset.secondarySearch === 'knowledge-library') {
      state.knowledgeLibrarySearch = input.value;
      const caret = input.selectionStart;
      rerender('knowledge');
      const replacement = document.querySelector('[data-secondary-search="knowledge-library"]');
      if (replacement) { replacement.focus(); replacement.setSelectionRange(caret, caret); }
    }
  });
  document.addEventListener('change', function (event) {
    const taskForm = event.target.closest('[data-secondary-form="task"]');
    if (taskForm && event.target.name === 'frequency') {
      taskForm.querySelector('[data-task-weekday]').hidden = event.target.value !== '每周';
      taskForm.querySelector('[data-task-date]').hidden = event.target.value !== '单次';
      taskForm.elements.date.required = event.target.value === '单次';
    }
    if (event.target.dataset.v2Twostage) {
      saved.twoStagePerms = saved.twoStagePerms || {};
      saved.twoStagePerms[event.target.dataset.v2Twostage] = event.target.value;
      persist();
      const labels = { 'public-cite': '可对外引用原文', 'reason-only': '仅限内部参考（不对外展示）', 'dept-only': '仅本部门成员可见' };
      notice('已将「' + event.target.dataset.v2Twostage + '」引用范围设为：' + (labels[event.target.value] || event.target.value));
      return;
    }
    if (taskForm && event.target.name === 'target') event.target.nextElementSibling.textContent = event.target.value === '每次新建会话' ? '每次运行使用独立会话，便于追溯结果' : '首次运行时创建，之后沿用这个会话';
    if (event.target.dataset.secondaryFilter === 'agent') {
      const text = document.querySelector('.secondary-record-empty');
      const filtered = Array.from(document.querySelectorAll('[data-secondary-filter="agent"]')).some(function (field) { return field.selectedIndex > 0; });
      if (text) text.textContent = filtered ? '没有符合筛选条件的执行记录' : '还没有执行记录。使用执行体完成一轮对话后，记录会显示在这里';
    }
  });
  document.addEventListener('submit', function (event) {
    const form = event.target;
    if (!form.dataset.secondaryForm) return;
    event.preventDefault();
    const data = new FormData(form);
    switch (form.dataset.secondaryForm) {
      case 'plugin-config':
        saved.pluginConfig[form.dataset.plugin] = Object.fromEntries(data.entries()); persist(); notice('设置已保存到本地预览'); break;
      case 'plugin-install': {
        const spec = String(data.get('spec')).trim();
        if (!spec) return;
        if (!saved.installed.includes(spec)) saved.installed.push(spec);
        persist(); closeModal(); rerender('plugins'); notice('已添加到本地预览'); break;
      }
      case 'plugin-source': {
        const url = String(data.get('url')).trim();
        if (!/^https?:\/\//i.test(url)) return;
        if (!saved.sources.includes(url)) saved.sources.push(url);
        persist(); closeModal(); rerender('plugins'); notice('索引源已保存到本地预览'); break;
      }
      case 'task-method': closeModal(); state.selectedTask = null; state.creatingTask = true; rerender('automations'); break;
      case 'task': {
        const existing = saved.tasks.find(function (item) { return item.id === state.selectedTask; });
        const task = Object.assign({}, existing || { id: 'task-' + Date.now(), status: 'active' }, Object.fromEntries(data.entries()));
        if (!task.name.trim() || !task.instruction.trim()) return;
        if (existing) saved.tasks[saved.tasks.indexOf(existing)] = task;
        else saved.tasks.push(task);
        state.creatingTask = false; state.selectedTask = task.id; state.taskFilter = task.status;
        persist(); rerender('automations'); notice('任务已保存到本地预览'); break;
      }
      case 'task-delete':
        saved.tasks = saved.tasks.filter(function (task) { return task.id !== data.get('id'); });
        state.selectedTask = null; state.creatingTask = false;
        persist(); closeModal(); rerender('automations'); notice('任务已删除'); break;
      case 'knowledge-create': {
        const name = String(data.get('name') || '').trim();
        if (!name) return;
        const duplicate = knowledgeLibraryExists(name);
        if (duplicate) { state.knowledgeCreateError = '已有同名知识库，请换一个名称'; rerender('knowledge'); notice(state.knowledgeCreateError); return; }
        const tier = String(data.get('tier') || '组织');
        const description = String(data.get('description') || '').trim();
        const indexMode = String(data.get('indexMode') || '增量索引 · 每 30 分钟');
        saveKnowledgeLibrary([name, '0', '刚刚', '正常', '', '', 'document', tier, description, indexMode, state.knowledgeWorkspace, []]);
        persist(); state.knowledgeCreateError = ''; state.knowledgeView = 'overview'; rerender('knowledge'); notice('知识库已创建'); break;
      }
      case 'knowledge-document-create': {
        const title = String(data.get('title') || '').trim();
        const source = String(data.get('source') || '').trim();
        const body = String(data.get('body') || '').trim();
        if (!title || !source || !body) return;
        const libraryName = state.knowledgeLibrary;
        const library = mutableKnowledgeLibrary(libraryName);
        const docs = knowledgeLibraryDocs(library);
        if (docs.some(function (doc) { return doc.title.toLowerCase() === title.toLowerCase(); })) { state.knowledgeDocumentError = '此知识库已有同名文档，请换一个标题'; rerender('knowledge'); notice(state.knowledgeDocumentError); return; }
        docs.push({ id: 'doc-' + Date.now(), title: title, source: source, body: body, summary: body.slice(0, 120), updated: '刚刚', coverage: '—', status: '索引中' });
        library[11] = docs; library[1] = String(Math.max(knowledgeLibraryCount(library), docs.length) + (knowledgeLibraryCount(library) >= docs.length ? 1 : 0)); library[2] = '刚刚'; library[3] = '处理中';
        saveKnowledgeLibrary(library); persist(); state.knowledgeView = 'library'; state.knowledgeLibraryTab = 'documents'; state.knowledgeLibrarySearch = ''; rerender('knowledge'); notice('文档已保存，索引正在进行');
        const indexingId = docs[docs.length - 1].id;
        window.setTimeout(function () { const updated = mutableKnowledgeLibrary(libraryName); if (!updated) return; const savedDocs = knowledgeLibraryDocs(updated); const target = savedDocs.find(function (doc) { return doc.id === indexingId; }); if (target) target.status = '已索引'; updated[11] = savedDocs; updated[3] = knowledgeLibraryHasIndexing(updated) ? '处理中' : '正常'; saveKnowledgeLibrary(updated); persist(); if (state.knowledgeView === 'library' && state.knowledgeLibrary === libraryName) rerender('knowledge'); }, 1200); break;
      }
    }
  });
  document.addEventListener('keydown', function (event) {
    const overlay = document.querySelector('.secondary-modal-overlay');
    if (overlay) {
      if (event.key === 'Escape') { event.preventDefault(); closeModal(); }
      if (event.key === 'Tab') {
        const focusable = overlay.querySelectorAll('button, input, select, textarea, summary');
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    } else if ((event.key === 'Enter' || event.key === ' ') && event.target && event.target.closest) {
      const control = event.target.closest('[data-action]');
      // Native buttons already synthesize their own click.  The knowledge
      // library cards use a non-button element so they need the same keyboard
      // activation behavior explicitly.
      if (control && control.getAttribute('role') === 'button' && control.tagName !== 'BUTTON') {
        event.preventDefault();
        handle(control.dataset.action, control);
      }
    } else if (event.key === 'Escape') {
      const knowledgePage = document.querySelector('[data-secondary-page="knowledge"]');
      if (knowledgePage && escapeKnowledgeView()) {
        event.preventDefault();
      } else if (document.querySelector('[data-secondary-page="automations"]') && (state.creatingTask || state.selectedTask)) {
        event.preventDefault();
        state.creatingTask = false; state.selectedTask = null; rerender('automations');
      }
    }
  });

  window.DSH_PAGES = Object.assign(window.DSH_PAGES || {}, {
    plugins: { title: '插件', render: plugins },
    automations: { title: '定时任务', render: automations },
    agents: { title: '数字同事', render: agents },
    knowledge: { title: '企业知识', render: knowledge }
  });
  window.DSH_SECONDARY = { handle: handle };
}());
