/** Dashboard product copy. */
export const zh = {
  deliverables: '最近交付物', noDeliverables: '最近执行记录中没有已记录的交付物',
  waiting: '等待你处理', noWaiting: '当前没有待处理的批准或问题', approvalCount: '{count} 项批准', questionCount: '{count} 个问题',
  title: '首页', description: '查看进行中的工作、待审报告和知识治理提醒', refresh: '刷新', loading: '正在读取工作概览', unavailable: '无法读取工作概览，请刷新重试',
  running: '进行中的会话', noRunning: '当前没有运行中的会话', openSession: '打开会话', recent: '最近执行', noRecent: '完成一轮对话后会在这里显示记录',
  reviews: '待审进化报告', noReviews: '当前没有待审报告', openAgents: '打开执行体中心', knowledge: '知识治理', openKnowledge: '打开知识中心',
  maintainerless: '有集合缺少维护者', expired: '已到期共享', healthy: '无治理提醒', personal: '个人', organization: '组织', enterprise: '企业', proposals: '项提案',
  unverified: '待用户确认', confirmed: '用户已确认', failed: '失败', interrupted: '已中断', retried: '已重试', abandoned: '已放弃', unknownAgent: '未记录执行体',
}
/** Dictionary keys used by the dashboard. */
export type HomeKey = keyof typeof zh
/** English dashboard copy. */
export const en: Record<HomeKey, string> = {
  deliverables: 'Recent deliverables', noDeliverables: 'No recorded deliverables in recent executions',
  waiting: 'Waiting for you', noWaiting: 'No approvals or questions are waiting', approvalCount: '{count} approvals', questionCount: '{count} questions',
  title: 'Home', description: 'Review active work, pending reports and knowledge governance', refresh: 'Refresh', loading: 'Loading work overview', unavailable: 'Could not load the overview; refresh to retry',
  running: 'Active sessions', noRunning: 'No sessions are running', openSession: 'Open session', recent: 'Recent executions', noRecent: 'Complete a conversation turn to see its record here',
  reviews: 'Reports awaiting review', noReviews: 'No reports await review', openAgents: 'Open agent center', knowledge: 'Knowledge governance', openKnowledge: 'Open knowledge center',
  maintainerless: 'A collection has no maintainer', expired: 'Expired shares', healthy: 'No governance alerts', personal: 'Personal', organization: 'Organization', enterprise: 'Enterprise', proposals: 'proposals',
  unverified: 'Awaiting user confirmation', confirmed: 'User confirmed', failed: 'Failed', interrupted: 'Interrupted', retried: 'Retried', abandoned: 'Abandoned', unknownAgent: 'Agent not recorded',
}
