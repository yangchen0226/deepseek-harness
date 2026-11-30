(function () {
  'use strict';
  var D = window.DSH;
  if (!D) return;
  var E = D.esc;
  var I = D.icon;

  var CONN_KEY = 'dsh-v2-connectors-clean';
  var seed = {
    connectors: [
      { id: 'im-official', icon: 'chat-outline', name: '企业微信 / 钉钉 / 飞书工作群', enabled: true, desc: '通过企业管理员授权的工作群与日程接口，同步会议纪要并发送待办确认卡片，不读取个人私聊记录。', scope: '已授权 · 企业公开项目群与审批提醒' },
      { id: 'hardware-mic', icon: 'voice-input-outline', name: '会议室拾音器与录音工牌', enabled: true, desc: '例会与线下沟通音频自动转写归档，设备开启录音时常亮指示灯提示参会人员。', scope: '已绑定 2 台行政会议录音设备' },
      { id: 'local-gateway', icon: 'shield', name: '本机办公助手记录', enabled: true, desc: '仅记录本人在当前设备上的文档整理与格式偏好，默认仅自己可见，支持随时暂停或清空缓存。', scope: '仅本人可见 · 默认不共享至部门' },
      { id: 'biz-sync', icon: 'database-outline', name: '招聘投递邮箱与商城售后工单', enabled: true, desc: '只读同步招聘邮箱新收简历附件与商城待处理售后申请，保留原始附件与对话记录便于核查。', scope: '人事行政部 · 商城运营部' }
    ],
    rawStream: [
      { id: 'SYNC-1128-03', time: '今天 10:15', source: '会议录音设备 #REC-092', title: '人事行政周会录音转写（2,860 字）', derived: '已整理 2 项会议待办并归入《会议待办与行政事务》', targetUrl: 'application-run.html?app=admin-suite' },
      { id: 'SYNC-1128-02', time: '今天 09:52', source: '商城售后工单同步', title: '工单 #M-8821 礼盒挤压照片与客户沟通记录', derived: '已生成处理建议并转交值班主管审批', targetUrl: 'application-run.html?app=mall-suite' },
      { id: 'SYNC-1128-01', time: '今天 09:10', source: '招聘投递邮箱', title: '产品经理岗位新投递简历归档（12 份 PDF）', derived: '已完成初筛要点提取并写入《招聘评估系统》', targetUrl: 'application-run.html?app=recruitment-suite' },
      { id: 'SYNC-1127-19', time: '昨天 18:20', source: '本机办公助手记录', title: '周报汇总表格排版与简称偏好记录', derived: '已生成个人排版偏好候选记忆（仅自己可见）', targetUrl: 'memory.html' }
    ]
  };

  function getState() {
    try {
      var raw = D.read(CONN_KEY, '');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return JSON.parse(JSON.stringify(seed));
  }
  function setState(st) {
    D.save(CONN_KEY, JSON.stringify(st));
  }

  function renderConnectors() {
    var st = getState();
    var enabledCount = st.connectors.filter(function (c) { return c.enabled; }).length;
    var privateCount = st.rawStream.filter(function (r) { return r.source.indexOf('本机') >= 0; }).length;
    return (
      '<section class="page-content wb-page" data-v2-connectors>' +
        '<header class="wb-heading">' +
          '<div><h1>数据接入与授权</h1><p>管理办公沟通、会议录音设备与业务系统的同步范围，原始记录归档后再提取纪要与待办</p></div>' +
          '<div class="wb-toolbar-actions"><button type="button" class="wb-primary" data-conn-action="simulate-raw">' + I('plus', 15) + '<span>同步示例会议录音</span></button></div>' +
        '</header>' +
        '<section class="wb-stats" aria-label="数据接入概览">' +
          '<div class="wb-stat"><span class="wb-stat-label">已开启来源</span><strong class="wb-stat-value">' + enabledCount + ' / ' + st.connectors.length + '</strong><small class="wb-stat-note">工作群、会议设备与业务邮箱</small></div>' +
          '<div class="wb-stat"><span class="wb-stat-label">近期同步记录</span><strong class="wb-stat-value">' + st.rawStream.length + '</strong><small class="wb-stat-note">保留原始记录便于核对出处</small></div>' +
          '<div class="wb-stat"><span class="wb-stat-label">本机私有记录</span><strong class="wb-stat-value">' + privateCount + '</strong><small class="wb-stat-note">未主动分享不会进入部门库</small></div>' +
          '<div class="wb-stat"><span class="wb-stat-label">授权状态</span><strong class="wb-stat-value">正常</strong><small class="wb-stat-note">所有来源支持随时暂停</small></div>' +
        '</section>' +
        '<div class="ent-note">' + I('shield', 15) + '<span>仅同步经企业管理员正式开通或本人主动授权的工作来源；会议录音设备开启时亮灯提示参会人，本机个人记录可随时暂停或一键清理。</span></div>' +
        '<div class="v2-source-grid">' +
          st.connectors.map(function (c, idx) {
            return (
              '<article class="v2-source-card">' +
                '<div class="v2-source-top">' +
                  '<div class="v2-source-title">' +
                    '<span class="ent-avatar">' + I(c.icon || 'link', 16) + '</span>' +
                    '<div><strong>' + E(c.name) + '</strong><small>' + E(c.scope) + '</small></div>' +
                  '</div>' +
                  '<span class="v2-tag ' + (c.enabled ? 'v2-tag-green' : '') + '">' + (c.enabled ? '同步中' : '已暂停') + '</span>' +
                '</div>' +
                '<p>' + E(c.desc) + '</p>' +
                '<div class="v2-source-foot">' +
                  '<button type="button" class="ent-button" style="min-height:30px;padding:4px 10px" data-conn-action="toggle" data-idx="' + idx + '">' + (c.enabled ? '暂停同步' : '恢复同步') + '</button>' +
                  (c.id === 'local-gateway' ? '<button type="button" class="ent-button" style="min-height:30px;padding:4px 10px" data-conn-action="purge-personal">清理本机记录</button>' : '') +
                '</div>' +
              '</article>'
            );
          }).join('') +
        '</div>' +
        '<div class="ent-panel ent-panel-flush">' +
          '<div class="ent-panel-head">' +
            '<div><h3>最近同步记录</h3><p>先保存原始附件与转写文本，再自动提取待办事项与候选记忆</p></div>' +
            '<a class="ent-button" href="memory.html">查看提取的记忆</a>' +
          '</div>' +
          '<div class="ent-table-wrap" style="margin-top:16px">' +
            '<table class="ent-table">' +
              '<thead><tr><th>记录编号 / 时间</th><th>接入来源</th><th>内容摘要</th><th>自动整理结果</th><th>操作</th></tr></thead>' +
              '<tbody>' +
                st.rawStream.map(function (r) {
                  return '<tr><td><b>' + E(r.id) + '</b><small>' + E(r.time) + '</small></td><td>' + E(r.source) + '</td><td style="white-space:normal">' + E(r.title) + '</td><td style="white-space:normal">' + E(r.derived) + '</td><td><a class="ent-link" href="' + E(r.targetUrl) + '">查看详情 →</a></td></tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>' +
      '</section>'
    );
  }

  document.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-conn-action]');
    if (!btn) return;
    var act = btn.dataset.connAction;
    var st = getState();
    if (act === 'toggle') {
      var item = st.connectors[Number(btn.dataset.idx)];
      if (item) {
        item.enabled = !item.enabled;
        setState(st);
        var main = document.getElementById('main-content');
        if (main) main.innerHTML = renderConnectors();
        D.toast(item.name + (item.enabled ? ' 已恢复同步' : ' 已暂停同步'));
      }
    } else if (act === 'purge-personal') {
      st.rawStream = st.rawStream.filter(function (r) { return r.source.indexOf('本机') < 0; });
      setState(st);
      var main2 = document.getElementById('main-content');
      if (main2) main2.innerHTML = renderConnectors();
      D.toast('已清理本机办公助手记录');
    } else if (act === 'simulate-raw') {
      st.rawStream.unshift({
        id: 'SYNC-1128-0' + (st.rawStream.length + 1),
        time: '刚刚',
        source: '会议录音设备 #REC-095',
        title: '包材供应商比价与采购进度沟通录音转写（1,420 字）',
        derived: '已归档录音转写，并整理 2 项跟进事项至《会议待办与行政事务》',
        targetUrl: 'application-run.html?app=admin-suite'
      });
      setState(st);
      var main3 = document.getElementById('main-content');
      if (main3) main3.innerHTML = renderConnectors();
      D.toast('已同步新会议录音并生成待办草稿');
    }
  });

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES.connectors = { title: '数据接入', render: renderConnectors };
}());
