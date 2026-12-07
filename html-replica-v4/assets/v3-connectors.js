/* ==========================================================================
 * 资料与记忆 · 消息与录音接入（纯渠道接入与隐私授权中心）(v3-connectors.js)
 * 职责边界：仅承担渠道授权连接、同步范围配置、硬件设备绑定与隐私开关控制，
 * 不承担任何具体业务记录流、业务审批或记忆提炼任务。
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH;
  if (!D) return;
  var E = D.esc;
  var I = D.icon;

  var CONN_KEY = 'org.connectors-state.v4';
  var CHANNEL_IDS = ['wecom', 'dingtalk', 'feishu', 'badge', 'localGateway', 'cloudMail'];

  var PLATFORM_META = {
    wecom: {
      name: '企业微信',
      brandCls: 'is-wecom',
      privacy: '仅官方开放接口 · 个人私聊 0 采集',
      desc: '通过企业微信官方开放接口同步授权业务群、会议日历与会话存档，不读取个人私聊。',
      scopeOptions: [
        { id: '授权业务群', note: '仅限管理员与本人勾选的业务协同群' },
        { id: '会议日历', note: '同步会议主题、时间与参会部门信息' },
        { id: '官方会话存档', note: '经企业合规开通的官方会话存档接口' },
        { id: '工作通知', note: '同步审批与工作提醒流转状态' }
      ]
    },
    dingtalk: {
      name: '钉钉',
      brandCls: 'is-dingtalk',
      privacy: '企业授权接入 · 随时可暂停或解绑',
      desc: '通过钉钉官方开放平台接入授权收件箱、会议日程与工作通知，不读取私人聊天。',
      scopeOptions: [
        { id: '授权收件箱', note: '仅同步指定的业务邮箱与投递收件箱' },
        { id: '会议日程', note: '同步团队例会与面试日程安排' },
        { id: '工作通知', note: '同步授权的协同应用提醒消息' },
        { id: '企业知识空间', note: '仅读取已授权部门的只读文档目录' }
      ]
    },
    feishu: {
      name: '飞书',
      brandCls: 'is-feishu',
      privacy: '官方 OAuth 授权 · 个人私聊 0 采集',
      desc: '支持通过飞书官方 OAuth 授权接入业务群、会议日程与云文档目录，不读取个人私聊。',
      scopeOptions: [
        { id: '授权业务群', note: '仅同步显式加入的业务协同群组' },
        { id: '会议日程', note: '同步飞书日历中的工作会议日程' },
        { id: '云文档目录', note: '仅读取已授权的团队共享知识目录' }
      ]
    },
    cloudMail: {
      name: '企业邮箱与云盘通道',
      brandCls: 'is-cloud',
      privacy: '仅同步指定共享目录与工作邮件附件',
      desc: '仅同步指定的授权共享文件夹与工作邮件附件，个人网盘与私人信件默认排除。',
      scopeOptions: [
        { id: '授权共享文件夹', note: '按目录白名单同步团队共享文档' },
        { id: '工作邮件附件', note: '仅提取指定业务发件域的文档附件' },
        { id: '归档知识库目录', note: '自动感知已授权制度目录版本更新' }
      ]
    }
  };

  var LOCAL_FILTER_OPTIONS = [
    { id: '排除浏览器无痕窗口', note: '隐私浏览与无痕模式永不记录' },
    { id: '排除密码管理器与银行页面', note: '自动跳过敏感凭据与财务站点' },
    { id: '仅记录已授权工作目录', note: '忽略桌面与个人文档文件夹内容' },
    { id: '敏感字段本机先行脱敏', note: '手机号、身份证与密钥在离开本机前掩码' }
  ];

  var BADGE_SYNC_MODES = [
    '会后连网自动上传并转写',
    '仅连接公司 Wi-Fi 时上传',
    '手动确认后再上传转写'
  ];

  var BADGE_RETENTIONS = [
    '转写后立即清理原音',
    '转写后保留 7 天自动清理',
    '保留 30 天自动清理'
  ];

  function defaultState() {
    return {
      allPaused: false,
      prePauseEnabled: null,
      lastSyncLabel: '1 分钟前同步',
      channels: {
        wecom: { connected: true, enabled: true, syncedToday: 128, scopes: ['授权业务群', '会议日历', '官方会话存档'] },
        dingtalk: { connected: true, enabled: true, syncedToday: 46, scopes: ['授权收件箱', '会议日程', '工作通知'] },
        feishu: { connected: false, enabled: false, syncedToday: 0, scopes: ['授权业务群', '会议日程', '云文档目录'] },
        badge: {
          connected: true,
          enabled: true,
          serial: '#B-104',
          battery: 86,
          syncMode: '会后连网自动上传并转写',
          retention: '转写后保留 7 天自动清理',
          lastPing: ''
        },
        localGateway: {
          connected: true,
          enabled: true,
          cacheCount: 18,
          filters: ['排除浏览器无痕窗口', '排除密码管理器与银行页面', '仅记录已授权工作目录']
        },
        cloudMail: { connected: false, enabled: false, syncedToday: 0, scopes: ['授权共享文件夹', '工作邮件附件'] }
      }
    };
  }

  function normalizeState(raw) {
    var base = defaultState();
    if (!raw || typeof raw !== 'object' || !raw.channels || typeof raw.channels !== 'object') return base;
    var next = {
      allPaused: Boolean(raw.allPaused),
      prePauseEnabled: Array.isArray(raw.prePauseEnabled) ? raw.prePauseEnabled.slice() : null,
      lastSyncLabel: typeof raw.lastSyncLabel === 'string' && raw.lastSyncLabel ? raw.lastSyncLabel : base.lastSyncLabel,
      channels: {}
    };
    CHANNEL_IDS.forEach(function (id) {
      var def = base.channels[id];
      var src = raw.channels[id] && typeof raw.channels[id] === 'object' ? raw.channels[id] : {};
      next.channels[id] = Object.assign({}, def, src);
      if (Array.isArray(def.scopes)) {
        next.channels[id].scopes = Array.isArray(src.scopes) && src.scopes.length ? src.scopes.slice() : def.scopes.slice();
      }
      if (Array.isArray(def.filters)) {
        next.channels[id].filters = Array.isArray(src.filters) ? src.filters.slice() : def.filters.slice();
      }
    });
    return next;
  }

  function loadState() {
    try {
      var parsed = JSON.parse(D.read(CONN_KEY, 'null'));
      return normalizeState(parsed);
    } catch (e) {
      return defaultState();
    }
  }

  var lastStorageError = '';

  function saveState(st) {
    var ok = D.save(CONN_KEY, JSON.stringify(st));
    if (!ok) {
      lastStorageError = '无法保存渠道配置，请检查浏览器存储空间后重试；当前设置已保留。';
      showInlineError(lastStorageError);
      return false;
    }
    lastStorageError = '';
    window.dispatchEvent(new Event('connectors-data-change'));
    return true;
  }

  function showInlineError(message) {
    var box = document.querySelector('[data-conn-error]');
    if (box) {
      box.textContent = message;
      box.hidden = false;
      box.focus({ preventScroll: false });
    } else if (D.toast) {
      D.toast(message);
    }
  }

  function countActiveChannels(st) {
    return CHANNEL_IDS.filter(function (id) {
      var ch = st.channels[id];
      return Boolean(ch && ch.connected && ch.enabled);
    }).length;
  }

  function countConnectedChannels(st) {
    return CHANNEL_IDS.filter(function (id) {
      var ch = st.channels[id];
      return Boolean(ch && ch.connected);
    }).length;
  }

  function brandIconSvg(id) {
    if (id === 'wecom') {
      return '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none"><path d="M10 3.2c-3.86 0-7 2.57-7 5.74 0 1.75.96 3.31 2.48 4.37L4.7 16.4l3.1-1.37c.69.18 1.43.28 2.2.28 3.86 0 7-2.57 7-5.74S13.86 3.2 10 3.2Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7.7" cy="8.9" r="1.1" fill="currentColor"/><circle cx="12.3" cy="8.9" r="1.1" fill="currentColor"/></svg>';
    }
    if (id === 'dingtalk') {
      return '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none"><path d="M16.5 4.4 3.4 9.5l4.4 1.9 1.9 4.5 2.4-3.3 3.3 1.4 1.1-9.6Z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/><path d="M7.8 11.4 15.8 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    }
    if (id === 'feishu') {
      return '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none"><path d="M4.2 5.4c3.4-.3 6.9.8 10.6 3.5-2.6.6-4.7 1.9-6.6 4.1-.4-2.8-1.7-5.3-4-7.6Z" fill="currentColor" fill-opacity="0.26" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"/><path d="M6.4 15.2c2.8-2.2 5.7-3.4 9.4-3.7-1.9 2.3-4.8 4-9.4 3.7Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    }
    if (id === 'localGateway') {
      return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.2" y="4.2" width="13.6" height="9.2" rx="1.8"/><path d="M1.8 15.8h16.4"/></svg>';
    }
    return '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.2A1.8 1.8 0 0 1 4.8 4.4h3.1l1.5 1.7h5.8A1.8 1.8 0 0 1 17 7.9v6.3A1.8 1.8 0 0 1 15.2 16H4.8A1.8 1.8 0 0 1 3 14.2V6.2Z"/></svg>';
  }

  function hardwareBadgeSvg(isOnline) {
    var ledColor = isOnline ? '#22c55e' : '#94a3b8';
    var ledGlow = isOnline ? 'rgba(34, 197, 94, 0.38)' : 'rgba(148, 163, 184, 0.25)';
    var waveColor = isOnline ? '#2563eb' : '#94a3b8';
    return (
      '<svg class="cn-hw-art" viewBox="0 0 72 80" fill="none" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="cn-badge-body" x1="10" y1="14" x2="62" y2="74" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#f1f5f9"/>' +
            '<stop offset="52%" stop-color="#cbd5e1"/>' +
            '<stop offset="100%" stop-color="#94a3b8"/>' +
          '</linearGradient>' +
          '<linearGradient id="cn-badge-clip" x1="28" y1="4" x2="44" y2="20" gradientUnits="userSpaceOnUse">' +
            '<stop offset="0%" stop-color="#e2e8f0"/>' +
            '<stop offset="100%" stop-color="#64748b"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect x="27" y="4" width="18" height="14" rx="4.5" fill="url(#cn-badge-clip)" stroke="#94a3b8" stroke-width="1"/>' +
        '<rect x="31" y="7.5" width="10" height="4.5" rx="2" fill="#f8fafc" fill-opacity="0.85"/>' +
        '<rect x="9" y="14" width="54" height="60" rx="15" fill="url(#cn-badge-body)" stroke="#ffffff" stroke-opacity="0.78" stroke-width="1.2"/>' +
        '<rect x="13" y="18" width="46" height="52" rx="11.5" fill="#ffffff" fill-opacity="0.24"/>' +
        '<circle cx="36" cy="31" r="6" fill="' + ledGlow + '"/>' +
        '<circle cx="36" cy="31" r="3" fill="' + ledColor + '"/>' +
        '<g stroke="' + waveColor + '" stroke-width="2.4" stroke-linecap="round">' +
          '<line x1="23" y1="50" x2="23" y2="54"/>' +
          '<line x1="27.5" y1="46" x2="27.5" y2="58"/>' +
          '<line x1="32" y1="42" x2="32" y2="62"/>' +
          '<line x1="36.5" y1="45" x2="36.5" y2="59"/>' +
          '<line x1="41" y1="40" x2="41" y2="64"/>' +
          '<line x1="45.5" y1="47" x2="45.5" y2="57"/>' +
          '<line x1="50" y1="50" x2="50" y2="54"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function renderSwitch(channelId, checked, label) {
    return (
      '<button type="button" class="cn-switch" role="switch" aria-checked="' + (checked ? 'true' : 'false') + '" aria-label="' + E(label) + '" data-conn-action="toggle-channel" data-channel="' + E(channelId) + '">' +
        '<span class="cn-switch-thumb" aria-hidden="true"></span>' +
      '</button>'
    );
  }

  function renderShellTop(activeCount) {
    var ORG = window.DSH_ORG_V2;
    var actions =
      '<button type="button" class="km-btn km-btn-ghost" data-conn-action="privacy-guide">' +
        I('shield-outline', 15) + '<span>隐私与合规说明</span>' +
      '</button>' +
      '<button type="button" class="km-btn km-btn-primary" data-conn-action="add-channel">' +
        '<span>＋ 添加接入渠道</span>' +
      '</button>';
    if (ORG && typeof ORG.renderKmShellTop === 'function') {
      return ORG.renderKmShellTop({
        activeTab: 'connectors',
        subtitle: '管理工作消息、会议硬件与本机记录的接入授权与隐私边界',
        counts: { rawCount: activeCount },
        actionsHtml: actions
      });
    }
    return '';
  }

  function renderPlatformCard(id, ch) {
    var meta = PLATFORM_META[id];
    var isConnected = Boolean(ch.connected);
    var isEnabled = Boolean(ch.connected && ch.enabled);
    var stateCls = !isConnected ? 'is-disconnected' : (isEnabled ? 'is-connected' : 'is-paused');
    var stateLabel = !isConnected ? '未接入' : (isEnabled ? '已连接' : '已暂停');

    var bodyHtml = isConnected
      ? (
          '<div class="cn-scope-chips">' +
            (ch.scopes || []).map(function (sc) {
              return '<span class="cn-scope-chip">' + E(sc) + '</span>';
            }).join('') +
          '</div>' +
          '<p class="cn-privacy-line">' + I('shield-outline', 13) + '<span>' + E(meta.privacy) + '</span></p>'
        )
      : '<p class="cn-desc">' + E(meta.desc) + '</p>';

    var footLeft = !isConnected
      ? '官方开放接口'
      : (isEnabled ? ('今日同步 ' + E(String(ch.syncedToday || 0)) + ' 条') : '同步已暂停 · 暂停拉取');

    var footBtn = isConnected
      ? '<button type="button" class="cn-btn" data-conn-action="config-scope" data-channel="' + E(id) + '">配置范围</button>'
      : '<button type="button" class="cn-btn" data-conn-action="connect-channel" data-channel="' + E(id) + '">＋ 授权接入</button>';

    return (
      '<article class="cn-card" data-channel-card="' + E(id) + '">' +
        '<div class="cn-card-head">' +
          '<div class="cn-card-identity">' +
            '<span class="cn-brand-icon ' + E(meta.brandCls) + '">' + brandIconSvg(id) + '</span>' +
            '<div class="cn-title-wrap">' +
              '<h3>' + E(meta.name) + '</h3>' +
              '<span class="cn-state-pill ' + stateCls + '">' + E(stateLabel) + '</span>' +
            '</div>' +
          '</div>' +
          (isConnected ? renderSwitch(id, isEnabled, '切换' + meta.name + '同步') : '') +
        '</div>' +
        bodyHtml +
        '<div class="cn-card-foot">' +
          '<span class="cn-foot-meta">' + footLeft + '</span>' +
          footBtn +
        '</div>' +
      '</article>'
    );
  }

  function renderHardwareCard(badge) {
    var online = Boolean(badge.connected && badge.enabled);
    var statusText = online ? ('在线 · 电量 ' + E(String(badge.battery || 86)) + '%') : ('已暂停同步 · 电量 ' + E(String(badge.battery || 86)) + '%');
    var subText = badge.lastPing
      ? ('已绑定当前账号 · ' + badge.lastPing)
      : '已绑定当前账号 · Wi-Fi 自动回传';

    return (
      '<article class="cn-card" data-channel-card="badge">' +
        '<div class="cn-hw-hero">' +
          '<div class="cn-hw-left">' +
            hardwareBadgeSvg(online) +
            '<div class="cn-hw-meta">' +
              '<h3>会议拾音工牌 ' + E(badge.serial || '#B-104') + '</h3>' +
              '<span class="cn-hw-status' + (online ? '' : ' is-off') + '">' +
                '<span class="cn-live-dot' + (online ? '' : ' is-paused') + '" aria-hidden="true"></span>' +
                '<span>' + statusText + '</span>' +
              '</span>' +
              '<p class="cn-hw-sub">' + E(subText) + '</p>' +
            '</div>' +
          '</div>' +
          renderSwitch('badge', online, '切换会议拾音工牌同步') +
        '</div>' +

        '<div class="cn-param-list" role="group" aria-label="拾音工牌设备策略">' +
          '<button type="button" class="cn-param-row" data-conn-action="badge-settings">' +
            '<span class="cn-param-key">录制告知</span>' +
            '<span class="cn-param-val"><span>亮灯与语音提醒（强制开启）</span>' + I('chevron-right', 14) + '</span>' +
          '</button>' +
          '<button type="button" class="cn-param-row" data-conn-action="badge-settings">' +
            '<span class="cn-param-key">同步方式</span>' +
            '<span class="cn-param-val"><span>' + E(badge.syncMode) + '</span>' + I('chevron-right', 14) + '</span>' +
          '</button>' +
          '<button type="button" class="cn-param-row" data-conn-action="badge-settings">' +
            '<span class="cn-param-key">原音留存</span>' +
            '<span class="cn-param-val"><span>' + E(badge.retention) + '</span>' + I('chevron-right', 14) + '</span>' +
          '</button>' +
        '</div>' +

        '<div class="cn-hw-actions">' +
          '<button type="button" class="cn-btn" data-conn-action="bind-badge">绑定新工牌</button>' +
          '<button type="button" class="cn-btn" data-conn-action="badge-settings">设备设置</button>' +
          '<button type="button" class="cn-link-btn" data-conn-action="test-badge">测试连接</button>' +
        '</div>' +
      '</article>'
    );
  }

  function renderGatewayDecoupleNote() {
    var gwApi = window.DSH_V4 && window.DSH_V4.gateway;
    var gw = gwApi && typeof gwApi.get === 'function' ? gwApi.get() : null;
    var hostPort = gw && gw.origin
      ? String(gw.origin).replace(/^https?:\/\//i, '').replace(/\/+$/, '')
      : 'localhost:3425';
    var stateCls = 'is-stopped';
    var statusText = '本地模型网关：已停止 · 回落直连';
    if (gw) {
      if (gw.state === 'unavailable') {
        stateCls = 'is-warn';
        statusText = '本地模型网关：端口冲突 · 回落直连';
      } else if (gw.enabled && gw.state === 'attached') {
        stateCls = 'is-running';
        statusText = '本地模型网关：已附着 · ' + hostPort;
      } else if (gw.enabled && gw.state !== 'stopped') {
        stateCls = 'is-running';
        statusText = '本地模型网关：运行中 · ' + hostPort;
      }
    }
    return (
      '<div class="cn-gw-decouple-note" data-cn-gw-decouple role="status" aria-live="polite">' +
        '<div class="cn-gw-decouple-top">' +
          '<span class="cn-gw-decouple-badge ' + stateCls + '">' +
            '<i class="cn-gw-decouple-dot" aria-hidden="true"></i>' +
            '<span>' + E(statusText) + '</span>' +
          '</span>' +
          '<a class="cn-gw-decouple-link" href="settings.html?tab=models">前往模型路由设置 →</a>' +
        '</div>' +
        '<p class="cn-gw-decouple-desc">此处仅控制本机记录采集授权，与设置页中的模型推理路由彼此独立</p>' +
      '</div>'
    );
  }

  function refreshGatewayDecoupleNote() {
    var nodes = document.querySelectorAll('[data-cn-gw-decouple]');
    if (!nodes.length) return;
    var html = renderGatewayDecoupleNote();
    nodes.forEach(function (node) {
      node.outerHTML = html;
    });
  }

  function renderLocalAndFileCard(localGw, cloudMail) {
    var localOn = Boolean(localGw.connected && localGw.enabled);
    var cloudConnected = Boolean(cloudMail.connected);
    var cloudOn = Boolean(cloudMail.connected && cloudMail.enabled);
    var cloudStateCls = !cloudConnected ? 'is-disconnected' : (cloudOn ? 'is-connected' : 'is-paused');
    var cloudStateText = !cloudConnected ? '未接入' : (cloudOn ? '已连接' : '已暂停');

    return (
      '<article class="cn-card" data-channel-card="local-group">' +
        '<h3 class="cn-local-heading">本机与文件通道</h3>' +

        '<div class="cn-local-block" data-channel-card="localGateway">' +
          '<div class="cn-local-row-head">' +
            '<div class="cn-local-row-left">' +
              '<span class="cn-brand-icon is-local">' + brandIconSvg('localGateway') + '</span>' +
              '<div class="cn-local-row-copy">' +
                '<div class="cn-title-wrap">' +
                  '<h3>本机办公助手网关</h3>' +
                  '<span class="cn-state-pill ' + (localOn ? 'is-connected' : 'is-paused') + '">' + (localOn ? '运行中' : '已暂停') + '</span>' +
                '</div>' +
                '<p>仅采集本机本人授权的协作记录 · 默认仅自己可见</p>' +
              '</div>' +
            '</div>' +
            renderSwitch('localGateway', localOn, '切换本机办公助手网关') +
          '</div>' +
          '<div class="cn-cache-bar">' +
            '<span class="cn-cache-count" data-local-cache-count>当前本地缓存 ' + E(String(localGw.cacheCount || 0)) + ' 条</span>' +
            '<div class="cn-cache-actions">' +
              '<button type="button" class="cn-btn cn-btn-danger" data-conn-action="purge-cache"' + ((localGw.cacheCount || 0) === 0 ? ' disabled' : '') + '>清空缓存</button>' +
              '<button type="button" class="cn-btn" data-conn-action="local-filters">过滤规则</button>' +
            '</div>' +
          '</div>' +
          renderGatewayDecoupleNote() +
        '</div>' +

        '<div class="cn-local-divider" aria-hidden="true"></div>' +

        '<div class="cn-local-block" data-channel-card="cloudMail">' +
          '<div class="cn-local-row-head">' +
            '<div class="cn-local-row-left">' +
              '<span class="cn-brand-icon is-cloud">' + brandIconSvg('cloudMail') + '</span>' +
              '<div class="cn-local-row-copy">' +
                '<div class="cn-title-wrap">' +
                  '<h3>企业邮箱与云盘通道</h3>' +
                  '<span class="cn-state-pill ' + cloudStateCls + '">' + cloudStateText + '</span>' +
                '</div>' +
                '<p>' + (cloudConnected ? ('已授权：' + E((cloudMail.scopes || []).join(' · '))) : '仅同步指定的授权共享文件夹与工作邮件附件') + '</p>' +
              '</div>' +
            '</div>' +
            (cloudConnected
              ? renderSwitch('cloudMail', cloudOn, '切换企业邮箱与云盘通道')
              : '<button type="button" class="cn-btn" data-conn-action="connect-channel" data-channel="cloudMail">＋ 授权接入</button>') +
          '</div>' +
          (cloudConnected
            ? '<div class="cn-cache-bar"><span class="cn-cache-count">' + (cloudOn ? '授权目录持续同步中' : '通道已暂停同步') + '</span><button type="button" class="cn-btn" data-conn-action="config-scope" data-channel="cloudMail">配置范围</button></div>'
            : '') +
        '</div>' +

        '<div class="cn-guard-bar">' +
          I('shield-outline', 15) +
          '<span>暂停或解绑渠道后立即停止拉取，已授权范围可随时撤回</span>' +
        '</div>' +
      '</article>'
    );
  }

  function renderPage() {
    var st = loadState();
    var activeCount = countActiveChannels(st);
    var totalCount = CHANNEL_IDS.length;
    var anyRunning = activeCount > 0;
    var masterLabel = st.allPaused || !anyRunning ? '恢复全部同步' : '暂停全部同步';
    var masterCls = st.allPaused || !anyRunning ? ' is-resume' : '';
    var healthText = anyRunning
      ? ('链路正常 · ' + st.lastSyncLabel)
      : '全部渠道已暂停同步';

    return (
      '<section class="page-content km-bento-page cn-page" data-connectors-root>' +
        renderShellTop(activeCount) +

        '<p class="cn-inline-error" data-conn-error role="alert" tabindex="-1"' + (lastStorageError ? '' : ' hidden') + '>' + E(lastStorageError) + '</p>' +

        '<div class="cn-status-bar" aria-label="渠道接入总览与安全总闸">' +
          '<div class="cn-status-items">' +
            '<span class="cn-status-item">' +
              '<span class="cn-live-dot' + (anyRunning ? '' : ' is-paused') + '" aria-hidden="true"></span>' +
              '<span data-conn-summary-count>已连接 ' + activeCount + ' / ' + totalCount + ' 个渠道</span>' +
            '</span>' +
            '<span class="cn-status-sep" aria-hidden="true">·</span>' +
            '<span class="cn-status-item is-muted">' +
              I('shield-outline', 15) +
              '<span>私聊 0 采集 · 仅同步授权范围</span>' +
            '</span>' +
            '<span class="cn-status-sep" aria-hidden="true">·</span>' +
            '<span class="cn-status-item is-muted">' +
              I('check-outline', 15) +
              '<span data-conn-health-text>' + E(healthText) + '</span>' +
            '</span>' +
          '</div>' +
          '<button type="button" class="cn-master-btn' + masterCls + '" data-conn-action="toggle-master-pause">' +
            '<span>' + (st.allPaused || !anyRunning ? '▶ ' : '⏸ ') + masterLabel + '</span>' +
          '</button>' +
        '</div>' +

        '<section class="cn-section" aria-labelledby="cn-sec-platforms">' +
          '<div class="cn-section-head">' +
            '<h2 id="cn-sec-platforms">消息与协同平台</h2>' +
            '<span class="cn-section-caption">均通过官方开放接口接入，随时可调整范围或解绑</span>' +
          '</div>' +
          '<div class="cn-platform-grid">' +
            renderPlatformCard('wecom', st.channels.wecom) +
            renderPlatformCard('dingtalk', st.channels.dingtalk) +
            renderPlatformCard('feishu', st.channels.feishu) +
          '</div>' +
        '</section>' +

        '<section class="cn-section" aria-labelledby="cn-sec-devices">' +
          '<div class="cn-section-head">' +
            '<h2 id="cn-sec-devices">硬件拾音与本机接入</h2>' +
            '<span class="cn-section-caption">硬件亮灯提示被录音方，本机记录默认仅本人可见</span>' +
          '</div>' +
          '<div class="cn-device-grid">' +
            renderHardwareCard(st.channels.badge) +
            renderLocalAndFileCard(st.channels.localGateway, st.channels.cloudMail) +
          '</div>' +
        '</section>' +
      '</section>'
    );
  }

  function rerender(focusSelector) {
    var root = document.querySelector('[data-connectors-root]');
    if (!root) return;
    root.outerHTML = renderPage();
    if (focusSelector) {
      var target = document.querySelector(focusSelector);
      if (target && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
  }

  function openPrivacyModal() {
    var UI = window.DSH_WB_UI;
    if (!UI) return;
    UI.open(
      '渠道接入隐私与合规说明',
      '<p class="wb-dialog-lead">「消息与录音接入」仅管理授权数据源连接边界，不处理具体业务审批，也不采集未经授权的私人信息。</p>' +
      '<div class="cn-modal-list">' +
        '<div class="cn-modal-add-row"><div><strong>1. 官方开放接口接入</strong><small>企业微信、钉钉、飞书均走官方 OAuth / 开放接口，拒绝任何非官方外挂抓取。</small></div></div>' +
        '<div class="cn-modal-add-row"><div><strong>2. 个人私聊 0 采集</strong><small>系统架构层永久排除一对一私人聊天，仅同步显式勾选的业务群与工作日程。</small></div></div>' +
        '<div class="cn-modal-add-row"><div><strong>3. 硬件录制强制明示</strong><small>拾音工牌开启录音时强制亮绿灯并播报提示音，原音按设定期限自动清理。</small></div></div>' +
        '<div class="cn-modal-add-row"><div><strong>4. 随时暂停、解绑与清空</strong><small>任一渠道关闭或触发「暂停全部同步」后立即停止拉取，本机缓存可一键彻底销毁。</small></div></div>' +
      '</div>',
      '<button type="button" class="btn wb-primary" data-wb-action="close-dialog">我知道了</button>',
      false,
      { eyebrow: '隐私边界' }
    );
  }

  function openAddChannelModal(st) {
    var UI = window.DSH_WB_UI;
    if (!UI) return;
    var rows = [
      { id: 'feishu', title: '飞书官方开放接口', note: '接入授权业务群、会议日程与云文档目录', connected: st.channels.feishu.connected },
      { id: 'cloudMail', title: '企业邮箱与云盘通道', note: '按目录白名单同步共享文件夹与工作邮件附件', connected: st.channels.cloudMail.connected },
      { id: 'wecom', title: '企业微信开放接口', note: '同步授权业务群、会议日历与官方会话存档', connected: st.channels.wecom.connected },
      { id: 'dingtalk', title: '钉钉开放平台', note: '同步授权收件箱、会议日程与工作通知', connected: st.channels.dingtalk.connected }
    ];
    UI.open(
      '添加接入渠道',
      '<p class="wb-dialog-lead">选择需要授权的官方渠道，或绑定新的会议拾音硬件设备。</p>' +
      '<div class="cn-modal-list">' +
        rows.map(function (r) {
          return (
            '<div class="cn-modal-add-row">' +
              '<div><strong>' + E(r.title) + '</strong><small>' + E(r.note) + '</small></div>' +
              (r.connected
                ? '<span class="cn-state-pill is-connected">已接入</span>'
                : '<button type="button" class="cn-btn" data-conn-action="connect-channel" data-channel="' + E(r.id) + '">＋ 授权接入</button>') +
            '</div>'
          );
        }).join('') +
        '<div class="cn-modal-add-row">' +
          '<div><strong>会议拾音工牌</strong><small>当前已绑定 ' + E(st.channels.badge.serial) + '，可随时更换或绑定新工牌</small></div>' +
          '<button type="button" class="cn-btn" data-conn-action="bind-badge">绑定新工牌</button>' +
        '</div>' +
      '</div>',
      '<button type="button" class="btn" data-wb-action="close-dialog">关闭</button>',
      false,
      { eyebrow: '渠道接入' }
    );
  }

  function openScopeModal(st, channelId, isConnectMode) {
    var UI = window.DSH_WB_UI;
    var meta = PLATFORM_META[channelId];
    var ch = st.channels[channelId];
    if (!UI || !meta || !ch) return;
    var activeScopes = ch.scopes || [];
    var formId = 'cn-scope-form';
    UI.open(
      isConnectMode ? ('授权接入「' + meta.name + '」') : ('配置「' + meta.name + '」同步范围'),
      '<p class="wb-dialog-lead">' + E(meta.desc) + '</p>' +
      '<form id="' + formId + '" data-conn-form="save-scope" data-channel="' + E(channelId) + '" data-connect-mode="' + (isConnectMode ? '1' : '0') + '">' +
        '<div class="cn-modal-list">' +
          meta.scopeOptions.map(function (opt) {
            var checked = activeScopes.indexOf(opt.id) >= 0;
            return (
              '<label class="cn-modal-check">' +
                '<input type="checkbox" name="scope" value="' + E(opt.id) + '"' + (checked ? ' checked' : '') + '>' +
                '<div><strong>' + E(opt.id) + '</strong><small>' + E(opt.note) + '</small></div>' +
              '</label>'
            );
          }).join('') +
        '</div>' +
        '<div class="cn-modal-locked">' + I('shield-outline', 15) + '<span>个人私聊与未授权群组永久排除，系统不会读取</span></div>' +
      '</form>',
      '<button type="button" class="btn" data-wb-action="close-dialog">取消</button>' +
      (!isConnectMode ? '<button type="button" class="btn cn-btn-danger" data-conn-action="disconnect-channel" data-channel="' + E(channelId) + '">解除授权</button>' : '') +
      '<button type="submit" class="btn wb-primary" form="' + formId + '">' + (isConnectMode ? '确认授权并接入' : '保存范围') + '</button>',
      false,
      { eyebrow: '官方接口授权' }
    );
  }

  function openBadgeSettingsModal(st) {
    var UI = window.DSH_WB_UI;
    if (!UI) return;
    var badge = st.channels.badge;
    var formId = 'cn-badge-settings-form';
    UI.open(
      '会议拾音工牌 ' + badge.serial + ' · 设备设置',
      '<form id="' + formId + '" data-conn-form="badge-settings">' +
        '<div class="cn-modal-locked" style="margin-top:0;margin-bottom:12px">' + I('shield-outline', 15) + '<span>录制告知：亮灯与语音提醒（企业合规策略强制开启，不可关闭）</span></div>' +
        '<label class="wb-form-label">同步方式<select class="field" name="syncMode">' +
          BADGE_SYNC_MODES.map(function (m) {
            return '<option value="' + E(m) + '"' + (badge.syncMode === m ? ' selected' : '') + '>' + E(m) + '</option>';
          }).join('') +
        '</select></label>' +
        '<label class="wb-form-label">原音留存策略<select class="field" name="retention">' +
          BADGE_RETENTIONS.map(function (r) {
            return '<option value="' + E(r) + '"' + (badge.retention === r ? ' selected' : '') + '>' + E(r) + '</option>';
          }).join('') +
        '</select></label>' +
      '</form>',
      '<button type="button" class="btn" data-wb-action="close-dialog">取消</button>' +
      '<button type="submit" class="btn wb-primary" form="' + formId + '">保存设备设置</button>',
      false,
      { eyebrow: '硬件拾音设备' }
    );
  }

  function openBindBadgeModal(st) {
    var UI = window.DSH_WB_UI;
    if (!UI) return;
    var formId = 'cn-bind-badge-form';
    UI.open(
      '绑定新的会议拾音工牌',
      '<p class="wb-dialog-lead">输入工牌背面印制的设备编号（例如 #B-208），绑定后将自动同步到当前账号并保持录制亮灯提醒。</p>' +
      '<form id="' + formId + '" data-conn-form="bind-badge">' +
        '<label class="wb-form-label">工牌编号<input class="field" type="text" name="serial" value="' + E(st.channels.badge.serial) + '" placeholder="例如：#B-208" maxlength="20" required></label>' +
      '</form>',
      '<button type="button" class="btn" data-wb-action="close-dialog">取消</button>' +
      '<button type="submit" class="btn wb-primary" form="' + formId + '">确认绑定</button>',
      false,
      { eyebrow: '硬件配对' }
    );
  }

  function openLocalFiltersModal(st) {
    var UI = window.DSH_WB_UI;
    if (!UI) return;
    var activeFilters = st.channels.localGateway.filters || [];
    var formId = 'cn-local-filters-form';
    UI.open(
      '本机办公助手网关 · 隐私过滤规则',
      '<p class="wb-dialog-lead">控制本机办公助手网关的采集排除项，所有记录默认仅本人设备可见。</p>' +
      '<form id="' + formId + '" data-conn-form="local-filters">' +
        '<div class="cn-modal-list">' +
          LOCAL_FILTER_OPTIONS.map(function (opt) {
            var checked = activeFilters.indexOf(opt.id) >= 0;
            return (
              '<label class="cn-modal-check">' +
                '<input type="checkbox" name="filter" value="' + E(opt.id) + '"' + (checked ? ' checked' : '') + '>' +
                '<div><strong>' + E(opt.id) + '</strong><small>' + E(opt.note) + '</small></div>' +
              '</label>'
            );
          }).join('') +
        '</div>' +
      '</form>',
      '<button type="button" class="btn" data-wb-action="close-dialog">取消</button>' +
      '<button type="submit" class="btn wb-primary" form="' + formId + '">保存过滤规则</button>',
      false,
      { eyebrow: '本机隐私控制' }
    );
  }

  function bind() {
    if (document.body.dataset.connBound) return;
    document.body.dataset.connBound = '1';

    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-conn-action]');
      if (!btn) return;
      ev.preventDefault();
      var act = btn.dataset.connAction;
      var chId = btn.dataset.channel || '';
      var st = loadState();
      var UI = window.DSH_WB_UI;

      if (act === 'privacy-guide') {
        openPrivacyModal();
        return;
      }
      if (act === 'add-channel') {
        openAddChannelModal(st);
        return;
      }
      if (act === 'toggle-master-pause') {
        var activeCount = countActiveChannels(st);
        if (st.allPaused || activeCount === 0) {
          var toRestore = Array.isArray(st.prePauseEnabled) && st.prePauseEnabled.length
            ? st.prePauseEnabled
            : CHANNEL_IDS.filter(function (id) { return st.channels[id].connected; });
          toRestore.forEach(function (id) {
            if (st.channels[id] && st.channels[id].connected) st.channels[id].enabled = true;
          });
          st.allPaused = false;
          st.prePauseEnabled = null;
          st.lastSyncLabel = '刚刚已恢复同步';
          if (!saveState(st)) return;
          rerender('[data-conn-action="toggle-master-pause"]');
          D.toast('已恢复全部已接入渠道同步');
        } else {
          st.prePauseEnabled = CHANNEL_IDS.filter(function (id) { return st.channels[id].connected && st.channels[id].enabled; });
          CHANNEL_IDS.forEach(function (id) {
            if (st.channels[id]) st.channels[id].enabled = false;
          });
          st.allPaused = true;
          if (!saveState(st)) return;
          rerender('[data-conn-action="toggle-master-pause"]');
          D.toast('已暂停全部渠道同步，随时可一键恢复');
        }
        return;
      }
      if (act === 'toggle-channel' && chId && st.channels[chId]) {
        var target = st.channels[chId];
        if (!target.connected) return;
        target.enabled = !target.enabled;
        if (target.enabled) {
          st.allPaused = false;
          st.prePauseEnabled = null;
          st.lastSyncLabel = '刚刚同步';
        } else if (countActiveChannels(st) === 0 && countConnectedChannels(st) > 0) {
          st.allPaused = true;
        }
        if (!saveState(st)) return;
        rerender('[data-conn-action="toggle-channel"][data-channel="' + CSS.escape(chId) + '"]');
        var labelName = (PLATFORM_META[chId] && PLATFORM_META[chId].name) || (chId === 'badge' ? '会议拾音工牌' : '本机办公助手网关');
        D.toast(target.enabled ? ('已开启「' + labelName + '」同步') : ('已暂停「' + labelName + '」同步'));
        return;
      }
      if (act === 'config-scope' && chId) {
        openScopeModal(st, chId, false);
        return;
      }
      if (act === 'connect-channel' && chId) {
        if (UI) UI.close();
        openScopeModal(st, chId, true);
        return;
      }
      if (act === 'disconnect-channel' && chId && st.channels[chId]) {
        st.channels[chId].connected = false;
        st.channels[chId].enabled = false;
        if (countActiveChannels(st) === 0) st.allPaused = true;
        if (!saveState(st)) return;
        if (UI) UI.close();
        rerender();
        D.toast('已解除「' + ((PLATFORM_META[chId] && PLATFORM_META[chId].name) || chId) + '」授权并停止拉取');
        return;
      }
      if (act === 'badge-settings') {
        openBadgeSettingsModal(st);
        return;
      }
      if (act === 'bind-badge') {
        if (UI) UI.close();
        openBindBadgeModal(st);
        return;
      }
      if (act === 'test-badge') {
        if (!st.channels.badge.enabled) {
          D.toast('会议拾音工牌当前处于暂停状态，请先开启右上角开关');
          return;
        }
        st.channels.badge.lastPing = '刚刚验证在线（延迟 24ms）';
        st.lastSyncLabel = '刚刚验证通过';
        if (!saveState(st)) return;
        rerender('[data-conn-action="test-badge"]');
        D.toast('连接正常：会议拾音工牌 ' + st.channels.badge.serial + ' 在线（延迟 24ms）');
        return;
      }
      if (act === 'purge-cache') {
        if ((st.channels.localGateway.cacheCount || 0) === 0) {
          D.toast('本地缓存已为空');
          return;
        }
        st.channels.localGateway.cacheCount = 0;
        if (!saveState(st)) return;
        rerender('[data-conn-action="local-filters"]');
        D.toast('已彻底清空本机办公助手网关缓存');
        return;
      }
      if (act === 'local-filters') {
        openLocalFiltersModal(st);
        return;
      }
    });

    document.addEventListener('submit', function (ev) {
      var form = ev.target;
      var kind = form && form.dataset ? form.dataset.connForm : '';
      if (!kind) return;
      ev.preventDefault();
      var st = loadState();
      var UI = window.DSH_WB_UI;

      if (kind === 'save-scope') {
        var chId = form.dataset.channel || '';
        var isConnect = form.dataset.connectMode === '1';
        var selected = Array.from(form.querySelectorAll('input[name="scope"]:checked')).map(function (el) { return el.value; });
        if (!selected.length) {
          D.toast('请至少保留 1 项授权同步范围');
          return;
        }
        if (st.channels[chId]) {
          st.channels[chId].scopes = selected;
          if (isConnect) {
            st.channels[chId].connected = true;
            st.channels[chId].enabled = true;
            st.allPaused = false;
            st.lastSyncLabel = '刚刚完成新渠道接入';
          }
          if (!saveState(st)) return;
          if (UI) UI.close();
          rerender();
          var cName = (PLATFORM_META[chId] && PLATFORM_META[chId].name) || chId;
          D.toast(isConnect ? ('已完成「' + cName + '」官方授权接入') : ('已更新「' + cName + '」同步范围'));
        }
        return;
      }

      if (kind === 'badge-settings') {
        var data = new FormData(form);
        var mode = String(data.get('syncMode') || '').trim();
        var ret = String(data.get('retention') || '').trim();
        if (BADGE_SYNC_MODES.indexOf(mode) >= 0) st.channels.badge.syncMode = mode;
        if (BADGE_RETENTIONS.indexOf(ret) >= 0) st.channels.badge.retention = ret;
        if (!saveState(st)) return;
        if (UI) UI.close();
        rerender();
        D.toast('已保存会议拾音工牌设备设置');
        return;
      }

      if (kind === 'bind-badge') {
        var rawSerial = String(new FormData(form).get('serial') || '').trim();
        if (!rawSerial) {
          D.toast('请输入有效的工牌编号');
          return;
        }
        var normalized = rawSerial.charAt(0) === '#' ? rawSerial : ('#' + rawSerial);
        st.channels.badge.serial = normalized;
        st.channels.badge.connected = true;
        st.channels.badge.enabled = true;
        st.channels.badge.lastPing = '刚刚绑定并完成在线校验';
        st.allPaused = false;
        st.lastSyncLabel = '刚刚完成工牌绑定';
        if (!saveState(st)) return;
        if (UI) UI.close();
        rerender();
        D.toast('已绑定会议拾音工牌 ' + normalized);
        return;
      }

      if (kind === 'local-filters') {
        var chosen = Array.from(form.querySelectorAll('input[name="filter"]:checked')).map(function (el) { return el.value; });
        st.channels.localGateway.filters = chosen;
        if (!saveState(st)) return;
        if (UI) UI.close();
        rerender();
        D.toast('已保存本机隐私过滤规则（生效 ' + chosen.length + ' 项）');
        return;
      }
    });

    window.addEventListener('storage', function (ev) {
      if (!ev || !ev.key || ev.key.indexOf(CONN_KEY) >= 0) {
        rerender();
      }
    });

    window.addEventListener('v4-runtime-change', function () {
      refreshGatewayDecoupleNote();
    });
  }

  window.DSH_PAGES = window.DSH_PAGES || {};
  window.DSH_PAGES.connectors = {
    title: '消息与录音接入',
    render: renderPage
  };
  window.DSH_CONNECTORS = {
    bind: bind,
    getActiveChannelCount: function () { return countActiveChannels(loadState()); }
  };
}());
