/* ==========================================================================
 * 统一会话画布 × 自适应右侧值守检查器 (bots.js)
 * 无损嵌入 chat.html 中栏会话画布与共享 #right-panel，兼容 bots.html 兜底入口
 * 依赖：window.DSH、window.DSH_V4.bots、window.DSH_V4.gateway
 * 注册：window.DSH_BOTS、window.DSH_PAGES.bots
 * ========================================================================== */
(function () {
  'use strict';

  var D = window.DSH;
  var V4 = window.DSH_V4;
  if (!D || !V4 || !V4.bots) return;

  var E = D.esc;
  var I = D.icon;

  var INSPECTOR_CLOSED_KEY = 'dsh-replica.v4.bots-inspector-closed';

  var activeRoomId = '';
  var activeBotId = '';
  var explicitBotInUrl = false;
  var renderedRoomId = '';
  var renderedBotId = '';
  var inspectorTab = 'soul'; // 'soul' | 'memory' | 'channel'
  var epochHistoryOpen = false;
  var roomPolicyOpen = false;
  var newBotModalOpen = false;
  var newBotError = '';
  var newBotDraft = null;
  var pendingExternalSync = false;
  var inflightTickets = {};
  var soulEditMode = false;
  var roomDrafts = {};
  var soulDrafts = {};
  var soulSyncRev = {};
  var memoryDrafts = {};
  var memorySyncHash = {};
  var memoryProbeNotice = {};
  var mentionCursor = 0;
  var pendingScrollBottom = false;
  var isInternalMutation = false;
  var hasAutoOpenedInspector = false;
  var isBound = false;

  function isActiveOnCurrentPage() {
    if (!document.body) return false;
    var page = document.body.dataset.page || '';
    if (page === 'bots') return true;
    if (page === 'chat') {
      var qp = new URLSearchParams(window.location.search);
      return qp.has('room') || qp.has('bot') || qp.get('newBot') === '1';
    }
    return false;
  }

  function defaultNewBotDraft(roomId) {
    return {
      name: '',
      handle: '',
      folder: '人事与行政',
      modelRouteId: 'gw-deepseek',
      roomId: roomId || activeRoomId || '__new__',
      schedule: '工作日 09:30 自动巡检 · 触发时解析当前活动 Epoch'
    };
  }

  function getRoomDraft(roomId) {
    return (roomId && typeof roomDrafts[roomId] === 'string') ? roomDrafts[roomId] : '';
  }

  function formatNumber(n) {
    var num = Number(n) || 0;
    return num.toLocaleString('en-US');
  }

  function formatBudgetCompact(n) {
    var num = Number(n) || 0;
    if (num >= 1000 && num % 1000 === 0) return (num / 1000) + 'k';
    return formatNumber(num);
  }

  function formatMessageText(text) {
    return E(text).replace(/`([^`]+)`/g, '<code class="bots-inline-code">$1</code>');
  }

  function statusMeta(status) {
    var map = {
      running: { label: '值守中', dot: 'is-running', pill: 'is-green' },
      waiting: { label: '待批', dot: 'is-waiting', pill: 'is-amber' },
      idle: { label: '空闲', dot: 'is-idle', pill: 'is-blue' },
      paused: { label: '已暂停', dot: 'is-paused', pill: '' }
    };
    return map[status] || { label: status || '空闲', dot: 'is-idle', pill: '' };
  }

  function roomOnlineDotClass(memberBots, tickets, roomId) {
    var roomPending = (tickets || []).some(function (t) {
      return t.state === 'pending' && t.roomId === roomId;
    });
    if (roomPending) return 'is-waiting';
    var hasWaiting = memberBots.some(function (b) { return b.status === 'waiting'; });
    if (hasWaiting) return 'is-waiting';
    var hasRunning = memberBots.some(function (b) { return b.status === 'running'; });
    if (hasRunning) return 'is-running';
    var allPaused = memberBots.length > 0 && memberBots.every(function (b) { return b.status === 'paused'; });
    if (allPaused) return 'is-paused';
    return 'is-idle';
  }

  function roomChannelShortBadge(room) {
    var label = String((room && room.channelLabel) || '');
    if (label.indexOf('企微') >= 0) return { text: '企微已绑定', cls: '' };
    if (label.indexOf('飞书') >= 0) return { text: '飞书已绑定', cls: 'is-blue' };
    if (label.indexOf('钉钉') >= 0) return { text: '钉钉已绑定', cls: 'is-blue' };
    return { text: '通道已绑定', cls: '' };
  }

  function speakOrderShortLabel(order) {
    var map = {
      ordered: '顺序发言',
      'round-robin': '轮询发言',
      mention: '仅@提及'
    };
    return map[order] || '顺序发言';
  }

  function stopReasonMeta(reason) {
    var map = {
      completed: { label: '正常收口 (completed)', cls: 'is-green' },
      rounds: { label: '达最大轮数上限 (rounds)', cls: 'is-amber' },
      budget: { label: '达 Token 预算上限 (budget)', cls: 'is-rose' },
      silence: { label: '防复读静默收口 (silence)', cls: 'is-purple' }
    };
    return map[reason] || { label: reason || 'completed', cls: '' };
  }

  function channelKindLabel(kind) {
    var map = {
      dingtalk: '钉钉',
      wecom: '企微',
      feishu: '飞书',
      badge: '拾音工牌'
    };
    return map[kind] || kind || 'IM';
  }

  function gatewayStateLabel(state) {
    var map = {
      running: { label: '运行中 (running)', cls: 'is-green' },
      attached: { label: '已附着 (attached)', cls: 'is-blue' },
      stopped: { label: '已停止 (stopped)', cls: 'is-amber' },
      unavailable: { label: '端口冲突不可用 (unavailable)', cls: 'is-rose' }
    };
    return map[state] || { label: state || '未知', cls: '' };
  }

  function shortRoutePill(routeLabel) {
    var raw = String(routeLabel || '');
    if (raw.indexOf('直连回落') >= 0) return { label: '官方直连回落', cls: 'is-amber' };
    if (raw.indexOf('group/enterprise') >= 0) return { label: '网关 · 企业主力', cls: 'is-blue' };
    if (raw.indexOf('group/fast') >= 0) return { label: '网关 · 高性价比', cls: 'is-green' };
    if (raw.indexOf('group/intent') >= 0) return { label: '网关 · 意图分流', cls: 'is-purple' };
    if (raw.indexOf('auto/deepseek') >= 0) return { label: '网关 · 自动合组', cls: 'is-blue' };
    if (raw.indexOf('group/') === 0) return { label: '网关 · ' + raw.split(' ')[0].replace(/^group\//, ''), cls: 'is-blue' };
    if (raw.indexOf('deepseek') >= 0) return { label: '网关 · DeepSeek', cls: 'is-blue' };
    if (raw.indexOf('anthropic') >= 0 || raw.indexOf('claude') >= 0) return { label: '网关 · Claude', cls: 'is-purple' };
    if (raw.indexOf('responses') >= 0 || raw.indexOf('openai') >= 0) return { label: '网关 · GPT', cls: 'is-blue' };
    if (raw.indexOf('gemini') >= 0) return { label: '网关 · Gemini', cls: 'is-blue' };
    if (raw.indexOf('ollama') >= 0) return { label: '网关 · 本机 Ollama', cls: 'is-green' };
    return { label: raw || '网关 · Smart', cls: 'is-blue' };
  }

  function resolveBotRouteInfo(bot, gw) {
    var isDown = !gw || !gw.enabled || gw.state === 'stopped' || gw.state === 'unavailable';
    var groups = (gw && Array.isArray(gw.groups)) ? gw.groups : [];
    var routes = (gw && Array.isArray(gw.routes)) ? gw.routes : [];
    var group = groups.find(function (g) { return g.id === bot.modelRouteId; }) || null;
    var route = routes.find(function (r) { return r.id === bot.modelRouteId; }) || null;
    if (isDown) {
      return {
        isFallback: true,
        shortLabel: '官方直连回落',
        fullBadge: '官方直连回落 · deepseek-official',
        route: route
      };
    }
    if (group) {
      return {
        isFallback: false,
        shortLabel: group.id,
        fullBadge: group.id + ' · ' + (group.strategy || 'smart') + ' (' + (group.title || group.id) + ')',
        route: route
      };
    }
    if (route) {
      return {
        isFallback: false,
        shortLabel: route.id,
        fullBadge: route.id + (route.nativeMemory ? ' · ' + (route.memoryProtocol || 'framed-json-v1') : ' · ' + route.api),
        route: route
      };
    }
    return {
      isFallback: false,
      shortLabel: bot.modelRouteId || 'group/enterprise',
      fullBadge: (bot.modelRouteId || 'group/enterprise') + ' · smart',
      route: null
    };
  }

  function ensureSelection(fromUrl) {
    var state = V4.bots.getState();
    var bots = state.bots || [];
    var rooms = state.rooms || [];

    if (fromUrl) {
      var qp = new URLSearchParams(window.location.search);
      var qRoom = qp.get('room') || '';
      var qBot = qp.get('bot') || '';
      var matchedByRoom = qRoom ? rooms.find(function (r) { return r.id === qRoom; }) : null;
      var matchedByBot = qBot ? bots.find(function (b) { return b.id === qBot; }) : null;
      explicitBotInUrl = Boolean(matchedByBot);

      if (matchedByRoom) {
        activeRoomId = matchedByRoom.id;
        if (matchedByBot) {
          activeBotId = matchedByBot.id;
        } else if (!activeBotId || (matchedByRoom.members || []).indexOf(activeBotId) < 0) {
          activeBotId = '';
        }
      } else if (matchedByBot) {
        activeBotId = matchedByBot.id;
        var hostRoom = rooms.find(function (r) {
          return r.primaryBotId === matchedByBot.id || (r.members || []).indexOf(matchedByBot.id) >= 0;
        });
        if (hostRoom) activeRoomId = hostRoom.id;
      }
    }

    var room = rooms.find(function (r) { return r.id === activeRoomId; }) || rooms[0] || null;
    activeRoomId = room ? room.id : '';

    var bot = bots.find(function (b) { return b.id === activeBotId; }) || null;
    if (!bot && room) {
      bot = bots.find(function (b) { return b.id === room.primaryBotId; }) ||
        bots.find(function (b) { return (room.members || []).indexOf(b.id) >= 0; }) ||
        bots[0] || null;
    }
    activeBotId = bot ? bot.id : '';

    return { state: state, room: room, bot: bot };
  }

  function getPageTitle() {
    var sel = ensureSelection(!activeRoomId);
    return (sel && sel.room && sel.room.title) ? sel.room.title : '常驻值守协作';
  }

  function syncUrl(historyMode) {
    if (!isActiveOnCurrentPage()) return;
    try {
      var url = new URL(window.location.href);
      if (activeRoomId) url.searchParams.set('room', activeRoomId);
      else url.searchParams.delete('room');
      if (explicitBotInUrl && activeBotId) url.searchParams.set('bot', activeBotId);
      else url.searchParams.delete('bot');
      if (activeRoomId || activeBotId) {
        url.searchParams.delete('newBot');
      }
      if (historyMode === 'push') {
        if (url.href !== window.location.href) {
          window.history.pushState({ botsRoomId: activeRoomId, botsBotId: activeBotId }, '', url);
        }
      } else {
        window.history.replaceState({ botsRoomId: activeRoomId, botsBotId: activeBotId }, '', url);
      }
    } catch (ignoreUrl) {}
  }

  function setRightInspectorOpen(open) {
    if (window.DSH_APP && typeof window.DSH_APP.setRightPanelOpen === 'function') {
      window.DSH_APP.setRightPanelOpen(Boolean(open));
      return;
    }
    var appFrame = document.getElementById('app-frame');
    if (!appFrame) return;
    appFrame.classList.toggle('right-open', Boolean(open));
    document.body.classList.toggle('right-drawer-open', Boolean(open));
    document.querySelectorAll('[data-action="right-toggle"]').forEach(function (button) {
      button.setAttribute('aria-expanded', String(Boolean(open)));
      button.setAttribute('aria-controls', 'right-panel');
    });
  }

  function getSoulEditorValue(bot) {
    if (!bot) return '';
    if (soulSyncRev[bot.id] !== bot.soulRevision || typeof soulDrafts[bot.id] !== 'string') {
      soulDrafts[bot.id] = bot.soulText || '';
      soulSyncRev[bot.id] = bot.soulRevision;
    }
    return soulDrafts[bot.id];
  }

  function getMemoryEditorValue(bot) {
    if (!bot) return '';
    var storedHash = bot.lastWrittenMemoryHash || '';
    if (memorySyncHash[bot.id] !== storedHash || typeof memoryDrafts[bot.id] !== 'string') {
      memoryDrafts[bot.id] = bot.memoryMd || '';
      memorySyncHash[bot.id] = storedHash;
    }
    return memoryDrafts[bot.id];
  }

  function findTicket(tickets, ticketId) {
    if (!ticketId || !Array.isArray(tickets)) return null;
    return tickets.find(function (t) { return t.id === ticketId; }) || null;
  }

  /* 将 SOUL.md 解析为结构化章节（全量 HTML 转义） */
  function renderStructuredSoulHtml(markdown) {
    var lines = String(markdown || '').split('\n');
    var sections = [];
    var current = null;

    function ensureCurrent(defaultTitle) {
      if (!current) {
        current = { title: defaultTitle || '核心宪章', blocks: [] };
        sections.push(current);
      }
    }

    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) return;
      if (/^#{1,3}\s+/.test(line)) {
        var title = line.replace(/^#{1,3}\s+/, '').trim();
        if (/^SOUL\.md/i.test(title) && sections.length === 0) return;
        current = { title: title, blocks: [] };
        sections.push(current);
        return;
      }
      ensureCurrent('核心宪章');
      if (/^\d+\.\s+/.test(line)) {
        var olText = line.replace(/^\d+\.\s+/, '').trim();
        var lastOl = current.blocks[current.blocks.length - 1];
        if (!lastOl || lastOl.type !== 'ol') {
          lastOl = { type: 'ol', items: [] };
          current.blocks.push(lastOl);
        }
        lastOl.items.push(olText);
        return;
      }
      if (/^[-*•]\s+/.test(line)) {
        var ulText = line.replace(/^[-*•]\s+/, '').trim();
        var lastUl = current.blocks[current.blocks.length - 1];
        if (!lastUl || lastUl.type !== 'ul') {
          lastUl = { type: 'ul', items: [] };
          current.blocks.push(lastUl);
        }
        lastUl.items.push(ulText);
        return;
      }
      current.blocks.push({ type: 'p', text: line });
    });

    if (!sections.length) {
      return '<div class="bots-soul-section"><h4>SOUL.md</h4><p>点击此处即可编写 Bot 职责、工作规则与安全边界。</p></div>';
    }

    return sections.map(function (sec) {
      var inner = sec.blocks.map(function (blk) {
        if (blk.type === 'ol') {
          return '<ol class="bots-soul-list is-ordered">' + blk.items.map(function (it) {
            return '<li>' + formatMessageText(it) + '</li>';
          }).join('') + '</ol>';
        }
        if (blk.type === 'ul') {
          return '<ul class="bots-soul-list">' + blk.items.map(function (it) {
            return '<li>' + formatMessageText(it) + '</li>';
          }).join('') + '</ul>';
        }
        return '<p>' + formatMessageText(blk.text) + '</p>';
      }).join('');
      return '<section class="bots-soul-section"><h4>' + E(sec.title) + '</h4>' + inner + '</section>';
    }).join('');
  }

  /* =========================================================================
   * 审批工单卡与群聊消息渲染
   * ========================================================================= */
  function renderTicketCard(tk) {
    if (!tk) return '';
    var isPending = tk.state === 'pending';
    var isApproved = tk.state === 'approved';
    var isBusy = Boolean(inflightTickets[tk.id]);
    var cleanTitle = String(tk.title || '').replace(/^\[Bot工单\]\s*/, '');
    var statusPill = isPending
      ? '<span class="bots-pill is-green"><span class="bots-dot is-running" aria-hidden="true"></span>会话锁已释放</span>'
      : isApproved
        ? '<span class="bots-pill is-green">' + I('check-outline', 12) + '已批准执行</span>'
        : '<span class="bots-pill is-rose">' + I('close-outline', 12) + '已驳回</span>';
    var subtitle = isPending
      ? (E(tk.target || '') + ' · 待你批准后由宿主安全执行')
      : (E(tk.resultRef || '') + (tk.decisionAt ? (' · ' + E(tk.decisionAt)) : ''));

    return '<div class="bots-ticket-card ' + (isApproved ? 'is-approved' : tk.state === 'rejected' ? 'is-rejected' : 'is-pending') + '" data-ticket-card="' + E(tk.id) + '">' +
      '<div class="bots-ticket-head">' +
        '<span class="bots-ticket-icon" aria-hidden="true">' + I(isPending ? 'shield-outline' : isApproved ? 'check-outline' : 'close-outline', 17) + '</span>' +
        '<div class="bots-ticket-copy">' +
          '<div class="bots-ticket-title-row">' +
            '<span class="bots-ticket-title">' + (isPending ? '待我确认 · ' : '') + E(cleanTitle) + '</span>' +
            statusPill +
          '</div>' +
          '<div class="bots-ticket-sub">' + subtitle + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="bots-ticket-actions">' +
        '<a class="bots-btn bots-btn-workbench" href="workbench.html">' + (isPending ? '在待我确认处理 →' : '在待我确认查看 →') + '</a>' +
        (isPending
          ? '<button type="button" class="bots-btn bots-btn-blue bots-btn-approve" data-bots-action="approve-ticket" data-ticket-id="' + E(tk.id) + '"' + (isBusy ? ' disabled' : '') + '>立即批准</button>' +
            '<button type="button" class="bots-btn bots-btn-danger bots-btn-sm" data-bots-action="reject-ticket" data-ticket-id="' + E(tk.id) + '"' + (isBusy ? ' disabled' : '') + '>驳回</button>'
          : '<span class="bots-pill">' + I('shield-outline', 11) + 'CAS 幂等锁已固化</span>') +
      '</div>' +
    '</div>';
  }

  function renderMessage(msg, tickets, gw) {
    if (msg.role === 'system') {
      return '<article class="bots-msg bots-msg-system">' +
        '<div class="bots-system-card">' +
          '<div class="bots-system-head">' +
            I('refresh-outline', 13) +
            '<span>' + E(msg.author || 'Epoch 调度器') + '</span>' +
            '<span class="bots-pill is-purple bots-mono">Epoch #' + E(msg.epochNo || 1) + ' · ' + E(msg.sessionId || '') + '</span>' +
            '<span class="bots-msg-time">' + E(msg.time || '') + '</span>' +
          '</div>' +
          '<div class="bots-system-text">' + formatMessageText(msg.text || '') + '</div>' +
        '</div>' +
      '</article>';
    }

    if (msg.role === 'user') {
      return '<article class="bots-msg bots-msg-user">' +
        '<div class="bots-user-meta">' +
          '<span>' + E(msg.author || '你（负责人）') + '</span>' +
          '<span class="bots-mono">Epoch #' + E(msg.epochNo || 1) + '</span>' +
          '<span>' + E(msg.time || '') + '</span>' +
        '</div>' +
        '<div class="bots-user-bubble">' + formatMessageText(msg.text || '') + '</div>' +
      '</article>';
    }

    if (msg.role === 'receipt') {
      var isRejected = msg.decision === 'rejected';
      return '<article class="bots-msg bots-msg-receipt">' +
        '<div class="bots-receipt' + (isRejected ? ' is-rejected' : '') + '">' +
          '<div class="bots-receipt-head">' +
            '<span class="bots-receipt-title">' + I(isRejected ? 'close-outline' : 'check-outline', 14) + E(msg.author || '宿主执行器 · agent.followup') + '</span>' +
            '<span class="bots-msg-time">' + (msg.ticketId ? E(msg.ticketId) + ' · ' : '') + E(msg.time || '') + '</span>' +
          '</div>' +
          '<div class="bots-receipt-body">' + formatMessageText(msg.text || '') + '</div>' +
        '</div>' +
      '</article>';
    }

    // role === 'bot'
    var gwDown = !gw || !gw.enabled || gw.state === 'stopped' || gw.state === 'unavailable';
    var routeBadge = gwDown ? { label: '官方直连回落', cls: 'is-amber' } : shortRoutePill(msg.routeLabel);
    var ticket = msg.ticketId ? findTicket(tickets, msg.ticketId) : null;

    return '<article class="bots-msg bots-msg-bot">' +
      '<button type="button" class="bots-msg-avatar-btn" data-bots-action="inspect-bot" data-bot-id="' + E(msg.botId || '') + '" title="在右侧值守检查器查看 ' + E(msg.author || 'Bot') + '">' +
        D.fish(34) +
      '</button>' +
      '<div class="bots-msg-col">' +
        '<div class="bots-msg-meta">' +
          '<button type="button" class="bots-msg-author-link" data-bots-action="inspect-bot" data-bot-id="' + E(msg.botId || '') + '">' + E(msg.author || 'Bot') + '</button>' +
          '<span class="bots-pill is-blue bots-mono">SOUL v' + E(msg.soulRevision || 1) + '</span>' +
          '<span class="bots-pill ' + routeBadge.cls + '" title="' + E(msg.routeLabel || '') + '">' + E(routeBadge.label) + '</span>' +
          '<span class="bots-msg-time">' + E(msg.time || '') + '</span>' +
        '</div>' +
        '<div class="bots-bot-bubble">' +
          '<div class="bots-msg-body">' + formatMessageText(msg.text || '') + '</div>' +
          (ticket ? renderTicketCard(ticket) : '') +
        '</div>' +
      '</div>' +
    '</article>';
  }

  /* =========================================================================
   * 统一中栏会话画布 (renderUnifiedCanvas)
   * ========================================================================= */
  function renderEpochHistoryPopover(sortedEpochs) {
    if (!epochHistoryOpen) return '';
    return '<div class="bots-popover" data-bots-popover role="dialog" aria-label="Epoch 历史记录">' +
      '<div class="bots-popover-head">' +
        '<h4>Epoch 历史（共 ' + sortedEpochs.length + ' 期）</h4>' +
        '<button type="button" class="bots-btn bots-btn-sm" data-bots-action="toggle-epoch-history">收起</button>' +
      '</div>' +
      '<div class="bots-popover-note">所有 <code class="bots-inline-code">bot-ep-*</code> 会话已通过 <code class="bots-inline-code">isBotSession()</code> 从「最近办过的事」物理隔离；轮转后定时巡检与审批回执自动投递至当前活动 Epoch。</div>' +
      '<div class="bots-epoch-list">' +
        sortedEpochs.map(function (ep) {
          var isAct = ep.state === 'active';
          return '<div class="bots-epoch-row' + (isAct ? ' is-active' : '') + '">' +
            '<div class="bots-epoch-row-top">' +
              '<span class="bots-pill ' + (isAct ? 'is-green' : '') + '">' + (isAct ? '当前活动' : '已轮转归档') + '</span>' +
              '<span class="bots-mono">Epoch #' + E(ep.epochNo) + ' · ' + E(ep.sessionId) + '</span>' +
            '</div>' +
            '<div class="bots-epoch-row-summary">' + E(ep.openedAt || '') + (ep.closedAt ? (' → ' + E(ep.closedAt)) : '') + ' · ' + E(ep.turnCount || 0) + ' 轮</div>' +
            '<div class="bots-epoch-row-summary">' + E(ep.summary || '') + '</div>' +
          '</div>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderRoomPolicyPopover(room) {
    if (!roomPolicyOpen || !room) return '';
    var stopMeta = stopReasonMeta(room.lastStopReason);
    var speakOrderOptions = [
      ['ordered', '顺序'],
      ['round-robin', '轮询'],
      ['mention', '仅@提及']
    ];
    var roundOptions = [1, 2, 3, 4, 5].map(function (n) {
      return '<option value="' + n + '"' + (Number(room.maxRounds || 3) === n ? ' selected' : '') + '>' + n + ' 轮</option>';
    }).join('');

    return '<div class="bots-popover" data-bots-popover role="dialog" aria-label="房间协作治理设置">' +
      '<div class="bots-popover-head">' +
        '<h4>房间防循环与单写者治理</h4>' +
        '<button type="button" class="bots-btn bots-btn-sm" data-bots-action="toggle-room-policy">完成</button>' +
      '</div>' +
      '<div class="bots-gov-field">' +
        '<span class="bots-gov-label">Bot 发言顺序</span>' +
        '<div class="bots-seg" role="group" aria-label="发言顺序">' +
          speakOrderOptions.map(function (opt) {
            var isAct = (room.speakOrder || 'ordered') === opt[0];
            return '<button type="button" class="bots-seg-btn' + (isAct ? ' is-active' : '') + '" data-bots-action="set-speak-order" data-value="' + opt[0] + '" aria-pressed="' + String(isAct) + '">' + opt[1] + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="bots-gov-field">' +
        '<label class="bots-gov-label" for="bots-max-rounds-select">单次触发最大轮数</label>' +
        '<select id="bots-max-rounds-select" class="bots-gov-select" data-bots-select="max-rounds">' + roundOptions + '</select>' +
      '</div>' +
      '<div class="bots-gov-field">' +
        '<span class="bots-gov-label">末次收敛状态</span>' +
        '<div><span class="bots-pill ' + stopMeta.cls + '">' + E(stopMeta.label) + '</span></div>' +
      '</div>' +
      '<div class="bots-popover-note">绑定通道：' + E(room.channelLabel || '') + (room.externalRoomId ? (' · <code class="bots-inline-code">' + E(room.externalRoomId) + '</code>') : '') + '</div>' +
    '</div>';
  }

  function renderUnifiedCanvas(fromUrl) {
    var shouldReadUrl = fromUrl !== false;
    var sel = ensureSelection(shouldReadUrl);
    var state = sel.state;
    var room = sel.room;
    var bot = sel.bot;
    var gw = V4.gateway ? V4.gateway.get() : null;

    renderedRoomId = room ? room.id : '';
    renderedBotId = bot ? bot.id : '';

    if (!room) {
      return '<section class="chat-page bots-unified-page" data-bots-console data-rendered-room-id="" data-rendered-bot-id="' + E(renderedBotId) + '">' +
        '<div class="empty-state">' +
          '<h2>暂无常驻值守协作间</h2>' +
          '<p>可点击左侧新建常驻 Bot，或选择一个已有协作间开始值守协作。</p>' +
          '<button type="button" class="bots-cta-primary" data-bots-action="open-new-bot">' + I('plus-outline', 14) + '<span>新建常驻 Bot</span></button>' +
        '</div>' +
        renderNewBotModal(state, gw) +
      '</section>';
    }

    var bots = state.bots || [];
    var tickets = state.tickets || [];
    var memberBots = (room.members || []).map(function (bid) {
      return bots.find(function (b) { return b.id === bid; });
    }).filter(Boolean);

    var roomEpochs = (state.epochs || []).filter(function (e) { return e.roomId === room.id; });
    var activeEp = roomEpochs.find(function (e) { return e.state === 'active'; }) || roomEpochs[roomEpochs.length - 1] || null;
    var sortedEpochs = roomEpochs.slice().sort(function (a, b) { return (b.epochNo || 0) - (a.epochNo || 0); });

    var budgetPct = room.tokenBudget ? Math.min(100, Math.round(((room.usedTokens || 0) / room.tokenBudget) * 100)) : 0;
    var budgetCls = budgetPct >= 90 ? 'is-danger' : budgetPct >= 75 ? 'is-warn' : '';
    var chBadge = roomChannelShortBadge(room);
    var dotCls = roomOnlineDotClass(memberBots, tickets, room.id);

    var appFrameEl = document.getElementById('app-frame');
    var isRightOpen = Boolean(appFrameEl && appFrameEl.classList.contains('right-open'));

    return '<section class="chat-page bots-unified-page" data-bots-console data-rendered-room-id="' + E(renderedRoomId) + '" data-rendered-bot-id="' + E(renderedBotId) + '">' +
      '<header class="chat-header bots-unified-header">' +
        '<div class="bots-u-head-top">' +
          '<div class="bots-u-head-left">' +
            '<span class="bots-dot ' + dotCls + '" aria-hidden="true"></span>' +
            '<h1 class="bots-u-title" title="' + E(room.title) + '">' + E(room.title) + '</h1>' +
            '<span class="bots-channel-badge ' + chBadge.cls + '" title="' + E((room.channelLabel || '') + (room.externalRoomId ? ' · ' + room.externalRoomId : '')) + '">' +
              I('check-circle-outline', 12) + '<span>' + E(chBadge.text) + '</span>' +
            '</span>' +
          '</div>' +
          '<div class="bots-u-head-actions">' +
            (activeEp
              ? '<button type="button" class="bots-head-btn" data-bots-action="toggle-epoch-history" aria-expanded="' + String(epochHistoryOpen) + '" title="点击查看当前房间 Epoch 历史（' + E(activeEp.sessionId) + '）">' +
                  '<span class="bots-dot is-running" aria-hidden="true"></span>' +
                  '<span>Epoch #' + E(activeEp.epochNo) + ' · 运行中</span>' +
                  I('chevron-down-outline', 12) +
                '</button>'
              : '') +
            '<button type="button" class="bots-head-btn" data-bots-action="rotate-epoch" title="轮转新 Epoch 并重置房间 Token 预算">' +
              I('refresh-outline', 13) + '<span>轮转新 Epoch</span>' +
            '</button>' +
            '<button type="button" class="bots-head-btn bots-head-icon-btn" data-bots-action="toggle-room-policy" aria-expanded="' + String(roomPolicyOpen) + '" aria-label="房间治理" title="房间防循环与单写者治理">' +
              I('sliders-two-outline', 14) +
            '</button>' +
            '<button type="button" class="bots-u-inspector-btn" data-action="right-toggle" aria-controls="right-panel" aria-expanded="' + String(isRightOpen) + '" title="切换右侧值守检查器">' +
              I('shield-outline', 14) + '<span>值守检查器</span>' +
            '</button>' +
          '</div>' +
          renderEpochHistoryPopover(sortedEpochs) +
          renderRoomPolicyPopover(room) +
        '</div>' +
        '<div class="bots-u-gov-strip">' +
          '<div class="bots-u-members" aria-label="房间常驻成员">' +
            memberBots.map(function (b) {
              var isSel = b.id === activeBotId;
              var isPaused = b.status === 'paused';
              return '<button type="button" class="bots-member-chip' + (isSel ? ' is-selected' : '') + (isPaused ? ' is-paused' : '') + '" data-bots-action="inspect-bot" data-bot-id="' + E(b.id) + '" title="点击在右侧值守检查器查看 ' + E(b.name) + '">' +
                '<span class="bots-chip-avatar" aria-hidden="true">' + D.fish(20) + '</span>' +
                '<span>' + E(b.handle) + '</span>' +
                '<span class="bots-member-rev bots-mono">v' + E(b.soulRevision || 1) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
          '<button type="button" class="bots-u-budget-btn" data-bots-action="toggle-room-policy" aria-expanded="' + String(roomPolicyOpen) + '" title="点击调整发言顺序、最大轮数与收敛策略">' +
            '<span class="bots-u-budget-text">' +
              E(speakOrderShortLabel(room.speakOrder)) + ' · 最多 ' + E(room.maxRounds || 3) + ' 轮 · ' +
              formatNumber(room.usedTokens || 0) + ' / ' + formatBudgetCompact(room.tokenBudget || 20000) + ' Token' +
            '</span>' +
            '<span class="bots-u-budget-track" role="progressbar" aria-label="房间 Token 预算进度" aria-valuemin="0" aria-valuemax="' + E(room.tokenBudget || 20000) + '" aria-valuenow="' + E(room.usedTokens || 0) + '">' +
              '<span class="' + budgetCls + '" style="width:' + Math.max(budgetPct, room.usedTokens ? 4 : 0) + '%"></span>' +
            '</span>' +
          '</button>' +
        '</div>' +
      '</header>' +

      '<div class="chat-transcript bots-timeline" data-bots-timeline role="log" aria-label="群聊消息时间线">' +
        (room.messages || []).map(function (msg) { return renderMessage(msg, tickets, gw); }).join('') +
      '</div>' +

      '<div class="chat-composer-dock bots-unified-dock">' +
        '<form class="composer bots-composer-card" data-bots-composer-form>' +
          '<textarea class="composer-input bots-composer-input" data-bots-input rows="1" aria-label="发送群聊消息" placeholder="在协作间发消息，或 @Bot 指派任务…">' + E(getRoomDraft(room.id)) + '</textarea>' +
          '<div class="bots-composer-foot">' +
            '<div class="bots-quick-chips">' +
              '<button type="button" class="bots-quick-chip" data-bots-action="mention-bot"><span>@ 选择 Bot</span></button>' +
              '<button type="button" class="bots-quick-chip" data-bots-action="demo-ticket" title="发起非阻塞审批工单 (bot_request_action)">' + I('shield-outline', 12) + '<span>外发工单</span></button>' +
              '<button type="button" class="bots-quick-chip" data-bots-action="demo-chat">' + I('sparkle', 12) + '<span>总结本轮</span></button>' +
              '<button type="button" class="bots-quick-chip" data-bots-action="demo-next-step">' + I('checklist-outline', 12) + '<span>安排下一步</span></button>' +
            '</div>' +
            '<button type="submit" class="bots-send-circle" aria-label="发送消息" title="发送消息（Enter）">' +
              I('paper-plane-outline', 15) +
            '</button>' +
          '</div>' +
        '</form>' +
        '<div class="chat-stats bots-u-stats">' +
          '<span>已按 Epoch 物理隔离 · 不混入「最近办过的事」</span>' +
          '<span>支持随时打开右侧「值守检查器」热更新规则与私有记忆</span>' +
        '</div>' +
      '</div>' +

      renderNewBotModal(state, gw) +
    '</section>';
  }

  /* =========================================================================
   * 自适应右侧值守检查器（渲染进共享 #right-panel）
   * ========================================================================= */
  function renderInspectorSoulTab(bot) {
    var draft = getSoulEditorValue(bot);
    var banner = '<div class="bots-status-banner">' +
      '<span class="bots-status-banner-main">' +
        I('sparkle', 14) +
        '<span>SOUL v' + E(bot.soulRevision || 1) + ' · 同 Epoch 热更新就绪</span>' +
      '</span>' +
      '<button type="button" class="bots-banner-toggle" data-bots-action="toggle-soul-edit">' +
        (soulEditMode ? '返回预览' : '编辑') +
      '</button>' +
    '</div>';

    if (soulEditMode) {
      return banner +
        '<div class="bots-soul-edit-hint">' +
          '<span>正在编辑 ' + E(bot.name) + ' · 同 Epoch 下一步生效</span>' +
          '<button type="button" class="bots-btn bots-btn-sm" data-bots-action="append-soul-sample">' + I('plus-outline', 12) + '<span>追加示例条款</span></button>' +
        '</div>' +
        '<textarea class="bots-code-editor" data-bots-soul-editor rows="13" aria-label="编辑 SOUL.md">' + E(draft) + '</textarea>';
    }

    return banner +
      '<div class="bots-soul-doc" data-bots-action="enter-soul-edit" title="点击进入 SOUL.md 源码编辑模式">' +
        renderStructuredSoulHtml(draft) +
      '</div>';
  }

  function renderInspectorMemoryTab(bot) {
    var draft = getMemoryEditorValue(bot);
    var memPath = (bot.homeRef || ('$DSH_HOME/bots/' + bot.id + '/')) + 'MEMORY.md';
    var probe = memoryProbeNotice[bot.id] || null;
    return '<div class="bots-status-banner is-amber">' +
        '<span class="bots-status-banner-main">' +
          I('shield-outline', 14) +
          '<span>私有隔离 · 不入企业记忆</span>' +
        '</span>' +
        '<span class="bots-mono bots-hash-tag">' + E(bot.lastWrittenMemoryHash || '—') + '</span>' +
      '</div>' +
      '<div class="bots-path-box" title="宿主隔离路径">' + E(memPath) + '</div>' +
      '<textarea class="bots-code-editor" data-bots-memory-editor rows="10" aria-label="编辑 Bot 私有 MEMORY.md">' + E(draft) + '</textarea>' +
      (probe
        ? '<div class="bots-callout ' + (probe.noop ? 'is-green' : '') + '">' + E(probe.text) + '</div>'
        : '<div class="bots-callout">当系统投影写回与 <code class="bots-inline-code">lastWrittenMemoryHash</code> 相同的内容时，自动返回 <code class="bots-inline-code">noop: true</code> 防止文件监听回声循环。</div>');
  }

  function renderInspectorChannelTab(bot, room, gw) {
    var channels = Array.isArray(bot.channels) ? bot.channels : [];
    var routeInfo = resolveBotRouteInfo(bot, gw);
    var gwState = gatewayStateLabel(gw ? gw.state : 'stopped');
    var activeEp = room ? V4.bots.getActiveEpoch(room.id) : null;
    var route = routeInfo.route;

    return '<section class="bots-info-card" aria-label="外部 IM 通道绑定">' +
        '<div class="bots-info-card-head">' +
          '<h4>外部 IM 通道绑定</h4>' +
          '<span class="bots-pill">' + channels.length + ' 条</span>' +
        '</div>' +
        '<div class="bots-channel-list">' +
          (channels.length
            ? channels.map(function (ch) {
                var isProactive = ch.mode === 'proactive';
                return '<div class="bots-channel-row">' +
                  '<div class="bots-channel-row-top">' +
                    '<strong>' + E(ch.label) + '</strong>' +
                    '<span class="bots-pill">' + E(channelKindLabel(ch.kind)) + '</span>' +
                  '</div>' +
                  '<div>' +
                    '<span class="bots-pill ' + (isProactive ? 'is-amber' : 'is-blue') + '">' +
                      (isProactive ? 'proactive · 主动外发需审批' : 'replies · 仅被动回复') +
                    '</span>' +
                  '</div>' +
                '</div>';
              }).join('')
            : '<div class="bots-kv-key">尚未绑定外部 IM 通道</div>') +
        '</div>' +
      '</section>' +

      '<section class="bots-info-card" aria-label="定时调度与 Worktree">' +
        '<div class="bots-info-card-head">' +
          '<h4>定时巡检与工作目录</h4>' +
          '<span class="bots-pill is-purple">动态 Epoch</span>' +
        '</div>' +
        '<div class="bots-kv-list">' +
          '<div class="bots-kv-row">' +
            '<span class="bots-kv-key">巡检计划</span>' +
            '<span class="bots-kv-val">' + E(bot.schedule || '仅按需触发') + '</span>' +
          '</div>' +
          '<div class="bots-kv-row">' +
            '<span class="bots-kv-key">活动 Epoch</span>' +
            '<span class="bots-kv-val bots-mono">' + E(activeEp ? activeEp.sessionId : '动态解析') + '</span>' +
          '</div>' +
          '<div class="bots-kv-row">' +
            '<span class="bots-kv-key">Git Worktree</span>' +
            '<span class="bots-kv-val bots-mono">' + E(bot.worktree || '无独立代码 Worktree') + '</span>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="bots-info-card" aria-label="模型网关路由">' +
        '<div class="bots-info-card-head">' +
          '<h4>模型网关路由</h4>' +
          '<span class="bots-pill ' + gwState.cls + '">' + E(gwState.label) + '</span>' +
        '</div>' +
        (routeInfo.isFallback
          ? '<div class="bots-callout is-warn">当前本地网关未就绪，已自动启用<strong>官方直连回落</strong>（<code class="bots-inline-code">deepseek-official</code>）。' +
              (gw && gw.lastError ? (' ' + E(gw.lastError)) : '') +
            '</div>'
          : '') +
        '<div class="bots-kv-list">' +
          '<div class="bots-kv-row">' +
            '<span class="bots-kv-key">网关地址</span>' +
            '<span class="bots-kv-val bots-mono">' + E((gw && gw.origin) || 'http://localhost:3425') + '</span>' +
          '</div>' +
          '<div class="bots-kv-row">' +
            '<span class="bots-kv-key">生效路由</span>' +
            '<span class="bots-kv-val bots-mono">' + E(routeInfo.fullBadge) + '</span>' +
          '</div>' +
          (route
            ? '<div class="bots-kv-row"><span class="bots-kv-key">上游模型</span><span class="bots-kv-val bots-mono">' + E(route.modelId) + '</span></div>' +
              '<div class="bots-kv-row"><span class="bots-kv-key">配额与延迟</span><span class="bots-kv-val bots-mono">余 ' + E(route.quotaLeft) + '% · ' + E(route.latencyMs) + 'ms</span></div>'
            : '') +
        '</div>' +
      '</section>';
  }

  function renderRightPanelMarkup() {
    var sel = ensureSelection(false);
    var state = sel.state;
    var room = sel.room;
    var bot = sel.bot;
    var gw = V4.gateway ? V4.gateway.get() : null;

    renderedBotId = bot ? bot.id : '';

    if (!bot) {
      return {
        ariaLabel: '值守检查器',
        headerHtml: '<div class="bots-rp-head-main"><span class="bots-rp-title">值守检查器</span></div>' +
          '<div class="bots-rp-head-actions">' +
            '<button class="icon-button" type="button" title="关闭值守检查器" aria-label="关闭值守检查器" data-action="right-toggle" aria-controls="right-panel">' + I('x', 16) + '</button>' +
          '</div>',
        tabsHtml: '',
        bodyHtml: '<div class="bots-rp-empty"><strong>未选中 Bot</strong><p>点击左侧或协作间中的 Bot 以检视 SOUL.md、MEMORY.md 与通道配置。</p></div>',
        footerHtml: '',
        botId: '',
        roomId: room ? room.id : ''
      };
    }

    var sm = statusMeta(bot.status);
    var isPaused = bot.status === 'paused';
    var tkCount = (state.tickets || []).filter(function (t) {
      return t.state === 'pending' && t.botId === bot.id;
    }).length;
    var showPending = !isPaused && tkCount > 0;
    var pillLabel = showPending ? '待批' : sm.label;
    var pillCls = showPending ? 'is-amber' : sm.pill;
    var dotCls = showPending ? 'is-waiting' : sm.dot;

    var headerHtml = '<div class="bots-rp-head-main">' +
      '<span class="bots-dot ' + dotCls + '" aria-hidden="true"></span>' +
      '<span class="bots-rp-title" title="' + E(bot.name) + '">' + E(bot.name) + '</span>' +
      '<span class="bots-pill bots-pill-xs ' + pillCls + '">' + E(pillLabel) + '</span>' +
    '</div>' +
    '<div class="bots-rp-head-actions">' +
      '<button type="button" class="bots-rp-toggle-btn' + (isPaused ? ' is-paused' : '') + '" data-bots-action="toggle-bot" data-bot-id="' + E(bot.id) + '" title="' + (isPaused ? '恢复值守运行' : '暂停值守运行') + '">' +
        I(isPaused ? 'play-outline' : 'pause-outline', 13) +
        '<span>' + (isPaused ? '恢复' : '暂停') + '</span>' +
      '</button>' +
      '<button class="icon-button" type="button" title="关闭值守检查器" aria-label="关闭值守检查器" data-action="right-toggle" aria-controls="right-panel">' + I('x', 16) + '</button>' +
    '</div>';

    var tabDefs = [
      ['soul', 'SOUL.md'],
      ['memory', 'MEMORY.md'],
      ['channel', '通道与定时']
    ];
    var tabsHtml = tabDefs.map(function (t) {
      var isAct = inspectorTab === t[0];
      return '<button type="button" role="tab" aria-selected="' + String(isAct) + '" class="bots-rp-tab' + (isAct ? ' is-active' : '') + '" data-bots-action="inspector-tab" data-tab="' + t[0] + '">' + t[1] + '</button>';
    }).join('');

    var roomMembers = room
      ? (room.members || []).map(function (bid) {
          return (state.bots || []).find(function (b) { return b.id === bid; });
        }).filter(Boolean)
      : [];
    var switcherHtml = roomMembers.length > 1
      ? '<div class="bots-rp-switcher" role="group" aria-label="切换检视目标">' +
          roomMembers.map(function (m) {
            var isCur = m.id === bot.id;
            return '<button type="button" class="bots-rp-switch-chip' + (isCur ? ' is-active' : '') + '" data-bots-action="inspect-bot" data-bot-id="' + E(m.id) + '" aria-pressed="' + String(isCur) + '">' +
              E(m.handle || m.name) +
            '</button>';
          }).join('') +
        '</div>'
      : '';

    var tabBodyHtml = inspectorTab === 'memory'
      ? renderInspectorMemoryTab(bot)
      : inspectorTab === 'channel'
        ? renderInspectorChannelTab(bot, room, gw)
        : renderInspectorSoulTab(bot);

    var footerHtml = '';
    if (inspectorTab === 'soul') {
      footerHtml = '<button type="button" class="bots-cta-primary bots-cta-full" data-bots-action="save-soul">保存并热更新</button>';
    } else if (inspectorTab === 'memory') {
      footerHtml = '<button type="button" class="bots-cta-primary bots-cta-full" data-bots-action="save-memory">保存人工编辑</button>' +
        '<button type="button" class="bots-btn bots-btn-full" data-bots-action="sim-memory-projection">' + I('refresh-outline', 13) + '<span>模拟系统投影回写（验防回声 noop）</span></button>';
    } else {
      footerHtml = '<a class="bots-cta-primary bots-cta-full" href="settings.html?tab=models">' + I('settings-outline', 14) + '<span>前往模型路由设置 →</span></a>';
    }

    return {
      ariaLabel: '值守检查器：' + bot.name,
      headerHtml: headerHtml,
      tabsHtml: tabsHtml,
      bodyHtml: switcherHtml + tabBodyHtml,
      footerHtml: footerHtml,
      botId: bot.id,
      roomId: room ? room.id : ''
    };
  }

  function syncRightPanel() {
    if (!isActiveOnCurrentPage()) return false;
    var panel = document.getElementById('right-panel');
    if (!panel) return false;

    var prevBotId = panel.dataset.renderedBotId || '';
    var prevTab = panel.dataset.renderedInspectorTab || '';
    var bodyEl = panel.querySelector('#right-content');
    var prevScrollTop = bodyEl ? bodyEl.scrollTop : 0;

    var markup = renderRightPanelMarkup();
    var keepScroll = prevBotId === (markup.botId || '') && prevTab === inspectorTab;

    panel.setAttribute('aria-label', markup.ariaLabel || '值守检查器');
    panel.dataset.renderedBotId = markup.botId || '';
    panel.dataset.renderedRoomId = markup.roomId || '';
    panel.dataset.renderedInspectorTab = inspectorTab;
    panel.classList.add('is-bots-inspector');

    var headerEl = panel.querySelector('.right-header');
    if (headerEl) headerEl.innerHTML = markup.headerHtml;

    var tabsEl = panel.querySelector('.right-tabs');
    if (tabsEl) {
      tabsEl.setAttribute('role', 'tablist');
      tabsEl.setAttribute('aria-label', '值守检查器视图');
      tabsEl.innerHTML = markup.tabsHtml;
    }

    if (bodyEl) {
      bodyEl.innerHTML = markup.bodyHtml;
      bodyEl.scrollTop = keepScroll ? prevScrollTop : 0;
    }

    var footerEl = panel.querySelector('#right-footer');
    if (!footerEl) {
      footerEl = document.createElement('footer');
      footerEl.id = 'right-footer';
      footerEl.className = 'right-footer';
      panel.appendChild(footerEl);
    }
    footerEl.innerHTML = markup.footerHtml || '';
    footerEl.hidden = !markup.footerHtml;

    return true;
  }

  /* =========================================================================
   * 新建常驻值守智能体弹窗
   * ========================================================================= */
  function renderNewBotModal(state, gw) {
    if (!newBotModalOpen) return '';
    var rooms = state.rooms || [];
    var routes = (gw && Array.isArray(gw.routes) && gw.routes.length)
      ? gw.routes
      : [{ id: 'gw-deepseek', label: 'DeepSeek 官方路由' }];
    var draft = newBotDraft || defaultNewBotDraft(activeRoomId);
    var folders = ['人事与行政', '商城与客诉', '研发与运维', '财务与法务'];

    return '<div class="bots-modal-backdrop" data-bots-modal-backdrop>' +
      '<div class="bots-modal" data-bots-modal role="dialog" aria-modal="true" aria-labelledby="bots-new-modal-title">' +
        '<div class="bots-modal-head">' +
          '<h3 id="bots-new-modal-title">新建常驻值守 Bot</h3>' +
          '<button type="button" class="icon-button" data-bots-action="close-new-bot" aria-label="关闭弹窗">' + I('close-outline', 16) + '</button>' +
        '</div>' +
        (newBotError ? '<div class="bots-modal-error" role="alert">' + E(newBotError) + '</div>' : '') +
        '<form data-bots-new-form class="bots-field bots-modal-form">' +
          '<div class="bots-modal-grid">' +
            '<div class="bots-field">' +
              '<label for="nb-name">Bot 名称</label>' +
              '<input id="nb-name" name="name" type="text" required placeholder="例如：财务报销值守 Bot" value="' + E(draft.name || '') + '">' +
            '</div>' +
            '<div class="bots-field">' +
              '<label for="nb-handle">@ 召唤名（全员唯一）</label>' +
              '<input id="nb-handle" name="handle" type="text" placeholder="例如：@报销值守" value="' + E(draft.handle || '') + '">' +
            '</div>' +
          '</div>' +
          '<div class="bots-modal-grid">' +
            '<div class="bots-field">' +
              '<label for="nb-folder">所属分组</label>' +
              '<select id="nb-folder" name="folder">' +
                folders.map(function (f) {
                  return '<option value="' + E(f) + '"' + (draft.folder === f ? ' selected' : '') + '>' + E(f) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div class="bots-field">' +
              '<label for="nb-route">模型路由</label>' +
              '<select id="nb-route" name="modelRouteId">' +
                ((gw && Array.isArray(gw.groups) && gw.groups.length)
                  ? '<optgroup label="路由组（推荐 · 自动故障改道）">' + gw.groups.filter(function (g) { return !g.hidden; }).map(function (g) {
                      return '<option value="' + E(g.id) + '"' + (draft.modelRouteId === g.id ? ' selected' : '') + '>' + E(g.title + ' (' + g.id + ')') + '</option>';
                    }).join('') + '</optgroup>'
                  : '') +
                '<optgroup label="协议直连路由">' + routes.map(function (r) {
                  return '<option value="' + E(r.id) + '"' + (draft.modelRouteId === r.id ? ' selected' : '') + '>' + E(r.label || r.id) + '</option>';
                }).join('') + '</optgroup>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="bots-field">' +
            '<label for="nb-room">加入协作房间</label>' +
            '<select id="nb-room" name="roomId">' +
              rooms.map(function (r) {
                return '<option value="' + E(r.id) + '"' + (draft.roomId === r.id ? ' selected' : '') + '>加入「' + E(r.title) + '」</option>';
              }).join('') +
              '<option value="__new__"' + (draft.roomId === '__new__' ? ' selected' : '') + '>+ 为此 Bot 创建新的独立协作间</option>' +
            '</select>' +
          '</div>' +
          '<div class="bots-field">' +
            '<label for="nb-schedule">值守排班 / 触发方式</label>' +
            '<input id="nb-schedule" name="schedule" type="text" value="' + E(draft.schedule || '') + '">' +
          '</div>' +
          '<div class="bots-modal-foot">' +
            '<button type="button" class="bots-btn" data-bots-action="close-new-bot">取消</button>' +
            '<button type="submit" class="bots-cta-primary">创建并启动值守</button>' +
          '</div>' +
        '</form>' +
      '</div>' +
    '</div>';
  }

  /* =========================================================================
   * 草稿捕获与增量重渲染
   * ========================================================================= */
  function autoResizeComposerInput(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(160, Math.max(36, el.scrollHeight)) + 'px';
  }

  function scrollTimelineToBottom() {
    var tl = document.querySelector('[data-bots-timeline]');
    if (tl) tl.scrollTop = tl.scrollHeight;
  }

  /* 中栏输入草稿从 [data-bots-console] 捕获，SOUL/MEMORY 草稿从共享 #right-panel 捕获 */
  function captureDomDrafts(root, opts) {
    opts = opts || {};
    if (root) {
      var domRoomId = root.dataset.renderedRoomId || renderedRoomId;
      var inputEl = root.querySelector('[data-bots-input]');
      if (inputEl && domRoomId && !opts.clearDraft) {
        roomDrafts[domRoomId] = inputEl.value;
      }
    }
    var rightPanel = document.getElementById('right-panel');
    if (rightPanel) {
      var domBotId = rightPanel.dataset.renderedBotId || renderedBotId;
      var soulEl = rightPanel.querySelector('[data-bots-soul-editor]');
      if (soulEl && domBotId && !opts.syncSoul) {
        soulDrafts[domBotId] = soulEl.value;
      }
      var memEl = rightPanel.querySelector('[data-bots-memory-editor]');
      if (memEl && domBotId && !opts.syncMemory) {
        memoryDrafts[domBotId] = memEl.value;
      }
    }
  }

  function rerender(opts) {
    opts = opts || {};
    var root = document.querySelector('[data-bots-console]');
    if (!root) {
      if (isActiveOnCurrentPage()) syncRightPanel();
      return;
    }

    captureDomDrafts(root, opts);

    var prevTimeline = root.querySelector('[data-bots-timeline]');
    var prevScrollTop = prevTimeline ? prevTimeline.scrollTop : 0;

    root.outerHTML = renderUnifiedCanvas(false);
    syncRightPanel();

    var nextTimeline = document.querySelector('[data-bots-timeline]');
    if (nextTimeline) {
      if (opts.scrollBottom || pendingScrollBottom) {
        nextTimeline.scrollTop = nextTimeline.scrollHeight;
        pendingScrollBottom = false;
      } else {
        nextTimeline.scrollTop = prevScrollTop;
      }
    }
    var nextInput = document.querySelector('[data-bots-input]');
    if (nextInput && nextInput.value) {
      autoResizeComposerInput(nextInput);
    }
  }

  /* =========================================================================
   * 公开导航动作：openRoom / openNewBotModal
   * ========================================================================= */
  function openRoom(roomId, botId, opts) {
    opts = opts || {};
    var state = V4.bots.getState();
    var bots = state.bots || [];
    var rooms = state.rooms || [];

    var targetRoom = roomId ? rooms.find(function (r) { return r.id === roomId; }) : null;
    var targetBot = botId ? bots.find(function (b) { return b.id === botId; }) : null;

    if (!targetRoom && targetBot) {
      targetRoom = rooms.find(function (r) {
        return r.primaryBotId === targetBot.id || (r.members || []).indexOf(targetBot.id) >= 0;
      }) || null;
    }
    if (!targetRoom) {
      targetRoom = rooms.find(function (r) { return r.id === activeRoomId; }) || rooms[0] || null;
    }
    if (!targetBot && targetRoom) {
      if (activeBotId && (targetRoom.members || []).indexOf(activeBotId) >= 0) {
        targetBot = bots.find(function (b) { return b.id === activeBotId; }) || null;
      }
      if (!targetBot) {
        targetBot = bots.find(function (b) { return b.id === targetRoom.primaryBotId; }) ||
          bots.find(function (b) { return (targetRoom.members || []).indexOf(b.id) >= 0; }) ||
          bots[0] || null;
      }
    }

    var nextRoomId = targetRoom ? targetRoom.id : '';
    var nextBotId = targetBot ? targetBot.id : '';

    var root = document.querySelector('[data-bots-console]');
    if (!root || !isActiveOnCurrentPage()) {
      var qp = new URLSearchParams();
      if (nextRoomId) qp.set('room', nextRoomId);
      if (botId && nextBotId) qp.set('bot', nextBotId);
      window.location.href = 'chat.html' + (qp.toString() ? ('?' + qp.toString()) : '');
      return;
    }

    captureDomDrafts(root);
    closePopovers();
    if (activeBotId !== nextBotId) {
      soulEditMode = false;
    }
    activeRoomId = nextRoomId;
    activeBotId = nextBotId;
    explicitBotInUrl = Boolean(botId && nextBotId);

    syncUrl(opts.skipPushState ? 'replace' : 'push');
    rerender({ scrollBottom: true });
    document.title = getPageTitle() + ' · mem-loop';
    if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();

    if (opts.openInspector) {
      D.save(INSPECTOR_CLOSED_KEY, 'false');
      var appFrame = document.getElementById('app-frame');
      var alreadyOpen = Boolean(appFrame && appFrame.classList.contains('right-open'));
      if (!alreadyOpen) {
        setRightInspectorOpen(true);
        syncRightPanel();
      }
    }
  }

  function openNewBotModal() {
    if (!isActiveOnCurrentPage() || !document.querySelector('[data-bots-console]')) {
      window.location.href = 'chat.html?newBot=1';
      return;
    }
    closePopovers();
    newBotError = '';
    newBotDraft = defaultNewBotDraft(activeRoomId);
    newBotModalOpen = true;
    rerender();
    var nameInput = document.getElementById('nb-name');
    if (nameInput) nameInput.focus();
  }

  /* =========================================================================
   * 交互动作
   * ========================================================================= */
  function runMutation(fn) {
    isInternalMutation = true;
    try {
      return fn();
    } finally {
      isInternalMutation = false;
    }
  }

  function closePopovers() {
    var changed = epochHistoryOpen || roomPolicyOpen;
    epochHistoryOpen = false;
    roomPolicyOpen = false;
    return changed;
  }

  function closeNewBotModal(restoreFocus) {
    newBotModalOpen = false;
    newBotError = '';
    newBotDraft = null;
    pendingExternalSync = false;
    rerender();
    if (restoreFocus) {
      var opener = document.querySelector('[data-bots-action="open-new-bot"], [data-action="new-bot"], [data-bots-input]');
      if (opener) opener.focus({ preventScroll: true });
    }
  }

  function submitRoomMessage(text, refocusComposer) {
    var clean = String(text || '').trim();
    if (!clean || !activeRoomId) return;
    closePopovers();
    roomDrafts[activeRoomId] = '';
    pendingScrollBottom = true;
    var res = runMutation(function () { return V4.bots.sendRoomMessage(activeRoomId, clean); });
    rerender({ clearDraft: true, scrollBottom: true });
    if (refocusComposer) {
      var nextInput = document.querySelector('[data-bots-input]');
      if (nextInput) nextInput.focus({ preventScroll: true });
    }
    if (res && res.ticket) {
      D.toast('已生成非阻塞审批工单 ' + res.ticket.id + ' 并同步至「待我确认」，当前群聊锁已释放');
    } else if (res) {
      D.toast('消息已发送（本轮 ' + res.rounds + ' 轮回复，收敛原因：' + res.stopReason + '）');
    }
  }

  function buildDemoTicketPayload(room, bot) {
    if (room && room.id === 'room-mall-duty') {
      return {
        roomId: room.id,
        botId: bot.id,
        action: 'refund.issue_compensation',
        target: '企微 · 商城售后值班群 / 订单 #M20261204-NEW',
        title: '[Bot工单] 向 VIP 买家补发 180 元超额售后补贴与脱敏致歉卡',
        summary: bot.name + ' 依据 SOUL v' + (bot.soulRevision || 1) + ' 拦截超额赔付并释放会话锁，等待主管审批',
        args: { orderId: 'M20261204-NEW', amountYuan: 180, soulRevision: bot.soulRevision || 1, redactionChecked: true }
      };
    }
    if (room && room.id === 'room-release-ops') {
      return {
        roomId: room.id,
        botId: bot.id,
        action: 'release.trigger_rollback',
        target: '飞书 · 发布变更告警群 / release-v4.1',
        title: '[Bot工单] 向发布告警群广播回滚预案并冻结变更窗口',
        summary: bot.name + ' 通过 bot_request_action 提交高风险发布工单，已释放巡检室会话锁',
        args: { env: 'prod-canary', worktree: bot.worktree || '.agents/worktrees/dsh-bot-release', dryRunPassed: true }
      };
    }
    return {
      roomId: room.id,
      botId: bot.id,
      action: 'im.send_card',
      target: (bot.channels && bot.channels[0] ? bot.channels[0].label : '钉钉 · 产品研发招聘群'),
      title: '[Bot工单] 外发面试邀约卡（候选人 3 人 · 含时间与地点）',
      summary: bot.name + ' 遵循 SOUL v' + (bot.soulRevision || 1) + ' 发起外发审批工单并释放会话锁，不阻塞同群对话',
      args: { channel: 'dingtalk', soulRevision: bot.soulRevision || 1, candidates: ['赵明 (92分)', '林晓 (88分)', '许宁 (86分)'], redacted: true }
    };
  }

  function handleAction(action, el) {
    var state = V4.bots.getState();

    if (action === 'inspect-bot' || action === 'inspect-bot-tab') {
      var targetBid = el.dataset.botId || '';
      if (!targetBid) return;
      closePopovers();
      if (activeBotId !== targetBid) soulEditMode = false;
      activeBotId = targetBid;
      explicitBotInUrl = true;
      if (action === 'inspect-bot-tab' && el.dataset.tab) {
        inspectorTab = el.dataset.tab;
        if (inspectorTab === 'soul') soulEditMode = true;
      }
      syncUrl('replace');
      rerender();
      var appFrame = document.getElementById('app-frame');
      var wasOpen = Boolean(appFrame && appFrame.classList.contains('right-open'));
      D.save(INSPECTOR_CLOSED_KEY, 'false');
      if (!wasOpen) {
        setRightInspectorOpen(true);
        syncRightPanel();
      }
      if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
      return;
    }

    if (action === 'toggle-bot') {
      var toggleId = el.dataset.botId || activeBotId;
      if (!toggleId) return;
      var updated = runMutation(function () { return V4.bots.toggleBotStatus(toggleId); });
      if (updated) {
        rerender();
        if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
        D.toast(updated.name + (updated.status === 'paused' ? ' 已暂停值守' : ' 已恢复运行'));
      }
      return;
    }

    if (action === 'toggle-epoch-history') {
      roomPolicyOpen = false;
      epochHistoryOpen = !epochHistoryOpen;
      rerender();
      return;
    }

    if (action === 'toggle-room-policy') {
      epochHistoryOpen = false;
      roomPolicyOpen = !roomPolicyOpen;
      rerender();
      return;
    }

    if (action === 'open-new-bot') {
      openNewBotModal();
      return;
    }

    if (action === 'close-new-bot') {
      closeNewBotModal(true);
      return;
    }

    if (action === 'rotate-epoch') {
      if (!activeRoomId) return;
      closePopovers();
      pendingScrollBottom = true;
      var ep = runMutation(function () {
        return V4.bots.rotateEpoch(activeRoomId, '主动轮转新 Epoch（清空旧上下文膨胀，继承 Bot MEMORY.md）');
      });
      if (ep) {
        rerender({ scrollBottom: true });
        D.toast('已轮转至 Epoch #' + ep.epochNo + '（' + ep.sessionId + '），已重置房间 Token 预算');
      }
      return;
    }

    if (action === 'set-speak-order') {
      var order = el.dataset.value || 'ordered';
      if (!activeRoomId) return;
      runMutation(function () { V4.bots.updateRoomPolicy(activeRoomId, { speakOrder: order }); });
      rerender();
      D.toast('已切换发言顺序：' + speakOrderShortLabel(order));
      return;
    }

    if (action === 'approve-ticket' || action === 'reject-ticket') {
      var tid = el.dataset.ticketId || '';
      if (!tid || inflightTickets[tid]) return;
      var decision = action === 'reject-ticket' ? 'rejected' : 'approved';
      var note = decision === 'approved' ? '在协作间立即批准执行' : '在协作间驳回外发申请';
      inflightTickets[tid] = true;
      el.disabled = true;
      pendingScrollBottom = true;
      Promise.resolve(V4.bots.decideTicket(tid, decision, note)).then(function (res) {
        delete inflightTickets[tid];
        if (!isActiveOnCurrentPage()) return;
        rerender({ scrollBottom: true });
        if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
        if (typeof D.refreshPendingConfirmationCount === 'function') D.refreshPendingConfirmationCount();
        if (res && res.alreadyDecided) {
          D.toast('CAS 幂等拦截：工单 ' + tid + ' 已裁决（' + res.state + '），未重复执行');
        } else if (res && res.ok) {
          D.toast(decision === 'approved'
            ? '工单 ' + tid + ' 已批准执行，回执已追加至群聊并同步「待我确认」'
            : '工单 ' + tid + ' 已驳回，取消外发回执已同步「待我确认」');
        } else if (res && res.error === 'storage_write_failed') {
          D.toast(res.message || '存储空间不足，未能保存审批结果');
        }
      }, function () {
        delete inflightTickets[tid];
        if (isActiveOnCurrentPage()) rerender();
      });
      return;
    }

    if (action === 'mention-bot') {
      var mRoom = state.rooms.find(function (r) { return r.id === activeRoomId; });
      var mList = mRoom ? (mRoom.members || []).map(function (id) {
        return state.bots.find(function (b) { return b.id === id; });
      }).filter(Boolean) : state.bots;
      if (!mList.length) return;
      var chosen = mList[mentionCursor % mList.length];
      mentionCursor += 1;
      var composer = document.querySelector('[data-bots-input]');
      var prefix = chosen.handle + ' ';
      if (composer) {
        composer.value = composer.value.trim() ? (composer.value.trim() + ' ' + prefix) : prefix;
        if (activeRoomId) roomDrafts[activeRoomId] = composer.value;
        autoResizeComposerInput(composer);
        composer.focus();
      } else {
        if (activeRoomId) roomDrafts[activeRoomId] = prefix;
        rerender();
      }
      return;
    }

    if (action === 'demo-chat') {
      var demoRoom = state.rooms.find(function (r) { return r.id === activeRoomId; });
      var demoBot = state.bots.find(function (b) { return b.id === activeBotId; });
      var handlePrefix = (demoRoom && demoRoom.speakOrder === 'mention' && demoBot) ? (demoBot.handle + ' ') : '';
      submitRoomMessage(handlePrefix + '请按最新 SOUL 宪章总结本轮进展重点，并核对私有备忘是否需要补充。', false);
      return;
    }

    if (action === 'demo-next-step') {
      var nsRoom = state.rooms.find(function (r) { return r.id === activeRoomId; });
      var nsBot = state.bots.find(function (b) { return b.id === activeBotId; });
      var nsPrefix = (nsRoom && nsRoom.speakOrder === 'mention' && nsBot) ? (nsBot.handle + ' ') : '';
      submitRoomMessage(nsPrefix + '请梳理下一步待办优先级与时间节点，暂不对外发送。', false);
      return;
    }

    if (action === 'demo-ticket') {
      var tkRoom = state.rooms.find(function (r) { return r.id === activeRoomId; });
      var tkBot = state.bots.find(function (b) { return b.id === activeBotId; }) ||
        (tkRoom && state.bots.find(function (b) { return b.id === tkRoom.primaryBotId; })) ||
        state.bots[0];
      if (!tkRoom || !tkBot) return;
      pendingScrollBottom = true;
      var created = runMutation(function () {
        return V4.bots.createActionTicket(buildDemoTicketPayload(tkRoom, tkBot));
      });
      if (created) {
        rerender({ scrollBottom: true });
        if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
        if (typeof D.refreshPendingConfirmationCount === 'function') D.refreshPendingConfirmationCount();
        D.toast('已创建非阻塞工单 ' + created.id + ' 并推送至「待我确认」，会话锁已释放');
      }
      return;
    }

    if (action === 'inspector-tab') {
      var nextTab = el.dataset.tab || 'soul';
      if (inspectorTab !== nextTab) {
        captureDomDrafts(document.querySelector('[data-bots-console]'));
        inspectorTab = nextTab;
        syncRightPanel();
      }
      return;
    }

    if (action === 'enter-soul-edit') {
      if (!soulEditMode) {
        soulEditMode = true;
        syncRightPanel();
        var ed = document.querySelector('#right-panel [data-bots-soul-editor]');
        if (ed) ed.focus();
      }
      return;
    }

    if (action === 'toggle-soul-edit') {
      captureDomDrafts(document.querySelector('[data-bots-console]'));
      soulEditMode = !soulEditMode;
      syncRightPanel();
      if (soulEditMode) {
        var ed2 = document.querySelector('#right-panel [data-bots-soul-editor]');
        if (ed2) ed2.focus();
      }
      return;
    }

    if (action === 'append-soul-sample') {
      var editor = document.querySelector('#right-panel [data-bots-soul-editor]') || document.querySelector('[data-bots-soul-editor]');
      if (!editor || !activeBotId) return;
      var sample = '\n- 回复末尾附带「已核对最新 SOUL 宪章」标记与下一步待确认摘要。';
      var nextVal = editor.value.trim() + sample;
      editor.value = nextVal;
      soulDrafts[activeBotId] = nextVal;
      editor.focus();
      D.toast('已追加示例条款，点击底部「保存并热更新」立即生效');
      return;
    }

    if (action === 'save-soul') {
      if (!activeBotId) return;
      var soulEditor = document.querySelector('#right-panel [data-bots-soul-editor]') || document.querySelector('[data-bots-soul-editor]');
      if (!soulEditMode || !soulEditor) {
        soulEditMode = true;
        syncRightPanel();
        var opened = document.querySelector('#right-panel [data-bots-soul-editor]');
        if (opened) opened.focus();
        D.toast('已进入 SOUL.md 编辑模式，修改后点击「保存并热更新」即刻生效');
        return;
      }
      var result = runMutation(function () { return V4.bots.updateSoul(activeBotId, soulEditor.value); });
      if (result && result.changed) {
        soulDrafts[activeBotId] = result.bot.soulText;
        soulSyncRev[activeBotId] = result.bot.soulRevision;
        soulEditMode = false;
        rerender({ syncSoul: true });
        D.toast('SOUL.md 已热更新至 v' + result.bot.soulRevision + '（同 Epoch 下一步即刻生效）');
      } else if (result) {
        soulEditMode = false;
        rerender({ syncSoul: true });
        D.toast('SOUL.md 内容未变更，当前版本仍为 v' + result.bot.soulRevision);
      }
      return;
    }

    if (action === 'save-memory') {
      var memEditor = document.querySelector('#right-panel [data-bots-memory-editor]') || document.querySelector('[data-bots-memory-editor]');
      if (!memEditor || !activeBotId) return;
      var mRes = runMutation(function () { return V4.bots.updateMemoryMd(activeBotId, memEditor.value, false); });
      if (mRes && !mRes.noop) {
        memoryDrafts[activeBotId] = mRes.bot.memoryMd;
        memorySyncHash[activeBotId] = mRes.hash;
        memoryProbeNotice[activeBotId] = {
          noop: false,
          text: '人工编辑已落盘（origin: ' + mRes.origin + '）· lastWrittenMemoryHash 更新为 ' + mRes.hash + '（仅 Bot 私有隔离，未写入企业共享记忆）。'
        };
        rerender({ syncMemory: true });
        D.toast('已保存 Bot 私有 MEMORY.md（hash: ' + mRes.hash + '）');
      }
      return;
    }

    if (action === 'sim-memory-projection') {
      var mEditor = document.querySelector('#right-panel [data-bots-memory-editor]') || document.querySelector('[data-bots-memory-editor]');
      if (!activeBotId) return;
      var targetBot = state.bots.find(function (b) { return b.id === activeBotId; });
      if (!targetBot) return;
      var payload = mEditor ? mEditor.value : targetBot.memoryMd;
      var sim = runMutation(function () { return V4.bots.updateMemoryMd(activeBotId, payload, true); });
      if (sim && sim.noop) {
        memoryProbeNotice[activeBotId] = {
          noop: true,
          text: '防回声校验通过（noop: true）：' + sim.reason + '（hash: ' + targetBot.lastWrittenMemoryHash + '），未产生重复写入与事件环路。'
        };
        rerender();
        D.toast('防回声 noop 命中：' + sim.reason);
      } else if (sim) {
        memoryDrafts[activeBotId] = sim.bot.memoryMd;
        memorySyncHash[activeBotId] = sim.hash;
        memoryProbeNotice[activeBotId] = {
          noop: false,
          text: '检测到内容差异，已执行系统投影回写（origin: projection）并刷新 lastWrittenMemoryHash = ' + sim.hash + '；再次点击即可验证防回声 noop。'
        };
        rerender({ syncMemory: true });
        D.toast('系统投影已写入新 hash ' + sim.hash + '，再点一次可验防回声 noop');
      }
    }
  }

  /* =========================================================================
   * 生命周期绑定（bind）
   * ========================================================================= */
  function bind() {
    if (isActiveOnCurrentPage()) {
      ensureSelection(true);
      var qp = new URLSearchParams(window.location.search);
      var wantsNewBot = qp.get('newBot') === '1';

      if (wantsNewBot && !newBotModalOpen) {
        closePopovers();
        newBotError = '';
        newBotDraft = defaultNewBotDraft(activeRoomId);
        newBotModalOpen = true;
        syncUrl('replace');
        rerender();
        if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
      } else {
        syncRightPanel();
      }

      scrollTimelineToBottom();

      if (!hasAutoOpenedInspector && window.innerWidth > 1100 && D.read(INSPECTOR_CLOSED_KEY, 'false') !== 'true') {
        hasAutoOpenedInspector = true;
        setRightInspectorOpen(true);
        syncRightPanel();
      }

      if (wantsNewBot) {
        var nameInput = document.getElementById('nb-name');
        if (nameInput) nameInput.focus();
      }
    }

    if (isBound) return;
    isBound = true;

    window.addEventListener('popstate', function () {
      var root = document.querySelector('[data-bots-console]');
      var activeNow = isActiveOnCurrentPage();
      if (root && activeNow) {
        captureDomDrafts(root);
        closePopovers();
        ensureSelection(true);
        soulEditMode = false;
        rerender({ scrollBottom: true });
        document.title = getPageTitle() + ' · mem-loop';
        if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
      } else if (root && !activeNow) {
        window.location.reload();
      } else if (!root && activeNow) {
        window.location.reload();
      }
    });

    document.addEventListener('click', function (event) {
      if (!isActiveOnCurrentPage()) return;

      if (newBotModalOpen && event.target.matches('[data-bots-modal-backdrop]')) {
        closeNewBotModal(true);
        return;
      }

      var rightToggle = event.target.closest('[data-action="right-toggle"]');
      if (rightToggle) {
        var appFrame = document.getElementById('app-frame');
        if (appFrame) {
          var isNowOpen = appFrame.classList.contains('right-open');
          D.save(INSPECTOR_CLOSED_KEY, isNowOpen ? 'false' : 'true');
          if (isNowOpen) syncRightPanel();
        }
        return;
      }

      var control = event.target.closest('[data-bots-action]');
      if (control) {
        event.preventDefault();
        var act = control.dataset.botsAction;
        var isPopoverToggle = act === 'toggle-epoch-history' || act === 'toggle-room-policy';
        var closedOutsidePopover = false;
        if (!isPopoverToggle && !event.target.closest('[data-bots-popover]')) {
          closedOutsidePopover = closePopovers();
        }
        handleAction(act, control);
        if (closedOutsidePopover && document.querySelector('[data-bots-popover]')) {
          rerender();
        }
        return;
      }

      if ((epochHistoryOpen || roomPolicyOpen) && !event.target.closest('[data-bots-popover]')) {
        closePopovers();
        rerender();
      }
    });

    function syncNewBotDraftFromEvent(target) {
      if (!newBotModalOpen || !target || !target.closest('[data-bots-new-form]')) return;
      if (!newBotDraft) newBotDraft = defaultNewBotDraft(activeRoomId);
      if (target.name) newBotDraft[target.name] = target.value;
    }

    document.addEventListener('change', function (event) {
      if (!isActiveOnCurrentPage()) return;
      var target = event.target;
      syncNewBotDraftFromEvent(target);
      if (target && target.matches('[data-bots-select="max-rounds"]')) {
        var val = Number(target.value) || 3;
        if (activeRoomId) {
          runMutation(function () { V4.bots.updateRoomPolicy(activeRoomId, { maxRounds: val }); });
          rerender();
          D.toast('已更新房间单次最大轮数上限：' + val + ' 轮');
        }
      }
    });

    document.addEventListener('input', function (event) {
      if (!isActiveOnCurrentPage()) return;
      var target = event.target;
      if (!target) return;
      syncNewBotDraftFromEvent(target);
      if (target.matches('[data-bots-input]')) {
        var root = document.querySelector('[data-bots-console]');
        var domRoomId = (root && root.dataset.renderedRoomId) || renderedRoomId || activeRoomId;
        if (domRoomId) roomDrafts[domRoomId] = target.value;
        autoResizeComposerInput(target);
      } else if (target.matches('[data-bots-soul-editor]') || target.matches('[data-bots-memory-editor]')) {
        var rightPanel = document.getElementById('right-panel');
        var domBotId = (rightPanel && rightPanel.dataset.renderedBotId) || renderedBotId || activeBotId;
        if (domBotId) {
          if (target.matches('[data-bots-soul-editor]')) {
            soulDrafts[domBotId] = target.value;
          } else {
            memoryDrafts[domBotId] = target.value;
          }
        }
      }
    });

    /* 捕获阶段监听 Escape，确保弹窗或浮层开启时先收起浮层并阻断传播，避免误关 #right-panel */
    document.addEventListener('keydown', function (event) {
      if (!isActiveOnCurrentPage()) return;
      if (D.guide && typeof D.guide.isActive === 'function' && D.guide.isActive()) return;

      if (newBotModalOpen && event.key === 'Tab') {
        var modal = document.querySelector('[data-bots-modal]');
        if (modal) {
          var focusables = Array.prototype.slice.call(modal.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          ));
          if (focusables.length) {
            var first = focusables[0];
            var last = focusables[focusables.length - 1];
            if (event.shiftKey) {
              if (document.activeElement === first || !modal.contains(document.activeElement)) {
                event.preventDefault();
                last.focus();
              }
            } else {
              if (document.activeElement === last || !modal.contains(document.activeElement)) {
                event.preventDefault();
                first.focus();
              }
            }
          }
        }
        return;
      }

      if (event.key === 'Escape') {
        if (newBotModalOpen) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          closeNewBotModal(true);
          return;
        }
        if (closePopovers()) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          rerender();
          return;
        }
        var appFrame = document.getElementById('app-frame');
        if (appFrame && appFrame.classList.contains('right-open')) {
          D.save(INSPECTOR_CLOSED_KEY, 'true');
        }
        return;
      }

      var target = event.target;
      if (target && target.matches('[data-bots-input]') && event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        submitRoomMessage(target.value, true);
      }
    }, true);

    document.addEventListener('submit', function (event) {
      if (!isActiveOnCurrentPage()) return;
      var form = event.target;
      if (!form) return;
      if (form.matches('[data-bots-composer-form]')) {
        event.preventDefault();
        var input = form.querySelector('[data-bots-input]');
        if (input) submitRoomMessage(input.value, true);
        return;
      }
      if (form.matches('[data-bots-new-form]')) {
        event.preventDefault();
        var fd = new FormData(form);
        newBotDraft = {
          name: String(fd.get('name') || '').trim(),
          handle: String(fd.get('handle') || '').trim(),
          folder: String(fd.get('folder') || '人事与行政'),
          modelRouteId: String(fd.get('modelRouteId') || 'gw-deepseek'),
          roomId: String(fd.get('roomId') || activeRoomId),
          schedule: String(fd.get('schedule') || '')
        };
        if (!newBotDraft.name) {
          newBotError = '请填写 Bot 名称';
          rerender();
          var emptyNameEl = document.getElementById('nb-name');
          if (emptyNameEl) emptyNameEl.focus();
          return;
        }
        var created = runMutation(function () {
          return V4.bots.createBot(newBotDraft);
        });
        if (!created || created.ok === false || !created.bot) {
          newBotError = (created && created.message) || '创建失败，请检查名称或 @ 召唤名是否重复';
          rerender();
          var focusField = document.getElementById(created && created.error === 'duplicate_handle' ? 'nb-handle' : 'nb-name');
          if (focusField) focusField.focus();
          D.toast(newBotError);
          return;
        }
        newBotModalOpen = false;
        newBotError = '';
        newBotDraft = null;
        pendingExternalSync = false;
        activeBotId = created.bot.id;
        explicitBotInUrl = true;
        if (created.room) activeRoomId = created.room.id;
        inspectorTab = 'soul';
        soulEditMode = false;
        syncUrl('replace');
        rerender({ scrollBottom: true });
        document.title = getPageTitle() + ' · mem-loop';
        if (typeof D.refreshSidebarBots === 'function') D.refreshSidebarBots();
        var nextFocus = document.querySelector('[data-bots-input]');
        if (nextFocus) nextFocus.focus({ preventScroll: true });
        D.toast('已创建并启动「' + created.bot.name + '」');
      }
    });

    function onExternalRuntimeSync() {
      if (isInternalMutation || !isActiveOnCurrentPage()) return;
      if (newBotModalOpen) {
        pendingExternalSync = true;
        return;
      }
      var activeEl = document.activeElement;
      if (activeEl && activeEl.matches && activeEl.matches('[data-bots-soul-editor], [data-bots-memory-editor], [data-bots-input], .bots-modal input, .bots-modal textarea, .bots-modal select, .bots-modal button')) {
        return;
      }
      rerender();
    }

    window.addEventListener('v4-runtime-change', onExternalRuntimeSync);
    window.addEventListener('workbench-data-change', onExternalRuntimeSync);
    window.addEventListener('storage', onExternalRuntimeSync);
  }

  window.DSH_PAGES = Object.assign(window.DSH_PAGES || {}, {
    bots: {
      title: '常驻值守协作',
      render: function () { return renderUnifiedCanvas(true); }
    }
  });

  window.DSH_BOTS = {
    isActiveOnCurrentPage: isActiveOnCurrentPage,
    getPageTitle: getPageTitle,
    renderUnifiedCanvas: renderUnifiedCanvas,
    renderRightPanelMarkup: renderRightPanelMarkup,
    syncRightPanel: syncRightPanel,
    openRoom: openRoom,
    openNewBotModal: openNewBotModal,
    bind: bind,
    rerender: rerender
  };
}());
