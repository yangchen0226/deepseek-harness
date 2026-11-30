(function () {
  'use strict';
  var templates = {
    'recruitment-suite': {
      type: 'recruitment-suite', uiTemplate: 'recruitment-suite', icon: 'users-outline', tone: 'purple',
      modules: ['招聘总览', '候选人', '招聘岗位', '评分规则'],
      businessObjects: ['候选人', '简历文件', '招聘岗位', '评分记录', '人工评估'],
      workflow: '上传简历 → 关联岗位 → 批量评分 → 人工复核 → 推进招聘阶段'
    },
    'crm-suite': {
      type: 'crm-suite', uiTemplate: 'crm-suite', icon: 'database-outline', tone: 'blue',
      modules: ['销售总览', '客户管理', '商机管道', '跟进任务'],
      businessObjects: ['客户', '联系人', '商机', '跟进记录', '销售任务'],
      workflow: '建立客户档案 → 创建商机 → 持续跟进 → 推进销售阶段 → 查看销售预测'
    },
    'testing-platform': {
      type: 'testing-platform', uiTemplate: 'testing-platform', icon: 'checklist-outline', tone: 'green',
      modules: ['质量总览', '测试用例', '测试计划', '执行记录', '缺陷管理'],
      businessObjects: ['测试用例', '测试计划', '环境', '执行报告', '缺陷'],
      workflow: '维护用例 → 编排计划 → 选择环境执行 → 检查报告 → 跟踪失败缺陷'
    }
  };
  var records = [
    { id: 'recruitment-suite', template: 'recruitment-suite', catalog: 'official', name: '招聘评估系统', description: '从简历批量上传、岗位匹配到评分复核，统一管理候选人与招聘进度。', creator: '赵晴', department: '人力资源部', version: 'v2.1.0', scope: '人力资源团队', status: 'published', updated: '今天', updatedAt: '2026-11-25T09:00:00.000Z' },
    { id: 'crm-suite', template: 'crm-suite', catalog: 'official', name: '客户关系管理 CRM', description: '管理客户、联系人、商机与跟进任务，通过销售管道与预测掌握业务进展。', creator: '王磊', department: '销售部', version: 'v3.2.0', scope: '销售团队', status: 'published', updated: '今天', updatedAt: '2026-11-25T08:30:00.000Z' },
    { id: 'testing-platform', template: 'testing-platform', catalog: 'official', name: '自动测试平台', description: '编排 API 与 UI 测试用例、计划和执行任务，关联测试报告与缺陷处理。', creator: '周启', department: '研发效能部', version: 'v1.8.0', scope: '质量保障团队', status: 'published', updated: '昨天', updatedAt: '2026-11-24T09:00:00.000Z' },
    { id: 'recruitment-campus', template: 'recruitment-suite', catalog: 'enterprise', name: '校园招聘评估系统', description: '面向校招岗位维护简历池、统一评估标准，协同完成候选人筛选与面试安排。', creator: '陈敏', department: '人力资源部', version: 'v1.2.0', scope: '校招项目组', status: 'published', updated: '今天', updatedAt: '2026-11-25T08:00:00.000Z' },
    { id: 'crm-east', template: 'crm-suite', catalog: 'enterprise', name: '华东销售 CRM', description: '围绕华东区域客户与项目管理联系人、商机和销售待办，跟踪签约预测。', creator: '刘洋', department: '华东销售部', version: 'v2.4.1', scope: '华东销售团队', status: 'published', updated: '昨天', updatedAt: '2026-11-24T08:00:00.000Z' },
    { id: 'testing-release', template: 'testing-platform', catalog: 'enterprise', name: '发布回归测试平台', description: '围绕版本发布编排回归计划，集中检查用例结果、失败日志与待修复缺陷。', creator: '林嘉', department: '质量保障部', version: 'v1.3.0', scope: '版本发布项目组', status: 'published', updated: '3天前', updatedAt: '2026-11-22T09:00:00.000Z' },
    { id: 'draft-recruitment-ops', template: 'recruitment-suite', catalog: 'draft', name: '招聘评估系统·运营岗', description: '为市场运营招聘定制岗位要求、评分权重、候选人池与人工复核流程。', creator: '张帆', department: '市场部', version: 'v0.1.0', scope: '人力资源团队', status: 'draft', updated: '今天', updatedAt: '2026-11-25T07:00:00.000Z' },
    { id: 'draft-testing-mobile', template: 'testing-platform', catalog: 'draft', name: '移动端自动测试平台', description: '搭建移动端用例库、回归计划与缺陷追踪流程，统一管理多环境测试结果。', creator: '张帆', department: '研发效能部', version: 'v0.1.0', scope: '质量保障团队', status: 'draft', updated: '昨天', updatedAt: '2026-11-24T07:00:00.000Z' }
  ];
  window.DSH_ENTERPRISE_CATALOG = records.map(function (record) {
    return Object.assign({}, templates[record.template], record);
  });
}());
