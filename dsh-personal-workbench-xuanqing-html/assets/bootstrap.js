(function () {
  'use strict';

  var React = window.React;
  var ReactDOM = window.ReactDOM;
  var h = React && React.createElement;
  var host = window.XUANQING_HOST;

  if (!React || !ReactDOM || !host) {
    var rootEl = document.getElementById('app-root');
    if (rootEl) {
      rootEl.innerHTML = '<div class="xqw-boot-splash">初始化失败：缺少运行依赖（React / XUANQING_HOST）。</div>';
    }
    return;
  }

  /* --------------------------------------------------------------------------
   * Per-Session Draft Cache (survives AssistantSlot remounts across sessions)
   * -------------------------------------------------------------------------- */
  var sessionDrafts = new Map();

  /* --------------------------------------------------------------------------
   * Embedded Data Assistant Chat View (rendered in 'conversation.content')
   * -------------------------------------------------------------------------- */
  var QUICK_PROMPTS = [
    { label: '总结今日计划与重点', text: '帮我总结一下今天的计划安排和优先事项' },
    { label: '新增一条今日待办', text: '添加待办：整理下周版本评审清单（30m）' },
    { label: '查看用量与项目进展', text: '帮我看看今天的 Token 用量和项目最新进展' },
    { label: '演示「等你确认」审批', text: '演示一条需要我确认的审批事项' }
  ];

  function resizeTextarea(el) {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(112, el.scrollHeight) + 'px';
  }

  function EmbeddedChatView(props) {
    var sessionId = (props && props.sessionId) || host.sessions.getActiveSessionId();
    var snapshot = React.useSyncExternalStore(
      function (listener) { return host.sessions.subscribe(sessionId, listener); },
      function () { return host.sessions.getMessages(sessionId); }
    );
    var directory = React.useSyncExternalStore(
      function (listener) { return host.sessions.subscribeDirectory(listener); },
      function () { return host.sessions.getDirectory(); }
    );
    var persistence = React.useSyncExternalStore(
      function (listener) { return host.persistence.subscribe(listener); },
      function () { return host.persistence.getSnapshot(); }
    );

    var messages = (snapshot && snapshot.messages) || [];
    var running = Boolean(snapshot && snapshot.running);

    var _draft = React.useState(function () { return sessionDrafts.get(sessionId) || ''; });
    var draft = _draft[0], setDraftState = _draft[1];
    var listRef = React.useRef(null);
    var inputRef = React.useRef(null);
    var composingRef = React.useRef(false);
    var stickToBottomRef = React.useRef(true);

    function setDraft(nextValue) {
      var str = String(nextValue || '');
      if (str) sessionDrafts.set(sessionId, str);
      else sessionDrafts.delete(sessionId);
      setDraftState(str);
    }

    React.useEffect(function () {
      var savedDraft = sessionDrafts.get(sessionId) || '';
      setDraftState(savedDraft);
      stickToBottomRef.current = true;
      requestAnimationFrame(function () {
        resizeTextarea(inputRef.current);
        if (listRef.current) {
          listRef.current.scrollTop = listRef.current.scrollHeight;
        }
      });
    }, [sessionId]);

    var lastMessage = messages.length ? messages[messages.length - 1] : null;
    var lastMessageText = lastMessage ? lastMessage.text : '';
    var lastMessageKey = lastMessage ? lastMessage.id : '';

    React.useEffect(function () {
      var el = listRef.current;
      if (el && stickToBottomRef.current) {
        el.scrollTop = el.scrollHeight;
      }
    }, [messages.length, running, lastMessageKey, lastMessageText]);

    function onScrollList() {
      var el = listRef.current;
      if (!el) return;
      stickToBottomRef.current = (el.scrollHeight - el.scrollTop - el.clientHeight) <= 48;
    }

    function submitText(raw, clearDraft) {
      var trimmed = String(raw || '').trim();
      if (!trimmed || running) return;
      if (clearDraft) {
        setDraft('');
        if (inputRef.current) inputRef.current.style.height = 'auto';
      }
      stickToBottomRef.current = true;
      host.sessions.sendMessage(sessionId, trimmed);
    }

    function onSubmit(event) {
      event.preventDefault();
      submitText(draft, true);
    }

    function onKeyDown(event) {
      var nativeEvt = event.nativeEvent;
      var isComposing = Boolean(
        composingRef.current ||
        event.isComposing ||
        (nativeEvt && (nativeEvt.isComposing || nativeEvt.keyCode === 229)) ||
        event.keyCode === 229 ||
        event.which === 229
      );
      if (event.key === 'Enter' && !event.shiftKey && !isComposing) {
        event.preventDefault();
        submitText(draft, true);
      }
    }

    function onResetCurrentSession() {
      sessionDrafts.delete(sessionId);
      setDraftState('');
      if (inputRef.current) inputRef.current.style.height = 'auto';
      host.sessions.resetSession(sessionId);
    }

    var currentEntry = directory.find(function (item) { return item.id === sessionId; });
    var hasCurrentHistory = messages.length > 0 || Boolean(draft);

    return h('div', { className: 'xqw-chat' },
      h('div', { className: 'xqw-chat-toolbar' },
        h('select', {
          className: 'xqw-session-select',
          'aria-label': '切换对话会话',
          value: sessionId,
          onChange: function (e) { host.sessions.switchSession(e.target.value); }
        },
          directory.map(function (entry) {
            var label = entry.isDefault
              ? entry.title + '（默认）'
              : entry.title + (entry.source === 'codex' ? ' · Codex' : '');
            if (entry.pending) label += ' · 待确认';
            return h('option', { key: entry.id, value: entry.id }, label);
          })
        ),
        h('button', {
          type: 'button',
          className: 'xqw-session-reset',
          title: '仅清空当前会话消息与草稿',
          'aria-label': '清空当前会话',
          disabled: !hasCurrentHistory && !running,
          onClick: onResetCurrentSession
        }, '清空当前')
      ),
      h('div', { className: 'xqw-chat-scroll', ref: listRef, onScroll: onScrollList },
        h('div', { className: 'xqw-chat-intro' },
          h('h3', null, currentEntry && !currentEntry.isDefault ? currentEntry.title + '（离线模拟会话）' : '个人工作台 AI 助手（离线模拟会话）'),
          h('p', null, '发送消息会实时联动桌宠的思考、忙碌、回复与完成状态；你也可以直接让我往「今日计划」新增待办或触发待确认审批。'),
          h('div', { className: 'xqw-chat-chips' },
            QUICK_PROMPTS.map(function (item) {
              return h('button', {
                key: item.label,
                type: 'button',
                className: 'xqw-chat-chip',
                disabled: running,
                onClick: function () { submitText(item.text, false); }
              }, item.label);
            })
          )
        ),
        messages.map(function (msg) {
          var isUser = msg.role === 'user';
          var isPendingApproval = Boolean(msg.approval && msg.approval.status === 'pending');
          var approvalAttrs = msg.approval ? {
            className: 'xqw-approval-card' + (!isPendingApproval ? ' is-resolved' : ''),
            'data-approval-key': isPendingApproval ? msg.approval.key : undefined,
            'data-approval-scroll': isPendingApproval ? 'true' : undefined,
            'data-resolved-approval-key': !isPendingApproval ? msg.approval.key : undefined
          } : null;

          return h('div', { key: msg.id, className: 'xqw-msg ' + (isUser ? 'is-user' : 'is-assistant') },
            msg.toolLabel && h('span', { className: 'xqw-tool-pill' }, msg.toolLabel),
            (msg.text || msg.streaming || msg.interrupted) && h('div', { className: 'xqw-msg-bubble' + (msg.interrupted ? ' is-interrupted' : '') },
              msg.text,
              msg.streaming && h('span', { className: 'xqw-stream-cursor', 'aria-hidden': true }),
              msg.interrupted && h('div', { className: 'xqw-msg-interrupted', role: 'status' }, '已中断 · 已保留刷新前的内容')
            ),
            msg.approval && h('div', approvalAttrs,
              h('div', { className: 'xqw-approval-head' },
                h('span', null, msg.approval.title || '需要你确认操作'),
                h('span', null,
                  msg.approval.status === 'pending' ? '待确认' :
                  msg.approval.status === 'approved' ? '已同意' : '已取消'
                )
              ),
              h('p', { className: 'xqw-approval-body' }, msg.approval.detail),
              isPendingApproval && h('div', { className: 'xqw-approval-actions' },
                h('button', {
                  type: 'button',
                  className: 'xqw-approval-btn is-primary',
                  onClick: function () { host.sessions.resolveApproval(sessionId, msg.approval.key, true); }
                }, '确认执行'),
                h('button', {
                  type: 'button',
                  className: 'xqw-approval-btn',
                  onClick: function () { host.sessions.resolveApproval(sessionId, msg.approval.key, false); }
                }, '暂不执行')
              )
            )
          );
        })
      ),
      h('form', { className: 'xqw-chat-composer', onSubmit: onSubmit },
        h('div', { className: 'xqw-chat-input-row' },
          h('textarea', {
            ref: inputRef,
            className: 'xqw-chat-textarea',
            rows: 1,
            placeholder: running ? 'Data 正在处理中…' : '给 Data 发消息，Enter 发送…',
            value: draft,
            disabled: running,
            'aria-label': '给 Data 助手发送消息',
            onCompositionStart: function () { composingRef.current = true; },
            onCompositionEnd: function () { composingRef.current = false; },
            onKeyDown: onKeyDown,
            onChange: function (e) {
              setDraft(e.target.value);
              resizeTextarea(e.target);
            }
          }),
          h('button', {
            type: 'submit',
            className: 'xqw-chat-send',
            disabled: running || !draft.trim()
          }, running ? '处理中' : '发送')
        ),
        h('div', { className: 'xqw-chat-hint' },
          persistence.ok
            ? h('span', null, '离线工作台演示 · 本地保存')
            : h('span', { className: 'xqw-persist-warn', role: 'status' },
                '仅本页有效（未写入本地存储）',
                h('button', {
                  type: 'button',
                  className: 'xqw-persist-retry',
                  onClick: function () { host.persistence.retrySave(); }
                }, '重试保存')
              ),
          h('span', null, 'Shift + Enter 换行')
        )
      )
    );
  }

  window.XUANQING_CHAT_VIEW = EmbeddedChatView;

  /* --------------------------------------------------------------------------
   * Slim DSH Icon Rail (faithful to site/preview.png) + Responsive Mobile Menu
   * -------------------------------------------------------------------------- */
  function RailSvg(props) {
    var paths = props.paths;
    return h('svg', {
      viewBox: props.viewBox || '0 0 24 24',
      width: props.size || 19,
      height: props.size || 19,
      fill: props.fill || 'none',
      stroke: props.fill ? 'none' : 'currentColor',
      strokeWidth: 1.65,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
      focusable: 'false'
    }, paths);
  }

  function DeepSeekMark() {
    return h('svg', {
      viewBox: '0 0 28 28',
      width: 22,
      height: 22,
      fill: 'currentColor',
      'aria-hidden': true
    },
      h('path', {
        d: 'M21.8 11.4c-.9-2.8-3.8-4.7-7.4-4.7-2.6 0-4.9 1-6.5 2.7-.8-.9-2-1.4-3.3-1.4-.5 0-.8.5-.5.9.7 1.1 1 2.3.8 3.6-.1.7-.1 1.5.1 2.2.8 3.4 4.2 6 8.4 6 4.7 0 8.5-2.9 9.1-6.9.2-1.1 0-1.9-.7-2.4Zm-8.4 7.1c-3.1 0-5.7-1.9-6.3-4.4-.2-.8-.1-1.6.1-2.3 1.2-1.9 3.6-3.1 6.2-3.1 2.9 0 5.3 1.5 5.9 3.7.4 1.3.2 2.7-.6 3.8-1.1 1.5-3.1 2.3-5.3 2.3Zm3.5-5.2a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z'
      })
    );
  }

  function scrollCardIntoView(gridId) {
    var el = document.querySelector('[data-grid-id="' + gridId + '"]');
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function openAssistantFromRail() {
    var petChatBtn = document.querySelector('.pw-pet .hbc-dock-actions button:last-child');
    var drawer = document.getElementById('hbc-assistant-drawer');
    if (drawer && drawer.getAttribute('data-open') === 'true') {
      var input = drawer.querySelector('textarea');
      if (input) input.focus({ preventScroll: true });
      return;
    }
    if (petChatBtn) petChatBtn.click();
  }

  function isCompactViewport() {
    return typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 760px)').matches
      : window.innerWidth <= 760;
  }

  function AppShell() {
    var SidebarAvatar = host.getSidebarComponent();
    var MainPanel = host.getMainComponent();
    var locale = React.useSyncExternalStore(
      function (fn) { return host.subscribeHost(fn); },
      function () { return host.getLocale(); }
    );
    var persistence = React.useSyncExternalStore(
      function (fn) { return host.persistence.subscribe(fn); },
      function () { return host.persistence.getSnapshot(); }
    );
    var _menuOpen = React.useState(false);
    var menuOpen = _menuOpen[0], setMenuOpen = _menuOpen[1];
    var _compact = React.useState(isCompactViewport);
    var compact = _compact[0], setCompact = _compact[1];
    var _toast = React.useState('');
    var toastMsg = _toast[0], setToastMsg = _toast[1];
    var toastTimerRef = React.useRef(null);
    var railRef = React.useRef(null);
    var menuRef = React.useRef(null);
    var menuBtnRef = React.useRef(null);
    var mobileMenuBtnRef = React.useRef(null);
    var menuOpenRef = React.useRef(false);
    var lastFocusZoneRef = React.useRef('other');
    menuOpenRef.current = menuOpen;

    function activeMenuTrigger() {
      return isCompactViewport() ? mobileMenuBtnRef.current : menuBtnRef.current;
    }

    React.useEffect(function () {
      function onFocusIn(event) {
        var target = event.target;
        if (railRef.current && railRef.current.contains(target)) {
          lastFocusZoneRef.current = 'rail';
        } else if (mobileMenuBtnRef.current && mobileMenuBtnRef.current.contains(target)) {
          lastFocusZoneRef.current = 'mobile-trigger';
        } else if (menuRef.current && menuRef.current.contains(target)) {
          lastFocusZoneRef.current = 'menu';
        } else {
          lastFocusZoneRef.current = 'other';
        }
      }
      document.addEventListener('focusin', onFocusIn, true);
      return function () {
        document.removeEventListener('focusin', onFocusIn, true);
      };
    }, []);

    React.useEffect(function () {
      var off = host.onNotice(function (text) {
        if (!text) return;
        setToastMsg(String(text));
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(function () { setToastMsg(''); }, 3600);
      });
      return function () {
        off();
        clearTimeout(toastTimerRef.current);
      };
    }, []);

    React.useEffect(function () {
      if (typeof window.matchMedia !== 'function') return;
      var mq = window.matchMedia('(max-width: 760px)');
      function handleChange(event) {
        var nextCompact = event.matches;
        var activeEl = document.activeElement;
        var wasOpen = menuOpenRef.current;
        var lostOrHidden = !activeEl || activeEl === document.body
          || (railRef.current && railRef.current.contains(activeEl))
          || (menuRef.current && menuRef.current.contains(activeEl))
          || activeEl === mobileMenuBtnRef.current;
        var cameFromHiddenZone = nextCompact
          ? (wasOpen || lastFocusZoneRef.current === 'rail' || lastFocusZoneRef.current === 'menu')
          : (wasOpen || lastFocusZoneRef.current === 'mobile-trigger' || lastFocusZoneRef.current === 'menu');

        setCompact(nextCompact);
        if (wasOpen) {
          setMenuOpen(false);
        }
        if (lostOrHidden && cameFromHiddenZone) {
          requestAnimationFrame(function () {
            var nextTrigger = nextCompact ? mobileMenuBtnRef.current : menuBtnRef.current;
            if (nextTrigger) nextTrigger.focus({ preventScroll: true });
          });
        }
      }
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', handleChange);
      else if (typeof mq.addListener === 'function') mq.addListener(handleChange);
      return function () {
        if (typeof mq.removeEventListener === 'function') mq.removeEventListener('change', handleChange);
        else if (typeof mq.removeListener === 'function') mq.removeListener(handleChange);
      };
    }, []);

    React.useEffect(function () {
      if (!menuOpen) return;
      function onDocClick(event) {
        if (menuRef.current && menuRef.current.contains(event.target)) return;
        if (menuBtnRef.current && menuBtnRef.current.contains(event.target)) return;
        if (mobileMenuBtnRef.current && mobileMenuBtnRef.current.contains(event.target)) return;
        setMenuOpen(false);
      }
      function onKey(event) {
        if (event.key === 'Escape') {
          setMenuOpen(false);
          var trigger = activeMenuTrigger();
          if (trigger) trigger.focus({ preventScroll: true });
        }
      }
      document.addEventListener('mousedown', onDocClick);
      document.addEventListener('keydown', onKey);
      return function () {
        document.removeEventListener('mousedown', onDocClick);
        document.removeEventListener('keydown', onKey);
      };
    }, [menuOpen]);

    if (!MainPanel) {
      return h('div', { className: 'xqw-boot-splash' }, '工作台模块未能完成注册，请检查脚本加载顺序。');
    }

    var dotsIcon = h(RailSvg, {
      paths: [
        h('circle', { key: 'a', cx: 6, cy: 12, r: 1.3, fill: 'currentColor' }),
        h('circle', { key: 'b', cx: 12, cy: 12, r: 1.3, fill: 'currentColor' }),
        h('circle', { key: 'c', cx: 18, cy: 12, r: 1.3, fill: 'currentColor' })
      ]
    });

    return h('div', { className: 'xqw-shell' },
      h('nav', { ref: railRef, className: 'xqw-rail', 'aria-label': '工作台主导航' },
        h('button', {
          type: 'button',
          className: 'xqw-rail-brand',
          title: '回到顶部 · 个人 AI 工作台',
          'aria-label': '回到顶部',
          onClick: function () {
            var board = document.querySelector('.pw-homeboard');
            if (board) board.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, h(DeepSeekMark)),
        h('div', { className: 'xqw-rail-nav' },
          h('button', {
            type: 'button',
            className: 'xqw-rail-btn',
            title: '打开 AI 个人助手对话',
            'aria-label': '打开 AI 个人助手对话',
            onClick: openAssistantFromRail
          }, h(RailSvg, {
            paths: [
              h('circle', { key: 'c', cx: 12, cy: 12, r: 8.5 }),
              h('path', { key: 'p', d: 'M12 8.5v7M8.5 12h7' })
            ]
          })),
          h('button', {
            type: 'button',
            className: 'xqw-rail-btn is-active',
            title: '个人 AI 工作台',
            'aria-label': '个人 AI 工作台',
            'aria-current': 'page',
            onClick: function () {
              var board = document.querySelector('.pw-homeboard');
              if (board) board.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }, SidebarAvatar ? h(SidebarAvatar) : h(RailSvg, {
            paths: [
              h('rect', { key: 'a', x: 3.5, y: 3.5, width: 7, height: 7, rx: 1.5 }),
              h('rect', { key: 'b', x: 13.5, y: 3.5, width: 7, height: 7, rx: 1.5 }),
              h('rect', { key: 'c', x: 3.5, y: 13.5, width: 7, height: 7, rx: 1.5 }),
              h('rect', { key: 'd', x: 13.5, y: 13.5, width: 7, height: 7, rx: 1.5 })
            ]
          })),
          h('button', {
            type: 'button',
            className: 'xqw-rail-btn',
            title: 'AI 助手任务进展',
            'aria-label': '定位到 AI 助手任务进展',
            onClick: function () { scrollCardIntoView('activity'); }
          }, h(RailSvg, {
            paths: [
              h('path', { key: 'a', d: 'M12 3v3M12 18v3M3 12h3M18 12h3' }),
              h('circle', { key: 'b', cx: 12, cy: 12, r: 3.2 })
            ]
          })),
          h('button', {
            type: 'button',
            className: 'xqw-rail-btn',
            title: '今日计划与日程',
            'aria-label': '定位到今日计划',
            onClick: function () { scrollCardIntoView('plan'); }
          }, h(RailSvg, {
            paths: [
              h('circle', { key: 'a', cx: 12, cy: 12, r: 8.5 }),
              h('path', { key: 'b', d: 'M12 7.5v4.5l3 1.8' })
            ]
          })),
          h('button', {
            type: 'button',
            className: 'xqw-rail-btn',
            title: '项目进展',
            'aria-label': '定位到项目进展',
            onClick: function () { scrollCardIntoView('projects'); }
          }, h(RailSvg, {
            paths: [
              h('rect', { key: 'a', x: 4, y: 4, width: 6.5, height: 6.5, rx: 1.4 }),
              h('rect', { key: 'b', x: 13.5, y: 4, width: 6.5, height: 6.5, rx: 1.4 }),
              h('rect', { key: 'c', x: 4, y: 13.5, width: 6.5, height: 6.5, rx: 1.4 }),
              h('rect', { key: 'd', x: 13.5, y: 13.5, width: 6.5, height: 6.5, rx: 1.4 })
            ]
          })),
          h('button', {
            type: 'button',
            className: 'xqw-rail-btn',
            title: '今日用量与剩余额度',
            'aria-label': '查看今日用量明细',
            onClick: function () {
              var usageBtn = document.querySelector('.pw-daily-card');
              if (usageBtn) usageBtn.click();
              else scrollCardIntoView('usage');
            }
          }, h(RailSvg, {
            paths: [
              h('path', { key: 'a', d: 'M5 18V11M10 18V7M15 18v-5M20 18V9' })
            ]
          })),
          h('button', {
            type: 'button',
            className: 'xqw-rail-btn',
            title: 'AI 每日精选',
            'aria-label': '定位到 AI 每日精选',
            onClick: function () { scrollCardIntoView('news'); }
          }, h(RailSvg, {
            paths: [
              h('circle', { key: 'a', cx: 11, cy: 11, r: 6.5 }),
              h('path', { key: 'b', d: 'm16 16 4.2 4.2' })
            ]
          }))
        ),
        h('div', { className: 'xqw-rail-spacer' }),
        h('div', { className: 'xqw-rail-footer' },
          h('button', {
            ref: menuBtnRef,
            type: 'button',
            className: 'xqw-rail-btn',
            title: '复刻版工具菜单',
            'aria-label': '打开复刻版工具菜单',
            'aria-haspopup': 'menu',
            'aria-expanded': menuOpen && !compact,
            onClick: function () { setMenuOpen(function (v) { return !v; }); }
          }, dotsIcon)
        )
      ),
      h('button', {
        ref: mobileMenuBtnRef,
        type: 'button',
        className: 'xqw-mobile-tools-btn',
        title: '复刻版工具菜单',
        'aria-label': '打开复刻版工具菜单',
        'aria-haspopup': 'menu',
        'aria-expanded': menuOpen && compact,
        onClick: function () { setMenuOpen(function (v) { return !v; }); }
      }, dotsIcon),
      menuOpen && h('div', {
        ref: menuRef,
        className: 'xqw-rail-menu' + (compact ? ' is-compact' : ''),
        role: 'menu'
      },
        h('div', { className: 'xqw-menu-heading' }, '离线 HTML 复刻版 · v0.8.8'),
        !persistence.ok && h('button', {
          type: 'button',
          role: 'menuitem',
          className: 'xqw-menu-item is-warn',
          onClick: function () {
            host.persistence.retrySave();
            setMenuOpen(false);
          }
        },
          h('span', null, '当前仅本页有效 · 重试保存'),
          h('span', { className: 'xqw-menu-tag' }, '存储异常')
        ),
        h('button', {
          type: 'button',
          role: 'menuitem',
          className: 'xqw-menu-item',
          onClick: function () {
            host.setLocale(locale === 'zh' ? 'en' : 'zh');
            setMenuOpen(false);
          }
        },
          h('span', null, '切换界面语言'),
          h('span', { className: 'xqw-menu-tag' }, locale === 'zh' ? '中文 → EN' : 'EN → 中文')
        ),
        h('button', {
          type: 'button',
          role: 'menuitem',
          className: 'xqw-menu-item',
          onClick: function () {
            setMenuOpen(false);
            host.sessions.switchSession(host.sessions.getDefaultSessionId());
          }
        },
          h('span', null, '切回默认 AI 助手会话'),
          h('span', { className: 'xqw-menu-tag' }, 'Data')
        ),
        h('button', {
          type: 'button',
          role: 'menuitem',
          className: 'xqw-menu-item',
          onClick: function () {
            setMenuOpen(false);
            openAssistantFromRail();
            setTimeout(function () {
              host.sessions.triggerApprovalDemo(host.sessions.getActiveSessionId());
            }, 180);
          }
        },
          h('span', null, '触发「等你确认」桌宠状态'),
          h('span', { className: 'xqw-menu-tag' }, '演示')
        ),
        h('div', { className: 'xqw-menu-sep' }),
        h('button', {
          type: 'button',
          role: 'menuitem',
          className: 'xqw-menu-item is-danger',
          onClick: function () {
            setMenuOpen(false);
            if (window.confirm('将清空本地保存的待办、项目、布局与外观设置并恢复初始演示数据，确定吗？')) {
              Promise.resolve(host.resetAllData()).catch(function () {});
            }
          }
        },
          h('span', null, '重置全部演示数据'),
          h('span', { className: 'xqw-menu-tag' }, '恢复初始')
        )
      ),
      h('div', { className: 'xqw-stage' },
        !persistence.ok && h('div', { className: 'xqw-persist-banner', role: 'status' },
          h('span', null, '本地存储不可用，当前修改仅本页有效'),
          h('button', {
            type: 'button',
            className: 'xqw-persist-banner-btn',
            onClick: function () { host.persistence.retrySave(); }
          }, '重试保存')
        ),
        h('div', { className: 'xqw-main' },
          h(MainPanel, { renderFactorySlot: host.renderFactorySlot })
        )
      ),
      toastMsg && h('div', { className: 'xqw-toast', role: 'status' }, toastMsg)
    );
  }

  var container = document.getElementById('app-root');
  if (typeof ReactDOM.createRoot === 'function') {
    ReactDOM.createRoot(container).render(h(AppShell));
  } else {
    ReactDOM.render(h(AppShell), container);
  }
}());
