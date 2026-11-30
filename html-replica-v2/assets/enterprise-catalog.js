(function () {
  'use strict';
  var templates = {
    'recruitment-suite': {
      type: 'recruitment-suite', uiTemplate: 'recruitment-suite', icon: 'users-outline', tone: 'purple',
      modules: ['招聘概览', '候选人档案', '在招岗位', '初筛标准'],
      businessObjects: ['候选人', '简历原件', '招聘岗位', '初筛评估', '复核记录'],
      workflow: '归档投递简历 → 提取履历要点并完成初筛评分 → 用人部门复核 → 确认后发送面试邀约',
      workerName: '招聘助理', workerId: 'recruiter', sopName: '简历初筛核对规范',
      ruleHint: '初筛评分自动归档，面试通知与拒信经负责人确认后发送'
    },
    'admin-suite': {
      type: 'admin-suite', uiTemplate: 'admin-suite', icon: 'checklist-outline', tone: 'blue',
      modules: ['会议待办跟进', '办公物资领用', '会议录音归档'],
      businessObjects: ['会议纪要', '待办事项', '物资领用单', '会议录音片段'],
      workflow: '同步会议录音与纪要 → 整理决议与待办清单 → 补充未指定负责人 → 到期前提醒跟进',
      workerName: '会议秘书', workerId: 'secretary', sopName: '例会纪要与待办整理规范',
      ruleHint: '会议决议与待办自动入表，责任人未明确时提醒人工补充'
    },
    'mall-suite': {
      type: 'mall-suite', uiTemplate: 'mall-suite', icon: 'browse-outline', tone: 'green',
      modules: ['售后工单审批', '客服回复预览', '商品说明引用'],
      businessObjects: ['商品服务说明', '售后补偿标准', '客户工单', '补偿审批单'],
      workflow: '接收客户咨询或售后单 → 引用商品公开说明拟定答复 → 内部补偿标准仅供核算 → 现金退赔经主管审批发出',
      workerName: '商城客服助手', workerId: 'mall', sopName: '商品咨询与售后答复规范',
      ruleHint: '公开说明附出处直接回复，内部补偿上限不对外展示，退赔由主管审批'
    },
    'crm-suite': {
      type: 'crm-suite', uiTemplate: 'crm-suite', icon: 'database-outline', tone: 'slate',
      modules: ['销售概览', '客户档案', '商机跟进', '拜访记录'],
      businessObjects: ['客户', '联系人', '商机', '跟进记录'],
      workflow: '登记客户档案 → 记录沟通进展 → 跟踪阶段推进与续约提醒',
      workerName: '', workerId: '', sopName: '客户跟进标准模板',
      ruleHint: '通用销售管理模板，可按团队跟进流程配置启用'
    },
    'testing-platform': {
      type: 'testing-platform', uiTemplate: 'testing-platform', icon: 'checklist-outline', tone: 'slate',
      modules: ['质量概览', '测试用例', '测试计划', '执行记录', '缺陷跟踪'],
      businessObjects: ['测试用例', '测试计划', '测试环境', '执行报告', '缺陷单'],
      workflow: '维护用例库 → 执行回归测试计划 → 汇总缺陷与修复进展',
      workerName: '', workerId: '', sopName: '回归测试检查模板',
      ruleHint: '面向产研与质量保障团队的测试跟踪模板'
    }
  };
  var records = [
    { id: 'recruitment-suite', template: 'recruitment-suite', catalog: 'official', name: '招聘评估系统', description: '集中管理各岗位投递简历、初筛评估依据与面试安排，支持招聘负责人随时调整评分与流转状态。', creator: '赵晴', department: '人事行政部', version: 'v2.1.0', scope: '人事与用人部门', status: 'published', updated: '今天', updatedAt: '2026-11-28T09:00:00.000Z' },
    { id: 'admin-suite', template: 'admin-suite', catalog: 'official', name: '会议待办与行政事务', description: '汇总部门例会决议、待办责任人与日常办公物资领用进度，责任人未明确时自动提醒人工补充。', creator: '周宁', department: '人事行政部', version: 'v1.5.0', scope: '全公司各部门', status: 'published', updated: '今天', updatedAt: '2026-11-28T08:45:00.000Z' },
    { id: 'mall-suite', template: 'mall-suite', catalog: 'official', name: '商品咨询与售后工单', description: '统一处理买家商品咨询与包装破损、退换货等售后申请，自动区分对外公开说明与内部补偿核算标准。', creator: '林晓', department: '商城运营部', version: 'v1.4.0', scope: '商城客服与运营组', status: 'published', updated: '今天', updatedAt: '2026-11-28T08:20:00.000Z' },
    { id: 'recruitment-campus', template: 'recruitment-suite', catalog: 'enterprise', name: '秋季校招简历评估表', description: '面向校招批量简历投递场景，汇总院校专业、实习经历与复试安排，调整筛选标准不影响已归档记录。', creator: '陈可', department: '人事行政部', version: 'v1.2.0', scope: '校招项目组', status: 'published', updated: '今天', updatedAt: '2026-11-27T16:00:00.000Z' },
    { id: 'admin-hq', template: 'admin-suite', catalog: 'enterprise', name: '部门周会决议与物资领用表', description: '跟踪每周例会待办完成率与新员工办公设备、门禁工牌领用记录。', creator: '周宁', department: '人事行政部', version: 'v1.1.0', scope: '职能与业务部门', status: 'published', updated: '昨天', updatedAt: '2026-11-27T11:00:00.000Z' },
    { id: 'mall-flagship', template: 'mall-suite', catalog: 'enterprise', name: '自营商城客服工单中心', description: '承接自营店铺售前参数答复与售后补偿审批，涉及现金折价与退赔的工单由值班主管确认后发出。', creator: '苏敏', department: '商城运营部', version: 'v1.0.2', scope: '商城客服团队', status: 'published', updated: '昨天', updatedAt: '2026-11-27T09:30:00.000Z' },
    { id: 'draft-onboarding-ledger', template: 'admin-suite', catalog: 'draft', name: '新员工入职准备清单（草稿）', description: '为新入职同事自动生成办公设备核对单与首周导师带教计划表。', creator: '张帆', department: '人事行政部', version: 'v0.2.0', scope: '人事行政部', status: 'draft', updated: '今天', updatedAt: '2026-11-28T07:30:00.000Z' },
    { id: 'crm-suite', template: 'crm-suite', catalog: 'reserved', name: '客户关系管理（CRM）', description: '管理客户档案、联系人、商机阶段与日常拜访记录，可结合销售团队实际跟进流程启用。', creator: '王磊', department: '销售部', version: 'v3.2.0', scope: '销售与商务团队', status: 'published', updated: '模板', updatedAt: '2026-11-20T08:30:00.000Z' },
    { id: 'testing-platform', template: 'testing-platform', catalog: 'reserved', name: '研发测试管理', description: '管理测试用例、回归测试计划与缺陷修复进展，供产研与质量保障团队内部使用。', creator: '周启', department: '研发效能部', version: 'v1.8.0', scope: '产研与测试团队', status: 'published', updated: '模板', updatedAt: '2026-11-20T08:00:00.000Z' }
  ];
  window.DSH_ENTERPRISE_CATALOG = records.map(function (record) {
    return Object.assign({}, templates[record.template], record);
  });
}());
