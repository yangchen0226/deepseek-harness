/* ==========================================================================
 * 数据源与合规中心（触点层 + 原始记录归档 + 隐私撤回控制）(v3-connectors.js)
 * 严格落地《组织智能全景方案 v2》第 5 节（触点层/统一原始沉淀层）与第 11 节（风险与合规）：
 * - 放弃未经授权的第三方插件扒取 IM 聊天记录路线
 * - 企微/钉钉/飞书仅走官方开放接口（企业开通并告知员工）
 * - 本地网关仅采集本人设备、本人授权的 AI 请求，提供可见开关与一键清空
 * - 硬件外设（录音卡/拾音工牌）明确提示被录音方，先入 原始记录收件箱再提取待确认记忆
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH;
  if (!D) return;
  var E = D.esc;
  var I = D.icon;

  var CONN_KEY = 'org.connectors-state.v3';

  function defaultState() {
    return {
      wecomOfficial: true,
      dingtalkOfficial: true,
      hardwareBadge: true,
      localGateway: true,
      gatewayCount: 18,
      rawInbox: [
        {
          id: 'raw-101',
          source: '物理硬件 · 拾音工牌 #B-104',
          title: '人事行政部周度例会原始录音与转写流（42分18秒）',
          time: '今天 10:45',
          compliance: '参会 6 人已获录音亮灯告知 · 仅参会授权人可回溯',
          status: '已提取 1 条待确认记忆 & 6 项会议行动',
          extracted: true,
          targetHref: 'application-run.html?app=admin-meeting-suite'
        },
        {
          id: 'raw-102',
          source: '企业系统 · 钉钉官方开放接口',
          title: '招聘收件箱增量同步：高级产品经理候选人简历批次（36份）',
          time: '今天 10:00',
          compliance: '企业官方接口授权 · 仅 HR 与用人主管可见',
          status: '已由「招聘初筛能力包」完成五维评分',
          extracted: true,
          targetHref: 'application-run.html?app=recruitment-suite'
        },
        {
          id: 'raw-103',
          source: '企业系统 · 企微官方会话存档接口',
          title: '商城售后客服对话流：订单 #M20261128 外包装挤压咨询',
          time: '今天 09:35',
          compliance: '官方会话存档接口 · 已触发两段式权限脱敏保护',
          status: '待提取高频售后知识缺口',
          extracted: false,
          targetHref: 'application-run.html?app=mall-service-suite'
        },
        {
          id: 'raw-104',
          source: '本人设备 · 本地 AI 网关',
          title: '张帆本地 AI 工具请求流：周五跨部门项目复盘提纲整理',
          time: '昨天 17:40',
          compliance: '仅本人私有 · 未经本人脱敏授权绝不上升至部门库',
          status: '可提取为个人工作习惯记忆',
          extracted: false,
          targetHref: 'memory.html'
        }
      ]
    };
  }

  function loadState() {
    try {
      var parsed = JSON.parse(D.read(CONN_KEY, 'null'));
      if (parsed && Array.isArray(parsed.rawInbox)) return parsed;
    } catch (e) { /* ignore */ }
    return defaultState();
  }

  function saveState(st) {
    D.save(CONN_KEY, JSON.stringify(st));
  }

  function getActiveUserRole() {
    try {
      var prof = JSON.parse(D.read('dsh-replica.apple-onboarding.v1', 'null') || 'null');
      return prof && prof.roleId ? prof.roleId : '';
    } catch (e) { return ''; }
  }

  function filterInboxForRole(items) {
    var r = getActiveUserRole();
    return (items || []).filter(function (it) {
      if (!r) return true;
      if (r === 'hr') return it.id !== 'raw-103';
      if (r === 'admin') return it.id !== 'raw-102' && it.id !== 'raw-103';
      if (r === 'mall') return it.id !== 'raw-101' && it.id !== 'raw-102';
      return it.id !== 'raw-103';
    });
  }

  function renderShellTop(visibleCount) {
    var ORG = window.DSH_ORG_V2;
    var actions =
      '<button type="button" class="km-btn km-btn-ghost" data-conn-action="simulate-badge">' +
        I('microphone-outline', 15) + '<span>导入一段新会议录音</span>' +
      '</button>' +
      '<a class="km-btn km-btn-primary" href="memory.html?filter=review">' +
        '<span>前往长期记忆确认</span>' + I('arrow-right', 14) +
      '</a>';
    if (ORG && typeof ORG.renderKmShellTop === 'function') {
      return ORG.renderKmShellTop({
        activeTab: 'connectors',
        subtitle: '统一接入企业消息、会议录音与办公记录，提炼可复用的工作记忆与习惯',
        counts: { rawCount: visibleCount },
        actionsHtml: actions
      });
    }
    return '';
  }

  function pushExtractedMemoryToStore(rawItem) {
    var memKey = 'dsh-replica.global-memory.v2';
    var memStore;
    try {
      memStore = JSON.parse(D.read(memKey, '{}') || '{}');
    } catch (e) {
      memStore = {};
    }
    if (!Array.isArray(memStore.added)) memStore.added = [];
    if (!Array.isArray(memStore.logs)) memStore.logs = [];
    var memId = 'gm-l0-' + rawItem.id;
    var exists = memStore.added.some(function (m) { return m && m.id === memId; });
    var ruleMap = {
      'raw-101': {
        title: '周会纪要涉及入职与采购事项须绑定唯一负责人与截止期',
        content: '从拾音工牌 原始录音提炼：凡跨部门周会行动项未明确唯一负责人的，一律标为待指派并在会后 2 小时内推送企微卡片补齐',
        kind: '工作习惯',
        doc: 'minutes',
        project: '人事行政周会'
      },
      'raw-102': {
        title: '产品经理初筛简历必须附上候选人 B 端项目闭环原文段落',
        content: '从企业微信人事群沉淀提炼：推荐进入初试的候选人需逐条附上简历中的项目闭环原文，缺失经历统一标待核实',
        kind: '项目约定',
        doc: 'jd',
        project: '产品经理招聘'
      },
      'raw-103': {
        title: '商城轻微外箱挤压优先发 20 元关怀券，严禁外露内部成本与最高赔付比例',
        content: '从钉钉商城客服工单流提炼：命中一级外箱挤压时按内部底线推理补偿关怀券，对外话术严禁出现出厂成本价与 15% 上限字眼',
        kind: '项目约定',
        doc: 'faq',
        project: '商城售后客服'
      },
      'raw-104': {
        title: '与数字同事协作草拟的方案统一先列结论，再列依据与待拍板项',
        content: '从本人本地 AI 网关协作记录提炼：所有草拟纪要与答复均采用“结论先行 + 原文依据 + 待确认事项”三段式结构',
        kind: '沟通偏好',
        doc: '',
        project: '跨工作区'
      }
    };
    var tpl = ruleMap[rawItem.id] || {
      title: '从「' + rawItem.title.slice(0, 24) + '」提炼的协作约定',
      content: '源自 ' + rawItem.source + ' 的 原始记录归档提取：保留关键决议、行动负责人与制度条款关联引用',
      kind: '工作经验',
      doc: 'minutes',
      project: '跨部门协同'
    };
    if (!exists) {
      memStore.added.unshift({
        id: memId,
        scope: 'personal',
        kind: tpl.kind,
        status: 'pending',
        title: tpl.title,
        content: tpl.content,
        quote: '原始记录《' + rawItem.title + '》（' + rawItem.compliance + '）：' + tpl.content,
        source: '原始记录归档 · ' + rawItem.source,
        doc: tpl.doc,
        sourceTime: rawItem.time || '刚刚',
        dateLabel: '刚刚',
        hits: 1,
        project: tpl.project,
        scopeNote: '从 原始记录归档提取 · 待本人核对确认后启用',
        allowedAgents: ['Super Bear', '会议秘书', '商城售后助手'],
        lastUsed: { time: '刚刚提取', summary: '由原始记录收件箱提取，等待核对启用' }
      });
      memStore.logs.unshift({
        id: 'log-l0-' + Date.now(),
        type: '新增',
        memoryId: memId,
        title: tpl.title,
        time: '刚刚',
        detail: '从 原始记录归档「' + rawItem.title + '」提取为待确认记忆（保留原件与资料库关联索引）'
      });
      D.save(memKey, JSON.stringify(memStore));
    }
    return memId;
  }

  function laptopIcon(size) {
    var s = Number(size) || 16;
    return '<svg class="icon" aria-hidden="true" width="' + s + '" height="' + s + '" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><rect x="3.2" y="4.2" width="13.6" height="9.2" rx="1.6"/><path d="M1.8 15.6h16.4"/></svg>';
  }

  function formatShortSource(src) {
    var s = String(src || '');
    if (s.indexOf('拾音工牌') >= 0) return { iconHtml: I('microphone-outline', 13), label: '拾音工牌 #B-104' };
    if (s.indexOf('钉钉') >= 0) return { iconHtml: I('link-outline', 13), label: '钉钉开放接口' };
    if (s.indexOf('企微') >= 0) return { iconHtml: I('new-chat-outline', 13), label: '企微会话存档接口' };
    if (s.indexOf('本地') >= 0) return { iconHtml: laptopIcon(13), label: '本机办公助手' };
    return { iconHtml: I('layers-outline', 13), label: s };
  }

  function formatInboxBadge(item) {
    if (item.id === 'raw-102') {
      return { cls: 'is-scored', text: '已完成初筛评分' };
    }
    if (item.extracted) {
      return { cls: 'is-done', text: '已提炼 1 条待确认记忆' };
    }
    if (item.id === 'raw-104') {
      return { cls: 'is-ready', text: '可提炼习惯' };
    }
    return { cls: 'is-ready', text: item.status || '可提炼习惯' };
  }

  function formatAssocLabel(item) {
    if (item.id === 'raw-101' || String(item.targetHref || '').indexOf('admin-meeting') >= 0) return '查看关联纪要';
    if (item.id === 'raw-102' || String(item.targetHref || '').indexOf('recruitment') >= 0) return '查看初筛结果';
    if (item.id === 'raw-103' || String(item.targetHref || '').indexOf('mall-service') >= 0) return '查看售后工作台';
    return '';
  }

  function renderPage() {
    var st = loadState();
    var visibleInbox = filterInboxForRole(st.rawInbox);

    return (
      '<section class="page-content km-bento-page" data-connectors-root>' +
        renderShellTop(visibleInbox.length) +
        '<div class="km-conn-workbench">' +
          '<aside class="km-conn-sources-panel" aria-label="接入渠道与隐私边界">' +
            '<div class="km-panel-head-row">' +
              '<h2>接入渠道与隐私边界</h2>' +
              '<span class="km-privacy-pill">' + I('shield-outline', 13) + '<span>私聊 0 采集 · 随时可撤回</span></span>' +
            '</div>' +
            '<div class="km-channel-list">' +
              '<article class="km-channel-card">' +
                '<div class="km-channel-left">' +
                  '<span class="km-channel-icon">' + I('new-chat-outline', 18) + '</span>' +
                  '<div class="km-channel-copy">' +
                    '<h3>企业微信 / 钉钉 / 飞书</h3>' +
                    '<p>仅同步已授权业务收件箱与会议日历</p>' +
                  '</div>' +
                '</div>' +
                '<div class="km-channel-right">' +
                  '<button type="button" class="km-btn ' + (st.wecomOfficial ? 'km-btn-primary-sm' : 'km-btn-ghost-sm') + '" data-conn-action="toggle-wecom">' +
                    (st.wecomOfficial ? '已开启同步' : '已暂停') +
                  '</button>' +
                '</div>' +
              '</article>' +

              '<article class="km-channel-card">' +
                '<div class="km-channel-left">' +
                  '<span class="km-channel-icon">' + I('microphone-outline', 18) + '</span>' +
                  '<div class="km-channel-copy">' +
                    '<h3>会议拾音工牌 #B-104</h3>' +
                    '<p>录音亮灯告知在场同事 · 自动转写纪要</p>' +
                  '</div>' +
                '</div>' +
                '<div class="km-channel-right is-stacked">' +
                  '<button type="button" class="km-online-pill' + (st.hardwareBadge ? '' : ' is-off') + '" data-conn-action="toggle-hardware">' +
                    (st.hardwareBadge ? '工牌在线' : '已断开') +
                  '</button>' +
                  '<button type="button" class="km-btn km-btn-ghost-sm" data-conn-action="simulate-badge">＋ 导入录音</button>' +
                '</div>' +
              '</article>' +

              '<article class="km-channel-card">' +
                '<div class="km-channel-left">' +
                  '<span class="km-channel-icon">' + laptopIcon(18) + '</span>' +
                  '<div class="km-channel-copy">' +
                    '<h3>本机办公助手记录</h3>' +
                    '<p>仅本人可见 · 当前暂存 ' + E(st.gatewayCount) + ' 条记录</p>' +
                  '</div>' +
                '</div>' +
                '<div class="km-channel-right">' +
                  '<button type="button" class="km-text-danger-btn" data-conn-action="purge-gateway">清空记录</button>' +
                  '<button type="button" class="km-btn ' + (st.localGateway ? 'km-btn-primary-sm' : 'km-btn-ghost-sm') + '" data-conn-action="toggle-gateway">' +
                    (st.localGateway ? '已开启' : '已暂停') +
                  '</button>' +
                '</div>' +
              '</article>' +

              '<article class="km-channel-card">' +
                '<div class="km-channel-left">' +
                  '<span class="km-channel-icon">' + I('layers-outline', 18) + '</span>' +
                  '<div class="km-channel-copy">' +
                    '<h3>规章制度与业务资料上传</h3>' +
                    '<p>支持 PDF/Word/Excel 分级导入资料库</p>' +
                  '</div>' +
                '</div>' +
                '<div class="km-channel-right">' +
                  '<a class="km-btn km-btn-outline-sm" href="knowledge.html"><span>去资料库</span>' + I('arrow-right', 13) + '</a>' +
                '</div>' +
              '</article>' +
            '</div>' +
            '<div class="km-sync-summary"><strong>' + I('shield-outline', 15) + ' 同步健康度</strong><p>' + [st.wecomOfficial, st.hardwareBadge, st.localGateway].filter(Boolean).length + ' / 3 个记录渠道在线 · 无积压记录</p><small>最近接入：' + E(visibleInbox.length ? visibleInbox[0].time : '暂无记录') + ' · 仅处理已授权范围</small></div>' +
          '</aside>' +

          '<section class="km-conn-inbox-panel" aria-label="原始记录收件箱">' +
            '<div class="km-panel-head-row">' +
              '<div>' +
                '<h2>原始记录收件箱</h2>' +
                '<p>提炼出的工作习惯会先进入「待核对」，经你确认后才会启用</p>' +
              '</div>' +
              '<span class="km-inbox-count">最近接入的原始记录 · 共 <strong>' + visibleInbox.length + '</strong> 条</span>' +
            '</div>' +

            (visibleInbox.length
              ? '<div class="km-inbox-list">' + visibleInbox.map(function (item) {
                  var srcMeta = formatShortSource(item.source);
                  var badge = formatInboxBadge(item);
                  var assocLabel = formatAssocLabel(item);
                  var isPersonal = String(item.compliance || '').indexOf('本人') >= 0;
                  var memId = item.id === 'raw-101' && !String(item.status || '').includes('gm-l0-') ? 'gm-4' : ('gm-l0-' + item.id);
                  var cleanTitle = String(item.title || '')
                    .replace(/^招聘收件箱增量同步：/, '')
                    .replace(/^张帆本地 AI 工具请求流：/, '');
                  if (item.id === 'raw-104' && cleanTitle.indexOf('记录') < 0) cleanTitle += '记录';
                  var cleanCompliance = String(item.compliance || '')
                    .replace(' · 仅参会授权人可回溯', '')
                    .replace('未经本人脱敏授权绝不上升至部门库', '未经授权不共享');

                  return (
                    '<article class="km-inbox-card" data-raw-id="' + E(item.id) + '">' +
                      '<div class="km-inbox-main">' +
                        '<div class="km-inbox-tags">' +
                          '<span class="km-source-chip">' + srcMeta.iconHtml + '<span>' + E(srcMeta.label) + ' · ' + E(item.time) + '</span></span>' +
                          '<span class="km-extract-pill ' + badge.cls + '">' + E(badge.text) + '</span>' +
                        '</div>' +
                        '<h3 class="km-inbox-title">' + E(cleanTitle) + '</h3>' +
                        '<div class="km-inbox-compliance">' +
                          I(isPersonal ? 'user-outline' : 'users-outline', 13) +
                          '<span>' + E(cleanCompliance) + '</span>' +
                        '</div>' +
                      '</div>' +
                      '<div class="km-inbox-actions">' +
                        (!item.extracted
                          ? '<button type="button" class="km-btn km-btn-primary-sm" data-conn-action="extract-memory" data-id="' + E(item.id) + '">提炼为工作习惯</button>'
                          : (item.id !== 'raw-102'
                              ? '<a class="km-btn km-btn-primary-sm" href="memory.html?filter=review&id=' + encodeURIComponent(memId) + '"><span>前往确认</span>' + I('arrow-right', 12) + '</a>'
                              : '')) +
                        (assocLabel ? '<a class="km-btn km-btn-ghost-sm" href="' + E(item.targetHref) + '">' + E(assocLabel) + '</a>' : '') +
                        '<button type="button" class="km-btn km-btn-ghost-sm is-danger-hover" data-conn-action="revoke-raw" data-id="' + E(item.id) + '">撤回</button>' +
                      '</div>' +
                    '</article>'
                  );
                }).join('') + '</div>'
              : '<p style="color:var(--km-sub-ink);padding:24px 0;margin:0">暂无原始记录。点击右上角「导入一段新会议录音」可体验记录整理与提炼流程。</p>') +
          '</section>' +
        '</div>' +
      '</section>'
    );
  }

  function rerender() {
    var root = document.querySelector('[data-connectors-root]');
    if (root) root.outerHTML = renderPage();
  }

  function bind() {
    if (document.body.dataset.connBound) return;
    document.body.dataset.connBound = '1';

    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-conn-action]');
      if (!btn) return;
      ev.preventDefault();
      var act = btn.dataset.connAction;
      var st = loadState();
      var ORG = window.DSH_ORG_V2;

      if (act === 'toggle-wecom') {
        st.wecomOfficial = !st.wecomOfficial;
        saveState(st);
        rerender();
        D.toast(st.wecomOfficial ? '已启用企微/钉钉官方开放接口同步' : '已暂停官方开放接口同步');
      } else if (act === 'toggle-hardware') {
        st.hardwareBadge = !st.hardwareBadge;
        saveState(st);
        rerender();
        D.toast(st.hardwareBadge ? '拾音工牌 #B-104 已连接' : '已断开拾音工牌连接');
      } else if (act === 'toggle-gateway') {
        st.localGateway = !st.localGateway;
        saveState(st);
        rerender();
        D.toast(st.localGateway ? '本人本地 AI 网关授权已开启' : '已暂停本地 AI 网关采集');
      } else if (act === 'purge-gateway') {
        st.gatewayCount = 0;
        st.rawInbox = st.rawInbox.filter(function (x) { return x.source.indexOf('本地 AI 网关') < 0; });
        saveState(st);
        rerender();
        D.toast('已彻底清空本人本地 AI 网关原始缓存记录');
      } else if (act === 'simulate-badge') {
        var newItem = {
          id: 'raw-' + Date.now(),
          source: '物理硬件 · 拾音工牌 #B-104',
          title: '商城与行政跨部门协同短会录音转写（18分40秒）',
          time: '刚刚',
          compliance: '参会 4 人已获录音亮灯告知 · 原件已写入 原始记录归档',
          status: '待提取会议结论与行动项',
          extracted: false,
          targetHref: 'application-run.html?app=admin-meeting-suite'
        };
        st.rawInbox.unshift(newItem);
        saveState(st);
        if (ORG) ORG.addSediment('原始记录归档', '拾音工牌 #B-104 上传《商城与行政跨部门协同短会》原声流', '触点层入库');
        rerender();
        D.toast('已从拾音工牌将会议原声写入 原始记录归档');
      } else if (act === 'extract-memory') {
        var target = st.rawInbox.filter(function (x) { return x.id === btn.dataset.id; })[0];
        if (target) {
          target.extracted = true;
          var newMemId = pushExtractedMemoryToStore(target);
          target.status = '已提取至「长期记忆 · 待核对」队列（编号 ' + newMemId + ' · 含原件与资料库关联索引）';
          saveState(st);
          if (ORG) ORG.addSediment('记忆提取（原始记录→记忆条目）', '从「' + target.title + '」提取待确认记忆摘要并保留原件关联引用', '待本人确认');
          rerender();
          D.toast('已写入长期记忆「待核对」队列，点击右侧按钮可直接前往核对启用');
        }
      } else if (act === 'revoke-raw') {
        var delId = btn.dataset.id;
        st.rawInbox = st.rawInbox.filter(function (x) { return x.id !== delId; });
        saveState(st);
        rerender();
        D.toast('已撤回授权并从 原始记录归档彻底销毁该原件');
      }
    });
  }

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES.connectors = {
    title: '数据源与合规',
    render: renderPage
  };
  window.DSH_CONNECTORS = { bind: bind };
}());
