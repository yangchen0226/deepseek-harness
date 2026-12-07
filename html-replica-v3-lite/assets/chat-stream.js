/* ==========================================================================
 * chat-stream.js — 对话思考过程与流式输出模拟
 * 先逐条呈现思考过程，再把回复文案与结构化卡片按阅读顺序流式呈现：
 * 文本段落/列表/单元格逐字输出并带光标，按钮、选项胶囊与操作栏在对应段落后平滑渐显。
 * 供 index.html / super-bear.html / chat.html / memory-session.html 共用。
 * ========================================================================== */
(function () {
  'use strict';

  var reducedQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function prefersReduced() { return Boolean(reducedQuery && reducedQuery.matches); }

  var active = [];

  var ATOMIC_SELECTOR = [
    '.sb-chat-context-tags',
    '.sb-partner-steps',
    '.sb-lite-chips',
    '.sb-lite-foot',
    '.sb-card-actions',
    '.sb-lite-actions',
    '.sb-followup-row',
    '.sb-orch-Controls',
    '.sb-lite-done',
    '.sb-deliverable-head',
    '.sb-lite-sheet-head',
    '.sb-lite-trial-bar',
    '.sb-lite-trial-checks',
    '.sb-diff-banner',
    '.sb-warn-banner',
    '.sb-lite-onboard-note',
    '.sb-lite-tag-list',
    '.mb-result-actions',
    '.message-actions'
  ].join(',');

  var INTERACTIVE_DESCENDANT_SELECTOR = 'button, a[href], input, textarea, select, [role="button"]';

  function removeHandle(handle) {
    var index = active.indexOf(handle);
    if (index >= 0) active.splice(index, 1);
  }

  function textNodesIn(block) {
    var nodes = [];
    var walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, null);
    var node;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue) continue;
      var parent = node.parentNode;
      if (!parent) continue;
      if (/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(parent.nodeName)) continue;
      nodes.push(node);
    }
    return nodes;
  }

  function isPureControl(el) {
    if (!el || el.nodeType !== 1) return false;
    return /^(BUTTON|A|INPUT|TEXTAREA|SELECT|SVG|IMG|HR)$/.test(el.nodeName) || el.getAttribute('role') === 'button';
  }

  function isAtomicBlock(el) {
    if (!el || el.nodeType !== 1) return false;
    if (isPureControl(el)) return true;
    if (el.matches && el.matches(ATOMIC_SELECTOR)) return true;
    return false;
  }

  function hasInteractiveDescendant(el) {
    if (!el || el.nodeType !== 1) return false;
    return Boolean(el.querySelector && el.querySelector(INTERACTIVE_DESCENDANT_SELECTOR));
  }

  function moveCaret(caret, node) {
    if (!caret || !node || !node.parentNode) return;
    node.parentNode.insertBefore(caret, node.nextSibling);
  }

  function escapeHtml(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  // 历史消息里保留的已收起思考记录
  function thinkingMarkup(steps, doneLabel) {
    var list = (steps || []).map(function (step) {
      return '<li class="is-done"><span class="dsh-thinking-mark" aria-hidden="true"></span><span>' + escapeHtml(step) + '</span></li>';
    }).join('');
    if (!list) return '';
    return '<section class="dsh-thinking is-done"><button type="button" class="dsh-thinking-head" aria-expanded="false"><span class="dsh-thinking-title">' + escapeHtml(doneLabel || '已完成思考') + '</span><span class="dsh-thinking-meta">' + (steps || []).length + ' 个步骤</span></button><ol class="dsh-thinking-steps">' + list + '</ol></section>';
  }

  // 思考面板的展开/收起统一走事件委托，实时面板与历史面板共用
  document.addEventListener('click', function (event) {
    var head = event.target && event.target.closest ? event.target.closest('.dsh-thinking-head') : null;
    if (!head) return;
    var panel = head.closest('.dsh-thinking');
    if (!panel) return;
    var open = !panel.classList.contains('is-expanded');
    panel.classList.toggle('is-expanded', open);
    head.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  function createThinkPanel(liveTitle) {
    var panel = document.createElement('section');
    panel.className = 'dsh-thinking is-live is-expanded';
    panel.setAttribute('aria-label', '思考过程');
    var head = document.createElement('button');
    head.type = 'button';
    head.className = 'dsh-thinking-head';
    head.setAttribute('aria-expanded', 'true');
    head.innerHTML = '<span class="dsh-thinking-pulse" aria-hidden="true"><i></i><i></i><i></i></span><span class="dsh-thinking-title">' + escapeHtml(liveTitle || '正在思考') + '</span><span class="dsh-thinking-meta"></span>';
    var list = document.createElement('ol');
    list.className = 'dsh-thinking-steps';
    panel.appendChild(head);
    panel.appendChild(list);
    return {
      panel: panel,
      head: head,
      list: list,
      title: head.querySelector('.dsh-thinking-title'),
      meta: head.querySelector('.dsh-thinking-meta')
    };
  }

  /**
   * 将待流式输出的内容拆解为有序操作队列：
   * - mount:  挂载结构容器壳（如 .sb-lite-turn / .sb-lite-sheet / .sb-deliverable-card）
   * - text:   对纯文本块（段落、列表、单元格、说明块）逐字流式展开并跟随光标
   * - reveal: 对交互控件块（按钮、选项胶囊、头部栏、操作脚）平滑淡入，避免按钮文字逐字蹦出
   */
  function buildStreamQueue(rootFragment, rootContainer) {
    var ops = [];
    var totalChars = 0;

    function walk(parentTarget, childNodes) {
      Array.prototype.slice.call(childNodes).forEach(function (raw) {
        if (raw.nodeType === 3) {
          if (!raw.nodeValue || !raw.nodeValue.trim()) return;
          var wrap = document.createElement('span');
          wrap.textContent = raw.nodeValue;
          ops.push({ kind: 'text', parent: parentTarget, node: wrap, chars: wrap.textContent.length });
          totalChars += wrap.textContent.length;
          return;
        }
        if (raw.nodeType !== 1) return;
        // 避免重复渲染调用方已拼入的历史思考面板
        if (raw.classList && raw.classList.contains('dsh-thinking')) return;

        if (isAtomicBlock(raw)) {
          ops.push({ kind: 'reveal', parent: parentTarget, node: raw, delay: 75 });
          return;
        }

        if (hasInteractiveDescendant(raw)) {
          // 含可交互子块的容器：先挂载容器外壳，再递归按顺序流式呈现内部文本与控件
          var childEls = Array.prototype.slice.call(raw.childNodes).filter(function (n) {
            return n.nodeType === 1 || (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim());
          });
          if (childEls.length > 0) {
            var shell = raw.cloneNode(false);
            var isCardShell = shell.matches && shell.matches('.sb-lite-turn, .sb-deliverable-card, .sb-lite-sheet, .sb-lite-trial, .sb-lite-row, .sb-lite-group');
            ops.push({ kind: 'mount', parent: parentTarget, node: shell, reveal: Boolean(isCardShell) });
            walk(shell, raw.childNodes);
            return;
          }
          ops.push({ kind: 'reveal', parent: parentTarget, node: raw, delay: 75 });
          return;
        }

        if (raw.nodeName === 'TABLE') {
          var tableShell = raw.cloneNode(false);
          ops.push({ kind: 'mount', parent: parentTarget, node: tableShell, reveal: true });
          Array.prototype.slice.call(raw.children).forEach(function (sec) {
            if (sec.nodeName === 'THEAD') {
              ops.push({ kind: 'reveal', parent: tableShell, node: sec, delay: 50 });
            } else {
              var secShell = sec.cloneNode(false);
              ops.push({ kind: 'mount', parent: tableShell, node: secShell, reveal: false });
              Array.prototype.slice.call(sec.children).forEach(function (tr) {
                var trText = tr.textContent || '';
                if (trText.trim().length) {
                  ops.push({ kind: 'text', parent: secShell, node: tr, chars: trText.length });
                  totalChars += trText.length;
                } else {
                  ops.push({ kind: 'mount', parent: secShell, node: tr, reveal: false });
                }
              });
            }
          });
          return;
        }

        var text = raw.textContent || '';
        if (text.trim().length > 0) {
          ops.push({ kind: 'text', parent: parentTarget, node: raw, chars: text.length });
          totalChars += text.length;
        } else {
          ops.push({ kind: 'mount', parent: parentTarget, node: raw, reveal: false });
        }
      });
    }

    walk(rootContainer, rootFragment.childNodes);
    return { ops: ops, totalChars: totalChars };
  }

  /**
   * 在 container（如 .assistant-content / .mb-result）中模拟思考过程与回复流式输出。
   * options:
   *   html           覆盖内容（默认读取 container.innerHTML）
   *   scroll         需要跟随滚动到底部的滚动容器
   *   thinking       思考步骤文本数组；有值时先逐条呈现思考过程
   *   alreadyThought 为 true 时直接挂载已折叠的“已完成思考”面板，随即流式输出正文（用于协同步骤刚跑完的场景）
   *   liveTitle      思考中标题（默认“正在思考”）
   *   doneTitle      思考完成标题（默认“已完成思考”）
   *   stepMs         思考每步间隔毫秒数（默认 360）
   *   thinkMs        无思考步骤时开始逐字前的停顿（默认 240ms）
   *   onDone         输出完成回调
   */
  function streamInto(container, options) {
    if (!container) return null;
    options = options || {};
    var html = options.html != null ? String(options.html) : container.innerHTML;
    if (!String(html).trim()) return null;

    active.slice().forEach(function (item) {
      if (item.container === container) item.cancel();
    });

    var article = container.closest('.assistant-message, .mb-assistant-message');
    var scrollEl = options.scroll || null;
    var onDone = typeof options.onDone === 'function' ? options.onDone : null;
    var onCancel = typeof options.onCancel === 'function' ? options.onCancel : null;
    var cancelled = false;
    var finished = false;
    var frameTimer = 0;
    var timerId = 0;
    var thinkTimer = 0;
    var caret = null;
    var thinking = null;
    var think = null;
    var stickToBottom = true;

    var steps = Array.isArray(options.thinking)
      ? options.thinking.map(function (step) { return String(step || '').trim(); }).filter(Boolean)
      : [];
    var alreadyThought = Boolean(options.alreadyThought);
    var doneTitle = options.doneTitle || '已完成思考';
    var liveTitle = options.liveTitle || '正在思考';
    var stepMs = options.stepMs == null ? 360 : Math.max(120, Number(options.stepMs) || 360);

    var source = document.createElement('template');
    source.innerHTML = html;

    var built = buildStreamQueue(source.content, container);
    var ops = built.ops;
    var totalChars = built.totalChars;

    function onScroll() {
      if (!scrollEl) return;
      stickToBottom = scrollEl.scrollHeight - scrollEl.scrollTop - scrollEl.clientHeight < 160;
    }
    function keepScroll() {
      if (!scrollEl || !stickToBottom) return;
      scrollEl.scrollTop = scrollEl.scrollHeight;
    }
    function restoreArticle() {
      if (article && article.isConnected) {
        article.classList.remove('is-streaming');
        article.removeAttribute('aria-busy');
      }
    }
    function removeCaret() {
      if (caret && caret.parentNode) caret.parentNode.removeChild(caret);
      caret = null;
    }
    function removeThinking() {
      if (thinking && thinking.parentNode) thinking.parentNode.removeChild(thinking);
      thinking = null;
    }
    function removeThinkPanel() {
      if (thinkTimer) { window.clearTimeout(thinkTimer); thinkTimer = 0; }
      if (think && think.panel && think.panel.parentNode) think.panel.parentNode.removeChild(think.panel);
      think = null;
    }
    function cleanup() {
      if (frameTimer) { window.clearTimeout(frameTimer); frameTimer = 0; }
      if (timerId) { window.clearTimeout(timerId); timerId = 0; }
      if (thinkTimer) { window.clearTimeout(thinkTimer); thinkTimer = 0; }
      if (scrollEl) scrollEl.removeEventListener('scroll', onScroll);
      if (container && container.querySelectorAll) {
        container.querySelectorAll('.dsh-stream-reveal.is-entering').forEach(function (el) {
          el.classList.remove('is-entering');
        });
      }
      removeCaret();
      removeThinking();
      restoreArticle();
      removeHandle(handle);
    }
    function finish() {
      if (finished) return;
      finished = true;
      cancelled = true;
      cleanup();
      if (onDone) { try { onDone(); } catch (ignoreDoneError) {} }
    }
    function cancel() {
      if (finished) return;
      finished = true;
      cancelled = true;
      removeThinkPanel();
      cleanup();
      if (onCancel) { try { onCancel(); } catch (ignoreCancelError) {} }
    }

    var handle = { container: container, cancel: cancel, finish: finish };

    // 减少动效或无可呈现节点：直接完整呈现
    if (prefersReduced() || (!ops.length && !steps.length)) {
      container.innerHTML = html;
      if (article) {
        article.classList.remove('is-streaming');
        article.removeAttribute('aria-busy');
      }
      if (onDone) { try { onDone(); } catch (ignoreDoneError2) {} }
      return handle;
    }

    active.push(handle);
    if (scrollEl) scrollEl.addEventListener('scroll', onScroll, { passive: true });

    container.innerHTML = '';
    if (article) {
      article.classList.add('is-streaming');
      article.setAttribute('aria-busy', 'true');
    }

    var totalDuration = totalChars > 0 ? Math.max(620, Math.min(3000, totalChars * 5.8)) : 0;
    var opIndex = 0;
    var lastCaretNode = null;
    var revealCount = ops.filter(function (o) { return o.kind === 'reveal'; }).length;
    var revealGap = revealCount > 6 ? 50 : 78;

    function prepare(op) {
      if (op.parts) return op.parts;
      var parts = [];
      textNodesIn(op.node).forEach(function (node) {
        parts.push({ node: node, text: node.nodeValue, shown: 0 });
        node.nodeValue = '';
      });
      op.parts = parts;
      return parts;
    }

    function revealTo(parts, absolute) {
      var acc = 0;
      var lastNode = null;
      for (var i = 0; i < parts.length; i++) {
        var part = parts[i];
        var end = acc + part.text.length;
        var take = Math.max(0, Math.min(part.text.length, absolute - acc));
        if (part.shown !== take) {
          part.node.nodeValue = part.text.slice(0, take);
          part.shown = take;
        }
        if (take > 0) lastNode = part.node;
        acc = end;
        if (acc >= absolute) break;
      }
      return lastNode;
    }

    function ensureCaret() {
      if (!caret) {
        caret = document.createElement('span');
        caret.className = 'dsh-stream-caret';
        caret.setAttribute('aria-hidden', 'true');
      }
      return caret;
    }

    function runNext() {
      if (cancelled || finished) return;
      if (!container.isConnected) { cancel(); return; }
      if (opIndex >= ops.length) { finish(); return; }

      var op = ops[opIndex++];
      var targetParent = op.parent && op.parent.isConnected ? op.parent : container;

      if (op.kind === 'mount') {
        if (op.reveal && op.node.classList) {
          op.node.classList.add('dsh-stream-reveal', 'is-entering');
          targetParent.appendChild(op.node);
          (function (el) {
            window.setTimeout(function () { if (el.classList) el.classList.remove('is-entering'); }, 16);
          }(op.node));
        } else {
          targetParent.appendChild(op.node);
        }
        keepScroll();
        runNext();
        return;
      }

      if (op.kind === 'reveal') {
        removeThinking();
        removeCaret();
        if (op.node.classList) {
          op.node.classList.add('dsh-stream-reveal', 'is-entering');
          targetParent.appendChild(op.node);
          (function (el) {
            window.setTimeout(function () { if (el.classList) el.classList.remove('is-entering'); }, 16);
          }(op.node));
        } else {
          targetParent.appendChild(op.node);
        }
        keepScroll();
        var waitMs = opIndex < ops.length ? Math.min(op.delay || revealGap, revealGap) : 40;
        timerId = window.setTimeout(function () {
          timerId = 0;
          runNext();
        }, waitMs);
        return;
      }

      // kind === 'text'
      var parts = prepare(op);
      targetParent.appendChild(op.node);
      removeThinking();
      var liveCaret = ensureCaret();
      if (parts.length) moveCaret(liveCaret, parts[0].node);
      else op.node.appendChild(liveCaret);
      if (lastCaretNode && lastCaretNode.parentNode && op.node.contains(lastCaretNode)) {
        moveCaret(liveCaret, lastCaretNode);
      }
      keepScroll();

      var blockDuration = totalChars > 0
        ? Math.max(70, Math.min(900, (op.chars / totalChars) * totalDuration))
        : 90;
      var start = 0;

      // 用定时器推进时间轴，避免页面动画时钟被挂起时逐字动画卡死
      function frame() {
        frameTimer = 0;
        if (cancelled || finished) return;
        if (!container.isConnected) { cancel(); return; }
        var now = (window.performance && performance.now) ? performance.now() : Date.now();
        if (!start) start = now;
        var progress = Math.min(1, (now - start) / blockDuration);
        var eased = 1 - Math.pow(1 - progress, 1.28);
        var target = progress >= 1 ? op.chars : Math.min(op.chars, Math.max(1, Math.floor(op.chars * eased)));
        var visibleNode = revealTo(parts, target);
        if (visibleNode) {
          lastCaretNode = visibleNode;
          moveCaret(liveCaret, visibleNode);
        }
        keepScroll();
        if (progress < 1) {
          frameTimer = window.setTimeout(frame, 24);
        } else {
          runNext();
        }
      }

      frameTimer = window.setTimeout(frame, 24);
    }

    function runThinking(index) {
      if (cancelled || finished) return;
      if (!container.isConnected) { cancel(); return; }
      if (index >= steps.length) {
        var last = think.list.lastElementChild;
        if (last) {
          last.classList.remove('is-current');
          last.classList.add('is-done');
        }
        think.title.textContent = doneTitle;
        think.meta.textContent = steps.length + ' 个步骤';
        think.panel.classList.remove('is-live');
        think.panel.classList.add('is-done');
        think.panel.classList.remove('is-expanded');
        think.head.setAttribute('aria-expanded', 'false');
        keepScroll();
        thinkTimer = window.setTimeout(function () {
          thinkTimer = 0;
          runNext();
        }, 220);
        return;
      }
      var previous = think.list.lastElementChild;
      if (previous) {
        previous.classList.remove('is-current');
        previous.classList.add('is-done');
      }
      var item = document.createElement('li');
      item.className = 'is-current';
      var mark = document.createElement('span');
      mark.className = 'dsh-thinking-mark';
      mark.setAttribute('aria-hidden', 'true');
      var label = document.createElement('span');
      label.textContent = steps[index];
      item.appendChild(mark);
      item.appendChild(label);
      think.list.appendChild(item);
      think.meta.textContent = (index + 1) + ' / ' + steps.length;
      keepScroll();
      thinkTimer = window.setTimeout(function () {
        thinkTimer = 0;
        runThinking(index + 1);
      }, index === 0 ? Math.min(220, stepMs) : stepMs);
    }

    if (steps.length && alreadyThought) {
      var doneTpl = document.createElement('template');
      doneTpl.innerHTML = thinkingMarkup(steps, doneTitle);
      if (doneTpl.content.firstElementChild) {
        container.appendChild(doneTpl.content.firstElementChild);
      }
      keepScroll();
      timerId = window.setTimeout(function () {
        timerId = 0;
        runNext();
      }, 90);
    } else if (steps.length) {
      think = createThinkPanel(liveTitle);
      container.appendChild(think.panel);
      keepScroll();
      runThinking(0);
    } else {
      var thinkingMs = options.thinkMs == null ? 240 : Math.max(0, Number(options.thinkMs) || 0);
      if (thinkingMs > 0) {
        thinking = document.createElement('span');
        thinking.className = 'dsh-stream-thinking';
        thinking.setAttribute('aria-label', '正在生成回复');
        thinking.innerHTML = '<i></i><i></i><i></i>';
        container.appendChild(thinking);
        keepScroll();
        timerId = window.setTimeout(function () {
          timerId = 0;
          runNext();
        }, thinkingMs);
      } else {
        runNext();
      }
    }

    return handle;
  }

  window.DSH_STREAM = {
    streamInto: streamInto,
    thinkingMarkup: thinkingMarkup,
    prefersReducedMotion: prefersReduced,
    isStreaming: function () { return active.length > 0; },
    cancelAll: function () {
      active.slice().forEach(function (item) { item.cancel(); });
    }
  };
}());
